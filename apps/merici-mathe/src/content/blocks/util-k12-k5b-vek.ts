// Jahrgang 12/13 · Kapitel 5.3 (Teil, Datei k12-k5b): vek-geometrisch (Pfeilbild), vek-quader-kombination (Schrägbild), vek-beweis-figur.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.3.

import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import {
  addV, box3, choiceOf, cl, coin, fm, isZeroV, mt, mulV, mx, pick, pm, ptInput, randInt, randV, shuffle, space, spaceDistinct, spaceOk, step, subV,
  tn, tp, texCol, texPt, texVec, vecInput, vecNm, texAB, isCollinear, type V3, type Wrong,
} from "./util-k12-k5";
import { W, colTxt, diffWrongs, dl, regIn, type Draft } from "./util-k12-k5b";
import { Wfig, spaceClean } from "./util-k12-k5s";

export const vekBlocks: BlockDef[] = [];
const reg = regIn(vekBlocks);
/** Zahl im Tipp: TeX-Schreibweise mit Minus und Dezimalkomma */
const hz = (x: number) => `$${tn(x)}$`;
/** negative Zahl als rechter Operand: in Klammern */
const hzP = (x: number) => `$${x < 0 ? `(${tn(x)})` : tn(x)}$`;
/** Spaltenvektor im Tipp */
const hCol = (v: readonly number[]) => `$(${v.map(tn).join("\\mid")})^T$`;
type P2 = [number, number];
const add2 = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
const sub2 = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const mul2 = (a: P2, r: number): P2 => [cl(a[0] * r), cl(a[1] * r)];
const col2 = (v: readonly number[]) => `\\begin{pmatrix}${tn(v[0])}\\\\${tn(v[1])}\\end{pmatrix}`;
const col2Txt = (v: readonly number[]) => `(${fm(v[0])} | ${fm(v[1])})ᵀ`;
const cross2 = (a: P2, b: P2) => a[0] * b[1] - a[1] * b[0];
const rand2 = (rng: Rng, lo: number, hi: number): P2 => [randInt(rng, lo, hi), randInt(rng, lo, hi)];
const ROWN3 = ["I", "II", "III"];
/** erster Rechenschritt bei einer Differenz: eine Zeile mit einer Differenz ungleich 0 */
function diffRetry2(A: readonly number[], B: readonly number[]): string {
  const k = [0, 1, 2].find((i) => Math.abs(cl(B[i] - A[i])) > 1e-9);
  return k === undefined
    ? "Vergleiche Start und Ziel zeilenweise: In welcher Zeile unterscheiden sie sich?"
    : `In Zeile ${ROWN3[k]} rechnest du ${hz(B[k])} − ${hzP(A[k])}. Die anderen Zeilen genauso.`;
}

// ===========================================================================
// 1. vek-geometrisch (zwei Komponenten, Pfeilbild im Gitter)

