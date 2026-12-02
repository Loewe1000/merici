// Jahrgang 12/13 · Kapitel 7.4 (Datei k12-k7c): schnittw-ebenen, schnittw-gerade-ebene.
// Siehe scratchpad q/DESIGN-KAP7.md (7.4).

import type { BlockDef, Content, Rng } from "../types";
import {
  W, step, tn, tp, pick, coin, retry, DEG, fe, nv, dotV, n2V, crossV, randV, gcdV, angData, angStep, angMistakes, angSafe, d1, fracField, reduceFrac, dotLine, lenLine,
  prodLine, prodForm, denTex, isSq, sqrtInt, formField, alignedRows, quotTex, fm, angTex, type V3,
  withRetry, firstDotHint, magnitudeHint, normHint, quotientHint,
} from "./util-k12-k7c";
import { givenLines, eqn, pt, normText } from "./util-k12-k7a";
import { regIn, vecInput, lineGiven, planeGiven, subV, texVec, mx, type Wrong } from "./util-k12-k7";
import { keyless } from "@schule/luecken/src/content/helpers";
import { lineAngleFig } from "./util-k12-k7bild";

/** Skizze für die Aufgabe (zählt nicht zum Fingerabdruck); leer, wenn g ∥ E */
const geTask = (u: readonly number[], n: readonly number[], E?: string): Content[] => { const f = lineAngleFig(u, n, E ? { E } : {}); return f ? [keyless(f)] : []; };

export const sw2Blocks: BlockDef[] = [];
const reg = regIn(sw2Blocks);
const SUBS = ["x₁x₂", "x₁x₃", "x₂x₃"];
const SUBS_TEX = ["x_1x_2", "x_1x_3", "x_2x_3"];
const UNIT_AXIS: V3[] = [[0, 0, 1], [0, 1, 0], [1, 0, 0]];

/** Koordinatengleichung mit Normalenvektor n und ganzzahligem Punkt */
function planeOf(rng: Rng, n: V3) {
  const F = randV(rng, -3, 3);
  return { n, d: dotV(n, F) };
}
const AX_NAME = (k: number) => `x_${3 - k}`;

/** Wrong-Vektor „d statt einer Komponente“ */
const dWrong = (n: readonly number[], d: number): Wrong[] => [{ v: [n[0], n[1], d], message: "Die Zahl rechts vom Gleichheitszeichen gehört nicht zum Normalenvektor.", next: "Der Normalenvektor besteht nur aus den Zahlen vor x₁, x₂, x₃." }];

// ===========================================================================
// 1. schnittw-ebenen

