// Jahrgang 12/13 · Kapitel 3.7 (Teil 2, eA): rotation-formel-aufstellen, rotation-volumen-berechnen, rotation-zwischen-graphen.
// Alle Volumen exakt als Vielfaches von π (Brüche, e-Terme); kein Taschenrechner. Profile: Polynom, Wurzel, 1/(x−s)^k, c·e^(kx).

import type { BlockDef, Content, Rng } from "../types";
import { blk, byLevel } from "./util-k12-k2c";
import {
  N, TG, W, cl, dec, dtex, ex, exE, exInp, exScale, exSub, exTex, exText, exTexP, exVal, kExp, pick, qDiv, qEq, qInp, qMul, qpDef, qpEval, qpInp, qpInt, qpMul, qpRoots, qpSub, qpAdd, qpTex,
  qSub, qTex, qTexP, qVal, Qn, Q0, Q1, qText, retry, sample, step, tlInp, tlTex, qFrom, window2, coordOf,
  type ExV, type Keys, type Q, type QP,
} from "./util-k12-k3c";
import { mcq } from "./util-k12-k2";
import { keyless } from "@schule/luecken/src/content/helpers";
import { pmT, tmT } from "./util-k12-k3";

export const rotBlocks2: BlockDef[] = [];
const MINUS = (s: string) => s.replace(/-/g, "−");
const T = (v: number) => dtex(v);
const KEYS_R: Keys = { exp: true, powers: true, fraction: true, roots: true };

/** Profil f mit exakter Rechnung */
interface Prof {
  fTex: string;
  lo: Q; hi: Q;
  /** Grenzen aus Nullstellen? */
  byRoots: boolean;
  /** Integrand f² (TeX, Term-Feld-Text) */
  intTex: string; intInp: string;
  /** Stammfunktion des Integranden */
  antiTex: string; antiInp: string;
  /** F an einer Stelle */
  Fat: (x: Q) => ExV;
  /** Fehlerterme: f ohne Quadrat, gliedweise quadriert */
  noSqInp: string; termwiseInp?: string;
  /** Wert von ∫f ohne Quadrat (falls exakt rational) */
  plainA?: Q;
  /** Kurzbeschreibung der Familie */
  fam: string;
}
const aOf = (p: Prof): ExV => exSub(p.Fat(p.hi), p.Fat(p.lo));
const intervalTxt = (p: Prof) => `$[${qTex(p.lo)}; ${qTex(p.hi)}]$`;

function polyProf(P: QP, fTex: string, lo: Q, hi: Q, fam: string, byRoots = false, sqrtOf?: QP): Prof {
  const sq = sqrtOf ? sqrtOf : qpMul(P, P);
  const F = qpInt(sq);
  const tw = sqrtOf ? undefined : qpInp(P.reduce<QP>((acc, c, i) => qpAdd(acc, i === 0 ? [qMul(c, c)] : [...Array(2 * i).fill(Q0), qMul(c, c)]), [Q0]));
  return {
    fTex, lo, hi, byRoots, intTex: qpTex(sq), intInp: qpInp(sq), antiTex: qpTex(F), antiInp: qpInp(F), Fat: (x) => ex(qpEval(F, x)),
    noSqInp: sqrtOf ? `√(${qpInp(sqrtOf)})` : qpInp(P), termwiseInp: tw, plainA: sqrtOf ? undefined : qpDef(P, lo, hi), fam,
  };
}
const linQ = (m: Q, n: Q): QP => [n, m];

