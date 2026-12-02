// Jahrgang 12/13 · Kapitel 5.1 (Teil 2, Datei k12-k5a): raum-abstand, raum-spiegeln, raum-eckpunkte.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.1.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  CTX5, ptLines, N, W, addV, blk, box3, byLevel, choiceOf, cl, coin, degRound, diffTex, fm, mt, mx, n2V, nearHalf, permSign, pick, pm, ptInput, quadVec,
  QUADS, spaceOk, spaceDistinct, randInt, randPt, retry, shuffle, space, step, subV, sumTex, tn, tp, unitTex, vecInput, texAB, texPt, texVec, texCol, type Ctx5, type V3, type Wrong, midV, negV,
} from "./util-k12-k5";
import { splitRoot, isSquare } from "./util-k9-k1";
import { Wfig, sketch, unkeyed, zeroPlane, spaceClean } from "./util-k12-k5s";

export const raumBlocks2: BlockDef[] = [];
const AX = ["x₁", "x₂", "x₃"];
const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
const reg = (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => raumBlocks2.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));
/** dieselbe Skizze wie in der Aufgabe an die letzte Lösungsweg-Zeile hängen (Regel 7.1) */
function withFig<T extends ReturnType<typeof step>>(steps: T[], fig: Content, text: string): T[] {
  const last = steps[steps.length - 1];
  last.worked = [...(last.worked ?? []), Wfig("Skizze", text, fig)];
  return steps;
}

// ===========================================================================
// 3. raum-abstand

const sqSum = (D: V3, unit?: string) => D.map((d) => `${unit ? `\\left(${tn(d)}\\,\\text{${unit}}\\right)` : tp(d)}^{2}`).join("+");

