// Prüfung eingebetteter Lücken: ok · remark (formal unfertig, kostet keinen Versuch) · error (mit gezieltem Hinweis).

import { boxAnswer, checkBoxplotGap, checkHistGap } from "@schule/luecken/src/content/stats11";
import { checkKaestchenGap, checkKontenGap, kaestchenSolution, kontenSolution } from "./physik/kontencheck";
import { checkGroesseGap, groesseSolution } from "./physik/groessecheck";
import { checkUmstellenGap, umstellenSolution } from "./physik/umstellen";
import { checkKraftGap, kraftLeer, kraftSolution } from "./physik/kraft";
import { checkZeigerGap, zeigerLeer, zeigerSolution } from "./physik/zeigercheck";
import { checkFeldGap, feldLeer, feldSolution } from "./physik/feldcheck";
import { checkDreifingerGap, dreifingerLeer, dreifingerSolution } from "./physik/dreifinger";
import { checkMagnetGap, magnetLeer, magnetSolution } from "./physik/magnete";
import { checkSchattenGap, schattenLeer, schattenSolution } from "./physik/schatten";
import { checkMondGap, mondLeer, mondSolution } from "./physik/mond";
import { checkElektronenkreisGap, elektronenkreisLeer, elektronenkreisSolution } from "./physik/elektronenkreis";
import { checkLadungGap, ladungLeer, ladungSolution } from "./physik/ladung";
import { checkSankeyGap, sankeyLeer, sankeySolution } from "./physik/sankey";
import { checkOptikbankGap, optikbankLeer, optikbankSolution } from "./physik/optikbank";
import { checkElektromagnetGap, elektromagnetLeer, elektromagnetSolution } from "./physik/elektromagnet";
import { checkSchaltGap, schaltLeer, schaltSolution } from "./physik/schaltplan";
import { checkStrahlGap, strahlLeer, strahlSolution } from "./physik/strahlen";
import type { MathContent, EqChain, KraftGap, ZeigerGap, FeldGap, DreifingerGap, MagnetGap, SchattenGap, MondGap, ElektronenkreisGap, LadungGap, SankeyGap, OptikbankGap, ElektromagnetGap, SchaltGap, StrahlGap, BoxplotGap, HistGap, KaestchenGap, FreitextGap, KisatzGap, KontenGap, Mistake, SliderGap, UnitPointGap, EquationGap, IntervalGap, MistakeDetail, CircleGap, CurveGap, FracInline, Pt, AngleGap, BarGap, Content, GapInput, GapVerdict, GridPointGap, Inline, InlineGap, NumberGap, PieGap, PointGap, ShadeGap, Step, StripGap, TermGap, TreeBranch, KettenbauGap, GroesseGap, UmstellenGap } from "./types";
import { checkKettenbauGap, kettenLeer, kettenSolution } from "./physik/kettencheck";
import { evaluateTerm, termVariables, type TermNode } from "@schule/luecken/src/content/term";
import { checkIntervalText, intervalInputText } from "@schule/luecken/src/content/interval";
import { equationFormRemark, equationNormalRemark, equivalentEquations, equivalentTerms, equivalentUpToConstant, stripConstant, evaluateCondition, lettersOf, parseEquation, parseTerm, termFormRemark, termInputText } from "@schule/luecken/src/content/term";
import { checkOpChain, opchainGaps } from "@schule/luecken/src/content/opchain";
import { flowGaps } from "./flow";
import { checkKisatz, kisatzLoesung } from "./physik/kisatz";
import { checkFreitext, checkVerschieden, freitextLoesung } from "./physik/freitext";
import { checkDreisatz } from "@schule/luecken/src/content/dreisatz";
import { checkFollowAdd, checkFollowDiv, checkFollowLattice, checkFollowMul, checkFollowSub } from "@schule/luecken/src/content/columnfollow";
import { applyRow, checkChain, chainSolutionInput, emptyChainInput, expected, linText, parseOp, ratText, rowOf, sideOf, type ChainOp, type Lin, type ChainRow } from "./eqchain";
import { plainToTex } from "@schule/luecken/src/content/math";
import { add as addRat, eq as ratEq, isZero } from "@schule/luecken/src/content/exact";
const neg = (r: { n: bigint; d: bigint }) => ({ n: -r.n, d: r.d });
import { evalWork, isWork, isWorkExpr, workValueText } from "@schule/luecken/src/content/work";
import { checkCurve, checkFourfold, checkMathGroups, normalizeMathGroups, checkRounded, checkSolset, checkTree, curveSolution, isBlankCoef, isSolsetExtra, isSolsetLine, isSolsetMode, roundedText, setCurveGrid, setCurveWindow, solsetParts, treePick } from "@schule/luecken/src/content/formats";

/** Alles, was im Inhalt eine Eingabe ist – in fester Reihenfolge. */
export type AnyGap =
  | InlineGap
  | BarGap
  | PointGap
  | ShadeGap
  | GridPointGap
  | AngleGap
  | CircleGap
  | PieGap
  | StripGap
  | CurveGap
  | SliderGap
  | UnitPointGap
  | HistGap
  | BoxplotGap
  | KontenGap
  | KaestchenGap
  | FreitextGap
  | KisatzGap
  | KettenbauGap
  | GroesseGap
  | UmstellenGap
  | KraftGap
  | ZeigerGap
  | FeldGap
  | DreifingerGap
  | MagnetGap
  | SchattenGap
  | MondGap
  | ElektronenkreisGap
  | LadungGap
  | SankeyGap
  | OptikbankGap
  | ElektromagnetGap
  | SchaltGap
  | StrahlGap
  | Extract<Content, { t: "choice" }>
  | Extract<Content, { t: "sort" }>
  | Extract<Content, { t: "match" }>
  | EqChain;

const isGap = (part: unknown): part is NumberGap | InlineGap =>
  typeof part === "object" && part !== null && "gap" in part;

/** Zähler/Nenner eines Bruchs mit optionalem Ganzen, dessen Lösung eine ganze Zahl ist: bei „Lösung zeigen“ leer */
const blankSolution = new WeakSet<NumberGap>();
export const isBlankInSolution = (gap: NumberGap) => blankSolution.has(gap) || isSolsetExtra(gap) || isBlankCoef(gap);

/** Lücken in Stellenwerttafeln und Rechenschemas (dort passt der Hinweis zur führenden Null) */
export const digitTableGaps = new WeakSet<NumberGap>();

/** Punkte auf Kästchenpapier (y nach unten): dort gibt es keinen Hinweis „erst x, dann y“ */
const latticePoints = new WeakSet<GridPointGap>();

const gcdOf = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdOf(b, a % b));

/**
 * Bruch als Ganzes prüfen (Zähler/Nenner und ggf. Ganze sind Lücken):
 * - whole mit optional: leer = 0; 7/4 und 1 3/4 sind beide richtig (außer mixed verlangt die gemischte Zahl)
 * - reduce: wertgleich, aber nicht gekürzt → Anmerkung/Fehler
 * Wertgleich und keine Formanforderung verletzt → alle Felder richtig; nicht wertgleich → alle Felder falsch.
 */
function checkFraction(frac: FracInline, indexOf: Map<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]) {
  const { whole, num, den, reduce, mixed } = frac.frac;
  if (typeof num !== "object" || typeof den !== "object") return;
  const wholeGap = typeof whole === "object" ? whole : null;
  // Pflicht-Ganzes, Zähler/Nenner optional (Lösung ist eine natürliche Zahl): „6/6“ statt 1, „0/45“ statt 0 nach dem Wert prüfen
  if (wholeGap && !wholeGap.optional && num.optional && den.optional && num.answer === 0) {
    const ni0 = indexOf.get(num), di0 = indexOf.get(den), wi0 = indexOf.get(wholeGap);
    if (ni0 === undefined || di0 === undefined || wi0 === undefined) return;
    const text = (index: number) => { const input = inputs[index]; return input?.kind === "number" ? input.text.trim() : ""; };
    if (!text(ni0) && !text(di0)) return; // nur das Ganze: Einzelbewertung
    const n0 = parseNumber(text(ni0)), d0 = parseNumber(text(di0));
    const w0 = text(wi0) ? parseNumber(text(wi0)) : 0;
    if (n0 === null || d0 === null || d0 === 0 || w0 === null) return;
    const value = w0 < 0 ? w0 - n0 / d0 : w0 + n0 / d0;
    if (same(value, wholeGap.answer)) for (const index of [ni0, di0, wi0]) verdicts[index] = { status: "remark", message: "Stimmt – das ist eine ganze Zahl. Schreib sie ohne Bruch.", code: "bruch.ganze-zahl" };
    return;
  }
  if (!reduce && !mixed && !wholeGap?.optional) return;
  const ni = indexOf.get(num), di = indexOf.get(den);
  const wi = wholeGap ? indexOf.get(wholeGap) : undefined;
  if (ni === undefined || di === undefined || (wholeGap && wi === undefined)) return;
  const read = (index: number) => { const input = inputs[index]; return input?.kind === "number" ? parseNumber(input.text) : null; };
  const n = read(ni), d = read(di);
  const wRaw = wi !== undefined ? read(wi) : null;
  const wAns0 = wholeGap ? wholeGap.answer : typeof whole === "number" ? whole : 0;
  // gemischte Zahl mit Vorzeichen: −1 1/4 = −(1·4 + 1)/4 (das Minus am Ganzen gilt für die ganze Zahl)
  const mixedValue = (whole: number, n: number, d: number) => (whole < 0 ? -(-whole * d + n) : whole * d + n);
  const textOf = (index: number) => { const input = inputs[index]; return input?.kind === "number" ? input.text.trim() : ""; };
  // nur das Ganze ausgefüllt (Zähler und Nenner leer): richtig, wenn das Ergebnis diese ganze Zahl ist
  if (wholeGap?.optional && wi !== undefined && !textOf(ni) && !textOf(di)) {
    if (wRaw === null) return;
    const ok = same(wRaw * den.answer, mixedValue(wAns0, num.answer, den.answer));
    for (const index of [ni, di, wi]) verdicts[index] = ok ? { status: "ok" } : { status: "error" };
    return;
  }
  if (n === null || d === null || d === 0) return; // leer bzw. unlesbar: Einzelbewertung bleibt
  if (wi !== undefined && wRaw === null && !(wholeGap!.optional && inputs[wi]?.kind === "number" && !(inputs[wi] as { text: string }).text.trim())) return;
  const w = wRaw ?? (typeof whole === "number" ? whole : 0);
  const wAns = wAns0;
  const own = mixedValue(w, n, d), ownDen = d;
  const want = mixedValue(wAns, num.answer, den.answer), wantDen = den.answer;
  const fields = [ni, di, ...(wi !== undefined ? [wi] : [])];
  const setAll = (verdict: GapVerdict) => { for (const index of fields) verdicts[index] = verdict; };
  if (!same(own * wantDen, want * ownDen)) {
    // falscher Wert: alle Felder, die einzeln „richtig“ wirkten, ebenfalls falsch (gezielte Hinweise bleiben)
    if (wholeGap?.optional) for (const index of fields) if (verdicts[index].status !== "error") verdicts[index] = { status: "error" };
    return;
  }
  if (same(w, wAns) && same(n, num.answer) && same(d, den.answer)) return; // genau die Musterform
  // Ergebnis ist eine ganze Zahl, aber als Bruch geschrieben (z. B. 16/4)
  if ((mixed || reduce) && wholeGap?.optional && num.answer === 0 && !same(d, 1) && same(own / ownDen, Math.round(own / ownDen))) {
    setAll((mixed ?? reduce) === "remark" ? { status: "remark", message: "Stimmt – das ist eine ganze Zahl." } : { status: "error", message: "Das ist eine ganze Zahl – schreib sie ohne Bruch." });
    return;
  }
  if (mixed && wholeGap && Math.abs(n) >= Math.abs(d)) {
    setAll(mixed === "remark" ? { status: "remark", message: "Stimmt – schreibe als gemischte Zahl." } : { status: "error", message: "Schreibe als gemischte Zahl." });
    return;
  }
  if (reduce && Number.isInteger(n) && Number.isInteger(d) && gcdOf(Math.abs(n), Math.abs(d)) !== 1) {
    setAll(reduce === "remark" ? { status: "remark", message: "Stimmt – kürze noch vollständig." } : { status: "error", message: "Kürze noch vollständig." });
    return;
  }
  setAll({ status: "ok" });
}

/** Alle Bruch-Inlines im Fließtext und in Tabellen */
function fractionsOf(content: readonly Content[]): FracInline[] {
  const out: FracInline[] = [];
  const scan = (parts: readonly unknown[]) => { for (const part of parts) if (part && typeof part === "object" && "frac" in part) out.push(part as FracInline); };
  const tree = (branches: readonly TreeBranch[]) => { for (const branch of branches) { scan(branch.p ?? []); scan(branch.label); if (branch.children) tree(branch.children); scan(branch.end ?? []); } };
  for (const node of content) {
    // kaputter Knoten (fehlende Liste o. Ä.): trägt keine Brüche bei; checkStep meldet ihn über stepBroken
    const before = out.length;
    try {
      if (node.t === "text") scan(node.parts);
      else if (node.t === "table") { node.head?.forEach(scan); node.rows.forEach((row) => row.forEach(scan)); }
      else if (node.t === "fourfold") node.cells.forEach((row) => row.forEach(scan));
      else if (node.t === "tree") tree(node.children);
    } catch { out.length = before; }
  }
  return out;
}

