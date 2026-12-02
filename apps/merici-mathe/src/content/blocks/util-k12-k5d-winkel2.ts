// Jahrgang 12/13 · Kapitel 5.9 (Teil 2, Datei k12-k5d): vwinkel-projektion, vwinkel-quader-diagonalen, vwinkel-koerper-komplex, vwinkel-koerper-sachkontext.
// Siehe scratchpad q/DESIGN-KAP5.md, Abschnitt 5.9. Schrägbilder: coord3 (Kästchenregel), große Maße werden maßstäblich verkleinert gezeichnet (ohne Zahlen).

import type { BlockDef, Content, Rng } from "../types";
import {N, addV, box3, choiceOf, cl, degRound, dotV, fm, intNorm, isCollinear, isZeroV, mulV, n2V, permSign, pick, pm, ptInput, randInt, randV, shuffle, singleFixed, space, step, subV, tn, tp, texAB, texCol, texPt, texVec, vecArrow, vecInput, type V3, type Wrong, angleDeg, QUADS} from "./util-k12-k5";
import { cleanFig, Wfig } from "./util-k12-k5s";
import { mergeSteps } from "./util-k12-k5c";
import {abWrongs, angInfo, angParts, colTxt, degGap, dotChain, dotMistakes, farFromHalf, fracTex, goodDeg, mt, mx, ptxt, reduceFrac, regTo, rowsTex, type Draft, W} from "./util-k12-k5d";

export const winkel2Blocks: BlockDef[] = [];
const reg = regTo(winkel2Blocks);
/** dieselbe Skizze wie in der Aufgabe an die letzte Lösungsweg-Zeile hängen (Regel 7.1) */
function withFig<T extends ReturnType<typeof step>>(steps: T[], fig: Content | null, text: string): T[] {
  const last = steps[steps.length - 1];
  last.worked = [...(last.worked ?? []), ...(fig ? [Wfig("Skizze", text, fig)] : [])];
  return steps;
}
const nz = (rng: Rng, lo: number, hi: number): number => { for (;;) { const v = randInt(rng, lo, hi); if (v !== 0) return v; } };
const goodLen = (x: number): boolean => farFromHalf(x, 1, 0.012);
const TR = "Runde auf Zehntel.";
const GRAD = (x: number) => `${fm(x)}°`;
void QUADS; void permSign; void isCollinear; void ptInput; void shuffle; void fracTex; void reduceFrac; void rowsTex; void texPt; void dotChain;

// ===========================================================================
// 1. vwinkel-projektion

/** Koordinatensystem mit Pfeilen vom Ursprung; Fenster enthält alle Spitzen */
function planeFig(vs: { v: [number, number]; label: string; color?: "accent" | "coral" | "muted"; dashed?: boolean }[]): Content | null {
  const xs = [0, ...vs.map((x) => x.v[0])], ys = [0, ...vs.map((x) => x.v[1])];
  const xMin = Math.floor(Math.min(...xs)) - 1, xMax = Math.ceil(Math.max(...xs)) + 2;
  const yMin = Math.floor(Math.min(...ys)) - 1, yMax = Math.ceil(Math.max(...ys)) + 1;
  if (xMax - xMin > 11 || yMax - yMin > 12) return null;
  return {
    t: "coord", xMin, xMax, yMin, yMax, xLabel: "x₁", yLabel: "x₂",
    lines: vs.map((x) => ({ ...vecArrow([0, 0], x.v, x.label, x.color), ...(x.dashed ? { dashed: true } : {}) })),
  };
}
/** zwei unabhängige Verbindungsvektoren in EINEM Schritt */
const twoV = (p1: [string, string], p2: [string, string], s1: ReturnType<typeof step>, s2: ReturnType<typeof step>) =>
  mergeSteps(`Bestimme die Vektoren von ${p1[0]} nach ${p1[1]} und von ${p2[0]} nach ${p2[1]}.`, [s1, s2], { inline: true, hint: `Lies die Punkte ab und subtrahiere: Spitze minus Fuß. Beginne mit der x₁-Koordinate.`, explanation: [s1, s2].map((x) => x.explanation).join(", ") });
const colTxt2 = (v: readonly number[]) => colTxt(v);

