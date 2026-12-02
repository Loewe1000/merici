// Jahrgang 12/13 · Kapitel 6.4 (Datei k12-k6b): ebene-lage-gerade-entscheiden, ebene-lage-ohne-rechnung, ebene-lage-durchstosspunkt-koord, ebene-lage-durchstosspunkt-par.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.4.

import type { BlockDef, Content, Coord3Content, Rng, Step } from "../types";
import { project3 } from "@schule/luecken/src/ui/content/coord3Layout";
import { broadView, freePlaces, minLabelClear, planeShrinkOf } from "./util-k12-k5r3d";
import { spaceOk } from "./util-k12-k5";
import { offAxes, spaceClean } from "./util-k12-k5s";
import { Wfig } from "./util-k12-k5s";
import { keyless } from "@schule/luecken/src/content/helpers";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, planeGiven, lineGiven, texVec, texPl, texPt, texAB, texNormalForm, texDotBr, texDot, mt, mx, text, vecInput, ptInput, kgInput, tn, tp, cl, pick, coin, randInt, randV, step,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, plFromNormal, plFromParam, anyPoint, spannPair, txtPl, factorOf, makeLinePlane, lineVsPlane, classifyLinePlane, rowEqTex, tSolve, type LGRel, type V3, type Wrong, type Pl, onPl, shuffle,
} from "./util-k12-k6";
import { nf, ynFixed, vT, pT, mixChoice, crossWrongs, crossLine, dLine, dotWrongs, E_AX, AX, texDotU, crossRetry, dotRetry, type NFWrong } from "./util-k12-k6b";
import { boxOf, axesOf, fig3k, lineAndPlane, taskFigs, type P3 } from "./util-k12-k6-skizze";

export const lageBlocks: BlockDef[] = [];
const reg = regIn(lageBlocks);
const kgSame = (E: Pl) => ({ is: "sameAs" as const, n: [...E.n], d: E.d });
const fmN = (x: number): string => String(x).replace("-", "−").replace(".", ",");
/** Zweiter Tipp zum Skalarprodukt: erstes Produkt mit Zahlen, dann die anderen beiden */
const dotProdRetry = (a: readonly number[], b: readonly number[], result: number): string => {
  const k = a.findIndex((x, i) => x !== 0 && b[i] !== 0);
  if (k < 0) return "Rechne die drei Produkte aus den Komponenten und addiere sie.";
  const q = a[k] * b[k];
  return q === result
    ? `Rechne zuerst $${tp(a[k])}\\cdot ${tp(b[k])}$ und addiere dann die beiden anderen Produkte.`
    : `Erstes Produkt: $${tp(a[k])}\\cdot ${tp(b[k])}=${tn(q)}$. Rechne die beiden anderen dazu und addiere.`;
};
/** Zweiter Tipp zum Einsetzen in E: erster Summand mit t, ohne Zwischenwerte zu verraten */
const tRetry = (n: readonly number[], u: readonly number[]): string => {
  const k = n.findIndex((x, i) => x !== 0 && u[i] !== 0);
  return k < 0
    ? "Setze $p+t\\cdot u$ in E ein und fasse die Summanden mit $t$ zusammen."
    : `Setze $p+t\\cdot u$ in E ein. Das erste Produkt mit $t$ wird $${tp(n[k])}\\cdot ${tp(u[k])}\\cdot t$, die beiden anderen kommen dazu.`;
};
/** Zweiter Tipp zur Gleichung k·t + c = d: nur die Zahl ohne t auf die andere Seite, ohne Ergebnis */
const linRetry = (c: number, d: number): string | undefined =>
  c === 0 ? undefined : `Bringe die Zahl ohne $t$ auf die andere Seite: $${tn(d)}${c < 0 ? "+" : "-"}${tn(Math.abs(c))}$.`;
/** Produkt zweier Zahlen in TeX, negative Faktoren in Klammern (ohne Ergebnis) */
const mulExpr = (a: number, b: number): string => `${a < 0 ? `\\left(${tn(a)}\\right)` : tn(a)}\\cdot ${b < 0 ? `\\left(${tn(b)}\\right)` : tn(b)}`;
/** Zweiter Tipp zum Durchstoßpunkt: Ansatz für x_1 ohne Ergebnis, dann die anderen beiden */
const coordRetry = (p: readonly number[], t: number, u: readonly number[]): string =>
  `Für $x_1$: $${p[0] === 0 ? "" : `${tn(p[0])}+`}${mulExpr(t, u[0])}$. Rechne $x_2$ und $x_3$ genauso.`;

// ===========================================================================
// Bilder (Phase 2, P11): Lage von Gerade und Ebene als drehbares Schrägbild. Wo das Bild die Antwort zeigt, nur im Lösungsweg.

/** Lösungsweg-Zeile „Kontrolle im Bild“: Ebenenstück E und Gerade g, Schnittpunkt (falls vorhanden) mit Namen hit */
function lpWorked(g: { p: V3; u: V3 }, E: Pl, hit = "S", gName = "g", text?: string, around?: number) {
  const un = dotV(g.u, E.n);
  // echt parallel: Normalenvektor an E und g über die ganze Ebene, damit u · n = 0 sichtbar wird
  // Runde 3: Ebenenstück reicht um den Schnittpunkt herum (sonst oft nur ein schmaler Streifen am Rand des Quaders)
  // Runde 5: kein schmaler Streifen (wide), Namen frei (auch im schmalen Bild; E nicht auf g, x₃ nicht an einer Ecke)
  const sc = lineAndPlane(g, E, { hit, g: gName, normal: un === 0 && dotV(g.p, E.n) !== E.d, nLen: 3, around: around ?? 1.5, wide: true });
  const t = text ?? (un !== 0 ? `${gName} durchstößt E im Punkt ${hit}; das Bild lässt sich drehen.` : dotV(g.p, E.n) === E.d ? `${gName} liegt in E; das Bild lässt sich drehen.` : `${gName} verläuft parallel zu E, ohne sie zu treffen: Der Normalenvektor n von E steht senkrecht auf der Richtung von ${gName}. Das Bild lässt sich drehen.`);
  const r = sc ? fig3k(sc, { tidy: true }) : null;
  const fig = r ? freePlaces(broadView(r.fig)) : null;
  return fig && r ? [Wfig("Kontrolle im Bild", r.k === 1 ? t : `${t} Ein Strich auf den Achsen steht für ${r.k} Einheiten.`, fig)] : [];
}
/** Bild für die Aufgabe: Ebenenstück E und Gerade g ohne Schnittpunkt (zählt nicht zum Fingerabdruck) */
function lpTask(g: { p: V3; u: V3 }, E: Pl, pts?: { at: P3; label?: string }[], gName = "g") {
  const sc = lineAndPlane(g, E, { g: gName, pts });
  if (!sc) return [];
  // schneidet g die Ebene, zeigt die Aufgabe g nur als kurzes Stück beidseitig um den Stützpunkt (je ein Drittel des Wegs
  // zu E) – sonst wäre der Durchstoßpunkt (die Antwort) im Bild zu sehen. Symmetrisch und ohne Pfeilspitze: Ein Stück nur
  // zur Ebene hin verriete im Vergleich mit u⃗ das Vorzeichen von t.
  const un = dotV(g.u, E.n);
  if (un !== 0) {
    const t = (E.d - dotV(g.p, E.n)) / un;
    const at = (k: number) => addV(g.p, mulV(g.u, k * t)).map((x) => Math.round(x * 100) / 100) as V3;
    const sc2 = lineAndPlane(g, E, { g: gName, pts: [...(pts ?? []), { at: at(-1 / 3) as P3 }] });
    if (!sc2) return [];
    const { lines: _l, points: pp, ...rest } = sc2;
    const keep = (pp ?? []).slice(0, (pts ?? []).length);
    return taskFigs({ ...rest, points: [...keep, { at: [...g.p] as P3 }], segments: [{ from: at(-1 / 3), to: [...g.p] as P3, color: "coral" }, { from: [...g.p] as P3, to: at(1 / 3), color: "coral", label: gName }] });
  }
  return taskFigs(sc);
}