function abstandSteps(A: V3, B: V3, o: { root: "int" | "round" | "split"; unit?: string; names?: [string, string]; ctxLine?: string }, intro?: Content[]) {
  const [na, nb] = o.names ?? ["A", "B"];
  const texPlain = (x: string, y: string) => `${x}${y}`;
  const D = subV(B, A);
  const n = n2V(D);
  const d = Math.sqrt(n);
  const u = o.unit;
  const U = u ? `\\,\\text{${u}}` : "";
  const U2 = u ? `\\,\\text{${u}}^{2}` : "";
  const steps = [];
  // Skizze maßstäblich verkleinert (große Sachkoordinaten); nur die Lage der Strecke zählt
  const big = Math.max(...A.map(Math.abs), ...B.map(Math.abs));
  const sc = big > 8 ? big / 6 : 1;
  const A2 = A.map((x) => x / sc) as V3, B2 = B.map((x) => x / sc) as V3;
  const sk = sketch({ points: [{ at: A2, label: na }, { at: B2, label: nb, color: "coral" as const }], segments: [{ from: A2, to: B2, dashed: true, color: "coral" as const }] });
  if (sk && intro) intro.push(sk);
  const sVec = step(`Bestimme den Verbindungsvektor von ${na} nach ${nb}.`, [vecInput(D, { lead: `${texAB(na, nb)}=`, trail: unitTex(u), wrongs: [{ v: negV(D), message: `Das ist der Weg von ${nb} nach ${na}.`, next: "Spitze minus Fuß: Der Weg beginnt im ersten Punkt." }, { v: addV(A, B), message: "Das ist die Summe der Punkte; für den Verbindungsvektor wird subtrahiert." }] })], `Der Pfeil geht von $${na}(${A.map(String).join(" \\mid ")})$ nach $${nb}(${B.map(String).join(" \\mid ")})$. Rechne ${nb} minus ${na}: Womit beginnst du?`, `Vektor ${na}${nb} = (${D.map(fm).join(" | ")})ᵀ`, [
    W("Spitze minus Fuß", `Der Weg beginnt in ${na} und endet in ${nb}.`, `${texAB(na, nb)}=\\vec{${nb.toLowerCase()}}-\\vec{${na.toLowerCase()}}=${texCol([0, 1, 2].map((i) => diffTex(B[i], A[i])))}${U}=${texVec(D, { unit: u })}`),
    ...(sk ? [Wfig("Skizze", `Der Vektor ${texPlain(na, nb)} ist der Pfeil von ${na} nach ${nb}; seine Länge ist der Abstand.`, sk)] : []),
  ]);
  sVec.hintRetry = `Rechne in x₁ zuerst ${fm(B[0])} − (${fm(A[0])}). Verfahre mit x₂ und x₃ genauso.`;
  steps.push(sVec);
  // drei Quadrate einzeln, dann die Summe
  const sq = D.map((d) => d * d);
  const sqWrongs = (d: number): Mistake[] => {
    const dTxt = d < 0 ? `(${fm(d)})` : fm(d);
    return [
      ...(d < 0 ? [pm(-(d * d), "Das Quadrat einer negativen Zahl ist positiv: (−a)² = a².", "Minus mal Minus ergibt Plus.", "Quadrieren heißt: die Zahl mit sich selbst malnehmen.", 0, `Richtig: ${dTxt}² = ${fm(d * d)}`, "abstand.vorzeichen-quadrat")] : []),
      ...(Math.abs(d) > 1 ? [pm(2 * Math.abs(d), "Das ist die Zahl mal 2. Quadrieren heißt: mit sich selbst malnehmen.", "Quadrat: Zahl mal dieselbe Zahl.", "Quadrieren heißt: die Zahl mit sich selbst malnehmen.", 0, `Richtig: ${dTxt}² = ${fm(d * d)}`, "abstand.verdoppelt")] : []),
    ].filter((m) => m.value !== d * d);
  };
  const sqF = mx().t(`\\left|${texAB(na, nb)}\\right|^{2}=${sqSum(D, u)}=`);
  D.forEach((d, i) => { if (i) sqF.t(`${U2}+`); sqF.num(sq[i], sqWrongs(d), { width: 4 }); });
  sqF.t(U2);
  steps.push(step("Quadriere die drei Komponenten des Vektors.", [sqF.done()], `Die erste Komponente ist ${fm(D[0])}. Was ergibt sie mit sich selbst malgenommen?`, sq.join(" + "), [
    W("Quadrate", "Jede Komponente einzeln quadrieren; das Vorzeichen fällt dabei weg.", `\\left|${texAB(na, nb)}\\right|^{2}=${sqSum(D, u)}=${sq.map((x) => `${tn(x)}${U2}`).join("+")}`),
  ]));
  const radWrongs = [
    pm(cl(D.reduce((s, x) => s + Math.abs(x), 0)), "Du hast die Komponenten addiert, aber nicht die Quadrate.", "Addiere die drei Quadrate aus dem vorigen Schritt.", "Addiere die drei Quadrate.", 0, `Richtig: ${sq.map((x) => fm(x)).join(" + ")} = ${fm(n)}`, "abstand.nicht-quadriert"),
    ...[0, 1, 2].map((k) => pm(cl(n - D[k] ** 2), "Ein Quadrat fehlt in der Summe – alle drei gehören dazu.", "Der Abstand im Raum braucht alle drei Richtungen.", "Addiere alle drei Quadrate.", 0, `Richtig: ${sq.map((x) => fm(x)).join(" + ")} = ${fm(n)}`, "abstand.fehlend")),
  ].filter((m) => Math.abs(m.value - n) > 1e-9);
  const sSum = step("Addiere die drei Quadrate.", [{ t: "math", tex: `\\left|${texAB(na, nb)}\\right|^{2}=${sq.map((x) => `${tn(x)}${U2}`).join("+")}=\\slot{0}${U2}`, slots: [N(n, radWrongs, { width: 4 })] }], `Addiere die Quadrate aus dem Schritt davor. Welche Summe entsteht aus den 3 Zahlen?`, String(n), [
    W("Summe", "Die drei Quadrate addieren.", `\\left|${texAB(na, nb)}\\right|^{2}=${sq.map((x) => `${tn(x)}${U2}`).join("+")}=${tn(n)}${U2}`),
  ]);
  const ex2 = [0, 1, 2].find((i) => sq[i] !== 0) ?? 2;
  const rest2 = [0, 1, 2].filter((i) => i !== ex2);
  sSum.hintRetry = `Addiere zuerst ${fm(sq[rest2[0]])} + ${fm(sq[rest2[1]])} = ${fm(sq[rest2[0]] + sq[rest2[1]])}. Danach kommt das dritte Quadrat dazu.`;
  steps.push(sSum);
  // Abstand
  const dTex = (o.root === "int" ? `${tn(d)}${U}` : o.root === "round" ? `\\sqrt{${tn(n)}${U2}}\\approx ${tn(degRound(d, 1))}${U}` : `\\sqrt{${tn(n)}${U2}}`);
  if (o.root === "int") {
    steps.push(step(`Berechne den Abstand von ${na} und ${nb}.`, [{ t: "math", tex: `d=\\sqrt{${tn(n)}${U2}}=\\slot{0}${U}`, slots: [N(d, [pm(n, "Das ist der Radikand. Ziehe noch die Wurzel.", "Der Abstand ist die Wurzel aus der Quadratsumme.", "Welche Zahl mit sich selbst multipliziert ergibt den Radikanden?", 0, `Richtig: √${fm(n)} = ${tn(d)}`, "abstand.wurzel"), pm(cl(D.reduce((s, x) => s + Math.abs(x), 0)), "Das ist die Summe der Differenzen, nicht die Wurzel der Quadratsumme.", "Wurzel aus der Summe der Quadrate.", "Ziehe die Wurzel aus der Quadratsumme.", 0, `Richtig: √${fm(n)} = ${tn(d)}`, "abstand.summe-statt-wurzel")], { width: 3 })] }], `Unter der Wurzel steht die Quadratsumme der 3 Komponenten. Welche Zahl ist das?`, `d = ${tn(d)}${u ? " " + u : ""}`, [
      W("Wurzel ziehen", "Der Abstand ist die Wurzel aus der Quadratsumme.", `d=\\sqrt{${sqSum(D, u)}}=\\sqrt{${tn(n)}${U2}}=${tn(d)}${U}`),
    ]));
  } else if (o.root === "round") {
    steps.push(step(`Berechne den Abstand von ${na} und ${nb}. Runde auf Zehntel.`, [{ t: "math", tex: `d=\\sqrt{${tn(n)}${U2}}\\approx\\slot{0}${U}`, slots: [N(d, [pm(n, "Das ist der Radikand. Ziehe noch die Wurzel.", "Der Abstand ist die Wurzel aus der Quadratsumme.", "Wurzeltaste am Taschenrechner.", 0, `Richtig: √${fm(n)} ≈ ${fm(degRound(d, 1))}`, "abstand.wurzel")], { round: 1, width: 4 })] }], `Ziehe aus ${fm(n)} die Wurzel und runde auf Zehntel. Welche Ziffer steht danach an der ersten Nachkommastelle?`, `d ≈ ${fm(degRound(d, 1))}${u ? " " + u : ""}`, [
      W("Wurzel ziehen", "Wurzel aus der Quadratsumme; Taschenrechner, auf Zehntel runden.", `d=\\sqrt{${sqSum(D, u)}}=${dTex}`),
    ]));
  } else {
    const [k, m] = splitRoot(n);
    steps.push(step(`Berechne den Abstand von ${na} und ${nb} und vereinfache die Wurzel.`, [{ t: "math", tex: `d=\\sqrt{${tn(n)}${U2}}=\\slot{0}\\sqrt{\\slot{1}}${U}`, slots: [N(k, [], { width: 3 }), N(m, [], { width: 3 })], groups: [{ kind: "root", coef: 0, rad: 1, value: [k, m], simplify: "remark" }] }], `In ${fm(n)} steckt eine Quadratzahl als Faktor. Welche Quadratzahl passt, und was bleibt übrig?`, `d = ${k}√${m}${u ? " " + u : ""}`, [
      W("Teilwurzel ziehen", `${n} = ${k * k} · ${m}`, `d=\\sqrt{${tn(n)}${U2}}=\\sqrt{${tn(k * k)}\\cdot ${tn(m)}${U2}}=${tn(k)}\\sqrt{${tn(m)}}${U}`),
    ]));
  }
  return steps;
}

