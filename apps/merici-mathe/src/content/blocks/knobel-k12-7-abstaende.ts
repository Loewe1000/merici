// Qualifikationsphase · Kapitel 7 (Abstände und Winkel, eA) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen:
// Zahlenlücken mit accept und distinct, Vektoren mit Winkelregel (vec angle), Koordinatengleichung mit Regel (coordEq).
// Muster: erst vermuten (Auswahl ohne Wertung), dann prüfen. Bilder: Skizze (Querschnitt), Schrägbild, 3D.

import type { BlockDef, Content, MathContent, NumberGap, Rng, Step } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, blk, mt, mx, text, tn, texPl, texPt, texVec, texLine, vecInput, ptInput, pick, randInt, randV, retry, shuffle,
  addV, subV, mulV, dotV, normV, n2V, isZeroV, gcdV, primitivePl, plFromNormal, permSign, selGap, N, type Pl, type V3,
} from "./util-k12-k6";
import { coord3Lint, project3 } from "@schule/luecken/src/ui/content/coord3Layout";
import { S, wl, mr, cl } from "./util-knobel-k12b";

const sub = (i: number) => "₁₂₃"[i];
const rnd1 = (x: number) => Math.round(x * 10) / 10;
const par = (x: number) => (x < 0 ? `(${tn(x)})` : tn(x));
/** linke Seite der Ebenengleichung als TeX */
const lhs = (n: V3) => texPl({ n, d: 0 }, "").replace(/=.*$/, "");

/** Vermutung ohne Wertung: jede Wahl gilt, der nächste Schritt zeigt, was stimmt */
function guess(question: string, content: Content[], options: string[], richtig: number): Step {
  return S(`Vermute zuerst: ${question}`, [...content, { t: "choice", options, answer: [richtig], free: true }],
    "Hier gibt es keine falsche Antwort. Stell dir die Lage im Raum vor.", "Wähle das, was dir am wahrscheinlichsten scheint.", [
      wl("Vermutung", "Jede Vermutung ist erlaubt. Im nächsten Schritt prüfst du sie."),
    ]);
}

/** Punkt mit einer Lücke an der Stelle axis und Nullen sonst: P(☐ | 0 | 0) */
function axisPt(name: string, axis: number, g: NumberGap): MathContent {
  const f = mx().t(`${name}\\left(`);
  for (let i = 0; i < 3; i++) { if (i) f.t("\\,|\\,"); if (i === axis) f.gap(g); else f.t("0"); }
  return f.t("\\right)").done("left");
}

/** Rechte Seite einer Ebene mit gegebenen Koeffizienten: name: n·x = ☐ */
function rhsEq(name: string, n: V3, g: NumberGap): MathContent {
  return mx().t(`\\begin{aligned}${name}\\colon\\ &${lhs(n)}=`).gap(g).t("\\end{aligned}").done("left");
}

type Items = Extract<Content, { t: "sketch" }>["items"];
/** Querschnitt (schematisch): Ebenen als Linien, Achse schräg dazu */
function crossSection(lines: { y1: number; y2: number; label: string; color?: "accent" | "coral" | "muted" }[], axis: string, senkrecht = false): Content {
  const items: Items = lines.map((l): Items[number] => ({ k: "line", from: [2, l.y1], to: [17, l.y2], label: l.label, color: l.color, thick: true }));
  if (senkrecht) {
    // Pfeil senkrecht zu den (parallelen) Linien, mit rechtem Winkel an der ersten
    const m = (lines[0].y2 - lines[0].y1) / 15, x0 = 11, h = 11 / Math.hypot(m, 1);
    const from: [number, number] = [x0, 0.5], to: [number, number] = [rnd1(x0 - m * h), rnd1(0.5 + h)];
    // Schnittpunkt des Pfeils x = x0 − m·(y − 0,5) mit der ersten Linie y = y1 + m·(x − 2)
    const sx = (x0 - m * (lines[0].y1 - 2 * m - 0.5)) / (1 + m * m), sy = lines[0].y1 + m * (sx - 2);
    const at: [number, number] = [rnd1(sx), rnd1(sy)];
    items.push({ k: "line", from, to, arrow: true, label: axis, side: "right" }, { k: "angle", at, a: [rnd1(sx + 3), rnd1(sy + 3 * m)], b: to, right: true });
  } else items.push({ k: "line", from: [7, 0.5], to: [14, 11.5], arrow: true, label: axis, side: "right" });
  return { t: "sketch", width: 20, height: 12, alt: `Querschnitt, nicht maßstäblich: die Ebenen ${lines.map((l) => l.label).join(" und ")} als Linien, quer dazu die ${axis}.`, items };
}

// ===========================================================================
// knobel-abstand-seiten: Punkte und Ebenen mit vorgegebenem Abstand

const N3 = (rng: Rng): V3 => permSign(rng, [1, 2, 2]);

