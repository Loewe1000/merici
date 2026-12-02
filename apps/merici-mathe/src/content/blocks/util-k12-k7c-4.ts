// Jahrgang 12/13 · Kapitel 7.4 (Datei k12-k7c): schnittw-sachkontext, schnittw-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP7.md (7.4).

import type { BlockDef, Content, Rng, Step } from "../types";
import {
  W, step, tn, tp, pick, shuffle, coin, numStep, fe, nv, dotV, n2V, crossV, randV, gcdV, angData, angStep, angMistakes, angSafe, d1, fracTex, quotTex, isSq, sqrtInt, alignedRows,
  angTex, fm, mx, mt, cl, type V3,
  vn, withRetry, firstDotHint, normHint, denTex,
} from "./util-k12-k7c";
import { regIn, singleFixed, choiceOf, vecInput, texVec, planeGiven } from "./util-k12-k7";
import { givenLines, eqn, ensure, mergeSteps,
} from "./util-k12-k7a";
import { G, R, colSegs, fixRowStep, rowsContent, type RG, type RRow, type RS, type Seg } from "./util-k12-fehlerab";
import { selGap } from "./util-k12-k5";
import { keyless } from "@schule/luecken/src/content/helpers";
import { hangFig, rampFigs } from "./util-k12-k7bild";

/** Tipp zum Winkelschritt: wie quotientHint aus util-k12-k7c, aber mit Formel in $…$. */
const quotientHint = (fn: "cos" | "sin", adot: number, la2: number, lb2: number): string =>
  `Der Quotient ist $${tn(adot)} : ${denTex(la2, lb2)} = ${quotTex(adot, la2, lb2)}$. Mit ${fn === "cos" ? "cos⁻¹" : "sin⁻¹"} wird daraus der Winkel.`;

/** Sachskizze Rampe/Kabelkanal für die Aufgabe (zählt nicht zum Fingerabdruck) */
function rampTask(A: readonly number[], B: readonly number[]): Content[] {
  const r = rampFigs(A, B);
  // Boden ohne Namen im Bild (der Name stieß an die Strecke zum Fußpunkt); die Bildunterschrift nennt ihn
  return [keyless(r.fig), keyless<Content>({ t: "text", parts: [r.scaled ? "Skizze nicht maßstäblich: Die Höhe ist überhöht gezeichnet. Die graue Fläche ist der Boden." : "Skizze; die graue Fläche ist der Boden."] })];
}

export const sw4Blocks: BlockDef[] = [];
const reg = regIn(sw4Blocks);
const UM = "\\,\\text{m}";
const once = <T,>(f: () => T | null): T | null => f();
const asDeg = (x: number) => (x * 180) / Math.PI;

// ===========================================================================
// 1. schnittw-sachkontext

const RAMP = [
  { s: (A: string, B: string) => `Eine Rampe führt geradlinig von ${A} nach ${B}.`, q: "Unter welchem Winkel steigt die Rampe gegen die Waagerechte an?" },
  { s: (A: string, B: string) => `Ein Förderband läuft geradlinig von ${A} nach ${B}.`, q: "Unter welchem Winkel steigt das Förderband gegen die Waagerechte an?" },
  { s: (A: string, B: string) => `Ein Kabelkanal verläuft geradlinig von ${A} nach ${B}.`, q: "Unter welchem Winkel steigt der Kabelkanal gegen die Waagerechte an?" },
  { s: (A: string, B: string) => `Eine Skateboard-Bahn verläuft geradlinig von ${A} nach ${B}.`, q: "Unter welchem Winkel steigt die Bahn gegen die Waagerechte an?" },
];
const ptM = (name: string, p: readonly number[]) => `${name}\\left(${p.map((x) => `${tn(x)}${UM}`).join("\\,|\\,")}\\right)`;
const vecM = (v: readonly number[]) => `${texVec(v)}${UM}`;

