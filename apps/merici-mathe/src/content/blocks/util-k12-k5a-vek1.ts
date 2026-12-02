// Jahrgang 12/13 · Kapitel 5.2 (Teil 1, Datei k12-k5a): vek-bildpunkt, vek-aus-punkten, vek-betrag, vek-parallelogramm.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.2. Einheiten in jeder Lösungswegzeile (Sachaufgaben), Formeln als Formel-Baustein.

import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { cleanTidy, unkeyed, Wfig } from "./util-k12-k5s";
import { clearView, freePlaces, minLabelClear } from "./util-k12-k5r3d";
import {
  CTX5, ptLines, QUADS, TRIPLES2, W, abLine, addV, blk, byLevel, choiceOf, coin, crossV, diffTex, eqV, fm, intNorm, isCollinear, isZeroV, mt, mulV, mx, n2V, negV, permSign,
  pick, pm, ptInput, quadVec, randInt, randPt, randV, retry, shuffle, space, step, subTxt, subV, sumTex, tn, tp, texAB, texCol, texPt, texVec, unitTex, vecInput, type Ctx5, type V3, type Wrong, midV,
  
} from "./util-k12-k5";

export const vek1Blocks: BlockDef[] = [];
const gen = (g: (rng: Rng) => Draft | null) => (_l: number, rng: Rng) => retry(() => g(rng));
const reg = (id: string, g1: (r: Rng) => Draft | null, g2: (r: Rng) => Draft | null, g3: (r: Rng) => Draft | null) => vek1Blocks.push(blk(id, byLevel(gen(g1), gen(g2), gen(g3))));
const colTxt = (v: readonly number[], unit?: string) => `(${v.map(fm).join(" | ")})ᵀ${unit ? " " + unit : ""}`;
const ptTxt = (name: string, p: readonly number[], unit?: string) => `${name}(${p.map((x) => fm(x) + (unit ? " " + unit : "")).join(" | ")})`;

/** gegebene Punkte als eine Formelzeile */
const givenPts = (items: [string, readonly number[]][], unit?: string): Content => ptLines(items, unit)[0];
/** unabhängige gleichartige Schritte zu EINEM Schritt: Eingabezeilen untereinander, Lösungswege nacheinander */
const joinSteps = (instruction: string, hint: string, explanation: string, ...ss: ReturnType<typeof step>[]) =>
  step(instruction, ss.flatMap((x) => x.content), hint, explanation, ss.flatMap((x) => x.worked ?? []));
const givenVec = (name: string, v: readonly number[], unit?: string): string => `${name}=${texVec(v, { unit })}`;

/** Sachkontext: Punkte im Bereich und Schrittvektoren im Raster des Kontexts (alle Punkte im erlaubten Bereich) */
function ctxPath(rng: Rng, c: Ctx5, vecs: V3[]): V3[] | null {
  const ranges = [c.x1, c.x2, c.x3];
  const start: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const [lo, hi] = ranges[i];
    // alle Zwischenpunkte im Bereich
    const cum = [0]; vecs.forEach((v) => cum.push(cum[cum.length - 1] + v[i]));
    const cand: number[] = [];
    for (let s = Math.ceil(lo / c.step) * c.step; s <= hi; s += c.step) if (cum.every((x) => s + x >= lo && s + x <= hi)) cand.push(s);
    if (!cand.length) return null;
    start[i] = pick(rng, cand);
  }
  const pts = [start];
  vecs.forEach((v) => pts.push(addV(pts[pts.length - 1], v)));
  return pts;
}
const ctxVec = (rng: Rng, c: Ctx5): V3 => [0, 1, 2].map(() => randInt(rng, -3, 3) * c.step) as V3;

/**
 * Sachskizze eines Weges im Raum (F179, F180): Stationen als Punkte mit Lot auf den Boden (x₃ = 0, gestrichelt), Wege als
 * Pfeile; Koordinaten in Rasterschritten des Kontexts (1 Einheit = c.step), ohne Zahlen an den Achsen, drehbar.
 * h = Höhenangabe neben dem Punktnamen, z. B. „A (300 m)“ (nur bei gegebenen Punkten – sonst würde die Skizze die Antwort zeigen).
 */
function routeFig(c: Ctx5, pts: { at: V3; label: string; h?: boolean; hot?: boolean }[], arrows: [number, number, string][]): Coord3Content | null {
  // Einheit der Skizze: ein Vielfaches des Rasters, sodass die größte Koordinate höchstens 7 Einheiten lang ist
  const big = Math.max(...pts.flatMap((p) => p.at.map(Math.abs)));
  const unit = c.step * Math.max(1, Math.ceil(big / c.step / 7));
  const sc = (p: readonly number[]): V3 => p.map((x) => x / unit) as V3;
  const build = (lots: boolean, withH: boolean) => space({
    numbers: false, rotatable: true,
    // Höhe am Punkt selbst (Name und Höhe zusammen): so ist eindeutig, zu welchem Lot sie gehört
    points: pts.map((p) => ({ at: sc(p.at), label: withH && p.h && p.at[2] !== 0 ? `${p.label} (${fm(p.at[2])} ${c.unit})` : p.label, ...(p.hot ? { color: "coral" as const } : {}) })),
    segments: [
      ...(lots ? pts.filter((p) => p.at[2] !== 0).map((p) => ({ from: sc([p.at[0], p.at[1], 0]), to: sc(p.at), dashed: true, color: "muted" as const })) : []),
      ...arrows.map(([a, b, label]) => ({ from: sc(pts[a].at), to: sc(pts[b].at), arrow: true, ...(label ? { label } : {}), color: "blue" as const })),
    ],
  });
  // Runde 3: Ansicht, in der kein Name auf einem fremden Lot und kein Pfeilname auf einer Achse liegt
  // Runde 5: Pfeilnamen nah am eigenen Pfeil und frei von Achsen, auch im schmalen Bild (sonst z. B. v₁ über der x₂-Achse)
  const f = freePlaces(clearView(cleanTidy(build(true, true)) ?? cleanTidy(build(true, false)) ?? cleanTidy(build(false, false))));
  // Runde 3: Lange Namen mit Höhe („B (100 m)“) finden in engen Bildern oft keinen freien Platz (fremdes Lot, Pfeil, Achse).
  // Dann tragen nur die gegebenen Punkte die Höhe; die gesuchten (hot, im Lösungsweg) heißen nur B, C – ihre Höhe steht im Text.
  if (f && pts.some((p) => p.hot && p.h) && minLabelClear(f) < 2) {
    const g = routeFig(c, pts.map((p) => (p.hot ? { ...p, h: false } : p)), arrows);
    if (g) return g;
  }
  return f;
}

// ===========================================================================
// 1. vek-bildpunkt

const SHIFT_WRONGS = (A: V3, v: V3, nb = "B", na = "A"): Wrong[] => [
  { v: subV(A, v), message: "Der Vektor wird addiert, nicht subtrahiert: Der Pfeil zeigt von " + na + " nach " + nb + ".", next: "Addiere jede Komponente von A mit der passenden Komponente des Vektors.", why: "Der Bildpunkt entsteht durch Verschieben in Pfeilrichtung: Der Ortsvektor von " + na + " und der Vektor werden addiert.", short: "Richtig: Ortsvektor " + na + " plus den Vektor komponentenweise addieren.", tag: "Subtrahiert statt addiert" },
  { v, message: `Das ist nur der Vektor; der Punkt entsteht, wenn du ihn zu ${na} addierst.`, next: "Zum Ortsvektor von A kommt der Vektor dazu.", why: "Der Vektor allein ist kein Punkt: Der Ortsvektor des Ausgangspunkts gehört dazu.", short: "Richtig: Ortsvektor " + na + " plus den Vektor.", tag: "Ortsvektor fehlt" },
  { v: A, message: `Das ist der Ausgangspunkt ${na}. Der Vektor ist noch nicht angewendet.`, next: "Addiere jede Komponente von A mit der passenden Komponente des Vektors.", why: "Der Ausgangspunkt wurde nicht verschoben: Der Vektor muss noch addiert werden.", short: "Richtig: " + na + " plus den Vektor.", tag: "Nicht verschoben" },
];

