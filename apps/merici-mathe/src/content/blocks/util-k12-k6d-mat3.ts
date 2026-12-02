// Jahrgang 12/13 · Streifzug Kapitel 6 (Datei k12-k6d): Dreidimensionale Bildbearbeitung mit 3×3-Matrizen:
// matrix3-vektor, matrix3-streckung-spiegelung, matrix3-drehung, matrix3-projektion-koordinatenebene.
// Siehe scratchpad q/DESIGN-KAP6.md, Streifzug. Drehsinn: mathematisch positiv (Blick von der Spitze der Achse auf den Ursprung).

import type { BlockDef, Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, regIn, vecInput, ptInput, text, step, rotMat, reflMat, matVec, COORD_PLANES, isCollinear, subV, isZeroV, type CoordPlane } from "./util-k12-k6";

import { NONINV, MSG } from "./util-k12-k6d-reasons";
import { taskFigs, turnArrow, workedFigT, type P3 } from "./util-k12-k6-skizze";
import { mixChoice, ynFixed, fixedChoice, matInput, D$, vT, cl, fm, tn, tp, kl, shuffle, pick, coin, randInt, retry, mx, mt, texVec, texMat, type Mat, type V3, type Wrong } from "./util-k12-k6d";

export const mat3Blocks: BlockDef[] = [];
const reg = regIn(mat3Blocks);

const pcol = (x: readonly string[]) => `\\begin{pmatrix}${x.join("\\\\")}\\end{pmatrix}`;
/** Zeilenprodukte; Summanden mit Faktor 0 entfallen (eine Zeile aus Nullen ergibt 0) */
const prodRows = (M: Mat, p: readonly number[]) => M.map((r) => { const t = r.map((x, j) => (x === 0 ? null : `${tp(x)}\\cdot ${tp(p[j])}`)).filter((x): x is string => x !== null); return t.length ? t.join("+") : "0"; });
/** Matrix mal Vektor als Lösungsweg: Faktoren, Zeilenprodukte, Ergebnis */
function mvWorked(M: Mat, p: readonly number[], name = "\\vec{p}\\,'") {
  const res = matVec(M, p);
  return W("Matrix mal Vektor", "Zeile mal Spalte: Jede Zeile der Matrix wird mit dem Vektor multipliziert.", `\\begin{aligned}${name}&=${texMat(M)}\\cdot ${texVec(p)}\\\\&=${pcol(prodRows(M, p))}\\\\&=${texVec(res)}\\end{aligned}`);
}
const nz = (rng: Rng, lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v !== 0 ? v : null; });
const randP = (rng: Rng, lo = -3, hi = 4): V3 => retry(() => { const v: V3 = [randInt(rng, lo, hi), randInt(rng, lo, hi), randInt(rng, lo, hi)]; return v.filter((x) => x === 0).length <= 1 ? v : null; });
/** Zeile mit Einträgen ungleich 0 (die erste, falls es keine gibt): dort beginnt der Tipp */
const firstRow = (M: Mat) => Math.max(0, M.findIndex((r) => r.some((x) => x !== 0)));
const ptTxt = (p: readonly number[]) => `(${p.map(fm).join(" | ")})`;
const mvHint = (M: Mat, p: readonly number[]) => `Setze den Punkt ${ptTxt(p)} in $M=${texMat(M)}$ ein: Welche Produkte stehen in der ${["ersten", "zweiten", "dritten"][firstRow(M)]} Zeile?`;
/** Bildvektor-Eingabe M·p = (☐ ☐ ☐) mit Fehlvektoren */
function imgInput(M: Mat, p: readonly number[], wrongs: Wrong[] = [], lead = ""): Content {
  const res = matVec(M, p);
  const colWrong: Wrong = { v: M.map((_, i) => cl(M.reduce((s, row, j) => s + row[i] * p[j], 0))), message: "Du hast Spalten statt Zeilen der Matrix mit dem Vektor multipliziert: Jede Zeile der Matrix wird mit dem Vektor multipliziert (Zeile mal Spalte).", next: "Rechne Zeile für Zeile." };
  return vecInput(res, { lead: `${lead}${texMat(M)}\\cdot ${texVec(p)}=`, wrongs: [...wrongs, colWrong], width: 3 });
}
/** Erster Rechenschritt für eine Matrix-Vektor-Aufgabe: erste Zeile mit Einträgen, ohne das Ergebnis zu nennen. */
const ORD = ["erste", "zweite", "dritte"];
/** Negative Zahlen mit einfachem Minuszeichen, damit sie wie in der Aufgabe und nicht wie im Lösungstext aussehen. */
function imgRetry(M: Mat, p: readonly number[]): string | null {
  for (let i = 0; i < 3; i++) {
    const parts = M[i].flatMap((x, j) => (x === 0 ? [] : [`${kl(x)} · ${kl(p[j])}`]));
    if (parts.length) return `Rechne die ${ORD[i]} Zeile: ${parts.join(" + ")}. Verfahre mit den beiden anderen Zeilen genauso.`;
  }
  return null;
}
/** Erste Spalte einer Matrix als Zahlen; danach die übrigen Spalten. */
const colRetry = (M: Mat) => `Die erste Spalte ist das Bild von e₁ = (1 | 0 | 0)ᵀ, hier ${ptTxt(M.map((r) => r[0]))}ᵀ. Bestimme genauso die Bilder von e₂ und e₃ und schreibe sie als zweite und dritte Spalte.`;

// ===========================================================================
// 1. matrix3-vektor