/** Lagenübersicht (allgemein, ohne die Geraden der Aufgabe): vier kleine Bilder – Ebenenstück mit Normalenvektor und je eine Gerade */
function overviewFig(): Content {
  const sq: P3[] = [[-2, -2, 0], [2, -2, 0], [2, 2, 0], [-2, 2, 0]];
  const one = (from: P3, to: P3, extra: Partial<Extract<Content, { t: "solid3d" }>> = {}): Content => ({
    t: "solid3d", rotatable: false,
    planes: [{ points: sq, label: "E", color: "accent" }],
    vectors: [{ at: [-1.2, 1.2, 0], v: [0, 0, 1.4], label: "n", color: "g3" }],
    ...extra,
    segments: [{ from, to, label: "g", color: "coral" }, ...(extra.segments ?? [])],
  });
  const drop = (p: P3) => ({ from: p, to: [p[0], p[1], 0] as P3, dashed: true, color: "muted" as const });
  return keyless({ t: "figrow", cols: 4, items: [
    { content: one([0.8, -1.7, 0], [0.8, 1.7, 0]), label: "g liegt in E" },
    { content: one([0.8, -1.7, 1.3], [0.8, 1.7, 1.3], { segments: [drop([0.8, -1.2, 1.3]), drop([0.8, 1.2, 1.3])] }), label: "g parallel zu E" },
    { content: one([0.6, -0.4, -1.4], [0.6, -0.4, 1.8], { rights: [{ at: [0.6, -0.4, 0], a: [0.6, -0.4, 1], b: [1.6, -0.4, 0] }] }), label: "g orthogonal zu E" },
    { content: one([1.6, -1.4, -1.2], [-0.4, 1, 1.6]), label: "g schneidet E schief" },
  ] });
}

// ===========================================================================
// 11. ebene-lage-gerade-entscheiden

const sk = (rng: Rng, shares: [number, number, number]): LGRel => { const r = rng() * (shares[0] + shares[1] + shares[2]); return r < shares[0] ? "schneidet" : r < shares[0] + shares[1] ? "parallel" : "liegt"; };
/** Rechenweg u·n und, bei 0, p·n */
function geWorked(g: { p: V3; u: V3 }, E: Pl, rel: LGRel, nm = "\\vec{u}") {
  const un = dotV(g.u, E.n), pn = dotV(g.p, E.n);
  const out = [W("Richtung und Normalenvektor", "Das Skalarprodukt von Richtungsvektor und Normalenvektor entscheidet, ob g in die Ebene hineinläuft.", `\\begin{aligned}${nm}\\cdot\\vec{n}&=${texDotBr(g.u, E.n)}\\\\&=${tn(un)}${un === 0 ? "" : "\\neq 0"}\\end{aligned}`)];
  if (rel === "schneidet") out.push(W("Folgerung", "Das Skalarprodukt ist nicht 0: g schneidet E in genau einem Punkt.", "g\\ \\text{schneidet}\\ E"));
  else {
    out.push(W("Stützpunkt prüfen", "Das Skalarprodukt ist 0: g verläuft parallel zu E. Die Punktprobe mit dem Stützpunkt entscheidet.", `\\begin{aligned}\\vec{p}\\cdot\\vec{n}&=${texDotBr(g.p, E.n)}\\\\&=${tn(pn)}${rel === "liegt" ? "=" : "\\neq"}${tn(E.d)}\\end{aligned}`));
    out.push(W("Folgerung", rel === "liegt" ? "Der Stützpunkt erfüllt die Gleichung von E: g liegt in E." : "Der Stützpunkt erfüllt die Gleichung nicht: g ist echt parallel zu E.", rel === "liegt" ? "g\\subset E" : "g\\parallel E,\\ g\\not\\subset E"));
  }
  return out;
}
function geSteps(g: { p: V3; u: V3 }, E: Pl, rel: LGRel, given: Content[], level: number, rng: Rng) {
  const un = dotV(g.u, E.n), pn = dotV(g.p, E.n);
  const s1 = { ...step("Berechne das Skalarprodukt des Richtungsvektors von g mit dem Normalenvektor von E.", [...given, mx().t("\\vec{u}\\cdot\\vec{n}=").gap(nf(un, dotWrongs(g.u, E.n), { width: 3 })).done("left")],
    "Untersuche die Komponenten von $\\vec{u}$ und $\\vec{n}$: Welche der 3 Produkte sind negativ, welche positiv?", `u · n = ${fmN(un)}`, geWorked(g, E, rel).slice(0, 1)), hintRetry: dotProdRetry(g.u, E.n, un) };
  const one = rel === "schneidet";
  const s2 = step("Hat g genau einen Punkt mit E gemeinsam?", [...given, ynFixed(one, one ? "Das Skalarprodukt von u und n ist nicht 0: g läuft in die Ebene hinein und schneidet sie in genau einem Punkt." : "Das Skalarprodukt von u und n ist 0: g läuft parallel zur Ebene und hat höchstens alle oder keinen Punkt gemeinsam, nie genau einen.", "Prüfe, ob das Skalarprodukt 0 ist.", 0, { why: "u · n = 0 heißt parallel (oder g liegt in E), nicht orthogonal. Bei u · n ≠ 0 schneidet g die Ebene in genau einem Punkt.", tag: one ? "falsch entschieden" : "u · n = 0 als orthogonal gelesen", rule: "u · n ≠ 0 ⇒ genau ein Schnittpunkt; u · n = 0 ⇒ parallel oder g liegt in E.", short: "u · n = 0? Dann verläuft g parallel zu E oder liegt in E." })],
    "Ist das Skalarprodukt $\\vec{u}\\cdot\\vec{n}$ ungleich 0? Was folgt daraus für die Lage von $g$?", one ? "ja" : "nein", [W("Folgerung", one ? "Das Skalarprodukt ist nicht 0: genau ein gemeinsamer Punkt." : "Das Skalarprodukt ist 0: kein einzelner gemeinsamer Punkt.", one ? `${tn(un)}\\neq 0\\ \\Rightarrow\\ \\text{ein Schnittpunkt}` : "0\\ \\Rightarrow\\ \\text{parallel oder in }E"), ...lpWorked(g, E)]);
  const steps = [s1, s2];
  if (level >= 2 && !one) {
    const s3 = { ...step("Berechne das Skalarprodukt des Stützvektors von g mit dem Normalenvektor von E.", [...given, mx().t("\\vec{p}\\cdot\\vec{n}=").gap(nf(pn, dotWrongs(g.p, E.n), { width: 3 })).done("left")],
      "Multipliziere die 3 Komponenten des Stützpunkts von $g$ mit denen von $\\vec{n}$. Welche Zahl kommt heraus?", `p · n = ${fmN(pn)}`, [W("Stützvektor und Normalenvektor", "Skalarprodukt aus dem Stützvektor von g und n.", `\\begin{aligned}\\vec{p}\\cdot\\vec{n}&=${texDotBr(g.p, E.n)}\\\\&=${tn(pn)}\\end{aligned}`)]), hintRetry: dotProdRetry(g.p, E.n, pn) };
    s3.showIf = { step: 1, equals: [1] };
    const lie = rel === "liegt";
    const opts = [{ text: "g liegt in E" }, { text: "g ist echt parallel zu E" }];
    const ch = mixChoice(rng, lie ? opts[0] : opts[1], [{ ...(lie ? opts[1] : opts[0]), message: lie ? `Der Stützpunkt erfüllt die Gleichung von E: ${tn(pn)} = ${tn(E.d)}. Dann liegt er in E, und g liegt ganz in E.` : `Der Stützpunkt erfüllt die Gleichung von E nicht: ${tn(pn)} ≠ ${tn(E.d)}. Dann liegt g nicht in E.`.replace(/-/g, "−"), why: "Bei u · n = 0 entscheidet die Punktprobe mit dem Stützvektor: p · n = d heißt g liegt in E, sonst echt parallel.", tag: "Stützpunktprobe", rule: "Parallel: u · n = 0. In E: zusätzlich p · n = d.", short: lie ? "p · n = d: g liegt in E." : "p · n ≠ d: g ist echt parallel zu E." }]);
    const s4 = step("Wie liegt g zu E?", [...given, ch], "Vergleiche $\\vec{p}\\cdot\\vec{n}$ mit der rechten Seite $d$. Ergibt die Differenz 0?", lie ? "g liegt in E" : "g ist echt parallel zu E", [...geWorked(g, E, rel).slice(1), ...lpWorked(g, E)]);
    s4.showIf = { step: 1, equals: [1] };
    steps.push(s3, s4);
  }
  return steps;
}
function geGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  if (level < 3) {
    const rel: LGRel = level === 1 ? (rng() < 0.55 ? "schneidet" : coin(rng) ? "parallel" : "liegt") : sk(rng, [35, 35, 30]);
    const lp = makeLinePlane(rng, rel);
    if (level === 1 && lp.E.n.some((x) => Math.abs(x) > 4)) return null;
    const given = [mt(texPl(lp.E)), lineGiven("g", lp.g.p, lp.g.u)];
    return { intro: [], steps: geSteps(lp.g, lp.E, rel, given, level, rng), context: `ge${level}-${rel}` };
  }
  // Stufe 3: Gerade als Koordinatenachse bzw. parallel zu einer Achse, E mit fehlenden Variablen, auch Normalengleichung
  const rel = sk(rng, [35, 35, 30]);
  const a = pick(rng, [0, 1, 2]);
  const others = [0, 1, 2].filter((x) => x !== a);
  const u = E_AX[a];
  const origin = coin(rng);
  const p: V3 = origin ? [0, 0, 0] : (() => { const v = randV(rng, -3, 4); v[a] = 0; return v; })();
  if (!origin && isZeroV(p)) return null;
  const n: V3 = [0, 0, 0];
  if (rel === "schneidet") {
    n[a] = pick(rng, [-3, -2, -1, 1, 2, 3]);
    if (coin(rng)) n[others[0]] = pick(rng, [-3, -2, -1, 1, 2, 3]);
    if (coin(rng)) n[others[1]] = pick(rng, [-3, -2, -1, 1, 2, 3]);
  } else {
    n[others[0]] = pick(rng, [-3, -2, -1, 1, 2, 3]);
    if (coin(rng)) n[others[1]] = pick(rng, [-3, -2, -1, 1, 2, 3]);
  }
  const pn = dotV(p, n);
  const d = rel === "liegt" ? pn : rel === "parallel" ? pn + pick(rng, [-4, -3, -2, 2, 3, 4, 5]) : pn + pick(rng, [-4, -2, 0, 2, 3, 5]);
  if (rel === "liegt" && d === 0 && !coin(rng)) return null;
  const E: Pl = { n, d };
  if (Math.abs(d) > 20 || isZeroV(n)) return null;
  if (lineVsPlane({ p, u }, E).rel !== rel || classifyLinePlane({ p, u }, E) !== rel) return null;
  const gGiven: Content = origin ? text(`Die Gerade g ist die ${AX[a]}-Achse.`) : lineGiven("g", p, u);
  const normalForm = coin(rng);
  const given: Content[] = [];
  const steps = [];
  let dStep: ReturnType<typeof step> | null = null;
  if (normalForm) {
    // Normalengleichung: Punkt P der Ebene, d = n · P
    const lat: V3[] = [];
    for (let x = -3; x <= 6; x++) for (let y = -3; y <= 6; y++) for (let z = -3; z <= 6; z++) if (n[0] * x + n[1] * y + n[2] * z === d) lat.push([x, y, z]);
    if (!lat.length) return null;
    const P = pick(rng, lat);
    given.push(mt(texNormalForm(P, n, { name: "E" })), gGiven);
    dStep = { ...step("Berechne d = n · p für die Ebene E.", [...given, mx().t("d=").gap(nf(d, dotWrongs(P, n, P), { width: 3 })).done("left")], "In der Normalengleichung steht rechts $d$. Setze zuerst die $x_1$-Koordinate des Stützpunkts ein: Welches Produkt entsteht?", `d = ${fmN(d)}`, [dLine(n, P, "\\vec{p}_E")]), hintRetry: dotRetry(P, "\\vec{p}_E") };
  } else {
    given.push(mt(texPl(E)), gGiven);
    dStep = step("Gib den Normalenvektor n von E an.", [...given, vecInput(n, { lead: "\\vec{n}=" })], "Lies die 3 Zahlen vor $x_1$, $x_2$, $x_3$ ab. Welche gehören in $\\vec{n}$?", `n = ${vT(n)}`, [W("Normalenvektor", "Die Zahlen vor x₁, x₂, x₃ (fehlende Variable: 0).", `\\vec{n}=${texVec(n)}`)]);
  }
  steps.push(dStep);
  const rest = geSteps({ p, u }, E, rel, given, 3, rng);
  const shift = steps.length;
  rest.forEach((s) => { if (s.showIf) s.showIf = { step: s.showIf.step + shift, equals: s.showIf.equals }; });
  steps.push(...rest);
  return { intro: [], steps, context: `ge3-${rel}-${normalForm ? "n" : "k"}-${origin ? "o" : "p"}` };
}
reg("ebene-lage-gerade-entscheiden", (r) => geGen(r, 1), (r) => geGen(r, 2), (r) => geGen(r, 3));