/** Stufe 1: zwei Achsenpunkte im Abstand k, dann der eine Punkt, der auch zur parallelen Ebene F den Abstand m hat */
function seitenL1(rng: Rng): Draft {
  const n = N3(rng);
  const axis = pick(rng, [0, 1, 2].filter((i) => Math.abs(n[i]) === 1));
  const d = randInt(rng, -6, 9);
  const k = pick(rng, [2, 3, 4, 5]);
  const m = pick(rng, [1, 2, 3, 4, 5].filter((x) => x !== k));
  const E: Pl = { n, d };
  const t1 = (d + 3 * k) / n[axis], t2 = (d - 3 * k) / n[axis];
  const side = pick(rng, [1, -1]), t = side === 1 ? t1 : t2, other = side === 1 ? t2 : t1;
  const tau = pick(rng, [1, -1]);
  const dF = n[axis] * t - 3 * m * tau;
  if (dF === d) return seitenL1(rng);
  const F: Pl = { n, d: dF };
  const foot = d / n[axis];
  const cond = `x = ${t1} or x = ${t2}`;
  const g = (v: number): NumberGap => N(v, [mr(foot, "Dieser Punkt liegt selbst in E. Sein Abstand von E ist 0.", 0)], { width: 3, accept: cond, distinct: "p", acceptMessage: `Der Abstand dieses Punktes von E ist nicht ${k}.` });
  const given = mt(`\\begin{aligned}&${texPl(E)}\\end{aligned}`);
  const pic = crossSection([{ y1: 4, y2: 6, label: "E" }], `x${sub(axis)}-Achse`);
  const s1 = S(`Schatzsuche: Auf der x${sub(axis)}-Achse liegen zwei Punkte, die von E den Abstand ${k} haben. Finde beide.`,
    [given, pic, axisPt("P_1", axis, g(t1)), axisPt("P_2", axis, g(t2))],
    "Ein Punkt der Achse hat zwei Nullkoordinaten. Wie berechnest du den Abstand eines solchen Punktes von E?",
    "Der Betrag eines Ausdrucks lässt zwei Fälle zu. Welche zwei Gleichungen für die fehlende Koordinate ergeben sich?", [
      W("Abstandsformel", "Der Abstand eines Punktes von E ist der Betrag der Punktprobe geteilt durch den Betrag von n.", `d(P,E)=\\frac{\\left|\\vec{n}\\cdot\\vec{p}-d\\right|}{\\left|\\vec{n}\\right|}`),
      W("Betrag von n", "Der Normalenvektor hat einen ganzzahligen Betrag.", `\\left|\\vec{n}\\right|=\\sqrt{${n.map((x) => x * x).join("+")}}=3`),
      wl("Zwei Fälle", `Der Abstand ${k} bedeutet, dass der Betrag der Punktprobe ${3 * k} ist. Daraus folgen t = ${tn(t1)} und t = ${tn(t2)}.`),
    ]);
  const twoPlanes = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPl(F, "F")}\\end{aligned}`);
  const s2 = guess(`Wie viele Punkte der x${sub(axis)}-Achse haben von E den Abstand ${k} und gleichzeitig von F den Abstand ${m}?`, [twoPlanes], ["keiner", "genau einer", "zwei"], 1);
  const s3 = S(`Jetzt der Schatz: Finde den Punkt der x${sub(axis)}-Achse, der von E den Abstand ${k} und von F den Abstand ${m} hat.`,
    [twoPlanes, crossSection([{ y1: 4, y2: 6, label: "E" }, { y1: 7, y2: 9, label: "F", color: "muted" }], `x${sub(axis)}-Achse`), axisPt("S", axis, N(t, [mr(other, `Der Abstand von E stimmt, aber der Abstand von F ist dort nicht ${m}.`, 1)], { width: 3 }))],
    "Zwei Punkte erfüllen die erste Bedingung. Wie kannst du sie mit der zweiten prüfen?",
    "Berechne für beide Punkte aus dem ersten Schritt den Abstand von F.", [
      W("Kandidaten", `Nur die Punkte mit dem Abstand ${k} von E kommen in Frage.`, `t=${tn(t1)}\\ \\text{oder}\\ t=${tn(t2)}`),
      W("Probe mit F", `Nur für t = ${tn(t)} hat der Punkt von F den Abstand ${m}. Zwei parallele Ebenen lassen nur einen gemeinsamen Punkt zu.`, `\\frac{\\left|${tn(n[axis] * t)}-${par(dF)}\\right|}{3}=${m}`),
    ]);
  return { steps: [s1, s2, s3] };
}

/** Stufe 2: Punkte, die von zwei nicht parallelen Ebenen gleich weit entfernt sind, danach zwei parallele */
function seitenL2(rng: Rng): Draft {
  const { n1, n2, axis, d1, d2, p, q } = retry(() => {
    const n1 = N3(rng), n2 = N3(rng);
    const axis = randInt(rng, 0, 2);
    const a = n1[axis], b = n2[axis];
    if (Math.abs(a) === Math.abs(b)) return null;
    const d1 = randInt(rng, -12, 12), d2 = randInt(rng, -12, 12);
    const p = (d1 - d2) / (a - b), q = (d1 + d2) / (a + b);
    if (!Number.isInteger(p) || !Number.isInteger(q) || p === q || Math.abs(p) > 20 || Math.abs(q) > 20 || d1 === d2) return null;
    return { n1, n2, axis, d1, d2, p, q };
  });
  const E1: Pl = { n: n1, d: d1 }, E2: Pl = { n: n2, d: d2 };
  const a = n1[axis], b = n2[axis];
  const cond = `x = ${p} or x = ${q}`;
  const g = (v: number): NumberGap => N(v, [mr(d1 / a, "Dieser Punkt liegt in E₁. Sein Abstand von E₁ ist 0, von E₂ aber nicht.", 0)], { width: 3, accept: cond, distinct: "p", acceptMessage: "Dieser Punkt ist von E₁ und E₂ nicht gleich weit entfernt." });
  const given = mt(`\\begin{aligned}&${texPl(E1, "E_1")}\\\\&${texPl(E2, "E_2")}\\end{aligned}`);
  const pic = crossSection([{ y1: 3, y2: 8, label: "E₁" }, { y1: 8, y2: 3, label: "E₂", color: "muted" }], `x${sub(axis)}-Achse`);
  const s0 = guess(`Wie viele Punkte der x${sub(axis)}-Achse sind von E₁ und E₂ gleich weit entfernt?`, [given, pic], ["keiner", "einer", "zwei", "unendlich viele"], 2);
  const s1 = S(`Finde beide Punkte der x${sub(axis)}-Achse, die von E₁ und E₂ gleich weit entfernt sind.`,
    [given, axisPt("P_1", axis, g(p)), axisPt("P_2", axis, g(q))],
    "Beide Normalenvektoren haben denselben Betrag. Was muss dann für die beiden Punktproben gelten?",
    "Die Beträge der Punktproben sind gleich. Welche zwei Gleichungen ohne Betrag ergeben sich daraus?", [
      W("Gleiche Abstände", "Beide Normalenvektoren haben den Betrag 3. Darum müssen nur die Beträge der Punktproben gleich sein.", `\\left|${tn(a)}t-${par(d1)}\\right|=\\left|${tn(b)}t-${par(d2)}\\right|`),
      W("Fall 1", "Gleiche Vorzeichen in den Beträgen.", `\\begin{aligned}${tn(a)}t-${par(d1)}&=${tn(b)}t-${par(d2)}\\\\t&=${tn(p)}\\end{aligned}`),
      W("Fall 2", "Entgegengesetzte Vorzeichen.", `\\begin{aligned}${tn(a)}t-${par(d1)}&=-\\left(${tn(b)}t-${par(d2)}\\right)\\\\t&=${tn(q)}\\end{aligned}`),
    ]);
  const dP = d1 + 2 * a * pick(rng, [-3, -2, 2, 3]);
  const Fp: Pl = { n: n1, d: dP };
  const s2 = S(`Jetzt ist F parallel zu E₁. Wie viele Punkte der x${sub(axis)}-Achse sind von E₁ und F gleich weit entfernt?`,
    [mt(`\\begin{aligned}&${texPl(E1, "E_1")}\\\\&${texPl(Fp, "F")}\\end{aligned}`), text("Anzahl = ", N(1, [
      mr(2, "Bei parallelen Ebenen fällt ein Fall weg: Aus gleichen Vorzeichen folgt d₁ = d₂, das geht nicht.", 0),
      mr(0, "Zwischen den beiden Ebenen liegt eine Mittelebene. Trifft die Achse sie?", 0),
    ], { width: 2 }))],
    "Welche Ebene liegt von beiden gleich weit entfernt? Wie oft schneidet die Achse diese Ebene?",
    "Alle Punkte mit gleichem Abstand zu zwei parallelen Ebenen bilden eine einzige Ebene in der Mitte.", [
      W("Mittelebene", "Zwischen zwei parallelen Ebenen gibt es genau eine Mittelebene. Die Achse schneidet sie einmal, weil sie nicht parallel zu ihr ist.", "1"),
    ]);
  return { steps: [s0, s1, s2] };
}

/** Stufe 3: alle Ebenen, die von E1 doppelt so weit entfernt sind wie von E2: eine dazwischen, eine außerhalb */
function seitenL3(rng: Rng): Draft {
  const n = N3(rng);
  const D = pick(rng, [2, 3, 4, 5]) * pick(rng, [1, -1]);
  const d1 = randInt(rng, -6, 6);
  const d2 = d1 + 3 * D;
  const t1 = d1 + 2 * D, t2 = d1 + 6 * D;
  const E1: Pl = { n, d: d1 }, E2: Pl = { n, d: d2 };
  const cond = `x = ${t1} or x = ${t2}`;
  const mid = d1 + (3 * D) / 2;
  const given = mt(`\\begin{aligned}&${texPl(E1, "E_1")}\\\\&${texPl(E2, "E_2")}\\end{aligned}`);
  const pic = crossSection([{ y1: 2, y2: 4, label: "E₁" }, { y1: 6, y2: 8, label: "E₂", color: "muted" }], "Senkrechte", true);
  const s0 = guess("Wie viele Ebenen sind von E₁ doppelt so weit entfernt wie von E₂ (parallel zu beiden)?", [given, pic], ["genau eine", "genau zwei", "unendlich viele"], 1);
  const g = (v: number): NumberGap => N(v, [
    ...(Number.isInteger(mid) ? [mr(mid, "Diese Ebene liegt in der Mitte. Sie ist von E₁ und E₂ gleich weit entfernt.", 0)] : []),
    mr(d1 + D, "Von dieser Ebene ist E₂ doppelt so weit weg wie E₁. Es ist umgekehrt gefragt.", 0),
  ], { width: 3, accept: cond, distinct: "t", acceptMessage: "Diese Ebene ist von E₁ nicht doppelt so weit entfernt wie von E₂." });
  const s1 = S("Gib alle Ebenen T an, die parallel zu E₁ und E₂ sind und von E₁ doppelt so weit entfernt sind wie von E₂.",
    [given, rhsEq("T_1", n, g(t1)), rhsEq("T_2", n, g(t2))],
    "Die Ebene T kann zwischen E₁ und E₂ liegen. Wo kann sie noch liegen?",
    "Schreibe die Abstände mit der rechten Seite t von T auf. Zwischen den Beträgen steht der Faktor 2.", [
      W("Abstände", "Alle drei Ebenen haben denselben Normalenvektor. Darum vergleichst du nur die rechten Seiten.", `\\left|t-${par(d1)}\\right|=2\\cdot \\left|t-${par(d2)}\\right|`),
      W("Zwischen den Ebenen", "Liegt T dazwischen, teilt sie den Abstand im Verhältnis 2 : 1.", `t=${tn(d1)}+\\frac{2}{3}\\cdot ${par(3 * D)}=${tn(t1)}`),
      W("Außerhalb", "Liegt T hinter E₂, ist der Abstand zu E₁ doppelt, wenn E₂ genau in der Mitte zwischen E₁ und T liegt.", `t=${tn(d1)}+2\\cdot ${par(3 * D)}=${tn(t2)}`),
    ]);
  return { steps: [s0, s1] };
}

// ===========================================================================
// knobel-lot-weg: der kürzeste Weg von A über die Leitung g nach B

interface Eimer { P0: V3; k: number; u: V3; A: V3; B: V3; FA: V3; FB: V3; X: V3; p: number; q: number; len2: number }

/** Paare (s = p + q, Δ = |FB − FA|, p) mit ganzzahligem Fußpunkt und ganzzahligem Weg √(s² + Δ²) */
const PAIRS: [number, number, number][] = [[9, 12, 3], [9, 12, 6], [12, 9, 4], [12, 9, 8], [12, 16, 3], [12, 16, 9], [16, 12, 4], [16, 12, 12], [15, 20, 6], [15, 20, 9]];

/** Projektion (Winkel und Verkürzung der x₁-Achse), in der g möglichst zu keiner Achse parallel aussieht */
function eimerView(u: V3): { angle: number; depth: number; frei: number } {
  let best = { angle: 45, depth: Math.SQRT1_2, frei: -1 };
  for (const [angle, depth] of [[45, Math.SQRT1_2], [30, 0.5], [30, 0.7], [45, 0.5], [60, 0.7], [30, 1], [45, 1], [20, 0.8], [60, 1]]) {
    const axes = [project3([1, 0, 0], depth, angle), project3([0, 1, 0], depth, angle), project3([0, 0, 1], depth, angle)];
    const g = project3(u, depth, angle);
    const len = Math.hypot(...g);
    // kleinster Winkel (Grad) zwischen g und einer Achse im Bild
    const frei = Math.min(...axes.map((a) => (Math.acos(Math.min(1, Math.abs(a[0] * g[0] + a[1] * g[1]) / (Math.hypot(...a) * len))) * 180) / Math.PI));
    if (frei > best.frei + 0.5) best = { angle, depth, frei };
  }
  return best;
}

function eimerPic(u: V3, FA: V3, FB: V3, A: V3, B: V3): Extract<Content, { t: "coord3" }> {
  const d = dotV(subV(FB, FA), u) / n2V(u);
  const axisParallel = u.filter((x) => x !== 0).length === 1;
  const view = axisParallel ? {} : (({ angle, depth }) => ({ angle, depth }))(eimerView(u));
  return { t: "coord3", rotatable: true, numbers: false, ...view, lines: [{ p: FA, u, range: [Math.min(0, d) - 2, Math.max(0, d) + 2], label: "g" }], points: [{ at: A, label: "A", guides: "path" }, { at: B, label: "B", guides: "path" }] };
}

function eimerData(rng: Rng, level: 1 | 2 | 3): Eimer {
  return retry(() => {
    let u: V3, ea: V3, eb: V3, p: number, q: number, delta: number, P0: V3;
    if (level < 3) {
      const [s, D, pp] = pick(rng, PAIRS);
      p = pp; q = s - pp; delta = D * pick(rng, [1, -1]);
      const k = randInt(rng, 0, 2);
      const rest = shuffle(rng, [0, 1, 2].filter((i) => i !== k));
      const unit = (i: number, sg: number): V3 => { const v: V3 = [0, 0, 0]; v[i] = sg; return v; };
      u = unit(k, 1);
      const sa = pick(rng, [1, -1]);
      ea = unit(rest[0], sa);
      eb = level === 1 ? ea : unit(rest[1], pick(rng, [1, -1]));
      P0 = [0, 0, 0];
      for (const i of rest) P0[i] = randInt(rng, -2, 2);
    } else {
      u = pick(rng, [[1, 2, 2], [2, 1, 2], [2, 2, 1]] as V3[]);
      // alle Vektoren der Länge 3 senkrecht zu u
      const cands: V3[] = [];
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) if (a * a + b * b + c * c === 9 && a * u[0] + b * u[1] + c * u[2] === 0) cands.push([a, b, c]);
      const i = randInt(rng, 1, 3), j = randInt(rng, 1, 3);
      if (i === j) return null;
      ea = pick(rng, cands); eb = pick(rng, cands);
      if (Math.abs(dotV(ea, eb)) === 9) return null;
      p = 3 * i; q = 3 * j;
      delta = (i + j) * pick(rng, [1, -1]);
      P0 = randV(rng, -2, 2);
    }
    const tA = randInt(rng, -3, 3);
    const FA = addV(P0, mulV(u, tA)) as V3;
    const FB = addV(FA, mulV(u, delta)) as V3;
    // ea, eb: Einheitsvektoren (Stufe 1, 2) bzw. Vektoren der Länge 3 (Stufe 3)
    const len = level < 3 ? 1 : 3;
    const A = addV(FA, mulV(ea, p / len)) as V3, B = addV(FB, mulV(eb, q / len)) as V3;
    const X = addV(FA, mulV(u, (delta * p) / (p + q))) as V3;
    if (![...A, ...B, ...X].every((x) => Number.isInteger(x) && Math.abs(x) <= 24)) return null;
    if (coord3Lint(eimerPic(u, FA, FB, A, B)).some((m) => !m.startsWith("Hinweis"))) return null;
    const len2 = (p + q) ** 2 + delta * delta * n2V(u);
    // Stützpunkt von g: FA + k·u, weder F_A noch F_B noch X (sonst wäre ein Rechenschritt geschenkt)
    const k = pick(rng, [-3, -2, -1, 1, 2, 3].filter((x) => x !== delta && x !== (delta * p) / (p + q))); // auch nicht X selbst
    const stuetz = addV(FA, mulV(u, k));
    if (![...stuetz].every((x) => Math.abs(x) <= 24)) return null;
    return { P0: stuetz as V3, k, u, A, B, FA, FB, X, p, q, len2 };
  });
}

function eimerGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { P0, k, u, A, B, FA, FB, X, p, q, len2 } = eimerData(rng, level);
    const given = mt(`\\begin{aligned}&${texLine("g", P0, u)}\\\\&${texPt("A", A)}\\\\&${texPt("B", B)}\\end{aligned}`);
    const pic: Content = eimerPic(u, FA, FB, A, B);
    const story = "Lea läuft von A zur Wasserleitung g, füllt dort ihren Eimer und läuft weiter nach B.";
    const s0 = guess("An welcher Stelle der Leitung sollte Lea füllen?", [text(story), given, pic],
      ["näher bei dem Punkt, der dichter an g liegt", "näher bei dem Punkt, der weiter von g weg ist", "genau in der Mitte zwischen beiden (entlang g)"], 0);
    const half = addV(FA, mulV(subV(FB, FA), 0.5)) as V3;
    const wrongs = [
      { v: FA, message: "Dort ist der Weg von A zu g am kürzesten, aber der Weg danach nach B wird lang." },
      { v: FB, message: "Dort ist der Weg von g zu B am kürzesten, aber der Weg von A dorthin wird lang." },
      ...(half.every(Number.isInteger) ? [{ v: half, message: "Die Mitte wäre richtig, wenn A und B gleich weit von g entfernt wären. Sind sie das?" }] : []),
    ].filter((w) => !w.v.every((x, i) => x === X[i]));
    const s1 = S("An welchem Punkt X von g ist der ganze Weg A, X, B am kürzesten?",
      [given, pic, ptInput(X, { name: "X", wrongs })],
      "Wie weit sind A und B jeweils von g entfernt, und wo auf g liegen ihre nächsten Punkte?",
      "Drehe B um die Leitung g in eine Ebene mit A, auf die andere Seite. Jeder Weg bleibt gleich lang. Was ist dann der kürzeste Weg?", [
        W("Nächste Punkte", "Beim nächsten Punkt F von g steht die Verbindung senkrecht auf g. Setze F = P + t·u ein und löse nach t auf, für A und für B.", `\\begin{aligned}(\\vec{A}-\\vec{F})\\cdot\\vec{u}&=0\\\\t_A&=${tn(-k)}\\\\t_B&=${tn(dotV(subV(FB, P0), u) / n2V(u))}\\end{aligned}`),
        W("Abstände zu g", `Der nächste Punkt von g zu A ist F_A, zu B ist F_B. A ist ${p} von g entfernt, B ist ${q} entfernt.`, `\\begin{aligned}&${texPt("F_A", FA)}\\\\&${texPt("F_B", FB)}\\end{aligned}`),
        W("Drehen", "Beim Drehen von B um g bleibt jede Strecke XB gleich lang. Liegen A und B′ auf verschiedenen Seiten, ist der kürzeste Weg eine gerade Strecke.", "|AX|+|XB|=|AX|+|XB'|"),
        W("Teilen", `Diese Strecke teilt die Entfernung von F_A nach F_B im Verhältnis ${p} : ${q}.`, `\\vec{X}=\\vec{F_A}+\\frac{${p}}{${p + q}}\\cdot \\overrightarrow{F_AF_B}=${texVec(X)}`),
      ]);
    const length = level < 3 ? Math.sqrt(len2) : len2;
    const viaFeet = p + q + Math.sqrt(n2V(subV(FB, FA)));
    const s2 = S(level < 3 ? "Wie lang ist der kürzeste Weg A, X, B?" : "Wie groß ist das Quadrat der Länge des kürzesten Wegs?",
      [given, text(level < 3 ? "Länge = " : "Länge² = ", N(length, [
        mr(level < 3 ? viaFeet : viaFeet ** 2, "Das ist der Umweg über beide nächsten Punkte. Geh direkt über X.", 1),
        mr(level < 3 ? Math.sqrt(n2V(subV(B, A))) : n2V(subV(B, A)), "Das ist die Luftlinie von A nach B. Sie führt nicht an die Leitung.", 0),
      ].filter((m) => Math.abs(m.value - length) > 1e-9 && Number.isInteger(m.value)), { width: 4, signed: false }))],
      "Die gerade Strecke nach dem Drehen ist die Hypotenuse eines Dreiecks. Wie lang sind seine Katheten?",
      "Eine Kathete läuft entlang der Leitung, die andere quer dazu. Die quere ist die Summe der beiden Abstände.", [
        W("Katheten", `Quer zur Leitung sind es ${p} + ${q} = ${p + q}. Entlang der Leitung ist es die Entfernung von F_A nach F_B.`, `|F_AF_B|^{2}=${n2V(subV(FB, FA))}`),
        W("Pythagoras", "Die gerade Strecke ist die Hypotenuse.", level < 3 ? `\\sqrt{${p + q}^{2}+${n2V(subV(FB, FA))}}=${tn(Math.sqrt(len2))}` : `${p + q}^{2}+${n2V(subV(FB, FA))}=${len2}`),
      ]);
    return { steps: [s0, s1, s2] };
  };
}

// ===========================================================================
// knobel-winkel-gerade-ebene: eine Gerade, die E unter dem Winkel φ schneidet

/** ganzzahlige Richtungsvektoren (Komponenten −3 … 3, teilerfremd, erste Komponente ≠ 0 positiv), die mit n den Winkel deg bilden */
function dirsWithAngle(n: V3, deg: number): V3[] {
  const c2 = Math.cos((deg * Math.PI) / 180) ** 2;
  const out: V3[] = [];
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) {
    const v: V3 = [a, b, c];
    if (isZeroV(v) || gcdV(v) !== 1) continue;
    const first = v.find((x) => x !== 0)!;
    if (first < 0) continue;
    if (Math.abs(dotV(v, n) ** 2 / (n2V(v) * n2V(n)) - c2) < 1e-9) out.push(v);
  }
  return out;
}

function winkelData(rng: Rng, level: 1 | 2): { E: Pl; phi: number; sols: V3[]; P: V3 } {
  return retry(() => {
    const n: V3 = level === 1 ? (pick(rng, [[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 1, 1], [1, 0, 1]]) as V3) : randV(rng, -2, 2, { maxZeros: 1 });
    if (isZeroV(n) || gcdV(n) !== 1) return null;
    const phi = pick(rng, [30, 45, 60]);
    const sols = dirsWithAngle(n, 90 - phi);
    if (sols.length < (level === 1 ? 2 : 3)) return null;
    const P = randV(rng, -3, 4);
    const E = primitivePl(plFromNormal(n, P));
    if (level === 2) return { E, phi, sols, P };
    // Stufe 1: P liegt nicht in E, und r² des Treffkreises ist eine handliche ganze Zahl
    const Q = randV(rng, -5, 6);
    const r2 = cl(((dotV(E.n, Q) - E.d) ** 2 / n2V(E.n)) * TAN_F[phi], 6);
    return Number.isInteger(r2) && r2 >= 2 && r2 <= 108 ? { E, phi, sols, P: Q } : null;
  });
}

/** Doppelkegel um die Normale (schematisch, immer die x₁x₂-Ebene) */
function conePic(phi: number): Content {
  const h = 3, r = h / Math.tan((phi * Math.PI) / 180);
  const R = Math.max(r + 1, 4);
  const ring = Array.from({ length: 8 }, (_, i) => [rnd1(r * Math.cos((i * Math.PI) / 4)), rnd1(r * Math.sin((i * Math.PI) / 4))]);
  const segments = ring.map(([x, y]) => ({ from: [-x, -y, -h] as V3, to: [x, y, h] as V3, color: "coral" as const }));
  return { t: "solid3d", alt: `Schematisch: Ebene E, Normale n und viele Geraden durch P, die einen Doppelkegel um die Normale bilden. Alle bilden mit E denselben Winkel.`,
    planes: [{ points: [[-R, -R, 0], [R, -R, 0], [R, R, 0], [-R, R, 0]] }],
    segments: [...segments, { from: [0, 0, 0], to: [0, 0, h + 1], label: "n", arrow: true }],
    points: [{ at: [0, 0, 0], label: "P" }], view: { az: 25, el: 16 } };
}

const COUNT = ["genau eine", "genau zwei", "genau vier", "unendlich viele"];
function countStep(phi: number, P: V3, E: Pl): Step {
  const at = selGap(COUNT, 3, { 0: "Drehe die Gerade um die Normale durch P. Der Winkel zur Ebene bleibt gleich.", 1: "Du kannst die Gerade um die Normale durch P drehen. Bleibt der Winkel dabei gleich?", 2: "Zwischen zwei Geraden mit diesem Winkel liegen noch weitere. Drehe um die Normale." });
  const up = selGap(COUNT, 0, { 1: "Unter 90° steht die Gerade senkrecht auf E. Wie viele Lotgeraden gibt es durch P?", 2: "Unter 90° gibt es nur die Lotrichtung.", 3: "Unter 90° kannst du die Gerade um die Normale drehen, ohne dass sie sich ändert." });
  return S("Wie viele Geraden durch P gibt es?", [mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("P", P)}\\end{aligned}`), text(`Unter ${phi}° zu E: `, at), text("Unter 90° zu E: ", up)],
    "Stell dir eine Gerade durch P vor, die du um die Senkrechte zu E drehst. Was passiert mit dem Winkel?",
    "Beim Drehen um die Senkrechte bleibt der Winkel gleich. Gilt das auch für die Senkrechte selbst?", [
      { ...W("Kegel", "Drehst du eine Gerade mit diesem Winkel um die Normale, entstehen immer neue Geraden. Sie bilden einen Doppelkegel.", "\\text{unendlich viele}"), show: [conePic(phi)] },
      W("Senkrecht", "Die Senkrechte zu E durch P geht beim Drehen in sich über. Es gibt nur sie.", "\\text{genau eine}"),
    ]);
}