/** Sammelt alle Lücken eines Schritts in Lesereihenfolge. Die Oberfläche nummeriert genauso. */
export function collectGaps(step: Pick<Step, "content">): AnyGap[] {
  return collectInfo(step).gaps;
}

/** Ob ein Knoten des Schritts kaputt ist (z. B. Tabelle ohne rows): so ein Schritt lässt sich nicht prüfen und gilt nie als richtig */
export function stepBroken(step: Pick<Step, "content">): boolean {
  return collectInfo(step).broken;
}

function collectInfo(step: Pick<Step, "content">): { gaps: AnyGap[]; broken: boolean } {
  const gaps: AnyGap[] = [];
  let broken = false;
  const inline = (parts: readonly (Inline | NumberGap | string | null)[]) => {
    for (const part of parts) {
      if (isGap(part)) gaps.push(part);
      else if (part && typeof part === "object" && "frac" in part) {
        const { whole, num, den } = part.frac;
        if (isGap(whole) && whole.gap === "number" && whole.optional && isGap(num) && num.gap === "number" && num.answer === 0 && isGap(den) && den.gap === "number") {
          blankSolution.add(num);
          blankSolution.add(den);
        }
        for (const piece of [whole, num, den]) if (isGap(piece)) gaps.push(piece);
      } else if (part && typeof part === "object" && "pow" in part) {
        for (const piece of [part.pow.base, part.pow.exp]) if (isGap(piece)) gaps.push(piece);
      }
    }
  };
  for (const node of step.content) {
    // kaputter Knoten (z. B. Werkstatt-Entwurf mit fehlender Liste): trägt keine Felder bei, statt die ganze Seite abstürzen zu
    // lassen – die Fehlergrenze der Darstellung zeigt dort den Hinweis
    const before = gaps.length;
    try { collectNode(node); } catch { gaps.length = before; broken = true; }
  }
  // Zahlenfeld ohne Zahl als Lösung (Werkstatt-Entwurf): lässt sich nie richtig lösen – der Schritt gilt als kaputt
  if (gaps.some((gap) => (gap as { gap?: unknown }).gap === "number" && !Number.isFinite((gap as { answer?: unknown }).answer))) broken = true;
  return { gaps, broken };

  function collectNode(node: Step["content"][number]): void {
    switch (node.t) {
      case "text": inline(node.parts); break;
      case "math": normalizeMathGroups(node); for (const slot of node.slots ?? []) gaps.push(slot); break;
      case "table":
        node.head?.forEach(inline);
        node.rows.forEach((row) => row.forEach(inline));
        break;
      case "placevalue":
        node.rows.forEach((row) => row.forEach((cell) => { if (isGap(cell) && cell.gap === "number") digitTableGaps.add(cell); }));
        node.rows.forEach(inline);
        break;
      case "crossnumber": node.cells.forEach(inline); break;
      case "column":
        node.rows.forEach((row) => row.cells.forEach((cell) => { if (isGap(cell) && cell.gap === "number") digitTableGaps.add(cell); }));
        node.rows.forEach((row) => inline(row.cells));
        break;
      case "lattice": {
        // Gittermethode: Kästchen zeilenweise (Zehner, Einer), dann die Diagonalen von rechts unten (Übertrag, Ergebnisziffer)
        const cells = [...node.cells.flatMap((row) => row.flatMap((cell) => [cell.tens, cell.ones])), ...node.diag.flatMap((digit, k) => [node.carries?.[k] ?? null, digit])];
        for (const cell of cells) if (isGap(cell) && cell.gap === "number") digitTableGaps.add(cell);
        inline(cells);
        break;
      }
      case "tally": for (const row of node.rows) if (typeof row.count === "object") gaps.push(row.count); break;
      case "bars": for (const value of node.values) if (typeof value === "object") gaps.push(value); break;
      case "numberline":
        node.labelGaps?.forEach((item) => gaps.push(item.gap));
        if (node.point) gaps.push(node.point);
        break;
      case "grid":
        if (node.shade) gaps.push(node.shade);
        node.place?.forEach((item) => { latticePoints.add(item); gaps.push(item); });
        break;
      case "coord": {
        node.compass?.forEach((item) => gaps.push(item));
        node.place?.forEach((item) => gaps.push(item));
        const window: [number, number, number, number] = [node.xMin ?? 0, node.xMax, node.yMin ?? 0, node.yMax];
        node.draw?.forEach((item) => { setCurveWindow(item, window); setCurveGrid(item, node.xStep ?? 1, node.yStep ?? 1); gaps.push(item); });
        node.sliders?.forEach((item) => gaps.push(item));
        node.slopes?.forEach((item) => { for (const label of [item.dxLabel, item.dyLabel]) if (label && typeof label === "object") gaps.push(label); });
        node.labelGaps?.forEach((item) => gaps.push(item.gap));
        break;
      }
      case "solset": { const parts = solsetParts(node); gaps.push(...parts.fields, parts.mode, ...parts.line); break; }
      case "tree": {
        const walk = (branches: readonly TreeBranch[]) => {
          for (const branch of branches) {
            inline(branch.p ?? []);
            inline(branch.label);
            if (branch.children) walk(branch.children);
            inline(branch.end ?? []);
          }
        };
        walk(node.children);
        const pick = treePick(node);
        if (pick) gaps.push(pick);
        break;
      }
      case "fourfold": node.cells.forEach((row) => row.forEach(inline)); break;
      case "unitcircle": if (node.point) gaps.push(node.point); break;
      case "hist": node.gaps?.forEach((item) => gaps.push(item.gap)); if (node.draw) gaps.push(node.draw); break;
      case "boxplot": if (node.draw) gaps.push(node.draw); break;
      case "konten": node.stellen.forEach((stelle) => { if (stelle.draw) gaps.push(stelle.draw); }); break;
      case "kaestchen": if (node.draw) gaps.push(node.draw); break;
      case "kettenbau": gaps.push(node.draw); break;
      case "groesse": gaps.push(node.draw); break;
      case "umstellen": gaps.push(node.draw); break;
      case "kraftpfeile": case "zeiger": case "feldlinien": if (node.draw) gaps.push(node.draw); break;
      case "dreifinger": gaps.push(node.draw); break;
      case "magnete": case "schatten": case "mond": case "elektronenkreis": case "ladung": case "sankey": case "optikbank": case "elektromagnet": if (node.draw) gaps.push(node.draw); break;
      case "schaltplan": case "strahlengang": if (node.draw) gaps.push(node.draw); break;
      case "figure":
        if (node.angle) gaps.push(node.angle);
        node.compass?.forEach((item) => gaps.push(item));
        node.place?.forEach((item) => gaps.push(item));
        break;
      case "pie": case "strip": if (node.draw) gaps.push(node.draw); break;
      case "choice": case "sort": case "match": case "eqchain": gaps.push(node); break;
      case "freitext": case "kisatz": gaps.push(node.draw); break;
      case "opchain": gaps.push(...opchainGaps(node)); break;
      case "flow": gaps.push(...flowGaps(node)); break;
      case "map": case "clock": case "wheel": case "image": case "balance": case "coord3": case "share": case "constr": case "chance": case "dist": case "arrowdiag": case "sketch": case "solid3d": case "figrow": case "object": case "bewegung": case "skala": case "sim": case "lampen": case "magnetszene": case "strombild": case "typenschild": case "optikbild": break;
    }
  }
}

export function gapKind(gap: AnyGap): GapInput["kind"] {
  return "gap" in gap ? gap.gap : gap.t;
}

export function emptyInput(gap: AnyGap): GapInput {
  if ("gap" in gap) {
    switch (gap.gap) {
      case "number": return { kind: "number", text: "" };
      case "select": return { kind: "select", index: isSolsetMode(gap) ? 0 : null };
      case "bar": return { kind: "bar", value: null };
      case "point": return { kind: "point", value: null };
      case "shade": return { kind: "shade", cells: [] };
      case "gridpoint": return { kind: "gridpoint", value: null };
      case "term": return { kind: "term", text: "" };
      case "equation": return { kind: "equation", text: "" };
      case "interval": return { kind: "interval", text: "" };
      case "angle": return { kind: "angle", value: null };
      case "circle": return { kind: "circle", value: null };
      case "pie": return { kind: "pie", values: null };
      case "strip": return { kind: "strip", values: null };
      case "curve": return { kind: "curve", points: [], level: null };
      case "slider": return { kind: "slider", value: null };
      case "unitpoint": return { kind: "unitpoint", value: null };
      case "hist": return { kind: "hist", values: gap.answer.map(() => null) };
      case "boxplot": return { kind: "boxplot", values: null };
      case "konten": return { kind: "konten", values: gap.accounts.map(() => null) };
      case "kaestchen": return { kind: "kaestchen", cells: Array.from({ length: gap.n }, () => 0) };
      case "freitext": return { kind: "freitext", text: "" };
      case "kisatz": return { kind: "kisatz", text: "" };
      case "kettenbau": return { kind: "kettenbau", ...kettenLeer(gap) };
      case "groesse": return { kind: "groesse", value: "", unit: "" };
      case "umstellen": return { kind: "umstellen", text: "" };
      case "kraftpfeile": return kraftLeer(gap);
      case "zeiger": return zeigerLeer(gap);
      case "feldlinien": return feldLeer(gap);
      case "dreifinger": return dreifingerLeer(gap);
      case "magnete": return magnetLeer(gap);
      case "schatten": return schattenLeer();
      case "mond": return mondLeer();
      case "elektronenkreis": return elektronenkreisLeer(gap);
      case "ladung": return ladungLeer(gap);
      case "sankey": return sankeyLeer();
      case "optikbank": return optikbankLeer();
      case "elektromagnet": return elektromagnetLeer();
      case "schaltplan": return schaltLeer(gap);
      case "strahlengang": return strahlLeer(gap);
    }
  }
  switch (gap.t) {
    case "choice": return { kind: "choice", indices: [] };
    case "sort": return { kind: "sort", order: [] };
    case "match": return { kind: "match", pairs: gap.left.map(() => null) };
    case "eqchain": return emptyChainInput();
  }
}

/** Die richtige Eingabe (für „Lösung zeigen“ und Selbsttests). */
export function solutionInput(gap: AnyGap): GapInput {
  if ("gap" in gap) {
    switch (gap.gap) {
      case "number": if (gap.free && gap.sample !== undefined && !gap.blank) return { kind: "number", text: String(gap.sample) };
        return { kind: "number", text: gap.blank || gap.free || isBlankInSolution(gap) || (gap.optional && gap.answer === 0 && !isSolsetLine(gap)) ? "" : gap.money ? formatMoney(gap.answer) : gap.round !== undefined ? roundedText(gap.answer, gap.round) : formatInput(shownAnswer(gap)) };
      case "select": return { kind: "select", index: gap.answer };
      case "bar": return { kind: "bar", value: gap.answer };
      case "point": return { kind: "point", value: gap.answer };
      case "shade": return { kind: "shade", cells: (gap.exact ?? gap.cells.slice(0, gap.answer)).map(([x, y]) => [x, y] as Pt) };
      case "gridpoint": return { kind: "gridpoint", value: [...gap.answer] as [number, number] };
      case "term": return { kind: "term", text: termInputText(gap.answer) };
      case "equation": return { kind: "equation", text: termInputText(gap.answer) };
      case "interval": return { kind: "interval", text: intervalInputText(gap.answer) };
      case "angle": return { kind: "angle", value: gap.answer };
      case "circle": return { kind: "circle", value: { center: [gap.center[0], gap.center[1]], r: gap.r } };
      case "pie": return { kind: "pie", values: [...gap.answer] };
      case "strip": return { kind: "strip", values: [...gap.answer] };
      case "curve": { const solution = curveSolution(gap); return { kind: "curve", points: solution.points, level: solution.level }; }
      case "slider": return { kind: "slider", value: gap.answer };
      case "unitpoint": return { kind: "unitpoint", value: gap.answer };
      case "hist": return { kind: "hist", values: [...gap.answer] };
      case "boxplot": return { kind: "boxplot", values: boxAnswer(gap) };
      case "konten": return { kind: "konten", values: kontenSolution(gap) };
      case "kaestchen": return { kind: "kaestchen", cells: kaestchenSolution(gap) };
      case "freitext": return freitextLoesung(gap);
      case "kisatz": return kisatzLoesung(gap);
      case "kettenbau": return { kind: "kettenbau", ...kettenSolution(gap) };
      case "groesse": return groesseSolution(gap);
      case "umstellen": return umstellenSolution(gap);
      case "kraftpfeile": return kraftSolution(gap);
      case "zeiger": return zeigerSolution(gap);
      case "feldlinien": return feldSolution(gap);
      case "dreifinger": return dreifingerSolution(gap);
      case "magnete": return magnetSolution(gap);
      case "schatten": return schattenSolution(gap);
      case "mond": return mondSolution(gap);
      case "elektronenkreis": return elektronenkreisSolution(gap);
      case "ladung": return ladungSolution(gap);
      case "sankey": return sankeySolution(gap);
      case "optikbank": return optikbankSolution(gap);
      case "elektromagnet": return elektromagnetSolution(gap);
      case "schaltplan": return schaltSolution(gap);
      case "strahlengang": return strahlSolution(gap);
    }
  }
  switch (gap.t) {
    case "choice": return { kind: "choice", indices: [...gap.answer] };
    case "sort": return { kind: "sort", order: [...gap.answer] };
    case "match": return { kind: "match", pairs: [...gap.answer] };
    case "eqchain": return chainSolutionInput(gap);
  }
}

