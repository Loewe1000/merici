// Formprüfung einzelner Inhaltsknoten für den Selbsttest jeder Aufgabe (taskcheck.ts): Prüflogik, kein Einzeltest.
// Früher in formats.selftest.ts; eigene Datei, damit der Schnell-Modus (selftest-scope.ts) Änderungen an den
// Einzeltests nicht als Änderung der Prüflogik für alle Übungen wertet.
import { checkGap, checkStep, collectGaps, solutionInput, type AnyGap } from "./check";
import { coord3Lint } from "@schule/luecken/src/ui/content/coord3Layout";
import { sketchProblems } from "@schule/luecken/src/content/sketch";
import { solid3Lint } from "@schule/luecken/src/content/solid3";
import { areaPieces, compileFn } from "@schule/luecken/src/content/fn";
import { polyHandleCount } from "@schule/luecken/src/content/curvepoly";
import { evaluateCondition } from "@schule/luecken/src/content/term";
import { curveParams, curveSolution, setCurveWindow } from "@schule/luecken/src/content/formats";
import { boxStart } from "@schule/luecken/src/content/stats11";
import { constrLint } from "@schule/luecken/src/content/constr";
import { evalProblem } from "./evalchain";
import { startRow } from "./eqchain";
import { opchainGaps, opchainPlain, chainApply, CHAIN_INV } from "@schule/luecken/src/content/opchain";
import type { Content, GapInput, GapVerdict, Step } from "./types";

type Fail = (where: string, message: string) => void;

const summary = (verdict: GapVerdict) => `${verdict.status}${"code" in verdict && verdict.code ? ":" + verdict.code : ""}`;

/** Formprüfung einzelner Knoten (aus checkNode in selftest.ts) */
export function checkFormatNode(where: string, node: Content, fail: Fail) {
  if (node.t === "eqchain" && node.eval) {
    const problem = evalProblem(node);
    if (problem) fail(where, `Termwert-Kette: ${problem}`);
    else if (checkGap(node, solutionInput(node)).status !== "ok") fail(where, `Termwert-Kette: Musterkette zu „${node.start}“ kommt nicht an`);
  } else if (node.t === "eqchain") {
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

/** Eingaben einer Musterlösung prüfen, nachdem patch einzelne Eingaben geändert hat */
export function verdictsWith(content: Content[], patch: (gaps: readonly AnyGap[], inputs: GapInput[]) => void): GapVerdict[] {
  const step: Pick<Step, "content"> = { content };
  const gaps = collectGaps(step);
  const inputs = gaps.map(solutionInput);
  patch(gaps, inputs);
  return checkStep(step, inputs);
}
