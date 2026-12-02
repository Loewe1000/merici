// Jahrgang 12/13 · Kapitel 3.8 (Teil 2, eA): uneigent-sachkontext, uneigent-rotation.
// Einheiten in jeder Zeile des Lösungswegs (Sachkontext). Taschenrechner nur im Näherungsschritt von uneigent-sachkontext Stufe 3.

import type { BlockDef, Content, Rng } from "../types";
import { blk, byLevel } from "./util-k12-k2c";
import { N, TG, W, cl, coordOf, dec, dtex, pick, qDiv, qInp, qMul, qTex, Qn, retry, sample, shuffle, step, window2, type Keys, type Q } from "./util-k12-k3c";
import { pmT, tmT } from "./util-k12-k3";

export const uneiBlocks2: BlockDef[] = [];
const MINUS = (s: string) => s.replace(/-/g, "−");
const T = (v: number) => dtex(v);
const kk = (k: number) => (k === 1 ? "" : dtex(k));
const I = (v: number) => String(cl(v));
const KEYS_S: Keys = { exp: true, ln: true, fraction: true, powers: true };

// ===========================================================================
// 1. uneigent-sachkontext

interface Ctx { qA: string; intro: (c: number, k: number) => string; rateName: string; rate: string; unit: string; time: string; quantityName: string; verb: string; cPool: number[]; kPool: number[]; name: string; totalSentence: (tot: number) => string; share: string }
const CTX: Ctx[] = [
  { name: "leck", qA: "Wie viel Wasser ist bis zur Zeit $z$ abgeflossen?", intro: (c, k) => `Aus einem lecken Tank fließt Wasser ab. Die Abflussrate beträgt $r(t)=${T(c)}\\,e^{-${kk(k)}t}$ ($t$ in h, $r$ in m³/h).`, rateName: "r", rate: "m³/h", unit: "m³", time: "h", quantityName: "Wasser", verb: "abgeflossen", cPool: [2, 3, 4, 5, 6, 8, 10, 12], kPool: [0.5, 0.25, 1, 0.2, 2, 0.1], totalSentence: (tot) => `Langfristig fließen ${dec(tot)} m³ ab.`, share: "des Wassers" },
  { name: "schiff", qA: "Welchen Weg hat das Schiff bis zur Zeit $z$ zurückgelegt?", intro: (c, k) => `Ein Schiff gleitet nach dem Abschalten des Motors weiter. Für die Geschwindigkeit gilt $v(t)=${T(c)}\\,e^{-${kk(k)}t}$ ($t$ in s, $v$ in m/s).`, rateName: "v", rate: "m/s", unit: "m", time: "s", quantityName: "Weg", verb: "zurückgelegt", cPool: [4, 5, 6, 8, 10, 12, 15], kPool: [0.1, 0.2, 0.25, 0.05, 0.5], totalSentence: (tot) => `Das Schiff gleitet höchstens ${dec(tot)} m weit.`, share: "des Gesamtwegs" },
  { name: "wirkstoff", qA: "Wie viel Wirkstoff ist bis zur Zeit $z$ freigesetzt worden?", intro: (c, k) => `Ein Medikament gibt seinen Wirkstoff nach und nach ab. Die Freisetzungsrate beträgt $m(t)=${T(c)}\\,e^{-${kk(k)}t}$ ($t$ in h, $m$ in mg/h).`, rateName: "m", rate: "mg/h", unit: "mg", time: "h", quantityName: "Wirkstoff", verb: "freigesetzt", cPool: [4, 5, 6, 8, 10, 12], kPool: [0.5, 0.25, 0.2, 0.1, 0.4], totalSentence: (tot) => `Insgesamt werden höchstens ${dec(tot)} mg freigesetzt.`, share: "des Wirkstoffs" },
  { name: "kondensator", qA: "Welche Ladung ist bis zur Zeit $z$ geflossen?", intro: (c, k) => `Ein Kondensator entlädt sich. Für die Stromstärke gilt $I(t)=${T(c)}\\,e^{-${kk(k)}t}$ ($t$ in s, $I$ in mA).`, rateName: "I", rate: "mA", unit: "mC", time: "s", quantityName: "Ladung", verb: "geflossen", cPool: [6, 8, 10, 12, 15, 20], kPool: [0.5, 0.25, 2, 1, 0.2], totalSentence: (tot) => `Insgesamt fließt die Ladung ${dec(tot)} mC.`, share: "der Ladung" },
];