const AX3 = ["x₁", "x₂", "x₃"];
/** Erster Rechenschritt mit Ergebnis, aber nur wenn alle genannten Zahlen schon in der Aufgabe sichtbar sind. */
function addRetry(base: V3, v: V3, res: V3): string {
  const shown = [...base, ...v];
  const k = [0, 1, 2].find((i) => res[i] >= 0 && base[i] >= 0 && v[i] >= 0 && shown.includes(res[i]));
  if (k !== undefined) return `In ${AX3[k]} rechnest du ${fm(base[k])} + (${fm(v[k])}) = ${fm(res[k])}. Die anderen Stellen genauso.`;
  return `Addiere Stelle für Stelle. Beginne in x₁ mit ${fm(base[0])} + (${fm(v[0])}).`;
}
function subRetry(from: V3, v: V3, res: V3): string {
  const shown = [...from, ...v];
  const k = [0, 1, 2].find((i) => res[i] >= 0 && from[i] >= 0 && v[i] >= 0 && shown.includes(res[i]));
  if (k !== undefined) return `In ${AX3[k]} rechnest du ${fm(from[k])} − (${fm(v[k])}) = ${fm(res[k])}. Die anderen Stellen genauso.`;
  return `Rechne in x₁ zuerst ${fm(from[0])} − (${fm(v[0])}). Die anderen Stellen genauso.`;
}
/** Quadratsumme: die ersten beiden Quadrate mit Summe, das dritte kommt danach dazu. */
function sqPartialRetry(v: V3): string {
  const ex = [0, 1, 2].find((i) => v[i] !== 0) ?? 0;
  const rest = [0, 1, 2].filter((i) => i !== ex);
  const part = v[rest[0]] ** 2 + v[rest[1]] ** 2;
  return `Addiere zuerst die Quadrate von ${fm(Math.abs(v[rest[0]]))} und ${fm(Math.abs(v[rest[1]]))}: ${fm(v[rest[0]] ** 2)} + ${fm(v[rest[1]] ** 2)} = ${fm(part)}. Das Quadrat von ${fm(Math.abs(v[ex]))} kommt dazu.`;
}

function bildLv1(rng: Rng): Draft | null {
  const A = randPt(rng, -5, 6);
  const v = randV(rng, -5, 5, { minZeros: 1, maxZeros: 1 });
  const B = addV(A, v);
  const kAdd = [0, 1, 2].find((i) => A[i] !== 0 && v[i] !== 0 && !B.includes(A[i]) && !B.includes(v[i]));
  const hintB = kAdd === undefined
    ? `Eine Koordinate von $\\vec{v}$ ist 0. Was bedeutet das für die passende Koordinate von $B$?`
    : `Addiere die ${["x₁", "x₂", "x₃"][kAdd]}-Koordinate von $A$ (${fm(A[kAdd])}) mit der ${["x₁", "x₂", "x₃"][kAdd]}-Zahl von $\\vec{v}$ (${fm(v[kAdd])}). Welche Zahl entsteht?`;
  const s = step("Bestimme den Bildpunkt B.", [ptInput(B, { name: "B", wrongs: SHIFT_WRONGS(A, v) })], hintB, ptTxt("B", B), [
    W("Verschieben", "Ein Punkt wird verschoben, indem man den Vektor zu seinem Ortsvektor addiert.", `\\vec{b}=\\vec{a}+\\vec{v}=${texVec(A)}+${texVec(v)}=${texCol([0, 1, 2].map((i) => sumTex(A[i], v[i])))}=${texVec(B)}`),
    W("Punkt angeben", "Die Zeilen sind die Koordinaten von B.", texPt("B", B)),
  ]);
  s.hintRetry = addRetry(A, v, B);
  return { intro: [{ t: "text", parts: ["Der Punkt A wird um den Vektor v verschoben."] }, mt(`${texPt("A", A)},\\quad ${givenVec("\\vec{v}", v)}`)], steps: [s], context: "bild1" };
}
function bildLv2(rng: Rng): Draft | null {
  const B = randPt(rng, -5, 6);
  const v = randV(rng, -5, 5);
  if (v.filter((x) => x < 0).length < 2 || v.some((x) => x === 0)) return null;
  const A = subV(B, v);
  const rightForm = "a⃗ = b⃗ − v⃗";
  const forms = [
    { text: rightForm },
    { text: "a⃗ = b⃗ + v⃗", message: "Das wäre der Bildpunkt von B. Gesucht ist der Punkt, der durch v auf B geschoben wird.", next: "Gehe die Verschiebung rückwärts." },
    { text: "a⃗ = v⃗ − b⃗", message: "Hier steht der Gegenvektor von B − v: Die Reihenfolge der Subtraktion ist falsch.", next: "Gehe von B aus um v zurück." },
  ];
  const s1 = step("Wie berechnet man A?", [choiceOf(rng, rightForm, forms.slice(1).map((o) => ({ ...o, short: o.message })))], `$${texPt("B", B)}$ und $\\vec{v}=${texVec(v)}$ sind bekannt. Welche Rechnung führt von B zurück zu A?`, rightForm, [W("Rückwärts", "Wenn v den Punkt A auf B schiebt, gilt B = A + v. Umgestellt:", "\\vec{a}=\\vec{b}-\\vec{v}")]);
  const wrongs: Wrong[] = [
    { v: addV(B, v), message: "Du hast B + v gerechnet; A liegt vor B, also in Gegenrichtung zum Vektor.", next: "Von B aus um v zurückgehen: subtrahieren." },
    { v: negV(v), message: "Das ist der Gegenvektor, kein Punkt.", next: "Subtrahiere den Vektor von B." },
  ];
  const s2 = step("Bestimme den Ausgangspunkt A.", [ptInput(A, { name: "A", wrongs })], `$${texPt("B", B)}$ entstand aus A durch $\\vec{v}=${texVec(v)}$. Welche der 3 Koordinaten drehst du für den Rückweg um?`, ptTxt("A", A), [
    W("Rückwärts rechnen", "Subtrahiere den Vektor von B.", `\\vec{a}=\\vec{b}-\\vec{v}=${texVec(B)}-${texVec(v)}=${texCol([0, 1, 2].map((i) => diffTex(B[i], v[i])))}=${texVec(A)}`),
  ]);
  s2.hintRetry = subRetry(B, v, A);
  return { intro: [{ t: "text", parts: ["Die Verschiebung um den Vektor v führt den Punkt A auf den Punkt B."] }, mt(`${texPt("B", B)},\\quad ${givenVec("\\vec{v}", v)}`)], steps: [s1, s2], context: "bild2" };
}
function bildLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    // Richtungsfalle: v zeigt von B nach A
    const B = randPt(rng, -5, 6);
    const v = randV(rng, -5, 5);
    if (v.some((x) => x === 0)) return null;
    const A = addV(B, v);
    const right = "a⃗ = b⃗ + v⃗";
    const forms = [
      { text: right },
      { text: "a⃗ = b⃗ − v⃗", message: "Der Vektor zeigt von B nach A: Du gehst von B aus in Pfeilrichtung, also plus.", next: "Wo beginnt der Pfeil, wo endet er?" },
      { text: "b⃗ = a⃗ + v⃗", message: "Der Vektor zeigt von B nach A, nicht von A nach B.", next: "Der Fuß des Pfeils ist B." },
    ];
    const s1 = step("Wie berechnet man A?", [choiceOf(rng, right, forms.slice(1).map((o) => ({ ...o, short: o.message })))], `$\\vec{v}=${texVec(v)}$ zeigt von $${texPt("B", B)}$ nach A. Welche Rechnung führt von B zu A?`, right, [W("Pfeilrichtung", "Spitze = Fuß + Vektor; der Fuß ist B, die Spitze A.", "\\vec{a}=\\vec{b}+\\vec{v}")]);
    const s2 = step("Bestimme den Punkt A.", [ptInput(A, { name: "A", wrongs: [{ v: subV(B, v), message: "Der Vektor zeigt von B nach A: Du gehst von B aus in Pfeilrichtung, also plus.", next: "Addiere den Vektor zu B." }, { v, message: "Das ist nur der Vektor; der Punkt entsteht, wenn du ihn zu B addierst." }] })], `Von B(${B.map(fm).join(" | ")}) aus zeigt v=${colTxt(v)} in Richtung A. Was rechnest du mit B und v?`, ptTxt("A", A), [
      W("Von B nach A", "Addiere den Vektor zum Ortsvektor von B.", `\\vec{a}=\\vec{b}+\\vec{v}=${texVec(B)}+${texVec(v)}=${texCol([0, 1, 2].map((i) => sumTex(B[i], v[i])))}=${texVec(A)}`),
    ]);
    s2.hintRetry = addRetry(B, v, A);
    return { intro: [{ t: "text", parts: ["Der Vektor v zeigt von B nach A."] }, mt(`${texPt("B", B)},\\quad ${givenVec("\\vec{v}", v)}`)], steps: [s1, s2], context: "bild3-falle" };
  }
  // Kette im Sachkontext
  const c = pick(rng, CTX5);
  const v1 = ctxVec(rng, c), v2 = ctxVec(rng, c);
  if (isZeroV(v1) || isZeroV(v2)) return null;
  const pts = ctxPath(rng, c, [v1, v2]);
  if (!pts) return null;
  const [A, B, C] = pts;
  if (c.id === "rutsche" && (B[2] > A[2] || C[2] > B[2])) return null;
  if (new Set(A).size < 2 || new Set(v1).size < 2 || new Set(v2).size < 2) return null;
  const u = c.unit;
  const s1 = step("Bestimme die Position B nach der ersten Fahrt.", [ptInput(B, { name: "B", unit: u, wrongs: SHIFT_WRONGS(A, v1) })], `$${texPt("A", A)}$ und $\\vec{v}_{1}=${texVec(v1)}$ sind bekannt. Welche der 3 Koordinaten addierst du?`, ptTxt("B", B, u), [
    W("Erste Verschiebung", "Position nach der ersten Fahrt: Ortsvektor von A plus erster Vektor.", `\\vec{b}=\\vec{a}+\\vec{v}_{1}=${texVec(A, { unit: u })}+${texVec(v1, { unit: u })}=${texCol([0, 1, 2].map((i) => sumTex(A[i], v1[i])))}${unitTex(u)}=${texVec(B, { unit: u })}`),
  ]);
  s1.hintRetry = addRetry(A, v1, B);
  const s2 = step("Bestimme die Position C nach der zweiten Fahrt.", [ptInput(C, { name: "C", unit: u, wrongs: [{ v: addV(A, v2), message: "Du hast die zweite Verschiebung auf A statt auf B angewendet.", next: "Der zweite Weg beginnt in B." }, ...SHIFT_WRONGS(B, v2, "C", "B").slice(0, 1)] })], `Startet die zweite Fahrt in A oder in B? Woran erkennst du das an den beiden Vektoren $\\vec{v}_{1}$ und $\\vec{v}_{2}$?`, ptTxt("C", C, u), [
    W("Zweite Verschiebung", "Die zweite Fahrt beginnt in B.", `\\vec{c}=\\vec{b}+\\vec{v}_{2}=${texVec(B, { unit: u })}+${texVec(v2, { unit: u })}=${texCol([0, 1, 2].map((i) => sumTex(B[i], v2[i])))}${unitTex(u)}=${texVec(C, { unit: u })}`),
  ]);
  s2.hintRetry = `Gehe von B aus noch einmal um v₂: In x₁ rechnest du ${fm(B[0])} + (${fm(v2[0])}). Die anderen Stellen genauso.`;
  // Skizze in der Aufgabe: Stationen und Pfeile, Höhe nur bei A (B und C werden gesucht); im Lösungsweg alle Höhen
  const figT = routeFig(c, [{ at: A, label: "A", h: true }, { at: B, label: "B" }, { at: C, label: "C" }], [[0, 1, "$\\vec{v}_{1}$"], [1, 2, "$\\vec{v}_{2}$"]]);
  const figS = routeFig(c, [{ at: A, label: "A", h: true }, { at: B, label: "B", h: true, hot: true }, { at: C, label: "C", h: true, hot: true }], [[0, 1, "$\\vec{v}_{1}$"], [1, 2, "$\\vec{v}_{2}$"]]);
  if (figS) s2.worked = [...(s2.worked ?? []), Wfig("Skizze", `Die Fahrt als Pfeilkette: v₁ führt von A nach B, v₂ von B nach C. Gestrichelt: das Lot von jeder Station auf den Boden (x₃ = 0).`, figS)];
  const intro: Content[] = [{ t: "text", parts: [`${c.a} startet in A, ${c.move} um den Vektor v₁ nach B und dann um den Vektor v₂ nach C. ${c.axes}`] }, ...ptLines([["A", A]], u), mt(givenVec("\\vec{v}_{1}", v1, u)), mt(givenVec("\\vec{v}_{2}", v2, u)), ...(figT ? [unkeyed(figT)] : [])];
  return { intro, steps: [s1, s2], context: `bild3-${c.id}` };
}
reg("vek-bildpunkt", bildLv1, bildLv2, bildLv3);