interface Arr { name?: string; from: P2; v: P2; color?: "accent" | "coral" | "muted"; dashed?: boolean }
function arrFig(arrows: Arr[]): Content | null {
  const pts = arrows.flatMap((a) => [a.from, add2(a.from, a.v)]).concat([[0, 0]]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  let xMin = Math.min(...xs) - 1, xMax = Math.max(...xs) + 1, yMin = Math.min(...ys) - 1, yMax = Math.max(...ys) + 1;
  while (xMax - xMin < 6) { if ((xMax - xMin) % 2) xMax++; else xMin--; }
  while (yMax - yMin < 6) { if ((yMax - yMin) % 2) yMax++; else yMin--; }
  if (xMax - xMin > 16 || yMax - yMin > 14) return null;
  return {
    t: "coord", xMin, xMax, yMin, yMax, xLabel: "x₁", yLabel: "x₂",
    lines: arrows.map((a) => ({ points: [a.from, add2(a.from, a.v)], arrow: true, ...(a.name ? { label: a.name } : {}), color: a.color ?? "muted", ...(a.dashed ? { dashed: true } : {}) })),
  } as Content;
}
/** Pfeile vom Ursprung: gleiche Spitzen und überdeckende Pfeile vermeiden */
function distinctFromO(vs: P2[]): boolean {
  for (let i = 0; i < vs.length; i++) {
    if (vs[i][0] === 0 && vs[i][1] === 0) return false;
    for (let j = i + 1; j < vs.length; j++) {
      if (vs[i][0] === vs[j][0] && vs[i][1] === vs[j][1]) return false;
      if (cross2(vs[i], vs[j]) === 0 && vs[i][0] * vs[j][0] + vs[i][1] * vs[j][1] > 0) return false;
    }
  }
  return true;
}

function geoLv1(rng: Rng): Draft | null {
  const a = rand2(rng, -3, 3), b = rand2(rng, -3, 3);
  if (isCollinear([...a, 0], [...b, 0])) return null;
  const sum = add2(a, b);
  const cands: P2[] = [sum, sub2(a, b), pick(rng, [[a[0] + b[0], a[1]], [a[0], a[1] + b[1]]] as P2[])];
  if (!distinctFromO([a, b, ...cands])) return null;
  const names = shuffle(rng, ["c", "d", "e"]);
  const order = shuffle(rng, [0, 1, 2]);
  const arrows: Arr[] = [{ name: "a", from: [0, 0], v: a, color: "coral" }, { name: "b", from: [0, 0], v: b, color: "accent" }, ...order.map((ci, k) => ({ name: names[k], from: [0, 0] as P2, v: cands[ci], color: "muted" as const }))];
  const fig = arrFig(arrows);
  if (!fig) return null;
  const rightI = order.indexOf(0);
  const msg = (ci: number) => (ci === 1 ? "Dieser Pfeil ist a − b: Er führt von der Spitze von b zur Spitze von a." : "Dieser Pfeil addiert nur eine Komponente: Beide Komponenten von a und b müssen addiert werden.");
  const opts = names.map((n, k) => ({ text: `Pfeil ${n}`, ...(k === rightI ? {} : { message: msg(order[k]), next: "Setze b an die Spitze von a: Wo endet der Weg?", short: msg(order[k]) }) }));
  const s1 = step("Welcher Pfeil stellt a + b dar? Alle Pfeile beginnen im Ursprung.", [fig, { t: "choice", options: opts.map((o) => o.text), answer: [rightI], mistakes: opts.map((o, i) => (i === rightI || !o.message ? null : { option: i, message: o.message, next: o.next, row: 0, short: o.short })).filter((m): m is NonNullable<typeof m> => !!m) }], `Starte bei a${hCol(a)} und setze b${hCol(b)} an die Spitze: Bei welchem Pfeil endet dieser Weg?`, `Pfeil ${names[rightI]}`, [
    W("Pfeil an Pfeil", "b wird an die Spitze von a gesetzt.", `\\vec{a}=${col2(a)},\\quad\\vec{b}=${col2(b)}`),
    W("Summe", "Das Ende des zweiten Pfeils ist die Spitze der Summe.", `\\vec{a}+\\vec{b}=${col2(a)}+${col2(b)}=${col2(sum)}`),
    Wfig("Skizze", "Pfeile vom Ursprung: b an die Spitze von a gesetzt ergibt a + b.", fig),
  ]);
  const s2 = step("Berechne a + b aus den Komponenten (am Gitter ablesen).", [fig, vecInput(sum, { lead: "\\vec{a}+\\vec{b}=", wrongs: [{ v: sub2(a, b), message: "Das ist a − b; bei a + b wird addiert." }, { v: sub2(b, a), message: "Das ist b − a." }] })], `Lies a${hCol(a)} und b${hCol(b)} am Gitter ab und addiere zeilenweise: Welcher Vektor entsteht?`, col2Txt(sum), [
    W("Komponenten", "a und b am Gitter ablesen: erst nach rechts, dann nach oben.", `\\vec{a}=${col2(a)},\\quad\\vec{b}=${col2(b)}`),
    W("Addieren", "Zeilenweise addieren.", `\\vec{a}+\\vec{b}=${col2(a)}+${col2(b)}=\\begin{pmatrix}${tn(a[0])}+${tp(b[0])}\\\\${tn(a[1])}+${tp(b[1])}\\end{pmatrix}=${col2(sum)}`),
  ]);
  s2.hintRetry = `In Zeile I rechnest du ${hz(a[0])} + ${hzP(b[0])}. Die zweite Zeile genauso.`;
  return { intro: [], steps: [s1, s2], context: "geo1" };
}

function geoLv2(rng: Rng): Draft | null {
  const a = rand2(rng, -3, 3), b = rand2(rng, -3, 3);
  if (cross2(a, b) === 0 || isZeroV([...a, 0]) || isZeroV([...b, 0])) return null;
  const aToB = coin(rng);          // gestrichelter Pfeil von Spitze a zu Spitze b (= b − a) oder von Spitze b zu Spitze a (= a − b)
  const from = aToB ? a : b, to = aToB ? b : a;
  const D = sub2(to, from);
  const fig = arrFig([{ name: "a", from: [0, 0], v: a, color: "coral" }, { name: "b", from: [0, 0], v: b, color: "accent" }, { name: "d", from, v: D, color: "muted", dashed: true }]);
  if (!fig) return null;
  const right = aToB ? "b − a" : "a − b";
  const opts = [dl("\\vec{a}-\\vec{b}"), dl("\\vec{b}-\\vec{a}"), dl("\\vec{a}+\\vec{b}")];
  const rightIdx = aToB ? 1 : 0;
  const s1 = step(`Der gestrichelte Pfeil d führt von der Spitze von ${aToB ? "a zur Spitze von b" : "b zur Spitze von a"}. Welchen Vektor stellt er dar?`, [fig, choiceOf(rng, opts[rightIdx], opts.filter((_, i) => i !== rightIdx).map((t) => ({ text: t, message: t === opts[2] ? "Bei der Summe setzt man die Pfeile hintereinander; hier geht es von Spitze zu Spitze." : t === opts[0] ? "Das ist a − b: Dieser Pfeil läuft in die andere Richtung, von der Spitze von b zur Spitze von a." : "Das ist b − a: Dieser Pfeil läuft von der Spitze von a zur Spitze von b.", next: "Der Pfeil von Spitze zu Spitze ist „Ziel minus Start“.", short: "Spitze minus Fuß: erst der Vektor, zu dem der Pfeil hinführt." })))], `Der Pfeil d führt von ${hCol(from)} nach ${hCol(to)}: Welcher Vektor ist Ziel minus Start?`, right, [
    W("Weg", aToB ? "Von der Spitze von a zur Spitze von b: erst zurück zu O, dann zu b." : "Von der Spitze von b zur Spitze von a: erst zurück zu O, dann zu a.", aToB ? "\\overrightarrow{d}=-\\vec{a}+\\vec{b}=\\vec{b}-\\vec{a}" : "\\overrightarrow{d}=-\\vec{b}+\\vec{a}=\\vec{a}-\\vec{b}"),
    W("Ergebnis", `Der Pfeil d stellt ${right} dar.`, `\\vec{d}=${aToB ? "\\vec{b}-\\vec{a}" : "\\vec{a}-\\vec{b}"}`),
  ]);
  s1.worked = [...(s1.worked ?? []), Wfig("Skizze", "Der gestrichelte Pfeil verbindet die Spitzen von a und b: Ziel minus Start.", fig)];
  const s2 = step(`Berechne ${right} aus den Komponenten.`, [fig, vecInput(D, { lead: `\\vec{${aToB ? "b" : "a"}}-\\vec{${aToB ? "a" : "b"}}=`, wrongs: [{ v: mul2(D, -1), message: "Das ist der Gegenvektor: Prüfe die Reihenfolge der Subtraktion." }, { v: add2(a, b), message: "Du hast addiert; hier wird subtrahiert." }] })], `Ziehe ${hCol(from)} von ${hCol(to)} ab, Zeile für Zeile: Welcher Vektor entsteht?`, col2Txt(D), [
    W("Komponenten", "a und b ablesen.", `\\vec{a}=${col2(a)},\\quad\\vec{b}=${col2(b)}`),
    W("Subtrahieren", "Zeilenweise.", `\\vec{${aToB ? "b" : "a"}}-\\vec{${aToB ? "a" : "b"}}=${col2(to)}-${col2(from)}=\\begin{pmatrix}${tn(to[0])}-${tp(from[0])}\\\\${tn(to[1])}-${tp(from[1])}\\end{pmatrix}=${col2(D)}`),
  ]);
  s2.hintRetry = diffRetry2(from, to);
  return { intro: [], steps: [s1, s2], context: aToB ? "geo2-ba" : "geo2-ab" };
}

const TERM_POOL: [number, number][] = [[1, 2], [2, -1], [1, -2], [-1, 1], [2, 1], [-2, 1], [1, 1], [-1, -1], [2, -2]];
const termTxt = (r: number, s: number) => `${r === 1 ? "" : r === -1 ? "−" : r}a ${s < 0 ? "−" : "+"} ${Math.abs(s) === 1 ? "" : Math.abs(s)}b`.replace("+ ", "+ ").replace(/^−a/, "−a");
function geoLv3(rng: Rng): Draft | null {
  if (rng() < 0.65) {
    const a = rand2(rng, -2, 2), b = rand2(rng, -2, 2);
    if (cross2(a, b) === 0) return null;
    const combos = shuffle(rng, TERM_POOL).slice(0, 4);
    const big = combos.findIndex(([r]) => Math.abs(r) > 1);
    if (big < 0) return null;
    [combos[0], combos[big]] = [combos[big], combos[0]];
    const ends = combos.map(([r, s]) => add2(mul2(a, r), mul2(b, s)));
    if (!distinctFromO([a, b, ...ends]) || ends.some((e) => Math.abs(e[0]) > 7 || Math.abs(e[1]) > 7)) return null;
    const [r1, s1c] = combos[0];
    const ra = mul2(a, r1);
    const res = ends[0];
    const sa = step(`Berechne ${r1 < 0 ? "−" : ""}${Math.abs(r1)}a aus den Komponenten.`, [mt(`\\vec{a}=${col2(a)},\\quad\\vec{b}=${col2(b)}`), vecInput(ra, { lead: `${r1 === 1 ? "" : r1 === -1 ? "-" : tn(r1) + "\\cdot "}\\vec{a}=`, wrongs: [{ v: [a[0] + r1, a[1] + r1], message: "Der Faktor multipliziert jede Komponente; er wird nicht addiert." }, { v: [a[0] * r1, a[1]], message: "Der Faktor gilt für beide Komponenten." }] })], `Multipliziere jede Komponente von a${hCol(a)} mit ${hz(r1)}: Welcher Vektor entsteht?`, col2Txt(ra), [
      W("Vervielfachen", "Jede Komponente mit dem Faktor multiplizieren.", `${tp(r1)}\\cdot ${col2(a)}=\\begin{pmatrix}${tp(r1)}\\cdot ${tp(a[0])}\\\\${tp(r1)}\\cdot ${tp(a[1])}\\end{pmatrix}=${col2(ra)}`),
      W("Ergebnis", `Der Pfeil ist ${Math.abs(r1)}-mal so lang wie a${r1 < 0 ? " und zeigt in die Gegenrichtung" : ""}.`, `${tp(r1)}\\cdot\\vec{a}=${col2(ra)}`),
    ]);
    const sb = step(`Berechne ${termTxt(r1, s1c)}.`, [mt(`\\vec{a}=${col2(a)},\\quad\\vec{b}=${col2(b)}`), vecInput(res, { lead: `${r1 === 1 ? "" : r1 === -1 ? "-" : tn(r1)}\\vec{a}${s1c < 0 ? "-" : "+"}${Math.abs(s1c) === 1 ? "" : Math.abs(s1c)}\\vec{b}=`, wrongs: [{ v: add2(ra, mul2(b, -s1c)), message: "Prüfe das Vorzeichen vor dem Vektor b." }, { v: add2(a, b), message: "Beachte die Faktoren vor a und b." }] })], `Rechne ${hz(r1)} · a und ${hz(s1c)} · b aus und addiere zeilenweise: Welcher Vektor entsteht?`, col2Txt(res), [
      W("Vielfache", "Beide Vektoren vervielfachen.", `${tp(r1)}\\cdot ${col2(a)}=${col2(ra)},\\quad ${tp(s1c)}\\cdot ${col2(b)}=${col2(mul2(b, s1c))}`),
      W("Addieren", "Zeilenweise.", `${col2(ra)}+${col2(mul2(b, s1c))}=${col2(res)}`),
    ]);
    sa.hintRetry = `In Zeile I rechnest du ${hz(r1)} · ${hzP(a[0])}. Die zweite Zeile genauso.`;
    const rb = mul2(b, s1c);
    const k2 = [0, 1].find((i) => Math.abs(ra[i]) > 1e-9 && Math.abs(rb[i]) > 1e-9 && !res.some((y) => Math.abs(ra[i] - y) < 1e-9) && !res.some((y) => Math.abs(rb[i] - y) < 1e-9));
    sb.hintRetry = k2 === undefined
      ? undefined
      : `In Zeile ${ROWN3[k2]} rechnest du ${hz(r1)} · ${hzP(a[k2])} = ${hz(ra[k2])} und ${hz(s1c)} · ${hzP(b[k2])} = ${hz(rb[k2])}; addiere dann.`;
    const names = shuffle(rng, ["c", "d", "e", "f"]);
    const arrows: Arr[] = [{ name: "a", from: [0, 0], v: a, color: "coral" }, { name: "b", from: [0, 0], v: b, color: "accent" }, ...combos.map(([, ], k) => ({ name: names[k], from: [0, 0] as P2, v: ends[k], color: "muted" as const }))];
    const fig = arrFig(arrows);
    if (!fig) return null;
    const order = shuffle(rng, [0, 1, 2, 3]);
    const right = order.map((k) => `Pfeil ${names[k]}`);
    const answer = [0, 1, 2, 3].map((i) => order.indexOf(i));
    const left = combos.map(([r, s]) => termTxt(r, s));
    const mistakes: { left: number; right: number; message: string; next: string; short: string }[] = [];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; mistakes.push({ left: i, right: order.indexOf(j), message: `Der Term ${left[i]} gehört zu einem anderen Pfeil: Rechne die Spitze aus.`, next: "Berechne die Komponenten des Terms und lies die Spitze am Gitter ab.", short: "Die Spitze passt nicht zum Term." }); }
  const s3 = step("Ordne jedem Term den passenden Pfeil zu. Alle Pfeile beginnen im Ursprung.", [fig, { t: "match", left, right, answer, mistakes }], "Berechne für alle 4 Terme die Komponenten und lies die Spitze am Gitter ab: Welcher Pfeil passt?", left.map((t, i) => `${t} → ${right[answer[i]]}`).join("; "), [
    W("Terme berechnen", "Komponenten der vier Terme.", combos.map(([r, s], k) => `${termTxt(r, s).replace(/−/g, "-").replace(/a/g, "\\vec{a}").replace(/b/g, "\\vec{b}")}=${col2(ends[k])}`).join(",\\quad ")),
    W("Zuordnen", "Jeder Term gehört zu genau einem Pfeil.", `\\text{Spitze am Gitter ablesen}`),
    Wfig("Skizze", "Pfeile vom Ursprung: Jeder Term endet an einer Pfeilspitze im Gitter.", fig),
  ]);
    return { intro: [], steps: [sa, sb, s3], context: "geo3-terme" };
  }
  // Weg A → B → C → D mit Rückwärtsstück
  const A = rand2(rng, -3, 3), AB = rand2(rng, -3, 3), BC = rand2(rng, -3, 3), CD = rand2(rng, -3, 3);
  const B = add2(A, AB), C = add2(B, BC), D = add2(C, CD);
  const CB = mul2(BC, -1);
  if ([AB, BC, CD].some((v) => v[0] === 0 && v[1] === 0) || cross2(AB, BC) === 0 || cross2(BC, CD) === 0) return null;
  const arrows: Arr[] = [{ name: "AB", from: A, v: AB, color: "coral" }, { name: "CB", from: C, v: CB, color: "accent" }, { name: "CD", from: C, v: CD, color: "muted" }];
  const pts = [A, B, C, D];
  if (pts.some((p) => Math.abs(p[0]) > 8 || Math.abs(p[1]) > 7)) return null;
  const fig = arrFig(arrows);
  if (!fig) return null;
  const rightF = `\\overrightarrow{AD}=\\overrightarrow{AB}-\\overrightarrow{CB}+\\overrightarrow{CD}`;
  const optsTex = [rightF, `\\overrightarrow{AD}=\\overrightarrow{AB}+\\overrightarrow{CB}+\\overrightarrow{CD}`, `\\overrightarrow{AD}=\\overrightarrow{AB}-\\overrightarrow{CB}-\\overrightarrow{CD}`];
  const s1 = step("Der Weg führt von A über B und C nach D. Welche Summe stellt den Vektor AD dar?", [fig, choiceOf(rng, dl(optsTex[0]), optsTex.slice(1).map((t, i) => ({ text: dl(t), message: i === 0 ? "Der Vektor CB zeigt von C nach B, der Weg geht aber von B nach C: Das ist das Gegenstück, also wird CB abgezogen." : "Der Weg von C nach D wird mit dem Vektor CD addiert, nicht abgezogen.", next: "Gehe den Weg Stück für Stück: Welche Pfeile laufen in Wegrichtung?", short: "Prüfe die Richtung jedes Teilstücks." })))], "Der Weg hat 3 Teilstücke: Welches läuft gegen die Wegrichtung und wird deshalb abgezogen?", "AD = AB − CB + CD", [
    W("Weg zerlegen", "A → B in Pfeilrichtung, B → C gegen den Pfeil CB, C → D in Pfeilrichtung.", `\\overrightarrow{AD}=\\overrightarrow{AB}+\\overrightarrow{BC}+\\overrightarrow{CD}`),
    W("Rückwärtsstück", "BC ist das Gegenstück von CB.", `\\overrightarrow{BC}=-\\overrightarrow{CB}`),
  ]);
  s1.worked = [...(s1.worked ?? []), Wfig("Skizze", "Der Weg A → B → C → D im Gitter; CB läuft gegen die Wegrichtung.", fig)];
  const AD = sub2(D, A);
  const s2 = step("Berechne den Vektor AD aus den Komponenten.", [mt(`\\begin{aligned}&\\overrightarrow{AB}=${col2(AB)}\\\\&\\overrightarrow{CB}=${col2(CB)}\\\\&\\overrightarrow{CD}=${col2(CD)}\\end{aligned}`), vecInput(AD, { lead: "\\overrightarrow{AD}=", wrongs: [{ v: add2(add2(AB, CB), CD), message: "CB zeigt gegen die Wegrichtung: Es wird nicht addiert, sondern abgezogen." }, { v: sub2(sub2(AB, CB), CD), message: "CD zeigt in Wegrichtung: Es wird addiert." }] })], `Rechne ${hCol(AB)} minus ${hCol(CB)} plus ${hCol(CD)} zeilenweise: Welcher Vektor entsteht?`, col2Txt(AD), [
    W("Summe aufstellen", "Teilstücke in Wegrichtung.", `\\overrightarrow{AD}=\\overrightarrow{AB}-\\overrightarrow{CB}+\\overrightarrow{CD}=${col2(AB)}-${col2(CB)}+${col2(CD)}`),
    W("Zeilenweise", "Komponenten verrechnen.", `=\\begin{pmatrix}${tn(AB[0])}-${tp(CB[0])}+${tp(CD[0])}\\\\${tn(AB[1])}-${tp(CB[1])}+${tp(CD[1])}\\end{pmatrix}=${col2(AD)}`),
  ]);
  s2.hintRetry = `In Zeile I rechnest du ${hz(AB[0])} − ${hzP(CB[0])} + ${hzP(CD[0])}. Die zweite Zeile genauso.`;
  return { intro: [], steps: [s1, s2], context: "geo3-weg" };
}
reg("vek-geometrisch", geoLv1, geoLv2, geoLv3);