function ebL1(rng: Rng) {
  const coordPlane = coin(rng, 0.25);
  return retry(() => {
    const n1 = nv(rng, pick(rng, [3, 7, 9, 11]), { noZero: false });
    let n2: V3, k = -1;
    if (coordPlane) { k = Math.floor(rng() * 3); n2 = UNIT_AXIS[k]; } else n2 = nv(rng, pick(rng, [3, 7, 9, 11]));
    if (coordPlane && n1[k === 0 ? 2 : k === 1 ? 1 : 0] <= 0) return null;
    const d = angData(n1, n2, "cos");
    if (!(dotV(n1, n2) > 0) || !angSafe(d.deg)) return null;
    const E1 = planeOf(rng, n1), E2 = planeOf(rng, n2);
    const prod = sqrtInt(d.la2 * d.lb2);
    if (!isSq(d.la2 * d.lb2)) return null;
    const intro = coordPlane
      ? [givenLines([`${eqn(E1, "E_1")}`, `E_2\\colon\\ \\text{die }${SUBS_TEX[k]}\\text{-Ebene}`])]
      : [givenLines([eqn(E1, "E_1"), eqn(E2, "E_2")])];
    const wr1 = dWrong(n1, E1.d);
    const s1Content: Content[] = [vecInput(n1, { lead: "\\vec{n}_1=", wrongs: wr1 })];
    if (coordPlane) s1Content.push(vecInput(n2, { lead: "\\vec{n}_2=", rule: { is: "collinear", to: n2 } }));
    else s1Content.push(vecInput(n2, { lead: "\\vec{n}_2=", wrongs: dWrong(n2, E2.d) }));
    const s1 = step(coordPlane ? "Lies den Normalenvektor n₁ ab und gib einen Normalenvektor n₂ der Koordinatenebene an." : "Lies die Normalenvektoren der beiden Ebenen ab.", s1Content, coordPlane ? `n₁ steht in den Zahlen vor x₁, x₂, x₃. Bei der ${SUBS[k]}-Ebene ist ${["x₃", "x₂", "x₁"][k]} = 0: Welche Achse steht senkrecht darauf?` : "Die 3 Zahlen vor x₁, x₂, x₃ sind die Komponenten des Normalenvektors.", `n₁ = ${texNote(n1)}, n₂ = ${texNote(n2)}`, [
      W("Normalenvektoren", coordPlane ? "n₁ aus den Koeffizienten; die Koordinatenebene hat die Achse als Normale, die senkrecht auf ihr steht." : "Die Koeffizienten vor x₁, x₂, x₃ sind die Komponenten.", alignedRows([`\\vec{n}_1=${texVec(n1)}`, `\\vec{n}_2=${texVec(n2)}`])),
    ]);
    const fac = (x: number) => (x < 0 ? `(${fm(x)})` : fm(x));
    const s2 = withRetry(step(`Berechne das Skalarprodukt der Normalenvektoren${coordPlane ? " (mit n₂ = (" + n2.map(fm).join(" | ") + ")ᵀ)" : ""}.`, [mx().t("\\vec{n}_1\\cdot\\vec{n}_2=").num(d.dot, [fe(prod, "Das ist das Produkt der Beträge, nicht das Skalarprodukt. Multipliziere gleiche Komponenten und addiere.", "Skalarprodukt: Komponente mal Komponente, dann addieren.", 0)].filter((m) => m.value !== d.dot), { width: 3 }).done("left")], `Welche Produkte ergeben sich aus ${[0, 1, 2].map((i) => `${fac(n1[i])}·${fac(n2[i])}`).join(", ")}?`, fm(d.dot), [W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine("n_1", "n_2", n1, n2))]), firstDotHint(n1, n2, d.dot));
    const s3 = withRetry(step("Berechne das Produkt der Beträge der Normalenvektoren.", [mx().t("\\left|\\vec{n}_1\\right|\\cdot\\left|\\vec{n}_2\\right|=").num(prod, [fe(d.dot, "Das ist das Skalarprodukt. Gesucht sind die Beträge: |n| = √(n₁² + n₂² + n₃²), dann multiplizieren.", "Berechne zuerst jeden Betrag mit Pythagoras.", 0), fe(sqrtInt(d.la2) + sqrtInt(d.lb2), "Die Beträge werden multipliziert, nicht addiert.", "Produkt der beiden Längen.", 0)].filter((m) => m.value !== prod), { width: 3 }).done("left")], "Jeder Betrag ist eine Wurzel aus 3 Quadratzahlen. Wie multiplizierst du die beiden Wurzeln?", fm(prod), [W("Beträge", "Länge jedes Vektors mit Pythagoras, dann das Produkt.", alignedRows([lenLine("n_1", n1), lenLine("n_2", n2), prodLine("n_1", "n_2", d.la2, d.lb2)]))]), magnitudeHint("n₁", "n₂", d.la2, d.lb2, prod));
    const s4 = withRetry(angStep({
      instr: "Berechne den Schnittwinkel der Ebenen. Runde auf Zehntel.", exact: d.deg,
      mistakes: angMistakes(d.deg, { ratio: d.adot / prod, ratioName: "cos(α)", compl: true }),
      hint: "Im Zähler steht der Betrag des Skalarprodukts, im Nenner das Produkt der 2 Beträge. Mit welcher Taste wird daraus α?",
      worked: [W("Kosinus", "Betrag des Skalarprodukts durch das Produkt der Beträge.", `\\cos(\\alpha)=\\frac{\\left|\\vec{n}_1\\cdot\\vec{n}_2\\right|}{\\left|\\vec{n}_1\\right|\\cdot\\left|\\vec{n}_2\\right|}=${quotTex(d.adot, d.la2, d.lb2)}`), W("Winkel", "Umkehrfunktion am Taschenrechner (Gradmaß).", `\\alpha=\\cos^{-1}\\left(${quotTex(d.adot, d.la2, d.lb2)}\\right)\\approx ${angTex(d1(d.deg))}`)],
    }), quotientHint("cos", d.adot, d.la2, d.lb2));
    return { intro, steps: [s1, s2, s3, s4], context: coordPlane ? `eb1-koord-${k}` : "eb1" };
  });
}
/** Vektor als Text: (1 | 2 | 2)ᵀ */
const texNote = (v: readonly number[]): string => `(${v.map(fm).join(" | ")})ᵀ`;