function winkelBuild(E: Pl, phi: number, sol: V3): Step {
  const n = E.n;
  const rule = { is: "angle" as const, to: [...n], deg: 90 - phi, acute: true };
  return S(`Gib einen Richtungsvektor u einer Geraden an, die E unter dem Winkel ${phi}° schneidet.`, [mt(texPl(E)), vecInput(sol, { lead: "\\vec{u}=", rule })],
    "Der Winkel zwischen Gerade und Ebene und der spitze Winkel zwischen u und n ergeben zusammen 90°. Welchen Winkel müssen u und n also einschließen?",
    `Suche kleine ganze Zahlen für u, sodass der Winkel zwischen u und $\\vec{n}=${texVec(n)}$ stimmt. Prüfe mit dem Skalarprodukt und den Beträgen.`, [
      W("Winkel zu n", `Die Gerade schneidet E unter ${phi}°. Also schließen die Richtungen von u und n den spitzen Winkel α = ${90 - phi}° ein.`, `\\alpha=90^\\circ-\\varphi=${90 - phi}^\\circ`),
      W("Probe", "Mit dem Skalarprodukt lässt sich der Winkel prüfen. Dies ist ein möglicher Vektor.", `\\sin\\left(\\varphi\\right)=\\frac{\\left|\\vec{u}\\cdot\\vec{n}\\right|}{\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|}=\\frac{${Math.abs(dotV(sol, n))}}{\\sqrt{${n2V(sol)}}\\cdot\\sqrt{${n2V(n)}}}`),
    ]);
}