// ===========================================================================
// 2. vek-quader-kombination

const CORNERS: Record<string, V3> = { A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0], E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1] };
const EDGES = ["AB", "BC", "CD", "DA", "EF", "FG", "GH", "HE", "AE", "BF", "CG", "DH"];
const FACES: [string, string][] = [["ABCD", "der Grundfläche ABCD"], ["EFGH", "der Deckfläche EFGH"], ["ABFE", "der Vorderfläche ABFE"], ["BCGF", "der rechten Seitenfläche BCGF"], ["CDHG", "der Rückfläche CDHG"], ["DAEH", "der linken Seitenfläche DAEH"]];
interface QPoint { pos: V3; text: string; name: string }
const mid3 = (a: V3, b: V3): V3 => a.map((x, i) => (x + b[i]) / 2) as V3;
const faceMid = (f: string): V3 => { const ps = f.split("").map((n) => CORNERS[n]); return ps[0].map((_, i) => ps.reduce((s, p) => s + p[i], 0) / 4) as V3; };
function qPoints(): { vertices: QPoint[]; edgeMids: QPoint[]; faceMids: QPoint[] } {
  return {
    vertices: Object.keys(CORNERS).map((n) => ({ pos: CORNERS[n], text: `Ecke ${n}`, name: n })),
    edgeMids: EDGES.map((e) => ({ pos: mid3(CORNERS[e[0]], CORNERS[e[1]]), text: `Mitte der Kante ${e}`, name: `M_{${e}}` })),
    faceMids: FACES.map(([f, t]) => ({ pos: faceMid(f), text: `Mittelpunkt ${t}`, name: `M_{${f}}` })),
  };
}
const QP = qPoints();
const lc = (c: readonly number[]): string => {
  const parts = c.map((x, i) => ({ x, n: ["\\vec{u}", "\\vec{v}", "\\vec{w}"][i] })).filter((p) => p.x !== 0);
  if (!parts.length) return "\\vec{o}";
  return parts.map((p, k) => `${k === 0 ? (p.x < 0 ? "-" : "") : p.x < 0 ? "-" : "+"}${Math.abs(p.x) === 1 ? "" : tn(Math.abs(p.x)) === "0{,}5" ? "\\frac{1}{2}" : tn(Math.abs(p.x))}${p.n}`).join("");
};
function cubFig3(a: number, b: number, c: number): Coord3Content | null {
  const V: Record<string, V3> = {};
  for (const n of Object.keys(CORNERS)) V[n] = [CORNERS[n][0] * a, CORNERS[n][1] * b, CORNERS[n][2] * c];
  const fig = space({ segments: box3([0, 0, 0], [a, b, c]), points: Object.keys(V).map((n) => ({ at: V[n], label: n })), vectors: [{ v: [a, 0, 0], label: "u", color: "coral" }, { v: [0, b, 0], label: "v", color: "coral" }, { v: [0, 0, c], label: "w", color: "coral" }] });
  return spaceOk(fig) && spaceDistinct(fig) && spaceClean(fig) ? fig : null;
}
const QCONV = "Quader ABCDEFGH mit u = AB, v = AD, w = AE (Vektoren vom Punkt A aus).";
const place = (p: QPoint): { from: string; to: string } => (p.name.startsWith("M_{") && p.name.length === 6
  ? { from: `der Mitte der Kante ${p.name.slice(3, 5)}`, to: `zur Mitte der Kante ${p.name.slice(3, 5)}` }
  : p.name.startsWith("M_{")
    ? { from: `dem Mittelpunkt der Fläche ${p.name.slice(3, 7)}`, to: `zum Mittelpunkt der Fläche ${p.name.slice(3, 7)}` }
    : { from: p.name, to: `zu ${p.name}` });