// ---------------------------------------------------------------------------
// Zahlen

/** absolute Toleranz einer Zahlenlücke: tolerance, sonst relTolerance · |answer| */
function numberTolerance(gap: NumberGap): number | undefined {
  if (gap.tolerance !== undefined) return gap.tolerance;
  return gap.relTolerance ? gap.relTolerance * Math.abs(gap.answer) : undefined;
}

/**
 * Musterlösung zum Zeigen: bei Toleranz sinnvoll gerundet (1,666667 mit ±0,05 → 1,67) – bleibt innerhalb der Toleranz.
 */
export function shownAnswer(gap: NumberGap): number {
  const tolerance = numberTolerance(gap);
  if (!tolerance || tolerance <= 0) return gap.answer;
  const digits = Math.max(0, Math.ceil(-Math.log10(tolerance) - 1e-9));
  return Number(gap.answer.toFixed(Math.min(digits, 10)));
}

/** Deutsche Schreibweise: schmale Leerzeichen ab 5 Stellen, Komma. */
export function formatNumber(value: number): string {
  const [int, frac] = String(Math.abs(value)).split(".");
  const grouped = int.length > 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : int;
  return (value < 0 ? "−" : "") + grouped + (frac ? "," + frac : "");
}

/** Wie ein Kind die Zahl eintippen würde (ohne Gruppierung). */
export function formatInput(value: number): string {
  return String(value).replace(".", ",");
}