const ID: Mat = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const ZERO: Mat = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
const NEGID: Mat = [[-1, 0, 0], [0, -1, 0], [0, 0, -1]];
const diag = (d: readonly number[]): Mat => [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? d[i] : 0)));
function mvL1(rng: Rng): Draft | null {
  const kind = pick(rng, ["id", "zero", "neg"] as const);
  const M = kind === "id" ? ID : kind === "zero" ? ZERO : NEGID;
  const P = randP(rng, -3, 4);
  const t0 = ["Jeder Punkt wird auf sich selbst abgebildet.", "Jeder Punkt wird auf den Ursprung abgebildet.", "Jeder Punkt wird am Ursprung gespiegelt."];
  const idx = kind === "id" ? 0 : kind === "zero" ? 1 : 2;
  const intro: Content[] = [mt(`M=${texMat(M)}`)];
  const s1 = step("Welche Abbildung beschreibt diese Matrix?", [...intro, mixChoice(rng, { text: t0[idx] }, t0.filter((_, i) => i !== idx).map((t) => ({ text: t, message: "Probiere die Matrix an einem Punkt aus: Was passiert mit P(1 | 2 | 3)?", next: "Rechne Zeile mal Spalte." })))], `Rechne $M=${texMat(M)}\\cdot(1 | 2 | 3)$ nach: Bleibt der Punkt, wird er 0 oder sein Gegenvektor?`, t0[idx], [W("Beispiel", "Die Matrix mal (1 | 2 | 3).", `${texMat(M)}\\cdot ${texVec([1, 2, 3])}=${texVec(matVec(M, [1, 2, 3]))}`)]);
  const wr: Wrong[] = [ID, ZERO, NEGID].filter((m) => m !== M).map((m) => ({ v: matVec(m, P), message: "Dieser Vektor gehört zu einer anderen Matrix: Rechne Zeile mal Spalte mit der gegebenen Matrix." }));
  const s2 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), imgInput(M, P, wr)], mvHint(M, P), `P′(${matVec(M, P).map(fm).join(" | ")})`, [mvWorked(M, P)]);
  const rt = imgRetry(M, P); if (rt) s2.hintRetry = rt;
  return { intro: [], steps: [s1, s2], context: `mv1-${kind}` };
}
interface Diag { d: V3; desc: string; wrongs: string[] }
const AXN = ["x₁", "x₂", "x₃"];
function mkDiag(rng: Rng): Diag | null {
  const kind = pick(rng, ["zentr", "spiegel", "achse"] as const);
  if (kind === "zentr") {
    const k = pick(rng, [2, 3, 4, -2]);
    const ax = randInt(rng, 0, 2);
    return { d: [k, k, k], desc: `Streckung mit dem Faktor ${fm(k)} vom Ursprung aus`, wrongs: [`Streckung mit dem Faktor ${fm(k)} nur in ${AXN[ax]}-Richtung`, `Spiegelung an der ${COORD_PLANES[ax].name}`, `Streckung mit dem Faktor ${fm(k)} und anschließende Spiegelung am Ursprung`] };
  }
  if (kind === "spiegel") {
    const ax = randInt(rng, 0, 2);
    const d: V3 = [1, 1, 1]; d[ax] = -1;
    const other = [0, 1, 2].filter((x) => x !== ax);
    const pl = (i: number) => AXN[[0, 1, 2].filter((x) => x !== i)[0]] + AXN[[0, 1, 2].filter((x) => x !== i)[1]] + "-Ebene";
    return { d, desc: `Spiegelung an der ${pl(ax)}`, wrongs: [`Spiegelung an der ${pl(other[0])}`, `Spiegelung an der ${pl(other[1])}`, "Spiegelung am Ursprung"] };
  }
  const ax = randInt(rng, 0, 2);
  const k = pick(rng, [2, 3, 4, -2]);
  const d: V3 = [1, 1, 1]; d[ax] = k;
  const o = [0, 1, 2].filter((x) => x !== ax);
  return { d, desc: `Streckung mit dem Faktor ${fm(k)} in ${AXN[ax]}-Richtung`, wrongs: [`Streckung mit dem Faktor ${fm(k)} in ${AXN[o[0]]}-Richtung`, `Streckung mit dem Faktor ${fm(k)} in ${AXN[o[1]]}-Richtung`, `Streckung mit dem Faktor ${fm(k)} vom Ursprung aus`] };
}
function mvL2(rng: Rng): Draft | null {
  const g = mkDiag(rng);
  if (!g) return null;
  const M = diag(g.d);
  const P = randP(rng, -3, 4);
  if (P.some((x) => x === 0)) return null;
  const wr: Wrong[] = [{ v: P, message: "Das ist der Ausgangspunkt: Multipliziere jede Koordinate mit dem Diagonalelement der Matrix.", next: "Zeile mal Spalte." }];
  const s1 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), imgInput(M, P, wr)], mvHint(M, P), `P′(${matVec(M, P).map(fm).join(" | ")})`, [mvWorked(M, P)]);
  const rt = imgRetry(M, P); if (rt) s1.hintRetry = rt;
  const s2 = step("Was bewirkt die Matrix?", [mt(`M=${texMat(M)}`), mixChoice(rng, { text: g.desc }, g.wrongs.map((t) => ({ text: t, message: "Probiere die Matrix an einem Punkt aus und vergleiche mit der Beschreibung.", next: "Welche Koordinaten ändern sich, welche bleiben?" })))], `Die Diagonale enthält ${g.d.map(fm).join(" | ")}: Womit wird jede Koordinate multipliziert?`, g.desc, [W("Wirkung", "Die Diagonalelemente sagen, womit die Koordinaten multipliziert werden.", `${texMat(M)}\\cdot ${texVec([1, 2, 3])}=${texVec(matVec(M, [1, 2, 3]))}`)]);
  return { intro: [], steps: [s1, s2], context: `mv2-${g.d.join("_")}` };
}
function mvL3(rng: Rng): Draft | null {
  const M: Mat = [0, 1, 2].map(() => [0, 1, 2].map(() => (coin(rng, 0.3) ? 0 : pick(rng, [-2, -1, 1, 2, 3]))));
  if (M.some((r) => r.filter((x) => x !== 0).length < 2)) return null;
  const P = randP(rng, -3, 3);
  if (P.some((x) => x === 0)) return null;
  const res = matVec(M, P);
  const rowW = [0, 1, 2].map((i) => {
    const parts = M[i].map((x, j) => `${tp(x)}\\cdot ${tp(P[j])}`);
    const prods = parts.join("+");
    const prodsBr = prods.length > 62 ? `${parts[0]}+${parts[1]}\\\\&\\quad+${parts[2]}` : prods;
    return W(`Zeile ${i + 1}`, "Die Zeile mit dem Vektor multiplizieren.", `\\begin{aligned}x_${i + 1}'&=${prodsBr}\\\\&=${tn(res[i])}\\end{aligned}`);
  });
  const s1 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), imgInput(M, P)], `Welche drei Produkte stehen in der ersten Zeile von $M=${texMat(M)}$?`, `P′(${res.map(fm).join(" | ")})`, rowW);
  const rt = imgRetry(M, P); if (rt) s1.hintRetry = rt;
  const steps = [s1];
  return { intro: [], steps, context: `mv3-${M.flat().join("")}` };
}
reg("matrix3-vektor", mvL1, mvL2, mvL3);