function quaderRetry(p0: QPoint, p1: QPoint): string {
  return p0.name === "A"
    ? `Beginne bei A: Welche Kanten führen ${place(p1).to}? Zähle sie als Schritte von u, v oder w.`
    : `Beginne bei ${place(p0).from}: Welche Kanten führen von dort zurück zu A? Zähle sie als Schritte von u, v oder w.`;
}
function quaderStep(p0: QPoint, p1: QPoint, fig: Coord3Content, instruction: string, o: { numeric?: V3; hint?: string; noRetry?: boolean } = {}) {
  const c = subV(p1.pos, p0.pos) as V3;
  const wrongs: Wrong[] = [
    { v: c.map((x) => -x), message: "Du gehst in die Gegenrichtung: Start und Ziel sind vertauscht." },
    { v: c.map((x) => Math.abs(x)), message: "Prüfe die Vorzeichen: Ein Weg gegen die Richtung von u, v oder w hat ein negatives Vorzeichen." },
    { v: p1.pos, message: "Du bist vom Punkt A aus gegangen; der Weg beginnt am angegebenen Startpunkt." },
    { v: c.map((x) => (Math.abs(x) === 0.5 ? x * 2 : x)), message: "Die Mitte liegt auf halbem Weg: Der Faktor ist ein Halb, nicht eins." },
  ];
  const sName = p0.name, eName = p1.name;
  const plain = (n: string) => (n.startsWith("M_{") ? `Mitte ${n.slice(3, -1)}` : n);
  const long = sName.startsWith("M_") || eName.startsWith("M_");
  const f = mx().t(long ? `\\begin{aligned}\\overrightarrow{${sName}${eName}}&=` : `\\overrightarrow{${sName}${eName}}=`);
  const fl = f;
  const gaps = [0, 1, 2].map((i) => ({ i }));
  gaps.forEach(({ i }, k) => { fl.num(c[i], wrongs.map((w) => w.v[i]).filter((x, j, arr) => Math.abs(x - c[i]) > 1e-9 && arr.indexOf(x) === j).map((x, j) => pm(x, wrongs.find((w) => w.v[i] === x)?.message ?? "Prüfe den Faktor.", wrongs.find((w) => w.v[i] === x)?.message ?? "Prüfe den Faktor.", "Gehe den Weg Stück für Stück entlang der Kanten.", 0, undefined, `quader.k${j}`)), { width: long ? 4 : 3 }); fl.t(long ? ["\\vec{u}\\\\&\\quad+", "\\vec{v}\\\\&\\quad+", "\\vec{w}"][k] : ["\\vec{u}+", "\\vec{v}+", "\\vec{w}"][k]); });
  if (long) fl.t("\\end{aligned}");
  const lines = (pp: QPoint) => `\\overrightarrow{A${pp.name}}=${lc(pp.pos)}`;
  const worked = [
    W("Weg über A", `Der Weg von ${plain(sName)} nach ${plain(eName)} führt zurück zu A und dann zum Ziel.`, `\\overrightarrow{${sName}${eName}}=-\\overrightarrow{A${sName}}+\\overrightarrow{A${eName}}`),
    W("Beide Wege von A", "Jeder Punkt hat einen Weg von A aus.", `${p0.name === "A" ? "\\overrightarrow{AA}=\\vec{o}" : lines(p0)},\\quad ${lines(p1)}`),
    W("Differenz", "Zielweg minus Startweg.", `\\begin{aligned}\\overrightarrow{${sName}${eName}}&=${lc(p1.pos)}${p0.name === "A" ? "" : `-\\left(${lc(p0.pos)}\\right)`}\\\\&=${lc(c)}\\end{aligned}`),
  ];
  const s = step(instruction, [fig, f.done()], o.hint ?? "Gehe vom Start zuerst zurück zu A (gegen u, v, w) und dann von A zum Ziel.", `${lc(c).replace(/\\vec\{(.)\}/g, "$1").replace(/\\frac\{1\}\{2\}/g, "½")}`, [...worked, Wfig("Skizze", "Im Quader zeigen u, v und w vom Punkt A aus in die drei Kantenrichtungen.", fig)]);
  void o;
  if (!o.noRetry) s.hintRetry = quaderRetry(p0, p1);
  return s;
}
/** zwei unabhängige Wege im Quader in EINEM Schritt: Bild einmal, Eingabezeilen untereinander */
function joinQuader(instruction: string, hint: string, labels: string[], ss: ReturnType<typeof quaderStep>[]) {
  const worked = ss.flatMap((x, k) => (x.worked ?? []).filter((w) => w.title !== "Skizze").map((w) => ({ ...w, title: `${w.title} (${labels[k]})` })));
  const skizze = (ss[0].worked ?? []).filter((w) => w.title === "Skizze");
  const j = step(instruction, [ss[0].content[0], ...ss.map((x) => x.content[1])], hint, ss.map((x) => x.explanation).join(" und "), [...worked, ...skizze]);
  if (ss[0].hintRetry) j.hintRetry = ss[0].hintRetry;
  return j;
}
function quaderLv1(rng: Rng): Draft | null {
  const a = randInt(rng, 2, 5), b = randInt(rng, 2, 5), c = randInt(rng, 2, 5);
  const fig = cubFig3(a, b, c);
  if (!fig) return null;
  const ed = shuffle(rng, EDGES).slice(0, 2).map((e) => (coin(rng) ? [e[0], e[1]] : [e[1], e[0]]));
  const ss = ed.map(([x, y]) => quaderStep(QP.vertices.find((p) => p.name === x) as QPoint, QP.vertices.find((p) => p.name === y) as QPoint, fig, `Wie gelangt man von ${x} zu ${y}? Trage die Faktoren ein.`, { hint: "Vergleiche die Richtung der Kante mit u, v, w und zähle die Schritte.", noRetry: true }));
  const steps = [joinQuader(`Wie gelangt man von ${ed[0][0]} zu ${ed[0][1]} und von ${ed[1][0]} zu ${ed[1][1]}? Trage die Faktoren ein.`, `Von ${ed[0][0]} nach ${ed[0][1]} und von ${ed[1][0]} nach ${ed[1][1]}: Welche Kante zeigt in Richtung von u, v oder w, welche dagegen?`, ed.map(([x, y]) => `${x}${y}`), ss)];
  return { intro: [{ t: "text", parts: [QCONV] }], steps, context: "quader1" };
}
function quaderLv2(rng: Rng): Draft | null {
  const a = randInt(rng, 2, 5), b = randInt(rng, 2, 5), c = randInt(rng, 2, 5);
  const fig = cubFig3(a, b, c);
  if (!fig) return null;
  const names = Object.keys(CORNERS);
  const pair = (nDiff: number): [string, string] => {
    for (let k = 0; k < 100; k++) {
      const x = pick(rng, names), y = pick(rng, names);
      if (CORNERS[x].filter((v, i) => v !== CORNERS[y][i]).length === nDiff) return [x, y];
    }
    return ["A", "G"];
  };
  const [x1, y1] = pair(2), [x2, y2] = pair(3);
  const V = (n: string) => QP.vertices.find((p) => p.name === n) as QPoint;
  const mk = (x: string, y: string, kind: string) => quaderStep(V(x), V(y), fig, `Wie gelangt man von ${x} zu ${y} (${kind})? Trage die Faktoren ein.`, { hint: "Zerlege jeden Weg von A aus in Kantenschritte: Flächendiagonale 2 Kanten, Raumdiagonale 3 Kanten." });
  const sFirst = coin(rng);
  const dg = sFirst ? [[x1, y1, "Flächendiagonale"], [x2, y2, "Raumdiagonale"]] : [[x2, y2, "Raumdiagonale"], [x1, y1, "Flächendiagonale"]];
  const steps = [joinQuader(`Wie gelangt man von ${dg[0][0]} zu ${dg[0][1]} (${dg[0][2]}) und von ${dg[1][0]} zu ${dg[1][1]} (${dg[1][2]})? Trage die Faktoren ein.`, "Zerlege jeden Weg von A aus in Kantenschritte: Flächendiagonale 2 Kanten, Raumdiagonale 3 Kanten.", dg.map((d) => `${d[0]}${d[1]}`), dg.map((d) => mk(d[0], d[1], d[2])))];
  return { intro: [{ t: "text", parts: [QCONV] }], steps, context: "quader2" };
}
function quaderLv3(rng: Rng): Draft | null {
  const numeric = rng() < 0.3;
  const a = numeric ? 2 * randInt(rng, 1, 3) : randInt(rng, 2, 5), b = numeric ? 2 * randInt(rng, 1, 3) : randInt(rng, 2, 5), c = numeric ? 2 * randInt(rng, 1, 3) : randInt(rng, 2, 5);
  const fig = cubFig3(a, b, c);
  if (!fig) return null;
  const all: QPoint[] = [...QP.vertices, ...QP.edgeMids, ...QP.faceMids];
  const pick2 = (): [QPoint, QPoint] => {
    for (let k = 0; k < 200; k++) {
      const p = pick(rng, all), q = pick(rng, all);
      const d = subV(q.pos, p.pos);
      if (p !== q && d.some((x) => Math.abs(x) === 0.5) && d.filter((x) => x !== 0).length >= 2) return [p, q];
    }
    return [QP.vertices[0], QP.edgeMids[0]];
  };
  const A = QP.vertices[0];
  if (numeric) {
    const target = pick(rng, [...QP.edgeMids, ...QP.faceMids]);
    const s1 = quaderStep(A, target, fig, `Wie gelangt man von A ${place(target).to}? Trage die Faktoren ein.`, { hint: "Für Mitten: der halbe Kantenvektor (Faktor ½). Zähle von A aus höchstens 3 Schritte." });
    const coefs = subV(target.pos, A.pos) as V3;
    const U: V3 = [a, 0, 0], Vv: V3 = [0, b, 0], Wv: V3 = [0, 0, c];
    const res = addV(addV(mulV(U, coefs[0]), mulV(Vv, coefs[1])), mulV(Wv, coefs[2]));
    const s2 = step("Mit u, v, w als Spaltenvektoren: Berechne den Weg in Koordinaten.", [mt(`\\vec{u}=${texVec(U)},\\quad\\vec{v}=${texVec(Vv)},\\quad\\vec{w}=${texVec(Wv)}`), vecInput(res, { lead: `\\overrightarrow{A${target.name}}=`, wrongs: [{ v: addV(addV(U, Vv), Wv), message: "Die Faktoren aus dem ersten Schritt fehlen: Nicht jede Kante wird ganz durchlaufen." }, { v: addV(addV(mulV(U, Math.abs(coefs[0])), mulV(Vv, Math.abs(coefs[1]))), mulV(Wv, Math.abs(coefs[2]))), message: "Die Faktoren aus dem ersten Schritt haben auch Vorzeichen." }] })], "Setze die Faktoren aus dem ersten Schritt vor die Spaltenvektoren und addiere.", `(${res.map(fm).join(" | ")})ᵀ`, [
      W("Einsetzen", "Faktoren aus dem ersten Schritt.", `\\overrightarrow{A${target.name}}=${lc(coefs)}=${tp(coefs[0])}\\cdot ${texVec(U)}+${tp(coefs[1])}\\cdot ${texVec(Vv)}+${tp(coefs[2])}\\cdot ${texVec(Wv)}`),
      W("Ergebnis", "Zeilenweise addieren.", `=${texVec(res)}`),
    ]);
    return { intro: [{ t: "text", parts: [QCONV] }], steps: [s1, s2], context: "quader3-zahlen" };
  }
  const [p0, p1] = pick2();
  const [q0, q1] = pick2();
  if (p0 === q0 && p1 === q1) return null;
  const s1 = quaderStep(p0, p1, fig, `Wie gelangt man von ${place(p0).from} ${place(p1).to}? Trage die Faktoren ein.`, { hint: "Für Mitten: der halbe Kantenvektor (Faktor ½). Der Weg führt über A, höchstens 3 Schritte." });
  const s2 = quaderStep(q0, q1, fig, `Wie gelangt man von ${place(q0).from} ${place(q1).to}? Trage die Faktoren ein.`, { hint: "Start und Ziel getrennt über A legen: erst zurück zu A, dann von A zum Ziel (je höchstens 3 Schritte)." });
  const s12 = joinQuader(`Wie gelangt man von ${place(p0).from} ${place(p1).to} und von ${place(q0).from} ${place(q1).to}? Trage die Faktoren ein.`, "Für Mitten: halber Kantenvektor (Faktor ½). Lege Start und Ziel über A, je höchstens 3 Schritte.", [`${p0.name}${p1.name}`, `${q0.name}${q1.name}`], [s1, s2]);
  return { intro: [{ t: "text", parts: [QCONV] }], steps: [s12], context: "quader3" };
}
reg("vek-quader-kombination", quaderLv1, quaderLv2, quaderLv3);

