// Jahrgang 12/13 · Kapitel 6.4 (Datei k12-k6c): ebene-lage-gerade-konstruieren, ebene-lage-parameter.
// Siehe scratchpad q/DESIGN-KAP6.md, Abschnitt 6.4.

import type { BlockDef, Content, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import {
  W, regIn, glInput, ptInput, vecInput, texPt, texVec, texPl, texCross, texDotBr, texAB, mt, mx, text, tn, tp, cl, fm, pick, coin, randInt, randV, step, shuffle,
  addV, subV, mulV, dotV, crossV, isZeroV, gcdV, primitivePl, primitiveVec, plFromNormal, plFromPoints, anyPoint, spannPair, lineVsPlane, onPl, retry, txtPl, factorOf, isCollinear, type Pl, type V3, type Wrong,
} from "./util-k12-k6";
import { randPl6, nf, mixChoice, vT, take } from "./util-k12-k6a";
import { kgSame, lgeInput, dotMis, vecSym, dotEq, kgInput2 } from "./util-k12-k6c";

export const ge1Blocks: BlockDef[] = [];
const reg = regIn(ge1Blocks);

// ===========================================================================
// 1. ebene-lage-gerade-konstruieren

const nWrongs = (n: V3): Wrong[] => {
  const w: Wrong[] = [];
  const z = n.findIndex((x) => x === 0);
  if (z >= 0) { const sh = [...n.filter((x) => x !== 0), 0, 0, 0].slice(0, 3); if (sh.join() !== n.join()) w.push({ v: sh, message: `x${"₁₂₃"[z]} kommt in der Gleichung nicht vor; an dieser Stelle steht im Normalenvektor eine 0.` }); }
  return w;
};
function kzL1(rng: Rng): Draft | null {
  const E = randPl6(rng, { nMax: 3, zeros: 1, primitive: true, dLo: -12, dHi: 12 });
  const D = anyPoint(E, rng, -4, 5);
  if (!D) return null;
  const n = E.n;
  const given = mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("D", D)}\\end{aligned}`);
  const s1 = step("Gib einen Normalenvektor von E an.", [mt(texPl(E)), vecInput(n, { lead: "\\vec{n}=", rule: { is: "collinear", to: [...n] }, wrongs: nWrongs(n) })], "Der Normalenvektor besteht aus den Zahlen vor x₁, x₂ und x₃; fehlt eine Variable, steht dort eine 0.", `Normalenvektor ${vT(n)}`, [
    W("Koeffizienten ablesen", "Die Zahlen vor x₁, x₂ und x₃ bilden den Normalenvektor.", `${texPl(E)}\\ \\Rightarrow\\ \\vec{n}=${texVec(n)}`),
  ]);
  const s2 = step("Gib eine Gerade h an, die E im Punkt D rechtwinklig schneidet.", [given, lgeInput("h", D, n, E, "intersectOrthogonal", D)], `E hat den Normalenvektor $\\vec{n}=${texVec(n)}$. Wie muss der Richtungsvektor von h dazu liegen, und durch welchen Punkt läuft h?`, `$h\\colon\\ \\vec{x}=${texVec(D)}+t\\cdot ${texVec(n)}$`, [
    W("Richtungsvektor", "h steht senkrecht auf E: Der Richtungsvektor ist ein Vielfaches des Normalenvektors.", `\\vec{u}=\\vec{n}=${texVec(n)}`),
    W("Geradengleichung", "Stützpunkt D, Richtung n.", `h\\colon\\ \\vec{x}=${texVec(D)}+t\\cdot ${texVec(n)}`),
  ]);
  s2.hintRetry = `Nimm als Richtung den Normalenvektor $\\vec{n}=${texVec(n)}$. Welchen Punkt aus der Angabe setzt du als Stützpunkt ein?`;
  return { intro: [], steps: [s1, s2], context: "kz1" };
}

const OPT_IN = "$\\vec{u}\\cdot\\vec{n}=0$ und $\\vec{p}\\cdot\\vec{n}=d$";
const OPT_PAR = "$\\vec{u}\\cdot\\vec{n}=0$ und $\\vec{p}\\cdot\\vec{n}\\neq d$";
const OPT_ORTH = "$\\vec{u}=r\\cdot\\vec{n}$ und $\\vec{p}\\cdot\\vec{n}=d$";
const OPT_SCH = "$\\vec{u}\\cdot\\vec{n}\\neq 0$ und $\\vec{p}\\cdot\\vec{n}=d$";
function kzL2(rng: Rng): Draft | null {
  const inside = coin(rng);
  const lp = retry(() => {
    const E = randPl6(rng, { nMax: 3, zeros: 1, dLo: -15, dHi: 15 });
    const [a, b] = spannPair(E, rng, { max: 2 });
    const u = addV(mulV(a, pick(rng, [1, 2, -1])), mulV(b, pick(rng, [0, 1, -1])));
    if (isZeroV(u) || u.some((x) => Math.abs(x) > 3)) return null;
    const p = inside ? anyPoint(E, rng, -3, 5) : randV(rng, -3, 5);
    if (!p || (!inside && onPl(E, p))) return null;
    return { E, u, p };
  });
  const { E, u, p } = lp;
  const right = inside ? OPT_IN : OPT_PAR;
  const wrongs = inside
    ? [{ text: OPT_PAR, message: "Dann läge der Stützpunkt nicht in E; h soll aber in E liegen." }, { text: OPT_ORTH, message: "Ist u ein Vielfaches von n, steht h senkrecht auf E und schneidet sie." }, { text: OPT_SCH, message: "Bei u · n ≠ 0 läuft h in die Ebene hinein und schneidet sie." }]
    : [{ text: OPT_IN, message: "Dann läge h in E; sie soll aber nicht in E liegen." }, { text: OPT_ORTH, message: "Ist u ein Vielfaches von n, steht h senkrecht auf E und schneidet sie." }, { text: OPT_SCH, message: "Bei u · n ≠ 0 läuft h in die Ebene hinein und schneidet sie." }];
  const task = inside ? "h soll in der Ebene E liegen." : "h soll parallel zu E sein, aber nicht in E liegen.";
  const s1 = step("Welche Bedingungen müssen Stützvektor p und Richtungsvektor u von h erfüllen?", [mt(texPl(E)), text(task), mixChoice(rng, { text: right }, wrongs)], `Vergleiche bei jeder Option den Richtungsvektor mit $\\vec{n}=${texVec(E.n)}$ und prüfe den Stützpunkt an E.`, inside ? "u ⊥ n, Stützpunkt in E" : "u ⊥ n, Stützpunkt nicht in E", [
    W("Richtung", "h läuft parallel zu E, wenn u auf n senkrecht steht.", "\\vec{u}\\cdot\\vec{n}=0"),
    W("Stützpunkt", inside ? "Liegt der Stützpunkt in E, liegt die ganze Gerade in E." : "Liegt der Stützpunkt nicht in E, ist h echt parallel zu E.", inside ? "\\vec{p}\\cdot\\vec{n}=d" : "\\vec{p}\\cdot\\vec{n}\\neq d"),
  ]);
  const s2 = step(`Gib eine solche Gerade h an${inside ? " (h liegt in E)" : " (parallel, nicht in E)"}.`, [mt(texPl(E)), lgeInput("h", p, u, E, inside ? "inside" : "parallel")], `Für $\\vec{u}\\cdot\\vec{n}=0$ mit $\\vec{n}=${texVec(E.n)}$ steht u senkrecht auf E. Woran erkennst du, ob dein Stützpunkt in E liegt?`, `z. B. h: x = ${vT(p)} + t · ${vT(u)}`, [
    W("Richtungsvektor", "Ein Vektor senkrecht zu n; Beispiel mit der Probe u · n = 0.", dotEq("\\vec{u}\\cdot\\vec{n}", u, E.n)),
    W("Stützpunkt", inside ? "Ein Punkt der Ebene: Die Punktprobe ergibt genau d." : "Ein Punkt außerhalb der Ebene: Die Punktprobe ergibt nicht d.", dotEq("\\vec{p}\\cdot\\vec{n}", p, E.n, inside ? "" : `\\neq${tn(E.d)}`)),
    W("Geradengleichung", "Stützvektor und Richtungsvektor eintragen.", `h\\colon\\ \\vec{x}=${texVec(p)}+t\\cdot ${texVec(u)}`),
  ]);
  s2.hintRetry = `Schreibe zuerst $\\vec{u}\\cdot\\vec{n}$ mit $\\vec{n}=${texVec(E.n)}$ komponentenweise aus und wähle u so, dass die Summe verschwindet. Prüfe dann deinen Stützpunkt mit $\\vec{p}\\cdot\\vec{n}=${fm(E.d)}$.`;
  return { intro: [], steps: [s1, s2], context: `kz2-${inside}` };
}

/** Ebene durch drei Punkte, schön (Achsenabschnitte oder allgemeine Lage) */
function threePts(rng: Rng): { A: V3; B: V3; C: V3; E: Pl } | null {
  if (rng() < 0.6) {
    const pool = [1, 2, 3, 4, 6, -1, -2, -3];
    const a = pick(rng, pool), b = pick(rng, pool), c = pick(rng, pool);
    const A: V3 = [a, 0, 0], B: V3 = [0, b, 0], C: V3 = [0, 0, c];
    const E = primitivePl(plFromPoints(A, B, C));
    return E.n.some((x) => Math.abs(x) > 12) ? null : { A, B, C, E };
  }
  const E0 = randPl6(rng, { nMax: 3, zeros: 1, dLo: -9, dHi: 9 });
  const A = anyPoint(E0, rng, -3, 4);
  if (!A) return null;
  const [a, b] = spannPair(E0, rng, { max: 2 });
  const B = addV(A, a), C = addV(A, b);
  const E = primitivePl(plFromPoints(A, B, C));
  return E.n.some((x) => Math.abs(x) > 8) || Math.abs(E.d) > 30 ? null : { A, B, C, E };
}
function kzL3(rng: Rng): Draft | null {
  const t = threePts(rng);
  if (!t) return null;
  const { A, B, C, E } = t;
  if (![A, B, C].every((P) => onPl(E, P))) return null;
  const pts = [A, B, C];
  const Dk = randInt(rng, 0, 2);
  const D = pts[Dk];
  const dn = ["A", "B", "C"][Dk];
  const orth = rng() < 0.4;
  const AB = subV(B, A), AC = subV(C, A);
  const nRaw = crossV(AB, AC);
  const given = mt(`\\begin{aligned}&${texPt("A", A)},\\ ${texPt("B", B)}\\\\&${texPt("C", C)}\\end{aligned}`);
  const s1 = step("Gib die Koordinatengleichung der Ebene E durch die Punkte A, B und C an.", [given, kgInput2(E, kgSame(E))], `Bilde aus $${texPt("A", A)}$, $${texPt("B", B)}$ und $${texPt("C", C)}$ die Vektoren $\\overrightarrow{AB}$ und $\\overrightarrow{AC}$. Was ergibt ihr Vektorprodukt?`, txtPl(E), [
    W("Verbindungsvektoren", "Spitze minus Fuß.", `\\begin{aligned}\\overrightarrow{AB}&=${texVec(AB)}\\\\\\overrightarrow{AC}&=${texVec(AC)}\\end{aligned}`),
    W("Normalenvektor", "Das Vektorprodukt steht senkrecht auf beiden Vektoren.", `\\vec{n}=\\overrightarrow{AB}\\times\\overrightarrow{AC}=${texCross(AB, AC)}=${texVec(nRaw)}`),
    W("Koordinatengleichung", `d aus der Punktprobe mit A${gcdV(nRaw) > 1 ? "; die Gleichung kann durch den gemeinsamen Teiler gekürzt werden" : ""}.`, `\\begin{aligned}d&=\\vec{n}\\cdot\\vec{A}=${texDotBr(nRaw, A)}\\\\&=${tn(dotV(nRaw, A))}\\\\&\\Rightarrow\\ ${texPl(E)}\\end{aligned}`),
  ]);
  // Richtungsvektor schräg
  const sl = retry(() => {
    const u = randV(rng, -2, 2);
    return !isZeroV(u) && dotV(u, E.n) !== 0 && !isCollinear(u, E.n) ? u : null;
  });
  const u0 = orth ? E.n : sl;
  const s1Retry = `Zuerst $\\overrightarrow{AB}=${texVec(AB)}$ und $\\overrightarrow{AC}=${texVec(AC)}$. Bilde daraus ihr Vektorprodukt.`;
  s1.hintRetry = s1Retry;
  const s2 = step(orth ? `Gib eine Gerade h an, die E in ${dn} rechtwinklig schneidet.` : `Gib eine Gerade h an, die E in ${dn} schneidet, aber nicht rechtwinklig.`, [mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt(dn, D)}\\end{aligned}`), lgeInput("h", D, u0, E, orth ? "intersectOrthogonal" : "intersectSlant", D)],
    orth ? `Prüfe, ob dein Richtungsvektor ein Vielfaches von $\\vec{n}=${texVec(E.n)}$ ist. Nur dann schneidet h E rechtwinklig.` : `Prüfe $\\vec{u}\\cdot\\vec{n}=0$ und ob u ein Vielfaches von $\\vec{n}=${texVec(E.n)}$ ist: Beides darf hier nicht gelten.`, `z. B. h: x = ${vT(D)} + t · ${vT(u0)}`, orth ? [
      W("Richtungsvektor", "Senkrecht zu E heißt: u ist ein Vielfaches von n.", `\\vec{u}=\\vec{n}=${texVec(E.n)}`),
      W("Geradengleichung", `Stützpunkt ${dn}, Richtung n.`, `h\\colon\\ \\vec{x}=${texVec(D)}+t\\cdot ${texVec(u0)}`),
    ] : [
      W("Richtungsvektor", "Ein Vektor, der nicht auf n senkrecht steht und kein Vielfaches von n ist; Beispiel mit Probe.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${texDotBr(u0, E.n)}\\\\&=${tn(dotV(u0, E.n))}\\neq 0\\end{aligned}`),
      W("Geradengleichung", `Stützpunkt ${dn}, Richtung u.`, `h\\colon\\ \\vec{x}=${texVec(D)}+t\\cdot ${texVec(u0)}`),
    ]);
  if (orth) s2.hintRetry = `Die Richtung ist hier der Normalenvektor $\\vec{n}=${texVec(E.n)}$. Setze ${dn} als Stützpunkt ein.`;
  else {
    const iAx = E.n.findIndex((x) => x !== 0);
    s2.hintRetry = E.n.filter((x) => x !== 0).length >= 2
      ? `Nimm als Richtung die $x_${iAx + 1}$-Achse, dann ist $\\vec{u}\\cdot\\vec{n}=${tn(E.n[iAx])}\\neq 0$. Setze danach ${dn} als Stützpunkt ein.`
      : `Prüfe zuerst $\\vec{u}\\cdot\\vec{n}$ mit $\\vec{n}=${texVec(E.n)}$: Es darf nicht null sein. Setze danach ${dn} als Stützpunkt ein.`;
  }
  return { intro: [], steps: [s1, s2], context: `kz3-${orth}` };
}
reg("ebene-lage-gerade-konstruieren", kzL1, kzL2, kzL3);

