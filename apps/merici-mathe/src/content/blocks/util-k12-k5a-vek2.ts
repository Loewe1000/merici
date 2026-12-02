// Jahrgang 12/13 · Kapitel 5.2 (Teil 2, Datei k12-k5a): vek-dreieck-art, vek-parameter-dreieck, vek-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.2.

import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import { cleanTidy, Wfig } from "./util-k12-k5s";
import type { Draft } from "./util-k12-k2c";
import {
  CTX5, ptLines, N, QUADS, W, abLine, addV, blk, byLevel, choiceOf, coin, diffTex, dotV, eqV, fm, intNorm, isCollinear, isZeroV, mt, mx, n2V, negV, permSign,
  pick, pm, ptInput, quadVec, randInt, randPt, randV, retry, shuffle, space, step, subV, sumTex, tgap, tn, tp, type TermMis, texAB, texCol, texPt, unitTex, vecInput, type V3, 
} from "./util-k12-k5";
import { G, R, colSegs, fixRowStep, rowsContent, rowsTex, type RRow, type Seg } from "./util-k12-fehlerab";

export const vek2Blocks: BlockDef[] = [];
const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
const reg = (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => vek2Blocks.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));
const colTxt = (v: readonly number[], unit?: string) => `(${v.map(fm).join(" | ")})ᵀ${unit ? " " + unit : ""}`;
const fq = (x: number) => (x < 0 ? `(${fm(x)})` : fm(x));
const sq = (x: number) => `${tp(x)}^{2}`;
const sqSum = (v: readonly number[]) => v.map(sq).join("+");

// ===========================================================================
// 1. vek-dreieck-art

const names3 = ["A", "B", "C"];
/** Dreieck mit Spitze X: u, w vom Spitzenpunkt aus; Punkte in der Reihenfolge A, B, C */
function triFrom(apex: number, base: V3, u: V3, w: V3): V3[] {
  const X = base;
  const P = addV(X, u), Q = addV(X, w);
  const pts: V3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  pts[apex] = X;
  const others = [0, 1, 2].filter((i) => i !== apex);
  pts[others[0]] = P; pts[others[1]] = Q;
  return pts;
}
const sideSq = (P: V3[], i: number, j: number) => n2V(subV(P[j], P[i]));
/** erste Teilrechnung der Quadratsumme: zwei Quadrate mit Summe, das dritte kommt dazu */
function sqPartsRetry(v: V3, answers: readonly number[]): string {
  for (const ex of [0, 1, 2].filter((i) => v[i] !== 0)) {
    const rest = [0, 1, 2].filter((i) => i !== ex);
    const part = v[rest[0]] ** 2 + v[rest[1]] ** 2;
    const nums = [v[rest[0]] ** 2, v[rest[1]] ** 2, part, Math.abs(v[ex])];
    if (!nums.some((n) => answers.includes(n))) {
      return `Für AB: ${fm(v[rest[0]] ** 2)} + ${fm(v[rest[1]] ** 2)} = ${fm(part)}. Das Quadrat von ${fm(Math.abs(v[ex]))} kommt dazu.`;
    }
  }
  return `Quadriere zuerst die drei Komponenten von AB und addiere sie dann.`;
}

/** alle drei Verbindungsvektoren in EINEM Schritt, danach alle drei Quadratsummen (ohne Wurzel, einheitlich) in EINEM Schritt */
function lenSteps(P: V3[], mode: "auto" | "sq-sq-sq") {
  void mode;
  const sides: [number, number][] = [[0, 1], [0, 2], [1, 2]];
  const sqs = sides.map(([i, j]) => sideSq(P, i, j));
  const answerComps = sides.flatMap(([i, j]) => subV(P[j], P[i]));
  const kAxis = [0, 1, 2].find((i) => !answerComps.includes(P[0][i]) && !answerComps.includes(P[1][i]));
  const hintVec = kAxis === undefined
    ? "Rechne für die 3 Verbindungsvektoren zuerst B minus A. Womit beginnst du?"
    : `Rechne zuerst B − A für ${["x₁", "x₂", "x₃"][kAxis]}: ${fm(P[1][kAxis])} − (${fm(P[0][kAxis])}). Welche Zahl ergibt sich?`;
  const sVec = step("Bestimme die drei Verbindungsvektoren AB, AC und BC.", sides.map(([i, j]) => {
    const D = subV(P[j], P[i]);
    return vecInput(D, { lead: `${texAB(names3[i], names3[j])}=`, wrongs: [
      { v: negV(D), message: `Du hast ${names3[i]} − ${names3[j]} gerechnet; die Spitze (${names3[j]}) steht vorn.`, next: "Spitze minus Fuß.", why: `Der Verbindungsvektor zeigt von ${names3[i]} nach ${names3[j]}: Gerechnet wurde die Gegenrichtung.`, short: `${names3[j]} − ${names3[i]} rechnen (Spitze minus Fuß).`, tag: "Gegenrichtung" },
      { v: addV(P[i], P[j]), message: "Das ist die Summe der Punkte; für den Verbindungsvektor wird subtrahiert.", next: "Spitze minus Fuß.", why: "Die Ortsvektoren wurden addiert; ein Verbindungsvektor entsteht durch Subtrahieren.", short: "Spitze minus Fuß: Koordinaten des Endpunkts minus Anfangspunkt.", tag: "Addiert statt subtrahiert" },
    ] });
  }), hintVec, sides.map(([i, j]) => `${names3[i]}${names3[j]} = ${colTxt(subV(P[j], P[i]))}`).join("; "), sides.map(([i, j], k) => W(`Seite ${names3[i]}${names3[j]}`, "Spitze minus Fuß.", `${abLine(names3[i], names3[j], P[i], P[j])},\\quad \\left|${texAB(names3[i], names3[j])}\\right|^{2}=${sqSum(subV(P[j], P[i]))}=${tn(sqs[k])}`)));
  const rAx = kAxis ?? 0;
  sVec.hintRetry = `Für AC rechnest du C − A in ${["x₁", "x₂", "x₃"][rAx]}: ${fm(P[2][rAx])} − (${fm(P[0][rAx])}). Für BC rechnest du C − B.`;
  const sSq = step("Berechne zu jeder Seite das Quadrat ihrer Länge (ohne Wurzel).", [{ t: "table", head: [["Seite"], ["Vektor"], ["Quadrat der Länge"]], rows: sides.map(([i, j], k) => [[`${names3[i]}${names3[j]}`], [colTxt(subV(P[j], P[i])).replace(/ \| /g, "|")], [N(sqs[k], [pm(subV(P[j], P[i]).reduce((s, x) => s + Math.abs(x), 0), "Das ist die Summe der Komponenten, nicht der Quadrate.", "Jede Komponente wird quadriert.", "Quadriere jede Komponente und addiere.", 0, undefined, "dreieck.nicht-quadriert"), pm(sqs[k] - subV(P[j], P[i])[0] ** 2, "Eine Komponente fehlt: Alle drei gehören in die Quadratsumme.", "Das Quadrat der Länge braucht alle drei Komponenten.", "Quadriere alle drei Komponenten.", 0, undefined, "dreieck.fehlend")], { width: 3 })]]) as never }], `Beginne mit AB=${colTxt(subV(P[1], P[0]))}: Welche Quadrate seiner Komponenten addierst du?`, sqs.join(", "),
    sides.map(([i, j], k) => W(`Seite ${names3[i]}${names3[j]}`, "Spitze minus Fuß, dann Quadratsumme.", `\\left|${texAB(names3[i], names3[j])}\\right|^{2}=${sqSum(subV(P[j], P[i]))}=${tn(sqs[k])}`)));
  sSq.hintRetry = sqPartsRetry(subV(P[1], P[0]), sqs);
  return [sVec, sSq];
}

const KIND_OPTS = (apexNames: string[]) => [...apexNames.map((n) => `gleichschenklig mit Spitze ${n}`), "gleichseitig", "keines davon"];
function kindStep(rng: Rng, right: string, d2: number[]) {
  // d2: Quadrate der Seiten AB, AC, BC
  const [ab, ac, bc] = d2;
  const same = (ab === ac ? 1 : 0) + (ab === bc ? 1 : 0) + (ac === bc ? 1 : 0);
  const msgs: Record<string, { message: string; next: string }> = {
    "gleichseitig": { message: `Nicht alle drei Seiten sind gleich: ${[ab, ac, bc].join(", ")} sind die Quadrate der Längen.`, next: "Vergleiche die drei Quadrate der Seitenlängen." },
    "keines davon": { message: same === 3 ? "Alle drei Seiten sind gleich lang." : "Zwei Seiten sind gleich lang: Das Dreieck ist gleichschenklig.", next: "Vergleiche die drei Quadrate der Seitenlängen." },
  };
  const apexOf = (n: string) => ({ message: `Die gleich langen Seiten treffen sich nicht in ${n}.`, next: "Welche zwei Seiten sind gleich lang – und in welchem Punkt treffen sie sich?" });
  const opts = KIND_OPTS(names3).map((t) => ({ text: t, ...(t === right ? {} : t.startsWith("gleichschenklig") ? { ...apexOf(t.slice(-1)), short: apexOf(t.slice(-1)).message } : { ...msgs[t], short: msgs[t].message }) }));
  const rightText = right;
  void rightText;
  const sides = [`AB (${ab})`, `AC (${ac})`, `BC (${bc})`];
  return step("Welche Aussage über das Dreieck stimmt?", [choiceOf(rng, right, opts.filter((o) => o.text !== right))], `Vergleiche die 3 Quadrate aus den Schritten davor paarweise. Bei welchem Paar sind die Werte gleich?`, right, [W("Seiten vergleichen", `Quadrate der Seitenlängen: ${sides.join(", ")}.`, `\\left|\\overrightarrow{AB}\\right|^{2}=${ab},\\quad \\left|\\overrightarrow{AC}\\right|^{2}=${ac},\\quad \\left|\\overrightarrow{BC}\\right|^{2}=${bc}`), W("Ergebnis", right + ".")]);
}
/**
 * Kontrollbild für den Lösungsweg (F178): Dreieck ABC im Raum, drehbar; gleich lange Seiten rot, rechter Winkel als Quadrat.
 * Nur im Lösungsweg – in der Aufgabe würde die (gedrehte) Ansicht zeigen, welche Seiten gleich lang sind.
 */