// ===========================================================================
// 3. vek-beweis-figur

const TRI3: [string, string, string][] = [["A", "B", "C"], ["P", "Q", "R"], ["K", "L", "M"]];
const vn = (n: string) => vecNm(n);
function sumDivisible3(rng: Rng): V3[] | null {
  const A = randV(rng, -3, 6), B = randV(rng, -3, 6);
  const C: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const need = ((-(A[i] + B[i])) % 3 + 3) % 3;
    const opts = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].filter((x) => ((x % 3) + 3) % 3 === need);
    C[i] = pick(rng, opts);
  }
  if (isCollinear(subV(B, A), subV(C, A)) || isZeroV(subV(B, A)) || isZeroV(subV(C, A))) return null;
  return [A, B, C];
}
function bfLv1(rng: Rng): Draft | null {
  const [na, nb, nc] = pick(rng, TRI3);
  const P = sumDivisible3(rng);
  if (!P) return null;
  const [A, B, C] = P;
  const sum = addV(addV(A, B), C);
  const S = sum.map((x) => x / 3) as V3;
  const s1 = step("Berechne die Summe der drei Ortsvektoren.", [vecInput(sum, { lead: `${vn(na)}+${vn(nb)}+${vn(nc)}=`, wrongs: [{ v: S, message: "Das ist schon der Mittelwert; hier wird erst die Summe gebildet." }] })], `Addiere zeilenweise ${hCol(A)} + ${hCol(B)} + ${hCol(C)}: Welche Summe entsteht?`, colTxt(sum), [
    W("Ortsvektoren", "Die drei Ortsvektoren der Ecken.", `${vn(na)}=${texVec(A)},\\quad ${vn(nb)}=${texVec(B)},\\quad ${vn(nc)}=${texVec(C)}`),
    W("Summe", "Zeilenweise addieren.", `${vn(na)}+${vn(nb)}+${vn(nc)}=${texCol([0, 1, 2].map((i) => `${tn(A[i])}+${tp(B[i])}+${tp(C[i])}`))}=${texVec(sum)}`),
  ]);
  const s2 = step("Berechne den Schwerpunkt S des Dreiecks mit s = ⅓(a + b + c).", [ptInput(S, { name: "S", wrongs: [{ v: sum, message: "Du hast die drei Ortsvektoren nur addiert; teile durch 3." }, { v: sum.map((x) => x / 2), message: "Der Schwerpunkt ist der Mittelwert von drei Ecken: Teile durch 3, nicht durch 2." }].filter((w) => w.v.join() !== S.join()) })], `Nimm die Summe aus Schritt 1: Was ergibt ihre erste Koordinate geteilt durch 3?`, `S(${S.map(fm).join(" | ")})`, [
    W("Formel", "Der Schwerpunkt ist der Mittelwert der Ortsvektoren.", `\\vec{s}=\\frac{1}{3}\\left(${vn(na)}+${vn(nb)}+${vn(nc)}\\right)=\\frac{1}{3}\\cdot ${texVec(sum)}`),
    W("Ausrechnen", "Jede Zeile durch 3 teilen.", `\\vec{s}=${texCol(sum.map((x) => `${tp(x)}:3`))}=${texVec(S)}`),
  ]);
  s1.hintRetry = `In Zeile I addierst du ${hz(A[0])} + ${hzP(B[0])} + ${hzP(C[0])}. Die anderen beiden Zeilen genauso.`;
  return { intro: [mt(`\\begin{aligned}${texPt(na, A)}\\\\${texPt(nb, B)}\\\\${texPt(nc, C)}\\end{aligned}`)], steps: [s1, s2], context: "beweis1" };
}
function bfLv2(rng: Rng): Draft | null {
  const names = pick(rng, TRI3);
  const P = sumDivisible3(rng);
  if (!P) return null;
  const [v0, v1, v2] = P;
  const vi = randInt(rng, 0, 2);
  const X = [v0, v1, v2][vi], Y = [v0, v1, v2][(vi + 1) % 3], Z = [v0, v1, v2][(vi + 2) % 3];
  const nx = names[vi], ny = names[(vi + 1) % 3], nz = names[(vi + 2) % 3];
  const M = Y.map((y, i) => (y + Z[i]) / 2) as V3;
  const XM = subV(M, X);
  const S = addV(X, mulV(XM, 2 / 3));
  const sum3 = addV(addV(X, Y), Z).map((x) => x / 3) as V3;
  if ([M, XM, S].some((v) => !v.every((x) => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9)) || !S.every((x) => Math.abs(x - Math.round(x)) < 1e-9)) return null;
  const mn = `M_{${nx.toLowerCase()}}`;
  const s1 = step(`Berechne die Mitte M der Seite ${ny}${nz}.`, [ptInput(M, { name: mn, wrongs: [{ v: addV(Y, Z), message: "Du hast die Koordinaten addiert, aber nicht durch 2 geteilt." }, { v: subV(Z, Y), message: "Das ist der Verbindungsvektor; die Mitte ist der Mittelwert der beiden Punkte." }] })], `Addiere ${hCol(Y)} und ${hCol(Z)} und teile jede Koordinate durch 2: Welche Mitte entsteht?`, `${mn}(${M.map(fm).join(" | ")})`, [
    W("Formel", "Mitte einer Strecke.", `\\vec{m}=\\frac{1}{2}\\left(${vn(ny)}+${vn(nz)}\\right)=\\frac{1}{2}\\left(${texVec(Y)}+${texVec(Z)}\\right)`),
    W("Ausrechnen", "Zeilenweise.", `\\vec{m}=${texCol([0, 1, 2].map((i) => `\\frac{${tn(Y[i])}+${tp(Z[i])}}{2}`))}=${texVec(M)}`),
  ]);
  const s2 = step(`Berechne den Vektor von ${nx} zur Mitte M der Seite ${ny}${nz}.`, [vecInput(XM, { lead: `${texAB(nx, mn)}=`, wrongs: diffWrongs(X, M, nx, "M") })], `Rechne ${hCol(M)} minus ${hCol(X)}: Welcher Vektor entsteht?`, colTxt(XM), [
    W("Ortsvektoren", "Spitze minus Fuß.", `${texAB(nx, mn)}=\\vec{m}-${vn(nx)}`),
    W("Zeilenweise", "Mitte minus Ecke.", `=${texVec(M)}-${texVec(X)}=${texVec(XM)}`),
  ]);
  const s3 = step(`Der Schwerpunkt S liegt auf der Seitenhalbierenden bei zwei Dritteln des Weges von ${nx} aus. Berechne S = ${nx} + ⅔ · ${nx}M.`, [ptInput(S, { name: "S", wrongs: [{ v: addV(X, mulV(XM, 0.5)), message: "Der Schwerpunkt teilt die Seitenhalbierende im Verhältnis 2 : 1, also bei zwei Dritteln vom Eckpunkt aus." }, { v: addV(X, XM), message: "Das ist die Seitenmitte selbst; der Schwerpunkt liegt bei zwei Dritteln des Weges." }, { v: mulV(XM, 2 / 3), message: "Das ist nur der Teil des Weges; der Ortsvektor der Ecke gehört dazu." }].filter((w) => w.v.map((x) => cl(x)).join() !== S.join()) })], `Gehe von ${hCol(X)} aus zwei Drittel des Weges zur Seitenmitte: Welchen Punkt erreichst du?`, `S(${S.map(fm).join(" | ")})`, [
    W("Formel", "Zwei Drittel des Weges von der Ecke aus.", `\\vec{s}=${vn(nx)}+\\frac{2}{3}\\cdot ${texAB(nx, mn)}=${texVec(X)}+\\frac{2}{3}\\cdot ${texVec(XM)}`),
    W("Ausrechnen", "Zeilenweise.", `\\vec{s}=${texCol([0, 1, 2].map((i) => `${tn(X[i])}+\\frac{2}{3}\\cdot ${tp(XM[i])}`))}=${texVec(S)}`),
  ]);
  const s4 = step(`Kontrolle: Berechne S noch einmal mit der Formel s = ⅓(a + b + c).`, [ptInput(sum3, { name: "S", wrongs: [{ v: addV(addV(X, Y), Z), message: "Du hast nur addiert; teile durch 3." }].filter((w) => w.v.join() !== sum3.join()) })], "Teile die Summe der drei Ortsvektoren durch 3: Welche Koordinaten hat S?", `S(${sum3.map(fm).join(" | ")})`, [
    W("Formel", "Mittelwert der drei Ortsvektoren.", `\\vec{s}=\\frac{1}{3}\\left(${vn(names[0])}+${vn(names[1])}+${vn(names[2])}\\right)`),
    W("Ausrechnen", "Beide Wege liefern denselben Punkt.", `\\vec{s}=${texVec(sum3)}`),
  ]);
  const kM = [0, 1, 2].find((i) => Math.abs(M[i]) > 1e-9 && !M.some((y) => Math.abs(cl(Y[i] + Z[i]) - y) < 1e-9));
  s1.hintRetry = kM === undefined
    ? "Addiere zuerst die Koordinaten der beiden Endpunkte. Teile die Summe dann durch 2."
    : `In Zeile ${ROWN3[kM]} rechnest du ${hz(Y[kM])} + ${hzP(Z[kM])} = ${hz(cl(Y[kM] + Z[kM]))}. Teile dann durch 2.`;
  const kX = [0, 1, 2].find((i) => Math.abs(cl(M[i] - X[i])) > 1e-9);
  s2.hintRetry = kX === undefined
    ? "Vergleiche Start und Ziel zeilenweise: In welcher Zeile unterscheiden sie sich?"
    : `In Zeile ${ROWN3[kX]} rechnest du ${hz(M[kX])} − ${hzP(X[kX])}. Die anderen Zeilen genauso.`;
  const kS = [0, 1, 2].find((i) => Math.abs(XM[i]) > 1e-9 && Math.abs((2 / 3) * XM[i] - S[i]) > 1e-9);
  s3.hintRetry = kS === undefined
    ? "Rechne zuerst zwei Drittel des Weges zur Seitenmitte aus. Zähle dann den Ortsvektor der Ecke dazu."
    : `Rechne zuerst ⅔ · ${hzP(XM[kS])}. Zähle dann ${hzP(X[kS])} dazu.`;
  return { intro: [mt(`\\begin{aligned}${texPt(names[0], P[0])}\\\\${texPt(names[1], P[1])}\\\\${texPt(names[2], P[2])}\\end{aligned}`)], steps: [s1, s2, s3, s4], context: "beweis2" };
}
interface ProofDef { claim: string; cards: string[]; groups?: number[][]; frac: { lead: string; trail: string; value: [number, number]; ok: string }; why: string; flow: string }
const SETS3: [string, string, string][] = [["A", "B", "C"], ["P", "Q", "R"], ["K", "L", "M"]];
const SETS4: { base: string[]; mid: string[] }[] = [{ base: ["A", "B", "C", "D"], mid: ["P", "Q", "R", "S"] }, { base: ["E", "F", "G", "H"], mid: ["K", "L", "M", "N"] }, { base: ["K", "L", "M", "N"], mid: ["P", "Q", "R", "S"] }];
const lw = (n: string) => n.toLowerCase();
function proofDef(kind: "schwer" | "mitten" | "diag", rng: Rng): ProofDef {
  const half = "\\frac{1}{2}";
  if (kind === "schwer") {
    const nm = pick(rng, SETS3);
    const i = randInt(rng, 0, 2);
    const X = nm[i], Y = nm[(i + 1) % 3], Z = nm[(i + 2) % 3];
    const M = `M_{${lw(X)}}`;
    return {
      claim: `Der Schwerpunkt S eines Dreiecks ${nm.join("")} teilt die Seitenhalbierende ${X}M (M ist die Mitte der Seite ${Y}${Z}) im Verhältnis 2 : 1.`,
      cards: [
        dl(`\\vec{m}_{${lw(X)}}=${half}\\left(${vecNm(Y)}+${vecNm(Z)}\\right)`),
        dl(`\\overrightarrow{${X}${M}}=\\vec{m}_{${lw(X)}}-${vecNm(X)}`),
        dl(`\\vec{s}=${vecNm(X)}+\\frac{2}{3}\\overrightarrow{${X}${M}}`),
        dl(`\\vec{s}=${vecNm(X)}+\\frac{2}{3}\\left(${half}\\left(${vecNm(Y)}+${vecNm(Z)}\\right)-${vecNm(X)}\\right)=\\frac{1}{3}\\left(${vecNm(nm[0])}+${vecNm(nm[1])}+${vecNm(nm[2])}\\right)`),
        `Der Ausdruck ist in ${nm.map(lw).join(", ")} symmetrisch: S liegt auch auf den anderen Seitenhalbierenden.`,
      ],
      frac: rng() < 0.5
        ? { lead: "\\vec{s}=", trail: `\\left(${vecNm(nm[0])}+${vecNm(nm[1])}+${vecNm(nm[2])}\\right)`, value: [1, 3], ok: "ein Drittel" }
        : { lead: `\\overrightarrow{${X}S}=`, trail: `\\overrightarrow{${X}${M}}`, value: [2, 3], ok: "zwei Drittel" },
      why: "Zuerst braucht man den Ortsvektor der Seitenmitte, dann den Vektor zu ihr, dann den Punkt bei zwei Dritteln.",
      flow: `\\vec{m}_{${lw(X)}}\\to\\overrightarrow{${X}${M}}\\to\\vec{s}`,
    };
  }
  if (kind === "mitten") {
    const set = pick(rng, SETS4);
    const [a, b, c, d] = set.base, [p, q, r, s] = set.mid;
    const v = randInt(rng, 0, 1);
    const hv = (x: string, y: string) => `${half}\\left(${vecNm(x)}+${vecNm(y)}\\right)`;
    const [e1, e2] = v === 0 ? [[p, q, r, s, c, a], [a, c]] : [[q, r, p, s, d, b], [b, d]];
    // v = 0: PQ = ½AC = SR; v = 1: QR = ½BD = PS
    const first = v === 0 ? [p, q] : [q, r], second = v === 0 ? [s, r] : [p, s];
    const diag = v === 0 ? [a, c] : [b, d];
    void e1; void e2;
    const dcol = v === 0 ? `\\frac{1}{2}\\left(${vecNm(c)}-${vecNm(a)}\\right)` : `\\frac{1}{2}\\left(${vecNm(d)}-${vecNm(b)}\\right)`;
    return {
      claim: `Die Mitten ${set.mid.join(", ")} der Seiten ${a}${b}, ${b}${c}, ${c}${d}, ${d}${a} eines Vierecks ${set.base.join("")} bilden ein Parallelogramm.`,
      cards: [
        dl(`${vecNm(p)}=${hv(a, b)},\\ ${vecNm(q)}=${hv(b, c)},\\ ${vecNm(r)}=${hv(c, d)},\\ ${vecNm(s)}=${hv(d, a)}`),
        dl(`\\overrightarrow{${first[0]}${first[1]}}=${vecNm(first[1])}-${vecNm(first[0])}=${dcol}=${half}\\overrightarrow{${diag[0]}${diag[1]}}`),
        dl(`\\overrightarrow{${second[0]}${second[1]}}=${vecNm(second[1])}-${vecNm(second[0])}=${dcol}=${half}\\overrightarrow{${diag[0]}${diag[1]}}`),
        dl(`\\overrightarrow{${first[0]}${first[1]}}=\\overrightarrow{${second[0]}${second[1]}}`),
        `Zwei gegenüberliegende Seiten sind gleich lang und parallel: ${set.mid.join("")} ist ein Parallelogramm.`,
      ],
      groups: [[1, 2]],
      frac: { lead: `\\overrightarrow{${first[0]}${first[1]}}=`, trail: `\\overrightarrow{${diag[0]}${diag[1]}}`, value: [1, 2], ok: "ein Halb" },
      why: "Zuerst braucht man die Ortsvektoren der Seitenmitten, dann die Verbindungsvektoren, zuletzt den Vergleich.",
      flow: `${vecNm(p)},${vecNm(q)},${vecNm(r)},${vecNm(s)}\\to\\overrightarrow{${first[0]}${first[1]}},\\overrightarrow{${second[0]}${second[1]}}\\to\\overrightarrow{${first[0]}${first[1]}}=\\overrightarrow{${second[0]}${second[1]}}`,
    };
  }
  const set = pick(rng, SETS4);
  const [a, b, c, d] = set.base;
  const v = randInt(rng, 0, 1);
  const mAC = `\\vec{m}_{${a}${c}}`, mBD = `\\vec{m}_{${b}${d}}`;
  const cAC = dl(`${mAC}=${half}\\left(${vecNm(a)}+${vecNm(c)}\\right)`);
  const cBDfull = dl(`${mBD}=${half}\\left(${vecNm(b)}+${vecNm(d)}\\right)=${half}\\left(${vecNm(b)}+${vecNm(a)}+${vecNm(c)}-${vecNm(b)}\\right)`);
  const cBDend = dl(`${mBD}=${half}\\left(${vecNm(a)}+${vecNm(c)}\\right)=${mAC}`);
  return {
    claim: `Die Diagonalen eines Parallelogramms ${set.base.join("")} halbieren sich.`,
    cards: v === 0
      ? [dl(`\\overrightarrow{${a}${b}}=\\overrightarrow{${d}${c}}\\ \\Rightarrow\\ ${vecNm(d)}=${vecNm(a)}+${vecNm(c)}-${vecNm(b)}`), cAC, cBDfull, cBDend, "Beide Diagonalen haben denselben Mittelpunkt: Sie halbieren sich."]
      : [dl(`\\overrightarrow{${a}${b}}=\\overrightarrow{${d}${c}}\\ \\Rightarrow\\ ${vecNm(d)}=${vecNm(a)}+${vecNm(c)}-${vecNm(b)}`), dl(`${mBD}=${half}\\left(${vecNm(b)}+${vecNm(d)}\\right)=${half}\\left(${vecNm(b)}+${vecNm(a)}+${vecNm(c)}-${vecNm(b)}\\right)=${half}\\left(${vecNm(a)}+${vecNm(c)}\\right)`), cAC, dl(`${mAC}=${mBD}`), "Beide Diagonalen haben denselben Mittelpunkt: Sie halbieren sich."],
    groups: v === 1 ? [[1, 2]] : undefined,
    frac: { lead: `${mAC}=`, trail: `\\left(${vecNm(a)}+${vecNm(c)}\\right)`, value: [1, 2], ok: "ein Halb" },
    why: "Zuerst braucht man die Ortsvektoren, dann die beiden Diagonalenmitten, zuletzt den Vergleich.",
    flow: `${vecNm(d)}\\to${mAC},${mBD}\\to${mAC}=${mBD}`,
  };
}
function bfLv3(rng: Rng): Draft | null {
  const kind = pick(rng, ["schwer", "schwer", "mitten", "mitten", "diag", "diag"] as const);
  const def = proofDef(kind, rng);
  const n = def.cards.length;
  const order = shuffle(rng, Array.from({ length: n }, (_, i) => i));
  const items = order.map((i) => def.cards[i]);
  const answer = Array.from({ length: n }, (_, k) => order.indexOf(k));
  if (order.every((card, t) => card === t || (def.groups ?? []).some((g) => g.includes(card) && g.includes(t)))) return null;
  const groups = def.groups?.map((g) => g.map((k) => order.indexOf(k)));
  const swapped = Array.from({ length: n }, (_, k) => k);
  [swapped[0], swapped[2]] = [swapped[2], swapped[0]];
  const mistakes = [{ order: swapped.map((k) => order.indexOf(k)), message: def.why, next: "Überlege: Was muss bekannt sein, bevor der nächste Schritt gerechnet werden kann?", short: "Reihenfolge der Beweisschritte." }];
  const s1 = step("Bringe die Beweisschritte in die richtige Reihenfolge.", [{ t: "text", parts: [def.claim] }, { t: "sort", items, answer, direction: "von der Voraussetzung bis zur Behauptung", ...(groups ? { groups } : {}), mistakes }], "Was muss bekannt sein, bevor der nächste Schritt gerechnet werden kann? Prüfe die 5 Karten.", "Beweis in 5 Schritten", [
    W("Aufbau", def.why, def.flow),
    W("Fazit", "Die letzte Karte formuliert die Behauptung.", `\\text{q.\\,e.\\,d.}`),
  ]);
  const f = mx().t(def.frac.lead + "\\frac{").num(def.frac.value[0], [pm(def.frac.value[1], "Zähler und Nenner sind vertauscht.", "Der Faktor ist kleiner als 1.", "Prüfe den Bruch noch einmal.", 0, undefined, "beweis.kehrwert")], { width: 3 }).t("}{").num(def.frac.value[1], [], { width: 3 }).t("}" + def.frac.trail).done();
  f.groups = [{ kind: "frac", num: 0, den: 1, value: def.frac.value, reduce: "remark" }];
  const s2 = step("Ergänze die Formel aus dem Beweis: Trage den Bruch ein.", [f], "Die 5 Karten zeigen den Bruch: Welcher Zähler und welcher Nenner stehen dort?", `${def.frac.value[0]}/${def.frac.value[1]}`, [
    W("Aus dem Beweis", `Der Faktor ist ${def.frac.ok}.`, `${def.frac.lead}\\frac{${def.frac.value[0]}}{${def.frac.value[1]}}${def.frac.trail}`),
    W("Bedeutung", "Der Bruch ergibt sich aus der Rechnung im Beweis.", `\\frac{${def.frac.value[0]}}{${def.frac.value[1]}}`),
  ]);
  return { intro: [], steps: [s1, s2], context: `beweis3-${kind}` };
}
reg("vek-beweis-figur", bfLv1, bfLv2, bfLv3);
