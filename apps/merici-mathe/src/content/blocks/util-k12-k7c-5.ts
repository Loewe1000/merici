// Jahrgang 12/13 · Kapitel 7.3/7.4 (Datei k12-k7c): abstand-wg-parameter, abstand-wg-koerper, schnittw-koerper.
// Siehe scratchpad q/DESIGN-KAP7.md (7.3, 7.4).

import type { BlockDef, Content, Coord3Content, Rng } from "../types";
import {
  W, step, tn, tp, pick, shuffle, coin, DEG, numStep, fe, dotV, n2V, crossV, subV, angData, angStep, angMistakes, angSafe, d1, fracField, reduceFrac, fracTex, alignedRows, angTex, fm, mx, mt, cl, texSurd, denTex,
  type V3, type Mistake,
  withRetry, crossHint, quotientHint,
} from "./util-k12-k7c";
import { regIn, texVec, space, box3, distSkew, formField, retry, sqrtForm, type Wrong } from "./util-k12-k7";
import { cleanFig, mergeSegs } from "./util-k12-k5s";
import { givenLines, ensure, mergeSteps } from "./util-k12-k7a";
import { tgap, type TermMis } from "./util-k12-k5";

export const sw5Blocks: BlockDef[] = [];
const reg = regIn(sw5Blocks);
const once = <T,>(f: () => T | null): T | null => f();
const randInt = (rng: Rng, lo: number, hi: number): number => lo + Math.floor(rng() * (hi - lo + 1));
const asDeg = (x: number) => (x * 180) / Math.PI;
/** Vektor durch den ggT seiner Komponenten teilen (ganzzahlig, kleinste Vielfache) */
const primN = (v: readonly number[]): V3 => {
  const g = v.map(Math.abs).filter((x) => x > 0).reduce((x, y) => { let p = x, q = y; while (q) [p, q] = [q, p % q]; return p; }, 0) || 1;
  return v.map((x) => x / g) as V3;
};
const SUB = ["x_1", "x_2", "x_3"];
const SUBT = ["x₁", "x₂", "x₃"];

// ===========================================================================
// 1. abstand-wg-parameter