function triFig(P: V3[], hot: [number, number][], right?: number): Coord3Content | null {
  const isHot = (i: number, j: number) => hot.some(([a, b]) => (a === i && b === j) || (a === j && b === i));
  const sides: [number, number][] = [[0, 1], [0, 2], [1, 2]];
  // ohne Zahlen an den Achsen: bei großen Koordinaten gleichmäßig verkleinert (Längenverhältnisse und Winkel bleiben)
  const build = (k: number) => {
    const Q = P.map((p) => p.map((x) => x / k) as V3);
    return cleanTidy(space({
      numbers: false, rotatable: true,
      points: Q.map((p, i) => ({ at: p, label: names3[i] })),
      segments: sides.map(([i, j]) => ({ from: Q[i], to: Q[j], ...(isHot(i, j) ? { color: "coral" as const } : {}) })),
      ...(right !== undefined ? { rights: [{ at: Q[right], a: Q[(right + 1) % 3], b: Q[(right + 2) % 3] }] } : {}),
    }));
  };
  return build(1) ?? build(2) ?? build(3);
}
/** Kontrollbild an die letzte Zeile des Lösungswegs hängen (ohne gültige Skizze: nichts) */
function withTriFig<T extends ReturnType<typeof step>>(s: T, fig: Coord3Content | null, text: string): T {
  if (fig) s.worked = [...(s.worked ?? []), Wfig("Kontrolle im Bild", text + " Dreh das Bild – im Schrägbild wirken Längen und Winkel verzerrt.", fig)];
  return s;
}
const equalSides = (d2: number[]): [number, number][] => {
  const sides: [number, number][] = [[0, 1], [0, 2], [1, 2]];
  return sides.filter((_, k) => d2.some((x, m) => m !== k && x === d2[k]));
};
const kindFigText = (right: string) => right === "gleichseitig" ? "Alle drei Seiten sind gleich lang (rot)." : right === "keines davon" ? "Die drei Seiten sind verschieden lang." : `Die beiden roten Seiten sind gleich lang; sie treffen sich in der Spitze ${right.slice(-1)}.`;

const triIntro = (P: V3[]): Content[] => [{ t: "text", parts: ["Gegeben ist das Dreieck ABC."] }, ...ptLines(P.map((p, i) => [names3[i], p] as [string, V3]))];

function dreiLv1(rng: Rng): Draft | null {
  const kind = pick(rng, ["spitze", "spitze", "spitze", "spitze", "keines", "keines", "gleichseitig"] as const);
  let P: V3[], right: string, ctx: string;
  const base = randPt(rng, -4, 4);
  if (kind === "gleichseitig") {
    const a = randInt(rng, 2, 6);
    const perm = shuffle(rng, [0, 1, 2]);
    const e = (i: number): V3 => { const v: V3 = [0, 0, 0]; v[perm[i]] = a; return v; };
    P = [addV(base, e(0)), addV(base, e(1)), addV(base, e(2))];
    right = "gleichseitig"; ctx = "dreieck1-gleichseitig";
  } else if (kind === "keines") {
    const u = quadVec(rng, { dMax: 13, dMin: 3 }), w = quadVec(rng, { dMax: 13, dMin: 3 });
    if (isCollinear(u, w) || n2V(u) === n2V(w)) return null;
    P = triFrom(randInt(rng, 0, 2), base, u, w);
    right = "keines davon"; ctx = "dreieck1-keines";
  } else {
    const u = quadVec(rng, { dMax: 15, dMin: 3 });
    const q = pick(rng, QUADS.filter((x) => x.d === intNorm(u)!));
    const w = permSign(rng, [q.a, q.b, q.c]);
    if (isCollinear(u, w) || eqV(u, w)) return null;
    const apex = randInt(rng, 0, 2);
    P = triFrom(apex, base, u, w);
    right = `gleichschenklig mit Spitze ${names3[apex]}`; ctx = `dreieck1-spitze${names3[apex]}`;
  }
  const d2 = [sideSq(P, 0, 1), sideSq(P, 0, 2), sideSq(P, 1, 2)];
  if (d2.some((x) => x === 0 || x > 700)) return null;
  const eqN = (d2[0] === d2[1] ? 1 : 0) + (d2[0] === d2[2] ? 1 : 0) + (d2[1] === d2[2] ? 1 : 0);
  if ((kind === "spitze" && eqN !== 1) || (kind === "keines" && eqN !== 0)) return null;
  const steps = [...lenSteps(P, "auto"), withTriFig(kindStep(rng, right, d2), triFig(P, equalSides(d2)), kindFigText(right))];
  return { intro: triIntro(P), steps, context: ctx };
}

function perpPair(rng: Rng, hi = 4): [V3, V3] | null {
  const u = randV(rng, -hi, hi), w = randV(rng, -hi, hi);
  if (isZeroV(u) || isZeroV(w) || dotV(u, w) !== 0 || isCollinear(u, w)) return null;
  if (n2V(u) > 30 || n2V(w) > 30) return null;
  return [u, w];
}
function dreiLv2(rng: Rng): Draft | null {
  const pp = perpPair(rng);
  if (!pp) return null;
  const apex = randInt(rng, 0, 2);
  const base = randPt(rng, -4, 4);
  const P = triFrom(apex, base, pp[0], pp[1]);
  const sides: [number, number][] = [[0, 1], [0, 2], [1, 2]];
  const sqs = sides.map(([i, j]) => sideSq(P, i, j));
  const rows = sides.map(([i, j], k) => {
    const D = subV(P[j], P[i]);
    const wr = [pm(D.reduce((s, x) => s + Math.abs(x), 0), "Das ist die Summe der Komponenten, nicht der Quadrate.", "Jede Komponente wird quadriert.", "Quadriere jede Komponente und addiere.", 0, undefined, "dreieck.nicht-quadriert")];
    return [[`${names3[i]}${names3[j]}`], [colTxt(D)], [N(sqs[k], wr, { width: 3 })]] as never;
  });
  const s1 = step("Berechne zu jeder Seite das Quadrat ihrer Länge.", [{ t: "table", head: [["Seite"], ["Vektor"], ["Quadrat der Länge"]], rows: sides.map(([i, j], k) => [[`${names3[i]}${names3[j]}`], [colTxt(subV(P[j], P[i])).replace(/ \| /g, "|")], [N(sqs[k], [pm(subV(P[j], P[i]).reduce((s, x) => s + Math.abs(x), 0), "Das ist die Summe der Komponenten, nicht der Quadrate.", "Jede Komponente wird quadriert.", "Quadriere jede Komponente und addiere.", 0, undefined, "dreieck.nicht-quadriert")], { width: 3 })]]) as never }], `Beginne mit AB=${colTxt(subV(P[1], P[0]))}: Welche Quadrate seiner Komponenten addierst du?`, sqs.join(", "), sides.map(([i, j], k) => W(`Seite ${names3[i]}${names3[j]}`, "Spitze minus Fuß, dann Quadratsumme.", `${abLine(names3[i], names3[j], P[i], P[j])},\\quad \\left|${texAB(names3[i], names3[j])}\\right|^{2}=${sqSum(subV(P[j], P[i]))}=${tn(sqs[k])}`)));
  void rows;
  const order = [0, 1, 2].sort((a, b) => sqs[a] - sqs[b]);
  const big = order[2];
  s1.hintRetry = sqPartsRetry(subV(P[1], P[0]), sqs);
  const small = [order[0], order[1]];
  const sideName = (k: number) => `${names3[sides[k][0]]}${names3[sides[k][1]]}`;
  const eqText = (a: number, b: number, c: number) => `${sqs[a]} + ${sqs[b]} = ${sqs[c]}`;
  const eqs = [[0, 1, 2], [0, 2, 1], [1, 2, 0]].map(([a, b, c]) => eqText(a, b, c));
  const rightEq = eqText(small[0], small[1], big);
  const rightKey = (() => { const a = Math.min(small[0], small[1]), b = Math.max(small[0], small[1]); return eqText(a, b, big); })();
  const eqOpts = [...new Set(eqs)];
  const rightOpt = eqOpts.find((e) => e === rightKey)!;
  void rightEq;
  const s2 = step("Welche Gleichung gilt für die Quadrate der Seitenlängen?", [choiceOf(rng, rightOpt, eqOpts.filter((e) => e !== rightOpt).map((e) => ({ text: e, message: "Diese Gleichung stimmt nicht: Prüfe die Rechnung mit den Zahlen.", next: "Beim Satz des Pythagoras steht das größte Quadrat allein auf einer Seite.", short: "Das größte Quadrat steht allein." })))], `Die Quadrate sind ${sqs.join(", ")}. Welche Zahl ist die größte?`, rightOpt, [W("Pythagoras prüfen", `Die Seite ${sideName(big)} hat das größte Quadrat (${sqs[big]}).`, `${sqs[small[0]]}+${sqs[small[1]]}=${sqs[big]}`)]);
  const opp = [0, 1, 2].filter((v) => v !== sides[big][0] && v !== sides[big][1])[0];
  const s3 = step("In welchem Punkt liegt der rechte Winkel?", [choiceOf(rng, names3[opp], names3.filter((n) => n !== names3[opp]).map((n) => ({ text: n, message: `Der rechte Winkel liegt gegenüber der längsten Seite ${sideName(big)}, also nicht bei ${n}.`, next: "Die längste Seite liegt dem rechten Winkel gegenüber (Hypotenuse).", short: "Der rechte Winkel liegt gegenüber der längsten Seite." })))], `Vergleiche die Quadrate ${sqs.join(", ")}. Welche Seite gehört zur größten Zahl?`, names3[opp], [W("Rechter Winkel", `Die längste Seite ${sideName(big)} liegt dem rechten Winkel gegenüber.`, `\\text{rechter Winkel bei }${names3[opp]}`)]);
  return { intro: triIntro(P), steps: [s1, s2, withTriFig(s3, triFig(P, [], opp), `Der rechte Winkel liegt bei ${names3[opp]}, gegenüber der längsten Seite ${sideName(big)}.`)], context: "dreieck2" };
}