// ===========================================================================
// 12. ebene-lage-ohne-rechnung

type Case4 = "liegt" | "parallel" | "orth" | "schief";
const CASE_TXT: Record<Case4, string> = {
  liegt: "g liegt in E",
  parallel: "g ist parallel zu E, liegt aber nicht in E",
  orth: "g schneidet E orthogonal",
  schief: "g schneidet E, aber nicht orthogonal",
};
const CASES: Case4[] = ["liegt", "parallel", "orth", "schief"];
/** Gerade der gewünschten Lage zu E (n·x = d); A = Aufpunkt der Ebene (Normalengleichung) oder null */
function lineOf(rng: Rng, E: Pl, c: Case4, A: V3 | null): { p: V3; u: V3 } | null {
  const n = E.n;
  const pts = anyPoint(E, rng, -4, 6);
  if (c === "orth") {
    const k = pick(rng, [-3, -2, -1, 1, 2, 3]);
    return { p: randV(rng, -4, 5), u: mulV(n, k) };
  }
  const [a, b] = spannPair(E, rng);
  if (c === "schief") {
    const u = randV(rng, -3, 3, { maxZeros: 1 });
    if (isZeroV(u) || dotV(u, n) === 0 || isZeroV(crossV(u, n))) return null;
    return { p: randV(rng, -4, 5), u };
  }
  const u = coin(rng) ? a : addV(a, b);
  if (isZeroV(u) || u.some((x) => Math.abs(x) > 4)) return null;
  if (c === "liegt") {
    const p = A && coin(rng) ? A : pts;
    return p ? { p, u } : null;
  }
  const p = randV(rng, -4, 5);
  if (dotV(n, p) === E.d) return null;
  if (A && isZeroV(crossV(subV(p, A), n)) === false && dotV(subV(p, A), n) === 0) return null;
  return { p, u };
}
const whyCase = (g: { p: V3; u: V3 }, E: Pl, truth: Case4, A: V3 | null): Record<Case4, string> => {
  const un = dotV(g.u, E.n), pn = dotV(g.p, E.n);
  const kOrth = factorOf(E.n, g.u);
  const dTxt = A ? `n · (p − A) = ${fmN(dotV(E.n, subV(g.p, A)))}` : `p · n = ${fmN(pn)}`;
  const m: Record<Case4, string> = { liegt: "", parallel: "", orth: "", schief: "" };
  m.liegt = truth === "parallel" ? `Der Stützpunkt von g erfüllt die Gleichung von E nicht (${dTxt}${A ? " statt 0" : `, d = ${fmN(E.d)}`}): g liegt nicht in E.` : `Hier ist u · n = ${fmN(un)}: g läuft in die Ebene hinein und liegt nicht in ihr.`;
  m.parallel = truth === "liegt" ? `Der Stützpunkt von g erfüllt die Gleichung von E (${dTxt}${A ? "" : `, d = ${fmN(E.d)}`}): g liegt in E, nicht nur parallel.` : `Hier ist u · n = ${fmN(un)}, also nicht 0: g ist nicht parallel zu E.`;
  m.orth = truth === "schief" ? `u ist kein Vielfaches von n: g schneidet E, aber nicht rechtwinklig.` : `u · n = ${fmN(un)}: Hier ist g parallel zu E oder liegt in E, schneidet sie also nicht.`;
  m.schief = truth === "orth" ? `u = ${fmN(kOrth ?? 0)} · n ist ein Vielfaches von n: g steht senkrecht auf E.` : `u · n = ${fmN(un)}: Hier ist g parallel zu E oder liegt in E, schneidet sie also nicht.`;
  return m;
};
function orWorked(g: { p: V3; u: V3 }, E: Pl, c: Case4, A: V3 | null) {
  const un = dotV(g.u, E.n);
  const kk = factorOf(E.n, g.u);
  if (c === "orth") return [W("Richtung und Normalenvektor", "Der Richtungsvektor ist ein Vielfaches des Normalenvektors.", `\\vec{u}=${tp(kk ?? 1)}\\cdot\\vec{n}\\ \\Rightarrow\\ g\\perp E`)];
  const l1 = W("Skalarprodukt", un === 0 ? "u · n = 0: g läuft parallel zur Ebene." : "u · n ≠ 0 und u ist kein Vielfaches von n: g schneidet E schief.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${texDotBr(g.u, E.n)}\\\\&=${tn(un)}\\end{aligned}`);
  if (c === "schief") return [l1];
  const pn = dotV(g.p, E.n);
  if (A) {
    const pa = subV(g.p, A), val = dotV(pa, E.n);
    return [l1, W("Punktprobe", c === "liegt" ? "Der Stützpunkt erfüllt die Normalengleichung: g liegt in E." : "Der Stützpunkt erfüllt die Normalengleichung nicht: g ist echt parallel zu E.", `\\begin{aligned}\\left(\\vec{p}-\\vec{a}\\right)\\cdot\\vec{n}&=${texVec(pa)}\\cdot ${texVec(E.n)}\\\\&=${tn(val)}${c === "liegt" ? "=" : "\\neq"}0\\end{aligned}`)];
  }
  return [l1, W("Punktprobe", c === "liegt" ? "Der Stützpunkt liegt in E: g liegt in E." : "Der Stützpunkt liegt nicht in E: g ist echt parallel zu E.", `\\begin{aligned}\\vec{p}\\cdot\\vec{n}&=${texDotBr(g.p, E.n)}\\\\&=${tn(pn)}${c === "liegt" ? "=" : "\\neq"}${tn(E.d)}\\end{aligned}`)];
}
/**
 * Runde 5: alle Kontrollbilder einer Aufgabe in der Ansicht, in der E am breitesten erscheint (dieselbe Ebene E in jedem
 * Schritt – sonst war E z. B. bei g₁ und g₃ nur ein schmaler Streifen, bei g₂ eine breite Fläche). Nur nicht entartete
 * Ansichten; danach die Namen frei. Fingerabdruck bleibt (keyAs).
 */
function sameView(steps: { worked?: unknown[] }[]) {
  const figs: Coord3Content[] = [];
  const holders: { arr: unknown[]; i: number }[] = [];
  const walk = (o: unknown) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) { o.forEach((x, i) => { if (x && typeof x === "object" && (x as { t?: string }).t === "coord3") { figs.push(x as Coord3Content); holders.push({ arr: o, i }); } else walk(x); }); return; }
    Object.values(o).forEach(walk);
  };
  steps.forEach((s) => walk(s.worked));
  if (figs.length < 2) return;
  const views = figs.map((f) => ({ angle: f.angle, depth: f.depth }));
  let best: { angle?: number; depth?: number } | null = null, bestSc = -1;
  for (const v of views) {
    const all = figs.map((f) => ({ ...f, ...v }) as Coord3Content);
    if (!all.every((f) => spaceOk(f) && spaceClean(f) && offAxes(f))) continue;
    const sc = Math.min(...all.map((f) => planeShrinkOf(f)));
    if (sc > bestSc + 1e-9) { bestSc = sc; best = v; }
  }
  if (!best) return;
  figs.forEach((f, k) => {
    if (f.angle === best!.angle && f.depth === best!.depth) return;
    const { angle: _a, depth: _d, ...rest } = f;
    const g = freePlaces({ ...rest, ...(best!.angle !== undefined ? { angle: best!.angle } : {}), ...(best!.depth !== undefined ? { depth: best!.depth } : {}), keyAs: f.keyAs ?? [f] } as Coord3Content, undefined, -99);
    holders[k].arr[holders[k].i] = g;
  });
}
function orGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  const n = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(n) || gcdV(n) !== 1) return null;
  const normalForm = level !== 2;
  const A = randV(rng, -3, 4);
  if (isZeroV(A)) return null;
  const E: Pl = plFromNormal(n, A);
  if (level === 2 && (E.d === 0 || Math.abs(E.d) > 20)) return null;
  let cases: Case4[];
  if (level === 1) cases = shuffle(rng, ["liegt", "orth", "schief"] as Case4[]);
  else if (level === 2) {
    const three = shuffle(rng, CASES).slice(0, 3);
    cases = shuffle(rng, [...three, pick(rng, three)]);
  } else cases = shuffle(rng, CASES).slice(0, 3);
  const given0: Content = normalForm ? mt(texNormalForm(A, n, { name: "E" })) : mt(texPl(E));
  const ov = overviewFig();
  const steps = [];
  const used = new Set<string>();
  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    let g: { p: V3; u: V3 } | null = null;
    for (let tries = 0; tries < 60 && !g; tries++) {
      const cand = lineOf(rng, E, c, normalForm && level === 1 ? A : normalForm && level === 3 ? null : null);
      if (!cand) continue;
      if (level === 1 && c === "liegt") cand.p = A;
      if (level === 3 && c === "liegt" && cand.p.join() === A.join()) continue;
      if (level === 3 && c === "parallel" && dotV(subV(cand.p, A), n) === 0) continue;
      const key = cand.p.join() + "|" + cand.u.join();
      if (used.has(key)) continue;
      if (c === "orth" && isZeroV(crossV(cand.u, n)) === false) continue;
      if (c === "schief" && (dotV(cand.u, n) === 0 || isZeroV(crossV(cand.u, n)))) continue;
      if ((c === "liegt" || c === "parallel") && dotV(cand.u, n) !== 0) continue;
      const act = classifyLinePlane(cand, E);
      const want = c === "liegt" ? "liegt" : c === "parallel" ? "parallel" : "schneidet";
      if (act !== want) continue;
      g = cand; used.add(key);
    }
    if (!g) return null;
    const gname = `g_{${i + 1}}`;
    const why = whyCase(g, E, c, normalForm ? A : null);
    const wrongs = CASES.filter((x) => x !== c).map((x) => ({ text: CASE_TXT[x], message: why[x], why: "Vergleiche zuerst u und n (Vielfache? Skalarprodukt 0?), dann den Stützpunkt mit der Ebene.", tag: "Lage verwechselt", rule: "u × n = o ⇒ orthogonal; u · n = 0 ⇒ parallel oder g liegt in E; sonst schief." }));
    const gi = `g${"₁₂₃₄"[i]}`;
    const hint = level === 1 ? `Vergleiche die Richtung von ${gi} mit $\\vec{n}$: Vielfache oder senkrecht? Prüfe dann den Stützpunkt.` : level === 2 ? `Vergleiche die Richtung von ${gi} mit $\\vec{n}$: Sind sie Vielfache voneinander, oder ist das Skalarprodukt 0? Nur bei Skalarprodukt 0 prüfst du danach den Stützpunkt.` : `Vergleiche die Richtung von ${gi} mit $\\vec{n}$. Erfüllt der Stützpunkt die Normalengleichung?`;
    const ch = mixChoice(rng, { text: CASE_TXT[c] }, wrongs);
    const st = step(`Wie liegt ${gi} zur Ebene E?`, [given0, lineGiven(gname, g.p, g.u), ch], hint, CASE_TXT[c], [...orWorked(g, E, c, normalForm ? A : null), ...lpWorked(g, E, "S", gi)]);
    if (ov) st.hintShow = [ov];
    steps.push(st);
  }
  sameView(steps);
  return { intro: [], steps, context: `or${level}-${cases.join("")}` };
}
reg("ebene-lage-ohne-rechnung", (r) => orGen(r, 1), (r) => orGen(r, 2), (r) => orGen(r, 3));