type Form = [number, number]; // ca·a + c0
const PYM: [number, number][] = [[3, 4], [4, 3], [6, 8], [8, 6]];
interface ParSet { k: number; i: number; j: number; p: number; q: number; m: number; a0: number; hyp: number; P: V3; u: (number | string)[]; dnum: number }
function parSet(rng: Rng): ParSet | null {
  const k = randInt(rng, 0, 2);
  const [i, j] = coin(rng) ? [(k + 1) % 3, (k + 2) % 3] : [(k + 2) % 3, (k + 1) % 3];
  const [m, a0] = pick(rng, PYM);
  const p = randInt(rng, 2, 9), q = randInt(rng, -4, 6);
  const hyp = Math.sqrt(m * m + a0 * a0);
  const P: V3 = [0, 0, 0];
  P[i] = p; P[k] = q;
  const u: (number | string)[] = [0, 0, 0];
  u[i] = "a"; u[j] = m; u[k] = 0;
  return { k, i, j, p, q, m, a0, hyp, P, u, dnum: p * m };
}
const cvec = (u: readonly (number | string)[]): string => `\\begin{pmatrix}${u.map((x) => (typeof x === "number" ? tn(x) : x)).join("\\\\")}\\end{pmatrix}`;
const E_K = (k: number): V3 => { const v: V3 = [0, 0, 0]; v[k] = 1; return v; };
function parIntro(s: ParSet): Content {
  return mt(`\\begin{aligned}&g\\colon\\ \\vec{x}=${texVec(s.P)}+t\\cdot${cvec(s.u)}\\\\&h\\colon\\ \\vec{x}=s\\cdot${texVec(E_K(s.k))}\\end{aligned}`);
}
const dFormula = (s: ParSet) => `d\\left(a\\right)=\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m)}+a^{2}}}`;
const checkPar = (s: ParSet) => {
  // Gegenprobe über Fußpunkte des gemeinsamen Lotes (distSkew, exakt) für a = a0
  const u: V3 = [0, 0, 0]; u[s.i] = s.a0; u[s.j] = s.m;
  const r = distSkew(s.P, u, [0, 0, 0], E_K(s.k));
  const d2 = Number(r.d2.n) / Number(r.d2.d);
  ensure(Math.abs(d2 - (s.dnum * s.dnum) / (s.m * s.m + s.a0 * s.a0)) < 1e-9, "abstand-wg-parameter d(a0)");
};
const dTxt = (x: number) => fm(cl(x, 6));
function parL1(rng: Rng) {
  return once(() => {
    const s = parSet(rng);
    if (!s) return null;
    checkPar(s);
    const aV = coin(rng) ? s.a0 : -s.a0;
    const dv = s.dnum / s.hyp;
    const dPow = (x: number) => (x < 0 ? `\\left(${tn(x)}\\right)^{2}` : `${tn(x)}^{2}`);
    const intro = [parIntro(s), { t: "text", parts: ["Für jedes a sind die Geraden g und h windschief. Ihr Abstand hängt von a ab:"] } as Content, mt(dFormula(s))];
    const s1 = numStep({
      instr: `Berechne den Abstand für a = ${fm(aV)}.`, lead: `d\\left(${tn(aV)}\\right)=`, unit: "LE", answer: dv, width: 4,
      mistakes: [fe(s.dnum / (s.m * s.m + s.a0 * s.a0), "Im Nenner steht die Wurzel aus der Summe: Ziehe sie noch.", "Wurzel nicht vergessen.", 0,
        "Der Nenner ist √(m² + a²), nicht m² + a²: Erst die Wurzel liefert |n|.", `Richtig: d = ${dTxt(dv)} LE.`, "Wurzel vergessen", "|n| = √(n₁²+n₂²+n₃²)."), fe(s.dnum, "Das ist nur der Zähler. Teile durch die Wurzel.", "Setze a in den Nenner ein.", 0,
        "Der Zähler ist |Pfeil · n|; zum Abstand fehlt die Division durch |n|.", `Richtig: d = ${dTxt(dv)} LE.`, "Division durch |n|", "d = |Pfeil·n| : |n|.")].filter((m) => m.value !== dv),
      hint: `Setze a in den Nenner ein. Was steht unter der Wurzel?`,
      worked: [W("Einsetzen", "a in den Nenner einsetzen (a² ist nie negativ).", `d\\left(${tn(aV)}\\right)=\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m)}+${dPow(aV)}}}=\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m + s.a0 * s.a0)}}}=\\frac{${tn(s.dnum)}}{${tn(s.hyp)}}=${tn(cl(dv, 6))}\\text{ LE}`)],
    });
    const s2 = numStep({
      instr: "Berechne den Abstand für a = 0.", lead: "d\\left(0\\right)=", unit: "LE", answer: s.p, width: 4,
      mistakes: [fe(s.dnum, "Das ist nur der Zähler. Teile durch die Wurzel aus der Summe.", "Setze a = 0 im Nenner ein.", 0,
        "Bei a = 0 bleibt im Nenner √(m²) = m; der Zähler allein ist noch kein Abstand.", `Richtig: d = ${dTxt(s.p)} LE.`, "Division durch |n|", "d = |Pfeil·n| : |n|.")].filter((m) => m.value !== s.p),
      hint: "Für a = 0 verschwindet a² im Nenner: Es bleibt die Wurzel aus der Zahl allein.",
      worked: [W("Einsetzen", "a = 0: Der Nenner wird die Wurzel aus der ersten Zahl.", `d\\left(0\\right)=\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m)}+0^{2}}}=\\frac{${tn(s.dnum)}}{${tn(s.m)}}=${tn(s.p)}\\text{ LE}`)],
    });
    return { intro, steps: [withRetry(mergeSteps(`Berechne den Abstand für a = ${fm(aV)} und für a = 0.`, [s1, s2], { line: true, hint: "Setze a in den Nenner ein: Was steht unter der Wurzel? Für a = 0 verschwindet a² im Nenner.", expl: `d(${tn(aV)}) = ${dTxt(dv)} LE, d(0) = ${dTxt(s.p)} LE` }), `Im Nenner stehen die Quadrate ${s.m * s.m} und ${aV * aV}; zusammen ${s.m * s.m + aV * aV}, daraus die Wurzel. Für a = 0 bleibt √${s.m * s.m}.`)], context: `wgpar1-${s.k}` };
  });
}
function parL2(rng: Rng) {
  return once(() => {
    const s = parSet(rng);
    if (!s) return null;
    checkPar(s);
    const dv = s.dnum / s.hyp;
    const intro = [parIntro(s), { t: "text", parts: ["Für jedes a sind die Geraden g und h windschief. Ihr Abstand hängt von a ab:"] } as Content, mt(dFormula(s)), { t: "text", parts: [`Für welche Werte von a haben g und h den Abstand ${dTxt(dv)} LE?`] } as Content];
    const w = (a2: number) => W("Gleichung lösen", `Löse nach der Wurzel auf, quadriere und löse nach a² auf.`, alignedRows([`\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m)}+a^{2}}}=${tn(cl(dv, 6))}`, `\\sqrt{${tn(s.m * s.m)}+a^{2}}=\\frac{${tn(s.dnum)}}{${tn(cl(dv, 6))}}=${tn(s.hyp)}`, `${tn(s.m * s.m)}+a^{2}=${tn(s.hyp * s.hyp)}`, `a^{2}=${tn(a2)}`]));
    const a2 = s.a0 * s.a0;
    const s1 = numStep({
      instr: "Gib die kleinere Lösung a₁ an.", lead: "a_1=", answer: -s.a0, width: 3,
      mistakes: [fe(s.a0, `a² = ${fm(a2)} hat zwei Lösungen. Die kleinere ist negativ.`, "Die Gleichung hat eine positive und eine negative Lösung.", 0,
        "Aus a² = c folgen zwei Lösungen: √c und −√c.", `Richtig: a₁ = ${-s.a0}.`, "Vorzeichen", "a² = c ⇒ a = ±√c."), fe(a2, "Das ist a², nicht a. Ziehe die Wurzel.", "Wurzel aus a².", 0,
        "a² ist das Quadrat der Lösung; erst die Wurzel liefert a.", `Richtig: a₁ = ${-s.a0}.`, "Wurzel vergessen", "a = ±√(a²)."), fe(-a2, "Das ist −a², nicht a. Ziehe die Wurzel.", "Wurzel aus a².", 0,
        "−a² ist nicht a: Ziehe aus a² die Wurzel.", `Richtig: a₁ = ${-s.a0}.`, "−a² statt a", "a = ±√(a²).")],
      hint: "Löse zuerst nach der Wurzel auf, quadriere dann: Es entsteht eine Gleichung für a² mit zwei Lösungen.", worked: [w(a2), W("Zwei Lösungen", "Beide Vorzeichen lösen die Gleichung.", `a_{1}=-\\sqrt{${tn(a2)}}=${tn(-s.a0)}`)],
    });
    const s2 = numStep({
      instr: "Gib die größere Lösung a₂ an.", lead: "a_2=", answer: s.a0, width: 3,
      mistakes: [fe(-s.a0, "Das ist die kleinere Lösung a₁. Gesucht ist die größere.", "Die größere Lösung ist die positive.", 0,
        "Die größere der beiden Wurzellösungen ist die positive.", `Richtig: a₂ = ${s.a0}.`, "andere Lösung", "a² = c ⇒ a = ±√c."), fe(a2, "Das ist a², nicht a. Ziehe die Wurzel.", "Wurzel aus a².", 0,
        "a² ist das Quadrat der Lösung; erst die Wurzel liefert a.", `Richtig: a₂ = ${s.a0}.`, "Wurzel vergessen", "a = ±√(a²).")],
      hint: `Die positive Lösung von a² = ${fm(a2)}.`, worked: [w(a2), W("Positive Lösung", "Die positive Wurzel ist die größere Lösung.", `a_{2}=\\sqrt{${tn(a2)}}=${tn(s.a0)}`)],
    });
    return { intro, steps: [withRetry(mergeSteps("Gib beide Lösungen an: die kleinere a₁ und die größere a₂.", [s1, s2], { line: true, sep: "\\quad\\text{und}\\quad ", hint: "Löse zuerst nach der Wurzel auf, quadriere dann: Es entsteht eine Gleichung für a² mit zwei Lösungen, einer negativen (a₁) und einer positiven (a₂).", expl: `a₁ = ${-s.a0}, a₂ = ${s.a0}` }), `Der Nenner ist ${s.hyp}, denn ${s.dnum} : ${dTxt(dv)} = ${s.hyp}. Quadriere dann beide Seiten.`)], context: `wgpar2-${s.k}` };
  });
}
/** a-Form: (ca, c0) als TeX (a, -a, 3, 3a+2 …) */
function formTex(f: Form): string {
  const [ca, c0] = f;
  const parts: string[] = [];
  if (ca !== 0) parts.push(`${ca === 1 ? "" : ca === -1 ? "-" : tn(ca)}a`);
  if (c0 !== 0) parts.push(`${parts.length && c0 > 0 ? "+" : ""}${tn(c0)}`);
  return parts.length ? parts.join("") : "0";
}
function crossForm(u: Form[], e: V3): Form[] {
  const mul = (f: Form, x: number): Form => [f[0] * x, f[1] * x];
  const sub = (f: Form, g: Form): Form => [f[0] - g[0], f[1] - g[1]];
  return [sub(mul(u[1], e[2]), mul(u[2], e[1])), sub(mul(u[2], e[0]), mul(u[0], e[2])), sub(mul(u[0], e[1]), mul(u[1], e[0]))];
}
const REASONS: { right: string[]; wrong: { t: string; m: string }[] } = {
  right: [
    "Der Zähler ist fest; der Nenner ist für a = 0 am kleinsten, also ist der Bruch dort am größten (Maximum).",
    "Der Zähler hängt nicht von a ab; der Nenner ist für a = 0 am kleinsten, also ist d(a) dort am größten.",
    "Mit wachsendem |a| wächst der Nenner und der Zähler bleibt gleich: Der Bruch ist für a = 0 am größten.",
  ],
  wrong: [
    { t: "Der Zähler wird für a = 0 am größten, deshalb ist der Bruch dort am größten und der Abstand maximal.", m: "Der Zähler enthält a nicht: Er ändert sich mit a nicht." },
    { t: "Für a = 0 sind die Geraden parallel, deshalb ist der Abstand dort am größten, weil sie sich nie schneiden.", m: "Für a = 0 sind die Geraden nicht parallel (ihre Richtungsvektoren sind nicht parallel); der Abstand ist dort am größten, weil der Nenner am kleinsten ist." },
    { t: "Der Nenner wird für a = 0 am größten, daher ist der Bruch dort am größten und der Abstand maximal.", m: "Der Nenner wird für a = 0 am kleinsten. Ein Bruch mit kleinem Nenner ist groß." },
    { t: "Je größer a, desto größer der Abstand; der größte Wert liegt also bei sehr großem a und nicht bei a = 0.", m: "Mit wachsendem |a| wächst der Nenner: Der Abstand wird kleiner." },
  ],
};
function parL3(rng: Rng) {
  return once(() => {
    const s = parSet(rng);
    if (!s) return null;
    checkPar(s);
    const uF: Form[] = [[0, 0], [0, 0], [0, 0]];
    uF[s.i] = [1, 0]; uF[s.j] = [0, s.m];
    const eK = E_K(s.k);
    const nF = crossForm(uF, eK);
    const nTex = `\\begin{pmatrix}${nF.map(formTex).join("\\\\")}\\end{pmatrix}`;
    const PF = s.P.map((x) => [0, x] as Form);
    const dotForm: Form = [PF.reduce((t, f, l) => t + f[1] * nF[l][0], 0), PF.reduce((t, f, l) => t + f[1] * nF[l][1], 0)];
    const num = Math.abs(dotForm[1]);
    ensure(dotForm[0] === 0 && num === s.dnum, "abstand-wg-parameter n·P");
    const ans = `${s.dnum}/√(${s.m * s.m}+a^2)`;
    const mis: TermMis[] = [
      { term: `${s.dnum}/(${s.m * s.m}+a^2)`, message: "Im Nenner steht der Betrag von n: Er enthält die Wurzel aus der Summe der Quadrate.", next: "|n| = √(n₁² + n₂² + n₃²).", why: "Der Betrag von n ist die Wurzel aus der Quadratsumme, nicht die Quadratsumme selbst.", short: `Richtig: ${ans}.` },
      { term: `${s.dnum}/(${s.m}+a)`, message: `Quadrate addieren, dann die Wurzel ziehen: √(${s.m * s.m} + a²) ist nicht ${s.m} + a.`, next: "|n| = √(n₁² + n₂² + n₃²).", why: "Die Wurzel aus einer Summe ist nicht die Summe der Wurzeln.", short: `Richtig: ${ans}.` },
      { term: `1/√(${s.m * s.m}+a^2)`, message: "Im Zähler fehlt das Skalarprodukt OP · n.", next: "Zähler: Betrag von OP · n.", why: "Der Zähler ist der Betrag des Skalarprodukts von Verbindungsvektor und n.", short: `Richtig: ${ans}.` },
    ];
    const intro = [parIntro(s), { t: "text", parts: ["Für jedes a sind die Geraden g und h windschief. Stelle den Abstand d(a) auf."] } as Content];
    const f1 = tgap(ans, ["a"], mis, { roots: true, fraction: true, powers: true });
    const s1 = withRetry(step("Gib den Abstand d(a) der Geraden g und h als Term in a an.", [mx().t("d\\left(a\\right)=").gap(f1).done("left")], "Aus den 2 Richtungsvektoren von g und h entsteht n; der Verbindungsvektor kommt von h zu P. Wie bildest du daraus d(a)?", `d(a) = ${ans}`, [
      W("Normalenvektor", "n = u × v mit den Richtungsvektoren von g und h.", `\\vec{n}=${cvec(s.u)}\\times${texVec(eK)}=${nTex}`),
      W("Zähler", "Punkt von h: der Ursprung. Pfeil zum Stützpunkt von g mal n.", `\\overrightarrow{OP}\\cdot\\vec{n}=${texVec(s.P)}\\cdot${nTex}=${tn(dotForm[1])}`),
      W("Abstand", "Betrag durch |n|.", `d\\left(a\\right)=\\frac{\\left|${tn(dotForm[1])}\\right|}{\\sqrt{${tn(s.m * s.m)}+a^{2}}}=\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m)}+a^{2}}}`),
    ]), `Das Vektorprodukt der Richtungsvektoren ergibt n = (${nF.map(formTex).join(" | ")}). Danach bildest du den Zähler |OP · n| und den Nenner |n|.`);
    const s2 = numStep({
      instr: "Für welchen Wert von a ist d(a) am größten? Gib diesen größten Abstand an.", lead: "d_{\\max}=", unit: "LE", answer: s.p, width: 4,
      mistakes: [fe(s.dnum, "Das ist nur der Zähler. Setze a = 0 auch im Nenner ein: √(m²) = m.", "Teile durch den Nenner für a = 0.", 0,
        "Der Zähler ist konstant; für a = 0 wird der Nenner √(m²) = m und der Bruch am größten.", `Richtig: d_max = ${dTxt(s.p)} LE.`, "Division durch |n|", "d(a) = |Pfeil·n| : √(m² + a²).")].filter((m) => m.value !== s.p),
      hint: `Der Zähler ${s.dnum} bleibt gleich. Was macht a² im Nenner, wenn a wächst?`,
      expl: `${dTxt(s.p)} LE`,
      worked: [W("Größter Abstand", "Der Nenner ist für a = 0 am kleinsten.", `d\\left(0\\right)=\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m)}}}=${tn(s.p)}\\text{ LE}`)],
    });
    const right = pick(rng, REASONS.right);
    const wr = shuffle(rng, REASONS.wrong).slice(0, 2);
    const ch = {
      t: "choice" as const,
      ...(() => {
        const all = shuffle(rng, [{ text: right, ok: true, m: "" }, ...wr.map((w) => ({ text: w.t, ok: false, m: w.m }))]);
        return { options: all.map((x) => x.text), answer: [all.findIndex((x) => x.ok)], mistakes: all.map((x, i) => (x.ok ? null : { option: i, message: x.m, why: "Der Zähler ist fest; nur der Nenner hängt von a ab.", next: "Wo steht a in der Formel für d(a)?", row: 0, short: `Richtig: ${right}` })).filter((x): x is NonNullable<typeof x> => !!x) };
      })(),
    };
    const s3 = step("Warum ist d(a) für a = 0 am größten?", [ch as Content], "Betrachte die 2 Teile von d(a) einzeln: Welcher hängt von a ab?", right, [W("Begründung", "Der Zähler ist von a unabhängig; der Nenner wächst mit |a|.", `d\\left(a\\right)=\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m)}+a^{2}}}\\le\\frac{${tn(s.dnum)}}{\\sqrt{${tn(s.m * s.m)}}}=${tn(s.p)}`)]);
    return { intro, steps: [s1, s2, s3], context: `wgpar3-${s.k}` };
  });
}
reg("abstand-wg-parameter", parL1, parL2, parL3);