function dreiLv3(rng: Rng): Draft | null {
  if (rng() < 0.3) {
    // Spitze beliebig, nur Quadrate
    const apex = randInt(rng, 0, 2);
    const u = quadVec(rng, { dMax: 13, dMin: 3 });
    const d = intNorm(u)!;
    const q = pick(rng, QUADS.filter((x) => x.d === d));
    const w = permSign(rng, [q.a, q.b, q.c]);
    if (isCollinear(u, w) || eqV(u, w)) return null;
    const P = triFrom(apex, randPt(rng, -4, 4), u, w);
    const d2 = [sideSq(P, 0, 1), sideSq(P, 0, 2), sideSq(P, 1, 2)];
    const third = d2.filter((x) => x !== d * d);
    if (third.length !== 1 || third[0] === d * d || third[0] > 700) return null;
    const steps = [...lenSteps(P, "sq-sq-sq"), withTriFig(kindStep(rng, `gleichschenklig mit Spitze ${names3[apex]}`, d2), triFig(P, equalSides(d2)), kindFigText(`gleichschenklig mit Spitze ${names3[apex]}`))];
    return { intro: triIntro(P), steps, context: `dreieck3-spitze${names3[apex]}` };
  }
  // Nahtreffer: AB · AC = ±1
  const u = randV(rng, -3, 3), w = randV(rng, -3, 3);
  if (isZeroV(u) || isZeroV(w) || Math.abs(dotV(u, w)) !== 1) return null;
  const P = triFrom(0, randPt(rng, -4, 4), u, w);
  const d2 = [sideSq(P, 0, 1), sideSq(P, 0, 2), sideSq(P, 1, 2)];
  if (new Set(d2).size < 3) return null;
  const sorted = [...d2].sort((a, b) => a - b);
  const [x, y, z] = sorted;
  if (x + y === z) return null; // sonst wäre das Dreieck doch rechtwinklig (anderer Eckpunkt)
  const s1 = lenSteps(P, "sq-sq-sq");
  const sNo = step("Ist das Dreieck rechtwinklig?", [choiceOf(rng, "Nein", [{ text: "Ja", message: `Prüfe die Pythagoras-Gleichung genau: ${x} + ${y} = ${x + y}, nicht ${z}.`, next: "Das größte Quadrat muss gleich der Summe der beiden anderen sein.", short: `${x} + ${y} ≠ ${z}` }])], `Die Quadrate sind ${x}, ${y} und ${z}. Was ergibt die Summe der beiden kleineren?`, "Nein", [W("Pythagoras prüfen", "Das größte Quadrat müsste gleich der Summe der beiden anderen sein.", `${x}+${y}=${x + y}\\neq ${z}`)]);
  const why = `${x} + ${y} = ${x + y}, aber das größte Quadrat ist ${z}`;
  const sWhy = step("Welche Begründung ist richtig?", [choiceOf(rng, why, [
    { text: "Keine zwei Seiten sind gleich lang, also ist es nicht rechtwinklig.", message: "Ein rechtwinkliges Dreieck muss nicht gleichschenklig sein – entscheidend ist die Pythagoras-Gleichung.", next: "Prüfe, ob die Summe der zwei kleineren Quadrate das größte Quadrat ergibt.", short: "Entscheidend ist die Pythagoras-Gleichung." },
    { text: `${x} + ${z} = ${x + z} ≠ ${y}, das Dreieck ist deshalb nicht rechtwinklig`, message: "Das größte Quadrat steht allein auf einer Seite: Es muss die Summe der beiden kleineren sein.", next: "Prüfe die Gleichung mit dem größten Quadrat allein.", short: "Das größte Quadrat steht allein." },
  ])], `Die Quadrate sind ${x}, ${y} und ${z}. Welche Summe müsste das größte ergeben?`, why, [W("Begründung", "Die Summe der beiden kleineren Quadrate ist nicht das größte Quadrat.", `${x}+${y}=${x + y}\\neq ${z}`)]);
  return { intro: triIntro(P), steps: [...s1, sNo, withTriFig(sWhy, triFig(P, []), "Der Winkel bei A ist fast, aber nicht genau ein rechter: Die Quadrate der Seitenlängen erfüllen den Satz des Pythagoras nicht.")], context: "dreieck3-nahtreffer" };
}
reg("vek-dreieck-art", dreiLv1, dreiLv2, dreiLv3);

// ===========================================================================
// 2. vek-parameter-dreieck

/** Familie: A = T, B = T + (2m | 2m | 0), C = T + (m+k | m−k | h) in vertauschten Achsenrollen */
interface PFam { m: number; h: number; T: V3; perm: number[]; par: string }
const ROLE_PERM = (rng: Rng) => shuffle(rng, [0, 1, 2]);
const posOfRole = (f: PFam, role: number) => f.perm.indexOf(role);
/** Komponenten (Zahl oder Term in k) in Positionsreihenfolge: rolle 0 = m+k, 1 = m−k, 2 = h */
function famComps(f: PFam, which: "A" | "B" | "C"): { c: number; kk: 1 | -1 | 0 }[] {
  const base: { c: number; kk: 1 | -1 | 0 }[] = which === "A" ? [{ c: 0, kk: 0 }, { c: 0, kk: 0 }, { c: 0, kk: 0 }] : which === "B" ? [{ c: 2 * f.m, kk: 0 }, { c: 2 * f.m, kk: 0 }, { c: 0, kk: 0 }] : [{ c: f.m, kk: 1 }, { c: f.m, kk: -1 }, { c: f.h, kk: 0 }];
  const out: { c: number; kk: 1 | -1 | 0 }[] = [{ c: 0, kk: 0 }, { c: 0, kk: 0 }, { c: 0, kk: 0 }];
  for (let r = 0; r < 3; r++) out[posOfRole(f, r)] = { c: base[r].c + f.T[posOfRole(f, r)], kk: base[r].kk };
  return out;
}
const linTex = (e: { c: number; kk: 1 | -1 | 0 }, par: string): string => {
  if (e.kk === 0) return tn(e.c);
  const p = e.kk === 1 ? par : `-${par}`;
  return e.c === 0 ? p : e.kk === 1 ? `${tn(e.c)}+${par}` : `${tn(e.c)}-${par}`;
};
const ptTexK = (name: string, f: PFam, w: "A" | "B" | "C") => `${name}\\left(${famComps(f, w).map((e) => linTex(e, f.par)).join("\\,|\\,")}\\right)`;
const sqLin = (e: { c: number; kk: 1 | -1 | 0 }, par: string): string => (e.kk === 0 ? `${sq(e.c)}` : `\\left(${linTex(e, par)}\\right)^{2}`);
const famFor = (rng: Rng, mode: "free" | "equilateral"): PFam | null => {
  const par = pick(rng, ["k", "t", "a", "p", "s"]);
  const T = randPt(rng, -3, 3);
  let m: number, h: number;
  if (mode === "equilateral") {
    // kopfrechentauglich: |AB|² = 8m² höchstens 128, k ganzzahlig (k² = 3m² − h²/2 ist eine Quadratzahl)
    const good: number[][] = [];
    for (const [mm, hh] of [[1, 2], [2, 4], [3, 2], [3, 6], [4, 8]]) { const k2 = 3 * mm * mm - (hh * hh) / 2; const kk = Math.round(Math.sqrt(k2)); if (k2 > 0 && kk * kk === k2) good.push([mm, hh, kk]); }
    const g = pick(rng, good);
    [m, h] = [g[0], g[1]];
  } else { m = randInt(rng, 1, 4); h = randInt(rng, 1, 6); }
  return { m, h, T, perm: ROLE_PERM(rng), par };
};

const termWrongs = (f: PFam) => {
  const c0 = 2 * f.m * f.m + f.h * f.h, p = f.par;
  return [
    { term: `${c0 - f.h * f.h}+2${p}^2`, message: `Die Komponente ${f.h} gehört auch zum Betrag: Ihr Quadrat fehlt.`, next: "Quadriere alle drei Komponenten und addiere." },
    { term: `${2 * f.m * f.m + f.h * f.h}+${2 * f.m}${p}`, message: `Beim Quadrieren von (… − ${p}) bleibt ${p}² stehen: Das ${p}² fällt nicht weg.`, next: "Binomische Formel: (a ± b)² = a² ± 2ab + b²." },
    { term: `${c0}`, message: `Die ${p}²-Terme fallen nicht weg: In beiden Klammern steht ${p}² (positiv).`, next: "Multipliziere beide Klammern aus und fasse zusammen." },
    { term: `${2 * f.m + f.h}`, message: "Du hast die Komponenten addiert, nicht quadriert.", next: "Quadriere jede Komponente und addiere die Quadrate." },
  ];
};
const famIntro = (f: PFam): Content[] => [{ t: "text", parts: [`Gegeben sind die Punkte A, B und C mit dem Parameter ${f.par}.`] }, mt(`\\begin{aligned}&${ptTexK("A", f, "A")}\\\\&${ptTexK("B", f, "B")}\\\\&${ptTexK("C", f, "C")}\\end{aligned}`)];

