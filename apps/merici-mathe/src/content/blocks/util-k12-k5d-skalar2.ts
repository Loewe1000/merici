// Jahrgang 12/13 · Kapitel 5.8 (Teil 2, Datei k12-k5d): skalar-viereck-dreieck, skalar-menge-beschreiben, skalar-beweis.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.8. Beweisblöcke haben bauartbedingt weniger Varianten (Lehrer-Entscheidung: 20–40 ok).

import type { BlockDef, Content, Rng } from "../types";
import {addV, choiceOf, coin, crossV, dotV, fm, isCollinear, isZeroV, mulV, n2V, pick, pm, ptInput, ptLines, randInt, randV, shuffle, space, spaceOk, step, subV, tn, tp, texAB, texCol, texPt, texVec, vecInput, box3, type V3, type Wrong, QUADS, permSign, TRIPLES2} from "./util-k12-k5";
import { mergeSteps } from "./util-k12-k5c";
import { clearView, freePlaces, planePiece, r3dTidy } from "./util-k12-k5r3d";
import { Wfig, figBadness } from "./util-k12-k5s";
import { keyLike } from "@schule/luecken/src/content/helpers";
import {numberedChain, abWrongs, colTxt, dotChain, dotChainTex, dotProds, dotSum, mt, mx, orthoVec, ptxt, regTo, type Draft, V, W} from "./util-k12-k5d";

export const skalar2Blocks: BlockDef[] = [];
const reg = regTo(skalar2Blocks);
const nz = (rng: Rng, lo: number, hi: number): number => { for (;;) { const v = randInt(rng, lo, hi); if (v !== 0) return v; } };
const sq = (x: number) => `${tp(x)}^{2}`;
void sq; void isCollinear; void dotChainTex; void QUADS; void permSign;

// ===========================================================================
// 1. skalar-viereck-dreieck

/** alle ganzzahligen Ebenenvektoren (x₃ = 0) mit |v|² = n, Komponenten −9 … 9 */
const PLANE_BY_N: Map<number, V3[]> = (() => {
  const m = new Map<number, V3[]>();
  for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { if (!x && !y) continue; const n = x * x + y * y; (m.get(n) ?? m.set(n, []).get(n)!).push([x, y, 0]); }
  return m;
})();
const RAUTE_N = [10, 13, 17, 20, 25, 26, 29, 34, 37, 41, 50];

const nm4 = ["A", "B", "C", "D"];
/**
 * Kontrollbild für den Lösungsweg (F187, „fraglich“: die Form – Raute, Quadrat, rechter Winkel – wäre im Bild ohne Rechnung
 * zu sehen): Figur in der x₁x₂-Ebene als Koordinatensystem mit gleichen Einheiten auf beiden Achsen.
 */
function planeFig(pts: { at: V3; label: string }[], o: { polys?: { points: V3[]; dashed?: boolean }[]; lines?: { from: V3; to: V3; color?: "g1" | "g2" | "aux" }[]; rights?: { at: V3; a: V3; b: V3 }[] } = {}): Content {
  const xs = pts.map((p) => p.at[0]), ys = pts.map((p) => p.at[1]);
  const lo = (v: number[]) => Math.min(0, ...v) - 1, hi = (v: number[]) => Math.max(0, ...v) + 1;
  const xy = (p: V3): [number, number] => [p[0], p[1]];
  return {
    t: "coord", xMin: lo(xs), xMax: hi(xs), yMin: lo(ys), yMax: hi(ys), xLabel: "x₁", yLabel: "x₂",
    points: pts.map((p) => ({ at: xy(p.at), label: p.label })),
    polygons: (o.polys ?? []).map((q) => ({ points: q.points.map(xy), ...(q.dashed ? { fill: false, color: "aux" as const } : {}) })),
    lines: (o.lines ?? []).map((l) => ({ points: [xy(l.from), xy(l.to)], dashed: true, color: l.color ?? "g2" })),
    rights: (o.rights ?? []).map((r) => ({ at: xy(r.at), a: xy(r.a), b: xy(r.b) })),
  } as Content;
}
function viereckLv1(rng: Rng): Draft | null {
  const kind = pick(rng, ["raute", "raute", "rechteck", "allg"] as const);
  let u: V3, w: V3;
  if (kind === "raute") {
    const n = pick(rng, RAUTE_N);
    const cand = PLANE_BY_N.get(n)!;
    u = pick(rng, cand); w = pick(rng, cand);
    if (isZeroV(addV(u, w)) || isZeroV(subV(u, w)) || dotV(u, w) === 0) return null;
  } else if (kind === "rechteck") {
    const a = nz(rng, -4, 4), b = nz(rng, -4, 4);
    u = [a, b, 0]; const k = pick(rng, [-2, -1, 1, 2]); w = [-b * k, a * k, 0];
    if (n2V(u) === n2V(w)) return null;
    if (coin(rng)) [u, w] = [w, u];
  } else {
    u = [nz(rng, -5, 5), nz(rng, -5, 5), 0]; w = [nz(rng, -5, 5), nz(rng, -5, 5), 0];
    if (n2V(u) === n2V(w) || dotV(u, w) === 0 || (u[0] * w[1] - u[1] * w[0]) === 0) return null;
  }
  if ((u[0] * w[1] - u[1] * w[0]) === 0) return null;
  const A: V3 = [randInt(rng, -3, 4), randInt(rng, -3, 4), 0];
  const B = addV(A, u), D = addV(A, w), C = addV(addV(A, u), w);
  const AC = subV(C, A), BD = subV(D, B);
  const dot = dotV(AC, BD);
  const isRaute = dot === 0;
  if (isRaute !== (kind === "raute")) return null;
  const s1 = step("Bestimme den Vektor von A nach C (erste Diagonale).", [vecInput(AC, { lead: `${texAB("A", "C")}=`, wrongs: abWrongs(A, C, "A", "C") })], "Spitze minus Fuß: Der Pfeil beginnt in A und endet in C.", colTxt(AC), [W("Spitze minus Fuß", "Der Pfeil beginnt in A und endet in C.", `${texAB("A", "C")}=${texCol(C.map(tn))}-${texCol(A.map(tn))}=${texVec(AC)}`)]);
  const s2 = step("Bestimme den Vektor von B nach D (zweite Diagonale).", [vecInput(BD, { lead: `${texAB("B", "D")}=`, wrongs: abWrongs(B, D, "B", "D") })], "Spitze minus Fuß: Der Pfeil beginnt in B und endet in D.", colTxt(BD), [W("Spitze minus Fuß", "Der Pfeil beginnt in B und endet in D.", `${texAB("B", "D")}=${texCol(D.map(tn))}-${texCol(B.map(tn))}=${texVec(BD)}`)]);
  const s3 = step("Berechne das Skalarprodukt der beiden Diagonalenvektoren.", [mx().t(`${texAB("A", "C")}\\cdot ${texAB("B", "D")}=`).num(dot, [pm(AC.reduce((s, x, i) => s + Math.abs(x * BD[i]), 0), "Beachte die Vorzeichen der Produkte.", "Ein Produkt mit genau einer negativen Zahl ist negativ.", "Rechne jedes Produkt einzeln.", 0, undefined, "dot.vorzeichen"), pm(AC.reduce((s, x, i) => s + x + BD[i], 0), "Erst multiplizieren, dann addieren.", "Beim Skalarprodukt werden die Komponenten multipliziert.", "Multipliziere die Komponenten, die untereinander stehen.", 0, undefined, "dot.summe")].filter((m) => m.value !== dot), { width: 3 }).done()], `Bilde die Produkte von AC und BD; beginne mit $${tp(AC[0])} \\cdot ${tp(BD[0])}$.`, String(dot), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("AC", "BD", AC, BD).replace(/\\vec\{AC\}/g, texAB("A", "C")).replace(/\\vec\{BD\}/g, texAB("B", "D")))]);
  const right = isRaute ? "Es ist eine Raute." : "Es ist keine Raute.";
  const wrong = isRaute ? "Es ist keine Raute." : "Es ist eine Raute.";
  const s4 = step("ABCD ist ein Parallelogramm. Ist es eine Raute?", [choiceOf(rng, right, [{ text: wrong, message: isRaute ? "Die Diagonalen stehen senkrecht aufeinander (Skalarprodukt 0): Das Parallelogramm ist eine Raute." : "Die Diagonalen stehen nicht senkrecht aufeinander; nur in einer Raute (und im Quadrat) tun sie das.", next: "Ein Parallelogramm ist genau dann eine Raute, wenn seine Diagonalen senkrecht aufeinander stehen.", short: "Nur in der Raute stehen die Diagonalen senkrecht." }])], `Vergleiche das Skalarprodukt aus Schritt 2 mit 0. Was heißt das für die Diagonalen?`, right, [W("Diagonalen", isRaute ? "Skalarprodukt 0: Die Diagonalen stehen senkrecht aufeinander." : "Skalarprodukt nicht 0: Die Diagonalen stehen nicht senkrecht aufeinander.", `${texAB("A", "C")}\\cdot ${texAB("B", "D")}${isRaute ? "=0" : `=${tn(dot)}\\neq 0`}`)]);
  void nm4;
  const M: V3 = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, 0];
  s4.worked = [...(s4.worked ?? []), Wfig("Kontrolle im Bild", isRaute ? "Die Diagonalen (gestrichelt) stehen senkrecht aufeinander: ABCD ist eine Raute." : "Die Diagonalen (gestrichelt) stehen nicht senkrecht aufeinander: ABCD ist keine Raute.", planeFig([{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, { at: D, label: "D" }], { polys: [{ points: [A, B, C, D] }], lines: [{ from: A, to: C }, { from: B, to: D }], ...(isRaute ? { rights: [{ at: M, a: C, b: D }] } : {}) }))];
  const m12 = mergeSteps("Bestimme die Vektoren von A nach C und von B nach D (die beiden Diagonalen).", [s1, s2], { inline: true, hint: `Ziehe die x₁-Koordinate von A von der von C ab, ebenso für B und D.`, explanation: `AC = ${colTxt(AC)}, BD = ${colTxt(BD)}` });
  m12.hintRetry = `Für AC rechnest du C minus A, in der ersten Zeile also $${tn(C[0])}-${tp(A[0])}$. Für BD rechnest du D minus B, also $${tn(D[0])}-${tp(B[0])}$.`;
  s3.hintRetry = `${ptxt(AC[0])} · ${ptxt(BD[0])} = ${fm(AC[0] * BD[0])}; multipliziere jetzt ${ptxt(AC[1])} · ${ptxt(BD[1])} und ${ptxt(AC[2])} · ${ptxt(BD[2])}.`;
  return { intro: [{ t: "text", parts: ["ABCD ist ein Parallelogramm in der x₁x₂-Ebene."] }, ...ptLines([["A", A], ["B", B], ["C", C], ["D", D]])], steps: [m12, s3, s4], context: `viereck1-${kind}` };
}