function abstandLv1(rng: Rng): Draft | null {
  const q = quadVec(rng, { dMax: 17 }).map(Math.abs) as V3;
  const D = permSign(rng, q).map(Math.abs) as V3;
  const A = randPt(rng, -5, 5);
  const B = addV(A, D);
  const intro: Content[] = [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)];
  return { intro, steps: abstandSteps(A, B, { root: "int" }, intro), context: "abstand1" };
}
function abstandLv2(rng: Rng): Draft | null {
  const D = [randInt(rng, -5, 5), randInt(rng, -5, 5), randInt(rng, -5, 5)] as V3;
  const n = n2V(D);
  if (isSquare(n) || n < 6 || D.some((x) => x === 0) || nearHalf(Math.sqrt(n), 1, 0.03)) return null;
  const A = randPt(rng, -5, 5);
  const B = addV(A, D);
  const intro: Content[] = [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)];
  return { intro, steps: abstandSteps(A, B, { root: "round" }, intro), context: "abstand2" };
}
function ctxPick(rng: Rng): { c: Ctx5; A: V3; B: V3; D: V3 } | null {
  const c = pick(rng, CTX5);
  const scale = c.id === "seilbahn" ? 100 : c.id === "drohne" ? 5 : 1;
  const dMax = c.id === "seilbahn" ? 18 : c.id === "drohne" ? 20 : c.id === "kran" ? 25 : c.id === "laser" ? 17 : 13;
  const quad = QUADS.filter((q) => q.d <= dMax && q.d >= (c.id === "seilbahn" ? 7 : 5));
  if (!quad.length) return null;
  const qd = pick(rng, quad);
  const comps = shuffle(rng, [qd.a, qd.b, qd.c]).map((x) => x * scale);
  // kleinste Komponente nach x₃ bei Gelände (Seilbahn, Drohne): die Höhe ist kleiner
  const ranges = [c.x1, c.x2, c.x3];
  const D = comps.map((x) => (coin(rng) ? x : -x)) as V3;
  const A: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const [lo, hi] = ranges[i];
    const cand: number[] = [];
    for (let v = Math.ceil(lo / c.step) * c.step; v <= hi; v += c.step) if (v + D[i] >= lo && v + D[i] <= hi) cand.push(v);
    if (!cand.length) return null;
    A[i] = pick(rng, cand);
  }
  return { c, A, B: addV(A, D), D };
}
/** Verstehens-Item (Evidenz §8.3 A): Der Abstand ist nie kleiner als eine einzelne Koordinatendifferenz */
function vsCheck(rng: Rng, D: V3): ReturnType<typeof step> {
  const maxD = Math.max(...D.map(Math.abs));
  const right = "Nein – der Abstand ist mindestens so groß wie jede einzelne Koordinatendifferenz.";
  const wrong = "Ja – der Abstand kann kleiner sein als eine einzelne Koordinatendifferenz.";
  return step("Kann der Abstand von A und B kleiner sein als die größte Koordinatendifferenz? Begründe.", [choiceOf(rng, right, [{ text: wrong, message: "Prüfe mit einem Beispiel: d₁² kommt in der Quadratsumme vor und kann den Abstand nur vergrößern.", next: "Rechne |AB|² und vergleiche mit d₁².", short: "Die Quadratsumme ist mindestens d₁².", why: "Die Quadratsumme enthält d₁² als Summanden: Die Wurzel kann nicht unter |d₁| liegen." }])], `Die größte der 3 Differenzen steckt im Quadrat von |AB|. Was folgt daraus für |AB|?`, right, [
    W("Vergleich", `Die größte Differenz ist ${fm(maxD)}; ihr Quadrat kommt in der Quadratsumme vor.`, `\\left|${texAB("A", "B")}\\right|^{2}=${sqSum(D)}=${tn(n2V(D))}\\geq ${tp(maxD)}^{2}=${tn(maxD * maxD)}`),
    W("Folgerung", "Aus |AB|² ≥ d² folgt |AB| ≥ |d|.", `\\left|${texAB("A", "B")}\\right|\\geq ${tn(maxD)}`),
  ]);
}
function abstandLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Teilwurzel
    const D = [randInt(rng, -8, 8), randInt(rng, -8, 8), randInt(rng, -8, 8)] as V3;
    const n = n2V(D);
    const [k, m] = splitRoot(n);
    if (isSquare(n) || k < 2 || m < 2 || D.some((x) => x === 0) || n > 200) return null;
    const A = randPt(rng, -5, 5);
    const B = addV(A, D);
    const intro: Content[] = [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)];
    const steps = abstandSteps(A, B, { root: "split" }, intro);
    steps.push(vsCheck(rng, D));
    return { intro, steps, context: "abstand3-wurzel" };
  }
  const p = ctxPick(rng);
  if (!p) return null;
  const { c, A, B } = p;
  if (c.id === "rutsche" && B[2] > A[2]) return null;
  const intro: Content[] = [{ t: "text", parts: [`${c.a} ${c.move} von A nach B. ${c.axes}`] }, ...ptLines([["A", A], ["B", B]], c.unit)];
  const steps = abstandSteps(A, B, { root: "int", unit: c.unit }, intro);
  steps.push(vsCheck(rng, subV(B, A)));
  return { intro, steps, context: `abstand3-${c.id}` };
}
reg("raum-abstand", abstandLv1, abstandLv2, abstandLv3);

// ===========================================================================
// 4. raum-spiegeln

const PLANE_NAME = ["x₂x₃-Ebene", "x₁x₃-Ebene", "x₁x₂-Ebene"]; // Spiegelung an Ebene: Koordinate k wechselt
const flip = (P: readonly number[], ks: number[]): V3 => P.map((x, i) => (ks.includes(i) ? -x : x)) as V3;
const nzv = (rng: Rng, hi = 7) => randInt(rng, 1, hi) * (coin(rng) ? 1 : -1);

function spiegelLv1(rng: Rng): Draft | null {
  const P: V3 = [nzv(rng), nzv(rng), nzv(rng)];
  const k = randInt(rng, 0, 2);
  const Q = flip(P, [k]);
  const plane = PLANE_NAME[k];
  const opts = AX.map((t, i) => ({ text: t, message: i !== k ? `Die ${plane} enthält die Achse ${t}${i === k ? "" : ""}: Punkte darin ändern ${t} nicht.`.replace(/^.*$/, `In der ${plane} liegt die Achse ${t} – diese Koordinate bleibt.`) : undefined, next: "Welche Koordinate fehlt im Namen der Ebene?" }));
  const s1 = step(`Der Punkt wird an der ${plane} gespiegelt. Welche Koordinate wechselt das Vorzeichen?`, [choiceFixedOpts(opts, k)], `P(${P.map(fm).join(" | ")}) wird an der ${plane} gespiegelt. Welche zwei Koordinaten bleiben gleich, weil ihre Achsen im Namen stehen?`, `${AX[k]} wechselt das Vorzeichen.`, [
    W("Ebene und Achsen", `Die ${plane} enthält die beiden Achsen aus ihrem Namen; die dritte Koordinate gibt den Abstand zur Ebene an.`, `${AX[k].replace("₁", "_{1}").replace("₂", "_{2}").replace("₃", "_{3}")}\\mapsto -${AX[k].replace("₁", "_{1}").replace("₂", "_{2}").replace("₃", "_{3}")}`),
  ]);
  const wrongs: Wrong[] = [
    { v: flip(P, [0, 1, 2]), message: "Du hast alle drei Vorzeichen geändert – das wäre die Spiegelung am Ursprung.", next: "Bei einer Ebene wechselt nur die Koordinate, die senkrecht zur Ebene steht." },
    ...[0, 1, 2].filter((j) => j !== k).map((j): Wrong => ({ v: flip(P, [j]), message: `Die Koordinate ${AX[j]} liegt in der Ebene und bleibt unverändert.`, next: "Welche Achse steht senkrecht auf der Ebene?" })),
  ];
  const s2 = step("Gib den Bildpunkt P′ an.", [ptInput(Q, { name: "P'", wrongs })], `Aus $${texPt("P", P)}$ wird genau eine Koordinate negativ. Welche, und wie lautet der Bildpunkt?`, `P′(${Q.map(fm).join(" | ")})`, [
    W("Spiegeln", `Nur ${AX[k]} wechselt das Vorzeichen.`, `${texPt("P", P)}\\ \\mapsto\\ ${texPt("P'", Q)}`),
  ]);
  s2.hintRetry = `Nur ${AX[k]} wechselt das Vorzeichen; aus ${fm(P[k])} wird die Gegenzahl. Die beiden anderen Werte bleiben.`;
  const m = P.map(Math.abs);
  const skTask = sketch({ points: [{ at: P, label: "P", guides: "path" as const }], planes: [zeroPlane(k, m)] });
  const skSol = sketch({ points: [{ at: P, label: "P", guides: "path" as const }, { at: Q, label: "P′", color: "coral" as const, guides: "path" as const }], planes: [zeroPlane(k, m)], segments: [{ from: P, to: Q, dashed: true, color: "coral" }] });
  if (!skTask || !skSol) return null;
  s2.worked = [...(s2.worked ?? []), Wfig("Skizze", `Die ${plane} (grün) liegt genau in der Mitte zwischen P und P′: Beide haben denselben Abstand zur Ebene, auf verschiedenen Seiten.`, skSol)];
  return { intro: [{ t: "text", parts: [`Spiegle den Punkt P an der ${plane}.`] }, mt(texPt("P", P)), unkeyed(skTask)], steps: [s1, s2], context: `spiegel1-${k}` };
}
function choiceFixedOpts(opts: { text: string; message?: string; next?: string }[], right: number): Content {
  return { t: "choice", options: opts.map((o) => o.text), answer: [right], mistakes: opts.map((o, i) => (i !== right && o.message ? { option: i, message: o.message, ...(o.next ? { next: o.next } : {}), row: 0, short: o.message } : null)).filter((m): m is NonNullable<typeof m> => !!m) };
}