// ===========================================================================
// Raumbilder

const CORNER = ["A", "B", "C", "D", "E", "F", "G", "H"];
/** Ecken des Quaders mit Kantenlängen a, b, c: A(0|0|0) B(a|0|0) C(a|b|0) D(0|b|0) E(0|0|c) F(a|0|c) G(a|b|c) H(0|b|c) */
const boxCorners = (a: number, b: number, c: number): V3[] => [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, c], [a, 0, c], [a, b, c], [0, b, c]];
const label = (names: string[], pts: V3[]) => pts.map((p, i) => ({ at: p, label: names[i] }));
function boxFig(a: number, b: number, c: number, g: [number, number], h: [number, number]): Coord3Content | null {
  const P = boxCorners(a, b, c);
  const fig = space({
    axes: { pos: [a + 1, b + 1, c + 1] },
    segments: mergeSegs(box3([0, 0, 0], [a, b, c], { color: "muted" }), [{ from: P[g[0]], to: P[g[1]], color: "coral" }, { from: P[h[0]], to: P[h[1]], color: "accent" }]),
    points: label(CORNER, P),
  });
  return cleanFig(fig);
}

// ===========================================================================
// 2. abstand-wg-koerper

const EDGES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const FDIAG: [number, number][] = [[0, 2], [1, 3], [4, 6], [5, 7], [0, 5], [1, 4], [3, 6], [2, 7], [0, 7], [3, 4], [1, 6], [2, 5]];
interface KP { g: [number, number]; h: [number, number]; a: number; b: number }
const SPACE_D: [number, number][] = [[0, 6], [1, 7], [2, 4], [3, 5]];
const CUBE_CACHE = new Map<number, KP[]>();
/** windschiefe Geraden durch Würfelecken (Flächen-/Raumdiagonale, Kante) mit Abstand a√b (d² ganzzahlig, b > 1) */
function cubePairsFor(e: number): KP[] {
  const hit = CUBE_CACHE.get(e);
  if (hit) return hit;
  const P = boxCorners(e, e, e);
  const out: KP[] = [];
  for (const g of [...FDIAG, ...SPACE_D]) for (const h of [...EDGES, ...FDIAG, ...SPACE_D]) {
    if (g[0] === h[0] && g[1] === h[1]) continue;
    const ug = subV(P[g[1]], P[g[0]]), uh = subV(P[h[1]], P[h[0]]);
    if (crossV(ug, uh).every((x) => x === 0)) continue;
    const sk = distSkew(P[g[0]], ug, P[h[0]], uh);
    if (sk.z === 0 || Number(sk.d2.d) !== 1) continue;
    const sf = sqrtForm(Number(sk.d2.n));
    if (sf.c !== 1 || sf.b === 1) continue;
    out.push({ g, h, a: sf.a, b: sf.b });
  }
  CUBE_CACHE.set(e, out);
  return out;
}
const vecOf = (P: V3[], e: [number, number]): V3 => subV(P[e[1]], P[e[0]]) as V3;
const nm = (e: [number, number]): string => `${CORNER[e[0]]}${CORNER[e[1]]}`;
const ov = (e: [number, number]): string => `\\overrightarrow{${nm(e)}}`;
const orthoField = (lead: string, n: V3, to: [V3, V3], tip?: Wrong[]) => mx().t(lead).col(n, { rule: { is: "orthogonal", to }, name: "Normalenvektor", ...(tip ? { wrongs: tip } : {}) }).done("left");

