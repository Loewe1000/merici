// Jahrgang 12/13 · Kapitel 7.1 (Datei k12-k7a): abstand-pe-lotverfahren, abstand-pe-normiert, abstand-pe-seite.
// Siehe scratchpad q/DESIGN-KAP7.md (7.1).

import type { BlockDef, Content, Rng } from "../types";
import {
  W, cl, fm, mx, mt, step, tn, tp, pt, eqn, ab, givenLines, fe, numStep, formStep, choiceOf, pick, shuffle, coin, randInt, retry, dotV, n2V, subV, addV, mulV, texVec, normalForm,
  linT, tSolveLines, texNormTerm, normText, texDotNum, distForm, distFormOfNum, texDistForm, distText, type V3, type Pl, mergeSteps,
} from "./util-k12-k7a";
import { regIn, glInput, ptInput, planeGiven } from "./util-k12-k6";
import { makePointPlane, normalVec, normalSurd, perpTo, NORMS, type Wrong } from "./util-k12-k7";
import { aligned, ensure, distPointPlane, footPointPlane, rvInts, texNumerChain } from "./util-k12-k7a";
import { fig, taskFig, workedFig, pointPlaneFig, footOnPlane, halfFor, zoomFig, viewAlong, type P3 } from "./util-k12-k7-skizze";
import type { R3dSpec } from "./util-k12-k5r3d";
import { projFromView } from "@schule/luecken/src/content/solid3proj";

export const pe2Blocks: BlockDef[] = [];
const reg = regIn(pe2Blocks);
const wr = (v: readonly number[], message: string, next: string): Wrong => ({ v, message, next });
const sgn = (x: number) => (x > 0 ? 1 : x < 0 ? -1 : 0);
/** Zahl für Fließtexte, negative Werte in Klammern */
const pn = (x: number): string => (x < 0 ? `(${x})` : `${x}`);

/** Bezeichnung der Seite der Ebene nach dem Vorzeichen */
const SEITE_N = "auf der Seite, in die der Normalenvektor zeigt";
const SEITE_A = "auf der anderen Seite";
const SEITE_E = "in der Ebene E";

// ===========================================================================
// 4. abstand-pe-lotverfahren

interface Sach { text: (R: V3, E: Pl) => string; k: 1 | -1; id: string; item: string }
const SACH: Sach[] = [
  { id: "lampe", k: -1, item: "Die Lampe", text: () => "Eine Lampe hängt im Punkt R unter einer ebenen Dachschräge E." },
  { id: "drohne", k: 1, item: "Die Drohne", text: () => "Eine Drohne schwebt im Punkt R über einem ebenen Hang E." },
  { id: "kran", k: 1, item: "Der Kranhaken", text: () => "Ein Kranhaken hängt im Punkt R über einer ebenen Rampe E." },
  { id: "solar", k: 1, item: "Die Antenne", text: () => "Eine Antenne endet im Punkt R über einem ebenen Solardach E." },
];

interface LotCtx { E: Pl; R: V3; F: V3; k: number; n: V3; sach?: Sach }
const tOf = (c: LotCtx) => -c.k;