// ===========================================================================
// 13. ebene-lage-durchstosspunkt-koord

/** Gleichung nach dem Einsetzen: n·(p + t·u) = d, Summand für Summand */
function substTex(n: readonly number[], p: readonly number[], u: readonly number[], d: number, unit?: string): string {
  const U = unit ? `\\,\\text{${unit}}` : "";
  const rows = [0, 1, 2].filter((i) => n[i] !== 0).map((i, k) => {
    const c = n[i];
    const inner = unit ? `${p[i] === 0 ? "" : `${tn(p[i])}${U}`}${u[i] === 0 ? "" : `${p[i] === 0 ? (u[i] < 0 ? "-" : "") : u[i] < 0 ? "-" : "+"}${Math.abs(u[i]) === 1 ? "" : tn(Math.abs(u[i]))}${U}\\cdot t`}` || "0" : rowEqTex(p[i], u[i]);
    const sign = c < 0 ? "-" : k === 0 ? "" : "+";
    return `${k === 0 ? "&" : "&"}${sign}${Math.abs(c) === 1 ? "" : `${tn(Math.abs(c))}\\cdot `}\\left(${inner}\\right)`;
  });
  return `\\begin{aligned}${rows.join("\\\\")}\\\\&=${tn(d)}${U}\\end{aligned}`;
}
const dpWorked = (g: { p: V3; u: V3 }, E: Pl, t: number | null, D: V3 | null, rel: LGRel, pre: ReturnType<typeof W>[] = []) => {
  const k = dotV(E.n, g.u), c = dotV(E.n, g.p);
  const out = [
    W("Gerade in E einsetzen", "Jeder Punkt der Geraden hat die Koordinaten p + t · u; setze sie in die Gleichung von E ein.", substTex(E.n, g.p, g.u, E.d)),
    W("Zusammenfassen", "Zusammenfassen nach t.", `${tn(k)}\\cdot t${c < 0 ? "-" : "+"}${tn(Math.abs(c))}=${tn(E.d)}`),
  ];
  if (rel === "schneidet") {
    out.push(W("Gleichung lösen", "Nach t auflösen.", tSolve(E.d, c, k, t!)));
    out.push(W("Durchstoßpunkt", "t in die Geradengleichung einsetzen.", `${texPt("D", D!)}\\ \\text{mit}\\ \\vec{x}=${texVec(g.p)}+${tp(t!)}\\cdot ${texVec(g.u)}`));
  } else if (rel === "parallel") out.push(W("Deutung", `Es bleibt eine falsche Aussage: ${tn(c)} = ${tn(E.d)} geht für kein t. Es gibt keinen gemeinsamen Punkt.`, `${tn(c)}\\neq ${tn(E.d)}`));
  else out.push(W("Deutung", `Es bleibt eine wahre Aussage für jedes t: Jeder Punkt der Geraden liegt in E (unendlich viele gemeinsame Punkte).`, `${tn(c)}=${tn(E.d)}`));
  return [...pre, ...out];
};
const D_ERR: Wrong[] = [];
/** Kontrollbild Durchstoßpunkt: Ebenenstück reicht um D herum, damit D deutlich innerhalb liegt (nicht an der Kante) */
const DK_PAD = 1.5;
void D_ERR;
function dkGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  if (level === 1) {
    const u = randV(rng, -3, 3, { maxZeros: 1 });
    if (isZeroV(u) || gcdV(u) !== 1) return null;
    const t0 = pick(rng, [1, 2, 3, 4]) * (coin(rng) ? 1 : -1);
    const D = mulV(u, t0);
    const n = randV(rng, -3, 4, { maxZeros: 1 });
    if (isZeroV(n) || dotV(n, u) === 0 || gcdV(n) > 1) return null;
    const E: Pl = plFromNormal(n, D);
    if (E.d === 0 || Math.abs(E.d) > 24) return null;
    const g = { p: [0, 0, 0] as V3, u };
    const given = [mt(texPl(E)), mt(`g\\colon\\ \\vec{x}=t\\cdot ${texVec(u)}`), ...lpTask(g, E)];
    const s1 = { ...step("Berechne den Parameterwert t des Durchstoßpunkts.", [...given, mx().t("t=").gap(nf(t0, [[-t0, "Prüfe das Vorzeichen beim Auflösen.", "Bringe in der Gleichung aus Schritt 1 die Zahl ohne $t$ auf die andere Seite. Wodurch teilst du?", "Vorzeichen", "k·t = d nach t auflösen: durch k teilen.", "Vorzeichen beim Auflösen beachten."], [dotV(n, u) === 1 ? 0 : E.d, "Das ist die rechte Seite d; t ergibt sich erst nach dem Teilen durch den Faktor vor t.", "Der Faktor vor t ist nicht 1; nach dem Umstellen wird dividiert.", "nicht geteilt", "t = d : (Faktor vor t).", "Noch durch den Faktor vor t teilen."]], { width: 3 })).done("left")],
      "Jede Koordinate von $g$ hat die Form $t\\cdot u_i$. Welche 3 Summanden mit $t$ entstehen?", `t = ${fmN(t0)}`, dpWorked(g, E, t0, D, "schneidet").slice(0, 3)), hintRetry: tRetry(E.n, u) };
    const dW: Wrong[] = [{ v: u, message: "Das ist nur der Richtungsvektor. Setze t in die Geradengleichung x = t · u ein.", why: "Der Durchstoßpunkt entsteht, wenn der Parameterwert mit dem Richtungsvektor multipliziert wird.", tag: "Richtungsvektor", short: "t · u rechnen." }, { v: [t0, t0, t0], message: "t ist nur der Parameter, kein Punkt: Setze ihn in die Geradengleichung ein.", why: "Der Parameter t ist eine Zahl, kein Koordinatentripel.", tag: "nur t", short: "t in x = t · u einsetzen." }, { v: [t0, 0, 0], message: "t ist nur der Parameter: Multipliziere ihn mit dem Richtungsvektor.", why: "Der Punkt ist das Produkt t · u, nicht t an der ersten Stelle.", tag: "t an einer Stelle", short: "t mit jeder Komponente von u multiplizieren." }];
    // das Bild nur in Schritt 1 (nicht dieselbe Skizze untereinander)
    const s2 = { ...step("Berechne die Koordinaten des Durchstoßpunkts D.", [...given.filter((c) => !(c.t === "coord3" || (c.t === "text" && "keyAs" in c))), ptInput(D, { name: "D", wrongs: dW })], "Welche 3 Koordinaten hat $D$, wenn du $t$ in $g$ einsetzt?", pT("D", D), [...dpWorked(g, E, t0, D, "schneidet").slice(3), ...lpWorked(g, E, "D", "g", undefined, DK_PAD)]), hintRetry: coordRetry(g.p, t0, u) };
    return { intro: [], steps: [s1, s2], context: "dk1" };
  }
  const rel: LGRel = level === 2 ? "schneidet" : sk(rng, [60, 20, 20]);
  const lp = makeLinePlane(rng, rel, { uMax: 3 });
  const { E, g } = lp;
  const t0 = lp.t ?? null;
  const k = dotV(E.n, g.u), c = dotV(E.n, g.p);
  // Stufe 3 fragt nach der Lage: dort zeigt das Bild die Antwort und steht nur im Lösungsweg
  const given = [mt(texPl(E)), lineGiven("g", g.p, g.u), ...(level === 2 ? lpTask(g, E) : [])];
  const eqField = () => mx().t("\\slot{0}").done("left");
  void eqField;
  const f = mx().gap(nf(k, dotWrongs(E.n, g.u), { width: 3 })).t("\\cdot t+").gap(nf(c, dotWrongs(E.n, g.p), { width: 3 })).t(`=${tn(E.d)}`).done("left");
  const s1 = { ...step("Setze die Gerade in die Gleichung von E ein und fasse zusammen. Trage die Zahlen ein.", [...given, f], "Jede Koordinate von $g$ hat die Form $p_i+t\\cdot u_i$. Welche 3 Summanden mit $t$ entstehen?", `${fmN(k)}·t ${c < 0 ? "−" : "+"} ${fmN(Math.abs(c))} = ${fmN(E.d)}`, dpWorked(g, E, t0, lp.D ?? null, rel).slice(0, 2)), hintRetry: tRetry(E.n, g.u) };
  const steps: Step[] = [s1];
  if (level === 2) {
    const tW: NFWrong[] = [[cl((E.d + c) / k), "Beim Auflösen von k·t + c = d wird c subtrahiert: k·t = d − c, nicht d + c.", "Zahl ohne t auf die andere Seite subtrahieren.", "Die Zahl ohne t wird auf beiden Seiten subtrahiert.", "Umstellung", "k·t + c = d ⇒ k·t = d − c.", "Zahl ohne t subtrahieren, dann durch den Faktor teilen."], [cl(-t0!), "Prüfe das Vorzeichen beim Auflösen.", "Schritt für Schritt mit Vorzeichen auflösen.", "Nach dem Subtrahieren wird durch den Faktor vor t geteilt; dabei kann das Vorzeichen wechseln.", "Vorzeichen", "Beim Teilen durch eine negative Zahl dreht sich das Vorzeichen.", "Vorzeichen beim Auflösen beachten."]];
    const givenNoFig = given.filter((c) => !(c.t === "coord3" || (c.t === "text" && "keyAs" in c)));
    steps.push({ ...step("Löse die Gleichung nach t.", [...givenNoFig, mt(`${tn(k)}\\cdot t${c < 0 ? "-" : "+"}${tn(Math.abs(c))}=${tn(E.d)}`), mx().t("t=").gap(nf(t0!, tW, { width: 3 })).done("left")], "Bringe in der Gleichung aus Schritt 1 die Zahl ohne $t$ auf die andere Seite. Wodurch teilst du?", `t = ${fmN(t0!)}`, dpWorked(g, E, t0, lp.D!, rel).slice(2, 3)), hintRetry: linRetry(c, E.d) });
    steps.push({ ...step("Berechne die Koordinaten des Durchstoßpunkts D.", [...givenNoFig, ptInput(lp.D!, { name: "D", wrongs: [{ v: g.u, message: "Das ist nur der Richtungsvektor. Setze t in die Geradengleichung ein.", why: "Der Durchstoßpunkt entsteht, wenn t mit dem Richtungsvektor multipliziert und zum Stützpunkt addiert wird.", tag: "Richtungsvektor", short: "p + t · u einsetzen." }, { v: addV(g.p, mulV(g.u, -t0!)), message: "Prüfe das Vorzeichen von t beim Einsetzen.", why: "Ein negatives t dreht die Richtung des Vektors um.", tag: "Vorzeichen", short: "t mit Vorzeichen in die Geradengleichung einsetzen." }] })], "Welche 3 Koordinaten hat $D$, wenn du $t$ in $g$ einsetzt?", pT("D", lp.D!), [...dpWorked(g, E, t0, lp.D!, rel).slice(3), ...lpWorked(g, E, "D", "g", undefined, DK_PAD)]), hintRetry: coordRetry(g.p, t0!, g.u) });
    return { intro: [], steps, context: "dk2" };
  }
  // Stufe 3: drei Fälle
  const opts = ["genau ein gemeinsamer Punkt", "kein gemeinsamer Punkt", "unendlich viele gemeinsame Punkte"];
  const right = rel === "schneidet" ? 0 : rel === "parallel" ? 1 : 2;
  const ch = mixChoice(rng, { text: opts[right] }, [0, 1, 2].filter((i) => i !== right).map((i) => ({
    text: opts[i],
    message: i === 0 ? `Der Faktor vor t ist ${tn(k)}: Die Gleichung hat dann keine eindeutige Lösung für t.`.replace(/-/g, "−") : i === 1 ? (rel === "liegt" ? "Die Gleichung wird zu einer wahren Aussage: Sie gilt für jedes t, nicht für keines." : `Der Faktor vor t ist ${tn(k)} ≠ 0: Es gibt genau eine Lösung für t.`.replace(/-/g, "−")) : (rel === "parallel" ? "Die Gleichung wird zu einer falschen Aussage: Sie hat keine Lösung." : `Der Faktor vor t ist ${tn(k)} ≠ 0: Es gibt genau eine Lösung für t.`.replace(/-/g, "−")),
    why: "Nach dem Einsetzen bleibt k·t + c = d. Der Koeffizient k entscheidet: k ≠ 0 ⇒ genau eine Lösung, k = 0 ⇒ 0 = d (falsch, kein Punkt) oder 0 = 0 (wahr, unendlich viele).",
    tag: "Anzahl der Lösungen", rule: "k ≠ 0 ⇒ ein Punkt; k = 0 und c ≠ d ⇒ kein Punkt; k = 0 und c = d ⇒ g liegt in E.",
  })));
  const ai = (ch as { answer: number[] }).answer[0];
  steps.push(step("Wie viele gemeinsame Punkte haben g und E?", [...given, mt(`${tn(k)}\\cdot t${c < 0 ? "-" : "+"}${tn(Math.abs(c))}=${tn(E.d)}`), ch], "Steht vor $t$ die Zahl 0? Dann entscheidet die übrige Aussage über die Anzahl der gemeinsamen Punkte.", opts[right], dpWorked(g, E, t0, lp.D ?? null, rel).slice(2, 3).length ? [W("Deutung", rel === "schneidet" ? "Der Faktor vor t ist nicht 0: genau eine Lösung." : rel === "parallel" ? "Der Faktor vor t ist 0 und die Aussage ist falsch: keine Lösung." : "Der Faktor vor t ist 0 und die Aussage ist wahr: jedes t löst sie.", `${tn(k)}\\cdot t${c < 0 ? "-" : "+"}${tn(Math.abs(c))}=${tn(E.d)}`), ...lpWorked(g, E, "D", "g", undefined, DK_PAD)] : []));
  if (rel === "schneidet") {
    const tW: NFWrong[] = [[cl((E.d + c) / k), "Beim Auflösen von k·t + c = d wird c subtrahiert: k·t = d − c, nicht d + c.", "Zahl ohne t auf die andere Seite subtrahieren.", "Die Zahl ohne t wird auf beiden Seiten subtrahiert.", "Umstellung", "k·t + c = d ⇒ k·t = d − c.", "Zahl ohne t subtrahieren, dann durch den Faktor teilen."], [cl(-t0!), "Prüfe das Vorzeichen beim Auflösen.", "Schritt für Schritt mit Vorzeichen auflösen.", "Nach dem Subtrahieren wird durch den Faktor vor t geteilt; dabei kann das Vorzeichen wechseln.", "Vorzeichen", "Beim Teilen durch eine negative Zahl dreht sich das Vorzeichen.", "Vorzeichen beim Auflösen beachten."]];
    const sA = { ...step("Löse die Gleichung nach t.", [...given, mx().t("t=").gap(nf(t0!, tW, { width: 3 })).done("left")], "Bringe in der Gleichung aus Schritt 1 die Zahl ohne $t$ auf die andere Seite. Wodurch teilst du?", `t = ${fmN(t0!)}`, dpWorked(g, E, t0, lp.D!, rel).slice(2, 3)), hintRetry: linRetry(c, E.d) };
    const sB = { ...step("Berechne die Koordinaten des Durchstoßpunkts D.", [...given, ptInput(lp.D!, { name: "D", wrongs: [{ v: g.u, message: "Das ist nur der Richtungsvektor. Setze t in die Geradengleichung ein.", why: "Der Durchstoßpunkt entsteht, wenn t mit dem Richtungsvektor multipliziert und zum Stützpunkt addiert wird.", tag: "Richtungsvektor", short: "p + t · u einsetzen." }, { v: addV(g.p, mulV(g.u, -t0!)), message: "Prüfe das Vorzeichen von t beim Einsetzen.", why: "Ein negatives t dreht die Richtung des Vektors um.", tag: "Vorzeichen", short: "t mit Vorzeichen einsetzen." }] })], "Welche 3 Koordinaten hat $D$, wenn du $t$ in $g$ einsetzt?", pT("D", lp.D!), dpWorked(g, E, t0, lp.D!, rel).slice(3)), hintRetry: coordRetry(g.p, t0!, g.u) };
    sA.showIf = { step: 1, equals: [ai] };
    sB.showIf = { step: 1, equals: [ai] };
    steps.push(sA, sB);
  }
  return { intro: [], steps, context: `dk3-${rel}` };
}
reg("ebene-lage-durchstosspunkt-koord", (r) => dkGen(r, 1), (r) => dkGen(r, 2), (r) => dkGen(r, 3));