function koerperL1(rng: Rng) {
  return once(() => {
    const e = pick(rng, [2, 4, 6, 6, 8]);
    const cp = cubePairsFor(e);
    if (!cp.length) return null;
    const radicands = [...new Set(cp.map((x) => x.b))];
    const rb = pick(rng, radicands);
    const kp = pick(rng, cp.filter((x) => x.b === rb));
    const fig = boxFig(e, e, e, kp.g, kp.h);
    if (!fig) return null;
    const P = boxCorners(e, e, e);
    const u1 = vecOf(P, kp.g), u2 = vecOf(P, kp.h);
    const n0 = crossV(u1, u2);
    const ng = primN(n0);
    const sk = distSkew(P[kp.g[0]], u1, P[kp.h[0]], u2);
    ensure(Math.abs(Number(sk.d2.n) / Number(sk.d2.d) - kp.a * kp.a * kp.b) < 1e-9, "wg-koerper L1 d²");
    const A0 = P[kp.g[0]], Q0 = P[kp.h[0]];
    const conn = subV(Q0, A0);
    const nmuster = ng;
    const zahl = dotV(conn, nmuster);
    const d = Math.abs(zahl) / Math.sqrt(n2V(nmuster));
    void d;
    const intro = [{ t: "text", parts: [`Ein Würfel ABCDEFGH hat die Kantenlänge ${e} LE. A liegt im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse und E auf der x₃-Achse. Die Gerade g geht durch ${CORNER[kp.g[0]]} und ${CORNER[kp.g[1]]}, die Gerade h durch ${CORNER[kp.h[0]]} und ${CORNER[kp.h[1]]}. Die Geraden g und h sind windschief.`] } as Content, fig];
    const s1 = step(`Gib den Richtungsvektor ${nm(kp.g)} von g an.`, [mx().t(`${ov(kp.g)}=`).col(u1, { wrongs: [{ v: [-u1[0], -u1[1], -u1[2]], message: `Das ist der Vektor ${CORNER[kp.g[1]]}${CORNER[kp.g[0]]}, in Gegenrichtung. Spitze minus Fuß.`, next: "Spitze minus Fuß.", why: "Der Richtungsvektor zeigt von der ersten zur zweiten Ecke: Spitze minus Fuß.", short: `Richtig: ${CORNER[kp.g[0]]}${CORNER[kp.g[1]]} = (${u1.map(fm).join(" | ")})ᵀ.`, tag: "Gegenrichtung" }] }).done("left")], "Lies die Koordinaten der beiden Ecken ab und bilde Spitze minus Fuß.", `(${u1.map(fm).join(" | ")})ᵀ`, [W("Richtungsvektor", "Spitze minus Fuß.", `${ov(kp.g)}=${texVec(P[kp.g[1]])}-${texVec(P[kp.g[0]])}=${texVec(u1)}`)]);
    const s2 = step(`Gib den Richtungsvektor ${nm(kp.h)} von h an.`, [mx().t(`${ov(kp.h)}=`).col(u2, { wrongs: [{ v: [-u2[0], -u2[1], -u2[2]], message: `Das ist der Vektor ${CORNER[kp.h[1]]}${CORNER[kp.h[0]]}, in Gegenrichtung. Spitze minus Fuß.`, next: "Spitze minus Fuß.", why: "Der Richtungsvektor zeigt von der ersten zur zweiten Ecke: Spitze minus Fuß.", short: `Richtig: ${CORNER[kp.h[0]]}${CORNER[kp.h[1]]} = (${u2.map(fm).join(" | ")})ᵀ.`, tag: "Gegenrichtung" }] }).done("left")], "Lies die Koordinaten der beiden Ecken ab und bilde Spitze minus Fuß.", `(${u2.map(fm).join(" | ")})ᵀ`, [W("Richtungsvektor", "Spitze minus Fuß.", `${ov(kp.h)}=${texVec(P[kp.h[1]])}-${texVec(P[kp.h[0]])}=${texVec(u2)}`)]);
    const s3 = withRetry(step("Bestimme einen Vektor n, der auf beiden Richtungsvektoren senkrecht steht.", [orthoField("\\vec{n}=", nmuster, [u1, u2])], "n steht senkrecht auf beiden Vektoren: Vektorprodukt oder zwei Gleichungen u·n = 0 und v·n = 0 (jeder Vielfache zählt).", `n = (${nmuster.map(fm).join(" | ")})ᵀ`, [W("Vektorprodukt", "Komponente für Komponente, dann gekürzt.", `\\vec{n}=${texVec(u1)}\\times${texVec(u2)}=${texVec(n0)}\\ \\Rightarrow\\ \\vec{n}=${texVec(nmuster)}`)]), crossHint(u1, u2, n0[0]));
    const form = { kind: "root" as const, a: kp.a, b: kp.b };
    const s4 = withRetry(step("Berechne den Abstand der Geraden g und h (exakt, mit Wurzel).", [formField("d\\left(g;h\\right)=", form, { unit: "LE" })], `d = Betrag von (Pfeil von ${CORNER[kp.g[0]]} nach ${CORNER[kp.h[0]]}) · n durch |n| für die 2 Geraden. Der Abstand ist kleiner als die Kantenlänge.`, `${kp.a === 1 ? "" : kp.a}√${kp.b} LE`, [
      W("Verbindungsvektor", `Von einem Punkt von g zu einem Punkt von h: ${CORNER[kp.g[0]]}${CORNER[kp.h[0]]}.`, `\\overrightarrow{${CORNER[kp.g[0]]}${CORNER[kp.h[0]]}}=${texVec(conn)}\\text{ LE}`),
      W("Abstand", "Betrag des Skalarprodukts durch |n|.", `d=\\frac{\\left|\\overrightarrow{${CORNER[kp.g[0]]}${CORNER[kp.h[0]]}}\\cdot\\vec{n}\\right|}{\\left|\\vec{n}\\right|}=\\frac{${tn(Math.abs(zahl))}}{\\sqrt{${tn(n2V(nmuster))}}}=${texSurd(kp.a, kp.b)}\\text{ LE}`),
    ]), `Das Skalarprodukt ist ${Math.abs(zahl)}. Teile durch |n| = √${n2V(nmuster)}.`);
    const ci = [0, 1, 2].find((i) => u1[i] !== 0) ?? 0;
    const cName = ["Erste", "Zweite", "Dritte"][ci];
    return { intro, steps: [withRetry(mergeSteps(`Gib die Richtungsvektoren ${nm(kp.g)} von g und ${nm(kp.h)} von h an.`, [s1, s2], { line: true, hint: `Spitze minus Fuß: Rechne ${nm(kp.g)} = ${CORNER[kp.g[1]]} − ${CORNER[kp.g[0]]} und ${nm(kp.h)} = ${CORNER[kp.h[1]]} − ${CORNER[kp.h[0]]} mit den abgelesenen Koordinaten.`, expl: `${nm(kp.g)} = (${u1.map(fm).join(" | ")})ᵀ, ${nm(kp.h)} = (${u2.map(fm).join(" | ")})ᵀ` }), `${cName} Koordinate von ${nm(kp.g)}: ${fm(P[kp.g[1]][ci])} − ${fm(P[kp.g[0]][ci])} = ${fm(u1[ci])}. Rechne die übrigen Koordinaten beider Vektoren genauso.`), s3, s4], context: `wgk1-${e}-${nm(kp.g)}-${nm(kp.h)}` };
  });
}

/** Kanten des Quaders, die weder A noch G berühren, mit der Richtungsachse */
const SKEW_EDGES: { e: [number, number]; axis: number }[] = [
  { e: [3, 2], axis: 0 }, { e: [4, 5], axis: 0 }, { e: [1, 2], axis: 1 }, { e: [4, 7], axis: 1 }, { e: [1, 5], axis: 2 }, { e: [3, 7], axis: 2 },
];
function koerperL2(rng: Rng) {
  return once(() => {
    const se = pick(rng, SKEW_EDGES);
    const [p0, q0] = pick(rng, [[3, 4], [6, 8], [9, 12]] as [number, number][]);
    const [p, q] = coin(rng) ? [p0, q0] : [q0, p0];
    const len = randInt(rng, 2, 8);
    const dims: [number, number, number] = [0, 0, 0];
    dims[se.axis] = len;
    const others = [0, 1, 2].filter((x) => x !== se.axis);
    dims[others[0]] = p; dims[others[1]] = q;
    const [a, b, c] = dims;
    const g: [number, number] = [0, 6];
    const fig = boxFig(a, b, c, g, se.e);
    if (!fig) return null;
    const P = boxCorners(a, b, c);
    const u1 = vecOf(P, g), u2 = vecOf(P, se.e);
    const sk = distSkew(P[0], u1, P[se.e[0]], u2);
    const dexact = Math.sqrt(Number(sk.d2.n) / Number(sk.d2.d));
    ensure(Math.abs(dexact - (p * q) / Math.sqrt(p * p + q * q)) < 1e-9, "wg-koerper L2");
    const n0 = crossV(u1, u2);
    const nm2 = primN(n0);
    const conn = subV(P[se.e[0]], P[0]);
    const zahl = Math.abs(dotV(conn, nm2));
    const dv = dexact;
    const intro = [{ t: "text", parts: [`Ein Quader ABCDEFGH hat die Kantenlängen ${a} LE (AB), ${b} LE (AD) und ${c} LE (AE). A liegt im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse und E auf der x₃-Achse. Die Gerade g geht durch A und G (Raumdiagonale), die Gerade h durch ${CORNER[se.e[0]]} und ${CORNER[se.e[1]]}.`] } as Content, fig];
    const s1 = step("Gib den Richtungsvektor AG der Raumdiagonale an.", [mx().t("\\overrightarrow{AG}=").col(u1).done("left")], "G ist die Ecke, die dem Ursprung gegenüberliegt: Ihre Koordinaten sind die drei Kantenlängen.", `(${u1.map(fm).join(" | ")})ᵀ`, [W("Richtungsvektor", "Spitze minus Fuß.", `\\overrightarrow{AG}=${texVec(P[6])}-${texVec(P[0])}=${texVec(u1)}`)]);
    const s2 = step(`Gib den Richtungsvektor ${nm(se.e)} der Kante an.`, [mx().t(`${ov(se.e)}=`).col(u2, { wrongs: [{ v: [-u2[0], -u2[1], -u2[2]], message: `Das ist der Vektor ${CORNER[se.e[1]]}${CORNER[se.e[0]]}, in Gegenrichtung. Spitze minus Fuß.`, next: "Spitze minus Fuß.", why: "Der Richtungsvektor zeigt von der ersten zur zweiten Ecke: Spitze minus Fuß.", short: `Richtig: ${CORNER[se.e[0]]}${CORNER[se.e[1]]} = (${u2.map(fm).join(" | ")})ᵀ.`, tag: "Gegenrichtung" }] }).done("left")], "Lies die Koordinaten der beiden Ecken ab und bilde Spitze minus Fuß.", `(${u2.map(fm).join(" | ")})ᵀ`, [W("Richtungsvektor", "Spitze minus Fuß.", `${ov(se.e)}=${texVec(P[se.e[1]])}-${texVec(P[se.e[0]])}=${texVec(u2)}`)]);
    const s3 = withRetry(step("Bestimme einen Vektor n, der auf beiden Richtungsvektoren senkrecht steht.", [orthoField("\\vec{n}=", nm2, [u1, u2])], "n steht senkrecht auf den 2 Vektoren: Vektorprodukt oder 2 Gleichungen (jedes Vielfache zählt).", `n = (${nm2.map(fm).join(" | ")})ᵀ`, [W("Vektorprodukt", "Komponente für Komponente.", `\\vec{n}=${texVec(u1)}\\times${texVec(u2)}=${texVec(n0)}`)]), crossHint(u1, u2, n0[0]));
    const s4 = withRetry(numStep({
      instr: "Berechne den Abstand der Geraden g und h.", lead: "d\\left(g;h\\right)=", unit: "LE", answer: dv, width: 4,
      mistakes: [fe(Math.max(...[a, b, c]), "Das ist eine Kantenlänge. Der Abstand der Geraden ist kleiner: Rechne mit dem Normalenvektor.", "d = |Pfeil · n| : |n|.", 0,
        "Die Kantenlänge ist nicht der Abstand windschiefer Geraden.", `Richtig: d = ${fm(cl(dv, 6))} LE.`, "Kantenlänge", "d = |Pfeil·n| : |n|."), fe(zahl, "Das ist nur der Zähler (Betrag des Skalarprodukts). Teile noch durch |n|.", "Teile durch den Betrag von n.", 0,
        "Der Zähler muss noch durch |n| geteilt werden.", `Richtig: d = ${fm(cl(dv, 6))} LE.`, "Division durch |n|", "d = |Pfeil·n| : |n|.")].filter((m) => Math.abs(m.value - dv) > 1e-9),
      hint: `Wähle je 1 Punkt auf den 2 Geraden (A und ${CORNER[se.e[0]]}); d = Betrag von (Pfeil zwischen ihnen) · n durch |n|.`,
      expl: `${fm(cl(dv, 6))} LE`,
      worked: [
        W("Verbindungsvektor", `Von A nach ${CORNER[se.e[0]]}.`, `\\overrightarrow{A${CORNER[se.e[0]]}}=${texVec(conn)}\\text{ LE}`),
        W("Abstand", "Betrag des Skalarprodukts durch |n|.", `d=\\frac{\\left|\\overrightarrow{A${CORNER[se.e[0]]}}\\cdot\\vec{n}\\right|}{\\left|\\vec{n}\\right|}=\\frac{${tn(zahl)}}{\\sqrt{${tn(n2V(nm2))}}}=${tn(cl(dv, 6))}\\text{ LE}`),
      ],
    }), `Das Skalarprodukt ist ${zahl}. Teile durch |n| = √${n2V(nm2)}.`);
    const ci = [0, 1, 2].find((i) => u1[i] !== 0) ?? 0;
    const cName = ["Erste", "Zweite", "Dritte"][ci];
    return { intro, steps: [withRetry(mergeSteps(`Gib die Richtungsvektoren AG der Raumdiagonale und ${nm(se.e)} der Kante an.`, [s1, s2], { line: true, hint: "Spitze minus Fuß: Der Richtungsvektor zeigt von der ersten zur zweiten Ecke. G liegt dem Ursprung gegenüber, seine Koordinaten sind die 3 Kantenlängen.", expl: `AG = (${u1.map(fm).join(" | ")})ᵀ, ${nm(se.e)} = (${u2.map(fm).join(" | ")})ᵀ` }), `${cName} Koordinate von ${nm(g)}: ${fm(P[g[1]][ci])} − ${fm(P[g[0]][ci])} = ${fm(u1[ci])}. Rechne die übrigen Koordinaten beider Vektoren genauso.`), s3, s4], context: `wgk2-${se.axis}-${p}-${q}` };
  });
}