/** Schritte „t → F → Abstand“; withLot: auch Lotgerade als erster Schritt */
function lotSteps(c: LotCtx, o: { lotgerade?: boolean; surd?: boolean; unit?: string; given?: Content[]; normalform?: boolean }) {
  const { E, R, F, n } = c;
  const t = tOf(c);
  { const fp = footPointPlane(R, E); const fi = rvInts(fp.F); ensure(!!fi && fi.every((x, i) => x === F[i]) && fp.t.d === 1n && Number(fp.t.n) === t, "Lotfußpunkt"); }
  const n2 = n2V(n);
  const nR = dotV(n, R);
  const unit = o.unit;
  const U = unit ? `\\,\\text{${unit}}` : "";
  const steps: ReturnType<typeof step>[] = [];
  if (o.lotgerade) {
    const wrongsP: Wrong[] = [wr(mulV(R, -1), "Die Gerade soll durch R gehen: Der Stützvektor ist der Ortsvektor von R.", "Setze die Koordinaten von R ein, ohne Vorzeichenwechsel.")];
    const wrongsU: Wrong[] = [wr(R, "Die Lotgerade verläuft in Richtung des Normalenvektors, nicht in Richtung des Ortsvektors von R.", "Welcher Vektor steht senkrecht auf der Ebene?")];
    const lg = step("Stelle die Gleichung der Lotgeraden g durch R auf.", [glInput("g", R, n, { pWrongs: wrongsP, uWrongs: wrongsU, unit, line: { of: { p: R, u: n } } })], o.normalform ? "Welche drei Zahlen stehen hinter dem Malpunkt in E? Sie bilden die Richtung der Lotgeraden. Nullen zählen mit." : "Welche drei Zahlen aus der Ebenengleichung bilden die Richtung der Lotgeraden? Nullen zählen mit.", `g: x = (${R.map(fm).join(" | ")})ᵀ + t · (${n.map(fm).join(" | ")})ᵀ`, [
      W("Normalenvektor", "Der Normalenvektor von E steht in den Koeffizienten der Koordinatengleichung.", `\\vec{n}=${texVec(n)}`),
      W("Lotgerade", "Stützvektor R, Richtungsvektor n.", `g\\colon\\ \\vec{x}=${texVec(R, { unit })}+t\\cdot ${texVec(n, { unit })}`),
    ]);
    lg.hintRetry = `Der Stützvektor ist der Ortsvektor von R(${R.join("|")}); ${o.normalform ? "als Richtung dient der Vektor hinter dem Malpunkt in E" : "als Richtung dienen die drei Koeffizienten von E"}. Welche Geradengleichung entsteht?`;
    steps.push(lg);
  }
  const tLines = tSolveLines(E, R, unit);
  const tMis = [
    fe(-t, "Beim Umstellen hat sich das Vorzeichen verdreht: Bringe die Zahl ohne t auf die andere Seite.", "Aus a + b·t = c folgt b·t = c − a.", 2,
      "t zählt, wie oft der Normalenvektor von R aus angetragen wird: Der Wert folgt aus der Ebenengleichung.", `Richtig: t = ${t}.`, "Vorzeichen beim Umstellen", "Aus a + b·t = c folgt b·t = c − a."),
    fe(cl(E.d - nR), "Hier fehlt noch die Division durch den Faktor vor t.", "Teile beide Seiten durch den Faktor vor t.", 2,
      "Der Faktor vor t ist |n|², nicht 1: Ohne Division bleibt n·R + |n|²·t stehen.", `Richtig: t = ${t}.`, "Division vergessen", "Nach dem Umstellen durch den Faktor vor t teilen."),
  ];
  const tStep = numStep({
    instr: o.lotgerade ? "Für welchen Wert von t schneidet die Lotgerade die Ebene E?" : "Für welchen Wert von t schneidet die Gerade g die Ebene E?",
    lead: "t=", answer: t, mistakes: tMis,
    hint: `In E steht rechts ${fm(E.d)}. Setze x = R + t·n ein: Welche Gleichung bleibt für t?`,
    expl: "Setze die drei Koordinaten von g in die Koordinatengleichung ein: Es entsteht eine Gleichung nur in t.",
    worked: [
      W("In E einsetzen", "Die Koordinaten der Geradenpunkte x₁ = R₁ + t·n₁ usw. kommen in die Koordinatengleichung.", tLines[0]),
      W("Zusammenfassen", "Klammern auflösen und gleichartige Glieder zusammenfassen.", tLines[1]),
      W("Nach t auflösen", "Zahl ohne t auf die andere Seite, dann durch den Faktor vor t teilen.", aligned([`&${tLines[2]}`, `&${tLines[3]}`])),
    ],
    before: o.given,
  });
  tStep.hintRetry = `x₁ = ${R[0]} + t·${pn(n[0])}, x₂ = ${R[1]} + t·${pn(n[1])}, x₃ = ${R[2]} + t·${pn(n[2])}; setze diese drei in die Gleichung von E ein.`;
  steps.push(tStep);
  const FW: Wrong[] = [
    wr(addV(R, mulV(n, -t)), "Setze t mit dem richtigen Vorzeichen in die Geradengleichung ein.", "Der Parameter gehört mit seinem Vorzeichen in g."),
    wr(R, "Das ist der Punkt R selbst (t = 0). Setze den berechneten Wert für t ein.", "Welcher Wert gehört zum Schnittpunkt?"),
  ];
  const fF = ptInput(F, { name: "F", wrongs: FW, unit });
  steps.push(step("Bestimme den Lotfußpunkt F: Setze t in die Gleichung der Geraden ein.", [fF], "Mit dem t aus dem Schritt davor: Welche drei Zahlen entstehen in R + t·n?", `F(${F.map(fm).join(" | ")})`, [
    W("t einsetzen", "Der Lotfußpunkt ist der Schnittpunkt von g und E.", `\\vec{f}=${texVec(R, { unit })}+${tp(t)}\\cdot ${texVec(n)}${U}`),
    W("Koordinaten", "Koordinate für Koordinate.", `F\\left(${F.map((x) => tn(x) + U).join("\\,|\\,")}\\right)`),
    ...workedFig("Bild", "Das Lot von R auf E trifft die Ebene senkrecht im Lotfußpunkt F; das Bild lässt sich drehen.", pointPlaneFig(R, E, { foot: "F", zoom: true })),
  ]));
  const sq = n.map((x) => `${tp(x)}^{2}`).join("+");
  const form = distFormOfNum({ num: cl(c.k * n2), n2 });
  const dTxt = distText(form);
  const kAbs = Math.abs(t);
  const mal = kAbs === 1 ? "einmal" : kAbs === 2 ? "zweimal" : kAbs === 3 ? "dreimal" : `${kAbs}-mal`;
  const sqTxt = n.map((x) => `${pn(x)}²`).join(" + ");
  const dRetry = `Der Normalenvektor wird von R nach F ${mal} angetragen; seine Länge ist √(${sqTxt}). Wie lang ist die Strecke RF?`;
  { const dd = distPointPlane(R, E); const f2 = distFormOfNum(dd); ensure(JSON.stringify(f2) === JSON.stringify(form), "Abstand Punkt–Ebene"); }
  const dMis = [fe(Math.abs(t), "t zählt nur, wie oft der Normalenvektor von R nach F gelegt wird, nicht die Länge.", "Länge von RF = |t| mal die Länge des Normalenvektors.", 1,
    "|t| ist nur der Faktor vor n⃗, nicht die Länge der Strecke RF.", `Richtig: d = ${dTxt} ${unit ?? "LE"}.`, "t mit Abstand verwechselt", "|RF| = |t| · |n|.")];
  const Ui = unit ? U : "";
  const chain = (last: string) => `d\\left(R;E\\right)=\\left|t\\right|\\cdot\\left|\\vec{n}\\right|${Ui}=${ab(tn(t))}\\cdot\\sqrt{${sq}}${Ui}=${tn(Math.abs(t))}\\cdot\\sqrt{${tn(n2)}}${Ui}=${last}`;
  if (form.kind === "int") {
    dMis.push(fe(Math.abs(t) * n2, "Es fehlt die Wurzel: Die Länge von n ist √(n₁² + n₂² + n₃²), nicht die Quadratsumme.", "Ziehe aus der Quadratsumme die Wurzel.", 1,
      "|n|² ist das Quadrat der Länge: Die Länge von RF = |t| · |n| braucht die Wurzel.", `Richtig: d = ${dTxt} ${unit ?? "LE"}.`, "Wurzel vergessen", "|n| = √(n₁²+n₂²+n₃²)."));
    const dStep = formStep({
      instr: "Berechne den Abstand von R zu E.", lead: "d\\left(R;E\\right)=", form, unit: unit ?? "LE", mistakes: dMis,
      hint: `Von R(${R.join("|")}) bis F: Wie oft passt die Länge des Normalenvektors in die Strecke?`,
      expl: "Der Abstand ist die Länge von RF. Wie oft liegt der Normalenvektor zwischen R und F?",
      worked: [
        W("Verbindungsvektor", "Der Vektor von R nach F ist das t-fache des Normalenvektors.", `\\overrightarrow{RF}=t\\cdot\\vec{n}=${tp(t)}\\cdot ${texVec(n, { unit })}`),
        W("Länge", "Der Betrag von t mal der Länge von n ergibt den Abstand.", chain(`${tn(Math.abs(t))}\\cdot ${tn(Math.sqrt(n2))}${Ui}=${texDistForm(form, unit ?? "LE")}`)),
      ],
    });
    dStep.hintRetry = dRetry;
    steps.push(dStep);
  } else {
    const dStep = formStep({
      instr: "Gib den Abstand von R zu E mit Wurzel an; ziehe die Wurzel teilweise.", lead: "d\\left(R;E\\right)=", form, unit: unit ?? "LE",
      hint: `R(${R.join("|")}) bis F: Die Strecke ist das t-fache des Normalenvektors. Wie lang ist sie?`,
      expl: "Der Abstand ist die Länge von RF: Betrag von t mal Länge des Normalenvektors.",
      worked: [
        W("Verbindungsvektor", "Der Vektor von R nach F ist das t-fache des Normalenvektors.", `\\overrightarrow{RF}=t\\cdot\\vec{n}=${tp(t)}\\cdot ${texVec(n, { unit })}`),
        W("Länge", "Betrag von t mal Länge von n; die Wurzel bleibt stehen.", chain(`${texDistForm(form, unit ?? "LE")}`)),
      ],
    });
    dStep.hintRetry = dRetry;
    steps.push(dStep);
  }
  return steps;
}