/** Normalenvektor mit genau einer Null und |n|² nicht quadratisch (Radikand aus Liste) */
function surdZeroVec(rng: Rng, n2s: readonly number[]): V3 {
  return retry(() => {
    const v = randV(rng, -3, 3, { minZeros: 1, maxZeros: 1 });
    return n2s.includes(n2V(v)) && gcdV(v) === 1 ? v : null;
  });
}

function ebL2(rng: Rng) {
  return retry(() => {
    const a = surdZeroVec(rng, [2, 5, 8, 10, 13, 18]);
    const b = nv(rng, pick(rng, [3, 7, 9]), { noZero: true });
    const [n1, n2] = coin(rng) ? [a, b] : [b, a];
    const d = angData(n1, n2, "cos");
    if (!(d.dot < 0) || !angSafe(d.deg)) return null;
    if (isSq(d.la2 * d.lb2)) return null;
    const E1 = planeOf(rng, n1), E2 = planeOf(rng, n2);
    const form = prodForm(d.la2, d.lb2);
    if (form.kind !== "root") return null;
    const intro = [givenLines([eqn(E1, "E_1"), eqn(E2, "E_2")])];
    const s1 = withRetry(step("Berechne das Skalarprodukt der Normalenvektoren (mit Vorzeichen).", [mx().t("\\vec{n}_1\\cdot\\vec{n}_2=").num(d.dot, [fe(d.adot, "Hier noch ohne Betragsstriche: Das Skalarprodukt ist negativ. Der Betrag kommt erst in der Formel.", "Rechne mit den Vorzeichen der Komponenten.", 0)], { width: 3 }).done("left")], `n₁ = (${n1.map(fm).join(" | ")}) und n₂ = (${n2.map(fm).join(" | ")}): Welche Vorzeichen haben die 3 Produkte?`, fm(d.dot), [W("Normalenvektoren", "Die Koeffizienten vor x₁, x₂, x₃ (eine Komponente ist 0).", alignedRows([`\\vec{n}_1=${texVec(n1)}`, `\\vec{n}_2=${texVec(n2)}`])), W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine("n_1", "n_2", n1, n2))]), firstDotHint(n1, n2, d.dot));
    const s2 = step("Berechne das Produkt der Beträge der Normalenvektoren (exakt, mit Wurzel).", [formField("\\left|\\vec{n}_1\\right|\\cdot\\left|\\vec{n}_2\\right|=", form)], `|n₁| = ${isSq(d.la2) ? sqrtInt(d.la2) : `√${d.la2}`} und |n₂| = ${isSq(d.lb2) ? sqrtInt(d.lb2) : `√${d.lb2}`}: Wie vereinfachst du das Produkt?`, `${form.a === 1 ? "" : form.a}√${form.b}`, [W("Beträge", "Länge jedes Vektors mit Pythagoras, dann das Produkt.", alignedRows([lenLine("n_1", n1), lenLine("n_2", n2), prodLine("n_1", "n_2", d.la2, d.lb2)]))]);
    const s3 = withRetry(angStep({
      instr: "Berechne den Schnittwinkel der Ebenen. Runde auf Zehntel.", exact: d.deg,
      mistakes: [...angMistakes(d.deg, { ratio: d.adot / Math.sqrt(d.la2 * d.lb2), ratioName: "cos(α)", compl: true }), fe(180 - d.deg, "Das Skalarprodukt ist negativ: Das ist der stumpfe Winkel der Normalenvektoren. Der Schnittwinkel ist höchstens 90°, nimm den Betrag.", "Der Betrag macht den Zähler positiv.", 1)],
      hint: "Der Schnittwinkel ist höchstens 90°: Nimm im Zähler den Betrag des Skalarprodukts.",
      worked: [W("Kosinus", "Betrag des Skalarprodukts durch das Produkt der Beträge.", `\\cos(\\alpha)=\\frac{\\left|\\vec{n}_1\\cdot\\vec{n}_2\\right|}{\\left|\\vec{n}_1\\right|\\cdot\\left|\\vec{n}_2\\right|}=\\frac{\\left|${tn(d.dot)}\\right|}{${denTex(d.la2, d.lb2)}}=${quotTex(d.adot, d.la2, d.lb2)}`), W("Winkel", "Umkehrfunktion am Taschenrechner (Gradmaß).", `\\alpha=\\cos^{-1}\\left(${quotTex(d.adot, d.la2, d.lb2)}\\right)\\approx ${angTex(d1(d.deg))}`)],
    }), quotientHint("cos", d.adot, d.la2, d.lb2));
    return { intro, steps: [s1, s2, s3], context: "eb2" };
  });
}