/** Stufe 3: Gerade in der Wand (u₁ = 0) mit Winkel φ, dann der größtmögliche Winkel */
function winkelL3(rng: Rng): Draft {
  const { E, phi, sol, phiMax } = retry(() => {
    const n = randV(rng, -2, 2, { maxZeros: 1 });
    if (n[0] === 0 || (n[1] === 0 && n[2] === 0) || gcdV(n) !== 1) return null;
    const phi = pick(rng, [30, 45, 60]);
    const sols = dirsWithAngle(n, 90 - phi).filter((v) => v[0] === 0);
    if (!sols.length) return null;
    const phiMax = (Math.asin(Math.hypot(n[1], n[2]) / normV(n)) * 180) / Math.PI;
    if (phiMax - phi < 3) return null;
    return { E: primitivePl(plFromNormal(n, randV(rng, -3, 4))), phi, sol: pick(rng, sols), phiMax };
  });
  const n = E.n;
  const u = mx().t("\\vec{u}=\\begin{pmatrix}0\\\\");
  const i = u.slots.length;
  u.slots.push(N(sol[1], [], { width: 3 }), N(sol[2], [], { width: 3 }));
  u.tex += `\\slot{${i}}\\\\\\slot{${i + 1}}\\end{pmatrix}`;
  u.groups.push({ kind: "vec", v: [i, i + 1], fest: [0], rule: { is: "angle", to: [...n], deg: 90 - phi, acute: true } });
  const build = S(`Eine Gerade soll in einer Wand verlaufen, also parallel zur x₂x₃-Ebene. Gib ihren Richtungsvektor so an, dass sie E unter ${phi}° schneidet.`,
    [mt(texPl(E)), u.done("left")],
    "Die erste Komponente ist fest 0. Welche Gleichung entsteht aus der Winkelbedingung für die beiden anderen?",
    "Setze u = (0 | y | z) in die Sinusformel ein und suche kleine ganze Zahlen y und z.", [
      W("Formel", "Die Winkelbedingung enthält nur y und z.", `\\sin\\left(${phi}^\\circ\\right)=\\frac{\\left|\\vec{u}\\cdot\\vec{n}\\right|}{\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|}`),
      W("Lösung", "Ein passender Vektor. Es gibt noch andere.", `\\vec{u}=${texVec(sol)}`),
    ]);
  const max = S("Wie groß kann der Winkel zwischen E und einer Geraden in dieser Wand höchstens sein? Runde auf eine Dezimale.",
    [mt(texPl(E)), text("Größter Winkel: ", N(rnd1(phiMax), [mr(90, "Senkrecht zu E geht nur in der Richtung von n. Liegt n in der Wand?", 0), mr(rnd1(90 - phiMax), "Das ist der kleinste Winkel zwischen der Wand und n. Der Winkel zu E ist das Komplement.", 1)], { width: 4, tolerance: 0.1, decimal: true, signed: false, unit: "°" }))],
    "Welche Richtung in der Wand zeigt am steilsten auf E? Sie liegt möglichst nah bei n.",
    "Lass von n die erste Komponente weg. Berechne den Winkel dieser Richtung zu E.", [
      W("Steilste Richtung", "Am nächsten an n liegt die Richtung, die man aus n durch Streichen der ersten Komponente erhält.", `\\vec{v}=${texVec([0, n[1], n[2]])}`),
      W("Winkel", "Mit der Sinusformel folgt der Winkel. 90° erreicht man nicht, weil n nicht in der Wand liegt.", `\\sin\\left(\\varphi_{max}\\right)=\\frac{\\left|\\vec{v}\\cdot\\vec{n}\\right|}{\\left|\\vec{v}\\right|\\cdot\\left|\\vec{n}\\right|},\\ \\varphi_{max}\\approx ${tn(rnd1(phiMax))}^\\circ`),
    ]);
  return { steps: [build, max] };
}