function lotLv1(rng: Rng) {
  const pp = makePointPlane(rng, { nNorm: 3, k: [-3, -2, -1, 1, 2, 3] });
  const c: LotCtx = { E: pp.E, R: pp.R, F: pp.F, k: pp.k, n: pp.E.n };
  const t = tOf(c);
  void t;
  const intro: Content[] = [givenLines([eqn(c.E), pt("R", c.R)]), mt(`g\\colon\\ \\vec{x}=${texVec(c.R)}+t\\cdot ${texVec(c.n)}`)];
  return { intro, steps: lotSteps(c, { lotgerade: false }), context: "lotverfahren1" };
}
function lotLv2(rng: Rng) {
  const norm = pick(rng, [5, 7, 9, 5]);
  const pp = makePointPlane(rng, { nNorm: norm, k: [-3, -2, -1, 1, 2, 3], zero: norm === 5 ? true : undefined, maxCoord: 9 });
  const n = pp.E.n;
  const w = perpTo(n, rng, { maxComp: 4 });
  if (!w) return null;
  const p = addV(pp.F, mulV(w, pick(rng, [-1, 1])));
  if (p.some((x) => Math.abs(x) > 8)) return null;
  const c: LotCtx = { E: pp.E, R: pp.R, F: pp.F, k: pp.k, n };
  const t = tOf(c);
  // t aus (R − p)·n + t·|n|² = 0
  const rp = subV(c.R, p);
  const dotRP = dotV(rp, n), n2 = n2V(n);
  const given = [givenLines([normalForm(p, n), pt("R", c.R)])];
  const steps = lotSteps(c, { lotgerade: true, normalform: true });
  // Schritt „t“ in der Normalengleichung: Lösungsweg mit (R − p)·n
  const tStep = numStep({
    instr: "Für welchen Wert von t schneidet die Lotgerade die Ebene E?", lead: "t=", answer: t,
    mistakes: [fe(-t, "Beim Umstellen hat sich das Vorzeichen verdreht: Bringe die Zahl ohne t auf die andere Seite.", "Aus a + b·t = 0 folgt b·t = −a.", 2,
      "Das Vorzeichen kippt beim Umstellen: (R−p)·n wandert mit anderem Vorzeichen auf die andere Seite.", `Richtig: t = ${t}.`, "Vorzeichen beim Umstellen", "Aus a + b·t = 0 folgt b·t = −a."), fe(cl(-dotRP), "Hier fehlt noch die Division durch den Faktor vor t.", "Teile beide Seiten durch den Faktor vor t.", 2,
      "Der Faktor vor t ist |n|²: Ohne Division bleibt nur das Vorzeichen-Umgekehrte stehen.", `Richtig: t = ${t}.`, "Division vergessen", "Nach dem Umstellen durch den Faktor vor t teilen.")],
    hint: `Setze x = (${pp.R.join("|")}) + t·(${n.join("|")}) in die Normalengleichung ein. Welche Gleichung entsteht für t?`,
    expl: "Setze die Punkte der Lotgeraden für x in die Normalengleichung ein oder bilde zuerst die Koordinatengleichung (d = Skalarprodukt von n und dem Aufpunkt).",
    worked: [
      W("In die Normalengleichung einsetzen", "Für x⃗ kommt R + t·n⃗ in die Normalengleichung.", `\\left(\\vec{r}+t\\cdot\\vec{n}-\\vec{p}\\right)\\cdot\\vec{n}=0\\ \\Rightarrow\\ \\left(\\overrightarrow{PR}+t\\cdot\\vec{n}\\right)\\cdot\\vec{n}=0`),
      W("Skalarprodukte", "Das Skalarprodukt ausrechnen: n · n ist das Quadrat des Betrags.", `\\overrightarrow{PR}\\cdot\\vec{n}=${texDotNum(rp, n)}=${tn(dotRP)},\\quad \\vec{n}\\cdot\\vec{n}=${tn(n2)}`),
      W("Nach t auflösen", "Die Gleichung ist linear in t.", aligned([`&${linT(dotRP, n2)}=0`, `&t=\\frac{${tn(-dotRP)}}{${tn(n2)}}=${tn(t)}`])),
    ],
    before: undefined,
  });
  tStep.hintRetry = `x₁ = ${pp.R[0]} + t·${pn(n[0])}, x₂ = ${pp.R[1]} + t·${pn(n[1])}, x₃ = ${pp.R[2]} + t·${pn(n[2])}; setze diese drei in die Normalengleichung ein.`;
  steps[1] = tStep;
  return { intro: given, steps, context: `lotverfahren2-${norm}` };
}
function lotLv3(rng: Rng) {
  const v = rng();
  if (v < 0.34) {
    // a√b, Koordinatengleichung
    const pp = makePointPlane(rng, { nNorm: "surd", k: [-3, -2, 2, 3] });
    const c: LotCtx = { E: pp.E, R: pp.R, F: pp.F, k: pp.k, n: pp.E.n };
    return { intro: [givenLines([eqn(c.E), pt("R", c.R)])], steps: lotSteps(c, { lotgerade: true }), context: "lotverfahren3-wurzel" };
  }
  if (v < 0.67) {
    // Parameterform: erst Normalenvektor, dann die Kette
    const u = retry(() => { const a = [randInt(rng, -2, 2), randInt(rng, -2, 2), randInt(rng, -2, 2)] as V3; return a.every((x) => x === 0) ? null : a; });
    const w = retry(() => { const a = [randInt(rng, -2, 2), randInt(rng, -2, 2), randInt(rng, -2, 2)] as V3; return a.every((x) => x === 0) ? null : a; });
    const n0 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]] as V3;
    const n2 = n2V(n0);
    if (n0.every((x) => x === 0) || n0.some((x) => Math.abs(x) > 8) || !Number.isInteger(Math.sqrt(n2)) || Math.sqrt(n2) > 11) return null;
    const p = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)] as V3;
    const d = dotV(n0, p);
    const k = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const F = addV(p, addV(mulV(u, randInt(rng, -2, 2)), mulV(w, randInt(rng, -2, 2))));
    const R = addV(F, mulV(n0, k));
    if (R.some((x) => Math.abs(x) > 9)) return null;
    const E: Pl = { n: n0, d };
    const c: LotCtx = { E, R, F, k, n: n0 };
    const nStep = step("Bestimme einen Normalenvektor der Ebene E.", [mx().t("\\vec{n}=").col(n0, { rule: { is: "orthogonal", to: [u, w] }, name: "Normalenvektor", wrongs: [{ v: u, message: "Das ist ein Spannvektor der Ebene, kein Normalenvektor.", next: "Der Normalenvektor steht auf beiden Spannvektoren senkrecht." }] }).done("left")], "Der Normalenvektor steht auf beiden Spannvektoren senkrecht: Vektorprodukt oder zwei Skalarprodukte gleich 0.", `n = (${n0.map(fm).join(" | ")})ᵀ`, [
      W("Vektorprodukt", "Der Normalenvektor ist das Vektorprodukt der Spannvektoren.", `\\vec{n}=\\vec{u}\\times\\vec{w}=${texVec(u)}\\times ${texVec(w)}=${texVec(n0)}`),
      W("Hinweis", "Jedes Vielfache davon ist auch ein Normalenvektor.", `\\vec{n}=${texVec(n0)}`),
    ]);
    const s = lotSteps(c, { lotgerade: false });
    // Der t-Schritt braucht die Koordinatenform: Lösungsweg zeigt d = n · p
    s[0].worked = [W("Koordinatenform", "Aus Normalenvektor und Aufpunkt: d₀ = n · p.", `d_0=\\vec{n}\\cdot\\vec{p}=${texDotNum(n0, p)}=${tn(d)}`), ...(s[0].worked ?? [])];
    return { intro: [planeGiven("E", p, u, w), mt(pt("R", R))], steps: [nStep, ...s], context: "lotverfahren3-param" };
  }
  // Sachkontext, Abstand genau (Wurzel oder ganze Zahl in m)
  const sach = pick(rng, SACH);
  const pp = makePointPlane(rng, { nNorm: coin(rng) ? 3 : "surd", k: [sach.k], fLo: 0, fHi: 6, maxCoord: 12, fine: (R, _F, E) => R.every((x) => x >= 0) && R[2] >= 1 && E.n[2] > 0 && E.n.filter((x) => x < 0).length <= 1 });
  const c: LotCtx = { E: pp.E, R: pp.R, F: pp.F, k: pp.k, n: pp.E.n, sach };
  // Sachskizze: Fläche E als Ebenenstück und der Punkt R (Lotfußpunkt offen)
  const sk = pointPlaneFig(c.R, c.E, { eName: { lampe: "Dach", drohne: "Hang", kran: "Rampe", solar: "Solardach" }[sach.id] ?? "E", traces: true });
  const intro: Content[] = [{ t: "text", parts: [`${sach.text(c.R, c.E)} Die Koordinaten x₁, x₂, x₃ sind in m angegeben.`] }, givenLines([eqn(c.E).replace(/=(-?\d+)$/, "=$1\\,\\text{m}"), pt("R", c.R, "m")]), ...taskFig(sk)];
  const steps = lotSteps(c, { lotgerade: true, unit: "m" });
  steps[steps.length - 1].instruction = `Wie weit ${sach.item === "Der Kranhaken" ? "ist der Kranhaken" : sach.item === "Die Lampe" ? "ist die Lampe" : sach.item === "Die Drohne" ? "ist die Drohne" : "ist die Antenne"} von der Fläche E entfernt? Gib den Abstand genau an.`;
  return { intro, steps, context: `lotverfahren3-${sach.id}` };
}
reg("abstand-pe-lotverfahren", lotLv1, lotLv2, lotLv3);