function projVecSteps(b: V3, par: V3, perp: V3, axis: number) {
  const s1 = step("Bestimme den Anteil b∥ von b, der zu a parallel ist.", [vecInput(par, { lead: "\\vec{b}_{\\parallel}=", wrongs: [{ v: perp, message: "Das ist der Anteil senkrecht zu a, nicht parallel.", next: "Der Schatten von b auf die Gerade durch a." } as Wrong, { v: b, message: "Das ist der ganze Vektor b; gesucht ist nur der Teil in Richtung a.", next: "Welcher Teil von b liegt in Richtung von a?" } as Wrong] })], `Welcher Anteil von b bleibt in Richtung von a? Beginne mit der x₁-Komponente von b.`, colTxt2(par), [W("Paralleler Anteil", "Der Teil von b, der in Richtung von a zeigt.", `\\vec{b}_{\\parallel}=${texVec(par)}`)]);
  const s2 = step("Bestimme den Anteil b⊥ von b, der zu a senkrecht ist.", [vecInput(perp, { lead: "\\vec{b}_{\\perp}=", wrongs: [{ v: par, message: "Das ist der Anteil parallel zu a, nicht senkrecht.", next: "b⊥ = b − b∥." } as Wrong, { v: b, message: "Das ist der ganze Vektor b; gesucht ist nur der Teil senkrecht zu a.", next: "b⊥ = b − b∥." } as Wrong] })], `Ziehe b∥ komponentenweise von b ab. Was bleibt in der x₁-Komponente?`, colTxt2(perp), [W("Senkrechter Anteil", "b⊥ = b − b∥.", `\\vec{b}_{\\perp}=\\vec{b}-\\vec{b}_{\\parallel}=${texVec(b)}-${texVec(par)}=${texVec(perp)}`)]);
  s1.hintRetry = `In Richtung von a bleibt nur die ${axis === 0 ? "x₁" : "x₂"}-Komponente von b übrig; die andere Komponente von b∥ ist 0.`;
  s2.hintRetry = `Subtrahiere b∥ komponentenweise von b, zuerst in der ${axis === 0 ? "x₁" : "x₂"}-Komponente; die andere Komponente von b bleibt, weil b∥ dort 0 ist.`;
  return [s1, s2];
}
function projLv1(rng: Rng): Draft | null {
  const axis = randInt(rng, 0, 1);
  const m = randInt(rng, 2, 6);
  const a: V3 = [0, 0, 0]; a[axis] = m;
  const b: V3 = [0, 0, 0];
  b[axis] = randInt(rng, 1, 6); b[1 - axis] = nz(rng, -5, 5);
  const par: V3 = [0, 0, 0]; par[axis] = b[axis];
  const perp = subV(b, par);
  const dot = dotV(a, b);
  const fig = planeFig([{ v: [a[0], a[1]], label: "a", color: "accent" }, { v: [b[0], b[1]], label: "b", color: "coral" }]);
  if (!fig) return null;
  const [s1, s2] = projVecSteps(b, par, perp, axis);
  const s3 = step("Berechne das Skalarprodukt von a und b.", [mx().t("\\vec{a}\\cdot\\vec{b}=").num(dot, dotMistakes(a, b), { width: 3 }).done()], `Multipliziere die x₁-Komponenten von a und b, dann die beiden anderen; addiere.`, String(dot), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("a", "b", a, b))]);
  s3.hintRetry = axis === 0 ? `Beginne mit ${ptxt(a[0])} · ${ptxt(b[0])}; die beiden anderen Produkte sind 0.` : `Das Produkt der x₁-Komponenten ist 0, weil a dort 0 ist. Übrig bleibt ${ptxt(a[1])} · ${ptxt(b[1])}.`;
  const ba = Math.abs(par[axis]);
  const s4 = step("Berechne |a| · |b∥| (Länge von a mal Länge des parallelen Anteils).", [mx().t("\\left|\\vec{a}\\right|\\cdot\\left|\\vec{b}_{\\parallel}\\right|=").num(m * ba, [pm(Math.sqrt(n2V(b)) * m, "Das ist |a| · |b|; gesucht ist die Länge des parallelen Anteils b∥, nicht von b.", "b∥ ist nur der Schatten von b auf a.", "Nimm die Länge von b∥ aus Schritt 1.", 0, undefined, "proj.betrag-b")].filter((x) => Number.isInteger(x.value) && x.value !== m * ba), { width: 3 }).done()], `Multipliziere die Längen von a und b∥; a hat die Komponente ${tn(a[axis])}.`, String(m * ba), [W("Länge mal Länge", "Die Länge von a mal die Länge von b∥.", `\\left|\\vec{a}\\right|\\cdot\\left|\\vec{b}_{\\parallel}\\right|=${tn(m)}\\cdot ${tn(ba)}=${tn(m * ba)}`)]);
  s4.hintRetry = `Die Länge von a ist ${fm(m)}. Für b∥ brauchst du zuerst seine Komponente in Richtung von a; multipliziere die beiden Längen erst zum Schluss.`;
  return { intro: [{ t: "text", parts: ["Der Vektor b wird in einen Anteil parallel zu a und einen Anteil senkrecht zu a zerlegt."] }, mt(`\\vec{a}=${texVec(a)},\\quad \\vec{b}=${texVec(b)}`), fig], steps: [s1, s2, s3, s4], context: "proj1" };
}
function projLv2(rng: Rng): Draft | null {
  const axis = randInt(rng, 0, 1);
  const m = nz(rng, -6, 6);
  if (Math.abs(m) < 2) return null;
  const a: V3 = [0, 0, 0]; a[axis] = m;
  const kind = pick(rng, ["pos", "neg", "neg", "null"] as const);
  const b: V3 = [0, 0, 0];
  const comp = kind === "null" ? 0 : (kind === "pos" ? Math.sign(m) : -Math.sign(m)) * randInt(rng, 1, 6);
  b[axis] = comp; b[1 - axis] = nz(rng, -5, 5);
  if (kind === "null" && Math.abs(b[1 - axis]) < 2) return null;
  const par: V3 = [0, 0, 0]; par[axis] = b[axis];
  const perp = subV(b, par);
  const dot = dotV(a, b);
  const fig = planeFig([{ v: [a[0], a[1]], label: "a", color: "accent" }, { v: [b[0], b[1]], label: "b", color: "coral" }]);
  if (!fig) return null;
  const [s1, s2] = projVecSteps(b, par, perp, axis);
  const s3 = step("Berechne das Skalarprodukt von a und b.", [mx().t("\\vec{a}\\cdot\\vec{b}=").num(dot, [...dotMistakes(a, b), ...(dot !== 0 ? [pm(-dot, "Prüfe das Vorzeichen: Zeigt der Schatten von b in die Richtung von a oder gegen a?", "Das Vorzeichen des Skalarprodukts sagt, ob b∥ in Richtung von a zeigt (positiv) oder gegen a (negativ).", "Vergleiche die Richtung von b∥ mit der von a.", 0, undefined, "proj.vorzeichen")] : [])].filter((x, i, arr) => x.value !== dot && arr.findIndex((y) => y.value === x.value) === i), { width: 3 }).done()], `Multipliziere die x₁-Komponenten von a und b, dann die beiden anderen; addiere.`, String(dot), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("a", "b", a, b))]);
  s3.hintRetry = `Nur die Komponente in Richtung von a zählt: ${ptxt(a[axis])} · ${ptxt(b[axis])}. Die andere Komponente von a ist 0.`;
  const opts = ["b∥ zeigt in Richtung von a, also a · b > 0", "b∥ zeigt gegen a, also a · b < 0", "b∥ ist der Nullvektor, also a · b = 0"];
  const r = dot > 0 ? 0 : dot < 0 ? 1 : 2;
  const s4 = step("Was folgt für b∥ und das Vorzeichen von a · b?", [{ ...singleFixed(opts.map((t, i) => ({ text: t, message: i === r ? undefined : dot > 0 ? "b∥ zeigt in dieselbe Richtung wie a: Das Skalarprodukt ist positiv." : dot < 0 ? "b∥ zeigt gegen a: Das Skalarprodukt ist negativ." : "b steht senkrecht auf a: Der parallele Anteil ist der Nullvektor.", next: "Vergleiche die Richtung von b∥ mit der von a.", short: "Das Vorzeichen von a · b ist das Vorzeichen des Schattens." })), r) }], `Vergleiche b∥ mit a: gleiche Richtung oder Gegenrichtung? Was folgt aus Schritt 3?`, opts[r], [W("Vorzeichen", dot > 0 ? "b∥ zeigt in Richtung von a." : dot < 0 ? "b∥ zeigt gegen a." : "b∥ ist der Nullvektor.", `\\vec{a}\\cdot\\vec{b}=${tn(dot)}${dot > 0 ? ">0" : dot < 0 ? "<0" : "=0"}`)]);
  return { intro: [{ t: "text", parts: ["Der Vektor b wird in einen Anteil parallel zu a und einen Anteil senkrecht zu a zerlegt."] }, mt(`\\vec{a}=${texVec(a)},\\quad \\vec{b}=${texVec(b)}`), fig], steps: [s1, s2, s3, s4], context: `proj2-${kind}` };
}
const A3: V3[] = (() => { const out: V3[] = []; for (const [p, q] of [[3, 4], [4, 3], [6, 8], [8, 6]]) for (const sp of [1, -1]) for (const sq of [1, -1]) { out.push([sp * p, sq * q, 0]); } return out; })();
function projLv3(rng: Rng): Draft | null {
  const a = pick(rng, A3);
  const b = randV(rng, -6, 6, { maxZeros: 1 });
  b[2] = 0;
  if (isZeroV(b) || isCollinear(a, b)) return null;
  const aa = n2V(a), dot = dotV(a, b);
  if (dot === 0) return null;
  const f = dot / aa;
  const par = a.map((x) => cl(x * f, 3)) as V3;
  if (par.some((x) => Math.abs(x * 100 - Math.round(x * 100)) > 1e-6)) return null;
  const perp = subV(b, par);
  const lenPar = Math.abs(dot) / Math.sqrt(aa);
  if (Math.abs(lenPar * 10 - Math.round(lenPar * 10)) > 1e-6) return null;
  const fig = planeFig([{ v: [a[0], a[1]], label: "a", color: "accent" }, { v: [b[0], b[1]], label: "b", color: "coral" }]);
  if (!fig) return null;
  const s1 = step("Berechne das Skalarprodukt von a und b.", [mx().t("\\vec{a}\\cdot\\vec{b}=").num(dot, dotMistakes(a, b), { width: 3 }).done()], `Multipliziere die x₁-Komponenten von a und b, dann die beiden anderen; addiere.`, String(dot), [W("Skalarprodukt", "Produkte bilden und addieren.", dotChain("a", "b", a, b))]);
  const s2 = step("Berechne das Skalarprodukt von a mit sich selbst.", [mx().t("\\vec{a}\\cdot\\vec{a}=").num(aa, dotMistakes(a, a), { width: 3 }).done()], `Quadriere die x₁-, x₂- und x₃-Komponenten von a und addiere sie.`, String(aa), [W("Skalarprodukt mit sich selbst", "Die Quadrate der Komponenten addieren.", dotChain("a", "a", a, a))]);
  const s3 = step("Bestimme den Anteil b∥ von b, der zu a parallel ist.", [vecInput(par, { lead: "\\vec{b}_{\\parallel}=\\frac{\\vec{a}\\cdot\\vec{b}}{\\vec{a}\\cdot\\vec{a}}\\cdot\\vec{a}=", wrongs: [{ v: mulV(a, dot), message: "Du hast nicht durch a · a geteilt.", next: "Der Faktor ist (a · b) geteilt durch (a · a)." } as Wrong, { v: a, message: "Das ist a selbst; der Anteil ist ein Vielfaches r · a mit r = (a · b) / (a · a).", next: "Berechne den Faktor r." } as Wrong, { v: b, message: "Das ist der ganze Vektor b; gesucht ist nur der parallele Anteil.", next: "b∥ = r · a mit r = (a · b) / (a · a)." } as Wrong] })], `Nimm beide Skalarprodukte aus Schritt 1. Welcher Faktor r gehört zu a?`, colTxt2(par), [W("Paralleler Anteil", "b∥ ist das Vielfache von a mit dem Faktor (a · b) / (a · a).", `\\vec{b}_{\\parallel}=\\frac{${tn(dot)}}{${tn(aa)}}\\cdot ${texVec(a)}=${texVec(par)}`)]);
  s3.hintRetry = `Der Faktor ist ${fm(dot)} : ${fm(aa)}. Multipliziere ihn mit jeder Komponente von a.`;
  const s4 = step("Bestimme den Anteil b⊥ von b, der zu a senkrecht ist.", [vecInput(perp, { lead: "\\vec{b}_{\\perp}=\\vec{b}-\\vec{b}_{\\parallel}=", wrongs: [{ v: par, message: "Das ist der Anteil parallel zu a, nicht senkrecht.", next: "b⊥ = b − b∥." } as Wrong, { v: addV(b, par), message: "Du hast b∥ addiert statt abgezogen.", next: "b⊥ = b − b∥." } as Wrong] })], `Ziehe b∥ komponentenweise von b ab; beginne mit der x₁-Komponente.`, colTxt2(perp), [W("Senkrechter Anteil", "b⊥ = b − b∥.", `\\vec{b}_{\\perp}=\\vec{b}-\\vec{b}_{\\parallel}=${texVec(b)}-${texVec(par)}=${texVec(perp)}`)]);
  s4.hintRetry = `Ziehe b∥ komponentenweise von b ab. Beginne mit ${ptxt(b[0])} − ${ptxt(par[0])}.`;
  const da = Math.round(Math.sqrt(aa));
  const s5 = step("Wie lang ist b∥?", [mx().t("\\left|\\vec{b}_{\\parallel}\\right|=").num(cl(lenPar, 2), [pm(cl(Math.sqrt(n2V(b)), 2), "Das ist die Länge von b, nicht die des parallelen Anteils.", "b∥ ist nur der Schatten von b auf a und deshalb kürzer als b.", "Nimm die Komponenten von b∥ aus Schritt 3.", 0, undefined, "proj.betrag-b"), pm(cl(Math.abs(dot), 2), "Das ist |a · b|; durch |a| teilen fehlt noch.", "|b∥| = |a · b| / |a|.", "Teile durch den Betrag von a.", 0, undefined, "proj.durch-a")].filter((x) => Math.abs(x.value - lenPar) > 1e-9), { width: 4 }).done()], "|b∥| = |a · b| / |a|; der Betrag von a ist " + da + ".", String(cl(lenPar, 2)), [W("Länge von b∥", "Betrag des Skalarprodukts durch den Betrag von a.", `\\left|\\vec{b}_{\\parallel}\\right|=\\frac{\\left|\\vec{a}\\cdot\\vec{b}\\right|}{\\left|\\vec{a}\\right|}=\\frac{${tn(Math.abs(dot))}}{${tn(da)}}=${tn(cl(lenPar, 2))}`)]);
  s5.hintRetry = `Der Betrag von a ist die Wurzel aus a · a. Teile dann den Betrag des Skalarprodukts durch diesen Wert.`;
  const m12 = mergeSteps("Berechne die Skalarprodukte a · b und a · a.", [s1, s2], { inline: true, hint: `Berechne a · b und a · a; beginne mit der x₁-Komponente von a.`, explanation: `${dot} und ${aa}` });
  m12.hintRetry = `Beginne mit ${ptxt(a[0])} · ${ptxt(b[0])}; die beiden anderen Produkte kommen dazu. Für a · a quadrierst du die Komponenten von a.`;
  return { intro: [{ t: "text", parts: ["Der Vektor b wird in einen Anteil parallel zu a und einen Anteil senkrecht zu a zerlegt. Gib die Ergebnisse als Dezimalzahl an."] }, mt(`\\vec{a}=${texVec(a)},\\quad \\vec{b}=${texVec(b)}`), fig], steps: [m12, s3, s4, s5], context: "proj3" };
}
reg("vwinkel-projektion", projLv1, projLv2, projLv3);