function sachL1(rng: Rng) {
  return once(() => {
    const c = pick(rng, RAMP);
    const A: V3 = [randInt(rng, 0, 4), randInt(rng, 0, 4), 0];
    const u: V3 = [randInt(rng, 4, 12), randInt(rng, 3, 12), randInt(rng, 1, 3)];
    const B: V3 = [A[0] + u[0], A[1] + u[1], A[2] + u[2]];
    const n: V3 = [0, 0, 1];
    const d = angData(u, n, "sin");
    const len = Math.sqrt(n2V(u));
    if (!angSafe(d.deg, 4, 16)) return null;
    // keine Doppelrundung: auch mit auf Zehntel gerundeter Länge dasselbe Ergebnis
    if (d1(asDeg(Math.asin(u[2] / d1(len)))) !== d1(d.deg)) return null;
    const intro = [{ t: "text", parts: [`${c.s(`A`, `B`)} Koordinaten in m, x₃ ist die Höhe über dem Boden.`] } as Content, givenLines([ptM("A", A), ptM("B", B)]), ...rampTask(A, B)];
    const s1 = step("Berechne den Verbindungsvektor von A nach B.", [vecInput(u, { lead: "\\overrightarrow{AB}=", trail: UM, wrongs: [{ v: B, message: "Das sind die Koordinaten von B. Der Verbindungsvektor ist B minus A.", next: "Spitze minus Fuß." }, { v: [-u[0], -u[1], -u[2]], message: "Das ist der Vektor BA, in Gegenrichtung. Rechne B minus A.", next: "AB = B − A." }] })], "Spitze minus Fuß: Subtrahiere die 3 Koordinaten von A von denen von B (Einheit m).", `(${u.map(fm).join(" | ")})ᵀ m`, [W("Verbindungsvektor", "Spitze minus Fuß; Einheit m.", `\\overrightarrow{AB}=${vecM(B)}-${vecM(A)}=${vecM(u)}`)]);
    const s2 = withRetry(numStep({
      instr: "Berechne die Länge der Strecke AB. Runde auf Zehntel.", lead: "\\left|\\overrightarrow{AB}\\right|=", unit: "m", round: 1, answer: d1(len), width: 4,
      mistakes: [fe(n2V(u), "Das ist die Quadratsumme in m². Ziehe noch die Wurzel.", "Betrag = Wurzel aus der Quadratsumme.", 0,
        "Die Quadratsumme ist das Quadrat der Länge; erst die Wurzel liefert die Länge.", `Richtig: |AB| ≈ ${fm(d1(len))} m.`, "Wurzel vergessen", "|AB| = √(AB₁²+AB₂²+AB₃²).")],
      hint: `Der Verbindungsvektor ist (${u.map(fm).join(" | ")})ᵀ m. Setze die 3 Zahlen in √(x² + y² + z²) ein.`, expl: `${fm(d1(len))} m`,
      worked: [W("Länge", "Wurzel aus der Summe der Quadrate, Einheit m.", `\\left|\\overrightarrow{AB}\\right|=\\sqrt{\\left(${tn(u[0])}${UM}\\right)^{2}+\\left(${tn(u[1])}${UM}\\right)^{2}+\\left(${tn(u[2])}${UM}\\right)^{2}}=\\sqrt{${tn(n2V(u))}\\,\\text{m}^{2}}\\approx ${tn(d1(len))}${UM}`)],
    }), normHint(u, n2V(u)));
    const s3 = withRetry(angStep({
      instr: "Berechne den Winkel zur Waagerechten (x₁x₂-Ebene). Runde auf Zehntel; rechne ohne Zwischenrundung.", exact: d.deg,
      mistakes: angMistakes(d.deg, { ratio: u[2] / len, ratioName: "sin(α)", compl: true }),
      hint: "Die x₁x₂-Ebene hat den Normalenvektor (0 | 0 | 1). Bei Gerade und Ebene: sin(α) = Betrag von u·n durch |u|·|n|.",
      worked: [W("Sinus", "u·n ist die Höhe (x₃-Komponente) in m; |n| = 1.", `\\sin(\\alpha)=\\frac{\\left|\\vec{u}\\cdot\\vec{n}\\right|}{\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|}=\\frac{${tn(u[2])}${UM}}{\\sqrt{${tn(n2V(u))}}${UM}\\cdot 1}=\\frac{${tn(u[2])}}{\\sqrt{${tn(n2V(u))}}}`), W("Winkel", "Umkehrfunktion sin⁻¹ am Taschenrechner (Gradmaß).", `\\alpha=\\sin^{-1}\\left(\\frac{${tn(u[2])}}{\\sqrt{${tn(n2V(u))}}}\\right)\\approx ${angTex(d1(d.deg))}`)],
    }), quotientHint("sin", u[2], n2V(u), 1));
    return { intro, steps: [s1, s2, s3], context: `sach1-${c.q.length}` };
  });
}
function randInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** Hang E: n·x = d (m), n3 > 0 */
function hangPlane(rng: Rng): { n: V3; d: number; slope: number } | null {
  const n: V3 = [randInt(rng, -2, 2), randInt(rng, -2, 2), randInt(rng, 2, 5)];
  if (n[0] === 0 && n[1] === 0) return null;
  if (gcdV(n) !== 1) return null;
  const slope = asDeg(Math.atan(Math.sqrt(n[0] * n[0] + n[1] * n[1]) / n[2]));
  if (slope < 17 || slope > 38) return null;
  const F = randV(rng, 0, 6);
  return { n, d: dotV(n, F), slope };
}
/** ganzzahliger Punkt auf E mit Höhe 0 … 12 und x₁, x₂ in −3 … 9 */
function onHang(rng: Rng, E: { n: V3; d: number }): V3 | null {
  const x1 = randInt(rng, -3, 9), x2 = randInt(rng, -3, 9);
  const r = E.d - E.n[0] * x1 - E.n[1] * x2;
  if (r % E.n[2] !== 0) return null;
  const x3 = r / E.n[2];
  return x3 >= 0 && x3 <= 12 ? [x1, x2, x3] : null;
}
const eqnM = (E: { n: V3; d: number }, name = "E") => eqn(E, name);