// ===========================================================================
// 2. matrix3-streckung-spiegelung

/** Wrongs für Matrixfelder: Diagonale falsch (1 statt Wert), Nebendiagonale ≠ 0 */
function diagWrongs(M: Mat, hint: string): (readonly [number, number, number, string, string?, string?, string?])[] {
  const out: [number, number, number, string, string?, string?, string?][] = [];
  M.forEach((row, i) => row.forEach((x, j) => {
    if (i === j) {
      if (x !== 1) out.push([i, j, 1, hint, "Auf der Diagonalen steht der Faktor, mit dem die zugehörige Koordinate multipliziert wird.", "Diagonale", "Diagonalmatrix: Jede Koordinate wird mit ihrem Diagonaleintrag multipliziert."]);
      out.push([i, j, -x, "Prüfe das Vorzeichen dieses Eintrags.", "Das Vorzeichen entscheidet über die Richtung der Abbildung.", "Vorzeichen", "Bei einer Spiegelung wechselt die gespiegelte Koordinate das Vorzeichen."]);
    }
    else if (x === 0) out.push([i, j, M[i][i], "Außerhalb der Diagonale steht 0: Jede Koordinate wird nur mit ihrem eigenen Faktor multipliziert.", "Eine Diagonalmatrix mischt die Koordinaten nicht.", "Nebendiagonale", "Nur die Diagonale ist besetzt."]);
  }));
  return out;
}
const OPOINT: Mat = NEGID;
function ssL1(rng: Rng): Draft | null {
  const k = pick(rng, [2, 3, 4, 5, -2, -3, 0.5]);
  const M = diag([k, k, k]);
  const P: V3 = k === 0.5 ? [2 * nz(rng, -2, 3), 2 * nz(rng, -2, 3), 2 * nz(rng, -2, 3)] : [nz(rng, -3, 4), nz(rng, -3, 4), nz(rng, -3, 4)];
  const kt = k === 0.5 ? "mit dem Faktor 0,5 (Verkleinerung)" : `mit dem Faktor ${fm(k)}`;
  const intro: Content[] = [text(`Eine zentrische Streckung ${kt} (Zentrum im Ursprung) wird durch eine Matrix M beschrieben.`)];
  const s1 = step("Gib die Matrix M der Streckung an.", [...intro, matInput(M, { lead: "M=", wrongs: diagWrongs(M, `Die Diagonale enthält den Streckfaktor ${fm(k)}, nicht 1.`) })], `Jede Koordinate wird mit ${fm(k)} multipliziert. Welche Einträge hat M dann außerhalb der Diagonale?`, `$M=${texMat(M)}$`, [W("Matrix", "Jede Koordinate wird mit dem Streckfaktor multipliziert.", `M=${texMat(M)}`)]);
  s1.hintRetry = colRetry(M);
  const s2 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), imgInput(M, P)], mvHint(M, P), `P′(${matVec(M, P).map(fm).join(" | ")})`, [mvWorked(M, P)]);
  const rt2 = imgRetry(M, P); if (rt2) s2.hintRetry = rt2;
  return { intro: [], steps: [s1, s2], context: `ss1-${k}` };
}
function ssL2(rng: Rng): Draft | null {
  const kind = pick(rng, [0, 1, 2, 3]);
  let M: Mat, name: string;
  if (kind === 3) { M = OPOINT; name = "Spiegelung am Ursprung"; }
  else { const pl = COORD_PLANES[kind]; M = reflMat(pl.id as CoordPlane); name = `Spiegelung an der ${pl.name}`; }
  const P = randP(rng, -3, 4);
  if (P.some((x) => x === 0)) return null;
  const intro: Content[] = [text(`Eine ${name} wird durch eine Matrix M beschrieben.`)];
  const s1 = step("Gib die Matrix M der Spiegelung an.", [...intro, matInput(M, { lead: "M=", wrongs: diagWrongs(M, "Bei einer Spiegelung bleiben Koordinaten, die nicht in die gespiegelte Richtung zeigen, unverändert (Faktor 1).") })], kind === 3 ? "Bei der Punktspiegelung wird jede Koordinate mit −1 multipliziert. Welche Einträge hat M dann außerhalb der Diagonalen?" : `Bei der ${name} bleiben zwei Koordinaten gleich. Welche Einträge der Diagonalen sind deshalb 1, welcher bekommt ein Minus?`, `$M=${texMat(M)}$`, [W("Matrix", kind === 3 ? "Alle Koordinaten werden mit −1 multipliziert." : "Eine Koordinate wird mit −1 multipliziert, die anderen mit 1.", `M=${texMat(M)}`)]);
  s1.hintRetry = colRetry(M);
  const s2 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), imgInput(M, P)], mvHint(M, P), `P′(${matVec(M, P).map(fm).join(" | ")})`, [mvWorked(M, P)]);
  const rt2 = imgRetry(M, P); if (rt2) s2.hintRetry = rt2;
  return { intro: [], steps: [s1, s2], context: `ss2-${kind}` };
}
const texMatTxt = (M: Mat): string => `diag(${[0, 1, 2].map((i) => fm(M[i][i])).join(", ")})`;
function ssL3(rng: Rng): Draft | null {
  const variant = coin(rng) ? "reihe" : "gerade";
  const k = pick(rng, [2, 3, -2]);
  const pk = randInt(rng, 0, 2);
  const R = reflMat(COORD_PLANES[pk].id as CoordPlane);
  const M = R.map((row) => row.map((x) => cl(x * k)));
  if (variant === "reihe") {
    const P = randP(rng, -3, 4);
    if (P.some((x) => x === 0)) return null;
    const intro: Content[] = [text(`Zuerst wird mit dem Faktor ${fm(k)} gestreckt (Zentrum Ursprung), dann an der ${COORD_PLANES[pk].name} gespiegelt. Beide Abbildungen zusammen werden durch eine Matrix M beschrieben.`)];
    const s1 = step("Gib die Matrix M der Hintereinanderausführung an.", [...intro, matInput(M, { lead: "M=", wrongs: diagWrongs(M, "Prüfe: Jeder Eintrag auf der Diagonale ist der Streckfaktor, bei der gespiegelten Koordinate mit Minus.") })], `Erst mit ${fm(k)} strecken, dann eine Koordinate spiegeln: Welches Vorzeichen hat der Eintrag dieser Koordinate?`, `$M=${texMat(M)}$`, [W("Hintereinanderausführung", "Erst mit dem Faktor multiplizieren, dann das Vorzeichen einer Koordinate wechseln.", `M=${texMat(R)}\\cdot ${texMat(diag([k, k, k]))}=${texMat(M)}`)]);
    s1.hintRetry = colRetry(M);
    const s2 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), imgInput(M, P)], mvHint(M, P), `P′(${matVec(M, P).map(fm).join(" | ")})`, [mvWorked(M, P)]);
    const rt2 = imgRetry(M, P); if (rt2) s2.hintRetry = rt2;
    const Q = randP(rng, -3, 4);
    if (Q.some((x) => x === 0) || Q.join() === P.join()) return null;
    const s3 = step("Berechne den Bildpunkt von Q.", [text(`Q(${Q.map(fm).join(" | ")})`), imgInput(M, Q)], mvHint(M, Q), `Q′(${matVec(M, Q).map(fm).join(" | ")})`, [mvWorked(M, Q, "\\vec{q}\\,'")]);
    const rt3 = imgRetry(M, Q); if (rt3) s3.hintRetry = rt3;
    return { intro: [], steps: [s1, s2, s3], context: `ss3r-${k}-${pk}` };
  }
  // Bildgerade
  const p = randP(rng, -3, 4);
  const wantPar = coin(rng);
  // M = k · Spiegelung an einer Koordinatenebene: u′ ∥ u genau dann, wenn u_pk = 0 oder u nur die pk-Komponente hat
  const u = retry(() => {
    const v: V3 = [randInt(rng, -2, 2), randInt(rng, -2, 2), randInt(rng, -2, 2)];
    if (isZeroV(v)) return null;
    const onlyPk = v.every((x, i) => i === pk || x === 0);
    const par = v[pk] === 0 || onlyPk;
    return par === wantPar ? v : null;
  });
  const pu = matVec(M, p), uu = matVec(M, u);
  const par = isCollinear(u, uu);
  if (par !== wantPar) return null;
  const gTex = `g\\colon\\ \\vec{x}=${texVec(p)}+t\\cdot ${texVec(u)}`;
  const intro: Content[] = [text("Die Gerade g wird mit der Matrix M abgebildet:"), mt(`M=${texMat(M)}`), mt(gTex)];
  const s12 = step("Berechne den Stützvektor und den Richtungsvektor der Bildgeraden g′.", [...intro, mx().t("\\vec{p}\\,'=").col(pu, { wrongs: [{ v: p, message: "Das ist der Stützvektor von g: Bilde ihn mit der Matrix ab.", next: "Zeile mal Spalte." }], width: 3 }).t("\\qquad \\vec{u}\\,'=").col(uu, { wrongs: [{ v: u, message: "Das ist der Richtungsvektor von g: Bilde ihn mit der Matrix ab.", next: "Zeile mal Spalte." }], width: 3 }).done()], `Was ergibt die ${["erste", "zweite", "dritte"][firstRow(M)]} Zeile von $M$ für den Stützvektor ${ptTxt(p)}ᵀ?`, `p′ = ${vT(pu)}, u′ = ${vT(uu)}`, [mvWorked(M, p, "\\vec{p}\\,'"), mvWorked(M, u, "\\vec{u}\\,'")]);
  const parts12 = M[0].flatMap((x, j) => (x === 0 ? [] : [`${kl(x)} · ${kl(p[j])}`])).join(" + ");
  s12.hintRetry = `Beginne beim Stützvektor mit ${parts12} für die erste Koordinate. Rechne die zweite und dritte Koordinate genauso, dann den Richtungsvektor.`;
  const s3 = step("Ist g′ parallel zu g?", [...intro, ynFixed(par, par ? "Der Bildrichtungsvektor ist ein Vielfaches des ursprünglichen: Die Geraden sind parallel." : "Der Bildrichtungsvektor ist kein Vielfaches des ursprünglichen: Die Geraden sind nicht parallel.", "Vergleiche u′ mit u.")], "Prüfe, ob u′ ein Vielfaches von u ist: Gibt es eine Zahl k mit u′ = k · u?", par ? "ja" : "nein", [W("Vergleich", par ? "u′ ist ein Vielfaches von u." : "u′ ist kein Vielfaches von u.", `\\vec{u}\\,'=${texVec(uu)}${par ? "\\ \\text{ist ein Vielfaches von}" : "\\ \\text{ist kein Vielfaches von}"}\\ \\vec{u}=${texVec(u)}`)]);
  return { intro: [], steps: [s12, s3], context: `ss3g-${k}-${pk}-${par}` };
}
reg("matrix3-streckung-spiegelung", ssL1, ssL2, ssL3);