function sqrtLinear(rng: Rng, mode: "root" | "given"): Prof {
  const a = pick(rng, [1, 2, 3, 4, 5]);
  const lo = mode === "root" ? pick(rng, [-3, -2, -1, 0, 1, 2]) : pick(rng, [0, 1, 2]);
  // f = √(a(x − lo)) bei Wurzel-Start, sonst √(a x + b) mit b so, dass a·lo + b > 0
  const b = mode === "root" ? -a * lo : pick(rng, [1, 2, 3, 4]);
  const hi = lo + pick(rng, [1, 2, 3, 4]);
  const poly = linQ(Qn(a), Qn(b));
  return polyProf(poly, `f(x)=\\sqrt{${qpTex(poly)}}`, Qn(lo), Qn(hi), "sqrtlin", false, poly);
}
function constant(rng: Rng): Prof {
  const c = pick(rng, [1, 2, 3, 4, 5]);
  const lo = pick(rng, [0, 1, -1]);
  return polyProf([Qn(c)], `f(x)=${c}`, Qn(lo), Qn(lo + pick(rng, [3, 4, 5, 6])), "const");
}
function linearP(rng: Rng): Prof {
  const m = pick(rng, [Qn(1), Qn(2), Qn(1, 2), Qn(3)]);
  const n = pick(rng, [Qn(0), Qn(1), Qn(2), Qn(-1)]);
  const lo = qEq(n, Q0) ? Q0 : pick(rng, [Q0, Q1]);
  const P = linQ(m, n);
  if (qVal(qpEval(P, lo)) < 0) return linearP(rng);
  const hi = Qn(qVal(lo) + pick(rng, [2, 3, 4]));
  return polyProf(P, `f(x)=${qpTex(P)}`, lo, hi, "linear");
}
function quadRoots(rng: Rng): Prof {
  const [r1, r2] = sample(rng, [-4, -3, -2, -1, 0, 1, 2, 3, 4], 2).sort((a, b) => a - b);
  if (r2 - r1 > 6 || r2 - r1 < 2) return quadRoots(rng);
  const a = pick(rng, [Qn(1), Qn(-1), Qn(1, 2), Qn(-1, 2)]);
  const P = qpRoots([r1, r2], a);
  return polyProf(P, `f(x)=${qpTex(P)}`, Qn(r1), Qn(r2), "quad", true);
}
function sqrtCx(rng: Rng): Prof {
  const c = pick(rng, [1, 2, 3, 4]), L = pick(rng, [2, 4, 6, 8]);
  const poly = linQ(Qn(c), Q0);
  return polyProf(poly, `f(x)=\\sqrt{${c === 1 ? "" : c}x}`, Q0, Qn(L), "sqrtcx", false, poly);
}
function xSqrt(rng: Rng): Prof {
  const c = pick(rng, [2, 3, 4, 5, 6]);
  // f = x·√(c − x) auf [0; c]: f² = c x² − x³
  const sq: QP = [Q0, Q0, Qn(c), Qn(-1)];
  return { ...polyProf([Q0], `f(x)=x\\sqrt{${c}-x}`, Q0, Qn(c), "xsqrt", true, sq), noSqInp: `x*√(${c}-x)` };
}
function invProf(rng: Rng): Prof {
  const kind = pick(rng, ["a", "b"] as const);
  const s = pick(rng, [0, 1, 2]);
  const lo = s + pick(rng, [1, 2]);
  const hi = lo + pick(rng, [1, 2, 3]);
  if (kind === "a") {
    const c = pick(rng, [1, 2, 3]);
    const xs = s === 0 ? "x" : `(x-${s})`, xsT = s === 0 ? "x" : `\\left(x-${s}\\right)`;
    const Fat = (x: Q) => ex(qDiv(Qn(-c * c), qSub(x, Qn(s))));
    return {
      fTex: `f(x)=\\frac{${c === 1 ? "1" : c}}{${xsT}}`, lo: Qn(lo), hi: Qn(hi), byRoots: false,
      intTex: `\\frac{${c * c}}{${xsT}^{2}}`, intInp: `${c * c}/${xs}^2`, antiTex: `-\\frac{${c * c}}{${xsT}}`, antiInp: `-${c * c}/${xs}`, Fat,
      noSqInp: `${c}/${xs}`, plainA: undefined, fam: "inv",
    };
  }
  const xs = s === 0 ? "x" : `(x-${s})`, xsT = s === 0 ? "x" : `\\left(x-${s}\\right)`;
  const Fat = (x: Q) => ex(qDiv(Qn(-1, 3), qMul(qMul(qSub(x, Qn(s)), qSub(x, Qn(s))), qSub(x, Qn(s)))));
  return {
    fTex: `f(x)=\\frac{1}{${xsT}^{2}}`, lo: Qn(lo), hi: Qn(hi), byRoots: false,
    intTex: `\\frac{1}{${xsT}^{4}}`, intInp: `1/${xs}^4`, antiTex: `-\\frac{1}{3${xsT}^{3}}`, antiInp: `-1/(3${xs}^3)`, Fat,
    noSqInp: `1/${xs}^2`, fam: "inv2",
  };
}
function expProf(rng: Rng): Prof {
  const c = pick(rng, [1, 2, 3]);
  const k = pick(rng, [-0.4, -0.5, 0.5, -0.25, 0.25, -1, 1]);
  const hiPool = [2 / Math.abs(2 * k) , 3 / Math.abs(2 * k), 4 / Math.abs(2 * k)].filter((v) => Number.isInteger(cl(v)) && v <= 10);
  const hi = pick(rng, hiPool.length ? hiPool : [2]);
  const hiQ = Qn(Math.round(hi));
  const kq = qFrom(k);
  const k2 = qMul(kq, Qn(2));
  const A = qDiv(Qn(c * c), k2);
  const Fat = (x: Q) => exE(A, qMul(k2, x));
  const kt = `${k === 1 ? "" : k === -1 ? "-" : T(k)}x`, k2t = `${2 * k === 1 ? "" : 2 * k === -1 ? "-" : T(2 * k)}x`, k2i = `${2 * k === 1 ? "" : 2 * k === -1 ? "-" : I(2 * k)}x`;
  const kinp = `${k === 1 ? "" : k === -1 ? "-" : I(k)}x`;
  return {
    fTex: `f(x)=${c === 1 ? "" : c}e^{${kt}}`, lo: Q0, hi: hiQ, byRoots: false,
    intTex: `${c * c === 1 ? "" : c * c}e^{${k2t}}`, intInp: `${c * c === 1 ? "" : c * c}e^(${k2i})`,
    antiTex: tlTex([{ k: "exp", c: A, r: k2 }], "x"), antiInp: tlInp([kExp(A, k2)], "x"), Fat,
    noSqInp: `${c === 1 ? "" : c}e^(${kinp})`, fam: "exp",
  };
}
const I = (v: number) => String(cl(v));