function ebL3(rng: Rng) {
  return retry(() => {
    const u = randV(rng, -3, 3, { maxZeros: 1 }), w = randV(rng, -3, 3, { maxZeros: 1 });
    const n1 = crossV(u, w);
    if (n1.every((x) => x === 0) || n1.some((x) => Math.abs(x) > 9) || gcdV(n1) !== 1) return null;
    const n2 = nv(rng, pick(rng, [3, 7, 9, 11]), { noZero: true });
    const d = angData(n1, n2, "cos");
    if (d.dot === 0 || !angSafe(d.deg) || isSq(d.la2 * d.lb2) || isSq(d.la2)) return null;
    const p = randV(rng, -3, 3);
    const E2 = planeOf(rng, n2);
    const form = prodForm(d.la2, d.lb2);
    if (form.kind !== "root") return null;
    const rows = `\\vec{n}_1=\\vec{u}\\times\\vec{w}=${texVec(u)}\\times${texVec(w)}=${texVec(n1)}`;
    const mid = n1[1] === 0 ? [] : [{ v: [n1[0], -n1[1], n1[2]] as number[], message: "Das ist noch nicht n₁: Prüfe die mittlere Komponente des Vektorprodukts (u₃w₁ − u₁w₃).", next: "Mittlere Komponente: u₃·w₁ − u₁·w₃." }];
    const s1 = step("Berechne einen Normalenvektor der Ebene E₁ mit dem Vektorprodukt n₁ = u × w.", [planeGiven("E_1", p, u, w), vecInput(n1, { lead: "\\vec{n}_1=\\vec{u}\\times\\vec{w}=", wrongs: [...mid, { v: u, message: "Das ist der Spannvektor u, kein Normalenvektor. Der Normalenvektor steht senkrecht auf beiden Spannvektoren.", next: "Vektorprodukt u × w." }] })], "Vektorprodukt: Komponente 1: u₂w₃ − u₃w₂, Komponente 2: u₃w₁ − u₁w₃, Komponente 3: u₁w₂ − u₂w₁.", texNote(n1), [W("Vektorprodukt", "Komponente für Komponente.", rows)]);
    const s2 = withRetry(step("Berechne das Skalarprodukt der Normalenvektoren n₁ und n₂ (mit Vorzeichen).", [givenLines([eqn(E2, "E_2")]), mx().t("\\vec{n}_1\\cdot\\vec{n}_2=").num(d.dot, [fe(d.adot, "Hier noch ohne Betragsstriche rechnen: Das Vorzeichen bleibt stehen.", "Rechne mit den Vorzeichen der Komponenten.", 0)].filter((m) => m.value !== d.dot), { width: 3 }).done("left")], "n₂ steht in den Zahlen vor x₁, x₂, x₃ von E₂. Gleiche Komponenten multiplizieren und addieren.", fm(d.dot), [W("Normalenvektor n₂", "Die Koeffizienten von E₂.", `\\vec{n}_2=${texVec(n2)}`), W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine("n_1", "n_2", n1, n2))]), firstDotHint(n1, n2, d.dot));
    const s3 = step("Berechne das Produkt der Beträge der Normalenvektoren (exakt, mit Wurzel).", [formField("\\left|\\vec{n}_1\\right|\\cdot\\left|\\vec{n}_2\\right|=", form)], "Jeder Betrag ist eine Wurzel aus 3 Quadratzahlen. Wie vereinfachst du das Produkt der beiden Wurzeln?", `${form.a === 1 ? "" : form.a}√${form.b}`, [W("Beträge", "Länge jedes Vektors mit Pythagoras, dann das Produkt.", alignedRows([lenLine("n_1", n1), lenLine("n_2", n2), prodLine("n_1", "n_2", d.la2, d.lb2)]))]);
    const dsp = (() => { const spa = angData(u, w, "cos"); return d1(spa.deg); })();
    const s4 = withRetry(angStep({
      instr: "Berechne den Schnittwinkel der Ebenen. Runde auf Zehntel.", exact: d.deg,
      mistakes: [...angMistakes(d.deg, { ratio: d.adot / Math.sqrt(d.la2 * d.lb2), ratioName: "cos(α)", compl: true }), ...(d.dot < 0 ? [fe(180 - d.deg, "Das Skalarprodukt ist negativ: Das ist der stumpfe Winkel der Normalenvektoren. Nimm den Betrag.", "Der Schnittwinkel ist höchstens 90°.", 1)] : []), fe(dsp, "Das ist der Winkel zwischen den Spannvektoren u und w. Der Schnittwinkel der Ebenen ist der Winkel ihrer Normalenvektoren.", "Rechne mit n₁ und n₂.", 1)],
      hint: "Der Schnittwinkel ist höchstens 90°: Nimm im Zähler den Betrag des Skalarprodukts.",
      worked: [W("Kosinus", "Betrag des Skalarprodukts durch das Produkt der Beträge.", `\\cos(\\alpha)=\\frac{\\left|\\vec{n}_1\\cdot\\vec{n}_2\\right|}{\\left|\\vec{n}_1\\right|\\cdot\\left|\\vec{n}_2\\right|}=${quotTex(d.adot, d.la2, d.lb2)}`), W("Winkel", "Umkehrfunktion am Taschenrechner (Gradmaß).", `\\alpha=\\cos^{-1}\\left(${quotTex(d.adot, d.la2, d.lb2)}\\right)\\approx ${angTex(d1(d.deg))}`)],
    }), quotientHint("cos", d.adot, d.la2, d.lb2));
    return { intro: [], steps: [s1, s2, s3, s4], context: "eb3" };
  });
}
reg("schnittw-ebenen", ebL1, ebL2, ebL3);