// ===========================================================================
// 2. vek-aus-punkten

const ABW = (A: readonly number[], B: readonly number[], na: string, nb: string): Wrong[] => [
  { v: subV(A, B), message: `Du hast ${subTxt(na)} − ${subTxt(nb)} gerechnet; die Spitze (${subTxt(nb)}) steht vorn.`, next: `Spitze minus Fuß: Der Pfeil beginnt in ${subTxt(na)} und endet in ${subTxt(nb)}.`, why: `Der Verbindungsvektor zeigt von ${subTxt(na)} nach ${subTxt(nb)}: Gerechnet wurde die Gegenrichtung.`, short: `Richtig: ${subTxt(nb)} − ${subTxt(na)} (Spitze minus Fuß).`, tag: "Gegenrichtung" },
  { v: addV(A, B), message: "Das ist die Summe der Punkte; für den Verbindungsvektor wird subtrahiert.", next: "Spitze minus Fuß.", why: "Die Ortsvektoren wurden addiert; ein Verbindungsvektor entsteht durch Subtrahieren.", short: "Richtig: Spitze minus Fuß, also Koordinaten von " + subTxt(nb) + " minus " + subTxt(na) + ".", tag: "Addiert statt subtrahiert" },
];

function ausLv1(rng: Rng): Draft | null {
  const A = randPt(rng, 0, 5);
  const D = randV(rng, 0, 5);
  if (isZeroV(D)) return null;
  const B = addV(A, D);
  const steps = [];
  if (coin(rng)) steps.push(step("Gib den Ortsvektor von A an.", [vecInput(A, { lead: "\\vec{a}=" })], `Der Ortsvektor zeigt vom Ursprung O(0 | 0 | 0) zum Punkt A. Wie weit ist der Weg in x₁-, x₂- und x₃-Richtung?`, colTxt(A), [W("Ortsvektor", "Die Koordinaten des Punktes stehen untereinander.", `${texPt("A", A)}\\ \\Rightarrow\\ \\vec{a}=${texVec(A)}`)]));
  const sAB = step("Bestimme den Verbindungsvektor von A nach B.", [vecInput(D, { lead: `${texAB("A", "B")}=`, wrongs: ABW(A, B, "A", "B") })], `Der Pfeil geht von A(${A.map(fm).join(" | ")}) nach B(${B.map(fm).join(" | ")}). Welche Koordinaten ziehst du ab?`, `$\\overrightarrow{AB}=${colTxt(D)}$`, [W("Spitze minus Fuß", "Der Pfeil beginnt in A und endet in B.", abLine("A", "B", A, B))]);
  sAB.hintRetry = subRetry(B, A, D);
  steps.push(sAB);
  return { intro: [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)], steps, context: "aus1" };
}
function ausLv2(rng: Rng): Draft | null {
  const A = randPt(rng, -6, 6), B = randPt(rng, -6, 6);
  const D = subV(B, A);
  if (A.every((x) => x >= 0) || D.some((x) => x === 0) || !(D.some((x) => x > 0) && D.some((x) => x < 0))) return null;
  const s1 = step("Bestimme den Verbindungsvektor von A nach B.", [vecInput(D, { lead: `${texAB("A", "B")}=`, wrongs: [{ v: addV(B, A), message: "Prüfe die Vorzeichen: Minus minus ist plus – a − (−b) = a + b.", next: "Subtrahierst du eine negative Zahl, wird daraus eine Addition." }, ...ABW(A, B, "A", "B").slice(0, 1)] })], `Von $${texPt("A", A)}$ nach $${texPt("B", B)}$. Welche der 3 Differenzen ergibt die erste Komponente?`, `$\\overrightarrow{AB}=${colTxt(D)}$`, [W("Spitze minus Fuß", "Der Pfeil beginnt in A und endet in B; Klammern um negative Zahlen.", abLine("A", "B", A, B))]);
  s1.hintRetry = subRetry(B, A, D);
  const s2 = step("Bestimme den Verbindungsvektor von B nach A.", [vecInput(negV(D), { lead: `${texAB("B", "A")}=`, wrongs: [{ v: D, message: "Das ist AB⃗. BA⃗ zeigt in die Gegenrichtung.", next: "Jede Komponente wechselt das Vorzeichen." }] })], `Der Pfeil geht von $${texPt("B", B)}$ nach $${texPt("A", A)}$. Welches Vorzeichen hat jede Komponente von $\\overrightarrow{BA}$ im Vergleich zu $\\overrightarrow{AB}$?`, `$\\overrightarrow{BA}=${colTxt(negV(D))}$`, [W("Gegenvektor", "Der Pfeil beginnt jetzt in B und endet in A.", abLine("B", "A", B, A)), W("Probe", "BA ist der Gegenvektor von AB.", `${texAB("B", "A")}=-${texAB("A", "B")}=-${texVec(D)}=${texVec(negV(D))}`)]);
  s2.hintRetry = subRetry(A, B, negV(D));
  return { intro: [mt(`${texPt("A", A)},\\quad ${texPt("B", B)}`)], steps: [s1, s2], context: "aus2" };
}
function ausLv3(rng: Rng): Draft | null {
  const c = pick(rng, CTX5.filter((x) => x.id !== "laser"));
  const pts = ctxPath(rng, c, [ctxVec(rng, c), ctxVec(rng, c)]);
  if (!pts) return null;
  const [P1, P2, P3] = pts;
  if (c.id === "rutsche" && (P2[2] > P1[2] || P3[2] > P2[2])) return null;
  if (new Set([P1[2], P2[2], P3[2]]).size < 2) return null;
  if (new Set(P1).size < 2 || new Set(P2).size < 2 || new Set(P3).size < 2) return null;
  if (P1.join() === P2.join() || P2.join() === P3.join() || P1.join() === P3.join()) return null;
  const u = c.unit;
  const N1 = "W_{1}", N2 = "W_{2}", N3 = "W_{3}";
  const nm = (x: string) => subTxt(x);
  const mkStep = (instr: string, a: string, b: string, A: V3, B: V3, hint: string, extraWrongs: Wrong[] = []) => step(instr, [vecInput(subV(B, A), { lead: `${texAB(a, b)}=`, trail: unitTex(u), wrongs: [...extraWrongs, ...ABW(A, B, a, b)] })], hint, `$\\overrightarrow{${a}${b}}=${colTxt(subV(B, A), u)}$`, [W("Spitze minus Fuß", `Der Weg beginnt in ${nm(a)} und endet in ${nm(b)}.`, abLine(a, b, A, B, u))]);
  const s1 = mkStep(`Bestimme den Weg von ${nm(N1)} nach ${nm(N2)}.`, N1, N2, P1, P2, `Der Weg beginnt in ${nm(N1)}(${P1.map(fm).join(" | ")}) und endet in ${nm(N2)}(${P2.map(fm).join(" | ")}). Welche Koordinaten ziehst du ab?`);
  const s2 = mkStep(`Bestimme den Weg von ${nm(N1)} nach ${nm(N3)}.`, N1, N3, P1, P3, `Der Weg beginnt in ${nm(N1)}(${P1.map(fm).join(" | ")}) und endet in ${nm(N3)}(${P3.map(fm).join(" | ")}). Welche Koordinaten ziehst du ab?`);
  const s12 = joinSteps(`Bestimme die Wege von ${nm(N1)} nach ${nm(N2)} und von ${nm(N1)} nach ${nm(N3)}.`, `Beide Wege starten in ${nm(N1)}. Wie kommst du mit den Zielen ${nm(N2)} und ${nm(N3)} auf die Vektoren?`, `$\\overrightarrow{${N1}${N2}}=${colTxt(subV(P2, P1), u)}$, $\\overrightarrow{${N1}${N3}}=${colTxt(subV(P3, P1), u)}$`, s1, s2);
  s12.hintRetry = `Beginne mit dem Weg nach ${nm(N2)} in x₁: ${fm(P2[0])} − (${fm(P1[0])}). Den Weg nach ${nm(N3)} genauso.`;
  const s3 = mkStep(`Bestimme den Rückweg von ${nm(N3)} nach ${nm(N1)}.`, N3, N1, P3, P1, `Der Rückweg führt von ${nm(N3)}(${P3.map(fm).join(" | ")}) nach ${nm(N1)}(${P1.map(fm).join(" | ")}). Wie hängt er mit dem Hinweg zusammen?`, [{ v: subV(P3, P1), message: `Das ist der Hinweg ${nm(N1)}${nm(N3)}; der Rückweg zeigt in die Gegenrichtung.`, next: `Der Rückweg beginnt in ${nm(N3)}.`, why: `Gefragt ist der Weg von ${nm(N3)} nach ${nm(N1)}: Er zeigt genau entgegen dem Hinweg.`, short: `Richtig: Gegenvektor des Hinwegs (alle Vorzeichen wechseln).`, tag: "Hinweg statt Rückweg" }]);
  // Skizze: alle drei Haltepunkte sind gegeben (mit Höhen), die Route als Pfeile W₁ → W₂ → W₃
  const fig = routeFig(c, [{ at: P1, label: "W₁", h: true }, { at: P2, label: "W₂", h: true }, { at: P3, label: "W₃", h: true }], [[0, 1, ""], [1, 2, ""]]);
  const intro: Content[] = [{ t: "text", parts: [`${c.a} ${c.move} über die ${c.pointWord}e W₁, W₂ und W₃. ${c.axes}`] }, ...ptLines([[N1, P1], [N2, P2], [N3, P3]], u), ...(fig ? [unkeyed(fig)] : [])];
  return { intro, steps: [s12, s3], context: `aus3-${c.id}` };
}
reg("vek-aus-punkten", ausLv1, ausLv2, ausLv3);