function profFor(rng: Rng, block: "formel" | "volumen", level: 1 | 2 | 3): Prof {
  if (block === "formel") {
    if (level === 1) return pick(rng, [() => sqrtLinear(rng, "given"), () => sqrtLinear(rng, "root"), () => linearP(rng)])();
    if (level === 2) return pick(rng, [() => quadRoots(rng), () => expProf(rng)])();
    return pick(rng, [() => xSqrt(rng), () => quadRoots(rng), () => expProf(rng)])();
  }
  if (level === 1) return pick(rng, [() => sqrtLinear(rng, "root"), () => constant(rng), () => linearP(rng)])();
  if (level === 2) return pick(rng, [() => quadRoots(rng), () => sqrtCx(rng), () => quadRoots(rng)])();
  return pick(rng, [() => invProf(rng), () => expProf(rng), () => invProf(rng)])();
}

const fHead = (p: Prof): Content => ({ t: "math", tex: p.fTex });
const regionText = (p: Prof): string =>
  p.byRoots ? "Die Fläche zwischen dem Graphen von $f$ und der x-Achse rotiert um die x-Achse." : `Die Fläche unter dem Graphen von $f$ über ${intervalTxt(p)} rotiert um die x-Achse.`;

// ===========================================================================
// 1. rotation-formel-aufstellen

function formel(rng: Rng, level: 1 | 2 | 3) {
  const p = retry(() => {
    const x = profFor(rng, "formel", level);
    return x;
  });
  const lo = qVal(p.lo), hi = qVal(p.hi);
  const mLim: ReturnType<typeof pmT>[] = [];
  const s1 = step(
    `${regionText(p)} Gib die Integrationsgrenzen für das Volumen an.`,
    [fHead(p), { t: "text", parts: ["untere Grenze ", N(lo, mLim), ", obere Grenze ", N(hi, mLim)] }],
    p.byRoots
      ? `Für welche $x$ wird $${p.fTex.replace("f(x)=", "")}$ null? Diese Stellen begrenzen die Fläche.`
      : `Der Streifen liegt über ${intervalTxt(p)}: Welche Zahl steht unten, welche oben am Integral?`,
    `von ${dec(lo)} bis ${dec(hi)}`,
    [W("Grenzen", p.byRoots ? "Nullstellen von f." : "Intervall aus der Aufgabe.", `a=${qTex(p.lo)},\\quad b=${qTex(p.hi)}`)],
  );
  const mi: ReturnType<typeof tmT>[] = [tmT(p.noSqInp, "Der Radius ist f(x); die Kreisfläche ist π·f(x)².", "Du hast f(x) nicht quadriert.", "Die Querschnittsfläche ist ein Kreis: A = π r² mit r = f(x).", "nicht quadriert", 0, "Quadrieren.")];
  if (p.termwiseInp) mi.push(tmT(p.termwiseInp, "Beim Quadrieren einer Summe entstehen gemischte Glieder: (a + b)² ≠ a² + b².", "Du hast jedes Glied einzeln quadriert.", "Multipliziere die Klammer mit sich selbst aus.", "binomisch quadrieren", 0, "Binomische Formel."));
  const slot = TG(p.intInp, ["x"], mi, KEYS_R, POLY_FAMS.has(p.fam) ? { form: "expanded" } : {});
  const s2 = step(
    "Stelle die Volumenformel auf: Was steht unter dem Integral?",
    [fHead(p), { t: "math", tex: `V=\\pi\\int_{${qTex(p.lo)}}^{${qTex(p.hi)}}\\slot{0}\\,\\mathrm{d}x`, slots: [slot] }],
    `Der Querschnitt ist ein Kreis mit Radius $${p.fTex.replace("f(x)=", "")}$: Wie berechnest du daraus seine Fläche?`,
    `V = π ∫ ${MINUS(p.intInp)} dx`,
    [W("Kreisfläche", "Jeder Querschnitt ist ein Kreis mit Radius f(x).", `A(x)=\\pi\\,f(x)^{2}`), W("Volumenformel", "Integrand = f(x)², ausmultipliziert.", `V=\\pi\\int_{${qTex(p.lo)}}^{${qTex(p.hi)}}\\left(${p.fam === "xsqrt" ? p.fTex.replace("f(x)=", "") : p.fTex.replace("f(x)=", "")}\\right)^{2}\\mathrm{d}x=\\pi\\int_{${qTex(p.lo)}}^{${qTex(p.hi)}}${p.intTex}\\,\\mathrm{d}x`)],
  );
  return { steps: [s1, s2], context: p.fam };
}