function sachL2(rng: Rng) {
  return once(() => {
    const E = hangPlane(rng);
    if (!E) return null;
    const A1 = onHang(rng, E), A2 = onHang(rng, E);
    if (!A1 || !A2 || A1.every((x, i) => x === A2[i])) return null;
    let S: V3 | null = null;
    let u1: V3 = [0, 0, 0], u2: V3 = [0, 0, 0];
    let d1_ = angData([1, 0, 0], [1, 0, 0], "sin"), d2_ = d1_;
    for (let i = 0; i < 80 && !S; i++) {
      const c: V3 = [randInt(rng, -2, 9), randInt(rng, -2, 9), randInt(rng, 6, 14)];
      if (dotV(E.n, c) - E.d <= 0) continue;
      const v1 = [A1[0] - c[0], A1[1] - c[1], A1[2] - c[2]] as V3, v2 = [A2[0] - c[0], A2[1] - c[1], A2[2] - c[2]] as V3;
      const e1 = angData(v1, E.n, "sin"), e2 = angData(v2, E.n, "sin");
      if (!angSafe(e1.deg, 15, 75) || !angSafe(e2.deg, 15, 75) || Math.abs(e1.deg - e2.deg) < 2) continue;
      S = c; u1 = v1; u2 = v2; d1_ = e1; d2_ = e2;
    }
    if (!S) return null;
    const hang = angData(E.n, [0, 0, 1], "cos");
    if (!angSafe(hang.deg, 15, 40)) return null;
    const lenN = Math.sqrt(n2V(E.n));
    const intro = [{ t: "text", parts: ["Ein Hang liegt in der Ebene E, ein Mast hat die Spitze S. Zwei Seile führen von S zu den Ankerpunkten A₁ und A₂ am Hang (alle Koordinaten in m, x₃ ist die Höhe)."] } as Content, givenLines([eqnM(E), ptM("S", S), `${ptM("A_1", A1)}`, `${ptM("A_2", A2)}`])];
    const hangF = hangFig(E, S, [{ at: A1, label: "A₁" }, { at: A2, label: "A₂" }]);
    if (hangF) intro.push(keyless(hangF));
    const sinW = (u: V3, dd: ReturnType<typeof angData>, name: string) => [
      W("Verbindungsvektor", "Spitze minus Fuß, Einheit m.", `\\overrightarrow{${name}}=${vecM(name === "SA_1" ? A1 : A2)}-${vecM(S)}=${vecM(u)}`),
      W("Skalarprodukt und Beträge", "u·n in m, |u| in m, |n| ohne Einheit.", `\\vec{u}\\cdot\\vec{n}=${tn(dd.dot)}${UM},\\quad\\left|\\vec{u}\\right|=\\sqrt{${tn(dd.la2)}\\,\\text{m}^{2}},\\quad\\left|\\vec{n}\\right|=\\sqrt{${tn(dd.lb2)}}`),
      W("Winkel", "Der Quotient hat keine Einheit.", alignedRows([`\\sin(\\alpha)=\\frac{${tn(dd.adot)}${UM}}{\\sqrt{${tn(dd.la2)}}${UM}\\cdot\\sqrt{${tn(dd.lb2)}}}`, `\\alpha=\\sin^{-1}\\left(\\ldots\\right)\\approx ${angTex(d1(dd.deg))}`])),
    ];
    const s1 = withRetry(angStep({
      instr: "Wie stark ist der Hang gegen die Waagerechte (x₁x₂-Ebene) geneigt? Runde auf Zehntel.", lead: "\\alpha_{H}=", exact: hang.deg,
      mistakes: angMistakes(hang.deg, { ratio: E.n[2] / lenN, ratioName: "cos(α)", compl: true }),
      hint: "Der Winkel zwischen zwei Ebenen ist der Winkel ihrer Normalenvektoren: n von E und (0 | 0 | 1) der x₁x₂-Ebene.",
      worked: [W("Normalenvektoren", "Normalenvektor von E: Zahlen vor x₁, x₂, x₃; der x₁x₂-Ebene: (0 | 0 | 1).", `\\vec{n}=${texVec(E.n)},\\quad\\vec{n}_{0}=${texVec([0, 0, 1])}`), W("Kosinus", "Betrag des Skalarprodukts durch das Produkt der Beträge.", `\\cos(\\alpha_{H})=\\frac{${tn(E.n[2])}}{\\sqrt{${tn(n2V(E.n))}}\\cdot 1}\\Rightarrow\\alpha_{H}=\\cos^{-1}\\left(\\ldots\\right)\\approx ${angTex(d1(hang.deg))}`)],
    }), quotientHint("cos", hang.adot, hang.la2, hang.lb2));
    const sv = (k: 1 | 2, A: V3, u: V3) => step(`Berechne den Richtungsvektor des ${k === 1 ? "ersten" : "zweiten"} Seils von S nach A${k === 1 ? "₁" : "₂"}.`, [vecInput(u, { lead: `\\overrightarrow{SA_${k}}=`, trail: UM, wrongs: [{ v: [-u[0], -u[1], -u[2]], message: `Das ist der Vektor A${k === 1 ? "₁" : "₂"}S, in Gegenrichtung. Rechne A${k === 1 ? "₁" : "₂"} minus S.`, next: `SA${k === 1 ? "₁" : "₂"} = A${k === 1 ? "₁" : "₂"} − S.` }, { v: A, message: `Das sind die Koordinaten von A${k === 1 ? "₁" : "₂"}. Der Verbindungsvektor ist A${k === 1 ? "₁" : "₂"} minus S.`, next: "Spitze minus Fuß." }] })], `Spitze minus Fuß: Subtrahiere die Koordinaten von S von denen von A${k === 1 ? "₁" : "₂"}.`, `(${u.map(fm).join(" | ")})ᵀ m`, [W("Verbindungsvektor", `A${k === 1 ? "₁" : "₂"} minus S, Einheit m.`, `\\overrightarrow{SA_${k}}=${vecM(A)}-${vecM(S!)}=${vecM(u)}`)]);
    const s2 = mergeSteps("Berechne die Richtungsvektoren der beiden Seile von S nach A₁ und von S nach A₂.", [sv(1, A1, u1), sv(2, A2, u2)], { line: true, hint: "Spitze minus Fuß: Subtrahiere jeweils die 3 Koordinaten von S von denen des Ankerpunkts.", expl: `SA₁ = (${u1.map(fm).join(" | ")})ᵀ m, SA₂ = (${u2.map(fm).join(" | ")})ᵀ m` });
    const s3 = withRetry(angStep({
      instr: "Unter welchem Winkel trifft das erste Seil den Hang? Runde auf Zehntel.", lead: "\\alpha_{1}=", exact: d1_.deg,
      mistakes: angMistakes(d1_.deg, { ratio: d1_.adot / Math.sqrt(d1_.la2 * d1_.lb2), ratioName: "sin(α)", compl: true }),
      hint: "Seil und Hang: Der Winkel zwischen den 2 Vektoren u und n folgt aus sin(α) = Betrag von u·n durch |u|·|n|.", worked: sinW(u1, d1_, "SA_1"),
    }), quotientHint("sin", d1_.adot, d1_.la2, d1_.lb2));
    const s4 = withRetry(angStep({
      instr: "Unter welchem Winkel trifft das zweite Seil (von S nach A₂) den Hang? Runde auf Zehntel.", lead: "\\alpha_{2}=", exact: d2_.deg,
      mistakes: angMistakes(d2_.deg, { ratio: d2_.adot / Math.sqrt(d2_.la2 * d2_.lb2), ratioName: "sin(α)", compl: true }),
      hint: "Wie beim 1. Seil: Verbindungsvektor von S nach A₂, dann sin(α) = Betrag von u·n durch |u|·|n|.", worked: sinW(u2, d2_, "SA_2"),
    }), quotientHint("sin", d2_.adot, d2_.la2, d2_.lb2));
    return { intro, steps: [s1, s2, withRetry(mergeSteps("Unter welchem Winkel trifft das erste Seil (SA₁) den Hang, unter welchem das zweite (SA₂)? Runde auf Zehntel.", [s3, s4], { line: true, hint: "Seil und Hang: sin(α) = Betrag von u·n durch |u|·|n|, mit dem Normalenvektor von E. Rechne das für die 2 Seile.", expl: `α₁ ≈ ${fm(d1(d1_.deg))}°, α₂ ≈ ${fm(d1(d2_.deg))}°` }), `Der Quotient für SA₁ ist $${tn(d1_.adot)} : ${denTex(d1_.la2, d1_.lb2)}$. Mit sin⁻¹ wird daraus der Winkel; für SA₂ genauso.`)], context: "sach2" };
  });
}

