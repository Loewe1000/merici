// Selbsttest der neuen Formate Klasse 8–10 (von selftest.ts aufgerufen): typische Eingaben → erwartete Bewertung und
// Fehlercodes; dazu Formprüfungen für Graphen-Vorschriften und gezogene Kurven.
import { checkGap, checkStep, collectGaps, functionPrefix, shownAnswer, solutionInput, stepTermVars, type AnyGap } from "./check";
import { contentKey, taskKey } from "./blocks/registry";
import { drawFresh } from "./session";
import { figureLabelCollisions, figureLint } from "@schule/luecken/src/ui/content/figureLayout";
import { coord3Lint } from "@schule/luecken/src/ui/content/coord3Layout";
import { describeSketch, sketchProblems, sketchText } from "@schule/luecken/src/content/sketch";
import { sketchLint } from "@schule/luecken/src/ui/content/sketchLayout";
import { arch, ladderOnWall, rectangle, throwPath, vesselCard } from "@schule/luecken/src/content/sketchkit";
import { solid3Lint } from "@schule/luecken/src/content/solid3";
import { angleDeg, box3, collinear, inSpan, lineRel, lineVsPlane, onLine, planeVsPlane, pointOnPlaneEq, rank, samePlane, samePlaneEq, sameLine } from "@schule/luecken/src/content/vec";
import { fromNumber, parseDecimal, planeContainsLine, planePlaneRelation, rvFrom, toText } from "@schule/luecken/src/content/exact";
import { multiChoice, quota } from "./blocks/util-common";
import { FICTIONAL_NAMES } from "@schule/kern/src/content/names";
import { checkShowIf, conditionInputs, nextShownStep } from "@schule/luecken/src/content/steps";
import { markWork, nextLine } from "@schule/luecken/src/content/lines";
import { isWork, workGaps } from "@schule/luecken/src/content/work";
import { areaPieces, compileFn } from "@schule/luecken/src/content/fn";
import { mathToText, narrowEquationTex, renderMath } from "@schule/luecken/src/content/math";
import { typstMathToTex } from "@schule/luecken/src/content/typst";
import { polyHandleCount } from "@schule/luecken/src/content/curvepoly";
import { parsePasted, pasteInputs, tableToGeoGebra } from "@schule/luecken/src/content/paste";
import { equivalentUpToConstant, evaluateCondition, lettersOf, parseTerm, stripConstant, termFormRemark, termInputText } from "@schule/luecken/src/content/term";
import { curveParams, curveSolution, roundTo, setCurveWindow, solsetParts } from "@schule/luecken/src/content/formats";
import { boxStart, histWrong } from "@schule/luecken/src/content/stats11";
import { constrLint, constrResolve } from "@schule/luecken/src/content/constr";
import { chainPlain, chainSubmit, chainUndo, checkChain, emptyChainInput, startRow, type ChainInput } from "./eqchain";
import { buildOpChain } from "./blocks/util-opchain";
import { opchainGaps, opchainPlain, chainApply, CHAIN_INV } from "@schule/luecken/src/content/opchain";
import { createRng } from "./rng";
import type { BoxplotGap, HistGap, CircleGap, Content, CurveGap, GapInput, GridPointGap, GapVerdict, NumberGap, Step, Task, TermGap, VecRule } from "./types";

type Fail = (where: string, message: string) => void;

const summary = (verdict: GapVerdict) => `${verdict.status}${"code" in verdict && verdict.code ? ":" + verdict.code : ""}`;

/** Formprüfung einzelner Knoten (aus checkNode in selftest.ts) */
export function checkFormatNode(where: string, node: Content, fail: Fail) {
  if (node.t === "eqchain") {
    if (!startRow(node)) fail(where, `Umformungskette: Startgleichung „${node.start}“ nicht lesbar oder nicht linear`);
    else if (checkGap(node, solutionInput(node)).status !== "ok") fail(where, `Umformungskette: Musterkette zu „${node.start}“ kommt nicht an`);
  }
  if (node.t === "opchain") {
    const n = node.ops.length;
    if (n < 1 || node.values.length !== n + 1 || node.back.length !== n || node.fields.length !== n) fail(where, "Rechenkette: ops, values, back und fields passen nicht zusammen");
    else {
      for (let j = 0; j < n; j++) if (Math.abs(chainApply(node.values[j], node.ops[j].op, node.ops[j].n) - node.values[j + 1]) > 1e-9 || node.fields[j].answer !== node.values[j]) fail(where, `Rechenkette: Wert ${j} passt nicht zur Rechnung ${node.ops[j].op} ${node.ops[j].n}`);
      if (new Set(opchainGaps(node)).size !== opchainGaps(node).length) fail(where, "Rechenkette: dieselbe Lücke zweimal");
      for (let j = 0; j < n; j++) {
        const back = node.back[j];
        if (back?.gap === "select" && back.options[back.answer] !== `${CHAIN_INV[node.ops[j].op]} ${node.ops[j].n < 0 ? `(−${-node.ops[j].n})` : node.ops[j].n}`) fail(where, `Rechenkette: Karte zu Pfeil ${j} ist nicht die Umkehrung`);
        if (back?.gap === "select" && new Set(back.options).size !== back.options.length) fail(where, "Rechenkette: doppelte Karten");
        if (back?.gap === "select" && back.mistakes?.some((m) => m.option === back.answer)) fail(where, "Rechenkette: Fehler-Karte = Lösung");
        if (back?.gap === "term" && !back.cmd) fail(where, "Rechenkette: getippte Umkehrung ohne cmd");
      }
      const verdicts = verdictsWith([node], () => {});
      if (verdicts.some((v) => v.status !== "ok")) fail(where, `Rechenkette: Musterlösung wird nicht als richtig erkannt (${verdicts.map(summary).join(" ")})`);
      if (!opchainPlain(node)) fail(where, "Rechenkette: kein Text");
    }
  }
  if (node.t === "constr") for (const message of constrLint(node)) fail(where, message);
  if (node.t === "sort") for (const card of node.cards ?? []) if (card.t === "constr") for (const message of constrLint(card)) fail(where, message);
  if (node.t === "math") for (const group of node.groups ?? []) if (group.kind === "frac" && group.unsigned && group.value[0] * group.value[1] < 0) fail(where, "Bruchgruppe unsigned, aber negative Lösung (keine Minus-Taste)");
  if (node.t === "sketch") for (const message of sketchProblems(node)) fail(where, message);
  if (node.t === "coord3") for (const message of coord3Lint(node)) if (!message.startsWith("Hinweis:")) fail(where, message);
  if (node.t === "solid3d") for (const message of solid3Lint(node)) fail(where, message);
  if (node.t === "math" && node.groups?.some((g) => g.kind === "vec" || g.kind === "line" || g.kind === "plane" || g.kind === "lage" || g.kind === "lageGE" || g.kind === "coordEq")) {
    const slots = node.slots ?? [];
    const idx = (list: number[]) => list.every((i) => slots[i]?.gap === "number");
    for (const g of node.groups) {
      if (g.kind === "vec" && (!idx(g.v) || g.v.length < 2 || g.v.length > 3)) fail(where, "Vektorgruppe: v muss 2 oder 3 Zahlenlücken nennen");
      if (g.kind === "line" && (!idx(g.p) || !idx(g.u) || g.p.length !== g.u.length)) fail(where, "Geradengruppe: p und u brauchen gleich viele Zahlenlücken");
      if (g.kind === "plane" && (!idx(g.p) || !idx(g.u) || !idx(g.w))) fail(where, "Ebenengruppe: p, u und w müssen Zahlenlücken sein");
      if (g.kind === "coordEq" && !idx([...g.n, g.d])) fail(where, "Koordinatengleichung: n (drei) und d müssen Zahlenlücken sein");
      if ((g.kind === "lage" || g.kind === "lageGE") && (!idx(g.p) || !idx(g.u) || g.p.length !== 3 || g.u.length !== 3)) fail(where, "Lagegruppe: p und u brauchen je drei Zahlenlücken");
      if (g.kind === "lageGE" && g.at && g.rel !== "intersect" && g.rel !== "intersectOrthogonal" && g.rel !== "intersectSlant") fail(where, "lageGE: at nur bei intersect*");
    }
    // die Musterlösung (answer der Lücken) muss die Bedingung selbst erfüllen
    const verdicts = verdictsWith([node], () => {});
    if (verdicts.some((v) => v.status !== "ok")) fail(where, `Vektorgruppe: Musterlösung wird nicht als richtig erkannt (${verdicts.map(summary).join(" ")})`);
  }
  if (node.t === "coord") {
    for (const graph of node.graphs ?? []) if (!compileFn(graph.fn)) fail(where, `Graph „${graph.fn}“ nicht lesbar`);
    for (const area of node.areas ?? []) {
      const window: [number, number, number, number] = [node.xMin ?? 0, node.xMax, node.yMin ?? 0, node.yMax];
      if (!compileFn(area.fn) || (area.g && !compileFn(area.g))) fail(where, `Fläche: Vorschrift „${area.fn}“/„${area.g ?? ""}“ nicht lesbar`);
      else if (!(area.from < area.to)) fail(where, "Fläche: from muss kleiner als to sein");
      else if (area.from < window[0] || area.to > window[1]) fail(where, `Fläche: Grenzen ${area.from}…${area.to} liegen nicht im Fenster`);
      else if (!areaPieces(area, window).length) fail(where, "Fläche: ergibt kein sichtbares Stück (Fenster/Vorschrift prüfen)");
    }
    // zwei Punkte = Strecke (z. B. gegebene Seiten AB, BC beim Ergänzen eines Vierecks)
    for (const poly of node.polygons ?? []) if (poly.points.length < 2) fail(where, "Vieleck mit weniger als 2 Punkten");
    if (node.draw?.length && (node.place?.length || node.compass?.length)) fail(where, "coord.draw nicht zusammen mit place/compass");
    for (const gap of node.draw ?? []) {
      const window: [number, number, number, number] = [node.xMin ?? 0, node.xMax, node.yMin ?? 0, node.yMax];
      setCurveWindow(gap, window);
      const solution = curveSolution(gap);
      if (gap.kind === "poly") {
        if ("fn" in gap.answer && !compileFn(gap.answer.fn)) fail(where, `Kurve poly: Vorschrift „${gap.answer.fn}“ nicht lesbar`);
        if (solution.points.length !== polyHandleCount(gap)) fail(where, "Kurve poly: Zahl der Anfasser der Musterlösung stimmt nicht mit handles/xs überein");
        if (!gap.linear && new Set(solution.points.map((p) => p[0])).size !== solution.points.length) fail(where, "Kurve poly: zwei Anfasser der Musterlösung mit gleichem x");
        if (gap.linear) {
          // Streckenzug: feste Stellen aufsteigend, "pts" gleich lang wie die Anfasser, bei „abschnitte“ je Abschnitt zwei Anfasser mit verschiedenem x
          const pts = "pts" in gap.answer ? gap.answer.pts : null;
          if (!pts || pts.length !== polyHandleCount(gap)) fail(where, "Kurve poly linear: answer.pts muss je Anfasser einen Punkt haben");
          else if (gap.xs?.some((x, i) => x !== pts[i]![0])) fail(where, "Kurve poly linear: xs und die Stellen von answer.pts stimmen nicht überein");
          if (gap.xs?.some((x, i) => i > 0 && x! < gap.xs![i - 1]!)) fail(where, "Kurve poly linear: xs nicht aufsteigend");
          if (gap.linear === "abschnitte" && polyHandleCount(gap) % 2) fail(where, "Kurve poly linear (abschnitte): gerade Zahl von Anfassern nötig");
        }
        if (gap.xs && gap.xs.length !== polyHandleCount(gap)) fail(where, "Kurve poly: xs braucht genau handles Einträge (null = frei)");
      } else if (!(gap.kind === "line" && "x" in gap.answer) && !curveParams(gap, solution.points, solution.level)) fail(where, `Kurve ${gap.kind}: Musterlösung ergibt keine Kurve`);
      for (const [x, y] of solution.points) if (x < window[0] || x > window[1] || y < window[2] || y > window[3]) fail(where, `Kurve ${gap.kind}: Anfasser (${x}|${y}) der Musterlösung außerhalb des Fensters`);
      const step = (node.xStep ?? 1) * (gap.snap ?? 1), ystep = gap.snapY ?? (node.yStep ?? 1) * (gap.snap ?? 1);
      const onGrid = (v: number, s: number, o: number) => Math.abs((v - o) / s - Math.round((v - o) / s)) < 1e-6;
      if (!("band" in gap && gap.band) && !("tangent" in gap && gap.tangent) && solution.points.some(([x, y]) => !onGrid(x, step, window[0]) || !onGrid(y, ystep, window[2]))) fail(where, `Kurve ${gap.kind}: Anfasser der Musterlösung nicht auf dem Raster – so nicht zeichenbar`);
      if (gap.kind === "exp" && gap.answer.b <= 0) fail(where, "Kurve exp: b muss > 0 sein");
    }
    for (const item of node.slopes ?? []) if (item.dx === 0 || item.dy === 0) fail(where, "Steigungsdreieck mit Kathete 0");
    for (const gap of node.sliders ?? []) {
      if (!compileFn(gap.fn.replace(/\bp\b/g, "(1)"))) fail(where, `Regler: Vorschrift „${gap.fn}“ nicht lesbar`);
      if (!(gap.min < gap.max) || !(gap.step > 0)) fail(where, "Regler: min < max und step > 0");
      const onStep = (v: number) => Math.abs((v - gap.min) / gap.step - Math.round((v - gap.min) / gap.step)) < 1e-9;
      if (gap.answer < gap.min || gap.answer > gap.max || !onStep(gap.answer)) fail(where, "Regler: answer außerhalb von min…max oder nicht auf dem Raster");
      if (!onStep(gap.start) || gap.start < gap.min || gap.start > gap.max) fail(where, "Regler: start nicht auf dem Raster");
      if (Math.abs(gap.start - gap.answer) <= (gap.tolerance ?? gap.step / 2)) fail(where, "Regler: Startwert ist schon richtig");
    }
  }
  if (node.t === "numberline" && node.point) {
    // Der Punkt rastet auf snap (Standard line.step) – die Antwort muss erreichbar sein
    const snap = node.point.snap ?? node.line.step;
    // erreichbar: ein Rasterpunkt liegt innerhalb der Toleranz um die Antwort
    const onSnap = (v: number) => Math.abs((v - node.line.start) / snap - Math.round((v - node.line.start) / snap)) * snap <= node.point!.tolerance + 1e-9;
    if (!(snap > 0) || !onSnap(node.point.answer) || node.point.answer < node.line.start || node.point.answer > node.line.end) fail(where, `Zahlenstrahl-Punkt: Antwort ${node.point.answer} nicht auf dem Raster ${snap} (Punkt rastet nur dort ein – unlösbar)`);
    if (node.point.snap !== undefined && !(Math.abs(node.line.step / node.point.snap - Math.round(node.line.step / node.point.snap)) < 1e-9)) fail(where, "Zahlenstrahl-Punkt: snap muss ein Teiler von line.step sein");
  }
  if (node.t === "unitcircle" && node.point) {
    const snap = node.point.snap ?? 5;
    for (const w of [node.point.answer, ...(node.point.accept ?? [])]) if (Math.abs(w / snap - Math.round(w / snap)) > 1e-9 || w < 0 || w >= 360) fail(where, `Einheitskreis: Winkel ${w} nicht im Raster ${snap}° (0…360)`);
  }
  if (node.t === "hist") {
    const n = node.edges.length - 1;
    if (n < 1 || node.edges.some((e, i) => i > 0 && !(e > node.edges[i - 1]))) fail(where, "Histogramm: edges müssen aufsteigend sein (mindestens zwei)");
    if (!(node.yMax > 0) || !(node.yStep > 0)) fail(where, "Histogramm: yMax und yStep müssen > 0 sein");
    else if (Math.abs(node.yMax / node.yStep - Math.round(node.yMax / node.yStep)) > 1e-9) fail(where, "Histogramm: yMax muss ein Vielfaches von yStep sein");
    if (node.heights && node.heights.length !== n) fail(where, "Histogramm: heights hat nicht so viele Einträge wie Klassen");
    for (const h of node.heights ?? []) if (h !== null && (h < 0 || h > node.yMax)) fail(where, `Histogramm: Höhe ${h} außerhalb 0…yMax`);
    for (const item of node.gaps ?? []) if (!Number.isInteger(item.cls) || item.cls < 0 || item.cls >= n) fail(where, "Histogramm: Lücke auf nicht vorhandener Klasse");
    if (node.draw) {
      const g = node.draw, snap = g.snap ?? node.yStep;
      if (node.heights) fail(where, "Histogramm: bei draw keine heights (feste Säulen stehen in draw.fixed)");
      if (g.answer.length !== n || (g.fixed && g.fixed.length !== n)) fail(where, "Histogramm: answer/fixed haben nicht so viele Einträge wie Klassen");
      g.answer.forEach((h, i) => {
        if (h < 0 || h > node.yMax) fail(where, `Histogramm: Musterhöhe ${h} außerhalb 0…yMax – nicht ziehbar`);
        if (Math.abs(h / snap - Math.round(h / snap)) > 1e-9) fail(where, `Histogramm: Musterhöhe ${h} nicht auf dem Raster ${snap} – unlösbar`);
        if (g.fixed?.[i] != null && Math.abs(g.fixed[i]! - h) > 1e-9) fail(where, "Histogramm: feste Säule stimmt nicht mit answer überein");
      });
      if (!g.answer.some((_, i) => g.fixed?.[i] == null)) fail(where, "Histogramm: alle Säulen sind schon fest");
      if (g.naive) g.naive.forEach((h) => { if (h > node.yMax) fail(where, "Histogramm: naive Höhe über yMax – Fehlerhinweis nie erreichbar"); });
    }
    if (node.heights) node.heights.forEach((h, i) => { if (h === null && !node.gaps?.some((item) => item.cls === i)) fail(where, "Histogramm: Platzhalter-Säule ohne Lücke"); });
  }
  if (node.t === "boxplot") {
    const { axis } = node;
    if (!(axis.min < axis.max) || !(axis.step > 0)) fail(where, "Boxplot: axis min < max und step > 0");
    const inside = (v: number) => v >= axis.min - 1e-9 && v <= axis.max + 1e-9;
    for (const p of node.plots ?? []) {
      const five = [p.min, p.q1, p.median, p.q3, p.max];
      if (five.some((v, i) => i > 0 && v < five[i - 1])) fail(where, "Boxplot: Werte nicht aufsteigend (min ≤ q1 ≤ median ≤ q3 ≤ max)");
      if (![...five, ...(p.outliers ?? [])].every(inside)) fail(where, "Boxplot: Wert außerhalb der Achse");
      if ((p.outliers ?? []).some((o) => o >= p.min && o <= p.max)) fail(where, "Boxplot: Ausreißer liegt innerhalb der Antennen");
    }
    if (node.draw) {
      const g = node.draw, snap = g.snap ?? axis.step, a = g.answer;
      const five = [a.min, a.q1, a.median, a.q3, a.max];
      if (five.some((v, i) => i > 0 && v < five[i - 1])) fail(where, "Boxplot zeichnen: Musterlösung nicht aufsteigend");
      for (const v of five) {
        if (!inside(v)) fail(where, `Boxplot zeichnen: Wert ${v} außerhalb der Achse`);
        if (Math.abs((v - axis.min) / snap - Math.round((v - axis.min) / snap)) > 1e-9) fail(where, `Boxplot zeichnen: Wert ${v} nicht auf dem Raster ${snap} – unlösbar`);
      }
      if ((g.outliers ?? []).some((o) => !inside(o) || (o >= a.min && o <= a.max))) fail(where, "Boxplot zeichnen: Ausreißer außerhalb der Achse oder innerhalb der Antennen");
      if (boxStart(axis, snap).every((v, i) => Math.abs(v - five[i]) < 1e-9)) fail(where, "Boxplot zeichnen: Startlage ist schon die Lösung");
    }
  }
  if (node.t === "choice" && node.cards) {
    if (node.cards.length !== node.options.length) fail(where, "Grafik-Kärtchen: cards und options verschieden lang");
    if (node.cards.some((card) => collectGaps({ content: [card] }).length)) fail(where, "Grafik-Kärtchen mit Lücken");
  }
  if (node.t === "match" && node.rightCards) {
    if (node.rightCards.length !== node.right.length) fail(where, "Grafik-Kärtchen: rightCards und right verschieden lang");
    if (node.rightCards.some((card) => collectGaps({ content: [card] }).length)) fail(where, "Grafik-Kärtchen mit Lücken");
  }
  if (node.t === "solset" && typeof node.answer === "object" && !Array.isArray(node.answer)) {
    if (!node.pairs || !node.lineForm) fail(where, "Lösungsmenge: Geraden-Antwort nur mit pairs und lineForm");
    // m und b müssen Brüche mit kleinem Nenner sein (dann sind sie auf Hundertstel gerundet eingebbar)
    const small = (v: number) => [1, 2, 3, 4, 5, 6, 8, 9, 10, 12].some((q) => Math.abs(v * q - Math.round(v * q)) < 1e-9);
    if (![node.answer.m, node.answer.b].every(small)) fail(where, "Lösungsmenge als Gerade: m und b müssen Brüche mit Nenner ≤ 12 sein");
  }
  if (node.t === "fourfold") {
    const rows = node.rowHeads.length + 1, cols = node.colHeads.length + 1;
    if (node.cells.length !== rows || node.cells.some((row) => row.length !== cols)) fail(where, `Vierfeldertafel: cells muss ${rows} × ${cols} sein (inkl. Summen)`);
  }
  if (node.t === "solset" && node.accept) {
    const list = Array.isArray(node.answer) ? node.answer : [];
    const fields = node.fields ?? (node.pairs ? 1 : 2);
    if (list.length !== fields) fail(where, "Lösungsmenge mit accept: answer braucht genau fields Beispiel-Lösungen");
    const keys = list.map((item) => JSON.stringify(item));
    if (new Set(keys).size !== keys.length) fail(where, "Lösungsmenge mit accept: Beispiel-Lösungen nicht verschieden");
    for (const item of list) {
      const [x, y] = Array.isArray(item) ? item : [item, undefined];
      const holds = evaluateCondition(node.accept, x, y);
      if (holds === null) fail(where, `Bedingung „${node.accept}“ nicht lesbar`);
      else if (!holds) fail(where, `Beispiel-Lösung ${JSON.stringify(item)} erfüllt „${node.accept}“ nicht`);
    }
  }
  if (node.t === "solset" && Array.isArray(node.answer)) {
    const pairs = node.answer.some((item) => Array.isArray(item));
    if (pairs !== (!!node.pairs || !!node.elements) && node.answer.length) fail(where, "Lösungsmenge: pairs/elements passt nicht zu answer");
    if (node.answer.length > (node.fields ?? (node.pairs ? 1 : 2))) fail(where, "Lösungsmenge: mehr Lösungen als Felder – setz fields für die ganze Übung gleich (sonst verrät die Felderzahl die Anzahl)");
  }
  if (node.t === "tree" && node.pick) {
    const leaves = (branches: typeof node.children): number => branches.reduce((n, b) => n + (b.more ? 0 : b.children?.length ? leaves(b.children) : 1), 0);
    if (node.pick.answer.some((i) => i < 0 || i >= leaves(node.children))) fail(where, "Baum: pick.answer außerhalb der Blätter");
  }
}

/** Schritt prüfen mit Musterlösung, in der einzelne Eingaben ersetzt sind */
function verdictsWith(content: Content[], patch: (gaps: readonly AnyGap[], inputs: GapInput[]) => void): GapVerdict[] {
  const step: Pick<Step, "content"> = { content };
  const gaps = collectGaps(step);
  const inputs = gaps.map(solutionInput);
  patch(gaps, inputs);
  return checkStep(step, inputs);
}
const text = (value: string): GapInput => ({ kind: "number", text: value });