type Comp = { c: number; kk: 1 | -1 | 0 };
/** Komponente als Eingabe-Term (Klartext): 3, k, -k, 2+k, 2-k */
const termStr = (e: Comp, par: string): string => (e.kk === 0 ? String(e.c) : e.c === 0 ? (e.kk === 1 ? par : `-${par}`) : `${e.c}${e.kk === 1 ? "+" : "-"}${par}`);
/** Spaltenvektor, dessen Komponenten Terme in par sein dürfen (Eingabe) */
function termColInput(lead: string, d: Comp[], par: string, back: Comp[]): Content {
  const m = mx().t(lead);
  const idx = d.map((e, i) => {
    const wr: TermMis[] = [
      { term: termStr({ c: -e.c, kk: (-e.kk || 0) as Comp["kk"] }, par), message: "Das ist die Gegenrichtung: Spitze minus Fuß, nicht Fuß minus Spitze.", next: "Rechne Spitze minus Fuß; bei der Klammer wechseln beide Vorzeichen." },
      { term: termStr(back[i], par), message: `Hier wurde addiert statt subtrahiert: Beim Verbindungsvektor wird Komponente für Komponente subtrahiert.`, next: "Spitze minus Fuß." },
    ];
    m.slots.push(tgap(termStr(e, par), [par], wr));
    return m.slots.length - 1;
  });
  return m.t(texCol(idx.map((i) => `\\slot{${i}}`))).done();
}
const colLin = (d: Comp[], par: string) => texCol(d.map((e) => linTex(e, par)));
/** Summe der Komponenten von Fuß und Spitze (typischer Fehler: addieren statt subtrahieren) */
const sumComps = (f: PFam, from: "A" | "B" | "C", to: "A" | "B" | "C"): Comp[] => { const a = famComps(f, from), b = famComps(f, to); return a.map((x, i) => ({ c: x.c + b[i].c, kk: (x.kk + b[i].kk) as Comp["kk"] })); };
/** Schritt „Verbindungsvektor“ mit Termfeldern; names = angezeigte Namen, internal = Familienpunkte */
function vecStep(f: PFam, nu: string, nv: string, iu: "A" | "B" | "C", iv: "A" | "B" | "C") {
  const d = famDiff(f, iu, iv);
  return step(`Bestimme den Verbindungsvektor ${nu}${nv}.`, [termColInput(`${texAB(nu, nv)}=`, d, f.par, sumComps(f, iu, iv))], `Rechne ${nv} minus ${nu}, Komponente für Komponente. ${f.par} rechnest du dabei wie eine Zahl mit.`, `${nu}${nv} = (${d.map((e) => termStr(e, f.par)).join(" | ")})ᵀ`, [
    W("Verbindungsvektor", "Spitze minus Fuß, Komponente für Komponente.", `${texAB(nu, nv)}=\\vec{${nv.toLowerCase()}}-\\vec{${nu.toLowerCase()}}=${colLin(d, f.par)}`),
  ]);
}
type PName = "A" | "B" | "C";
/** typische Fehlterme zu |XY|² (ohne Lösung) */
const sqDefaultWrongs = (q: { c0: number; c1: number; c2: number }, d: Comp[], p: string): TermMis[] => [
  { term: polyStr({ ...q, c0: q.c0 - d[2].c * d[2].c }, p), message: "Eine Komponente fehlt: Alle drei Quadrate gehören zur Länge.", next: "Quadriere alle drei Komponenten und addiere." },
  { term: polyStr({ ...q, c2: 0 }, p) || "0", message: `Die ${p}²-Terme fallen nicht einfach weg: Quadrate sind nie negativ.`, next: "Multipliziere die Klammern aus (binomische Formeln) und fasse zusammen." },
  { term: polyStr({ c0: d.reduce((x, e) => x + e.c, 0), c1: d.reduce((x, e) => x + e.kk, 0), c2: 0 }, p) || "0", message: "Du hast die Komponenten addiert, nicht quadriert.", next: "Quadriere jede Komponente und addiere die Quadrate." },
  { term: polyStr({ ...q, c1: 0 }, p) || "0", message: `Beim Quadrieren einer Klammer mit ${p} entsteht ein gemischtes Glied: (a ± b)² = a² ± 2ab + b².`, next: "Binomische Formel: (a ± b)² = a² ± 2ab + b²." },
];
/** Termfeld für |XY|²: auch das unausgerechnete Quadrat der Klammern gilt als „stimmt, fasse noch zusammen“ (form combined → neue Zeile) */
const sqTermGap = (f: PFam, d: Comp[], wrongs?: TermMis[]) => {
  const q = polyOf(d), p = f.par;
  return tgap(polyStr(q, p), [p], wrongs ?? sqDefaultWrongs(q, d, p), { form: "combined" });
};
/** ausmultiplizierte Klammer in Klammern: (m ± k)² → (m² ± 2mk + k²) */
const parenX = (e: Comp, p: string): string => (e.kk === 0 ? tn(e.c * e.c) : e.c === 0 ? `${p}^{2}` : `\\left(${tn(e.c * e.c)}${e.c * e.kk > 0 ? "+" : "-"}${2 * Math.abs(e.c)}${p}+${p}^{2}\\right)`);
/** ohne Klammern, noch nicht zusammengefasst: 9 − 6k + k² + 36 + 9 + 6k + k² */
const flatX = (d: Comp[], p: string): string => {
  const terms: string[] = [];
  for (const e of d) {
    if (e.kk === 0) terms.push(tn(e.c * e.c));
    else {
      if (e.c !== 0) { terms.push(tn(e.c * e.c)); terms.push(`${e.c * e.kk > 0 ? "" : "-"}${2 * Math.abs(e.c)}${p}`); }
      terms.push(`${p}^{2}`);
    }
  }
  return terms.map((t, i) => (i === 0 ? t : t.startsWith("-") ? t : `+${t}`)).join("");
};
/** Lösungsweg zu |XY|²: Quadrieren, Klammern auflösen (binomische Formel), zusammenfassen – Zeile für Zeile untereinander */
const sqWorkTex = (d: Comp[], nu: string, nv: string, p: string): string => {
  const q = polyOf(d);
  return `\\begin{aligned}\\left|${texAB(nu, nv)}\\right|^{2}&=${d.map((e) => sqLin(e, p)).join("+")}\\\\&=${d.map((e) => parenX(e, p)).join("+")}\\\\&=${flatX(d, p)}\\\\&=${polyDisp(q, p)}\\end{aligned}`;
};
const sqWorked = (f: PFam, d: Comp[], nu: string, nv: string) => W(`Quadrat der Länge von ${nu}${nv}`, `Quadriere jede Komponente (Klammern mit ${f.par}: binomische Formel), löse die Klammern auf und fasse zusammen.`, sqWorkTex(d, nu, nv, f.par));
const binomHint = (): Content[] => [mt("\\left(a+b\\right)^{2}=a^{2}+2ab+b^{2}\\qquad\\left(a-b\\right)^{2}=a^{2}-2ab+b^{2}")];
const SQ_HINT = (p: string, ds: Comp[][]) => {
  const kd = ds.flat().find((e) => e.kk !== 0);
  const first = kd ? termStr(kd, p) : p;
  return `Beginne mit der Komponente ${first}: Wie lautet ihre binomische Formel, und welche Glieder entstehen daraus?`;
};
const polyExpl = (q: { c0: number; c1: number; c2: number }, p: string) => polyDisp(q, p).replace(/\^\{2\}/g, "²");
/** erster Schritt beim Quadrieren: eine Klammer mit Parameter ausmultiplizieren, nie das Endergebnis */
function sqFirstRetry(ds: Comp[][], p: string, answers: string[]): string {
  const all = ds.flat().filter((e) => e.kk !== 0);
  const e = all.find((x) => x.c !== 0) ?? all[0];
  if (!e) return `Quadriere zuerst die Komponenten mit ${p}.`;
  if (e.c === 0) return `Quadriere zuerst ${e.kk === 1 ? p : `-${p}`}, das ergibt $${p}^{2}$.`;
  const head = `Quadriere zuerst ${linTex(e, p)}`;
  const mid = `${e.c * e.c}${e.c * e.kk > 0 ? "+" : "-"}${2 * Math.abs(e.c)}${p}+${p}^2`;
  return answers.includes(mid) ? `${head}.` : `${head}, das ergibt $${mid}$.`;
}
/** Schritt „Quadrat der Länge“ mit gegebenem Verbindungsvektor */
function sqStep(f: PFam, nu: string, nv: string, iu: PName, iv: PName, wrongsOverride?: TermMis[]) {
  const d = famDiff(f, iu, iv), p = f.par;
  const q = polyOf(d);
  const s = step(`Berechne das Quadrat der Länge von ${nu}${nv} in Abhängigkeit von ${p}.`, [mt(`${texAB(nu, nv)}=${colLin(d, p)}`), mx().t(`\\left|${texAB(nu, nv)}\\right|^{2}=`).gap(sqTermGap(f, d, wrongsOverride)).done()], SQ_HINT(p, [d]), polyExpl(q, p), [sqWorked(f, d, nu, nv)]);
  s.hintShow = binomHint();
  s.hintRetry = sqFirstRetry([d], p, [polyStr(q, p)]);
  return s;
}
/** Komponente, an der der Tipp zeigt: erste mit Parameter, sonst die erste des ersten Vektors */
function vecsPick(f: PFam, pairs: [PName, PName][], names: (readonly [string, string])[]) {
  for (let j = 0; j < pairs.length; j++) {
    const a = famComps(f, pairs[j][0]), b = famComps(f, pairs[j][1]);
    for (let i = 0; i < 3; i++) if (a[i].kk !== 0 || b[i].kk !== 0) return { j, i, a: a[i], b: b[i], u: names[j][0], v: names[j][1] };
  }
  const a = famComps(f, pairs[0][0]), b = famComps(f, pairs[0][1]);
  return { j: 0, i: 0, a: a[0], b: b[0], u: names[0][0], v: names[0][1] };
}
const ORD = ["ersten", "zweiten", "dritten"];
const spaced = (t: string) => t.replace(/(?<=.)-/g, " − ").replace(/^-/, "−").replace(/\+/g, " + ");
function vecsHint(f: PFam, pairs: [PName, PName][], names: (readonly [string, string])[]): string {
  const k = vecsPick(f, pairs, names);
  return `Rechne bei ${k.u}${k.v} in der ${ORD[k.i]} Komponente (${spaced(termStr(k.b, f.par))}) − (${spaced(termStr(k.a, f.par))}). Das Minuszeichen gilt für die ganze zweite Klammer.`;
}
function vecsRetry(f: PFam, pairs: [PName, PName][], names: (readonly [string, string])[]): string {
  const k = vecsPick(f, pairs, names);
  const parts: string[] = [];
  const add = (e: Comp, sign: 1 | -1) => {
    if ((e.kk === 0 && e.c !== 0) || (e.kk !== 0 && e.c !== 0) || (e.kk === 0 && parts.length === 0)) parts.push(`${sign * e.c}`.replace("-", "−"));
    if (e.kk !== 0) parts.push(`${sign * e.kk === 1 ? "" : "−"}${f.par}`);
  };
  add(k.b, 1); add(k.a, -1);
  const txt = parts.map((t, i) => (i === 0 ? t : t.startsWith("−") ? `− ${t.slice(1)}` : `+ ${t}`)).join(" ");
  return `Löse die Klammern der ${ORD[k.i]} Komponente von ${k.u}${k.v} zuerst auf: ${txt}. Fasse danach die Zahlen und die ${f.par}-Glieder getrennt zusammen.`;
}
/** Schritt „alle Verbindungsvektoren“: je Vektor eine Zeile mit Termfeldern */
function vecsStep(f: PFam, pairs: [PName, PName][], nameOf: (n: PName) => string) {
  const ds = pairs.map(([u, v]) => famDiff(f, u, v));
  const names = pairs.map(([u, v]) => [nameOf(u), nameOf(v)] as const);
  const list = names.map(([u, v]) => `${u}${v}`);
  const text = list.length === 2 ? `${list[0]} und ${list[1]}` : `${list[0]}, ${list[1]} und ${list[2]}`;
  const s = step(`Bestimme die Verbindungsvektoren ${text}.`, pairs.map(([u, v], i) => termColInput(`${texAB(names[i][0], names[i][1])}=`, ds[i], f.par, sumComps(f, u, v))),
    vecsHint(f, pairs, names), names.map(([u, v], i) => `${u}${v} = (${ds[i].map((e) => termStr(e, f.par)).join(" | ")})ᵀ`).join("; "),
    names.map(([u, v], i) => W(`Verbindungsvektor ${u}${v}`, "Spitze minus Fuß, Komponente für Komponente.", `${texAB(u, v)}=\\vec{${v.toLowerCase()}}-\\vec{${u.toLowerCase()}}=${colLin(ds[i], f.par)}`)));
  s.hintRetry = vecsRetry(f, pairs, names);
  return s;
}
/**
 * Schritt „alle Längenquadrate“ (die Vektoren stehen oben): eine ausgerichtete Formelzeile je Vektor, zusammen in EINEM Formelblock,
 * damit „stimmt, fasse noch zusammen“ auch bei mehreren Feldern eine neue Zeile öffnet. numeric = Vektoren ohne Parameter (Zahlfeld).
 */