function sachkontext(rng: Rng, level: 1 | 2 | 3) {
  const ctx = pick(rng, level === 1 ? [CTX[0], CTX[2]] : level === 2 ? [CTX[1], CTX[3], CTX[0]] : CTX);
  const { c, k } = retry(() => {
    const c = pick(rng, ctx.cPool), k = pick(rng, ctx.kPool);
    const tot = cl(c / k);
    return Number.isInteger(tot) && tot >= 4 && tot <= 200 ? { c, k } : null;
  });
  const tot = cl(c / k);
  const u = ctx.unit, tm_ = ctx.time;
  const ans = `${I(tot)}-${I(tot)}e^(-${k === 1 ? "" : I(k)}z)`;
  const mA = [
    tmT(`${I(tot)}e^(-${k === 1 ? "" : I(k)}z)`, `Zu Beginn (z = 0) ist noch nichts ${ctx.verb}: A(0) muss 0 sein.`, "Die untere Grenze 0 wurde nicht abgezogen.", "A(z) = F(z) − F(0).", "untere Grenze fehlt", 0, "F(0) abziehen."),
    tmT(`${I(c)}-${I(c)}e^(-${k === 1 ? "" : I(k)}z)`, "Beim Integrieren von e^(−kt) wird durch −k geteilt.", "Der Faktor 1/k fehlt.", "Leite deine Stammfunktion ab und vergleiche mit der Rate.", "durch k teilen", 0, "Innere Ableitung."),
  ];
  if (level < 3 && rng() < 0.3) return sachkontextWachstum(rng, ctx, pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30]), k);
  const intro: Content = { t: "text", parts: [ctx.intro(c, k)] };
  const sA = step(
    `${ctx.qA} Gib $A(z)$ in ${u} an.`,
    [{ t: "math", tex: `A(z)=\\int_{0}^{z}${T(c)}\\,e^{-${kk(k)}t}\\,\\mathrm{d}t=\\slot{0}`, slots: [TG(ans, ["z"], mA, KEYS_S)] }, { t: "text", parts: [`(A in ${u}, z in ${tm_})`] }],
    `Für $${ctx.rateName}(t)=${T(c)}e^{-${kk(k)}t}$: Welche Stammfunktion ergibt $A(0)=0$, und welche Grenzen setzt du ein?`,
    `A(z) = ${MINUS(ans)}`,
    [W("Integral", "Menge = Integral der Rate.", `A(z)=\\left[-${T(tot)}\\,e^{-${kk(k)}t}\\right]_{0}^{z}\\quad\\left(\\text{in ${u}}\\right)`), W("Grenzen einsetzen", `Einheit: ${u}.`, `A(z)=${T(tot)}\\,\\text{${u}}-${T(tot)}\\,\\text{${u}}\\cdot e^{-${kk(k)}z}`)],
  );
  sA.hintRetry = `Die Rate ergibt integriert $-${T(tot)}e^{-${kk(k)}z}$. Wähle die Konstante so, dass $A(0)=0$ gilt.`;
  const OPT = ["A(z) wächst über alle Grenzen", "A(z) nähert sich einem Grenzwert", "A(z) schwankt um einen festen Wert", "A(z) geht für z → ∞ gegen 0"];
  const sB = step(
    `Wie verhält sich $A(z)$ für $z\\to\\infty$?`,
    [choiceFix(rng, OPT, 1, "e^(−kz) geht gegen 0: Übrig bleibt der feste Summand, A(z) nähert sich ihm von unten.")],
    `Für $${ctx.rateName}(t)=${T(c)}e^{-${kk(k)}t}$: Wohin geht der e-Term von $A(z)$ für große $z$?`,
    OPT[1],
    [W("Grenzwert", "e^(−kz) → 0.", `\\lim_{z\\to\\infty}A(z)=${T(tot)}\\,\\text{${u}}`)],
  );
  const sC = step(
    level === 3 ? "Wie groß ist die Gesamtmenge bei unbegrenzter Zeit?" : (ctx.name === "schiff" ? "Wie weit gleitet das Schiff höchstens?" : ctx.name === "kondensator" ? "Welche Ladung fließt insgesamt?" : `Wie viel ${ctx.quantityName === "Wasser" ? "Wasser fließt" : "Wirkstoff wird"} langfristig ${ctx.name === "leck" ? "ab" : "freigesetzt"}?`),
    [{ t: "text", parts: ["Gesamtmenge: ", N(tot, [pmT(c, `Das ist der Anfangswert der Rate in ${ctx.rate}, keine Menge.`, "Du hast r(0) abgelesen.", "Die Gesamtmenge ist der Grenzwert von A(z).", "Anfangswert statt Menge", 0, "Grenzwert von A(z)."), pmT(cl(c * 1 / (k * k)), "Prüfe den Faktor 1/k.", "Beim Integrieren wird durch k geteilt, nicht mit k multipliziert.", "Der Grenzwert von A(z) ist der feste Summand.", "Faktor k falsch", 0, "Durch k teilen.")].filter((mm) => mm.value !== tot)), ` ${u}`] }],
    `Der feste Summand von $A(z)$ ist der Grenzwert: Welcher Wert bleibt bei $${ctx.rateName}(t)=${T(c)}e^{-${kk(k)}t}$ übrig?`,
    `${dec(tot)} ${u}`,
    [W("Gesamtmenge", ctx.totalSentence(tot), `A=\\lim_{z\\to\\infty}A(z)=\\frac{${T(c)}\\,\\text{${ctx.rate}}}{${k === 1 ? "" : `${T(k)}\\,`}\\frac{1}{\\text{${tm_}}}}=${T(tot)}\\,\\text{${u}}`)],
  );
  if (level < 3) {
    const idx = (sB.content[0] as { options: string[] }).options.indexOf(OPT[1]);
    sC.showIf = { step: 1, equals: [idx] };
    return { intro: [intro], steps: [sA, sB, sC], context: ctx.name };
  }
  const p = pick(rng, [0.9, 0.95, 0.99]);
  const target = p * tot;
  const x = Math.log(1 / (1 - p)) / k;
  const sD = step(
    `Nach welcher Zeit sind ${dec(Math.round(p * 100))} % ${ctx.share} ${ctx.verb === "zurückgelegt" ? "zurückgelegt" : ctx.verb}? Runde auf zwei Nachkommastellen.`,
    [{ t: "text", parts: ["Nach ", N(x, [pmT(cl(1 / k), "Das ist 1/k, nicht der gesuchte Zeitpunkt.", "Du hast den Anteil nicht berücksichtigt.", "Löse A(z) = p · Gesamtmenge.", "1/k statt Zeitpunkt", 0, "A(z) gleichsetzen.")], { round: 2 }), ` ${tm_}`] }],
    `Setze $A(z)$ gleich ${dec(Math.round(p * 100))} % der Gesamtmenge: Was bleibt nach dem Abziehen für den e-Term?`,
    `z ≈ ${dec(Math.round(x * 100) / 100)} ${tm_}`,
    [W("Gleichung", `${dec(Math.round(p * 100))} % von ${dec(tot)} ${u} sind ${dec(cl(target))} ${u}.`, `${T(tot)}\\,\\text{${u}}\\cdot\\left(1-e^{-${kk(k)}z}\\right)=${T(cl(target))}\\,\\text{${u}}\\ \\Rightarrow\\ e^{-${kk(k)}z}=${T(cl(1 - p))}`), W("Logarithmus", "ln anwenden; Taschenrechner, auf zwei Nachkommastellen runden.", `z=\\frac{\\ln(${T(cl(1 - p))})}{-${k === 1 ? "" : `${T(k)}\\,`}\\frac{1}{\\text{${tm_}}}}\\approx ${T(Math.round(x * 100) / 100)}\\,\\text{${tm_}}`)],
  );
  sD.hintRetry = `Ziehe $${T(cl(target))}$ von $${T(tot)}$ ab, dann bleiben $${T(cl(tot - target))}$. Teile das durch ${T(tot)}.`;
  return { intro: [intro], steps: [sA, sC, sD], context: ctx.name };
}
/** konstante Rate: A(z) = c·z wächst über alle Grenzen – es gibt keine Gesamtmenge */
function sachkontextWachstum(rng: Rng, ctx: Ctx, c: number, k: number) {
  const u = ctx.unit, tm_ = ctx.time;
  const intro: Content = { t: "text", parts: [ctx.intro(c, k).replace(`\\,e^{-${kk(k)}t}`, "").replace(/beträgt \$([a-zA-Z])\(t\)=(\d+)/, "beträgt $$$1(t)=$2")] };
  const OPT = ["A(z) wächst über alle Grenzen", "A(z) nähert sich einem Grenzwert", "A(z) schwankt um einen festen Wert", "A(z) geht für z → ∞ gegen 0"];
  const sA = step(
    `${ctx.qA} Gib $A(z)$ in ${u} an. Die Rate bleibt konstant.`,
    [{ t: "math", tex: `A(z)=\\int_{0}^{z}${T(c)}\\,\\mathrm{d}t=\\slot{0}`, slots: [TG(`${I(c)}z`, ["z"], [tmT(I(c), "A(z) hängt von z ab: Die Menge wächst mit der Zeit.", "Du hast nur die Rate angegeben.", "Integriere die konstante Rate von 0 bis z.", "Rate statt Menge", 0, "Rate mal Zeit.")], KEYS_S)] }, { t: "text", parts: [`(A in ${u}, z in ${tm_})`] }],
    `Die Rate $${ctx.rateName}(t)=${T(c)}$ ist konstant: Welche Stammfunktion hat sie, und welche Grenzen setzt du ein?`,
    `A(z) = ${I(c)}z`,
    [W("Integral", "Konstante Rate mal Zeit.", `A(z)=\\left[${T(c)}\\,\\text{${ctx.rate}}\\cdot t\\right]_{0}^{z}=${T(c)}\\,\\text{${ctx.rate}}\\cdot z\\quad\\left(\\text{in ${u}}\\right)`)],
  );
  const sB = step(
    "Wie verhält sich $A(z)$ für $z\\to\\infty$?",
    [choiceFix(rng, OPT, 0, "A(z) = c·z wird mit der Zeit immer größer.")],
    `Für $A(z)=${I(c)}z$: Wohin geht $c\\cdot z$ für große $z$?`,
    OPT[0],
    [W("Grenzwert", "c·z wächst über alle Grenzen.", `\\lim_{z\\to\\infty}A(z)=\\infty\\,\\text{${u}}`)],
  );
  return { intro: [intro], steps: [sA, sB], context: ctx.name + "-konstant" };
}
function choiceFix(rng: Rng, opts: string[], right: number, msg: string): Content {
  const order = shuffle(rng, opts.map((_o, i) => i));
  const ans = order.indexOf(right);
  return { t: "choice", options: order.map((i) => opts[i]), answer: [ans], mistakes: order.map((_i, j) => (j === ans ? null : { option: j, message: msg, why: "Betrachte, welcher Summand von A(z) von z abhängt und wohin er geht.", next: "e^(−kz) geht für große z gegen 0.", tag: "falscher Grenzwert", short: "Grenzwert prüfen." })).filter((x): x is NonNullable<typeof x> => !!x) };
}
uneiBlocks2.push(blk("uneigent-sachkontext", byLevel((_l, r) => retry(() => sachkontext(r, 1)), (_l, r) => retry(() => sachkontext(r, 2)), (_l, r) => retry(() => sachkontext(r, 3)))));