// ===========================================================================
// 14. ebene-lage-durchstosspunkt-par

interface Par { p: V3; u: V3; w: V3; n: V3; E: Pl; g: { p: V3; u: V3 }; t: number; D: V3 }
function buildPar(rng: Rng, level: 1 | 2 | 3): Par | null {
  const zeros = level === 1;
  const p = level === 3 ? (coin(rng) ? ([0, 0, 0] as V3) : randV(rng, 0, 5, { maxZeros: 1 })) : randV(rng, -3, 4, { maxZeros: 1 });
  const u = randV(rng, -3, 3, zeros ? { minZeros: 1, maxZeros: 1 } : { maxZeros: 1 });
  const w = randV(rng, -3, 3, zeros ? { minZeros: 1, maxZeros: 1 } : { maxZeros: 1 });
  if (isZeroV(u) || isZeroV(w)) return null;
  const n = crossV(u, w);
  if (isZeroV(n) || n.some((x) => Math.abs(x) > 12)) return null;
  const r0 = randInt(rng, -2, 2), s0 = randInt(rng, -2, 2);
  const D = addV(p, addV(mulV(u, r0), mulV(w, s0)));
  const v = randV(rng, -3, 3, { maxZeros: 1 });
  if (isZeroV(v) || dotV(n, v) === 0 || gcdV(v) !== 1) return null;
  const t = level === 3 ? pick(rng, [1, 2, 3, 4]) : pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
  const q = subV(D, mulV(v, t));
  if (q.some((x) => Math.abs(x) > 10) || D.some((x) => Math.abs(x) > 10)) return null;
  if (level === 3 && (v[2] >= 0 || [p, q, D].some((P) => P.some((x) => x < 0)))) return null;
  const E: Pl = { n, d: dotV(n, p) };
  if (Math.abs(E.d) > 40) return null;
  return { p, u, w, n, E, g: { p: q, u: v }, t, D };
}
const CTX_PAR = [
  { id: "seil", e: () => `Ein Hang liegt in der Ebene E (Koordinaten in m).`, g: (q: string, v: string) => `Ein Seil wird von der Hütte H${q} in Richtung v = ${v} gespannt.`, q: "Wo trifft das Seil den Hang?", pn: "H" },
  { id: "licht", e: () => `Eine ebene Dachfläche liegt in der Ebene E (Koordinaten in m).`, g: (q: string, v: string) => `Ein Lichtstrahl geht von der Lampe L${q} in Richtung v = ${v} aus.`, q: "Wo trifft der Lichtstrahl das Dach?", pn: "L" },
  { id: "band", e: () => `Eine Rampe liegt in der Ebene E (Koordinaten in m).`, g: (q: string, v: string) => `Ein Kran lässt ein Seil von der Rolle R${q} in Richtung v = ${v} herab.`, q: "Wo trifft das Seil die Rampe?", pn: "R" },
];
/**
 * Schrägbild zur Sachaufgabe: Ebenenstück (Hang, Dach, Rampe) und Anfangspunkt mit Strahl.
 * Aufgabe (solved = false): Anfangspunkt mit Namen und Strahl v, der sichtbar auf die Fläche trifft (Runde 5: ein
 * Stummel bis 70 % des Wegs wirkte wie ein kurzer Pfeil an L); der Auftreffpunkt ist nicht markiert – ohne Zahlen an den
 * Achsen verrät das Bild die Koordinaten nicht.
 * Lösungsweg (solved = true): Strahl bis zum Durchstoßpunkt D, D markiert.
 * Runde 4: Das Ebenenstück liegt nur im Quader um Stützpunkt und Durchstoßpunkt (nicht um den Anfangspunkt) – der
 * Anfangspunkt steht damit außerhalb des Stücks; die Ansicht wählt rayView (Strahl lang, Anfangspunkt neben der Fläche).
 */