const N3 = ["A", "B", "C"];
function viereckLv2(rng: Rng): Draft | null {
  const u = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(u)) return null;
  const w = orthoVec(rng, u, -4, 4);
  if (!w || isZeroV(w) || isCollinear(u, w)) return null;
  const P = randV(rng, -3, 4);
  const apex = randInt(rng, 0, 2);
  const others = shuffle(rng, [0, 1, 2].filter((i) => i !== apex));
  const pts: V3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  pts[apex] = P; pts[others[0]] = addV(P, u); pts[others[1]] = addV(P, w);
  const [A, B, C] = pts;
  const AB = subV(B, A), AC = subV(C, A), BC = subV(C, B);
  const dA = dotV(AB, AC), dB = dotV(subV(A, B), BC), dC = dotV(subV(A, C), subV(B, C));
  const ds = [dA, dB, dC];
  if (ds.filter((x) => x === 0).length !== 1) return null;
  const mk = (n1: string, n2: string, X: V3, Y: V3) => step(`Bestimme den Vektor von ${n1} nach ${n2}.`, [vecInput(subV(Y, X), { lead: `${texAB(n1, n2)}=`, wrongs: abWrongs(X, Y, n1, n2) })], `Spitze minus Fuß: Der Pfeil beginnt in ${n1} und endet in ${n2}.`, colTxt(subV(Y, X)), [W("Spitze minus Fuß", `Der Pfeil beginnt in ${n1} und endet in ${n2}.`, `${texAB(n1, n2)}=${texCol(Y.map(tn))}-${texCol(X.map(tn))}=${texVec(subV(Y, X))}`)]);
  const s1 = mk("A", "B", A, B), s2 = mk("A", "C", A, C), s3 = mk("B", "C", B, C);
  const defs: [string, string, string, number, V3, V3][] = [["A", "B", "C", dA, AB, AC], ["B", "A", "C", dB, subV(A, B), BC], ["C", "A", "B", dC, subV(A, C), subV(B, C)]];
  const fields = defs.map(([p, q, r, d, x, y], i) => {
    const wrongs = [pm(-d, "Beachte die Richtung: Beide Pfeile müssen vom Eckpunkt ausgehen.", `Für den Winkel bei ${p} brauchst du die Pfeile ${p}${q} und ${p}${r}.`, "Ändere bei einem der Vektoren das Vorzeichen: Gegenvektor.", 0, undefined, "viereck.richtung")].filter((m) => m.value !== d);
    void i; void x; void y;
    return mx().t(`${texAB(p, q)}\\cdot ${texAB(p, r)}=`).num(d, wrongs, { width: 3 }).done();
  });
  const s4 = step("Berechne die Skalarprodukte der beiden Vektoren, die an jeder Ecke ausgehen.", fields, `An jeder Ecke gehen zwei Pfeile aus. Beginne bei A mit $${tp(AB[0])} \\cdot ${tp(AC[0])}$.`, `${dA}; ${dB}; ${dC}`, defs.map(([p, q, r, d, x, y]) => W(`Ecke ${p}`, "Zwei vom Eckpunkt ausgehende Vektoren; die Gegenvektoren ändern das Vorzeichen.", `${texAB(p, q)}\\cdot ${texAB(p, r)}=${dotSum(x, y)}=${tn(d)}`)));
  const rIdx = ds.findIndex((x) => x === 0);
  const right = `Der rechte Winkel liegt bei ${N3[rIdx]}.`;
  const s5 = step("Wo liegt der rechte Winkel des Dreiecks?", [choiceOf(rng, right, N3.filter((_, i) => i !== rIdx).map((n, _k) => ({ text: `Der rechte Winkel liegt bei ${n}.`, message: `Bei ${n} ist das Skalarprodukt nicht 0, der Winkel also nicht rechtwinklig.`, next: "Bei welcher Ecke ist das Skalarprodukt 0?", short: `Bei ${n} ist das Skalarprodukt nicht 0.` })))], `Welches der drei Skalarprodukte aus Schritt 4 ist 0? Dort liegt der rechte Winkel.`, right, [W("Skalarprodukt 0", "Zwei Vektoren mit Skalarprodukt 0 stehen senkrecht aufeinander.", `${texAB(defs[rIdx][0], defs[rIdx][1])}\\cdot ${texAB(defs[rIdx][0], defs[rIdx][2])}=0`)]);
  // Runde 3: Ansicht, in der kein Eckenname an einem Achsennamen oder auf einer Achse steht
  // Runde 5: zusätzlich Achsennamen frei (x₁ nicht an einer Ecke), geprüft auch im schmalen Bild
  const figR = freePlaces(clearView(r3dTidy({
    points: pts.map((p, i) => ({ at: p, label: N3[i] })),
    planes: [{ points: pts, color: "g1" }],
    segments: [[0, 1], [1, 2], [2, 0]].map(([i, j]) => ({ from: pts[i], to: pts[j] })),
    rights: [{ at: pts[rIdx], a: pts[(rIdx + 1) % 3], b: pts[(rIdx + 2) % 3] }],
  })));
  if (figR) s5.worked = [...(s5.worked ?? []), Wfig("Kontrolle im Bild", `Das Dreieck im Raum: Der rechte Winkel liegt bei ${N3[rIdx]}. Dreh das Bild – im Schrägbild sehen rechte Winkel oft schief aus.`, figR)];
  const m123 = mergeSteps("Bestimme die Vektoren von A nach B, von A nach C und von B nach C.", [s1, s2, s3], { hint: `Ziehe die x₁-Koordinate von A von der von B ab; ebenso für C.`, explanation: `AB = ${colTxt(subV(B, A))}; AC = ${colTxt(subV(C, A))}; BC = ${colTxt(subV(C, B))}` });
  m123.hintRetry = `Beginne mit AB: $${tn(B[0])}-${tn(A[0])}$. AC und BC bildest du genauso, jeweils Spitze minus Fuß.`;
  s4.hintRetry = `Bei A multiplizierst du ${ptxt(AB[0])} mit ${ptxt(AC[0])}. An den anderen Ecken zeigen die Pfeile von der Ecke weg, einer davon ist ein Gegenvektor.`;
  return { intro: [{ t: "text", parts: ["Das Dreieck ABC hat einen rechten Winkel."] }, ...ptLines([["A", A], ["B", B], ["C", C]])], steps: [m123, s4, s5], context: `viereck2-${N3[rIdx]}` };
}