/** Geldbetrag mit zwei Nachkommastellen, wie getippt („1,50“) */
export function formatMoney(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

/** Liest eine Eingabe: Leerzeichen/Punkte als Tausendertrenner, Komma als Dezimaltrenner. */
/** echte Tausendergruppen „1.000“, „12.500“ (keine führende 0); „0.098“, „3.5“ sind Dezimalzahlen mit Punkt */
export const THOUSANDS = /^-?[1-9]\d{0,2}(\.\d{3})+$/;
/** Dezimalpunkt statt Komma („0.098“, „3.5“) – wird wie ein Komma gelesen */
const UNIT_NOTE = "Lass die Einheit weg – sie steht schon dahinter.";
/** eine Einheit: Buchstaben/€ (auch °C), optional hoch 2/3; mehrere mit / oder · („km/h“, „N·m“) */
const UNIT_PART = "(?:[A-Za-zÄÖÜäöüµμΩ€$]+|°[CF])(?:\\^?[23²³])?";
const UNIT_RE = new RegExp(`^([-−+]?\\s*\\d[\\d\\s  .,]*?)\\s*(${UNIT_PART}(?:\\s*[/·*]\\s*${UNIT_PART})*)\\.?$`);

/** „12 m“ → { number: "12", unit: "m" }; null, wenn kein Zahl-mit-Einheit-Text (nur „°“ und „%“ werden eigens behandelt) */
export function splitUnit(text: string): { number: string; unit: string } | null {
  const match = UNIT_RE.exec(text.trim());
  if (!match) return null;
  const number = match[1].trim().replace(/^\+\s*/, "");
  return parseNumber(number) === null ? null : { number, unit: match[2] };
}

/** Vergleichsschlüssel einer Einheit: ohne Leerzeichen, klein, „m^2“/„m2“ → „m²“, „*“ → „·“ */
export const unitKey = (unit: string) => unit.replace(/[\s  ]/g, "").toLowerCase().replace(/\^?2(?![\d])/g, "²").replace(/\^?3(?![\d])/g, "³").replace(/\*/g, "·");

/** genau ein Punkt mit genau drei Ziffern dahinter („1.386“, „−12.500“): Tausender- oder Dezimalpunkt? (siehe checkNumber) */
export const ambiguousPoint = (text: string) => /^-?[1-9]\d{0,2}\.\d{3}$/.test(text.replace(/[\s  ]/g, "").replace("−", "-"));
export const decimalPoint = (text: string) => { const t = text.replace(/[\s  ]/g, "").replace("−", "-"); return !t.includes(",") && /^-?\d+\.\d+$/.test(t) && !THOUSANDS.test(t); };
export function parseNumber(text: string): number | null {
  let cleaned = text.replace(/[\s  ]/g, "").replace("−", "-").replace(/°$/, ""); // „90°“: Gradzeichen am Ende ignorieren
  if (!cleaned) return null;
  cleaned = cleaned.replace(/^(-?)([.,])(?=\d)/, "$10$2"); // „,5“ / „.5“ ohne führende Null wie „0,5“ lesen
  if (cleaned.includes(",")) cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  else if (THOUSANDS.test(cleaned)) cleaned = cleaned.replace(/\./g, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  return Number(cleaned);
}

const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/** allgemeine Erklärung für „10-/100-/1000-mal zu groß/klein“ */
const FACTOR_WHY = "Deine Ziffern stimmen, aber sie stehen an der falschen Stelle: Es ist eine Null zu viel oder zu wenig dabei, oder das Komma ist verrutscht. Das passiert oft beim Umrechnen von Einheiten oder wenn man Stellen vergisst. Prüfe, welcher Stellenwert (Einer, Zehner, Hunderter …) an welcher Stelle stehen muss.";

/** Fehlerwert zur Eingabe: genau, innerhalb near, oder als Rundung/Abschneidung des Fehlerwerts auf die getippte
 *  Stellenzahl (0–3) – aber nie, wenn dieselbe Rundung/Abschneidung auch die Lösung ergibt (dann hat die Lösung Vorrang) */
function findMistake(gap: NumberGap, value: number, raw: string, answer = gap.answer): Mistake | undefined {
  const list = gap.mistakes;
  if (!list?.length) return undefined;
  const exact = list.find((item) => same(item.value, value));
  if (exact) return exact;
  const near = list.find((item) => item.near !== undefined && Math.abs(item.value - value) <= item.near + 1e-9);
  if (near) return near;
  const range = list.find((item) => (item.above && value > item.value + 1e-9) || (item.below && value < item.value - 1e-9));
  if (range && !same(value, answer)) return range;
  const decimals = (raw.replace(/[\s  °]/g, "").split(",")[1] ?? "").length;
  if (decimals > 3) return undefined;
  const f = 10 ** decimals;
  const rounded = (v: number) => Math.round(Number((v * f).toPrecision(12))) / f;
  const cut = (v: number) => (Math.sign(v) * Math.floor(Number((Math.abs(v) * f).toPrecision(12)))) / f;
  // ganze Zahlen zusätzlich höchstens 1 % Abweichung: „3“ ist keine Rundung von 2,5 im Sinne eines Fehlerwerts
  const hits = (v: number) => (same(rounded(v), value) || same(cut(v), value)) && (decimals > 0 || Math.abs(v - value) <= Math.abs(v) * 0.01 + 1e-12);
  if (hits(answer)) return undefined;
  return list.find((item) => !Number.isInteger(item.value * f) && hits(item.value));
}

function checkNumber(gap: NumberGap, text: string): GapVerdict {
  // Zwischenrechnung („144 + 0 + 25“): richtiger Wert = „Stimmt“, noch keine Zahl; sonst wie die Zahl mit diesem Wert bewertet
  if (isWork(gap) && isWorkExpr(text)) {
    const value = evalWork(text);
    if (value === null) return { status: "remark", message: "Die Rechnung ist noch nicht fertig geschrieben.", code: "zahl.rechnung" };
    const verdict = checkNumber(gap, workValueText(value));
    return verdict.status === "ok" ? { status: "remark", message: "Stimmt – rechne jetzt aus.", code: "zahl.zwischenrechnung" } : verdict;
  }
  // „+5“: führendes Plus wird still überlesen
  if (/^\+\s*\d/.test(text.trim())) return checkNumber(gap, text.trim().replace(/^\+\s*/, ""));
  // „24 %“ / „24%“: steht am Feld schon eine %-Einheit, zählt die Zahl (Hinweis trotz richtig); sonst Anmerkung ohne Versuch
  const percent = text.trim().match(/^(.*\d)\s*%$/);
  if (percent) {
    if (!gap.unit?.includes("%")) return { status: "remark", message: "Lass das %-Zeichen weg.", code: "zahl.prozentzeichen" };
    const verdict = checkNumber(gap, percent[1]);
    return verdict.status === "ok" && !verdict.note ? { ...verdict, note: "Lass das %-Zeichen weg – es steht schon am Feld." } : verdict;
  }
  // „12 m“, „3 cm²“, „9,1 LE“: Einheit mitgetippt. Passt sie zur Einheit am Feld, zählt die Zahl (richtig mit Hinweis);
  // sonst bzw. ohne Einheit am Feld nur eine Anmerkung (kostet keinen Versuch) – nie ein Fehlversuch wegen der Einheit.
  const typedUnit = splitUnit(text);
  if (typedUnit) {
    const fieldUnit = gap.unit ? unitKey(gap.unit) : "";
    if (fieldUnit && unitKey(typedUnit.unit) === fieldUnit) {
      const verdict = checkNumber(gap, typedUnit.number);
      return verdict.status === "ok" && !verdict.note ? { ...verdict, note: UNIT_NOTE } : verdict;
    }
    return { status: "remark", message: gap.unit ? `Lass die Einheit weg – am Feld steht schon „${gap.unit.trim()}“.` : "Schreib nur die Zahl, ohne Einheit.", code: "zahl.einheit" };
  }
  // „45°“ an einem Feld mit einer anderen Einheit (cm, €): Anmerkung; ohne Einheit am Feld (Grad in der Formel) wie bisher
  if (/\d\s*°\s*$/.test(text) && gap.unit && !gap.unit.includes("°")) {
    return { status: "remark", message: `Lass das Gradzeichen weg – am Feld steht schon „${gap.unit.trim()}“.`, code: "zahl.einheit" };
  }
  // „,5“: fehlende Null vor dem Komma ergänzen; bei richtiger Antwort kurzer Hinweis
  const bare =text.trim().replace("−", "-").match(/^(-?)\s*([.,]\d.*)$/);
  if (bare) {
    const verdict = checkNumber(gap, `${bare[1]}0${bare[2]}`);
    return verdict.status === "ok" && !verdict.note ? { ...verdict, note: "Schreibe die 0 vor dem Komma." } : verdict;
  }
  // „1.386“: Punkt mit genau drei Ziffern dahinter ist doppeldeutig (Tausenderpunkt 1 386 oder Dezimalpunkt 1,386).
  // Regel: Stimmt die Lesart als Tausenderpunkt, ist es richtig (wie bisher). Sonst entscheidet das Feld: Erwartet es eine
  // Dezimalzahl (Komma-Taste, Lösung nicht ganzzahlig oder Rundung auf Nachkommastellen), gilt der Punkt als Komma –
  // richtig nur mit dem Hinweis „Im Deutschen schreibt man ein Komma.“, falsch ohne irreführendes „1000-mal zu groß“.
  if (ambiguousPoint(text) && gap.accept === undefined) {
    const thousands = checkNumberRaw(gap, text);
    if (thousands.status === "ok") return thousands;
    const decimalField = !!gap.decimal || !Number.isInteger(gap.answer) || (gap.round ?? 0) > 0;
    if (!decimalField) return thousands;
    const verdict = checkNumberRaw(gap, text.trim().replace(".", ","));
    return verdict.status === "ok" && !verdict.note ? { ...verdict, note: "Im Deutschen schreibt man ein Komma." } : verdict;
  }
  // „0.098“: Punkt als Dezimaltrenner lesen; bei richtiger Antwort kurzer Hinweis
  if (decimalPoint(text)) {
    const verdict = checkNumberRaw(gap, text.trim().replace(".", ","));
    return verdict.status === "ok" && !verdict.note ? { ...verdict, note: "Im Deutschen schreibt man ein Komma." } : verdict;
  }
  return checkNumberRaw(gap, text);
}

function checkNumberRaw(gap: NumberGap, text: string): GapVerdict {
  const raw = text.trim();
  if (gap.free) return { status: "ok" };
  if (gap.optional && !raw) return { status: "ok" };
  if (gap.blank) {
    if (!raw) return { status: "ok" };
    if (gap.blankMistake) { const { open: _open, ...mistake } = gap.blankMistake; return { status: "error", ...mistake }; }
    if (gap.blankMessage) return { status: "error", message: gap.blankMessage };
    // Stellenwerttafel/Rechenschema: führende Null; sonst neutral
    if (!digitTableGaps.has(gap)) return { status: "error", message: "Dieses Feld bleibt leer." };
    return { status: "error", message: raw === "0" ? "Vor die erste Ziffer einer Zahl schreibt man keine 0 – lass das Feld leer." : "In dieses Feld gehört keine Ziffer." };
  }
  if (!raw) return gap.ifEmpty ? { status: "empty", ...gap.ifEmpty } : { status: "empty" };
  if (raw === "-" || raw === "−") return { status: "remark", message: "Hinter dem Minus fehlt noch die Zahl." };
  if (raw.endsWith(",")) return { status: "remark", message: "Hinter dem Komma fehlt noch etwas – oder lass das Komma weg." };
  // „3/4“ (z. B. eingefügt): im Zahlfeld als Dezimalzahl verlangt – Anmerkung statt „falsch“
  if (/^[-−]?\d+\s*\/\s*\d+$/.test(raw)) return { status: "remark", message: "Gib die Zahl als Dezimalzahl ein.", code: "zahl.bruch" };
  const value = parseNumber(raw);
  if (value === null) return { status: "error" };
  if (gap.accept !== undefined) {
    if (/^[-−]?0\d/.test(raw.replace(/\s/g, ""))) return { status: "remark", message: "Lass die Null am Anfang weg." };
    const mistake = gap.mistakes?.find((item) => same(item.value, value) || (item.near !== undefined && Math.abs(item.value - value) <= item.near + 1e-9));
    if (mistake) return fromMistake(mistake);
    return evaluateCondition(gap.accept, value) ? { status: "ok" } : { status: "error", message: "Diese Zahl erfüllt die Bedingung nicht." };
  }
  if (gap.round !== undefined) {
    // Fehlerwerte zuerst (auch wenn sie in der Toleranz für Zwischenrundung lägen), gerundet auf dieselbe Stelle
    const want = Number(roundedText(gap.answer, gap.round).replace(",", "."));
    // Schutz wie in findMistake: ist die Eingabe eine (gröbere) Rundung/Abschneidung der Lösung (2,8 → „3“), gilt „Runde auf …“
    const typed = (raw.replace(/[\s  °]/g, "").split(",")[1] ?? "").length;
    const coarseOfAnswer = typed < gap.round && (same(value, Math.round(Number((gap.answer * 10 ** typed).toPrecision(12))) / 10 ** typed) || same(value, (Math.sign(gap.answer) * Math.floor(Number((Math.abs(gap.answer) * 10 ** typed).toPrecision(12)))) / 10 ** typed));
    if (!same(value, want)) {
      // bei zu grober Rundung der Lösung nur Anmerkungs-Fehlerwerte (vom Autor gewollt), sonst „Runde auf …“
      const early = gap.mistakes?.find((item) => (!coarseOfAnswer || item.remark) && (same(value, item.value) || same(value, Number(roundedText(item.value, gap.round!).replace(",", ".")))) && !same(Number(roundedText(item.value, gap.round!).replace(",", ".")), want));
      // Eingabe innerhalb der Rundungstoleranz der Lösung: Fehlerwert höchstens als Anmerkung (kein Versuchsverlust)
      const slack = (gap.roundSlack ?? 0) * 10 ** -gap.round + 1e-9;
      if (early) return Math.abs(value - want) <= slack ? { ...fromMistake(early), status: "remark", message: early.message } : fromMistake(early);
    }
    const rounded = checkRounded(gap as NumberGap & { round: number }, raw, value);
    if (rounded) return rounded;
    const mistake = findMistake(gap, value, raw);
    if (mistake) return Math.abs(value - want) <= (gap.roundSlack ?? 0) * 10 ** -gap.round + 1e-9 ? { ...fromMistake(mistake), status: "remark", message: mistake.message } : fromMistake(mistake);
    if (want !== 0 && same(value, -want)) return { status: "error", message: "Achte auf das Vorzeichen.", code: "vorzeichen" };
    for (const factor of [10, 100, 1000]) {
      if (Math.abs(value - want * factor) <= Math.abs(want * factor) * 1e-3) return { status: "error", message: `Deine Zahl ist ${factor}-mal zu groß.`, why: FACTOR_WHY };
      if (Math.abs(value * factor - want) <= Math.abs(want) * 1e-3) return { status: "error", message: `Deine Zahl ist ${factor}-mal zu klein.`, why: FACTOR_WHY };
    }
    return { status: "error" };
  }
  { const tolerance = numberTolerance(gap);
  if (same(value, gap.answer) || (tolerance !== undefined && Math.abs(value - gap.answer) <= tolerance + 1e-9)) {
    if (/^[-−]0\d/.test(raw.replace(/\s/g, ""))) return { status: "remark", message: "Richtig – aber lass die Null am Anfang weg." };
    if (value === 0 && /^[-−]/.test(raw)) return { status: "remark", message: "Richtig – aber die Null hat kein Vorzeichen." };
    if (/^0\d/.test(raw.replace(/[\s ]/g, ""))) return { status: "remark", message: "Richtig – aber lass die Null am Anfang weg." };
    return { status: "ok" };
  } }
  const mistake = findMistake(gap, value, raw);
  if (mistake) return fromMistake(mistake);
  if (gap.answer !== 0 && same(value, -gap.answer)) return { status: "error", message: "Achte auf das Vorzeichen.", why: "Der Betrag deiner Zahl passt, nur das Vorzeichen nicht. Überlege, ob das Ergebnis links oder rechts von 0 auf der Zahlengeraden liegt." };
  if (gap.answer !== 0 && value !== 0) {
    for (const factor of [10, 100, 1000]) {
      if (same(value, gap.answer * factor)) return { status: "error", message: `Deine Zahl ist ${factor}-mal zu groß.`, why: FACTOR_WHY };
      if (same(value * factor, gap.answer)) return { status: "error", message: `Deine Zahl ist ${factor}-mal zu klein.`, why: FACTOR_WHY };
    }
  }
  return { status: "error" };
}

export function checkGap(gap: AnyGap, input: GapInput): GapVerdict {
  if ("gap" in gap) {
    switch (gap.gap) {
      case "number": return input.kind === "number" ? checkNumber(gap, input.text) : { status: "error" };
      case "select": {
        if (input.kind !== "select") return { status: "error" };
        if (input.index === null) return { status: "empty" };
        if (input.index === gap.answer || gap.accept?.includes(input.index)) return { status: "ok" };
        const mistake = gap.mistakes?.find((item) => item.option === input.index);
        return mistake ? fromMistake(mistake) : { status: "error" };
      }
      case "bar":
        if (input.kind !== "bar") return { status: "error" };
        if (input.value === null) return { status: "empty" };
        if (same(input.value, gap.answer)) return { status: "ok" };
        { const mistake = gap.mistakes?.find((item) => same(item.value, input.value!)); if (mistake) return fromMistake(mistake); }
        return { status: "error" };
      case "point":
        if (input.kind !== "point") return { status: "error" };
        if (input.value === null) return { status: "empty" };
        if (Math.abs(input.value - gap.answer) <= gap.tolerance + 1e-9) return { status: "ok" };
        { const mistake = gap.mistakes?.find((item) => Math.abs(item.value - input.value!) <= gap.tolerance + 1e-9); if (mistake) return fromMistake(mistake); }
        return { status: "error" };
      case "shade": {
        if (input.kind !== "shade") return { status: "error" };
        if (input.cells.length === 0) return { status: "empty" };
        const allowed = new Set(gap.cells.map(([x, y]) => x + "," + y));
        const inside = new Set(input.cells.map(([x, y]) => x + "," + y).filter((key) => allowed.has(key)));
        if (inside.size !== input.cells.length) return { status: "error", message: "Färbe nur Kästchen innerhalb der Figur." };
        if (gap.exact) return checkExactShade(gap.exact, inside);
        if (inside.size === gap.answer) return { status: "ok" };
        { const mistake = gap.mistakes?.find((item) => item.count === inside.size); if (mistake) return fromMistake(mistake); }
        return { status: "error", message: inside.size > gap.answer ? "Du hast zu viele Kästchen gefärbt." : "Es fehlen noch Kästchen." };
      }
      case "gridpoint": {
        if (input.kind !== "gridpoint") return { status: "error" };
        const own = input.value;
        if (own === null) return { status: "empty" };
        const at = (p: readonly number[]) => (gap.tolerance ? Math.hypot(own[0] - p[0], own[1] - p[1]) <= gap.tolerance + 1e-9 : same(own[0], p[0]) && same(own[1], p[1]));
        if (at(gap.answer) || gap.accept?.some(at)) return { status: "ok" };
        if (gap.onLine) {
          const [a, b] = gap.onLine;
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const d = Math.abs((b[0] - a[0]) * (a[1] - own[1]) - (a[0] - own[0]) * (b[1] - a[1])) / len;
          if (d <= (gap.tolerance ?? 0.1) + 1e-9) return { status: "ok" };
        }
        { const mistake = gap.mistakes?.find((item) => at(item.at)); if (mistake) return fromMistake(mistake); }
        if (!latticePoints.has(gap) && same(own[0], gap.answer[1]) && same(own[1], gap.answer[0])) return { status: "error", message: "Erst nach rechts (x), dann nach oben (y).", why: "Du hast die beiden Koordinaten vertauscht. Die erste Zahl im Punkt gibt an, wie weit du nach rechts gehst (x-Achse), die zweite, wie weit nach oben (y-Achse)." };
        return { status: "error" };
      }
      case "term": return input.kind === "term" ? checkTerm(gap, input.text) : { status: "error" };
      case "equation": return input.kind === "equation" ? checkEquation(gap, input.text) : { status: "error" };
      case "interval": return input.kind === "interval" ? checkInterval(gap, input.text) : { status: "error" };
      case "angle": {
        if (input.kind !== "angle") return { status: "error" };
        if (input.value === null) return { status: "empty" };
        const tolerance = gap.tolerance ?? 2;
        const diff = (a: number, b: number) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return Math.min(d, 360 - d); };
        if (diff(input.value, gap.answer) <= tolerance + 1e-9) return { status: "ok" };
        if ((gap.either || gap.bothSides) && diff(input.value, 360 - gap.answer) <= tolerance + 1e-9) return { status: "ok" };
        if (gap.answer < 180 && gap.answer !== 90 && diff(input.value, 180 - gap.answer) <= tolerance + 1e-9) {
          return { status: "error", message: `Falsche Skala? Der Winkel soll ${gap.answer < 90 ? "spitz" : "stumpf"} sein.` };
        }
        return { status: "error" };
      }
      case "circle": {
        if (input.kind !== "circle") return { status: "error" };
        const own = input.value;
        if (own === null) return { status: "empty" };
        const centerOk = Math.hypot(own.center[0] - gap.center[0], own.center[1] - gap.center[1]) <= (gap.centerTolerance ?? 0) + 1e-6;
        const tolerance = gap.tolerance ?? 0.2;
        const lo = gap.okRange ? gap.okRange[0] : gap.rMin, hi = gap.okRange ? gap.okRange[1] : gap.rMax;
        const ranged = lo !== undefined || hi !== undefined;
        const radiusOk = ranged
          ? own.r >= (lo ?? 0) - 1e-6 && own.r <= (hi ?? Infinity) + 1e-6
          : Math.abs(own.r - gap.r) <= tolerance + 1e-6;
        if (centerOk && radiusOk) return { status: "ok" };
        if (!centerOk) return { status: "error", message: "Der Mittelpunkt des Kreises stimmt nicht." };
        if (ranged && own.r < (lo ?? 0) && gap.radiusLow) return { status: "error", message: gap.radiusLow };
        if (ranged && own.r > (hi ?? Infinity) && gap.radiusHigh) return { status: "error", message: gap.radiusHigh };
        return { status: "error", message: "Der Radius des Kreises stimmt nicht." };
      }
      case "curve": return checkCurve(gap, input);
      case "slider": {
        if (input.kind !== "slider") return { status: "error" };
        if (input.value === null) return { status: "empty" };
        if (Math.abs(input.value - gap.answer) <= (gap.tolerance ?? gap.step / 2) + 1e-9) return { status: "ok" };
        { const mistake = gap.mistakes?.find((item) => Math.abs(item.value - input.value!) <= (gap.tolerance ?? gap.step / 2) + 1e-9); if (mistake) return fromMistake(mistake); }
        if (gap.hintHigh && input.value > gap.answer) return { status: "error", message: gap.hintHigh, code: "regler.zu-gross" };
        if (gap.hintLow && input.value < gap.answer) return { status: "error", message: gap.hintLow, code: "regler.zu-klein" };
        return { status: "error", message: "Der Graph passt noch nicht – vergleiche mit der Vorgabe.", code: "regler.wert" };
      }
      case "unitpoint": {
        if (input.kind !== "unitpoint") return { status: "error" };
        if (input.value === null) return { status: "empty" };
        const diff = (a: number, b: number) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return Math.min(d, 360 - d); };
        // Standard: ± eine Rastung (5°) – ohne Winkelanzeige ist genauer nicht ablesbar
        const tol = (gap.tolerance ?? gap.snap ?? 5) + 1e-9;
        if ([gap.answer, ...(gap.accept ?? [])].some((w) => diff(input.value!, w) <= tol)) return { status: "ok" };
        if (diff(input.value, 180 - gap.answer) <= tol) return { status: "error", message: "An der y-Achse gespiegelt? Prüfe, in welchem Quadranten der Punkt liegt.", code: "ek.spiegel-y", tag: "gespiegelt" };
        if (diff(input.value, 360 - gap.answer) <= tol) return { status: "error", message: "An der x-Achse gespiegelt? Winkel werden gegen den Uhrzeigersinn gemessen.", code: "ek.spiegel-x", tag: "Drehsinn" };
        if (diff(input.value, 90 - gap.answer) <= tol) return { status: "error", message: "Sinus und Kosinus vertauscht? Der Winkel beginnt an der positiven x-Achse.", code: "ek.vertauscht", tag: "vertauscht" };
        if (diff(input.value, 180 + gap.answer) <= tol) return { status: "error", message: "Genau gegenüber? Prüfe, in welchem Quadranten der Punkt liegt.", code: "ek.punkt", tag: "gegenüber" };
        return { status: "error" };
      }
      case "hist": return input.kind === "hist" ? checkHistGap(gap, input.values) : { status: "error" };
      case "boxplot": return input.kind === "boxplot" ? checkBoxplotGap(gap, input.values) : { status: "error" };
      case "konten": return input.kind === "konten" ? checkKontenGap(gap, input.values) : { status: "error" };
      case "kaestchen": return input.kind === "kaestchen" ? checkKaestchenGap(gap, input.cells) : { status: "error" };
      case "freitext": return checkFreitext(gap, input);
      case "kisatz": return checkKisatz(gap, input);
      case "kettenbau": return input.kind === "kettenbau" ? checkKettenbauGap(gap, input.slots, input.arrows) : { status: "error" };
      case "groesse": return input.kind === "groesse" ? checkGroesseGap(gap, input.value, input.unit) : { status: "error" };
      case "umstellen": return input.kind === "umstellen" ? checkUmstellenGap(gap, input.text) : { status: "error" };
      case "kraftpfeile": return input.kind === "kraftpfeile" ? checkKraftGap(gap, input) : { status: "error" };
      case "zeiger": return input.kind === "zeiger" ? checkZeigerGap(gap, input) : { status: "error" };
      case "feldlinien": return input.kind === "feldlinien" ? checkFeldGap(gap, input) : { status: "error" };
      case "dreifinger": return input.kind === "dreifinger" ? checkDreifingerGap(gap, input) : { status: "error" };
      case "magnete": return input.kind === "magnete" ? checkMagnetGap(gap, input) : { status: "error" };
      case "schatten": return input.kind === "schatten" ? checkSchattenGap(gap, input) : { status: "error" };
      case "mond": return input.kind === "mond" ? checkMondGap(gap, input) : { status: "error" };
      case "elektronenkreis": return input.kind === "elektronenkreis" ? checkElektronenkreisGap(gap, input) : { status: "error" };
      case "ladung": return input.kind === "ladung" ? checkLadungGap(gap, input) : { status: "error" };
      case "sankey": return input.kind === "sankey" ? checkSankeyGap(gap, input) : { status: "error" };
      case "optikbank": return input.kind === "optikbank" ? checkOptikbankGap(gap, input) : { status: "error" };
      case "elektromagnet": return input.kind === "elektromagnet" ? checkElektromagnetGap(gap, input) : { status: "error" };
      case "schaltplan": return input.kind === "schaltplan" ? checkSchaltGap(gap, input) : { status: "error" };
      case "strahlengang": return input.kind === "strahlengang" ? checkStrahlGap(gap, input) : { status: "error" };
      case "pie": case "strip": {
        if (input.kind !== gap.gap) return { status: "error" };
        const total = gap.gap === "pie" ? 360 : 100;
        const own = (input as { values: number[] | null }).values ?? startParts(gap.answer.length, total, partsSnap(gap), gap.answer);
        const tolerance = gap.tolerance ?? 0;
        const wrong = gap.answer.filter((value, index) => Math.abs((own[index] ?? 0) - value) > tolerance + 1e-9).length;
        if (wrong === 0) return { status: "ok" };
        return { status: "error", message: wrong === 1 ? "Ein Teil ist noch nicht richtig." : `${wrong} Teile sind noch nicht richtig.` };
      }
    }
  }
  switch (gap.t) {
    case "choice": {
      if (input.kind !== "choice") return { status: "error" };
      if (input.indices.length === 0) return { status: "empty" };
      // Auswahl ohne Wertung (Vorhersage): jede Wahl ist in Ordnung
      if (gap.free) return { status: "ok" };
      // egal-Optionen (Mehrfachauswahl): gewählt oder nicht gewählt, beides ist richtig
      const egal = gap.egal ?? [];
      const want = [...gap.answer].sort();
      const got = input.indices.filter((item) => !egal.includes(item)).sort();
      if (want.length === got.length && want.every((item, index) => item === got[index])) return { status: "ok" };
      { const mistake = gap.mistakes?.find((item) => got.includes(item.option) && !want.includes(item.option)); if (mistake) return fromMistake(mistake); }
      // Mehrfachauswahl: ein mistake an einer RICHTIGEN Option bedeutet „diese vergessen“ (z. B. Quadrat ist auch ein Rechteck)
      if (gap.multiple) { const missing = gap.mistakes?.find((item) => want.includes(item.option) && !got.includes(item.option)); if (missing) return fromMistake(missing); }
      if (gap.multiple && got.every((item) => want.includes(item))) return { status: "error", message: "Es gibt noch mehr richtige Antworten." };
      return { status: "error" };
    }
    case "sort": {
      if (input.kind !== "sort") return { status: "error" };
      if (input.order.length < gap.items.length) return { status: "empty" };
      if (sortMatches(gap, input.order)) return { status: "ok" };
      { const mistake = gap.mistakes?.find((item) => sortMatches({ ...gap, answer: item.order }, input.order)); if (mistake) return fromMistake(mistake); }
      if (gap.placeHints) {
        const same = (a: number, b: number) => { const g = gap.groups?.findIndex((group) => group.includes(a)) ?? -1; return a === b || (g >= 0 && gap.groups![g].includes(b)); };
        const wrong = input.order.findIndex((item, index) => !same(item, gap.answer[index]));
        const hint = wrong >= 0 ? gap.placeHints[wrong] : undefined;
        if (hint) return { status: "error", message: hint };
      }
      return { status: "error" };
    }
    case "match": {
      if (input.kind !== "match") return { status: "error" };
      if (input.pairs.some((item) => item === null)) return { status: "empty" };
      if (input.pairs.every((item, index) => item === gap.answer[index])) return { status: "ok" };
      { const mistake = gap.mistakes?.find((item) => input.pairs[item.left] === item.right && gap.answer[item.left] !== item.right); if (mistake) return fromMistake(mistake); }
      return { status: "error" };
    }
    case "eqchain": return checkChain(gap, input);
  }
}