/** Anteile des Wegs Anfangspunkt → Durchstoßpunkt: Spitze des Richtungspfeils v bzw. Ende des gestrichelten Strahls */
const RAY_V = 0.38, RAY_END = 0.68;
const rayAt = (P: Par, f: number) => P.g.p.map((x, k) => Math.round((x + f * (P.D[k] - x)) * 1000) / 1000) as P3;
function parScene(P: Par, pn: string, solved: boolean): Omit<Coord3Content, "t"> | null {
  // Runde 5: kein Ebenenstück im Quader ab dem Ursprung (das war viel größer als der Strahl, der Anfangspunkt lag
  // optisch auf der Fläche), sondern ein kleines Quadrat am Durchstoßpunkt. Es ist vom Anfangspunkt weg verschoben
  // (Richtung: Lotfußpunkt des Anfangspunkts → D in E), sodass der Anfangspunkt im Bild neben der Fläche steht und der
  // Strahl sichtbar auf die Fläche zuläuft; D liegt nicht in der Mitte des Stücks (verrät nichts)
  const LD = subV(P.D, P.g.p);
  const len = Math.sqrt(n2(LD));
  const nu = (v: readonly number[]) => { const l = Math.sqrt(n2(v)); return v.map((x) => x / l); };
  const nn = nu(P.E.n);
  const dn = LD.reduce((s, x, k) => s + x * nn[k], 0);
  const latRaw = LD.map((x, k) => x - dn * nn[k]);
  const e1 = nu(n2(latRaw) > 1e-6 ? latRaw : P.u);
  const e2 = nu(crossV(P.E.n, e1 as unknown as V3));
  const h = Math.max(0.9, 0.33 * len);
  const c0 = e1.map((x, k) => P.D[k] + 0.6 * h * x);
  const corner = (a: number, b: number) => c0.map((x, k) => Math.round((x + a * h * e1[k] + b * h * e2[k]) * 1000) / 1000) as P3;
  const pl = { points: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], label: "E", color: "accent" as const };
  const all = boxOf([P.g.p, P.D, ...pl.points], 0.5, 0.3);
  return {
    axes: axesOf(all.lo, all.hi),
    planes: [pl],
    points: [{ at: P.g.p, label: pn }, ...(solved ? [{ at: P.D, label: "D", color: "g3" as const }] : [])],
    // Runde 6: in der Aufgabe v als kurzer Richtungspfeil an L, danach der Strahl gestrichelt mit Pfeil Richtung Fläche,
    // der deutlich vor der Fläche endet (Auftreffpunkt nicht verraten); im Lösungsweg der Strahl bis D
    segments: solved ? [{ from: P.g.p, to: P.D, color: "coral" as const, arrow: true }] : [
      { from: P.g.p, to: rayAt(P, RAY_V), color: "coral" as const, arrow: true, label: "v" },
      { from: rayAt(P, RAY_V), to: rayAt(P, RAY_END), color: "coral" as const, arrow: true, dashed: true },
    ],
  };
}
/** Abstand (Bildeinheiten) des Punkts q vom Vieleck poly; negativ, wenn q innen liegt */
function polyDist(q: readonly number[], poly: readonly (readonly number[])[]): number {
  let inside = false, d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    const ex = b[0] - a[0], ey = b[1] - a[1], l2 = ex * ex + ey * ey;
    const t = l2 ? Math.max(0, Math.min(1, ((q[0] - a[0]) * ex + (q[1] - a[1]) * ey) / l2)) : 0;
    d = Math.min(d, Math.hypot(q[0] - a[0] - t * ex, q[1] - a[1] - t * ey));
  }
  return inside ? -d : d;
}
/**
 * Ansichten (Winkel, Verkürzung der x₁-Achse) für den Strahl, beste zuerst: Weg vom Anfangspunkt zum Durchstoßpunkt im Bild
 * lang, Anfangspunkt deutlich neben dem Ebenenstück, Ebenenstück nicht von der Kante gesehen.
 */