// ===========================================================================
// 2. ebene-lage-parameter

/** α·a + β als TeX (Faktor 1 entfällt, β = 0 entfällt) */
function linAB(al: number, be: number, v = "a"): string {
  const a = al === 0 ? "" : `${al < 0 ? "-" : ""}${Math.abs(al) === 1 ? "" : tn(Math.abs(al))}${v}`;
  if (be === 0) return a || "0";
  return a === "" ? tn(be) : `${a}${be < 0 ? "-" : "+"}${tn(Math.abs(be))}`;
}
/** Skalarprodukt mit Parameter: ersetzt Komponente k durch a: a·n_k + 2·(−1) … */
function dotSym(v: readonly (number | string)[], n: readonly number[]): string {
  return v.map((x, i) => `${typeof x === "number" ? tp(x) : x}\\cdot ${tp(n[i])}`).join("+");
}
const gaLine = (p: readonly (number | string)[], u: readonly (number | string)[], name = "g_a") => `${name}\\colon\\ \\vec{x}=${vecSym(p)}+t\\cdot ${vecSym(u)}`;

function paSetup(rng: Rng, kp: number | null): { n: V3; ku: number; cu: V3; al: number; be: number; a0: number } | null {
  const ku = randInt(rng, 0, 2);
  const n = randV(rng, -3, 3, { maxZeros: 1 });
  if (n[ku] === 0 || gcdV(n) > 1) return null;
  const cu = randV(rng, -3, 3, { maxZeros: 1 });
  const be = [0, 1, 2].filter((i) => i !== ku).reduce((s, i) => s + cu[i] * n[i], 0);
  if (be % n[ku] !== 0) return null;
  const a0 = -be / n[ku];
  if (a0 === 0 || Math.abs(a0) > 4) return null;
  void kp;
  return { n, ku, cu, al: n[ku], be, a0 };
}
function paL1(rng: Rng): Draft | null {
  const s = paSetup(rng, null);
  if (!s) return null;
  const { n, ku, cu, al, be, a0 } = s;
  const inside = coin(rng);
  const p = randV(rng, -3, 4);
  const pn = dotV(p, n);
  const d = inside ? pn : pn + pick(rng, [-4, -3, -2, 2, 3, 4]);
  if (Math.abs(d) > 24) return null;
  const E: Pl = { n, d };
  const uSym = [0, 1, 2].map((i) => (i === ku ? "a" : cu[i]));
  const given = [mt(texPl(E)), mt(gaLine(p, uSym))];
  const uSub = [0, 1, 2].map((i) => (i === ku ? a0 : cu[i])) as V3;
  if (lineVsPlane({ p, u: uSub }, E).rel !== (inside ? "liegt" : "parallel")) return null;
  const s1 = step("Berechne das Skalarprodukt von u und n. Es enthält den Parameter a.", [...given, mx().t("\\vec{u}\\cdot\\vec{n}=").gap(nf(al, [[-al, "Prüfe das Vorzeichen des Koeffizienten von a."]], { width: 3 })).t("\\cdot a+").gap(nf(be, [[-be, "Prüfe die Vorzeichen: Ein Minus in einem der Faktoren ändert das Vorzeichen des Produkts."]], { width: 3 })).done("left")], `$\\vec{n}=${texVec(n)}$: Welches Produkt in $\\vec{u}\\cdot\\vec{n}$ enthält a, welche beiden sind reine Zahlen?`, `u · n = ${al < 0 ? "−" : ""}${Math.abs(al) === 1 ? "" : Math.abs(al)}a ${be < 0 ? "−" : "+"} ${Math.abs(be)}`, [
    W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${dotSym(uSym, n)}\\\\&=${linAB(al, be)}\\end{aligned}`),
  ]);
  const s2 = step("Für welchen Wert von $a$ ist $g_a$ parallel zu $E$ ($\\vec{u}\\cdot\\vec{n}=0$)?", [...given, mx().t("a=").gap(nf(a0, [[-a0, "Löse die Gleichung nach a auf: Beachte das Vorzeichen beim Umstellen.", "Bringe die Zahl ohne a auf die andere Seite und teile durch den Faktor von a.", "Vorzeichen", "u · n = 0 nach a auflösen.", "Gleichung nach a auflösen."]], { width: 3 })).done("left")], "Setze das Skalarprodukt aus Schritt 1 gleich 0 und löse nach a auf.", `a = ${fm(a0)}`, [
    W("Gleichung lösen", "u · n = 0 setzen und nach a auflösen.", `\\begin{aligned}${linAB(al, be)}&=0\\\\a&=${tn(a0)}\\end{aligned}`),
  ]);
  const gaVal = mt(gaLine(p, uSub, "g"));
  const s3 = step("Berechne das Skalarprodukt von p und n.", [mt(texPl(E)), gaVal, mx().t("\\vec{p}\\cdot\\vec{n}=").gap(nf(pn, dotMis(p, n), { width: 3 })).done("left")], `$\\vec{p}=${texVec(p)}$ und $\\vec{n}=${texVec(n)}$: Welche Summe ergibt sich aus den drei Produkten?`, `p · n = ${fm(pn)}`, [
    W("Stützvektor und Normalenvektor", "Skalarprodukt aus dem Stützvektor von g und n.", `\\begin{aligned}\\vec{p}\\cdot\\vec{n}&=${texDotBr(p, n)}\\\\&=${tn(pn)}\\end{aligned}`),
  ]);
  const opts = [{ text: "g liegt in E" }, { text: "g ist echt parallel zu E" }];
  const s4 = step("Wie liegt g zu E?", [mt(texPl(E)), gaVal, mixChoice(rng, inside ? opts[0] : opts[1], [{ ...(inside ? opts[1] : opts[0]), message: inside ? `Der Stützpunkt erfüllt die Gleichung von E: ${fm(pn)} = ${fm(d)}. Dann liegt er in E, und g liegt ganz in E.` : `Der Stützpunkt erfüllt die Gleichung von E nicht: ${fm(pn)} ≠ ${fm(d)}. Dann liegt g nicht in E.` }])], `Vergleiche $\\vec{p}\\cdot\\vec{n}$ mit $d=${fm(d)}$ aus E: Was folgt daraus für die Lage von g?`, inside ? "g liegt in E" : "g ist echt parallel zu E", [
    W("Vergleich mit d", inside ? "Der Stützpunkt erfüllt die Gleichung von E: g liegt in E." : "Der Stützpunkt erfüllt die Gleichung von E nicht: g ist echt parallel zu E.", `${tn(pn)}${inside ? "=" : "\\neq"}${tn(d)}`),
  ]);
  const noA = [0, 1, 2].filter((i) => i !== ku);
  const noAProds = noA.map((i) => `$${tp(cu[i])}·${tp(n[i])}=${tn(cu[i] * n[i])}$`).join(" und ");
  s1.hintRetry = `Rechne zuerst die Produkte ohne $a$: ${noAProds}. Das Produkt mit $a$ kommt danach dazu.`;
  const safeLin2 = al !== a0 && be !== a0 && -be !== a0;
  s2.hintRetry = safeLin2 ? `Bringe zuerst ${fm(be)} auf die andere Seite: $${linAB(al, 0)}=${fm(-be)}$. Welche Zahl ergibt sich daraus für $a$?` : "Bringe zuerst die Zahl ohne $a$ auf die andere Seite. Welche Zahl ergibt sich daraus für $a$?";
  s3.hintRetry = `Rechne zuerst $${tp(p[0])}·${tp(n[0])}=${tn(p[0] * n[0])}$. Addiere danach die beiden anderen Produkte.`;
  return { intro: [], steps: [s1, s2, s3, s4], context: `pa1-${inside}` };
}

function paL2(rng: Rng): Draft | null {
  const s = paSetup(rng, null);
  if (!s) return null;
  const { n, ku, cu, al, be, a0 } = s;
  const kp = randInt(rng, 0, 2);
  const cp = randV(rng, -3, 4);
  const pSym = [0, 1, 2].map((i) => (i === kp ? "a" : cp[i]));
  const pSub = [0, 1, 2].map((i) => (i === kp ? a0 : cp[i])) as V3;
  const pn = dotV(pSub, n);
  const inside = coin(rng);
  const d = inside ? pn : pn + pick(rng, [-4, -3, -2, 2, 3, 4]);
  if (Math.abs(d) > 24 || (n[kp] === 0 && coin(rng))) return null;
  const E: Pl = { n, d };
  if (lineVsPlane({ p: pSub, u: [0, 1, 2].map((i) => (i === ku ? a0 : cu[i])) }, E).rel !== (inside ? "liegt" : "parallel")) return null;
  const uSym = [0, 1, 2].map((i) => (i === ku ? "a" : cu[i]));
  const given = [mt(texPl(E)), mt(gaLine(pSym, uSym))];
  const s1 = step("Für welchen Wert von $a$ ist $g_a$ parallel zu $E$?", [...given, mx().t("a=").gap(nf(a0, [[-a0, "Löse u · n = 0 nach a auf: Beachte das Vorzeichen beim Umstellen.", "Bringe die Zahl ohne a auf die andere Seite und teile durch den Faktor von a.", "Vorzeichen", "u · n = 0 nach a auflösen.", "Gleichung nach a auflösen."]], { width: 3 })).done("left")], "Das Skalarprodukt von u und n muss 0 sein. Es ist eine Gleichung in a.", `a = ${fm(a0)}`, [
    W("Skalarprodukt", "u · n bilden; der Parameter a steckt im Richtungsvektor.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${dotSym(uSym, n)}\\\\&=${linAB(al, be)}=0\\\\a&=${tn(a0)}\\end{aligned}`),
  ]);
  const s2 = step("Setze diesen Wert von a in den Stützvektor ein und berechne p · n.", [...given, mx().t("\\vec{p}\\cdot\\vec{n}=").gap(nf(pn, dotMis(pSub, n), { width: 3 })).done("left")], "Ersetze a im Stützvektor durch den Wert aus Schritt 1 und multipliziere komponentenweise mit n.", `p · n = ${fm(pn)}`, [
    W("Stützvektor", "a = " + fm(a0) + " einsetzen.", `\\vec{p}=${texVec(pSub)}`),
    W("Skalarprodukt", "Mit n multiplizieren und addieren.", `\\begin{aligned}\\vec{p}\\cdot\\vec{n}&=${texDotBr(pSub, n)}\\\\&=${tn(pn)}\\end{aligned}`),
  ]);
  const opts = [{ text: "g liegt in E" }, { text: "g ist echt parallel zu E" }];
  const s3 = step("Wie liegt g_a für diesen Wert von a zu E?", [...given, mixChoice(rng, inside ? opts[0] : opts[1], [{ ...(inside ? opts[1] : opts[0]), message: inside ? `Der Stützpunkt erfüllt die Gleichung von E: ${fm(pn)} = ${fm(d)}. Dann liegt er in E, und g liegt ganz in E.` : `Der Stützpunkt erfüllt die Gleichung von E nicht: ${fm(pn)} ≠ ${fm(d)}. Dann liegt g nicht in E.` }])], `Vergleiche $\\vec{p}\\cdot\\vec{n}$ mit $d=${fm(d)}$ aus E: Was folgt daraus für die Lage von g?`, inside ? "g liegt in E" : "g ist echt parallel zu E", [
    W("Vergleich mit d", inside ? "Der Stützpunkt erfüllt die Gleichung von E: g liegt in E." : "Der Stützpunkt erfüllt die Gleichung von E nicht: g ist echt parallel zu E.", `${tn(pn)}${inside ? "=" : "\\neq"}${tn(d)}`),
  ]);
  const safeLin1 = al !== a0 && be !== a0 && -be !== a0;
  s1.hintRetry = safeLin1 ? `Bringe zuerst ${fm(be)} auf die andere Seite: $${linAB(al, 0)}=${fm(-be)}$. Welche Zahl ergibt sich daraus für $a$?` : "Bringe zuerst die Zahl ohne $a$ auf die andere Seite. Welche Zahl ergibt sich daraus für $a$?";
  s2.hintRetry = `Setze $a=${fm(a0)}$ in $\\vec{p}$ ein: $\\vec{p}=${texVec(pSub)}$. Multipliziere dann mit $\\vec{n}=${texVec(n)}$.`;
  return { intro: [], steps: [s1, s2, s3], context: `pa2-${inside}` };
}