rotBlocks2.push(blk("rotation-formel-aufstellen", byLevel((_l, r) => retry(() => formel(r, 1)), (_l, r) => retry(() => formel(r, 2)), (_l, r) => retry(() => formel(r, 3)))));

// ===========================================================================
// 2. rotation-volumen-berechnen

const POLY_FAMS = new Set(["const", "linear", "quad", "sqrtlin", "sqrtcx", "xsqrt"]);
function volumen(rng: Rng, level: 1 | 2 | 3) {
  const p = retry(() => {
    const x = profFor(rng, "volumen", level);
    const a = aOf(x);
    return Math.abs(exVal(a)) > 1e-9 && exVal(a) > 0 && (a.es.length > 0 || a.r.d <= 64) ? x : null;
  });
  const a = aOf(p);
  const mi: ReturnType<typeof tmT>[] = [tmT(p.noSqInp, "Der Radius ist f(x); unter dem Integral steht f(x)².", "Du hast f(x) nicht quadriert.", "A = π r² mit r = f(x).", "nicht quadriert", 0, "Quadrieren.")];
  if (p.termwiseInp) mi.push(tmT(p.termwiseInp, "Beim Quadrieren einer Summe entstehen gemischte Glieder.", "Du hast jedes Glied einzeln quadriert.", "Multipliziere die Klammer mit sich selbst aus.", "binomisch quadrieren", 0, "Binomische Formel."));
  const s1 = step(
    `${regionText(p)} Gib den Integranden von $V=\\pi\\int_{${qTex(p.lo)}}^{${qTex(p.hi)}}\\ldots\\,\\mathrm{d}x$ an.`,
    [fHead(p), { t: "text", parts: ["Integrand: ", TG(p.intInp, ["x"], mi, KEYS_R, POLY_FAMS.has(p.fam) ? { form: "expanded" } : {})] }],
    `Setze $${p.fTex.replace("f(x)=", "")}$ in $f(x)^2$ ein: Welche Potenzen entstehen?`,
    `f(x)² = ${MINUS(p.intInp)}`,
    [W("Quadrieren", "Integrand f(x)².", `f(x)^{2}=${p.intTex}`)],
  );
  const mA: ReturnType<typeof tmT>[] = [tmT(p.intInp, "Das ist der Integrand selbst – gesucht ist eine Stammfunktion.", "Du hast noch nicht integriert.", "Welche Funktion hat den Integranden als Ableitung?", "Integrand statt Stammfunktion", 0, "F′ = Integrand.")];
  const s2 = step(
    "Bestimme eine Stammfunktion des Integranden.",
    [{ t: "math", tex: `F(x)=\\slot{0}`, slots: [TG(p.antiInp, ["x"], mA, KEYS_R, { upToConstant: true })] }, { t: "math", tex: `\\text{Integrand: }${p.intTex}` }],
    p.fam === "const"
      ? `Welche Funktion ergibt abgeleitet $${p.intTex}$? Prüfe deine Antwort durch Ableiten.`
      : `Integriere $${p.intTex}$ gliedweise: Welche Hochzahl hat jeder Summand danach?`,
    `F(x) = ${MINUS(p.antiInp)}`,
    [W("Stammfunktion", "Integrieren.", `F(x)=${p.antiTex}`)],
  );
  const mV: ReturnType<typeof tmT>[] = [];
  if (p.plainA) mV.push(tmT(qInp(p.plainA), "Das ist das Integral von f, nicht von f².", "Du hast ohne Quadrieren integriert.", "Verwende die Stammfunktion des Integranden f².", "f statt f²", 0, "f², nicht f."));
  mV.push(tmT(exInp(exScale(a, -1)), "Prüfe die Reihenfolge: obere Grenze minus untere Grenze.", "Das Vorzeichen des Ergebnisses ist vertauscht.", "Berechne F(b) − F(a).", "Reihenfolge der Grenzen", 0, "F(b) − F(a)."));
  const Fh = p.Fat(p.hi), Fl = p.Fat(p.lo);
  const s3 = step(
    "Berechne das Volumen exakt. Gib den Faktor vor $\\pi$ an.",
    [{ t: "math", tex: "V=\\slot{0}\\,\\pi", slots: [TG(exInp(a), ["x"], mV, KEYS_R, { exact: true })] }],
    `Setze die Grenzen $${qTex(p.lo)}$ und $${qTex(p.hi)}$ in deine Stammfunktion ein: Obere minus untere Grenze.`,
    `V = ${MINUS(exInp(a))}π`,
    [W("Grenzen einsetzen", "Obere minus untere Grenze.", `V=\\pi\\left[F(x)\\right]_{${qTex(p.lo)}}^{${qTex(p.hi)}}=\\pi\\left(${exTex(Fh)}-${exTexP(Fl)}\\right)`), W("Ergebnis", "Zusammenfassen.", `V=${exTexP(a)}\\,\\pi${exVal(a) > 0 && a.es.length ? `\\approx ${T(Math.round(exVal(a) * Math.PI * 100) / 100)}` : ""}`.replace(/\\approx.*$/, ""))],
  );
  if (Math.abs(exVal(Fl)) > 1e-9) {
    s3.hintRetry = `$F(${qTex(p.hi)})=${exText(Fh)}$. Setze ebenso $x=${qTex(p.lo)}$ ein und subtrahiere.`;
  }
  const steps = [s1, s2, s3];
  if (level === 3) {
    const a4 = exScale(a, 4);
    const s4 = step("Jeder Funktionswert wird nun verdoppelt ($f$ wird durch $2f$ ersetzt). Wie groß ist das Volumen des neuen Körpers? Gib den Faktor vor $\\pi$ an.",
      [{ t: "math", tex: "V_{\\text{neu}}=\\slot{0}\\,\\pi", slots: [TG(exInp(a4), ["x"], [tmT(exInp(exScale(a, 2)), "Der Faktor wird quadriert: Aus 2f wird 4f².", "Du hast den Faktor nur einmal genommen.", "Im Integral steht f².", "Faktor nicht quadriert", 0, "Quadrat beachten.")], KEYS_R)] }],
      `Für $${p.fTex.replace("f(x)=", "")}$: $f$ wird durch $2f$ ersetzt: Was wird aus dem Faktor $2$ beim Quadrieren?`,
      `V_neu = ${MINUS(exInp(a4))}π`,
      [W("Quadrat", "Verdoppelt man f, wächst f² auf das Vierfache.", `V_{\\text{neu}}=\\pi\\int\\left(2f(x)\\right)^{2}\\mathrm{d}x=4\\cdot V=4\\cdot ${exTexP(a)}\\,\\pi=${exTexP(a4)}\\,\\pi`)]);
    steps.push(s4);
  }
  return { steps, context: p.fam };
}
rotBlocks2.push(blk("rotation-volumen-berechnen", byLevel((_l, r) => retry(() => volumen(r, 1)), (_l, r) => retry(() => volumen(r, 2)), (_l, r) => retry(() => volumen(r, 3)))));