function rayViews(c: Omit<Coord3Content, "t">, L: V3, D: V3): { angle: number; depth?: number }[] {
  const poly3 = c.planes?.[0]?.points ?? [];
  const l3 = Math.sqrt(dotV(subV(D, L), subV(D, L)));
  const out: { angle: number; depth?: number; sc: number }[] = [];
  for (const depth of [undefined, 0.9, 1, 0.5]) for (const angle of [45, 30, 60, 35, 55, 25, 65, 20, 40, 50, 15, 10, 70]) {
    const pr = (p: readonly number[]) => project3(p, depth, angle);
    const a = pr(L), b = pr(D);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) / l3;
    const poly = poly3.map(pr);
    // Runde 6: Strahl in Bildpunkten (Maßstab wie coord3Layout bei etwa 300 × 440 px) – eine Ansicht mit langem Strahl,
    // aber breitem Bild (x₁-Achse fast waagerecht) zeichnet den Strahl trotzdem klein
    const ext: number[][] = [L, D, ...poly3];
    for (let k = 0; k < 3; k++) { const e = [0, 0, 0], f = [0, 0, 0]; e[k] = (c.axes?.pos?.[k] ?? 0) + 0.7; f[k] = -(c.axes?.neg?.[k] ?? 0); ext.push(e, f); }
    const xs = ext.map((q) => pr(q)[0]), ys = ext.map((q) => pr(q)[1]);
    const u = Math.min(232 / Math.max(1, Math.max(...xs) - Math.min(...xs)), 372 / Math.max(1, Math.max(...ys) - Math.min(...ys)));
    const px = len * l3 * u;
    const off = polyDist(a, poly);
    // Ende des gestrichelten Strahls (Aufgabe) soll im Bild neben der Fläche liegen, sonst wirkt es wie „trifft hier auf“
    const offEnd = polyDist(pr(subV(D, L).map((x, k) => L[k] + RAY_END * x)), poly);
    // Fläche des Bildvielecks im Verhältnis zur wahren Fläche (Schnürsenkel)
    const area2 = (ps: readonly (readonly number[])[]) => Math.abs(ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
    const tri3 = poly3.slice(1).reduce((s, p, i) => (i === 0 ? s : s + Math.sqrt(n2(crossV(subV(p as V3, poly3[0] as V3), subV(poly3[i] as V3, poly3[0] as V3))))), 0);
    const area = tri3 > 1e-9 ? area2(poly) / tri3 : 0;
    out.push({ angle, ...(depth ? { depth } : {}), sc: 4 * Math.min(len, 0.9) + 6 * Math.min(px / 90, 1.2) + 3 * Math.max(-1, Math.min(off, 0.8)) + 3 * Math.min(area, 0.45) - (angle < 20 || angle > 65 ? 0.5 : 0) + 3 * Math.max(-0.5, Math.min(offEnd, 0.5)) });
  }
  return out.sort((x, y) => y.sc - x.sc).map((o) => ({ angle: o.angle, ...(o.depth ? { depth: o.depth } : {}) }));
}
const n2 = (v: readonly number[]) => v.reduce((s, x) => s + x * x, 0);
/** Bild mit der ersten Strahl-Ansicht, die sauber ist (keine Überdeckungen, Namen frei); sonst die übliche ruhigste Ansicht */
function rayFig(c: Omit<Coord3Content, "t">, L: V3, D: V3): { fig: Coord3Content; k: number } | null {
  for (const v of rayViews(c, L, D).slice(0, 16)) {
    const r = fig3k({ ...c, ...v });
    if (r && r.fig.angle === v.angle && r.fig.depth === v.depth && minLabelClear(r.fig, 380) >= 3) return r;
  }
  return fig3k(c, { tidy: true, arrows: 30 });
}
function dpGen(rng: Rng, level: 1 | 2 | 3): Draft | null {
  const P = buildPar(rng, level);
  if (!P) return null;
  const { p, u, w, n, E, g, t, D } = P;
  const unit = level === 3 ? "m" : undefined;
  const c = level === 3 ? pick(rng, CTX_PAR) : null;
  const givenE = planeGiven("E", p, u, w, { unit });
  const givenG = level === 3 ? text(`${c!.g(`(${g.p.map((x) => `${fmN(x)} m`).join(" | ")})`, `${vT(g.u)} m`)} ${c!.q}`) : lineGiven("g", g.p, g.u);
  const sc0 = level === 3 ? parScene(P, c!.pn, false) : null;
  // Runde 4: eigene Ansicht für den Strahl (lang, Anfangspunkt neben der Fläche); zählt nicht zum Fingerabdruck
  const r0 = sc0 ? rayFig(sc0, g.p, D) : null;
  const fg: Content[] = r0 ? [keyless(r0.fig), keyless<Content>({ t: "text", parts: [`Ein Strich auf den Achsen steht für ${r0.k} m.`] })] : [];
  const given: Content[] = level === 3 ? [text(c!.e()), givenE, givenG, ...fg] : [givenE, givenG];
  const sc1 = parScene(P, level === 3 ? c!.pn : "Q", true);
  const r1 = sc1 ? rayFig(sc1, g.p, D) : null;
  const fsTxt = level === 3 ? "Der Strahl vom Anfangspunkt bis zum Durchstoßpunkt D; das Bild lässt sich drehen." : "Die Gerade durchstößt E im Punkt D; das Bild lässt sich drehen.";
  const fs = r1 ? [Wfig("Kontrolle im Bild", r1.k === 1 ? fsTxt : `${fsTxt} Ein Strich auf den Achsen steht für ${r1.k} ${level === 3 ? "m" : "Einheiten"}.`, r1.fig)] : [];
  const s1 = { ...step("Berechne einen Normalenvektor von E (Vektorprodukt der Spannvektoren).", [...given, vecInput(n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...n] }, wrongs: crossWrongs(n, u, w) })], "$E$ ist in Parameterform mit 2 Spannvektoren gegeben: Welche stehen hinter $r$ und $s$? Welches Produkt aus ihnen liefert $\\vec{n}$?", `n = ${vT(n)}`, [...(unit ? [W("Einheit", "Der Normalenvektor beschreibt nur eine Richtung und hat keine Einheit: Rechne mit den Zahlen der Spannvektoren.", `\\vec{n}\\ \\text{ohne Einheit}`)] : []), crossLine(u, w, n)]), hintRetry: crossRetry(u, w) };
  const s2 = { ...step("Gib die Koordinatengleichung von E an.", [...given, kgInput(E, kgSame(E))], "$\\vec{n}$ hat 3 Zahlen. Welchen Punkt von $E$ multiplizierst du damit für $d$?", txtPl(E), [dLine(n, p, "\\vec{p}", unit), W("Koordinatengleichung", `Zahlen von n vor x₁, x₂, x₃, rechts d${unit ? " (Koordinaten in m, Gleichung ohne Einheit)" : ""}.`, texPl(E))]), hintRetry: dotRetry(p, "\\vec{p}") };
  const k = dotV(E.n, g.u), cc = dotV(E.n, g.p);
  const worked = [
    ...(level === 3 ? [W("Gerade aufstellen", "Die Gerade geht durch den Anfangspunkt mit der gegebenen Richtung (t hat keine Einheit).", `g\\colon\\ \\vec{x}=${texVec(g.p, { unit })}+t\\cdot ${texVec(g.u, { unit })}`)] : []),
    W("In E einsetzen", "Koordinaten der Geraden in die Koordinatengleichung einsetzen.", substTex(E.n, g.p, g.u, E.d, unit)),
    unit
      ? W("Zusammenfassen und lösen", "Nach t auflösen; die Einheit m kürzt sich.", `\\begin{aligned}${tn(k)}\\,\\text{m}\\cdot t${cc < 0 ? "-" : "+"}${tn(Math.abs(cc))}\\,\\text{m}&=${tn(E.d)}\\,\\text{m}\\\\t&=\\frac{${tn(E.d)}\\,\\text{m}-${tp(cc)}\\,\\text{m}}{${tn(k)}\\,\\text{m}}=${tn(t)}\\end{aligned}`)
      : W("Zusammenfassen und lösen", "Nach t auflösen.", `\\begin{aligned}${tn(k)}\\cdot t${cc < 0 ? "-" : "+"}${tn(Math.abs(cc))}&=${tn(E.d)}\\\\${tSolve(E.d, cc, k, t).replace(/^t=/, "t&=")}\\end{aligned}`),
  ];
  const tW: NFWrong[] = [[cl(-t), "Prüfe das Vorzeichen beim Auflösen.", "Schritt für Schritt mit Vorzeichen auflösen.", "Nach dem Subtrahieren wird durch den Faktor vor t geteilt; dabei kann das Vorzeichen wechseln.", "Vorzeichen", "Beim Teilen durch eine negative Zahl dreht sich das Vorzeichen.", "Vorzeichen beim Auflösen beachten."], [cl((E.d + cc) / k), "Beim Auflösen von k·t + c = d wird c subtrahiert: k·t = d − c, nicht d + c.", "Zahl ohne t auf die andere Seite subtrahieren.", "Die Zahl ohne t wird auf beiden Seiten subtrahiert.", "Umstellung", "k·t + c = d ⇒ k·t = d − c.", "Zahl ohne t subtrahieren, dann teilen."]];
  const s3 = { ...step(`Berechne den Parameterwert t des Durchstoßpunkts${unit ? " (ohne Einheit)" : ""}.`, [...given, mx().t("t=").gap(nf(t, tW, { width: 3 })).done("left")], "Welche 3 Zahlen der Geraden setzt du in die Koordinatengleichung ein?", `t = ${fmN(t)}`, worked), hintRetry: tRetry(E.n, g.u) };
  const s4 = { ...step(`Berechne die Koordinaten des Durchstoßpunkts D${unit ? " (in m, ohne Einheit)" : ""}.`, [...given, ptInput(D, { name: "D", wrongs: [{ v: g.u, message: "Das ist nur der Richtungsvektor. Setze t in die Geradengleichung ein.", why: "Der Durchstoßpunkt entsteht, wenn t mit dem Richtungsvektor multipliziert und zum Stützpunkt addiert wird.", tag: "Richtungsvektor", short: "Stützpunkt + t · Richtungsvektor einsetzen." }, { v: addV(g.p, mulV(g.u, -t)), message: "Prüfe das Vorzeichen von t beim Einsetzen.", why: "Ein negatives t dreht die Richtung des Vektors um.", tag: "Vorzeichen", short: "t mit Vorzeichen einsetzen." }] })], "Welche 3 Koordinaten hat $D$, wenn du $t$ in $g$ einsetzt?", pT("D", D), [
    W("Durchstoßpunkt", unit ? "t in die Geradengleichung einsetzen (Einheit in jeder Zeile)." : "t in die Geradengleichung einsetzen.", `\\begin{aligned}\\overrightarrow{OD}&=${texVec(g.p, { unit })}+${tp(t)}\\cdot ${texVec(g.u, { unit })}\\\\&=${texVec(D, { unit })}\\end{aligned}`),
    ...fs,
  ]), hintRetry: coordRetry(g.p, t, g.u) };
  return { intro: [], steps: [s1, s2, s3, s4], context: `dp${level}${c ? "-" + c.id : ""}` };
}
reg("ebene-lage-durchstosspunkt-par", (r) => dpGen(r, 1), (r) => dpGen(r, 2), (r) => dpGen(r, 3));
void texAB; void plFromParam; void onPl; void texDot; void texDotU; void AX;