// ===========================================================================
// 2. uneigent-rotation: f(x) = c/(m x + b)^p über [a; ∞)

type PP = 0.5 | 1 | 2;
interface RItem { c: number; m: number; b: number; p: PP; a: number }
const fTex = (r: RItem): string => {
  const base = r.b === 0 ? (r.m === 1 ? "x" : `${r.m}x`) : `${r.m === 1 ? "" : r.m}x+${r.b}`;
  const den = r.p === 0.5 ? `\\sqrt{${base}}` : r.p === 1 ? (r.b === 0 && r.m === 1 ? "x" : base) : `${r.b === 0 && r.m === 1 ? "x" : `\\left(${base}\\right)`}^{2}`;
  return `\\frac{${r.c}}{${den}}`;
};
const areaFinite = (p: PP) => p === 2;
const volFinite = (p: PP) => p >= 1;
/** V/π = c²/(m(2p−1)) · (m a + b)^(1−2p) */
function volumeQ(r: RItem): Q | null {
  if (!volFinite(r.p)) return null;
  const base = r.m * r.a + r.b;
  const e = 2 * r.p - 1;
  return qDiv(Qn(r.c * r.c, 1), qMul(Qn(r.m), Qn(e * base ** e)));
}
/** Lösungsweg-Bilder (vorher würde die immer dünnere Form die Einschätzung vorwegnehmen): Fläche bis zum Fensterrand und der
 *  nach rechts unbegrenzte Rotationskörper mit Radien an drei Stellen */