// ===========================================================================
// 3. matrix3-drehung

const DEGS = [90, 180] as const;
const rotName = (axis: 1 | 2 | 3, deg: number) => `Drehung um die x${["₁", "₂", "₃"][axis - 1]}-Achse um ${deg}°`;
const ROTN = "Drehsinn: gegen den Uhrzeigersinn, wenn man von der Spitze der Drehachse auf den Ursprung blickt.";
function rotWrongs(M: Mat): (readonly [number, number, number, string, string?, string?, string?])[] {
  const out: [number, number, number, string, string?, string?, string?][] = [];
  M.forEach((row, i) => row.forEach((x, j) => {
    if (x !== 0) out.push([i, j, -x, "Prüfe das Vorzeichen: Probiere die Matrix an einem Punkt aus.", "Das Vorzeichen folgt aus dem Drehsinn; prüfe es an einem Einheitsvektor.", "Vorzeichen", "Drehsinn: gegen den Uhrzeigersinn von der Achse aus gesehen."]);
    else out.push([i, j, 1, "Hier steht 0: Probiere die Matrix an einem Punkt aus.", "Die Spalten der Matrix sind die Bilder der Einheitsvektoren; manche bleiben 0.", "Nullstelle", "Einheitsvektoren mit M abbilden und die Spalten ablesen."]);
  }));
  return out;
}
/**
 * Drehbild: Koordinatensystem mit Drehpfeil(en) um die Drehachse(n) (Drehsinn, nahe der Achsenspitze), dazu Punkte mit Ortsvektor
 * (z. B. P). Bildpunkte nur, wenn ausdrücklich übergeben (Lösungsweg). Die Achsen reichen über alle Punkte hinaus.
 */