// ===========================================================================
// 3. rotation-zwischen-graphen

interface Hohl { gFn: string; fTex: string; gTex: string; fP?: QP; sq: QP; lo: Q; hi: Q; units: boolean; fam: string; gSqrt?: boolean; ctx?: string; fInp: string; gInp: string }
const sqDiffText = (f: QP, g: QP): QP => qpSub(qpMul(f, f), qpMul(g, g));

function hohlProf(rng: Rng, level: 1 | 2 | 3): Hohl {
  if (level === 1) {
    const m = pick(rng, [Qn(1), Qn(1, 2), Qn(2), Qn(3, 2)]);
    const L = pick(rng, [2, 3, 4, 5, 6]);
    const c = Math.max(Math.ceil(qVal(m) * L), 2) + pick(rng, [0, 1, 2]);
    const f: QP = [Qn(c)], g: QP = [Q0, m];
    return { gFn: qpFn(g), fTex: `f(x)=${c}`, gTex: `g(x)=${qpTex(g)}`, fP: f, sq: sqDiffText(f, g), lo: Q0, hi: Qn(L), units: false, fam: "const-lin", fInp: String(c), gInp: qpInp(g) };
  }
  if (level === 2) {
    const kind = pick(rng, ["parab", "line"] as const);
    const d = pick(rng, [1, 2, 3, 4]);
    const L = pick(rng, [2, 3, 4, 5]);
    const g: QP = kind === "parab" ? [Q0, Q0, pick(rng, [Qn(1), Qn(1, 2), Qn(2)])] : [Q0, pick(rng, [Qn(1, 2), Qn(1), Qn(2)])];
    const f = qpAdd(g, [Qn(d)]);
    return { gFn: qpFn(g), fTex: `f(x)=${qpTex(f)}`, gTex: `g(x)=${qpTex(g)}`, fP: f, sq: sqDiffText(f, g), lo: Q0, hi: Qn(L), units: false, fam: kind, fInp: qpInp(f), gInp: qpInp(g) };
  }
  if (rng() < 0.5) {
    // Glas: Wandstärke w, Innenprofil g(x) = a x + b (cm), Höhe H
    const a = pick(rng, [Qn(1, 5), Qn(1, 4), Qn(1, 2)]);
    const b = pick(rng, [Qn(2), Qn(3)]);
    const w = pick(rng, [Qn(1, 2), Qn(1, 4)]);
    const H = pick(rng, [8, 10, 12].filter((h) => (qVal(a) * h) % 1 === 0 || true));
    const g: QP = [b, a];
    const f = qpAdd(g, [w]);
    return { gFn: qpFn(g), fTex: `f(x)=${qpTex(f)}`, gTex: `g(x)=${qpTex(g)}`, fP: f, sq: sqDiffText(f, g), lo: Q0, hi: Qn(H), units: true, fam: "glas", ctx: "glas", fInp: qpInp(f), gInp: qpInp(g) };
  }
  const p = pick(rng, [1, 2, 3, 4]), c = pick(rng, [1, 2, 3, 4]), L = pick(rng, [2, 4, 6, 8].filter((x) => x <= 8));
  const f: QP = [Qn(p), Q1];
  const gsq: QP = [Q0, Qn(c)]; // g² = c x
  const sq = qpSub(qpMul(f, f), gsq);
  return { gFn: `sqrt(${c}*x)`, fTex: `f(x)=${qpTex(f)}`, gTex: `g(x)=\\sqrt{${c === 1 ? "" : c}x}`, fP: f, sq, lo: Q0, hi: Qn(L), units: false, fam: "lin-sqrt", gSqrt: true, fInp: qpInp(f), gInp: `√(${c === 1 ? "" : c}x)` };
}