function unbBilder(fn: string, a: number, f: (x: number) => number): Content[] {
  const xEnd = a + 8;
  const w = window2(0, xEnd, 0, Math.min(f(a), 6));
  // Fläche bis an den Fensterrand (keine senkrechte Kante wie bei einer begrenzten Fläche), Pfeil „∞“ nach rechts
  const area: Content = coordOf(w, {
    graphs: [{ fn, domain: [Math.max(a, 0.05), w.xMax], label: "f" }], areas: [{ fn, from: Math.max(a, 0.05), to: w.xMax, sign: "pos" }],
    lines: [{ points: [[cl(w.xMax - 1.5, 6), cl(Math.min(f(a), 6) * 0.5, 6)], [w.xMax, cl(Math.min(f(a), 6) * 0.5, 6)]], arrow: true, label: "∞", color: "aux" }],
  }) as Content;
  // Körper kürzer als das Flächenbild (sonst ist er bei kleinen Radien nur ein Strich); Radien an drei Stellen
  const xBody = a + 4, xs = [a, a + 1, a + 3];
  const body: Content = {
    // Achsen ohne Zahlen (die Ticks drängten sich links am Ursprung); die Radien stehen als Maße am Körper
    t: "solid3d", axes: { pos: [xBody + 0.4, Math.min(f(a), 6) * 0.8 + 0.2, Math.min(f(a), 6) + 0.3], neg: [0, 0, 0] }, numbers: false, axisNames: ["x", "y", "z"], parts: [{ shape: "revolve", fn, from: a, to: xBody, unbounded: true }], view: { az: 10, el: 20 },
    dims: f(a) < 0.2 ? [] : (f(a) < 0.4 ? xs.slice(0, 1) : xs).map((x, i) => ({ from: [x, 0, 0] as [number, number, number], to: [x, 0, cl(f(x), 6)] as [number, number, number], text: `f(${x})`, color: (["coral", "blue", "gold"] as const)[i] })),
  };
  return [area, body];
}
const rFn = (r: RItem): string => {
  const base = `(${r.m}*x+${r.b})`;
  return r.p === 0.5 ? `${r.c}/sqrt${base}` : `${r.c}/${base}^${r.p}`;
};
const rVal = (r: RItem, x: number): number => r.c / (r.m * x + r.b) ** r.p;