function spiegelLv2(rng: Rng): Draft | null {
  const P: V3 = [nzv(rng), nzv(rng), nzv(rng)];
  const origin = coin(rng);
  let Q: V3, flips: number[], task: string, where: string;
  if (origin) { flips = [0, 1, 2]; task = "Spiegle den Punkt P am Ursprung."; where = "Ursprung"; Q = flip(P, flips); }
  else {
    const k = randInt(rng, 0, 2);
    flips = [0, 1, 2].filter((j) => j !== k);
    task = `Spiegle den Punkt P an der ${AX[k]}-Achse.`; where = `${AX[k]}-Achse`; Q = flip(P, flips);
  }
  const optsM = AX.map((t, i) => {
    const should = flips.includes(i);
    return {
      text: t,
      message: should ? `${t} muss mitgewählt werden: ${origin ? "Beim Ursprung wechseln alle Vorzeichen." : "Bei einer Achse wechseln die Koordinaten, die nicht in Achsenrichtung liegen."}` : `${t} bleibt unverändert: Die Achse liegt in dieser Richtung.`,
      next: origin ? "Der Ursprung liegt in keiner Achsenrichtung." : "Welche Koordinate zeigt in Richtung der Achse?",
    };
  });
  const s1 = step("Welche Koordinaten wechseln beim Spiegeln das Vorzeichen? Wähle alle.", [multiFix(optsM, flips)], origin ? `P(${P.map(fm).join(" | ")}) wird am Ursprung gespiegelt: Was wird aus dem Vorzeichen der ${AX[0]}-Koordinate (${fm(P[0])}), und was aus ${AX[1]} und ${AX[2]}?` : `P(${P.map(fm).join(" | ")}) wird an der ${where} gespiegelt. Welche Koordinate zeigt in Achsenrichtung?`, flips.map((k) => AX[k]).join(", "), [
    W("Regel", origin ? "Alle drei Koordinaten wechseln das Vorzeichen." : `Die ${where} bleibt fest: Die Koordinate in Achsenrichtung bleibt, die beiden anderen wechseln das Vorzeichen.`),
  ]);
  const wrongs: Wrong[] = origin
    ? [0, 1, 2].map((j): Wrong => ({ v: flip(P, [j]), message: "Beim Ursprung wechseln alle drei Koordinaten, nicht nur eine.", next: "Der Ursprung liegt in keiner Achsenrichtung." }))
    : [{ v: flip(P, [0, 1, 2]), message: "Du hast alle drei Vorzeichen geändert – das wäre die Spiegelung am Ursprung.", next: "Die Koordinate in Achsenrichtung bleibt." }, { v: flip(P, [[0, 1, 2].find((j) => !flips.includes(j))!]), message: "Das wäre die Spiegelung an einer Ebene. Bei einer Achse bleibt die Koordinate in Achsenrichtung, die anderen wechseln.", next: "Welche Koordinaten ändern sich bei der Spiegelung an einer Achse?" }];
  const s2 = step("Gib den Bildpunkt P′ an.", [ptInput(Q, { name: "P'", wrongs })], `Drehe bei P(${P.map(fm).join(" | ")}) die Vorzeichen der gewählten Koordinaten um. Welcher Punkt entsteht?`, `P′(${Q.map(fm).join(" | ")})`, [
    W("Spiegeln", `${flips.map((k) => AX[k]).join(", ")} wechseln das Vorzeichen.`, `${texPt("P", P)}\\ \\mapsto\\ ${texPt("P'", Q)}`),
  ]);
  s2.hintRetry = origin
    ? `Drehe alle drei Vorzeichen um; aus ${fm(P[0])} wird die Gegenzahl. Die beiden anderen Stellen genauso.`
    : `Drehe die beiden Vorzeichen um, deren Achsen nicht in der ${where} liegen; aus ${fm(P[flips[0]])} wird die Gegenzahl. Die andere Stelle genauso.`;
  const m = P.map(Math.abs);
  const O: V3 = [0, 0, 0];
  const mirror = origin
    ? { points: [{ at: O, label: "O", hollow: true }], segs: [] as { from: V3; to: V3; dashed: boolean; color: "coral" }[], solSegs: [{ from: P, to: O, dashed: true, color: "coral" as const }, { from: O, to: Q, dashed: true, color: "coral" as const }] }
    : null;
  const axisK = origin ? -1 : [0, 1, 2].find((j) => !flips.includes(j)) as number;
  const axisLine = origin ? [] : [{ p: O, u: [0, 1, 2].map((j) => (j === axisK ? 1 : 0)) as V3, range: [-m[axisK] - 0.5, m[axisK] + 0.5] as [number, number], color: "accent" as const }];
  const skTask = sketch({ points: [{ at: P, label: "P", guides: "path" as const }, ...(mirror?.points ?? [])], lines: axisLine });
  const skSol = sketch({ points: [{ at: P, label: "P", guides: "path" as const }, { at: Q, label: "P′", color: "coral" as const, guides: "path" as const }, ...(mirror?.points ?? [])], lines: axisLine, segments: mirror ? mirror.solSegs : [{ from: P, to: Q, dashed: true, color: "coral" }] });
  if (!skTask || !skSol) return null;
  s2.worked = [...(s2.worked ?? []), Wfig("Skizze", origin ? "Der Ursprung liegt genau in der Mitte zwischen P und P′." : `Die ${where} (grün) bleibt fest; P′ liegt auf der anderen Seite der Achse, auf gleicher Höhe.`, skSol)];
  return { intro: [{ t: "text", parts: [task] }, mt(texPt("P", P)), unkeyed(skTask)], steps: [s1, s2], context: `spiegel2-${origin ? "ursprung" : "achse"}` };
}
function multiFix(opts: { text: string; message?: string; next?: string }[], right: number[]): Content {
  return { t: "choice", options: opts.map((o) => o.text), answer: [...right].sort(), multiple: true, mistakes: opts.map((o, i) => (o.message ? { option: i, message: o.message, ...(o.next ? { next: o.next } : {}), row: 0, short: o.message } : null)).filter((m): m is NonNullable<typeof m> => !!m) };
}