// ===========================================================================
// 2. vwinkel-quader-diagonalen

const VN: Record<string, [number, number, number]> = { A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0], E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1] };
const NAMES8 = Object.keys(VN);
const nameOf = (c: readonly number[]): string => NAMES8.find((n) => VN[n].every((x, i) => x === c[i]))!;
const flip = (c: readonly number[], idx: number[]): [number, number, number] => c.map((x, i) => (idx.includes(i) ? 1 - x : x)) as [number, number, number];

/** Quader/Würfel mit A im Ursprung, Ecken A…H; für große Maße verkleinert und ohne Zahlen */
function cuboidFig(dim: V3, extraPts: { at: V3; label: string }[] = [], mark: string[] = []): Content | null {
  const s = Math.max(1, Math.ceil(Math.max(...dim) / 5));
  const f = (p: readonly number[]): V3 => p.map((x) => x / s) as V3;
  const hi = f(dim);
  const pt = (n: string): V3 => f(VN[n].map((x, i) => x * dim[i]));
  const fig = space({ segments: box3([0, 0, 0], hi), points: [...NAMES8.map((n) => ({ at: pt(n), label: n, ...(mark.includes(n) ? { color: "coral" as const } : {}) })), ...extraPts.map((p) => ({ at: f(p.at), label: p.label, color: "accent" as const }))], ...(s > 1 ? { numbers: false } : {}) });
  return cleanFig(fig);
}
const CONV = (w: string) => `Der ${w} ABCDEFGH liegt so im Koordinatensystem: A im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse, E auf der x₃-Achse (Grundfläche ABCD in der x₁x₂-Ebene, F, G, H senkrecht über B, C, D).`;
function cubeV(e: number, n: string): V3 { return VN[n].map((x) => x * e) as V3; }