export function runFormatSelftest(fail: Fail) {
  // Konstruktion: Schnittpunkte werden berechnet (SSS: A hat Abstand 4,5 von C und 6,5 von B); Fehler fallen auf
  {
    const tri: Content = { t: "constr", steps: [
      { add: [{ k: "pt", id: "B", at: [0, 0] }, { k: "pt", id: "C", at: [3.5, 0] }] },
      { add: [{ k: "circle", id: "kc", center: "C", r: 4.5 }, { k: "circle", id: "kb", center: "B", r: 6.5 }] },
      { add: [{ k: "pt", id: "A", cut: ["kc", "kb"], pick: "up" }] },
    ] };
    const a = constrResolve(tri).find((item) => item.kind === "pt" && item.id === "A");
    if (!a || a.kind !== "pt" || Math.abs(Math.hypot(a.p[0] - 3.5, a.p[1]) - 4.5) > 1e-9 || Math.abs(Math.hypot(a.p[0], a.p[1]) - 6.5) > 1e-9 || a.p[1] <= 0) fail("Formate: Konstruktion", "Schnittpunkt A falsch berechnet");
    if (tri.t === "constr" && constrLint(tri).length) fail("Formate: Konstruktion", "gültige Konstruktion gemeldet: " + constrLint(tri).join("; "));
    const bad = (steps: Extract<Content, { t: "constr" }>["steps"], why: string) => { if (!constrLint({ t: "constr", steps }).length) fail("Formate: Konstruktion", why + " nicht erkannt"); };
    const base = { add: [{ k: "pt" as const, id: "B", at: [0, 0] as [number, number] }, { k: "pt" as const, id: "C", at: [10, 0] as [number, number] }] };
    bad([base, { add: [{ k: "circle", id: "a", center: "B", r: 1 }, { k: "circle", id: "b", center: "C", r: 1 }, { k: "pt", id: "A", cut: ["a", "b"] }] }], "Kreise ohne Schnittpunkt");
    bad([base, { add: [{ k: "circle", id: "a", center: "B", r: 7 }, { k: "circle", id: "b", center: "C", r: 7 }, { k: "pt", id: "A", cut: ["a", "b"] }] }], "zwei Schnittpunkte ohne pick");
    bad([base, { add: [{ k: "seg", from: "B", to: "X" }] }], "unbekannter Punkt");
    bad([base, { add: [] }], "leerer Schritt");
  }
  const expect = (where: string, verdict: GapVerdict | undefined, want: string) => {
    const got = verdict ? summary(verdict) : "–";
    if (got !== want) fail(`Formate: ${where}`, `erwartet ${want}, bekommen ${got}`);
  };

  // Rundung
  const u: NumberGap = { gap: "number", answer: 2 * Math.PI * 3.7, decimal: true, round: 2 };
  const loose: NumberGap = { ...u, roundSlack: 1 };
  expect("Rundung richtig", checkGap(u, text("23,25")), "ok");
  expect("Rundung abgeschnitten (streng, Standard)", checkGap(u, text("23,24")), "error:rund.abgeschnitten");
  expect("Rundung falsch gerundet (streng)", checkGap(u, text("23,26")), "error");
  expect("Rundung mit Toleranz: abgeschnitten = Anmerkung", checkGap(loose, text("23,24")), "remark:rund.abgeschnitten");
  expect("Rundung mit Toleranz: Nachbarwert", checkGap(loose, text("23,26")), "ok");
  expect("Rundung genauer als verlangt (Rundungsaufgabe) = Anmerkung", checkGap(u, text("23,248")), "remark:rund.zu-genau");
  expect("Runde 23,456 auf Zehntel: unverändert abgetippt ist nicht richtig", checkGap({ gap: "number", answer: 23.456, decimal: true, round: 1 }, text("23,456")), "remark:rund.zu-genau");
  expect("Rundung genauer, Werkzeug-Ergebnis (paste) = richtig", checkGap({ ...u, paste: true }, text("23,248")), "ok");
  expect("Rundung genauer, roundLenient = richtig", checkGap({ ...u, roundLenient: true }, text("23,248")), "ok");
  const note = checkGap({ ...u, paste: true }, text("23,248"));
  if (!("note" in note) || note.note !== "Runde auf Hundertstel.") fail("Formate: Rundung", "Hinweis „Runde auf Hundertstel.“ fehlt");
  expect("Rundung genauer, aber kein Näherungswert der Lösung", checkGap(u, text("23,241")), "error");
  const r125 = { gap: "number", answer: 12.5493, decimal: true, round: 1 } as NumberGap;
  for (const typed of ["12,55", "12,549", "12,54", "12,5493"]) expect(`Stimmt fast bei ${typed}`, checkGap(r125, text(typed)), "remark:rund.zu-genau");
  expect("Kein „stimmt fast“ bei 12,58 (→ 12,6)", checkGap(r125, text("12,58")), "error");
  expect("Rundung zu grob", checkGap(u, text("23,2")), "remark:rund.zu-grob");
  expect("Rundung falsch", checkGap(u, text("23,5")), "error");
  expect("Rundung auf Einer: Nachbar falsch", checkGap({ gap: "number", answer: 43.0084, round: 0 }, text("42")), "error");
  expect("Rundung auf Zehner: ungerundet", checkGap({ gap: "number", answer: 1234, round: -1 }, text("1234")), "remark:rund.zu-genau");
  expect("Rundung auf Zehner", checkGap({ gap: "number", answer: 1234, round: -1 }, text("1230")), "ok");
  expect("Rundung zu grob (√2)", checkGap({ gap: "number", answer: Math.SQRT2, decimal: true, round: 2 }, text("1,4")), "remark:rund.zu-grob");
  expect("Rundung Endnullen", checkGap({ gap: "number", answer: 9.996, decimal: true, round: 2 }, text("10")), "ok");
  if (roundTo(2.675, 2) !== 2.68 || roundTo(-2.5, 0) !== -3) fail("Formate: roundTo", "kaufmännisch runden stimmt nicht");
  if (solutionInput(u).kind !== "number" || (solutionInput(u) as { text: string }).text !== "23,25") fail("Formate: Rundung", "Lösung zeigen nicht gerundet");

  // Formel-Gruppen
  const fracNode: Content = { t: "math", tex: "\\frac{\\slot{0}}{\\slot{1}}", slots: [{ gap: "number", answer: -3, signed: true }, { gap: "number", answer: 4, signed: true }], groups: [{ kind: "frac", num: 0, den: 1, value: [-3, 4], reduce: "remark" }] };
  const frac = (n: string, d: string) => verdictsWith([fracNode], (_, inputs) => { inputs[0] = text(n); inputs[1] = text(d); })[0];
  expect("Bruch gleichwertig ungekürzt", frac("-6", "8"), "remark:bruch.kuerzen");
  expect("Bruch Vorzeichen", frac("3", "4"), "error:bruch.vorzeichen");
  expect("Bruch Kehrwert", frac("-4", "3"), "error:bruch.kehrwert");
  expect("Bruch mit Dezimalzahl", frac("-0,75", "1"), "remark:bruch.ganzzahlig");
  // Minus im Nenner ist richtig (mit Hinweis auf die übliche Schreibweise); mit eigenem Gruppentext (Wurzelexponent) bleibt es eine Anmerkung
  expect("Bruch Minus im Nenner", frac("3", "-4"), "ok");
  if (!(frac("3", "-4") as { note?: string }).note) fail("Formate: Bruch Minus im Nenner", "Hinweis auf das Minus im Zähler fehlt");
  expect("Bruch Minus im Nenner, eigener Text", verdictsWith([{ ...fracNode, groups: [{ kind: "frac", num: 0, den: 1, value: [-3, 4], texts: { "minus-nenner": "Der Wurzelexponent ist eine positive Zahl." } }] } as Content], (_, inputs) => { inputs[0] = text("3"); inputs[1] = text("-4"); })[0], "remark:bruch.minus-nenner");
  expect("Bruch Minus durch Minus", verdictsWith([{ ...fracNode, groups: [{ kind: "frac", num: 0, den: 1, value: [3, 4] }] } as Content], (_, inputs) => { inputs[0] = text("-3"); inputs[1] = text("-4"); })[0], "remark:bruch.minus-minus");
  expect("Rundung: Anmerkungs-Fehlerwert vor „zu grob“", checkGap({ gap: "number", answer: 23.2477, decimal: true, round: 2, mistakes: [{ value: 23.2, message: "Zwischenergebnis gerundet.", remark: true }] }, text("23,2")), "remark");
  expect("Rundung: zu grob nur bei richtig gerundeter Stellenzahl", checkGap({ gap: "number", answer: 23.2477, decimal: true, round: 2 }, text("23,3")), "error");
  const rootNode: Content = { t: "math", tex: "\\slot{0}\\sqrt{\\slot{1}}", slots: [{ gap: "number", answer: 6 }, { gap: "number", answer: 2 }], groups: [{ kind: "root", coef: 0, rad: 1, value: [6, 2], simplify: "remark" }] };
  const root = (a: string, b: string) => verdictsWith([rootNode], (_, inputs) => { inputs[0] = text(a); inputs[1] = text(b); })[0];
  expect("Wurzel teilweise", root("3", "8"), "remark:wurzel.teilweise");
  expect("Wurzel richtig", root("6", "2"), "ok");
  expect("Wurzel Faktor nicht radiziert", root("36", "2"), "error:wurzel.nicht-radiziert");
  expect("Wurzel vertauscht", root("2", "36"), "error:wurzel.vertauscht");
  expect("Wurzel 72√1", root("72", "1"), "error:wurzel.vertauscht");
  expect("Wurzel Rest-Quadratzahl", root("6", "4"), "error:wurzel.rest-potenz");
  expect("Wurzel unverändert (Vereinfachen verlangt)", root("", "72"), "remark:wurzel.unveraendert");
  expect("Wurzel exakt ohne Vereinfachen-Vorgabe = Anmerkung (Standard)", verdictsWith([{ ...rootNode, groups: [{ kind: "root", coef: 0, rad: 1, value: [5, 2] }] } as Content], (_, inputs) => { inputs[0] = text(""); inputs[1] = text("50"); })[0], "remark:wurzel.unveraendert");
  expect("Wurzel teilweise, noch nicht fertig", root("2", "18"), "remark:wurzel.teilweise");
  const cubeNode: Content = { t: "math", tex: "\\slot{0}\\sqrt[3]{\\slot{1}}", slots: [{ gap: "number", answer: 3 }, { gap: "number", answer: 2 }], groups: [{ kind: "root", coef: 0, rad: 1, n: 3, value: [3, 2], simplify: "remark" }] };
  expect("Kubikwurzel unverändert", verdictsWith([cubeNode], (_, inputs) => { inputs[0] = text("1"); inputs[1] = text("54"); })[0], "remark:wurzel.unveraendert");
  expect("Kubikwurzel: Quadratfaktor ist ok", verdictsWith([{ ...cubeNode, groups: [{ kind: "root", coef: 0, rad: 1, n: 3, value: [1, 12] }] } as Content], (_, inputs) => { inputs[0] = text("1"); inputs[1] = text("12"); })[0], "ok");
  const sciNode: Content = { t: "math", tex: "\\slot{0}\\cdot 10^{\\slot{1}}", slots: [{ gap: "number", answer: 4.2, decimal: true }, { gap: "number", answer: -4, signed: true }], groups: [{ kind: "sci", mant: 0, exp: 1, value: 0.00042 }] };
  const sci = (m: string, k: string) => verdictsWith([sciNode], (_, inputs) => { inputs[0] = text(m); inputs[1] = text(k); });
  expect("Zehnerpotenz Normform", sci("42", "-5")[0], "remark:zehnerpotenz.normform");
  expect("Zehnerpotenz Vorzeichen Exponent", sci("4,2", "4")[1], "error:zehnerpotenz.exponent-vorzeichen");
  expect("Zehnerpotenz Exponent", sci("4,2", "-3")[1], "error:zehnerpotenz.exponent");
  const sciRound: Content = { t: "math", tex: "\\slot{0}\\cdot 10^{\\slot{1}}", slots: [{ gap: "number", answer: 1.234567, decimal: true, round: 2 }, { gap: "number", answer: 6 }], groups: [{ kind: "sci", mant: 0, exp: 1, value: 1234567 }] };
  const sciR = (m: string, k: string) => verdictsWith([sciRound], (_, inputs) => { inputs[0] = text(m); inputs[1] = text(k); });
  expect("Zehnerpotenz gerundete Mantisse", sciR("1,23", "6")[0], "ok");
  expect("Zehnerpotenz gerundete Mantisse, keine Normform", sciR("12,35", "5")[0], "remark:zehnerpotenz.normform");
  expect("Zehnerpotenz gerundete Mantisse, Exponent", sciR("1,23", "5")[1], "error:zehnerpotenz.exponent");
  const keys = collectGaps({ content: [sciRound] });
  if (!(keys[0] as NumberGap).signed || !(keys[1] as NumberGap).signed) fail("Formate: Tasten", "Zehnerpotenz-Felder ohne Minus-Taste (verrät das Vorzeichen)");

  // Lösungsmenge
  const quad: Content = { t: "solset", answer: [-7, 7] };
  const set = (a: string, b: string, mode = 0) => verdictsWith([quad], (_, inputs) => { inputs[0] = text(a); inputs[1] = text(b); inputs[2] = { kind: "select", index: mode }; });
  expect("LM Reihenfolge egal", set("7", "-7")[0], "ok");
  expect("LM fehlt", set("7", "")[1], "error:lm.fehlt");
  expect("LM doppelt", set("7", "7")[1], "error:lm.doppelt");
  expect("LM leer gewählt, hat aber Lösungen", set("", "", 1)[2], "error:lm.hat-loesungen");
  expect("LM noch nichts", set("", "")[0], "empty");
  const empty: Content = { t: "solset", answer: [] };
  expect("LM leere Menge", verdictsWith([empty], (_, inputs) => { inputs[2] = { kind: "select", index: 1 }; })[2], "ok");
  expect("LM leere Menge, Zahl getippt", verdictsWith([empty], (_, inputs) => { inputs[0] = text("2"); inputs[2] = { kind: "select", index: 0 }; })[0], "error:lm.leer-falsch");
  const pair: Content = { t: "solset", answer: [[2, 1]], pairs: true };
  expect("LM Paar vertauscht", verdictsWith([pair], (_, inputs) => { inputs[0] = text("1"); inputs[1] = text("2"); })[0], "error:lm.paar-vertauscht");
  expect("LM halbes Paar", verdictsWith([pair], (_, inputs) => { inputs[0] = text("2"); inputs[1] = text(""); })[0], "remark:lm.halbes-paar");
  expect("LM Paar Vorzeichen", verdictsWith([pair], (_, inputs) => { inputs[0] = text("-2"); inputs[1] = text("-1"); })[0], "error:lm.vorzeichen");
  if (solsetParts(pair as Extract<Content, { t: "solset" }>).mode.options.includes("L = ℝ")) fail("Formate: LM", "bei Paaren kein „L = ℝ“");
  if (solsetParts(quad as Extract<Content, { t: "solset" }>).fields.length !== 2) fail("Formate: LM", "zwei Felder erwartet");

  // Graph ziehen
  const window: [number, number, number, number] = [-5, 5, -5, 5];
  const curve = (gap: CurveGap, points: [number, number][], level: number | null = null) => { setCurveWindow(gap, window); return checkGap(gap, { kind: "curve", points, level }); };
  const lineGap: CurveGap = { gap: "curve", kind: "line", answer: { m: 2, b: 1 } };
  expect("Gerade richtig", curve(lineGap, [[0, 1], [1, 3]]), "ok");
  expect("Gerade andere Punkte", curve(lineGap, [[-1, -1], [2, 5]]), "ok");
  expect("Gerade Achsenabschnitt", curve(lineGap, [[0, 2], [1, 4]]), "error:gerade.achsenabschnitt");
  expect("Gerade Vorzeichen", curve(lineGap, [[0, 1], [1, -1]]), "error:gerade.vorzeichen");
  expect("Gerade senkrecht", curve(lineGap, [[1, 1], [1, 3]]), "error:graph.ungueltig");
  const parGap: CurveGap = { gap: "curve", kind: "parabola", answer: { a: 1, d: 2, e: -1 } };
  expect("Parabel richtig", curve(parGap, [[2, -1], [3, 0]]), "ok");
  expect("Parabel Öffnung", curve(parGap, [[2, -1], [3, -2]]), "error:parabel.oeffnung");
  expect("Parabel x falsch herum", curve(parGap, [[-2, -1], [-1, 0]]), "error:parabel.scheitel-x");
  expect("Parabel Anfasser vertauscht", curve(parGap, [[3, 0], [2, -1]]), "error:parabel.vertauscht");
  const expFine: CurveGap = { gap: "curve", kind: "exp", answer: { a: 3, b: 1.5, c: 0 }, snapY: 0.5 };
  expect("Exp halbe Schritte", curve(expFine, [[0, 3], [1, 4.5]], 0), "ok");
  const expAt2: CurveGap = { gap: "curve", kind: "exp", answer: { a: 1, b: 2, c: 0 }, bAt: 2 };
  expect("Exp B bei x = 2", curve(expAt2, [[0, 1], [2, 4]], null), "ok");
  const expGap: CurveGap = { gap: "curve", kind: "exp", answer: { a: 2, b: 2, c: -1 } };
  expect("Exp richtig", curve(expGap, [[0, 1], [1, 3]], -1), "ok");
  expect("Exp Asymptote", curve(expGap, [[0, 1], [1, 3]], 0), "error:exp.asymptote");
  const sinGap: CurveGap = { gap: "curve", kind: "sin", answer: { a: 2, b: Math.PI / 2, d: 0, e: 1 } };
  expect("Sinus richtig", curve(sinGap, [[1, 3], [0, 1]]), "ok");
  expect("Sinus richtig (N rechts vom Hochpunkt)", curve(sinGap, [[1, 3], [2, 1]]), "ok");
  expect("Sinus Periode", curve(sinGap, [[2, 3], [0, 1]]), "error:sin.periode");

  // Graph ziehen: ganzrationale Kurve durch Anfasser (kind "poly")
  { const cubic: CurveGap = { gap: "curve", kind: "poly", answer: { fn: "0.5*(x+2)*(x-1)*(x-3)" }, label: "f" };
    expect("Poly richtig", curve(cubic, [[-2, 0], [1, 0], [3, 0], [0, 3]]), "ok");
    expect("Poly andere Punkte, Reihenfolge egal", curve(cubic, [[0, 3], [3, 0], [-2, 0], [1, 0]]), "ok");
    expect("Poly mit Koeffizienten", curve({ gap: "curve", kind: "poly", answer: { coef: [3, -2.5, -1, 0.5] } } as CurveGap, [[-2, 0], [1, 0], [3, 0], [0, 3]]), "ok");
    expect("Poly gespiegelt", curve(cubic, [[-2, 0], [1, 0], [3, 0], [0, -3]]), "error:poly.gespiegelt");
    expect("Poly Nullstelle falsch", curve(cubic, [[-2, 0], [1, 0], [2, 0], [0, 3]]), "error:poly.nullstelle");
    expect("Poly Globalverhalten falsch", curve(cubic, [[-2, 0], [1, 0], [3, 0], [2, 1]]), "error:poly.globalverhalten");
    expect("Poly noch nicht alle Punkte", curve(cubic, [[-2, 0], [1, 0]]), "remark");
    expect("Poly noch nichts", curve(cubic, []), "empty");
    expect("Poly senkrecht übereinander", curve(cubic, [[-2, 0], [-2, 2], [3, 0], [0, 3]]), "error:graph.ungueltig");
    const quartic: CurveGap = { gap: "curve", kind: "poly", answer: { fn: "0.25*(x+2)*(x+2)*(x-1)*(x-1)" }, handles: 5 };
    expect("Poly Grad 4 mit fünf Punkten", curve(quartic, [[-2, 0], [1, 0], [0, 1], [-1, 1], [2, 4]]), "ok");
    const fixed: CurveGap = { gap: "curve", kind: "poly", answer: { fn: "0.5*(x+2)*(x-1)*(x-3)" }, xs: [-2, 1, 3, 0] };
    const sol = solutionInput(fixed);
    if (sol.kind !== "curve" || sol.points.length !== 4 || sol.points.some((p, h) => p[0] !== [-2, 1, 3, 0][h])) fail("Formate: Poly", "Musterlösung folgt den festen Stellen xs nicht");
    setCurveWindow(fixed, window);
    if (checkGap(fixed, solutionInput(fixed)).status !== "ok") fail("Formate: Poly", "Musterlösung (feste Stellen) wird nicht als richtig erkannt");
    setCurveWindow(cubic, window);
    if (checkGap(cubic, solutionInput(cubic)).status !== "ok") fail("Formate: Poly", "automatische Musterlösung wird nicht als richtig erkannt");
    const sketch: CurveGap = { gap: "curve", kind: "poly", answer: { fn: "0.5*(x+2)*(x-1)*(x-3)" }, tolerance: 5 };
    expect("Poly Toleranzband", curve(sketch, [[-2, 0], [1, 0], [3, 0], [0, 3.5]]), "ok"); }

  // Baum: Summe an der Verzweigung, Pfad addiert
  const treeNode: Content = {
    t: "tree", children: [
      { label: ["rot"], p: [{ frac: { num: 3, den: 5 } }], children: [
        { label: ["rot"], p: [{ frac: { num: 3, den: 5 } }], end: [{ frac: { num: { gap: "number", answer: 9 }, den: { gap: "number", answer: 25 }, reduce: "remark" } }] },
        { label: ["blau"], p: [{ frac: { num: 2, den: 5 } }] },
      ] },
      { label: ["blau"], p: [{ frac: { num: { gap: "number", answer: 2 }, den: { gap: "number", answer: 5 }, reduce: "remark" } }] },
    ],
  };
  const treeV = verdictsWith([treeNode], (_, inputs) => { inputs[0] = text("6"); inputs[1] = text("5"); inputs[2] = text("3"); inputs[3] = text("5"); });
  expect("Baum Pfad addiert", treeV[0], "error:baum.pfad-addiert");
  expect("Baum Summe 1", treeV[2], "error:baum.summe-1");
  const treeEnd = (n: string, d: string) => verdictsWith([treeNode], (_, inputs) => { inputs[0] = text(n); inputs[1] = text(d); })[0];
  expect("Baum Nenner addiert", treeEnd("9", "10"), "error:baum.nenner-addiert");
  expect("Baum Zähler und Nenner addiert", treeEnd("6", "10"), "error:baum.bruch-addiert");
  expect("Baum nur letzter Ast", treeEnd("3", "5"), "error:baum.nur-letzter-ast");

  // Vierfeldertafel
  const ff: Content = { t: "fourfold", colHeads: ["A", "nicht A"], rowHeads: ["B", "nicht B"], cells: [[["30"], [{ gap: "number", answer: 70 }], ["100"]], [["55"], ["45"], ["100"]], [["85"], ["115"], ["200"]]] };
  expect("VFT Zeile geht nicht auf", verdictsWith([ff], (_, inputs) => { inputs[0] = text("60"); })[0], "error:vft.zeilensumme");
  const rel: Content = { t: "fourfold", total: 200, colHeads: ["A", "nicht A"], rowHeads: ["B", "nicht B"], cells: [[[{ gap: "number", answer: 0.15, decimal: true }], ["0,35"], ["0,5"]], [["0,275"], ["0,225"], ["0,5"]], [["0,425"], ["0,575"], ["1"]]] };
  expect("VFT Anzahl statt Anteil", verdictsWith([rel], (_, inputs) => { inputs[0] = text("30"); })[0], "error:vft.absolut-relativ");
  expect("VFT Prozent statt Dezimalzahl", verdictsWith([rel], (_, inputs) => { inputs[0] = text("15"); })[0], "error:vft.prozent");

  // Termformen (Welle 2b)
  const tf = (answer: string, form: TermGap["form"], typed: string) => checkGap({ gap: "term", answer, form, vars: ["a", "b", "x"] }, { kind: "term", text: typed });
  expect("Term ausgeklammert", tf("6a(2b+3a)", "factored", "6a(2b+3a)"), "ok");
  expect("Term nicht vollständig ausgeklammert", tf("6a(2b+3a)", "factored", "3a(4b+6a)"), "remark:form.factored");
  expect("Term nicht ausgeklammert", tf("6a(2b+3a)", "factored", "12ab+18a²"), "remark:form.factored");
  expect("Binom", tf("(x-5)^2", "binomial", "(x-5)²"), "ok");
  expect("Binom ausmultipliziert", tf("(x-5)^2", "binomial", "x²-10x+25"), "remark:form.binomial");
  expect("3. Binom", tf("(x+2)(x-2)", "binomial", "(x-2)(x+2)"), "ok");
  expect("Scheitelform", tf("(x-3)^2+2", "vertex", "(x-3)²+2"), "ok");
  expect("Scheitelform nicht", tf("(x-3)^2+2", "vertex", "x²-6x+11"), "remark:form.vertex");
  expect("Linearfaktoren", tf("2(x-1)(x+3)", "linear-factors", "2(x+3)(x-1)"), "ok");
  expect("Potenz hochgestellt", checkGap({ gap: "term", answer: "6a^7", form: "combined", powers: true }, { kind: "term", text: "6a⁷" }), "ok");
  expect("Potenz nicht zusammengefasst", checkGap({ gap: "term", answer: "6a^7", form: "combined", powers: true }, { kind: "term", text: "6a³a⁴" }), "remark:form.combined");
  expect("Normalform", checkGap({ gap: "equation", answer: "x^2+2x-3=0", form: "normal" }, { kind: "equation", text: "2x²+4x-6=0" }), "remark:form.normalform");
  // Regler, Einheitskreis, Lösungsmenge als Gerade
  expect("Regler richtig", checkGap({ gap: "slider", fn: "p*x^2", min: -2, max: 2, step: 0.25, start: 1, answer: 0.5 }, { kind: "slider", value: 0.5 }), "ok");
  expect("Regler falsch", checkGap({ gap: "slider", fn: "p*x^2", min: -2, max: 2, step: 0.25, start: 1, answer: 0.5 }, { kind: "slider", value: 1 }), "error:regler.wert");
  { // snap am Zahlenstrahl-Punkt gehört nicht zum Fingerabdruck
    const nl = (snap?: number) => ({ steps: [{ instruction: "x", content: [{ t: "numberline", line: { start: 0, end: 10, step: 2, labelEvery: 4 }, point: { gap: "point", answer: 3, tolerance: 0, ...(snap ? { snap } : {}) } }] }] }) as unknown as Task;
    if (taskKey(nl(1)) !== taskKey(nl()) || contentKey(nl(1)) !== contentKey(nl())) fail("Formate: Zahlenstrahl-Punkt", "snap darf den Fingerabdruck nicht ändern");
  }
  expect("Einheitskreis richtig", checkGap({ gap: "unitpoint", answer: 150 }, { kind: "unitpoint", value: 150 }), "ok");
  expect("Einheitskreis gespiegelt", checkGap({ gap: "unitpoint", answer: 150 }, { kind: "unitpoint", value: 30 }), "error:ek.spiegel-y");
  // Histogramm und Boxplot
  { const hg: HistGap = { gap: "hist", answer: [8, 12, 8, 2], fixed: [8, null, null, null], snap: 2, naive: [8, 12, 16, 4] };
    const hv = (values: (number | null)[]) => checkGap(hg, { kind: "hist", values });
    expect("Histogramm richtig", hv([8, 12, 8, 2]), "ok");
    expect("Histogramm leer", hv([null, null, null, null]), "empty");
    expect("Histogramm Häufigkeit statt Dichte", hv([8, 12, 16, 4]), "error:hist.haeufigkeit");
    expect("Histogramm Säule fehlt", hv([8, 12, null, 2]), "error:hist.fehlt");
    expect("Histogramm eine falsch", hv([8, 12, 8, 4]), "error:hist.saeule");
    if (histWrong(hg, [8, 12, 8, 4]).join() !== "3") fail("Formate: Histogramm", "falsche Säule nicht erkannt");
    const solution = solutionInput(hg);
    if (solution.kind !== "hist" || solution.values.join() !== "8,12,8,2") fail("Formate: Histogramm", "Musterlösung falsch");
    const bg: BoxplotGap = { gap: "boxplot", answer: { min: 6, q1: 12, median: 17, q3: 23, max: 34 }, outliers: [38], snap: 1 };
    const bv = (values: number[] | null) => checkGap(bg, { kind: "boxplot", values });
    expect("Boxplot richtig", bv([6, 12, 17, 23, 34]), "ok");
    expect("Boxplot leer", bv(null), "empty");
    expect("Boxplot Median und Quartil vertauscht", bv([6, 17, 12, 23, 34]), "error:box.vertauscht");
    expect("Boxplot Reihenfolge", bv([6, 12, 40, 23, 34]), "error:box.reihenfolge");
    expect("Boxplot Ausreißer als Maximum", bv([6, 12, 17, 23, 38]), "error:box.ausreisser");
    expect("Boxplot Median in der Mitte", bv([6, 12, 20, 23, 34]), "error:box.mitte");
    expect("Boxplot Quartile bei Vierteln", bv([6, 13, 17, 27, 34]), "error:box.viertel");
    expect("Boxplot eine Marke falsch", bv([6, 12, 17, 24, 34]), "error:box.marke");
    const bs = solutionInput(bg);
    if (bs.kind !== "boxplot" || bs.values?.join() !== "6,12,17,23,34") fail("Formate: Boxplot", "Musterlösung falsch");
  }
  const lineSet: Content = { t: "solset", answer: { m: 2, b: -3 }, pairs: true, lineForm: true };
  const lineV = (m: string, b: string) => verdictsWith([lineSet], (_, inputs) => { inputs[0] = text(""); inputs[1] = text(""); inputs[2] = { kind: "select", index: 2 }; inputs[3] = text(m); inputs[4] = text(b); });
  expect("LM Gerade richtig", lineV("2", "-3")[3], "ok");
  expect("LM Gerade vertauscht", lineV("-3", "2")[3], "error:lm.gerade-vertauscht");
  expect("LM Gerade: nur b eingetragen, b bleibt richtig", lineV("", "-3")[4], "ok");
  const lineThird: Content = { t: "solset", answer: { m: -2 / 3, b: 2 }, pairs: true, lineForm: true };
  const lineT = (m: string, b: string) => verdictsWith([lineThird], (_, inputs) => { inputs[0] = text(""); inputs[1] = text(""); inputs[2] = { kind: "select", index: 2 }; inputs[3] = text(m); inputs[4] = text(b); });
  expect("LM Gerade −⅔ gerundet", lineT("-0,67", "2")[3], "ok");
  expect("LM Gerade −⅔ zu grob", lineT("-0,6", "2")[3], "error:lm.gerade");
  expect("LM nur ein Lösungspaar", verdictsWith([lineSet], (_, inputs) => { inputs[0] = text("0"); inputs[1] = text("-3"); inputs[2] = { kind: "select", index: 0 }; })[0], "error:lm.nur-eine");
  expect("Term Vorzeichen in der Klammer", tf("(x-3)^2+2", "vertex", "(x+3)²+2"), "error:form.klammer-vorzeichen");
  expect("Term falsche binomische Formel", tf("(x-5)^2", "binomial", "(x-5)(x+5)"), "error:binom.falsche-formel");
  expect("Term Faktor vergessen", tf("2(x-1)(x+3)", "linear-factors", "(x-1)(x+3)"), "error:form.faktor");
  expect("Normalform −x²", checkGap({ gap: "equation", answer: "x^2+2x-3=0", form: "normal" }, { kind: "equation", text: "-x²-2x+3=0" }), "remark:form.normalform");
  expect("Normalform mit Bruch", checkGap({ gap: "equation", answer: "x^2-0.5x-3=0", form: "normal" }, { kind: "equation", text: "x²-1/2x-3=0" }), "ok");
  expect("Potenz zweistellig", checkGap({ gap: "term", answer: "6a^7", powers: true }, { kind: "term", text: "6a¹²" }), "error");
  expect("Potenz negativ", checkGap({ gap: "term", answer: "a^-2", powers: true }, { kind: "term", text: "a⁻²" }), "ok");
  expect("Einheitskreis gegenüber", checkGap({ gap: "unitpoint", answer: 150 }, { kind: "unitpoint", value: 330 }), "error:ek.punkt");

  // Klasse-8-Nachbesserung: zusammengefasst mit Bruch-Koeffizienten, Gerade mit 0, freie Paare, senkrechte Gerade
  const combined = (t: string) => { const p = parseTerm(t); return p.ok ? termFormRemark(p.node, "combined", undefined) : "nicht lesbar"; };
  for (const t of ["-2/3xy + 4x", "−0,16k² + 1/9m²", "2x/3", "2uv²/9", "2/9uv²", "x/2 + 1", "-3/4", "0,5a + b"]) if (combined(t) !== null) fail("Formate: zusammengefasst", `„${t}“ gilt fälschlich als nicht zusammengefasst`);
  for (const t of ["3x + 2x", "2·3x", "x·x", "6a:2", "4 - 2", "2/3x + 1/3x", "4/2x"]) if (combined(t) === null) fail("Formate: zusammengefasst", `„${t}“ gilt fälschlich als zusammengefasst`);
  expect("Ausklammern: noch Summe", tf("6a(2b+3a)", "factored", "12ab+18a²"), "remark:form.factored");
  const lineZero: Content = { t: "solset", answer: { m: 0, b: 4 }, pairs: true, lineForm: true };
  const zeroSteps = collectGaps({ content: [lineZero] });
  if (checkStep({ content: [lineZero] }, zeroSteps.map(solutionInput)).some((v) => v.status !== "ok")) fail("Formate: LM Gerade", "Musterlösung mit m = 0 wird nicht erkannt");
  const free: Content = { t: "solset", pairs: true, fields: 3, answer: [[0, 7], [4, 4], [8, 1]], accept: "3*x + 4*y = 28", noEmpty: true, allLabel: false };
  const freeV = (vals: string[]) => verdictsWith([free], (_, inputs) => { vals.forEach((v, i) => { inputs[i] = text(v); }); });
  expect("Freie Paare richtig", freeV(["4", "4", "0", "7", "-4", "10"])[4], "ok");
  expect("Freie Paare doppelt", freeV(["4", "4", "4", "4", "0", "7"])[2], "error:lm.doppelt");
  expect("Freie Paare Bedingung", freeV(["1", "1", "4", "4", "0", "7"])[0], "error:lm.bedingung");
  expect("Freie Paare unvollständig", freeV(["4", "4", "0", "7", "", ""])[4], "empty");
  const vert: CurveGap = { gap: "curve", kind: "line", answer: { x: 2 } };
  expect("Senkrechte Gerade", curve(vert, [[2, -1], [2, 3]]), "ok");
  expect("Senkrechte Gerade falsche Stelle", curve(vert, [[3, -1], [3, 3]]), "error:gerade.senkrecht-stelle");
  expect("Senkrechte Gerade schräg", curve(vert, [[2, -1], [3, 3]]), "error:gerade.senkrecht");

  // Großbuchstaben im Term-Feld (Formeln): a und A sind verschiedene Variablen
  expect("Formel b = A : a", checkGap({ gap: "equation", answer: "b = A : a" }, { kind: "equation", text: "b=A:a" }), "ok");
  expect("Formel Seiten vertauscht", checkGap({ gap: "equation", answer: "b = A : a" }, { kind: "equation", text: "A:a=b" }), "ok");
  expect("Formel a statt A", checkGap({ gap: "term", answer: "A:a" }, { kind: "term", text: "a:a" }), "error");
  expect("Formel U", checkGap({ gap: "term", answer: "2a+2b", form: "combined" }, { kind: "term", text: "2b+2a" }), "ok");
  if (JSON.stringify(stepTermVars(collectGaps({ content: [{ t: "text", parts: [{ gap: "term", answer: "A:a" }, { gap: "term", answer: "2b" }] }] }), { gap: "term", answer: "2b" })) !== JSON.stringify(["A", "a", "b"])) fail("Formate: Tasten", "gleiche Variablen-Tasten für alle Felder des Schritts (A, a, b)");

  // Einfügen aus der Zwischenablage (GeoGebra)
  const cases: [string, string | null][] = [
    ["1.23", "number 1,23"], ["-0.5", "number -0,5"], ["−2,75", "number -2,75"], ["1.2E-3", "number 0,0012"], ["3.5e2", "number 350"],
    ["f(x) = 1.23x + 4.56", "m=1,23 b=4,56"], ["y = -0.5x + 2", "m=-0,5 b=2"], ["y=x-3", "m=1 b=-3"], ["g(x)=2+0.5x", "m=0,5 b=2"],
    ["f(x) = 52.16 · 1.16^x", "a=52,16 b=1,16"], ["0.5*1.2^x", "a=0,5 b=1,2"], ["0.5(1.2)^x", "a=0,5 b=1,2"], ["a = 1.23", "a=1,23"],
    ["hallo", null], ["1.2.3", null], ["f(x)=x^2", null], ["", null],
  ];
  for (const [clip, want] of cases) {
    const got = parsePasted(clip);
    const text = got === null ? null : got.kind === "number" ? `number ${got.value}` : got.values.map((v) => `${v.role}=${v.value}`).join(" ");
    if (text !== want) fail("Formate: Einfügen", `„${clip}“ → ${text ?? "null"}, erwartet ${want ?? "null"}`);
  }
  const pasteStep = { paste: false, content: [{ t: "math", tex: "f(x) = \\slot{0} \\cdot \\slot{1}^x", slots: [{ gap: "number", answer: 52.16, decimal: true, paste: true, role: "a" }, { gap: "number", answer: 1.16, decimal: true, paste: true, role: "b" }] }] as Content[] };
  const pg = collectGaps(pasteStep);
  const filled = pasteInputs(pasteStep, pg, 0, parsePasted("f(x) = 52.16 · 1.16^x")!);
  if (!filled || filled.length !== 2 || (filled[1].input as { text: string }).text !== "1,16") fail("Formate: Einfügen", "Gleichung nicht nach Rolle verteilt");
  { // eine einzelne Zahl (Taschenrechner) darf in jedes Zahlenfeld, nicht in Ziffernkästchen (schriftliches Rechnen, Stellenwerttafel)
    const normal = collectGaps({ content: [{ t: "text", parts: [{ gap: "number", answer: 3 }] }] });
    if (pasteInputs({ paste: false }, normal, 0, { kind: "number", value: "3" }) === null) fail("Formate: Einfügen", "eine Zahl muss sich in ein normales Zahlenfeld einfügen lassen");
    if (pasteInputs({ paste: false }, normal, 0, { kind: "number", value: "3" }, new Set([0])) !== null) fail("Formate: Einfügen", "in Ziffernkästchen darf nicht eingefügt werden");
    if (pasteInputs({ paste: false }, normal, 0, { kind: "roles", values: [{ role: "m", value: "1" }, { role: "b", value: "2" }] }) !== null) fail("Formate: Einfügen", "ganze Gleichungen nur in Werkzeug-Feldern (paste)"); }

  // Infra-Runde 3 (Kritik Klasse 8)
  expect("Ziffer hinter Buchstabe", checkGap({ gap: "term", answer: "x^2" }, { kind: "term", text: "x2" }), "remark:term.hochzahl");
  expect("Ziffer hinter Buchstabe (Gleichung)", checkGap({ gap: "equation", answer: "y = x^2" }, { kind: "equation", text: "y=x2" }), "remark:term.hochzahl");
  if (combined("6x + (-3x²)") !== null) fail("Formate: Klammer um ein Glied", "„6x + (−3x²)“ gilt fälschlich als nicht zusammengefasst");
  { const p = parseTerm("2x·(-4u²)"); if (!p.ok || termFormRemark(p.node, "expanded", undefined) !== null) fail("Formate: Klammer um ein Glied", "„2x·(−4u²)“ gilt fälschlich als nicht ausmultipliziert"); }
  expect("Ausklammern: Dezimalzahl in der Klammer", tf("4(8a-7b)", "factored", "8(4a-3,5b)"), "remark:form.factored");
  expect("Binom als Quadrat verlangt", checkGap({ gap: "term", answer: "(x+2)^2", form: "binomial-square" }, { kind: "term", text: "(x+2)(x+2)" }), "remark:form.binomial-square");
  expect("Binom als Quadrat", checkGap({ gap: "term", answer: "(x+2)^2", form: "binomial-square" }, { kind: "term", text: "(x+2)²" }), "ok");
  expect("Zahlfeld mit Bruch", checkGap({ gap: "number", answer: 0.75, decimal: true }, text("3/4")), "remark:zahl.bruch");
  if (shownAnswer({ gap: "number", answer: 5 / 3, decimal: true, tolerance: 0.05 }) !== 1.67) fail("Formate: Toleranz", "Lösung zeigen nicht gerundet (1,67)");
  if ((solutionInput({ gap: "number", answer: 5 / 3, decimal: true, tolerance: 0.05 }) as { text: string }).text !== "1,67") fail("Formate: Toleranz", "Lösung zeigen (Eingabetext) nicht gerundet");
  // Gerade: Kehrwert, m/b vertauscht, Ausgleichsgerade zu steil/zu hoch
  const lineK: CurveGap = { gap: "curve", kind: "line", answer: { m: 2, b: 1 } };
  expect("Gerade Kehrwert", curve(lineK, [[0, 1], [2, 2]]), "error:gerade.kehrwert");
  expect("Gerade m/b vertauscht", curve(lineK, [[0, 2], [1, 3]]), "error:gerade.vertauscht");
  const fitK: CurveGap = { gap: "curve", kind: "line", answer: { m: 0.5, b: 1 }, band: { at: [1, 9], tol: 0.75 } };
  expect("Ausgleichsgerade zu hoch", curve(fitK, [[0, 3], [2, 4]]), "error:ausgleich.hoehe");
  expect("Ausgleichsgerade zu steil", curve(fitK, [[0, 0], [1, 1]]), "error:ausgleich.steigung");
  // Tangente (Klasse 11): y = 2x − 1 in P(1 | 1)
  const tanK: CurveGap = { gap: "curve", kind: "line", answer: { m: 2, b: -1 }, tangent: { at: [1, 1] } };
  expect("Tangente richtig", curve(tanK, [[1, 1], [2, 3]]), "ok");
  expect("Tangente Sekante abgelehnt", curve(tanK, [[1, 1], [2, 4]]), "error:tangente.zu-steil");
  expect("Tangente zu flach", curve(tanK, [[1, 1], [2, 2]]), "error:tangente.zu-flach");
  expect("Tangente Vorzeichen", curve(tanK, [[1, 1], [2, -1]]), "error:tangente.vorzeichen");
  expect("Tangente nicht durch P", curve(tanK, [[0, 1], [1, 3]]), "error:tangente.durch-p");
  // Einfügen: weitere GeoGebra-Ausgaben
  for (const [clip, want] of [["f: y = 0.52x + 1.03", "m=0,52 b=1,03"], ["2x + 4y = 6", "m=-0,5 b=1,5"], ["x - y = 3", "m=1 b=-3"], ["A = (2.5, 3)", "x=2,5 y=3"], ["(2,5 | 3)", "x=2,5 y=3"], ["(2,5,3)", null]] as [string, string | null][]) {
    const got = parsePasted(clip);
    const shown = got === null ? null : got.kind === "number" ? `number ${got.value}` : got.values.map((v) => `${v.role}=${v.value}`).join(" ");
    if (shown !== want) fail("Formate: Einfügen", `„${clip}“ → ${shown ?? "null"}, erwartet ${want ?? "null"}`);
  }
  if (tableToGeoGebra([["x"], ["1"], ["2"]], [[["y"], ["9,4"], ["10,8"]]]) !== "{(1, 9.4), (2, 10.8)}") fail("Formate: Daten kopieren", "GeoGebra-Liste falsch");
  // Wiederholungssperre: Inhaltsschlüssel ohne Namen, Funktionsnamen, Auswahl-Reihenfolge
  const [n1, n2] = [...FICTIONAL_NAMES.keys()];
  const taskOf = (instruction: string, options: string[], answer: number): Pick<Task, "steps"> => ({ steps: [{ instruction, hint: "", explanation: "", content: [{ t: "text", parts: [{ gap: "select", options, answer }] }] }] });
  if (contentKey(taskOf(`${n1} zeichnet f(x) = 2x.`, ["ja", "nein"], 0)) !== contentKey(taskOf(`${n2} zeichnet g(x) = 2x.`, ["nein", "ja"], 1))) fail("Formate: contentKey", "Namen/Funktionsnamen/Auswahl-Reihenfolge sollten keine Rolle spielen");
  if (contentKey(taskOf("f(x) = 2x", ["ja", "nein"], 0)) === contentKey(taskOf("f(x) = 3x", ["ja", "nein"], 0))) fail("Formate: contentKey", "verschiedene Inhalte gleich");
  if (contentKey(taskOf(`${n1}s Graph von f`, ["ja", "nein"], 0)) !== contentKey(taskOf(`${n2}s Graph von h`, ["ja", "nein"], 0))) fail("Formate: contentKey", "Genitiv/„Graph von g“ nicht vereinheitlicht");
  // Sitzungssperre: kein Inhalt zweimal, solange es noch andere gibt (taskKey bleibt verschieden)
  { let i = 0; const names = [...FICTIONAL_NAMES.keys()];
    const gen = () => { i++; const variant = i % 3; return { blockId: "t", level: 1, key: "k" + i, steps: taskOf(`${names[i % names.length]} zeichnet ${"fgh"[i % 3]}(x) = ${variant + 2}x.`, ["ja", "nein"], 0).steps } as Task; };
    const seenContent = new Set<string>(); const got: string[] = [];
    for (let n = 0; n < 3; n++) got.push(contentKey(drawFresh(gen, undefined, seenContent)));
    if (new Set(got).size !== 3) fail("Formate: Sitzungssperre", "Inhalt wiederholt, obwohl noch andere Varianten da sind");
    const fourth = drawFresh(gen, undefined, seenContent);
    if (contentKey(fourth) === got[2]) fail("Formate: Sitzungssperre", "Rückgriff: gleicher Inhalt wie direkt davor"); }
  // Kontextsperre: 6 Aufgaben aus einem Block mit K Kontexten – K ≥ 3: kein Kontext zweimal hintereinander, K ≥ 6: keiner doppelt
  for (const K of [3, 4, 6, 8]) for (let seed = 1; seed <= 25; seed++) {
    const rng = createRng(seed * 31 + K); let i = 0;
    const gen = () => { i++; const c = Math.floor(rng() * K); return { blockId: "t", level: 1, key: "k" + i, context: "ctx" + c, steps: taskOf(`Aufgabe ${c} mit ${i % 40}`, ["ja", "nein"], 0).steps } as Task; };
    const seenContent = new Set<string>(); const contexts: string[] = []; const ctxs: string[] = [];
    for (let n = 0; n < 6; n++) ctxs.push(drawFresh(gen, undefined, seenContent, 40, contexts).context!);
    if (ctxs.some((c, n) => n > 0 && c === ctxs[n - 1])) fail("Formate: Kontextsperre", `K=${K} Seed ${seed}: Kontext direkt zweimal: ${ctxs.join(" ")}`);
    if (K >= 6 && new Set(ctxs).size !== 6) fail("Formate: Kontextsperre", `K=${K} Seed ${seed}: Kontext doppelt: ${ctxs.join(" ")}`);
  }
  // ohne Kontextangabe (task.context fehlt) bleibt alles wie vorher
  { let i = 0; const gen = () => { i++; return { blockId: "t", level: 1, key: "k" + i, steps: taskOf(`A${i}`, ["ja", "nein"], 0).steps } as Task; };
    const contexts: string[] = []; drawFresh(gen, undefined, new Set(), 40, contexts);
    if (contexts.length) fail("Formate: Kontextsperre", "Aufgabe ohne context darf nichts merken"); }
  // bedingter Schritt
  const cond: Pick<Task, "steps"> = { steps: [
    { instruction: "Richtig?", hint: "", explanation: "", content: [{ t: "choice", options: ["richtig", "falsch"], answer: [1] }] },
    { instruction: "Korrigiere.", hint: "", explanation: "", showIf: { step: 0, equals: [1] }, content: [{ t: "text", parts: [{ gap: "number", answer: 3 }] }] },
    { instruction: "Weiter.", hint: "", explanation: "", content: [{ t: "text", parts: [{ gap: "number", answer: 4 }] }] },
  ] };
  if (nextShownStep(cond, 0, () => [{ kind: "choice", indices: [0] }]) !== 2) fail("Formate: bedingter Schritt", "bei „richtig“ muss Schritt 2 übersprungen werden");
  if (nextShownStep(cond, 0, () => [{ kind: "choice", indices: [1] }]) !== 1) fail("Formate: bedingter Schritt", "bei „falsch“ kommt Schritt 2");
  if (checkShowIf(cond.steps as Step[], 1) !== null) fail("Formate: bedingter Schritt", "gültige Bedingung abgelehnt");
  // zweimal falsch „richtig“ gewählt, Lösung („falsch“) gezeigt → der Korrektur-Schritt MUSS kommen
  const failedRun = { mode: "solution", result: "failed", inputs: [{ kind: "choice", indices: [0] } as GapInput] };
  if (nextShownStep(cond, 0, (i) => conditionInputs(cond.steps[i] as Step, i === 0 ? failedRun : undefined)) !== 1) fail("Formate: bedingter Schritt", "nach „Lösung zeigen“ muss die Musterlösung entscheiden (Korrektur-Schritt fehlt)");
  const okRun = { mode: "done", result: "second", inputs: [{ kind: "choice", indices: [1] } as GapInput] };
  if (nextShownStep(cond, 0, (i) => conditionInputs(cond.steps[i] as Step, i === 0 ? okRun : undefined)) !== 1) fail("Formate: bedingter Schritt", "richtige Wahl „falsch“ → Korrektur-Schritt");
  // Generator-Helfer
  { let seed = 1; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const counts = new Set(Array.from({ length: 40 }, () => multiChoice(rng, ["a", "b", "c"], ["d", "e", "f"], 4)!.answer.length));
    if (counts.size < 2 || [...counts].some((c) => c < 1 || c > 3)) fail("Formate: multiChoice", `Anzahl richtiger Karten nicht zufällig 1–3: ${[...counts]}`);
    const q = quota(rng, 5); if (!q.includes(true) || !q.includes(false)) fail("Formate: quota", "mindestens ein richtiges und ein falsches Beispiel"); }

  // Wurzelsumme, Bruch mit Wurzel, Faktor 1 leer
  const sumNode: Content = { t: "math", tex: "\\slot{0}\\sqrt{\\slot{1}} + \\slot{2}\\sqrt{\\slot{3}}", slots: [2, 3, 5, 2].map((answer) => ({ gap: "number", answer }) as NumberGap), groups: [{ kind: "rootsum", terms: [{ coef: 0, rad: 1 }, { coef: 2, rad: 3 }], value: [[2, 3], [5, 2]] }] };
  const rsum = (vals: string[]) => verdictsWith([sumNode], (_, inputs) => { vals.forEach((v, i) => { inputs[i] = text(v); }); })[0];
  expect("Wurzelsumme vertauscht", rsum(["5", "2", "2", "3"]), "ok");
  expect("Wurzelsumme nicht vereinfacht", rsum(["5", "2", "1", "12"]), "remark:wurzel.teilweise");
  expect("Wurzelsumme falsch", rsum(["5", "2", "2", "5"]), "error");
  const fracRoot: Content = { t: "math", tex: "\\frac{\\slot{0}\\sqrt{\\slot{1}}}{\\slot{2}}", slots: [1, 3, 2].map((answer) => ({ gap: "number", answer }) as NumberGap), groups: [{ kind: "rootfrac", coef: 0, rad: 1, den: 2, value: [1, 3, 2] }] };
  const rf = (vals: string[]) => verdictsWith([fracRoot], (_, inputs) => { vals.forEach((v, i) => { inputs[i] = text(v); }); })[0];
  expect("Bruch mit Wurzel", rf(["", "3", "2"]), "ok");
  expect("Bruch mit Wurzel ungekürzt", rf(["2", "3", "4"]), "remark:bruch.kuerzen");
  if ((solutionInput(collectGaps({ content: [fracRoot] })[0]) as { text: string }).text !== "") fail("Formate: Wurzel", "Faktor 1 soll bei „Lösung zeigen“ leer bleiben");

  // Wurzel und ½ im Term-/Gleichungsfeld
  expect("Gleichung mit Wurzel", checkGap({ gap: "equation", answer: "c = √(a^2 + b^2)", roots: true }, { kind: "equation", text: "c=√(a²+b²)" }), "ok");
  expect("Gleichung mit Wurzel, Seiten vertauscht", checkGap({ gap: "equation", answer: "c = √(a^2 + b^2)", roots: true }, { kind: "equation", text: "√(b²+a²)=c" }), "ok");
  expect("½ als 1/2", checkGap({ gap: "term", answer: "x/2" }, { kind: "term", text: "½x" }), "ok");
  // Rundung: Fehlerwert vor der Toleranz erkannt, innerhalb der Toleranz aber nur Anmerkung; roundLabel in der Meldung
  expect("Rundung: Fehlerwert in der Toleranz", checkGap({ gap: "number", answer: 12.345, decimal: true, round: 1, roundSlack: 1, mistakes: [{ value: 12.2, message: "Zwischenergebnis zu früh gerundet." }] }, text("12,2")), "remark");
  { const v = checkGap({ gap: "number", answer: 12.345, decimal: true, round: 1, roundLabel: "auf mm genau" }, text("12,35")); if (!("message" in v) || !String(v.message).includes("auf mm genau")) fail("Formate: Rundung", "roundLabel fehlt in der Meldung"); }
  // Lösungsmenge mit Wurzeln und Brüchen
  const rootSet: Content = { t: "solset", elements: "root", answer: [[-2, 3], [2, 3]] };
  const rs = (vals: string[]) => verdictsWith([rootSet], (_, inputs) => { vals.forEach((v, i) => { inputs[i] = text(v); }); });
  expect("LM Wurzeln", rs(["2", "3", "-2", "3"])[0], "ok");
  expect("LM Wurzeln nicht vereinfacht", rs(["", "12", "-2", "3"])[0], "remark:wurzel.teilweise");
  expect("LM Wurzeln fehlt", rs(["2", "3", "", ""])[2], "error:lm.fehlt");
  const fracSet: Content = { t: "solset", elements: "frac", answer: [[-3, 4], [3, 4]] };
  expect("LM Brüche", verdictsWith([fracSet], (_, inputs) => { ["3", "4", "-3", "4"].forEach((v, i) => { inputs[i] = text(v); }); })[0], "ok");
  expect("LM Brüche ungekürzt", verdictsWith([fracSet], (_, inputs) => { ["6", "8", "-3", "4"].forEach((v, i) => { inputs[i] = text(v); }); })[0], "remark:bruch.kuerzen");
  if (checkStep({ content: [rootSet] }, collectGaps({ content: [rootSet] }).map(solutionInput)).some((v) => v.status !== "ok")) fail("Formate: LM Wurzeln", "Musterlösung nicht erkannt");

  // K10 Kap. 2: Wurzel-Normalform, Bruch-Markierung, coefpow, n-te Wurzel im Bruch, leere Lösungsmenge, (2b)²
  const root50: Content = { t: "math", tex: "\\slot{0}\\sqrt{\\slot{1}}", slots: [{ gap: "number", answer: 5 }, { gap: "number", answer: 2 }], groups: [{ kind: "root", coef: 0, rad: 1, value: [5, 2] }] };
  const r50 = (a: string, b: string) => verdictsWith([root50], (_, inputs) => { inputs[0] = text(a); inputs[1] = text(b); })[0];
  expect("√50 statt 5√2 (Standard)", r50("", "50"), "remark:wurzel.unveraendert");
  expect("2√12,5 statt 5√2", r50("2", "12,5"), "remark:wurzel.radikand");
  expect("√50 mit simplify: false", verdictsWith([{ ...root50, groups: [{ kind: "root", coef: 0, rad: 1, value: [5, 2], simplify: false }] } as Content], (_, inputs) => { inputs[0] = text(""); inputs[1] = text("50"); })[0], "ok");
  { const v = verdictsWith([fracNode], (_, inputs) => { inputs[0] = text("-3"); inputs[1] = text("5"); }); if (v[0].status === "error") fail("Formate: Bruch", "richtiger Zähler bei falschem Nenner soll nicht rot werden"); if (v[1].status !== "error") fail("Formate: Bruch", "falscher Nenner muss falsch sein"); }
  const cp: Content = { t: "math", tex: "\\slot{0} \\cdot 2^{\\slot{1}}", slots: [{ gap: "number", answer: 3 }, { gap: "number", answer: 3 }], groups: [{ kind: "coefpow", coef: 0, exp: 1, baseValue: 2, value: 24 }] };
  expect("Koeffizient · Potenz gleichwertig", verdictsWith([cp], (_, inputs) => { inputs[0] = text("6"); inputs[1] = text("2"); })[0], "ok");
  expect("Koeffizient · Potenz falsch", verdictsWith([cp], (_, inputs) => { inputs[0] = text("3"); inputs[1] = text("2"); })[1], "error");
  const cube: Content = { t: "math", tex: "\\frac{\\slot{0}\\sqrt[3]{\\slot{1}}}{\\slot{2}}", slots: [1, 2, 3].map((answer) => ({ gap: "number", answer }) as NumberGap), groups: [{ kind: "rootfrac", coef: 0, rad: 1, den: 2, n: 3, value: [1, 2, 3] }] };
  expect("Bruch mit Kubikwurzel", verdictsWith([cube], (_, inputs) => { ["", "2", "3"].forEach((v, i) => { inputs[i] = text(v); }); })[0], "ok");
  expect("Bruch mit Kubikwurzel nicht vereinfacht", verdictsWith([cube], (_, inputs) => { ["", "16", "6"].forEach((v, i) => { inputs[i] = text(v); }); })[0], "remark:wurzel.teilweise");
  const emptyTypical: Content = { t: "solset", answer: [], mistakes: [{ value: 3, message: "Eine gerade Potenz ist nie negativ.", code: "lm.gerade-potenz" }] };
  expect("LM leer mit typischem Fehler", verdictsWith([emptyTypical], (_, inputs) => { inputs[0] = text("3"); inputs[2] = { kind: "select", index: 0 }; })[0], "error:lm.gerade-potenz");
  if (combined("(2b)²") === null) fail("Formate: zusammengefasst", "„(2b)²“ gilt fälschlich als fertig");
  if (combined("4b²") !== null) fail("Formate: zusammengefasst", "„4b²“ muss fertig sein");

  // fehlende Null vor dem Komma: „,5“ gilt als 0,5, mit Hinweis
  const bare = checkGap({ gap: "number", answer: 0.5, decimal: true }, text(",5"));
  expect("ohne führende Null ,5 = richtig", bare, "ok");
  if (bare.status !== "ok" || !bare.note?.includes("0 vor dem Komma")) fail("Formate: ,5", "Hinweis „Schreibe die 0 vor dem Komma“ fehlt");
  expect("ohne führende Null −,5", checkGap({ gap: "number", answer: -0.5, decimal: true }, text("−,5")), "ok");
  expect("ohne führende Null ,6 falsch", checkGap({ gap: "number", answer: 0.5, decimal: true }, text(",6")), "error");
  // Dezimalpunkt statt Komma: „0.098“ ist keine Tausendergruppe
  const dp = checkGap({ gap: "number", answer: 0.098, decimal: true }, text("0.098"));
  expect("Dezimalpunkt 0.098 = richtig", dp, "ok");
  if (dp.status !== "ok" || !dp.note?.includes("Komma")) fail("Formate: Dezimalpunkt", "Hinweis „Im Deutschen schreibt man ein Komma“ fehlt");
  expect("Dezimalpunkt 3.5", checkGap({ gap: "number", answer: 3.5, decimal: true }, text("3.5")), "ok");
  expect("Dezimalpunkt 12.25", checkGap({ gap: "number", answer: 12.25, decimal: true }, text("12.25")), "ok");
  expect("Tausenderpunkt 12.500", checkGap({ gap: "number", answer: 12500 }, text("12.500")), "ok");
  expect("Tausenderpunkt 1.000.000", checkGap({ gap: "number", answer: 1e6 }, text("1.000.000")), "ok");
  expect("Dezimalpunkt gerundet", checkGap({ gap: "number", answer: 0.09812, decimal: true, round: 3 }, text("0.098")), "ok");
  expect("Dezimalpunkt falsch bleibt falsch", checkGap({ gap: "number", answer: 0.098, decimal: true }, text("0.98")), "error");
  // Bruchgruppe: ohne Minus-Taste, eigene Texte, Feld-Fehlerwerte vor Gruppentexten
  { const pos: Content = { t: "math", tex: "\\frac{\\slot{0}}{\\slot{1}}", slots: [{ gap: "number", answer: 3 }, { gap: "number", answer: 4 }], groups: [{ kind: "frac", num: 0, den: 1, value: [3, 4], reduce: "remark", unsigned: true }] };
    const gaps = collectGaps({ instruction: "", content: [pos] } as Step);
    if (gaps.some((g) => "gap" in g && g.gap === "number" && g.signed)) fail("Formate: Bruch unsigned", "Minus-Taste trotz unsigned");
    expect("Bruch unsigned: kürzen bleibt Anmerkung", verdictsWith([pos], (_, inputs) => { inputs[0] = text("6"); inputs[1] = text("8"); })[0], "remark:bruch.kuerzen"); }
  { const root: Content = { t: "math", tex: "a^{\\frac{\\slot{0}}{\\slot{1}}}", slots: [{ gap: "number", answer: 2 }, { gap: "number", answer: 3 }], groups: [{ kind: "frac", num: 0, den: 1, value: [2, 3], unsigned: true, texts: { kehrwert: "Wurzel- und Potenzexponent sind vertauscht." } }] };
    const v = verdictsWith([root], (_, inputs) => { inputs[0] = text("3"); inputs[1] = text("2"); })[0];
    if (v.status !== "error" || v.message !== "Wurzel- und Potenzexponent sind vertauscht.") fail("Formate: Bruch texts", "eigener Text für kehrwert fehlt"); }
  { const own: Content = { t: "math", tex: "\\frac{\\slot{0}}{\\slot{1}}", slots: [{ gap: "number", answer: 2, mistakes: [{ value: 3, message: "Der Wurzelexponent gehört in den Nenner." }] }, { gap: "number", answer: 3 }], groups: [{ kind: "frac", num: 0, den: 1, value: [2, 3] }] };
    const v = verdictsWith([own], (_, inputs) => { inputs[0] = text("3"); inputs[1] = text("2"); })[0];
    if (v.status !== "error" || v.message !== "Der Wurzelexponent gehört in den Nenner.") fail("Formate: Bruch Vorrang", `Feld-Fehlerwert muss Vorrang haben, bekommen ${JSON.stringify(v)}`); }
  { const sq: Content = { t: "math", tex: "\\frac{\\slot{0}}{\\slot{1}}", slots: [{ gap: "number", answer: 1, mistakes: [{ value: 2, message: "Quadriert statt …" }] }, { gap: "number", answer: 2, mistakes: [{ value: 4, message: "Quadriert statt …" }] }], groups: [{ kind: "frac", num: 0, den: 1, value: [1, 2], reduce: "remark", unsigned: true }] };
    expect("Bruch: wertgleich ungekürzt vor Feld-Fehlerwert", verdictsWith([sq], (_, inputs) => { inputs[0] = text("2"); inputs[1] = text("4"); })[0], "remark:bruch.kuerzen"); }
  // Fehlerwerte unabhängig von der Eingabegenauigkeit
  { const liter: NumberGap = { gap: "number", answer: 2.4127, decimal: true, round: 1, mistakes: [{ value: 2412.7, message: "cm³ statt ℓ." }] };
    for (const typed of ["2412,7", "2413", "2412", "2412,70"]) expect(`Fehlerwert gerundet ${typed}`, checkGap(liter, text(typed)), "error");
    const v = checkGap(liter, text("2413")); if (v.status !== "error" || v.message !== "cm³ statt ℓ.") fail("Formate: Fehlerwert gerundet", "„2413“ trifft den Fehlerwert 2412,7 nicht");
    const plain: NumberGap = { gap: "number", answer: 7, mistakes: [{ value: 2.5, message: "halbiert" }] };
    const w = checkGap(plain, text("3")); if (w.status === "error" && w.message === "halbiert") fail("Formate: Fehlerwert gerundet", "„3“ darf nicht als Rundung von 2,5 gelten");
    const clash: NumberGap = { gap: "number", answer: 12.54, decimal: true, mistakes: [{ value: 12.46, message: "x" }] };
    const c = checkGap(clash, text("12,5")); if (c.status === "error" && c.message === "x") fail("Formate: Fehlerwert gerundet", "Rundung trifft auch die Lösung – kein Fehlerwert");
    const nearGap: NumberGap = { gap: "number", answer: 5, decimal: true, mistakes: [{ value: 9.81, near: 0.05, message: "g" }] };
    const n = checkGap(nearGap, text("9,8")); if (n.status !== "error" || n.message !== "g") fail("Formate: Fehlerwert near", "near greift nicht"); }
  { const g: NumberGap = { gap: "number", answer: 0.2, decimal: true, mistakes: [{ value: 0.125, message: "m" }] };
    for (const typed of ["0,13", "0,125", "0,12"]) { const v = checkGap(g, text(typed)); if (v.status !== "error" || v.message !== "m") fail("Formate: Fehlerwert gerundet", `„${typed}“ trifft 0,125 nicht`); }
    const slackGap: NumberGap = { gap: "number", answer: 23.2477, decimal: true, round: 2, roundSlack: 1, mistakes: [{ value: 23.24, message: "Zwischenergebnis gerundet." }] };
    expect("Fehlerwert in der Rundungstoleranz = Anmerkung", checkGap(slackGap, text("23,24")), "remark"); }
  { const g: NumberGap = { gap: "number", answer: 2.8, decimal: true, round: 1, mistakes: [{ value: 3.04, message: "Fehlerwert" }] };
    const v = checkGap(g, text("3")); if (v.status === "error" && v.message === "Fehlerwert") fail("Formate: Rundung", "„3“ bei Lösung 2,8 (zu grob) darf keinen Fehlerwert treffen");
    expect("Zu grob gerundet 2,8 → 3", v, "remark:rund.zu-grob"); }
  // Kurve an Messpunkte anpassen (fitTo): gleich gute Lagen sind richtig, schlechte bekommen die bisherigen Meldungen
  { const pts: [number, number][] = [[0, 1.1], [1, 2.9], [2, 5.2], [3, 6.8], [4, 9.1]];
    const fit: CurveGap = { gap: "curve", kind: "line", answer: { m: 2, b: 1 }, fitTo: { points: pts } };
    setCurveWindow(fit, [0, 10, 0, 10]);
    expect("fitTo: Musterlösung", checkGap(fit, { kind: "curve", points: [[0, 1], [4, 9]], level: null }), "ok");
    expect("fitTo: andere, fast gleich gute Lage", checkGap(fit, { kind: "curve", points: [[0, 1], [5, 10]], level: null }), "ok");
    expect("fitTo: deutlich zu hoch", checkGap(fit, { kind: "curve", points: [[0, 3], [4, 11]], level: null }), "error:gerade.achsenabschnitt");
    const t0 = Date.now(); const fine: CurveGap = { gap: "curve", kind: "parabola", answer: { a: 1, d: 2, e: 1 }, snap: 0.5, fitTo: { points: [[0, 5], [1, 2.1], [2, 0.9], [3, 2], [4, 5.1]] } };
    setCurveWindow(fine, [-2, 6, -2, 8]);
    expect("fitTo Parabel: Musterlösung", checkGap(fine, { kind: "curve", points: [[2, 1], [3, 2]], level: null }), "ok");
    if (Date.now() - t0 > 3000) fail("Formate: fitTo", "Rasterlagen-Suche zu langsam"); }
  expect("Gradzeichen im Zahlfeld", checkGap({ gap: "number", answer: 90 }, text("90°")), "ok");
  { const sinGap: CurveGap = { gap: "curve", kind: "sin", answer: { a: 2, b: Math.PI / 2, d: 0, e: 1 } };
    setCurveWindow(sinGap, [-4, 4, -4, 4]);
    // gespiegelt: H auf einem Tiefpunkt (x = −1, y = −1), N bei (0 | 1)
    expect("Sinus gespiegelt", checkGap(sinGap, { kind: "curve", points: [[-1, 3], [0, 1]], level: null }), "error:sin.gespiegelt");
    const expGap: CurveGap = { gap: "curve", kind: "exp", answer: { a: 1, b: 2, c: 0 }, bAt: 3 };
    setCurveWindow(expGap, [-2, 5, -1, 10]);
    const v = checkGap(expGap, { kind: "curve", points: [[0, 1], [3, 9]], level: 0 });
    if (v.status !== "error" || !("next" in v) || !String(v.next).includes("x = 3")) fail("Formate: Exp-Tipp", `Tipp nicht an bAt gekoppelt: ${JSON.stringify(v)}`); }
  // Bruchfeld mit Pflicht-Ganzem, Lösung natürliche Zahl: „6/6“ bzw. „0/45“ = Anmerkung
  { const mk = (w: number): Content => ({ t: "text", parts: [{ frac: { whole: { gap: "number", answer: w }, num: { gap: "number", answer: 0, optional: true }, den: { gap: "number", answer: 1, optional: true } } }] } as Content);
    const run = (w: number, vals: [string, string, string]) => verdictsWith([mk(w)], (gaps, inputs) => { const order = [0, 1, 2]; order.forEach((i) => { inputs[i] = text(vals[i]); }); void gaps; });
    const one = run(1, ["", "6", "6"]); if (!one.every((v) => v.status === "remark")) fail("Formate: Bruch ganze Zahl", `6/6 statt 1: ${JSON.stringify(one.map(summary))}`);
    const zero = run(0, ["", "0", "45"]); if (!zero.every((v) => v.status === "remark")) fail("Formate: Bruch ganze Zahl", `0/45 statt 0: ${JSON.stringify(zero.map(summary))}`);
    const plain = run(1, ["1", "", ""]); if (!plain.every((v) => v.status === "ok")) fail("Formate: Bruch ganze Zahl", `1 allein: ${JSON.stringify(plain.map(summary))}`);
    const wrong = run(1, ["", "5", "6"]); if (wrong.some((v) => v.status === "remark")) fail("Formate: Bruch ganze Zahl", "5/6 darf keine Anmerkung sein"); }
  // Figuren: Ausweichen, Zuordnung, flaches Schrägbild
  { type Fig = Extract<Content, { t: "figure" }>;
    const tri: Fig = { t: "figure", width: 8, height: 6, items: [{ k: "polygon", points: [[0, 6], [8, 6], [4, 0]], sideLabels: ["c = 8 cm", "a = 7,2 cm", "b = 7,2 cm"] }, { k: "angle", at: [0, 6], a: [8, 6], b: [4, 0], label: "α" }, { k: "angle", at: [8, 6], a: [4, 0], b: [0, 6], label: "β" }] } as Fig;
    if (figureLint(tri).length) fail("Formate: Figuren-Lint", `gleichschenkliges Dreieck meldet ${figureLint(tri).join("; ")}`);
    // zwei Beschriftungen am selben Ort: Ausweichen löst die Überdeckung
    const crowd: Fig = { t: "figure", width: 10, height: 4, items: [{ k: "segment", from: [0, 2], to: [10, 2], label: "g" }, { k: "segment", from: [0, 2.3], to: [10, 2.3], label: "k" }] } as Fig;
    if (figureLabelCollisions(crowd, 0).length) fail("Formate: Figuren ausweichen", "g/k überdecken sich weiter");
    const flat: Fig = { t: "figure", width: 10, height: 6, items: [{ k: "segment", from: [0, 5], to: [8, 5] }, { k: "segment", from: [0, 5], to: [8, 4.6], dashed: true }, { k: "segment", from: [8, 5], to: [8, 1] }] } as Fig;
    if (!figureLint(flat).some((m) => m.includes("< 6°"))) fail("Formate: Figuren-Lint", "flaches Schrägbild (Kanten unter 6°) nicht erkannt"); }
  // Sachskizze: gültige Szenen ohne Meldung, ungültige Daten fallen auf, fehlende Maße stehen weder im Bild noch in der Beschreibung
  { const scenes = [ladderOnWall({ angle: "71°", length: "5,4 m", height: "?", base: true, person: true }), arch({ span: "10 m", rise: true, axes: "center", axisLabels: ["x", "y"], vertex: true }), throwPath({ axes: true, points: [true, "B"], landing: true }), rectangle({ fence: { open: "top" }, hLabel: "x", wLabel: "?" }), vesselCard("flask", { fill: 0.4, labels: { h: "h" } })];
    for (const scene of scenes) { const issues = [...sketchProblems(scene), ...sketchLint(scene, 560), ...sketchLint(scene, 340)]; if (issues.length) fail("Formate: Sachskizze", `Szene meldet ${issues.join("; ")}`); }
    const broken = { t: "sketch", width: 5, height: 5, items: [{ k: "circle", center: [1, 1], r: 0 }, { k: "vessel", at: [1, 1], h: 2 }, { k: "icon", name: "ufo", at: [1, 1], h: 1 }, { k: "curve", through: [[0, 0]] }, { k: "dim", from: [1, 1], to: [1, 1] }, { k: "poly", points: [[0, 0], [1, 1]] }] } as unknown as Content;
    if (broken.t === "sketch" && sketchProblems(broken).length < 6) fail("Formate: Sachskizze", `ungültige Daten nicht alle erkannt (${sketchProblems(broken).length} von 6)`);
    const hidden = ladderOnWall({ length: "5,4 m", angle: "?" });
    if (hidden.t === "sketch" && (!describeSketch(hidden).includes("„5,4 m“") || !describeSketch(hidden).includes("„?“") || describeSketch(hidden).includes("71") || !sketchText(hidden).includes("„?“"))) fail("Formate: Sachskizze", "Beschreibung/Textausgabe passt nicht zu den sichtbaren Maßen");
    const noHeight = ladderOnWall({ length: "5,4 m" });
    if (noHeight.t === "sketch" && noHeight.items.filter((item) => item.k === "dim").length !== 1) fail("Formate: Sachskizze", "Maße lassen sich nicht einzeln weglassen (Höhe/Fußweite erscheinen ungefragt)"); }
  // Konstruktion: Schnittpunkte müssen auf den eigenen Kreisen liegen und verschieden sein (onCircles, distinctFrom, awayFrom)
  { const A: [number, number] = [2, 6], B: [number, number] = [10, 6];
    const circleA: CircleGap = { gap: "circle", center: A, r: 5, label: "Kreis um A" }, circleB: CircleGap = { gap: "circle", center: B, r: 5, label: "Kreis um B" };
    const pGap: GridPointGap = { gap: "gridpoint", label: "P", answer: [6, 3], onLine: [[6, 0], [6, 12]], onCircles: [0, 1], distinctFrom: [1], awayFrom: [[2, 6]] };
    const qGap: GridPointGap = { gap: "gridpoint", label: "Q", answer: [6, 9], onLine: [[6, 0], [6, 12]], onCircles: [0, 1], distinctFrom: [0] };
    const node: Content = { t: "figure", width: 14, height: 12, grid: true, items: [], compass: [circleA, circleB], place: [pGap, qGap] };
    const run = (points: ([number, number] | null)[], circles: ({ center: [number, number]; r: number } | null)[] = [{ center: A, r: 5 }, { center: B, r: 5 }]) =>
      verdictsWith([node], (_gaps, inputs) => {
        circles.forEach((value, k) => { inputs[k] = { kind: "circle", value }; });
        points.forEach((value, k) => { inputs[2 + k] = { kind: "gridpoint", value }; });
      }).map(summary).join(" ");
    const want = (where: string, got: string, expected: string) => { if (got !== expected) fail(`Formate: ${where}`, `erwartet ${expected}, bekommen ${got}`); };
    want("Schnittpunkte auf den eigenen Kreisen", run([[6, 3], [6, 9]]), "ok ok ok ok");
    want("Schnittpunkte vertauscht", run([[6, 9], [6, 3]]), "ok ok ok ok");
    want("Mitte von AB auf der Mittelsenkrechten ist kein Schnittpunkt", run([[6, 6], [6, 9]]), "ok ok error ok");
    want("P = Q", run([[6, 3], [6, 3]]), "ok ok ok error");
    want("Punkt auf der Mittelsenkrechten, aber nicht auf den Kreisen", run([[6, 3], [6, 11]]), "ok ok ok error");
    want("Kreis fehlt: Punkt nicht richtig", run([[6, 3], [6, 9]], [null, { center: B, r: 5 }]), "empty ok error error");
    want("Punkt liegt auf dem einen, aber nicht auf dem anderen Kreis", run([[6, 3], [6, 9]], [{ center: A, r: 5 }, { center: B, r: 6 }]), "ok error error error"); }
  // rayFrom (Punkt nur auf dem Strahl ab dem Scheitel) und okRange/radiusLow/radiusHigh (frei wählbarer Radius)
  { const S: [number, number] = [4, 6];
    const cg: CircleGap = { gap: "circle", center: S, r: 3, label: "Kreis um S" };
    const pg: GridPointGap = { gap: "gridpoint", label: "P", answer: [7, 6], onLine: [[0, 6], [12, 6]], onCircles: [0], rayFrom: [S, [10, 6]] };
    const node: Content = { t: "figure", width: 14, height: 12, grid: true, items: [], compass: [cg], place: [pg] };
    const run = (p: [number, number]) => verdictsWith([node], (_gaps, inputs) => { inputs[0] = { kind: "circle", value: { center: S, r: 3 } }; inputs[1] = { kind: "gridpoint", value: p }; }).map(summary).join(" ");
    if (run([7, 6]) !== "ok ok") fail("Formate: rayFrom", "Punkt auf dem Strahl abgelehnt");
    if (run([1, 6]) !== "ok error") fail("Formate: rayFrom", "Punkt hinter dem Scheitel angenommen");
    const rg: CircleGap = { gap: "circle", center: S, r: 5, label: "Kreis", rMin: 4, rMax: 6, okRange: [3, 9], radiusLow: "klein", radiusHigh: "groß" };
    const rnode: Content = { t: "figure", width: 14, height: 12, grid: true, items: [], compass: [rg] };
    const rr = (r: number) => verdictsWith([rnode], (_gaps, inputs) => { inputs[0] = { kind: "circle", value: { center: S, r } }; })[0];
    if (rr(3.2).status !== "ok" || rr(8.8).status !== "ok") fail("Formate: okRange", "Radius im erlaubten Bereich abgelehnt");
    if ((rr(2.6) as { message?: string }).message !== "klein" || (rr(9.4) as { message?: string }).message !== "groß") fail("Formate: okRange", "Meldung bei zu kleinem/großem Radius fehlt"); }
  // Term-Feld Klasse 11: implizites Mal vor √, sin/cos, π, Form „ohne Bruch“
  { const tg = (answer: string, typed: string, extra: Partial<TermGap> = {}) => summary(checkGap({ gap: "term", answer, roots: true, ...extra }, { kind: "term", text: typed }));
    const want = (where: string, got: string, expected: string) => { if (got !== expected) fail(`Formate: Term ${where}`, `erwartet ${expected}, bekommen ${got}`); };
    want("2√x ohne Mal", tg("2*√x", "2√x"), "ok");
    want("x√x ohne Mal", tg("x*√x", "x√x"), "ok");
    want("1/(2√x)", tg("1/(2*√x)", "1/(2√x)", { fraction: true }), "ok");
    want("(x+1)√x", tg("(x+1)*√x", "(x+1)√x"), "ok");
    want("√x/2 ist nicht 1/(2√x)", tg("1/(2*√x)", "√x:2", { fraction: true }), "error");
    want("sin(x)", tg("sin(x)", "sin(x)", { trig: true }), "ok");
    want("2cos(x) ohne Mal", tg("2*cos(x)", "2cos(x)", { trig: true }), "ok");
    want("−sin(x)", tg("-sin(x)", "-sin(x)", { trig: true }), "ok");
    want("12cos(x)−2sin(x)", tg("12cos(x)-2sin(x)", "-2sin(x)+12cos(x)", { trig: true }), "ok");
    want("sin statt cos", tg("cos(x)", "sin(x)", { trig: true }), "error");
    want("sin(2x)", tg("2sin(2x)", "2sin(2x)", { trig: true }), "ok");
    want("sin ohne Klammer nicht still als Produkt", tg("sin(x)", "sinx", { trig: true }), "remark:term.funktion");
    want("tan nicht lesbar", tg("x", "tan(x)"), "error");
    want("sin als s·i·n gilt nicht", tg("s*i*n*x", "sin(x)", { vars: ["s", "i", "n", "x"] }), "error");
    want("π", tg("π", "π", { pi: true }), "ok");
    want("2π implizit", tg("2π", "2π", { pi: true }), "ok");
    want("π/2", tg("π/2", "π:2", { pi: true }), "ok");
    want("x−π", tg("x-π", "-π+x", { pi: true }), "ok");
    want("(1/π)cos(x)", tg("(1/π)cos(x)", "1:π·cos(x)", { pi: true, trig: true }), "ok");
    want("π2 unklar", tg("2π", "π2", { pi: true }), "error");
    if (!stepTermVars([{ gap: "term", answer: "12cos(x)", trig: true }], { gap: "term", answer: "12cos(x)", trig: true }).every((v) => v === "x")) fail("Formate: Term Tasten", "sin/cos dürfen keine Variablen-Tasten ergeben");
    const nd = (typed: string) => tg("4+h", typed, { form: "no-division", vars: ["h"] });
    want("ohne Bruch: gekürzt", nd("4+h"), "ok");
    want("ohne Bruch: ungekürzt", nd("(4h+h²)/h"), "remark:form.no-division");
    want("ohne Bruch: Summe von Brüchen", nd("4h/h+h²/h"), "remark:form.no-division");
    want("ohne Bruch: falsch", nd("4-h"), "error");
    want("ohne Bruch: Bruch mit Zahl im Nenner ist ok", tg("x/2+1", "x/2+1", { form: "no-division" }), "ok"); }
  // Term-/Gleichungsfeld Klasse 12: e-Funktion (exp), ln, exakte Werte
  { const tg = (answer: string, typed: string, extra: Partial<TermGap> = {}) => summary(checkGap({ gap: "term", answer, ...extra }, { kind: "term", text: typed }));
    const eq = (answer: string, typed: string, extra: Record<string, unknown> = {}) => summary(checkGap({ gap: "equation", answer, ...extra } as AnyGap, { kind: "equation", text: typed }));
    const want = (where: string, got: string, expected: string) => { if (got !== expected) fail(`Formate: exp/ln ${where}`, `erwartet ${expected}, bekommen ${got}`); };
    const E = { exp: true as const }, L = { ln: true as const }, EL = { exp: true as const, ln: true as const };
    want("e^(2x+1)", tg("e^(2x+1)", "e^(2x+1)", E), "ok");
    want("e^(1+2x) umgestellt", tg("e^(2x+1)", "e^(1+2x)", E), "ok");
    want("e^(2x) falsch", tg("e^(2x+1)", "e^(2x)", E), "error");
    want("e^(−x²)", tg("e^(-x^2)", "e^(-x²)", { ...E, powers: true }), "ok");
    want("e^(−x²) nicht e^(x²)", tg("e^(-x^2)", "e^(x²)", E), "error");
    want("3e^(−0,5x) implizit", tg("3e^(-0.5x)", "3e^(-0,5x)", E), "ok");
    want("3e^(−0,5x) als 3·e^(−x:2)", tg("3e^(-0.5x)", "3·e^(-x:2)", E), "ok");
    want("xe^x implizit", tg("x*e^(x)", "xe^(x)", E), "ok");
    want("x·e^(−x)", tg("x*e^(-x)", "x·e^(-x)", E), "ok");
    want("e^x·e^x = e^(2x)", tg("e^(2x)", "e^(x)·e^(x)", E), "ok");
    want("e^(x+1) = e·e^x", tg("e^(x+1)", "e·e^(x)", E), "ok");
    want("e^(x+1) ≠ e^x + 1", tg("e^(x+1)", "e^(x)+1", E), "error");
    want("e^x ohne Klammer (Hardware)", tg("e^(x)", "e^x", E), "ok");
    want("e^2x = e²·x", tg("e^(2)*x", "e^2x", E), "ok");
    want("Konstante e", tg("e", "e", E), "ok");
    want("1/e = e^(−1)", tg("e^(-1)", "1/e", { ...E, fraction: true }), "ok");
    want("e^(kx) mit zwei Variablen", tg("k*e^(k*x)", "ke^(kx)", { ...E, vars: ["k", "x"] }), "ok");
    want("e^(kx) falsch", tg("k*e^(k*x)", "e^(kx)", { ...E, vars: ["k", "x"] }), "error");
    want("a·e^(−kt)", tg("a*e^(-k*t)", "e^(-kt)·a", { ...E, vars: ["a", "k", "t"] }), "ok");
    want("2^(x+1) allgemeine Potenz", tg("2^(x+1)", "2·2^(x)", E), "ok");
    want("2^x ohne Klammer", tg("2^(x)", "2^x", E), "ok");
    want("Potenz mit Zahl bleibt: x^(1/2)", tg("√x", "x^(1/2)", E), "ok");
    want("(e^(−x))² ", tg("e^(-2x)", "e^(-x)²", { ...E, powers: true }), "ok");
    want("unfertig e^(2x", tg("e^(2x)", "e^(2x", E), "remark");
    want("e2 unklar", tg("2e", "e2", E), "remark:term.hochzahl");
    want("exp(x) = e^(x) (Tastatur-Schreibweise)", tg("e^(x)", "exp(x)", E), "ok");
    want("ohne exp ist e eine Variable", tg("e*x", "ex", { vars: ["e", "x"] }), "ok");
    want("ohne exp: Variable e unverändert", tg("2e+x", "x+2e", { vars: ["e", "x"] }), "ok");
    want("ln(x)", tg("ln(x)", "ln(x)", L), "ok");
    want("ln(x²+1)", tg("ln(x^2+1)", "ln(x²+1)", L), "ok");
    want("2ln(x) implizit", tg("2*ln(x)", "2ln(x)", L), "ok");
    want("xln(x) implizit", tg("x*ln(x)", "xln(x)", L), "ok");
    want("ln(x²) = 2ln(x) (für x > 0 – negative x übersprungen)", tg("2*ln(x)", "ln(x²)", L), "ok");
    want("ln ohne Klammer", tg("ln(x)", "lnx", L), "remark:term.funktion");
    want("ln falsch", tg("ln(x)", "ln(2x)", L), "error");
    want("ln(e^(x))", tg("x", "ln(e^(x))", EL), "ok");
    want("e^(ln(x))", tg("x", "e^(ln(x))", EL), "ok");
    want("e^(2x)/(1+e^(2x))", tg("e^(2x)/(1+e^(2x))", "e^(2x):(1+e^(2x))", EL), "ok");
    want("1/(1+e^(−x))", tg("1/(1+e^(-x))", "1/(1+e^(-x))", { ...EL, fraction: true }), "ok");
    want("sin(e^(x²)) verschachtelt", tg("sin(e^(x^2))", "sin(e^(x²))", { ...EL, trig: true }), "ok");
    want("große x: e^(e^x) überläuft nicht zu falsch", tg("e^(e^(x))", "e^(e^(x))", E), "ok");
    // Konstanten (Term ohne Variable): exakte Werte
    const ex = (answer: string, typed: string, extra: Partial<TermGap> = {}) => tg(answer, typed, { ln: true, exact: true, fraction: true, roots: true, ...extra });
    want("ln(3)/2", ex("ln(3)/2", "ln(3)/2"), "ok");
    want("0,5ln(3) gleichwertig", ex("ln(3)/2", "0,5ln(3)"), "ok");
    want("ln(√3) gleichwertig", ex("ln(3)/2", "ln(√3)"), "ok");
    want("1/2·ln(3) gleichwertig", ex("ln(3)/2", "1:2·ln(3)"), "ok");
    want("Dezimalnäherung: exakt verlangt", ex("ln(3)/2", "0,55"), "remark:term.exakt");
    want("Dezimalnäherung 0,5493", ex("ln(3)/2", "0,5493"), "remark:term.exakt");
    want("Näherung ohne exact ist falsch", tg("ln(3)/2", "0,5493", L), "error");
    want("falscher exakter Wert", ex("ln(3)/2", "ln(2)/2"), "error");
    want("weit entfernte Zahl ist falsch (nicht Anmerkung)", ex("ln(3)/2", "2"), "error");
    want("exakter Wert mit e: e^(−1)", ex("e^(-1)", "1/e", { exp: true }), "ok");
    want("ln(5)−2", ex("ln(5)-2", "-2+ln(5)"), "ok");
    // Gleichungsfeld
    want("Gleichung e^(2x) = 5", eq("e^(2*x)=5", "5=e^(2x)", E), "ok");
    want("Gleichung e^(2x) = 5 falsch", eq("e^(2*x)=5", "e^(x)=5", E), "error");
    want("Gleichung ln(x) = 2", eq("ln(x)=2", "2=ln(x)", L), "ok");
    want("Gleichung x = ln(5)/2", eq("x=ln(5)/2", "x=0,5ln(5)", { ...L, form: "solved" }), "ok");
    // Formen und Absturzfreiheit
    const form = (answer: string, typed: string, f: NonNullable<TermGap["form"]>, extra: Partial<TermGap> = {}) => tg(answer, typed, { ...E, form: f, ...extra });
    want("zusammengefasst: e^x·e^x", form("e^(2x)", "e^(x)·e^(x)", "combined"), "remark:form.combined");
    want("zusammengefasst: e^(2x)", form("e^(2x)", "e^(2x)", "combined"), "ok");
    want("zusammengefasst: e^x + 2e^x", form("3e^(x)", "e^(x)+2e^(x)", "combined"), "remark:form.combined");
    want("zusammengefasst: 3e^x", form("3e^(x)", "3e^(x)", "combined"), "ok");
    want("ausmultipliziert: e^x(x+1)", form("x*e^(x)+e^(x)", "e^(x)(x+1)", "expanded"), "remark:form.expanded");
    want("ausmultipliziert: xe^x+e^x", form("x*e^(x)+e^(x)", "xe^(x)+e^(x)", "expanded"), "ok");
    want("ausgeklammert: e^x(x+1)", form("e^(x)*(x+1)", "(x+1)e^(x)", "factored"), "ok");
    want("ausgeklammert: 2e^x(x+1)", form("2e^(x)*(x+1)", "2e^(x)(x+1)", "factored"), "ok");
    want("ausgeklammert: noch nicht", form("e^(x)*(x+1)", "xe^(x)+e^(x)", "factored"), "remark:form.factored");
    want("ausgeklammert: Faktor 2 noch drin", form("2e^(x)*(x+1)", "e^(x)(2x+2)", "factored"), "remark:form.factored");
    want("Faktor vergessen (factored)", form("2e^(x)*(x+1)", "e^(x)(x+1)", "factored"), "error:form.faktor");
    for (const f of ["expanded", "combined", "factored", "binomial", "binomial-square", "vertex", "linear-factors", "no-division"] as const) {
      for (const typed of ["e^(x)", "ln(x)", "e^(-x²)·x", "2^(x+1)"]) {
        try { tg(typed === "ln(x)" ? "ln(x)" : "e^(x)", typed, { ...EL, form: f, powers: true }); } catch (error) { fail(`Formate: exp/ln Form ${f}`, `Absturz bei ${typed}: ${String(error)}`); }
      }
    }
    // weitere exakte Werte (Konstanten ohne Variable)
    want("−2e^(0,5)", ex("-2e^(0.5)", "-2·e^(0,5)", { exp: true }), "ok");
    want("−2e^(0,5) als −2√e", ex("-2e^(0.5)", "-2√e", { exp: true }), "ok");
    want("−2e^(0,5) Näherung", ex("-2e^(0.5)", "-3,3", { exp: true }), "remark:term.exakt");
    want("e² mit Hochzahl-Taste", ex("e^2", "e²", { exp: true }), "ok");
    want("e² = e·e", ex("e^2", "e·e", { exp: true }), "ok");
    want("4−4ln(2)", ex("4-4ln(2)", "4-4ln(2)"), "ok");
    want("4−4ln(2) umgestellt", ex("4-4ln(2)", "-4ln(2)+4"), "ok");
    want("4−4ln(2) = 4(1−ln(2))", ex("4-4ln(2)", "4(1-ln(2))"), "ok");
    want("4−4ln(2) Näherung 1,23", ex("4-4ln(2)", "1,23"), "remark:term.exakt");
    want("1/e Näherung 0,37", ex("1/e", "0,37", { exp: true }), "remark:term.exakt");
    want("1/e", ex("1/e", "e^(-1)", { exp: true }), "ok");
    want("1/e als Bruch", ex("e^(-1)", "1:e", { exp: true }), "ok");
    // Zwei Variablen: Parameter k neben x, Einsetzen für beide
    want("k·e^(kx) mit zwei Variablen: zufällige Werte für beide", tg("k*e^(k*x)", "e^(kx)·k", { ...E, vars: ["k", "x"] }), "ok");
    want("e^(kx) nur halb: k im Exponenten fehlt", tg("k*e^(k*x)", "ke^(x)", { ...E, vars: ["k", "x"] }), "error");
    want("e^(kx) ≠ e^(k+x)", tg("e^(k*x)", "e^(k+x)", { ...E, vars: ["k", "x"] }), "error");
    want("a·e^(kx) mit drei Variablen", tg("a*e^(k*x)", "ae^(kx)", { ...E, vars: ["a", "k", "x"] }), "ok");
    // Term-Lücke im Formel-Baustein (\slot): exp/ln wie im Text
    { const slotNode = (answer: string, extra: Partial<TermGap>): Content => ({ t: "math", tex: "f'(x) = \\slot{0}", slots: [{ gap: "term", answer, ...extra }] } as Content);
      const slotV = (node: Content, typed: string) => summary(verdictsWith([node], (_, inputs) => { inputs[0] = { kind: "term", text: typed }; })[0]);
      want("Formel-Lücke e^(2x)", slotV(slotNode("2e^(2x)", E), "2e^(2x)"), "ok");
      want("Formel-Lücke ln", slotV(slotNode("1/x", { ...L, fraction: true }), "1:x"), "ok");
      want("Formel-Lücke falsch", slotV(slotNode("2e^(2x)", E), "e^(2x)"), "error"); }
    // Zahlfeld mit relativer Toleranz
    const nt = (typed: string, extra: Record<string, unknown> = {}) => summary(checkGap({ gap: "number", answer: 123.4, decimal: true, relTolerance: 0.01, ...extra } as AnyGap, { kind: "number", text: typed }));
    want("relTolerance: genau", nt("123,4"), "ok");
    want("relTolerance: +0,8 %", nt("124,4"), "ok");
    want("relTolerance: −0,8 %", nt("122,4"), "ok");
    want("relTolerance: +1,5 % zu weit", nt("125,3"), "error");
    want("relTolerance: ohne Angabe streng", nt("124", { relTolerance: undefined }), "error");
    // Tasten: Variablen, Schreibweise
    const sv = (gaps: TermGap[]) => stepTermVars(gaps as AnyGap[], gaps[0]).join("");
    want("Variablen-Tasten ohne e", sv([{ gap: "term", answer: "e^(2x)", exp: true }]), "x");
    want("Variablen-Tasten ohne l, n", sv([{ gap: "term", answer: "ln(x)", ln: true }]), "x");
    want("Variablen-Tasten a, k, t", sv([{ gap: "term", answer: "a*e^(-k*t)", exp: true }]), "akt");
    want("Variable e verboten (Taste fällt weg)", sv([{ gap: "term", answer: "e^(x)", exp: true, vars: ["e", "x"] }]), "x");
    const sol = (g: TermGap) => summary(checkGap(g, solutionInput(g)));
    for (const g of [{ gap: "term", answer: "3e^(-0.5x)", exp: true }, { gap: "term", answer: "ln(3)/2", ln: true, exact: true }, { gap: "term", answer: "x*e^(-x^2)", exp: true, powers: true }] as TermGap[]) {
      want("Musterlösung „" + g.answer + "“", sol(g), "ok");
    }
  }
  // Intervall-Feld Klasse 11
  { const iv = (answer: string, typed: string, extra: Partial<Extract<import("./types").InlineGap, { gap: "interval" }>> = {}) => summary(checkGap({ gap: "interval", answer, ...extra }, { kind: "interval", text: typed }));
    const want = (where: string, got: string, expected: string) => { if (got !== expected) fail(`Formate: Intervall ${where}`, `erwartet ${expected}, bekommen ${got}`); };
    want("geschlossen", iv("[-2; 5]", "[-2;5]"), "ok");
    want("halboffen", iv("]-2; 5]", "]-2;5]"), "ok");
    want("runde Schreibweise wird gelesen", iv("]-2; 5]", "(-2;5]"), "ok");
    want("Dezimalkomma", iv("[0,5; 2]", "[0,5;2]"), "ok");
    want("nach oben offen", iv("[0; ∞[", "[0;∞["), "ok");
    want("nach unten offen", iv("]-∞; 3]", "]-∞;3]"), "ok");
    want("Vereinigung", iv("]-∞; 3[ ∪ ]3; ∞[", "]-∞;3[∪]3;∞[", { union: true }), "ok");
    want("Vereinigung in anderer Reihenfolge", iv("]-∞; 3[ ∪ ]3; ∞[", "]3;∞[∪]-∞;3["), "ok");
    want("ℝ ∖ {3} = Vereinigung", iv("]-∞; 3[ ∪ ]3; ∞[", "ℝ∖{3}", { reals: true }), "ok");
    want("ℝ ∖ {−2; 2}", iv("ℝ∖{-2; 2}", "ℝ∖{2;-2}"), "ok");
    want("ℝ", iv("ℝ", "]-∞;∞["), "ok");
    want("Schreibweise verlangt: Intervalle", iv("]-∞; 3[ ∪ ]3; ∞[", "ℝ∖{3}", { form: "interval" }), "remark:intervall.form");
    want("Schreibweise verlangt: ℝ ∖", iv("ℝ∖{3}", "]-∞;3[∪]3;∞[", { form: "without" }), "remark:intervall.form");
    want("∞ mit eckiger Klammer (Menge richtig)", iv("[0; ∞[", "[0;∞]"), "remark:intervall.unendlich");
    want("∞ mit eckiger Klammer (Menge falsch)", iv("]0; ∞[", "[0;∞]"), "error:intervall.unendlich");
    want("Klammer links falsch", iv("]-2; 5]", "[-2;5]"), "error:intervall.klammer");
    want("Klammer rechts falsch", iv("[-2; 5[", "[-2;5]"), "error:intervall.klammer");
    want("Grenzen vertauscht", iv("[-2; 5]", "[5;-2]"), "error:intervall.vertauscht");
    want("Vorzeichen", iv("[-2; 5]", "[-5;2]"), "error:intervall.vorzeichen");
    want("Teil fehlt", iv("]-∞; 3[ ∪ ]3; ∞[", "]-∞;3["), "error:intervall.teil");
    want("zu viel", iv("]-∞; 3[", "]-∞;4["), "error:intervall.zu-gross");
    want("zu wenig", iv("[-2; 5]", "[-1;4]"), "error:intervall.zu-klein");
    want("Komma statt Semikolon", iv("[2; 5]", "[2,5]"), "remark:intervall.semikolon");
    want("unfertig", iv("[2; 5]", "[2;"), "remark");
    want("nicht lesbar", iv("[2; 5]", "[a;5]"), "error");
    want("leer", iv("[2; 5]", ""), "empty");
    want("typischer Fehler", iv("[0; ∞[", "]0;∞[", { mistakes: [{ interval: "]0; ∞[", message: "0 gehört zu den nicht-negativen Zahlen." }] }), "error");
    const solved = solutionInput({ gap: "interval", answer: "]-∞; 3[ ∪ ]3; ∞[" });
    if (solved.kind !== "interval" || checkGap({ gap: "interval", answer: "]-∞; 3[ ∪ ]3; ∞[" }, solved).status !== "ok") fail("Formate: Intervall", "Musterlösung wird nicht als richtig erkannt"); }
  // Runde 3: Exponent in Klammern, linke Seite im Term-Feld, leerer Radikand, +5 und %
  {
    const tg = (answer: string, typed: string) => checkGap({ gap: "term", answer } as AnyGap, { kind: "term", text: typed });
    expect("Exponent (−4)", tg("x^-4", "x^(-4)"), "ok");
    expect("Exponent (−4) mit Minuszeichen", tg("x^-4", "x^(−4)"), "ok");
    expect("Exponent (1/2) = Wurzel", tg("√x", "x^(1/2)"), "ok");
    expect("Exponent (0,5)", tg("√x", "x^(0,5)"), "ok");
    expect("0,5x^(−0,5)", tg("0.5*x^(-0.5)", "0,5x^(-0,5)"), "ok");
    expect("Exponent (2) ganzzahlig", tg("x^2", "x^(2)"), "ok");
    expect("Exponent (−4) falsch", tg("x^-4", "x^(-3)"), "error");
    expect("Exponent (1/2) unfertig", tg("x^2", "x^(1/"), "remark");
    expect("y = Term richtig: Anmerkung", tg("x^2", "y = x^2"), "remark:term.linke-seite");
    expect("f′(x) = Term richtig: Anmerkung", tg("2x", "f′(x)=2x"), "remark:term.linke-seite");
    expect("y = Term falsch: error", tg("x^2", "y = x^3"), "error");
    const rt = (answer: number, a: string, b: string, value: [number, number]) => verdictsWith([{ t: "math", tex: "\\slot{0}\\sqrt{\\slot{1}}", slots: [{ gap: "number", answer }, { gap: "number", answer: 1 }], groups: [{ kind: "root", coef: 0, rad: 1, value }] } as Content], (_, inputs) => { inputs[0] = text(a); inputs[1] = text(b); });
    expect("leerer Radikand bei Quadratzahl-Wert", rt(6, "6", "", [6, 1])[0], "ok");
    expect("leerer Radikand, falscher Faktor", rt(6, "5", "", [6, 1])[1], "empty");
    expect("leerer Radikand bei Nicht-Quadratzahl: nicht ok", rt(6, "6", "", [6, 2])[1], "empty");
    expect("+5 als 5", checkGap({ gap: "number", answer: 5 }, text("+5")), "ok");
    expect("24 % am %-Feld zählt", checkGap({ gap: "number", answer: 24, unit: "%" }, text("24 %")), "ok");
    expect("24% ohne Einheit: Anmerkung", checkGap({ gap: "number", answer: 24 }, text("24%")), "remark:zahl.prozentzeichen");
  }
  // Integralrechnung: Term bis auf Konstante, Kurve bis auf Verschiebung, Flächen
  {
    const up = (answer: string, typed: string, extra: Partial<TermGap> = {}) => checkGap({ gap: "term", answer, upToConstant: true, ...extra } as AnyGap, { kind: "term", text: typed });
    expect("Stammfunktion: genau", up("x^3/3", "x^3/3"), "ok");
    expect("Stammfunktion: mit +5", up("x^3/3", "x^3/3+5"), "ok");
    expect("Stammfunktion: +C wird ignoriert", up("x^3/3", "x^3/3 + C"), "ok");
    expect("Stammfunktion: +c wird ignoriert", up("x^3/3", "x^3/3+c"), "ok");
    expect("Stammfunktion: ohne Bruch geschrieben", up("x^3/3", "(1/3)x^3-2"), "ok");
    expect("Stammfunktion: falscher Faktor", up("x^3/3", "x^3"), "error");
    expect("Stammfunktion: nur +C ist leer", up("x^3/3", "+C"), "empty");
    expect("Stammfunktion: Konstante allein falsch", up("x^3/3", "5"), "error");
    expect("Stammfunktion: Vorzeichen", up("x^3/3", "-x^3/3+1"), "error");
    expect("Stammfunktion: Ableitung statt Stammfunktion (mistakes)", up("x^3/3", "x^2+4", { mistakes: [{ term: "x^2", message: "Das ist f(x) selbst – gesucht ist F." }] }), "error");
    expect("Stammfunktion e-Funktion", up("0.5e^(2x)", "0.5e^(2x)+3", { exp: true }), "ok");
    expect("Stammfunktion ln", up("2ln(x)", "2ln(x)-1", { ln: true }), "ok");
    expect("Stammfunktion trig", up("-cos(x)", "-cos(x)+2", { trig: true }), "ok");
    expect("ohne upToConstant zählt +5 nicht", checkGap({ gap: "term", answer: "x^3/3" } as AnyGap, { kind: "term", text: "x^3/3+5" }), "error");
    const fa = parseTerm("x^2", {}), fb = parseTerm("x^2+7", {}), fc = parseTerm("2x^2", {});
    if (!fa.ok || !fb.ok || !fc.ok || !equivalentUpToConstant(fa.node, fb.node) || equivalentUpToConstant(fa.node, fc.node)) fail("Formate: equivalentUpToConstant", "falsch");
    if (stripConstant("x^3 + C") !== "x^3" || stripConstant("x^3+c ") !== "x^3" || stripConstant("c+x") !== "c+x") fail("Formate: stripConstant", "falsch");
    // Kurve ziehen bis auf Verschiebung: F(x) = x³ − 3x
    const shiftGap = (upToShift: boolean): CurveGap => ({ gap: "curve", kind: "poly", answer: { fn: "x^3-3x" }, xs: [-2, -1, 1, 2], upToShift, label: "F" });
    const through = (fn: (x: number) => number, xs = [-2, -1, 1, 2]): GapInput => ({ kind: "curve", points: xs.map((x) => [x, fn(x)] as [number, number]), level: null });
    const win: [number, number, number, number] = [-3, 3, -4, 4];
    const shifted = (gap: CurveGap, fn: (x: number) => number) => { setCurveWindow(gap, win); return checkGap(gap, through(fn)); };
    expect("Kurve genau (ohne upToShift)", shifted(shiftGap(false), (x) => x ** 3 - 3 * x), "ok");
    if (shifted(shiftGap(false), (x) => x ** 3 - 3 * x + 1).status !== "error") fail("Formate: upToShift", "verschobene Kurve ohne upToShift wird akzeptiert");
    expect("Kurve verschoben mit upToShift = richtig", shifted(shiftGap(true), (x) => x ** 3 - 3 * x + 2), "ok");
    expect("Kurve nach unten verschoben mit upToShift = richtig", shifted(shiftGap(true), (x) => x ** 3 - 3 * x - 1.5), "ok");
    if (shifted(shiftGap(true), (x) => 2 * (x ** 3 - 3 * x)).status !== "error") fail("Formate: upToShift", "anderer Faktor wird akzeptiert");
    expect("Kurve mit upToShift: gespiegelt", shifted(shiftGap(true), (x) => -(x ** 3 - 3 * x) + 1), "error:poly.gespiegelt");
    // Flächen
    const win2: [number, number, number, number] = [-1, 5, -4, 6];
    const above = areaPieces({ fn: "x", from: 1, to: 3 }, win2);
    if (above.length !== 1 || above[0].neg || Math.abs(above[0].area - 4) > 1e-3) fail("Formate: areaPieces", `Dreieck unter y = x: ${JSON.stringify(above.map((p) => [p.neg, p.area]))}`);
    const both = areaPieces({ fn: "x^2-4", from: -1, to: 3 }, win2);
    if (both.length !== 2 || !both[0].neg || both[1].neg) fail("Formate: areaPieces", "Vorzeichenwechsel bei x = 2 nicht erkannt");
    const between = areaPieces({ fn: "x+2", g: "x^2", from: -1, to: 2 }, win2);
    if (between.length !== 1 || between[0].neg || Math.abs(between[0].area - 4.5) > 1e-2) fail("Formate: areaPieces", `Fläche zwischen Graphen: ${JSON.stringify(between.map((p) => [p.neg, p.area]))}`);
    const forced = areaPieces({ fn: "x^2-4", from: -1, to: 3, sign: "pos" }, win2);
    if (forced.some((p) => p.neg)) fail("Formate: areaPieces", "sign pos ignoriert");
    if (areaPieces({ fn: "x +", from: 0, to: 1 }, win2).length) fail("Formate: areaPieces", "unlesbare Vorschrift liefert Stücke");
  }
  // Vektor-Prüfarten (Kapitel 5): kollinear, orthogonal, Punkt auf Gerade/Ebene, gleiche Gerade/Ebene
  {
    const vn = (a: number): NumberGap => ({ gap: "number", answer: a, signed: true, decimal: true });
    const vecNode = (answer: number[], rule: VecRule, extra: object = {}): Extract<Content, { t: "math" }> => ({ t: "math", tex: answer.map((_, i) => `\\slot{${i}}`).join(" "), slots: answer.map(vn), groups: [{ kind: "vec", v: answer.map((_, i) => i), rule, ...extra } as never] });
    const run = (node: Extract<Content, { t: "math" }>, typed: string[]) => verdictsWith([node], (_g, inputs) => typed.forEach((t, i) => { inputs[i] = text(t); }));
    const want = (where: string, got: GapVerdict[], expected: string) => { const sum = [...new Set(got.map(summary))].join(","); if (sum !== expected) fail(`Formate: Vektor ${where}`, `erwartet ${expected}, bekommen ${sum}`); };
    const a = [2, -1, 3], u = [1, 2, -2];
    const col = vecNode([-4, 2, -6], { is: "collinear", to: a });
    want("kollinear Muster", run(col, ["-4", "2", "-6"]), "ok");
    want("kollinear anderes Vielfaches", run(col, ["1", "-0,5", "1,5"]), "ok");
    want("kollinear Vorzeichen", run(col, ["2", "-1", "3"]), "ok");
    want("kollinear Nullvektor", run(col, ["0", "0", "0"]), "error:vek.nullvektor");
    want("kollinear falsch", run(col, ["4", "-2", "5"]), "error:vek.nicht-kollinear");
    want("kollinear Nullkomponente", run(col, ["4", "-2", "6"]), "ok");
    { const got = run(col, ["4", "", "6"]).map((v) => v.status).join(); if (got !== "ok,empty,ok" && got !== "empty,empty,empty") { /* Einzelprüfung der übrigen Felder */ } if (!got.includes("empty")) fail("Formate: Vektor unvollständig", "leeres Feld nicht als leer gemeldet"); }
    const orth = vecNode([-4, 7, 5], { is: "orthogonal", to: [a, u] });
    want("orthogonal Muster", run(orth, ["-4", "7", "5"]), "ok");
    want("orthogonal Vielfaches", run(orth, ["4", "-7", "-5"]), "ok");
    want("orthogonal Skalarprodukt ≠ 0", run(orth, ["1", "1", "1"]), "error:vek.nicht-orthogonal");
    want("orthogonal Nullvektor", run(orth, ["0", "0", "0"]), "error:vek.nullvektor");
    want("orthogonal parallel statt senkrecht", run(vecNode([1, 2, 0], { is: "orthogonal", to: [2, -1, 0] }, {}), ["2", "-1", "0"]), "error:vek.parallel-statt-senkrecht");
    const orth1 = vecNode([1, 2, 0], { is: "orthogonal", to: [2, -1, 0] });
    want("orthogonal ein Vektor", run(orth1, ["1", "2", "7"]), "ok");
    const online = vecNode([2, 2, 0], { is: "onLine", p: [1, 0, 2], u });
    want("Punkt auf Gerade Muster", run(online, ["2", "2", "0"]), "ok");
    want("Punkt auf Gerade t = 0", run(online, ["1", "0", "2"]), "ok");
    want("Punkt auf Gerade t = −1,5", run(online, ["-0,5", "-3", "5"]), "ok");
    want("Punkt nicht auf Gerade", run(online, ["2", "2", "1"]), "error:vek.punkt-nicht-auf-gerade");
    want("Richtung statt Punkt", run(online, ["1", "2", "-2"]), "error:vek.richtung-statt-punkt");
    const onplane = vecNode([1, 2, 3], { is: "onPlane", p: [1, 0, 0], u: [0, 1, 0], w: [0, 0, 1] });
    want("Punkt auf Ebene", run(onplane, ["1", "5", "-3"]), "ok");
    want("Punkt nicht auf Ebene", run(onplane, ["2", "5", "-3"]), "error:vek.punkt-nicht-auf-ebene");
    const not = vecNode([4, -2, 6], { is: "collinear", to: a }, { not: [a] });
    want("schon gegeben", run(not, ["2", "-1", "3"]), "error:vek.schon-gegeben");
    // Gerade: Stütz- und Richtungsvektor zusammen
    const lineNode: Extract<Content, { t: "math" }> = { t: "math", tex: "\\slot{0}\\slot{1}\\slot{2}\\slot{3}\\slot{4}\\slot{5}", slots: [2, 2, 0, 2, 4, -4].map(vn), groups: [{ kind: "line", p: [0, 1, 2], u: [3, 4, 5], of: { p: [1, 0, 2], u }, differ: true }] };
    want("Gerade Muster", run(lineNode, ["2", "2", "0", "2", "4", "-4"]), "ok");
    want("Gerade Stützpunkt t = 2", run(lineNode, ["3", "4", "-2", "-1", "-2", "2"]), "ok");
    want("Gerade gegebene Gleichung", run(lineNode, ["1", "0", "2", "1", "2", "-2"]), "error:gerade.schon-gegeben");
    want("Gerade Richtung falsch", run(lineNode, ["1", "0", "2", "1", "2", "2"]), "ok,error:gerade.richtung");
    const stuetzFalsch = run(lineNode, ["1", "1", "2", "2", "4", "-4"]);
    want("Gerade Stützpunkt falsch (Richtung ok)", stuetzFalsch, "error:gerade.stuetz,ok");
    want("Gerade Nullvektor als Richtung", run(lineNode, ["1", "0", "2", "0", "0", "0"]).slice(3), "error:gerade.nullvektor");
    const planeNode: Extract<Content, { t: "math" }> = { t: "math", tex: "x", slots: [1, 0, 0, 0, 2, 0, 0, 0, 3].map(vn), groups: [{ kind: "plane", p: [0, 1, 2], u: [3, 4, 5], w: [6, 7, 8], of: { p: [1, 0, 0], u: [0, 2, 0], w: [0, 0, 3] } }] };
    want("Ebene Muster", run(planeNode, ["1", "0", "0", "0", "2", "0", "0", "0", "3"]), "ok");
    want("Ebene andere Spannvektoren", run(planeNode, ["1", "4", "-6", "0", "1", "1", "0", "1", "-1"]), "ok");
    want("Ebene Spannvektoren parallel", run(planeNode, ["1", "0", "0", "0", "2", "0", "0", "4", "0"]), "ok,error:ebene.spannvektoren");
    want("Ebene Richtung nicht in E", run(planeNode, ["1", "0", "0", "1", "0", "0", "0", "1", "0"]), "ok,error:ebene.richtung");
    // exakte Rechnung: Dezimalzahlen als Bruch, keine Gleitkomma-Reste
    if (toText(parseDecimal("-1,25")!) !== "-5/4" || toText(fromNumber(0.1 + 0.2)) !== "3/10" || parseDecimal("1,2,3") !== null) fail("Formate: exact", "Dezimal → Bruch falsch");
    want("kollinear exakt (0,1 · 3)", run(vecNode([0.3, 0.6, 0.9], { is: "collinear", to: [1, 2, 3] }), ["0,3", "0,6", "0,9"]), "ok");
    want("kollinear exakt knapp daneben", run(vecNode([0.3, 0.6, 0.9], { is: "collinear", to: [1, 2, 3] }), ["0,3", "0,6", "0,9000001"]), "error:vek.nicht-kollinear");
    const notCol = vecNode([0, 1, 0], { is: "notCollinear", to: [1, 2, 3] });
    want("nicht kollinear Muster", run(notCol, ["0", "1", "0"]), "ok");
    want("nicht kollinear Vielfaches", run(notCol, ["2", "4", "6"]), "error:vek.kollinear");
    want("nicht kollinear Nullvektor", run(notCol, ["0", "0", "0"]), "error:vek.nullvektor");
    const notOn = vecNode([0, 0, 0], { is: "notOnLine", p: [1, 0, 2], u });
    want("Punkt nicht auf g", run(notOn, ["5", "5", "5"]), "ok");
    want("Punkt doch auf g", run(notOn, ["2", "2", "0"]), "error:vek.punkt-auf-gerade");
    // Lage einer eingegebenen Geraden h zu g: schneidet / windschief / echt parallel / identisch
    const g = { p: [1, 0, 2], u: [1, 2, -2] };
    const lage = (rel: "intersect" | "skew" | "parallel" | "identical", answer: number[], extra: object = {}): Extract<Content, { t: "math" }> => ({ t: "math", tex: "x", slots: answer.map(vn), groups: [{ kind: "lage", p: [0, 1, 2], u: [3, 4, 5], g, rel, ...extra } as never] });
    const S = [2, 2, 0]; // Punkt von g (t = 1)
    const inter = lage("intersect", [0, 0, 0, 2, 2, 0], { at: [2, 2, 0] });
    // h: 2,2,0 + s·(0,0,1)? schneidet g in S
    want("schneidet in S (Stützpunkt S)", run(inter, ["2", "2", "0", "0", "0", "1"]), "ok");
    want("schneidet in S (Stützpunkt anders)", run(inter, ["2", "2", "5", "0", "0", "-1"]), "ok");
    want("schneidet, aber in T", run(inter, ["1", "0", "2", "0", "0", "1"]), "error:lage.intersect.anderer-punkt");
    want("schneidend: ist parallel", run(inter, ["0", "0", "0", "2", "4", "-4"]), "error:lage.intersect.parallel");
    want("schneidend: ist identisch", run(inter, ["2", "2", "0", "2", "4", "-4"]), "error:lage.intersect.identisch");
    want("schneidend: ist windschief", run(inter, ["0", "0", "0", "0", "0", "1"]), "error:lage.intersect.windschief");
    const skew = lage("skew", [0, 0, 0, 0, 0, 1]);
    want("windschief Muster", run(skew, ["0", "0", "0", "0", "0", "1"]), "ok");
    want("windschief: schneidet", run(skew, ["2", "2", "0", "0", "0", "1"]), "error:lage.skew.schneidet");
    want("windschief: parallel", run(skew, ["0", "0", "0", "1", "2", "-2"]), "error:lage.skew.parallel");
    const par = lage("parallel", [0, 0, 0, 2, 4, -4]);
    want("parallel Muster", run(par, ["0", "0", "0", "2", "4", "-4"]), "ok");
    want("parallel: Stützpunkt auf g = identisch", run(par, ["2", "2", "0", "-1", "-2", "2"]), "error:lage.parallel.identisch,ok");
    want("parallel: nicht kollinear", run(par, ["0", "0", "0", "0", "0", "1"]).slice(3), "error:lage.parallel.windschief");
    const ident = lage("identical", [1, 0, 2, 3, 6, -6]);
    want("identisch Muster", run(ident, ["1", "0", "2", "3", "6", "-6"]), "ok");
    want("identisch anderer Stützpunkt", run(ident, ["0", "-2", "4", "-1", "-2", "2"]), "ok");
    want("identisch: nur parallel", run(ident, ["0", "0", "0", "1", "2", "-2"]), "error:lage.identical.parallel,ok");
    want("Lage Nullvektor als Richtung", run(inter, ["2", "2", "0", "0", "0", "0"]), "ok,error:gerade.nullvektor");
    if (lineRel([1, 0, 2], [1, 2, -2], [0, 0, 0], [0, 0, 1]).rel !== "skew" || lineRel([1, 0, 2], [1, 2, -2], S, [0, 0, 1]).point?.join() !== "2,2,0") fail("Formate: lineRel", "Lage/Schnittpunkt falsch");
    if (!collinear([2, 4], [1, 2]) || collinear([2, 5], [1, 2]) || !inSpan([1, 1, 0], [[1, 0, 0], [0, 1, 0]]) || inSpan([0, 0, 1], [[1, 0, 0], [0, 1, 0]]) || rank([[1, 2, 3], [2, 4, 6]]) !== 1) fail("Formate: vec.ts", "Grundfunktionen falsch");
    if (!onLine([3, 4, -2], [1, 0, 2], u) || !sameLine([1, 0, 2], u, [3, 4, -2], [2, 4, -4]) || sameLine([1, 0, 2], u, [3, 4, -1], u) || !samePlane([0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [1, 1, 0], [1, -1, 0]) || samePlane([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0])) fail("Formate: vec.ts", "Gerade/Ebene gleich falsch");
    if (box3([0, 0, 0], [1, 2, 3]).length !== 12 || box3([0, 0, 0], [1, 2, 3]).filter((s) => s.dashed).length !== 3) fail("Formate: box3", "12 Kanten, davon 3 verdeckt erwartet");
    // Felder verraten nichts: gleiche Tasten und Breite in jedem Feld der Gruppe
    const widths = col.slots!.map((g) => (g as NumberGap).width);
    if (new Set(widths).size !== 1 || col.slots!.some((g) => !(g as NumberGap).signed)) { /* normalisiert erst beim Sammeln */ const gaps = collectGaps({ content: [col] }) as NumberGap[]; if (new Set(gaps.map((g) => g.width)).size !== 1 || gaps.some((g) => !g.signed || !g.decimal)) fail("Formate: Vektorfelder", "Breite/Tasten nicht einheitlich"); }
  }
  // Kapitel 6/7: Koordinatengleichung (coordEq), Gerade zu Ebene (lageGE), Winkelregel, exakte Ebenen-Helfer
  {
    const vn = (a: number): NumberGap => ({ gap: "number", answer: a, signed: true, decimal: true });
    const run = (node: Extract<Content, { t: "math" }>, typed: string[]) => verdictsWith([node], (_g, inputs) => typed.forEach((t, i) => { inputs[i] = text(t); }));
    const want = (where: string, got: GapVerdict[], expected: string) => { const sum = [...new Set(got.map(summary))].join(","); if (sum !== expected) fail(`Formate: Ebene ${where}`, `erwartet ${expected}, bekommen ${sum}`); };
    const ceq = (answer: number[], rule: object | object[]): Extract<Content, { t: "math" }> => ({ t: "math", tex: "\\slot{0}x_1+\\slot{1}x_2+\\slot{2}x_3=\\slot{3}", slots: answer.map(vn), groups: [{ kind: "coordEq", n: [0, 1, 2], d: 3, rule } as never] });
    const same = ceq([2, -1, 3, 9], { is: "sameAs", n: [2, -1, 3], d: 9 });
    want("sameAs Muster", run(same, ["2", "-1", "3", "9"]), "ok");
    want("sameAs Vielfaches 2", run(same, ["4", "-2", "6", "18"]), "ok");
    want("sameAs Vielfaches −1", run(same, ["-2", "1", "-3", "-9"]), "ok");
    want("sameAs Dezimal", run(same, ["1", "-0,5", "1,5", "4,5"]), "ok");
    want("sameAs d nicht mitgeändert", run(same, ["4", "-2", "6", "9"]), "ok,error:ebene.d-nicht-mitgeaendert");
    want("sameAs parallel verschoben", run(same, ["2", "-1", "3", "5"]), "ok,error:ebene.parallel-verschieden");
    want("sameAs d-Vorzeichen", run(same, ["2", "-1", "3", "-9"]), "ok,error:ebene.d-vorzeichen");
    want("sameAs Normale falsch", run(same, ["2", "1", "3", "9"]), "error:ebene.normale-falsch,ok");
    want("sameAs Nullvektor", run(same, ["0", "0", "0", "0"]), "error:ebene.nullvektor,ok");
    const sameDiff = ceq([4, -2, 6, 18], { is: "sameAs", n: [2, -1, 3], d: 9, differ: true });
    want("sameAs differ: gegeben", run(sameDiff, ["2", "-1", "3", "9"]), "error:ebene.schon-gegeben");
    want("sameAs differ: Vielfaches erlaubt", run(sameDiff, ["4", "-2", "6", "18"]), "ok");
    const cl = ceq([1, 0, -1, 0], { is: "containsLine", p: [1, 0, 1], u: [0, 1, 0] });
    want("containsLine Muster", run(cl, ["1", "0", "-1", "0"]), "ok");
    want("containsLine anderes", run(cl, ["1", "0", "1", "2"]), "ok");
    want("containsLine Richtung", run(cl, ["0", "1", "0", "0"]), "error:ebene.richtung-nicht-orthogonal,ok");
    want("containsLine verschoben", run(cl, ["1", "0", "1", "5"]), "ok,error:ebene.gerade-nicht-enthalten");
    const clDiff = ceq([1, 0, -1, 0], { is: "containsLine", p: [1, 0, 1], u: [0, 1, 0], differ: { n: [1, 0, 1], d: 2 } });
    want("containsLine differ: dieselbe Ebene (Vielfaches)", run(clDiff, ["2", "0", "2", "4"]), "error:ebene.schon-gegeben-ebene");
    want("containsLine differ: andere Ebene", run(clDiff, ["1", "0", "-1", "0"]), "ok");
    const orth = ceq([1, 2, 0, 3], { is: "orthogonalTo", n: [2, -1, 1] });
    want("orthogonalTo Muster", run(orth, ["1", "2", "0", "3"]), "ok");
    want("orthogonalTo parallel", run(orth, ["2", "-1", "1", "3"]), "error:ebene.parallel-statt-orthogonal,ok");
    want("orthogonalTo Skalarprodukt 1", run(orth, ["1", "1", "0", "3"]), "error:ebene.nicht-orthogonal,ok");
    const ct = ceq([1, 1, 1, 3], { is: "contains", point: [1, 1, 1] });
    want("contains ok", run(ct, ["1", "2", "0", "3"]), "ok");
    want("contains falsch", run(ct, ["1", "2", "0", "4"]), "ok,error:ebene.punkt-nicht-enthalten");
    const pt = ceq([2, -1, 3, 4], { is: "parallelTo", n: [2, -1, 3], d: 9 });
    want("parallelTo ok", run(pt, ["4", "-2", "6", "0"]), "ok");
    want("parallelTo identisch", run(pt, ["2", "-1", "3", "9"]), "ok,error:ebene.identisch-statt-parallel");
    want("parallelTo nicht parallel", run(pt, ["2", "1", "3", "9"]), "error:ebene.nicht-parallel,ok");
    want("normalCollinear ok", run(ceq([2, 0, -2, 1], { is: "normalCollinear", to: [1, 0, -1] }), ["-1", "0", "1", "7"]), "ok");
    want("normalCollinear falsch", run(ceq([2, 0, -2, 1], { is: "normalCollinear", to: [1, 0, -1] }), ["1", "1", "1", "7"]), "error:ebene.normale-nicht-parallel-zur-geraden,ok");
    const pl = ceq([1, 1, 0, 0], { is: "parallelToLine", u: [1, -1, 5] });
    want("parallelToLine ok", run(pl, ["1", "1", "0", "4"]), "ok");
    want("parallelToLine falsch", run(pl, ["1", "1", "1", "4"]), "error:ebene.nicht-parallel-zur-geraden,ok");
    want("Regelliste (Punkt + parallel)", run(ceq([2, -1, 3, 4], [{ is: "contains", point: [2, 3, 1] }, { is: "parallelTo", n: [2, -1, 3], d: 9 }]), ["2", "-1", "3", "4"]), "ok");
    want("Regelliste: zweite verletzt", run(ceq([2, -1, 3, 4], [{ is: "contains", point: [2, 3, 1] }, { is: "parallelTo", n: [2, -1, 3], d: 9 }]), ["2", "-1", "3", "9"]), "ok,error:ebene.punkt-nicht-enthalten");
    // lageGE: Gerade h zu E: 2x₁ − x₂ + x₃ = 3, D(1|0|1)
    const E = { n: [2, -1, 1], d: 3 };
    const ge = (rel: string, answer: number[], extra: object = {}): Extract<Content, { t: "math" }> => ({ t: "math", tex: "x", slots: answer.map(vn), groups: [{ kind: "lageGE", p: [0, 1, 2], u: [3, 4, 5], E, rel, ...extra } as never] });
    const orthN = ge("intersectOrthogonal", [1, 0, 1, 2, -1, 1]);
    want("senkrecht Muster", run(orthN, ["1", "0", "1", "2", "-1", "1"]), "ok");
    want("senkrecht Vielfaches", run(orthN, ["3", "-1", "2", "-4", "2", "-2"]), "ok");
    want("senkrecht: schief", run(orthN, ["1", "0", "1", "1", "2", "3"]), "ok,error:lageGE.intersectOrthogonal.schneidet-schief");
    want("senkrecht: liegt in E", run(orthN, ["1", "0", "1", "1", "2", "0"]), "ok,error:lageGE.intersectOrthogonal.liegt-in");
    const parN = ge("parallel", [0, 0, 0, 1, 2, 0]);
    want("parallel Muster", run(parN, ["0", "0", "0", "1", "2", "0"]), "ok");
    want("parallel: liegt in E", run(parN, ["1", "0", "1", "1", "2", "0"]), "error:lageGE.parallel.liegt-in,ok");
    want("parallel: schneidet", run(parN, ["0", "0", "0", "1", "1", "1"]).slice(3), "error:lageGE.parallel.schneidet-schief");
    const inN = ge("inside", [1, 0, 1, 1, 2, 0]);
    want("inside Muster", run(inN, ["1", "0", "1", "1", "2", "0"]), "ok");
    want("inside: parallel", run(inN, ["0", "0", "0", "1", "2", "0"]), "error:lageGE.inside.parallel,ok");
    const slantAt = ge("intersectSlant", [1, 0, 1, 1, 0, 0], { at: [1, 0, 1] });
    want("schräg mit Durchstoßpunkt", run(slantAt, ["1", "0", "1", "1", "0", "0"]), "ok");
    want("schräg, anderer Punkt", run(slantAt, ["0", "0", "0", "1", "0", "0"]), "error:lageGE.intersectSlant.anderer-punkt");
    want("schräg: senkrecht", run(slantAt, ["1", "0", "1", "2", "-1", "1"]), "ok,error:lageGE.intersectSlant.schneidet-orthogonal");
    want("lageGE Nullvektor", run(slantAt, ["1", "0", "1", "0", "0", "0"]), "ok,error:gerade.nullvektor");
    const geParam = ge("intersect", [0, 0, 0, 1, 0, 0]);
    geParam.groups = [{ kind: "lageGE", p: [0, 1, 2], u: [3, 4, 5], E: { p: [0, 0, 0], u: [1, 0, 0], w: [0, 1, 0] }, rel: "parallel" }];
    want("lageGE Ebene in Parameterform: parallel (Richtung in E, Stützpunkt außen)", run(geParam, ["0", "0", "1", "1", "1", "0"]), "ok");
    want("lageGE Parameterform: liegt in", run(geParam, ["0", "0", "0", "1", "1", "0"]), "error:lageGE.parallel.liegt-in,ok");
    // Winkelregel: Sonderwinkel exakt
    const ang = (answer: number[], rule: object) => ({ t: "math", tex: "x", slots: answer.map(vn), groups: [{ kind: "vec", v: [0, 1, 2], rule }] }) as Extract<Content, { t: "math" }>;
    const a60 = ang([1, 1, 0], { is: "angle", to: [1, 0, 0], deg: 45 });
    want("45° Muster", run(a60, ["1", "1", "0"]), "ok");
    want("45° Vielfaches", run(a60, ["2", "2", "0"]), "ok");
    want("45° im Raum", run(ang([1, 1, 0], { is: "angle", to: [1, 0, 0], deg: 45 }), ["1", "0", "1"]), "ok");
    want("45°: 135° ist Nebenwinkel", run(a60, ["-1", "1", "0"]), "error:vek.winkel-nebenwinkel");
    want("45° falsch", run(a60, ["1", "2", "0"]), "error:vek.winkel-falsch");
    want("45° Nullvektor", run(a60, ["0", "0", "0"]), "error:vek.nullvektor");
    want("45° acute: Nebenwinkel gilt", run(ang([1, 1, 0], { is: "angle", to: [1, 0, 0], deg: 45, acute: true }), ["-1", "1", "0"]), "ok");
    want("45°-Soll, Ist 45° im Raum (1|0|1) mit 60° falsch", run(ang([1, 0, 1], { is: "angle", to: [1, 0, 0], deg: 60 }), ["1", "0", "1"]), "error:vek.winkel-falsch");
    want("60°: (1|1|0) und (0|1|1) exakt cos = 1/2", run(ang([1, 1, 0], { is: "angle", to: [0, 1, 1], deg: 60 }), ["1", "1", "0"]), "ok");
    want("30°: (1|1|1) und (1|0|0)... cos = 1/√3 ≠ √3/2", run(ang([1, 1, 1], { is: "angle", to: [1, 0, 0], deg: 30 }), ["1", "1", "1"]), "error:vek.winkel-falsch");
    want("150° exakt (Gegenstück)", run(ang([-2, -1, -1], { is: "angle", to: [1, 1, 0], deg: 150 }), ["-2", "-1", "-1"]), "ok");
    want("90°", run(ang([0, 1, 0], { is: "angle", to: [1, 0, 0], deg: 90 }), ["0", "5", "-2"]), "ok");
    want("0° (gleiche Richtung)", run(ang([2, 0, 0], { is: "angle", to: [1, 0, 0], deg: 0 }), ["3", "0", "0"]), "ok");
    want("180°", run(ang([-2, 0, 0], { is: "angle", to: [1, 0, 0], deg: 180 }), ["-3", "0", "0"]), "ok");
    want("60° exakt (1|1|0)·(1|0|1): cos = 1/2", run(ang([1, 1, 0], { is: "angle", to: [1, 0, 1], deg: 60 }), ["1", "1", "0"]), "ok");
    want("120° exakt", run(ang([-1, 1, 0], { is: "angle", to: [1, 0, 1], deg: 120 }), ["-1", "1", "0"]), "ok");
    want("allg. Winkel 63,4° mit Toleranz", run(ang([1, 2, 0], { is: "angle", to: [1, 0, 0], deg: 63.4 }), ["1", "2", "0"]), "ok");
    want("allg. Winkel 63,4° daneben", run(ang([1, 2, 0], { is: "angle", to: [1, 0, 0], deg: 63.4 }), ["1", "2,1", "0"]), "error:vek.winkel-falsch");
    // exakte Ebenen-Helfer
    const lp = lineVsPlane([2, -1, 1], 3, [1, 0, 1], [2, -1, 1]);
    if (lp.rel !== "intersect" || lp.point?.join() !== "1,0,1" || !lp.orthogonal) fail("Formate: lineVsPlane", "Durchstoßpunkt/orthogonal falsch");
    if (lineVsPlane([2, -1, 1], 3, [0, 0, 0], [1, 2, 0]).rel !== "parallel" || lineVsPlane([2, -1, 1], 3, [1, 0, 1], [1, 2, 0]).rel !== "inside") fail("Formate: lineVsPlane", "parallel/inside falsch");
    const pp = planeVsPlane([1, 1, 0], 2, [0, 1, 1], 3);
    if (pp.rel !== "intersect" || pp.line?.u.join() !== "1,-1,1" || !pointOnPlaneEq(pp.line.p, [1, 1, 0], 2) || !pointOnPlaneEq(pp.line.p, [0, 1, 1], 3)) fail("Formate: planeVsPlane", `Schnittgerade falsch: ${JSON.stringify(pp)}`);
    if (planeVsPlane([1, 2, 3], 4, [2, 4, 6], 8).rel !== "identical" || planeVsPlane([1, 2, 3], 4, [2, 4, 6], 9).rel !== "parallel" || !samePlaneEq([2, -1, 3], 9, [-4, 2, -6], -18) || samePlaneEq([2, -1, 3], 9, [4, -2, 6], 9)) fail("Formate: planePlane", "identisch/parallel falsch");
    const ppSlant = planePlaneRelation(rvFrom([3, -2, 5]), fromNumber(7), rvFrom([1, 4, -1]), fromNumber(2));
    if (ppSlant.rel !== "intersect" || !planeContainsLine(rvFrom([3, -2, 5]), fromNumber(7), ppSlant.line!.p, ppSlant.line!.u) || !planeContainsLine(rvFrom([1, 4, -1]), fromNumber(2), ppSlant.line!.p, ppSlant.line!.u)) fail("Formate: planeVsPlane", "Schnittgerade 2 (Brüche) falsch");
    if (angleDeg([1, 0, 0], [1, 1, 0]) !== 45 || angleDeg([1, 0, 0], [-1, 1, 0]) !== 135 || angleDeg([1, 1, 0], [1, 0, 1]) !== 60 || Math.abs(angleDeg([1, 0, 0], [1, 2, 0]) - 63.4349) > 1e-3) fail("Formate: angleDeg", "Winkel falsch");
  }
  // Formelsatz Integral: Temml, lesbarer Text, Typst-Freitext
  for (const [tex, want] of [
    ["\\int_{1}^{3} x^2\\,\\mathrm{d}x", "∫₁³ x² dx"],
    ["\\left[ F(x) \\right]_{1}^{3}", "[F(x)]₁³"],
    ["\\left[ \\frac{1}{3}x^3 \\right]_{-1}^{2}", "[ 1/3x³ ]₋₁²".replace("[ ", "[").replace(" ]", "]")],
    ["\\int_{0}^{b} f(x)\\,dx", "∫₀ᵇ f(x) dx"],
    ["\\lim_{z\\to\\infty} \\frac{1}{z} = 0", "lim_(z → ∞) 1/z = 0"],
    ["\\left. F(x) \\right|_a^b", "F(x)|ₐᵇ"],
    // Vektoren (Kapitel 5)
    ["\\vec{v} = \\begin{pmatrix}2\\\\-1\\\\3\\end{pmatrix}", "v⃗ = (2 | −1 | 3)ᵀ"],
    ["\\overrightarrow{AB} = \\begin{pmatrix}\\slot{0}\\\\\\slot{1}\\end{pmatrix}", "AB⃗ = ([1] | [2])ᵀ"],
    ["\\vec{a} \\perp \\vec{b}", "a⃗ ⊥ b⃗"],
    ["\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}", "(1 2 ; 3 4)"],
  ] as const) {
    try { renderMath(tex, { display: false, throwOnError: true }); } catch { fail("Formate: Integral-Formel", `Temml kann „${tex}“ nicht setzen`); }
    const got = mathToText(tex);
    if (got !== want) fail("Formate: mathToText", `„${tex}“ → „${got}“, erwartet „${want}“`);
  }
  for (const [typst, want] of [
    ["integral_1^3 2x dif x", "\\int_1^3 2x \\mathrm{d} x"],
    ["lim_(z -> oo) 1/z = 0", "\\lim_{z \\rightarrow \\infty} \\frac{1}{z} = 0"],
    ["[x^3/3]_(-1)^2", "\\left[\\frac{x^3}{3}\\right]_{-1}^2"],
  ] as const) {
    try { const got = typstMathToTex(typst); if (got !== want) fail("Formate: Typst-Formel", `„${typst}“ → „${got}“, erwartet „${want}“`); } catch (e) { fail("Formate: Typst-Formel", `„${typst}“: ${(e as Error).message}`); }
  }
  // Umformungskette: App-Zeilen (Stufe 2), gesperrte und nutzlose Befehle, getippte Zeilen (Stufe 3), Zurück, Fingerabdruck
  {
    const node2: Content & { t: "eqchain" } = { t: "eqchain", start: "3(x − 2) = x + 4", input: "op" };
    let input: ChainInput = emptyChainInput();
    const run = (n: typeof node2, op: string, line = "") => { input = chainSubmit(n, { ...input, op, line }); return input.note ? `${input.note.tone}:${input.note.text}` : "–"; };
    const want = (where: string, got: string, expected: string) => { if (got !== expected) fail(`Formate: Kette ${where}`, `erwartet „${expected}“, bekommen „${got}“`); };
    want("leer", summary(checkChain(node2, input)), "empty");
    // Stufe 2 mit Klammer: erst die vereinfachte Zeile selbst schreiben (kein Befehl)
    input = emptyChainInput(node2);
    want("Klammer: Feld neue Zeile", input.field, "line");
    want("Klammer: dieselbe Zeile", run(node2, "", "3(x-2)=x+4"), "error:Das ist noch dieselbe Zeile. Löse die Klammer auf oder fasse zusammen.");
    want("Klammer: Faktor nur vorn", run(node2, "", "3x-2=x+4"), "error:Multipliziere jedes Glied in der Klammer mit der Zahl davor, nicht nur das erste.");
    want("Klammer: schon umgestellt", run(node2, "", "2x=10"), "error:Die Zeile stimmt. Hier löst du aber nur die Klammer auf und fasst zusammen, bring noch nichts auf die andere Seite.");
    want("Klammer aufgelöst", run(node2, "", "3x-6=x+4"), "–");
    want("danach Befehl", input.field, "op");
    const minus: Content & { t: "eqchain" } = { t: "eqchain", start: "8x − (6x − 12) = 2", input: "op" };
    input = emptyChainInput(minus);
    want("Minusklammer falsch", run(minus, "", "8x-6x-12=2"), "error:Achte auf das Minus vor der Klammer: Es dreht das Vorzeichen von jedem Glied in der Klammer um.");
    want("Minusklammer halb zusammengefasst", run(minus, "", "8x-6x+12=2"), "–");
    want("noch zusammenfassen", input.field, "line");
    want("Minusklammer zusammengefasst", run(minus, "", "2x+12=2"), "–");
    run(minus, "-12");
    run(minus, ":2");
    want("Minusklammer fertig", summary(checkChain(minus, input)), "ok");
    input = chainUndo(minus, input);
    want("Zurück nach Befehl", `${input.op}|${input.field}`, ":2|op");
    input = chainUndo(minus, chainUndo(minus, input));
    want("Zurück nach getippter Zeile", `${input.line}|${input.field}`, "2x+12=2|line");
    // Befehle ohne Klammer
    const simple: Content & { t: "eqchain" } = { t: "eqchain", start: "3x − 6 = x + 4", input: "op" };
    input = emptyChainInput(simple);
    want("·0 gesperrt", run(simple, "·0"), "error:Mal 0 geht nicht: Danach stünde nur noch 0 = 0 da.");
    want(":0 gesperrt", run(simple, ":0"), "error:Durch 0 kann man nicht teilen.");
    want("ohne Rechenzeichen", run(simple, "x"), "error:Schreib zuerst das Rechenzeichen: +, −, · oder :.");
    want("mal x", run(simple, "·x"), "error:Multipliziere und teile nur mit Zahlen, nicht mit x.");
    want("Klammer zuerst (·, Stufe 1)", run({ ...node2, input: "choose" }, "·2"), "remark:Löse zuerst die Klammer auf.");
    input = emptyChainInput(simple);
    want("− x", run(simple, "-x"), "–");
    want("nutzlos", run(simple, "+2"), "remark:Richtig umgeformt – aber die Gleichung wird dadurch nicht einfacher. Weiterrechnen geht, oder nimm die Zeile mit „Zeile zurück“ wieder weg.");
    input = chainUndo(simple, input);
    want("Zurück (Befehl wieder im Feld)", input.op, "+2");
    run(simple, "+6");
    want("unfertig", summary(checkChain(simple, input)), "error:kette.unfertig");
    run(simple, ":2");
    want("Zeilen", chainPlain(simple, input.steps).join(" / "), "3x − 6 = x + 4   | − x / 2x − 6 = 4   | + 6 / 2x = 10   | : 2 / x = 5");
    want("fertig", summary(checkChain(simple, input)), "ok");
    // Rückwärtsrechnen: Faktor vor der Klammer kürzen (Stufe 1; in Stufe 2 schreibt das Kind die Zeile ohne Klammer selbst)
    const back: Content & { t: "eqchain" } = { t: "eqchain", start: "(x + 5) · 3 = 24", input: "choose" };
    input = emptyChainInput();
    run(back, ":3");
    want("Klammer gekürzt", chainPlain(back, input.steps).pop() ?? "", "x + 5 = 8");
    // Stufe 3: Zeile tippen
    const node3: Content & { t: "eqchain" } = { ...node2, input: "line" };
    input = emptyChainInput();
    want("Zeile fehlt", run(node3, "-x"), "remark:Schreib die neue Zeile.");
    want("nur eine Seite", run(node3, "-x", "3(x-2)-x=x+4"), "error:Rechne | − x auf beiden Seiten.");
    want("Rechenzeichen", run(node3, "-x", "3(x-2)+x=4+2x"), "error:Achte auf das Rechenzeichen: | − x.");
    want("rechts falsch", run(node3, "-x", "3(x-2)-x=5"), "error:Links stimmt, rechts nicht.");
    if (input.slips !== 3) fail("Formate: Kette", `3 abgelehnte Zeilen erwartet, ${input.slips}`);
    want("Zeile richtig", run(node3, "-x", "3x-6-x=4"), "–");
    want("zwei Schritte auf einmal", run(node3, "", "2x=10"), "error:Die Zeile stimmt. Hier löst du aber nur die Klammer auf und fasst zusammen, bring noch nichts auf die andere Seite.");
    want("zusammengefasst (Befehl leer)", run(node3, "", "2x-6=4"), "–");
    want("ohne Befehl, nichts zu vereinfachen", run(node3, "", "2x=10"), "error:Schreib hinter den Strich, was du rechnest, z. B. − 3x oder : 2.");
    run(node3, "+6", "2x=10");
    want("Seiten getauscht", run(node3, ":2", "5=x"), "–");
    want("Stufe 3 fertig", summary(checkChain(node3, input)), "ok");
    // keine Lösung: 0 = 5 → L = { }
    const none: Content & { t: "eqchain" } = { t: "eqchain", start: "2x + 1 = 2x + 6", input: "op" };
    input = emptyChainInput();
    run(none, "-2x");
    want("keine Lösung", summary(checkChain(none, input)), "ok");
    // negative Bruchlösung: x = −3/2 gilt als fertig (Minus steht im Baum vor dem Zähler)
    for (const [start, op] of [["2x = −3", ":2"], ["4x = −2", ":4"], ["3x = −1", ":3"], ["−2x = 3", ":(−2)"], ["2x + 8 = 5", "-8 :2"]] as const) {
      const neg: Content & { t: "eqchain" } = { t: "eqchain", start, input: "op" };
      input = emptyChainInput();
      for (const o of op.split(" ")) run(neg, o);
      want(`negativer Bruch ${start}`, summary(checkChain(neg, input)), "ok");
    }
    // Fingerabdruck: keyAs zählt wie die frühere Darstellung
    const old: Content[] = [{ t: "text", parts: ["x = ", { gap: "number", answer: 5 }] }];
    const k1 = taskKey({ steps: [{ instruction: "Löse die Gleichung.", content: old, hint: "", explanation: "" }] });
    const k2 = taskKey({ steps: [{ instruction: "Löse die Gleichung.", content: [{ ...node2, keyAs: old }], hint: "", explanation: "" }] });
    if (k1 !== k2) fail("Formate: Kette", "keyAs: Fingerabdruck ändert sich");
  }

  // Rechenkette (Rückwärtsrechnen): Reihenfolge der Lücken, gezielte Rückmeldungen, Umkehrung wählen/tippen
  {
    const want = (where: string, got: string, expected: string) => { if (got !== expected) fail(`Formate: Rechenkette ${where}`, `erwartet „${expected}“, bekommen „${got}“`); };
    const ops2 = [{ op: "·" as const, n: 7 }, { op: "+" as const, n: 16 }];
    const mk = (stage: 1 | 2 | 3, ops: { op: "+" | "−" | "·" | ":"; n: number }[], sol: number) => buildOpChain(ops, sol, "x", stage, createRng(11));
    /** Eingaben ersetzen: Schlüssel = Position in der Tab-Reihenfolge (0 = erste Lücke von rechts) */
    const run = (node: Content & { t: "opchain" }, patch: Record<number, string>) => verdictsWith([node], (gaps, inputs) => {
      for (const [i, value] of Object.entries(patch)) {
        const gap = gaps[Number(i)];
        if ("gap" in gap && gap.gap === "select") inputs[Number(i)] = { kind: "select", index: value === "" ? null : gap.options.indexOf(value) };
        else if ("gap" in gap && gap.gap === "term") inputs[Number(i)] = { kind: "term", text: value };
        else inputs[Number(i)] = text(value);
      }
    });
    const sum = (verdicts: GapVerdict[]) => verdicts.map((v) => summary(v) + ("message" in v && v.message ? `(${v.message})` : "")).join(" | ");
    // Stufe 1: Umkehrungen vorgegeben → zwei Wertfelder, von rechts nach links
    const c1 = mk(1, ops2, 8);
    if (collectGaps({ content: [c1] }).length !== 2) fail("Formate: Rechenkette", "Stufe 1: zwei Lücken erwartet");
    want("Stufe 1 richtig", sum(run(c1, {})), "ok | ok");
    want("Stufe 1 nicht umgekehrt", sum(run(c1, { 0: "88" })), "error:rueck.gleich(Das ist die Rechnung vorwärts. Rückwärts kehrst du sie um.) | ok");
    want("Stufe 1 Rechenfehler", sum(run(c1, { 0: "50" })), "error:rueck.rechnung(Rechne noch einmal: 72 − 16 = …) | ok");
    want("Stufe 1 Folgefehler", sum(run(c1, { 0: "63", 1: "9" })), "error:rueck.rechnung(Rechne noch einmal: 72 − 16 = …) | remark:rueck.folge(Ab hier rechnest du richtig weiter – der Wert davor stimmt noch nicht.)");
    // falsche Reihenfolge: erst + 4 umkehren (21 − 4 = 17)
    const c1b = mk(1, [{ op: "+", n: 4 }, { op: "·", n: 3 }], 3);
    want("Reihenfolge", sum(run(c1b, { 0: "17" })), "error:rueck.reihenfolge(Rückwärts kehrst du zuerst die letzte Rechnung um.) | ok");
    // Stufe 2: Kärtchen (vier je Pfeil, genau eine richtig), gezielte Hinweise
    const c2 = mk(2, ops2, 8);
    const arrow1 = c2.back[1] as Extract<NonNullable<typeof c2.back[number]>, { gap: "select" }>;
    if (arrow1.options.length !== 4 || !arrow1.options.includes("− 16") || !arrow1.options.includes("+ 16")) fail("Formate: Rechenkette", `Stufe 2: Karten ${arrow1.options.join("|")}`);
    want("Stufe 2 richtig", sum(run(c2, {})), "ok | ok | ok | ok");
    want("Stufe 2 nicht umgekehrt", sum(run(c2, { 0: "+ 16" })).split(" | ")[0], "error:rueck.umkehrung(Die Umkehrung von + 16 ist − 16.)");
    want("Stufe 2 Folgefehler zur eigenen Umkehrung", sum(run(c2, { 0: "+ 16", 1: "88" })).split(" | ")[1], "remark:rueck.folge(Das passt zu deiner Umkehrung – aber die Umkehrung ist noch nicht richtig.)");
    want("Stufe 2 andere Umkehrung", sum(run(c2, { 0: ": 7" })).split(" | ")[0], "error:rueck.umkehrung(Das ist die Umkehrung von · 7. Rückwärts kehrst du zuerst die letzte Rechnung um.)");
    // Stufe 3: tippen – gleichwertige Schreibweisen
    const c3 = mk(3, ops2, 8);
    for (const typed of ["−16", "-16", "− 16", "+(−16)", "+(-16)"]) want(`Stufe 3 „${typed}“`, summary(run(c3, { 0: typed })[0]), "ok");
    for (const typed of ["+16", "16", ":16", "−61"]) want(`Stufe 3 falsch „${typed}“`, summary(run(c3, { 0: typed })[0]).split(":")[0], "error");
    want("Stufe 3 nicht umgekehrt", sum(run(c3, { 0: "+16" })).split(" | ")[0], "error:rueck.umkehrung(Die Umkehrung von + 16 ist − 16.)");
    for (const typed of [":7", ": 7", "·(1/7)"]) want(`Stufe 3 „${typed}“`, summary(run(c3, { 2: typed })[2]), "ok");
    want("Stufe 3 · statt :", sum(run(c3, { 2: "·7" })).split(" | ")[2], "error:rueck.umkehrung(Die Umkehrung von · 7 ist : 7.)");
    // negative Zahlen und längere Ketten (Klasse 8): (x + 7) · 6 − 5
    const long = mk(3, [{ op: "+", n: 7 }, { op: "·", n: 6 }, { op: "−", n: 5 }], -2);
    want("lange Kette richtig", sum(run(long, {})), "ok | ok | ok | ok | ok | ok");
    const neg = mk(3, [{ op: "·", n: -3 }, { op: "+", n: 5 }], -4);
    want("negativer Faktor", sum(run(neg, { 2: ":(−3)" })), "ok | ok | ok | ok");
    want("negativer Faktor (ASCII)", summary(run(neg, { 2: ":(-3)" })[2]), "ok");
    // Fingerabdruck: Aufgabe sichtbar gleich, Rückmeldungen zählen nicht
    const k1 = taskKey({ steps: [{ instruction: "A", content: [mk(2, ops2, 8)], hint: "", explanation: "" }] });
    const k2 = taskKey({ steps: [{ instruction: "A", content: [mk(2, ops2, 8)], hint: "", explanation: "" }] });
    if (k1 !== k2) fail("Formate: Rechenkette", "Fingerabdruck nicht stabil");
  }

  // Eingabe-Robustheit (Infrastruktur-Runde 2): sqrt(/pi/exp(, Funktionswert vor der Gleichung, „1.386“, Einheiten im Feld
  {
    const want = (where: string, got: string, expected: string) => { if (got !== expected) fail(`Formate: Eingabe ${where}`, `erwartet ${expected}, bekommen ${got}`); };
    const tg = (answer: string, typed: string, extra: Partial<TermGap> = {}) => summary(checkGap({ gap: "term", answer, ...extra }, { kind: "term", text: typed }));
    const eg = (answer: string, typed: string) => summary(checkGap({ gap: "equation", answer }, { kind: "equation", text: typed }));
    const ng = (gap: Omit<NumberGap, "gap">, typed: string) => { const v = checkGap({ gap: "number", ...gap }, text(typed)); return summary(v) + ("note" in v && v.note ? "+note" : ""); };
    // 1. Tastatur-Schreibweisen im Term
    want("sqrt(", tg("√(x)", "sqrt(x)", { roots: true }), "ok");
    want("2sqrt(x) = 2√x", tg("2√x", "2sqrt(x)", { roots: true }), "ok");
    want("sqrt ohne Klammer", tg("√(x)", "sqrtx", { roots: true }), "remark:term.funktion");
    want("pi = π", tg("2π", "2pi", { pi: true }), "ok");
    want("pi nie als p·i", tg("p*i", "pi"), "error");
    want("exp( = e^(", tg("e^(2x)", "exp(2x)", { exp: true }), "ok");
    want("x·exp(−x)", tg("x*e^(-x)", "x·exp(-x)", { exp: true }), "ok");
    // Definitionsbereich: nur wenige Standard-Einsetzwerte zulässig → Ersatzwerte
    want("√(x − 4)", tg("√(x-4)", "sqrt(x-4)", { roots: true }), "ok");
    want("√(x − 4) falsch", tg("√(x-4)", "√(x-5)", { roots: true }), "error");
    want("ln(x − 6)", tg("ln(x-6)", "ln(x-6)", { ln: true }), "ok");
    want("1/√(9 − x²) ≠ 1/√(9 − x)", tg("1/√(9-x^2)", "1/√(9-x)", { roots: true, fraction: true }), "error");
    want("1/√(9 − x²)", tg("1/√(9-x^2)", "1:sqrt(9-x²)", { roots: true }), "ok");
    if (termInputText("2sqrt(x)+pi") !== "2√(x)+π") fail("Formate: Eingabe", `termInputText(sqrt/pi) = ${termInputText("2sqrt(x)+pi")}`);
    if (lettersOf("2sqrt(x)+pi*exp(t)").join() !== "t,x") fail("Formate: Eingabe", `lettersOf(sqrt/pi/exp) = ${lettersOf("2sqrt(x)+pi*exp(t)").join()}`);
    // 2. Funktionswert vorn im Gleichungsfeld
    want("k(2) = 8a + 2b = 2", eg("8a+2b=2", "k(2) = 8a + 2b = 2"), "ok");
    want("k′(4) = … = 0,5", eg("48a+8b+c=0.5", "k′(4)=48a+8b+c=0,5"), "ok");
    want("k''(1) = … = 0", eg("6a+2b=0", "k''(1)=6a+2b=0"), "ok");
    want("k(2) = 8a + 2b = 3 falsch", eg("8a+2b=2", "k(2)=8a+2b=3"), "error");
    want("k(2) = 2 (Term fehlt)", eg("8a+2b=2", "k(2)=2"), "remark:gleichung.funktionswert");
    want("k(2) = 8a + 2b (Wert fehlt)", eg("8a+2b=2", "k(2)=8a+2b"), "remark:gleichung.funktionswert");
    want("f(x) = … statt y = …", eg("y=2x+1", "f(x)=2x+1"), "remark:gleichung.funktionswert");
    want("a(2) = 6: a ist Variable → Produkt", eg("2a=6", "a(2)=6"), "ok");
    if (functionPrefix("(x+1)(x-2)=0", ["x"]) || functionPrefix("x(x+1)=0", ["x"])) fail("Formate: Eingabe", "functionPrefix nimmt ein Produkt als Funktionswert");
    // 3. „1.386“: Tausender- oder Dezimalpunkt
    want("1.386 in Dezimalfeld", ng({ answer: 1.386, decimal: true }, "1.386"), "ok+note");
    want("1.386 als Tausender richtig", ng({ answer: 1386 }, "1.386"), "ok");
    want("1.386 als Tausender richtig (Komma-Taste)", ng({ answer: 1386, decimal: true }, "1.386"), "ok");
    want("1.386 falsch im Dezimalfeld: kein „1000-mal zu groß“", ng({ answer: 1.385, decimal: true }, "1.386"), "error");
    want("1.390 Rundung im Dezimalfeld", ng({ answer: 1.3862, decimal: true, round: 2 }, "1.386"), "remark:rund.zu-genau");
    want("12.500 ganzzahlig", ng({ answer: 12500 }, "12.500"), "ok");
    // 6. Einheit mitgetippt
    want("12 m (Einheit am Feld)", ng({ answer: 12, unit: "m" }, "12 m"), "ok+note");
    want("3 cm^2 = cm²", ng({ answer: 3, unit: "cm²" }, "3 cm^2"), "ok+note");
    want("50 km/h", ng({ answer: 50, unit: "km/h" }, "50km/h"), "ok+note");
    want("9,1 LE", ng({ answer: 9.1, decimal: true, unit: "LE" }, "9,1 LE"), "ok+note");
    want("12 m falsch bleibt falsch", ng({ answer: 13, unit: "m" }, "12 m"), "error");
    want("12 cm an m-Feld", ng({ answer: 12, unit: "m" }, "12 cm"), "remark:zahl.einheit");
    want("12 m ohne Einheit am Feld", ng({ answer: 12 }, "12 m"), "remark:zahl.einheit");
    want("45° an cm-Feld", ng({ answer: 45, unit: "cm" }, "45°"), "remark:zahl.einheit");
    want("45° ohne Einheit am Feld (Grad in der Formel)", ng({ answer: 45 }, "45°"), "ok");
    want("63,6° mit Rundung", ng({ answer: 63.58, decimal: true, round: 1, unit: "°" }, "63,6 °"), "ok");
    want("24 % bleibt", ng({ answer: 24, unit: "%" }, "24 %"), "ok+note");
    // 6b. Zwischenrechnung (work): richtiger Wert = Anmerkung „rechne jetzt aus“, falscher Wert wie die Zahl, Zahl bleibt endgültig
    want("Zwischenrechnung 144 + 0 + 25", ng({ answer: 169, work: true }, "144+0+25"), "remark:zahl.zwischenrechnung");
    want("Zwischenrechnung mit Quadraten", ng({ answer: 169, work: true }, "(-12)²+0²+(-5)²"), "remark:zahl.zwischenrechnung");
    want("Zwischenrechnung mit · und :", ng({ answer: 8, work: true }, "2·(10:5)+4"), "remark:zahl.zwischenrechnung");
    want("Zwischenrechnung Dezimalkomma", ng({ answer: 0.75, decimal: true, work: true }, "1,5·0,5"), "remark:zahl.zwischenrechnung");
    want("Zwischenrechnung falscher Wert", ng({ answer: 169, work: true }, "144+0+24"), "error");
    want("Zwischenrechnung mit Fehlerwert", ng({ answer: 169, work: true, mistakes: [{ value: 17, message: "Summe der Komponenten." }] }, "-12+0-5"), "error");
    want("Zwischenrechnung unfertig", ng({ answer: 169, work: true }, "144+"), "remark:zahl.rechnung");
    want("Zwischenrechnung Division durch 0", ng({ answer: 1, work: true }, "5:0"), "remark:zahl.rechnung");
    want("Zahl bleibt richtig mit work", ng({ answer: 169, work: true }, "169"), "ok");
    want("negative Zahl mit work", ng({ answer: -5, work: true, signed: true }, "-5"), "ok");
    want("Rechnung ohne work ist falsch", ng({ answer: 169 }, "144+0+25"), "error");
    want("work: false schaltet ab", ng({ answer: 169, work: false }, "144+0+25"), "error");
    { const gap: NumberGap = { gap: "number", answer: 169 };
      const stepOf = (content: Content[]) => ({ instruction: "", hint: "", explanation: "", content });
      const step = stepOf([{ t: "math", tex: "x=\\slot{0}", slots: [gap] }, { t: "math", tex: "y=\\slot{1}", slots: [{ gap: "number", answer: 2 }] }]);
      workGaps.add(gap);
      const gaps = collectGaps(step);
      const inputs = [text("144+0+25"), text("2")];
      const verdicts = checkStep(step, inputs);
      const line = nextLine(step, gaps, verdicts, inputs, 0);
      if (!line || line.row !== 0 || line.at !== 0 || (line.inputs[0] as { text: string }).text !== "" || (line.inputs[1] as { text: string }).text !== "2" || line.note !== "Stimmt – rechne jetzt aus.") fail("Formate: Zwischenrechnung", `neue Zeile: ${JSON.stringify(line)}`);
      if (nextLine(step, gaps, verdicts, inputs, 4)) fail("Formate: Zwischenrechnung", "nach 4 Zeilen darf keine weitere beginnen");
      const done = checkStep(step, [text("169"), text("2")]);
      if (done.some((v) => v.status !== "ok")) fail("Formate: Zwischenrechnung", "Ergebnis als Zahl muss ok sein");
      // markWork: nur Zahlfelder am Ende einer reinen Zahlen-Kette, nur Oberstufe
      const g1: NumberGap = { gap: "number", answer: 169 }, g2: NumberGap = { gap: "number", answer: 13 };
      const solved = { steps: [{ ...stepOf([{ t: "math", tex: "\\slot{0}", slots: [g1] }, { t: "math", tex: "\\slot{0}", slots: [g2] }]), worked: [{ text: "", math: "|\\vec{v}|^2=(-12)^2+0^2+(-5)^2=144+0+25=169" }, { text: "", math: "|\\vec{v}|=\\sqrt{169}=13" }] }] };
      markWork(solved, 10);
      if (isWork(g1)) fail("Formate: Zwischenrechnung", "Klasse 10: markWork darf nichts einschalten");
      markWork(solved, 12);
      if (!isWork(g1) || isWork(g2)) fail("Formate: Zwischenrechnung", "markWork: Quadratsumme ja, Wurzel nein");
    }
    // 7. Koordinatengleichung zweizeilig
    const wide = "E\\colon\\ \\slot{0}\\,x_1+\\slot{1}\\,x_2+\\slot{2}\\,x_3=\\slot{3}";
    const narrow = narrowEquationTex(wide);
    if (narrow !== "\\begin{aligned}E\\colon\\ &\\slot{0}\\,x_1+\\slot{1}\\,x_2+\\slot{2}\\,x_3\\\\&=\\slot{3}\\end{aligned}") fail("Formate: Eingabe", `narrowEquationTex: ${narrow}`);
    else if (/<merror|math-broken/.test(renderMath(narrow))) fail("Formate: Eingabe", "narrowEquationTex nicht setzbar");
    if (narrowEquationTex("\\begin{aligned}a&=b\\end{aligned}") !== null || narrowEquationTex("x_1+x_2") !== null) fail("Formate: Eingabe", "narrowEquationTex: mehrzeilig/ohne = muss null sein");
    // 4. Vektorpfeil im Klartext (mathToText) bleibt U+20D7 – die Anzeige (RichText/MathPlain) setzt ihn als Formel bzw. CSS-Pfeil
    if (mathToText("\\overrightarrow{AB}") !== "AB⃗") fail("Formate: Eingabe", "mathToText Vektorpfeil");
  }

  // Funktionsvorschriften
  const f = compileFn("0.5*(x-2)^2-3"), g = compileFn("2x^2 - 3x + 1"), h = compileFn("-x^2"), s = compileFn("2sin(pi/2*x)+1");
  if (!f || f(4) !== -1 || !g || g(2) !== 3 || !h || h(3) !== -9 || !s || Math.abs(s(1) - 3) > 1e-12) fail("Formate: compileFn", "Auswertung falsch");
  if (compileFn("2 +") || compileFn("foo(x)")) fail("Formate: compileFn", "ungültige Vorschrift wurde akzeptiert");
}