function sachL3(rng: Rng) {
  const theta = pick(rng, [30, 45, 60]);
  const [p, q] = theta === 30 ? [1, 4] : theta === 45 ? [1, 2] : [3, 4];
  const frT = theta === 30 ? "¼" : theta === 45 ? "½" : "¾";
  const want = coin(rng);
  return once(() => {
    const E = hangPlane(rng);
    if (!E) return null;
    const A = onHang(rng, E);
    if (!A) return null;
    const S: V3 = [randInt(rng, -2, 9), randInt(rng, -2, 9), randInt(rng, 5, 14)];
    if (dotV(E.n, S) - E.d <= 0) return null;
    const u = [S[0] - A[0], S[1] - A[1], S[2] - A[2]] as V3;
    const un = dotV(u, E.n);
    const lhs = un * un * q, rhs = p * n2V(u) * n2V(E.n);
    if (Math.abs(lhs - rhs) < 0.06 * rhs) return null;
    if ((lhs > rhs) !== want) return null;
    const prod = n2V(u) * n2V(E.n);
    const cmpTex = `\\sin^{2}(\\alpha)=\\frac{\\left(\\vec{u}\\cdot\\vec{n}\\right)^{2}}{\\left|\\vec{u}\\right|^{2}\\cdot\\left|\\vec{n}\\right|^{2}}=\\frac{${tn(un * un)}}{${tn(prod)}}`;
    const lim = `${fracTex(p, q)}`;
    const intro = [{ t: "text", parts: [`Am Hang in der Ebene E steht ein Mast mit der Spitze S; ein Seil führt von S zum Ankerpunkt A am Hang (Koordinaten in m, x₃ ist die Höhe). Das Seil soll mit dem Hang mindestens ${theta}° bilden. Entscheide, ob das hier der Fall ist.`] } as Content, givenLines([eqnM(E), ptM("S", S), ptM("A", A)])];
    const hangF = hangFig(E, S, [{ at: A, label: "A" }]);
    if (hangF) intro.push(keyless(hangF));
    const s1 = withRetry(step("Berechne das Skalarprodukt von u = AS und dem Normalenvektor n von E (u in m).", [mx().t("\\vec{u}\\cdot\\vec{n}=").num(un, [], { width: 4, unit: "m" }).done("left")], `n = (${E.n.map(fm).join(" | ")}) steht vor x₁, x₂, x₃. u = S − A: Welche 3 Produkte addierst du?`, `${fm(un)} m`, [
      W("Verbindungsvektor", "S minus A, Einheit m.", `\\vec{u}=\\overrightarrow{AS}=${vecM(S)}-${vecM(A)}=${vecM(u)}`),
      W("Skalarprodukt", "u in m, n ohne Einheit.", alignedRows([`\\vec{u}\\cdot\\vec{n}=${tp(u[0])}${UM}\\cdot ${tp(E.n[0])}`, `\\quad+${tp(u[1])}${UM}\\cdot ${tp(E.n[1])}+${tp(u[2])}${UM}\\cdot ${tp(E.n[2])}`, `\\quad=${tn(un)}${UM}`])),
    ]), firstDotHint(u, E.n, un));
    const s2 = withRetry(step("Berechne |u|² · |n|² (|u|² in m²).", [mx().t("\\left|\\vec{u}\\right|^{2}\\cdot\\left|\\vec{n}\\right|^{2}=").num(prod, [fe(un * un, "Das ist (u·n)², nicht das Produkt der Betragsquadrate. Berechne |u|² und |n|² einzeln.", "|v|² = v₁² + v₂² + v₃².", 0)].filter((m) => m.value !== prod), { width: 4, unit: "m²" }).done("left")], "Quadratsumme der 3 Komponenten von u (in m²) mal Quadratsumme der 3 Komponenten von n; keine Wurzeln nötig.", `${fm(prod)} m²`, [W("Betragsquadrate", "Summe der Quadrate; Einheit m² bei u.", `\\left|\\vec{u}\\right|^{2}=${tn(n2V(u))}\\,\\text{m}^{2},\\quad\\left|\\vec{n}\\right|^{2}=${tn(n2V(E.n))}\\ \\Rightarrow\\ \\left|\\vec{u}\\right|^{2}\\cdot\\left|\\vec{n}\\right|^{2}=${tn(prod)}\\,\\text{m}^{2}`)]), `|u|² = ${n2V(u)} m² und |n|² = ${n2V(E.n)}. Multipliziere die beiden Zahlen.`);
    const yes = `Ja, das Seil bildet mit dem Hang mindestens ${theta}°.`;
    const no = `Nein, das Seil bildet mit dem Hang weniger als ${theta}°.`;
    const val = `sin²(α) = ${fm(un * un)} : ${fm(prod)}`;
    const msgYes = `Mindestens ${theta}° heißt sin²(α) ≥ ${frT}. Hier ist ${val} ${lhs > rhs ? "größer" : "kleiner"} als ${frT}.`;
    const ch = choiceOf(rng, want ? yes : no, [{ text: want ? no : yes, message: msgYes, why: "Verglichen wird sin²(α) mit sin²(θ): Dafür genügen die Quadrate, die Wurzel ist nicht nötig.", next: `Vergleiche (u·n)² · ${q} mit ${p} · |u|²·|n|².`, short: `Richtig: ${want ? yes : no}` }], 0);
    const s3 = withRetry(step(`Bildet das Seil mit dem Hang mindestens ${theta}°?`, [ch], `Mindestens ${theta}° heißt sin²(α) ≥ ${frT}. Vergleiche: ${q} · (u·n)² mit ${p} · |u|²·|n|²; die Wurzel brauchst du nicht.`, want ? "ja" : "nein", [
      W("Bedingung", `sin(α) ≥ sin(${theta}°) bedeutet sin²(α) ≥ ${frT}.`, `\\sin^{2}(\\alpha)\\ \\ge\\ ${lim}`),
      W("Vergleich", "Quadrat des Skalarprodukts durch das Produkt der Betragsquadrate.", `${cmpTex}\\ ${lhs > rhs ? ">" : "<"}\\ ${lim}`),
    ]), `Links steht ${q} · ${un * un} = ${lhs}. Vergleiche diesen Wert mit der rechten Seite.`);
    return { intro, steps: [s1, s2, s3], context: `sach3-${theta}` };
  });
}
reg("schnittw-sachkontext", sachL1, sachL2, sachL3);