// ===========================================================================
// 5. abstand-pe-normiert

const eName = (E: Pl) => eqn(E);
function normStep1(n: V3, hintExtra = "") {
  const nn = n2V(n), r = Math.sqrt(nn);
  const s = numStep({
    instr: "Berechne die Länge des Normalenvektors.", lead: "\\left|\\vec{n}\\right|=", answer: r, width: 3,
    mistakes: [fe(Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]), "Die Beträge der Komponenten werden quadriert, bevor man addiert.", "Erst jede Komponente quadrieren, dann addieren, dann die Wurzel.", 0,
      "Der Betrag eines Vektors ist die Wurzel aus der Summe der Quadrate, nicht die Summe der Beträge.", `Richtig: |n| = √${nn} = ${r}.`, "Summe der Beträge", "|v| = √(v₁²+v₂²+v₃²)."), fe(nn, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Wurzel aus der Quadratsumme.", 0,
      "Die Quadratsumme ist |n|²; erst die Wurzel liefert den Betrag.", `Richtig: |n| = √${nn} = ${r}.`, "Wurzel vergessen", "|v| = √(v₁²+v₂²+v₃²).")],
    hint: `Welche Quadrate gehören zu den Komponenten von n(${n.join("|")})? ${hintExtra}`.trim(),
    expl: `|n| = √(n₁² + n₂² + n₃²). ${hintExtra}`.trim(),
    worked: [
      W("Betrag des Normalenvektors", "Wurzel aus der Summe der Komponentenquadrate.", `\\left|\\vec{n}\\right|=${texNormTerm(n)}`),
      W("Ergebnis", "Der Betrag ist ganzzahlig.", `\\left|\\vec{n}\\right|=${tn(r)}`),
    ],
  });
  s.hintRetry = `Quadriere die Komponenten von n(${n.join("|")}): ${n.map((x) => `${pn(x)}²`).join(" + ")}. Ziehe aus der Summe die Wurzel.`;
  return s;
}
function normZaehler(E: Pl, R: V3, wrongBig = true) {
  const num = dotV(E.n, R) - E.d;
  const mis = [fe(cl(dotV(E.n, R) + E.d), "Die Zahl d₀ wird abgezogen, nicht addiert.", "Setze R links ein und ziehe dann die rechte Seite ab.", 0,
    "In der Ebenengleichung steht n·x − d₀; das Vorzeichen von d₀ kehrt sich beim Einsetzen nicht um.", `Richtig: n·R − d₀ = ${num}.`, "d₀ addiert", "In n·R − d₀ wird d₀ abgezogen.")];
  if (wrongBig) mis.push(fe(dotV(E.n, R), "Hier fehlt noch das Abziehen der rechten Seite der Gleichung.", "Von n · R wird d₀ abgezogen.", 0,
    "Zum Zähler gehört die rechte Seite der Gleichung: n·R − d₀.", `Richtig: n·R − d₀ = ${num}.`, "d₀ vergessen", "Zähler = n·R − d₀."));
  const s = numStep({
    instr: "Berechne n₁r₁ + n₂r₂ + n₃r₃ − d₀: Setze die Koordinaten von R ein.", lead: "n_1r_1+n_2r_2+n_3r_3-d_0=", answer: num, width: 3, mistakes: mis,
    hint: `Welchen Wert hat n · R für R(${R.join("|")})? Was musst du davon noch abziehen?`,
    expl: "Setze die Koordinaten von R in die linke Seite der Gleichung ein und ziehe die rechte Seite ab.",
    worked: [
      W("R einsetzen", "Die Koordinaten von R kommen für x₁, x₂, x₃ in die linke Seite; danach wird d₀ abgezogen.", `${texDotNum(E.n, R)}${E.d < 0 ? `-\\left(${tn(E.d)}\\right)` : `-${tn(E.d)}`}`),
      W("Ausrechnen", "Der Zähler darf negativ sein; erst der Betrag macht ihn zum Abstand.", texNumerChain(E.n, R, E.d)),
    ],
  });
  s.hintRetry = `Bilde die Produkte aus n(${E.n.join("|")}) und R(${R.join("|")}). Die Produkte sind ${E.n.map((x, i) => `${pn(x)}·${pn(R[i])}`).join(" + ")}; ziehe davon d₀ = ${E.d} ab.`;
  return s;
}
function normLv(rng: Rng, norms: number[], ks: number[], o: { dNeg?: boolean; zNeg?: boolean }) {
  const norm = pick(rng, norms);
  const pp = makePointPlane(rng, { nNorm: norm, k: ks, fine: (_R, _F, E) => (!o.dNeg || E.d < 0) });
  const E = pp.E, R = pp.R;
  const n = E.n, r = Math.sqrt(n2V(n));
  const num = dotV(n, R) - E.d;
  const d = Math.abs(num) / r;
  ensure(Math.abs(Math.abs(distPointPlane(R, E).num) / r - d) < 1e-9 && Math.abs(num - pp.k * n2V(n)) < 1e-9, "normiert");
  const form = distForm({ a: Math.abs(num) / r, b: 1, c: 1 });
  const s3 = numStep({
    instr: "Berechne den Abstand von R zu E.", lead: `d\\left(R;E\\right)=\\frac{\\left|${tn(num)}\\right|}{${tn(r)}}=`, unit: "LE", answer: d,
    mistakes: [fe(num, num < 0 ? "Ein Abstand ist nie negativ: Der Betrag macht den Zähler positiv." : "Das ist der Zähler. Teile noch durch den Betrag des Normalenvektors.", num < 0 ? "Betrag des Zählers, dann durch |n| teilen." : "Teile durch |n|.", 1,
      "Der Zähler allein ist noch kein Abstand: Erst Betrag und Division durch |n| ergeben ihn.", `Richtig: d = ${distText(form)} LE.`, "Zähler statt Abstand", "d = |n·R − d₀| : |n|."), ...(num < 0 ? [fe(cl(num / r), "Ein Abstand ist nie negativ: Der Betrag macht den Zähler positiv.", "Betrag des Zählers, dann durch |n| teilen.", 1,
        "Der Quotient behält das Vorzeichen des Zählers; der Betrag fehlt.", `Richtig: d = ${distText(form)} LE.`, "Betrag vergessen", "d = |n·R − d₀| : |n|."), fe(Math.abs(num), "Das ist der Betrag des Zählers. Teile noch durch |n|.", "Teile durch |n|.", 1,
        "Der Betrag des Zählers muss noch durch die Länge von n geteilt werden.", `Richtig: d = ${distText(form)} LE.`, "Division durch |n| vergessen", "d = |n·R − d₀| : |n|.")] : [])],
    hint: `Der Zähler ist ${tn(Math.abs(num))}, |n| ist ${tn(r)}: Wie oft passt |n| in den Zähler?`,
    expl: "Teile den Betrag des Zählers durch |n|.",
    worked: [
      W("Abstandsformel", "Der Abstand ist der Betrag des Zählers geteilt durch den Betrag des Normalenvektors.", `d\\left(R;E\\right)=\\frac{\\left|n_1r_1+n_2r_2+n_3r_3-d_0\\right|}{\\left|\\vec{n}\\right|}`),
      W("Einsetzen", "Zähler und Nenner stehen schon da.", `d\\left(R;E\\right)=\\frac{\\left|${tn(num)}\\right|}{${tn(r)}}=\\frac{${tn(Math.abs(num))}}{${tn(r)}}=${texDistForm(form, "LE")}`),
    ],
  });
  void o.zNeg;
  return { E, R, steps: [normStep1(n), normZaehler(E, R), s3], norm };
}
function normalLv1(rng: Rng) {
  const t = normLv(rng, [3, 3, 5], [-3, -2, -1, 1, 2, 3], {});
  return { intro: [givenLines([eName(t.E), pt("R", t.R)])], steps: t.steps, context: "normiert1" };
}
function normalLv2(rng: Rng) {
  const t = normLv(rng, [7, 9, 7, 9], [-3, -2, -1, 1, 2, 3], { dNeg: coin(rng) });
  return { intro: [givenLines([eName(t.E), pt("R", t.R)])], steps: t.steps, context: `normiert2-${t.norm}` };
}
function normalLv3(rng: Rng) {
  const base = pick(rng, [9, 9, 11]);
  const c = pick(rng, [1, 1, 2]);
  const n0 = normalVec(rng, base);
  const n = n0.map((x) => x * c) as V3;
  const nrm = base * c;
  const p = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)] as V3;
  const R = retry(() => { const v = [randInt(rng, -4, 5), randInt(rng, -4, 5), randInt(rng, -4, 5)] as V3; return v; });
  const rp = subV(R, p);
  const z = dotV(rp, n);
  if (z === 0 || z % nrm === 0 || Math.abs(z) > 120) return null;
  const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
  const gg = g(Math.abs(z), nrm);
  const form = distForm({ a: Math.abs(z) / gg, b: 1, c: nrm / gg });
  if (form.kind !== "frac") return null;
  const s1 = normStep1(n);
  const s2 = numStep({
    instr: "Berechne das Skalarprodukt von (r − p) und n.", lead: "\\left(\\vec{r}-\\vec{p}\\right)\\cdot\\vec{n}=", answer: z, width: 3,
    mistakes: [fe(dotV(R, n), "Der Aufpunkt p der Ebene wird abgezogen: r − p, nicht nur r.", "Bilde zuerst den Vektor von p nach R.", 0), fe(dotV(addV(R, p), n), "Von r wird p abgezogen, nicht addiert.", "Bilde zuerst r − p.", 0)],
    hint: `R(${R.join("|")}) und p(${p.join("|")}): Welcher Vektor führt von p nach R?`,
    expl: "Bilde zuerst den Vektor r − p und dann sein Skalarprodukt mit n.",
    worked: [
      W("Differenzvektor", "Der Vektor vom Aufpunkt P zum Punkt R.", `\\vec{r}-\\vec{p}=${texVec(R)}-${texVec(p)}=${texVec(rp)}`),
      W("Skalarprodukt", "Komponentenweise multiplizieren und addieren.", `\\left(\\vec{r}-\\vec{p}\\right)\\cdot\\vec{n}=${texDotNum(rp, n)}=${tn(z)}`),
    ],
  });
  s2.hintRetry = `Bilde r − p komponentenweise und multipliziere mit n(${n.join("|")}): (${R[0]}−${pn(p[0])})·${pn(n[0])} + (${R[1]}−${pn(p[1])})·${pn(n[1])} + (${R[2]}−${pn(p[2])})·${pn(n[2])}. Addiere die drei Produkte.`;
  const frac = formStep({
    instr: "Berechne den Abstand von R zu E als vollständig gekürzten Bruch.", lead: "d\\left(R;E\\right)=", form, unit: "LE",
    hint: `Die Länge von n(${n.join("|")}) steht im Nenner. Was wird aus dem Zähler, bevor du kürzt?`,
    expl: "Betrag des Zählers durch |n|; dann so weit wie möglich kürzen.",
    worked: [
      W("Abstandsformel", "Betrag des Skalarprodukts geteilt durch den Betrag von n.", `d\\left(R;E\\right)=\\frac{\\left|\\left(\\vec{r}-\\vec{p}\\right)\\cdot\\vec{n}\\right|}{\\left|\\vec{n}\\right|}=\\frac{${tn(Math.abs(z))}}{${tn(nrm)}}`),
      W("Kürzen", gg > 1 ? "Zähler und Nenner durch den gemeinsamen Teiler kürzen." : "Der Bruch ist schon gekürzt.", gg > 1 ? `\\frac{${tn(Math.abs(z))}}{${tn(nrm)}}=\\frac{${tn(Math.abs(z) / gg)}}{${tn(nrm / gg)}}\\text{ LE}` : `\\frac{${tn(Math.abs(z))}}{${tn(nrm)}}\\text{ LE}`),
    ],
  });
  return { intro: [givenLines([normalForm(p, n), pt("R", R)])], steps: [s1, s2, frac], context: `normiert3-${c}` };
}
reg("abstand-pe-normiert", normalLv1, normalLv2, normalLv3);