function rotScene(turns: { axis: 1 | 2 | 3; label?: string; color?: "g3" | "coral" }[], pts: { at: V3; label: string; vec?: boolean; color?: "g1" | "g3" | "coral" }[]) {
  const m = Math.max(3, ...pts.flatMap((p) => p.at.map((x) => Math.abs(x))));
  const L = Math.ceil(m) + 1;
  const segs = turns.flatMap((t) => {
    // Pfeil auf der Seite der Achse, auf der kein Punkt in der Nähe liegt (der Drehsinn ist überall gleich)
    const near = (sPos: number) => Math.min(9, ...pts.map((p) => Math.hypot(...p.at.map((x, k) => (k === t.axis - 1 ? x - sPos : x)))));
    // Drehpfeil immer auf der positiven Seite der Achse (Text: „von der Spitze der Drehachse“), groß genug für den Drehsinn;
    // liegt dort ein Punkt, rückt er näher zum Ursprung
    const r = Math.max(1.2, 0.3 * L);
    // nicht an der Achsenspitze (dort überdeckte er Striche und Pfeil der Achse)
    const sAt = [0.7 * L, 0.5 * L, L - 0.4].find((x) => near(x) >= r + 0.6) ?? 0.7 * L;
    const arc: { from: P3; to: P3; color: string; arrow?: boolean; label?: string }[] = turnArrow(t.axis - 1, sAt, r, 270, t.color ?? "g3", true);
    if (t.label) arc[Math.floor(arc.length / 2)] = { ...arc[Math.floor(arc.length / 2)], label: t.label };
    return arc as ReturnType<typeof turnArrow>;
  });
  return {
    axes: { pos: [L, L, L] as P3, neg: [L - 0.5, L - 0.5, L - 0.5] as P3 },
    segments: segs,
    points: pts.map((p) => ({ at: p.at, label: p.label, ...(p.color ? { color: p.color } : {}) })),
    vectors: pts.filter((p) => p.vec).map((p) => ({ v: p.at, color: p.color ?? ("g1" as const) })),
  };
}
function drL1(rng: Rng): Draft | null {
  const axis = pick(rng, [1, 2, 3] as const), deg = pick(rng, DEGS);
  const M = rotMat(axis, deg);
  const P = randP(rng, -3, 4);
  if (P.some((x) => x === 0)) return null;
  const ax = ["x₁", "x₂", "x₃"][axis - 1];
  const intro: Content[] = [text(`${rotName(axis, deg)}. ${ROTN}`)];
  const s1 = step("Gib die Matrix D der Drehung an.", [...intro, ...taskFigs(rotScene([{ axis }], [])), matInput(M, { lead: "D=", wrongs: rotWrongs(M) })], `Bei einer Drehung um die ${ax}-Achse bleibt die ${ax}-Koordinate unverändert; die beiden anderen Koordinaten drehen sich in ihrer Ebene. Probiere die Einheitsvektoren aus.`, `$D=${texMat(M)}$`, [W("Matrix", `Die Spalten der Matrix sind die Bilder der Einheitsvektoren.`, `D=${texMat(M)}`)]);
  s1.hintRetry = colRetry(M);
  const s2 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), ...taskFigs(rotScene([{ axis }], [{ at: P, label: "P", vec: true }])), imgInput(M, P)], mvHint(M, P), `P′(${matVec(M, P).map(fm).join(" | ")})`, [mvWorked(M, P), ...workedFigT("Kontrolle im Bild", "P und sein Bildpunkt P′; das Bild lässt sich drehen.", rotScene([{ axis }], [{ at: P, label: "P", vec: true }, { at: matVec(M, P) as V3, label: "P′", vec: true, color: "g3" }]))]);
  const rt = imgRetry(M, P); if (rt) s2.hintRetry = rt;
  return { intro: [], steps: [s1, s2], context: `dr1-${axis}-${deg}` };
}
function drL2(rng: Rng): Draft | null {
  const axis = pick(rng, [1, 2, 3] as const), deg = pick(rng, DEGS);
  const M = rotMat(axis, deg);
  const P: V3 = shuffle(rng, [1, 2, 3]).map((x) => (coin(rng) ? x : -x)) as V3;
  const Pp = matVec(M, P);
  const Q = randP(rng, -3, 4);
  if (Q.some((x) => x === 0)) return null;
  const all: { axis: 1 | 2 | 3; deg: 90 | 180 }[] = [];
  ([1, 2, 3] as const).forEach((a) => DEGS.forEach((d) => all.push({ axis: a, deg: d })));
  const others = shuffle(rng, all.filter((o) => !(o.axis === axis && o.deg === deg) && matVec(rotMat(o.axis, o.deg), P).join() !== Pp.join())).slice(0, 3);
  if (others.length < 3) return null;
  const intro: Content[] = [text(`Eine Drehung um eine Koordinatenachse (um 90° oder 180°) bildet P(${P.map(fm).join(" | ")}) auf P′(${Pp.map(fm).join(" | ")}) ab. ${ROTN}`)];
  const s1 = step("Welche Drehung ist das?", [...intro, mixChoice(rng, { text: rotName(axis, deg) }, others.map((o) => ({ text: rotName(o.axis, o.deg), message: `Diese Drehung bildet P auf (${matVec(rotMat(o.axis, o.deg), P).map(fm).join(" | ")}) ab, nicht auf P′.`, next: "Welche Koordinate bleibt gleich? Das ist die Drehachse." })))], `P(${P.map(fm).join(" | ")}) und P′(${Pp.map(fm).join(" | ")}): Welche Koordinate ist gleich geblieben?`, rotName(axis, deg), [W("Drehachse", "Die unveränderte Koordinate gehört zur Drehachse; die anderen beiden drehen sich.", `${texMat(M)}\\cdot ${texVec(P)}=${texVec(Pp)}`), ...workedFigT("Kontrolle im Bild", "Drehpfeil um die Drehachse, P und P′; das Bild lässt sich drehen.", rotScene([{ axis }], [{ at: P, label: "P", vec: true }, { at: Pp as V3, label: "P′", vec: true, color: "g3" }]))]);
  const s2 = step("Wende dieselbe Drehung auf Q an.", [text(`Q(${Q.map(fm).join(" | ")})`), imgInput(M, Q)], `Setze $Q(${Q.map(tn).join(" \\mid ")})$ in die Matrix dieser Drehung ein: Welche Koordinate bleibt gleich, welche wechseln das Vorzeichen?`, `Q′(${matVec(M, Q).map(fm).join(" | ")})`, [mvWorked(M, Q, "\\vec{q}\\,'")]);
  const rt = imgRetry(M, Q); if (rt) s2.hintRetry = rt;
  return { intro: [], steps: [s1, s2], context: `dr2-${axis}-${deg}` };
}
function drL3(rng: Rng): Draft | null {
  const a1 = pick(rng, [1, 2, 3] as const), a2 = pick(rng, [1, 2, 3] as const);
  const d1 = pick(rng, DEGS), d2 = pick(rng, DEGS);
  const R1 = rotMat(a1, d1), R2 = rotMat(a2, d2);
  const P: V3 = shuffle(rng, [1, 2, 3]).map((x) => (coin(rng) ? x : -x)) as V3;
  const mid = matVec(R1, P), end = matVec(R2, mid), rev = matVec(R1, matVec(R2, P));
  const same = end.join() === rev.join();
  if (a1 === a2 && d1 === d2 && coin(rng, 0.5)) return null;
  const want = coin(rng);
  if (same !== want) return null;
  const intro: Content[] = [text(`P(${P.map(fm).join(" | ")}) wird zuerst durch eine ${rotName(a1, d1)} und danach durch eine ${rotName(a2, d2)} abgebildet. ${ROTN}`),
    ...taskFigs(rotScene(a1 === a2 ? [{ axis: a1, label: "1. und 2." }] : [{ axis: a1, label: "1.", color: "g3" }, { axis: a2, label: "2.", color: "coral" }], [{ at: P, label: "P", vec: true }]))];
  const s1 = step("Berechne den Zwischenpunkt nach der ersten Drehung.", [...intro, imgInput(R1, P)], `P wird um die ${AXN[a1 - 1]}-Achse um ${d1}° gedreht: Welche Koordinate bleibt gleich?`, `P₁(${mid.map(fm).join(" | ")})`, [mvWorked(R1, P, "\\vec{p}_1")]);
  const rt1 = imgRetry(R1, P); if (rt1) s1.hintRetry = rt1;
  const s2 = step("Berechne den Endpunkt nach der zweiten Drehung.", [...intro, text(`Zwischenpunkt P₁(${mid.map(fm).join(" | ")})`), imgInput(R2, mid)], `P₁ wird um die ${AXN[a2 - 1]}-Achse um ${d2}° gedreht: Welche Koordinate bleibt jetzt gleich?`, `P₂(${end.map(fm).join(" | ")})`, [mvWorked(R2, mid, "\\vec{p}_2")]);
  const rt2 = imgRetry(R2, mid); if (rt2) s2.hintRetry = rt2;
  const s3 = step("Führt man die beiden Drehungen in umgekehrter Reihenfolge aus: Entsteht derselbe Endpunkt?", [...intro, ynFixed(same, same ? "Bei umgekehrter Reihenfolge entsteht derselbe Punkt." : "Bei umgekehrter Reihenfolge entsteht ein anderer Punkt.", "Rechne beide Drehungen in umgekehrter Reihenfolge aus.")], `Dreh P(${P.map(fm).join(" | ")}) zuerst um ${d2}° (${AXN[a2 - 1]}), dann um ${d1}° (${AXN[a1 - 1]}). Vergleiche mit P₂.`, same ? "ja" : "nein", [
    W("Umgekehrte Reihenfolge", "Zuerst die zweite, dann die erste Drehung.", `\\begin{aligned}\\vec{q}_1&=${texVec(matVec(R2, P))}\\\\\\vec{q}_2&=${texVec(rev)}${same ? "=" : "\\neq"}${texVec(end)}\\end{aligned}`),
  ]);
  return { intro: [], steps: [s1, s2, s3], context: `dr3-${a1}${d1}-${a2}${d2}-${same}` };
}
reg("matrix3-drehung", drL1, drL2, drL3);