function spiegelLv3(rng: Rng): Draft | null {
  const back = rng() < 0.3;
  const X: V3 = [randInt(rng, -6, 6), randInt(rng, -6, 6), randInt(rng, -6, 6)];
  const Z: V3 = [randInt(rng, -4, 4), randInt(rng, -4, 4), randInt(rng, -4, 4)];
  if (X.join() === Z.join()) return null;
  const XZ = subV(Z, X), Y = addV(Z, XZ);
  const nx = back ? "P'" : "P", ny = back ? "P" : "P'";
  const nxs = back ? "P′" : "P", nys = back ? "P" : "P′";
  const opts = [
    { text: back ? "Z ist die Mitte der Strecke PP′" : "Z ist die Mitte der Strecke PP′" },
    { text: "P′ ist die Mitte der Strecke PZ", message: "Bei der Spiegelung an Z ist Z der Mittelpunkt, nicht P′.", next: "Z bleibt fest: Es liegt genau in der Mitte zwischen Punkt und Bildpunkt." },
    { text: "P ist die Mitte der Strecke ZP′", message: "Bei der Spiegelung an Z ist Z der Mittelpunkt, nicht P.", next: "Z bleibt fest: Es liegt genau in der Mitte zwischen Punkt und Bildpunkt." },
  ];
  const s1 = step("Wie hängen P, Z und P′ bei einer Punktspiegelung an Z zusammen?", [choiceOf(rng, opts[0].text, opts.slice(1).map((o) => ({ ...o, short: o.message })))], `Z(${Z.map(fm).join(" | ")}) bewegt sich bei der Punktspiegelung nicht. Welche Lage hat Z auf der Strecke von P zu P′?`, "Z ist die Mitte von PP′.", [W("Punktspiegelung", "Z ist der Mittelpunkt der Strecke zwischen Punkt und Bildpunkt.", `\\vec{z}=\\frac{1}{2}\\left(\\vec{p}+\\vec{p}\\,'\\right)`)]);
  const s2 = step(`Bestimme den Verbindungsvektor von ${nxs} nach Z.`, [vecInput(XZ, { lead: `\\overrightarrow{${nx}Z}=`, wrongs: [{ v: negV(XZ), message: `Du hast ${nxs} − Z gerechnet; die Spitze Z steht vorn.`, next: `Der Pfeil beginnt in ${nxs} und endet in Z.` }, { v: addV(X, Z), message: "Das ist die Summe der Punkte; für den Verbindungsvektor wird subtrahiert." }] })], `Der Pfeil beginnt in $${texPt(nxs, X)}$ und endet in $${texPt("Z", Z)}$. Welche der 3 Koordinaten ziehst du ab?`, `${nxs}Z = (${XZ.map(fm).join(" | ")})ᵀ`, [
    W("Spitze minus Fuß", `Der Pfeil beginnt in ${nxs} und endet in Z.`, `\\overrightarrow{${nx}Z}=\\vec{z}-\\vec{${back ? "p'" : "p"}}=${texVec(Z)}-${texVec(X)}=${texVec(XZ)}`),
  ]);
  s2.hintRetry = `Rechne in x₁ zuerst Z minus ${nxs}: ${fm(Z[0])} − (${fm(X[0])}). Die anderen beiden Komponenten genauso.`;
  const s3 = step(`Bestimme den Bildpunkt ${nys}.`, [ptInput(Y, { name: ny, wrongs: [{ v: XZ, message: `Das ist der Vektor ${nxs}Z – gesucht ist ein Punkt.`, next: "Gehe von Z aus noch einmal um denselben Vektor weiter." }, { v: X, message: `Das ist wieder ${nxs}. Von Z aus musst du noch einmal denselben Weg gehen.`, next: `Z ist die Mitte: ${nys} liegt auf der anderen Seite von Z.` }, { v: addV(X, Z), message: "Du hast die Punkte addiert. Gehe von Z aus um den Vektor weiter." }] })], `$${texPt("Z", Z)}$ ist die Mitte zwischen ${nxs} und ${nys}. Wie kommst du von ${nxs}Z aus zu ${nys}?`, `${nys}(${Y.map(fm).join(" | ")})`, [
    W("Weiter von Z", `Z ist die Mitte: ${nys} entsteht, wenn man von Z aus noch einmal um ${nxs}Z weitergeht.`, `\\vec{${back ? "p" : "p'"}}=\\vec{z}+\\overrightarrow{${nx}Z}=${texVec(Z)}+${texVec(XZ)}=${texCol([0, 1, 2].map((i) => sumTex(Z[i], XZ[i])))}=${texVec(Y)}`),
    W("Probe", "Z liegt in der Mitte zwischen den beiden Punkten.", `\\frac{${tn(X[0])}+${tp(Y[0])}}{2}=${tn(midV(X, Y)[0])}=z_{1}`),
  ]);
  s3.hintRetry = `Addiere in x₁ zu Z die erste Komponente des Weges ${nxs}Z. Die anderen beiden Stellen genauso.`;
  const nameX = back ? "P′" : "P", nameY = back ? "P" : "P′";
  const skTask = sketch({ points: [{ at: X, label: nameX }, { at: Z, label: "Z", color: "accent" as const }], segments: [{ from: X, to: Z, dashed: true }] });
  const skSol = sketch({ points: [{ at: X, label: nameX }, { at: Z, label: "Z", color: "accent" as const }, { at: Y, label: nameY, color: "coral" as const }], segments: [{ from: X, to: Z, dashed: true }, { from: Z, to: Y, dashed: true, color: "coral" as const }] });
  if (!skTask || !skSol) return null;
  s3.worked = [...(s3.worked ?? []), Wfig("Skizze", `Z liegt genau in der Mitte zwischen ${nameX} und ${nameY}: Die beiden Strecken sind gleich lang und liegen auf einer Geraden.`, skSol)];
  return { intro: [{ t: "text", parts: [back ? "Der Punkt P wurde an Z gespiegelt (Punktspiegelung). Bekannt sind Z und der Bildpunkt P′. Bestimme P." : "Der Punkt P wird an Z gespiegelt (Punktspiegelung). Bestimme den Bildpunkt P′."] }, mt(`${texPt(nx, X)},\\quad ${texPt("Z", Z)}`), unkeyed(skTask)], steps: [s1, s2, s3], context: `spiegel3-${back ? "rueck" : "vor"}` };
}
reg("raum-spiegeln", spiegelLv1, spiegelLv2, spiegelLv3);