// ===========================================================================
// 2. schnittw-fehlersuche

type Sit = "ee" | "ge";
type FsErr = "sincos" | "betrag" | "nenner" | "bogen" | "dot" | "kreuz" | "spann";
const ERR_TEXT: Record<FsErr, (s: Sit) => string> = {
  sincos: (s) => (s === "ge" ? "Es wurde der Kosinus statt des Sinus benutzt." : "Es wurde der Sinus statt des Kosinus benutzt."),
  betrag: () => "Im Zähler fehlen die Betragsstriche (das Skalarprodukt ist negativ).",
  nenner: () => "Im Nenner wurden die Beträge addiert statt multipliziert.",
  bogen: () => "Der Taschenrechner stand im Bogenmaß.",
  dot: () => "Beim Skalarprodukt wurde ein Produkt mit falschem Vorzeichen gerechnet.",
  kreuz: () => "Beim Vektorprodukt hat die mittlere Komponente das falsche Vorzeichen.",
  spann: () => "Es wurde ein Spannvektor statt des Normalenvektors verwendet.",
};
const ERR_ROW = (e: FsErr, param: boolean): number => ({ sincos: 2, betrag: 2, nenner: param ? 2 : 1, bogen: 3, dot: param ? 1 : 0, kreuz: 0, spann: 0 })[e];

interface FsData { sit: Sit; param: boolean; a: V3; b: V3; u?: V3; w?: V3 }
/** rows = Leas Zeilen (mit Fehler), okRows = dieselben Zeilen mit richtigen Werten in derselben Gestalt (Felder für die Fehlerzeile) */
interface FsOut { rows: RRow[]; okRows: RRow[]; errRow: number | null; shown: number }
const NAMES = (sit: Sit): [string, string] => (sit === "ge" ? ["u", "n"] : ["n_1", "n_2"]);
const labelOf = (label: string) => (i: number) => `${label}${i + 1}`;