function sqsStep(f: PFam, pairs: [PName, PName][], nameOf: (n: PName) => string, o: { wrongs?: (TermMis[] | undefined)[]; numeric?: { index: number; ans: number; mistakes: ReturnType<typeof pm>[] } } = {}) {
  const p = f.par;
  const ds = pairs.map(([u, v]) => famDiff(f, u, v));
  const names = pairs.map(([u, v]) => [nameOf(u), nameOf(v)] as const);
  const m = mx();
  m.t("\\begin{aligned}");
  names.forEach(([u, v], i) => {
    m.t(`${i ? "\\\\" : ""}\\left|${texAB(u, v)}\\right|^{2}&=`);
    if (o.numeric && o.numeric.index === i) m.num(o.numeric.ans, o.numeric.mistakes, { width: 3 });
    else m.gap(sqTermGap(f, ds[i], o.wrongs?.[i]));
  });
  m.t("\\end{aligned}");
  const list = names.map(([u, v]) => `${u}${v}`);
  const text = list.length === 2 ? `${list[0]} und ${list[1]}` : `${list[0]}, ${list[1]} und ${list[2]}`;
  const given = names.map(([u, v], i) => `${texAB(u, v)}=${colLin(ds[i], p)}`);
  const s = step(`Berechne die Quadrate der Längen von ${text} (|…|²) in Abhängigkeit von ${p}.`, [...given.flatMap((_, i) => (i % 2 ? [] : [mt(given.slice(i, i + 2).join("\\qquad "))])), m.done("left")],
    SQ_HINT(p, ds), names.map(([u, v], i) => `|${u}${v}|² = ${polyExpl(polyOf(ds[i]), p)}`).join("; "),
    names.map(([u, v], i) => (o.numeric && o.numeric.index === i ? W(`Quadrat der Länge von ${u}${v}`, "Dieser Vektor enthält keinen Parameter: nur Zahlen quadrieren und addieren.", `\\left|${texAB(u, v)}\\right|^{2}=${ds[i].map((e) => `${tp(e.c)}^{2}`).join("+")}=${tn(polyOf(ds[i]).c0)}`) : sqWorked(f, ds[i], u, v))));
  s.hintShow = binomHint();
  s.hintRetry = sqFirstRetry(ds, p, ds.map((e) => polyStr(polyOf(e), p)));
  return s;
}

function parLv1(rng: Rng): Draft | null {
  const f = famFor(rng, "free");
  if (!f) return null;
  const c0 = 2 * f.m * f.m + f.h * f.h;
  const wr = termWrongs(f).map((x) => ({ term: x.term, message: x.message, next: x.next }));
  const s1 = vecStep(f, "A", "C", "A", "C");
  const s2 = sqStep(f, "A", "C", "A", "C", wr);
  void c0;
  return { intro: famIntro(f), steps: [s1, s2], context: "param1" };
}
/** Differenz zweier Familienpunkte (interne Namen A, B, C) als Komponenten c + kk·Parameter */
function famDiff(f: PFam, from: "A" | "B" | "C", to: "A" | "B" | "C"): { c: number; kk: 1 | -1 | 0 }[] {
  const a = famComps(f, from), b = famComps(f, to);
  return a.map((x, i) => ({ c: b[i].c - x.c, kk: (b[i].kk - x.kk) as 1 | -1 | 0 }));
}
const polyOf = (d: { c: number; kk: number }[]) => ({ c0: d.reduce((s, e) => s + e.c * e.c, 0), c1: d.reduce((s, e) => s + 2 * e.c * e.kk, 0), c2: d.reduce((s, e) => s + e.kk * e.kk, 0) });
const polyStr = (q: { c0: number; c1: number; c2: number }, p: string) => `${q.c0}${q.c1 ? `${q.c1 > 0 ? "+" : ""}${q.c1}${p}` : ""}${q.c2 ? `+${q.c2}${p}^2` : ""}`;
const polyDisp = (q: { c0: number; c1: number; c2: number }, p: string) => `${tn(q.c0)}${q.c1 ? `${q.c1 > 0 ? "+" : "-"}${Math.abs(q.c1) === 1 ? "" : Math.abs(q.c1)}${p}` : ""}${q.c2 ? `+${q.c2 === 1 ? "" : q.c2}${p}^{2}` : ""}`;