// ===========================================================================
// 5. raum-eckpunkte

function cuboidV(A: V3, a: number, b: number, c: number): Record<string, V3> {
  const B = addV(A, [a, 0, 0]), D = addV(A, [0, b, 0]);
  const C = addV(B, [0, b, 0]);
  const up = (P: V3): V3 => addV(P, [0, 0, c]);
  return { A, B, C, D, E: up(A), F: up(B), G: up(C), H: up(D) };
}
const HINT: Record<string, string> = {
  B: "B liegt von A aus nur in x₁-Richtung.", C: "C liegt von A aus in x₁- und x₂-Richtung, aber nicht höher.", D: "D liegt von A aus nur in x₂-Richtung.",
  E: "E liegt senkrecht über A.", F: "F liegt senkrecht über B.", G: "G liegt senkrecht über C.", H: "H liegt senkrecht über D.",
};
const HOW: Record<string, string> = {
  B: "B=A+a\\cdot\\vec{e}_{1}", C: "C=A+a\\cdot\\vec{e}_{1}+b\\cdot\\vec{e}_{2}", D: "D=A+b\\cdot\\vec{e}_{2}", E: "E=A+c\\cdot\\vec{e}_{3}", F: "F=B+c\\cdot\\vec{e}_{3}", G: "G=C+c\\cdot\\vec{e}_{3}", H: "H=D+c\\cdot\\vec{e}_{3}",
};
function figOf(V: Record<string, V3>, given: string[], names: string[]): Content {
  const lo: V3 = [0, 1, 2].map((i) => Math.min(...Object.values(V).map((p) => p[i]))) as V3;
  const hi: V3 = [0, 1, 2].map((i) => Math.max(...Object.values(V).map((p) => p[i]))) as V3;
  return space({ segments: box3(lo, hi), points: names.map((n) => ({ at: V[n], label: n, ...(given.includes(n) ? { color: "coral" as const } : {}) })) });
}
const CONV = "Quader ABCDEFGH: Grundfläche ABCD, alle Kanten parallel zu den Achsen; B liegt von A aus in x₁-Richtung, D in x₂-Richtung, E über A, F über B, G über C, H über D.";

function vertexSteps(V: Record<string, V3>, targets: string[], opts: { edge?: "abc" | "a"; abc?: V3 } = {}, known: string[] = ["A", "G"]) {
  const steps = [];
  if (opts.edge === "abc" && opts.abc) {
    const [a, b, c] = opts.abc;
    const sEdge = step("Bestimme die Kantenlängen aus den Koordinaten von A und G.", [mx().t("a=").num(Math.abs(a), Math.abs(V.A[0] + V.G[0]) === Math.abs(a) ? [] : [pm(cl(V.A[0] + V.G[0]), "Du hast die Koordinaten addiert; die Kantenlänge ist die Differenz.", "Länge einer Kante = Differenz der Koordinaten in dieser Richtung.", "Subtrahiere die x₁-Koordinaten von A und G.", 0, undefined, "eck.summe")], { width: 3, accept: `x = ${Math.abs(a)} or x = ${-Math.abs(a)}` }).t(",\\quad b=").num(Math.abs(b), [], { width: 3, accept: `x = ${Math.abs(b)} or x = ${-Math.abs(b)}` }).t(",\\quad c=").num(Math.abs(c), [], { width: 3, accept: `x = ${Math.abs(c)} or x = ${-Math.abs(c)}` }).done()], `A(${V.A.map(fm).join(" | ")}) und G(${V.G.map(fm).join(" | ")}) sind bekannt. Wie groß ist der Unterschied in x₁-Richtung?`, `a = ${Math.abs(a)}, b = ${Math.abs(b)}, c = ${Math.abs(c)}`, [
      W("Differenzen", "A und G liegen an gegenüberliegenden Ecken: Jede Kante ist der Unterschied einer Koordinate.", `a=\\left|${diffTex(V.G[0], V.A[0])}\\right|=${tn(Math.abs(a))},\\ b=\\left|${diffTex(V.G[1], V.A[1])}\\right|=${tn(Math.abs(b))},\\ c=\\left|${diffTex(V.G[2], V.A[2])}\\right|=${tn(Math.abs(c))}`),
    ]);
    sEdge.hintRetry = `Subtrahiere in x₁ die Koordinaten von A und G. Das Vorzeichen lässt du weg, weil es um eine Länge geht.`;
    steps.push(sEdge);
  }
  const parts: ReturnType<typeof step>[] = [];
  for (const t of targets) {
    const wrongs: Wrong[] = Object.keys(V).filter((n) => n !== t && !V[n].every((x, i) => x === V[t][i])).map((n) => ({ v: V[n], message: `Diese Koordinate passt zu ${n}, nicht zu ${t}.`, next: HINT[t], why: `Die Koordinaten gehören zur Ecke ${n}. Für ${t} gilt: ${HINT[t]}`, short: `Richtig: ${t}(${V[t].map(fm).join(" | ")})`, tag: "Falsche Ecke" }));
    parts.push(step(`Bestimme die Koordinaten von ${t}.`, [ptInput(V[t], { name: t, wrongs })], `Vergleiche ${known[0]}(${V[known[0]].map(fm).join(" | ")}) mit ${known[1]}(${V[known[1]].map(fm).join(" | ")}): Welche Kante führt zu ${t}?`, `${t}(${V[t].map(fm).join(" | ")})`, [
      W("Lage von " + t, HINT[t], HOW[t]),
      W("Rechnen", "Kantenlänge in der passenden Richtung addieren (bzw. subtrahieren, wenn die Kante gegen die Achse zeigt).", `${t}=${texPt("", V[t])}`),
    ]));
  }
  // unabhängige gleichartige Schritte: alle gesuchten Ecken in EINEM Schritt
  const sAll = step(`Bestimme die Koordinaten von ${targets.slice(0, -1).join(", ")} und ${targets[targets.length - 1]}.`, parts.flatMap((x) => x.content), `Vergleiche $${texPt(known[0], V[known[0]])}$ und $${texPt(known[1], V[known[1]])}$: Welche 3 Kantenlängen folgen daraus, und welche Kante führt zu ${targets.join(" und ")}?`, parts.map((x) => x.explanation).join(", "), parts.flatMap((x) => x.worked ?? []));
  const t0 = targets[0];
  const shownVals = [...V[known[0]], ...V[known[1]]];
  const diffs = [0, 1, 2].map((i) => V[t0][i] - V.A[i]);
  const ci = [0, 1, 2].find((i) => diffs[i] !== 0 && V.A[i] >= 0 && shownVals.includes(V[t0][i])) ?? [0, 1, 2].find((i) => diffs[i] !== 0);
  sAll.hintRetry = ci !== undefined
    ? `Beginne mit ${AX[ci]} von ${t0}: ${fm(V.A[ci])} + ${diffs[ci] < 0 ? `(${fm(diffs[ci])})` : fm(diffs[ci])}. Welche Zahl trägst du ein, und wie gehst du bei den anderen beiden Koordinaten vor?`
    : `Beginne mit der x₁-Koordinate von ${t0}: Addiere die passende Kantenlänge zur Koordinate von A. Die anderen beiden Koordinaten genauso.`;
  steps.push(sAll);
  return steps;
}