/** Pyramide mit Rechteck 2a × 2b und Spitze S(a|b|h): A(0|0|0) B(2a|0|0) C(2a|2b|0) D(0|2b|0) S */
const PYR = ["A", "B", "C", "D", "S"];
const pyrPts = (a: number, b: number, h: number): V3[] => [[0, 0, 0], [2 * a, 0, 0], [2 * a, 2 * b, 0], [0, 2 * b, 0], [a, b, h]];
function pyrFig(a: number, b: number, h: number, hl: { g?: [number, number]; h?: [number, number]; labelAll?: boolean } = {}): Coord3Content | null {
  const P = pyrPts(a, b, h);
  const abVisible = b > h;
  const seg = (i: number, j: number, dashed: boolean) => ({ from: P[i], to: P[j], dashed, color: "muted" as const });
  const segments: NonNullable<Coord3Content["segments"]> = mergeSegs([
    seg(0, 1, !abVisible), seg(1, 2, false), seg(2, 3, false), seg(3, 0, true),
    seg(0, 4, !abVisible), seg(1, 4, false), seg(2, 4, false), seg(3, 4, false),
  ], [
    ...(hl.g ? [{ from: P[hl.g[0]], to: P[hl.g[1]], color: "coral" as const }] : []),
    ...(hl.h ? [{ from: P[hl.h[0]], to: P[hl.h[1]], color: "accent" as const }] : []),
  ]);
  const fig = space({ axes: { pos: [2 * a + 1, 2 * b + 1, h + 1] }, segments, points: label(PYR, P) });
  return cleanFig(fig);
}
function koerperL3(rng: Rng) {
  return once(() => {
    const [b0, h] = pick(rng, [[3, 4], [4, 3], [6, 8], [8, 6], [9, 12], [12, 9]] as [number, number][]);
    const a = randInt(rng, 2, 5);
    // Grundkante BC (x₂-Richtung) mit Seitenkante AS oder DS: Abstand 2ah/√(a²+h²) – Pythagoras-Paar (a, h); Grundkante AB mit CS/DS: (b, h)
    const baseEdge = pick(rng, ["AB", "BC"] as const);
    const [pa, pb] = baseEdge === "AB" ? [a, b0] : [b0, a];
    const base: [number, number] = baseEdge === "AB" ? [0, 1] : [1, 2];
    const lat: [number, number] = baseEdge === "AB" ? pick(rng, [[2, 4], [3, 4]] as [number, number][]) : pick(rng, [[0, 4], [3, 4]] as [number, number][]);
    const fig = pyrFig(pa, pb, h, { g: base, h: lat });
    if (!fig) return null;
    const P = pyrPts(pa, pb, h);
    const u1 = vecOf(P, base), u2 = vecOf(P, lat);
    const pair = baseEdge === "AB" ? pb : pa;
    const dv = (2 * pair * h) / Math.sqrt(pair * pair + h * h);
    const sk = distSkew(P[base[0]], u1, P[lat[0]], u2);
    ensure(Math.abs(Math.sqrt(Number(sk.d2.n) / Number(sk.d2.d)) - dv) < 1e-9, "wg-koerper L3");
    const n0 = crossV(u1, u2);
    const nmus = primN(n0);
    const conn = subV(P[lat[0]], P[base[0]]);
    const zahl = Math.abs(dotV(conn, nmus));
    const [x1, x2] = [PYR[base[0]] + PYR[base[1]], PYR[lat[0]] + PYR[lat[1]]];
    const intro = [{ t: "text", parts: [`Eine gerade Pyramide hat die rechteckige Grundfläche ABCD (A im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse; AB = ${2 * pa} LE, AD = ${2 * pb} LE) und die Spitze S in der Höhe ${h} LE über der Mitte der Grundfläche. Die Gerade g geht durch ${PYR[base[0]]} und ${PYR[base[1]]}, die Gerade h durch ${PYR[lat[0]]} und ${PYR[lat[1]]}. Die Geraden sind windschief.`] } as Content, fig];
    const s1 = step(`Gib den Richtungsvektor ${x2} von h an.`, [mx().t(`\\overrightarrow{${x2}}=`).col(u2, { wrongs: [{ v: [-u2[0], -u2[1], -u2[2]], message: `Das ist der Vektor ${x2.split("").reverse().join("")}, in Gegenrichtung. Spitze minus Fuß.`, next: "Spitze minus Fuß.", why: "Der Richtungsvektor zeigt von der ersten zur zweiten Ecke: Spitze minus Fuß.", short: `Richtig: ${x2} = (${u2.map(fm).join(" | ")})ᵀ.`, tag: "Gegenrichtung" }] }).done("left")], "Lies die 3 Koordinaten ab (die Spitze liegt über der Mitte der Grundfläche) und bilde Spitze minus Fuß.", `(${u2.map(fm).join(" | ")})ᵀ`, [W("Richtungsvektor", "Spitze minus Fuß.", `\\overrightarrow{${x2}}=${texVec(P[lat[1]])}-${texVec(P[lat[0]])}=${texVec(u2)}`)]);
    const s2 = step("Bestimme einen Vektor n, der auf den Richtungsvektoren von g und h senkrecht steht.", [givenLines([`\\overrightarrow{${x1}}=${texVec(u1)}`]), orthoField("\\vec{n}=", nmus, [u1, u2])], "n steht senkrecht auf den 2 Richtungsvektoren: Vektorprodukt oder 2 Gleichungen (jedes Vielfache zählt).", `n = (${nmus.map(fm).join(" | ")})ᵀ`, [W("Vektorprodukt", "Komponente für Komponente, dann gekürzt.", `\\vec{n}=${texVec(u1)}\\times${texVec(u2)}=${texVec(n0)}\\ \\Rightarrow\\ \\vec{n}=${texVec(nmus)}`)]);
    const s3 = withRetry(numStep({
      instr: "Berechne den Abstand der Geraden g und h.", lead: "d\\left(g;h\\right)=", unit: "LE", answer: dv, width: 4,
      mistakes: [fe(zahl, "Das ist nur der Zähler (Betrag des Skalarprodukts). Teile noch durch |n|.", "Teile durch den Betrag von n.", 0,
        "Der Zähler muss noch durch |n| geteilt werden.", `Richtig: d = ${fm(cl(dv, 6))} LE.`, "Division durch |n|", "d = |Pfeil·n| : |n|."), fe(Math.max(2 * pa, 2 * pb), "Das ist eine Kantenlänge der Grundfläche. Der Abstand der Geraden ist kleiner: Rechne mit dem Normalenvektor.", "d = |Pfeil · n| : |n|.", 0,
        "Die Grundkantenlänge ist nicht der Abstand windschiefer Geraden.", `Richtig: d = ${fm(cl(dv, 6))} LE.`, "Kantenlänge", "d = |Pfeil·n| : |n|.")].filter((m) => Math.abs(m.value - dv) > 1e-9),
      hint: `Wähle je 1 Punkt auf den 2 Geraden (${PYR[base[0]]} und ${PYR[lat[0]]}); d = Betrag von (Pfeil zwischen ihnen) · n durch |n|.`,
      expl: `${fm(cl(dv, 6))} LE`,
      worked: [
        W("Verbindungsvektor", `Von ${PYR[base[0]]} nach ${PYR[lat[0]]}.`, `\\overrightarrow{${PYR[base[0]]}${PYR[lat[0]]}}=${texVec(conn)}\\text{ LE}`),
        W("Abstand", "Betrag des Skalarprodukts durch |n|.", `d=\\frac{\\left|\\overrightarrow{${PYR[base[0]]}${PYR[lat[0]]}}\\cdot\\vec{n}\\right|}{\\left|\\vec{n}\\right|}=\\frac{${tn(zahl)}}{\\sqrt{${tn(n2V(nmus))}}}=${tn(cl(dv, 6))}\\text{ LE}`),
      ],
    }), `Das Skalarprodukt ist ${zahl}. Teile durch |n| = √${n2V(nmus)}.`);
    return { intro, steps: [s1, s2, s3], context: `wgk3-${baseEdge}-${pa}-${pb}-${h}` };
  });
}
reg("abstand-wg-koerper", koerperL1, koerperL2, koerperL3);