// ===========================================================================
// 4. matrix3-projektion-koordinatenebene

function projPlane(k: 1 | 2 | 3): Mat { const m = diag([1, 1, 1]); m[k - 1][k - 1] = 0; return m; }
/** Schrägprojektion auf die Koordinatenebene x_k = 0: Zeile k ist 0, die anderen Zeilen i enthalten den Faktor in Spalte k */
function schraeg(k: 1 | 2 | 3, a: number, b: number): Mat {
  const M: Mat = diag([1, 1, 1]);
  M[k - 1] = [0, 0, 0];
  const others = [0, 1, 2].filter((x) => x !== k - 1);
  M[others[0]][k - 1] = a;
  M[others[1]][k - 1] = b;
  return M;
}
const planeOf = (k: number) => COORD_PLANES.find((c) => c.zero === k - 1)!.name;
function pkL1(rng: Rng): Draft | null {
  const k = pick(rng, [1, 2, 3] as const);
  const M = projPlane(k);
  const P = randP(rng, -3, 4);
  if (P.some((x) => x === 0)) return null;
  const pl = COORD_PLANES.find((c) => c.zero === k - 1)!;
  const intro: Content[] = [text(`Die senkrechte Projektion auf die ${pl.name} wird durch eine Matrix M beschrieben (Aufriss bzw. Grundriss).`)];
  const wrongs: (readonly [number, number, number, string])[] = [[k - 1, k - 1, 1, `Die Koordinate x${["₁", "₂", "₃"][k - 1]} gibt es nach der Projektion nicht mehr: An dieser Stelle steht 0.`], ...[0, 1, 2].filter((i) => i !== k - 1).map((i) => [i, i, 0, "Diese Koordinate bleibt bei der Projektion unverändert: Hier steht 1."] as const)];
  const s1 = step("Gib die Matrix M der Projektion an.", [...intro, matInput(M, { lead: "M=", wrongs })], `Bei der Projektion auf die ${pl.name}: Welche Zeile der Matrix wird die Nullzeile? Welche Einträge bleiben 1?`, `$M=${texMat(M)}$`, [W("Matrix", "Eine Koordinate wird 0, die anderen bleiben unverändert.", `M=${texMat(M)}`)]);
  s1.hintRetry = colRetry(M);
  const s2 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), imgInput(M, P)], mvHint(M, P), `P′(${matVec(M, P).map(fm).join(" | ")})`, [mvWorked(M, P)]);
  const rt = imgRetry(M, P); if (rt) s2.hintRetry = rt;
  return { intro: [], steps: [s1, s2], context: `pk1-${k}` };
}
function pkL2(rng: Rng): Draft | null {
  const k = pick(rng, [1, 2, 3] as const);
  const a = nz(rng, -2, 2), b = nz(rng, -2, 2);
  const M = schraeg(k, a, b);
  const P = randP(rng, -3, 4);
  if (P.some((x) => x === 0)) return null;
  const res = matVec(M, P);
  const names = COORD_PLANES.map((c) => `die ${c.name}`);
  const right = names[COORD_PLANES.findIndex((c) => c.zero === k - 1)];
  const opts = [...names, "eine Gerade"];
  const rightI = opts.indexOf(right);
  const s1 = step("Berechne den Bildpunkt von P.", [text(`P(${P.map(fm).join(" | ")})`), imgInput(M, P)], mvHint(M, P), `P′(${res.map(fm).join(" | ")})`, [mvWorked(M, P)]);
  const rt = imgRetry(M, P); if (rt) s1.hintRetry = rt;
  const s2 = step("Auf welche Ebene bildet M ab?", [mt(`M=${texMat(M)}`), fixedChoice(opts, rightI, Object.fromEntries(opts.map((_, i) => [i, "Welche Koordinate ist im Bild immer 0? Schau auf die Zeile der Matrix, die nur Nullen enthält."])), "Suche die Zeile aus Nullen.")], `Suche in $M=${texMat(M)}$ die Zeile aus Nullen: Welche Koordinate des Bildes ist immer 0?`, right, [W("Zeile aus Nullen", `Die ${k}. Zeile besteht nur aus Nullen: Die ${k}. Koordinate des Bildes ist immer 0.`, texMat(M))]);
  return { intro: [], steps: [s1, s2], context: `pk2-${k}` };
}
function pkL3(rng: Rng): Draft | null {
  const a = nz(rng, -2, 2), b = nz(rng, -2, 2);
  const M = schraeg(1, a, b);
  const P: V3 = [nz(rng, 1, 4), randInt(rng, -3, 4), randInt(rng, -3, 4)];
  const res = matVec(M, P);
  const lower = (x: number, y: number): Mat => [[x, 1, 0], [y, 0, 1]];
  const cand: [number, number][] = [[a, b], [b, a], [-a, b], [a, -b], [1, a], [b, 1]];
  const uniq = new Map<string, [number, number]>();
  cand.forEach((c) => uniq.set(c.join(), c));
  const wrongs = shuffle(rng, [...uniq.values()].filter((c) => !(c[0] === a && c[1] === b))).slice(0, 3);
  if (wrongs.length < 3) return null;
  const opt = (x: number, y: number) => D$(texMat(lower(x, y)));
  const intro: Content[] = [text("Die Matrix M bildet jeden Punkt auf die x₂x₃-Ebene ab:"), mt(`M=${texMat(M)}`)];
  const s1 = step("Welche 2×3-Matrix (wie bei der Schrägbild-Abbildung) gehört zu M?", [...intro, mixChoice(rng, { text: opt(a, b) }, wrongs.map((w) => ({ text: opt(w[0], w[1]), message: "Streiche aus M die Zeile, die nur Nullen enthält, und lies die beiden übrigen Zeilen ab.", next: "Behalte die zweite und die dritte Zeile." })))], `In $M=${texMat(M)}$ ist die erste Zeile die Nullzeile. Welche zwei Zeilen bilden die 2×3-Matrix?`, `(${fm(a)} 1 0; ${fm(b)} 0 1)`, [W("Nullzeile streichen", "Die beiden übrigen Zeilen sind die 2×3-Matrix.", `${texMat(M)}\\ \\to\\ ${texMat(lower(a, b))}`)]);
  const Q = [0, res[1], res[2]] as V3;
  const wr: Wrong[] = [{ v: [P[0], P[1], P[2]], message: "Das ist der gegebene Punkt P. Gesucht ist ein anderer Punkt mit x₁ = 0, der dasselbe Bild hat.", next: "Das Bild von P liegt selbst in der x₂x₃-Ebene." }];
  const s2 = step("Gib einen Punkt Q mit x₁ = 0 an, der dasselbe Bild hat wie P.", [...intro, text(`P(${P.map(fm).join(" | ")})`), ptInput(Q, { name: "Q", wrongs: wr, width: 3 })], "Ein Punkt mit x₁ = 0 wird auf sich selbst abgebildet. Welche Koordinaten hat das Bild von P?", `Q(${Q.map(fm).join(" | ")})`, [mvWorked(M, P, "\\vec{p}\\,'"), W("Punkt Q", "Der Bildpunkt hat x₁ = 0 und bleibt bei der Abbildung unverändert.", `Q\\left(${Q.map(tn).join("\\,|\\,")}\\right)`)]);
  s2.hintRetry = `In der zweiten Zeile steht ${kl(a)} · ${kl(P[0])} + ${kl(P[1])}. Rechne die dritte Zeile genauso.`;
  const R3v = pick(rng, [NONINV[0], NONINV[1], NONINV[2]]);
  const R3 = [R3v.right, ...R3v.wrongs];
  const s3 = step("Warum ist die Abbildung nicht umkehrbar?", [...intro, mixChoice(rng, { text: R3[0] }, R3.slice(1).map((t) => ({ text: t, message: t.includes("Nullzeile") ? MSG.nonInv0[0] : MSG.nonInv0[1], next: "Wie viele Punkte haben dasselbe Bild?" })))], "P und ein Punkt mit x₁ = 0 haben dasselbe Bild. Was folgt daraus für die Umkehrung?", R3[0], [W("Begründung", R3[0])]);
  return { intro: [], steps: [s1, s2, s3], context: `pk3-${a}-${b}` };
}
reg("matrix3-projektion-koordinatenebene", pkL1, pkL2, pkL3);
void subV; void planeOf; void texMatTxt; void ptInput;