/** Rastung beim Grenzenziehen (Kreis in Grad, Streifen in Prozent): snap, sonst passend zur Skala (5 % = 18°, 10°), sonst 5 */
export function partsSnap(gap: PieGap | StripGap): number {
  if (gap.snap) return gap.snap;
  if (gap.gap === "pie" && gap.scale === "percent") return 18;
  if (gap.gap === "pie" && gap.scale === "degree") return 10;
  return 5;
}

/**
 * Startzustand beim Kreis-/Streifendiagramm-Zeichnen: gleich große Teile, Grenzen auf das Raster gerundet.
 * Mit `answer`: Eine Startgrenze, die zufällig schon auf einer Soll-Grenze liegt, rückt um ein Rasterfeld weiter –
 * der Start verrät so keine richtige Grenze.
 */
export function startParts(n: number, total: number, snap: number, answer?: readonly number[]): number[] {
  const bounds = Array.from({ length: n + 1 }, (_, i) => (i === n ? total : Math.round((total * i) / n / snap) * snap));
  if (answer && answer.length === n) {
    const soll: number[] = [];
    let sum = 0;
    for (const value of answer.slice(0, -1)) soll.push((sum += value));
    const hit = (b: number) => soll.some((s) => Math.abs(s - b) < 1e-9);
    for (let i = 1; i < n; i++) {
      if (!hit(bounds[i])) continue;
      for (let k = 1; k <= n; k++) {
        const cand = [bounds[i] + k * snap, bounds[i] - k * snap].find((c) => c > bounds[i - 1] + 1e-9 && c < bounds[i + 1] - 1e-9 && !hit(c));
        if (cand !== undefined) { bounds[i] = Number(cand.toPrecision(12)); break; }
      }
    }
  }
  return bounds.slice(1).map((bound, i) => Number((bound - bounds[i]).toPrecision(12)));
}

/** Reihenfolge richtig? Gleichrangige Kärtchen (groups) dürfen untereinander vertauscht sein. */
export function sortMatches(gap: Extract<Content, { t: "sort" }>, order: readonly number[]): boolean {
  const groupOf = (item: number) => {
    const index = gap.groups?.findIndex((group) => group.includes(item)) ?? -1;
    return index >= 0 ? "g" + index : "i" + item;
  };
  return order.length === gap.answer.length && order.every((item, index) => groupOf(item) === groupOf(gap.answer[index]));
}

/** Verdikt aus einem vorhergesehenen Fehler (message am Feld; why, tag, rule, next, nextShow, row, short für Fehlerkarte und Lösungsweg) */
function fromMistake(mistake: { message: string; remark?: boolean } & MistakeDetail): GapVerdict {
  const detail: MistakeDetail = {};
  const text = (value: string | undefined) => (value?.trim() ? value : undefined);
  const why = text(mistake.why), tag = text(mistake.tag), rule = text(mistake.rule), next = text(mistake.next), short = text(mistake.short);
  if (why) detail.why = why;
  if (tag) detail.tag = tag;
  if (rule) detail.rule = rule;
  if (next) detail.next = next;
  if (short) detail.short = short;
  // Kennung der Fehlerart (z. B. „ss.uebertrag-vergessen“): ohne sie zählte nur das Stichwort – dann griffen die neutralen
  // Lehrkraft-Stichwörter der Verfahrenswahl (src/shared/method-codes.ts) nie, und Ergänzen/Entbündeln landeten getrennt
  const code = text(mistake.code);
  if (code) detail.code = code;
  if (mistake.nextShow?.length) detail.nextShow = mistake.nextShow;
  if (typeof mistake.row === "number") detail.row = mistake.row;
  if (mistake.mark) detail.mark = mistake.mark;
  return mistake.remark ? { status: "remark", message: mistake.message, ...detail } : { status: "error", message: mistake.message, ...detail };
}

/** Genau diese Kästchen: nur Anzahlen zurückmelden, nicht welche */
function checkExactShade(exact: readonly Pt[], own: ReadonlySet<string>): GapVerdict {
  const want = new Set(exact.map(([x, y]) => x + "," + y));
  const wrong = [...own].filter((key) => !want.has(key)).length;
  const missing = [...want].filter((key) => !own.has(key)).length;
  if (!wrong && !missing) return { status: "ok" };
  const parts: string[] = [];
  if (wrong) parts.push(wrong === 1 ? "1 Kästchen ist falsch gefärbt" : `${wrong} Kästchen sind falsch gefärbt`);
  if (missing) parts.push(missing === 1 ? "1 Kästchen fehlt" : `${missing} Kästchen fehlen`);
  const text = parts.join(", ");
  return { status: "error", message: text.charAt(0).toUpperCase() + text.slice(1) + "." };
}

function checkInterval(gap: IntervalGap, text: string): GapVerdict {
  const verdict = checkIntervalText(gap, text);
  if (verdict.status === "mistake") return fromMistake(gap.mistakes![verdict.index]);
  return verdict;
}

/**
 * Funktionswert vorn in einer Gleichung: „k(2) = 8a + 2b = 2“, „k′(4) = 48a + 8b + c = 0,5“, „f(x) = 2x + 1“.
 * Nur, wenn der Buchstabe in der Musterlösung keine Variable ist (sonst ist „a(2) = …“ das Produkt a · 2) oder einen
 * Strich trägt, und in der Klammer nur eine Zahl oder eine Variable steht. Liefert den Namen „k(2)“ und den Rest.
 */