// ===========================================================================
// 2. schnittw-gerade-ebene

function geL1(rng: Rng, neg: boolean) {
  return retry(() => {
    const u = nv(rng, pick(rng, [3, 7, 9]), { noZero: true }), n = nv(rng, pick(rng, [3, 7, 9, 11]));
    const d = angData(u, n, "sin");
    if ((d.dot < 0) !== neg || d.dot === 0 || !angSafe(d.deg) || !isSq(d.la2 * d.lb2)) return null;
    const P = randV(rng, -3, 3);
    const E = planeOf(rng, n);
    const prod = sqrtInt(d.la2 * d.lb2);
    const [p, q] = reduceFrac(d.adot, prod);
    if (q === 1) return null;
    const ratio = d.adot / prod;
    const s1 = withRetry(step(`Berechne das Skalarprodukt von Richtungsvektor und Normalenvektor${neg ? " (mit Vorzeichen)" : ""}.`, [mx().t("\\vec{u}\\cdot\\vec{n}=").num(d.dot, [fe(prod, "Das ist das Produkt der Beträge, nicht das Skalarprodukt. Multipliziere gleiche Komponenten und addiere.", "Skalarprodukt: Komponente mal Komponente, dann addieren.", 0), ...(neg ? [fe(d.adot, "Hier noch ohne Betragsstriche: Das Skalarprodukt ist negativ. Der Betrag kommt erst in der Formel.", "Rechne mit den Vorzeichen.", 0)] : [])].filter((m) => m.value !== d.dot), { width: 3 }).done("left")], "u ist der Richtungsvektor von g, n der Normalenvektor von E (Zahlen vor x₁, x₂, x₃). Gleiche Komponenten multiplizieren und addieren.", fm(d.dot), [W("Normalenvektor", "Die Zahlen vor x₁, x₂, x₃ von E.", alignedRows([`\\vec{u}=${texVec(u)}`, `\\vec{n}=${texVec(n)}`])), W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine("u", "n", u, n))]), firstDotHint(u, n, d.dot));
    const s2 = withRetry(step("Berechne das Produkt der Beträge von u und n.", [mx().t("\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|=").num(prod, [fe(d.adot, "Das ist der Betrag des Skalarprodukts. Gesucht sind die Beträge der Vektoren, multipliziert.", "|v| = √(v₁² + v₂² + v₃²) für jeden Vektor.", 0), fe(sqrtInt(d.la2) + sqrtInt(d.lb2), "Die Beträge werden multipliziert, nicht addiert.", "Produkt der beiden Längen.", 0)].filter((m) => m.value !== prod), { width: 3 }).done("left")], "Jeder Betrag ist eine Wurzel aus 3 Quadratzahlen. Wie multiplizierst du die beiden Wurzeln?", fm(prod), [W("Beträge", "Länge jedes Vektors mit Pythagoras, dann das Produkt.", alignedRows([lenLine("u", u), lenLine("n", n), prodLine("u", "n", d.la2, d.lb2)]))]), magnitudeHint("u", "n", d.la2, d.lb2, prod));
    const qv = quotTex(d.adot, d.la2, d.lb2);
    const mid = `\\frac{${neg && d.dot < 0 ? `\\left|${tn(d.dot)}\\right|` : tn(d.adot)}}{${tn(prod)}}`;
    const s3 = step("Berechne sin(α) als vollständig gekürzten Bruch.", [fracField("\\sin(\\alpha)=", p, q)], `u = (${u.map(fm).join(", ")}), n = (${n.map(fm).join(", ")}): Welche 2 Zahlen aus den Schritten davor bilden den Bruch?`, `${p}/${q}`, [W("Sinus", "Betrag des Skalarprodukts durch das Produkt der Beträge, gekürzt.", `\\sin(\\alpha)=\\frac{\\left|\\vec{u}\\cdot\\vec{n}\\right|}{\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|}=${mid}${mid === qv ? "" : `=${qv}`}`)]);
    const s4 = withRetry(angStep({
      instr: "Berechne den Schnittwinkel von g und E. Runde auf Zehntel.", exact: d.deg,
      mistakes: angMistakes(d.deg, { ratio, ratioName: "sin(α)", compl: true }),
      hint: `sin(α) = ${p}/${q}: Welche Taste liefert α?`,
      worked: [W("Winkel", "Umkehrfunktion sin⁻¹ am Taschenrechner (Gradmaß).", `\\alpha=\\sin^{-1}\\left(${quotTex(d.adot, d.la2, d.lb2)}\\right)\\approx ${angTex(d1(d.deg))}`)],
    }), `Der Bruch ${p}/${q} ergibt ${(p / q).toFixed(4).replace(".", ",")}. Diesen Wert tippst du in sin⁻¹ ein.`);
    return { intro: [givenLines([`g\\colon\\ \\vec{x}=${texVec(P)}+t\\cdot${texVec(u)}`, eqn(E, "E")]), ...geTask(u, E.n)], steps: [s1, s2, s3, s4], context: neg ? "ge2" : "ge1" };
  });
}
void lineGiven; void pt; void normText; void subV;