// ===========================================================================
// 3. schnittw-koerper

const KCTX = [
  { n: "Pyramide", art: "Eine gerade Pyramide", m: false },
  { n: "Zeltdach", art: "Ein Zeltdach hat die Form einer geraden Pyramide:", m: true },
  { n: "Turmdach", art: "Ein Turmdach hat die Form einer geraden Pyramide:", m: true },
];

/** Pyramide als Aufgabentext; Maße in m beim Dach */
function pyrIntro(c: (typeof KCTX)[number], a: number, b: number, h: number): string {
  if (!c.m) return `${c.art} hat die rechteckige Grundfläche ABCD (A im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse; AB = ${2 * a} LE, AD = ${2 * b} LE) und die Spitze S in der Höhe ${h} LE über der Mitte der Grundfläche.`;
  return `${c.art} Die Grundfläche ABCD (A im Ursprung, B auf der x₁-Achse, D auf der x₂-Achse; Koordinaten in m) ist ${2 * a} m lang (AB) und ${2 * b} m breit (AD); die Spitze S liegt ${h} m über der Mitte der Grundfläche.`;
}
const uM = (m: boolean) => (m ? "\\,\\text{m}" : "");
const vTex = (m: boolean, v: readonly number[]) => `${texVec(v)}${uM(m)}`;

function kLv1(rng: Rng) {
  return once(() => {
    const c = pick(rng, KCTX);
    if (coin(rng)) {
      // Seitenfläche ABS (Normalenvektor (0|−h|b)) bzw. BCS ((h|0|a)) gegen die Grundfläche
      const [bb, h] = pick(rng, [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]] as [number, number][]);
      const a = randInt(rng, 2, 6);
      const faceAB = coin(rng);
      const [pa, pb] = faceAB ? [a, bb] : [bb, a];
      const fig = pyrFig(pa, pb, h);
      if (!fig) return null;
      const P = pyrPts(pa, pb, h);
      const e1 = faceAB ? vecOf(P, [0, 1]) : vecOf(P, [1, 2]);
      const e2 = faceAB ? vecOf(P, [0, 4]) : vecOf(P, [1, 4]);
      const nrm0 = crossV(e1, e2);
      const nmus = primN(nrm0);
      const lenN = Math.sqrt(n2V(nmus));
      const cosv = Math.abs(nmus[2]) / lenN;
      if (!Number.isInteger(lenN)) return null;
      const [pp, qq] = reduceFrac(Math.abs(nmus[2]), lenN);
      const alpha = asDeg(Math.acos(cosv));
      if (!angSafe(alpha, 10, 80)) return null;
      const face = faceAB ? ["A", "B", "S"] : ["B", "C", "S"];
      const faceName = face.join("");
      const intro = [{ t: "text", parts: [pyrIntro(c, pa, pb, h)] } as Content, fig];
      const s1 = withRetry(step(`Bestimme einen Normalenvektor der Seitenfläche ${faceName}.`, [orthoField("\\vec{n}=", nmus, [e1, e2])], `Die Fläche ${faceName} wird von 2 Kanten aufgespannt (${face[0]}${face[1]} und ${face[0]}S): n steht senkrecht auf beiden.`, `n = (${nmus.map(fm).join(" | ")})ᵀ`, [W("Vektorprodukt", "Komponente für Komponente, dann gekürzt.", alignedRows([`\\vec{n}=\\overrightarrow{${face[0]}${face[1]}}\\times\\overrightarrow{${face[0]}S}=${vTex(c.m, e1)}\\times${vTex(c.m, e2)}`, `\\quad=${texVec(nrm0)}${c.m ? "\\,\\text{m}^{2}" : ""}\\ \\Rightarrow\\ \\vec{n}=${texVec(nmus)}`]))]), crossHint(e1, e2, nrm0[0]));
      const s2 = step("Berechne cos(α) für den Schnittwinkel der Seitenfläche mit der Grundfläche (Normalenvektor der Grundfläche: (0 | 0 | 1)) als vollständig gekürzten Bruch.", [fracField("\\cos(\\alpha)=", pp, qq)], `n = (${nmus.map(fm).join(" | ")}) der Fläche ${faceName} und n_G = (0 | 0 | 1): Welche Komponente von n steht im Zähler?`, `${pp}/${qq}`, [W("Kosinus", "Normalenvektor der Grundfläche (0 | 0 | 1); |n_G| = 1.", `\\cos(\\alpha)=\\frac{\\left|\\vec{n}\\cdot\\vec{n}_{G}\\right|}{\\left|\\vec{n}\\right|\\cdot\\left|\\vec{n}_{G}\\right|}=\\frac{${tn(Math.abs(nmus[2]))}}{${tn(lenN)}\\cdot 1}=${fracTex(Math.abs(nmus[2]), lenN)}`)]);
      const s3 = withRetry(angStep({
        instr: "Berechne den Schnittwinkel. Runde auf Zehntel.", exact: alpha,
        mistakes: angMistakes(alpha, { ratio: cosv, ratioName: "cos(α)", compl: true }),
        hint: "cos(α) steht als Bruch fest. Welche der 2 Tasten cos⁻¹ oder sin⁻¹ liefert α?",
        worked: [W("Winkel", "Umkehrfunktion cos⁻¹ am Taschenrechner (Gradmaß).", `\\alpha=\\cos^{-1}\\left(${fracTex(Math.abs(nmus[2]), lenN)}\\right)\\approx ${angTex(d1(alpha))}`)],
      }), quotientHint("cos", Math.abs(nmus[2]), n2V(nmus), 1));
      return { intro, steps: [s1, s2, s3], context: `kl1-face-${c.n}-${pa}-${pb}-${h}` };
    }
    // Kante AS gegen die Grundfläche: sin α = h : |AS| mit ganzzahligem |AS|
    const quads: [number, number, number][] = [[1, 2, 2], [2, 1, 2], [2, 2, 1], [2, 3, 6], [3, 2, 6], [6, 2, 3], [2, 6, 3], [4, 4, 7], [4, 7, 4], [7, 4, 4], [1, 4, 8], [4, 1, 8]];
    const [a, b, h] = pick(rng, quads.filter((q) => Math.max(...q) <= 8));
    const fig = pyrFig(a, b, h, { g: [0, 4] });
    if (!fig) return null;
    const P = pyrPts(a, b, h);
    const u = vecOf(P, [0, 4]);
    const len = Math.sqrt(n2V(u));
    if (!Number.isInteger(len)) return null;
    const alpha = asDeg(Math.asin(h / len));
    if (!angSafe(alpha, 10, 80)) return null;
    const [pp, qq] = reduceFrac(h, len);
    const intro = [{ t: "text", parts: [pyrIntro(c, a, b, h)] } as Content, fig];
    const s1 = step("Gib den Richtungsvektor der Seitenkante AS an.", [mx().t("\\overrightarrow{AS}=").col(u, { wrongs: [{ v: [-u[0], -u[1], -u[2]], message: "Das ist der Vektor SA, in Gegenrichtung. Spitze minus Fuß.", next: "Spitze minus Fuß." }] }).done("left")], "A liegt im Ursprung und S über der Mitte der Grundfläche. Welche 3 Koordinaten hat S?", `(${u.map(fm).join(" | ")})ᵀ`, [W("Richtungsvektor", "Spitze minus Fuß.", `\\overrightarrow{AS}=${vTex(c.m, P[4])}-${vTex(c.m, P[0])}=${vTex(c.m, u)}`)]);
    const s2 = step("Berechne sin(α) für den Schnittwinkel der Kante AS mit der Grundfläche (Normalenvektor der Grundfläche: (0 | 0 | 1)) als vollständig gekürzten Bruch.", [fracField("\\sin(\\alpha)=", pp, qq)], "Bei Gerade und Ebene zählt der Sinus. Was bleibt im Zähler, wenn n = (0 | 0 | 1) ist?", `${pp}/${qq}`, [W("Sinus", "u = AS, n = (0 | 0 | 1), |n| = 1.", `\\sin(\\alpha)=\\frac{\\left|\\vec{u}\\cdot\\vec{n}\\right|}{\\left|\\vec{u}\\right|\\cdot\\left|\\vec{n}\\right|}=\\frac{${tn(h)}${uM(c.m)}}{${tn(len)}${uM(c.m)}}=${fracTex(h, len)}`)]);
    const s3 = withRetry(angStep({
      instr: "Berechne den Schnittwinkel. Runde auf Zehntel.", exact: alpha,
      mistakes: angMistakes(alpha, { ratio: h / len, ratioName: "sin(α)", compl: true }),
      hint: "sin(α) steht als Bruch fest. Welche der 2 Tasten sin⁻¹ und cos⁻¹ macht daraus α?",
      worked: [W("Winkel", "Umkehrfunktion sin⁻¹ am Taschenrechner (Gradmaß).", `\\alpha=\\sin^{-1}\\left(${fracTex(h, len)}\\right)\\approx ${angTex(d1(alpha))}`)],
    }), quotientHint("sin", h, n2V(u), 1));
    return { intro, steps: [s1, s2, s3], context: `kl1-kante-${c.n}-${a}-${b}-${h}` };
  });
}