/** 1 / tan²(φ): Faktor zwischen Abstand² und Radius² des Treffkreises */
const TAN_F: Record<number, number> = { 30: 3, 45: 1, 60: 1 / 3 };

/** Stufe 1, dritter Teil: die Geraden durch P unter φ treffen E auf einem Kreis */
function circleSteps(E: Pl, phi: number, P: V3): Step[] {
  const m = dotV(E.n, P) - E.d, n2 = n2V(E.n);
  const h2 = (m * m) / n2, f = TAN_F[phi];
  const r2 = cl(h2 * f, 6);
  const given = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("P", P)}\\end{aligned}`);
  const info = text(`Jede Gerade durch P, die E unter ${phi}° schneidet, trifft E in einem Punkt S.`);
  const s0 = guess("Welche Figur bilden alle diese Treffpunkte S?", [info, given], ["eine Gerade", "ein Kreis", "eine Ellipse"], 1);
  const wrong = [
    { v: h2, message: "Das ist das Quadrat des Abstands von P zu E. Welcher Winkel liegt zwischen der Geraden und der Ebene?" },
    { v: cl(h2 / f, 6), message: "Prüfe dein Dreieck: Liegt φ bei S oder bei P?" },
    { v: Math.sqrt(r2), message: "Das ist der Radius selbst. Gefragt ist sein Quadrat." },
  ].filter((w, i, all) => Number.isInteger(w.v) && w.v !== r2 && all.findIndex((x) => x.v === w.v) === i);
  const s1 = S("Die Treffpunkte bilden einen Kreis in E. Wie groß ist das Quadrat seines Radius?",
    [info, given, conePic(phi), text("r² = ", N(r2, wrong.map((w) => mr(w.v, w.message, 1)), { width: 3, signed: false }))],
    "P, der Fußpunkt F des Lotes auf E und ein Treffpunkt S bilden ein Dreieck. Wo ist der rechte Winkel, und wo liegt φ?",
    "Die Strecke PF ist der Abstand von P zu E. Welche Winkelfunktion verbindet ihn mit dem Radius FS?", [
      W("Abstand", "Die Höhe des Dreiecks ist der Abstand von P zur Ebene.", `h=\\frac{\\left|\\vec{n}\\cdot\\vec{p}-d\\right|}{\\left|\\vec{n}\\right|},\\ h^{2}=\\frac{${m * m}}{${n2}}=${tn(cl(h2, 6))}`),
      W("Dreieck", "Der rechte Winkel liegt beim Fußpunkt F, der Winkel φ beim Treffpunkt S. Jede Gerade führt gleich weit von F weg, darum entsteht ein Kreis.", `\\tan\\left(${phi}^\\circ\\right)=\\frac{h}{r}`),
      W("Radius", "Löse nach r auf und quadriere.", `r^{2}=\\frac{h^{2}}{\\tan^{2}\\left(${phi}^\\circ\\right)}=${r2}`),
    ]);
  return [s0, s1];
}

/** Stufe 2, dritter Teil: größter Winkel zwischen zwei Geraden, die E unter φ schneiden (über 45° und darunter) */
function spreadSteps(rng: Rng): Step[] {
  const steil = pick(rng, [55, 60, 65, 70, 75]);
  const flach = pick(rng, [20, 25, 30, 35, 40]);
  const max = 180 - 2 * steil;
  const info = text("Zwei Geraden durch P schneiden E unter demselben Winkel φ.");
  const s0 = guess(`Können zwei solche Geraden senkrecht aufeinander stehen, wenn φ = ${steil}° ist?`, [info], ["ja", "nein"], 1);
  const gSteil = N(max, [
    mr(90, "Beide Geraden stehen sehr steil und liegen nahe an der Senkrechten. Kommen sie wirklich bis 90° auseinander?", 1),
    mr(90 - steil, "Das ist der Winkel einer Geraden zur Senkrechten. Die zweite Gerade kann auf der anderen Seite liegen.", 0),
  ], { width: 3, signed: false, unit: "°" });
  const gFlach = N(90, [
    mr(180 - 2 * flach, "Der Winkel zwischen zwei Geraden ist der kleinere der beiden Winkel. Er ist nie größer als 90°.", 2),
    mr(90 - flach, "Das ist der Winkel einer Geraden zur Senkrechten. Die zweite Gerade kann auf der anderen Seite liegen.", 0),
    mr(2 * flach, "Sieh dir den Querschnitt an: Welcher Winkel liegt zwischen der Geraden und der Senkrechten, φ oder 90° − φ?", 0),
  ].filter((x, i, all) => all.findIndex((y) => y.value === x.value) === i), { width: 3, signed: false, unit: "°" });
  const zeilen = shuffle(rng, [{ phi: steil, gap: gSteil }, { phi: flach, gap: gFlach }]);
  const s1 = S("Wie groß ist der Winkel zwischen den beiden Geraden höchstens?",
    [info, conePic(steil), ...zeilen.map((z) => text(`Bei φ = ${z.phi}°: höchstens `, z.gap))],
    "Alle solchen Geraden liegen auf einem Doppelkegel. Welche zwei liegen am weitesten auseinander?",
    "Zeichne den Querschnitt durch die Senkrechte mit zwei gegenüberliegenden Geraden. Prüfe auch, wie groß ein Winkel zwischen Geraden höchstens ist.", [
      W("Querschnitt", "Am weitesten auseinander liegen zwei Geraden, die sich auf dem Kegel gegenüberliegen. Jede bildet mit der Senkrechten den Winkel 90° − φ.", "\\delta=2\\cdot\\left(90^\\circ-\\varphi\\right)"),
      W("Steile Geraden", `Bei ${steil}° bleibt das unter 90°. Senkrecht aufeinander geht hier nicht.`, `2\\cdot\\left(90^\\circ-${steil}^\\circ\\right)=${max}^\\circ`),
      W("Flache Geraden", `Bei ${flach}° käme mehr als 90° heraus. Beim Wandern auf dem Kegel stehen die Geraden also einmal senkrecht, und mehr zählt bei Geraden nicht.`, `2\\cdot\\left(90^\\circ-${flach}^\\circ\\right)=${180 - 2 * flach}^\\circ>90^\\circ`),
    ]);
  return [s0, s1];
}

function winkelGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    if (level === 3) return winkelL3(rng);
    const { E, phi, sols, P } = winkelData(rng, level);
    const sol = pick(rng, sols);
    const steps = [winkelBuild(E, phi, sol), countStep(phi, P, E), ...(level === 1 ? circleSteps(E, phi, P) : spreadSteps(rng))];
    return { steps };
  };
}

// ===========================================================================
// knobel-kugel-beruehrt: Kugel in der Zimmerecke

/** Normalenbeträge: s = Summe der Komponenten, len = Betrag; d muss ein Vielfaches von (s ± len) sein */
const NORMS: { n: V3; s: number; len: number; ds: number[] }[] = [
  { n: [1, 2, 2], s: 5, len: 3, ds: [16, 24, 32, 40] },
  { n: [2, 3, 6], s: 11, len: 7, ds: [36, 72] },
  { n: [4, 4, 7], s: 15, len: 9, ds: [24, 48, 72] },
];
const cornerTex = "\\begin{aligned}&\\text{Boden }x_3=0,\\ \\text{Wände }x_1=0,\\ x_2=0\\\\&\\text{Ecke: }x_1,x_2,x_3\\ge 0\\end{aligned}";
/** Querschnitt (schematisch): Ecke, schräge Platte und eine Kugel darunter */
function cornerPic(): Content {
  return { t: "sketch", width: 20, height: 15, alt: "Querschnitt, nicht maßstäblich: eine Zimmerecke mit Boden und Wand, eine schräge Platte und eine Kugel, die Boden, Wand und Platte berührt.",
    items: [
      { k: "line", from: [2, 2], to: [19, 2], label: "Boden", thick: true },
      { k: "line", from: [2, 2], to: [2, 14], label: "Wand", thick: true, side: "left" },
      { k: "line", from: [2, 13], to: [17, 2], label: "Platte", color: "coral", thick: true, side: "right" },
      { k: "circle", center: [5.7, 5.7], r: 3.7, fill: true, dot: true },
    ] };
}

interface Corner { n: V3; len: number; s: number; d: number; r1: number; r2: number }
function cornerData(rng: Rng): Corner {
  const t = pick(rng, NORMS);
  const d = pick(rng, t.ds);
  const n = shuffle(rng, t.n) as V3;
  return { n, len: t.len, s: t.s, d, r1: d / (t.s + t.len), r2: d / (t.s - t.len) };
}

function radiusWork(c: Corner) {
  return [
    W("Mittelpunkt", "Die Kugel berührt Boden und beide Wände. Darum ist ihr Mittelpunkt von jeder dieser Ebenen r entfernt.", "M(r|r|r)"),
    W("Abstand zur Platte", "Auch die Platte muss genau r von M entfernt sein.", `\\frac{\\left|${c.s}r-${c.d}\\right|}{${c.len}}=r`),
    W("Zwei Fälle", "Der Betrag lässt zwei Fälle zu: M liegt vor oder hinter der Platte.", `\\begin{aligned}${c.d}-${c.s}r&=${c.len}r,\\ r=${tn(c.r1)}\\\\${c.s}r-${c.d}&=${c.len}r,\\ r=${tn(c.r2)}\\end{aligned}`),
  ];
}
function kugelL1(rng: Rng): Draft {
  const t = pick(rng, NORMS);
  const n = shuffle(rng, t.n) as V3;
  const r = randInt(rng, 2, 6);
  const c1 = r * (t.s + t.len), c2 = r * (t.s - t.len);
  const M: V3 = [r, r, r];
  const cond = `x = ${c1} or x = ${c2}`;
  const info = `Eine Kugel mit Radius ${r} liegt in der Ecke und berührt Boden und beide Wände. Eine schräge Platte soll sie auch berühren.`;
  const given = [text(info), mt(cornerTex), mt(`\\text{Platte: }${lhs(n)}=d`), cornerPic()];
  const s0 = guess("Wie viele Platten dieser Richtung berühren die Kugel?", [...given], ["genau eine", "genau zwei", "unendlich viele"], 1);
  const g = (v: number): NumberGap => N(v, [mr(r * t.s, "Diese Platte geht durch den Mittelpunkt und schneidet die Kugel.", 0)], { width: 3, accept: cond, distinct: "c", acceptMessage: `Diese Platte hat von M nicht den Abstand ${r}.` });
  const s1 = S("Für welche Zahlen d berührt die Platte die Kugel? Gib beide an.", [text(info), mt(cornerTex), rhsEq("P_1", n, g(c2)), rhsEq("P_2", n, g(c1))],
    "Wo liegt der Mittelpunkt der Kugel? Wie weit muss die Platte von ihm entfernt sein?",
    "Der Abstand des Mittelpunkts von der Platte ist der Betrag von n · M − d geteilt durch den Betrag von n. Er muss r sein.", [
      W("Mittelpunkt", `Boden und Wände sind ${r} von M entfernt.`, texPt("M", M)),
      W("Abstand", "Der Abstand von M zur Platte ist der Radius.", `\\frac{\\left|${t.s * r}-d\\right|}{${t.len}}=${r}`),
      W("Beide Seiten", "Die Platte kann vor oder hinter der Kugel liegen.", `d=${tn(c2)}\\ \\text{oder}\\ d=${tn(c1)}`),
    ]);
  return { steps: [s0, s1] };
}

function kugelL2(rng: Rng): Draft {
  const c = cornerData(rng);
  const R = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => x !== c.r1 && x !== c.r2));
  const D = R * (c.s - c.len);
  const E = texPl({ n: c.n, d: c.d });
  const s0 = guess("Wie viele Kugeln berühren Boden, beide Wände und die Platte?", [mt(cornerTex), mt(E), cornerPic()], ["genau eine", "genau zwei", "unendlich viele"], 1);
  const wrong = c.d / c.s;
  const trap = Number.isInteger(wrong) && wrong !== c.r1 && wrong !== c.r2 ? [mr(wrong, "Dann läge der Mittelpunkt in der Platte. Die Kugel soll sie nur berühren.", 0)] : [];
  const s1 = S("Gib die Radien der kleinen und der großen Kugel an.",
    [mt(cornerTex), mt(E), text("Klein: r = ", N(c.r1, [...trap, mr(c.r2, "Das ist die große Kugel.", 0)], { width: 3, signed: false })), text("Groß: r = ", N(c.r2, [...trap, mr(c.r1, "Das ist die kleine Kugel.", 0)], { width: 3, signed: false }))],
    "Welche Koordinaten hat der Mittelpunkt, wenn die Kugel Boden und beide Wände berührt?",
    "Setze den Mittelpunkt in die Abstandsformel für die Platte ein. Der Betrag hat zwei Fälle.", radiusWork(c));
  const s2 = S(`Jetzt wird die Platte parallel verschoben. Für welches d hat die große Kugel genau den Radius ${R}?`,
    [mt(cornerTex), mt(`\\text{Platte: }${lhs(c.n)}=d`), text("d = ", N(D, [
      mr(R * (c.s + c.len), `Mit diesem d hat die kleine Kugel den Radius ${R}. Gefragt ist die große.`, 0),
      mr(R * c.s, "Diese Platte geht durch den Mittelpunkt der Kugel und schneidet sie.", 0),
    ], { width: 4 }))],
    "Wo liegt der Mittelpunkt der großen Kugel: auf derselben Seite der Platte wie die Ecke oder dahinter?",
    "Setze M mit dem gewünschten Radius in die Abstandsformel ein. Nimm den Fall, in dem M hinter der Platte liegt.", [
      W("Mittelpunkt", "Der Mittelpunkt liegt fest, sobald der Radius feststeht.", `M(${R}|${R}|${R})`),
      W("Abstand", "Die große Kugel liegt jenseits der Platte. Dort ist n · M größer als d.", `\\frac{${c.s * R}-d}{${c.len}}=${R}`),
      W("Lösen", "Löse nach d auf.", `d=${D}`),
    ]);
  return { steps: [s0, s1, s2] };
}

/** Stufe 3: beide Radien und Berührpunkte, die Ecke kann in eine andere Richtung zeigen */
function kugelL3(rng: Rng): Draft {
  const k = randInt(rng, 1, 3);
  const base = shuffle(rng, [1, 2, 2]) as V3;
  const sg: V3 = [pick(rng, [1, -1]), pick(rng, [1, -1]), 1];
  const n = base.map((x, i) => x * sg[i]) as V3;
  const d = 24 * k, r1 = 3 * k, r2 = 12 * k;
  const E: Pl = { n, d };
  const M = (r: number) => mulV(sg, r) as V3;
  const B = (r: number) => subV(M(r), mulV(n, (dotV(n, M(r)) - d) / 9)) as V3;
  const sign = (i: number) => (sg[i] > 0 ? "≥ 0" : "≤ 0");
  const info = `Die Ecke liegt bei x₁ ${sign(0)}, x₂ ${sign(1)}, x₃ ≥ 0. Dort berührt eine Kugel den Boden, beide Wände und die Platte E.`;
  const given = [text(info), mt(texPl(E))];
  const s0 = guess("Wie viele solche Kugeln gibt es?", [...given, cornerPic()], ["genau eine", "genau zwei", "unendlich viele"], 1);
  const rad = S("Gib die Radien der kleinen und der großen Kugel an.",
    [...given, text("Klein: r = ", N(r1, [mr(r2, "Das ist die große Kugel.", 0)], { width: 3, signed: false })), text("Groß: r = ", N(r2, [mr(r1, "Das ist die kleine Kugel.", 0)], { width: 3, signed: false }))],
    "Welche Vorzeichen haben die Koordinaten des Mittelpunkts in dieser Ecke? Wie groß ist jeder Betrag?",
    "Schreibe M mit r auf und setze in die Abstandsformel ein. Der Betrag hat zwei Fälle.", [
      W("Mittelpunkt", "Der Mittelpunkt ist von Boden und Wänden r entfernt, mit den Vorzeichen der Ecke.", `\\vec{M}=r\\cdot ${texVec(sg)}`),
      W("Abstand zur Platte", "Er muss auch von E den Abstand r haben.", `\\frac{\\left|5r-${d}\\right|}{3}=r`),
      W("Zwei Fälle", "Vor oder hinter der Platte.", `r=${r1}\\ \\text{oder}\\ r=${r2}`),
    ]);
  const touch = (r: number, label: string, name: string) => S(`Wo berührt die ${label} Kugel die Platte? Gib den Punkt an.`,
    [...given, ptInput(B(r), { name, wrongs: [{ v: M(r), message: "Das ist der Mittelpunkt der Kugel. Er liegt nicht in E." }] })],
    "Der Radius zum Berührpunkt steht senkrecht auf der Platte. In welche Richtung gehst du von M aus?",
    "Gehe von M längs n auf die Platte zu. Die Länge des Weges ist r, der Betrag von n ist 3.", [
      W("Lotgerade", "Der Berührpunkt liegt auf der Lotgeraden durch M.", `\\vec{x}=${texVec(M(r))}+t\\cdot ${texVec(n)}`),
      W("Parameter", "Einsetzen in E gibt t.", `t=${tn(-(dotV(n, M(r)) - d) / 9)}`),
      W("Berührpunkt", "Setze t ein.", texPt(name, B(r))),
    ]);
  return { steps: [s0, rad, touch(r1, "kleine", "B_1"), touch(r2, "große", "B_2")] };
}

export const knobelK12AbstaendeBlocks: BlockDef[] = [
  blk("knobel-abstand-seiten", (l, r) => (l === 1 ? seitenL1(r) : l === 2 ? seitenL2(r) : seitenL3(r))),
  blk("knobel-lot-weg", (l, r) => eimerGen(l as 1 | 2 | 3)(r)),
  blk("knobel-winkel-gerade-ebene", (l, r) => winkelGen(l as 1 | 2 | 3)(r)),
  blk("knobel-kugel-beruehrt", (l, r) => (l === 1 ? kugelL1(r) : l === 2 ? kugelL2(r) : kugelL3(r))),
];