// ===========================================================================
// 3. vek-betrag

const sq = (x: number) => `${tp(x)}^{2}`;
function betragSteps1(v: V3, dd: number, opts: { wrongSum?: boolean } = {}) {
  void opts;
  const n = n2V(v);
  const absSum = v.reduce((s, x) => s + Math.abs(x), 0);
  const s1 = step("Berechne die Summe der Quadrate der Komponenten.", [mx().t("\\left|\\vec{v}\\right|^{2}=").num(n, [pm(absSum, "Das ist die Summe der Komponenten, nicht der Quadrate.", "Jede Komponente wird quadriert.", "Quadriere jede Komponente und addiere.", 0, undefined, "betrag.nicht-quadriert"), ...[0, 1, 2].map((k) => pm(n - v[k] ** 2, "Eine Komponente fehlt: Alle drei gehören in die Quadratsumme.", "Der Betrag im Raum braucht alle drei Komponenten.", "Quadriere alle drei Komponenten.", 0, undefined, "betrag.fehlend"))], { width: 4 }).done()], `v=${colTxt(v)}. Welche Quadrate der drei Komponenten addierst du?`, String(n), [W("Quadratsumme", "Jede Komponente quadrieren und addieren.", `\\left|\\vec{v}\\right|^{2}=${v.map(sq).join("+")}=${v.map((x) => tn(x * x)).join("+")}=${tn(n)}`)]);
  s1.hintRetry = sqPartialRetry(v);
  const s2 = step("Berechne den Betrag des Vektors.", [mx().t(`\\left|\\vec{v}\\right|=\\sqrt{${tn(n)}}=`).num(dd, [pm(n, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Der Betrag ist die Wurzel aus der Quadratsumme.", "Welche Zahl mit sich selbst multipliziert ergibt die Quadratsumme?", 0, undefined, "betrag.wurzel")], { width: 3 }).done()], `Die Quadratsumme der 3 Komponenten steht unter der Wurzel. Welche Zahl ist das?`, String(dd), [W("Wurzel ziehen", "Der Betrag ist die Wurzel aus der Quadratsumme.", `\\left|\\vec{v}\\right|=\\sqrt{${tn(n)}}=${tn(dd)}`)]);
  return [s1, s2];
}
function betragLv1(rng: Rng): Draft | null {
  let v: V3;
  if (coin(rng)) { const t = pick(rng, TRIPLES2); v = permSign(rng, [t[0], t[1], 0]); }
  else v = quadVec(rng, { dMax: 15, noZero: true });
  if (v.join() === "0,0,0") return null;
  const dd = intNorm(v)!;
  return { intro: [mt(givenVec("\\vec{v}", v))], steps: betragSteps1(v, dd), context: "betrag1" };
}
function betragLv2(rng: Rng): Draft | null {
  const v = randV(rng, -5, 5);
  const n = n2V(v);
  if (isSq(n) || n < 3 || v.some((x) => x === 0) || n > 60) return null;
  const d = Math.sqrt(n);
  const dr = Math.round(d * 10) / 10;
  if (Math.abs(d * 10 - Math.floor(d * 10) - 0.5) < 0.04) return null;
  const s1 = step("Berechne die Summe der Quadrate der Komponenten.", [mx().t("\\left|\\vec{v}\\right|^{2}=").num(n, [pm(v.reduce((s, x) => s + Math.abs(x), 0), "Das ist die Summe der Komponenten, nicht der Quadrate.", "Jede Komponente wird quadriert.", "Quadriere jede Komponente und addiere.", 0, undefined, "betrag.nicht-quadriert"), ...[0, 1, 2].map((k) => pm(n - v[k] ** 2, "Eine Komponente fehlt: Alle drei gehören in die Quadratsumme.", "Der Betrag im Raum braucht alle drei Komponenten.", "Quadriere alle drei Komponenten.", 0, undefined, "betrag.fehlend"))], { width: 3 }).done()], `v=${colTxt(v)}. Welche Quadrate der drei Komponenten addierst du?`, String(n), [W("Quadratsumme", "Ein negatives Zahlenquadrat ist positiv.", `\\left|\\vec{v}\\right|^{2}=${v.map(sq).join("+")}=${v.map((x) => tn(x * x)).join("+")}=${tn(n)}`)]);
  s1.hintRetry = sqPartialRetry(v);
  const s2 = step("Berechne den Betrag des Vektors. Runde auf Zehntel.", [mx().t(`\\left|\\vec{v}\\right|=\\sqrt{${tn(n)}}\\approx`).num(d, [pm(n, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Der Betrag ist die Wurzel aus der Quadratsumme.", "Wurzeltaste am Taschenrechner.", 0, undefined, "betrag.wurzel")], { round: 1, width: 4 }).done()], `Unter der Wurzel steht ${fm(n)}. Ziehe die Wurzel und runde auf Zehntel: Welche Ziffer folgt dem Komma?`, String(dr), [W("Wurzel ziehen", "Taschenrechner, auf Zehntel gerundet.", `\\left|\\vec{v}\\right|=\\sqrt{${tn(n)}}\\approx ${tn(dr)}`)]);
  const right = "Der Betrag von −v ist so groß wie der Betrag von v.";
  const s3 = step("Wie groß ist der Betrag des Gegenvektors −v?", [choiceOf(rng, right, [
    { text: "Der Betrag von −v ist das Negative des Betrags von v.", message: "Ein Betrag ist eine Länge und nie negativ.", next: "Der Gegenvektor ist gleich lang, zeigt aber in die andere Richtung.", short: "Ein Betrag ist nie negativ." },
    { text: "Der Betrag von −v ist 0.", message: "Nur der Nullvektor hat den Betrag 0. Der Gegenvektor ist gleich lang wie v.", next: "Quadriere die Komponenten des Gegenvektors: Was ändert sich?", short: "Nur der Nullvektor hat Betrag 0." },
  ])], `v=${colTxt(v)} und −v haben dieselben Quadrate. Was folgt daraus für ihre Beträge?`, right, [W("Gegenvektor", "Alle Komponenten wechseln das Vorzeichen, die Quadrate bleiben gleich.", `\\left|-\\vec{v}\\right|=\\sqrt{${v.map((x) => sq(-x)).join("+")}}=\\sqrt{${tn(n)}}=\\left|\\vec{v}\\right|`)]);
  return { intro: [mt(givenVec("\\vec{v}", v))], steps: [s1, s2, s3], context: "betrag2" };
}
const isSq = (n: number) => Number.isInteger(n) && Math.round(Math.sqrt(n)) ** 2 === n;
function betragLv3(rng: Rng): Draft | null {
  const kind = pick(rng, ["fehlt", "fehlt", "einheit"] as const);
  if (kind === "fehlt") {
    const q = pick(rng, QUADS.filter((x) => x.d >= 9 && x.d <= 21 && x.a > 0));
    const comps = shuffle(rng, [q.a, q.b, q.c]);
    const miss = comps[2];
    const k = randInt(rng, 0, 2);
    const given = comps.slice(0, 2).map((x) => (coin(rng) ? x : -x));
    const vs: (number | null)[] = [null, null, null];
    let gi = 0;
    for (let i = 0; i < 3; i++) if (i !== k) vs[i] = given[gi++];
    const lead = `\\vec{v}=${texCol(vs.map((x) => (x === null ? "c" : tn(x))))},\\quad \\left|\\vec{v}\\right|=${tn(q.d)}`;
    const parts: number[] = given.map((x) => x * x);
    let gj = 0;
    const g = mx();
    for (let i = 0; i < 3; i++) {
      if (i) g.t("+");
      if (i === k) g.t("c^{2}");
      else { g.num(parts[gj], [pm(given[gj], "Du hast die Komponente nicht quadriert.", "Im Betrag steht jede Komponente im Quadrat.", "Quadriere die Komponente.", 0, undefined, "betrag.nicht-quadriert")], { width: 3 }); gj++; }
    }
    g.t("=").num(q.d * q.d, [pm(q.d, "Auch der Betrag steht in der Gleichung im Quadrat.", "Beide Seiten der Betragsgleichung werden quadriert.", "Quadriere die Zahl auf der rechten Seite.", 0, undefined, "betrag.rechte-seite")], { width: 3 });
    const s1 = step("Stelle die Gleichung für den Betrag ohne Wurzel auf: Trage die Quadrate ein.", [g.done()], `Die Gleichung enthält |v|=${q.d}. Welche Zahl schreibst du auf die rechte Seite, wenn du die Wurzel auflöst?`, `${given.map((x) => x * x).join(" + ")} + c² = ${q.d * q.d}`, [
      W("Betragsgleichung", "Betrag gleich d heißt: Quadratsumme gleich d².", `\\sqrt{${vs.map((x) => (x === null ? "c^{2}" : sq(x))).join("+")}}=${tn(q.d)}\\ \\Rightarrow\\ ${vs.map((x) => (x === null ? "c^{2}" : sq(x))).join("+")}=${tn(q.d * q.d)}`),
    ]);
    const s2 = step("Bestimme alle Werte von c.", [{ t: "solset", answer: [miss, -miss] }], `Die 3 Quadrate der bekannten Komponenten stehen schon da. Welche Zahl ergibt sich für c²?`, `c = ${miss} oder c = ${-miss}`, [
      W("Nach c² auflösen", "Quadrate abziehen.", `c^{2}=${tn(q.d * q.d)}-${tn(parts[0])}-${tn(parts[1])}=${tn(miss * miss)}`),
      W("Wurzel ziehen", "Die Gleichung c² = a hat zwei Lösungen.", `c=\\pm\\sqrt{${tn(miss * miss)}}=\\pm ${tn(miss)}`),
    ]);
    s2.hintRetry = `Die Quadratsumme ist ${fm(q.d * q.d)}. Ziehe die Quadrate der bekannten Komponenten ab.`;
    return { intro: [mt(lead), { t: "text", parts: ["Die Komponente c ist unbekannt."] }], steps: [s1, s2], context: "betrag3-fehlt" };
  }
  // Einheitsvektor
  const dec = coin(rng);
  let w: V3, d: number;
  if (dec) { const t = pick(rng, [[3, 4, 5], [6, 8, 10], [15, 20, 25], [7, 24, 25]]); w = permSign(rng, [t[0], t[1], 0]); d = t[2]; }
  else { w = quadVec(rng, { dMax: 15, noZero: true }); d = intNorm(w)!; }
  const sA = step("Berechne den Betrag des Vektors.", [mx().t("\\left|\\vec{w}\\right|=").num(d, [pm(n2V(w), "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Der Betrag ist die Wurzel aus der Quadratsumme.", "Wurzel ziehen.", 0, undefined, "betrag.wurzel")], { width: 3 }).done()], `w=${colTxt(w)}. Welche Quadratsumme ergibt sich aus den drei Komponenten?`, String(d), [W("Betrag", "Wurzel aus der Quadratsumme.", `\\left|\\vec{w}\\right|=\\sqrt{${w.map(sq).join("+")}}=\\sqrt{${tn(n2V(w))}}=${tn(d)}`)]);
  let sB;
  if (dec) {
    const e = mulV(w, 1 / d);
    sB = step("Bestimme den Einheitsvektor in Richtung w (Betrag 1).", [vecInput(e, { lead: "\\vec{e}=", wrongs: [{ v: w, message: "Das ist w selbst und hat den Betrag " + fm(d) + ". Teile jede Komponente durch den Betrag.", next: "Der Einheitsvektor entsteht, wenn jede Komponente durch |w| geteilt wird." }] })], `Teile jede Komponente von w=${colTxt(w)} durch den eben berechneten Betrag. Welcher Vektor entsteht?`, colTxt(e), [W("Durch den Betrag teilen", "Der Vektor wird mit dem Kehrwert des Betrags multipliziert.", `\\vec{e}=\\frac{1}{\\left|\\vec{w}\\right|}\\cdot\\vec{w}=\\frac{1}{${tn(d)}}\\cdot ${texVec(w)}=${texVec(e)}`)]);
    sB.hintRetry = `Teile zuerst die x₁-Komponente ${fm(w[0])} durch ${fm(d)}. Die anderen beiden Stellen genauso.`;
  } else {
    const f = mx().t("r=").t("\\frac{").num(1, [], { width: 3 }).t("}{").num(d, [], { width: 3 }).t("}");
    const fm1 = f.done();
    fm1.groups = [{ kind: "frac", num: 0, den: 1, value: [1, d], reduce: "remark" }];
    sB = step("Mit welchem positiven Faktor r hat r · w den Betrag 1?", [fm1], `Der Betrag aus dem Schritt davor ist der Nenner für alle 3 Komponenten. Welche Zahl steht im Zähler?`, `$r=\\frac{1}{${d}}$`, [W("Faktor", "r · |w| = 1 nach r auflösen.", `r\\cdot\\left|\\vec{w}\\right|=1\\ \\Rightarrow\\ r=\\frac{1}{${tn(d)}}`)]);
  }
  return { intro: [mt(givenVec("\\vec{w}", w))], steps: [sA, sB], context: dec ? "betrag3-einheit-dez" : "betrag3-einheit-bruch" };
}
reg("vek-betrag", betragLv1, betragLv2, betragLv3);

// ===========================================================================
// 4. vek-parallelogramm

const PA_WRONG = (X: readonly number[], Y: readonly number[], nx: string, ny: string): Wrong[] => ABW(X, Y, nx, ny);
function paraBase(rng: Rng, lo = -4, hi = 5): { A: V3; B: V3; C: V3; D: V3; u: V3; w: V3 } | null {
  const A = randPt(rng, -3, 4);
  const u = randV(rng, lo, hi), w = randV(rng, lo, hi);
  if (isZeroV(u) || isZeroV(w) || isZeroV(crossV(u, w)) || isCollinear(u, w)) return null;
  return { A, B: addV(A, u), D: addV(A, w), C: addV(A, addV(u, w)), u, w };
}
/** zwei unabhängig aus Punkten berechnete Vektoren in EINER Formelzeile (bricht auf Handy-Breite um) */
const twoVecs = (n1: string[], v1: readonly number[], w1: readonly Wrong[], n2: string[], v2: readonly number[], w2: readonly Wrong[]): Content =>
  mx().t(`${texAB(n1[0], n1[1])}=`).col(v1, { wrongs: w1 }).t(`\\qquad ${texAB(n2[0], n2[1])}=`).col(v2, { wrongs: w2 }).done();
function paraLv1(rng: Rng): Draft | null {
  const b = paraBase(rng);
  if (!b) return null;
  const isPar = rng() < 0.6;
  let { A, B, C, D } = b;
  if (!isPar) { const k = randInt(rng, 0, 2); const dd = [...D] as V3; dd[k] = dd[k] + (coin(rng) ? 1 : -1) * randInt(rng, 1, 2); D = dd; }
  const AB = subV(B, A), DC = subV(C, D);
  if (!isPar && eqV(AB, DC)) return null;
  const s12 = step("Bestimme die Vektoren AB und DC.", [twoVecs(["A", "B"], AB, PA_WRONG(A, B, "A", "B"), ["D", "C"], DC, PA_WRONG(D, C, "D", "C"))], `Von $${texPt("A", A)}$ zu $${texPt("B", B)}$. Welche der 3 Koordinaten ziehst du für AB und DC ab?`, `AB = ${colTxt(AB)}, DC = ${colTxt(DC)}`, [W("AB", "Spitze minus Fuß.", abLine("A", "B", A, B)), W("DC", "Der Pfeil beginnt in D und endet in C.", abLine("D", "C", D, C))]);
  s12.hintRetry = B[0] >= 0 && A[0] >= 0
    ? `Beginne mit AB in x₁: ${fm(B[0])} − (${fm(A[0])}). DC genauso mit C und D.`
    : `Rechne zuerst $B - A$ in der x₁-Koordinate. DC genauso mit C und D.`;
  const kd = isPar ? -1 : [0, 1, 2].find((i) => AB[i] !== DC[i])!;
  const right = isPar ? "ABCD ist ein Parallelogramm." : "ABCD ist kein Parallelogramm.";
  const wrongOpt = isPar ? "ABCD ist kein Parallelogramm." : "ABCD ist ein Parallelogramm.";
  const s3 = step("Ist ABCD ein Parallelogramm?", [choiceOf(rng, right, [{ text: wrongOpt, message: isPar ? "AB und DC sind gleich: Das reicht für ein Parallelogramm." : `Die ${kd + 1}. Komponente weicht ab: AB ≠ DC.`, next: "Vergleiche AB und DC Komponente für Komponente.", short: isPar ? "AB = DC." : "AB und DC sind verschieden." }])], `Vergleiche die Komponenten von AB=${colTxt(AB)} und DC=${colTxt(DC)}. Sind alle drei gleich?`, right, [W("Vergleich", isPar ? "AB und DC stimmen in allen Komponenten überein: gleich lang, parallel, gleich gerichtet." : "AB und DC unterscheiden sich in mindestens einer Komponente.", `${texAB("A", "B")}=${texVec(AB)}${isPar ? "=" : "\\neq"}${texVec(DC)}=${texAB("D", "C")}`)]);
  const pts4: [string, V3][] = [["A", A], ["B", B], ["C", C], ["D", D]];
  const fig = paraFig(pts4, quadSegs(A, B, C, D)), figS = paraFig(pts4, [[A, B, { arrow: true }], [B, C], [D, C, { arrow: true }], [D, A]]);
  if (!fig || !figS) return null;
  s3.worked = [...(s3.worked ?? []), Wfig("Skizze", isPar ? "Die Pfeile AB und DC sind Gegenseiten: gleich lang, parallel und gleich gerichtet." : "Die Pfeile AB und DC unterscheiden sich: Das Viereck ist kein Parallelogramm.", figS)];
  return { intro: [{ t: "text", parts: ["Gegeben sind die Punkte A, B, C und D im Raum."] }, givenPts([["A", A], ["B", B], ["C", C], ["D", D]]), unkeyed(fig)], steps: [s12, s3], context: isPar ? "para1-ja" : "para1-nein" };
}
function paraLv2(rng: Rng): Draft | null {
  const b = paraBase(rng);
  if (!b) return null;
  const { A, B, C, D, u } = b;
  const BC = subV(C, B);
  const s1 = step("Bestimme den Vektor BC.", [vecInput(BC, { lead: `${texAB("B", "C")}=`, wrongs: PA_WRONG(B, C, "B", "C") })], `$${texPt("B", B)}$ und $${texPt("C", C)}$ sind bekannt. Welche der 3 Koordinaten ziehst du für BC ab?`, `BC = ${colTxt(BC)}`, [W("BC", "Spitze minus Fuß.", abLine("B", "C", B, C))]);
  s1.hintRetry = subRetry(C, B, BC);
  const s2 = step("Bestimme den vierten Eckpunkt D des Parallelogramms ABCD.", [ptInput(D, { name: "D", wrongs: [{ v: addV(C, BC), message: "D entsteht, wenn du von A aus um BC gehst, nicht von C aus.", next: "In einem Parallelogramm gilt $\\overrightarrow{AD}=\\overrightarrow{BC}$." }, { v: subV(A, BC), message: "Der Pfeil BC muss in seiner Richtung angetragen werden, nicht entgegengesetzt.", next: "Addiere BC zum Ortsvektor von A." }] })], `$${texAB("B", "C")}=${texVec(BC)}$ ist schon berechnet. Von welchem Eckpunkt aus trägst du ihn an, damit D entsteht?`, ptTxt("D", D), [
    W("Gegenseite", "Die Gegenseiten AD und BC sind gleich.", `\\vec{d}=\\vec{a}+${texAB("B", "C")}=${texVec(A)}+${texVec(BC)}=${texCol([0, 1, 2].map((i) => sumTex(A[i], BC[i])))}=${texVec(D)}`),
  ]);
  s2.hintRetry = A[0] >= 0 && BC[0] >= 0
    ? `Trage BC an A an: In x₁ rechnest du ${fm(A[0])} + (${fm(BC[0])}). Die anderen Stellen genauso.`
    : `Trage BC an A an: Addiere die x₁-Koordinate von BC zur x₁-Koordinate von A. Die anderen Stellen genauso.`;
  const AB = u, DC = subV(C, D);
  const s34 = step("Probe: Bestimme die Vektoren AB\u20D7 und DC\u20D7 mit dem berechneten D.", [twoVecs(["A", "B"], AB, PA_WRONG(A, B, "A", "B"), ["D", "C"], DC, PA_WRONG(D, C, "D", "C"))], `Von $${texPt("A", A)}$ zu $${texPt("B", B)}$. Welche der 3 Koordinaten ziehst du für AB und DC ab?`, `AB = ${colTxt(AB)}, DC = ${colTxt(DC)}`, [W("AB", "Spitze minus Fuß.", abLine("A", "B", A, B)), W("DC", "Der Pfeil beginnt in D und endet in C.", abLine("D", "C", D, C))]);
  s34.hintRetry = B[0] >= 0 && A[0] >= 0
    ? `Beginne mit AB in x₁: ${fm(B[0])} − (${fm(A[0])}). Für DC ziehst du D von C ab.`
    : `Rechne zuerst $B - A$ in der x₁-Koordinate. Für DC ziehst du D von C ab.`;
  const rightP = "$\\overrightarrow{AB}=\\overrightarrow{DC}$: Die Gegenseiten sind gleich, die Probe stimmt.", wrongP = "$\\overrightarrow{AB}\\neq\\overrightarrow{DC}$: Die Probe stimmt nicht.";
  const s5 = step("Vergleiche $\\overrightarrow{AB}$ und $\\overrightarrow{DC}$. Was zeigt die Probe?", [choiceOf(rng, rightP, [{ text: wrongP, message: "Beide Vektoren haben dieselben Komponenten.", next: "Vergleiche die Komponenten von $\\overrightarrow{AB}$ und $\\overrightarrow{DC}$ nacheinander.", short: "$\\overrightarrow{AB}$ und $\\overrightarrow{DC}$ sind gleich." }])], `AB=${colTxt(AB)} und DC=${colTxt(DC)}: Stimmen alle drei Komponenten überein?`, rightP, [W("Probe", "AB und DC müssen gleich sein.", `${texAB("A", "B")}=${texVec(AB)}=${texVec(DC)}=${texAB("D", "C")}`)]);
  const figT = paraFig([["A", A], ["B", B], ["C", C]], [[A, B], [B, C, { arrow: true }]]);
  const figS = paraFig([["A", A], ["B", B], ["C", C], ["D", D, true]], [[A, B], [B, C, { arrow: true }], [C, D], [A, D, { arrow: true, color: "coral" }]]);
  if (!figT || !figS) return null;
  s2.worked = [...(s2.worked ?? []), Wfig("Skizze", "D (rot) entsteht, wenn man BC an A anträgt: AD und BC sind gleich lang, parallel und gleich gerichtet.", figS)];
  return { intro: [{ t: "text", parts: ["Gegeben sind die Punkte A, B und C. Sie sind Eckpunkte eines Parallelogramms ABCD."] }, givenPts([["A", A], ["B", B], ["C", C]]), unkeyed(figT)], steps: [s1, s2, s34, s5], context: "para2" };
}
type ParaSeg = [V3, V3, { arrow?: boolean; label?: string; dashed?: boolean; color?: "coral" }?];
/** Schrägbild des Parallelogramms: Punkte (coral = gesucht, erst im Lösungsweg) und Seiten/Diagonalen; Pfeile mit Vektor-Beschriftung, wo Vektoren Thema sind */
function paraFig(pts: [string, V3, boolean?][], segs: ParaSeg[]): Coord3Content | null {
  // mit echten Formelzeichen ($), damit cleanFig die Beschriftungsbreite wie beim Zeichnen prüft (mit ¤ kollidierte es erst danach)
  const vl = (n: string) => `$\\overrightarrow{${n}}$`;
  const nm = (v: V3) => pts.find(([, p]) => eqV(p, v))?.[0] ?? "";
  return cleanTidy(space({
    numbers: false,
    points: pts.map(([n, p, hot]) => ({ at: p, label: n, ...(hot ? { color: "coral" as const } : {}) })),
    segments: segs.map(([a, b, o]) => ({ from: a, to: b, ...(o?.arrow ? { arrow: true, label: o.label ?? vl(nm(a) + nm(b)) } : {}), ...(o?.dashed ? { dashed: true } : {}), ...(o?.color ? { color: o.color } : {}) })),
  }));
}
const quadSegs = (A: V3, B: V3, C: V3, D: V3): ParaSeg[] => [[A, B], [B, C], [C, D], [D, A]];

function paraLv3(rng: Rng): Draft | null {
  const kind = pick(rng, ["mitte", "rueck", "falle"] as const);
  const b = paraBase(rng);
  if (!b) return null;
  const { A, B, C, D } = b;
  if (kind === "mitte") {
    const M = midV(A, C);
    const s1 = step("Bestimme den Schnittpunkt M der Diagonalen AC und BD.", [ptInput(M, { name: "M", wrongs: [{ v: addV(A, C), message: "Du hast die Koordinaten addiert, aber nicht durch 2 geteilt." }, { v: subV(C, A), message: "Das ist der Vektor AC. M ist die Mitte der Strecke AC." }] })], `A(${A.map(fm).join(" | ")}) und C(${C.map(fm).join(" | ")}) sind die Enden einer Diagonale. Welche Zahl liegt in x₁ genau in der Mitte?`, ptTxt("M", M), [W("Mitte von AC", "Mittelwert der Koordinaten von A und C.", `M=\\left(${[0, 1, 2].map((i) => `\\frac{${sumTex(A[i], C[i])}}{2}`).join("\\,|\\,")}\\right)=${texPt("", M)}`)]);
    s1.hintRetry = `Addiere zuerst die x₁-Werte: ${fm(A[0])} + (${fm(C[0])}) = ${fm(A[0] + C[0])}. Halbiere diese Summe dann.`;
    const quad: ParaSeg[] = [...quadSegs(A, B, C, D), [A, C, { dashed: true }], [B, D, { dashed: true }]];
    const figT = paraFig([["A", A], ["B", B], ["C", C], ["D", D]], quad);
    if (!figT) return null;
    s1.worked = [...(s1.worked ?? []), Wfig("Skizze", "Die Diagonalen AC und BD schneiden sich in M; M halbiert beide.", { ...figT, points: [...(figT.points ?? []), { at: M, label: "M", color: "coral" }] })];
    const right = "M ist auch die Mitte von BD.", wrong = "M ist nur manchmal die Mitte von BD.";
    const s2 = step("Wie liegt M auf der Diagonale BD?", [choiceOf(rng, right, [{ text: wrong, message: "In jedem Parallelogramm halbieren sich die Diagonalen.", next: "Berechne die Mitte von BD und vergleiche.", short: "Die Diagonalen halbieren sich immer." }])], `M(${M.map(fm).join(" | ")}) und B(${B.map(fm).join(" | ")}) kennst du. Wie prüfst du, ob M auch auf BD in der Mitte liegt?`, right, [W("Mitte von BD", "Die Mitte von BD stimmt mit M überein.", `\\frac{1}{2}\\left(\\vec{b}+\\vec{d}\\right)=${texVec(M)}`)]);
    return { intro: [{ t: "text", parts: ["ABCD ist ein Parallelogramm."] }, givenPts([["A", A], ["B", B], ["C", C], ["D", D]]), unkeyed(figT)], steps: [s1, s2], context: "para3-mitte" };
  }
  if (kind === "rueck") {
    const M = midV(A, C);
    if (!Number.isInteger(M[0] * 2)) return null;
    const wC: Wrong[] = [{ v: M, message: "Das ist M. C liegt auf der anderen Seite von M, so weit wie A vor M liegt.", next: "C = 2M − A." }, { v: addV(A, M), message: "Du hast A und M addiert. C liegt hinter M, so weit wie A vor M liegt." }];
    const wD: Wrong[] = [{ v: M, message: "Das ist M. D liegt auf der anderen Seite von M, so weit wie B vor M liegt.", next: "D = 2M − B." }, { v: addV(B, M), message: "Du hast B und M addiert. D liegt hinter M, so weit wie B vor M liegt." }];
    const s1 = step("Bestimme die Eckpunkte C und D.", [mx().pt(C, { name: "C", wrongs: wC }).t("\\qquad ").pt(D, { name: "D", wrongs: wD }).done()], `M(${M.map(fm).join(" | ")}) liegt in der Mitte zwischen A und C. Wie kommst du von M aus zu C?`, `${ptTxt("C", C)}, ${ptTxt("D", D)}`, [
      W("C: Spiegeln an M", "M ist die Mitte von AC, also gilt c = 2m − a.", `\\vec{c}=2\\cdot\\vec{m}-\\vec{a}=2\\cdot ${texVec(M)}-${texVec(A)}=${texCol([0, 1, 2].map((i) => `2\\cdot ${tp(M[i])}-${tp(A[i])}`))}=${texVec(C)}`),
      W("D: Spiegeln an M", "M ist die Mitte von BD, also gilt d = 2m − b.", `\\vec{d}=2\\cdot\\vec{m}-\\vec{b}=2\\cdot ${texVec(M)}-${texVec(B)}=${texCol([0, 1, 2].map((i) => `2\\cdot ${tp(M[i])}-${tp(B[i])}`))}=${texVec(D)}`),
    ]);
    s1.hintRetry = `Verdopple zuerst die x₁-Koordinate von M und ziehe dann die x₁-Koordinate von A ab. Für D verfährst du mit B genauso.`;
    const figT = paraFig([["A", A], ["B", B], ["M", M]], [[A, M, { dashed: true }], [B, M, { dashed: true }]]);
    const figS0 = paraFig([["A", A], ["B", B], ["C", C, true], ["D", D, true]], [...quadSegs(A, B, C, D), [A, C, { dashed: true }], [B, D, { dashed: true }]]);
    if (!figT || !figS0) return null;
    s1.worked = [...(s1.worked ?? []), Wfig("Skizze", "C und D (rot) liegen auf der anderen Seite von M, so weit wie A und B vor M liegen.", { ...figS0, points: [...(figS0.points ?? []), { at: M, label: "M" }] })];
    return { intro: [{ t: "text", parts: ["ABCD ist ein Parallelogramm. Die Diagonalen schneiden sich in M. Bekannt sind A, B und M."] }, givenPts([["A", A], ["B", B], ["M", M]]), unkeyed(figT)], steps: [s1], context: "para3-rueck" };
  }
  // Falle: AB = CD, aber nicht DC
  const C2 = C; const A2 = A, B2 = B;
  const D2 = addV(C2, subV(B2, A2));
  const AB = subV(B2, A2), DC = subV(C2, D2), CD = subV(D2, C2);
  if (eqV(AB, DC) || !eqV(AB, CD)) return null;
  const s12 = step("Bestimme die Vektoren AB und DC. In ABCD sind AB und DC Gegenseiten.", [twoVecs(["A", "B"], AB, PA_WRONG(A2, B2, "A", "B"), ["D", "C"], DC, [{ v: CD, message: "Das ist CD, der Gegenvektor. DC beginnt in D.", next: "Spitze minus Fuß: Spitze C, Fuß D." }, ...PA_WRONG(D2, C2, "D", "C").slice(1)])], `Von $${texPt("A", A2)}$ zu $${texPt("B", B2)}$. Welche der 3 Koordinaten ziehst du für AB und DC ab?`, `AB = ${colTxt(AB)}, DC = ${colTxt(DC)}`, [W("AB", "Spitze minus Fuß.", abLine("A", "B", A2, B2)), W("DC", "Spitze minus Fuß.", abLine("D", "C", D2, C2))]);
  s12.hintRetry = B2[0] >= 0 && A2[0] >= 0
    ? `Beginne mit AB in x₁: ${fm(B2[0])} − (${fm(A2[0])}). DC genauso mit C und D.`
    : `Rechne zuerst $B - A$ in der x₁-Koordinate. DC genauso mit C und D.`;
  const pts4: [string, V3][] = [["A", A2], ["B", B2], ["C", C2], ["D", D2]];
  const skF = paraFig(pts4, quadSegs(A2, B2, C2, D2)), skS = paraFig(pts4, [[A2, B2, { arrow: true }], [B2, C2], [D2, A2], [D2, C2, { arrow: true }]]);
  if (!skF || !skS) return null;
  const right = "ABCD ist kein Parallelogramm.", wrong = "ABCD ist ein Parallelogramm.";
  const s3 = step("Ist ABCD ein Parallelogramm?", [choiceOf(rng, right, [{ text: wrong, message: "AB = CD reicht nicht. In ABCD gehört DC zu AB: Vergleiche AB mit DC.", next: "Die Reihenfolge der Ecken legt die Gegenseiten fest.", short: "AB ≠ DC." }])], `AB=${colTxt(AB)} und DC=${colTxt(DC)}: Sind sie gleich oder Gegenvektoren?`, right, [W("Vergleich", "AB und DC sind Gegenvektoren, nicht gleich. Mit der Reihenfolge ABDC wäre es ein Parallelogramm.", `${texAB("A", "B")}=${texVec(AB)}\\neq ${texVec(DC)}=${texAB("D", "C")}`)]);
  s3.worked = [...(s3.worked ?? []), Wfig("Skizze", "AB und DC zeigen in entgegengesetzte Richtungen: In ABCD sind sie keine gleichen Gegenseiten.", skS)];
  return { intro: [{ t: "text", parts: ["Gegeben sind die Punkte A, B, C und D. Die Ecken sind in dieser Reihenfolge verbunden."] }, givenPts([["A", A2], ["B", B2], ["C", C2], ["D", D2]]), unkeyed(skF)], steps: [s12, s3], context: "para3-falle" };
}
reg("vek-parallelogramm", paraLv1, paraLv2, paraLv3);