// ===========================================================================
// 6. abstand-pe-seite

const seiteChoice = (rng: Rng, value: number, wrongMsg: (chosen: string) => string) => {
  const right = value > 0 ? SEITE_N : value < 0 ? SEITE_A : SEITE_E;
  const wrongs = [SEITE_N, SEITE_A, SEITE_E].filter((x) => x !== right).map((x) => ({ text: x, message: wrongMsg(x), why: "Das Vorzeichen des Werts entscheidet über die Seite.", next: "Positiv: Seite des Normalenvektors; negativ: andere Seite; null: in der Ebene.", short: `Richtig: ${right}.` }));
  return choiceOf(rng, right, wrongs, 0);
};
function sideValueStep(E: Pl, R: V3, name: string, instrOverride?: string, nrm?: number) {
  const n = E.n, r = nrm ?? Math.sqrt(n2V(n));
  const num = dotV(n, R) - E.d;
  const val = num / r;
  const Z = (x: number) => tn(x);
  const s = numStep({
    instr: instrOverride ?? `Berechne den Wert (n₁r₁ + n₂r₂ + n₃r₃ − d₀) : |n| für ${name} – ohne Betragsstriche.`,
    lead: `s\\left(${name}\\right)=\\frac{\\vec{n}\\cdot\\vec{r}-d_0}{\\left|\\vec{n}\\right|}=`, answer: val, width: 3,
    mistakes: [fe(Math.abs(val), "Hier ohne Betrag rechnen: Das Vorzeichen verrät die Seite.", "Lass die Betragsstriche weg.", 1,
      "Der Betrag würde das Vorzeichen löschen – gerade das Vorzeichen zeigt die Seite.", `Richtig: s(${name}) = ${val}.`, "Betrag gesetzt", "Für die Seite ohne Betragsstriche rechnen."), fe(num, "Das ist der Zähler. Teile noch durch |n|.", "Teile durch den Betrag des Normalenvektors.", 1,
      "Der Seitenwert ist der Zähler geteilt durch |n|; nur der Zähler reicht nicht.", `Richtig: s(${name}) = ${val}.`, "Division durch |n| vergessen", "s = (n·R − d₀) : |n|.")],
    hint: `Rechne n · ${name}(${R.join("|")}) − d₀ aus und teile durch |n|: Welches Vorzeichen hat s(${name})?`,
    expl: "Rechne wie beim Abstand, aber ohne Betragsstriche.",
    worked: [
      W("Zähler", "Koordinaten einsetzen und d₀ abziehen.", texNumerChain(n, R, E.d)),
      W("Durch |n| teilen", "Ohne Betragsstriche: Das Vorzeichen bleibt erhalten.", `s\\left(${name}\\right)=\\frac{${Z(num)}}{${Z(r)}}=${Z(val)}`),
    ],
  });
  s.hintRetry = `Bilde die Produkte aus n(${n.join("|")}) und ${name}(${R.join("|")}). Die Produkte sind ${n.map((x, i) => `${pn(x)}·${pn(R[i])}`).join(" + ")}; ziehe d₀ = ${E.d} ab und teile durch |n|.`;
  return s;
}
function seiteLv1(rng: Rng) {
  const pp = makePointPlane(rng, { nNorm: 3, k: [-2, -1, -1, 1, 1, 2, 0], zeroOk: true });
  const val = pp.k * 3;
  ensure(distPointPlane(pp.R, pp.E).signed / 3 === val, "seite1");
  const name = pick(rng, ["A", "B", "C", "D"]);
  const s1 = sideValueStep(pp.E, pp.R, name);
  const s2 = step(`Wo liegt ${name} im Verhältnis zur Ebene E?`, [seiteChoice(rng, val, (x) => (x === SEITE_E ? "Der Wert ist nicht 0: Der Punkt liegt nicht in E." : val === 0 ? "Der Wert ist 0: Der Punkt liegt in E." : `Der Wert ist ${val > 0 ? "positiv" : "negativ"}, das passt nicht zu dieser Seite.`))], `Sieh dir das Vorzeichen des Werts für ${name}(${pp.R.join("|")}) an: Was sagt es über die Seite aus?`, val > 0 ? SEITE_N : val < 0 ? SEITE_A : SEITE_E, [
    W("Vorzeichen deuten", "Der Normalenvektor zeigt von E in die Richtung wachsender Werte n · x − d₀.", `s\\left(${name}\\right)=${tn(val)}${val > 0 ? ">0" : val < 0 ? "<0" : "=0"}`),
    W("Seite", val === 0 ? `${name} liegt in der Ebene.` : val > 0 ? `${name} liegt auf der Seite, in die n zeigt.` : `${name} liegt auf der anderen Seite.`, val === 0 ? `${name}\\in E` : `\\text{Vorzeichen }${val > 0 ? "+" : "-"}`),
  ]);
  return { intro: [givenLines([eqn(pp.E), pt(name, pp.R)])], steps: [s1, s2], context: `seite1-${sgn(val)}` };
}
function seiteLv2(rng: Rng) {
  const mode = rng();
  const nrm = pick(rng, [3, 3, 3, 7]);
  const ks = nrm === 7 ? [1, -1] : [1, 2, -1, -2];
  const base = makePointPlane(rng, { nNorm: nrm, k: ks, maxCoord: 9 });
  const E = base.E;
  const kA = base.k;
  const sameDiff = ks.filter((x) => x * kA > 0 && x !== kA);
  const rest = pick(rng, mode < 0.45 ? (sameDiff.length ? sameDiff : ks.filter((x) => x * kA > 0)) : mode < 0.9 ? ks.filter((x) => x * kA < 0) : [0]);
  // zweiter Punkt auf derselben Ebene: F2 beliebig in E, B = F2 + rest·n
  const n = E.n;
  let F2: V3;
  try { F2 = retry(() => {
    const w = perpTo(n, rng, { maxComp: 3 });
    if (!w) return null;
    const f = addV(base.F, mulV(w, pick(rng, [-2, -1, 1, 2])));
    const B = addV(f, mulV(n, rest));
    return B.some((x) => Math.abs(x) > 9) ? null : f;
  }); } catch { return null; }
  const A = base.R;
  const B = addV(F2, mulV(n, rest));
  const names = shuffle(rng, ["A", "B", "C", "D", "G", "H"]).slice(0, 2);
  const valA = kA * nrm, valB = rest * nrm;
  ensure(distPointPlane(A, E).signed / nrm === valA && distPointPlane(B, E).signed / nrm === valB, "seite2");
  const same = valA * valB > 0, inE = valB === 0;
  const s12 = mergeSteps(`Berechne den Wert (n₁r₁ + n₂r₂ + n₃r₃ − d₀) : |n| für ${names[0]} und für ${names[1]} – ohne Betragsstriche.`, [sideValueStep(E, A, names[0]), sideValueStep(E, B, names[1])], { hint: `Bei ${names[0]}(${A.join("|")}) und ${names[1]}(${B.join("|")}): Welches Vorzeichen hat n · x − d₀ jeweils?`, expl: `s(${names[0]}) = ${tn(valA)}, s(${names[1]}) = ${tn(valB)}` });
  s12.hintRetry = `Rechne für ${names[0]} und ${names[1]} je n(${E.n.join("|")}) · x aus und ziehe d₀ = ${E.d} ab. Teile jedes Ergebnis durch |n|.`;
  const right = inE ? `${names[1]} liegt in E` : same ? "auf derselben Seite" : "auf verschiedenen Seiten";
  const opts = [`${names[0]} und ${names[1]} liegen auf derselben Seite`, `${names[0]} und ${names[1]} liegen auf verschiedenen Seiten`, `${names[1]} liegt in E`];
  const rightOpt = inE ? opts[2] : same ? opts[0] : opts[1];
  void right;
  const msgFor = (x: string) => (x === opts[2] ? `Der Wert von ${names[1]} ist ${tn(valB)}, nicht 0.` : x === opts[0] ? `Die Werte ${tn(valA)} und ${tn(valB)} haben ${valA * valB < 0 ? "verschiedene Vorzeichen" : "nicht dasselbe Vorzeichen"}.` : `Die Werte ${tn(valA)} und ${tn(valB)} haben ${valA * valB > 0 ? "dasselbe Vorzeichen" : "kein verschiedenes Vorzeichen"}.`);
  const s3 = step(`Wo liegen ${names[0]} und ${names[1]} zueinander?`, [choiceOf(rng, rightOpt, opts.filter((x) => x !== rightOpt).map((x) => ({ text: x, message: msgFor(x), why: "Entscheidend sind die Vorzeichen der beiden Werte, nicht die Beträge.", next: "Vergleiche die Vorzeichen.", short: `Richtig: ${rightOpt}.` })), 0)], `Vergleiche die Vorzeichen der Werte für ${names[0]}(${A.join("|")}) und ${names[1]}(${B.join("|")}). Was folgt für die Lage der beiden Punkte?`, rightOpt, [
    W("Vorzeichen vergleichen", "Die Seite einer Ebene verrät das Vorzeichen.", `s\\left(${names[0]}\\right)=${tn(valA)},\\quad s\\left(${names[1]}\\right)=${tn(valB)}`),
    W("Ergebnis", inE ? `${names[1]} liegt in E.` : same ? "Gleiches Vorzeichen: dieselbe Seite." : "Verschiedene Vorzeichen: verschiedene Seiten.", inE ? `${names[1]}\\in E` : same ? `\\text{dieselbe Seite}` : `\\text{verschiedene Seiten}`),
  ]);
  return { intro: [givenLines([eqn(E), pt(names[0], A), pt(names[1], B)])], steps: [s12, s3], context: `seite2-${inE ? "in" : same ? "gleich" : "versch"}` };
}
function seiteLv3(rng: Rng) {
  // beliebige Punkte, Normalenvektor ohne ganzzahligen Betrag; es zählt nur das Vorzeichen des Zählers
  const n = retry(() => { const v = [randInt(rng, -4, 4), randInt(rng, -4, 4), randInt(rng, -4, 4)] as V3; return v.every((x) => x === 0) || v.filter((x) => x === 0).length > 1 ? null : v; });
  const mode = rng();
  const p0 = [randInt(rng, -3, 3), randInt(rng, -3, 3), randInt(rng, -3, 3)] as V3;
  const d = dotV(n, p0);
  const A = retry(() => { const v = [randInt(rng, -4, 5), randInt(rng, -4, 5), randInt(rng, -4, 5)] as V3; return dotV(n, v) - d !== 0 ? v : null; });
  const zA = dotV(n, A) - d;
  let B: V3;
  if (mode < 0.4) B = retry(() => { const v = [randInt(rng, -4, 5), randInt(rng, -4, 5), randInt(rng, -4, 5)] as V3; const z = dotV(n, v) - d; return z * zA < 0 ? v : null; });
  else if (mode < 0.75) B = retry(() => { const v = [randInt(rng, -4, 5), randInt(rng, -4, 5), randInt(rng, -4, 5)] as V3; const z = dotV(n, v) - d; return z * zA > 0 && z !== zA ? v : null; });
  else B = retry(() => { const w = perpTo(n, rng, { maxComp: 3 }); if (!w) return null; const v = addV(A, mulV(w, pick(rng, [-2, -1, 1, 2]))); return v.some((x) => Math.abs(x) > 8) ? null : v; });
  const zB = dotV(n, B) - d;
  const verdict: "ja" | "verl" | "nein" = zA * zB < 0 ? "ja" : zA === zB ? "nein" : "verl";
  ensure(distPointPlane(A, { n, d }).signed === zA && distPointPlane(B, { n, d }).signed === zB, "seite3");
  if (verdict === "nein") ensure(dotV(n, subV(B, A)) === 0, "seite3 parallel");
  const E: Pl = { n, d };
  const zs = (R: V3, name: string) => { const zr = dotV(n, R) - d; return numStep({
    instr: `Berechne den Zähler n₁r₁ + n₂r₂ + n₃r₃ − d₀ für ${name}.`, lead: `n_1r_1+n_2r_2+n_3r_3-d_0=`, answer: zr, width: 3,
    mistakes: [fe(dotV(n, R) + d, "Die Zahl d₀ wird abgezogen, nicht addiert.", "Von n · R wird d₀ abgezogen.", 1,
      "In der Gleichung steht n·x − d₀: Die rechte Seite wird abgezogen.", `Richtig: n·R − d₀ = ${zr}.`, "d₀ addiert", "Zähler = n·R − d₀."), fe(dotV(n, R), "Hier fehlt das Abziehen der rechten Seite.", "Ziehe d₀ ab.", 1,
      "Zum Zähler gehört das Abziehen von d₀.", `Richtig: n·R − d₀ = ${zr}.`, "d₀ vergessen", "Zähler = n·R − d₀.")],
    hint: `Für ${name}(${R.join("|")}): Welchen Wert hat n · x, und was ziehst du davon ab?`,
    expl: "Setze die Koordinaten ein und ziehe die rechte Seite der Gleichung ab.",
    worked: [
      W("Einsetzen", "Die Koordinaten kommen in die linke Seite.", `${texDotNum(n, R)}${d < 0 ? `-\\left(${tn(d)}\\right)` : `-${tn(d)}`}`),
      W("Ausrechnen", "Der Wert darf negativ sein.", texNumerChain(n, R, d)),
    ],
  }); };
  const opts = ["ja, die Strecke AB trifft E", "nein, aber die Gerade AB trifft E", "nein, die Gerade AB ist parallel zu E"];
  const rightOpt = verdict === "ja" ? opts[0] : verdict === "nein" ? opts[2] : opts[1];
  const msg = (x: string): string => {
    if (x === opts[0]) return zB === 0 ? "B liegt in E; die Strecke endet dort." : `Die Werte ${tn(zA)} und ${tn(zB)} haben dasselbe Vorzeichen: A und B liegen auf derselben Seite, die Strecke läuft nicht durch E.`;
    if (x === opts[1]) return verdict === "ja" ? "Die Vorzeichen sind verschieden: Die Strecke selbst trifft E schon zwischen A und B." : `Die Werte ${tn(zA)} und ${tn(zB)} sind gleich: AB verläuft parallel zu E und trifft die Ebene nie.`;
    return verdict === "ja" ? "Die Vorzeichen sind verschieden: Die Strecke trifft E, die Gerade AB ist nicht parallel zu E." : `Die Werte ${tn(zA)} und ${tn(zB)} sind verschieden: AB ist nicht parallel zu E, die verlängerte Gerade trifft E.`;
  };
  const whyV = verdict === "ja" ? "Verschiedene Vorzeichen: Die Punkte liegen auf verschiedenen Seiten von E." : verdict === "verl" ? "Gleiche Vorzeichen, verschiedene Werte: Die Strecke trifft E nicht, die verlängerte Gerade schon." : "Gleiche Werte: Die Gerade AB verläuft parallel zu E und trifft sie nie.";
  const s3fig = (() => {
    const lam = zB !== zA ? zA / (zA - zB) : null;
    const S = lam !== null ? addV(A, mulV(subV(B, A), lam)) as P3 : null;
    const far = lam !== null && (lam < -1 || lam > 2);
    const key: P3[] = [A, B, ...(S && !far ? [S] : [])];
    const c = footOnPlane(key.reduce((m, p) => addV(m, mulV(p, 1 / key.length)) as P3, [0, 0, 0] as P3), n, d);
    // Ebenenstück als Rechteck, entlang der waagerechten Richtung in E 2,2-mal so lang: Im Bild breiter als hoch (ein hoher
    // schmaler Streifen ließe das Bildfeld rechts leer)
    const hh = halfFor(c, n, key);
    const nl0 = Math.sqrt(n2V(n)), nu = n.map((x) => x / nl0);
    const wa0 = Math.abs(nu[2]) > 0.9 ? [1, 0, 0] : [-nu[1], nu[0], 0], wal = Math.hypot(wa0[0], wa0[1], wa0[2]);
    const wa = wa0.map((x) => x / wal), wb = [nu[1] * wa[2] - nu[2] * wa[1], nu[2] * wa[0] - nu[0] * wa[2], nu[0] * wa[1] - nu[1] * wa[0]];
    const rc = (x: number, y: number) => c.map((v, i) => Math.round((v + hh * (2.2 * x * wa[i] + y * wb[i])) * 100) / 100) as P3;
    const pl = { points: [rc(-1, -1), rc(1, -1), rc(1, 1), rc(-1, 1)], label: "E", color: "accent" as const };
    const ext = S && !far && (lam! < 0 || lam! > 1) ? [{ from: lam! < 0 ? A : B, to: S, dashed: true, color: "muted" as const }] : [];
    // Ausschnitt ohne Achsen: Ebenenstück flächig, A und B deutlich auf ihren Seiten
    const spec: R3dSpec = {
      planes: [pl],
      points: [{ at: A, label: "A" }, { at: B, label: "B" }, ...(S && !far ? [{ at: S, label: "S", color: "g3" as const }] : [])],
      // Strecke am Durchstoßpunkt teilen (kein Punkt mitten auf einer Strecke)
      segments: [...(S && lam! > 0 && lam! < 1 ? [{ from: A, to: S, color: "coral" as const }, { from: S, to: B, color: "coral" as const }] : [{ from: A, to: B, color: "coral" as const }]), ...ext],
    };
    // Blick schräg zur Ebene (etwa 45° gegen sie, leicht von oben): Ebenenstück flächig, A und B sichtbar vor bzw. hinter E
    const nl = Math.sqrt(n2V(n)), nh = n.map((x) => x / nl);
    const sd = Math.abs(nh[2]) > 0.9 ? [1, 0, 0] : [-nh[1], nh[0], 0], sl = Math.hypot(sd[0], sd[1], sd[2]);
    // durchstößt die Strecke E: das kürzere Stück liegt vorn (durchgezogen), das längere dahinter (gestrichelt, aber gut zu sehen)
    const views = [1, -1].map((sg) => viewAlong([0, 1, 2].map((i) => sd[i] / sl + 1.0 * sg * nh[i] + (i === 2 ? 0.45 : 0))));
    const shortEnd = S && lam! > 0 && lam! < 1 ? (lam! < 0.5 ? A : B) : null;
    const front = shortEnd ? views.find((v) => { const pr = projFromView(v); return pr.V[0] * (shortEnd[0] - S![0]) + pr.V[1] * (shortEnd[1] - S![1]) + pr.V[2] * (shortEnd[2] - S![2]) > 0; }) : undefined;
    return zoomFig(spec, front ?? views[0]) ?? fig(spec);
  })();
  const s3 = step("Trifft die Strecke AB die Ebene E?", [choiceOf(rng, rightOpt, opts.filter((x) => x !== rightOpt).map((x) => ({ text: x, message: msg(x), why: whyV, next: "Vergleiche die beiden Zähler: Vorzeichen und Wert.", short: `Richtig: ${rightOpt}.` })), 0)], `Bei A(${A.join("|")}) und B(${B.join("|")}): Vergleiche die Vorzeichen der Zähler. Was folgt für die Strecke AB?`, rightOpt, [
    W("Zähler vergleichen", "Verschiedene Vorzeichen: A und B liegen auf verschiedenen Seiten von E, die Strecke trifft E. Gleiches Vorzeichen: beide liegen auf derselben Seite; bei gleichen Werten ist AB parallel zu E.", `z_A=${tn(zA)},\\quad z_B=${tn(zB)}`),
    W("Ergebnis", verdict === "ja" ? "Verschiedene Vorzeichen: Die Strecke trifft E." : verdict === "nein" ? "Gleiche Werte: Die Gerade AB ist parallel zu E." : "Gleiches Vorzeichen, andere Werte: Nur die verlängerte Gerade trifft E.", verdict === "ja" ? `z_A\\cdot z_B<0` : verdict === "nein" ? `z_A=z_B` : `z_A\\cdot z_B>0`),
    ...workedFig("Kontrolle im Bild", verdict === "ja" ? "A und B liegen auf verschiedenen Seiten von E; die Strecke durchstößt E im Punkt S. Das Bild lässt sich drehen." : verdict === "nein" ? "AB verläuft parallel zu E. Das Bild lässt sich drehen." : "A und B liegen auf derselben Seite von E; erst die Verlängerung trifft E. Das Bild lässt sich drehen.", s3fig),
  ]);
  const zsStep = mergeSteps("Berechne den Zähler n₁r₁ + n₂r₂ + n₃r₃ − d₀ für A und für B.", [zs(A, "A"), zs(B, "B")], { hint: `Setze A(${A.join("|")}) und B(${B.join("|")}) ein: Welchen Wert hat n · x − d₀ jeweils?`, expl: `${tn(zA)} und ${tn(zB)}` });
  zsStep.hintRetry = `Rechne n(${n.join("|")}) · A(${A.join("|")}) und n · B(${B.join("|")}) komponentenweise aus. Ziehe von jedem Ergebnis d₀ = ${d} ab.`;
  return { intro: [givenLines([eqn(E), pt("A", A), pt("B", B)])], steps: [zsStep, s3], context: `seite3-${verdict}` };
}
reg("abstand-pe-seite", seiteLv1, seiteLv2, seiteLv3);

void normalSurd; void NORMS; void normText; void distText; void subV; void coin; void retry;