/** Vorschrift für coord/solid3d aus einem exakten Polynom */
const qpFn = (p: QP): string => p.map((c, i) => `(${cl(qVal(c), 9)})${i === 0 ? "" : i === 1 ? "*x" : `*x^${i}`}`).join("+");

/** Fläche zwischen f und g im Koordinatensystem und der drehbare Hohlkörper mit Außen- und Innenradius bei einer Stelle */
function hohlBilder(h: Hohl): Content[] {
  const lo = qVal(h.lo), hi = qVal(h.hi);
  const fFn = qpFn(h.fP!), gFn = h.gFn;
  const fAt = (x: number) => qVal(qpEval(h.fP!, qFrom(x)));
  const gAt = (x: number) => Math.sqrt(Math.max(0, fAt(x) ** 2 - qVal(qpEval(h.sq, qFrom(x)))));
  const top = Math.max(...Array.from({ length: 11 }, (_, i) => fAt(lo + ((hi - lo) * i) / 10)));
  const w = window2(lo, hi, 0, top);
  const coord: Content = coordOf(w, { graphs: [{ fn: fFn, label: "f" }, { fn: gFn, label: "g", color: "g2" }], areas: [{ fn: fFn, g: gFn, from: lo, to: hi }] }) as Content;
  const body: Content = {
    t: "solid3d", axes: true, numbers: false, axisNames: ["x", "y", "z"], parts: [{ shape: "revolve", fn: fFn, inner: gFn, from: lo, to: hi }],
    // Außen- und Innenradius an der vorderen Stirnfläche (x = obere Grenze), beide von der Achse aus nach oben – sie enden
    // am äußeren bzw. inneren Kreis; der Innenradius leicht geneigt, damit sich die Strecken nicht überdecken
    dims: [{ from: [hi, 0, 0], to: [hi, 0, cl(fAt(hi), 6)], text: "f(x)", color: "g1" }, { from: [hi, 0, 0], to: [hi, -cl(gAt(hi) * Math.sin(0.6), 6), cl(gAt(hi) * Math.cos(0.6), 6)], text: "g(x)", color: "g2" }],
  };
  return [keyless(coord), keyless(body)];
}