export function functionPrefix(text: string, answerLetters: readonly string[]): { name: string; rest: string } | null {
  const match = /^\s*([A-Za-z])\s*([′'’″‴]*)\s*\(\s*([-−]?\d+(?:[.,]\d+)?|[A-Za-z][₀-₉0-9]?)\s*\)\s*=(.*)$/s.exec(text);
  if (!match) return null;
  const [, letter, primes, arg, rest] = match;
  if (!primes && answerLetters.includes(letter)) return null;
  return { name: `${letter}${primes.replace(/'/g, "′")}(${arg.replace("-", "−")})`, rest };
}

function checkEquation(gap: EquationGap, text: string): GapVerdict {
  if (!text.trim()) return { status: "empty" };
  const opts = { exp: gap.exp, ln: gap.ln };
  const prefix = functionPrefix(text, lettersOf(gap.answer, opts));
  if (prefix) {
    // „k(2) = 8a + 2b = 2“: die Kette ohne den Funktionsnamen prüfen
    if (prefix.rest.includes("=")) return checkEquation(gap, prefix.rest);
    // „k(2) = 2“ bzw. „k(2) = 8a + 2b“: es fehlt die andere Seite – Anmerkung (kostet keinen Versuch)
    const rest = parseTerm(prefix.rest, opts);
    if (rest.ok) {
      const answer = parseEquation(gap.answer, opts);
      // „f(x) = 2x + 1“ für „y = 2x + 1“: gleiche Gleichung, nur mit anderem Namen links
      if (answer.ok && answer.left.type === "var" && !termVariables(answer.right).has(answer.left.name) && equivalentEquations({ left: answer.left, right: rest.node }, answer)) {
        return { status: "remark", message: `Stimmt – schreib die Gleichung mit „${answer.left.name} =“ statt „${prefix.name} =“.`, code: "gleichung.funktionswert" };
      }
      const unknowns = [...termVariables(rest.node)].length > 0;
      return {
        status: "remark",
        message: unknowns
          ? `Es fehlt noch der Wert von ${prefix.name}: Schreib die Gleichung als „Term = Wert“.`
          : `Setze für ${prefix.name} den Funktionsterm ein – in der Gleichung stehen dann die Unbekannten.`,
        code: "gleichung.funktionswert",
      };
    }
  }
  const own = parseEquation(text, opts);
  if (!own.ok) {
    if (own.noEquals) return { status: "remark", message: "Das ist noch keine Gleichung – es fehlt „=“." };
    return digitAfterLetter(text) ?? (own.incomplete ? { status: "remark", message: "Die Gleichung ist noch nicht fertig." } : { status: "error", message: "Diese Gleichung kann ich nicht lesen." });
  }
  const answer = parseEquation(gap.answer, opts);
  if (!answer.ok) return { status: "error" };
  for (const mistake of gap.mistakes ?? []) {
    const wrong = parseEquation(mistake.equation, opts);
    // Hinweis, wenn die Eingabe zur Fehlgleichung gleichwertig ist (auch Seiten getauscht oder mit einer Zahl multipliziert);
    // eine „Fehlgleichung“, die zur Lösung gleichwertig ist (z. B. mit −1 multipliziert), ist kein Fehler und wird übergangen
    const sameSides = wrong.ok && equivalentTerms(own.left, wrong.left) && equivalentTerms(own.right, wrong.right);
    // Hinweise, die von „linker/rechter Seite“ sprechen, nur bei gleicher Aufteilung (sonst stimmt die Seitenangabe nicht)
    const sideBound = /\b(linke|rechte|links|rechts)/i.test(mistake.message);
    if (wrong.ok && !equivalentEquations(wrong, answer) && equivalentEquations(own, wrong) && (sameSides || !sideBound)) {
      return fromMistake(mistake);
    }
  }
  if (!equivalentEquations(own, answer)) return { status: "error" };
  if (gap.form === "model" && (equationFormRemark(own) === null || (own.right.type === "var" && termVariables(own.left).size === 0))) return { status: "error", message: "Schreib die Gleichung zum Text auf, nicht gleich die Lösung." };
  if (gap.form === "solved") {
    const remark = equationFormRemark(own);
    if (remark) return { status: "remark", message: remark };
  }
  if (gap.form === "normal") {
    const remark = equationNormalRemark(own);
    if (remark) return { status: "remark", message: remark, code: "form.normalform" };
  }
  return { status: "ok" };
}

/**
 * Variablen-Tasten für ein Feld im Zusammenhang des Schritts: Felder ohne eigene vars bekommen die Variablen ALLER
 * Term-/Gleichungsfelder des Schritts (gleiche Tasten überall – verrät nicht, welche Variable in welchem Feld vorkommt).
 * Mehr als 4 Buchstaben passen nicht aufs Tastenfeld: dann die eigenen.
 */
export function stepTermVars(gaps: readonly AnyGap[], gap: TermGap | EquationGap): string[] {
  if (gap.vars?.length) return gap.exp ? gap.vars.filter((v) => v !== "e") : gap.vars;
  if (gaps.some((other) => "gap" in other && (other.gap === "term" || other.gap === "equation") && other.exp)) {
    // e ist die Eulersche Zahl, keine Variable
    const all = new Set<string>();
    for (const other of gaps) if ("gap" in other && (other.gap === "term" || other.gap === "equation")) for (const v of termVars(other)) if (v !== "e") all.add(v);
    const list = [...all].sort();
    return list.length && list.length <= 4 ? list : termVars(gap).filter((v) => v !== "e");
  }
  const all = new Set<string>();
  for (const other of gaps) if ("gap" in other && (other.gap === "term" || other.gap === "equation")) for (const v of termVars(other)) all.add(v);
  const list = [...all].sort();
  return list.length && list.length <= 4 ? list : termVars(gap);
}

/** „x2“, „ab2“, „−8u3v2“: Ziffer direkt hinter einem Buchstaben – gemeint ist wohl eine Hochzahl (Anmerkung, kein Versuch) */
function digitAfterLetter(text: string): GapVerdict | null {
  const match = /([a-zA-Z])(\d)/.exec(text.replace(/\s/g, ""));
  if (!match) return null;
  const sup = "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(match[2])];
  return { status: "remark", message: `Meinst du ${match[1]}${sup}? Nutze ² bzw. xⁿ für Hochzahlen.`, code: "term.hochzahl" };
}

/** Variablen-Tasten einer Termlücke */
export function termVars(gap: TermGap | EquationGap): string[] {
  if (gap.vars?.length) return gap.vars;
  const found = lettersOf(gap.answer, { exp: gap.exp, ln: gap.ln });
  return found.length ? found : ["x"];
}

/** Zähler/Nenner (ganze Zahlen) eines Terms der Form a/b, −a/b bzw. (a)/(b); sonst null */
function plainFraction(node: TermNode): { n: number; d: number } | null {
  let sign = 1;
  let cur = node;
  while (cur.type === "paren" || cur.type === "neg") { if (cur.type === "neg") sign = -sign; cur = cur.arg; }
  if (cur.type !== "bin" || cur.op !== "/") return null;
  const side = (n: TermNode): number | null => {
    let k = n, s = 1;
    while (k.type === "paren" || k.type === "neg") { if (k.type === "neg") s = -s; k = k.arg; }
    return k.type === "num" && Number.isInteger(k.value) ? s * k.value : null;
  };
  const n = side(cur.left), d = side(cur.right);
  return n === null || d === null || d === 0 ? null : { n: sign * n, d };
}

const gcdInt = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcdInt(b, a % b));

/**
 * Lösung ist ein Bruch aus ganzen Zahlen (42/11): gleichwertige Eingaben bekommen eine Anmerkung (kostet keinen Versuch),
 * wenn sie kein gekürzter Bruch sind – „84/22“ → kürzen, „84:22“ → mit Bruchstrich schreiben, „4,2/1,1“ → ganze Zahlen.
 */
function fractionFormRemark(text: string, own: TermNode, answer: TermNode): GapVerdict | null {
  const want = plainFraction(answer);
  if (!want || want.d === 1 || Math.abs(want.n) % want.d === 0) return null;
  const mine = plainFraction(own);
  const compact = text.replace(/\s/g, "");
  if (mine && !compact.includes("/") && compact.includes(":")) return { status: "remark", message: "Stimmt – schreib es als Bruch (mit Bruchstrich).", code: "form.bruch", tag: "Bruch statt Geteilt-Rechnung" };
  if (!mine || !compact.includes("/")) return { status: "remark", message: "Stimmt – schreib es als Bruch aus ganzen Zahlen.", code: "form.bruch", tag: "kein Bruch" };
  if (gcdInt(mine.n, mine.d) > 1) return { status: "remark", message: "Stimmt – aber kürze noch.", code: "form.kuerzen", tag: "nicht gekürzt" };
  // Minus im Nenner ist richtig: gelöst, mit Hinweis auf die übliche Schreibweise
  if (mine.d < 0) return { status: "ok", note: "Richtig – üblich schreibt man das Minus in den Zähler." };
  return null;
}

/** Wirkung eines Rechenbefehls auf eine Zeile: beide Seiten als a·x + b (null = Befehl nicht lesbar/nicht anwendbar) */
function cmdEffect(row: ChainRow, op: string, v: string): { row: ChainRow | null; parsed: ChainOp | { error: string } } {
  const parsed = parseOp(op, v);
  if ("error" in parsed) return { row: null, parsed };
  const next = applyRow(row, parsed, v, true);
  return { row: typeof next === "string" ? null : next, parsed };
}
const sameRow = (a: ChainRow, b: ChainRow) => ratEq(a.l.lin.a, b.l.lin.a) && ratEq(a.l.lin.b, b.l.lin.b) && ratEq(a.r.lin.a, b.r.lin.a) && ratEq(a.r.lin.b, b.r.lin.b);

/**
 * Getippter Rechenbefehl (gap.cmd): richtig, wenn er die Gleichung genauso verändert wie der verlangte Befehl – „− 0,8a“ und
 * „+ (−0,8a)“ bzw. „: 2,2“ und „· 5/11“ gelten gleich. Rückmeldungen: falsche Rechenart, Rechenzeichen, falsches Glied.
 */
function checkCmd(gap: TermGap, text: string): GapVerdict {
  const { eq, v } = gap.cmd!;
  const row = rowOf(termInputText(eq), v);
  const want = parseOp(gap.answer, v);
  const own = parseOp(text, v);
  if ("error" in own) return own.error.includes("noch nicht fertig") || own.error.includes("fehlt noch") ? { status: "remark", message: own.error } : { status: "error", message: own.error };
  if ("error" in want || !row) return { status: "error" };
  const mine = cmdEffect(row, text, v), target = cmdEffect(row, gap.answer, v);
  if (!target.row) return { status: "error" };
  if (mine.row && sameRow(mine.row, target.row)) return { status: "ok" };
  for (const mistake of gap.mistakes ?? []) {
    const wrong = cmdEffect(row, mistake.term, v);
    if (mine.row && wrong.row && sameRow(mine.row, wrong.row)) return fromMistake(mistake);
  }
  const kind = (op: ChainOp) => (op.kind === "add" ? "add" : "mul");
  if (kind(own) !== kind(want)) return { status: "error", message: kind(want) === "add" ? "Hier brauchst du eine Addition oder Subtraktion – nicht Mal oder Geteilt.": "Hier brauchst du Mal oder Geteilt – nicht Plus oder Minus.", code: "umformung.rechenart", tag: "falsche Rechenart" };
  if (own.kind === "add" && want.kind === "add") {
    const same = ratEq(own.amount.a, want.amount.a) && ratEq(own.amount.b, want.amount.b);
    const opposite = isZero(addRat(own.amount.a, want.amount.a)) && isZero(addRat(own.amount.b, want.amount.b));
    const inverse = (same && own.sign !== want.sign) || (opposite && own.sign === want.sign);
    if (inverse) return { status: "error", message: "Prüfe das Rechenzeichen: Welche Rechnung macht rückgängig, was in der Gleichung steht?", code: "umformung.vorzeichen", tag: "Rechenzeichen des Befehls" };
    return { status: "error", message: "Das ist nicht das Glied, das auf beiden Seiten wegfallen soll.", code: "umformung.glied", tag: "falsches Glied" };
  }
  return { status: "error", message: `Mit dieser Zahl steht ${v} noch nicht allein.`, code: "umformung.zahl", tag: "falsche Zahl im Befehl" };
}

/**
 * Umformungskette in Schritten (MathContent.detour): gültige Umformung (kein · 0 …), neue Zeile passt zu ihr, aber der Befehl ist
 * nicht der des Schritts → keine falsche Antwort, sondern bestärkende Anmerkung am Befehl (Code „umweg“, kostet keinen Versuch).
 * Passt die Zeile nicht zum gewählten Befehl, bleiben die Fehlermeldungen der Felder.
 */
function checkDetour(node: MathContent, indexOf: Map<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  const d = node.detour;
  const gaps = collectGaps({ content: [node] });
  if (!d || gaps.length !== 3) return;
  const [ci, li, ri] = gaps.map((gap) => indexOf.get(gap));
  if (ci === undefined || li === undefined || ri === undefined || verdicts[ci].status !== "error") return;
  const cmdGap = gaps[0], cmdIn = inputs[ci];
  let cmdText = "";
  if ("gap" in cmdGap && cmdGap.gap === "select" && cmdIn?.kind === "select" && cmdIn.index !== null) cmdText = cmdGap.options[cmdIn.index] ?? "";
  else if ("gap" in cmdGap && cmdGap.gap === "term" && cmdIn?.kind === "term") cmdText = cmdIn.text;
  if (!cmdText.trim()) return;
  const op = parseOp(cmdText, d.v);
  const row = rowOf(termInputText(d.eq), d.v);
  if ("error" in op || op.kind === "simplify" || !row) return;
  const side = (i: number) => { const input = inputs[i]; return input?.kind === "term" && input.text.trim() ? sideOf(input.text, d.v) : null; };
  const l = side(li), r = side(ri);
  if (!l || !r) return;
  const [el, er] = expected(row, op);
  const eq = (p: Lin, q: Lin) => ratEq(p.a, q.a) && ratEq(p.b, q.b);
  if (!eq(l.lin, el) || !eq(r.lin, er)) return;
  const whole = (p: Lin) => p.a.d === 1n && p.b.d === 1n;
  const done = () => { verdicts[ci] = { status: "ok" }; verdicts[li] = { status: "ok" }; verdicts[ri] = { status: "ok" }; };
  if (d.clear && whole(el) && whole(er) && !(whole(row.l.lin) && whole(row.r.lin))) { done(); return; }
  const tex = `${plainToTex(linText(el, d.v, true))} = ${plainToTex(linText(er, d.v, true))}`;
  verdicts[ci] = { status: "remark", message: `Richtig umgeformt – $${tex}$ stimmt. In diesem Schritt ${d.goal}`, code: "umweg", tag: "Umweg" };
  verdicts[li] = { status: "ok" };
  verdicts[ri] = { status: "ok" };
}

/**
 * Umformung stimmt, aber eine neue Seite ist falsch gerechnet (Schritte mit Befehl + neuer Zeile, MathContent.detour):
 * Der Befehl gilt als bestätigt (grün), die Rückmeldung betrifft die Rechnung auf dieser Seite – nicht die Wahl der
 * Umformung. Typische Fehler: umgekehrtes Vorzeichen der Rechnung, Betrag statt Vorzeichen, um eine Stelle daneben.
 * Gezielte Meldungen der Aufgabe (z. B. „Wende die Umformung auf beide Seiten an.“) bleiben stehen.
 */
function checkChainSides(node: MathContent, indexOf: Map<object, number>, inputs: readonly GapInput[], verdicts: GapVerdict[]): void {
  const d = node.detour;
  const gaps = collectGaps({ content: [node] });
  if (!d || gaps.length < 2 || gaps.length > 3) return;
  const idx = gaps.map((gap) => indexOf.get(gap));
  if (idx.some((i) => i === undefined)) return;
  const [ci, ...si] = idx as number[];
  if (verdicts[ci].status !== "ok") return;
  const sideErrors = si.filter((i) => verdicts[i].status === "error");
  if (!sideErrors.length) return;
  const cmdGap = gaps[0], cmdIn = inputs[ci];
  let cmdText = "";
  if ("gap" in cmdGap && cmdGap.gap === "select" && cmdIn?.kind === "select" && cmdIn.index !== null) cmdText = cmdGap.options[cmdIn.index] ?? "";
  else if ("gap" in cmdGap && cmdGap.gap === "term" && cmdIn?.kind === "term") cmdText = cmdIn.text;
  if (!cmdText.trim()) return;
  const op = parseOp(cmdText, d.v);
  const row = rowOf(termInputText(d.eq), d.v);
  if ("error" in op || op.kind === "simplify" || !row) return;
  const [el, er] = expected(row, op);
  const v = d.v;
  const eq = (p: Lin, q: Lin) => ratEq(p.a, q.a) && ratEq(p.b, q.b);
  const apply = (p: Lin, o: ChainOp): Lin => expected({ l: { ...row.l, lin: p }, r: row.r }, o)[0];
  const back: ChainOp = op.kind === "add" ? { ...op, amount: { a: neg(op.amount.a), b: neg(op.amount.b) } } : { ...op, kind: op.kind === "mul" ? "div" : "mul" };
  // 2 Lücken: „x = …“ steht schon da, das Feld ist die Zahlenseite
  const targets: { gapIndex: number; before: Lin; want: Lin; name: string }[] = si.length === 2
    ? [{ gapIndex: si[0], before: row.l.lin, want: el, name: "linken" }, { gapIndex: si[1], before: row.r.lin, want: er, name: "rechten" }]
    : (isZero(el.a) && !isZero(er.a) ? [{ gapIndex: si[0], before: row.l.lin, want: el, name: "linken" }] : [{ gapIndex: si[0], before: row.r.lin, want: er, name: "rechten" }]);
  const generic = (message?: string) => !message || message === "Achte auf das Vorzeichen." || message.startsWith("Achte auf das Rechenzeichen hinter dem Strich");
  const paren = (p: Lin) => (!isZero(p.a) && !isZero(p.b) ? `(${linText(p, v, true)})` : linText(p, v, true));
  let handled = false;
  for (const { gapIndex, before, want, name } of targets) {
    const verdict = verdicts[gapIndex];
    const input = inputs[gapIndex];
    if (verdict.status !== "error" || !generic(verdict.message) || input?.kind !== "term" || !input.text.trim()) continue;
    const own = sideOf(input.text, v);
    if (!own || eq(own.lin, want)) continue;
    const lead = (p: Lin) => (p.a.n !== 0n ? p.a.n : p.b.n);
    const calc = op.kind === "add"
      ? (() => {
          const minus = lead(op.amount) < 0n;
          const abs = minus ? { a: neg(op.amount.a), b: neg(op.amount.b) } : op.amount;
          return `${linText(before, v, true)} ${minus ? "−" : "+"} ${paren(abs)}`;
        })()
      : `${paren(before)} ${op.kind === "mul" ? "·" : ":"} ${op.k.n < 0n ? `(${ratText(op.k, true)})` : ratText(op.k, true)}`;
    const tex = `${plainToTex(calc)} = \\ldots`;
    const diffA = addRat(own.lin.a, neg(want.a)), diffB = addRat(own.lin.b, neg(want.b));
    const oneOff = (r: { n: bigint; d: bigint }) => [0.01, 0.1, 1, 10, 100].some((x) => Math.abs(Number(r.n) / Number(r.d)) - x < 1e-9 && Math.abs(Number(r.n) / Number(r.d)) - x > -1e-9);
    let message = `Die Umformung stimmt. Aber die Rechnung auf der ${name} Seite stimmt noch nicht.`;
    let code = "umformung.rechnung";
    if (eq(own.lin, apply(before, back))) { message = `Die Umformung stimmt. Aber auf der ${name} Seite hast du die Rechnung andersherum gerechnet. Achte auf das Vorzeichen.`; code = "umformung.rechnung-vorzeichen"; }
    else if (eq(own.lin, { a: neg(want.a), b: neg(want.b) })) { message = `Die Umformung stimmt. Aber auf der ${name} Seite stimmt das Vorzeichen des Ergebnisses nicht.`; code = "umformung.rechnung-vorzeichen"; }
    else if ((isZero(diffA) && oneOff(diffB)) || (isZero(diffB) && oneOff(diffA))) { message = `Die Umformung stimmt. Aber auf der ${name} Seite bist du bei einer Stelle verrutscht. Rechne noch einmal genau.`; code = "umformung.rechnung-stelle"; }
    verdicts[gapIndex] = { status: "error", message, next: `Rechne auf der ${name} Seite genau: $${tex}$`, code, tag: "Rechnung auf einer Seite" };
    handled = true;
  }
  // der Befehl (und eine richtige Seite) sind bestätigt, solange eine Seite noch falsch ist
  verdicts[ci] = { status: "ok", confirmed: true };
  for (const i of si) if (verdicts[i].status === "ok") verdicts[i] = { status: "ok", confirmed: true };
  void handled;
}

function checkTerm(gap: TermGap, text: string): GapVerdict {
  if (!text.trim()) return { status: "empty" };
  if (gap.cmd) return checkCmd(gap, text);
  const opts = { exp: gap.exp, ln: gap.ln };
  if (gap.upToConstant) text = stripConstant(text);
  if (!text.trim()) return { status: "empty" };
  const same = gap.upToConstant ? equivalentUpToConstant : equivalentTerms;
  const own = parseTerm(text, opts);
  if (!own.ok) {
    const fn = /(sin|cos|sqrt|exp)(?!\()/.exec(text.replace(/\s/g, ""))?.[1] ?? (gap.ln && /ln(?!\()/.test(text) ? "ln" : null);
    if (fn) return { status: "remark", message: `Schreibe das Argument in Klammern, z. B. ${fn === "sqrt" ? "√" : fn}(x).`, code: "term.funktion" };
    if (gap.exp && /e\^(?!\()/.test(text)) return { status: "remark", message: "Setze den Exponenten in Klammern, z. B. e^(2x).", code: "term.exponent-klammer" };
  }
  // „e^2x“ wird als e²·x gelesen – gemeint ist fast immer e^(2x)
  if (gap.exp && own.ok && /e\^(?!\()[\d,.]+[a-zπ(]/i.test(text) && !(() => { const a = parseTerm(gap.answer, opts); return a.ok && same(own.node, a.node); })()) return { status: "remark", message: "Setze den Exponenten in Klammern, z. B. e^(2x) – sonst gilt nur die Zahl als Exponent.", code: "term.exponent-klammer" };
  if (!own.ok) {
    // „y = x²“ / „f(x) = …“ / „f′(x) = …“: die linke Seite steht schon vor dem Feld – Rest prüfen, Anmerkung statt Versuch
    const eq = text.indexOf("=");
    if (eq > 0 && /^[A-Za-z][′'’]*(\([A-Za-z]\))?$/.test(text.slice(0, eq).replace(/\s/g, "")) && parseTerm(text.slice(eq + 1), opts).ok) {
      const rest = checkTerm(gap, text.slice(eq + 1));
      return rest.status === "ok" ? { status: "remark", message: "Stimmt – das „y =“ steht schon da, schreib nur den Term.", code: "term.linke-seite" } : rest;
    }
  }
  if (!own.ok) return digitAfterLetter(text) ?? (own.incomplete ? { status: "remark", message: "Der Term ist noch nicht fertig." } : { status: "error", message: "Diesen Term kann ich nicht lesen." });
  const answer = parseTerm(gap.answer, opts);
  if (!answer.ok) return { status: "error" };
  // exakter Wert verlangt (ln(3)/2): eine Dezimalnäherung ist (noch) keine Lösung
  if (gap.exact && !isPlainNumber(answer.node) && isPlainNumber(own.node)) {
    const a = evaluateTerm(answer.node, {}), o = evaluateTerm(own.node, {});
    if (Number.isFinite(o) && Math.abs(o - a) <= 0.02 * Math.max(1, Math.abs(a))) return { status: "remark", message: "Gib den exakten Wert an.", code: "term.exakt" };
  }
  if (same(own.node, answer.node)) {
    // Bruch verlangt (fraction): echter Bruch aus ganzen Zahlen, gekürzt – „84:22“ stimmt, soll aber als Bruch geschrieben werden
    const fractionRemark = gap.fraction ? fractionFormRemark(text, own.node, answer.node) : null;
    if (fractionRemark) return fractionRemark;
    const remark = termFormRemark(own.node, gap.form, gap.maxTerms, answer.node);
    return remark ? { status: "remark", message: remark, code: gap.form ? "form." + gap.form : "form" } : { status: "ok" };
  }
  for (const mistake of gap.mistakes ?? []) {
    const wrong = parseTerm(mistake.term, opts);
    if (wrong.ok && same(own.node, wrong.node)) return fromMistake(mistake);
  }
  if (same(own.node, { type: "neg", arg: answer.node })) return { status: "error", message: "Achte auf das Vorzeichen." };
  const formMistake = termFormMistake(gap, own.node, answer.node);
  if (formMistake) return formMistake;
  return { status: "error" };
}

/** nur Zahlen und Rechenzeichen (keine Konstanten, Wurzeln, Funktionen) – eine Dezimalnäherung statt des exakten Werts */
function isPlainNumber(node: TermNode): boolean {
  switch (node.type) {
    case "num": return true;
    case "neg": case "paren": return isPlainNumber(node.arg);
    case "bin": return isPlainNumber(node.left) && isPlainNumber(node.right);
    case "pow": return isPlainNumber(node.base);
    default: return false;
  }
}

/** Term mit x → −x (bzw. der ersten Variablen) */
function mirrored(node: TermNode, name: string): TermNode {
  switch (node.type) {
    case "var": return node.name === name ? { type: "paren", arg: { type: "neg", arg: node } } : node;
    case "neg": return { type: "neg", arg: mirrored(node.arg, name) };
    case "paren": return { type: "paren", arg: mirrored(node.arg, name) };
    case "pow": return { type: "pow", base: mirrored(node.base, name), exp: node.exp };
    case "sqrt": return { type: "sqrt", arg: mirrored(node.arg, name) };
    case "fn": return { type: "fn", name: node.name, arg: mirrored(node.arg, name) };
    case "exp": return { type: "exp", arg: mirrored(node.arg, name) };
    case "tpow": return { type: "tpow", base: mirrored(node.base, name), exp: mirrored(node.exp, name) };
    case "bin": return { ...node, left: mirrored(node.left, name), right: mirrored(node.right, name) };
    default: return node;
  }
}

/** typische Fehler bei Formvorgaben (Binom, Scheitelform, Linearfaktoren): Vorzeichen in der Klammer, andere binomische Formel, Faktor vergessen */
function termFormMistake(gap: TermGap, own: TermNode, answer: TermNode): GapVerdict | null {
  if (!gap.form || !["binomial", "binomial-square", "vertex", "linear-factors", "factored"].includes(gap.form)) return null;
  const answerVars = [...termVariables(answer)].sort();
  const name = answerVars.includes("x") ? "x" : answerVars[0] ?? "x";
  if (gap.form !== "factored" && equivalentTerms(own, mirrored(answer, name))) {
    return { status: "error", message: "Achte auf das Vorzeichen in der Klammer.", code: "form.klammer-vorzeichen", tag: "Vorzeichen in der Klammer", rule: "Nullstelle bzw. Scheitel bei x = 3 heißt (x − 3); bei x = −3 heißt es (x + 3)." };
  }
  // anderer Faktor davor vergessen bzw. zu viel (Antwort = k · Eingabe)
  const env = (v: number) => ({ ...Object.fromEntries(answerVars.map((n, i) => [n, v * (1 + 0.37 * i) + 0.21 * i])), [name]: v });
  const ratios = [0.7, 1.9, -2.3, 3.1].map((v) => { const a = evaluateTerm(answer, env(v)), o = evaluateTerm(own, env(v)); return Math.abs(o) > 1e-9 ? a / o : NaN; });
  if (ratios.every((r) => Number.isFinite(r) && Math.abs(r - ratios[0]) < 1e-7 * Math.max(1, Math.abs(ratios[0]))) && Math.abs(ratios[0] - 1) > 1e-7) {
    return { status: "error", message: "Den Faktor vor der Klammer nicht vergessen.", code: "form.faktor", tag: "Faktor fehlt" };
  }
  if (gap.form === "binomial" || gap.form === "binomial-square") {
    // andere binomische Formel: gleiches Quadratglied, Unterschied nur im linearen Glied bzw. im Absolutglied
    const d = (v: number) => evaluateTerm(own, env(v)) - evaluateTerm(answer, env(v));
    const d0 = d(0), d1 = d(1), d2 = d(2);
    const a0 = evaluateTerm(answer, env(0));
    // 3. statt 1./2. Formel oder umgekehrt: Absolutglied mit anderem Vorzeichen (−25 statt +25)
    if (Math.abs(d2 - 2 * d1 + d0) < 1e-9 && Math.abs(a0) > 1e-9 && Math.abs(d0 + 2 * a0) < 1e-9) {
      return { status: "error", message: "Welche binomische Formel passt? Schau auf das mittlere Glied.", code: "binom.falsche-formel", tag: "andere binomische Formel" };
    }
  }
  return null;
}

/** Felder in freien Zwischenzeilen von Dreisatz-Ketten (table.chain.free): dürfen leer bleiben, „Prüfen“ fragt nicht nach ihnen */
export function chainOptionalGaps(step: Pick<Step, "content">): Set<number> {
  const out = new Set<number>();
  const indexOf = new Map<object, number>(collectInfo(step).gaps.map((gap, index) => [gap, index]));
  for (const node of step.content) {
    if (node.t !== "table" || !node.chain?.free) continue;
    for (const r of node.chain.free) {
      if (r >= node.rows.length - 1) continue;
      for (const cell of node.rows[r] ?? []) for (const part of cell) { const i = part && typeof part === "object" ? indexOf.get(part) : undefined; if (i !== undefined) out.add(i); }
    }
  }
  return out;
}

/** Prüft alle Lücken eines Schritts. */
export function checkStep(step: Pick<Step, "content">, inputs: readonly GapInput[]): GapVerdict[] & { broken?: true } {
  const info = collectInfo(step);
  const gaps = info.gaps;
  let broken = info.broken;
  /** Knoten für Knoten absichern (wie collectInfo): ein kaputter Knoten wirft nicht, sondern macht den Schritt unprüfbar */
  const eachNode = (fn: (node: Step["content"][number]) => void) => { for (const node of step.content) { try { fn(node); } catch { broken = true; } } };
  const verdicts = gaps.map((gap, index): GapVerdict => { try { return checkGap(gap, inputs[index] ?? emptyInput(gap)); } catch { broken = true; return { status: "error" }; } });
  // Brüche mit reduce/mixed oder optionalen Ganzen: gemeinsam nach dem Wert prüfen
  const indexOf = new Map<object, number>(gaps.map((gap, index) => [gap, index]));
  for (const frac of fractionsOf(step.content)) { try { checkFraction(frac, indexOf, inputs, verdicts); } catch { broken = true; } }
  // neue Formate: gemeinsam geprüfte Formel-Lücken, Lösungsmenge, Baum, Vierfeldertafel
  eachNode((node) => {
    if (node.t === "math" && node.detour) { checkDetour(node, indexOf, inputs, verdicts); checkChainSides(node, indexOf, inputs, verdicts); }
    if (node.t === "math" && node.groups?.length) checkMathGroups(node, indexOf, inputs, verdicts, checkNumber);
    else if (node.t === "solset") checkSolset(node, indexOf, inputs, verdicts, checkNumber);
    else if (node.t === "tree") checkTree(node, indexOf, inputs, verdicts);
    else if (node.t === "fourfold") checkFourfold(node, indexOf, inputs, verdicts);
    else if (node.t === "opchain") checkOpChain(node, indexOf, inputs, verdicts, parseNumber);
    else if (node.t === "table" && node.chain) checkDreisatz(node, indexOf, inputs, verdicts, parseNumber);
  });
  // schriftliches Rechnen mit Folgefehlern (column.follow): spätere Ziffern, die zu einem früheren Fehler des Kindes passen
  eachNode((node) => { if (node.t === "column" && node.follow === "add") checkFollowAdd(node, indexOf, inputs, verdicts); else if (node.t === "column" && node.follow === "sub") checkFollowSub(node, indexOf, inputs, verdicts); else if (node.t === "column" && node.follow === "div") checkFollowDiv(node, indexOf, inputs, verdicts); else if (node.t === "column" && node.follow === "mul") checkFollowMul(node, indexOf, inputs, verdicts); else if (node.t === "lattice" && node.follow === "mul") checkFollowLattice(node, indexOf, inputs, verdicts); });
  // Auswahl-Lücken mit follows (Je-desto): dieselbe Option wie die andere Lücke, sonst passt der Satz nicht zusammen
  gaps.forEach((gap, i) => {
    if (!("gap" in gap) || gap.gap !== "select" || !gap.follows || verdicts[i].status !== "ok") return;
    const own = inputs[i], other = inputs[gap.follows.gap];
    if (own?.kind !== "select" || other?.kind !== "select" || other.index === null || own.index === other.index) return;
    const { gap: _from, message, ...detail } = gap.follows;
    verdicts[i] = { status: "error", message, ...detail };
  });
  // Auswahl-Lücken mit differs: nicht dieselbe Option wie die genannten Lücken
  gaps.forEach((gap, i) => {
    if (!("gap" in gap) || gap.gap !== "select" || !gap.differs || verdicts[i].status !== "ok") return;
    const own = inputs[i];
    if (own?.kind !== "select" || own.index === null) return;
    if (!gap.differs.gaps.some((j) => { const other = inputs[j]; return other?.kind === "select" && other.index === own.index; })) return;
    const { gaps: _others, message, ...detail } = gap.differs;
    verdicts[i] = { status: "error", message, ...detail };
  });
  // Freitext mit verschieden: nicht dasselbe Gerät wie das frühere Feld
  checkVerschieden(gaps, inputs, verdicts);
  // Kreise mit sameRadiusAs: gleicher Radius wie der andere Kreis derselben Liste
  eachNode((node) => {
    const list = node.t === "figure" || node.t === "coord" ? node.compass ?? [] : [];
    list.forEach((gap) => {
      if (gap.sameRadiusAs === undefined) return;
      const i = indexOf.get(gap), j = indexOf.get(list[gap.sameRadiusAs]);
      if (i === undefined || j === undefined || verdicts[i].status !== "ok") return;
      const a = inputs[i], b = inputs[j];
      if (a?.kind !== "circle" || b?.kind !== "circle" || !a.value || !b.value) return;
      if (Math.abs(a.value.r - b.value.r) > (gap.tolerance ?? 0.2) / 2 + 1e-6) verdicts[i] = { status: "error", message: "Beide Kreise brauchen denselben Radius." };
    });
  });
  // Konstruktionspunkte: auf den eigenen Kreisen, verschieden voneinander, nicht in gegebenen Punkten
  eachNode((node) => {
    if (node.t !== "figure" && node.t !== "coord") return;
    const compass = node.compass ?? [], place = node.place ?? [];
    for (const gap of place) {
      if (!gap.onCircles && !gap.distinctFrom && !gap.awayFrom && !gap.rayFrom) continue;
      const i = indexOf.get(gap);
      if (i === undefined || verdicts[i].status !== "ok") continue;
      const own = inputs[i];
      if (own?.kind !== "gridpoint" || !own.value) continue;
      const at = own.value;
      const tol = gap.tolerance ?? 0.15;
      const fail = (message: string, why?: string) => { verdicts[i] = { status: "error", message, ...(why ? { why } : {}) }; };
      for (const c of gap.onCircles ?? []) {
        const ci = compass[c] ? indexOf.get(compass[c]) : undefined;
        const circle = ci === undefined ? undefined : inputs[ci];
        const value = circle?.kind === "circle" ? circle.value : null;
        if (!value || value.r <= 0) { fail("Zeichne zuerst die Kreise. Der Punkt ist ein Schnittpunkt deiner Kreise."); break; }
        if (Math.abs(Math.hypot(at[0] - value.center[0], at[1] - value.center[1]) - value.r) > tol + 1e-9) {
          fail("Dieser Punkt liegt nicht auf deinen Kreisen. Tippe auf einen Schnittpunkt.", "Gesucht ist ein Punkt, an dem sich die gezeichneten Kreise wirklich schneiden. Tippe genau auf die Stelle, an der sich die Kreislinien kreuzen.");
          break;
        }
      }
      if (verdicts[i].status !== "ok") continue;
      if (gap.awayFrom?.some((p) => Math.hypot(at[0] - p[0], at[1] - p[1]) <= 0.5)) { fail("Dieser Punkt passt nicht: Er ist schon gegeben oder liegt nicht im Innern des Winkels. Suche den anderen Schnittpunkt."); continue; }
      if (gap.rayFrom) {
        const [o, d] = gap.rayFrom;
        const dl = Math.hypot(d[0] - o[0], d[1] - o[1]) || 1;
        if (((at[0] - o[0]) * (d[0] - o[0]) + (at[1] - o[1]) * (d[1] - o[1])) / dl <= 0.5) { fail("Dieser Punkt liegt am oder hinter dem Scheitel S. Gesucht ist ein Punkt, der von S aus in Richtung des Winkels liegt."); continue; }
      }
      // nur der spätere von zwei gleichen Punkten ist falsch
      for (const other of (gap.distinctFrom ?? []).filter((o) => o < place.indexOf(gap))) {
        const oi = place[other] ? indexOf.get(place[other]) : undefined;
        const value = oi === undefined ? undefined : inputs[oi];
        if (value?.kind === "gridpoint" && value.value && Math.hypot(at[0] - value.value[0], at[1] - value.value[1]) <= 0.3) { fail(`Diesen Punkt hast du schon für ${place[other].label} gesetzt. Gesucht ist der andere Schnittpunkt.`); break; }
      }
    }
  });
  // distinct: in einer Gruppe darf keine Zahl doppelt vorkommen (die spätere Lücke wird markiert)
  const seen = new Map<string, number[]>();
  gaps.forEach((gap, index) => {
    if (!("gap" in gap) || gap.gap !== "number" || !gap.distinct || verdicts[index].status !== "ok") return;
    const input = inputs[index];
    const value = input?.kind === "number" ? parseNumber(input.text) : null;
    if (value === null) return;
    const group = seen.get(gap.distinct) ?? [];
    if (group.some((other) => same(other, value))) verdicts[index] = { status: "error", message: "Du hast eine Zahl doppelt." };
    else group.push(value);
    seen.set(gap.distinct, group);
  });
  return broken ? Object.assign(verdicts, { broken: true as const }) : verdicts;
}

/** Zusammenfassung eines Prüfversuchs. */
export function stepStatus(verdicts: readonly GapVerdict[] & { broken?: true }): "ok" | "open" | "remark" | "error" | "incomplete" {
  if (verdicts.broken) return "error"; // kaputter Knoten: nie „richtig“
  if (verdicts.some((verdict) => verdict.status === "empty")) return "incomplete";
  if (verdicts.some((verdict) => verdict.status === "error")) return "error";
  if (verdicts.some((verdict) => verdict.status === "remark")) return "remark";
  // Freitext, dessen Urteil noch aussteht: weder Fehler noch richtig (kein Lob, kein Erstversuch)
  if (verdicts.some((verdict) => verdict.status === "open")) return "open";
  return "ok";
}