function rotItem(rng: Rng, level: 1 | 2): RItem {
  return retry(() => {
    const p = pick(rng, level === 1 ? [0.5, 1, 1, 2, 2, 0.5] as PP[] : [1, 2, 0.5, 0.5, 1, 2] as PP[]);
    const c = pick(rng, level === 1 ? [1, 2, 3, 4, 5] : [1, 2, 3]);
    const m = level === 1 ? pick(rng, [1, 1, 2]) : pick(rng, [1, 2, 3, 4]);
    const b = level === 1 ? 0 : pick(rng, [0, 1, 2, 3]);
    const a = level === 1 ? pick(rng, [1, 2, 3]) : pick(rng, [0, 1, 2]);
    if (m * a + b <= 0) return null;
    return { c, m, b, p, a };
  });
}
function rotLv12(rng: Rng, level: 1 | 2) {
  const r = rotItem(rng, level);
  const aFin = areaFinite(r.p), vFin = volFinite(r.p);
  const OPTA = ["Die Fläche hat einen endlichen Inhalt.", "Die Fläche hat keinen endlichen Inhalt."];
  const OPTV = ["Der Rotationskörper hat ein endliches Volumen.", "Der Rotationskörper hat kein endliches Volumen."];
  const intro: Content = { t: "text", parts: [`Die Fläche unter dem Graphen von $f(x)=${fTex(r)}$ über $[${r.a}; \\infty)$ ist nach rechts nicht begrenzt und rotiert um die x-Achse.`] };
  const s1 = step("Hat die Fläche einen endlichen Inhalt?", [intro, choiceFix2(rng, OPTA, aFin ? 0 : 1, r.p === 2 ? "Für 1/x² ist ∫ endlich." : "Für p ≤ 1 wächst das Integral über alle Grenzen.", "Berechne A(z) und untersuche z → ∞.")], `Im Nenner von $f(x)=${fTex(r)}$ steht $x$ mit $p=${T(r.p)}$: Ist dieser Exponent größer als 1?`, OPTA[aFin ? 0 : 1], [{ ...W("Fläche", `Für große $x$ verhält sich $f$ wie $\\frac{1}{x^{p}}$${r.p === 0.5 ? " (Wurzel im Nenner)" : ""}. ` + (aFin ? "Der Exponent ist größer als 1: Der Inhalt ist endlich." : "Der Exponent ist höchstens 1: Der Inhalt ist unbegrenzt."), `p=${r.p === 0.5 ? "\\frac{1}{2}" : r.p}${aFin ? ">" : "\\le "}1`), show: unbBilder(rFn(r), r.a, (x) => rVal(r, x)).slice(0, 1) }]);
  const s2 = step("Hat der Rotationskörper ein endliches Volumen?", [choiceFix2(rng, OPTV, vFin ? 0 : 1, vFin ? "Im Volumenintegral steht f² mit dem Exponenten 2p; hier ist 2p > 1." : "Im Volumenintegral steht f² mit dem Exponenten 2p; hier ist 2p ≤ 1.", "Quadriere f: Welcher Exponent steht dann im Nenner?")], `Bei $f(x)=${fTex(r)}$: Verdopple im Volumenintegral den Exponenten von $x$ im Nenner. Ist er dann größer als 1?`, OPTV[vFin ? 0 : 1], [W("Volumen", `Für große $x$ verhält sich $f(x)^2$ wie $\\frac{1}{${2 * r.p === 1 ? "x" : `x^{${2 * r.p}}`}}$, der Exponent ist also $2p=${2 * r.p}${vFin ? ">" : "\\le "}1$.`, `V=\\pi\\int_{${r.a}}^{\\infty}\\left(${fTex(r)}\\right)^{2}\\mathrm{d}x`), { ...W("Bild", vFin ? "Der Körper wird nach rechts so schnell dünn, dass sein Volumen endlich bleibt." : "Der Körper wird nach rechts zwar dünner, aber zu langsam: Sein Volumen wächst über alle Grenzen."), show: unbBilder(rFn(r), r.a, (x) => rVal(r, x)).slice(1) }]);
  s2.hintRetry = `Verdopple den Exponenten $p=${T(r.p)}$: $2p=${T(2 * r.p)}$. Vergleiche diesen Wert mit 1.`;
  const steps = [s1, s2];
  if (vFin) {
    const v = volumeQ(r)!;
    const s3 = step("Berechne das Volumen. Gib den Faktor vor $\\pi$ an.", [{ t: "math", tex: "V=\\slot{0}\\,\\pi", slots: [TG(qInp(v), ["x"], [], KEYS_S)] }], `Bilde die Stammfunktion von $\\left(${fTex(r)}\\right)^2$ und setze dann $z\\to\\infty$.`, `V = ${qInp(v)}π`, [W("Volumen", "Der z-abhängige Teil geht gegen 0.", `V=${qTex(v)}\\,\\pi`)]);
    s3.showIf = { step: 1, equals: [0] };
    steps.push(s3);
  }
  return { steps, context: `p${r.p}` };
}
function choiceFix2(rng: Rng, opts: string[], right: number, msg: string, next: string): Content {
  const order = shuffle(rng, opts.map((_o, i) => i));
  const ans = order.indexOf(right);
  return { t: "choice", options: order.map((i) => opts[i]), answer: [ans], mistakes: order.map((_i, j) => (j === ans ? null : { option: j, message: msg, why: "Entscheidend ist der Exponent von x im Nenner (bei Fläche) bzw. der verdoppelte Exponent (beim Volumen).", next, tag: "falscher Exponent", short: "Exponent prüfen." })).filter((x): x is NonNullable<typeof x> => !!x) };
}