function parLv2(rng: Rng): Draft | null {
  const f = famFor(rng, "free");
  if (!f) return null;
  const p = f.par;
  // Beschriftung: interne Punkte (Basis 1, Basis 2, Spitze) ↔ angezeigte Namen A, B, C
  const lab = shuffle(rng, ["A", "B", "C"]);
  const intOf = (disp: string) => (["A", "B", "C"] as const)[lab.indexOf(disp)];
  const apexDisp = lab[2];
  const pointsTex = ["A", "B", "C"].map((n) => ptTexK(n, f, intOf(n)));
  const intro: Content[] = [{ t: "text", parts: [`Gegeben sind die Punkte A, B und C mit dem Parameter ${p}.`] }, mt(`\\begin{aligned}${pointsTex.map((x) => `&${x}`).join("\\\\")}\\end{aligned}`)];
  const pairs: ["A" | "B" | "C", "A" | "B" | "C"][] = [["A", "B"], ["A", "C"], ["B", "C"]];
  const prs = pairs.map(([u, v]) => [intOf(u), intOf(v)] as [PName, PName]);
  const steps = [vecsStep(f, prs, (n) => lab[(["A", "B", "C"] as const).indexOf(n)]), sqsStep(f, prs, (n) => lab[(["A", "B", "C"] as const).indexOf(n)])];
  const right = `gleichschenklig mit Spitze ${apexDisp}`;
  const kinds = ["A", "B", "C"].map((n) => `gleichschenklig mit Spitze ${n}`);
  const s4 = step(`Welche Aussage gilt für jeden Wert von ${p}?`, [choiceOf(rng, right, [...kinds.filter((x) => x !== right), "gleichseitig"].map((t) => ({
    text: t,
    message: t === "gleichseitig" ? `Gleichseitig müsste für jeden Wert von ${p} gelten, dass alle drei Terme gleich sind – das tun sie nicht.` : `In ${t.slice(-1)} treffen sich zwei Seiten, die nicht für jeden Wert von ${p} gleich lang sind.`,
    next: "Vergleiche die drei Terme: Welche zwei sind gleich?", short: "Vergleiche die drei Terme.",
  })))], `Vergleiche die Terme für |AB|², |AC|² und |BC|²: Welche 2 der 3 sind für jeden Wert von ${p} gleich?`, right, [W("Vergleich", `Zwei Terme sind gleich: Die Spitze liegt in ${apexDisp}.`, pairs.map(([u, v]) => `\\left|${texAB(u, v)}\\right|^{2}=${polyDisp(polyOf(famDiff(f, intOf(u), intOf(v))), p)}`).join(",\\ "))]);
  return { intro, steps: [...steps, s4], context: `param2-spitze${apexDisp}` };
}
function parLv3(rng: Rng): Draft | null {
  const f = famFor(rng, "equilateral");
  if (!f) return null;
  const c0 = 2 * f.m * f.m + f.h * f.h, ab2 = 8 * f.m * f.m;
  const p = f.par;
  const kVal = Math.sqrt((ab2 - c0) / 2);
  if (!Number.isInteger(kVal) || kVal <= 0) return null;
  const kSq = kVal * kVal;
  const dAB = famDiff(f, "A", "B").map((e) => e.c) as V3;
  const prs: [PName, PName][] = [["A", "C"], ["A", "B"]];
  const sA = vecsStep(f, prs, (n) => n);
  const abMis = [pm(Math.sqrt(ab2), "Das ist die Länge, nicht ihr Quadrat.", "Gefragt ist |AB|², also vor dem Wurzelziehen.", "Addiere die Quadrate der Komponenten und ziehe keine Wurzel.", 0), pm(dAB.reduce((x, y) => x + Math.abs(y), 0), "Du hast die Komponenten addiert, nicht quadriert.", "Erst quadrieren, dann addieren.", "Quadriere jede Komponente und addiere die Quadrate.", 0)].filter((m) => m.value !== ab2);
  const sB = sqsStep(f, prs, (n) => n, { wrongs: [termWrongs(f).map((x) => ({ term: x.term, message: x.message, next: x.next })), undefined], numeric: { index: 1, ans: ab2, mistakes: abMis } });
  const sE = step(`Das Dreieck ABC ist für jeden Wert von ${p} gleichschenklig mit der Spitze C. Es ist gleichseitig, wenn |AC|² = |AB|² gilt. Löse diese Gleichung nach ${p}².`, [mt(`${c0}+2${p}^{2}=${ab2}`), mx().t(`${p}^{2}=`).num(kSq, [pm(ab2 - c0, `Du hast noch nicht durch 2 geteilt: Aus 2${p}² = ${ab2 - c0} folgt ${p}² = ${kSq}.`, "Die Gleichung lautet 2·p² = Rest.", "Teile beide Seiten durch 2.", 0), pm(ab2 + c0, "Die Zahl auf der linken Seite wird subtrahiert, nicht addiert.", "Bringe die Zahl ohne Parameter auf die rechte Seite.", "Subtrahiere " + c0 + " auf beiden Seiten.", 0), pm(kVal, `Das ist ${p}, nicht ${p}²: Hier steht noch das Quadrat.`, "Erst nach dem Quadrat auflösen, dann die Wurzel ziehen.", "Die Wurzel ziehst du erst im nächsten Schritt.", 0)].filter((m) => m.value !== kSq), { width: 3 }).done()], `Bringe ${c0} auf die rechte Seite und teile durch 2.`, `${p}² = ${kSq}`, [
    W("Gleichung", "Gleichseitig: alle Seiten gleich lang.", `\\left|${texAB("A", "C")}\\right|^{2}=\\left|${texAB("A", "B")}\\right|^{2}\\ \\Rightarrow\\ ${c0}+2${p}^{2}=${ab2}`),
    W("Nach Parameter auflösen", `${c0} + 2${p}² = ${ab2}`, `2${p}^{2}=${tn(ab2 - c0)}\\ \\Rightarrow\\ ${p}^{2}=${tn(kSq)}`),
  ]);
  sE.hintRetry = `Ziehe zuerst ${c0} von ${ab2} ab, das ergibt ${ab2 - c0}. Halbiere diese Zahl dann.`;
  const s2 = step(`Bestimme alle Werte von ${p}, für die ABC gleichseitig ist.`, [{ t: "solset", answer: [kVal, -kVal] }], `Ziehe die Wurzel aus ${p}². Warum gibt es dabei 2 Lösungen?`, `${p} = ${kVal} oder ${p} = ${-kVal}`, [
    W("Wurzel ziehen", "Zwei Lösungen.", `${p}^{2}=${tn(kSq)}\\ \\Rightarrow\\ ${p}=\\pm ${tn(kVal)}`),
  ]);
  const Cpt = famComps(f, "C").map((e) => e.c + e.kk * kVal) as V3;
  const s3 = step(`Gib den Punkt C für den positiven Wert von ${p} an.`, [ptInput(Cpt, { name: "C", wrongs: [{ v: famComps(f, "C").map((e) => e.c - e.kk * kVal), message: `Du hast den negativen Wert von ${p} eingesetzt.`, next: `Setze ${p} = ${kVal} ein.` }, { v: famComps(f, "C").map((e) => e.c), message: `Setze den Wert von ${p} auch in die Komponenten ein, in denen ${p} steht.` }] })], `Setze den positiven Wert von ${p} in die 3 Koordinaten von C ein. Womit beginnst du?`, `C(${Cpt.map(fm).join(" | ")})`, [W("Einsetzen", `Für ${p} = ${kVal}.`, `C=\\left(${famComps(f, "C").map((e) => (e.kk === 0 ? tn(e.c) : e.kk === 1 ? `${tn(e.c)}+${tn(kVal)}` : `${tn(e.c)}-${tn(kVal)}`)).join("\\,|\\,")}\\right)=${texPt("", Cpt)}`)]);
  s3.hintRetry = `Setze ${p} = ${kVal} in die erste Koordinate von C ein. Die anderen beiden Stellen genauso.`;
  return { intro: famIntro(f), steps: [sA, sB, sE, s2, s3], context: "param3" };
}
reg("vek-parameter-dreieck", parLv1, parLv2, parLv3);

// ===========================================================================
// 3. vek-fehlersuche

interface Rechnung { why: string; ok: RRow[]; lea: RRow[]; errRow: number; kind: string; answer: string }
const plus = (parts: Seg[][]): Seg[] => parts.flatMap((p, i) => (i ? ["+", ...p] : p));
const SQ_WRONG = { v: 1, msg: "Mit der Hochzahl 1 wird nichts quadriert: Jede Differenz bzw. Komponente muss quadriert werden." };

function rechnungMittelpunkt(rng: Rng, errRow: number): { r: Rechnung; A: V3; B: V3 } | null {
  const A = randPt(rng, -6, 6);
  const B: V3 = A.map((x) => x + 2 * randInt(rng, -4, 4)) as V3;
  const S = A.map((x, i) => x + B[i]);
  const M = S.map((x) => x / 2) as V3;
  const k = randInt(rng, 0, 2);
  if (A.join() === B.join()) return null;
  const idx = [0, 1, 2];
  const r1 = (bad: boolean) => R("\\vec{m}", colSegs(idx.map((i) => (bad && i === k ? [sumTex(A[i], B[i])] : ["\\frac{", sumTex(A[i], B[i]), "}{", G(2, { w: 1, wrong: [{ v: 1, msg: "Durch 1 zu teilen ändert nichts: Der Mittelpunkt hat den Mittelwert der Koordinaten, es wird durch 2 geteilt." }] }), "}"]))));
  const r2 = (badIdx = -1, delta = 0, noDiv = false) => R("", colSegs(idx.map((i) => (noDiv && i === k ? [G(S[i])] : ["\\frac{", G(S[i] + (i === badIdx ? delta : 0)), "}{2}"]))));
  const r3 = (kVal?: number) => R("", colSegs(idx.map((i) => [G(i === k && kVal !== undefined ? kVal : M[i])])));
  let lea: RRow[], why: string;
  if (errRow === 0) {
    if (S[k] === M[k]) return null;
    lea = [r1(true), r2(-1, 0, true), r3(S[k])];
    why = `In der ${k + 1}. Komponente fehlt die Division durch 2: Der Mittelpunkt hat den Mittelwert der Koordinaten, nicht ihre Summe.`;
  } else if (errRow === 1) {
    const delta = pick(rng, [-2, 2, 4, -4]);
    lea = [r1(false), r2(k, delta), r3(M[k] + delta / 2)];
    why = `In der ${k + 1}. Komponente ist die Summe falsch: ${fm(A[k])} + ${fq(B[k])} ergibt ${fm(S[k])}, nicht ${fm(S[k] + delta)}.`;
  } else {
    const wr = pick(rng, [-1, 1, 2, -2]);
    lea = [r1(false), r2(), r3(M[k] + wr)];
    why = `In der ${k + 1}. Komponente ist das Halbieren falsch: die Hälfte von ${fm(S[k])} ist ${fm(M[k])}, nicht ${fm(M[k] + wr)}.`;
  }
  return { r: { why, ok: [r1(false), r2(), r3()], lea, errRow, kind: "mitte", answer: colTxt(M) }, A, B };
}
function rechnungAbstand(rng: Rng, errRow: number): { r: Rechnung; A: V3; B: V3 } | null {
  const q = pick(rng, QUADS.filter((x) => x.d <= 17));
  const D = permSign(rng, [q.a, q.b, q.c]).map(Math.abs) as V3;
  const A = randPt(rng, -5, 5), B = addV(A, D);
  const d = q.d, n = d * d;
  const k = randInt(rng, 0, 2);
  const sqs = D.map((x) => x * x);
  const idx = [0, 1, 2];
  const r1 = (bad: boolean) => R("d^{2}", plus(idx.map((i) => ["\\left(", diffTex(B[i], A[i]), "\\right)", ...(bad && i === k ? [] : ["^{", G(2, { w: 1, wrong: [SQ_WRONG] }), "}"])])));
  const r2 = (vals: number[]) => R("", plus(vals.map((x) => [G(x)])));
  const r3 = (root: number, fin?: number) => R("d", ["\\sqrt{", G(root), "}", ...(fin === undefined ? [] : ["=", G(fin)])]);
  let lea: RRow[], why: string;
  if (errRow === 0) {
    const wrongN = n - sqs[k] + D[k];
    if (wrongN === n) return null;
    lea = [r1(true), r2(sqs.map((x, i) => (i === k ? D[i] : x))), r3(wrongN)];
    why = `In Zeile 1 fehlt bei der ${k + 1}. Klammer das Quadrat: Jede Differenz muss quadriert werden, deshalb steht in Zeile 2 nur ${fm(D[k])} statt ${fm(sqs[k])}.`;
  } else if (errRow === 1) {
    const wrongSq = sqs.map((x, i) => (i === k ? 2 * D[i] : x));
    const wrongN = wrongSq.reduce((s, x) => s + x, 0);
    if (wrongN === n) return null;
    lea = [r1(false), r2(wrongSq), r3(wrongN)];
    why = `In der ${k + 1}. Klammer wurde ${fm(D[k])} verdoppelt statt quadriert: ${fm(D[k])}² = ${fm(sqs[k])}, nicht ${fm(2 * D[k])}.`;
  } else {
    const wr = pick(rng, [-1, 1, -2, 2]);
    lea = [r1(false), r2(sqs), r3(n, d + wr)];
    why = `Die Wurzel ist falsch gezogen: √${fm(n)} = ${fm(d)}, denn ${fm(d)}² = ${fm(n)}.`;
  }
  return { r: { why, ok: [r1(false), r2(sqs), r3(n, d)], lea, errRow, kind: "abstand", answer: `d = ${fm(d)}` }, A, B };
}