/** Rechnung (4 Zeilen) mit höchstens einem Fehler; null, wenn die Fehlerart hier nicht sichtbar wäre */
function fsBuild(d: FsData, err: FsErr | null): FsOut | null {
  const [an, bn] = NAMES(d.sit);
  const fn = d.sit === "ge" ? "sin" : "cos";
  const other = fn === "sin" ? "cos" : "sin";
  if (err === "kreuz" && d.param && d.a[1] === 0) return null;
  const b = d.b;
  const build = (bad: boolean): { rows: RRow[]; shown: number } | null => {
    const e = bad ? err : null;
    let a = d.a;
    const rows: RRow[] = [];
    if (d.param) {
      let n1 = d.a;
      if (e === "kreuz") n1 = [d.a[0], -d.a[1], d.a[2]];
      if (e === "spann") n1 = d.u!;
      a = n1;
      rows.push(R("\\vec{n}_1", [`\\vec{u}\\times\\vec{w}=${texVec(d.u!)}\\times${texVec(d.w!)}`], ["=", ...colSegs(n1.map((x) => [G(x)]))]));
    }
    // Skalarprodukt
    const prods = a.map((x, i) => x * b[i]);
    let dot = dotV(a, b);
    let shownProds = prods;
    if (e === "dot") {
      const k = prods.findIndex((x) => x !== 0);
      if (k < 0) return null;
      shownProds = prods.map((x, i) => (i === k ? -x : x));
      dot = shownProds.reduce((s, x) => s + x, 0);
    }
    rows.push(R(`${vn(an)}\\cdot${vn(bn)}`, [`${tp(a[0])}\\cdot ${tp(b[0])}`], [`+${tp(a[1])}\\cdot ${tp(b[1])}+${tp(a[2])}\\cdot ${tp(b[2])}`],
      ...(err === "dot" ? [["=", G(shownProds[0]), "+", G(shownProds[1], { par: true }), "+", G(shownProds[2], { par: true })] as Seg[], ["=", G(dot)] as Seg[]] : [["=", G(dot)] as Seg[]])));
    const adot = Math.abs(dot);
    const la2 = n2V(a), lb2 = n2V(b);
    const prod = Math.sqrt(la2 * lb2);
    let den = prod;
    const intProd = isSq(la2 * lb2);
    if (err === "nenner" && (!intProd || !isSq(la2) || !isSq(lb2))) return null;
    if (e === "nenner") den = sqrtInt(la2) + sqrtInt(lb2);
    if (!d.param) {
      const sh = (n2: number) => (isSq(n2) ? tn(sqrtInt(n2)) : `\\sqrt{${tn(n2)}}`);
      const op = e === "nenner" ? "+" : "\\cdot ";
      rows.push(R(`\\left|${vn(an)}\\right|${e === "nenner" ? "+" : "\\cdot"}\\left|${vn(bn)}\\right|`, [`${sh(la2)}${op}${sh(lb2)}`], ["=", G(den)]));
    }
    // Quotient
    const useFn = e === "sincos" ? other : fn;
    const signed = e === "betrag" ? dot : adot;
    if (err === "betrag" && !(dot < 0 && d.sit === "ee")) return null;
    const q = signed / den;
    if (Math.abs(q) > 1) return null;
    const denTexV = e === "nenner" ? tn(den) : intProd ? tn(Math.round(prod)) : denAsTex(la2, lb2);
    const numSeg: Seg = err === "betrag" ? G(signed, { w: 4 }) : `\\left|${tn(dot)}\\right|`;
    const denSeg: Seg = d.param && err === "nenner" ? G(den) : denTexV;
    const fnTex = (f: string) => (f === "sin" ? "\\sin" : "\\cos");
    const fnSeg: Seg[] = err === "sincos" && !bad
      ? [{ s: true, slot: selGap(["sin", "cos"], fn === "sin" ? 0 : 1, { [fn === "sin" ? 1 : 0]: `Zwischen ${d.sit === "ge" ? "einer Geraden und einer Ebene" : "zwei Ebenen"} gilt diese Funktion nicht: Prüfe, welche Formel zu diesem Fall gehört.` }), plain: fnTex(other) } as RS, "(\\alpha)"]
      : [`${fnTex(useFn)}(\\alpha)`];
    rows.push(R(fnSeg, ["\\frac{", numSeg, "}{", denSeg, "}"]));
    // Winkel
    const ang = useFn === "sin" ? asDeg(Math.asin(q)) : asDeg(Math.acos(q));
    const inv = useFn === "sin" ? "\\sin^{-1}" : "\\cos^{-1}";
    const qTexS = e === "betrag" ? `\\frac{${tn(dot)}}{${denTexV}}` : quotAny(adot, la2, lb2, e === "nenner" ? den : null);
    const exact = d.sit === "ge" ? asDeg(Math.asin(adot / prod)) : asDeg(Math.acos(adot / prod));
    const rad = cl((exact * Math.PI) / 180, 2);
    let shown = ang;
    let angSeg: RG;
    if (e === "bogen") { shown = (exact * Math.PI) / 180; angSeg = G(rad, { show: rad, w: 4 }); }
    else angSeg = G(ang, { round: 1, show: d1(ang), unit: "°", ...(err === "bogen" ? { wrong: [{ v: rad, msg: "Das ist der Wert im Bogenmaß: Stelle den Taschenrechner auf Grad (DEG)." }] } : {}) });
    rows.push(R("\\alpha", [`${inv}\\left(${qTexS}\\right)`], ["\\approx ", angSeg]));
    return { rows, shown };
  };
  const lea = build(true), ok = build(false);
  if (!lea || !ok) return null;
  return { rows: lea.rows, okRows: ok.rows, errRow: err ? ERR_ROW(err, d.param) : null, shown: lea.shown };
}
function denAsTex(la2: number, lb2: number): string {
  return `\\sqrt{${tn(la2)}}\\cdot\\sqrt{${tn(lb2)}}`;
}
function quotAny(adot: number, la2: number, lb2: number, forceDen: number | null): string {
  if (forceDen !== null) return fracTex(adot, forceDen);
  return quotTex(adot, la2, lb2);
}
const aligned = (body: string): string => `\\begin{aligned}${body}\\end{aligned}`;