const PS: { p: number; tex: string }[] = [{ p: 1 / 3, tex: "\\frac{1}{3}" }, { p: 0.5, tex: "\\frac{1}{2}" }, { p: 2 / 3, tex: "\\frac{2}{3}" }, { p: 3 / 4, tex: "\\frac{3}{4}" }, { p: 1, tex: "1" }, { p: 3 / 2, tex: "\\frac{3}{2}" }, { p: 2, tex: "2" }, { p: 3, tex: "3" }, { p: 0.25, tex: "\\frac{1}{4}" }, { p: 0.4, tex: "\\frac{2}{5}" }, { p: 5 / 4, tex: "\\frac{5}{4}" }, { p: 5 / 3, tex: "\\frac{5}{3}" }, { p: 4, tex: "4" }];
function rotLv3(rng: Rng) {
  const q = retry(() => {
    const it = pick(rng, PS);
    return it;
  });
  const p = q.p;
  const f = q.p === 1 ? "\\frac{1}{x}" : `\\frac{1}{x^{${q.tex}}}`;
  const areaF = p > 1, volF = 2 * p > 1;
  interface St { text: string; ok: boolean; wrong: string }
  const pool: St[] = [
    { text: "Die Fläche hat einen endlichen Inhalt.", ok: areaF, wrong: "Für p ≤ 1 wächst das Flächenintegral über alle Grenzen." },
    { text: "Der Rotationskörper hat ein endliches Volumen.", ok: volF, wrong: "Im Volumenintegral steht der Exponent 2p; hier ist 2p ≤ 1." },
    { text: "Die Fläche hat keinen endlichen Inhalt, der Körper aber ein endliches Volumen.", ok: !areaF && volF, wrong: "Prüfe Fläche (p > 1?) und Volumen (2p > 1?) getrennt." },
    { text: "Weder die Fläche noch das Volumen sind endlich.", ok: !volF, wrong: "Hier ist 2p > 1: Das Volumen ist endlich." },
    { text: "Fläche und Volumen sind beide endlich.", ok: areaF, wrong: "Für p ≤ 1 ist die Fläche nicht endlich." },
    { text: "Die Fläche ist endlich, das Volumen aber nicht.", ok: false, wrong: "Ist p > 1, dann ist auch 2p > 1: Das Volumen ist ebenfalls endlich." },
  ];
  // vier bis fünf Aussagen: gemischt wahr/falsch, 1–3 wahr, ohne sich direkt widersprechende Paare
  const picked = retry(() => {
    const c = sample(rng, pool, 5);
    const nOk = c.filter((x) => x.ok).length;
    return nOk >= 1 && nOk <= 3 ? c : null;
  });
  const answer = picked.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0);
  const mistakes = picked.map((x, i) => (x.ok ? { option: i, message: "Diese Aussage stimmt auch: Prüfe sie noch einmal.", why: "Fläche und Volumen hängen von p bzw. 2p ab.", next: "Berechne beide Exponenten.", tag: "Aussage fehlt", short: "Aussage prüfen." } : { option: i, message: x.wrong, why: "Das Volumenintegral hat den Exponenten 2p, das Flächenintegral p.", next: "Vergleiche p und 2p mit 1.", tag: "falsche Aussage", short: "p und 2p." }));
  const reasonPool = [`$p = ${q.tex} > 1$`, `$2p = ${2 * p} > 1$`, `$p ≤ 1$, aber $2p > 1$`, `$2p ≤ 1$`, `$p > 1$, also auch $2p > 1$`, ""];
  const reasonOf = (x: St): string => reasonPool[pool.indexOf(x)] || x.wrong;
  const s = step(
    `Betrachte die Fläche unter dem Graphen von $f(x)=${f}$ über $[1; \\infty)$ und den Körper, der bei der Rotation um die x-Achse entsteht. Welche Aussagen sind richtig?`,
    [{ t: "choice", options: picked.map((x) => x.text), answer, multiple: true, mistakes }],
    `Bei $f(x)=${f}$: Vergleiche $p=${q.tex}$ mit 1 und dann $2p$ mit 1.`,
    picked.map((x, i) => `Aussage ${i + 1} ist ${x.ok ? "richtig" : "falsch"}: ${reasonOf(x)}.`).join(" "),
    [W("Kriterien", "A: ∫ x^(−p) endlich für p > 1. V: ∫ x^(−2p) endlich für 2p > 1.", `p=${q.tex}:\\ p${areaF ? ">" : "\\le"}1,\\quad 2p${volF ? ">" : "\\le"}1`), { ...W("Bild", "Fläche unter dem Graphen und der Rotationskörper, nach rechts unbegrenzt."), show: unbBilder(`1/x^(${cl(p, 9)})`, 1, (x) => x ** -p) }],
  );
  const frac2 = (v: number): string => {
    for (let d = 1; d <= 12; d++) {
      const n = Math.round(v * d);
      if (Math.abs(n / d - v) < 1e-9) return d === 1 ? String(n) : `\\frac{${n}}{${d}}`;
    }
    return String(v);
  };
  s.hintRetry = `Hier ist $p=${q.tex}$ und $2p=${frac2(2 * p)}$. Vergleiche beide mit 1.`;
  return { steps: [s], context: `p${p.toFixed(2)}` };
}
uneiBlocks2.push(blk("uneigent-rotation", byLevel((_l, r) => retry(() => rotLv12(r, 1)), (_l, r) => retry(() => rotLv12(r, 2)), (_l, r) => retry(() => rotLv3(r)))));