const lineOptions = (n: number) => Array.from({ length: n }, (_, i) => `Zeile ${i + 1}`);
function errRowStep(rng: Rng, r: Rechnung, why: string[], A: V3, B: V3) {
  void rng;
  const opts = lineOptions(r.lea.length).map((t, i) => ({ text: t, message: i === r.errRow ? undefined : why[i], next: "Rechne die Zeilen nacheinander nach.", short: why[i] }));
  const right = lineOptions(r.lea.length)[r.errRow];
  const pa = `A(${A.map(fm).join(" | ")})`, pb = `B(${B.map(fm).join(" | ")})`;
  const hint = r.kind === "mitte" ? `Rechne selbst mit ${pa} und ${pb}: Für jede Komponente gilt (Koordinate von A + Koordinate von B) : 2. Vergleiche das Zeile für Zeile mit Lea.`
    : r.kind === "abstand" ? `Rechne selbst mit ${pa} und ${pb}: Bilde die drei Differenzen, quadriere sie, addiere und ziehe die Wurzel. Vergleiche das Zeile für Zeile mit Lea.`
    : `Rechne selbst mit ${pa} und ${pb}: Zuerst AB = B − A, dann die drei Quadrate addieren, dann die Wurzel. Vergleiche das Zeile für Zeile mit Lea.`;
  const retry = r.kind === "mitte" ? `Beginne mit der ersten Komponente: ${fm(A[0])} + ${fq(B[0])}. Prüfe damit, was Lea in Zeile 1 und 2 dazu schreibt.`
    : `Beginne mit der ersten Differenz: ${fm(B[0])} − ${fq(A[0])}. Prüfe damit, was Lea in Zeile 1 und 2 dazu schreibt.`;
  const s = step("In welcher Zeile steckt der erste Fehler?", [choiceOf0(opts, r.errRow)], hint, `${right}: ${r.why}`, [
    W("Fehlerzeile", `In Zeile ${r.errRow + 1} steckt der erste Fehler. ${r.why}`, rowsTex(r.lea.slice(r.errRow, r.errRow + 1), 0, () => `(${r.errRow + 1})`)),
    W("Richtige Zeile", `So lautet Zeile ${r.errRow + 1} richtig:`, rowsTex(r.ok.slice(r.errRow, r.errRow + 1), 0, () => `(${r.errRow + 1})`)),
  ]);
  s.hintRetry = retry;
  return s;
}
const WHY_OK = ["Der Ansatz in Zeile 1 stimmt.", "Zeile 2 ist richtig umgeformt.", "Zeile 3 ist richtig ausgerechnet."];
const resume = (r: Rechnung) => fixRowStep({ ok: r.ok, lea: r.lea, errRow: r.errRow, why: r.why });

function fehlerLv1(rng: Rng): Draft | null {
  const errRow = randInt(rng, 0, 2);
  const g = coin(rng) ? rechnungMittelpunkt(rng, errRow) : rechnungAbstand(rng, errRow);
  if (!g) return null;
  const { r, A, B } = g;
  const task = r.kind === "mitte" ? "Lea berechnet den Mittelpunkt M der Strecke AB." : "Lea berechnet den Abstand d der Punkte A und B.";
  const intro: Content[] = [{ t: "text", parts: [`${task} Eine Zeile ihrer Rechnung enthält einen Fehler.`] }, mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`), rowsContent(r.lea)];
  return { intro, steps: [errRowStep(rng, r, WHY_OK, A, B), resume(r)], context: `fehler1-${r.kind}-z${errRow + 1}` };
}

function rechnungVektor(rng: Rng, errRow: number): { r: Rechnung; A: V3; B: V3 } | null {
  const q = pick(rng, QUADS.filter((x) => x.d <= 15 && x.a > 0));
  const D = permSign(rng, [q.a, q.b, q.c]);
  const A = randPt(rng, -6, 6), B = addV(A, D);
  if (A.every((x) => x >= 0)) return null;
  const n = q.d * q.d;
  const AB = texAB("A", "B");
  const idx = [0, 1, 2];
  const NAB = `\\left|${AB}\\right|`;
  const r1 = (swap = false) => R(AB, colSegs(idx.map((i) => (swap ? [G(A[i]), "-", G(B[i], { par: true })] : [G(B[i]), "-", G(A[i], { par: true })]))));
  const r2 = (v: readonly number[] = D) => R("", colSegs(idx.map((i) => [G(v[i])])));
  const r3 = (v: readonly number[] = D, noSq = -1) => R(NAB, ["\\sqrt{", ...plus(idx.map((i) => [G(v[i], { par: true, old: true }), ...(i === noSq ? [] : ["^{", G(2, { own: true, w: 1, wrong: [SQ_WRONG] }), "}"])])), "}"]);
  const r4 = (lastRaw?: string, root = n, wrongFin?: number) => (lastRaw ? R("", [lastRaw]) : R("", ["\\sqrt{", G(root), "}=", G(q.d, wrongFin !== undefined ? { wrong: [{ v: wrongFin, msg: "Das ist der Wert aus Leas fehlerhafter Zeile. Hier fehlt die Wurzel bzw. sie wurde falsch gezogen." }] } : {})]));
  let lea: RRow[], why: string;
  const ok = [r1(), r2(), r3(), r4()];
  if (errRow === 0) {
    const Dn = negV(D);
    lea = [r1(true), r2(Dn), r3(Dn), ok[3]];
    why = "Spitze minus Fuß: In Zeile 1 steht A − B statt B − A. Der Vektor zeigt dadurch in die Gegenrichtung.";
  } else if (errRow === 1) {
    const ks = [0, 1, 2].filter((i) => A[i] < 0 && Math.abs(B[i] + A[i]) !== Math.abs(D[i]));
    if (!ks.length) return null;
    const k = pick(rng, ks);
    const Dw = D.map((x, i) => (i === k ? B[i] + A[i] : x)) as V3;
    lea = [ok[0], r2(Dw), r3(Dw), R("", ["\\sqrt{", G(n2V(Dw))].concat(["}"]))];
    why = `In der ${k + 1}. Komponente wurde ${fm(B[k])} + ${fq(A[k])} gerechnet. Für den Verbindungsvektor wird subtrahiert: ${fm(B[k])} − ${fq(A[k])} = ${fm(D[k])}.`;
  } else if (errRow === 2) {
    const k = randInt(rng, 0, 2);
    const nw = n - D[k] * D[k] + D[k];
    if (nw === n || nw <= 0) return null;
    lea = [ok[0], ok[1], r3(D, k), R("", ["\\sqrt{", G(nw), "}"])];
    why = `In Zeile 3 fehlt bei der ${k + 1}. Komponente das Quadrat: ${fq(D[k])}² = ${fm(D[k] * D[k])}, nicht ${fm(D[k])}.`;
  } else {
    const mode = pick(rng, ["ohnewurzel", "summanden"] as const);
    const wrongNum = mode === "ohnewurzel" ? n : D.reduce((s, x) => s + Math.abs(x), 0);
    const raw = mode === "ohnewurzel" ? tn(n) : `\\sqrt{${tn(D[0] ** 2)}}+\\sqrt{${tn(D[1] ** 2)}}+\\sqrt{${tn(D[2] ** 2)}}=${D.map((x) => tn(Math.abs(x))).join("+")}=${tn(wrongNum)}`;
    ok[3] = r4(undefined, n, wrongNum);
    lea = [ok[0], ok[1], ok[2], r4(raw)];
    why = mode === "ohnewurzel" ? `In Zeile 4 fehlt die Wurzel: Der Betrag ist √${fm(n)} = ${fm(q.d)}, nicht ${fm(n)}.` : `Die Wurzel aus einer Summe ist nicht die Summe der Wurzeln: Erst addieren (${fm(n)}), dann die Wurzel ziehen: √${fm(n)} = ${fm(q.d)}.`;
  }
  return { r: { why, ok, lea, errRow, kind: "vektor", answer: `|${"AB"}| = ${fm(q.d)}` }, A, B };
}

function fehlerLv2(rng: Rng): Draft | null {
  const errRow = randInt(rng, 0, 3);
  const g = rechnungVektor(rng, errRow);
  if (!g) return null;
  const { r, A, B } = g;
  const intro: Content[] = [{ t: "text", parts: ["Lea berechnet den Verbindungsvektor und seinen Betrag. Eine Zeile ihrer Rechnung enthält einen Fehler."] }, mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`), rowsContent(r.lea)];
  const why = ["Der Ansatz in Zeile 1 stimmt.", "Zeile 2 ist richtig umgeformt.", "Zeile 3 ist richtig aus Zeile 2 übernommen.", "Zeile 4 ist richtig ausgerechnet."];
  return { intro, steps: [errRowStep(rng, r, why, A, B), resume(r)], context: `fehler2-z${errRow + 1}` };
}