/** Tipps zur Fehlerzeile: zeilenweise nachrechnen mit den Vektoren dieser Aufgabe, ohne die Fehlerzeile zu nennen */
function rowHints(d: FsData, who: string): { hint: string; retry: string } {
  const ft = (x: number): string => (x < 0 ? `(${fm(x)})` : fm(x));
  const vec = (v: readonly number[]): string => `(${v.map(fm).join(" | ")})`;
  const inWho = who ? ` in ${who}` : "";
  if (d.param) {
    const u = d.u!, w = d.w!;
    return {
      hint: `Rechne${inWho} von oben nach: erst das Vektorprodukt von ${vec(u)} und ${vec(w)}, dann das Skalarprodukt mit ${vec(d.b)}, dann Bruch und Winkel. Bei welcher Zeile weicht dein Ergebnis zuerst ab?`,
      retry: `Beginne mit der ersten Zeile. Die erste Komponente des Vektorprodukts ist ${ft(u[1])} · ${ft(w[2])} − ${ft(u[2])} · ${ft(w[1])}. Rechne so alle drei Komponenten und vergleiche.`,
    };
  }
  const [a, b] = [d.a, d.b];
  return {
    hint: `Rechne${inWho} von oben nach: erst das Skalarprodukt von ${vec(a)} und ${vec(b)}, dann die Beträge, dann Bruch und Winkel. Bei welcher Zeile weicht dein Ergebnis zuerst ab?`,
    retry: `Beginne mit der ersten Zeile. Das Skalarprodukt ist ${ft(a[0])} · ${ft(b[0])} + ${ft(a[1])} · ${ft(b[1])} + ${ft(a[2])} · ${ft(b[2])}. Rechne es aus und vergleiche.`,
  };
}
function rowStep(rng: Rng, errRow: number, nRows: number, who = "", errText = "", tips?: { hint: string; retry: string }): Step {
  void rng;
  const opts = Array.from({ length: nRows }, (_, i) => `Zeile ${i + 1}`);
  const m = opts.map((t, i) => (i === errRow ? { text: t } : {
    text: t,
    message: i < errRow ? `Zeile ${i + 1} ist richtig gerechnet. Rechne sie noch einmal nach.` : `In Zeile ${i + 1} wird nur mit dem fehlerhaften Wert aus einer früheren Zeile weitergerechnet.`,
    why: "Der erste Fehler steckt in der ersten Zeile, deren Ergebnis nicht stimmt.", next: "Rechne die Zeilen von oben nach unten nach.", short: i < errRow ? "Diese Zeile stimmt." : "Der Fehler steht früher.",
  }));
  return withRetry(step(`Welche Zeile enthält ${who ? `in ${who} ` : ""}den ersten Fehler?`, [singleFixed(m, errRow, 0) as Content], tips?.hint ?? `Prüfe die ${nRows} Zeilen der Reihe nach von oben nach unten.`, `Zeile ${errRow + 1}`, [
    W("Nachrechnen", "Die erste Zeile, die nicht stimmt, enthält den Fehler.", `\\text{Zeile ${errRow + 1}}`),
    ...(errText ? [W("Fehler benennen", `In Zeile ${errRow + 1} gilt: ${errText}`)] : []),
  ]), tips?.retry);
}
function kindStep(rng: Rng, sit: Sit, kind: FsErr, pool: FsErr[], dotNeg: boolean, param: boolean): Step {
  const others = shuffle(rng, pool.filter((k) => k !== kind && (k !== "betrag" || dotNeg))).slice(0, 2);
  const opts = [kind, ...others].map((k) => (k === kind ? { text: ERR_TEXT[k](sit) } : {
    text: ERR_TEXT[k](sit),
    message: `Dieser Fehler ist hier nicht passiert: Prüfe die Rechnung in Zeile ${ERR_ROW(k, param) + 1} noch einmal.`, why: "Der Fehler steht in der Zeile, die du vorher gefunden hast.", next: "Vergleiche die Zeile mit der richtigen Rechnung.", short: "Dieser Fehler liegt nicht vor.",
  }));
  const order = shuffle(rng, opts);
  const ri = order.findIndex((o) => o.text === ERR_TEXT[kind](sit));
  return step("Welcher Fehler ist passiert?", [singleFixed(order, ri, 0) as Content], "Vergleiche die fehlerhafte Zeile mit der Rechenvorschrift: Welcher der 3 Teile passt nicht?", ERR_TEXT[kind](sit), [W("Fehler", ERR_TEXT[kind](sit), "\\checkmark")]);
}
/** Gegenprobe: Zeilen vor der Fehlerzeile stimmen mit der richtigen Rechnung überein, die Fehlerzeile weicht ab */
function checkRows(fs: FsOut, right: FsOut): void {
  const er = fs.errRow!;
  for (let i = 0; i < er; i++) ensure(JSON.stringify(fs.rows[i]) === JSON.stringify(right.rows[i]), `Fehlersuche: Zeile ${i + 1} vor der Fehlerzeile weicht ab`);
  ensure(JSON.stringify(fs.rows[er]) !== JSON.stringify(right.rows[er]), "Fehlersuche: Fehlerzeile gleicht der richtigen");
}
/** letzter Schritt: genau die Fehlerzeile korrigieren (alle anderen Zeilen bleiben wie bei Lea) */
function fixStep(fs: FsOut, kind: FsErr, sit: Sit, head: Content[], label = "(", name?: string) {
  const lbl = label === "(" ? undefined : labelOf(label);
  const st = fixRowStep({ ok: fs.okRows, lea: fs.rows, errRow: fs.errRow!, why: ERR_TEXT[kind](sit), ...(kind === "sincos" ? { answer: sit === "ge" ? "sin(α)" : "cos(α)" } : {}), hint: "Rechne die fehlerhafte Zeile in 2 Schritten nach und vergleiche mit der Rechenvorschrift.", ...(lbl ? { label: lbl } : {}), ...(name ? { rowName: () => name } : {}) });
  void head;
  return st;
}
function fsData(rng: Rng, sit: Sit, o: { neg?: boolean; param?: boolean } = {}): FsData | null {
  const fnKind = sit === "ge" ? "sin" : "cos";
  if (o.param) {
    const u = randV(rng, -3, 3, { maxZeros: 1 }), w = randV(rng, -3, 3, { maxZeros: 1 });
    const n1 = crossV(u, w);
    if (n1.every((x) => x === 0) || n1.some((x) => Math.abs(x) > 9) || gcdV(n1) !== 1) return null;
    const n2 = nv(rng, pick(rng, [3, 7, 9, 11]), { noZero: true });
    const d = angData(n1, n2, "cos");
    if (d.dot === 0 || !angSafe(d.deg)) return null;
    return { sit: "ee", param: true, a: n1, b: n2, u, w };
  }
  const a = nv(rng, pick(rng, [3, 7, 9]), { noZero: true }), b = nv(rng, pick(rng, [3, 7, 9, 11]), { noZero: true });
  const d = angData(a, b, fnKind);
  if (d.dot === 0 || !angSafe(d.deg) || !isSq(d.la2 * d.lb2) || (o.neg !== undefined && (d.dot < 0) !== o.neg)) return null;
  return { sit, param: false, a, b };
}
function fsIntro(d: FsData): Content[] {
  if (d.param) {
    return [];
  }
  return [];
}
void fsIntro; void alignedRows; void planeGiven; void randInt; void givenLines;

function fsHead(rng: Rng, d: FsData): Content[] {
  const E = (n: V3) => ({ n, d: dotV(n, randV(rng, -3, 3)) });
  if (d.sit === "ge") {
    const P = randV(rng, -3, 3);
    return [mt(aligned(`&g\\colon\\ \\vec{x}=${texVec(P)}+t\\cdot${texVec(d.a)}\\\\&${eqn(E(d.b), "E")}`)), { t: "text", parts: ["Gesucht ist der Schnittwinkel von g und E."] } as Content];
  }
  if (d.param) {
    const p = randV(rng, -3, 3);
    return [planeGiven("E_1", p, d.u!, d.w!), mt(aligned(`&${eqn(E(d.b), "E_2")}`)), { t: "text", parts: ["Gesucht ist der Schnittwinkel der Ebenen E₁ und E₂."] } as Content];
  }
  return [mt(aligned(`&${eqn(E(d.a), "E_1")}\\\\&${eqn(E(d.b), "E_2")}`)), { t: "text", parts: ["Gesucht ist der Schnittwinkel der Ebenen E₁ und E₂."] } as Content];
}

