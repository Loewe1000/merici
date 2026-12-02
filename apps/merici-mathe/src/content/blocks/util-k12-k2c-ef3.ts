// Jahrgang 12/13 · Kapitel 2.7 (Teil 3): efgraph-sachkontext, efgraph-kette-nichtlinear [eA], efgraph-parameter-bedingungen [eA],
// efgraph-dreieck-maximum [eA]. Exakte Werte, Taschenrechner nur in den Rundungsschritten der Sachaufgaben.

import type { BlockDef, Content, Rng, Step } from "../types";
import { m } from "@schule/luecken/src/content/math";
import {
  N, T, Tc, blk, byLevel, choiceOf, cl, coin, exInput, exTex, expTex, fm, pick, pm, retry, selGap, step, tm, tx, wl, type Opt,
} from "./util-k12-k2c";

export const ef3Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math ? math.replace(/(\d)\.(\d)/g, "$1{,}$2") : math);
const ab = Math.abs;
const dsp = (t: string) => t.replace(/-/g, "−").replace(/\./g, ",");
const num = (v: number) => String(cl(v));
const r1 = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
/** Schritt mit zweitem Tipp (hintRetry, nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });

// ===========================================================================
// 1. efgraph-sachkontext: g(t) = base + a·t·e^(−kt)

interface SC { key: string; f: string; unit: string; ut: string; t: string; tt: string; ts: string; base: number[]; a: number[]; k: number[]; lo: number; hi: number; intro: (a: string, k: string, b: number) => string; q: string; qd: string; rate: string }
const SCS: SC[] = [
  { key: "wirkstoff", f: "c", unit: "mg/l", ut: "\\frac{\\text{mg}}{\\text{l}}", t: "Stunden", tt: "h", ts: "h", base: [0], a: [6, 8, 9, 10, 12, 15, 16, 18, 20], k: [0.2, 0.25, 0.4, 0.5, 0.8, 1], lo: 3, hi: 16,
    intro: (a, k) => `Die Konzentration eines Wirkstoffs im Blut wird nach der Einnahme beschrieben durch c(t) = ${a}·t·e^(−${k}t) (t in Stunden, c in mg/l).`, q: "Die Konzentration", qd: "der Konzentration", rate: "mg/l pro h" },
  { key: "besucher", f: "z", unit: "Personen pro Stunde", ut: "\\frac{\\text{Personen}}{\\text{h}}", t: "Stunden", tt: "h", ts: "h", base: [0], a: [30, 40, 50, 60, 80, 100, 120], k: [0.25, 0.4, 0.5, 0.8, 1], lo: 20, hi: 160,
    intro: (a, k) => `Die Zahl der Besucher pro Stunde in einer Ausstellung wird beschrieben durch z(t) = ${a}·t·e^(−${k}t) (t in Stunden nach Öffnung).`, q: "Die Besucherzahl", qd: "der Besucherzahl", rate: "Personen pro Stunde je Stunde" },
  { key: "fieber", f: "T", unit: "°C", ut: "^\\circ\\text{C}", t: "Tagen", tt: "d", ts: "d", base: [36.5, 37, 37.5], a: [1, 1.5, 2, 2.5, 3], k: [0.25, 0.5], lo: 38, hi: 41,
    intro: (a, k, b) => `Der Verlauf der Körpertemperatur bei einer Infektion wird beschrieben durch T(t) = ${fm(b)} + ${a}·t·e^(−${k}t) (t in Tagen, T in °C).`, q: "Die Temperatur", qd: "der Temperatur", rate: "°C pro Tag" },
  { key: "fluss", f: "h", unit: "m", ut: "\\text{m}", t: "Stunden", tt: "h", ts: "h", base: [1, 1.5, 2, 2.5], a: [1, 1.5, 2, 3, 4], k: [0.25, 0.5, 0.4], lo: 2, hi: 8,
    intro: (a, k, b) => `Der Wasserstand eines Flusses nach einem Regenguss wird beschrieben durch h(t) = ${fm(b)} + ${a}·t·e^(−${k}t) (t in Stunden, h in m).`, q: "Der Wasserstand", qd: "des Wasserstands", rate: "m pro Stunde" },
  { key: "luft", f: "c", unit: "µg/m³", ut: "\\frac{\\mu\\text{g}}{\\text{m}^{3}}", t: "Stunden", tt: "h", ts: "h", base: [0], a: [30, 45, 60, 90, 120], k: [0.25, 0.5, 1], lo: 20, hi: 160,
    intro: (a, k) => `Die Schadstoffkonzentration in der Luft nach einem Brand wird beschrieben durch c(t) = ${a}·t·e^(−${k}t) (t in Stunden, c in µg/m³).`, q: "Die Konzentration", qd: "der Konzentration", rate: "µg/m³ pro h" },
  { key: "anfragen", f: "z", unit: "Anfragen pro Minute", ut: "\\frac{\\text{Anfragen}}{\\text{min}}", t: "Minuten", tt: "min", ts: "min", base: [0], a: [50, 75, 100, 150, 200], k: [0.25, 0.5, 1, 0.4], lo: 30, hi: 300,
    intro: (a, k) => `Die Zahl der Anfragen pro Minute an einen Server nach einer Meldung im Radio wird beschrieben durch z(t) = ${a}·t·e^(−${k}t) (t in Minuten).`, q: "Die Zahl der Anfragen", qd: "der Zahl der Anfragen", rate: "Anfragen pro Minute je Minute" },
];

function sachkontext(rng: Rng, level: 1 | 2 | 3) {
  const c = pick(rng, SCS);
  const { base, a, k } = retry(() => {
    const b0 = pick(rng, c.base), a0 = pick(rng, c.a), k0 = pick(rng, c.k);
    const mx = b0 + a0 / (k0 * Math.E);
    return mx >= c.lo && mx <= c.hi ? { base: b0, a: a0, k: k0 } : null;
  });
  const f = c.f;
  const intro = { t: "text", parts: [c.intro(num(a), fm(k), base)] } as Content;
  const kt = (x: number) => (x === 1 ? "" : num(x));
  const fv = (varName: string) => ({ vars: [varName] });
  const tmax = cl(1 / k), tW = cl(2 / k);
  const maxv = base + a / (k * Math.E);
  const e1 = (inner: string) => `e^(-${kt(k)}t)${inner}`;
  void e1;
  const expIn = `e^(-${kt(k)}t)`;
  const fp = `${num(a)}(1-${kt(k)}t)${expIn}`;
  if (level === 1) {
    const s1 = hr(step(`Bestimme ${f}′(t).`, [intro, m`${f}'(t)=${T(fp, [
      tm(`${num(a)}${expIn}`, "Auch e^(−kt) wird abgeleitet: Produktregel.", "Du hast nur den Faktor t abgeleitet.", "Produktregel: u′·v + u·v′ mit u = a·t und v = e^(−kt).", 0, "Beide Faktoren werden abgeleitet."),
      ...(k !== 1 ? [tm(`${num(a)}(1-t)${expIn}`, "Kettenregel: e^(−kt) hat die Ableitung −k·e^(−kt).", "Der Faktor k aus dem Exponenten fehlt.", "Leite den Exponenten −kt nach t ab.", 0)] : []),
      tm(`${num(a)}(1+${kt(k)}t)${expIn}`, "Das Vorzeichen: Die innere Ableitung von −kt ist −k.", "Das Minus im Exponenten wurde nicht mitgenommen.", "e^(−kt) hat die Ableitung −k·e^(−kt).", 0),
    ], fv("t"))}`],
      "Produktregel mit u = a·t und v = e^(−kt); der Summand ohne t fällt weg.", dsp(fp), [W("Produktregel", "u′·v + u·v′, Kettenregel für v′.", `${f}'(t)=${num(a)}\\,${expTex(-k).replace(/x/g, "t")}+${num(a)}t\\cdot(-${kt(k)})\\,${expTex(-k).replace(/x/g, "t")}=${num(a)}\\left(1-${kt(k)}t\\right)${expTex(-k).replace(/x/g, "t")}\\;\\left(\\text{in }${c.ut}\\cdot\\text{${c.tt}}^{-1}\\right)`)]),
      `Leite zuerst ${fm(a)}·t ab: Das ergibt ${fm(a)}. Der e-Teil ${dsp(expIn)} bekommt beim Ableiten den Faktor −${fm(k)}.`);
    const s2 = hr(step("Zu welchem Zeitpunkt ist der Wert am größten?", [m`t=${N(tmax, [pm(cl(2 / k), "Das ist die Stelle des stärksten Abfalls (Wendestelle), nicht des Maximums.", "Du hast f″ null gesetzt statt f′.", "Setze f′(t) = 0.", 0), pm(k, "Löse 1 − k·t = 0 nach t auf.", "Du hast k statt 1/k eingetragen.", "Teile durch k.", 0)], { unit: c.tt })}`],
      `${f}′(t) = 0 setzen; e^(−kt) ist nie 0.`, `${fm(tmax)} ${c.tt}`, [W("Ansatz", "f′ gleich 0 setzen: nur die Klammer kann 0 werden.", `1-${kt(k)}t=0`), W("Auflösen", "", `t=${tx(tmax)}\\,\\text{${c.tt}}`)]),
      `Der e-Teil ${dsp(expIn)} ist nie null. Setze deshalb nur die Klammer gleich null.`);
    const s3 = hr(step(`Berechne den größten Wert von ${f} auf eine Nachkommastelle.`, [m`${f}(${num(tmax)})\approx ${N(maxv, [pm(a, "Setze t = " + num(tmax) + " in die Funktion ein.", "Du hast nur den Faktor a eingetragen.", "Rechne a·t·e^(−k·t) aus.", 0)], { round: 1, unit: c.unit })}`],
      "Eigener Taschenrechner: Setze t in a·t·e^(−kt) ein" + (base ? " und addiere den Grundwert." : "."), `${fm(r1(maxv))} ${c.unit}`,
      [W("Einsetzen", "Mit t = " + num(tmax) + " rechnen.", `${f}(${num(tmax)})=${base ? tx(base) + "+" : ""}${num(a)}\\cdot ${num(tmax)}\\cdot e^{-1}\\,${c.ut}`), W("Näherung", "Mit dem Taschenrechner.", `\\approx ${tx(r1(maxv))}\\,${c.ut}`)]),
      `Setze t = ${fm(tmax)} ein: Der Exponent wird −${fm(k * Number(tmax))}. Berechne zuerst ${fm(a)}·${fm(tmax)}.`);
    const OPT = [`${f} nähert sich ${fm(base)} ${c.unit}`, `${f} nähert sich ${fm(r1(maxv))} ${c.unit}`, `${f} wächst unbegrenzt`];
    const s4 = step("Welche Aussage über sehr lange Zeit stimmt?", [{ t: "choice", options: OPT, answer: [0], mistakes: [1, 2].map((i) => ({ option: i, message: i === 2 ? "e^(−kt) geht schneller gegen 0, als t wächst." : "Der größte Wert wird nur einmal erreicht, danach nimmt der Wert wieder ab.", why: "Der Faktor e^(−kt) gewinnt gegen den Faktor t.", next: "Wohin geht t·e^(−kt) für t → ∞?", row: 0, short: "Die e-Funktion gewinnt." })) }],
      "t·e^(−kt) → 0 für t → ∞. Was bleibt?", OPT[0], [W("Grenzwert", "Die e-Funktion gewinnt gegen t.", `\\lim_{t\\to\\infty}${num(a)}\\,t\\,e^{-${kt(k)}t}=0`)]);
    // Optionsposition mischen
    const s4m = { ...s4, content: [choiceOf(rng, OPT[0], s4.content.length ? (OPT.slice(1).map((o, i) => ({ text: o, message: i === 0 ? "Der größte Wert wird nur einmal erreicht, danach nimmt der Wert wieder ab." : "e^(−kt) geht schneller gegen 0, als t wächst.", why: "Der Faktor e^(−kt) gewinnt gegen den Faktor t.", next: "Wohin geht t·e^(−kt) für t → ∞?", short: "Die e-Funktion gewinnt." })) as Opt[]) : [], 0)] };
    return { steps: [s1, s2, s3, s4m], context: c.key + "-1" };
  }
  const f2 = `${num(cl(a * k * k))}t-${num(cl(2 * a * k))}`;
  const f2In = `(${f2})${expIn}`;
  if (level === 2) {
    const rate = -a * Math.exp(-2);
    const s1 = hr(step(`Bestimme ${f}″(t).`, [intro, { t: "math", tex: `${f}'(t)=${num(a)}\\left(1-${kt(k)}t\\right)\\,${expTex(-k).replace(/x/g, "t")}` }, m`${f}''(t)=${T(f2In, [
      tm(`${num(-a * k)}${expIn}`, "Produktregel: Auch der Faktor (1 − kt) wird abgeleitet.", "Du hast nur den e-Term abgeleitet.", "f′ ist ein Produkt aus a(1 − kt) und e^(−kt).", 0),
      tm(`${num(a)}(1-${kt(k)}t)${expIn}`, "Leite f′ noch einmal ab.", "Du hast f′ abgeschrieben.", "Wende wieder die Produktregel an.", 0),
    ], fv("t"))}`],
      `Produktregel für ${f}′(t) = ${a === 1 ? "" : fm(a)}(1 − ${k === 1 ? "" : fm(k)}t)·e^(−${k === 1 ? "" : fm(k)}t): Welche Ableitung hat die Klammer?`, dsp(f2In), [W("Produktregel", "u′·v + u·v′.", `${f}''(t)=${tx(-a * k)}\\,e^{-${kt(k)}t}+${num(a)}\\left(1-${kt(k)}t\\right)\\cdot(-${kt(k)})\\,e^{-${kt(k)}t}=\\left(${tx(cl(a * k * k))}t-${tx(cl(2 * a * k))}\\right)e^{-${kt(k)}t}\\;\\left(\\text{in }${c.ut}\\cdot\\text{${c.tt}}^{-2}\\right)`)]),
      `Die Ableitung der Klammer ist −${fm(cl(a * k))}. Der e-Teil ${dsp(expIn)} bekommt beim Ableiten den Faktor −${fm(k)}.`);
    const s2 = hr(step("Zu welchem Zeitpunkt nimmt der Wert am stärksten ab?", [m`t_W=${N(tW, [pm(tmax, "Das ist die Stelle des Maximums (f′ = 0), nicht die der stärksten Abnahme (f″ = 0).", "Du hast f′ null gesetzt.", "Setze f″(t) = 0.", 1)], { unit: c.tt })}`], `${f}″(t) = 0 setzen: Nur die Klammer kann 0 werden.`, `${fm(tW)} ${c.tt}`, [W("Ansatz", "f″ gleich 0 setzen.", `${tx(cl(a * k * k))}t-${tx(cl(2 * a * k))}=0`), W("Auflösen", "", `t=${tx(tW)}\\,\\text{${c.tt}}`)]),
      `Setze f″ = 0: Die Klammer ${dsp(f2)} wird null. Der e-Teil ${dsp(expIn)} ist nie null.`);
    const s3 = hr(step(`Wie groß ist die Änderungsrate ${f}′ dort? Runde auf zwei Nachkommastellen.`, [m`${f}'(${num(tW)})\approx ${N(rate, [pm(a, "Setze t = " + num(tW) + " in f′ ein.", "Du hast nur a eingetragen.", "Rechne a·(1 − k·t)·e^(−k·t) aus.", 0)], { round: 2, unit: c.rate })}`],
      "Eigener Taschenrechner: Setze t in f′ ein.", `${fm(r1(rate, 2))} ${c.rate}`, [W("Einsetzen", "t = " + num(tW) + ".", `${f}'(${num(tW)})=${num(a)}\\left(1-${kt(k)}\\cdot ${num(tW)}\\right)e^{-2}=-${num(a)}\\,e^{-2}`), W("Näherung", "Mit dem Taschenrechner.", `\\approx ${tx(r1(rate, 2))}\\,\\text{${c.rate}}`)]),
      `Setze t = ${fm(tW)} in die Klammer ein: 1 − ${fm(k)}·${fm(tW)}.`);
    const right = `${c.q} nimmt hier am stärksten ab.`;
    const s4 = step("Was bedeutet die Stelle t_W?", [choiceOf(rng, right, [
      { text: `${c.q} ist hier am größten.`, message: "Der größte Wert liegt bei f′ = 0, nicht bei f″ = 0.", why: "t_W ist die Stelle, an der f′ am kleinsten ist.", next: "Vergleiche mit der Stelle aus f′ = 0.", short: "Das Maximum liegt früher." },
      { text: `${c.q} nimmt hier am stärksten zu.`, message: "Der Wert fällt nach dem Maximum: f′ ist negativ.", why: "Die Rate aus Schritt 3 ist negativ.", next: "Welches Vorzeichen hat die Rate?", short: "Die Rate ist negativ." },
      { text: `${c.q} ist hier am kleinsten.`, message: "Der Wert nähert sich nur dem Grundwert, ein Minimum gibt es nicht.", why: "f″ = 0 gibt die Stelle des stärksten Abfalls an.", next: "Was sagt f″ = 0 über die Steigung?", short: "Kein Minimum." },
    ], 0)], "f″ = 0 beschreibt die Stelle, an der f′ extrem ist.", right, [W("Deutung", right)]);
    return { steps: [s1, s2, s3, s4], context: c.key + "-2" };
  }
  // Stufe 3: exakte Werte, Begründung
  const ex = `${base ? num(base) + "+" : ""}${num(cl(a / k))}/e`;
  const s1 = hr(step("Berechne den größten Wert exakt.", [intro, m`${f}_{\max}=${Tc(ex, [tm(`${base ? num(base) + "+" : ""}${num(cl(a / k))}`, "Der Faktor e^(−k·t) gehört zum Wert.", "Du hast die e-Funktion vergessen.", "Setze t = " + num(tmax) + " in a·t·e^(−kt) ein.", 0)], fv("t"))}`],
    `Das Maximum liegt dort, wo die Klammer 1 − ${k === 1 ? "" : fm(k)}t null wird. Welches t macht die Klammer null?`, dsp(ex), [W("Stelle", "f′ = 0 gibt t = 1/k.", `t=${tx(tmax)}\\,\\text{${c.tt}}`), W("Wert", "In die Funktion einsetzen.", `${f}(${tx(tmax)})=${base ? tx(base) + "+" : ""}${tx(a)}\\cdot ${tx(tmax)}\\cdot e^{-1}=${base ? tx(base) + "+" : ""}\\frac{${tx(cl(a / k))}}{e}\\,${c.ut}`)]),
    `Im Exponenten steht −${fm(k)}·${fm(tmax)}. Berechne zuerst ${fm(a)}·${fm(tmax)} und lass e^(−1) stehen.`);
  const s2 = step("Runde auf eine Nachkommastelle.", [m`${f}_{\max}\approx ${N(maxv, [], { round: 1, unit: c.unit })}`], "Eigener Taschenrechner.", `${fm(r1(maxv))} ${c.unit}`, [W("Näherung", "Mit dem Taschenrechner.", `${f}_{\\max}\\approx ${tx(r1(maxv))}\\,${c.ut}`)]);
  const s3 = hr(step("Welchem Wert nähert sich die Funktion für t → ∞?", [m`\lim_{t\to\infty}${f}(t)=${N(base, [pm(cl(maxv), `Das ist der größte Funktionswert (bei t = ${num(tmax)}), nicht der Grenzwert für t → ∞.`, "Der maximale Wert wird nur einmal erreicht; für t → ∞ geht t·e^(−kt) gegen 0.", "Berechne den Grenzwert für t → ∞.", 0)], { unit: c.unit })}`], "t·e^(−kt) → 0 für t → ∞.", `${fm(base)} ${c.unit}`, [W("Grenzwert", "Die e-Funktion gewinnt gegen t.", `\\lim_{t\\to\\infty}${num(a)}\\,t\\,e^{-${kt(k)}t}=0\\Rightarrow ${f}\\to ${tx(base)}`)]),
    base
      ? `Setze t = 100 ein: Der e-Teil e^(−${fm(k)}·100) wird fast null. Welcher Summand der Angabe bleibt dann übrig?`
      : `Setze t = 100 ein: Der e-Teil e^(−${fm(k)}·100) wird fast null. In der Angabe steht kein weiterer Summand.`);
  const right = `${f}′(t) = ${fm(a)}(1 − ${kt(k)}t)·e^(−${kt(k)}t) ist für t > ${fm(tmax)} negativ, weil 1 − ${kt(k)}t < 0 und e^(−${kt(k)}t) > 0 ist.`;
  const s4 = step(`Begründe, dass ${f} ab t = ${fm(tmax)} ständig abnimmt.`, [choiceOf(rng, right, [
    { text: `${f}″(t) ist für t > ${fm(tmax)} negativ, deshalb nimmt ${f} ab, weil der Graph nach unten gekrümmt ist.`, message: "f″ < 0 beschreibt die Krümmung, nicht das Fallen.", why: "Das Vorzeichen von f′ entscheidet über Zunahme und Abnahme.", next: "Prüfe das Vorzeichen von f′ für t > " + fm(tmax) + ".", short: "f′ entscheidet." },
    { text: `${f}(t) geht für t → ∞ gegen ${fm(base)}, deshalb ist ${f}(t) für t > ${fm(tmax)} immer kleiner als der Höchstwert.`, message: "Der Grenzwert allein begründet kein ständiges Fallen.", why: "Ein Grenzwert sagt nichts über das Vorzeichen von f′.", next: "Prüfe das Vorzeichen von f′.", short: "Das Vorzeichen von f′ zählt." },
    { text: `Der Faktor t wird mit wachsendem t immer größer, deshalb kann ${f}(t) nach dem Maximum nicht mehr wachsen.`, message: "Das allein macht f nicht kleiner: e^(−kt) wird zwar kleiner, entscheidend ist das Produkt.", why: "Beide Faktoren ändern sich.", next: "Betrachte f′ statt der einzelnen Faktoren von f.", short: "Beide Faktoren verändern sich." },
  ], 0)], "Das Vorzeichen von f′ entscheidet über Zunahme und Abnahme.", right, [W("Vorzeichen von f′", "e^(−kt) ist positiv; die Klammer wird negativ.", `1-${kt(k)}t<0\\ \\text{für}\\ t>${tx(tmax)}`)]);
  return { steps: [s1, s2, s3, s4], context: c.key + "-3" };
}
ef3Blocks.push(blk("efgraph-sachkontext", byLevel((_l, r) => sachkontext(r, 1), (_l, r) => sachkontext(r, 2), (_l, r) => sachkontext(r, 3))));

// ===========================================================================
// 2. efgraph-kette-nichtlinear [eA]

const shiftIn = (d: number) => (d === 0 ? "x" : `(x${d > 0 ? "-" : "+"}${ab(d)})`);
const shiftTx = (d: number) => (d === 0 ? "x" : `\\left(x${d > 0 ? "-" : "+"}${tx(ab(d))}\\right)`);
const sgnPick = (rng: Rng, pool: number[]) => pick(rng, pool) * (coin(rng) ? 1 : -1);
const pre = (v: number) => (v === 1 ? "" : v === -1 ? "-" : tx(v));
const preIn = (v: number) => (v === 1 ? "" : v === -1 ? "-" : num(v));
const ART2 = ["Hochpunkt", "Tiefpunkt", "Sattelpunkt"];

function ketteN(rng: Rng, level: 1 | 2 | 3) {
  if (level === 1) {
    const a = sgnPick(rng, [1, 2, 3, 4, 5, 6]), d = pick(rng, [0, 0, 1, -1, 2, -2, 3]);
    const sh = shiftIn(d), shT = shiftTx(d);
    const fTx = `${pre(a)}\\,e^{-${shT}^{2}}`;
    const f1In = `${num(-2 * a)}${sh}e^(-${sh}^2)`;
    const art = a > 0 ? 0 : 1;
    const f1Tex = `${tx(-2 * a)}${shT}\\,e^{-${shT}^{2}}`;
    const s1 = hr(step("Bestimme f′(x).", [{ t: "math", tex: `f(x)=${fTx}` }, m`f'(x)=${T(f1In, [
      tm(`${num(-a)}${sh}e^(-${sh}^2)`, "Die innere Ableitung des Exponenten hat den Faktor 2.", "Beim Ableiten des Exponenten fehlt der Faktor 2.", "Ableitung des Exponenten: Faktor 2 mal die Klammer, mit Minus.", 0, "Die innere Ableitung fehlt zur Hälfte."),
      tm(`${num(a)}e^(-${sh}^2)`, "Kettenregel: Die innere Ableitung des Exponenten kommt als Faktor dazu.", "Du hast e^(…) wie e^x abgeleitet.", "Leite den Exponenten nach x ab.", 0),
    ])}`], "Kettenregel: äußere Ableitung e^(…) bleibt stehen, mal die Ableitung des Exponenten.", dsp(f1In), [W("Kettenregel", "Innere Ableitung von −(x − d)² ist −2(x − d).", `f'(x)=${pre(a)}\\,e^{-${shT}^{2}}\\cdot\\left(-2${shT}\\right)=${f1Tex}`)]),
      `Leite zuerst den Exponenten −${sh}² ab: Das ergibt −2${sh}. Diesen Faktor schreibst du vor den e-Teil.`);
    const s2 = hr(step("Bestimme die Stelle des Extrempunkts.", [m`x_0=${N(d, [pm(-d, "Prüfe das Vorzeichen: Welcher Faktor wird 0?", "Beim Auflösen wurde das Vorzeichen vertauscht.", "Setze den Klammerfaktor gleich 0.", 1)])}`], "e^(…) ist nie 0: Welcher Faktor kann 0 werden?", fm(d), [W("Ansatz", "f′ gleich 0 setzen.", `${tx(-2 * a)}${shT}=0`), W("Auflösen", "", `x_0=${tx(d)}`)]),
      `Der e-Teil wird nie null. Setze deshalb nur den Faktor davor gleich null.`);
    const s3 = hr(step("Wie groß ist der y-Wert des Extrempunkts?", [m`f(x_0)=${N(a, [pm(-a, "Bei x₀ ist der Exponent 0: e^0 = 1.", "Vorzeichenfehler.", "Setze x₀ in f ein: e^0 = 1.", 2)])}`], "Setze x₀ ein: Der Exponent wird 0.", fm(a), [W("Einsetzen", "e^0 = 1.", `f(${tx(d)})=${tx(a)}\\,e^{0}=${tx(a)}`)]),
      `An der Extremstelle wird der Exponent null. Dann hat e^(…) den Wert eins; multipliziere das mit dem Vorfaktor.`);
    const s4 = step("Welche Art von Extrempunkt liegt vor?", [{ t: "choice", options: ART2, answer: [art], mistakes: [0, 1, 2].filter((i) => i !== art).map((i) => ({ option: i, message: i === 2 ? "f′ wechselt bei x₀ das Vorzeichen." : a > 0 ? "Der Funktionswert an der Stelle ist der größte: a ist positiv." : "Der Funktionswert an der Stelle ist der kleinste: a ist negativ.", why: "Das Vorzeichen des Vorfaktors entscheidet: e^(…) ist höchstens 1.", next: "Vergleiche f(x₀) mit den Werten daneben.", row: 2, short: "Das Vorzeichen des Vorfaktors entscheidet." })) }],
      "e^(…) ≤ 1: Das Vorzeichen des Vorfaktors entscheidet.", ART2[art], [W("Vergleich", a > 0 ? "Vorfaktor positiv: e^(…) ≤ 1, also f(x) ≤ f(x₀): Hochpunkt." : "Vorfaktor negativ: f(x) ≥ f(x₀): Tiefpunkt.")]);
    return { steps: [s1, s2, s3, s4], context: "L1" };
  }
  if (level === 2) {
    const a = sgnPick(rng, [1, 2, 3, 4, 5, 6]), d = pick(rng, [0, 0, 1, -1, 2, -2, 3, -3]);
    const sh = shiftIn(d), shT = shiftTx(d);
    const f2In = d === 0 ? `${preIn(a)}(x^2-1)e^(-x^2/2)` : `${preIn(a)}((x-${d})^2-1)e^(-(x-${d})^2/2)`.replace("-(x--", "-(x+").replace("(x--", "(x+");
    const f2InFix = f2In.replace(/\(x-(-\d+)\)/g, (_s, g: string) => `(x+${ab(Number(g))})`).replace(/\(x--/g, "(x+");
    const f2Tex = `${pre(a)}\\left(${shT}^{2}-1\\right)e^{-\\frac{${shT}^{2}}{2}}`;
    const art = a > 0 ? 0 : 1;
    const fTx = `${pre(a)}\\,e^{-\\frac{${shT}^{2}}{2}}`;
    const s1 = hr(step("Bestimme f″(x).", [{ t: "math", tex: `f(x)=${fTx}` }, m`f''(x)=${T(f2InFix, [
      tm(`${preIn(-a)}${sh}e^(-${sh}^2/2)`, "Das ist f′. Leite noch einmal ab.", "Du hast nur einmal abgeleitet.", "Wende die Produktregel auf f′ an.", 0),
      tm(`${preIn(a)}(${sh}^2)e^(-${sh}^2/2)`, "Produktregel: Auch der Faktor vor der e-Funktion wird abgeleitet.", "Der Summand −1 fehlt.", "(u·v)′ = u′·v + u·v′ mit u = −a(x − d).", 0),
    ])}`], "Zuerst f′ mit der Kettenregel, dann noch einmal mit der Produktregel.", dsp(f2InFix), [W("Erste Ableitung", "Kettenregel.", `f'(x)=${pre(-a)}${shT}\\,e^{-\\frac{${shT}^{2}}{2}}`), W("Zweite Ableitung", "Produktregel mit Kettenregel.", `f''(x)=${f2Tex}`)]),
      `Leite f′ = ${preIn(-a)}${sh}·e^(−${sh}²/2) noch einmal ab: Der Faktor ${sh} wird zu 1, der e-Teil bekommt den Faktor −${sh}.`);
    const x1 = d - 1, x2 = d + 1;
    const s2 = hr(step("Bestimme die Wendestellen (x₁ < x₂).", [m`x_1=${N(x1, [pm(d, "Das ist die Extremstelle, nicht eine Wendestelle.", "Du hast f′ = 0 gelöst.", "Löse f″(x) = 0: Das Quadrat in der Klammer muss 1 ergeben.", 1)])},\ x_2=${N(x2, [pm(d, "Das ist die Extremstelle, nicht eine Wendestelle.", "Du hast f′ = 0 gelöst.", "Löse f″(x) = 0: Das Quadrat in der Klammer muss 1 ergeben.", 1)])}`],
      "f″ = 0: Nur der Klammerfaktor kann 0 werden; wann ergibt das Quadrat in ihm 1?", `${fm(x1)}; ${fm(x2)}`, [W("Ansatz", "Nur die Klammer kann 0 werden.", `${shT}^{2}-1=0`), W("Auflösen", "Beide Lösungen angeben.", `x_{1,2}=${tx(d)}\\mp 1`)]),
      `Setze den Klammerfaktor ${sh}² − 1 gleich null. Dann ist das Quadrat der Klammer eins; daraus ergeben sich zwei x-Werte.`);
    const s3 = hr(step("Berechne den y-Wert der Wendepunkte exakt.", [m`y_W=${Tc(`${preIn(a)}e^(-0.5)`, [tm(num(a), "Bei den Wendestellen ist der Exponent −1/2, nicht 0.", "Du hast e^0 gerechnet.", "Setze den Wert des Quadrats (1) in den Exponenten ein.", 2)])}`],
      "An den Wendestellen ist das Quadrat im Exponenten gleich $1$: Setze den Wert in den Exponenten ein.", dsp(`${preIn(a)}e^(-0.5)`), [W("Einsetzen", "(x − d)² = 1.", `f(${tx(x1)})=f(${tx(x2)})=${pre(a)}\\,e^{-\\frac{1}{2}}`)]),
      `Das Quadrat im Exponenten ist 1. Setze 1 in den Exponenten ein und multipliziere mit dem Vorfaktor.`);
    const s4 = step("Welche Art von Extrempunkt hat der Graph an seiner Extremstelle?", [{ t: "choice", options: ART2, answer: [art], mistakes: [0, 1, 2].filter((i) => i !== art).map((i) => ({ option: i, message: i === 2 ? "f′ wechselt bei x = d das Vorzeichen." : a > 0 ? "Bei positivem Vorfaktor liegt dort der größte Funktionswert." : "Bei negativem Vorfaktor liegt dort der kleinste Funktionswert.", why: "e^(…) ≤ 1, das Vorzeichen von a entscheidet.", next: "Vergleiche den Wert an der Extremstelle mit den Werten daneben.", row: 0, short: "Das Vorzeichen des Vorfaktors entscheidet." })) }],
      "e^(…) ≤ 1: Das Vorzeichen des Vorfaktors entscheidet.", ART2[art], [W("Vergleich", a > 0 ? "Der Wert an der Extremstelle ist der größte: Hochpunkt." : "Der Wert an der Extremstelle ist der kleinste: Tiefpunkt.")]);
    return { steps: [s1, s2, s3, s4], context: "L2" };
  }
  const a = sgnPick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), mm = pick(rng, [1, 2, 3]);
  const s2m = cl(2 * mm * mm);
  const exStr = `-x^2/${num(s2m)}`;
  const fTx = `${pre(a)}x\\,e^{-\\frac{x^{2}}{${tx(s2m)}}}`;
  const f1In = `${preIn(a)}(1-x^2/${num(mm * mm)})e^(${exStr})`;
  const f1Tex = `${pre(a)}\\left(1-\\frac{x^{2}}{${tx(mm * mm)}}\\right)e^{-\\frac{x^{2}}{${tx(s2m)}}}`;
  const artAtPlus = a > 0 ? 0 : 1; // bei x = +m
  const artAtMinus = 1 - artAtPlus;
  const val = cl(a * mm);
  const s1 = hr(step("Bestimme f′(x).", [{ t: "math", tex: `f(x)=${fTx}` }, m`f'(x)=${T(f1In, [
    tm(`${preIn(a)}e^(${exStr})`, "Produktregel: Auch e^(…) wird abgeleitet.", "Du hast nur den Faktor x abgeleitet.", "u = a·x, v = e^(−x²/…): beide ableiten.", 0, "Beide Faktoren werden abgeleitet."),
    tm(`${preIn(a)}(1-2x^2/${num(mm * mm)})e^(${exStr})`, "Kettenregel: Der Exponent wird abgeleitet; dabei kommt der Faktor 2x im Zähler.", "Beim Ableiten des Exponenten wurde falsch gerechnet.", "Ableitung des Exponenten ist −2x geteilt durch " + num(s2m) + ".", 0),
  ])}`], "Produktregel mit Kettenregel für die e-Funktion.", dsp(f1In), [W("Produktregel", "u′·v + u·v′; die e-Funktion wird mit der Kettenregel abgeleitet.", `f'(x)=${f1Tex}`)]),
    `Die Ableitung von ${a === 1 ? "x" : `${a === -1 ? "−" : String(a)}x`} ist ${a === -1 ? "−1" : String(a)}. Der e-Teil e^(−x²/${num(s2m)}) bekommt beim Ableiten den Faktor −2x/${num(s2m)}.`);
  const s2 = hr(step("Bestimme die Stellen mit f′(x) = 0 (x₁ < x₂).", [m`x_1=${N(-mm, [pm(mm * mm, "Setze die Klammer gleich 0 und löse nach x² auf.", "Du hast x² statt x eingetragen.", "Ziehe die Wurzel.", 1)])},\ x_2=${N(mm, [pm(mm * mm, "Setze die Klammer gleich 0 und löse nach x² auf.", "Du hast x² statt x eingetragen.", "Ziehe die Wurzel.", 1)])}`],
    "e^(…) ist nie 0: Wann ist die Klammer 0? Es gibt zwei Lösungen.", `${fm(-mm)}; ${fm(mm)}`, [W("Ansatz", "Nur die Klammer kann 0 werden.", `1-\\frac{x^{2}}{${tx(mm * mm)}}=0`), W("Auflösen", "Wurzel ziehen, beide Vorzeichen.", `x=\\pm ${tx(mm)}`)]),
    `Setze den Klammerfaktor gleich null${mm > 1 ? `: x² = ${num(mm * mm)}` : ""}. Ziehe danach die Wurzel.`);
  const s3 = hr(step("Welche Art von Extrempunkt liegt bei x₁ bzw. x₂ vor?", [m`x_1=${tx(-mm)}:\ ${selGap(ART2, artAtMinus)},\quad x_2=${tx(mm)}:\ ${selGap(ART2, artAtPlus)}`],
    "f ist punktsymmetrisch: Die beiden Extrempunkte sind verschiedene Arten. Prüfe das Vorzeichen von f an einer der Stellen.", `${ART2[artAtMinus]} bei ${fm(-mm)}, ${ART2[artAtPlus]} bei ${fm(mm)}`, [W("Vorzeichen", "f(x₂) hat das Vorzeichen von a, f(x₁) das entgegengesetzte; die Funktion ist ungerade.", `f(${tx(mm)})=${tx(val)}\\,e^{-\\frac12}${a > 0 ? ">" : "<"}0`)]),
    `f ist punktsymmetrisch. Prüfe das Vorzeichen von f bei x = ${num(mm)}: ${num(val)}·e^(−1) ist ${val > 0 ? "positiv" : "negativ"}.`);
  const s4 = hr(step("Berechne den y-Wert bei x₂ exakt.", [m`f(x_2)=${Tc(`${num(val)}e^(-0.5)`, [tm(num(val), "Der Exponent ist −1/2, nicht 0.", "Du hast e^0 gerechnet.", "Setze x₂ ein: Der Exponent wird −1/2.", 3)])}`], "Setze x₂ ein: Der Exponent ist −1/2.", dsp(`${num(val)}e^(-0.5)`), [W("Einsetzen", "x = m.", `f(${tx(mm)})=${tx(a)}\\cdot ${tx(mm)}\\,e^{-\\frac{1}{2}}=${exTex(val, -0.5)}`)]),
    `Setze x₂ = ${num(mm)} ein: Im Exponenten steht −${num(mm * mm)}/${num(s2m)}.`);
  const s5 = hr(step("Der Graph ist punktsymmetrisch zum Ursprung. Gib den y-Wert bei x₁ exakt an.", [m`f(x_1)=${Tc(`${num(-val)}e^(-0.5)`, [tm(`${num(val)}e^(-0.5)`, "Bei einer Punktsymmetrie zum Ursprung wechselt das Vorzeichen.", "Du hast den y-Wert von x₂ übernommen.", "f(−x) = −f(x).", 0)])}`], "Punktsymmetrie zum Ursprung heißt f(−x) = −f(x).", dsp(`${num(-val)}e^(-0.5)`), [W("Symmetrie", "f(−x) = −f(x) für ungerade Funktionen.", `f(${tx(-mm)})=-f(${tx(mm)})=${exTex(-val, -0.5)}`)]),
    `Bei Punktsymmetrie zum Ursprung ist f(−x) = −f(x). Der y-Wert bei x₁ ist der negative Wert von x₂.`);
  return { steps: [s1, s2, s3, s4, s5], context: "L3" };
}
ef3Blocks.push(blk("efgraph-kette-nichtlinear", byLevel((_l, r) => ketteN(r, 1), (_l, r) => ketteN(r, 2), (_l, r) => ketteN(r, 3))));

// ===========================================================================
// 3. efgraph-parameter-bedingungen [eA]

function parameterBed(rng: Rng, level: 1 | 2 | 3) {
  if (level === 1) {
    const x0 = pick(rng, [1, 2, 3, 4]), cc = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), L = pick(rng, ["a", "c", "p"]);
    const q = cc * x0;
    const eTex = `e${x0 === 1 ? "" : `^{${x0}}`}`;
    const yTex = `\\frac{${q}}{${eTex}}`;
    const inp = `${x0 === 1 ? "" : x0}${L}/e${x0 === 1 ? "" : `^${x0}`}`;
    const nx = x0 === 1 ? "" : String(x0);
    const s1 = hr(step(`Berechne f(${x0}) in Abhängigkeit von ${L}.`, [{ t: "math", tex: `f(x)=${L}\\,x\\,e^{-x}` }, { t: "math", tex: `P\\left(${x0}\\mid ${yTex}\\right)\\text{ liegt auf dem Graphen}` }, m`f(${x0})=${T(inp, [tm(`${L}/e${x0 === 1 ? "" : `^${x0}`}`, "Der Faktor x = " + x0 + " gehört zum Funktionswert.", "Du hast x vergessen.", "Setze x = " + x0 + " in " + L + "·x·e^(−x) ein.", 0)].filter((x2) => x0 !== 1 || x2.term !== inp), { vars: [L, "x"] })}`],
      `Setze x = ${x0} in den Term ein; e^(−${x0}) = 1/e${x0 === 1 ? "" : "^" + x0}.`, dsp(inp), [W("Einsetzen", `x = ${x0}.`, `f(${x0})=${L}\\cdot ${x0}\\cdot e^{-${x0}}=${nx}${L}\\cdot\\frac{1}{${eTex}}`)]),
      `Setze x = ${x0} ein: ${L}·${x0}·e^(−${x0}) bleibt stehen. Der Faktor e^(−${x0}) wird zu 1/e${x0 === 1 ? "" : "^" + x0}.`);
    const s2 = hr(step(`Bestimme ${L}.`, [m`${nx}${L}\cdot e^{-${x0}}=${yTex}\ \Rightarrow\ ${L}=${N(cc, [pm(q, "Teile noch durch " + x0 + ".", "Du hast den Zähler als " + L + " genommen.", "Vergleiche die Faktoren vor e^(−" + x0 + ").", 0)])}`], "Beide Seiten haben den Faktor e^(−" + x0 + "): Vergleiche die Zahlen davor.", fm(cc), [W("Vergleichen", "Beide Seiten durch e^(−" + x0 + ") teilen.", x0 === 1 ? `${L}=${cc}` : `${nx}${L}=${q}\\Rightarrow ${L}=${cc}`)]),
      `Auf beiden Seiten steht e^(−${x0}). Vergleiche die Zahlen davor: links ${nx}${L}, rechts ${q}.`);
    return { steps: [s1, s2], context: "L1" };
  }
  if (level === 2) {
    const a = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]), xe = pick(rng, [1, 2, 4, 5, 8]), nn0 = pick(rng, [0, 0, 1, 2, -1, 3]);
    const kk = cl(1 / xe);
    const aT = a === 1 ? "" : String(a);
    const s1 = hr(step("Bestimme f′(x) (k bleibt stehen).", [{ t: "math", tex: `f(x)=${a === 1 ? "" : a}x\\,e^{-kx}${nn0 === 0 ? "" : (nn0 < 0 ? "-" : "+") + ab(nn0)}` }, m`f'(x)=${T(`${aT}(1-kx)e^(-kx)`, [tm(`${aT}e^(-kx)`, "Produktregel: Auch e^(−kx) wird abgeleitet.", "Du hast nur x abgeleitet.", "u = a·x, v = e^(−kx).", 0), tm(`${aT}(1+kx)e^(-kx)`, "Die innere Ableitung von −kx ist −k.", "Das Minus wurde nicht mitgenommen.", "e^(−kx) hat die Ableitung −k·e^(−kx).", 0)], { vars: ["x", "k"] })}`],
      `Produktregel mit u = ${a === 1 ? "x" : `${a}x`} und v = e^(−kx).`, `${aT}(1−kx)e^(−kx)`, [W("Produktregel", "u′·v + u·v′.", `f'(x)=${a === 1 ? "" : a}\\left(1-kx\\right)e^{-kx}`)]),
      `Die Ableitung von ${a === 1 ? "x" : `${a}x`} ist ${a}. Der e-Teil e^(−kx) bekommt den Faktor −k.`);
    const s2 = hr(step(`Setze die Stelle x = ${xe} ein: f′(${xe}) in Abhängigkeit von k.`, [m`f'(${xe})=${T(`${aT}(1-${xe === 1 ? "" : xe}k)e^(-${xe === 1 ? "" : xe}k)`, [tm(`${aT}(1-kx)e^(-kx)`, "Setze x = " + xe + " überall ein.", "x steht noch im Term.", "Ersetze x durch " + xe + ".", 1)], { vars: ["k"] })}`],
      `Ersetze x durch ${xe}.`, dsp(`${aT}(1-${xe === 1 ? "" : xe}k)e^(-${xe === 1 ? "" : xe}k)`), [W("Einsetzen", `x = ${xe}.`, `f'(${xe})=${a === 1 ? "" : a}\\left(1-${xe === 1 ? "" : xe}k\\right)e^{-${xe === 1 ? "" : xe}k}`)]),
      `Ersetze im Ergebnis ${aT}(1−kx)e^(−kx) jedes x durch ${xe}. In der Klammer steht dann 1 − ${xe === 1 ? "" : xe}k.`);
    const s3 = hr(step(`Bei x = ${xe} liegt ein Hochpunkt. Bestimme k.`, [m`f'(${xe})=0\ \Rightarrow\ k=${N(kk, [pm(xe, "k ist der Kehrwert von x.", "Du hast x als k eingetragen.", "Löse 1 − " + (xe === 1 ? "" : xe) + "k = 0.", 2)])}`], "e^(…) ist nie 0: Wann ist die Klammer 0?", fm(kk), [W("Ansatz", "Nur die Klammer kann 0 werden.", `1-${xe === 1 ? "" : xe}k=0`), W("Auflösen", "", `k=\\frac{1}{${xe}}=${tx(kk)}`)]),
      `Aus f′(${xe}) = 0 folgt 1 − ${xe === 1 ? "" : xe}k = 0, weil e^(−kx) nie null ist.`);
    return { steps: [s1, s2, s3], context: "L2" };
  }
  const pool = [
    { rIn: "e^(-2)", rTex: "e^{-2}", x1: 2, b: -1, bIn: "-1", exp: true, rv: Math.exp(-2) },
    { rIn: "e^(2)", rTex: "e^{2}", x1: 1, b: 2, bIn: "2", exp: true, rv: Math.exp(2) },
    { rIn: "e", rTex: "e", x1: 1, b: 1, bIn: "1", exp: true, rv: Math.E },
    { rIn: "e^(-1)", rTex: "e^{-1}", x1: 2, b: -0.5, bIn: "-0.5", exp: true, rv: Math.exp(-1) },
    { rIn: "2", rTex: "2", x1: 3, b: Math.log(2) / 3, bIn: "ln(2)/3", exp: false, rv: 2 },
    { rIn: "3", rTex: "3", x1: 2, b: Math.log(3) / 2, bIn: "ln(3)/2", exp: false, rv: 3 },
    { rIn: "4", rTex: "4", x1: 3, b: Math.log(4) / 3, bIn: "ln(4)/3", exp: false, rv: 4 },
    { rIn: "1/2", rTex: "\\frac12", x1: 2, b: -Math.log(2) / 2, bIn: "-ln(2)/2", exp: false, rv: 0.5 },
    { rIn: "e^(-3)", rTex: "e^{-3}", x1: 3, b: -1, bIn: "-1", exp: true, rv: Math.exp(-3) },
    { rIn: "e^(3)", rTex: "e^{3}", x1: 1, b: 3, bIn: "3", exp: true, rv: Math.exp(3) },
    { rIn: "e^(-1)", rTex: "e^{-1}", x1: 1, b: -1, bIn: "-1", exp: true, rv: Math.exp(-1) },
    { rIn: "e^(0.5)", rTex: "e^{0{,}5}", x1: 2, b: 0.25, bIn: "0.25", exp: true, rv: Math.exp(0.5) },
    { rIn: "5", rTex: "5", x1: 4, b: Math.log(5) / 4, bIn: "ln(5)/4", exp: false, rv: 5 },
    { rIn: "1/3", rTex: "\\frac13", x1: 3, b: -Math.log(3) / 3, bIn: "-ln(3)/3", exp: false, rv: 1 / 3 },
  ];
  const it = pick(rng, pool);
  const a = pick(rng, it.rv === 0.5 ? [2, 4, 6, 8, 10] : it.rv === 1 / 3 ? [3, 6, 9, 12] : [2, 3, 4, 5, 6, 7, 8, 9]);
  const yQ = it.exp ? `${a}${it.rTex}` : tx(cl(a * it.rv));
  const s1 = hr(step("Bestimme a mit Hilfe von P.", [{ t: "math", tex: `f(x)=a\\,e^{bx},\\quad P(0\\mid ${tx(a)}),\\quad Q\\left(${it.x1}\\mid ${yQ}\\right)` }, m`a=${N(a, [pm(it.x1, "P liegt bei x = 0: e^0 = 1.", "Du hast die x-Koordinate von Q genommen.", "Setze x = 0 in f ein.", 0)])}`], "Setze x = 0 ein: e^0 = 1.", fm(a), [W("Einsetzen", "x = 0.", `f(0)=a\\,e^{0}=a=${tx(a)}`)]),
    "Bei x = 0 ist e^0 = 1. Damit ist f(0) = a, also a die y-Koordinate von P.");
  const s2 = hr(step("Berechne die Potenz der e-Funktion aus Q.", [m`e^{${it.x1 === 1 ? "" : it.x1}b}=${Tc(it.rIn, [tm(num(cl(a * it.rv)), "Teile durch a: Es bleibt der Quotient.", "Du hast den y-Wert von Q eingetragen.", "f(x₁) = a·e^(b·x₁) nach e^(b·x₁) auflösen.", 1)])}`],
    "Setze Q in a·e^(bx) ein und teile durch a.", dsp(it.rIn), [W("Einsetzen", "Q einsetzen, durch a teilen.", `${tx(a)}\\,e^{${it.x1 === 1 ? "" : it.x1}b}=${yQ}\\Rightarrow e^{${it.x1 === 1 ? "" : it.x1}b}=${it.rTex}`)]),
    `Teile die Gleichung durch ${tx(a)}. Rechts bleibt der y-Wert von Q geteilt durch ${tx(a)}; links bleibt nur der e-Teil.`);
  const s3 = it.x1 === 1 ? step("Bestimme b exakt.", [m`b=${Tc(it.bIn, [tm(it.exp ? String(cl(it.b * it.x1)) : `ln(${it.rIn})`, `Teile den Exponenten noch durch ${it.x1}.`, "Der Faktor " + it.x1 + " vor b fehlt.", "ln anwenden: " + (it.x1 === 1 ? "" : it.x1) + "b = ln(…).", 2)])}`], `In ${it.x1 === 1 ? "e^(b)" : `e^(${it.x1}b)`} steht b im Exponenten. Mit welcher Umkehrung löst du die Gleichung danach auf?`, dsp(it.bIn), [W("Logarithmieren", "ln anwenden.", `${it.x1 === 1 ? "" : it.x1}b=\\ln(${it.rTex})`), W("Auflösen", "", `b=${it.exp ? tx(it.b) : `\\frac{\\ln(${it.rTex === "\\frac12" ? "\\frac12" : it.rTex})}{${it.x1}}`}`)])
    : hr(step("Bestimme b exakt.", [m`b=${Tc(it.bIn, [tm(it.exp ? String(cl(it.b * it.x1)) : `ln(${it.rIn})`, `Teile den Exponenten noch durch ${it.x1}.`, "Der Faktor " + it.x1 + " vor b fehlt.", "ln anwenden: " + (it.x1 === 1 ? "" : it.x1) + "b = ln(…).", 2)])}`], `In ${it.x1 === 1 ? "e^(b)" : `e^(${it.x1}b)`} steht b im Exponenten. Mit welcher Umkehrung löst du die Gleichung danach auf?`, dsp(it.bIn), [W("Logarithmieren", "ln anwenden.", `${it.x1 === 1 ? "" : it.x1}b=\\ln(${it.rTex})`), W("Auflösen", "", `b=${it.exp ? tx(it.b) : `\\frac{\\ln(${it.rTex === "\\frac12" ? "\\frac12" : it.rTex})}{${it.x1}}`}`)]),
      `Nach dem Logarithmieren steht ${it.x1}b = ln(${it.rIn}). Teile danach beide Seiten durch ${it.x1}.`);
  return { steps: [s1, s2, s3], context: "L3" };
}
ef3Blocks.push(blk("efgraph-parameter-bedingungen", byLevel((_l, r) => parameterBed(r, 1), (_l, r) => parameterBed(r, 2), (_l, r) => parameterBed(r, 3))));

// ===========================================================================
// 4. efgraph-dreieck-maximum [eA]

function dreieck(rng: Rng, level: 1 | 2 | 3) {
  const unitFE = "FE";
  if (level === 1) {
    const k = pick(rng, [1, 0.5, 2]), c = pick(rng, [2, 4, 5, 10, 3, 6]), a = pick(rng, [1, 2, 3, 4]);
    const kk = k === 1 ? "" : tx(k);
    const fa = exInput(c * a, -k * a), A = exInput((c * a * a) / 2, -k * a);
    const s1 = hr(step(`Berechne f(${a}) exakt.`, [{ t: "math", tex: `f(x)=${tx(c)}x\\,e^{-${kk}x}` }, { t: "text", parts: [`Das Dreieck hat die Ecken O(0 | 0), Q(${a} | 0) und P(${a} | f(${a})).`] }, m`f(${a})=${Tc(fa, [tm(num(c * a), "Der Faktor e^(−k·x) gehört zum Funktionswert.", "Du hast die e-Funktion vergessen.", "Setze x = " + a + " auch in den Exponenten ein.", 0)])}`],
      `Setze x = ${a} in ${fm(c)}x·e^(−${k === 1 ? "" : fm(k)}x) ein.`, dsp(fa), [W("Einsetzen", `x = ${a}.`, `f(${a})=${tx(c)}\\cdot ${a}\\,e^{-${tx(k)}\\cdot ${a}}=${exTex(c * a, -k * a)}`)]),
      `Setze x = ${a} ein: Der Faktor vor e wird ${fm(c)}·${a} = ${num(c * a)}. Im Exponenten steht −${fm(k)}·${a}.`);
    const s2 = hr(step("Berechne den Flächeninhalt des Dreiecks exakt (in Flächeneinheiten).", [m`A=\frac12\cdot ${a}\cdot f(${a})=${Tc(A, [tm(fa.replace(/^/, `${a}*(`) + ")", "Der Faktor ½ fehlt: A = ½·Grundseite·Höhe.", "Du hast Grundseite mal Höhe gerechnet.", "Die Dreiecksfläche ist ½·g·h.", 0)])}\ \text{${unitFE}}`],
      "Grundseite = " + a + " LE, Höhe = f(" + a + ") LE.", dsp(A), [W("Dreiecksfläche", "A = ½·g·h mit g = " + a + " LE und h = f(" + a + ") LE.", `A=\\frac12\\cdot ${a}\\,\\text{LE}\\cdot f(${a})\\,\\text{LE}=${exTex((c * a * a) / 2, -k * a)}\\,\\text{FE}`)]),
      `Die Grundseite ist ${a}, die Höhe ist f(${a}). Multipliziere beide und halbiere das Ergebnis.`);
    return { steps: [s1, s2], context: "L1" };
  }
  if (level === 2) {
    const k = pick(rng, [1, 0.5, 2, 0.25, 4]), c = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 20]);
    const kk = k === 1 ? "" : tx(k);
    const kIn = k === 1 ? "" : num(k);
    const aOpt = cl(2 / k);
    const s1 = hr(step("Stelle die Zielfunktion A(a) auf.", [{ t: "math", tex: `f(x)=${tx(c)}x\\,e^{-${kk}x},\\quad O(0\\mid 0),\\ Q(a\\mid 0),\\ P(a\\mid f(a))` }, { t: "text", parts: ["Das Dreieck OQP hat den Flächeninhalt A(a) (in Flächeneinheiten); a > 0."] }, m`A(a)=\frac12\cdot a\cdot f(a)=${T(`${num(c / 2)}a^2e^(-${kIn}a)`, [tm(`${num(c)}a^2e^(-${kIn}a)`, "Der Faktor ½ fehlt.", "A = ½·Grundseite·Höhe, nicht Grundseite·Höhe.", "Grundseite a, Höhe f(a).", 0), tm(`${num(c / 2)}ae^(-${kIn}a)`, "Grundseite und Höhe: a · f(a) = a·(c·a·e^(−ka)).", "Der Faktor a aus f(a) wurde nicht mitmultipliziert.", "f(a) = c·a·e^(−k·a).", 0)], { vars: ["a"] })}`],
      "Grundseite a, Höhe f(a): Setze a in den Funktionsterm ein.", dsp(`${num(c / 2)}a^2e^(-${kIn}a)`), [W("Zielfunktion", "A = ½·a·f(a).", `A(a)=\\frac12\\cdot a\\,\\text{LE}\\cdot ${tx(c)}a\\,e^{-${kk}a}\\,\\text{LE}=${tx(c / 2)}a^{2}e^{-${kk}a}\\,\\text{FE}`)]),
      `Die Höhe ist f(a) = ${num(c)}a·e^(−${fm(k)}a). Setze sie an Stelle von f(a) in ½·a·f(a) ein.`);
    const dIn = `(${num(c)}a-${num(cl((c * k) / 2))}a^2)e^(-${kIn}a)`;
    const s2 = hr(step("Bestimme A′(a).", [{ t: "math", tex: `A(a)=${tx(c / 2)}a^{2}e^{-${kk}a}` }, m`A'(a)=${T(dIn, [tm(`${num(c)}ae^(-${kIn}a)`, "Produktregel: Auch e^(−ka) wird abgeleitet.", "Du hast nur a² abgeleitet.", "u = (c/2)·a², v = e^(−ka).", 1), tm(`(${num(c)}a+${num(cl((c * k) / 2))}a^2)e^(-${kIn}a)`, "Die innere Ableitung von −ka ist −k.", "Das Minus wurde nicht mitgenommen.", "e^(−ka) hat die Ableitung −k·e^(−ka).", 1)], { vars: ["a"] })}`],
      "Produktregel: Der Faktor a² und die e-Funktion werden beide abgeleitet.", dsp(dIn), [W("Produktregel", "u′·v + u·v′.", `A'(a)=\\left(${tx(c)}a-${tx(cl((c * k) / 2))}a^{2}\\right)e^{-${kk}a}`)]),
      `Die Ableitung von ${c / 2 === 1 ? "" : fm(c / 2)}a² ist ${num(c)}a. Der e-Teil e^(−ka) bekommt beim Ableiten den Faktor −${fm(k)}.`);
    const s3 = hr(step("Für welches a wird die Fläche am größten?", [m`A'(a)=0\ \Rightarrow\ a=${N(aOpt, [pm(cl(c / ((c * k) / 2)), "Klammere a aus und setze den Rest gleich 0.", "Du hast falsch umgestellt.", "Klammere a aus.", 2), pm(k, "Teile 2 durch den Faktor im Exponenten.", "Du hast den Faktor im Exponenten als a eingetragen.", "Klammere a aus: Wann ist der Rest 0?", 2)])}`], "A′ = 0 : e^(…) ist nie 0, a = 0 ist keine sinnvolle Lösung.", fm(aOpt), [W("Ausklammern", "a ausklammern.", `a\\left(${tx(c)}-${tx(cl((c * k) / 2))}a\\right)=0`), W("Auflösen", "a = 0 entfällt.", `a=${tx(aOpt)}`)]),
      cl((c * k) / 2) === 1
        ? "Nach dem Ausklammern bleibt eine Klammer übrig, die null werden muss. Löse sie nach a auf."
        : `Nach dem Ausklammern bleibt ${num(c)} − ${num(cl((c * k) / 2))}a = 0. Löse das nach a auf.`);
    const Amax = exInput((c * aOpt * aOpt) / 2, -k * aOpt);
    const s4 = hr(step("Berechne die maximale Fläche exakt.", [m`A_{\max}=${Tc(Amax, [tm(num((c * aOpt * aOpt) / 2), "Der Faktor e^(−k·a) gehört zum Wert.", "Du hast die e-Funktion vergessen.", "Setze a = " + fm(aOpt) + " in A ein.", 3)])}\ \text{${unitFE}}`], `Setze a = ${fm(aOpt)} in A(a) ein. Was bleibt im Exponenten von e^(…)?`, dsp(Amax), [W("Einsetzen", "a = " + fm(aOpt) + ".", `A(${tx(aOpt)})=${exTex((c * aOpt * aOpt) / 2, -k * aOpt)}\\,\\text{FE}`)]),
      `Setze a = ${fm(aOpt)} ein: Im Exponenten steht −k·a = −${fm(cl(k * aOpt))}. Berechne zuerst den Wert vor e^(…).`);
    return { steps: [s1, s2, s3, s4], context: "L2" };
  }
  const sq = pick(rng, [1, 4, 9, 16, 25]), c = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 20]);
  const aOpt = Math.sqrt(sq);
  const A0 = `${num(c / 2)}a^2e^(-a^2/${sq})`;
  const exS = sq === 1 ? "e^{-a^{2}}" : `e^{-\\frac{a^{2}}{${sq}}}`;
  const fTex = sq === 1 ? `${tx(c)}x\\,e^{-x^{2}}` : `${tx(c)}x\\,e^{-\\frac{x^{2}}{${sq}}}`;
  const s1 = hr(step("Stelle die Zielfunktion A(a) auf.", [{ t: "math", tex: `f(x)=${fTex},\\quad O(0\\mid 0),\\ Q(a\\mid 0),\\ P(a\\mid f(a))` }, { t: "text", parts: ["Das Dreieck OQP hat den Flächeninhalt A(a) (in Flächeneinheiten); a > 0."] }, m`A(a)=${T(A0, [tm(`${num(c)}a^2e^(-a^2/${sq})`, "Der Faktor ½ fehlt.", "A = ½·Grundseite·Höhe.", "Grundseite a, Höhe f(a).", 0)], { vars: ["a"] })}`], "Grundseite a, Höhe f(a).", dsp(A0), [W("Zielfunktion", "A = ½·a·f(a).", `A(a)=${tx(c / 2)}a^{2}${exS}`)]),
    `Die Höhe ist f(a) = ${num(c)}a·e^(−a²/${sq}). Multipliziere sie mit ½·a.`);
  const dIn = `${num(c)}(a-a^3/${sq})e^(-a^2/${sq})`;
  const s2 = hr(step("Bestimme A′(a).", [{ t: "math", tex: `A(a)=${tx(c / 2)}a^{2}${exS}` }, m`A'(a)=${T(dIn, [tm(`${num(c)}ae^(-a^2/${sq})`, "Produktregel: Auch die e-Funktion wird abgeleitet (Kettenregel).", "Du hast nur a² abgeleitet.", "u = (c/2)a², v = e^(−a²/s).", 1)], { vars: ["a"] })}`], "Produktregel; für v die Kettenregel mit innerer Ableitung −2a/s.", dsp(dIn), [W("Produktregel", "u′·v + u·v′.", `A'(a)=${tx(c)}\\left(a-\\frac{a^{3}}{${sq}}\\right)${exS}`)]),
    `Die Ableitung von ${c / 2 === 1 ? "" : fm(c / 2)}a² ist ${num(c)}a. Der e-Teil bekommt bei der Kettenregel den Faktor −2a/${sq}.`);
  const s3 = hr(step("Für welches a > 0 wird die Fläche am größten?", [m`A'(a)=0\ \Rightarrow\ a=${N(aOpt, [pm(sq, "Klammere a aus und löse nach a² auf.", "Du hast a² als a eingetragen.", "Ziehe die Wurzel.", 1)])}`], "Klammere a aus; a = 0 entfällt.", fm(aOpt), [W("Ausklammern", "a ausklammern.", `a\\left(1-\\frac{a^{2}}{${sq}}\\right)=0`), W("Auflösen", "a > 0.", `a^{2}=${sq}\\Rightarrow a=${tx(aOpt)}`)]),
    `Nach dem Ausklammern bleibt 1 − a²/${sq} = 0. Bringe a² auf die andere Seite.`);
  const Am = exInput((c * sq) / 2, -1);
  const s4 = hr(step("Berechne die maximale Fläche exakt.", [m`A_{\max}=${Tc(Am, [tm(num((c * sq) / 2), "Der Faktor e^(−1) gehört zum Wert.", "Du hast die e-Funktion vergessen.", "Setze a ein: −a²/s = −1.", 3)])}\ \text{${unitFE}}`], "Setze a in A ein: Der Exponent ist −1.", dsp(Am), [W("Einsetzen", "a² = s.", `A(${tx(aOpt)})=${exTex((c * sq) / 2, -1)}\\,\\text{FE}`)]),
    `Setze a = ${num(aOpt)} ein: a² wird ${num(sq)}, der Exponent also −1. Berechne zuerst den Wert vor e^(−1).`);
  return { steps: [s1, s2, s3, s4], context: "L3" };
}
ef3Blocks.push(blk("efgraph-dreieck-maximum", byLevel((_l, r) => dreieck(r, 1), (_l, r) => dreieck(r, 2), (_l, r) => dreieck(r, 3))));

void coin;
void ({} as Step);