function fehlerLv3(rng: Rng): Draft | null {
  const sc = pick(rng, ["richtig-betrag", "richtung", "fehler", "fehler", "fehler"] as const);
  const c = pick(rng, CTX5.filter((x) => x.id === "drohne" || x.id === "seilbahn" || x.id === "kran"));
  const scale = c.id === "seilbahn" ? 100 : c.id === "drohne" ? 5 : 1;
  const q = pick(rng, QUADS.filter((x) => x.d <= (c.id === "kran" ? 25 : 15) && x.a > 0 && x.d >= 5));
  const D = permSign(rng, [q.a * scale, q.b * scale, q.c * scale]);
  const ranges = [c.x1, c.x2, c.x3];
  const A: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const cand: number[] = [];
    for (let v = Math.ceil(ranges[i][0] / c.step) * c.step; v <= ranges[i][1]; v += c.step) if (v + D[i] >= ranges[i][0] && v + D[i] <= ranges[i][1]) cand.push(v);
    if (!cand.length) return null;
    A[i] = pick(rng, cand);
  }
  const B = addV(A, D);
  const u = c.unit;
  const U = unitTex(u);
  const dd = q.d * scale;
  if (new Set(A).size < 2) return null;
  const idx = [0, 1, 2];
  const ABn = texAB("A", "B");
  const U2 = `\\text{${u}}^{2}`;
  const rowsFor = (from: string, to: string, F: V3, T: V3, _mode?: "ok") => {
    const Dx = subV(T, F);
    const nm = texAB(from, to), abs = `\\left|${nm}\\right|`;
    const mk1 = (c: (i: number) => Seg[]): Seg[] => [...colSegs(idx.map(c)), U];
    const rr = [
      R(nm, mk1((i) => [tn(T[i]), "-", tp(F[i])])),
      R("", mk1((i) => [G(Dx[i])])),
      R(`${abs}^{2}`, ["\\left(", ...plus(idx.map((i) => [G(Dx[i], { par: true, old: true }), "^{", G(2, { own: true, w: 1, wrong: [SQ_WRONG] }), "}"])), `\\right)\\,${U2}`]),
      R(abs, ["\\sqrt{", G(dd * dd), `\\,${U2}}=`, G(dd, { unit: u })]),
    ];
    return { Dx, rows: rr };
  };
  const optsAll = [
    { text: "Zeile 1 enthält einen Fehler." }, { text: "Zeile 2 enthält einen Fehler." }, { text: "Zeile 3 enthält einen Fehler." }, { text: "Zeile 4 enthält einen Fehler." },
    { text: "Die Rechnung ist richtig und beantwortet die Frage." }, { text: "Die Rechnung ist richtig, beantwortet aber eine andere Frage." },
  ];
  const OK = 4, OTHER = 5, SHOW = [0, 1, 2, 3, OTHER];
  let intro: Content[];
  const rowsTexts = (rows: RRow[]) => rowsContent(rows);
  const question = (what: "laenge" | "vektor", from: string, to: string) => what === "laenge" ? `Wie lang ist der Weg von ${from} nach ${to}?` : `Gib den Vektor an, der die Fahrt von ${from} nach ${to} beschreibt.`;
  const ctxLine = `${c.a} ${c.move} von A nach B. ${c.axes}`;
  const ptsLine = ptLines([["A", A], ["B", B]], u);
  const messages: Record<number, string> = {
    0: "Zeile 1 stimmt: Der Verbindungsvektor wird aus Spitze minus Fuß gebildet.", 1: "Zeile 2 ist richtig ausgerechnet.", 2: "Zeile 3 ist richtig aus Zeile 2 übernommen.", 3: "Zeile 4 ist richtig ausgerechnet.",
    [OK]: "Prüfe, ob der Vektor in der Rechnung zur gestellten Frage passt.", [OTHER]: "Für die Länge spielt die Richtung keine Rolle: |BA| = |AB|.",
  };
  const mkOpts = (rightIdx: number) => optsAll.map((o, i) => ({ text: o.text, ...(i !== rightIdx ? { message: messages[i], next: "Rechne die Zeilen nacheinander nach und lies die Frage genau.", short: messages[i] } : {}) }));
  let steps;
  if (sc === "richtig-betrag") {
    const rw = rowsFor("A", "B", A, B, "ok");
    intro = [{ t: "text", parts: [`${ctxLine} ${question("laenge", "B", "A")} Lea rechnet so:`] }, ...ptsLine, rowsTexts(rw.rows)];
    const s1 = step("Was stimmt an Leas Rechnung?", [choiceOf0(mkOpts(OK), OK)], "Prüfe die 4 Zeilen und die Frage: Wovon hängt die Länge des Weges ab?", optsAll[OK].text, [W("Länge und Richtung", "Die Länge eines Weges ist von der Richtung unabhängig.", `\\left|${texAB("B", "A")}\\right|=\\left|-${texAB("A", "B")}\\right|=\\left|${texAB("A", "B")}\\right|=${tn(dd)}${U}`)]);
    const s2 = step("Gib die Länge des Weges an.", [mx().num(dd, [], { width: 4, unit: u }).done()], "Die Frage verlangt eine Länge. Welche Zahl aus Zeile 4 übernimmst du, und in welcher Einheit?", `${dd} ${u}`, [W("Länge", "Die Rechnung liefert die gesuchte Länge.", rowsTex(rw.rows.slice(3, 4), 0, () => "(4)"))]);
    steps = [s1, withShowIf(s2, SHOW)];
  } else if (sc === "richtung") {
    const rw = rowsFor("A", "B", A, B, "ok");
    intro = [{ t: "text", parts: [`${ctxLine} ${question("vektor", "B", "A")} Lea rechnet so:`] }, ...ptsLine, rowsTexts(rw.rows.slice(0, 2))];
    const subIdx = [0, 1, OK, OTHER];
    const subList = shuffle(rng, subIdx);
    const subOpts = subList.map((i) => mkOpts(OTHER)[i]);
    const ansPos = subList.indexOf(OTHER);
    const s1 = step("Was stimmt an Leas Rechnung?", [choiceOf0(subOpts, ansPos)], "Die 3 Zeilen stimmen. Fragt der Aufgabentext nach der Fahrt von A nach B oder von B nach A?", optsAll[OTHER].text, [W("Richtung", "Leas Vektor zeigt von A nach B; gefragt ist die Fahrt von B nach A.", `${texAB("B", "A")}=-${texAB("A", "B")}`)]);
    const s2 = step("Korrigiere die Rechnung: Gib den Vektor von B nach A an.", [vecInput(negV(D), { lead: `${texAB("B", "A")}=`, trail: U, wrongs: [{ v: D, message: "Das ist der Vektor von A nach B; gefragt ist die Fahrt von B nach A.", next: "Kehre die Richtung um." }] })], `Gesucht ist der Vektor von B(${B.map(fm).join(" | ")}) nach A(${A.map(fm).join(" | ")}). Welche Vorzeichen drehst du um?`, `${colTxt(negV(D), u)}`, [W("Gegenvektor", "Spitze A, Fuß B.", abLine("B", "A", B, A, u))]);
    steps = [s1, withShowIf(s2, subList.map((i, pos) => (i === OK ? -1 : pos)).filter((x) => x >= 0))];
  } else {
    const errRow = randInt(rng, 1, 3);
    const ok = rowsFor("A", "B", A, B, "ok");
    const n = dd * dd;
    const okRows = ok.rows;
    let lea: RRow[], why: string;
    const r2 = (v: readonly number[]) => R("", [...colSegs(idx.map((i) => [G(v[i])])), U]);
    if (errRow === 1) {
      const ks = [0, 1, 2].filter((i) => A[i] !== 0 && Math.abs(B[i] + A[i]) !== Math.abs(D[i]));
      if (!ks.length) return null;
      const k = pick(rng, ks);
      const Dw = D.map((x, i) => (i === k ? B[i] + A[i] : x)) as V3;
      lea = [okRows[0], r2(Dw), R(`\\left|${ABn}\\right|^{2}`, ["\\left(", ...plus(idx.map((i) => [G(Dw[i], { par: true }), "^{2}"])), `\\right)\\,${U2}`]), R(`\\left|${ABn}\\right|`, ["\\sqrt{", G(n2V(Dw)), `\\,${U2}}`])];
      why = `In der ${k + 1}. Komponente wurde ${fm(B[k])} + ${fq(A[k])} gerechnet. Für den Verbindungsvektor wird subtrahiert: ${fm(B[k])} − ${fq(A[k])} = ${fm(D[k])}.`;
    } else if (errRow === 2) {
      const k = randInt(rng, 0, 2);
      const nw = n - D[k] * D[k] + D[k];
      if (nw === n) return null;
      lea = [okRows[0], okRows[1], R(`\\left|${ABn}\\right|^{2}`, ["\\left(", ...plus(idx.map((i) => [G(D[i], { par: true }), ...(i === k ? [] : ["^{", G(2), "}"])])), `\\right)\\,${U2}`]), R(`\\left|${ABn}\\right|`, ["\\sqrt{", G(nw), `\\,${U2}}`])];
      why = `In Zeile 3 fehlt bei der ${k + 1}. Komponente das Quadrat: ${fq(D[k])}² = ${fm(D[k] * D[k])}, nicht ${fm(D[k])}.`;
    } else {
      const wr = pick(rng, [-1, 1]) * scale;
      lea = [okRows[0], okRows[1], okRows[2], R(`\\left|${ABn}\\right|`, ["\\sqrt{", G(n), `\\,${U2}}=`, G(dd + wr, { unit: u })])];
      why = `Die Wurzel ist falsch gezogen: √${fm(n)} = ${fm(dd)}, denn ${fm(dd)}² = ${fm(n)}.`;
    }
    intro = [{ t: "text", parts: [`${ctxLine} ${question("laenge", "A", "B")} Lea rechnet so:`] }, ...ptsLine, rowsContent(lea)];
    const s1 = step("Was stimmt an Leas Rechnung?", [choiceOf0(mkOpts(errRow), errRow)], `Rechne selbst mit A(${A.map(fm).join(" | ")}) und B(${B.map(fm).join(" | ")}): Zuerst AB = B − A, dann die drei Quadrate addieren, dann die Wurzel. Wo weicht Lea zuerst ab?`, optsAll[errRow].text, [W("Fehlerzeile", `In Zeile ${errRow + 1} steckt der Fehler. ${why}`, rowsTex(lea.slice(errRow, errRow + 1), 0, () => `(${errRow + 1})`)), W("Richtige Zeile", `So lautet Zeile ${errRow + 1} richtig:`, rowsTex(okRows.slice(errRow, errRow + 1), 0, () => `(${errRow + 1})`))]);
    s1.hintRetry = `Beginne mit der ersten Komponente: ${fm(B[0])} − ${fq(A[0])}. Prüfe damit Leas Zeile 2 und danach die Quadrate in Zeile 3.`;
    const s2 = fixRowStep({ ok: okRows, lea, errRow, why });
    steps = [s1, withShowIf(s2, SHOW)];
  }
  return { intro, steps, context: `fehler3-${sc}` };
}
function choiceOf0(opts: { text: string; message?: string; next?: string; short?: string }[], right: number): Content {
  return { t: "choice", options: opts.map((o) => o.text), answer: [right], mistakes: opts.map((o, i) => (i !== right && o.message ? { option: i, message: o.message, ...(o.next ? { next: o.next } : {}), row: 0, short: o.short ?? o.message } : null)).filter((m): m is NonNullable<typeof m> => !!m) };
}
function withShowIf<T extends ReturnType<typeof step>>(s: T, equals: number[]): T { s.showIf = { step: 0, equals }; return s; }
reg("vek-fehlersuche", fehlerLv1, fehlerLv2, fehlerLv3);