/** Gerade durch A, B gegen Ebene in Parameterform; Winkel mit sin */
function geL3a(rng: Rng) {
  return retry(() => {
    const A = randV(rng, -3, 3), u = randV(rng, -4, 4, { maxZeros: 1 });
    if (u.every((x) => x === 0)) return null;
    const B = [A[0] + u[0], A[1] + u[1], A[2] + u[2]] as V3;
    const sp = randV(rng, -3, 3, { maxZeros: 1 }), sw = randV(rng, -3, 3, { maxZeros: 1 });
    const n = crossV(sp, sw);
    if (n.every((x) => x === 0) || n.some((x) => Math.abs(x) > 9) || gcdV(n) !== 1) return null;
    const d = angData(u, n, "sin");
    if (d.dot === 0 || !angSafe(d.deg) || isSq(d.la2 * d.lb2)) return null;
    const form = prodForm(d.la2, d.lb2);
    if (form.kind !== "root") return null;
    const p = randV(rng, -3, 3);
    const s1 = step("Bestimme den Richtungsvektor u der Geraden g als Verbindungsvektor AB.", [givenLines([`g\\text{ geht durch die Punkte}`, pt("A", A), pt("B", B)]), vecInput(u, { lead: "\\vec{u}=\\overrightarrow{AB}=", wrongs: [{ v: B, message: "Das sind die Koordinaten von B. Der Richtungsvektor ist B minus A.", next: "Subtrahiere die Koordinaten von A von denen von B." }, { v: [A[0] - B[0], A[1] - B[1], A[2] - B[2]], message: "Das ist der Vektor BA, in Gegenrichtung. Rechne Spitze minus Fuß: B minus A.", next: "AB = B − A." }] })], "Spitze minus Fuß: Subtrahiere die 3 Koordinaten von A von denen von B.", texNote(u), [W("Verbindungsvektor", "Spitze minus Fuß.", `\\overrightarrow{AB}=${texVec(B)}-${texVec(A)}=${texVec(u)}`)]);
    const s2 = step("Berechne einen Normalenvektor von E mit dem Vektorprodukt n = r × s der Spannvektoren.", [planeGiven("E", p, sp, sw), vecInput(n, { lead: "\\vec{n}=\\vec{r}\\times\\vec{s}=", wrongs: [{ v: sp, message: "Das ist ein Spannvektor der Ebene, kein Normalenvektor.", next: "Vektorprodukt der beiden Spannvektoren." }, ...(n[1] === 0 ? [] : [{ v: [n[0], -n[1], n[2]], message: "Das ist noch nicht n: Prüfe die mittlere Komponente des Vektorprodukts (r₃s₁ − r₁s₃).", next: "Mittlere Komponente: r₃·s₁ − r₁·s₃." }])] })], "Das Vektorprodukt hat 3 Komponenten: Rechne sie Komponente für Komponente aus.", texNote(n), [W("Vektorprodukt", "Komponente für Komponente.", `\\vec{n}=${texVec(sp)}\\times${texVec(sw)}=${texVec(n)}`)]);
    const s3 = withRetry(step("Berechne das Skalarprodukt von u und n (mit Vorzeichen).", [mx().t("\\vec{u}\\cdot\\vec{n}=").num(d.dot, [fe(d.adot, "Hier noch ohne Betragsstriche rechnen: Das Vorzeichen bleibt stehen.", "Rechne mit den Vorzeichen.", 0)].filter((m) => m.value !== d.dot), { width: 3 }).done("left")], "Je 3 Komponenten: Multipliziere gleiche Komponenten mit Vorzeichen und addiere.", fm(d.dot), [W("Skalarprodukt", "Gleiche Komponenten multiplizieren und addieren.", dotLine("u", "n", u, n))]), firstDotHint(u, n, d.dot));
    const s4 = step("Berechne das Produkt der Beträge von u und n (exakt, mit Wurzel).", [formField("\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|=", form)], "Jeder Betrag ist eine Wurzel aus 3 Quadratzahlen. Wie vereinfachst du das Produkt der beiden Wurzeln?", `${form.a === 1 ? "" : form.a}√${form.b}`, [W("Beträge", "Länge jedes Vektors mit Pythagoras, dann das Produkt.", alignedRows([lenLine("u", u), lenLine("n", n), prodLine("u", "n", d.la2, d.lb2)]))]);
    const s5 = withRetry(angStep({
      instr: "Berechne den Schnittwinkel von g und E. Runde auf Zehntel.", exact: d.deg,
      mistakes: [...angMistakes(d.deg, { ratio: d.adot / Math.sqrt(d.la2 * d.lb2), ratioName: "sin(α)", compl: true }), ...(d.dot < 0 ? [fe(-d.deg, "Der Winkel ist negativ: Nimm den Betrag des Skalarprodukts. Der Schnittwinkel liegt zwischen 0° und 90°.", "Betrag im Zähler.", 0)] : [])],
      hint: "Im Zähler steht der Betrag von u·n, im Nenner das Produkt der 2 Beträge. α folgt mit sin⁻¹.",
      worked: [W("Sinus", "Betrag des Skalarprodukts durch das Produkt der Beträge.", `\\sin(\\alpha)=\\frac{\\left|\\vec{u}\\cdot\\vec{n}\\right|}{\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|}=${quotTex(d.adot, d.la2, d.lb2)}`), ((w) => { const fig = lineAngleFig(u, n); return fig ? { ...w, show: [fig] } : w; })(W("Winkel", "Umkehrfunktion sin⁻¹ am Taschenrechner (Gradmaß). Im Bild: α zwischen g und ihrer Projektion in E.", `\\alpha=\\sin^{-1}\\left(${quotTex(d.adot, d.la2, d.lb2)}\\right)\\approx ${angTex(d1(d.deg))}`))],
    }), quotientHint("sin", d.adot, d.la2, d.lb2));
    return { intro: [], steps: [s1, s2, s3, s4, s5], context: "ge3a" };
  });
}
/** Gerade gegen eine Koordinatenebene: sin α = |u_k| / |u| */
function geL3b(rng: Rng) {
  return retry(() => {
    const u = nv(rng, pick(rng, [3, 7, 9, 11]), { noZero: true });
    const k = Math.floor(rng() * 3); // Koordinatenebene: x1x2 (k=0 → Achse x3), x1x3, x2x3
    const comp = k === 0 ? 2 : k === 1 ? 1 : 0;
    const nvec = UNIT_AXIS[k];
    const d = angData(u, nvec, "sin");
    if (!angSafe(d.deg)) return null;
    const P = randV(rng, -3, 3);
    const nm = sqrtInt(d.la2);
    const s1 = withRetry(step(`Berechne das Skalarprodukt von u und dem Normalenvektor n = (${nvec.map(fm).join(" | ")})ᵀ der ${SUBS[k]}-Ebene.`, [mx().t("\\vec{u}\\cdot\\vec{n}=").num(d.dot, [fe(Math.abs(d.dot), "Hier noch ohne Betragsstriche: Das Vorzeichen bleibt stehen.", "Rechne mit den Vorzeichen der Komponenten.", 0)].filter((m) => m.value !== d.dot), { width: 3 }).done("left")], "Der Normalenvektor hat 2 Nullen: Das Skalarprodukt ist eine Komponente von u.", fm(d.dot), [W("Skalarprodukt", "Nur eine Komponente von n ist von 0 verschieden.", dotLine("u", "n", u, nvec))]), firstDotHint(u, nvec, d.dot));
    const s2 = withRetry(step("Berechne den Betrag von u.", [mx().t("\\left|\\vec{u}\\right|=").num(nm, [fe(d.la2, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Betrag = Wurzel aus der Quadratsumme.", 0)].filter((m) => m.value !== nm), { width: 3 }).done("left")], "Wurzel aus der Summe der Quadrate der drei Komponenten; |n| = 1.", fm(nm), [W("Betrag", "Pythagoras im Raum.", lenLine("u", u))]), normHint(u, d.la2));
    const s3 = withRetry(angStep({
      instr: "Berechne den Schnittwinkel der Geraden mit der Ebene. Runde auf Zehntel.", exact: d.deg,
      mistakes: angMistakes(d.deg, { ratio: d.adot / nm, ratioName: "sin(α)", compl: true }),
      hint: "sin(α) = Betrag von u·n durch |u|·|n|, mit |n| = 1; α mit sin⁻¹.",
      worked: [W("Sinus", "Betrag des Skalarprodukts durch das Produkt der Beträge (|n| = 1).", `\\sin(\\alpha)=\\frac{\\left|\\vec{u}\\cdot\\vec{n}\\right|}{\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|}=\\frac{${tn(d.adot)}}{${tn(nm)}\\cdot 1}=${quotTex(d.adot, d.la2, 1)}`), W("Winkel", "Umkehrfunktion sin⁻¹ am Taschenrechner (Gradmaß).", `\\alpha=\\sin^{-1}\\left(${quotTex(d.adot, d.la2, 1)}\\right)\\approx ${angTex(d1(d.deg))}`)],
    }), quotientHint("sin", d.adot, d.la2, 1));
    return { intro: [givenLines([`g\\colon\\ \\vec{x}=${texVec(P)}+t\\cdot${texVec(u)}`, `E\\colon\\ \\text{die }${SUBS_TEX[k]}\\text{-Ebene}`]), ...geTask(u, nvec, SUBS[k] + "-Ebene")], steps: [s1, s2, s3], context: `ge3b-${k}-${comp}` };
  });
}
void AX_NAME; void tp; void DEG; void subV;
reg("schnittw-gerade-ebene", (r) => geL1(r, false), (r) => geL1(r, true), (r) => (coin(r) ? geL3a(r) : geL3b(r)));