function fsL1(rng: Rng) {
  const sit = pick(rng, ["ge", "ee"] as Sit[]);
  const neg = sit === "ee" && coin(rng, 0.4);
  const d = fsData(rng, sit, { neg: sit === "ee" ? neg : undefined });
  if (!d) return null;
  const pool: FsErr[] = ["sincos", "nenner", "bogen", "dot", ...(sit === "ee" && dotV(d.a, d.b) < 0 ? (["betrag"] as FsErr[]) : [])];
  const kind = pick(rng, pool);
  const fs = fsBuild(d, kind);
  if (!fs) return null;
  const right = fsBuild(d, null)!;
  if (Math.abs(fs.shown - right.shown) < 0.05) return null;
  checkRows(fs, right);
  const head = fsHead(rng, d);
  const s1 = rowStep(rng, fs.errRow!, 4, "", "", rowHints(d, ""));
  const s2 = kindStep(rng, sit, kind, pool, dotV(d.a, d.b) < 0, false);
  const s3 = fixStep(fs, kind, sit, head);
  return { intro: [...head, rowsContent(fs.rows)], steps: [s1, s2, s3], context: `fs1-${sit}-${kind}` };
}

function fsL2(rng: Rng) {
  const sit = pick(rng, ["ge", "ee"] as Sit[]);
  const d = fsData(rng, sit, {});
  if (!d) return null;
  const neg = dotV(d.a, d.b) < 0;
  const pool: FsErr[] = ["sincos", "nenner", "bogen", "dot", ...(sit === "ee" && neg ? (["betrag"] as FsErr[]) : [])];
  const mode = pick(rng, ["A", "B", "keine", "A", "B"] as const);
  const k1 = pick(rng, pool);
  const k2 = pick(rng, pool.filter((k) => k !== k1));
  const wrong1 = fsBuild(d, k1), wrong2 = fsBuild(d, k2), right = fsBuild(d, null);
  if (!wrong1 || !wrong2 || !right) return null;
  if (Math.abs(wrong1.shown - right.shown) < 0.05 || Math.abs(wrong2.shown - right.shown) < 0.05) return null;
  checkRows(wrong1, right); checkRows(wrong2, right);
  const A = mode === "A" ? right : wrong1;
  const B = mode === "B" ? right : mode === "keine" ? wrong2 : wrong1;
  const target = mode === "A" ? B : A;
  const targetName = mode === "A" ? "Rechnung B" : "Rechnung A";
  const opts = ["Rechnung A", "Rechnung B", "keine von beiden"];
  const rightOpt = mode === "A" ? opts[0] : mode === "B" ? opts[1] : opts[2];
  const msg = (x: string) => (x === "keine von beiden" ? "Eine der beiden Rechnungen lässt sich Zeile für Zeile bestätigen." : `In ${x} steht ein Fehler: Rechne die Zeilen nach.`);
  const s1 = step("Welche Rechnung ist richtig?", [singleFixed(opts.map((t) => ({ text: t, ...(t === rightOpt ? {} : { message: msg(t), why: "Eine Rechnung ist nur dann richtig, wenn jede Zeile stimmt.", next: "Rechne beide Rechnungen Zeile für Zeile nach.", short: `Richtig: ${rightOpt}` }) })), opts.indexOf(rightOpt), 0) as Content], "Vergleiche A und B Zeile für Zeile: In welcher Zeile unterscheiden sich die Zahlen?", rightOpt, [W("Zeilenweise prüfen", "Ein Fehler genügt, damit die Rechnung falsch ist.", `\\text{${targetName}: Zeile ${(target.errRow ?? 0) + 1}}`)]);
  const s2 = rowStep(rng, target.errRow!, 4, mode === "keine" ? "Rechnung A" : targetName, ERR_TEXT[k1](sit), rowHints(d, mode === "keine" ? "Rechnung A" : targetName));
  const head = fsHead(rng, d);
  const tl = mode === "A" ? "B" : "A";
  const s3 = fixStep(target, k1, sit, head, tl, `Zeile ${target.errRow! + 1} von ${targetName}`);
  return { intro: [...head, rowsContent(A.rows, labelOf("A")), rowsContent(B.rows, labelOf("B"))], steps: [s1, s2, s3], context: `fs2-${mode}-${sit}` };
}

function fsL3(rng: Rng) {
  const d = fsData(rng, "ee", { param: true });
  if (!d) return null;
  const neg = dotV(d.a, d.b) < 0;
  const pool: FsErr[] = ["kreuz", "spann", "sincos", "bogen", ...(neg ? (["betrag"] as FsErr[]) : []), "dot"];
  const kind = pick(rng, pool);
  const fs = fsBuild(d, kind);
  if (!fs) return null;
  const right = fsBuild(d, null)!;
  if (Math.abs(fs.shown - right.shown) < 0.05) return null;
  if (kind === "spann" && d.u!.every((x, i) => x === d.a[i])) return null;
  checkRows(fs, right);
  const head = fsHead(rng, d);
  const s1 = rowStep(rng, fs.errRow!, 4, "", "", rowHints(d, ""));
  const s2 = kindStep(rng, "ee", kind, pool, neg, true);
  const s3 = fixStep(fs, kind, "ee", head);
  return { intro: [...head, rowsContent(fs.rows)], steps: [s1, s2, s3], context: `fs3-${kind}` };
}
reg("schnittw-fehlersuche", fsL1, fsL2, fsL3);
void choiceOf; void shuffle; void coin;