function eckLv1(rng: Rng): Draft | null {
  // Stufe 1: A liegt im Ursprung; die Kantenlängen sind paarweise verschieden (keine quadratische Fläche, kein Würfel),
  // damit im Schrägbild keine Ecken und Kanten aufeinanderfallen
  const a = randInt(rng, 2, 6), b = randInt(rng, 2, 6), c = randInt(rng, 2, 6);
  if (a === b || b === c || a === c) return null;
  const A: V3 = [0, 0, 0];
  const V = cuboidV(A, a, b, c);
  const targets = shuffle(rng, ["B", "C", "D", "E", "F", "H"]).slice(0, 3);
  const steps = vertexSteps(V, targets, { edge: "abc", abc: [a, b, c] });
  const fig = figOf(V, ["A", "G"], ["A", "B", "C", "D", "E", "F", "G", "H"]);
  if (!spaceOk(fig as never) || !spaceDistinct(fig as never) || !spaceClean(fig as never)) return null;
  return { intro: [{ t: "text", parts: [CONV + " Bekannt sind A und G."] }, mt(`${texPt("A", V.A)},\\quad ${texPt("G", V.G)}`), fig], steps: withFig(steps, fig, "Quader mit den bekannten Ecken A und G: Jede weitere Ecke entsteht aus den Kantenlängen in den drei Achsenrichtungen."), context: "eck1" };
}
function eckLv2(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Würfel aus A und C (Flächendiagonale)
    const a = randInt(rng, 2, 6) * (coin(rng) ? 1 : -1);
    const A = randPt(rng, -3, 3);
    const V = cuboidV(A, a, a, a);
    const figW = figOf(V, ["A", "C"], ["A", "B", "C", "D", "E", "F", "G", "H"]);
    if (!spaceOk(figW as never) || !spaceDistinct(figW as never)) return null;
    const sCubeEdge = step("Bestimme die Kantenlänge des Würfels aus A und C.", [mx().t("a=").num(Math.abs(a), [pm(cl(Math.abs(a) * 2), "A und C liegen an einer Flächendiagonale: In jeder Richtung geht man nur eine Kante weit.", "Von A nach C gehen die Koordinaten x₁ und x₂ jeweils um eine Kantenlänge weiter.", "Vergleiche die x₁-Koordinaten von A und C.", 0, undefined, "eck.diagonale")], { width: 3, accept: `x = ${Math.abs(a)} or x = ${-Math.abs(a)}` }).done()], `A(${V.A.map(fm).join(" | ")}) und C(${V.C.map(fm).join(" | ")}): Wie weit gehen beide in x₁-Richtung auseinander?`, `a = ${Math.abs(a)}`, [
      W("Flächendiagonale", "A und C liegen in der Grundfläche an gegenüberliegenden Ecken; x₁ und x₂ ändern sich je um eine Kante.", `\\left|${diffTex(V.C[0], V.A[0])}\\right|=${tn(Math.abs(a))}`),
    ]);
    sCubeEdge.hintRetry = `Subtrahiere in x₁ die Koordinaten von A und C. Das Vorzeichen lässt du weg, weil es um eine Länge geht.`;
    const steps = [sCubeEdge, ...vertexSteps(V, shuffle(rng, ["E", "G", "D", "B", "F", "H"]).slice(0, 3), {}, ["A", "C"])];
    return { intro: [{ t: "text", parts: [`Würfel ABCDEFGH: Grundfläche ABCD, Kanten parallel zu den Achsen; B liegt von A aus in x₁-Richtung, D in x₂-Richtung, E über A. Bekannt sind A und C.`] }, mt(`${texPt("A", V.A)},\\quad ${texPt("C", V.C)}`), figW], steps: withFig(steps, figW, "Würfel mit den bekannten Ecken A und C: Aus der Flächendiagonale folgt die Kantenlänge, daraus alle weiteren Ecken."), context: "eck2-wuerfel" };
  }
  // Quader mit Ecke G im Ursprung, alle Kanten gegen die Achsen
  const a = -randInt(rng, 2, 6), b = -randInt(rng, 2, 6), c = -randInt(rng, 2, 6);
  const G: V3 = [0, 0, 0];
  const A: V3 = [-a, -b, -c];
  const V = cuboidV(A, a, b, c);
  if (!V.G.every((x) => x === 0)) return null;
  const targets = shuffle(rng, ["B", "C", "D", "E", "F", "H"]).slice(0, 3);
  const steps = vertexSteps(V, targets, { edge: "abc", abc: [Math.abs(a), Math.abs(b), Math.abs(c)] });
  void G;
  const figQ = figOf(V, ["A", "G"], ["A", "B", "C", "D", "E", "F", "G", "H"]);
  if (!spaceOk(figQ as never) || !spaceDistinct(figQ as never)) return null;
  return { intro: [{ t: "text", parts: [CONV + " Bekannt sind A und G; G ist der Ursprung."] }, mt(`${texPt("A", V.A)},\\quad ${texPt("G", V.G)}`), figQ], steps: withFig(steps, figQ, "Quader mit G im Ursprung: Die Kanten führen von A aus in die negativen Achsenrichtungen."), context: "eck2-quader-negativ" };
}
function eckLv3(rng: Rng): Draft | null {
  const half = rng() < 0.25;
  const a = half ? 2 * randInt(rng, 1, 3) + 1 : 2 * randInt(rng, 1, 4);
  const b = 2 * randInt(rng, 1, 4);
  const h = randInt(rng, 2, 6);
  const A = randPt(rng, -2, 3);
  const C = addV(A, [a, b, 0]);
  const B = addV(A, [a, 0, 0]), D = addV(A, [0, b, 0]);
  const Mid = midV(A, C), S = addV(Mid, [0, 0, h]);
  const names = ["A", "B", "C", "D", "S"];
  const P: Record<string, V3> = { A, B, C, D, S };
  const fig = space({
    segments: [
      { from: A, to: B, dashed: true }, { from: B, to: C }, { from: C, to: D }, { from: D, to: A, dashed: true },
      { from: A, to: S, dashed: true }, { from: B, to: S }, { from: C, to: S }, { from: D, to: S },
    ],
    points: names.map((n) => ({ at: P[n], label: n, ...(["A", "C"].includes(n) ? { color: "coral" as const } : {}) })),
  });
  if (!spaceOk(fig as never) || !spaceDistinct(fig as never) || !spaceClean(fig as never)) return null;
  const s1 = step("Bestimme den Mittelpunkt M der Grundfläche (Schnittpunkt der Diagonalen).", [ptInput(Mid, { name: "M", wrongs: [{ v: C, message: "Das ist die Ecke C. Der Mittelpunkt liegt in der Mitte der Diagonale AC.", next: "Mittelwert der Koordinaten von A und C." }, { v: addV(A, C), message: "Du hast die Koordinaten addiert, aber nicht durch 2 geteilt." }] })], `A(${A.map(fm).join(" | ")}) und C(${C.map(fm).join(" | ")}) sind die Enden der Diagonale. Welche Zahl liegt in x₁ genau in der Mitte?`, `M(${Mid.map(fm).join(" | ")})`, [
    W("Mitte der Diagonale", "Die Diagonalen eines Rechtecks halbieren sich.", `M=\\left(${[0, 1, 2].map((i) => `\\frac{${sumTex(A[i], C[i])}}{2}`).join("\\,|\\,")}\\right)=${texPt("", Mid)}`),
  ]);
  s1.hintRetry = `Addiere zuerst die x₁-Werte: ${fm(A[0])} + (${fm(C[0])}) = ${fm(A[0] + C[0])}. Halbiere diese Summe dann.`;
  const s2 = step(`Bestimme die Spitze S. Sie liegt ${h} Längeneinheiten senkrecht über M.`, [ptInput(S, { name: "S", wrongs: [{ v: addV(C, [0, 0, h]), message: "Die Spitze liegt über der Mitte der Grundfläche, nicht über C.", next: "Gehe von M aus senkrecht nach oben." }, { v: addV(A, [0, 0, h]), message: "Die Spitze liegt über der Mitte der Grundfläche, nicht über A.", next: "Gehe von M aus senkrecht nach oben." }, { v: Mid, message: "Das ist M. Die Spitze liegt noch höher.", next: "Addiere die Höhe zur x₃-Koordinate." }] })], `$${texPt("M", Mid)}$ liegt in der Grundfläche. Wie verändert sich die x₃-Koordinate, wenn du ${h} Längeneinheiten nach oben gehst?`, `S(${S.map(fm).join(" | ")})`, [
    W("Senkrecht nach oben", "Nur die x₃-Koordinate ändert sich.", `S=M+${tn(h)}\\cdot\\vec{e}_{3}=${texPt("", Mid)}+${tn(h)}\\cdot\\vec{e}_{3}=${texPt("", S)}`),
  ]);
  s2.hintRetry = `Nur die x₃-Koordinate ändert sich: ${fm(Mid[2])} + ${h}. x₁ und x₂ bleiben wie bei M.`;
  const t = pick(rng, ["B", "D"]);
  const s3 = step(`Bestimme die Ecke ${t}.`, [ptInput(P[t], { name: t, wrongs: [{ v: C, message: `Das ist C, nicht ${t}.`, next: HINT[t] }, { v: t === "B" ? D : B, message: `Das ist ${t === "B" ? "D" : "B"}, nicht ${t}.`, next: HINT[t] }] })], `$${texPt("A", A)}$ und $${texPt("C", C)}$ sind bekannt. Welche Kante führt von A zu ${t}?`, `${t}(${P[t].map(fm).join(" | ")})`, [
    W("Lage von " + t, HINT[t], HOW[t]),
    W("Rechnen", "Kantenlänge aus A und C ablesen.", `${t}=${texPt("", P[t])}`),
  ]);
  {
    const ax = t === "B" ? 0 : 1;
    s3.hintRetry = `Von A aus ändert sich nur ${AX[ax]}: Addiere die Kantenlänge bis ${t} zur ${AX[ax]}-Koordinate von A. Die anderen Koordinaten bleiben wie bei A.`;
  }
  const steps = [s1, s2, s3];
  const intro: Content[] = [{ t: "text", parts: [`Eine Pyramide hat die rechteckige Grundfläche ABCD (Kanten parallel zu den Achsen, B von A aus in x₁-Richtung, D in x₂-Richtung) und die Spitze S. Bekannt sind A und C.`] }, mt(`${texPt("A", A)},\\quad ${texPt("C", C)}`), fig];
  if (!half) {
    const e2 = (a * a + b * b) / 4 + h * h;
    if (!Number.isInteger(e2) || isSquare(e2)) return null;
    const [k, m] = splitRoot(e2);
    const lenF = mx().t("\\left|\\overrightarrow{AS}\\right|=").num(k, [], { width: 3 }).t("\\sqrt{").num(m, [], { width: 3 }).t("}").done();
    lenF.groups = [{ kind: "root", coef: 0, rad: 1, value: [k, m], simplify: "remark" }];
    const s4 = step("Berechne die Länge der Kante AS und vereinfache die Wurzel.", [lenF], `Bilde zuerst den Verbindungsvektor AS. Wie kommst du dann aus seinen 3 Komponenten zum Betrag?`, `|AS| = ${k === 1 ? "" : k}√${m}`, [
      W("Verbindungsvektor", "Spitze minus Fuß.", `\\overrightarrow{AS}=\\vec{s}-\\vec{a}=${texVec(S)}-${texVec(A)}=${texVec(subV(S, A))}`),
      W("Betrag", "Quadratsumme der Komponenten, Teilwurzel ziehen.", `\\left|\\overrightarrow{AS}\\right|=\\sqrt{${subV(S, A).map(sqT).join("+")}}=\\sqrt{${tn(e2)}}=${k === 1 ? "" : k}\\sqrt{${m}}`),
    ]);
    const comp0 = S[0] - A[0];
    s4.hintRetry = Math.abs(comp0) !== k && Math.abs(comp0) !== m
      ? `Rechne zuerst x₁ von AS: ${fm(S[0])} − (${fm(A[0])}) = ${fm(comp0)}. Quadriere dann alle drei Komponenten.`
      : `Rechne zuerst x₁ von AS: ${fm(S[0])} − (${fm(A[0])}). Quadriere dann alle drei Komponenten.`;
    const steps4 = [...steps, s4];
    return { intro, steps: withFig(steps4, fig, "Pyramide mit rechteckiger Grundfläche ABCD und Spitze S über dem Mittelpunkt M."), context: "eck3-pyramide" };
  }
  return { intro, steps: withFig(steps, fig, "Pyramide mit rechteckiger Grundfläche ABCD und Spitze S über dem Mittelpunkt M."), context: "eck3-pyramide-halb" };
}
const sqT = (x: number) => `${tp(x)}^{2}`;
reg("raum-eckpunkte", eckLv1, eckLv2, eckLv3);