function zwischen(rng: Rng, level: 1 | 2 | 3) {
  const h = retry(() => {
    const x = hohlProf(rng, level);
    // f ≥ g ≥ 0 auf [lo; hi]
    for (let i = 0; i <= 20; i++) {
      const xv = qVal(x.lo) + ((qVal(x.hi) - qVal(x.lo)) * i) / 20;
      const fv = x.fP ? qVal(qpEval(x.fP, qFrom(xv))) : 0;
      if (fv < -1e-9) return null;
    }
    return qVal(qpDef(x.sq, x.lo, x.hi)) > 0 ? x : null;
  });
  const F = qpInt(h.sq);
  const aQ = qSub(qpEval(F, h.hi), qpEval(F, h.lo));
  const lo = qTex(h.lo), hi = qTex(h.hi);
  const wrong = (kind: number) => (kind === 0 ? `V=\\pi\\int_{${lo}}^{${hi}}\\left(f(x)-g(x)\\right)^{2}\\mathrm{d}x` : kind === 1 ? `V=\\pi\\int_{${lo}}^{${hi}}f(x)^{2}\\,\\mathrm{d}x-\\int_{${lo}}^{${hi}}g(x)^{2}\\,\\mathrm{d}x` : `V=\\pi\\int_{${lo}}^{${hi}}\\left(f(x)+g(x)\\right)^{2}\\mathrm{d}x`);
  const right = `V=\\pi\\int_{${lo}}^{${hi}}\\left(f(x)^{2}-g(x)^{2}\\right)\\mathrm{d}x`;
  const opts = [
    { text: `$${right}$`, ok: true },
    { text: `$${wrong(0)}$`, ok: false, msg: "(f − g)² ist nicht f² − g²: Das wäre das Volumen des Körpers der Differenzfunktion f − g, nicht des Hohlkörpers.", why: "Außenkörper minus Innenkörper: Erst jede Funktion quadrieren, dann subtrahieren.", tag: "falsch quadriert" },
    { text: `$${wrong(1)}$`, ok: false, msg: "Der Faktor π gehört vor beide Teile.", why: "Beide Körper haben Kreisquerschnitte mit dem Faktor π.", tag: "π vor einem Teil" },
    { text: `$${wrong(2)}$`, ok: false, msg: "Der Hohlkörper entsteht durch Subtraktion, nicht durch Addition der Radien.", why: "Außenradius und Innenradius werden einzeln quadriert und voneinander abgezogen.", tag: "addiert statt subtrahiert" },
  ];
  const ch = mcq(rng, opts[0].text, opts.slice(1).map((o) => ({ text: o.text, message: o.msg, why: o.why, next: "Überlege: Außenkörper minus Innenkörper – welche Querschnittsflächen?", tag: o.tag, short: "Außen minus innen." })), opts.length);
  const sGlas = h.units;
  const ctxIntro = sGlas ? "Ein Trinkglas entsteht durch Rotation: Die Außenwand hat das Profil $f$, die Innenwand das Profil $g$ ($x$ und Funktionswerte in cm, $x$ ist die Höhe)." : "Die Fläche zwischen den Graphen von $f$ und $g$ rotiert um die x-Achse (Hohlkörper).";
  const head: Content[] = [{ t: "text", parts: [`${ctxIntro} Es gilt $0\\le g(x)\\le f(x)$ auf $[${lo}; ${hi}]$.`] }, { t: "math", tex: `${h.fTex},\\qquad ${h.gTex}` }, ...hohlBilder(h)];
  const fAt1 = qVal(qpEval(h.fP!, Qn(1)));
  const gAt1 = Math.sqrt(Math.max(0, fAt1 * fAt1 - qVal(qpEval(h.sq, Qn(1)))));
  const s1Hint = h.fam === "const-lin"
    ? `Bei $x=1$ hat der Außenkreis den Radius $f(1)=${T(cl(fAt1, 6))}$, der Innenkreis $g(1)=${T(cl(gAt1, 6))}$: Wie lautet die Querschnittsfläche?`
    : `Bei $x=${qTex(h.hi)}$ hat der Außenkreis den Radius $f$, der Innenkreis $g$: Wie lautet die Querschnittsfläche?`;
  const s1 = step("Welche Formel liefert das Volumen des Hohlkörpers?", [...head, ch], s1Hint, "V = π ∫ (f² − g²) dx", [W("Zwei Körper", "Der Hohlkörper ist der Außenkörper ohne den Innenkörper.", right)]);
  // const-lin: bei x = hi ist der Ring entartet (f = g). lin-sqrt: g(hi) ist irrational.
  // Der zweite Tipp wertet deshalb einen inneren Punkt aus, bei Wurzeln x = 1 mit g = √c exakt.
  const xR = h.fam === "const-lin" ? qDiv(h.hi, Qn(2)) : Q1;
  const fR = qVal(qpEval(h.fP!, xR));
  const gR2 = Math.max(0, fR * fR - qVal(qpEval(h.sq, xR)));
  const gR = Math.sqrt(gR2);
  const fRTex = qText(qFrom(fR));
  const gR2i = Math.round(gR2);
  const gR2Root = Math.sqrt(gR2i);
  const gRTex = h.gSqrt ? (Number.isInteger(gR2Root) ? String(gR2Root) : `\\sqrt{${gR2i}}`) : qText(qFrom(gR));
  s1.hintRetry = `Bei $x=${qTex(xR)}$ ist $f=${fRTex}$ und $g=${gRTex}$, der Querschnitt ist ein Kreisring. Welche Fläche hat er?`;
  const sIntegrand = qpInp(h.sq);
  const unitW = (s: string) => (sGlas ? `\\,\\text{${s}}` : "");
  const s2 = step(
    "Gib den Integranden $f(x)^2-g(x)^2$ an (ausmultipliziert, zusammengefasst).",
    [{ t: "math", tex: `${h.fTex},\\qquad ${h.gTex}` }, { t: "text", parts: ["Integrand: ", TG(sIntegrand, ["x"], ([tmT(`(${h.fInp}-${h.gInp})^2`, "Das ist (f − g)², nicht f² − g².", "Du hast erst subtrahiert und dann quadriert.", "Quadriere f und g einzeln.", "erst subtrahiert", 0, "Erst quadrieren.")]), KEYS_R, { form: "expanded" })] }],
    `Setze $f(x)=${h.fInp}$ und $g(x)=${h.gInp}$ getrennt ins Quadrat, bevor du subtrahierst.`,
    `f² − g² = ${MINUS(sIntegrand)}`,
    [W("Quadrate", "f² und g² einzeln bilden.", `f(x)^{2}-g(x)^{2}=\\left(${h.fTex.replace("f(x)=", "")}\\right)^{2}-\\left(${h.gTex.replace("g(x)=", "")}\\right)^{2}=${qpTex(h.sq)}`)],
  );
  s2.hintRetry = `$f(x)^{2}=${qpTex(qpMul(h.fP!, h.fP!))}$. Quadriere $g$ genauso und subtrahiere.`;
  const Fh = qpEval(F, h.hi), Fl = qpEval(F, h.lo);
  const unitCm3 = sGlas ? "\\,\\text{cm}^{3}" : "";
  const s3 = step(
    `Berechne das Volumen${sGlas ? " des Glasmaterials in cm³" : ""}. Gib den Faktor vor $\\pi$ an.`,
    [{ t: "math", tex: "V=\\slot{0}\\,\\pi", slots: [TG(qInp(aQ), ["x"], [tmT(qInp(qpDef(qpMul(h.fP!, h.fP!), h.lo, h.hi)), "Das ist nur das Volumen des Außenkörpers.", "Der Innenkörper wurde nicht abgezogen.", "Integriere f² − g², nicht f².", "Innenkörper fehlt", 0, "Innenkörper abziehen.")], KEYS_R)] }, ...(sGlas ? [{ t: "text", parts: ["Einheit: cm³"] } as Content] : [])],
    `Was ergibt die Stammfunktion an $x=${qTex(h.hi)}$ und an $x=${qTex(h.lo)}$? Subtrahiere dann.`,
    `V = ${qText(aQ)}π${sGlas ? " cm³" : ""}`,
    [W("Stammfunktion", "Integrand integrieren.", `F(x)=${qpTex(F)}`), W("Grenzen einsetzen", sGlas ? "Einheit: cm³." : "Obere minus untere Grenze.", `V=\\pi\\left(${qTex(Fh)}${unitW("cm³").replace("cm³", "")}-${qTexP(Fl)}\\right)${sGlas ? "" : ""}=${qTex(aQ)}\\,\\pi${unitCm3}`)],
  );
  if (Math.abs(qVal(Fl)) > 1e-9) {
    s3.hintRetry = `$F(${qTex(h.hi)})=${qTex(Fh)}$. Setze ebenso $x=${qTex(h.lo)}$ ein und subtrahiere.`;
  }
  return { steps: [s1, s2, s3], context: h.fam };
}
rotBlocks2.push(blk("rotation-zwischen-graphen", byLevel((_l, r) => retry(() => zwischen(r, 1)), (_l, r) => retry(() => zwischen(r, 2)), (_l, r) => retry(() => zwischen(r, 3)))));