function quadLv1(rng: Rng): Draft | null {
  const e = pick(rng, [1, 2, 3, 4, 5]);
  const V0 = pick(rng, NAMES8);
  const c0 = VN[V0];
  const kind = pick(rng, ["diag-kante", "diag-flaeche", "flaeche-kante", "flaeche-flaeche"] as const);
  const edge = (k: number) => flip(c0, [k]);
  const face = (k: number) => flip(c0, [0, 1, 2].filter((i) => i !== k));
  const space3 = flip(c0, [0, 1, 2]);
  const k1 = randInt(rng, 0, 2);
  let X: [number, number, number], Y: [number, number, number], deg: number;
  if (kind === "diag-kante") { X = space3; Y = edge(k1); deg = 54.7356103; }
  else if (kind === "diag-flaeche") { X = space3; Y = face(k1); deg = 35.2643897; }
  else if (kind === "flaeche-kante") { const k = k1; const other = [0, 1, 2].filter((i) => i !== k); X = flip(c0, other); Y = flip(c0, [other[randInt(rng, 0, 1)]]); deg = 45; }
  else { const [i, j] = shuffle(rng, [0, 1, 2]).slice(0, 2); X = flip(c0, [i, j]); Y = flip(c0, [i, [0, 1, 2].find((k) => k !== i && k !== j)!]); deg = 60; }
  const nV = V0, nX = nameOf(X), nY = nameOf(Y);
  const P0 = cubeV(e, V0), PX = cubeV(e, nX), PY = cubeV(e, nY);
  const u = subV(PX, P0), v = subV(PY, P0);
  const info = angInfo(u, v);
  if (Math.abs(info.deg - deg) > 1e-4) return null;
  const fig = cuboidFig([e, e, e]);
  if (!fig) return null;
  const parts = angParts("", "", u, v, { names: [nV, nX, nY] });
  const sl = goodDeg(info.deg, 0.03) ? 0 : 1;
  const mk = (n1: string, n2: string, X1: V3, Y1: V3) => step(`Bestimme den Vektor von ${n1} nach ${n2}.`, [vecInput(subV(Y1, X1), { lead: `${texAB(n1, n2)}=`, wrongs: abWrongs(X1, Y1, n1, n2) })], `Spitze minus Fuß: Lies die Koordinaten der Ecken aus der Kantenlänge ab.`, colTxt(subV(Y1, X1)), [W("Ecken", "Die Koordinaten der Ecken ergeben sich aus der Kantenlänge.", `${texPt1(n1, X1)},\\quad ${texPt1(n2, Y1)}`), W("Spitze minus Fuß", `Der Pfeil beginnt in ${n1} und endet in ${n2}.`, `${texAB(n1, n2)}=${texCol(Y1.map(tn))}-${texCol(X1.map(tn))}=${texVec(subV(Y1, X1))}`)]);
  const s1 = mk(nV, nX, P0, PX), s2 = mk(nV, nY, P0, PY);
  const s3 = step("Berechne das Skalarprodukt der beiden Vektoren.", [mx().t(`${texAB(nV, nX)}\\cdot ${texAB(nV, nY)}=`).num(info.dot, dotMistakes(u, v), { width: 3 }).done()], `Multipliziere die x₁-Komponenten der beiden Vektoren, dann die anderen; addiere.`, String(info.dot), [parts.dot]);
  s3.hintRetry = `Beginne mit ${ptxt(u[0])} · ${ptxt(v[0])}; die beiden anderen Produkte kommen dazu.`;
  const s4 = step(`Berechne den Winkel zwischen ${nV}${nX} und ${nV}${nY}. ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 1, slack: sl })).done()], `Teile das Skalarprodukt aus Schritt 2 durch das Produkt der Beträge; dann cos⁻¹.`, GRAD(degRound(info.deg)), [parts.cos, parts.ang]);
  s4.hintRetry = `Das Skalarprodukt aus Schritt 2 ist ${fm(info.dot)}. Berechne zuerst die beiden Beträge; dann cos⁻¹ (DEG).`;
  const m12 = twoV([nV, nX], [nV, nY], s1, s2);
  m12.hintRetry = `Die Ecken liegen bei 0 oder bei der Kantenlänge ${fm(e)}. Ziehe die Koordinaten des Fußpunkts von denen der Spitze ab.`;
  return { intro: [{ t: "text", parts: [`Ein Würfel ABCDEFGH hat die Kantenlänge ${e} LE. ${CONV("Würfel")}`] }, fig], steps: withFig([m12, s3, s4], fig, "Der Würfel mit den Ecken der gesuchten Vektoren; die Kantenlänge liefert die Koordinaten."), context: `quad1-${kind}` };
}
const texPt1 = (n: string, p: readonly number[]) => `${n}\\left(${p.map(tn).join("\\,|\\,")}\\right)`;
function quadLv2(rng: Rng): Draft | null {
  const e = pick(rng, [1, 2, 3, 4, 5]);
  const nX = pick(rng, NAMES8), nY = pick(rng, NAMES8);
  const X0 = VN[nX], Y0 = VN[nY];
  const oppX = flip(X0, [0, 1, 2]), oppY = flip(Y0, [0, 1, 2]);
  void oppX;
  if (nX === nY || nameOf(flip(X0, [0, 1, 2])) === nY) return null;
  const u = subV(cubeV(e, nameOf(oppX)), cubeV(e, nX)), v = subV(cubeV(e, nameOf(oppY)), cubeV(e, nY));
  const nXe = nameOf(oppX), nYe = nameOf(oppY);
  const info = angInfo(u, v);
  const fig = cuboidFig([e, e, e]);
  if (!fig) return null;
  const parts = angParts("", "", u, v, { leftTex: texAB(nX, nXe), rightTex: texAB(nY, nYe) });
  const leftT = texAB(nX, nXe), rightT = texAB(nY, nYe);
  const mk = (n1: string, n2: string, X1: V3, Y1: V3) => step(`Bestimme den Vektor von ${n1} nach ${n2}.`, [vecInput(subV(Y1, X1), { lead: `${texAB(n1, n2)}=`, wrongs: abWrongs(X1, Y1, n1, n2) })], "Spitze minus Fuß: Lies die Koordinaten der Ecken aus der Kantenlänge ab.", colTxt(subV(Y1, X1)), [W("Spitze minus Fuß", `Der Pfeil beginnt in ${n1} und endet in ${n2}.`, `${texAB(n1, n2)}=${texCol(Y1.map(tn))}-${texCol(X1.map(tn))}=${texVec(subV(Y1, X1))}`)]);
  const s1 = mk(nX, nXe, cubeV(e, nX), cubeV(e, nXe)), s2 = mk(nY, nYe, cubeV(e, nY), cubeV(e, nYe));
  const s3 = step("Berechne das Skalarprodukt der beiden Vektoren.", [mx().t(`${leftT}\\cdot ${rightT}=`).num(info.dot, dotMistakes(u, v), { width: 3 }).done()], `Multipliziere die x₁-Komponenten der beiden Vektoren, dann die anderen; addiere.`, String(info.dot), [parts.dot]);
  s3.hintRetry = `Beginne mit ${ptxt(u[0])} · ${ptxt(v[0])}; die beiden anderen Produkte kommen dazu.`;
  const prod = 3 * e * e;
  const s4 = step("Berechne das Produkt der beiden Beträge.", [mx().t(`\\left|${leftT}\\right|\\cdot\\left|${rightT}\\right|=`).num(prod, [pm(2 * e * Math.sqrt(3), "Die Beträge sind beide √3 · Kantenlänge: Ihr Produkt hat keine Wurzel mehr.", "√3 · √3 = 3.", "Multipliziere die beiden Beträge: √(3e²) · √(3e²).", 0, undefined, "quader.wurzel-bleibt")].filter((m) => Number.isInteger(m.value)), { width: 3 }).done()], `Jede Raumdiagonale hat den Betrag ${tn(e)} · √3. Wie groß ist das Produkt?`, String(prod), [W("Beträge", "Jede Raumdiagonale hat den Betrag e · √3.", `\\left|${leftT}\\right|=\\sqrt{${sq3(u)}}=${tn(e)}\\sqrt{3}\\quad\\Rightarrow\\quad \\left|${leftT}\\right|\\cdot\\left|${rightT}\\right|=${tn(prod)}`)]);
  s4.hintRetry = `Schreibe das Produkt als (${fm(e)} · √3) · (${fm(e)} · √3) und multipliziere zuerst die Zahlen vor der Wurzel.`;
  const s5 = step(`Berechne den Winkel zwischen den beiden Vektoren. ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 1 })).done()], `Teile das Skalarprodukt aus Schritt 3 durch das Produkt der Beträge aus Schritt 4; dann cos⁻¹.`, GRAD(degRound(info.deg)), [parts.cos, parts.ang]);
  s5.hintRetry = `Der Bruch ist ${fm(info.dot)} geteilt durch ${fm(prod)}. Wandle ihn in eine Dezimalzahl um, dann cos⁻¹ (DEG).`;
  const m12 = twoV([nX, nXe], [nY, nYe], s1, s2);
  m12.hintRetry = `Die Ecken liegen bei 0 oder bei der Kantenlänge ${fm(e)}. Beide Pfeile führen zu gegenüberliegenden Ecken.`;
  return { intro: [{ t: "text", parts: [`Ein Würfel ABCDEFGH hat die Kantenlänge ${e} LE. ${CONV("Würfel")} Gesucht ist der Winkel zwischen den Vektoren ${nX}${nXe} und ${nY}${nYe} (Pfeile von ${nX} nach ${nXe} und von ${nY} nach ${nYe}).`] }, fig], steps: withFig([m12, s3, s4, s5], fig, "Der Würfel mit den beiden Raumdiagonalen als Pfeile; jede hat den Betrag e·√3."), context: info.dot > 0 ? "quad2-spitz" : "quad2-stumpf" };
}
const sq3 = (v: readonly number[]) => v.map((x) => `${tp(x)}^{2}`).join("+");
function quadLv3(rng: Rng): Draft | null {
  const dim: V3 = [2 * randInt(rng, 1, 6), 2 * randInt(rng, 1, 5), 2 * randInt(rng, 1, 4)];
  if (dim[0] === dim[1] && dim[1] === dim[2]) return null;
  const nX = pick(rng, NAMES8), nY = pick(rng, NAMES8);
  if (nX === nY || nameOf(flip(VN[nX], [0, 1, 2])) === nY) return null;
  const M = dim.map((x) => x / 2) as V3;
  const pX = VN[nX].map((x, i) => x * dim[i]) as V3, pY = VN[nY].map((x, i) => x * dim[i]) as V3;
  const u = subV(pX, M), v = subV(pY, M);
  const info = angInfo(u, v);
  if (!goodDeg(info.deg, 0.03)) return null;
  const fig = cuboidFig(dim, [{ at: M, label: "M" }], [nX, nY]);
  if (!fig) return null;
  const parts = angParts("", "", u, v, { names: ["M", nX, nY] });
  const mk = (n1: string, n2: string, X1: V3, Y1: V3) => step(`Bestimme den Vektor von ${n1} nach ${n2}.`, [vecInput(subV(Y1, X1), { lead: `${texAB(n1, n2)}=`, wrongs: abWrongs(X1, Y1, n1, n2) })], "Spitze minus Fuß: Lies die Koordinaten der Ecken und des Mittelpunkts aus den Kantenlängen ab.", colTxt(subV(Y1, X1)), [W("Koordinaten", "Die Ecken liegen bei 0 oder bei der Kantenlänge, M in der Mitte.", `${texPt1("M", M)},\\quad ${texPt1(n2, Y1)}`), W("Spitze minus Fuß", `Der Pfeil beginnt in ${n1} und endet in ${n2}.`, `${texAB(n1, n2)}=${texCol(Y1.map(tn))}-${texCol(X1.map(tn))}=${texVec(subV(Y1, X1))}`)]);
  const s1 = mk("M", nX, M, pX), s2 = mk("M", nY, M, pY);
  const s3 = step("Berechne das Skalarprodukt der beiden Vektoren.", [mx().t(`${texAB("M", nX)}\\cdot ${texAB("M", nY)}=`).num(info.dot, dotMistakes(u, v), { width: 3 }).done()], `Multipliziere die x₁-Komponenten der beiden Vektoren, dann die anderen; addiere.`, String(info.dot), [parts.dot]);
  s3.hintRetry = `Beginne mit ${ptxt(u[0])} · ${ptxt(v[0])}; die beiden anderen Produkte kommen dazu.`;
  const s4 = step(`Berechne den Winkel ${nX}M${nY}. ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 1 })).done()], `Teile das Skalarprodukt aus Schritt 3 durch das Produkt der Beträge; dann cos⁻¹.`, GRAD(degRound(info.deg)), [parts.cos, parts.ang]);
  s4.hintRetry = `Das Skalarprodukt aus Schritt 3 ist ${fm(info.dot)}. Berechne zuerst die beiden Beträge der Vektoren aus Schritt 1.`;
  const scaled = Math.max(...dim) > 5;
  const m12 = twoV(["M", nX], ["M", nY], s1, s2);
  m12.hintRetry = `M liegt in der Mitte: Seine Koordinaten sind die Hälften der Kantenlängen. Die Ecken liegen bei 0 oder bei der Kantenlänge.`;
  return { intro: [{ t: "text", parts: [`Ein Quader ABCDEFGH hat die Kantenlängen AB = ${dim[0]} LE, AD = ${dim[1]} LE und AE = ${dim[2]} LE. ${CONV("Quader")} M ist der Mittelpunkt des Quaders.${scaled ? " Die Zeichnung ist nicht maßstäblich." : ""}`] }, fig], steps: withFig([m12, s3, s4], fig, "Der Quader mit dem Mittelpunkt M; die Ecken liegen bei 0 oder bei der Kantenlänge."), context: "quad3" };
}
reg("vwinkel-quader-diagonalen", quadLv1, quadLv2, quadLv3);

// ===========================================================================
// 3. vwinkel-koerper-komplex

function pyrFig(base: V3[], apex: V3, scale: number, labels: string[], mark: string[] = []): Content | null {
  const f = (p: readonly number[]): V3 => p.map((x) => x / scale) as V3;
  const [A, B, C, D] = base.map(f);
  const S = f(apex);
  const fig = space({
    segments: [{ from: A, to: B, dashed: true }, { from: B, to: C }, { from: C, to: D }, { from: D, to: A, dashed: true }, { from: A, to: S, dashed: true }, { from: B, to: S }, { from: C, to: S }, { from: D, to: S }],
    points: [A, B, C, D, S].map((p, i) => ({ at: p, label: labels[i], ...(mark.includes(labels[i]) ? { color: "coral" as const } : {}) })),
    numbers: false,
  });
  return cleanFig(fig);
}
function stumpfFig(g: number, t: number, h: number, scale: number): Content | null {
  const f = (p: readonly number[]): V3 => p.map((x) => x / scale) as V3;
  const A = f([-g, -g, 0]), B = f([g, -g, 0]), C = f([g, g, 0]), D = f([-g, g, 0]), E = f([-t, -t, h]), F = f([t, -t, h]), G = f([t, t, h]), H = f([-t, t, h]);
  const fig = space({
    segments: [{ from: A, to: B, dashed: true }, { from: B, to: C }, { from: C, to: D }, { from: D, to: A, dashed: true }, { from: E, to: F }, { from: F, to: G }, { from: G, to: H }, { from: H, to: E }, { from: A, to: E, dashed: true }, { from: B, to: F }, { from: C, to: G }, { from: D, to: H }],
    points: [["A", A], ["B", B], ["C", C], ["D", D], ["E", E], ["F", F], ["G", G], ["H", H]].map(([n, p]) => ({ at: p as V3, label: n as string })),
    numbers: false,
  });
  return cleanFig(fig);
}
function komplexLv1(rng: Rng): Draft | null {
  const g1 = randInt(rng, 2, 7), g2 = randInt(rng, 2, 7), h = randInt(rng, 2, 10);
  const A: V3 = [-g1, -g2, 0], B: V3 = [g1, -g2, 0], C: V3 = [g1, g2, 0], D: V3 = [-g1, g2, 0], S: V3 = [0, 0, h];
  const u = subV(S, A), w = subV(C, A);
  const info = angInfo(u, w);
  if (!goodDeg(info.deg, 0.03)) return null;
  const fig = pyrFig([A, B, C, D], S, Math.max(1, Math.ceil(Math.max(g1, g2, h) / 3)), ["A", "B", "C", "D", "S"], ["A", "C", "S"]);
  if (!fig) return null;
  const parts = angParts("", "", u, w, { names: ["A", "S", "C"] });
  const s1 = step(`Bestimme die Koordinaten der Ecke A. Der Mittelpunkt der Grundfläche ist der Ursprung, A liegt links hinten (x₁ und x₂ negativ).`, [ptInput([...A], { name: "A", wrongs: [{ v: [g1, g2, 0], message: "Das ist die gegenüberliegende Ecke C: A hat negative x₁- und x₂-Koordinaten.", next: "Von der Mitte aus geht man eine halbe Seitenlänge in jede Richtung." }, { v: [-g1, -g2, h], message: "Die Grundfläche liegt in der x₁x₂-Ebene: x₃ ist 0.", next: "Welche Höhe hat die Grundfläche?" }, { v: [-g2, -g1, 0], message: "Die Seitenlängen sind vertauscht: x₁ gehört zur Länge " + 2 * g1 + " LE.", next: "Welche Seite liegt in x₁-Richtung?" }] })], "Von der Mitte der Grundfläche geht man in x₁ und x₂ jeweils um die halbe Seitenlänge.", `A(${A.map(fm).join(" | ")})`, [W("Ecke A", `Die Grundfläche ist ein Rechteck mit den Seiten ${2 * g1} LE (x₁) und ${2 * g2} LE (x₂), ihre Mitte der Ursprung.`, `A\\left(${A.map(tn).join("\\,|\\,")}\\right)`)]);
  const mk = (n1: string, n2: string, X: V3, Y: V3) => step(`Bestimme den Vektor von ${n1} nach ${n2}.`, [vecInput(subV(Y, X), { lead: `${texAB(n1, n2)}=`, wrongs: [...abWrongs(X, Y, n1, n2), ...(n2 === "S" ? [{ v: [g1, g2, 0] as V3, message: "Die Spitze liegt " + h + " LE senkrecht über der Mitte der Grundfläche: Auch die Höhe gehört zum Vektor.", next: "Die Spitze S hat die Koordinaten (0 | 0 | " + h + ")." } as Wrong] : [])] })], `Spitze minus Fuß; die Spitze S(0 | 0 | ${h}) liegt senkrecht über dem Ursprung.`, colTxt(subV(Y, X)), [W("Spitze minus Fuß", `Der Pfeil beginnt in ${n1} und endet in ${n2}.`, `${texAB(n1, n2)}=${texCol(Y.map(tn))}-${texCol(X.map(tn))}=${texVec(subV(Y, X))}`)]);
  const s2 = mk("A", "S", A, S), s3 = mk("A", "C", A, C);
  const s4 = step(`Berechne den Winkel zwischen der Kante AS und der Diagonale AC der Grundfläche. ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 1 })).done()], `Bilde AS · AC und teile durch das Produkt der Beträge; dann cos⁻¹.`, GRAD(degRound(info.deg)), [parts.dot, parts.cos, parts.ang]);
  s4.hintRetry = `Das Skalarprodukt AS · AC ist ${fm(info.dot)}. Teile es durch das Produkt der Beträge; dann cos⁻¹ (DEG).`;
  const m12 = twoV(["A", "S"], ["A", "C"], s2, s3);
  m12.hintRetry = `S hat die x₃-Koordinate ${fm(h)}, C die x₃-Koordinate 0. Die x₁- und x₂-Werte liest du aus den halben Seitenlängen ab.`;
  return { intro: [{ t: "text", parts: [`Eine gerade Pyramide hat als Grundfläche das ${g1 === g2 ? "Quadrat" : "Rechteck"} ABCD mit den Seitenlängen ${2 * g1} LE (in x₁-Richtung) und ${2 * g2} LE (in x₂-Richtung); die Spitze S liegt ${h} LE senkrecht über dem Mittelpunkt der Grundfläche. Der Mittelpunkt der Grundfläche ist der Ursprung, die Grundfläche liegt in der x₁x₂-Ebene. Die Zeichnung ist nicht maßstäblich.`] }, fig], steps: withFig([s1, m12, s4], fig, "Die Pyramide mit hervorgehobenen Ecken A, C und S: AS und AC schließen den gesuchten Winkel ein."), context: g1 === g2 ? "komplex1-quadrat" : "komplex1-rechteck" };
}
function komplexLv2(rng: Rng): Draft | null {
  const g = randInt(rng, 3, 14), t = randInt(rng, 1, g - 1), h = randInt(rng, 2, 12);
  const A: V3 = [-g, -g, 0], B: V3 = [g, -g, 0], E: V3 = [-t, -t, h];
  const u = subV(E, A), w = subV(B, A);
  const info = angInfo(u, w);
  const len = Math.sqrt(n2V(u));
  if (!goodDeg(info.deg, 0.03) || !goodLen(len) || Math.abs(len - Math.round(len)) < 1e-9) return null;
  const fig = stumpfFig(g, t, h, Math.max(1, Math.ceil(Math.max(g, h) / 3)));
  if (!fig) return null;
  const parts = angParts("", "", u, w, { names: ["A", "E", "B"] });
  const s1 = step("Bestimme die Koordinaten der Ecke E (Deckfläche, links hinten).", [ptInput([...E], { name: "E", wrongs: [{ v: [-g, -g, h], message: "Die Deckfläche ist kleiner als die Grundfläche: Ihre halbe Seitenlänge ist " + t + ".", next: "Welche Seitenlänge hat die Deckfläche?" }, { v: [-t, -t, 0], message: "E liegt in der Höhe " + h + " LE über der Grundfläche.", next: "Welche x₃-Koordinate hat die Deckfläche?" }] })], `Welche x₃-Koordinate hat E, und wie weit liegen die Ecken der Deckfläche von der Mitte entfernt?`, `E(${E.map(fm).join(" | ")})`, [W("Ecke E", `Deckfläche: halbe Seitenlänge ${t} LE, Höhe ${h} LE.`, `E\\left(${E.map(tn).join("\\,|\\,")}\\right)`)]);
  const mk = (n1: string, n2: string, X: V3, Y: V3) => step(`Bestimme den Vektor von ${n1} nach ${n2}.`, [vecInput(subV(Y, X), { lead: `${texAB(n1, n2)}=`, wrongs: abWrongs(X, Y, n1, n2) })], "Spitze minus Fuß.", colTxt(subV(Y, X)), [W("Spitze minus Fuß", `Der Pfeil beginnt in ${n1} und endet in ${n2}.`, `${texAB(n1, n2)}=${texCol(Y.map(tn))}-${texCol(X.map(tn))}=${texVec(subV(Y, X))}`)]);
  const s2 = mk("A", "E", A, E), s3 = mk("A", "B", A, B);
  const s4 = step(`Berechne den Winkel zwischen der Kante AE und der Grundkante AB. ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 1 })).done()], `Bilde zuerst AE · AB; beginne mit der x₁-Komponente.`, GRAD(degRound(info.deg)), [parts.dot, parts.cos, parts.ang]);
  s4.hintRetry = `Das Skalarprodukt AE · AB ist ${ptxt(w[0])} · ${ptxt(u[0])}, weil AB nur eine Komponente ungleich 0 hat.`;
  const s5 = step("Wie lang ist die Kante AE? Runde auf Zehntel.", [mx().t(`\\left|${texAB("A", "E")}\\right|=\\sqrt{${tn(n2V(u))}}\\approx`).num(len, [pm(n2V(u), "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Der Betrag ist die Wurzel aus der Quadratsumme.", "Wurzeltaste am Taschenrechner.", 0, undefined, "komplex.wurzel")], { round: 1, width: 4, unit: "LE" }).done()], `Quadriere die x₁-, x₂- und x₃-Komponenten von AE, addiere, dann Wurzel.`, `${fm(degRound(len))} LE`, [W("Länge", "Quadratsumme, dann Wurzel.", `\\left|${texAB("A", "E")}\\right|=\\sqrt{${sq3(u)}}=\\sqrt{${tn(n2V(u))}}\\approx ${tn(degRound(len))}`)]);
  s5.hintRetry = `Quadriere zuerst ${ptxt(u[0])}; die Quadrate der x₂- und x₃-Komponenten kommen dazu.`;
  const m12 = twoV(["A", "E"], ["A", "B"], s2, s3);
  m12.hintRetry = `A liegt links hinten in der Grundfläche, nicht im Ursprung. AE hat deshalb nicht die Koordinaten von E; AB hat nur eine Komponente ungleich 0.`;
  return { intro: [{ t: "text", parts: [`Ein Pyramidenstumpf (zum Beispiel ein Lampenschirm) hat die quadratische Grundfläche ABCD mit der Seitenlänge ${2 * g} LE, die quadratische Deckfläche EFGH mit der Seitenlänge ${2 * t} LE und die Höhe ${h} LE. Der Mittelpunkt der Grundfläche ist der Ursprung, die Kanten der Flächen sind parallel zu den Achsen, E liegt über A (links hinten). Die Zeichnung ist nicht maßstäblich.`] }, fig], steps: withFig([s1, m12, s4, s5], fig, "Der Pyramidenstumpf: Die Kante AE und die Grundkante AB schließen den gesuchten Winkel ein."), context: "komplex2" };
}
function komplexLv3(rng: Rng): Draft | null {
  const g = randInt(rng, 3, 14), t = randInt(rng, 1, g - 1), h = randInt(rng, 2, 12);
  const A: V3 = [-g, -g, 0], B: V3 = [g, -g, 0], E: V3 = [-t, -t, h], F: V3 = [t, -t, h];
  const hs: V3 = [0, g - t, h];
  const angBase = angleDeg(hs, [0, 1, 0]);
  const aE = angleDeg(subV(A, E), subV(F, E));
  const len = Math.sqrt(n2V(hs));
  if (!goodDeg(angBase, 0.03) || !goodDeg(aE, 0.03) || !goodLen(len) || Math.abs(len - Math.round(len)) < 1e-9) return null;
  const fig = stumpfFig(g, t, h, Math.max(1, Math.ceil(Math.max(g, h) / 3)));
  if (!fig) return null;
  const s1 = step("Bestimme den Vektor hs von der Mitte der Grundkante AB zur Mitte der Deckkante EF.", [vecInput(hs, { lead: "\\vec{h}_{s}=", wrongs: [{ v: [0, -(g - t), h], message: "Die Grundkante AB liegt weiter hinten (x₂ = " + -g + "), die Deckkante bei x₂ = " + -t + ": Spitze minus Fuß.", next: "Mitte von AB: (0 | " + -g + " | 0), Mitte von EF: (0 | " + -t + " | " + h + ")." } as Wrong, { v: [0, 0, h], message: "Auch in x₂-Richtung ändert sich etwas: Die Deckkante liegt weiter vorn als die Grundkante.", next: "Vergleiche die x₂-Koordinaten der beiden Kantenmitten." } as Wrong] })], "Spitze minus Fuß; die Kantenmitten haben x₁ = 0.", colTxt(hs), [W("Kantenmitten", "Mitte von AB und Mitte von EF.", `\\left(0\\,|\\,${tn(-g)}\\,|\\,0\\right),\\quad \\left(0\\,|\\,${tn(-t)}\\,|\\,${tn(h)}\\right)`), W("Spitze minus Fuß", "Mitte von EF minus Mitte von AB.", `\\vec{h}_{s}=${texVec(hs)}`)]);
  s1.hintRetry = `Die Mitte von AB liegt bei x₂ = ${fm(-g)}, die Mitte von EF bei x₂ = ${fm(-t)}. Spitze minus Fuß gilt auch hier.`;
  const s2 = step("Wie lang ist hs? Runde auf Zehntel.", [mx().t(`\\left|\\vec{h}_{s}\\right|=\\sqrt{${tn(n2V(hs))}}\\approx`).num(len, [pm(n2V(hs), "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Der Betrag ist die Wurzel aus der Quadratsumme.", "Wurzeltaste am Taschenrechner.", 0, undefined, "komplex.wurzel")], { round: 1, width: 4, unit: "LE" }).done()], `Quadriere die x₁-, x₂- und x₃-Komponenten von hs, addiere, dann Wurzel.`, `${fm(degRound(len))} LE`, [W("Länge", "Quadratsumme, dann Wurzel.", `\\left|\\vec{h}_{s}\\right|=\\sqrt{${sq3(hs)}}=\\sqrt{${tn(n2V(hs))}}\\approx ${tn(degRound(len))}`)]);
  s2.hintRetry = `Die x₁-Komponente von hs ist 0 und fällt weg. Quadriere ${ptxt(hs[1])} und ${ptxt(hs[2])} und addiere.`;
  const cosB = (g - t) / len;
  const s3 = step(`Unter welchem Winkel ist die Seitenfläche gegen die Grundfläche geneigt? Winkel zwischen hs und der x₂-Richtung. ${TR}`, [mx().t("\\varepsilon=").gap(degGap(angBase, cosB, { row: 0, supplement: false, g: "ε" })).done()], `Bilde hs · e₂ mit e₂ = (0 | 1 | 0). Was ergibt das für cos(ε)?`, GRAD(degRound(angBase)), [W("Neigungswinkel", "Der Winkel zwischen hs und der x₂-Achse (in der Grundfläche).", `\\cos(\\varepsilon)=\\frac{\\vec{h}_{s}\\cdot\\vec{e}_{2}}{\\left|\\vec{h}_{s}\\right|}=\\frac{${tn(g - t)}}{\\sqrt{${tn(n2V(hs))}}}\\ \\Rightarrow\\ \\varepsilon\\approx ${tn(degRound(angBase))}^{\\circ}`)]);
  s3.hintRetry = `hs · e₂ ist die x₂-Komponente von hs: ${fm(hs[1])}. Teile sie durch |hs| aus Schritt 2.`;
  const uA = subV(A, E), uF = subV(F, E);
  const pe = angParts("", "", uA, uF, { greek: "\\varepsilon", names: ["E", "A", "F"] });
  const s4 = step(`Berechne den Winkel am Punkt E zwischen den Kanten EA und EF der Seitenfläche. ${TR}`, [mx().t("\\varphi=").gap(degGap(aE, angInfo(uA, uF).cos, { row: 1, g: "φ" })).done()], `Bilde EA und EF von E aus; beginne mit der x₁-Komponente. Dann cos⁻¹.`, GRAD(degRound(aE)), [pe.dot, pe.cos, pe.ang]);
  s4.hintRetry = `Beginne mit ${ptxt(uA[0])} · ${ptxt(uF[0])}; die beiden anderen Produkte kommen dazu.`;
  void B;
  return { intro: [{ t: "text", parts: [`Ein Pyramidenstumpf hat die quadratische Grundfläche ABCD mit der Seitenlänge ${2 * g} LE, die quadratische Deckfläche EFGH mit der Seitenlänge ${2 * t} LE und die Höhe ${h} LE. Der Mittelpunkt der Grundfläche ist der Ursprung, die Kanten der Flächen sind parallel zu den Achsen (E über A, F über B). Die Seitenfläche ABFE ist ein gleichschenkliges Trapez. Die Zeichnung ist nicht maßstäblich.`] }, fig], steps: withFig([s1, s2, s3, s4], fig, "Der Pyramidenstumpf: hs verbindet die Mitten der Grund- und Deckkante; EA und EF liegen in der Seitenfläche."), context: "komplex3" };
}
reg("vwinkel-koerper-komplex", komplexLv1, komplexLv2, komplexLv3);

// ===========================================================================
// 4. vwinkel-koerper-sachkontext

interface DachCtx { id: string; text: (w: number, l: number, h: number) => string; w: [number, number]; l: [number, number]; h: [number, number]; roof: string }
const DAECHER: DachCtx[] = [
  { id: "pavillon", roof: "Dach", w: [8, 24], l: [8, 24], h: [2, 6], text: (w, l, h) => `Ein Pavillon hat ein Pyramidendach über einer rechteckigen Grundfläche der Breite ${w} m und der Länge ${l} m. Die Dachspitze S liegt ${h} m über der Mitte der Grundfläche.` },
  { id: "zelt", roof: "Zeltdach", w: [6, 16], l: [6, 16], h: [2, 5], text: (w, l, h) => `Ein Festzelt hat ein Pyramidendach über einer rechteckigen Grundfläche der Breite ${w} m und der Länge ${l} m. Die Spitze S liegt ${h} m über der Mitte der Grundfläche.` },
  { id: "turm", roof: "Turmhaube", w: [4, 12], l: [4, 12], h: [2, 6], text: (w, l, h) => `Ein Aussichtsturm hat eine Pyramidenhaube über einer rechteckigen Grundfläche der Breite ${w} m und der Länge ${l} m. Die Spitze S liegt ${h} m über der Mitte der Grundfläche.` },
];
function dachBase(rng: Rng): { c: DachCtx; w: number; l: number; h: number } | null {
  const c = pick(rng, DAECHER);
  const ev = (r: [number, number]) => 2 * randInt(rng, Math.ceil(r[0] / 2), Math.floor(r[1] / 2));
  const w = ev(c.w), l = ev(c.l), h = randInt(rng, c.h[0], c.h[1]);
  if (w === l) return null;
  return { c, w, l, h };
}
function dachFig(w: number, l: number, h: number): Content | null {
  const s = Math.max(1, Math.ceil(Math.max(w, l, h) / 5));
  const A: V3 = [0, 0, 0], B: V3 = [w, 0, 0], C: V3 = [w, l, 0], D: V3 = [0, l, 0], S: V3 = [w / 2, l / 2, h];
  const f = (p: V3): V3 => p.map((x) => x / s) as V3;
  const fig = space({
    segments: [[A, B, true], [B, C, false], [C, D, false], [D, A, true], [A, S, true], [B, S, false], [C, S, false], [D, S, false]].map(([p, q, d]) => ({ from: f(p as V3), to: f(q as V3), ...(d ? { dashed: true } : {}) })),
    points: [["A", A], ["B", B], ["C", C], ["D", D], ["S", S]].map(([n, p]) => ({ at: f(p as V3), label: n as string })),
    numbers: false,
  });
  return cleanFig(fig);
}
function sachLv1(rng: Rng): Draft | null {
  const b = dachBase(rng);
  if (!b) return null;
  const { c, w, l, h } = b;
  const A: V3 = [0, 0, 0], C: V3 = [w, l, 0], M: V3 = [w / 2, l / 2, 0], S: V3 = [w / 2, l / 2, h];
  const u = subV(S, A), v = subV(C, A);
  const info = angInfo(u, v);
  if (!goodDeg(info.deg, 0.03)) return null;
  const fig = dachFig(w, l, h);
  if (!fig) return null;
  const s1 = step("Bestimme den Mittelpunkt M der Grundfläche (Schnittpunkt der Diagonalen).", [ptInput([...M], { name: "M", unit: "m", wrongs: [{ v: C, message: "Das ist die Ecke C. M liegt in der Mitte der Diagonale AC.", next: "Mittelwert der Koordinaten von A und C." }, { v: [w, l / 2, 0], message: "M liegt in der Mitte beider Seiten: Auch x₁ wird halbiert.", next: "Halbiere die Breite und die Länge." }] })], `M liegt in der Mitte von A und C. Was ergibt (${tn(w)} + 0) / 2 für x₁?`, `M(${M.map((x) => fm(x) + " m").join(" | ")})`, [W("Mitte der Diagonale", "Die Diagonalen eines Rechtecks halbieren sich.", `M=\\left(\\frac{${tn(w)}\\,\\text{m}}{2}\\,|\\,\\frac{${tn(l)}\\,\\text{m}}{2}\\,|\\,0\\,\\text{m}\\right)=\\left(${tn(w / 2)}\\,\\text{m}\\,|\\,${tn(l / 2)}\\,\\text{m}\\,|\\,0\\,\\text{m}\\right)`)]);
  const s2 = step("Bestimme die Koordinaten der Spitze S.", [ptInput([...S], { name: "S", unit: "m", wrongs: [{ v: [w, l, h], message: "Die Spitze liegt über der Mitte der Grundfläche, nicht über C.", next: "Gehe von M aus senkrecht nach oben." }, { v: M, message: "Das ist M. Die Spitze liegt noch " + h + " m höher.", next: "Addiere die Höhe zur x₃-Koordinate." }] })], "Von M aus nur in x₃-Richtung gehen.", `S(${S.map((x) => fm(x) + " m").join(" | ")})`, [W("Spitze", `S liegt ${h} m senkrecht über M.`, `S\\left(${tn(w / 2)}\\,\\text{m}\\,|\\,${tn(l / 2)}\\,\\text{m}\\,|\\,${tn(h)}\\,\\text{m}\\right)`)]);
  const s3 = step("Bestimme den Vektor von A nach S.", [vecInput(u, { lead: `${texAB("A", "S")}=`, trail: "\\,\\text{m}", wrongs: abWrongs(A, S, "A", "S") })], `Von den Koordinaten von S die von A abziehen; x₃ ist ${tn(h)}.`, colTxt(u, "m"), [W("Spitze minus Fuß", "Der Pfeil beginnt in A und endet in S.", `${texAB("A", "S")}=${texCol(S.map(tn))}\\,\\text{m}-${texCol(A.map(tn))}\\,\\text{m}=${texVec(u, { unit: "m" })}`)]);
  s3.hintRetry = `Der Pfeil beginnt in A, dem Ursprung. Also sind die Komponenten von AS die Koordinaten von S.`;
  const s4 = step(`Wie groß ist der Winkel zwischen der Dachkante AS und der Bodendiagonale AC? ${TR}`, [mx().t("\\alpha=").gap(degGap(info.deg, info.cos, { row: 2 })).done()], `Teile AS · AC durch das Produkt der Beträge; die Einheit m² kürzt sich.`, GRAD(degRound(info.deg)), [W("Skalarprodukt", "Mit Einheit in jeder Zeile.", `${texAB("A", "S")}\\cdot ${texAB("A", "C")}=\\left(${u.map((x, i) => `${tp(x)}\\cdot ${tp(v[i])}`).join("+")}\\right)\\text{m}^{2}=${tn(info.dot)}\\,\\text{m}^{2}`), W("Beträge und Kosinus", "Beide Beträge in m.", `\\cos(\\alpha)=\\frac{${tn(info.dot)}\\,\\text{m}^{2}}{\\sqrt{${tn(info.na)}\\,\\text{m}^{2}}\\cdot\\sqrt{${tn(info.nb)}\\,\\text{m}^{2}}}`), W("Winkel", "cos⁻¹ im Gradmaß, auf Zehntel runden.", `\\alpha\\approx ${tn(degRound(info.deg))}^{\\circ}`)]);
  s4.hintRetry = `AS · AC ist ${fm(info.dot)} m². Teile durch |AS| · |AC|; die Einheit m² kürzt sich.`;
  return { intro: [{ t: "text", parts: [`${c.text(w, l, h)} Das Koordinatensystem (Einheit m): A im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse, die x₃-Achse zeigt nach oben. Die Zeichnung ist nicht maßstäblich.`] }, fig], steps: withFig([s1, s2, s3, s4], fig, "Das Pyramidendach: Die Dachkante AS und die Bodendiagonale AC schließen den gesuchten Winkel ein."), context: `sach1-${c.id}` };
}
function sachLv2(rng: Rng): Draft | null {
  const b = dachBase(rng);
  if (!b) return null;
  const { c, w, l, h } = b;
  const A: V3 = [0, 0, 0], S: V3 = [w / 2, l / 2, h];
  const u = subV(S, A);
  const len = Math.sqrt(n2V(u));
  if (!goodLen(len) || Math.abs(len - Math.round(len)) < 1e-9) return null;
  const fig = dachFig(w, l, h);
  if (!fig) return null;
  const right = pick(rng, ["Ursprung in einer Grundflächenecke, x₁ und x₂ auf den Grundkanten, x₃ senkrecht nach oben", "Ursprung in einer Ecke der Grundfläche, Achsen auf zwei Grundkanten und der Senkrechten"]);
  const WR = [
    { text: "Ursprung in der Spitze S, Achsen entlang der drei Dachkanten, die in S zusammenlaufen", message: "Die Achsen müssen aufeinander senkrecht stehen; die Dachkanten tun das nicht.", next: "Welche Kanten der Anlage stehen senkrecht aufeinander?", short: "Achsen brauchen rechte Winkel." },
    { text: "Ursprung in der Mitte der Grundfläche, x₃-Achse entlang einer Dachkante nach oben", message: "Die x₃-Achse muss senkrecht auf der Grundfläche stehen; die Dachkante tut das nicht.", next: "Welche Richtung steht senkrecht auf der Grundfläche?", short: "Die x₃-Achse muss senkrecht auf der Grundfläche stehen." },
    { text: "Ursprung in der Spitze S, x₃-Achse entlang der Dachkante SA, x₁ und x₂ in der Grundfläche", message: "Die x₃-Achse muss senkrecht auf der Grundfläche stehen; die Dachkante SA tut das nicht.", next: "Welche Richtung steht senkrecht auf der Grundfläche?", short: "Die x₃-Achse muss senkrecht auf der Grundfläche stehen." },
  ];
  const s1 = step("Welche Wahl des Koordinatensystems vereinfacht die Rechnung?", [choiceOf(rng, right, shuffle(rng, WR).slice(0, 2))], `Welche drei Kanten stehen paarweise senkrecht? Lege x₁, x₂ und x₃ dorthin.`, right, [W("Koordinatensystem", "Eine Ecke der Grundfläche als Ursprung, die Grundkanten als Achsen, die Senkrechte als x₃-Achse.", `A\\left(0\\,|\\,0\\,|\\,0\\right),\\ B\\left(${tn(w)}\\,|\\,0\\,|\\,0\\right),\\ D\\left(0\\,|\\,${tn(l)}\\,|\\,0\\right)`)]);
  const s2 = step("Bestimme die Koordinaten der Spitze S in diesem Koordinatensystem (Ursprung A, x₁ entlang AB, x₂ entlang AD, Einheit m).", [ptInput([...S], { name: "S", unit: "m", wrongs: [{ v: [w, l, h], message: "Die Spitze liegt über der Mitte der Grundfläche, nicht über C.", next: "Gehe von A zur Mitte der Grundfläche und dann nach oben." }, { v: [w / 2, l / 2, 0], message: "Das ist die Mitte der Grundfläche; die Spitze liegt noch " + h + " m höher.", next: "Addiere die Höhe zur x₃-Koordinate." }] })], `Von A aus zur Mitte: halbiere ${tn(w)} und ${tn(l)}, dann nach oben.`, `S(${S.map((x) => fm(x) + " m").join(" | ")})`, [W("Spitze", "Halbe Breite, halbe Länge, volle Höhe.", `S\\left(${tn(w / 2)}\\,\\text{m}\\,|\\,${tn(l / 2)}\\,\\text{m}\\,|\\,${tn(h)}\\,\\text{m}\\right)`)]);
  const n = n2V(u);
  const s3 = step("Wie lang ist die Dachkante AS? Runde auf Zehntel.", [mx().t(`\\left|${texAB("A", "S")}\\right|=\\sqrt{${tn(n)}\\,\\text{m}^{2}}\\approx`).num(len, [pm(n, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Die Länge ist die Wurzel aus der Quadratsumme.", "Wurzeltaste am Taschenrechner.", 0, undefined, "sach.wurzel")], { round: 1, width: 4, unit: "m" }).done()], `Bilde AS und quadriere die x₁-, x₂- und x₃-Komponenten.`, `${fm(degRound(len))} m`, [W("Verbindungsvektor", "Spitze minus Fuß, Einheit m.", `${texAB("A", "S")}=${texCol(S.map(tn))}\\,\\text{m}-${texCol(A.map(tn))}\\,\\text{m}=${texVec(u, { unit: "m" })}`), W("Länge", "Wurzel aus der Quadratsumme, Einheit m.", `\\left|${texAB("A", "S")}\\right|=\\sqrt{${sq3(u)}\\,\\text{m}^{2}}=\\sqrt{${tn(n)}\\,\\text{m}^{2}}\\approx ${tn(degRound(len))}\\,\\text{m}`)]);
  s3.hintRetry = `Quadriere zuerst ${ptxt(u[0])}; die Quadrate der anderen beiden Komponenten kommen dazu.`;
  return { intro: [{ t: "text", parts: [`${c.text(w, l, h)} Wie lang ist die Dachkante AS? Die Zeichnung ist nicht maßstäblich.`] }, fig], steps: withFig([s1, s2, s3], fig, "Das Pyramidendach mit der Dachkante AS von der Ecke A zur Spitze S."), context: `sach2-${c.id}` };
}
function sachLv3(rng: Rng): Draft | null {
  const b = dachBase(rng);
  if (!b) return null;
  const { c, w, l, h } = b;
  if ((w * l * h) % 3 !== 0) return null;
  const A: V3 = [0, 0, 0], S: V3 = [w / 2, l / 2, h];
  const u = subV(S, A);
  const n = n2V(u);
  const len = Math.sqrt(n);
  if (!goodLen(len) || Math.abs(len - Math.round(len)) < 1e-9) return null;
  const vol = (w * l * h) / 3;
  const fig = dachFig(w, l, h);
  if (!fig) return null;
  const s1 = step("Berechne das Volumen der Pyramide (Volumen = ein Drittel mal Grundfläche mal Höhe).", [mx().t(`V=\\frac{1}{3}\\cdot ${tn(w)}\\,\\text{m}\\cdot ${tn(l)}\\,\\text{m}\\cdot ${tn(h)}\\,\\text{m}=`).num(vol, [pm(w * l * h, "Bei der Pyramide gehört der Faktor ⅓ dazu.", "Das Volumen einer Pyramide ist ein Drittel von Grundfläche mal Höhe.", "Teile das Produkt durch 3.", 0, undefined, "sach.drittel"), pm(cl((w * l) / 3), "Die Höhe fehlt: Volumen = Grundfläche mal Höhe durch 3.", "Das Volumen braucht auch die Höhe.", "Multipliziere noch mit der Höhe.", 0, undefined, "sach.hoehe")].filter((m) => m.value !== vol), { width: 5, unit: "m³" }).done()], "$V=\\frac{1}{3}\\cdot G\\cdot h$ mit $G$ als Grundfläche (Breite mal Länge).", `${vol} m³`, [W("Volumen", "Ein Drittel mal Grundfläche mal Höhe; die Einheit steht in jeder Zeile.", `V=\\frac{1}{3}\\cdot G\\cdot h=\\frac{1}{3}\\cdot ${tn(w * l)}\\,\\text{m}^{2}\\cdot ${tn(h)}\\,\\text{m}=${tn(vol)}\\,\\text{m}^{3}`)]);
  s1.hintRetry = `Die Grundfläche ist ein Rechteck aus Länge und Breite: ${fm(w)} · ${fm(l)}. Die Höhe ${fm(h)} kommt erst danach ins Spiel.`;
  const s2 = step("Wie lang ist die Dachkante AS? Runde auf Zehntel.", [mx().t(`\\left|${texAB("A", "S")}\\right|=\\sqrt{${tn(n)}\\,\\text{m}^{2}}\\approx`).num(len, [pm(n, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Die Länge ist die Wurzel aus der Quadratsumme.", "Wurzeltaste am Taschenrechner.", 0, undefined, "sach.wurzel")], { round: 1, width: 4, unit: "m" }).done()], `Bilde AS und quadriere die x₁-, x₂- und x₃-Komponenten.`, `${fm(degRound(len))} m`, [W("Verbindungsvektor", "Spitze minus Fuß, Einheit m.", `${texAB("A", "S")}=${texVec(S, { unit: "m" })}`), W("Länge", "Wurzel aus der Quadratsumme, Einheit m.", `\\left|${texAB("A", "S")}\\right|=\\sqrt{${sq3(u)}\\,\\text{m}^{2}}=\\sqrt{${tn(n)}\\,\\text{m}^{2}}\\approx ${tn(degRound(len))}\\,\\text{m}`)]);
  s2.hintRetry = `Quadriere zuerst ${ptxt(u[0])}; die Quadrate der anderen beiden Komponenten kommen dazu.`;
  const r = degRound(len);
  const wrongs = [degRound(len * 10), degRound(len / 10)].filter((x) => x !== r);
  const rightT = `etwa ${fm(r)} m`;
  const s3 = step(`Passt dein Ergebnis zur Anlage (Breite ${w} m, Länge ${l} m, Höhe ${h} m)? Welche Länge der Dachkante ist plausibel?`, [choiceOf(rng, rightT, wrongs.map((x) => ({ text: `etwa ${fm(x)} m`, message: x > r ? "So lang ist die Kante nicht: Sie ist kürzer als die Diagonale der Grundfläche plus die Höhe." : "So kurz ist die Kante nicht: Sie ist länger als die halbe Diagonale der Grundfläche.", next: "Schätze: Die Kante ist länger als die Höhe, aber kürzer als die Grundfläche und die Höhe zusammen.", short: "Prüfe die Größenordnung." })))], `Vergleiche deine Länge mit Breite ${tn(w)}, Länge ${tn(l)} und Höhe ${tn(h)}.`, rightT, [W("Größenordnung", "Die Kante verbindet eine Ecke mit der Spitze: Sie ist länger als die Höhe, aber kürzer als Breite plus Länge plus Höhe (Umweg über die Kanten der Grundfläche und die Höhe).", `${tn(h)}\\,\\text{m}<${tn(r)}\\,\\text{m}<${tn(w + l + h)}\\,\\text{m}`)]);
  return { intro: [{ t: "text", parts: [`${c.text(w, l, h)} Das Koordinatensystem (Einheit m): A im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse, die x₃-Achse zeigt nach oben. Die Zeichnung ist nicht maßstäblich.`] }, fig], steps: withFig([s1, s2, s3], fig, "Das Pyramidendach im Schrägbild: A im Ursprung, die Spitze S über der Mitte der Grundfläche."), context: `sach3-${c.id}` };
}
reg("vwinkel-koerper-sachkontext", sachLv1, sachLv2, sachLv3);
void intNorm; void addV; void N; void texPt1;