/** Satteldach: Länge L, Breite 2b, Traufe z, Firsthöhe z + h; swap = Haus liegt längs der x₂-Achse (x₁ und x₂ vertauscht) */
function roofFig(L: number, b: number, z: number, h: number, swap: boolean): Coord3Content | null {
  const sw = (p: V3): V3 => (swap ? [p[1], p[0], p[2]] : p);
  const A = sw([0, 0, z]), B = sw([L, 0, z]), C = sw([L, 2 * b, z]), D = sw([0, 2 * b, z]), E = sw([0, b, z + h]), F = sw([L, b, z + h]);
  const g = (p: V3): V3 => [p[0], p[1], 0];
  const seg = (f: V3, t: V3, dashed = false, color: "muted" | "accent" | "coral" = "muted") => ({ from: f, to: t, dashed, color });
  const fig = space({
    axes: { pos: swap ? [2 * b + 1, L + 1, z + h + 1] : [L + 1, 2 * b + 1, z + h + 1] },
    segments: [
      seg(A, B, !swap, "accent"), seg(B, C, false, "accent"), seg(C, D, false, "accent"), seg(D, A, swap, "accent"),
      seg(A, E, false, "accent"), seg(B, F, false, "accent"), seg(C, F, false, "accent"), seg(D, E, true, "accent"), seg(E, F, false, "accent"),
      seg(g(A), A, true), seg(g(B), B), seg(g(C), C), seg(g(D), D, true),
      seg(g(A), g(B), true), seg(g(B), g(C)), seg(g(C), g(D)), seg(g(D), g(A), true),
    ],
    points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }, { at: D, label: "D" }, { at: E, label: "E" }, { at: F, label: "F" }],
  });
  return cleanFig(fig);
}
function kLv2(rng: Rng) {
  return once(() => {
    const b = pick(rng, [2, 3, 4, 5, 6]), h = pick(rng, [1, 2, 3, 4, 5]);
    const L = pick(rng, [6, 8, 10, 12]), z = pick(rng, [3, 4, 5]);
    const swap = coin(rng);
    const alpha = asDeg(Math.atan(h / b));
    const wall = 90 - alpha;
    if (!angSafe(alpha, 15, 50, 0.1) || !angSafe(wall, 40, 80, 0.1)) return null;
    const fig = roofFig(L, b, z, h, swap);
    if (!fig) return null;
    const sw = (p: V3): V3 => (swap ? [p[1], p[0], p[2]] : p);
    const A = sw([0, 0, z]), B = sw([L, 0, z]), E = sw([0, b, z + h]);
    const ab = subV(B, A), ae = subV(E, A);
    const n0 = crossV(ab, ae);
    const nmus = primN(n0);
    const lenN = Math.sqrt(n2V(nmus));
    const wi = swap ? 0 : 1; // Koordinate der Längswand-Ebene
    const wallNormal: V3 = swap ? [1, 0, 0] : [0, 1, 0];
    const wallTxt = `Ebene x${SUBT[wi].slice(1)} = 0, Normalenvektor (${wallNormal.map(fm).join(" | ")})`;
    const intro = [{ t: "text", parts: [`Ein Haus hat ein Satteldach: Die Traufe liegt ${z} m über dem Boden, die Länge des Hauses ist ${L} m (in ${swap ? "x₂" : "x₁"}-Richtung), die Breite ${2 * b} m, der First liegt ${h} m über der Traufe (Koordinaten in m; A im Ursprung der Grundrissebene, x₃ ist die Höhe über dem Boden). Die Dachfläche ABFE steigt von der Längswand AB (in der ${wallTxt.split(",")[0]}) zum First EF an.`] } as Content, fig];
    const s1 = withRetry(step("Bestimme einen Normalenvektor der Dachfläche ABFE.", [orthoField("\\vec{n}=", nmus, [ab, ae])], "Die Dachfläche wird von 2 Kanten aufgespannt (AB und AE): n steht senkrecht auf beiden.", `n = (${nmus.map(fm).join(" | ")})ᵀ`, [
      W("Vektoren", "Spitze minus Fuß, Einheit m.", alignedRows([`\\overrightarrow{AB}=${vTex(true, ab)}`, `\\overrightarrow{AE}=${vTex(true, ae)}`])),
      W("Vektorprodukt", "Komponente für Komponente, dann gekürzt.", `\\vec{n}=\\overrightarrow{AB}\\times\\overrightarrow{AE}=${texVec(n0)}\\,\\text{m}^{2}\\ \\Rightarrow\\ \\vec{n}=${texVec(nmus)}`),
    ]), crossHint(ab, ae, n0[0]));
    const s2 = angStep({
      instr: "Wie stark ist die Dachfläche gegen die Waagerechte (x₁x₂-Ebene) geneigt? Runde auf Zehntel.", lead: "\\alpha=", exact: alpha,
      mistakes: angMistakes(alpha, { ratio: nmus[2] / lenN, ratioName: "cos(α)", compl: true }),
      hint: "Der Winkel zwischen zwei Ebenen ist der Winkel ihrer Normalenvektoren: n der Dachfläche und (0 | 0 | 1) der x₁x₂-Ebene.",
      worked: [W("Kosinus", "n_G = (0 | 0 | 1); |n_G| = 1.", `\\cos(\\alpha)=\\frac{\\left|\\vec{n}\\cdot\\vec{n}_{G}\\right|}{\\left|\\vec{n}\\right|\\cdot\\left|\\vec{n}_{G}\\right|}=\\frac{${tn(Math.abs(nmus[2]))}}{\\sqrt{${tn(n2V(nmus))}}\\cdot 1}`), W("Winkel", "Umkehrfunktion cos⁻¹ am Taschenrechner (Gradmaß).", `\\alpha=\\cos^{-1}\\left(\\frac{${tn(Math.abs(nmus[2]))}}{\\sqrt{${tn(n2V(nmus))}}}\\right)\\approx ${angTex(d1(alpha))}`)],
    });
    const s3 = angStep({
      instr: `Unter welchem spitzen Winkel schneidet die Dachfläche die Längswand (${wallTxt})? Runde auf Zehntel.`, lead: "\\beta=", exact: wall,
      mistakes: angMistakes(wall, { ratio: Math.abs(nmus[wi]) / lenN, ratioName: "cos(β)", compl: true }),
      hint: "Auch hier sind es 2 Normalenvektoren: n der Dachfläche und der Normalenvektor der Wand.",
      worked: [W("Kosinus", `n_W = (${wallNormal.map(fm).join(" | ")}); |n_W| = 1.`, `\\cos(\\beta)=\\frac{\\left|\\vec{n}\\cdot\\vec{n}_{W}\\right|}{\\left|\\vec{n}\\right|\\cdot\\left|\\vec{n}_{W}\\right|}=\\frac{${tn(Math.abs(nmus[wi]))}}{\\sqrt{${tn(n2V(nmus))}}\\cdot 1}`), W("Winkel", "Umkehrfunktion cos⁻¹ am Taschenrechner (Gradmaß).", `\\beta=\\cos^{-1}\\left(\\frac{${tn(Math.abs(nmus[wi]))}}{\\sqrt{${tn(n2V(nmus))}}}\\right)\\approx ${angTex(d1(wall))}`)],
    });
    const inner = 180 - d1(wall);
    const s4 = numStep({
      instr: "Wie groß ist der Winkel zwischen Dachfläche und Längswand im Innern des Raumes unter dem Dach?", lead: "\\gamma=", unit: "°", answer: inner, width: 5,
      mistakes: [fe(d1(wall), "Das ist der spitze Winkel zwischen den Ebenen. Im Innern des Raumes unter dem Dach ist der Winkel größer als 90°.", "Nimm den Nebenwinkel: 180° minus den spitzen Winkel.", 0,
        "Der Schnittwinkel der Ebenen ist der spitze Winkel; im Innern des Raumes zählt der Nebenwinkel.", `Richtig: ${fm(inner)}°.`, "spitzer statt stumpfer Winkel", "Innenwinkel = 180° − spitzer Schnittwinkel.")],
      hint: "Der Schnittwinkel ist spitz, der Innenwinkel stumpf. Wie ergänzen sich die 2 Winkel zu 180°?", expl: `${fm(inner)}°`,
      worked: [W("Nebenwinkel", "Zwei Ebenen bilden einen spitzen und einen stumpfen Winkel, die sich zu 180° ergänzen.", `\\gamma=180${DEG}-${angTex(d1(wall))}=${angTex(inner)}`)],
    });
    return { intro, steps: [s1, withRetry(mergeSteps(`Wie stark ist die Dachfläche gegen die Waagerechte (x₁x₂-Ebene) geneigt (α), und unter welchem spitzen Winkel schneidet sie die Längswand (${wallTxt}) (β)? Runde auf Zehntel.`, [s2, s3], { line: true, hint: "Beide Winkel sind Winkel zwischen Normalenvektoren: n der Dachfläche und (0 | 0 | 1) oder n der Wand.", expl: `α ≈ ${fm(d1(alpha))}°, β ≈ ${fm(d1(wall))}°` }), `Der Quotient für α ist $${tn(Math.abs(nmus[2]))} : ${denTex(n2V(nmus), 1)}$. Mit cos⁻¹ wird daraus α; für β rechne mit dem Normalenvektor (${wallNormal.map(fm).join(" | ")}) genauso.`), s4], context: `kl2-${swap ? "s" : "n"}-${L}-${b}-${h}-${z}` };
  });
}