function paL3(rng: Rng): Draft | null {
  const k = randInt(rng, 0, 2);
  const n = randV(rng, -2, 2, { maxZeros: 1 });
  if (n[k] === 0) return null;
  const c = randV(rng, -2, 2);
  if ([0, 1, 2].every((i) => i === k || c[i] === 0)) return null;
  const be = [0, 1, 2].filter((i) => i !== k).reduce((s, i) => s + c[i] * n[i], 0);
  if (be % n[k] !== 0) return null;
  const a0 = -be / n[k];
  if (Math.abs(a0) > 4) return null;
  const T = randV(rng, -2, 3);
  const Delta = pick(rng, [2, 3, 4, 6, 8, 12, -2, -3, -4, -6, -8, -12]);
  const d = dotV(T, n) + Delta;
  if (Math.abs(d) > 24) return null;
  const uOf = (a: number): V3 => [0, 1, 2].map((i) => (i === k ? a : c[i])) as V3;
  const cands: { a: number; t: number; S: V3 }[] = [];
  for (let a = -5; a <= 5; a++) {
    if (a === a0) continue;
    const m = n[k] * (a - a0);
    if (Delta % m !== 0) continue;
    const u = uOf(a);
    if (isZeroV(u)) continue;
    const t = Delta / m;
    const S = addV(T, mulV(u, t));
    if (S.some((x) => Math.abs(x) > 12)) continue;
    cands.push({ a, t, S });
  }
  if (cands.length < 2) return null;
  const [q1, q2] = take(rng, cands, 2);
  if (isZeroV(subV(q2.S, q1.S))) return null;
  const E: Pl = { n, d };
  if (lineVsPlane({ p: T, u: uOf(a0) }, E).rel !== "parallel" || ![q1, q2].every((q) => onPl(E, q.S) && lineVsPlane({ p: T, u: uOf(q.a) }, E).t === q.t)) return null;
  const uSym = [0, 1, 2].map((i) => (i === k ? "a" : c[i]));
  const given = [mt(`\\begin{aligned}&${texPl(E)}\\\\&${texPt("A", T)}\\end{aligned}`), mt(gaLine(T, uSym))];
  const al = n[k];
  const s1 = step("Für welchen Wert von $a$ hat $g_a$ keinen Schnittpunkt mit $E$?", [...given, mx().t("a=").gap(nf(a0, [[-a0, "Setze u · n = 0 und löse nach a auf: Beachte das Vorzeichen beim Umstellen.", "Bringe die Zahl ohne a auf die andere Seite und teile durch den Faktor von a.", "Vorzeichen", "u · n = 0 nach a auflösen.", "Gleichung nach a auflösen."]], { width: 3 })).done("left")], "Ohne Schnittpunkt verläuft g_a parallel zu E: Das Skalarprodukt von u und n ist 0.", `a = ${fm(a0)}`, [
    W("Skalarprodukt gleich 0", "A liegt nicht in E, also ist g_a für u · n = 0 echt parallel zu E.", `\\begin{aligned}\\vec{u}\\cdot\\vec{n}&=${dotSym(uSym, n)}\\\\&=${linAB(al, be)}=0\\\\a&=${tn(a0)}\\end{aligned}`),
  ]);
  const safeLin0 = al !== a0 && be !== a0 && -be !== a0;
  s1.hintRetry = safeLin0 ? `Bringe zuerst ${fm(be)} auf die andere Seite: $${linAB(al, 0)}=${fm(-be)}$. Welche Zahl ergibt sich daraus für $a$?` : "Bringe zuerst die Zahl ohne $a$ auf die andere Seite. Welche Zahl ergibt sich daraus für $a$?";
  const ptStep = (q: { a: number; t: number; S: V3 }, nm: string) => {
    const u = uOf(q.a);
    const un = dotV(u, n), tn0 = dotV(T, n);
    return step(`Bestimme den Schnittpunkt $${nm}$ von $g_a$ und $E$ für $a = ${fm(q.a)}$.`, [...given, ptInput(q.S, { name: nm, width: 3, wrongs: [{ v: T, message: "Das ist der Stützpunkt A von g_a; gesucht ist der Schnittpunkt mit E.", why: "Der Stützpunkt liegt auf der Geraden, aber nur der Punkt zum berechneten t liegt auch in E.", tag: "Stützpunkt", short: "t in die Geradengleichung einsetzen." }, { v: u, message: "Das ist der Richtungsvektor; der Schnittpunkt ist ein Punkt der Geraden.", why: "Der Richtungsvektor beschreibt nur die Richtung, nicht einen Punkt.", tag: "Richtungsvektor", short: "Stützpunkt und t · Richtungsvektor addieren." }] })], "Setze a ein, setze die Gerade in die Gleichung von E ein, bestimme t und berechne den Punkt.", `$${nm}(${q.S.map(fm).join("\\,|\\,")})$`, [
      W(`Richtungsvektor für ${nm.replace("_1", "₁").replace("_2", "₂")}`, `a = ${fm(q.a)} einsetzen.`, `\\vec{u}=${texVec(u)}`),
      W(`Gerade in E einsetzen (${nm.replace("_1", "₁").replace("_2", "₂")})`, "A · n + t · (u · n) = d.", `\\begin{aligned}${tn(tn0)}+t\\cdot ${tp(un)}&=${tn(d)}\\\\t&=${tn(q.t)}\\end{aligned}`),
      W(`Schnittpunkt ${nm.replace("_1", "₁").replace("_2", "₂")}`, "t in die Geradengleichung einsetzen.", `${nm}\\colon\\ \\vec{x}=${texVec(T)}+${tp(q.t)}\\cdot ${texVec(u)}=${texVec(q.S)}`),
    ]);
  };
  const p1 = ptStep(q1, "S_1"), p2 = ptStep(q2, "S_2");
  const s23 = step("Bestimme die Schnittpunkte $S_1$ und $S_2$ von $g_a$ und $E$ für $a = " + fm(q1.a) + "$ und für $a = " + fm(q2.a) + "$.", [...given, p1.content[p1.content.length - 1], p2.content[p2.content.length - 1]], `Für $a=${fm(q1.a)}$ und $a=${fm(q2.a)}$: Welcher Richtungsvektor gehört jeweils dazu, und welche Gleichung entsteht in E?`, `${p1.explanation}; ${p2.explanation}`, [...(p1.worked ?? []), ...(p2.worked ?? [])]);
  s23.hintRetry = `Für $a=${fm(q1.a)}$ ist der Richtungsvektor $\\vec{u}=${texVec(uOf(q1.a))}$. Setze diesen Strahl in E ein und löse nach t.`;
  const hu = subV(q2.S, q1.S);
  const s4 = step("Alle Schnittpunkte der Geraden g_a mit E liegen auf einer Geraden h. Gib eine Gleichung von h an.", [...given, glInput("h", q1.S, hu, { line: { of: { p: q1.S, u: hu } } })], `Die berechneten Schnittpunkte $S_1$ und $S_2$ liegen auf h. Welcher Vektor zeigt von $S_1$ nach $S_2$?`, `$h\\colon\\ \\vec{x}=${texVec(q1.S)}+s\\cdot ${texVec(hu)}$`, [
    W("Richtungsvektor", "Differenz der beiden Schnittpunkte (Spitze minus Fuß).", `\\overrightarrow{S_1S_2}=${texVec(q2.S)}-${texVec(q1.S)}=${texVec(hu)}`),
    W("Geradengleichung", "Stützvektor S₁, Richtung wie oben.", `h\\colon\\ \\vec{x}=${texVec(q1.S)}+s\\cdot ${texVec(hu)}`),
  ]);
  s4.hintRetry = `Ziehe zuerst $S_2-S_1$ komponentenweise (Spitze minus Fuß). Das Ergebnis ist die Richtung; als Stützpunkt nimmst du einen der beiden Punkte.`;
  return { intro: [], steps: [s1, s23, s4], context: "pa3" };
}
reg("ebene-lage-parameter", paL1, paL2, paL3);

export type { Content };
void shuffle; void cl; void lineVsPlane; void factorOf; void primitiveVec; void plFromNormal; void texAB; void crossV; void text; void txtPl;