function viereckLv3(rng: Rng): Draft | null {
  const t = pick(rng, TRIPLES2.filter((x) => x[2] <= 13));
  const [ta, tb, d] = t;
  const a = (coin(rng) ? 1 : -1) * ta, b = (coin(rng) ? 1 : -1) * tb;
  const AB: V3 = coin(rng) ? [a, b, 0] : [b, a, 0];
  const A: V3 = [randInt(rng, -3, 4), randInt(rng, -3, 4), 0];
  const B = addV(A, AB);
  const sgn = coin(rng) ? 1 : -1;
  const w: V3 = [-AB[1] * sgn, AB[0] * sgn, 0];
  const w2: V3 = [AB[1] * sgn, -AB[0] * sgn, 0];
  const D = addV(A, w), D2 = addV(A, w2), C = addV(B, w);
  const area = d * d;
  const s1 = step("Berechne die Länge der Strecke AB.", [mx().t(`\\left|${texAB("A", "B")}\\right|=`).num(d, [pm(d * d, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Die Länge ist die Wurzel aus der Quadratsumme.", "Wurzel ziehen.", 0, undefined, "viereck.wurzel")], { width: 3 }).done()], "Wurzel aus der Quadratsumme der Komponenten.", String(d), [
    W("Verbindungsvektor", "Spitze minus Fuß.", `${texAB("A", "B")}=${texCol(B.map(tn))}-${texCol(A.map(tn))}=${texVec(AB)}`),
    W("Länge", "Wurzel aus der Quadratsumme.", `\\left|${texAB("A", "B")}\\right|=\\sqrt{${sq(AB[0])}+${sq(AB[1])}+${sq(0)}}=\\sqrt{${tn(d * d)}}=${tn(d)}`),
  ]);
  s1.hintRetry = `Die Quadratsumme ist ${fm(d * d)}. Ziehe daraus die Wurzel.`;
  const wrongsD: Wrong[] = [
    { v: w2, message: "Das ist der andere mögliche Vektor: D liegt auf der anderen Seite von AB.", next: "Welche Seite verlangt die Aufgabe?" },
    { v: [AB[1], AB[0], 0], message: `Die Länge stimmt, aber AB · AD ist ${dotV(AB, [AB[1], AB[0], 0])}, nicht 0: Ändere bei der Vertauschung ein Vorzeichen.`, next: "Tausche die beiden Komponenten und ändere ein Vorzeichen." },
    { v: [-AB[1] * sgn, AB[0] * sgn, 0].map((x) => x) as V3, message: "", next: "" },
  ].filter((x) => x.message);
  const side = w[0] < 0 ? "kleinere" : "größere";
  const orthoStep = (): Content[] => [vecInput(w, { lead: `${texAB("A", "D")}=`, wrongs: wrongsD })];
  const worked = (lst: V3): ReturnType<typeof W>[] => [
    W("Senkrechter Vektor gleicher Länge", "Komponenten vertauschen und ein Vorzeichen ändern: Das Skalarprodukt wird 0, die Länge bleibt.", `${texAB("A", "B")}\\cdot ${texVec(lst)}=${dotSum(AB, lst)}=${dotProds(AB, lst)}=0`),
  ];
  const variant = coin(rng);
  if (variant) {
    const s2 = step(`Bestimme den Vektor AD so, dass ABCD ein Quadrat ist. D hat eine ${side} x₁-Koordinate als A.`, orthoStep(), `Tausche die x₁- und x₂-Komponenten von AB und ändere bei einer das Vorzeichen.`, colTxt(w), worked(w));
    const s3 = step("Bestimme den Eckpunkt C (C = B + AD).", [ptInput(C, { name: "C", wrongs: [{ v: D, message: "Das ist D. Von B aus geht man um AD weiter.", next: "C = B + AD." }, { v: addV(B, w2), message: "Von B aus geht man um AD, nicht um den Gegenvektor.", next: "C = B + AD." }] })], `C liegt von B aus um AD verschoben. Was ergibt ${tn(B[0])} + ${tn(w[0])}?`, ptTxt(C), [W("Eckpunkt C", "C liegt von B aus um AD verschoben.", `\\vec{c}=\\vec{b}+${texAB("A", "D")}=${texVec(B)}+${texVec(w)}=${texVec(C)}`)]);
    s3.worked = [...(s3.worked ?? []), Wfig("Kontrolle im Bild", "Das Quadrat ABCD: AD steht senkrecht auf AB und ist gleich lang.", planeFig([{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, { at: D, label: "D" }], { polys: [{ points: [A, B, C, D] }], rights: [{ at: A, a: B, b: D }] }))];
    s2.hintRetry = `Nimm die Komponenten von AB und vertausche sie; prüfe mit dem Skalarprodukt, welche Vorzeichenkombination 0 ergibt.`;
    s3.hintRetry = `Übernimm die Verschiebung AD komponentenweise: zuerst die x₁-Komponente, dann die x₂-Komponente.`;
    return { intro: [{ t: "text", parts: ["ABCD ist ein Quadrat in der x₁x₂-Ebene, die Eckpunkte folgen gegen den Uhrzeigersinn oder im Uhrzeigersinn aufeinander. Gegeben sind A und B."] }, ...ptLines([["A", A], ["B", B]])], steps: [s1, s2, s3], context: "viereck3-seite" };
  }
  const answer = [[D[0], D[1]], [D2[0], D2[1]]];
  const s2 = step("Bestimme alle möglichen Punkte D, sodass ABCD ein Quadrat in der x₁x₂-Ebene ist (x₁- und x₂-Koordinate).", [{ t: "solset", answer: answer as never, pairs: true, fields: 2, signed: true, noEmpty: true, allLabel: false, lead: "D ∈" }], `AD muss senkrecht auf AB stehen und gleich lang sein. Wie viele Richtungen erfüllen das?`, answer.map((x) => `(${x[0]} | ${x[1]})`).join(" oder "), [
    ...worked(w),
    W("Zwei Lösungen", "Der Vektor und sein Gegenvektor sind beide senkrecht zu AB.", `\\vec{d}=\\vec{a}\\pm ${texVec(w)}\\ \\Rightarrow\\ D\\left(${tn(D[0])}\\,|\\,${tn(D[1])}\\right)\\ \\text{oder}\\ D\\left(${tn(D2[0])}\\,|\\,${tn(D2[1])}\\right)`),
  ]);
  const s3 = step("Berechne den Flächeninhalt des Quadrats.", [mx().t("A=\\left|\\overrightarrow{AB}\\right|^{2}=").num(area, [pm(d * 4, "Die Fläche ist die Seitenlänge zum Quadrat, nicht das Vierfache.", "Das Quadrat hat die Fläche s · s; der Umfang wäre 4s.", "Multipliziere die Seitenlänge mit sich selbst.", 0, undefined, "viereck.flaeche-umfang")].filter((m) => m.value !== area), { width: 3 }).done()], `Fläche: Seite mal Seite. Die Seite AB hat die x₁-Komponente ${tp(AB[0])}.`, String(area), [W("Fläche", "Seite mal Seite.", `A=\\left|${texAB("A", "B")}\\right|^{2}=${tn(d)}^{2}=${tn(area)}`)]);
  s2.hintRetry = `Nimm die Komponenten von AB und vertausche sie; prüfe mit dem Skalarprodukt, welche Vorzeichenkombination 0 ergibt.`;
  s3.hintRetry = `Die Seitenlänge aus Schritt 1 ist ${fm(d)}. Multipliziere sie mit sich selbst.`;
  const C2 = addV(B, w2);
  s2.worked = [...(s2.worked ?? []), Wfig("Kontrolle im Bild", "Die beiden möglichen Quadrate liegen auf verschiedenen Seiten von AB (das zweite gestrichelt).", planeFig([{ at: A, label: "A" }, { at: B, label: "B" }, { at: D, label: "D" }, { at: D2, label: "D′" }], { polys: [{ points: [A, B, C, D] }, { points: [A, B, C2, D2], dashed: true }] }))];
  return { intro: [{ t: "text", parts: ["ABCD ist ein Quadrat in der x₁x₂-Ebene, A und B sind benachbarte Eckpunkte."] }, ...ptLines([["A", A], ["B", B]])], steps: [s1, s2, s3], context: "viereck3-zwei" };
}
const ptTxt = (p: readonly number[]) => `(${p.map((x) => (Number.isInteger(x) ? String(x).replace("-", "−") : String(x))).join(" | ")})`;
reg("skalar-viereck-dreieck", viereckLv1, viereckLv2, viereckLv3);

// ===========================================================================
// 2. skalar-menge-beschreiben

function mengeLv1(rng: Rng): Draft | null {
  if (coin(rng)) {
    const r = randInt(rng, 2, 9);
    const right = "auf einem Kreis um den Ursprung";
    const s1 = step(`Die Vektoren x = (x₁ | x₂)ᵀ erfüllen x · x = ${r * r}. Worauf liegen die Spitzen der Ortsvektoren?`, [choiceOf(rng, right, [
      { text: "auf einer Geraden durch den Ursprung", message: "x · x = x₁² + x₂²: Die Summe zweier Quadrate ist konstant, das ergibt keine Gerade.", next: "Welche Figur gehört zu x₁² + x₂² = konstant?", short: "x₁² + x₂² = konstant ist ein Kreis." },
      { text: "auf einer Parabel", message: "x · x = x₁² + x₂²: Beide Koordinaten kommen im Quadrat vor, das ergibt eine Kreisgleichung.", next: "Welche Figur gehört zu x₁² + x₂² = konstant?", short: "x₁² + x₂² = konstant ist ein Kreis." },
      { text: "nur im Ursprung", message: `x · x = ${r * r} ist nicht 0: Der Nullvektor erfüllt die Bedingung nicht, aber viele andere Vektoren.`, next: "Suche einen Vektor mit x · x = " + r * r + ".", short: "Es gibt viele Vektoren." },
    ])], `x · x = ${tn(r * r)}: Welche Figur gehört zu einer konstanten Summe von Quadraten?`, right, [W("Kreisgleichung", "x · x ist das Quadrat des Betrags: Alle Vektoren haben dieselbe Länge.", `\\vec{x}\\cdot\\vec{x}=x_{1}^{2}+x_{2}^{2}=\\left|\\vec{x}\\right|^{2}=${r * r}`)]);
    const s2 = step("Wie groß ist der Radius dieses Kreises?", [mx().t("r=").num(r, [pm(r * r, "Das ist x · x, also der Radius zum Quadrat. Ziehe die Wurzel.", "x · x ist das Quadrat des Betrags.", "Ziehe die Wurzel aus dem Wert von x · x.", 0, undefined, "menge.radius-quadrat")], { width: 3 }).done()], `Aus x · x = ${tn(r * r)} folgt |x|² = ${tn(r * r)}. Was ist dann der Radius?`, String(r), [W("Radius", "Aus |x|² = r² folgt |x| = r.", `\\left|\\vec{x}\\right|^{2}=${tn(r * r)}\\ \\Rightarrow\\ \\left|\\vec{x}\\right|=\\sqrt{${tn(r * r)}}=${tn(r)}`)]);
    s2.hintRetry = `x · x = ${fm(r * r)} ist das Quadrat des Radius. Welche Zahl ergibt mit sich selbst ${fm(r * r)}?`;
    return { steps: [s1, s2], context: "menge1-kreis" };
  }
  const n1 = nz(rng, -4, 4), n2 = nz(rng, -4, 4);
  if (Math.abs(n1) === Math.abs(n2) || n1 === 0) return null;
  const right = "auf einer Geraden durch den Ursprung, senkrecht zu n";
  const s1 = step(`Die Vektoren x = (x₁ | x₂)ᵀ erfüllen x · n = 0 mit n = (${n1 < 0 ? "−" + -n1 : n1} | ${n2 < 0 ? "−" + -n2 : n2})ᵀ. Worauf liegen die Spitzen der Ortsvektoren?`, [choiceOf(rng, right, [
    { text: "auf einem Kreis um den Ursprung", message: "x · n = 0 ist eine lineare Gleichung in x₁ und x₂; sie beschreibt eine Gerade, keinen Kreis.", next: "Wie sieht die Gleichung n₁x₁ + n₂x₂ = 0 aus?", short: "Eine lineare Gleichung beschreibt eine Gerade." },
    { text: "auf einer Geraden durch den Ursprung, parallel zu n", message: "Die Vektoren stehen senkrecht auf n, nicht parallel zu n.", next: "Skalarprodukt 0 bedeutet senkrecht.", short: "Skalarprodukt 0 heißt senkrecht." },
    { text: "auf einer Geraden, die nicht durch den Ursprung geht", message: "Der Nullvektor erfüllt x · n = 0; die Gerade geht also durch den Ursprung.", next: "Setze x = (0 | 0) ein.", short: "Der Nullvektor erfüllt die Gleichung." },
  ])], `x · n = 0 mit n = (${n1 < 0 ? "−" + -n1 : n1} | ${n2 < 0 ? "−" + -n2 : n2})ᵀ: Welche Gerade steht dazu senkrecht?`, right, [W("Gerade durch O", "x · n = 0 heißt: x steht senkrecht auf n. In der Ebene sind das alle Vielfachen eines Vektors.", `\\vec{x}\\cdot\\vec{n}=${n1 < 0 ? "-" : ""}${Math.abs(n1) === 1 ? "" : Math.abs(n1)}x_{1}${n2 < 0 ? "-" : "+"}${Math.abs(n2) === 1 ? "" : Math.abs(n2)}x_{2}=0`)]);
  const g = ((x: number, y: number): number => { let a = Math.abs(x), b = Math.abs(y); while (b) [a, b] = [b, a % b]; return a; })(n1, n2);
  const m = pick(rng, [1, 2, 3, -1, -2, -3]);
  const x1 = (Math.abs(n2) / g) * m;
  const x2 = -(n1 * x1) / n2;
  if (!Number.isInteger(x2) || Math.abs(x2) > 15 || x2 === 0) return null;
  const s2 = step("Der Vektor (x₁ | ☐)ᵀ liegt auf dieser Geraden. Bestimme die fehlende Komponente.", [mx().t(`\\vec{x}=\\begin{pmatrix}${tn(x1)}\\\\`).num(x2, [pm(-x2, "Prüfe das Vorzeichen: x · n muss 0 sein.", "Aus n₁x₁ + n₂x₂ = 0 folgt n₂x₂ = −n₁x₁.", "Setze x₁ ein und löse nach x₂ auf.", 0, undefined, "menge.vorzeichen")], { width: 3 }).t("\\end{pmatrix}").done()], `Setze x₁ = ${tn(x1)} in x · n = 0 ein. Welche Gleichung bleibt für x₂?`, String(x2), [W("Einsetzen", "x · n = 0 mit der bekannten Komponente.", `${tp(n1)}\\cdot ${tp(x1)}+${tp(n2)}\\cdot x_{2}=0\\ \\Rightarrow\\ x_{2}=${tn(x2)}`)]);
  s2.hintRetry = `Setze x₁ = ${fm(x1)} in x · n = 0 ein. Bringe dann den Summanden mit x₂ allein auf eine Seite.`;
  return { steps: [s1, s2], context: "menge1-gerade" };
}
function mengeLv2(rng: Rng): Draft | null {
  if (coin(rng)) {
    const n = randV(rng, -4, 4, { maxZeros: 1 });
    if (isZeroV(n)) return null;
    const x = orthoVec(rng, n, -4, 4);
    if (!x || isZeroV(x)) return null;
    const k = [0, 1, 2].filter((i) => n[i] !== 0)[randInt(rng, 0, [0, 1, 2].filter((i) => n[i] !== 0).length - 1)];
    const right = "eine Ebene durch den Ursprung, senkrecht zu n";
    const s1 = step(`Alle Vektoren x im Raum erfüllen x · n = 0 mit n = ${colTxt(n)}. Die Pfeile von O aus bilden …`, [choiceOf(rng, right, [
      { text: "eine Gerade durch den Ursprung", message: "Im Raum gibt es unendlich viele Richtungen senkrecht zu n: Sie füllen eine ganze Ebene.", next: "Wie viele Richtungen stehen senkrecht auf n?", short: "Senkrecht zu n gibt es eine ganze Ebene." },
      { text: "eine Kugel um den Ursprung", message: "x · n = 0 ist eine lineare Gleichung, keine Gleichung mit Quadraten.", next: "Welche Figur gehört zu einer linearen Gleichung?", short: "Eine lineare Gleichung beschreibt eine Ebene." },
      { text: "eine Ebene, die den Ursprung nicht enthält", message: "Der Nullvektor erfüllt x · n = 0: Die Ebene geht durch den Ursprung.", next: "Setze x = o ein.", short: "Der Nullvektor erfüllt die Gleichung." },
    ])], `x · n = 0 mit n = ${colTxt(n)}: Was bilden alle Vektoren senkrecht zu n?`, right, [W("Ebene durch O", "Alle Vektoren senkrecht zu n bilden im Raum eine Ebene durch den Ursprung.", `\\vec{x}\\cdot\\vec{n}=0`)]);
    const vals: (number | null)[] = x.map((v, i) => (i === k ? null : v));
    const col = texCol(vals.map((v) => (v === null ? `\\slot{0}` : tn(v))));
    const f = { t: "math" as const, tex: `\\vec{x}=${col}`, slots: [{ gap: "number" as const, answer: x[k], signed: true, decimal: true, width: 3, mistakes: [pm(-x[k], "Prüfe das Vorzeichen: x · n muss 0 sein.", "Setze die bekannten Komponenten in x · n = 0 ein.", "Löse die Gleichung nach der fehlenden Komponente auf.", 0, undefined, "menge.vorzeichen")].filter((m) => m.value !== x[k]) }] };
    const s2 = step("Der Vektor x liegt in dieser Ebene. Bestimme die fehlende Komponente.", [f], `In x fehlt eine Komponente. Setze x in x · n = 0 ein; n kennst du aus Schritt 1.`, String(x[k]), [W("Einsetzen", "x · n = 0 mit den bekannten Komponenten.", `\\vec{x}\\cdot\\vec{n}=${[0, 1, 2].map((i) => (i === k ? `${tp(n[i])}\\cdot x_{${i + 1}}` : `${tp(x[i])}\\cdot ${tp(n[i])}`)).join("+")}=0\\ \\Rightarrow\\ x_{${k + 1}}=${tn(x[k])}`)]);
    // Lösungsweg (F188, „fraglich“: die Ebene senkrecht zu n wäre die Antwort): Ebene durch O, n als Pfeil, x in der Ebene
    const cr = crossV(n, x), sc = Math.sqrt(n2V(x) / n2V(cr));
    // Ebenenstück um O, wahlweise zu einer Seite verschoben: gewählt wird das Bild, in dem n am wenigsten hinter dem Stück
    // verschwindet (sonst wirkt der Fuß von n gestrichelt und „versetzt“, nicht wie ein Pfeil ab O)
    const figOf = (sr: [number, number], ss: [number, number]) => r3dTidy({
      planes: [planePiece([0, 0, 0], x, mulV(cr, sc) as V3, sr, ss, "g1")],
      // n nur als Richtung (auf die Länge von x gebracht), damit Ebene und Pfeile ähnlich groß sind
      vectors: [{ v: mulV(n, Math.sqrt(n2V(x) / n2V(n))) as V3, label: "$\\vec{n}$", color: "g2" }, { v: x, label: "$\\vec{x}$", color: "g1" }],
      rights: [{ at: [0, 0, 0], a: n, b: x }],
      points: [{ at: [0, 0, 0], label: "O" }],
      // Runde 3: Ebenenstück möglichst als breite Fläche (nicht als schmales Band von der Seite)
    }, { area: 450, depths: [0.5] });
    // Runde 5: das Stück reicht in Richtung x deutlich über die Spitze von x hinaus (x liegt sichtbar IN der Fläche, nicht
    // auf ihrem Rand); Namen frei von Achsen und nah am eigenen Pfeil, auch im schmalen Bild
    const cands = ([[[-1, 1.6], [-1, 1]], [[-0.6, 1.6], [-0.5, 1.6]], [[-0.6, 1.6], [-1.6, 0.5]]] as [number, number][][])
      .map(([sr, ss]) => freePlaces(figOf(sr, ss))).filter((f): f is NonNullable<typeof f> => !!f);
    const figE0 = cands.length ? cands.reduce((a, b) => (figBadness(b) < figBadness(a) - 1e-9 ? b : a)) : null;
    // Fingerabdruck wie das bisherige Bild (Stück um O, bisherige Ansicht)
    const old0 = figOf([-1, 1], [-1, 1]);
    const figE = figE0 && old0 ? keyLike(figE0, old0.keyAs ?? [old0]) : figE0;
    if (figE) s2.worked = [...(s2.worked ?? []), Wfig("Kontrolle im Bild", "Alle Vektoren senkrecht zu n bilden die Ebene durch O (blau); x ist einer davon. Der Pfeil n zeigt nur die Richtung (nicht maßstäblich). Dreh das Bild, um den rechten Winkel zu sehen.", figE)];
    s2.hintRetry = `Setze die bekannten Komponenten in x · n = 0 ein. Die Summe der bekannten Produkte bringst du auf die andere Seite.`;
    return { steps: [s1, s2], context: "menge2-ebene" };
  }
  const r = randInt(rng, 2, 9);
  const right = "eine Kugel um den Ursprung";
  const s1 = step(`Alle Vektoren x im Raum erfüllen x · x = ${r * r}. Die Spitzen der Ortsvektoren bilden …`, [choiceOf(rng, right, [
    { text: "einen Kreis um den Ursprung", message: "Im Raum haben alle Vektoren der Länge r nicht nur eine Ebene, sondern alle Richtungen: Das ist eine Kugel.", next: "Wie viele Koordinaten kommen in x · x vor?", short: "Im Raum ist es eine Kugel." },
    { text: "eine Ebene durch den Ursprung", message: "x · x = x₁² + x₂² + x₃² ist keine lineare Gleichung: Es entsteht keine Ebene.", next: "Wie sieht x₁² + x₂² + x₃² = konstant aus?", short: "Das ist eine Kugel." },
    { text: "eine Gerade durch den Ursprung", message: "Eine Gerade hat keine konstante Länge der Vektoren.", next: "Alle Vektoren haben dieselbe Länge.", short: "Alle Vektoren haben dieselbe Länge." },
  ])], `x · x = ${tn(r * r)}: Welche Figur entsteht im Raum, wenn alle Vektoren gleich lang sind?`, right, [W("Kugelgleichung", "x · x ist das Quadrat des Betrags: Alle Vektoren haben dieselbe Länge.", `\\vec{x}\\cdot\\vec{x}=x_{1}^{2}+x_{2}^{2}+x_{3}^{2}=\\left|\\vec{x}\\right|^{2}=${r * r}`)]);
  const s2 = step("Wie groß ist der Radius dieser Kugel?", [mx().t("r=").num(r, [pm(r * r, "Das ist x · x, also der Radius zum Quadrat. Ziehe die Wurzel.", "x · x ist das Quadrat des Betrags.", "Ziehe die Wurzel aus dem Wert von x · x.", 0, undefined, "menge.radius-quadrat")], { width: 3 }).done()], `Aus x · x = ${tn(r * r)} folgt |x|². Was ist der Radius der Kugel?`, String(r), [W("Radius", "Aus |x|² = r² folgt |x| = r.", `\\left|\\vec{x}\\right|^{2}=${tn(r * r)}\\ \\Rightarrow\\ \\left|\\vec{x}\\right|=${tn(r)}`)]);
  s2.hintRetry = `x · x = ${fm(r * r)} ist das Quadrat des Radius. Ziehe die Wurzel.`;
  return { steps: [s1, s2], context: "menge2-kugel" };
}
function mengeLv3(rng: Rng): Draft | null {
  if (coin(rng)) {
    const cats = shuffle(rng, ["none", "one", "inf"] as const).slice(0, 2);
    const pickC = (k: string) => (k === "none" ? pick(rng, [-9, -4, -1, -16]) : k === "one" ? 0 : pick(rng, [1, 4, 9, 16, 25]));
    const texts = { none: "keinen Vektor", one: "genau einen Vektor (den Nullvektor)", inf: "unendlich viele Vektoren (sie bilden eine Kugel um O)" };
    const mesg: Record<string, string> = { none: "x · x = x₁² + x₂² + x₃² ist nie negativ: Es gibt keinen Vektor mit negativem Wert.", one: "x · x = 0 hat nur die Lösung x₁ = x₂ = x₃ = 0, also den Nullvektor.", inf: "Alle Vektoren mit dem Betrag √c erfüllen die Gleichung: unendlich viele." };
    const order = ["none", "one", "inf"] as const;
    const steps = cats.map((kind) => {
      const c = pickC(kind);
      return step(`Wie viele Vektoren x im Raum erfüllen x · x = ${c < 0 ? "−" + -c : c}?`, [choiceOf(rng, texts[kind], order.filter((k) => k !== kind).map((k) => ({ text: texts[k], message: mesg[kind], next: "x · x ist die Summe von drei Quadraten.", short: mesg[kind] })))], `x · x ist die Summe von drei Quadraten. Wie viele Vektoren erfüllen x · x = ${c < 0 ? "−" + -c : c}?`, texts[kind], [W("Quadratsumme", mesg[kind], `\\vec{x}\\cdot\\vec{x}=x_{1}^{2}+x_{2}^{2}+x_{3}^{2}=${c < 0 ? "-" + -c : c}`)]);
    });
    return { steps, context: `menge3-anzahl-${cats.join("-")}` };
  }
  const n = randV(rng, -4, 4, { maxZeros: 1 });
  if (isZeroV(n)) return null;
  const r = randInt(rng, 2, 8);
  const right = "ein Kreis um den Ursprung";
  const s1 = step(`Alle Vektoren x im Raum erfüllen x · n = 0 und x · x = ${r * r} mit n = ${colTxt(n)}. Die Spitzen der Ortsvektoren bilden …`, [choiceOf(rng, right, [
    { text: "eine Kugel um den Ursprung", message: "Die Bedingung x · n = 0 schränkt die Kugel auf eine Ebene durch den Mittelpunkt ein.", next: "Die Ebene durch O schneidet die Kugel um O.", short: "Die Ebene schneidet die Kugel in einem Kreis." },
    { text: "zwei Punkte", message: "Die Ebene durch den Mittelpunkt schneidet die Kugel in einem ganzen Kreis, nicht in zwei Punkten.", next: "Wie schneidet eine Ebene durch den Mittelpunkt eine Kugel?", short: "Der Schnitt ist ein Kreis." },
    { text: "eine Gerade durch den Ursprung", message: "Die Vektoren haben alle denselben Betrag; sie liegen nicht auf einer Geraden.", next: "Welche Figur bleibt, wenn man die Kugel mit einer Ebene durch O schneidet?", short: "Der Schnitt ist ein Kreis." },
  ])], `x · n = 0 mit n = ${colTxt(n)} schneidet die Kugel x · x = ${tn(r * r)}. Was bleibt übrig?`, right, [W("Ebene und Kugel", "Die Ebene x · n = 0 geht durch O; sie schneidet die Kugel um O in einem Kreis mit demselben Radius.", `\\vec{x}\\cdot\\vec{n}=0\\ \\text{und}\\ \\vec{x}\\cdot\\vec{x}=${tn(r * r)}`)]);
  const s2 = step("Wie groß ist der Radius dieses Kreises?", [mx().t("r=").num(r, [pm(r * r, "Das ist x · x, also der Radius zum Quadrat. Ziehe die Wurzel.", "x · x ist das Quadrat des Betrags.", "Ziehe die Wurzel aus dem Wert von x · x.", 0, undefined, "menge.radius-quadrat")], { width: 3 }).done()], `Die Ebene geht durch den Mittelpunkt. Welchen Radius hat der Kreis bei x · x = ${tn(r * r)}?`, String(r), [W("Radius", "Die Ebene geht durch den Mittelpunkt: Der Kreis hat den Radius der Kugel.", `r=\\sqrt{${tn(r * r)}}=${tn(r)}`)]);
  s2.hintRetry = `Der Kreis liegt in der Ebene durch den Mittelpunkt, sein Radius ist also der Kugelradius. Ziehe die Wurzel aus ${fm(r * r)}.`;
  return { steps: [s1, s2], context: "menge3-kreis" };
}
reg("skalar-menge-beschreiben", mengeLv1, mengeLv2, mengeLv3);

// ===========================================================================
// 3. skalar-beweis

const NM3: [string, string, string][] = [["a", "b", "c"], ["u", "v", "w"], ["p", "q", "r"], ["d", "e", "f"], ["k", "l", "m"]];
const comp = (n: string, i: number) => `${n}_{${i}}`;
const sum3 = (f: (i: number) => string) => [1, 2, 3].map(f).join("+");
const wrap = (s: string) => `$${s}$`;

interface Proof { id: string; title: string; chain: string[]; reason: { rights: string[]; wrongs: { text: string; msg: string }[] }; formula: { prompt: string; right: string; wrongs: [string, string]; msgs: [string, string]; idx: number } }
function proofLv1(rng: Rng): Proof {
  const [x, y] = pick(rng, NM3);
  const X = V(x), Y = V(y);
  const k = pick(rng, ["komm", "faktor", "faktor2", "minus", "quadrat"] as const);
  const dot = sum3((i) => `${comp(x, i)}${comp(y, i)}`);
  if (k === "komm") {
    const l1 = dot, l2 = sum3((i) => `${comp(y, i)}${comp(x, i)}`);
    return {
      id: "komm", title: `${X}\\cdot ${Y}=${Y}\\cdot ${X}`, chain: [`${X}\\cdot ${Y}`, `${l1}`, `${l2}`, `${Y}\\cdot ${X}`],
      reason: { rights: ["Die Multiplikation reeller Zahlen ist kommutativ.", `Die Multiplikation reeller Zahlen ist kommutativ: ${x}₁${y}₁ = ${y}₁${x}₁ usw.`], wrongs: [{ text: "Die Addition reeller Zahlen ist kommutativ.", msg: "Die Summanden bleiben an ihrem Platz; nur die Faktoren in jedem Produkt wurden vertauscht." }, { text: "Es gilt das Distributivgesetz.", msg: "Es wird nichts ausmultipliziert oder ausgeklammert; nur die Faktoren wurden vertauscht." }, { text: "Die Addition reeller Zahlen ist assoziativ: Die Summanden werden anders geklammert.", msg: "Die Klammerung der Summe ändert sich nicht; nur die Faktoren in jedem Produkt wurden vertauscht." }] },
      formula: { prompt: "", right: wrap(l2), wrongs: [wrap(sum3((i) => `${comp(y, i)}${comp(x, i === 3 ? 1 : i + 1)}`)), wrap(sum3((i) => `${comp(y, i)}+${comp(x, i)}`))], msgs: ["Hier sind die Komponenten durcheinander geraten: In jedem Produkt gehören die Komponenten mit demselben Index zusammen.", "Es wird multipliziert, nicht addiert."], idx: 2 },
    };
  }
  if (k === "faktor" || k === "faktor2") {
    const left = k === "faktor";
    const l1 = left ? sum3((i) => `\\left(\\lambda ${comp(x, i)}\\right)${comp(y, i)}`) : sum3((i) => `${comp(x, i)}\\left(\\lambda ${comp(y, i)}\\right)`);
    const l2 = `\\lambda\\left(${dot}\\right)`;
    return {
      id: k, title: left ? `\\left(\\lambda ${X}\\right)\\cdot ${Y}=\\lambda\\left(${X}\\cdot ${Y}\\right)` : `${X}\\cdot\\left(\\lambda ${Y}\\right)=\\lambda\\left(${X}\\cdot ${Y}\\right)`,
      chain: [left ? `\\left(\\lambda ${X}\\right)\\cdot ${Y}` : `${X}\\cdot\\left(\\lambda ${Y}\\right)`, l1, l2, `\\lambda\\left(${X}\\cdot ${Y}\\right)`],
      reason: { rights: ["Der Faktor λ wird ausgeklammert (Distributivgesetz).", "Der Faktor λ kann ausgeklammert werden (Distributivgesetz der reellen Zahlen)."], wrongs: [{ text: "Die Multiplikation reeller Zahlen ist kommutativ.", msg: "Die Faktoren wurden nicht vertauscht, sondern λ wurde vor die Summe gezogen." }, { text: "Die Addition reeller Zahlen ist kommutativ.", msg: "Die Summanden blieben an ihrem Platz; λ wurde aus jedem Summanden herausgezogen." }, { text: "Die Multiplikation reeller Zahlen ist assoziativ: Die Faktoren werden anders geklammert.", msg: "Es wird nicht umgeklammert, sondern λ wird aus jedem Summanden herausgezogen." }] },
      formula: { prompt: "", right: wrap(l2), wrongs: [wrap(`\\lambda\\left(${sum3((i) => comp(x, i))}\\right)\\cdot\\left(${sum3((i) => comp(y, i))}\\right)`), wrap(`\\lambda+${dot}`)], msgs: ["Die Komponenten werden einzeln multipliziert und dann addiert; zuerst die Summen zu bilden ergibt etwas anderes.", "λ ist ein Faktor, der vor der ganzen Summe steht, kein Summand."], idx: 2 },
    };
  }
  if (k === "minus") {
    const l1 = sum3((i) => `\\left(-${comp(x, i)}\\right)${comp(y, i)}`), l2 = `-\\left(${dot}\\right)`;
    return {
      id: "minus", title: `\\left(-${X}\\right)\\cdot ${Y}=-\\left(${X}\\cdot ${Y}\\right)`, chain: [`\\left(-${X}\\right)\\cdot ${Y}`, l1, l2, `-\\left(${X}\\cdot ${Y}\\right)`],
      reason: { rights: ["Das Minuszeichen wird ausgeklammert (Faktor −1).", "Das Minuszeichen kann ausgeklammert werden (Faktor −1, Distributivgesetz)."], wrongs: [{ text: "Die Multiplikation reeller Zahlen ist kommutativ.", msg: "Es werden keine Faktoren vertauscht: Das Minuszeichen wird vor die Summe gezogen." }, { text: "Minus mal Minus ergibt Plus.", msg: "Hier steht in jedem Produkt nur ein Minuszeichen; es wird ausgeklammert, nicht weggekürzt." }, { text: "Das Minuszeichen vor einem Produkt kann einfach weggelassen werden.", msg: "Das Minuszeichen darf nicht verschwinden: Es wird vor die Summe gezogen." }] },
      formula: { prompt: "", right: wrap(l2), wrongs: [wrap(`\\left(${dot}\\right)`), wrap(`-${sum3((i) => comp(x, i))}\\cdot\\left(${sum3((i) => comp(y, i))}\\right)`)], msgs: ["Das Minuszeichen ist verloren gegangen.", "Die Komponenten werden einzeln multipliziert und dann addiert; zuerst die Summen zu bilden ergibt etwas anderes."], idx: 2 },
    };
  }
  const l1 = sum3((i) => `${comp(x, i)}^{2}`), l2 = `\\left(\\sqrt{${l1}}\\right)^{2}`;
  return {
    id: "quadrat", title: `${X}\\cdot ${X}=\\left|${X}\\right|^{2}`, chain: [`${X}\\cdot ${X}`, l1, l2, `\\left|${X}\\right|^{2}`],
    reason: { rights: ["Quadrat und Wurzel heben sich auf: (√s)² = s.", "Quadrat und Wurzel heben sich auf: (√s)² = s gilt für jede Zahl s ≥ 0."], wrongs: [{ text: "Die Wurzel aus einer Summe ist die Summe der Wurzeln.", msg: "Das gilt nicht: √(a + b) ist im Allgemeinen nicht √a + √b." }, { text: "Das Quadrat einer Summe ist die Summe der Quadrate.", msg: "Das gilt nicht: (a + b)² ist im Allgemeinen nicht a² + b²." }, { text: "Die Wurzel aus einem Quadrat ist immer das Doppelte der Basis.", msg: "Das gilt nicht: √(a²) = |a|, nicht 2a." }] },
    formula: { prompt: "", right: wrap(l2), wrongs: [wrap(`\\sqrt{${l1}}`), wrap(`2\\left(${sum3((i) => comp(x, i))}\\right)`)], msgs: ["Hier fehlt das Quadrat: Der Betrag zum Quadrat ist die Summe, nicht die Wurzel daraus.", "Das Quadrat jeder Komponente ist nicht das Doppelte."], idx: 2 },
  };
}
/** Tipp und zweiter Tipp zur dritten Zeile, je Beweisart (Ende der Kette als TeX) */
const bewH1: Record<string, [(end: string) => string, string]> = {
  komm: [(end) => `Die Kette endet mit $${end}$. Was musst du dafür in jedem der drei Summanden von Zeile 2 mit den beiden Faktoren machen?`, "Prüfe bei jeder Antwort, ob in jedem Summanden noch dieselben Komponenten wie in Zeile 2 stehen, nur in anderer Reihenfolge."],
  faktor: [(end) => `Welcher Faktor steht in allen drei Summanden von Zeile 2? Wohin muss er, damit die Kette bei $${end}$ endet?`, "Schreibe den ersten Summanden ohne diesen Faktor auf und setze ihn vor eine Klammer um die ganze Summe. Welche Antwort hat diese Form?"],
  faktor2: [(end) => `Welcher Faktor steht in allen drei Summanden von Zeile 2? Wohin muss er, damit die Kette bei $${end}$ endet?`, "Schreibe den ersten Summanden ohne diesen Faktor auf und setze ihn vor eine Klammer um die ganze Summe. Welche Antwort hat diese Form?"],
  minus: [(end) => `Welches Zeichen steht in allen drei Summanden von Zeile 2 vor der Komponente? Wohin muss es, damit die Kette bei $${end}$ endet?`, "Ziehe das Minuszeichen aus allen drei Summanden vor eine Klammer um die ganze Summe. Welche Antwort hat diese Form?"],
  quadrat: [(end) => `Die Kette endet mit $${end}$. Wie berechnest du den Betrag eines Vektors aus seinen Komponenten?`, "Der Betrag ist die Wurzel aus der Summe der Quadrate der Komponenten. Quadriere diese Wurzel: Welche Antwort hat diese Form?"],
};
function beweisLv1(rng: Rng): Draft | null {
  const p = proofLv1(rng);
  const s1 = step("Welche Zeile setzt die Rechnung richtig fort?", [{ t: "math", tex: numberedChain([p.chain[0], `=${p.chain[1]}`, "=\\ldots"]), align: "left" }, choiceOf(rng, p.formula.right, [
    { text: p.formula.wrongs[0], message: p.formula.msgs[0], next: "Prüfe die Zeile Komponente für Komponente.", short: p.formula.msgs[0] },
    { text: p.formula.wrongs[1], message: p.formula.msgs[1], next: "Prüfe die Zeile Komponente für Komponente.", short: p.formula.msgs[1] },
  ])], bewH1[p.id][0](p.chain[3]), "Die dritte Zeile der Beweiskette.", [W("Beweiszeile", "Die Rechnung für alle drei Komponenten.", `${p.chain[1]}=${p.chain[2]}`)]);
  s1.hintRetry = bewH1[p.id][1];
  const rightR = pick(rng, p.reason.rights);
  const s2 = step("Welche Begründung gehört zur Umformung von der zweiten zur dritten Zeile?", [{ t: "math", tex: numberedChain([p.chain[0], `=${p.chain[1]}`, `=${p.chain[2]}`, `=${p.chain[3]}`]), align: "left" }, choiceOf(rng, rightR, shuffle(rng, p.reason.wrongs).slice(0, 2).map((w) => ({ text: w.text, message: w.msg, next: "Was wird von der zweiten zur dritten Zeile verändert?", short: w.msg })))], "Vergleiche die zweite und die dritte Zeile: Was wurde verändert?", rightR, [W("Begründung", rightR, numberedChain([`=${p.chain[1]}`, `=${p.chain[2]}`], 2))]);
  s2.hintRetry = `Vergleiche Zeile 2 und Zeile 3: Wurden Faktoren vertauscht, Klammern ausmultipliziert oder nur umgeklammert?`;
  return { intro: [{ t: "text", parts: ["Zu beweisen ist für Vektoren im Raum:"] }, mt(p.title)], steps: [s1, s2], context: `beweis1-${p.id}` };
}

/** Kärtchen ordnen: items gemischt, answer = Indizes der Zeilen in Zielreihenfolge */
function sortCard(rng: Rng, lines: string[], direction: string): Extract<Content, { t: "sort" }> {
  const strs = lines.map((l) => `$${l}$`);
  for (let t = 0; t < 200; t++) {
    const order = shuffle(rng, strs.map((_, i) => i));
    if (order.some((o, i) => o !== i)) {
      const items = order.map((i) => strs[i]);
      const answer = strs.map((_, tgt) => items.indexOf(strs[tgt]));
      const swap = [...answer]; [swap[1], swap[2]] = [swap[2], swap[1]];
      return { t: "sort", items, answer, direction, mistakes: [{ order: swap, message: "Die ausmultiplizierte Zeile steht noch nicht an der richtigen Stelle: Zuerst die Summe der Komponenten, dann ausmultiplizieren.", next: "Lies die Rechnung von der Behauptung bis zum Ergebnis.", short: "Erst aufschreiben, dann umformen." }] };
    }
  }
  throw new Error("Kärtchen nicht mischbar");
}
function beweisLv2(rng: Rng): Draft | null {
  const [x, y, z] = pick(rng, NM3);
  const X = V(x), Y = V(y), Z = V(z);
  const k = pick(rng, ["sum", "diff", "links", "lin", "linksdiff"] as const);
  let lines: string[], title: string, reasonRight: string;
  if (k === "sum") {
    title = `\\left(${X}+${Y}\\right)\\cdot ${Z}=${X}\\cdot ${Z}+${Y}\\cdot ${Z}`;
    lines = [`\\left(${X}+${Y}\\right)\\cdot ${Z}`, `=${sum3((i) => `\\left(${comp(x, i)}+${comp(y, i)}\\right)${comp(z, i)}`)}`, `=${sum3((i) => `${comp(x, i)}${comp(z, i)}+${comp(y, i)}${comp(z, i)}`)}`, `=\\left(${sum3((i) => `${comp(x, i)}${comp(z, i)}`)}\\right)+\\left(${sum3((i) => `${comp(y, i)}${comp(z, i)}`)}\\right)`, `=${X}\\cdot ${Z}+${Y}\\cdot ${Z}`];
  } else if (k === "diff") {
    title = `\\left(${X}-${Y}\\right)\\cdot ${Z}=${X}\\cdot ${Z}-${Y}\\cdot ${Z}`;
    lines = [`\\left(${X}-${Y}\\right)\\cdot ${Z}`, `=${sum3((i) => `\\left(${comp(x, i)}-${comp(y, i)}\\right)${comp(z, i)}`)}`, `=${sum3((i) => `${comp(x, i)}${comp(z, i)}-${comp(y, i)}${comp(z, i)}`)}`, `=\\left(${sum3((i) => `${comp(x, i)}${comp(z, i)}`)}\\right)-\\left(${sum3((i) => `${comp(y, i)}${comp(z, i)}`)}\\right)`, `=${X}\\cdot ${Z}-${Y}\\cdot ${Z}`];
  } else if (k === "linksdiff") {
    title = `${X}\\cdot\\left(${Y}-${Z}\\right)=${X}\\cdot ${Y}-${X}\\cdot ${Z}`;
    lines = [`${X}\\cdot\\left(${Y}-${Z}\\right)`, `=${sum3((i) => `${comp(x, i)}\\left(${comp(y, i)}-${comp(z, i)}\\right)`)}`, `=${sum3((i) => `${comp(x, i)}${comp(y, i)}-${comp(x, i)}${comp(z, i)}`)}`, `=\\left(${sum3((i) => `${comp(x, i)}${comp(y, i)}`)}\\right)-\\left(${sum3((i) => `${comp(x, i)}${comp(z, i)}`)}\\right)`, `=${X}\\cdot ${Y}-${X}\\cdot ${Z}`];
  } else if (k === "lin") {
    title = `\\left(\\lambda ${X}+\\mu ${Y}\\right)\\cdot ${Z}=\\lambda\\left(${X}\\cdot ${Z}\\right)+\\mu\\left(${Y}\\cdot ${Z}\\right)`;
    lines = [`\\left(\\lambda ${X}+\\mu ${Y}\\right)\\cdot ${Z}`, `=${sum3((i) => `\\left(\\lambda ${comp(x, i)}+\\mu ${comp(y, i)}\\right)${comp(z, i)}`)}`, `=${sum3((i) => `\\lambda ${comp(x, i)}${comp(z, i)}+\\mu ${comp(y, i)}${comp(z, i)}`)}`, `=\\lambda\\left(${sum3((i) => `${comp(x, i)}${comp(z, i)}`)}\\right)+\\mu\\left(${sum3((i) => `${comp(y, i)}${comp(z, i)}`)}\\right)`, `=\\lambda\\left(${X}\\cdot ${Z}\\right)+\\mu\\left(${Y}\\cdot ${Z}\\right)`];
  } else {
    title = `${X}\\cdot\\left(${Y}+${Z}\\right)=${X}\\cdot ${Y}+${X}\\cdot ${Z}`;
    lines = [`${X}\\cdot\\left(${Y}+${Z}\\right)`, `=${sum3((i) => `${comp(x, i)}\\left(${comp(y, i)}+${comp(z, i)}\\right)`)}`, `=${sum3((i) => `${comp(x, i)}${comp(y, i)}+${comp(x, i)}${comp(z, i)}`)}`, `=\\left(${sum3((i) => `${comp(x, i)}${comp(y, i)}`)}\\right)+\\left(${sum3((i) => `${comp(x, i)}${comp(z, i)}`)}\\right)`, `=${X}\\cdot ${Y}+${X}\\cdot ${Z}`];
  }
  reasonRight = pick(rng, ["Das Distributivgesetz der reellen Zahlen.", "Ausmultiplizieren in jeder Komponente (Distributivgesetz der reellen Zahlen)."]);
  const s1 = step("Bringe die Zeilen des Beweises in die richtige Reihenfolge.", [sortCard(rng, lines, "Beginne mit der linken Seite der Behauptung.")], `Beginne mit der linken Seite. Wie schreibst du sie mit ${x}₁, ${x}₂, ${x}₃?`, "Die Zeilen der Beweiskette von oben nach unten.", [W("Beweiskette", "Die Zeilen von der linken zur rechten Seite.", numberedChain(lines))]);
  s1.hintRetry = `Beginne mit der linken Seite. Schreibe sie in der nächsten Zeile komponentenweise aus; die Klammern bleiben zuerst stehen.`;
  const WR2 = [
    { text: "Das Kommutativgesetz der Addition reeller Zahlen.", message: "Die Summanden werden nicht vertauscht, sondern die Klammern werden ausmultipliziert.", short: "Hier wird ausmultipliziert." },
    { text: "Das Skalarprodukt ist eine Zahl, kein Vektor.", message: "Das stimmt, erklärt aber nicht den Umformungsschritt: Hier werden die Klammern ausmultipliziert.", short: "Hier wird ausmultipliziert." },
    { text: "Das Assoziativgesetz der Multiplikation: Die Faktoren werden anders geklammert.", message: "Es wird nicht umgeklammert, sondern ausmultipliziert.", short: "Hier wird ausmultipliziert." },
    { text: "Die Beträge der Vektoren dürfen vertauscht werden.", message: "Beträge kommen in dieser Rechnung nicht vor; die Klammern werden ausmultipliziert.", short: "Hier wird ausmultipliziert." },
  ];
  const s2 = step("Welche Begründung gehört zur Umformung von der zweiten zur dritten Zeile?", [choiceOf(rng, reasonRight, shuffle(rng, WR2).slice(0, 2).map((w) => ({ ...w, next: "Was passiert mit den Klammern zwischen der zweiten und der dritten Zeile?" })))], `Wie werden die Klammern von Zeile 2 zu Zeile 3 aufgelöst?`, reasonRight, [W("Begründung", "Jede Komponente für sich wird ausmultipliziert (Zeile 2 zu Zeile 3).", numberedChain([lines[1], lines[2]], 2))]);
  s2.hintRetry = `Zwischen Zeile 2 und 3 steht vor einer Klammer ein Faktor, der auf beide Summanden wirkt.`;
  return { intro: [{ t: "text", parts: ["Zu beweisen ist für Vektoren im Raum:"] }, mt(title)], steps: [s1, s2], context: `beweis2-${k}` };
}

interface Claim { id: string; from: string; to: string; p: [number, number, number]; q: [number, number, number]; tex: (x: string, y: string, z: string) => [string, string] }
const CLAIMS: Claim[] = [
  { id: "BD-EC", from: "BD", to: "EC", p: [-1, 1, 0], q: [1, 1, -1], tex: () => ["BD", "EC"] },
  { id: "AC-BD", from: "AC", to: "BD", p: [1, 1, 0], q: [-1, 1, 0], tex: () => ["AC", "BD"] },
  { id: "BD-AG", from: "BD", to: "AG", p: [-1, 1, 0], q: [1, 1, 1], tex: () => ["BD", "AG"] },
  { id: "AC-BH", from: "AC", to: "BH", p: [1, 1, 0], q: [-1, 1, 1], tex: () => ["AC", "BH"] },
  { id: "AC-FD", from: "AC", to: "FD", p: [1, 1, 0], q: [-1, 1, -1], tex: () => ["AC", "FD"] },
  { id: "BD-EG", from: "BD", to: "EG", p: [-1, 1, 0], q: [1, 1, 0], tex: () => ["BD", "EG"] },
];
/** Linearkombination als TeX: Koeffizienten (1, 1, −1) mit Namen */
function comb(c: readonly number[], names: readonly string[]): string {
  return c.map((k, i) => (k === 0 ? "" : `${k > 0 ? "+" : "-"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${V(names[i])}`)).join("").replace(/^\+/, "");
}
function beweisLv3(rng: Rng): Draft | null {
  const names = pick(rng, NM3);
  const [x, y, z] = names;
  const cl = pick(rng, CLAIMS);
  const [n1, n2] = cl.tex("", "", "");
  const lines: string[] = [];
  lines.push(`\\overrightarrow{${n1}}=${comb(cl.p, names)},\\quad \\overrightarrow{${n2}}=${comb(cl.q, names)}`);
  lines.push(`\\overrightarrow{${n1}}\\cdot\\overrightarrow{${n2}}=\\left(${comb(cl.p, names)}\\right)\\cdot\\left(${comb(cl.q, names)}\\right)`);
  // Ausmultiplizieren: alle neun Produkte mit Koeffizient ≠ 0
  const terms: string[] = [];
  const diag: number[] = [0, 0, 0];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const co = cl.p[i] * cl.q[j];
    if (co === 0) continue;
    terms.push(`${co > 0 ? "+" : "-"}${V(names[i])}\\cdot ${V(names[j])}`);
    if (i === j) diag[i] += co;
  }
  const tstr = terms.join("").replace(/^\+/, "");
  lines.push(`=${tstr}`);
  const dTerms = [0, 1, 2].filter((i) => diag[i] !== 0).map((i) => `${diag[i] > 0 ? "+" : "-"}${Math.abs(diag[i]) === 1 ? "" : Math.abs(diag[i])}\\left|${V(names[i])}\\right|^{2}`).join("").replace(/^\+/, "");
  lines.push(`=${dTerms}`);
  lines.push("=0");
  const claimTex = `\\overrightarrow{${n1}}\\perp\\overrightarrow{${n2}}`;
  void x; void y; void z;
  const FIG: Record<string, V3> = { A: [0, 0, 0], B: [2, 0, 0], C: [2, 2, 0], D: [0, 2, 0], E: [0, 0, 3], F: [2, 0, 3], G: [2, 2, 3], H: [0, 2, 3] };
  const fig = space({ segments: box3([0, 0, 0], [2, 2, 3]), points: Object.keys(FIG).map((n) => ({ at: FIG[n], label: n })) });
  if (!spaceOk(fig as never)) return null;
  const s1 = step("Bringe die Zeilen des Beweises in die richtige Reihenfolge.", [sortCard(rng, lines, "Beginne mit den Vektoren, die gebraucht werden.")], `Beginne mit den Vektoren ${n1} und ${n2}. Wie drückst du sie durch ${names[0]}, ${names[1]} und ${names[2]} aus?`, "Die Zeilen der Beweiskette von oben nach unten.", [W("Beweiskette", "Von den Vektoren bis zur Null.", numberedChain(lines))]);
  s1.hintRetry = `Die erste Zeile nennt ${n1} und ${n2} als Linearkombination. In der zweiten Zeile setzt du diese Ausdrücke in das Skalarprodukt ein.`;
  const r2 = pick(rng, ["Die Kanten stehen paarweise senkrecht aufeinander.", "Die Kanten stehen paarweise senkrecht: Die gemischten Skalarprodukte sind 0."]);
  const WR3a = [
    { text: "Die Kanten sind gleich lang, deshalb ist jedes gemischte Produkt 0.", message: "Die gleiche Länge erklärt nicht, dass die gemischten Produkte 0 sind; dafür braucht man rechte Winkel.", short: "Dafür braucht man rechte Winkel." },
    { text: "Das Skalarprodukt ist im Raum immer 0, wenn die Vektoren Kanten sind.", message: `Ein Skalarprodukt ist nur bei senkrechten Vektoren 0; ${names[0]} · ${names[0]} ist zum Beispiel nicht 0.`, short: "Nur senkrechte Vektoren haben Skalarprodukt 0." },
    { text: "Die Kanten sind parallel zueinander, deshalb heben sich die Produkte auf.", message: "Parallele Vektoren haben ein Skalarprodukt ungleich 0 (außer o); hier stehen die Kanten senkrecht.", short: "Die Kanten stehen senkrecht, nicht parallel." },
  ];
  const s2 = step(`Warum verschwinden die gemischten Produkte (zum Beispiel ${names[0]} · ${names[1]} mit zwei verschiedenen Kanten)?`, [choiceOf(rng, r2, shuffle(rng, WR3a).slice(0, 2).map((w) => ({ ...w, next: "Wann ist ein Skalarprodukt zweier Vektoren, die nicht der Nullvektor sind, gleich 0?" })))], "Wann ist das Skalarprodukt zweier Vektoren, die nicht der Nullvektor sind, gleich 0?", r2, [W("Rechte Winkel", "Im Quader stehen die Kanten an einer Ecke senkrecht aufeinander.", `${V(names[0])}\\cdot ${V(names[1])}=${V(names[0])}\\cdot ${V(names[2])}=${V(names[1])}\\cdot ${V(names[2])}=0`)]);
  s2.hintRetry = `Prüfe zwei verschiedene Kanten an einer Ecke: Welchen Winkel schließen sie ein, und was folgt für ihr Skalarprodukt?`;
  const r3 = pick(rng, [`Die Grundfläche ist ein Quadrat: |${names[0]}| = |${names[1]}|.`, `Die Grundfläche ist ein Quadrat: |${names[0]}| = |${names[1]}|, also |${names[0]}|² − |${names[1]}|² = 0.`]);
  const WR3b = [
    { text: `Die Höhe ist beliebig: |${names[2]}| spielt keine Rolle.`, message: `Die Höhe |${names[2]}| kommt in der Rechnung gar nicht vor; die Null entsteht aus den gleichen Kantenlängen der Grundfläche.`, short: "Die Grundfläche ist ein Quadrat." },
    { text: "Jedes Quadrat eines Betrags ist 0.", message: "Ein Betrag ist nur beim Nullvektor 0.", short: "Zwei Beträge sind gleich." },
    { text: `Die Beträge der Kanten ${names[0]} und ${names[1]} sind beide gleich 1.`, message: "Die Kanten haben nicht den Betrag 1; entscheidend ist nur, dass beide gleich lang sind.", short: "Die Kanten sind gleich lang." },
  ];
  const s3 = step("Warum ist die Differenz der Quadrate der Beträge gleich 0?", [choiceOf(rng, r3, shuffle(rng, WR3b).slice(0, 2).map((w) => ({ ...w, next: "Welche Kanten haben die Beträge, die in der vorletzten Zeile stehen?" })))], "Welche Kanten gehören zu den Beträgen in der vorletzten Zeile?", r3, [W("Gleiche Kantenlängen", "Die Grundfläche ABCD ist ein Quadrat.", `\\left|${V(names[0])}\\right|=\\left|${V(names[1])}\\right|\\ \\Rightarrow\\ ${dTerms}=0`)]);
  s3.hintRetry = `In der vorletzten Zeile stehen die Beträge der beiden Grundkanten. Vergleiche sie mit den Seiten der quadratischen Grundfläche.`;
  const intro: Content[] = [{ t: "text", parts: [`Der Quader ABCDEFGH hat eine quadratische Grundfläche ABCD und rechte Winkel an allen Kanten. Es sei ${names[0]} = AB, ${names[1]} = AD und ${names[2]} = AE. Zu zeigen ist:`] }, mt(claimTex), fig];
  void claimTex;
  return { intro, steps: [s1, s2, s3], context: `beweis3-${cl.id}` };
}
reg("skalar-beweis", beweisLv1, beweisLv2, beweisLv3);
void colTxt; void mulV; void texPt;