function kLv3(rng: Rng) {
  return once(() => {
    const c = pick(rng, KCTX);
    const a = randInt(rng, 2, 6), h = randInt(rng, 2, 6);
    if (a === h) return null;
    const fig = pyrFig(a, a, h);
    if (!fig) return null;
    const P = pyrPts(a, a, h);
    const pairs: { f1: [number, number, number]; f2: [number, number, number] }[] = [
      { f1: [0, 1, 4], f2: [1, 2, 4] }, { f1: [1, 2, 4], f2: [2, 3, 4] }, { f1: [2, 3, 4], f2: [3, 0, 4] }, { f1: [3, 0, 4], f2: [0, 1, 4] },
    ];
    const pr = pick(rng, pairs);
    const nfun = (f: [number, number, number]) => {
      const e1 = subV(P[f[1]], P[f[0]]), e2 = subV(P[f[2]], P[f[0]]);
      const n0 = crossV(e1, e2);
      return { e1, e2, n: primN(n0) };
    };
    const f1 = nfun(pr.f1), f2 = nfun(pr.f2);
    const nm = (f: [number, number, number]) => f.map((i) => PYR[i]).join("");
    const dot = dotV(f1.n, f2.n);
    const cosv = Math.abs(dot) / Math.sqrt(n2V(f1.n) * n2V(f2.n));
    const alpha = asDeg(Math.acos(cosv));
    if (!angSafe(alpha, 30, 80, 0.1)) return null;
    const lens = Math.sqrt(n2V(f1.n) * n2V(f2.n));
    if (!Number.isInteger(lens)) return null;
    const [pp, qq] = reduceFrac(Math.abs(dot), lens);
    const inner = 180 - d1(alpha);
    const intro = [{ t: "text", parts: [`${pyrIntro(c, a, a, h)} Die Seitenflächen ${nm(pr.f1)} und ${nm(pr.f2)} treffen sich an der Seitenkante ${PYR[pr.f1[1]]}S.`] } as Content, fig];
    const orth = (f: typeof f1, nmz: string, lead: string) => step(`Bestimme einen Normalenvektor der Seitenfläche ${nmz}.`, [orthoField(lead, f.n, [f.e1, f.e2])], `Die Fläche ${nmz} wird von 2 Kanten aufgespannt. Was gilt für n und jede der beiden Kanten?`, `n = (${f.n.map(fm).join(" | ")})ᵀ`, [W("Vektorprodukt", "Komponente für Komponente, dann gekürzt.", `\\vec{n}=${vTex(c.m, f.e1)}\\times${vTex(c.m, f.e2)}\\ \\Rightarrow\\ \\vec{n}=${texVec(f.n)}`)]);
    const s1 = orth(f1, nm(pr.f1), "\\vec{n}_1=");
    const s2 = orth(f2, nm(pr.f2), "\\vec{n}_2=");
    const s3 = step("Berechne cos(α) für den Schnittwinkel der beiden Flächen (mit Betrag) als vollständig gekürzten Bruch.", [fracField("\\cos(\\alpha)=", pp, qq)], `Der Winkel zwischen den 2 Flächen ${nm(pr.f1)} und ${nm(pr.f2)} ist der Winkel ihrer Normalenvektoren. Was steht im Zähler?`, `${pp}/${qq}`, [W("Kosinus", "Betrag des Skalarprodukts durch das Produkt der Beträge.", `\\cos(\\alpha)=\\frac{\\left|\\vec{n}_1\\cdot\\vec{n}_2\\right|}{\\left|\\vec{n}_1\\right|\\cdot\\left|\\vec{n}_2\\right|}=\\frac{${tn(Math.abs(dot))}}{${tn(lens)}}=${fracTex(Math.abs(dot), lens)}`)]);
    const s4 = withRetry(angStep({
      instr: "Berechne den Schnittwinkel der Flächen. Runde auf Zehntel.", lead: "\\alpha=", exact: alpha,
      mistakes: angMistakes(alpha, { ratio: cosv, ratioName: "cos(α)", compl: true }),
      hint: `Für die Flächen ${nm(pr.f1)} und ${nm(pr.f2)} steht cos(α) als Bruch fest. Welche der 2 Tasten liefert α?`,
      worked: [W("Winkel", "Umkehrfunktion cos⁻¹ am Taschenrechner (Gradmaß).", `\\alpha=\\cos^{-1}\\left(${fracTex(Math.abs(dot), lens)}\\right)\\approx ${angTex(d1(alpha))}`)],
    }), quotientHint("cos", Math.abs(dot), n2V(f1.n), n2V(f2.n)));
    const s5 = numStep({
      instr: `Wie groß ist der Winkel zwischen den Flächen ${nm(pr.f1)} und ${nm(pr.f2)} im Innern ${c.m ? "des Daches" : "der Pyramide"}?`, lead: "\\gamma=", unit: "°", answer: inner, width: 5,
      mistakes: [fe(d1(alpha), "Das ist der spitze Winkel zwischen den Ebenen. Im Innern ist der Winkel zwischen benachbarten Seitenflächen größer als 90°.", "Nimm den Nebenwinkel: 180° minus den spitzen Winkel.", 0,
        "Der Schnittwinkel der Ebenen ist der spitze Winkel; der Innenwinkel ist sein Nebenwinkel.", `Richtig: ${fm(inner)}°.`, "spitzer statt stumpfer Winkel", "Innenwinkel = 180° − spitzer Schnittwinkel.")],
      hint: `Die 2 Flächen ${nm(pr.f1)} und ${nm(pr.f2)} bilden einen spitzen und einen stumpfen Winkel. Welcher davon liegt im Innern?`, expl: `${fm(inner)}°`,
      worked: [W("Nebenwinkel", "Zwei Ebenen bilden einen spitzen und einen stumpfen Winkel, die sich zu 180° ergänzen.", `\\gamma=180${DEG}-${angTex(d1(alpha))}=${angTex(inner)}`)],
    });
    return { intro, steps: [withRetry(mergeSteps(`Bestimme je einen Normalenvektor der Seitenflächen ${nm(pr.f1)} und ${nm(pr.f2)}.`, [s1, s2], { hint: `Je 2 Kanten spannen eine Fläche auf: n₁ für ${nm(pr.f1)} und n₂ für ${nm(pr.f2)} stehen je senkrecht auf ihren 2 Kanten.`, expl: `n₁ = (${f1.n.map(fm).join(" | ")})ᵀ, n₂ = (${f2.n.map(fm).join(" | ")})ᵀ` }), `Für n₁: ${crossHint(f1.e1, f1.e2, crossV(f1.e1, f1.e2)[0]).replace("genauso.", "und dann n₂ ebenso.")}`), s3, s4, s5], context: `kl3-${c.n}-${a}-${h}` };
  });
}
reg("schnittw-koerper", kLv1, kLv2, kLv3);
void mt; void tp; void SUB; void SUBT; void retry; void shuffle; void angData; void Math; void ({} as Mistake);
