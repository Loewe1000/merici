// Klasse 10 · Kapitel 3 Exponentielle Zusammenhänge, 3.4–3.6 und Streifzug Regression
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md. Formeln als TeX (Formel-Baustein mit \slot-Feldern),
// Graphen im Koordinatensystem (coord.graphs), Exponentialkurve ziehen (coord.draw, kind "exp" mit bAt/snapY),
// Regler ohne Zahl (coord.sliders), Grafik-Kärtchen (choice.cards, match.rightCards), Rundungsvorgabe am Feld (round),
// GeoGebra-Ergebnisse mit Einfügen-Taste (paste, role). Anweisungen sind reiner Text – Formeln stehen im Inhalt.
// Nicht gebaut: wmodell-tabellenkalkulation (Tabellenblatt mit Formelfeld fehlt als Format).

import { join as joinTex, m, texNum, type TexArg } from "@schule/luecken/src/content/math";
import { bestFitError, setCurveWindow } from "@schule/luecken/src/content/formats";
import type { BlockDef, Content, CurveGap, Inline, Level, MathContent, Mistake, Rng, SelectGap, SliderGap, Step, WorkedLine } from "../types";
import {
  $, base, bd, type Base, card, choice, coin, coord, decimals, type Draft, expFit, expFn, expRhsTex, expTex, expTxt, expVal, fixed,
  fmt, hTable, linFit, logb, mathC, mk, NAMES, nearHalf, noisy, num, numR, pick, pickWhere, powTex, ptTexS, r6, randInt, rd, retry,
  sample, sel, shuffle, step, text, valTex, valTxt, wl, yWindow, dotsOf,
} from "./util-k10-k3b";
import { texFixBlocks } from "./util-texfix";

const ALL: Level[] = [1, 2, 3];
const blk = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });
/** wie step, zusätzlich mit zweitem Tipp (hintRetry, nach dem ersten Fehlversuch) */
const step2 = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[], hintRetry?: string): Step =>
  ({ ...step(instruction, content, hint, explanation, worked), ...(hintRetry ? { hintRetry } : {}) });
const FN = ["f", "g", "h", "k"];
/** Wert als Text mit Minus-Zeichen */
const t = (v: number) => fmt(v);
/** Quotient als Text: „12 : 6 = 2“ bzw. „5 : 4 ≈ 1,25“ */
const qTxt = (p: number, q: number) => { const v = p / q; const r = Math.round(v * 100) / 100; return `${fmt(p)} : ${fmt(q)} ${Math.abs(v - r) < 1e-9 ? "=" : "≈"} ${fmt(r)}`; };
const selM = (options: string[], answer: number, wrong: Record<number, string>): SelectGap =>
  sel(options, answer, Object.entries(wrong).filter(([o]) => Number(o) !== answer).map(([o, message]) => ({ option: Number(o), message })));
/** Auswahl mit gemischten Optionen (die richtige steht nicht immer an derselben Stelle); wrong nach ursprünglichem Index */
function selR(rng: Rng, options: string[], answer: number, wrong: Record<number, string>): SelectGap {
  const order = shuffle(rng, options.map((_, i) => i));
  const w: Record<number, string> = {};
  order.forEach((orig, k) => { if (wrong[orig]) w[k] = wrong[orig]; });
  return selM(order.map((i) => options[i]), order.indexOf(answer), w);
}
const okDec = (v: number, max = 4) => { const d = decimals(v); return d !== null && d <= max; };
/** Einsetzen als Text: „f(−1) = 2 · 0,5^(−1) + 3 = 7“ */
function evalTxt(name: string, a: number, b: Base, c: number, x: number): string {
  const aPart = a === 1 ? "" : a === -1 ? "−" : `${t(a)} · `;
  const ex = x < 0 ? `(${t(x)})` : String(x);
  const cPart = c === 0 ? "" : ` ${c < 0 ? "−" : "+"} ${t(Math.abs(c))}`;
  return `${name}(${t(x)}) = ${aPart}${b.txt}^${ex}${cPart} = ${valTxt(r6(a * b.v ** x + c))}`;
}

// ===========================================================================
// 3.4 Exponentialfunktionen

// expfkt-eigenschaften -------------------------------------------------------

const QUADS = ["1. und 2. Quadranten", "1. und 4. Quadranten", "2. und 3. Quadranten", "3. und 4. Quadranten"];

function eigenschaften(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [b, x0] = retry(() => {
      const b = bd(pick(rng, [2, 3, 4, 5, 6, 10, 0.5, 0.25, 0.2, 0.1, 1.5, 2.5, 0.4, 0.8]));
      const x0 = pick(rng, [2, 3, -1, -2]);
      const v = b.v ** x0;
      return okDec(v) && v <= 1000 ? ([b, x0] as const) : null;
    });
    const name = pick(rng, FN);
    const v = r6(b.v ** x0);
    const up = b.v > 1;
    const skip = randInt(rng, 0, 2);
    const vm: Mistake[] = [mk(b.v * x0, "Potenzieren heißt: die Basis mehrmals mit sich selbst multiplizieren – nicht Basis mal Exponent.", "Du hast b · x gerechnet statt bˣ.", "potenz.mal-exponent")];
    if (x0 < 0) vm.push(mk(-(b.v ** -x0), "Ein negativer Exponent macht den Wert nicht negativ – er bedeutet den Kehrwert.", "b⁻ⁿ = 1 : bⁿ, das Ergebnis bleibt positiv.", "potenz.negativ-exponent"));
    return {
      steps: [step2("Ergänze die Eigenschaften des Graphen.", [
        mathC(`${name}(x) = ${powTex(b)}`),
        ...[
          text("Schnittpunkt mit der y-Achse: S(0 | ", num(1, { mistakes: [mk(0, "Setz x = 0 ein: Jede Zahl (außer 0) hoch 0 ergibt 1.", "b⁰ ist 1, nicht 0.", "potenz.null")] }), ")"),
          text("Er nähert sich der Asymptote y = ", num(0, { mistakes: [mk(1, "Die Werte kommen der 0 beliebig nahe – 1 ist nur der Wert bei x = 0.", "Die Asymptote ist die Gerade, der sich der Graph nähert, ohne sie zu erreichen.", "asymptote.eins")] }), "."),
          text("Der Graph verläuft im ", selR(rng, QUADS, 0, { 1: "Kann bˣ negativ werden? Alle Funktionswerte sind positiv.", 2: "Der Graph verläuft rechts und links der y-Achse – aber immer oberhalb der x-Achse.", 3: "Alle Funktionswerte sind positiv – der Graph liegt oberhalb der x-Achse." }), "."),
        ].filter((_, i) => i !== skip),
        text("Der Graph ist ", selR(rng, ["steigend", "fallend"], up ? 0 : 1, { 0: "Die Basis liegt zwischen 0 und 1 – die Werte werden mit jedem Schritt kleiner.", 1: "Die Basis ist größer als 1 – die Werte werden mit jedem Schritt größer." }), "."),
        text(`Es gilt ${name}(x) > 1 für `, selR(rng, ["x > 0", "x < 0", "alle x"], up ? 0 : 1, { 0: "Rechts von der y-Achse werden die Werte bei 0 < b < 1 kleiner als 1.", 1: "Links von der y-Achse werden die Werte bei b > 1 kleiner als 1.", 2: `Bei x = 0 ist ${name}(0) = 1 – also nicht für alle x größer als 1.` }), "."),
        text(`${name}(${t(x0)}) = `, num(v, { mistakes: vm })),
      ], `Vergleiche die Basis ${b.txt} mit 1: Werden die Funktionswerte bei größerem x größer oder kleiner?`,
      `S(0 | 1); ${up ? "steigend, weil b > 1" : "fallend, weil 0 < b < 1"}; Asymptote y = 0; 1. und 2. Quadrant; ${name}(x) > 1 für ${up ? "x > 0" : "x < 0"}; ${name}(${t(x0)}) = ${b.txt}${x0 < 0 ? `^(${t(x0)})` : `^${x0}`} = ${valTxt(v)}`, [
        wl("y-Achse", `${name}(0) = ${b.txt}⁰ = 1, also S(0 | 1).`),
        wl("Monotonie", up ? `b = ${b.txt} > 1: Mit jedem Schritt nach rechts wird der Wert ${b.txt}-mal so groß – der Graph steigt.` : `0 < b = ${b.txt} < 1: Mit jedem Schritt nach rechts wird der Wert kleiner – der Graph fällt.`),
        wl("Asymptote", "bˣ ist immer positiv und kommt der 0 beliebig nahe: Asymptote y = 0, Graph im 1. und 2. Quadranten."),
        wl("Wert", `${name}(${t(x0)}) = ${valTxt(v)}`),
      ], `Setz x = 0 ein und rechne ${b.txt}⁰ aus. Prüfe dann bei x = ${t(x0)}, ob der Wert größer oder kleiner wird.`)],
    };
  }
  if (level === 2) {
    const up = coin(rng);
    const pool = up ? [1.1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 7, 10] : [0.9, 0.8, 0.75, 0.6, 0.5, 0.4, 0.25, 0.2, 0.1];
    const steepFirst = coin(rng);
    // up: steil = großes b; down: schnell fallend = kleines b
    const key = (b: number) => (up ? b : -b); // aufsteigend = flach → steil bzw. langsam → schnell
    const { bs, names, answer } = retry(() => {
      const bs = sample(rng, pool, 4);
      const names = shuffle(rng, FN);
      const order = bs.map((_, i) => i).sort((p, q) => key(bs[p]) - key(bs[q]));
      const answer = steepFirst ? [...order].reverse() : order;
      return answer.every((v, i) => v === i) ? null : { bs, names, order, answer };
    });
    const items = bs.map((b, i) => `$${names[i]}(x) = ${powTex(bd(b))}$`);
    const direction = up ? (steepFirst ? "vom steilsten zum flachsten Anstieg" : "vom flachsten zum steilsten Anstieg") : (steepFirst ? "vom schnellsten zum langsamsten Fallen" : "vom langsamsten zum schnellsten Fallen");
    const sentence: Inline[] = up
      ? ["Je größer die Basis b (b > 1), desto ", selR(rng, ["steiler", "flacher"], 0, { 1: "Vergleiche 2ˣ und 10ˣ bei x = 1: Welcher Wert ist größer?" }), " steigt der Graph für x > 0."]
      : ["Je kleiner die Basis b (0 < b < 1), desto ", selR(rng, ["schneller", "langsamer"], 0, { 1: "Vergleiche 0,5ˣ und 0,1ˣ bei x = 1: Welcher Wert ist kleiner?" }), " fällt der Graph für x > 0."];
    return {
      steps: [step2(`Ordne die Funktionen für x > 0 ${direction}.`, [
        { t: "sort", items, answer, direction, mistakes: [{ order: [...answer].reverse(), message: "Genau umgekehrt – vergleiche die Werte bei x = 1." }] },
        text(...sentence),
      ], `Setz x = 1 in ${names[0]} und ${names[1]} ein: Welcher Wert ist größer?`,
      `${up ? "Je größer b, desto steiler" : "Je kleiner b, desto schneller fällt der Graph"}: ${answer.map((i) => items[i]).join(", ")} (${direction})`, [
        wl("Werte bei x = 1", `Bei x = 1 ist der Funktionswert gleich der Basis: ${bs.map((b, i) => `${names[i]}(1) = ${fmt(b)}`).join(", ")}.`),
        wl("Ordnen", up ? "Je größer b, desto schneller wachsen die Werte – der Graph ist steiler." : "Je kleiner b, desto schneller werden die Werte kleiner – der Graph fällt schneller."),
      ], `Bei x = 1 ist ${names[0]}(1) = ${fmt(bs[0])} und ${names[1]}(1) = ${fmt(bs[1])}. Vergleiche die beiden Werte.`)],
    };
  }
  // Stufe 3: Spiegelung an der y-Achse, f(u + 2) = b² · f(u)
  const b = bd(pick(rng, [2, 3, 4, 5, 10, 1.5, 0.5, 0.2]));
  const inv = base(b.d, b.n);
  const k = randInt(rng, 2, 12);
  const [fn, gn] = sample(rng, FN, 2);
  const b2 = r6(b.v ** 2);
  const plus2 = r6(k * b2);
  const gm: Mistake[] = [mk(-k, "Die Spiegelung an der y-Achse ändert das Vorzeichen von x, nicht das des Funktionswerts.", "g(−u) = (1/b)^(−u) = bᵘ = f(u).", "spiegel.vorzeichen")];
  if (okDec(1 / k)) gm.push(mk(1 / k, "Kehrwert der Basis und negativer Exponent heben sich auf – der Wert bleibt gleich.", "(1/b)^(−u) = bᵘ.", "spiegel.kehrwert"));
  return {
    steps: [step2("Ergänze.", [
      mathC(`${fn}(x) = ${powTex(b)}`),
      mathC(`${gn}(x) = ${powTex(inv)}`),
      text(`Der Graph von ${gn} entsteht aus dem Graphen von ${fn} durch `, selR(rng, ["Spiegelung an der y-Achse", "Spiegelung an der x-Achse", "Verschiebung nach unten"], 0, { 1: "Eine Spiegelung an der x-Achse macht alle Werte negativ – beide Graphen liegen aber oberhalb der x-Achse.", 2: "Beide Graphen gehen durch S(0 | 1) – verschoben ist nichts." }), "."),
      text(`Für eine Stelle u gilt ${fn}(u) = ${k}. Dann ist ${fn}(u + 2) = `, num(plus2, { mistakes: [
        mk(k + 2, "Zwei Schritte nach rechts heißt: zweimal mit der Basis multiplizieren – nicht 2 addieren.", "Du hast 2 addiert.", "exp.addiert"),
        mk(k * b.v * 2, "Zweimal mit b multiplizieren heißt · b², nicht · 2b.", "b · b = b², nicht 2b.", "exp.2b"),
        mk(k + b2, "b² ist ein Faktor – multipliziere.", "Du hast b² addiert.", "exp.b2-addiert"),
      ] }), ` und ${gn}(−u) = `, num(k, { mistakes: gm }), "."),
    ], `Wie ändert sich ${fn}(x), wenn x um 1 größer wird? Setze −u in ${gn} ein und vergleiche mit ${fn}(u).`,
    `Spiegelung an der y-Achse; ${fn}(u + 2) = ${fn}(u) · ${b.txt}² = ${k} · ${fmt(b2)} = ${fmt(plus2)}; ${gn}(−u) = ${fn}(u) = ${k}`, [
      wl("Spiegelung", `${gn}(x) = ${inv.txt}ˣ = ${b.txt}^(−x): Das ist ${fn} an der Stelle −x – der Graph ist an der y-Achse gespiegelt.`),
      wl("Zwei Schritte weiter", `${fn}(u + 2) = ${b.txt}^(u+2) = ${b.txt}ᵘ · ${b.txt}² = ${k} · ${fmt(b2)} = ${fmt(plus2)}`),
      wl("Gespiegelter Wert", `${gn}(−u) = ${b.txt}ᵘ = ${fn}(u) = ${k}`),
    ], `Zwei Schritte nach rechts heißt zweimal mit ${b.txt} multiplizieren, also mit ${b.txt}² = ${fmt(b2)}.`)],
  };
}

// expfkt-basis-punkt ---------------------------------------------------------

function basisPunkt(level: Level, rng: Rng): Draft {
  const [b, x] = retry(() => {
    if (level === 1) {
      const b = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 0.5, 0.2, 0.1, 0.3, 0.4, 0.6]);
      const x = pick(rng, [2, 3, 4]);
      const y = b ** x;
      return okDec(y) && y <= 10000 && !(b >= 7 && x === 4) ? [b, x] : null;
    }
    if (level === 2) { const b = pick(rng, [2, 3, 4, 5, 6, 7, 8, 10, 0.5, 0.25, 0.2, 0.1, 0.4]); const x = pick(rng, [-1, -2, -3, -4]); return b ** -x <= 1000 && b ** x <= 1000 ? [b, x] : null; }
    const b = pick(rng, [1.1, 1.2, 1.3, 1.4, 1.5, 0.9, 0.8, 0.7, 0.6, 1.25, 0.75, 1.05, 0.95]);
    const x = pick(rng, [3, 4, 5, -2, -3]);
    const y = b ** x;
    return okDec(y, 6) ? [b, x] : null;
  });
  const y = r6(b ** x);
  const up = b > 1;
  const name = pick(rng, FN);
  const intro: Content[] = [text(`Der Punkt ${$(ptTexS("P", x, valTex(y)))} liegt auf dem Graphen von ${$(`${name}(x) = b^{x}`)} mit b > 0.`)];
  const wrongChoice = up
    ? (x > 0 ? "Bei x > 0 ist bˣ nur dann größer als 1, wenn b > 1 ist." : "Bei x < 0 und y < 1 wächst die Funktion – also ist b > 1.")
    : (x > 0 ? "Der Wert bei x > 0 ist kleiner als 1 – so etwas passiert nur bei 0 < b < 1." : "Bei x < 0 und y > 1 fällt die Funktion – also ist 0 < b < 1.");
  const rootName = Math.abs(x) === 2 ? "Quadratwurzel" : Math.abs(x) === 3 ? "dritte Wurzel" : `${Math.abs(x)}. Wurzel`;
  /** Wurzelname für den zweiten Tipp ohne Punkt nach der Zahl (sonst zählt der Satzprüfer zwei Sätze) */
  const rootTxt = Math.abs(x) === 2 ? "Quadratwurzel" : Math.abs(x) === 3 ? "dritte Wurzel" : Math.abs(x) === 4 ? "vierte Wurzel" : Math.abs(x) === 5 ? "fünfte Wurzel" : rootName;
  const bm: Mistake[] = [];
  if (x < 0 && okDec(1 / b)) bm.push(mk(1 / b, "Der Exponent ist negativ – du hast den Kehrwert der Basis erwischt.", `b^(${t(x)}) = 1 : b^${-x}. Bestimme erst b^${-x}.`, "basis.kehrwert"));
  if (okDec(y / x) && x > 0) bm.push(mk(y / x, "Teilen durch den Exponenten ist nicht das Gegenstück zum Potenzieren – zieh die Wurzel.", `Aus b^${x} = ${fmt(y)} folgt b = ${rootName} aus ${fmt(y)}.`, "basis.geteilt"));
  const tr = level === 3;
  return {
    intro,
    steps: [
      step("Entscheide ohne Rechnung: Liegt Zunahme oder Abnahme vor?", [
        { t: "choice", options: ["Zunahme (b > 1)", "Abnahme (0 < b < 1)"], answer: [up ? 0 : 1], mistakes: [{ option: up ? 1 : 0, message: wrongChoice }] },
      ], `Vergleiche den y-Wert von P mit 1: Liegt P bei x = ${t(x)} über oder unter dieser Höhe?`,
      `${x > 0 ? "x > 0" : "x < 0"} und y ${y > 1 ? "> 1" : "< 1"}: ${up ? "Zunahme" : "Abnahme"}`, [
        wl("Vergleichswert", "Für jede Basis b gilt b⁰ = 1: Alle Graphen von bˣ gehen durch (0 | 1). Mit diesem Wert vergleichst du den Punkt P.", undefined, ["b⁰ = 1"]),
        wl("Punkt einordnen", `P liegt ${x > 0 ? "rechts" : "links"} der y-Achse (x = ${t(x)}) und ${y > 1 ? "über" : "unter"} der Höhe 1 (y = ${valTxt(y)}).`),
        wl("Schluss", x > 0
          ? (up ? `Nach rechts, von x = 0 bis x = ${t(x)}, wächst der Wert von 1 auf ${valTxt(y)}. Der Graph steigt: Zunahme, b > 1.` : `Nach rechts, von x = 0 bis x = ${t(x)}, sinkt der Wert von 1 auf ${valTxt(y)}. Der Graph fällt: Abnahme, 0 < b < 1.`)
          : (up ? `Nach links, bis x = ${t(x)}, ist der Wert nur ${valTxt(y)} (kleiner als 1). Dann wächst er von links nach rechts: Zunahme, b > 1.` : `Nach links, bis x = ${t(x)}, ist der Wert schon ${valTxt(y)} (größer als 1). Von links nach rechts sinkt er also: Abnahme, 0 < b < 1.`),
          undefined, [up ? "Zunahme (b > 1)" : "Abnahme (0 < b < 1)"]),
      ]),
      step2(tr ? "Berechne die Basis b." : "Berechne die Basis b.", [text("b = ", num(b, { mistakes: bm }))],
        tr
          ? (x < 0 ? `Bilde den Kehrwert der Zahl aus P. Welche Zahl ergibt hoch ${-x} diesen Kehrwert?` : `Welche Zahl ergibt hoch ${x} die Zahl aus P?`)
          : `Welche Zahl ergibt ${x < 0 ? `hoch ${-x} den Kehrwert ${Number.isInteger(y) ? `von ${fmt(y)}` : "der Zahl aus P"}` : `hoch ${x} ${Number.isInteger(y) ? `genau ${fmt(y)}` : "die Zahl aus P"}`}?`,
        `${name}(${t(x)}) = b^${x < 0 ? `(${t(x)})` : x} = ${valTxt(y)} → b = ${fmt(b)}`, [
          wl("Gleichung", `b^${x < 0 ? `(${t(x)})` : x} = ${valTxt(y)}`),
          ...(x < 0 ? [wl("Kehrwert", `Kehrwert von ${valTxt(y)}: b^${-x} = ${valTxt(r6(1 / y))}`)] : []),
          wl("Wurzel", `b = ${rootName} aus ${valTxt(x < 0 ? r6(1 / y) : y)} = ${fmt(b)}`),
        ], x < 0
          ? `Rechne 1 : ${fmt(y)} und zieh daraus die ${rootTxt}.`
          : `Zieh aus ${fmt(y)} die ${rootTxt}, denn b^${x} soll ${fmt(y)} ergeben.`),
    ],
  };
}

// expfkt-graph-zuordnen ------------------------------------------------------

interface ExpF { a: number; b: Base; c: number }
const LET = ["A", "B", "C", "D"];

function graphZuordnen(level: Level, rng: Rng): Draft {
  const win = level === 2 ? { xMin: -3, xMax: 3, yMin: -6, yMax: 6 } : { xMin: -3, xMax: 3, yMin: -3, yMax: 7 };
  const fs: ExpF[] = retry(() => {
    let list: ExpF[];
    if (level === 1) {
      const ups = sample(rng, [1.5, 2, 3, 4], 2).map(bd);
      const downs = sample(rng, [[1, 2], [1, 3], [1, 4], [2, 3]], 2).map(([n, d]) => base(n, d));
      list = [...ups, ...downs].map((b) => ({ a: 1, b, c: 0 }));
    } else if (level === 2) {
      const cands: ExpF[] = [];
      for (const a of [1, -1, 2, -2, 0.5, -0.5, 3, -3]) for (const b of [bd(2), bd(0.5), bd(3)]) cands.push({ a, b, c: 0 });
      list = sample(rng, cands, 4);
      if (list.filter((f) => f.a < 0).length < 2) return null;
    } else {
      const cs = sample(rng, [-2, -1, 1, 2, 3], 4);
      list = cs.map((c) => ({ a: pick(rng, [1, 1, -1, 2]), b: bd(pick(rng, [2, 0.5])), c }));
    }
    const xs = [-2, -1, 0, 1, 2];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      if (Math.max(...xs.map((x) => Math.abs(expVal(list[i].a, list[i].b, list[i].c, x) - expVal(list[j].a, list[j].b, list[j].c, x)))) < 0.9) return null;
    }
    return list;
  });
  const names = shuffle(rng, FN);
  const left = fs.map((f, i) => `$${expTex(names[i], f.a, f.b, f.c)}$`);
  const pos = shuffle(rng, [0, 1, 2, 3]); // Funktion i → Kärtchen pos[i]
  const cards: Content[] = [];
  fs.forEach((f, i) => { cards[pos[i]] = card([{ fn: expFn(f.a, f.b, f.c) }], level === 3 ? { hlines: [{ y: f.c }] } : {}, win); });
  const why = (f: ExpF, g: ExpF): string => {
    if (f.c !== g.c) return `Wo liegt die Asymptote? Bei ${left[fs.indexOf(f)]} liegt sie bei y = ${t(f.c)}.`;
    if (Math.sign(f.a) !== Math.sign(g.a)) return level === 3 ? "Achte auf das Vorzeichen von a: Liegt der Graph über oder unter der Asymptote?" : "Achte auf das Vorzeichen von a: Liegt der Graph über oder unter der x-Achse?";
    if ((f.b.v > 1) !== (g.b.v > 1)) return "Steigt der Graph oder fällt er? Das hängt von b ab.";
    if (f.a === g.a && f.c === g.c) return "Beide gehen durch denselben Punkt auf der y-Achse – vergleiche die Werte bei x = 1 und x = −1.";
    return "Vergleiche den Schnittpunkt mit der y-Achse und den Wert bei x = 1.";
  };
  const mistakes = fs.flatMap((f, i) => fs.map((g, j) => (i === j ? null : { left: i, right: pos[j], message: why(f, g) })).filter((m): m is { left: number; right: number; message: string } => !!m));
  const expl = fs.map((_, i) => `${names[i]} → ${LET[pos[i]]}`).join(", ");
  return {
    steps: [step2("Ordne jeder Funktion ihren Graphen zu.", [
      { t: "match", left, right: LET, answer: pos, rightCards: cards, mistakes },
    ], level === 1 ? `Prüfe bei ${names[0]}: Wird der Wert bei x = 1 größer oder kleiner als 1?` : level === 2 ? `Lies bei ${names[0]} den Startwert a ab: Liegt der Graph über oder unter der x-Achse?` : `Beginne bei ${names[0]}: Wo liegt seine Asymptote, wo schneidet der Graph die y-Achse?`,
    expl, fs.map((f, i) => wl(names[i], `${left[i]}: S(0 | ${t(f.a + f.c)}), ${f.a * (f.b.v - 1) > 0 ? "steigend" : "fallend"}${level === 3 ? `, Asymptote y = ${t(f.c)}` : ""} → ${LET[pos[i]]}`)),
    level === 1 ? `Bei ${names[0]} ist ${names[0]}(1) = ${fmt(r6(fs[0].b.v))}. Vergleiche das mit 1 und mit dem Verlauf der Graphen.`
      : level === 2 ? `Bei ${names[0]} liegt der Startwert bei ${fmt(r6(fs[0].a))}. Vergleiche ihn mit den Startwerten der anderen Graphen.`
        : `Bei ${names[0]} liegt die Asymptote bei y = ${fmt(fs[0].c)}, der Start bei S(0 | ${fmt(r6(fs[0].a + fs[0].c))}).`)],
  };
}

// expfkt-skizzieren ----------------------------------------------------------

function skizzieren(level: Level, rng: Rng): Draft {
  const bases1 = [bd(2), bd(3), bd(4), bd(5), bd(6), bd(7), bd(8), bd(0.5), bd(0.25), bd(0.2), bd(0.4), base(1, 3), base(2, 3), bd(1.5), bd(2.5), bd(3.5)];
  const onGrid = (v: number) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
  const { a, b, c, bAt } = retry(() => {
    const bAt = pick(rng, level === 1 ? [1, 2, 3, -1, -2, -3] : [1, -1, 2]);
    let a = 1, c = 0, b: Base;
    if (level === 1) b = pick(rng, bases1);
    else if (level === 2) { a = pick(rng, [2, 3, -1, -2, 0.5, -0.5, 4, -3]); b = pick(rng, [bd(2), bd(3), bd(0.5), base(1, 3), bd(1.5)]); }
    else { c = pick(rng, [-3, -2, -1, 1, 2, 3]); a = pick(rng, [1, 1, 1, -1, 2]); b = pick(rng, [bd(2), bd(0.5), bd(0.25), bd(3), base(1, 3)]); }
    const vB = a * b.v ** bAt;
    if (!onGrid(vB) || Math.abs(vB) > 9 || Math.abs(vB) < 0.5 || Math.abs(vB - a) < 0.5) return null;
    return { a, b, c, bAt };
  });
  const name = pick(rng, FN);
  const yA = a + c, yB = r6(a * b.v ** bAt + c);
  const [yMin, yMax] = yWindow([yA, yB, c], 1, 6);
  const gap: CurveGap = { gap: "curve", kind: "exp", label: name, answer: { a, b: b.v, c }, snapY: 0.5, ...(bAt !== 1 ? { bAt } : {}) };
  const hint = level === 1 ? `Jede Basis hoch 0 ergibt 1. Für B rechnest du ${b.txt} hoch ${t(bAt)} aus.`
    : level === 2 ? `Der Schnittpunkt mit der y-Achse ist S(0 | a). Für B rechnest du a · ${b.txt} hoch ${t(bAt)} aus.`
      : `Die Asymptote liegt bei y = ${t(c)}. Setz x = ${t(bAt)} in ${a} · ${b.txt}ˣ + ${t(c)} ein.`;
  return {
    steps: [step2(`Skizziere den Graphen: Setz A auf die y-Achse, B bei x = ${t(bAt)} und schieb die Asymptote an ihre Stelle.`, [
      mathC(expTex(name, a, b, c)),
      coord({ xMin: -4, xMax: 4, yMin, yMax }, { draw: [gap] }),
    ], hint, `Asymptote y = ${t(c)}; A(0 | ${t(yA)}); B(${t(bAt)} | ${t(yB)})`, [
      wl("Asymptote", `c = ${t(c)}: Die Asymptote ist y = ${t(c)}.`),
      wl("Punkt A", evalTxt(name, a, b, c, 0)),
      wl("Punkt B", evalTxt(name, a, b, c, bAt)),
    ], `Setz x = 0 ein: ${b.txt}⁰ = 1. Rechne damit jetzt den y-Wert von A aus.`)],
  };
}

// expfkt-streckung -----------------------------------------------------------

function streckung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = pick(rng, [2, 3, 4, 5, 0.5, 0.25, 0.2, 1.5, 2.5, -2, -3, -0.5, -0.25, -4, -1.5, 0.75, -0.75]);
    const b = bd(pick(rng, [2, 3, 0.5, 1.5, 4, 0.25, 0.2, 5, 10]));
    const name = pick(rng, FN);
    const stretch = Math.abs(a) > 1;
    return {
      steps: [step2("Beschreibe den Graphen im Vergleich zum Graphen von y = bˣ.", [
        mathC(`${name}(x) = ${expRhsTex(a, b)} \\qquad y = ${powTex(b)}`),
        text("Schnittpunkt mit der y-Achse: S(0 | ", num(a, { mistakes: [
          mk(1, "Das ist der Schnittpunkt von bˣ allein – hier wird noch mit a multipliziert.", "b⁰ = 1, und dann mal a.", "streck.s-eins"),
          mk(r6(a * b.v), "Das ist der Wert bei x = 1 – setz x = 0 ein.", "Du hast x = 1 eingesetzt.", "streck.x-eins"),
          mk(-a, "Prüfe das Vorzeichen von a.", "a steht mit Vorzeichen vor der Potenz.", "streck.vorzeichen"),
        ] }), ")"),
        text("Der Graph ist in y-Richtung ", selM(["gestreckt", "gestaucht"], stretch ? 0 : 1, { 0: "Bei 0 < |a| < 1 werden alle Werte kleiner – das ist eine Stauchung.", 1: "Bei |a| > 1 werden alle Werte größer – das ist eine Streckung." }),
          " und ", selM(["an der x-Achse gespiegelt", "nicht gespiegelt"], a < 0 ? 0 : 1, { 0: "a ist positiv – die Werte bleiben positiv.", 1: "a ist negativ – alle Funktionswerte wechseln das Vorzeichen." }), "."),
      ], `Vergleiche den Betrag von a = ${t(a)} mit 1: Ist er größer oder kleiner als 1? Was bewirkt das Vorzeichen von a?`,
      `S(0 | ${t(a)}); |a| ${stretch ? "> 1: gestreckt" : "< 1: gestaucht"}; ${a < 0 ? "a < 0: an der x-Achse gespiegelt" : "a > 0: nicht gespiegelt"}`, [
        wl("Schnittpunkt", `${name}(0) = ${t(a)} · ${b.txt}⁰ = ${t(a)} · 1 = ${t(a)}`),
        wl("Streckfaktor", `Jeder Wert von bˣ wird mit ${t(a)} multipliziert: |a| ${stretch ? "> 1 → gestreckt" : "< 1 → gestaucht"}${a < 0 ? ", Minus → an der x-Achse gespiegelt" : ""}.`),
      ], `Bei x = 0 wird die Potenz zu ${b.txt}⁰ = 1. Multipliziere das noch mit der Zahl vor der Potenz.`)],
    };
  }
  if (level === 2) {
    const { a, b, xs } = retry(() => {
      const bv = pick(rng, [2, 3, 4, 0.5, 0.25]);
      const xs = bv === 3 ? [0, 1, 2, 3, 4] : [-2, -1, 0, 1, 2];
      const a = pick(rng, [3, 5, 0.5, -2, -3, 1.5, 2.5, -0.5, 0.25, -4, 6, 10, -1.5]);
      return xs.every((x) => okDec(a * bv ** x) && okDec(bv ** x)) ? { a, b: bd(bv), xs } : null;
    });
    const name = pick(rng, FN);
    const am: Mistake[] = [mk(-a, `Prüfe das Vorzeichen: Haben die Werte von ${name} dasselbe Vorzeichen wie ${b.txt}ˣ?`, "a < 0 heißt: alle Werte sind negativ.", "streck.vorzeichen")];
    if (okDec(1 / a)) am.push(mk(1 / a, `Umgekehrt geteilt: ${name}(x) : ${b.txt}ˣ ergibt a.`, "Du hast bˣ durch f(x) geteilt.", "streck.kehrwert"));
    return {
      steps: [step2("Bestimme den Faktor a so, dass die Funktion zur Tabelle passt.", [
        hTable(["x", ...xs], [[`$y = ${powTex(b)}$`, ...xs.map((x) => r6(b.v ** x))], [`${name}(x)`, ...xs.map((x) => r6(a * b.v ** x))]]),
        { t: "math", tex: `${name}(x) = \\slot{0} \\cdot ${powTex(b)}`, slots: [num(a, { mistakes: am })] },
      ], `Vergleiche die beiden Zeilen: Mit welcher Zahl musst du ${b.txt}ˣ multiplizieren, um ${name}(x) zu erhalten?`,
      `${name}(0) : ${b.txt}⁰ = ${t(a)} : 1 = ${t(a)}, also a = ${t(a)}`, [
        wl("Vergleich", `${name}(x) : ${b.txt}ˣ ist in jeder Spalte gleich, z. B. bei x = ${t(xs[1])}: ${t(r6(a * b.v ** xs[1]))} : ${t(r6(b.v ** xs[1]))} = ${t(a)}.`),
        wl("Faktor", `a = ${t(a)}: ${name}(x) = ${t(a)} · ${b.txt}ˣ`),
      ], `Bei x = ${t(xs[1])} rechnest du ${fmt(r6(a * b.v ** xs[1]))} : ${fmt(r6(b.v ** xs[1]))}. Das Ergebnis ist der Faktor a.`)],
    };
  }
  // Stufe 3: Welche Tabelle gehört zu a · bˣ?
  const xs = [0, 1, 2, 3, 4];
  const { a, b } = retry(() => {
    const a = pick(rng, [2, 3, 4, 5, 10, 20, 50, 64, 80, 100, 160, 200, 300, 1000]);
    const b = pick(rng, [2, 3, 0.5, 1.5, 0.25, 1.2, 0.8]);
    const ys = xs.map((x) => a * b ** x);
    return ys.every((y) => okDec(y, 3) && y <= 5000) ? { a, b: bd(b) } : null;
  });
  const exp = xs.map((x) => r6(a * b.v ** x));
  const d = b.v > 1 ? Math.round((exp[4] - exp[0]) / 4) || 1 : -r6(a / 5);
  const start2 = pick(rng, [a, b.v > 1 ? exp[1] : r6(a * 0.8), r6(a + d)]);
  const lin = xs.map((x) => r6(start2 + d * x));
  const broken = coin(rng);
  const other = broken ? exp.map((y, i) => (i === (b.v > 1 ? 3 : 1) ? r6(y + Math.max(1, Math.round(Math.abs(y) * 0.1))) : y)) : xs.map((x) => r6(a + Math.max(1, Math.round(Math.abs(d) / 3)) * x * x));
  const kinds = shuffle(rng, ["exp", "lin", "other"] as const);
  const rows = { exp, lin, other };
  const ansIdx = kinds.indexOf("exp");
  const name = pick(rng, FN);
  const intro: Content[] = kinds.map((k, i) => hTable(["x", ...xs], [[`Tabelle ${LET[i]}`, ...rows[k]]]));
  const msg = (k: "exp" | "lin" | "other") => (k === "lin" ? "Hier ändert sich der Wert in jedem Schritt um dieselbe Zahl – das ist linear. Prüfe die Quotienten." : broken ? "Prüfe alle Quotienten aufeinanderfolgender Werte – einer passt nicht." : "Hier sind die Quotienten aufeinanderfolgender Werte nicht gleich.");
  const bm: Mistake[] = [];
  if (okDec(1 / b.v)) bm.push(mk(1 / b.v, "Teile den späteren Wert durch den früheren, nicht umgekehrt.", "Du hast den Kehrwert des Faktors.", "faktor.kehrwert"));
  bm.push(mk(r6(exp[1] - exp[0]), "Der Faktor ist ein Quotient, keine Differenz.", "Du hast die Differenz zweier Werte genommen.", "faktor.differenz"));
  return {
    intro,
    steps: [
      step2("Welche Tabelle gehört zu einer Exponentialfunktion f(x) = a · bˣ?", [{
        t: "choice", options: LET.slice(0, 3).map((l) => `Tabelle ${l}`), answer: [ansIdx],
        mistakes: kinds.map((k, i) => (k === "exp" ? null : { option: i, message: msg(k) })).filter((m): m is { option: number; message: string } => !!m),
      }], `Bilde in jeder Tabelle bei x = 1 bis x = 4 die Quotienten. Wo bleiben sie gleich?`,
      `Tabelle ${LET[ansIdx]}: alle Quotienten ${fmt(b.v)}`, [
        wl("Woran man es erkennt", "Bei f(x) = a · bˣ wird der Wert in jedem Schritt mit demselben Faktor b multipliziert. Teilt man einen Wert durch den davor, kommt immer b heraus.", undefined, ["Quotient = späterer Wert : früherer Wert"]),
        wl("Quotienten bilden", "Rechne in jeder Tabelle die Quotienten aufeinanderfolgender Werte aus und vergleiche sie.",
          undefined, kinds.map((k, i) => `Tabelle ${LET[i]}: ${[1, 2, 3, 4].map((j) => qTxt(rows[k][j], rows[k][j - 1])).join(" | ")}`)),
        wl("Entscheidung", `In Tabelle ${LET[ansIdx]} ist jeder Quotient ${fmt(b.v)}: exponentielles Wachstum. In Tabelle ${LET[kinds.indexOf("lin")]} ändert sich der Wert immer um ${fmt(Math.abs(d))} (gleiche Differenz, ungleiche Quotienten): linear. In Tabelle ${LET[kinds.indexOf("other")]} sind die Quotienten nicht alle gleich.`,
          undefined, [`Tabelle ${LET[ansIdx]}`]),
      ], `In Tabelle A sind die ersten beiden Werte ${fmt(rows[kinds[0]][0])} und ${fmt(rows[kinds[0]][1])}. Bilde daraus den Quotienten und prüfe, ob er bei den nächsten Schritten gleich bleibt.`),
      step2("Gib die Funktionsgleichung zu dieser Tabelle an.", [
        { t: "math", tex: `${name}(x) = \\slot{0} \\cdot \\slot{1}^{x}`, slots: [num(a, { mistakes: [mk(exp[1], "Der Startwert a ist der Wert bei x = 0.", "Du hast den Wert bei x = 1 genommen.", "start.x1")] }), num(b.v, { mistakes: bm })] },
      ], `Lies in Tabelle ${LET[ansIdx]} den Wert bei x = 0 ab. Welcher Quotient führt zur zweiten Zeile?`, `${name}(x) = ${fmt(a)} · ${b.txt}ˣ`, [
        wl("Quotienten", `${fmt(exp[1])} : ${fmt(exp[0])} = ${fmt(exp[2])} : ${fmt(exp[1])} = … = ${b.txt}`),
        wl("Startwert", `${name}(0) = ${fmt(a)} = a`),
      ], `Bei x = 0 steht der Startwert ${fmt(exp[0])}. Teile den Wert bei x = 1 durch ${fmt(exp[0])}, dann bleibt der Faktor b übrig.`),
    ],
  };
}

// expfkt-verschiebung --------------------------------------------------------

function verschiebung(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  if (level <= 2) {
    const { a, b, c, x0 } = retry(() => {
      const a = level === 1 ? 1 : pick(rng, [2, 3, -2, 0.5, 4, -1, 1.5, -3]);
      const b = bd(pick(rng, level === 1 ? [2, 3, 4, 0.5, 5] : [2, 0.5, 3, 0.25]));
      const c = pick(rng, [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
      const x0 = pick(rng, [1, 2, -1, 3]);
      return okDec(a * b.v ** x0, 3) && Math.abs(a * b.v ** x0) <= 100 ? { a, b, c, x0 } : null;
    });
    const yTrue = r6(a * b.v ** x0 + c);
    const onIt = coin(rng);
    const yShown = onIt ? yTrue : pickWhere(rng, [r6(a * b.v ** x0 - c), r6(a * b.v ** x0), r6((a * b.v) ** x0 + c), r6(a * b.v * x0 + c)], (v) => Math.abs(v - yTrue) > 1e-9);
    const S = a + c;
    return {
      steps: [step2("Gib die Asymptote und den Schnittpunkt mit der y-Achse an. Prüfe, ob P auf dem Graphen liegt.", [
        mathC(expTex(name, a, b, c)),
        text("Asymptote: y = ", num(c, { mistakes: [mk(-c, "Prüfe das Vorzeichen: Die Asymptote liegt bei y = c.", "Bei + c liegt sie oberhalb, bei − c unterhalb der x-Achse.", "asymptote.vorzeichen"), mk(0, "Der Graph ist um c verschoben – die Asymptote wandert mit.", "Ohne Verschiebung wäre y = 0 die Asymptote.", "asymptote.null")] })),
        text("Schnittpunkt: S(0 | ", num(S, { mistakes: [mk(c, "b⁰ ist 1, nicht 0.", "Du hast die Potenz bei x = 0 als 0 gerechnet.", "s.potenz-null"), mk(a, "Die Verschiebung um c gilt auch für den Schnittpunkt.", "Du hast c vergessen.", "s.ohne-c"), mk(a * b.v + c, "Setz x = 0 ein, nicht x = 1.", "Du hast f(1) berechnet.", "s.x1")] }), ")"),
        text(`${$(ptTexS("P", x0, yShown))} liegt `, selM(["auf dem Graphen", "nicht auf dem Graphen"], onIt ? 0 : 1, { 0: `Setz x = ${t(x0)} ein und vergleiche mit dem y-Wert von P.`, 1: `Setz x = ${t(x0)} ein und rechne genau nach.` }), "."),
      ], `Der Graph nähert sich der waagerechten Geraden y = c. Setz x = 0 für S und x = ${t(x0)} für P ein.`,
      `Asymptote y = ${t(c)}; S(0 | ${t(S)}); ${name}(${t(x0)}) = ${t(yTrue)} → P liegt ${onIt ? "" : "nicht "}auf dem Graphen`, [
        wl("Asymptote", `Verschiebung um ${t(c)}: y = ${t(c)}`),
        wl("Schnittpunkt", evalTxt(name, a, b, c, 0)),
        wl("Punktprobe", `${evalTxt(name, a, b, c, x0)}${onIt ? " – wie bei P" : `, P hat aber y = ${t(yShown)}`}`),
      ], `Für P rechnest du zuerst ${x0 < 0 ? `1 : ${fmt(r6(b.v ** Math.abs(x0)))}` : `${b.txt}^${t(x0)}`} = ${fmt(r6(b.v ** x0))}, dann mal ${t(a)} und ${c < 0 ? "minus" : "plus"} ${t(Math.abs(c))}.`)],
    };
  }
  // Stufe 3: mehrere Punkte testen, Aussage allgemein prüfen
  const { a, b, c } = { a: pick(rng, [2, 3, -2, 0.5, -1]), b: bd(pick(rng, [2, 0.5, 3])), c: pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]) };
  const xs = sample(rng, [-1, 0, 1, 2, 3], 5).sort((p, q) => p - q);
  const nOk = randInt(rng, 2, 3);
  const okSet = new Set(sample(rng, [0, 1, 2, 3, 4], nOk));
  const pts = xs.map((x, i) => {
    const y = r6(a * b.v ** x + c);
    if (okSet.has(i)) return { x, y, ok: true, msg: "" };
    const cands = [
      { v: r6((a * b.v) ** x + c), msg: "Du hast a · b zuerst zusammengerechnet. Erst bˣ, dann mal a." },
      { v: r6(a * b.v ** x - c), msg: "Prüfe das Vorzeichen von c: f(x) = a · bˣ + c." },
      { v: r6(a * b.v ** x), msg: "Hier fehlt die Verschiebung um c: f(x) = a · bˣ + c." },
      { v: r6(a * b.v * x + c), msg: "Im Exponenten steht x: bˣ, nicht b · x." },
      { v: r6(y + 1), msg: "Rechne den Funktionswert genau aus und vergleiche ihn mit dem y-Wert von P." },
    ];
    const w = pickWhere(rng, cands, (cd) => Math.abs(cd.v - y) > 1e-9 && okDec(cd.v));
    return { x, y: w.v, ok: false, msg: w.msg };
  });
  const options = pts.map((p, i) => `P${i + 1}(${t(p.x)} | ${valTxt(p.y)})`);
  // Aussagen über f(x) = a · bˣ + c (a ≠ 0, b > 0, b ≠ 1): immer / nur für a = 1 / nie
  const POOL = [
    { s: "$f(0) = a + c$", ans: 0, why: "$f(0) = a \\cdot b^{0} + c = a \\cdot 1 + c$." },
    { s: "$f(0) = 1 + c$", ans: 1, why: "$f(0) = a \\cdot 1 + c$ – das ist nur für $a = 1$ gleich $1 + c$." },
    { s: "$f(1) = a \\cdot b + c$", ans: 0, why: "$f(1) = a \\cdot b^{1} + c$." },
    { s: "$f(1) = b + c$", ans: 1, why: "$f(1) = a \\cdot b + c$ – das ist nur für $a = 1$ gleich $b + c$." },
    { s: "Die Asymptote ist $y = c$", ans: 0, why: "$a \\cdot b^{x}$ kommt der 0 beliebig nahe, also f(x) dem Wert c." },
    { s: "Der Graph schneidet die y-Achse bei $y = c$", ans: 2, why: "$f(0) = a + c$, und a ist nie 0." },
    { s: "$f(2) = a \\cdot b^{2} + c$", ans: 0, why: "Einsetzen: $f(2) = a \\cdot b^{2} + c$." },
  ];
  const OPTS = ["immer", "nur für a = 1", "nie"];
  const stmts = sample(rng, POOL, 3);
  return {
    steps: [
      step2("Welche Punkte liegen auf dem Graphen? Wähle alle passenden.", [
        mathC(expTex(name, a, b, c)),
        { t: "choice", options, answer: pts.map((p, i) => (p.ok ? i : -1)).filter((i) => i >= 0), multiple: true, mistakes: pts.flatMap((p, i) => (p.ok ? [] : [{ option: i, message: p.msg }])) },
      ], `Setz den ersten x-Wert ${t(pts[0].x)} in die Funktionsgleichung aus der Aufgabe ein.`,
      pts.map((p, i) => `${name}(${t(p.x)}) = ${valTxt(r6(a * b.v ** p.x + c))}${p.ok ? " – liegt drauf" : ` ≠ ${valTxt(p.y)}`} (P${i + 1})`).join("; "), [
        wl("Einsetzen", `Setze den x-Wert jedes Punktes in die Gleichung ein. Rechne erst die Potenz ${b.txt}ˣ, dann mal ${t(a)}, dann + ${t(c)}.`, undefined, pts.map((p) => evalTxt(name, a, b, c, p.x))),
        wl("Vergleichen", "Ein Punkt liegt genau dann auf dem Graphen, wenn der berechnete Funktionswert mit seinem y-Wert übereinstimmt.", undefined,
          pts.map((p, i) => `P${i + 1}: ${name}(${t(p.x)}) = ${valTxt(r6(a * b.v ** p.x + c))}, y-Wert von P${i + 1}: ${valTxt(p.y)} → ${p.ok ? "stimmt, liegt drauf" : "stimmt nicht, liegt nicht drauf"}`)),
        wl("Auswahl", `Auf dem Graphen liegen: ${pts.map((p, i) => (p.ok ? `P${i + 1}` : "")).filter(Boolean).join(", ")}.`),
      ], `Bei P1 ist x = ${t(pts[0].x)}. Dann ist ${b.txt}^${t(pts[0].x)} = ${pts[0].x < 0 ? `1 : ${fmt(r6(b.v ** Math.abs(pts[0].x)))}` : fmt(r6(b.v ** pts[0].x))}, das rechnest du aus, danach noch mal ${t(a)} und ${c < 0 ? "minus" : "plus"} ${t(Math.abs(c))}.`),
      step2("Prüfe die Aussagen allgemein für $f(x) = a \\cdot b^{x} + c$ ($a \\neq 0$, $b > 0$, $b \\neq 1$).", stmts.map((st) =>
        text(`${st.s} – das gilt `, selR(rng, OPTS, st.ans, { 0: "Setz allgemein ein – spielt a eine Rolle?", 1: "Setz allgemein ein: Hängt das Ergebnis von a ab?", 2: "Setz ein – für manche Werte stimmt es." }), ".")),
      `Setz den x-Wert aus ${stmts[0].s} allgemein in a · bˣ + c ein.`,
      stmts.map((st) => `${st.s}: ${OPTS[st.ans]} (${st.why})`).join("; "), [
        wl("Vorgehen", "Setze den x-Wert der Aussage in $f(x) = a \\cdot b^{x} + c$ ein, ohne a, b oder c zu kennen. Wichtig: $b^{0} = 1$ und $b^{1} = b$.", undefined, ["f(x) = a · bˣ + c"]),
        ...stmts.map((st, i) => wl(`Aussage ${i + 1}`, `${st.s} – das gilt **${OPTS[st.ans]}**. ${st.why}`)),
      ], `Nimm a = 2, b = 3 und c = 1. Setz sie in die erste Aussage ein und vergleiche beide Seiten.`),
    ],
  };
}

// expfkt-parameter-ablesen ---------------------------------------------------

const COOL = [
  { what: "Eine Tasse Tee", room: "im Zimmer", unit: "°C" },
  { what: "Eine Suppe", room: "in der Küche", unit: "°C" },
  { what: "Ein Kuchen", room: "auf der Fensterbank", unit: "°C" },
  { what: "Ein Teller Nudeln", room: "auf dem Tisch", unit: "°C" },
];
const WARM = [
  { what: "Ein Glas Saft aus dem Kühlschrank", room: "im Klassenraum", unit: "°C" },
  { what: "Eine Flasche Wasser aus der Kühltasche", room: "auf dem Balkon", unit: "°C" },
  { what: "Ein Joghurt aus dem Kühlschrank", room: "in der Küche", unit: "°C" },
];

function parameterAblesen(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  let a: number, b: number, c: number, intro: Content[], hint: string, context: string | undefined, v = "x", lhs = name;
  let givenLine = "";
  if (level === 1) {
    ({ a, b } = retry(() => { const a = pick(rng, [2, 3, 4, 5, -2, -3, 0.5, 1.5, 10, -4, 6, 8]); const b = pick(rng, [2, 3, 0.5, 1.5, 4, 0.25, 1.2, 0.8, 5, 0.2]); return okDec(a * b, 3) ? { a, b } : null; }));
    c = 0;
    givenLine = `Asymptote y = 0, S(0 | ${valTxt(a)}), ${name}(1) = ${valTxt(r6(a * b))}`;
    intro = [text(`Der Graph von ${name} hat die Asymptote y = 0, schneidet die y-Achse in ${$(ptTexS("S", 0, a))} und es gilt ${$(`${name}(1) = ${texNum(r6(a * b))}`)}.`)];
    hint = `Lies ${name}(0) aus S ab und vergleiche mit ${name}(1): Welcher Faktor führt von x = 0 zu x = 1?`;
  } else if (level === 2) {
    ({ a, b, c } = retry(() => { const a = pick(rng, [2, 3, 4, 5, -2, -3, 6, -4, 8, 0.5]); const b = pick(rng, [2, 3, 0.5, 1.5, 4, 0.25]); const c = pick(rng, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 5]); return okDec(a * b, 3) ? { a, b, c } : null; }));
    givenLine = `Asymptote y = ${t(c)}, S(0 | ${t(a + c)}), ${name}(1) = ${valTxt(r6(a * b + c))}`;
    intro = [text(`Der Graph von ${name} hat die Asymptote ${$(`y = ${texNum(c)}`)}, schneidet die y-Achse in ${$(ptTexS("S", 0, a + c))} und es gilt ${$(`${name}(1) = ${texNum(r6(a * b + c))}`)}.`)];
    hint = `Lies die Asymptote aus der Angabe ab. Wie groß ist der Abstand von S zu ihr, und wie groß bei x = 1?`;
  } else if (coin(rng)) {
    ({ a, b, c } = retry(() => { const a = pick(rng, [1, 2, 3, 4, -1, -2, -3, 0.5, -4]); const b = pick(rng, [2, 3, 0.5, 1.5, 0.25]); const c = pick(rng, [-3, -2, -1, 1, 2, 3]); const yB = a * b + c; return Number.isInteger(a + c) && Number.isInteger(yB) && Math.abs(yB) <= 8 && Math.abs(a * b - a) >= 1 ? { a, b, c } : null; }));
    const [yMin, yMax] = yWindow([a + c, a * b + c, c], 1, 6);
    intro = [text(`Die Punkte A und B liegen auf dem Graphen von ${name}; die gestrichelte Linie ist die Asymptote.`), coord({ xMin: -4, xMax: 4, yMin, yMax }, { graphs: [{ fn: expFn(a, bd(b), c), label: name }], hlines: [{ y: c }], points: [{ at: [0, a + c], label: "A" }, { at: [1, r6(a * b + c)], label: "B" }] })];
    givenLine = `Asymptote y = ${t(c)}, A(0 | ${t(a + c)}), B(1 | ${t(r6(a * b + c))})`;
    hint = `Lies am Graphen von ${name} die Asymptote ab. Wie groß sind die Abstände bei x = 0 und x = 1?`;
    context = "graph";
  } else {
    const warm = coin(rng, 0.35);
    const ctx = pick(rng, warm ? WARM : COOL);
    const R = pick(rng, [18, 19, 20, 21, 22]);
    const T0 = warm ? pick(rng, [4, 5, 6, 7, 8]) : pick(rng, ctx.what.includes("Bad") ? [38, 40, 42] : [70, 75, 80, 85, 90, 95]);
    b = pick(rng, [0.93, 0.94, 0.95, 0.96, 0.97, 0.98]);
    c = R; a = T0 - R;
    const T1 = r6(a * b + c);
    v = "t"; lhs = "T";
    intro = [text(`${ctx.what} hat ${T0} °C und steht ${ctx.room} bei ${R} °C. Nach einer Minute misst man ${fmt(T1)} °C. Die Temperatur nähert sich der Raumtemperatur; die Abweichung ${warm ? "" : "zur Raumtemperatur "}nimmt jede Minute um denselben Faktor ab.`)];
    givenLine = `Grenze ${R} °C, T(0) = ${T0}, T(1) = ${fmt(T1)}`;
    hint = `Wie groß ist T(0) − ${R}? Um welchen Faktor schrumpft dieser Abstand pro Minute?`;
    context = (warm ? "erwaermen: " : "abkuehlen: ") + ctx.what;
  }
  const S = a + c, f1 = r6(a * b + c);
  const am: Mistake[] = c !== 0 ? [mk(S, "Das ist der Schnittpunkt mit der y-Achse – zieh noch c ab.", "S(0 | a + c): Der y-Wert enthält die Verschiebung.", "param.a-plus-c"), mk(-a, "Prüfe das Vorzeichen von a: Liegt der Graph über oder unter der Asymptote?", "Liegt der Graph unterhalb der Asymptote, ist a negativ.", "param.a-vorzeichen")] : [mk(-a, "Prüfe das Vorzeichen von a.", "a ist der Wert bei x = 0.", "param.a-vorzeichen")];
  const bm: Mistake[] = [mk(f1, "Das ist der Funktionswert – b ist der Faktor.", "b = (f(1) − c) : (f(0) − c).", "param.b-wert")];
  if (c !== 0 && S !== 0 && okDec(f1 / S)) bm.push(mk(r6(f1 / S), "Der Faktor gilt für den Abstand zur Asymptote – zieh vorher c ab.", "Du hast f(1) : f(0) gerechnet, ohne c abzuziehen.", "param.b-ohne-c"));
  if (okDec(1 / b)) bm.push(mk(r6(1 / b), "Umgekehrt geteilt – späterer Wert durch früheren.", "Das ist der Kehrwert des Faktors.", "param.b-kehrwert"));
  const cm: Mistake[] = c !== 0 ? [mk(-c, "Prüfe das Vorzeichen von c: Die Asymptote ist y = c.", "c ist genau der y-Wert der Asymptote.", "param.c-vorzeichen")] : [];
  return {
    ...(context ? { context } : {}),
    intro,
    steps: [step2("Stelle die Funktionsgleichung auf.", [
      { t: "math", tex: `${lhs}(${v}) = \\slot{0} \\cdot \\slot{1}^{${v}} + \\slot{2}`, slots: [num(a, { mistakes: am }), num(b, { mistakes: bm }), num(c, { mistakes: cm })] },
    ], hint, expTxt(lhs, a, bd(b), c).replace("(x)", `(${v})`).replace("ˣ", v === "t" ? "ᵗ" : "ˣ"), [
      wl("Gegeben", givenLine),
      wl("c", `Asymptote bzw. Grenze: c = ${t(c)}`),
      wl("a", `a = ${lhs}(0) − c = ${t(S)} − ${fmtPar(c)} = ${t(a)}`),
      wl("b", `b = (${lhs}(1) − c) : (${lhs}(0) − c) = ${fmtPar(r6(f1 - c))} : ${fmtPar(a)} = ${fmt(b)}`),
    ], c === 0
      ? `Die Asymptote ist y = 0, also ist der Abstand bei ${v} = 1 gleich ${t(f1)}. Rechne bei ${v} = 0 genauso und teile den Abstand bei ${v} = 1 durch den Abstand bei ${v} = 0, das ist b.`
      : `Mit ${v === "t" ? `der Raumtemperatur ${t(c)} °C` : `der Asymptote y = ${t(c)}`} ist der Abstand bei ${v} = 1 gleich ${t(f1)} − ${fmtPar(c)}. Rechne bei ${v} = 0 genauso und teile den Abstand bei ${v} = 1 durch den Abstand bei ${v} = 0, das ist b.`)],
  };
}
const fmtPar = (v: number) => (v < 0 ? `(${t(v)})` : t(v));

// expfkt-zwei-punkte ---------------------------------------------------------

const ZWEI_CTX = [
  { id: "bakterien", intro: (y1: number, y2: number) => `In einer Nährlösung werden nach 2 Stunden ${fmt(y1)} Bakterien gezählt, nach 7 Stunden ${fmt(y2)}.`, v: "t", lhs: "N", unit: "Stunden", bs: [1.15, 1.2, 1.25, 1.3], a: [8, 50], d: 0 },
  { id: "algen", intro: (y1: number, y2: number) => `Eine Algenfläche auf einem Teich ist nach 2 Wochen ${fmt(y1)} dm² groß, nach 7 Wochen ${fmt(y2)} dm².`, v: "t", lhs: "A", unit: "Wochen", bs: [1.15, 1.2, 1.25, 1.3, 1.18], a: [8, 50], d: 0 },
  { id: "follower", intro: (y1: number, y2: number) => `Ein Schulpodcast hat nach 2 Monaten ${fmt(y1)} Abonnenten, nach 7 Monaten ${fmt(y2)}.`, v: "t", lhs: "N", unit: "Monaten", bs: [1.08, 1.1, 1.12, 1.15], a: [8, 50], d: 0 },
  { id: "koffein", intro: (y1: number, y2: number) => `Im Blut sind 2 Stunden nach einer Tasse Kaffee noch ${fmt(y1)} mg Koffein, nach 7 Stunden ${fmt(y2)} mg.`, v: "t", lhs: "K", unit: "Stunden", decay: true, bs: [0.85, 0.86, 0.87, 0.88, 0.89], a: [80, 150], d: 1 },
  { id: "medikament", intro: (y1: number, y2: number) => `Von einem Medikament sind nach 2 Stunden noch ${fmt(y1)} mg im Körper, nach 7 Stunden ${fmt(y2)} mg.`, v: "t", lhs: "M", unit: "Stunden", decay: true, bs: [0.8, 0.82, 0.85, 0.88, 0.9], a: [20, 60], d: 0 },
  { id: "wasserlinsen", intro: (y1: number, y2: number) => `Wasserlinsen bedecken in einem Aquarium nach 2 Tagen ${fmt(y1)} cm², nach 7 Tagen ${fmt(y2)} cm².`, v: "t", lhs: "A", unit: "Tagen", bs: [1.1, 1.12, 1.15, 1.08], a: [8, 30], d: 0 },
];

function zweiPunkte(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { a, b } = retry(() => { const a = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 20, 25, 50, 100]); const b = pick(rng, [2, 3, 4, 5, 1.5, 2.5, 0.5, 0.2, 0.25, 0.4, 0.8, 1.2]); return okDec(a * b, 3) ? { a, b } : null; });
    const name = pick(rng, FN);
    const y1 = r6(a * b);
    const bm: Mistake[] = [mk(r6(y1 - a), "Der Faktor ist ein Quotient, keine Differenz.", "Du hast f(1) − f(0) gerechnet.", "faktor.differenz")];
    if (okDec(a / y1)) bm.push(mk(r6(a / y1), "Umgekehrt: f(1) : f(0).", "Das ist der Kehrwert des Faktors.", "faktor.kehrwert"));
    return {
      intro: [text(`Der Graph von ${$(`${name}(x) = a \\cdot b^{x}`)} geht durch ${$(ptTexS("P", 0, a))} und ${$(ptTexS("Q", 1, y1))}.`)],
      steps: [
        step2("Berechne b als Quotient.", [{ t: "math", tex: `b = \\frac{${name}(1)}{${name}(0)} = \\frac{${texNum(y1)}}{${texNum(a)}} = \\slot{0}`, slots: [num(b, { mistakes: bm })] }],
          `Von x = 0 zu x = 1 wird einmal mit b multipliziert. Welcher Faktor führt von ${fmt(a)} zu ${fmt(y1)}?`, `b = ${fmt(y1)} : ${fmt(a)} = ${fmt(b)}`, [
            wl("Die beiden Werte", `Der Graph geht durch P und Q. Setzt man x = 0 und x = 1 in ${name}(x) = a · bˣ ein, kommt a · b⁰ = a und a · b¹ = a · b heraus.`, undefined, [`${name}(0) = a = ${fmt(a)}`, `${name}(1) = a · b = ${fmt(y1)}`]),
            wl("Quotient bilden", "Von x = 0 nach x = 1 wird genau einmal mit b multipliziert. Teilst du den späteren Wert durch den früheren, bleibt b übrig.", undefined, [`b = ${name}(1) : ${name}(0)`, `b = ${fmt(y1)} : ${fmt(a)} = ${fmt(b)}`]),
          ]),
        step2("Gib die Funktionsgleichung an.", [{ t: "math", tex: `${name}(x) = \\slot{0} \\cdot \\slot{1}^{x}`, slots: [num(a, { mistakes: [mk(y1, "a ist der Wert bei x = 0.", "Du hast f(1) als Startwert genommen.", "start.x1")] }), num(b, { mistakes: bm })] }],
          `Setz x = 0 in ${name}(x) = a · bˣ ein.`, `${name}(x) = ${fmt(a)} · ${fmt(b)}ˣ`, [wl("a", `a = ${name}(0) = ${fmt(a)}`), wl("b", `b = ${fmt(b)}`)],
          `Bei x = 0 fällt der Faktor b weg, dann steht in der Gleichung nur noch a.`),
      ],
    };
  }
  if (level === 2) {
    const { a, b } = retry(() => {
      const b = pick(rng, [2, 3, 4, 5, 0.5, 0.2, 1.5, 0.4, 0.25]);
      const a = pick(rng, [1, 2, 3, 4, 5, 6, 8, 10, 16, 20, 32, 50, 64, 100, 0.5]);
      const y1 = a * b, y2 = a * b ** 3;
      return okDec(y1, 3) && okDec(y2, 3) && y2 <= 5000 && y1 !== 1 ? { a, b } : null;
    });
    const name = pick(rng, FN);
    const y1 = r6(a * b), y2 = r6(a * b ** 3), q = r6(b * b);
    return {
      intro: [text(`Der Graph von ${$(`${name}(x) = a \\cdot b^{x}`)} geht durch ${$(ptTexS("P", 1, y1))} und ${$(ptTexS("Q", 3, y2))}.`)],
      steps: [
        step2("Bestimme b.", [{ t: "math", tex: `\\begin{aligned} b^{2} &= \\frac{${name}(3)}{${name}(1)} = \\frac{${texNum(y2)}}{${texNum(y1)}} = \\slot{0} \\\\ b &= \\slot{1} \\end{aligned}`, slots: [
          num(q, { mistakes: [mk(r6(y2 - y1), "Teile, statt zu subtrahieren.", "Der Faktor ergibt sich als Quotient.", "faktor.differenz")] }),
          num(b, { mistakes: [mk(q, "Das ist b² – zieh noch die Wurzel.", "Von x = 1 bis x = 3 sind es zwei Schritte: Der Quotient ist b².", "faktor.b-quadrat"), mk(r6(q / 2), "Halbieren ist nicht Wurzelziehen.", "Aus b² folgt b = √(b²).", "faktor.halbiert")] }),
        ] }], `Vergleiche ${name}(1) und ${name}(3): Wie viele Schritte liegen dazwischen?`, `b² = ${fmt(y2)} : ${fmt(y1)} = ${fmt(q)}, b = √${fmt(q)} = ${fmt(b)}`, [
          wl("Schritte zählen", `Von x = 1 bis x = 3 sind es zwei Schritte, also wird zweimal mit b multipliziert. Der Quotient der beiden Werte ist deshalb b² (nicht b).`, undefined, [`${name}(1) = a · b = ${fmt(y1)}`, `${name}(3) = a · b³ = ${fmt(y2)}`, `${name}(3) : ${name}(1) = b³ : b = b²`]),
          wl("Quotient ausrechnen", "Teile den späteren Wert durch den früheren.", undefined, [`b² = ${fmt(y2)} : ${fmt(y1)} = ${fmt(q)}`]),
          wl("Wurzel ziehen", `Gesucht ist die positive Zahl, die mit sich selbst mal genommen ${fmt(q)} ergibt.`, undefined, [`b = √${fmt(q)} = ${fmt(b)}`]),
        ], `Zwischen x = 1 und x = 3 liegen zwei Schritte, deshalb ist der Quotient b², nicht b.`),
        step2("Bestimme a und vervollständige die Funktionsgleichung.", [{ t: "math", tex: `${name}(x) = \\slot{0} \\cdot ${texNum(b)}^{x}`, slots: [
          num(a, { mistakes: [mk(y1, "f(1) ist nicht der Startwert – teile noch durch b.", "a · b¹ = f(1), also a = f(1) : b.", "start.x1"), mk(r6(y1 * b), "Geh von x = 1 einen Schritt zurück: teilen durch b, nicht multiplizieren.", "a = f(1) : b.", "start.mal")] }),
        ] }], `Setz ${name}(1) = ${fmt(y1)} in a · b = ${fmt(y1)} ein.`, `a = ${fmt(y1)} : ${fmt(b)} = ${fmt(a)}; ${name}(x) = ${fmt(a)} · ${fmt(b)}ˣ`, [
          wl("a", `a · ${fmt(b)} = ${fmt(y1)} → a = ${fmt(a)}`), wl("Gleichung", `${name}(x) = ${fmt(a)} · ${fmt(b)}ˣ`),
        ], `Bei x = 1 ist a · b = ${fmt(y1)}. Teile beide Seiten durch dein b aus dem Schritt davor.`),
      ],
    };
  }
  // Stufe 3: x = 2 und x = 7, Taschenrechner, Sachdaten
  const ctx = pick(rng, ZWEI_CTX);
  const { b, y1, y2, bC } = retry(() => {
    const b = pick(rng, ctx.bs);
    const a = ctx.d ? randInt(rng, ctx.a[0], ctx.a[1]) : randInt(rng, ctx.a[0], ctx.a[1]) * 10;
    const y1 = rd(a * b ** 2, ctx.d), y2 = rd(a * b ** 7, ctx.d);
    const bC = (y2 / y1) ** (1 / 5);
    return Math.abs(bC - b) < 0.002 && !nearHalf(bC) && y2 >= 20 ? { a, b, y1, y2, bC } : null;
  });
  const aR = y1 / b ** 2, aC = y1 / bC ** 2;
  const slack = Math.max(1, Math.ceil(Math.abs(aR - aC)) + 1);
  const { v, lhs } = ctx;
  return {
    context: ctx.id,
    intro: [text(ctx.intro(y1, y2) + ` Die Entwicklung soll durch ${lhs}(t) = a · bᵗ beschrieben werden (t in ${ctx.unit}).`)],
    steps: [
      step2("Bestimme b.", [
        mathC(`b^{5} = \\frac{${lhs}(7)}{${lhs}(2)} = \\frac{${texNum(y2)}}{${texNum(y1)}}`),
        text("b ≈ ", numR(bC, 2, { mistakes: [mk(rd(y2 / y1, 2), "Das ist b⁵ – zieh noch die fünfte Wurzel.", "Von t = 2 bis t = 7 sind es fünf Schritte.", "faktor.b-hoch"), mk(rd((y2 / y1) ** (1 / 7), 2), "Zwischen t = 2 und t = 7 liegen 5 Schritte, nicht 7.", "Du hast die siebte Wurzel gezogen.", "faktor.falsche-wurzel")] })),
      ], `Wie viele Schritte liegen zwischen t = 2 und t = 7? Welchen Exponenten bekommt b dann im Quotienten ${lhs}(7) : ${lhs}(2)?`,
      `b⁵ = ${fmt(y2)} : ${fmt(y1)} ≈ ${fixed(y2 / y1, 4)}; b ≈ ${fixed(bC, 2)}`, [
        wl("Schritte zählen", `Von ${v} = 2 bis ${v} = 7 sind es fünf Schritte. Jeder Schritt multipliziert mit b, also steht im Quotienten b⁵.`, undefined, [`${lhs}(2) = a · b² = ${fmt(y1)}`, `${lhs}(7) = a · b⁷ = ${fmt(y2)}`, `${lhs}(7) : ${lhs}(2) = b⁷ : b² = b⁵`]),
        wl("Quotient ausrechnen", "Teile den späteren Wert durch den früheren.", undefined, [`b⁵ = ${fmt(y2)} : ${fmt(y1)} ≈ ${fixed(y2 / y1, 4)}`]),
        wl("Fünfte Wurzel", "Zieh mit dem Taschenrechner die fünfte Wurzel (Taste ˣ√ oder „hoch 1/5“) und runde auf zwei Nachkommastellen.", undefined, [`b = (${fixed(y2 / y1, 4)})^(1/5) ≈ ${fixed(bC, 2)}`]),
      ], `Von t = 2 bis t = 7 sind es 5 Schritte. ${fmt(y2)} : ${fmt(y1)} ≈ ${fixed(y2 / y1, 4)}, daraus ziehst du die fünfte Wurzel.`),
      step2("Rechne a mit dem gerundeten b aus und gib die Gleichung an. Runde a auf Ganze.", [
        { t: "math", tex: `${lhs}(${v}) = \\slot{0} \\cdot \\slot{1}^{${v}}`, slots: [
          numR(aR, 0, { roundSlack: slack, mistakes: [mk(y1, "Das ist der Wert bei t = 2 – rechne zurück bis t = 0.", "a = N(2) : b².", "start.x2"), mk(Math.round(y1 / b), "Von t = 2 bis t = 0 sind es zwei Schritte – teile durch b².", "Du hast nur einmal durch b geteilt.", "start.einmal")] }),
          numR(bC, 2, {}),
        ] },
      ], `Setz ${lhs}(2) = ${fmt(y1)} in a · b² ein. Teile durch das gerundete b².`, `a = ${fmt(y1)} : ${fixed(b, 2)}² ≈ ${Math.round(aR)}; ${lhs}(t) = ${Math.round(aR)} · ${fixed(b, 2)}ᵗ`, [
        wl("a", `a = ${fmt(y1)} : ${fixed(b, 2)}² ≈ ${Math.round(aR)}`),
        wl("Gleichung", `${lhs}(t) ≈ ${Math.round(aR)} · ${fixed(b, 2)}ᵗ`),
      ], `Quadriere dein gerundetes b: b² ≈ ${fixed(r6(bC * bC), 2)}. Teile ${fmt(y1)} durch diesen Wert.`),
    ],
  };
}

// expfkt-parameter-wirkung ---------------------------------------------------

function parameterWirkung(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  const win = { xMin: -4, xMax: 4, yMin: -6, yMax: 8 };
  if (level === 1) {
    const { b, c, x0 } = retry(() => {
      const b = bd(pick(rng, [2, 3, 0.5]));
      const c = pick(rng, [-4, -3.5, -3, -2.5, -2, -1.5, -1, 1, 1.5, 2, 2.5, 3, 3.5, 4]);
      const x0 = pick(rng, [0, 1, 2, -1]);
      const y = b.v ** x0 + c;
      return Math.abs(y * 2 - Math.round(y * 2)) < 1e-9 && y > win.yMin && y < win.yMax ? { b, c, x0 } : null;
    });
    const y0 = r6(b.v ** x0 + c);
    const slider: SliderGap = { gap: "slider", fn: `${b.fn}^x+p`, min: -4, max: 4, step: 0.5, start: 0, answer: c, label: "c", graphLabel: name, hintHigh: "Der Graph liegt noch zu hoch.", hintLow: "Der Graph liegt noch zu tief.", mistakes: [{ value: -c, message: "Der Graph liegt auf der anderen Seite – andersherum verschieben." }] };
    const bigger = coin(rng);
    const correct = bigger ? "Der Graph wird nach oben verschoben – die Asymptote wandert mit." : "Der Graph wird nach unten verschoben – die Asymptote wandert mit.";
    const wrong = bigger
      ? ["Der Graph wird nach oben verschoben – die Asymptote bleibt y = 0.", "Der Graph wird steiler, der Schnittpunkt mit der y-Achse bleibt gleich.", "Der Graph wird nach rechts verschoben."]
      : ["Der Graph wird nach unten verschoben – die Asymptote bleibt y = 0.", "Der Graph wird flacher, der Schnittpunkt mit der y-Achse bleibt gleich.", "Der Graph wird nach links verschoben."];
    return {
      steps: [
        step2("Stell den Regler c so ein, dass der Graph durch P geht.", [
          mathC(`${name}(x) = ${powTex(b)} + c`),
          coord(win, { points: [{ at: [x0, y0], label: "P" }], sliders: [slider] }),
        ], `P liegt bei x = ${t(x0)} auf der Höhe ${valTxt(y0)}. Welche Gleichung muss für c gelten?`, `c = ${t(c)}: ${name}(${t(x0)}) = ${valTxt(r6(b.v ** x0))} ${c < 0 ? "−" : "+"} ${t(Math.abs(c))} = ${t(y0)}`, [
          wl("Punkt ablesen", `P liegt bei x = ${t(x0)} auf der Höhe y = ${t(y0)}. Der Graph muss dort durch P gehen.`, undefined, [`${name}(${t(x0)}) = ${t(y0)}`]),
          wl("Einsetzen", `Setze x = ${t(x0)} in ${name}(x) = ${b.txt}ˣ + c ein. Die Potenz kannst du ausrechnen, nur c bleibt unbekannt.`, undefined, [`${b.txt}^${x0 < 0 ? `(${t(x0)})` : x0} + c = ${t(y0)}`, `${fmt(r6(b.v ** x0))} + c = ${t(y0)}`]),
          wl("c bestimmen", "Ziehe die Potenz auf beiden Seiten ab.", undefined, [`c = ${t(y0)} − ${fmt(r6(b.v ** x0))} = ${t(c)}`]),
          wl("Regler einstellen", `Stelle c = ${t(c)} ein: Der Graph von ${b.txt}ˣ wird um ${t(Math.abs(c))} nach ${c > 0 ? "oben" : "unten"} verschoben und geht durch P.`),
        ], `Bei x = ${t(x0)} ist ${b.txt}^${x0 < 0 ? `(${t(x0)})` : x0} = ${fmt(r6(b.v ** x0))}. Von dieser Höhe bis ${valTxt(y0)} fehlt nur noch c.`),
        step2(`Was passiert mit dem Graphen, wenn c ${bigger ? "größer" : "kleiner"} wird?`, [choice(rng, correct, wrong, {
          [wrong[0]]: "Schau auf die gestrichelte Linie, der sich der Graph nähert: Bewegt sie sich mit?",
          [wrong[1]]: "Die Form bleibt gleich – schau, wo der Graph die y-Achse schneidet.",
          [wrong[2]]: "c wird zu jedem Funktionswert addiert – das verschiebt in y-Richtung.",
        })], `Vergleiche ${b.txt}ˣ und ${b.txt}ˣ + c: Was ändert sich an jedem Funktionswert?`, correct, [
          wl("Was c tut", `In ${name}(x) = ${b.txt}ˣ + c wird c zu jedem Funktionswert von ${b.txt}ˣ addiert. Das geht in y-Richtung, also nach oben oder unten.`),
          wl("Beispiel", `Bei x = 0 ist ${b.txt}⁰ = 1. Mit c = 0 liegt der Punkt bei 1, ${bigger ? "mit c = 2 bei 3 (höher)" : "mit c = −2 bei −1 (tiefer)"}. So geht es mit jedem Punkt des Graphen.`, undefined, ["c = 0: 1 + 0 = 1", bigger ? "c = 2: 1 + 2 = 3" : "c = −2: 1 + (−2) = −1"]),
          wl("Asymptote", `Die Werte von ${b.txt}ˣ kommen der 0 beliebig nah. Dann bleibt nur noch c übrig: Die Asymptote ist y = c und wandert mit.`),
          wl("Ergebnis", correct),
        ], `Bei x = 0 ist ${b.txt}⁰ = 1. Mit deinem c = ${t(c)} liegt der Punkt bei ${fmt(r6(1 + c))}, also ${c > 0 ? "höher" : "tiefer"} als 1.`),
      ],
    };
  }
  if (level === 2) {
    const { a, b, x0 } = retry(() => {
      const a = pick(rng, [-3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1.5, 2, 2.5, 3]);
      const b = bd(pick(rng, [2, 0.5, 3]));
      const x0 = pick(rng, [0, 1, -1, 2]);
      const y = a * b.v ** x0;
      return Math.abs(y * 2 - Math.round(y * 2)) < 1e-9 && y > win.yMin && y < win.yMax && Math.abs(y - b.v ** x0) >= 1 ? { a, b, x0 } : null;
    });
    const y0 = r6(a * b.v ** x0);
    const slider: SliderGap = { gap: "slider", fn: `p*${b.fn}^x`, min: -3, max: 3, step: 0.5, start: 1, answer: a, label: "a", graphLabel: name, mistakes: [{ value: -a, message: "Der Graph liegt auf der falschen Seite der x-Achse – achte auf das Vorzeichen." }] };
    const EFF = [
      { c: "a > 1", e: "in y-Richtung gestreckt", w: "Alle Funktionswerte werden mit einer Zahl größer als 1 multipliziert, sie werden also größer. Der Graph wird in y-Richtung gestreckt. Das Vorzeichen bleibt, es gibt keine Spiegelung.", ex: "Beispiel a = 2: 2 · b⁰ = 2 statt 1" },
      { c: "0 < a < 1", e: "in y-Richtung gestaucht", w: "Alle Funktionswerte werden mit einer Zahl zwischen 0 und 1 multipliziert, sie werden also kleiner, bleiben aber positiv. Der Graph wird in y-Richtung gestaucht.", ex: "Beispiel a = 0,5: 0,5 · b⁰ = 0,5 statt 1" },
      { c: "a < −1", e: "an der x-Achse gespiegelt und gestreckt", w: "Das Minus macht alle Werte negativ: Spiegelung an der x-Achse. Weil der Betrag von a größer als 1 ist, sind die Werte außerdem weiter von der x-Achse entfernt als vorher: Streckung.", ex: "Beispiel a = −2: −2 · b⁰ = −2 (statt 1)" },
      { c: "−1 < a < 0", e: "an der x-Achse gespiegelt und gestaucht", w: "Das Minus macht alle Werte negativ: Spiegelung an der x-Achse. Weil der Betrag von a kleiner als 1 ist, liegen die Werte näher an der x-Achse als vorher: Stauchung.", ex: "Beispiel a = −0,5: −0,5 · b⁰ = −0,5 (statt 1)" },
      { c: "a = −1", e: "nur an der x-Achse gespiegelt", w: "Mal −1 ändert nur das Vorzeichen, nicht den Abstand zur x-Achse. Der Graph wird nur an der x-Achse gespiegelt, weder gestreckt noch gestaucht.", ex: "a = −1: −1 · b⁰ = −1 (statt 1)" },
    ];
    const chosen = sample(rng, EFF, randInt(rng, 3, 4));
    const right = shuffle(rng, [...EFF.map((x) => x.e), "nach oben verschoben"]);
    const left = chosen.map((x) => x.c);
    const answer = chosen.map((x) => right.indexOf(x.e));
    return {
      steps: [
        step2("Stell den Regler a so ein, dass der Graph durch P geht.", [
          mathC(`${name}(x) = a \\cdot ${powTex(b)}`),
          coord(win, { points: [{ at: [x0, y0], label: "P" }], sliders: [slider] }),
        ], `P liegt bei x = ${t(x0)} auf der Höhe ${valTxt(y0)}. Setz beides in ${name}(x) = a · ${b.txt}ˣ ein: Welche Gleichung für a entsteht?`, `a = ${t(a)}: ${name}(${t(x0)}) = ${t(a)} · ${valTxt(r6(b.v ** x0))} = ${t(y0)}`, [
          wl("Punkt ablesen", `P liegt bei x = ${t(x0)} auf der Höhe y = ${t(y0)}. Der Graph muss dort durch P gehen.`, undefined, [`${name}(${t(x0)}) = ${t(y0)}`]),
          wl("Einsetzen", `Setze x = ${t(x0)} in ${name}(x) = a · ${b.txt}ˣ ein. Die Potenz kannst du ausrechnen, nur a bleibt unbekannt.`, undefined, [`a · ${b.txt}^${x0 < 0 ? `(${t(x0)})` : x0} = ${t(y0)}`, `a · ${fmt(r6(b.v ** x0))} = ${t(y0)}`]),
          wl("a bestimmen", `Teile beide Seiten durch ${fmt(r6(b.v ** x0))}.`, undefined, [`a = ${t(y0)} : ${fmt(r6(b.v ** x0))} = ${t(a)}`]),
          wl("Regler einstellen", `Stelle a = ${t(a)} ein.${a < 0 ? " Weil a negativ ist, liegt der Graph unter der x-Achse." : ""} Der Schnittpunkt mit der y-Achse liegt dann bei ${t(a)}.`),
        ], `Bei x = ${t(x0)} ist ${b.txt}^${x0 < 0 ? `(${t(x0)})` : x0} = ${fmt(r6(b.v ** x0))}. Teile ${valTxt(y0)} durch diesen Wert, dann bleibt a übrig.`),
        step2("Ordne jeder Bedingung für a die passende Wirkung zu (verglichen mit a = 1).", [{
          t: "match", left, right, answer,
          mistakes: chosen.flatMap((x, i) => right.map((_, j) => (j === answer[i] ? null : { left: i, right: j, message: x.c.includes("−") || x.c.includes("< 0") ? "Ein negatives a spiegelt an der x-Achse. Ist |a| größer oder kleiner als 1?" : "Ist a größer oder kleiner als 1? Ein positives a spiegelt nicht und verschiebt nicht." })).filter((m): m is { left: number; right: number; message: string } => !!m)),
        }], `Vergleiche a · ${b.txt}ˣ mit ${b.txt}ˣ. Was ändert das Vorzeichen, was der Betrag von a?`, chosen.map((x) => `${x.c}: ${x.e}`).join("; "), [
          wl("Was a tut", `In ${name}(x) = a · ${b.txt}ˣ wird jeder Funktionswert mit a multipliziert. Das Vorzeichen von a entscheidet über die Spiegelung, der Betrag von a (verglichen mit 1) über Streckung oder Stauchung.`),
          ...chosen.map((x) => wl(x.c, `${x.w} Es wird nicht verschoben.`, undefined, [x.ex])),
        ], `Bei x = 0 ist b⁰ = 1. Setz a = 2 und a = −2 ein und vergleiche die Graphen.`),
      ],
    };
  }
  // Stufe 3: Verschiebung in x-Richtung als Streckung bzw. Stauchung
  const { b, d, k } = retry(() => {
    const bv = pick(rng, [2, 3, 4]);
    const d = pick(rng, bv === 4 ? [-2, -1, 1, 2] : [-3, -2, -1, 1, 2, 3]);
    const k = pick(rng, bv === 4 ? [0, 1] : [0, 1, 2]);
    return d + k <= 4 ? { b: bd(bv), d, k } : null;
  });
  const x0 = d + k, y0 = r6(b.v ** k);
  const slider: SliderGap = { gap: "slider", fn: `${b.fn}^(x-p)`, min: -4, max: 4, step: 1, start: 0, answer: d, label: "d", graphLabel: name, hintHigh: "Der Graph liegt noch zu weit rechts.", hintLow: "Der Graph liegt noch zu weit links.", mistakes: [{ value: -d, message: "Bei x − d wird für positives d nach rechts verschoben, für negatives nach links." }] };
  const pw = r6(b.v ** Math.abs(d));
  const [fn0, fd0] = d > 0 ? [1, pw] : [pw, 1];
  const expTexD = d > 0 ? `x - ${d}` : `x + ${-d}`;
  const expTxtD = d > 0 ? `x − ${d}` : `x + ${-d}`;
  return {
    steps: [
      step2("Stell den Regler d so ein, dass der Graph durch P geht.", [
        mathC(`${name}(x) = ${powTex(b, "x - d")}`),
        coord({ xMin: -3, xMax: 6, yMin: -1, yMax: 10 }, { points: [{ at: [x0, y0], label: "P" }], graphs: [{ fn: `${b.fn}^x`, color: "muted", dashed: true }], sliders: [slider] }),
      ], `Der gestrichelte Graph ist y = ${b.txt}ˣ. Wohin muss er wandern, damit er durch P(${t(x0)} | ${fmt(y0)}) geht?`, `d = ${t(d)}: ${name}(${t(x0)}) = ${b.txt}^${k} = ${fmt(y0)}`, [
        wl("Punkt ablesen", `P liegt bei x = ${t(x0)} auf der Höhe y = ${fmt(y0)}. Der Graph muss dort durch P gehen.`, undefined, [`${name}(${t(x0)}) = ${fmt(y0)}`]),
        wl("Exponent bestimmen", `Zu welchem Exponenten gehört der Wert ${fmt(y0)} bei der Basis ${b.txt}? Probiere aus.`, undefined, [`${b.txt}^${k} = ${fmt(y0)}`]),
        wl("Gleichsetzen", `Der Exponent x − d muss bei x = ${t(x0)} gleich ${k} sein. Setze x = ${t(x0)} ein und löse nach d.`, undefined, [`${t(x0)} − d = ${k}`, `d = ${t(x0)} − ${k} = ${t(d)}`]),
        wl("Regler einstellen", `Stelle d = ${t(d)} ein: Der gestrichelte Graph von ${b.txt}ˣ wird um ${Math.abs(d)} nach ${d > 0 ? "rechts" : "links"} verschoben.`),
      ], `Bei x = ${t(x0)} ist ${b.txt}^${k} = ${fmt(y0)}. Der Exponent x − d muss dort also ${k} ergeben.`),
      step("Schreibe die Verschiebung als Faktor vor der Potenz (als Bruch).", [{
        t: "math", tex: `${powTex(b, expTexD)} = \\frac{\\slot{0}}{\\slot{1}} \\cdot ${powTex(b)}`, slots: [num(fn0), num(fd0)], groups: [{ kind: "frac", num: 0, den: 1, value: [fn0, fd0], reduce: "remark" }],
      }], `Potenzgesetz: ${b.txt}^(${expTxtD}) = ${b.txt}ˣ ${d > 0 ? ":" : "·"} ${b.txt}^${Math.abs(d)}.`, `${b.txt}^(${expTxtD}) = ${d > 0 ? `1/${fmt(pw)}` : `${fmt(pw)}/1`} · ${b.txt}ˣ`, [
        wl("Potenzgesetz", `${b.txt}^(${expTxtD}) = ${b.txt}ˣ ${d > 0 ? ":" : "·"} ${b.txt}^${Math.abs(d)}`),
        wl("Faktor", d > 0 ? `${b.txt}^${d} = ${fmt(pw)}: Die Verschiebung um ${d} nach rechts ist dasselbe wie eine Stauchung mit 1/${fmt(pw)}.` : `${b.txt}^${-d} = ${fmt(pw)}: Die Verschiebung um ${-d} nach links ist dasselbe wie eine Streckung mit ${fmt(pw)} (als Bruch ${fmt(pw)}/1).`),
      ]),
    ],
  };
}

// ===========================================================================
// 3.5 Wachstumsvorgänge modellieren

type Model = "lin" | "exp" | "abn" | "unten" | "oben";
const MODEL_NAME: Record<Model, string> = { lin: "lineares Wachstum", exp: "exponentielles Wachstum", abn: "exponentielle Abnahme", unten: "begrenztes Wachstum (Zunahme)", oben: "begrenztes Wachstum (Abnahme)" };
const SITUATIONS: Record<Model, { id: string; s: string }[]> = {
  lin: [
    { id: "aquarium", s: "In ein Aquarium laufen jede Minute 3 Liter Wasser." },
    { id: "bambus", s: "Ein Bambus wächst jeden Tag um 30 cm." },
    { id: "spardose", s: "Jede Woche kommen 5 € in eine Spardose." },
    { id: "rad", s: "Eine Radfahrerin legt jede Minute 250 m zurück." },
    { id: "schnee", s: "Bei gleichmäßigem Schneefall wird die Schneedecke jede Stunde 2 cm höher." },
  ],
  exp: [
    { id: "bakterien", s: "Eine Bakterienkultur verdoppelt sich jede halbe Stunde." },
    { id: "zinsen", s: "Ein Guthaben wird jedes Jahr mit 3 % verzinst." },
    { id: "seerosen", s: "Die Seerosenfläche auf einem großen See wächst jede Woche um 20 %." },
    { id: "app", s: "Die Zahl der Nutzer einer neuen App steigt jeden Monat um 15 %." },
    { id: "video", s: "Jeder, der ein Video gesehen hat, teilt es am nächsten Tag mit drei Personen." },
  ],
  abn: [
    { id: "auto", s: "Ein Auto verliert jedes Jahr 15 % seines Werts." },
    { id: "medikament", s: "Die Menge eines Medikaments im Blut nimmt jede Stunde um 20 % ab." },
    { id: "iod", s: "Von radioaktivem Iod ist nach jeweils 8 Tagen nur noch die Hälfte da." },
    { id: "licht", s: "In einem See nimmt die Helligkeit je Meter Tiefe um 30 % ab." },
  ],
  unten: [
    { id: "saft", s: "Ein Glas Saft aus dem Kühlschrank erwärmt sich im Zimmer auf Raumtemperatur." },
    { id: "vokabeln", s: "Beim Lernen einer Vokabelliste nähert sich die Zahl der gekonnten Wörter der Zahl aller Wörter." },
    { id: "akku", s: "Ein Akku lädt anfangs schnell, dann immer langsamer bis 100 %." },
    { id: "geruecht", s: "Die Zahl der Kinder einer Schule, die von einem Gerücht gehört haben, nähert sich der Schülerzahl – zuletzt immer langsamer." },
  ],
  oben: [
    { id: "tee", s: "Heißer Tee kühlt im Zimmer auf Raumtemperatur ab." },
    { id: "ofen", s: "Ein Backofen kühlt nach dem Ausschalten auf Küchentemperatur ab." },
    { id: "pizza", s: "Eine Pizza aus dem Ofen kühlt auf dem Tisch ab." },
  ],
};
const MODEL_FN: Record<Model, string> = { lin: "0.9*x+0.5", exp: "0.5*1.55^x", abn: "7*0.65^x", unten: "7-6.5*0.6^x", oben: "1.5+6*0.6^x" };
const MODEL_WHY: Record<Model, string> = {
  lin: "In gleichen Zeitschritten kommt immer derselbe Betrag dazu – eine Gerade.",
  exp: "In gleichen Zeitschritten wird mit demselben Faktor (> 1) multipliziert – die Kurve wird immer steiler.",
  abn: "In gleichen Zeitschritten wird mit demselben Faktor (< 1) multipliziert – die Kurve fällt immer flacher zur x-Achse.",
  unten: "Der Bestand steigt, aber immer langsamer, weil er sich einer Grenze nähert.",
  oben: "Der Bestand fällt, aber immer langsamer, weil er sich einer Grenze oberhalb von 0 nähert.",
};
const modelCard = (m: Model): Content => card([{ fn: MODEL_FN[m] }], { xLabel: "Zeit", yLabel: "Bestand" }, { xMin: 0, xMax: 6, yMin: 0, yMax: 8 });

function artZuordnen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const models: Model[] = level === 1 ? sample(rng, ["lin", "exp", pick(rng, ["unten", "oben"] as Model[]), "abn"] as Model[], 3) : shuffle(rng, ["unten", "oben", "exp", "abn"] as Model[]);
    const sits = models.map((m) => pick(rng, SITUATIONS[m]));
    const pos = shuffle(rng, models.map((_, i) => i));
    const cards: Content[] = [];
    models.forEach((m, i) => { cards[pos[i]] = modelCard(m); });
    const names = LET.slice(0, models.length);
    const nameOpts = shuffle(rng, [...new Set([...models, ...(level === 1 ? [pick(rng, (["lin", "exp", "abn", "unten", "oben"] as Model[]).filter((m) => !models.includes(m)))] : ["lin" as Model])])]);
    const mis = (i: number, j: number) => ({ left: i, right: pos[j], message: `Passt der Verlauf? ${MODEL_WHY[models[i]]}` });
    return {
      context: sits.map((s) => s.id).sort().join("+"),
      intro: sits.map((s, i) => text(`${i + 1}. ${s.s}`)),
      steps: [
        step2("Ordne jeder Situation den passenden Graphen zu.", [
          { t: "match", left: sits.map((_, i) => `Situation ${i + 1}`), right: names, answer: pos, rightCards: cards, mistakes: models.flatMap((_, i) => models.map((__, j) => (i === j ? null : mis(i, j))).filter((m): m is { left: number; right: number; message: string } => !!m)) },
        ], "Kommt in gleichen Zeitschritten derselbe Betrag dazu, wird mit demselben Faktor multipliziert, oder nähert sich der Bestand einer Grenze?",
        models.map((m, i) => `Situation ${i + 1} → ${names[pos[i]]} (${MODEL_NAME[m]})`).join("; "),
        models.map((m, i) => wl(`Situation ${i + 1}`, MODEL_WHY[m])), level === 1
          ? `Nimm Situation 1 und überlege, was nach 1, 2 und 3 Zeitschritten passiert. Kommt jedes Mal derselbe Betrag dazu oder weg, wird jedes Mal mit derselben Zahl multipliziert, oder werden die Änderungen immer kleiner?`
          : `Überlege bei Situation 1, was nach dem ersten, zweiten und dritten Zeitschritt passiert. Wird der Wert immer größer oder immer kleiner und nähert sich dabei der 0, ist es exponentiell. Begrenzt ist es nur, wenn der Wert bei einer festen Höhe über 0 stehen bleibt.`),
        step2("Gib zu jeder Situation das Wachstumsmodell an.", [
          { t: "match", left: sits.map((_, i) => `Situation ${i + 1}`), right: nameOpts.map((m) => MODEL_NAME[m]), answer: models.map((m) => nameOpts.indexOf(m)),
            mistakes: models.flatMap((m, i) => nameOpts.map((o, j) => (o === m ? null : { left: i, right: j, message: MODEL_WHY[m] })).filter((x): x is { left: number; right: number; message: string } => !!x)) },
        ], `Vergleiche den Graphen ${names[pos[0]]} bei x = 1 mit den Modellen: Wird die Kurve gerade, immer steiler, immer flacher oder fällt sie gleichmäßig?`, models.map((m, i) => `Situation ${i + 1}: ${MODEL_NAME[m]}`).join("; "),
        models.map((m, i) => wl(`Situation ${i + 1}`, `Der zugeordnete Graph ${names[pos[i]]} zeigt: ${MODEL_NAME[m]}. ${MODEL_WHY[m]}`)), `Vergleiche bei Graph ${names[pos[0]]} zwei gleiche Zeitschritte. Bleibt der Betrag gleich, wächst er mit festem Faktor, oder nähert er sich einer Grenze?`),
      ],
    };
  }
  // Stufe 3: Punktwolke – oft S-förmig (nur abschnittsweise), sonst ein Modell
  const LOGI = [
    { id: "sonnenblume", s: "Höhe einer Sonnenblume (Zeit in Wochen)", G: 7, y: "Höhe in dm" },
    { id: "seerosen-teich", s: "Mit Seerosen bedeckte Fläche eines kleinen Teichs (Zeit in Wochen)", G: 6, y: "Fläche in 10 m²" },
    { id: "geruecht", s: "Kinder einer Schule, die von einem Gerücht gehört haben (Zeit in Tagen)", G: 7, y: "Anzahl in 100" },
    { id: "kaninchen", s: "Kaninchen auf einer kleinen Insel (Zeit in Jahren)", G: 6.5, y: "Anzahl in 100" },
    { id: "hefe", s: "Hefezellen in einem Glas Nährlösung (Zeit in Stunden)", G: 7, y: "Anzahl in Mio." },
    { id: "handy", s: "Anteil der Haushalte mit einem neuen Gerät (Zeit in Jahren)", G: 6, y: "Anteil in 10 %" },
  ];
  const ctx = pick(rng, LOGI);
  const sShape = coin(rng, 0.5);
  const kind: Model | "s" = sShape ? "s" : pick(rng, ["exp", "unten", "lin"] as Model[]);
  const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const G = ctx.G, r = pick(rng, [0.9, 1, 1.1]), mid = pick(rng, [4, 4.5, 5]);
  const f = (x: number) => kind === "s" ? G / (1 + Math.exp(-r * (x - mid))) : kind === "exp" ? 0.3 * 1.35 ** x : kind === "unten" ? G - (G - 0.3) * 0.72 ** x : 0.3 + 0.6 * x;
  const ys = xs.map((x) => Math.max(0.05, rd(f(x) + 0.15 * (2 * rng() - 1), 2)));
  const opts0 = ["exponentielles Wachstum", "begrenztes Wachstum", "lineares Wachstum", "keines vollständig – nur abschnittsweise"];
  const ans0 = kind === "s" ? 3 : kind === "exp" ? 0 : kind === "unten" ? 1 : 2;
  const perm = shuffle(rng, [0, 1, 2, 3]);
  const opts = perm.map((i) => opts0[i]);
  const ans = perm.indexOf(ans0);
  const why: Record<number, string> = {
    0: kind === "s" ? "Am Anfang passt das – aber am Ende wird die Kurve wieder flacher." : "Die Kurve wird nicht immer steiler.",
    1: kind === "s" ? "Am Ende passt das – aber am Anfang wird die Kurve erst steiler." : "Die Kurve wird am Ende nicht flacher.",
    2: "Die Punkte liegen nicht auf einer Geraden.",
    3: "Ein einziges Modell passt hier über den ganzen Zeitraum gut – welches?",
  };
  const whyP: Record<number, string> = {};
  perm.forEach((orig, k) => { whyP[k] = why[orig]; });
  return {
    context: ctx.id,
    intro: [text(`Die Punkte zeigen Messwerte: ${ctx.s}.`), coord({ xMin: 0, xMax: 10, yMin: 0, yMax: 8 }, { dots: dotsOf(xs, ys), xLabel: "Zeit", yLabel: ctx.y })],
    steps: [step2("Welches Modell beschreibt die Messwerte über den ganzen Zeitraum?", [
      { t: "choice", options: opts, answer: [ans], mistakes: [0, 1, 2, 3].filter((o) => o !== ans).map((o) => ({ option: o, message: whyP[o] })) },
    ], "Vergleiche die Punkte bei x = 0 und x = 10: Wird der Anstieg steiler, flacher oder erst steiler und dann flacher?",
    kind === "s" ? "S-förmig: Am Anfang fast exponentiell, am Ende begrenzt – kein Modell passt für den ganzen Zeitraum." : `Die Punkte passen gut zum Modell „${opts[ans]}“.`, [
      wl("Anfang", kind === "s" || kind === "exp" ? "Am Anfang wird die Kurve immer steiler." : kind === "unten" ? "Am Anfang steigt die Kurve steil." : "Die Punkte steigen gleichmäßig."),
      wl("Ende", kind === "s" || kind === "unten" ? "Am Ende wird sie flacher und nähert sich einer Grenze." : kind === "exp" ? "Sie wird bis zum Ende immer steiler." : "Auch am Ende steigen sie gleichmäßig weiter."),
    ], `Der erste Punkt liegt bei ${fmt(ys[0])}, der letzte bei ${fmt(ys[10])}. Prüfe, ob der Anstieg dazwischen gleichmäßig, immer steiler oder erst steiler und dann flacher wird.`)],
  };
}

// wmodell-begrenzt-erkennen --------------------------------------------------

const BEGR_CTX = [
  { id: "tee", s: "Temperatur eines Tees in °C (n in Minuten)", above: true, S: [20, 21, 22] },
  { id: "suppe", s: "Temperatur einer Suppe in °C (n in Minuten)", above: true, S: [19, 20, 21] },
  { id: "ofen", s: "Temperatur in einem Backofen nach dem Ausschalten in °C (n in 10 Minuten)", above: true, S: [20, 22] },
  { id: "kakao", s: "Temperatur eines Kakaos in °C (n in Minuten)", above: true, S: [18, 20] },
  { id: "bad", s: "Temperatur des Badewassers in °C (n in 10 Minuten)", above: true, S: [21, 22] },
  { id: "saft", s: "Temperatur eines Safts in °C (n in Minuten)", above: false, S: [20, 22, 24] },
  { id: "akku", s: "Ladestand eines Akkus in % (n in 10 Minuten)", above: false, S: [100] },
  { id: "vokabeln", s: "Gelernte Vokabeln (n in Tagen)", above: false, S: [80, 120, 160, 200] },
  { id: "pflanze", s: "Höhe einer Pflanze in cm (n in Wochen)", above: false, S: [40, 60, 80] },
  { id: "teich", s: "Wassertemperatur eines Planschbeckens in °C (n in Stunden)", above: false, S: [24, 26, 28] },
];

function begrenztErkennen(level: Level, rng: Rng): Draft {
  const ctx = pickWhere(rng, BEGR_CTX, (c) => (level === 1 ? !c.above : level === 2 ? c.above : true));
  const above = ctx.above && (level !== 1);
  const b = level === 2 ? 0.8 : 0.5;
  const { S, d0 } = retry(() => {
    const S = pick(rng, ctx.S);
    const d = ctx.id === "bad" ? pick(rng, [10, 15, 20]) : ctx.id === "ofen" ? pick(rng, [125, 150, 175, 200]) : above ? pick(rng, [25, 50, 60, 75, 70, 40]) : pick(rng, b === 0.5 ? [16, 32, 48, 64, 80] : [25, 50, 75, 100, 125]);
    return (above || d < S) ? { S, d0: d } : null;
  });
  const ns = [0, 1, 2, 3, 4];
  const broken = level !== 3 && coin(rng, 0.5);
  const diffs = ns.map((n) => r6(d0 * b ** n));
  if (broken) diffs[4] = r6(diffs[3] * (b === 0.5 ? 0.75 : 0.5));
  const vals = diffs.map((d) => r6(above ? S + d : S - d));
  const quot = diffs.slice(1).map((d, i) => r6(d / diffs[i]));
  const diffHead = above ? "f(n) − S" : "S − f(n)";
  const qm = (q: number): Mistake[] => [mk(r6(1 / q), "Teile die spätere Differenz durch die frühere.", "Du hast den Kehrwert gebildet.", "quotient.kehrwert")];
  const dm = (d: number, v: number): Mistake[] => [mk(r6(-d), above ? "Hier liegt der Wert über der Grenze: f(n) − S ist positiv." : "Die Differenz S − f(n) ist positiv.", "Reihenfolge bei der Differenz vertauscht.", "differenz.vorzeichen"), mk(v, "Das ist der Wert selbst – gesucht ist der Abstand zur Grenze.", "Du hast die Differenz nicht gebildet.", "differenz.wert")];
  const table = (withGaps: boolean): Content => hTable(["n", ...ns], [
    ["f(n)", ...vals],
    [diffHead, ...diffs.map((d, i) => (withGaps ? [num(d, { mistakes: dm(d, vals[i]) })] as Inline[] : d))],
    ["Quotient", "–", ...quot.map((q) => (withGaps ? [num(q, { mistakes: qm(q) })] as Inline[] : q))],
  ]);
  const verdict = selM(["begrenztes Wachstum", "kein begrenztes Wachstum"], broken ? 1 : 0, { 0: "Die Quotienten sind nicht alle gleich – prüfe jeden.", 1: "Alle Quotienten sind gleich: Die Differenzen nehmen mit festem Faktor ab." });
  const intro: Content[] = [text(`Messwerte: ${ctx.s}${level === 3 ? "." : `, Grenze S = ${fmt(S)}.`}`)];
  const main = step2(level === 3 ? "Bilde die Differenzen zur Grenze und ihre Quotienten." : "Bilde die Differenzen zur Grenze und ihre Quotienten. Entscheide dann.", [
    table(true),
    ...(level === 3 ? [] : [text("Das ist ", verdict, ".")]),
  ], `Die Grenze ist ${fmt(S)}. Wie weit liegt jeder Messwert noch von ${fmt(S)} entfernt?`,
  `Differenzen ${diffs.map(fmt).join("; ")}; Quotienten ${quot.map(fmt).join("; ")}${broken ? " – nicht konstant: kein begrenztes Wachstum" : ` – konstant ${fmt(b)}: begrenztes Wachstum`}`, [
    wl("Differenzen", `${diffHead}: ${diffs.map(fmt).join("; ")}`),
    wl("Quotienten", quot.map((q, i) => `${fmt(diffs[i + 1])} : ${fmt(diffs[i])} = ${fmt(q)}`).join("; ")),
    wl("Entscheiden", broken ? `Der letzte Quotient (${fmt(quot[3])}) passt nicht zu den anderen (${fmt(b)}): kein fester Faktor – kein begrenztes Wachstum.` : `Alle Quotienten sind ${fmt(b)}: Die Differenz nimmt mit festem Faktor ab.`),
  ], `Rechne bei n = 0 ${above ? `${fmt(vals[0])} − ${fmt(S)}` : `${fmt(S)} − ${fmt(vals[0])}`}. Teile dann die nächste Differenz durch diese.`);
  if (level < 3) return { context: ctx.id, intro, steps: [main] };
  // Stufe 3: Grenze selbst vermuten
  const intro3: Content[] = [text(`Messwerte: ${ctx.s}.`), hTable(["n", ...ns], [["f(n)", ...vals]])];
  const steps = [
    step2("Vermute die Grenze S, der sich die Werte nähern.", [text("S = ", num(S, { mistakes: [mk(vals[4], "Der letzte Messwert ist noch nicht die Grenze – die Werte ändern sich noch.", "Die Werte nähern sich S, erreichen S aber nicht.", "grenze.letzter")] }))],
      `Vergleiche die letzten beiden Messwerte ${fmt(vals[3])} und ${fmt(vals[4])}: Wie groß ist die Änderung? Wie weit fehlt es dann noch bis zur Grenze?`,
      `Die Änderungen ${ns.slice(1).map((n) => fmt(r6(vals[n] - vals[n - 1]))).join("; ")} werden jeweils mit ${fmt(b)} multipliziert; die Werte nähern sich S = ${fmt(S)}.`, [
        wl("Änderungen", ns.slice(1).map((n) => fmt(r6(vals[n] - vals[n - 1]))).join("; ")),
        wl("Grenze", `Mit dem Faktor ${fmt(b)} kommt man ${above ? "von oben" : "von unten"} an ${fmt(S)} heran, erreicht den Wert aber nie.`),
      ], `Die letzten beiden Werte sind ${fmt(vals[3])} und ${fmt(vals[4])}, die Änderung ist ${fmt(r6(vals[4] - vals[3]))}. Sie wird mit ${fmt(b)} kleiner, daraus kannst du auf die Grenze schließen.`),
    step2("Prüfe mit den Differenzen zu deiner Grenze.", [hTable(["n", ...ns], [
      [diffHead, ...diffs.map((d, i) => [num(d, { mistakes: dm(d, vals[i]) })] as Inline[])],
      ["Quotient", "–", ...quot.map((q) => [num(q, { mistakes: qm(q) })] as Inline[])],
    ])], `Bilde den Abstand zu deiner Grenze ${fmt(S)}: ${above ? `f(n) − ${fmt(S)}` : `${fmt(S)} − f(n)`}. Was fällt an diesen Differenzen auf?`, `Quotienten alle ${fmt(b)}: begrenztes Wachstum mit S = ${fmt(S)}`, [
      wl("Differenzen", `Ziehe in jeder Spalte die Werte voneinander ab, ${above ? "der Wert liegt über S, also f(n) − S" : "der Wert liegt unter S, also S − f(n)"}. So misst du den Abstand zu S = ${fmt(S)}.`, undefined, ns.map((n) => `n = ${n}: ${above ? `${fmt(vals[n])} − ${fmt(S)}` : `${fmt(S)} − ${fmt(vals[n])}`} = ${fmt(diffs[n])}`)),
      wl("Quotienten", "Teile jede Differenz durch die davor. Bei begrenztem Wachstum schrumpft der Abstand immer um denselben Faktor.", undefined, quot.map((q, i) => `${fmt(diffs[i + 1])} : ${fmt(diffs[i])} = ${fmt(q)}`)),
      wl("Ergebnis", `Alle Quotienten sind ${fmt(b)}. Der Abstand zu S wird also in jedem Schritt mit ${fmt(b)} multipliziert: Die Vermutung S = ${fmt(S)} stimmt, es ist begrenztes Wachstum.`),
    ], `Rechne bei n = 0 ${above ? `${fmt(vals[0])} − ${fmt(S)}` : `${fmt(S)} − ${fmt(vals[0])}`}. Bilde dann die Quotienten aufeinanderfolgender Abstände.`),
  ];
  return { context: ctx.id, intro: intro3, steps };
}

// wmodell-begrenzt-gleichung -------------------------------------------------

const GLEICH_CTX = [
  { id: "saft", s: (S: number, f0: number) => `Ein Saft aus dem Kühlschrank (${f0} °C) erwärmt sich im Zimmer (${S} °C).`, unit: "°C", t: "Minuten" },
  { id: "pflanze", s: (S: number, f0: number) => `Eine Pflanze ist ${f0} cm hoch und kann höchstens ${S} cm hoch werden.`, unit: "cm", t: "Wochen" },
  { id: "vokabeln", s: (S: number, f0: number) => `Mia kann ${f0} von ${S} Vokabeln einer Liste.`, unit: "Vokabeln", t: "Tagen" },
  { id: "akku", s: (S: number, f0: number) => `Ein Akku ist zu ${f0} % geladen und wird bis ${S} % geladen.`, unit: "%", t: "Zehn-Minuten-Schritten" },
  { id: "becken", s: (S: number, f0: number) => `Das Wasser eines Planschbeckens hat ${f0} °C und erwärmt sich in der Sonne bis höchstens ${S} °C.`, unit: "°C", t: "Stunden" },
];
const COOL2 = [
  { id: "kakao", what: "Ein Kakao" }, { id: "suppe", what: "Eine Suppe" }, { id: "pizza", what: "Eine Pizza" }, { id: "tee", what: "Ein Tee" }, { id: "brot", what: "Ein frisch gebackenes Brot" },
];

function begrenztGleichung(level: Level, rng: Rng): Draft {
  const name = pick(rng, FN);
  let S: number, f0: number, b: number, intro: Content[], context: string, v = "x", given: string;
  if (level <= 2) {
    const ctx = pick(rng, GLEICH_CTX);
    ({ S, f0, b } = retry(() => {
      const S = ctx.id === "akku" ? 100 : ctx.id === "vokabeln" ? pick(rng, [60, 80, 100, 120]) : ctx.id === "pflanze" ? pick(rng, [40, 50, 60, 80]) : ctx.id === "becken" ? pick(rng, [26, 28, 30]) : pick(rng, [20, 21, 22]);
      const f0 = ctx.id === "akku" ? pick(rng, [5, 10, 20, 15]) : ctx.id === "vokabeln" ? pick(rng, [0, 10, 20]) : ctx.id === "pflanze" ? pick(rng, [2, 5, 10]) : ctx.id === "becken" ? pick(rng, [14, 16, 18]) : pick(rng, [4, 5, 6, 7, 8]);
      const b = pick(rng, [0.5, 0.6, 0.7, 0.8, 0.9, 0.75, 0.85]);
      return f0 < S && okDec((S - f0) * b, 3) ? { S, f0, b } : null;
    }));
    context = ctx.id;
    const f1 = r6(S - (S - f0) * b);
    given = level === 1 ? `S = ${S}, f(0) = ${f0}, b = ${fmt(b)}` : `S = ${S}, f(0) = ${f0}, f(1) = ${fmt(f1)}`;
    intro = [text(ctx.s(S, f0) + (level === 1 ? ` Der Abstand zur Grenze wird in jedem Zeitschritt mit ${fmt(b)} multipliziert (x in ${ctx.t}).` : ` Nach einem Zeitschritt ist der Wert ${fmt(f1)} ${ctx.unit}. Der Abstand zur Grenze nimmt mit festem Faktor ab (x in ${ctx.t}).`))];
  } else {
    const ctx = pick(rng, COOL2);
    S = pick(rng, [18, 19, 20, 21, 22]);
    f0 = pick(rng, ctx.id === "brot" || ctx.id === "pizza" ? [90, 95, 100] : [70, 75, 80, 85, 90]);
    const p = pick(rng, [3, 4, 5, 6, 8, 10]);
    b = r6(1 - p / 100);
    v = "t";
    context = ctx.id;
    given = `S = ${S}, f(0) = ${f0}, Abnahme ${p} % pro Minute`;
    intro = [text(`${ctx.what} hat ${f0} °C und kühlt in einem Raum mit ${S} °C ab. Der Unterschied zur Raumtemperatur nimmt jede Minute um ${p} % ab (t in Minuten).`)];
  }
  const d = S - f0;
  const dm: Mistake[] = [mk(f0, S - f0 < 0 ? "Gesucht ist der Abstand f(0) − S, nicht der Anfangswert." : "Gesucht ist der Abstand S − f(0), nicht der Anfangswert.", "In der Klammer steht die Differenz von Grenze und Anfangswert.", "begrenzt.anfangswert"), mk(S, "Die Grenze steht schon vorn – in der Mitte steht S − f(0).", "Die Differenz S − f(0) fehlt.", "begrenzt.grenze")];
  if (d < 0) dm.push(mk(d, "Hier steht ein Plus: In die Mitte kommt der Abstand f(0) − S, und der ist positiv.", "S − (S − f(0)) · bᵗ = S + (f(0) − S) · bᵗ.", "begrenzt.vorzeichen"));
  const cool = d < 0;
  const mid = cool ? -d : d;
  const bm: Mistake[] = [];
  if (level === 3) { bm.push(mk(r6(1 - b), "Das ist die Abnahmerate – der Faktor ist 1 minus die Rate.", "Bei p % Abnahme bleibt (100 − p) % übrig.", "faktor.rate")); bm.push(mk(r6(1 + (1 - b)), "Der Unterschied nimmt ab – der Faktor ist kleiner als 1.", "Du hast die Rate addiert.", "faktor.plus")); }
  if (level === 2) { const f1 = S - d * b; if (okDec(f1 / f0)) bm.push(mk(r6(f1 / f0), "Der Faktor gilt für den Abstand zur Grenze, nicht für die Werte selbst.", "Du hast f(1) : f(0) gerechnet.", "faktor.ohne-grenze")); }
  return {
    context,
    intro,
    steps: [step2("Stelle die Gleichung für das begrenzte Wachstum auf.", [
      { t: "math", tex: `${name}(${v}) = \\slot{0} ${cool ? "+" : "-"} \\slot{1} \\cdot \\slot{2}^{${v}}`, slots: [num(S, { mistakes: [mk(f0, "Vorn steht die Grenze S.", "Der Anfangswert gehört nicht an die erste Stelle.", "begrenzt.s")] }), num(mid, { mistakes: dm }), num(b, { mistakes: bm })] },
    ], level === 1 ? `Setz S = ${S}, f(0) = ${f0} und b = ${fmt(b)} in f(x) = S − (S − f(0)) · bˣ ein.` : level === 2 ? `Setz S = ${S} und f(1) = ${fmt(r6(S - (S - f0) * b))} ein: Wie groß ist der Abstand zur Grenze bei x = 0 und bei x = 1?` : `Der Startwert ${f0} °C liegt über der Grenze ${S} °C. Welcher Anteil bleibt nach einer Minute?`,
    cool ? `${name}(t) = ${S} + ${fmt(mid)} · ${fmt(b)}ᵗ (gleichwertig: ${S} − (${t(d)}) · ${fmt(b)}ᵗ)` : `${name}(${v}) = ${S} − ${fmtPar(d)} · ${fmt(b)}${v === "t" ? "ᵗ" : "ˣ"}`, [
      wl("Gegeben", given),
      wl("Abstand", cool ? `f(0) − S = ${f0} − ${S} = ${fmt(mid)} (die Temperatur liegt so viel über der Grenze)` : `S − f(0) = ${S} − ${f0} = ${t(d)}`),
      wl("Faktor", level === 2 ? `b = (S − f(1)) : (S − f(0)) = ${fmt(r6(d * b))} : ${t(d)} = ${fmt(b)}` : level === 3 ? `b = 1 − ${fmt(r6(1 - b))} = ${fmt(b)}` : `b = ${fmt(b)}`),
    ], `In die Mitte kommt der Abstand ${cool ? `f(0) − S = ${f0} − ${S}` : `S − f(0) = ${S} − ${f0}`}. ${level === 1 ? `Der Faktor b = ${fmt(b)} steht in der Angabe.` : level === 2 ? `Den Faktor b erhältst du, wenn du den Abstand nach einem Schritt (${cool ? `f(1) − S = ${fmt(r6(S - d * b))} − ${S}` : `S − f(1) = ${S} − ${fmt(r6(S - d * b))}`}) durch den Abstand am Anfang teilst.` : `Der Faktor ist 1 − ${fmt(r6((1 - b) * 100))}/100.`}`)],
  };
}

// wmodell-begrenzt-graph -----------------------------------------------------

const GRAPH_CTX = [
  { id: "tee", s: "die Temperatur eines Tees", y: "Temperatur in °C", x: "Zeit in min", above: true, S: [20], f0: [80, 90, 70], yStep: 10 },
  { id: "saft", s: "die Temperatur eines Safts aus dem Kühlschrank", y: "Temperatur in °C", x: "Zeit in min", above: false, S: [20, 22], f0: [4, 6, 2], yStep: 2 },
  { id: "akku", s: "den Ladestand eines Akkus", y: "Ladestand in %", x: "Zeit in 10 min", above: false, S: [100], f0: [10, 20, 30], yStep: 10 },
  { id: "pflanze", s: "die Höhe einer Pflanze", y: "Höhe in cm", x: "Zeit in Wochen", above: false, S: [60, 80, 40], f0: [5, 10], yStep: 5 },
  { id: "vokabeln", s: "die Zahl der gelernten Vokabeln", y: "Anzahl", x: "Zeit in Tagen", above: false, S: [100, 120, 80], f0: [0, 10, 20], yStep: 10 },
  { id: "ofen", s: "die Temperatur in einem Backofen nach dem Ausschalten", y: "Temperatur in °C", x: "Zeit in min", above: true, S: [20], f0: [200, 180, 220], yStep: 20 },
];

function begrenztGraph(level: Level, rng: Rng): Draft {
  if (level === 2) {
    const S = pick(rng, [4, 5, 6]);
    const f0 = pick(rng, [0, 1]);
    const bs = shuffle(rng, sample(rng, [0.2, 0.4, 0.6, 0.8, 0.9], 4));
    const names = shuffle(rng, FN);
    const eqs = bs.map((b, i) => `${names[i]}(x) = ${S} − ${S - f0} · ${fmt(b)}ˣ`);
    const pos = shuffle(rng, [0, 1, 2, 3]);
    const cards: Content[] = [];
    bs.forEach((b, i) => { cards[pos[i]] = card([{ fn: `${S}-${S - f0}*${b}^x` }], {}, { xMin: 0, xMax: 8, yMin: 0, yMax: 7 }); });
    const byB = [...bs].sort((p, q) => p - q);
    return {
      steps: [step2("Ordne jeder Gleichung ihren Graphen zu.", [{
        t: "match", left: eqs, right: LET, answer: pos, rightCards: cards,
        mistakes: bs.flatMap((b, i) => bs.map((c, j) => (i === j ? null : { left: i, right: pos[j], message: b < c ? "Ein kleinerer Faktor b lässt den Abstand zur Grenze schneller schrumpfen – der Graph erreicht die Grenze schneller." : "Ein größerer Faktor b lässt den Abstand langsamer schrumpfen – der Graph nähert sich langsamer." })).filter((m): m is { left: number; right: number; message: string } => !!m)),
      }], `Alle Graphen haben die Grenze ${S}. Welcher Faktor b schrumpft den Abstand am schnellsten?`,
      bs.map((_, i) => `${names[i]} → ${LET[pos[i]]}`).join(", "), [
        wl("Gemeinsam", `Grenze ${S}, Anfangswert ${f0} – das unterscheidet die Graphen nicht.`),
        wl("Faktor", `Von schnell zu langsam: b = ${byB.map(fmt).join(", ")}.`),
      ], `Bei x = 1 ist der Abstand zur Grenze ${S - f0} · ${fmt(bs[0])} = ${fmt(r6((S - f0) * bs[0]))}. Rechne das für die anderen b genauso und vergleiche.`)],
    };
  }
  const ctx = pick(rng, GRAPH_CTX);
  const { S, f0, b, thr } = retry(() => {
    const S = pick(rng, ctx.S), f0 = pick(rng, ctx.f0);
    const b = pick(rng, [0.5, 0.6, 0.7, 0.75, 0.8]);
    if (level !== 3) return { S, f0, b, thr: { T: 0, tx: 0 } };
    const q = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3, 0.4]);
    const T = r6(S - (S - f0) * q);
    const tx = Math.log(q) / Math.log(b);
    return tx > 1.2 && tx < 9 && Math.abs(tx - Math.round(tx)) > 0.15 && Number.isInteger(T) ? { S, f0, b, thr: { T, tx } } : null;
  });
  const d = S - f0;
  const fn = `${S}-(${d})*${b}^x`;
  const yMin = Math.min(0, Math.floor(Math.min(S, f0) / ctx.yStep) * ctx.yStep);
  const yMax = Math.ceil(Math.max(S, f0) / ctx.yStep) * ctx.yStep + ctx.yStep;
  const xMax = 10;
  const graph = coord({ xMin: 0, xMax, yMin, yMax, yStep: ctx.yStep }, { yLabelEvery: ctx.yStep * 2, graphs: [{ fn }], xLabel: ctx.x, yLabel: ctx.y });
  if (level === 1) {
    return {
      context: ctx.id,
      intro: [text(`Der Graph zeigt ${ctx.s}.`), graph],
      steps: [step("Lies den Anfangswert und die Grenze ab.", [
        text("Anfangswert: ", num(f0, { tolerance: ctx.yStep / 2, mistakes: [] })),
        text("Grenze: ", num(S, { tolerance: ctx.yStep / 2, mistakes: [mk(r6(S - d * b ** xMax), "Das ist der Wert am rechten Rand – die Grenze ist der Wert, dem sich der Graph nähert.", "Die Grenze wird nie ganz erreicht.", "grenze.rand")] })),
      ], `Der Anfangswert ist der Wert bei x = 0. Die Grenze ist die Höhe, der sich der Graph immer weiter nähert, ohne sie zu erreichen.`, `Anfangswert ${f0}, Grenze ${S}`, [
        wl("Anfangswert", "Der Anfangswert ist der Wert ganz links, bei x = 0. Gehe an der y-Achse hoch bis zum Graphen und lies die Höhe ab.", undefined, [`Anfangswert: f(0) = ${fmt(f0)}`]),
        wl("Grenze", `Auf der rechten Seite wird der Graph immer flacher. Er kommt einer waagerechten Höhe immer näher, erreicht sie aber nie. Diese Höhe ist die Grenze. Lies sie an der y-Achse ab (Skala in ${ctx.yStep}er-Schritten).`, undefined, [`Grenze: S = ${fmt(S)}`]),
        wl("Kontrolle", `Der Graph beginnt bei ${fmt(f0)} und nähert sich ${fmt(S)}: Er ${S > f0 ? "steigt" : "fällt"} und wird dabei immer flacher. Das ist typisch für begrenztes Wachstum.`),
      ])],
    };
  }
  // Stufe 3: erstmals über/unter einer Schwelle
  const n1 = Math.floor(thr.tx), n2 = n1 + 1;
  const f = (x: number) => S - d * b ** x;
  const over = d > 0; // steigend: überschreiten
  const word = over ? "überschreitet" : "unterschreitet";
  const g2 = coord({ xMin: 0, xMax, yMin, yMax, yStep: ctx.yStep, xStep: 0.5 }, { yLabelEvery: ctx.yStep * 2, xLabelEvery: 1, graphs: [{ fn }], hlines: [{ y: thr.T, color: "coral" }], xLabel: ctx.x, yLabel: ctx.y });
  return {
    context: ctx.id,
    intro: [text(`Der Graph zeigt ${ctx.s}: ${$(`f(x) = ${texNum(S)} - ${d < 0 ? `(${texNum(d)})` : texNum(d)} \\cdot ${texNum(b)}^{x}`)}. Die markierte Linie liegt bei ${fmt(thr.T)}.`), g2],
    steps: [
      step(`Lies ab: Bei welchem x ${word} der Graph die markierte Linie?`, [text("x ≈ ", num(thr.tx, { tolerance: 0.3 }))], `Geh auf der Linie bei y = ${fmt(thr.T)} bis zum Graphen und dann senkrecht nach unten.`, `Schnittpunkt bei x ≈ ${fixed(thr.tx, 1)}`, [
        wl("Linie finden", `Die markierte Linie liegt auf der Höhe ${fmt(thr.T)}. Der Graph ${over ? "steigt" : "fällt"} und ${word} sie irgendwo.`, undefined, [`Höhe der Linie: ${fmt(thr.T)}`]),
        wl("Schnittpunkt suchen", `Gehe auf der Linie, bis sie den Graphen schneidet. Dort hat der Graph genau den Wert ${fmt(thr.T)}.`),
        wl("x ablesen", `Gehe vom Schnittpunkt senkrecht nach unten zur x-Achse und lies den Wert ab. Er liegt zwischen ${n1} und ${n2}.`, undefined, [`x ≈ ${fixed(thr.tx, 1)}`]),
      ]),
      step2("Prüfe mit der Gleichung (auf Zehntel).", [
        text(`f(${n1}) ≈ `, numR(f(n1), 1), `     f(${n2}) ≈ `, numR(f(n2), 1)),
        text("Die Schwelle wird also erstmals nach ", num(n2, { mistakes: [mk(n1, `Bei x = ${n1} ist die Schwelle noch nicht erreicht.`, "Vergleiche beide Werte mit der Schwelle.", "schwelle.zu-frueh")] }), " vollen Zeitschritten überschritten.".replace("überschritten", over ? "überschritten" : "unterschritten")),
      ], `Setz x = ${n1} und x = ${n2} ein. Welcher Wert liegt schon ${over ? "über" : "unter"} ${fmt(thr.T)}?`,
      `f(${n1}) ≈ ${fixed(f(n1), 1)}, f(${n2}) ≈ ${fixed(f(n2), 1)}: erstmals nach ${n2} Zeitschritten`, [
        wl("Einsetzen", `f(${n1}) = ${S} − ${fmtPar(d)} · ${fmt(b)}^${n1} ≈ ${fixed(f(n1), 1)}`),
        wl("Vergleichen", `f(${n2}) ≈ ${fixed(f(n2), 1)} liegt ${over ? "über" : "unter"} ${fmt(thr.T)}.`),
      ], `Rechne zuerst ${fmt(b)}^${n1} ≈ ${fixed(b ** n1, 3)}. Dann mal ${fmtPar(d)} und von ${S} abziehen.`),
    ],
  };
}

// wmodell-ueberlagerung-rekursiv ---------------------------------------------

const UEBER_CTX = [
  { id: "konto", s: (b: number, c: number) => `Ein Konto wird jährlich mit ${fmt(r6((b - 1) * 100))} % verzinst; am Ende jedes Jahres werden ${fmt(c)} € eingezahlt.`, unit: "€", bs: [1.02, 1.03, 1.04, 1.05], cs: [100, 200, 500, 600], B0: [1000, 2000, 500] },
  { id: "fische", s: (b: number, c: number) => `Ein Fischbestand wächst jährlich um ${fmt(r6((b - 1) * 100))} %; jedes Jahr werden ${fmt(-c)} Fische gefangen.`, unit: "Fische", bs: [1.2, 1.25, 1.1, 1.5], cs: [-30, -50, -20, -40], B0: [400, 500, 600, 800] },
  { id: "medikament", s: (b: number, c: number) => `Der Körper baut jede Stunde ${fmt(r6((1 - b) * 100))} % eines Medikaments ab; stündlich kommen ${fmt(c)} mg dazu.`, unit: "mg", bs: [0.9, 0.8, 0.75, 0.5], cs: [5, 10, 20, 40], B0: [50, 100, 80] },
  { id: "chlor", s: (b: number, c: number) => `Im Pool zerfallen täglich ${fmt(r6((1 - b) * 100))} % des Chlors; täglich werden ${fmt(c)} g nachgefüllt.`, unit: "g", bs: [0.8, 0.7, 0.6], cs: [20, 30, 40], B0: [100, 150, 200] },
  { id: "buecherei", s: (b: number, c: number) => `Eine Bücherei sortiert jedes Jahr ${fmt(r6((1 - b) * 100))} % ihrer Bücher aus und kauft ${fmt(c)} neue.`, unit: "Bücher", bs: [0.9, 0.95, 0.8], cs: [300, 500, 400], B0: [4000, 5000, 6000] },
  { id: "kaninchen", s: (b: number, c: number) => `Kaninchen in einem Gehege vermehren sich jeden Monat um ${fmt(r6((b - 1) * 100))} %; jeden Monat werden ${fmt(-c)} Tiere abgegeben.`, unit: "Tiere", bs: [1.5, 1.2, 1.25], cs: [-10, -20, -5], B0: [40, 60, 80] },
];

function ueberRekursiv(level: Level, rng: Rng): Draft {
  const ctx = level === 3 ? pick(rng, UEBER_CTX.filter((c) => c.bs[0] < 1)) : pick(rng, UEBER_CTX);
  const b = pick(rng, ctx.bs), c = pick(rng, ctx.cs), B0 = pick(rng, ctx.B0);
  const B = [B0];
  for (let i = 1; i <= 3; i++) B.push(r6(b * B[i - 1] + c));
  const money = ctx.id === "konto";
  const rTxt = (v: number) => (money ? fixed(v, 2) : fmt(rd(v, 2)));
  const formula = `B(n) = ${texNum(b)} \\cdot B(n-1) ${c < 0 ? "-" : "+"} ${texNum(Math.abs(c))}`;
  const bM = (i: number): Mistake[] => [mk(rd(b * B[i - 1], 2), `Nach dem Multiplizieren kommt noch ${c < 0 ? "− " + fmt(-c) : "+ " + fmt(c)} dazu.`, "Du hast c vergessen.", "rekursiv.ohne-c"), mk(rd(b * (B[i - 1] + c), 2), "Erst multiplizieren, dann addieren.", "Du hast c vor dem Multiplizieren addiert.", "rekursiv.reihenfolge")];
  const row = (from: number, to: number) => hTable(["n", ...Array.from({ length: to + 1 }, (_, i) => i)], [["B(n)", ...Array.from({ length: to + 1 }, (_, i) => (i < from ? B[i] : [numR(B[i], 2, { roundSlack: 1, mistakes: bM(i) })] as Inline[]))]]);
  const pct = fmt(r6(Math.abs(b - 1) * 100));
  const fStep = () => step2("Stelle die rekursive Formel auf.", [
    { t: "math", tex: "B(n) = \\slot{0} \\cdot B(n-1) + \\slot{1}", slots: [
      num(b, { mistakes: [mk(r6(Math.abs(b - 1)), "Der Faktor ist nicht die Rate: Zu 100 % kommen p % dazu (bzw. werden abgezogen).", "Faktor = 1 + p/100 bzw. 1 − p/100.", "faktor.rate"), mk(r6(Math.abs(b - 1) * 100), "Der Faktor ist eine Dezimalzahl nahe 1, keine Prozentzahl.", "p % als Faktor: 1 ± p/100.", "faktor.prozent"), ...(b < 1 ? [mk(r6(2 - b), "Hier wird abgebaut – der Faktor ist kleiner als 1.", "Abnahme: 1 − p/100.", "faktor.plus")] : [])] }),
      num(c, { mistakes: [mk(-c, c < 0 ? "Hier wird etwas weggenommen – c ist negativ." : "Hier kommt etwas dazu – c ist positiv.", "Vorzeichen von c prüfen.", "c.vorzeichen")] }),
    ] },
  ], `Überlege, was bei ${pct} % ${b > 1 ? "Zunahme" : "Abnahme"} je Schritt mit dem bisherigen Bestand passiert und ob die ${fmt(Math.abs(c))} den Bestand größer oder kleiner machen.`, `B(n) = ${fmt(b)} · B(n − 1) ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))}`, [
    wl("Faktor", `${b > 1 ? `+${fmt(r6((b - 1) * 100))} %` : `−${fmt(r6((1 - b) * 100))} %`} → b = ${fmt(b)}`),
    wl("Summand", `${c < 0 ? `${fmt(-c)} weg` : `${fmt(c)} dazu`} → c = ${t(c)}`),
  ], `${b > 1 ? `Wächst der Bestand um ${pct} %, ist der Faktor 1 + ${pct}/100.` : `Nimmt der Bestand um ${pct} % ab, bleiben 100 % − ${pct} % übrig, das ist der Faktor.`} Die ${fmt(Math.abs(c))} ${c < 0 ? "werden jedes Mal weggenommen, der feste Betrag ist also negativ." : "kommen jedes Mal dazu, der feste Betrag ist also positiv."}`);
  if (level === 1) {
    return {
      context: ctx.id,
      intro: [text(ctx.s(b, c) + ` Am Anfang: B(0) = ${fmt(B0)} ${ctx.unit}.`), mathC(formula)],
      steps: [step2("Berechne die Bestände (auf Hundertstel).", [row(1, 3)], `Nimm B(0) = ${fmt(B0)} mal ${fmt(b)} und ${c < 0 ? `zieh ${fmt(-c)} ab` : `addiere ${fmt(c)}`}.`,
        `B(1) = ${fmt(b)} · ${fmt(B0)} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${rTxt(B[1])}; B(2) ≈ ${rTxt(B[2])}; B(3) ≈ ${rTxt(B[3])}`,
        [1, 2, 3].map((i) => wl(`B(${i})`, `${fmt(b)} · ${rTxt(B[i - 1])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} ≈ ${rTxt(B[i])}`)), `Rechne zuerst ${fmt(b)} · ${fmt(B0)} = ${fmt(r6(b * B0))}. Dann ${c < 0 ? "minus" : "plus"} ${fmt(Math.abs(c))}, das ist B(1).`)],
    };
  }
  if (level === 2) {
    return {
      context: ctx.id,
      intro: [text(ctx.s(b, c) + ` Am Anfang: B(0) = ${fmt(B0)} ${ctx.unit}.`)],
      steps: [fStep(), step2("Berechne B(1) und B(2) (auf Hundertstel).", [row(1, 2)], `Nimm B(0) = ${rTxt(B0)} mal ${fmt(b)} und ${c < 0 ? `zieh ${fmt(-c)} ab` : `addiere ${fmt(c)}`}.`,
        `B(1) = ${rTxt(B[1])}; B(2) ≈ ${rTxt(B[2])}`, [1, 2].map((i) => wl(`B(${i})`, `${fmt(b)} · ${rTxt(B[i - 1])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} ≈ ${rTxt(B[i])}`)), `B(1) entsteht aus ${fmt(b)} · ${fmt(B0)} = ${fmt(r6(b * B0))}, dann ${c < 0 ? "minus" : "plus"} ${fmt(Math.abs(c))}. Für B(2) nimmst du B(1) als Startwert.`)],
    };
  }
  const q1 = B[1] / B[0], q2 = B[2] / B[1];
  return {
    context: ctx.id,
    intro: [text(ctx.s(b, c) + ` Am Anfang: B(0) = ${fmt(B0)} ${ctx.unit}.`)],
    steps: [fStep(),
      step2("Berechne B(1), B(2) und die Quotienten (auf Tausendstel). Entscheide dann.", [
        row(1, 2),
        text("B(1) : B(0) ≈ ", numR(q1, 3, { roundSlack: 1 }), "     B(2) : B(1) ≈ ", numR(q2, 3, { roundSlack: 1 })),
        text("Die Quotienten sind ", selR(rng, ["gleich", "verschieden"], 1, { 0: "Vergleiche die dritte Nachkommastelle." }), " – der Bestand ändert sich ", selR(rng, ["exponentiell", "nicht exponentiell"], 1, { 0: "Bei einem exponentiellen Verlauf wären alle Quotienten gleich." }), "."),
      ], `Bilde B(1) : B(0) und B(2) : B(1). Vergleiche die beiden Quotienten.`,
      `B(1) ≈ ${rTxt(B[1])}, B(2) ≈ ${rTxt(B[2])}; Quotienten ≈ ${fixed(q1, 3)} und ${fixed(q2, 3)} – verschieden, also kein exponentieller Verlauf`, [
        wl("Bestände", `B(1) ≈ ${rTxt(B[1])}, B(2) ≈ ${rTxt(B[2])}`),
        wl("Quotienten", `${rTxt(B[1])} : ${fmt(B0)} ≈ ${fixed(q1, 3)}; ${rTxt(B[2])} : ${rTxt(B[1])} ≈ ${fixed(q2, 3)}`),
        wl("Deuten", "Der feste Summand c verhindert einen festen Faktor."),
      ], `Rechne zuerst ${fmt(b)} · ${fmt(B0)}${[B[1], B[2], q1, q2].some((v) => Math.abs(v - r6(b * B0)) < 1e-9) ? "" : ` = ${fmt(r6(b * B0))}`}.`)],
  };
}

// wmodell-ueberlagerung-parameter --------------------------------------------

function ueberParameter(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const { b, c, B0 } = retry(() => {
      const b = level === 1 ? pick(rng, [2, 3, 1.5]) : pick(rng, [1.1, 0.8, 1.05, 0.9, 1.2, 0.5, 0.75]);
      const c = level === 1 ? pick(rng, [-10, -5, 5, 10, 20, -20, 4, -3]) : pick(rng, [10, 20, 50, -10, -20, 30]);
      const B0 = level === 1 ? pick(rng, [10, 20, 30, 40, 50]) : pick(rng, [100, 200, 400, 500]);
      const B = [B0]; for (let i = 1; i <= 4; i++) B.push(r6(b * B[i - 1] + c));
      return B.every((v) => okDec(v, 3) && v > 0) ? { b, c, B0 } : null;
    });
    const B = [B0]; for (let i = 1; i <= 4; i++) B.push(r6(b * B[i - 1] + c));
    const ns = [0, 1, 2, 3];
    const known = level === 1 ? `b = ${fmt(b)}` : `c = ${t(c)}`;
    const intro: Content[] = [text(`Die Tabelle gehört zu B(n) = b · B(n − 1) + c mit ${known}.`), hTable(["n", ...ns], [["B(n)", ...ns.map((n) => B[n])]])];
    const gap = level === 1
      ? num(c, { mistakes: [mk(r6(B[1] - B[0]), "Das ist die Differenz zweier Werte – zieh von B(1) erst b · B(0) ab.", "c = B(1) − b · B(0).", "c.differenz"), mk(r6(b * B0 - B[1]), "Prüfe das Vorzeichen: c = B(1) − b · B(0).", "Reihenfolge der Subtraktion vertauscht.", "c.vorzeichen")] })
      : num(b, { mistakes: [mk(r6(B[1] / B[0]), "Zieh c erst ab, bevor du teilst.", "b = (B(1) − c) : B(0).", "b.ohne-c"), mk(r6((B[1] + c) / B[0]), "c wird abgezogen, nicht addiert.", "b = (B(1) − c) : B(0).", "b.plus-c")] });
    return {
      intro,
      steps: [
        step2(level === 1 ? "Bestimme c." : "Bestimme b.", [text(level === 1 ? "c = " : "b = ", gap)],
          level === 1 ? `Setz n = 1 ein: B(1) = ${fmt(b)} · B(0) + c.` : `Setz n = 1 ein: B(1) = b · B(0) ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))}.`,
          level === 1 ? `c = ${fmt(B[1])} − ${fmt(b)} · ${fmt(B0)} = ${t(c)}` : `b = (${fmt(B[1])} − ${fmtPar(c)}) : ${fmt(B0)} = ${fmt(b)}`, [
            wl("Einsetzen", `B(1) = b · B(0) + c: ${fmt(B[1])} = ${level === 1 ? `${fmt(b)} · ${fmt(B0)} + c` : `b · ${fmt(B0)} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))}`}`),
            wl("Umstellen", level === 1 ? `c = ${fmt(B[1])} − ${fmt(r6(b * B0))} = ${t(c)}` : `b = ${fmt(r6(B[1] - c))} : ${fmt(B0)} = ${fmt(b)}`),
          ], level === 1
            ? `Rechne ${fmt(b)} · ${fmt(B0)} = ${fmt(r6(b * B0))}. Von B(1) = ${fmt(B[1])} bleibt dann c übrig.`
            : `Rechne ${fmt(B[1])} − ${fmtPar(c)} = ${fmt(r6(B[1] - c))}. Teile das durch B(0) = ${fmt(B0)}.`),
        step2("Kontrolliere mit der Formel und berechne den nächsten Wert.", [text("B(4) = ", num(B[4], { mistakes: [mk(r6(b * B[3]), "c fehlt noch.", "Nach dem Multiplizieren kommt c dazu.", "rekursiv.ohne-c")] }))],
          `Probe: ${fmt(b)} · ${fmt(B[1])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} muss ${fmt(B[2])} ergeben. Dann weiter zu B(4).`,
          `B(4) = ${fmt(b)} · ${fmt(B[3])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[4])}`, [
            wl("Formel vollständig", `Jetzt kennst du b und c: B(n) = ${fmt(b)} · B(n − 1) ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))}. Zur Kontrolle muss die Formel die Tabellenwerte treffen.`, undefined, [`B(2) = ${fmt(b)} · ${fmt(B[1])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[2])}`, `B(3) = ${fmt(b)} · ${fmt(B[2])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[3])}`]),
            wl("Nächster Wert", `Wende die Formel auf B(3) an: erst mal ${fmt(b)}, dann ${c < 0 ? "minus" : "plus"} ${fmt(Math.abs(c))}.`, undefined, [`B(4) = ${fmt(b)} · ${fmt(B[3])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))}`, `B(4) = ${fmt(r6(b * B[3]))} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[4])}`]),
          ], `Setz B(3) = ${fmt(B[3])} ein: ${fmt(b)} · ${fmt(B[3])} = ${fmt(r6(b * B[3]))}. Danach kommt ${c < 0 ? "minus" : "plus"} ${fmt(Math.abs(c))} dazu.`),
      ],
    };
  }
  // Stufe 3: Zeitschritte ungleich
  const { b, c, B0 } = retry(() => {
    const b = pick(rng, [2, 1.5, 0.5, 3]);
    const c = pick(rng, [-10, 10, 20, -5, 6, 4]);
    const B0 = pick(rng, [20, 40, 60, 100]);
    const B = [B0]; for (let i = 1; i <= 4; i++) B.push(r6(b * B[i - 1] + c));
    return B.every((v) => okDec(v, 3) && v > 0) ? { b, c, B0 } : null;
  });
  const B = [B0]; for (let i = 1; i <= 4; i++) B.push(r6(b * B[i - 1] + c));
  const ts = [0, 1, 2, 4];
  const ok = "Die Formel passt; zwischen t = 2 und t = 4 liegen aber zwei Zeitschritte – die Formel muss zweimal angewendet werden.";
  const wrong = ["Die Formel ist falsch, weil der letzte Wert nicht b · B(2) + c ist; für t = 4 fehlt ein Zwischenschritt in der Tabelle.", "Die Formel ist falsch, weil bei einer Überlagerung die Quotienten aufeinanderfolgender Werte nie gleich sind.", "Die Tabelle ist falsch, weil der letzte Wert zu groß ist und nicht zur Formel passt; vermutlich wurde c zweimal addiert."];
  return {
    intro: [text(`Zu der Tabelle wird die Formel ${$(`B(n) = ${texNum(b)} \\cdot B(n-1) ${c < 0 ? "-" : "+"} ${texNum(Math.abs(c))}`)} angegeben (ein Zeitschritt = 1).`), hTable(["t", ...ts], [["B(t)", ...ts.map((x) => B[x])]])],
    steps: [
      step2("Stimmt die Formel? Wähle die passende Begründung.", [choice(rng, ok, wrong, {
        [wrong[0]]: "Achte auf die Zeitspalte: Wie viele Zeitschritte liegen zwischen den letzten beiden Werten?",
        [wrong[1]]: "Bei überlagertem Wachstum sind die Quotienten nie konstant – das ist kein Gegenargument.",
        [wrong[2]]: "Rechne die Formel zweimal hintereinander ab t = 2.",
      })], "Prüfe erst t = 0, 1 und 2. Schau dann genau auf die Zeitwerte t = 2 und t = 4.", ok, [
        wl("Anfang prüfen", `Wende die Formel auf die ersten Tabellenwerte an. Sie passt, solange ein Zeitschritt dazwischen liegt.`, undefined, [`B(1) = ${fmt(b)} · ${fmt(B[0])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[1])}`, `B(2) = ${fmt(b)} · ${fmt(B[1])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[2])}`]),
        wl("Zeitwerte ansehen", `Die letzte Spalte gehört zu t = 4, die davor zu t = 2. Dazwischen liegen zwei Zeitschritte (t = 3 und t = 4), nicht einer.`),
        wl("Zweimal anwenden", "Die Formel muss deshalb zweimal hintereinander angewendet werden.", undefined, [`B(3) = ${fmt(b)} · ${fmt(B[2])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[3])}`, `B(4) = ${fmt(b)} · ${fmt(B[3])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[4])}`]),
        wl("Ergebnis", `B(4) = ${fmt(B[4])} steht in der Tabelle: Die Formel passt, man muss nur zwei Zeitschritte rechnen.`),
      ], `Setz B(2) = ${fmt(B[2])} ein: ${fmt(b)} · ${fmt(B[2])} = ${fmt(r6(b * B[2]))}. Wie viele Zeitschritte liegen zwischen t = 2 und t = 4?`),
      step2("Berechne mit der Formel die fehlenden Werte.", [text("B(3) = ", num(B[3], { mistakes: [mk(B[4], "Das ist schon der Wert für t = 4.", "Zwischen t = 2 und t = 4 liegt t = 3.", "zeit.sprung")] }), "     B(4) = ", num(B[4], { mistakes: [mk(r6(b * b * B[2] + c), "Auch beim zweiten Schritt kommt c dazu.", "Die Formel wird zweimal ganz angewendet.", "zeit.c-einmal")] }))],
        `Wende die Formel ab B(2) = ${fmt(B[2])} zweimal an.`, `B(3) = ${fmt(b)} · ${fmt(B[2])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[3])}; B(4) = ${fmt(B[4])} – passt zur Tabelle`, [
          wl("B(3)", "Beginne bei dem letzten bekannten Wert B(2) und wende die Formel einmal an.", undefined, [`B(3) = ${fmt(b)} · ${fmt(B[2])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))}`, `B(3) = ${fmt(r6(b * B[2]))} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[3])}`]),
          wl("B(4)", "Wende die Formel auf B(3) an. Auch hier kommt c dazu.", undefined, [`B(4) = ${fmt(b)} · ${fmt(B[3])} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))}`, `B(4) = ${fmt(r6(b * B[3]))} ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(B[4])}`]),
          wl("Probe", `B(4) = ${fmt(B[4])} steht in der Tabelle bei t = 4: passt.`),
        ], `Setz B(2) = ${fmt(B[2])} ein: ${fmt(b)} · ${fmt(B[2])} = ${fmt(r6(b * B[2]))}. Danach kommt ${c < 0 ? "minus" : "plus"} ${fmt(Math.abs(c))} dazu.`),
    ],
  };
}

// wmodell-grenze-iterativ ----------------------------------------------------

const GRENZE_CTX = [
  { id: "medikament", s: "Medikament im Körper in mg (n in Stunden)", unit: "mg" },
  { id: "chlor", s: "Chlor im Schwimmbecken in g (n in Tagen)", unit: "g" },
  { id: "see", s: "Schadstoff in einem See in kg (n in Jahren)", unit: "kg" },
  { id: "buecherei", s: "Bücher in einer Bücherei (n in Jahren)", unit: "Bücher" },
  { id: "futter", s: "Futter in einem Vogelhäuschen in g (n in Tagen)", unit: "g" },
  { id: "koffein", s: "Koffein im Blut in mg bei regelmäßigem Tee (n in Stunden)", unit: "mg" },
];

function grenzeIterativ(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, GRENZE_CTX);
  const { b, c, G } = retry(() => {
    const b = pick(rng, level === 2 ? [0.5, 0.8, 0.75, 0.6, 0.9] : [0.5, 0.6, 0.75, 0.8, 0.4]);
    const G = pick(rng, ctx.id === "buecherei" ? [2000, 3000, 4000, 5000] : [20, 40, 50, 60, 80, 100, 120, 200]);
    const c = r6(G * (1 - b));
    return okDec(c, 2) ? { b, c, G } : null;
  });
  const iter = (B0: number, n: number) => { const out = [B0]; for (let i = 1; i <= n; i++) out.push(b * out[i - 1] + c); return out; };
  const formula = `B(n) = ${texNum(b)} \\cdot B(n-1) + ${texNum(c)}`;
  const longTable = (B0: number, head = "B(n)") => { const v = iter(B0, 15); const ns = Array.from({ length: 16 }, (_, i) => i); return { t: "table", head: [["n"], [head]], rows: ns.map((n) => [[String(n)], [fixed(v[n], 2)]]) } as Content; };
  if (level === 1) {
    const B0 = pick(rng, [0, r6(G * 0.2), r6(G * 2)]);
    return {
      context: ctx.id,
      intro: [text(`${ctx.s}: ${$(formula)}, B(0) = ${fmt(B0)}.`), longTable(B0)],
      steps: [step2("Lies aus der Tabelle ab: Welchem Wert nähern sich die Bestände?", [text("Grenze G = ", num(G, { mistakes: [mk(c, "c ist nur der Betrag, der in jedem Schritt dazukommt.", "Die Grenze ist der Wert, bei dem sich nichts mehr ändert.", "grenze.c")] }), ` ${ctx.unit}`)],
        "Vergleiche B(14) und B(15) in der Tabelle: Wie groß ist der Unterschied noch?", `Die Werte nähern sich ${fmt(G)} ${ctx.unit}.`, (() => {
        const v = iter(B0, 15);
        return [
          wl("Letzte Zeilen ansehen", "Am Ende der Tabelle ändern sich die Werte nur noch ganz wenig von Zeile zu Zeile.", undefined, [14, 15].map((n) => `B(${n}) = ${fixed(v[n], 2)}`)),
          wl("Grenze ablesen", `Die Werte kommen immer näher an ${fmt(G)} ${ctx.unit} heran. Das ist die Grenze G.`, undefined, [`G = ${fmt(G)}`]),
          wl("Kontrolle", "An der Grenze ändert die Formel den Wert nicht mehr: Setzt man G für B(n − 1) ein, kommt wieder G heraus.", undefined, [`${fmt(b)} · ${fmt(G)} + ${fmt(c)} = ${fmt(r6(b * G + c))}`]),
        ];
      })(), `In den letzten Zeilen steht B(14) = ${fixed(iter(B0, 15)[14], 2)} und B(15) = ${fixed(iter(B0, 15)[15], 2)}. Der Unterschied ist nur ${fixed(Math.abs(iter(B0, 15)[15] - iter(B0, 15)[14]), 2)}.`)],
    };
  }
  if (level === 2) {
    const B0 = pick(rng, [0, r6(G / 2), r6(G * 1.5)]);
    return {
      context: ctx.id,
      intro: [text(`${ctx.s}: ${$(formula)}, B(0) = ${fmt(B0)}. An der Grenze G ändert sich der Bestand nicht mehr.`)],
      steps: [
        step("Stelle die Gleichung für die Grenze G auf.", [text({ gap: "equation", answer: `G = ${String(b)}*G + ${String(c)}`, vars: ["G"], form: "model", mistakes: [{ equation: `G = ${String(b)}*G`, message: "c kommt in jedem Schritt dazu – auch an der Grenze." }, { equation: `G = ${String(b)} + ${String(c)}`, message: "Rechts steht der nächste Wert: b mal G plus c." }] })],
          `Setz in B(n) = ${fmt(b)} · B(n − 1) + ${fmt(c)} für beide B den Wert G ein.`, `G = ${fmt(b)} · G + ${fmt(c)}`, [
          wl("Idee", "An der Grenze ändert sich der Bestand nicht mehr. Der neue Wert B(n) ist dann derselbe wie der alte Wert B(n − 1): beide sind G.", undefined, ["B(n) = G", "B(n − 1) = G"]),
          wl("Einsetzen", "Schreibe in die Formel auf beiden Seiten G statt B(n) und B(n − 1).", undefined, [`B(n) = ${fmt(b)} · B(n − 1) + ${fmt(c)}`, `G = ${fmt(b)} · G + ${fmt(c)}`]),
        ]),
        step2("Berechne G.", [text("G = ", num(G, { mistakes: [mk(r6(c / b), "Bring erst alle G auf eine Seite.", "G − b · G = c.", "grenze.umstellen"), mk(r6(c / (1 + b)), "G − b · G = (1 − b) · G.", "Vorzeichen beim Zusammenfassen.", "grenze.vorzeichen")] }))],
          `Bring alle G auf eine Seite: Was ergibt G − ${fmt(b)} · G?`, `G − ${fmt(b)}G = ${fmt(c)} → ${fmt(r6(1 - b))}G = ${fmt(c)} → G = ${fmt(G)}`, [
            wl("Umstellen", `G − ${fmt(b)} · G = ${fmt(c)}`), wl("Zusammenfassen", `${fmt(r6(1 - b))} · G = ${fmt(c)}`), wl("Teilen", `G = ${fmt(c)} : ${fmt(r6(1 - b))} = ${fmt(G)}`),
          ], `Zieh auf beiden Seiten ${fmt(b)} · G ab, links bleibt ${fmt(r6(1 - b))} · G. Teile dann ${fmt(c)} durch ${fmt(r6(1 - b))}.`),
      ],
    };
  }
  // Stufe 3: Startwert von oben/unten
  const lo = r6(G * pick(rng, [0, 0.25, 0.5])), hi = r6(G * pick(rng, [1.5, 2, 3]));
  const correct = "Beide Folgen nähern sich derselben Grenze – eine von unten, eine von oben. Der Startwert ändert die Grenze nicht.";
  const wrong = ["Mit dem größeren Startwert ist auch die Grenze größer, weil die Folge von oben kommt und sich deshalb weiter oben einpendelt.", "Die Folge mit dem großen Startwert wächst immer weiter, weil sie ihren Startwert nie unterschreiten kann.", "Nur die Folge mit dem kleinen Startwert hat eine Grenze; die andere Folge wächst unbeschränkt."];
  const vLo = iter(lo, 12), vHi = iter(hi, 12);
  return {
    context: ctx.id,
    intro: [text(`${ctx.s}: ${$(formula)} mit zwei verschiedenen Startwerten.`), { t: "table", head: [["n"], ["Start " + fmt(lo)], ["Start " + fmt(hi)]], rows: vLo.map((v, n) => [[String(n)], [fixed(v, 2)], [fixed(vHi[n], 2)]]) } as Content],
    steps: [
      step2("Welche Aussage stimmt?", [choice(rng, correct, wrong, {
        [wrong[0]]: "Schau auf die letzten Zeilen beider Spalten.",
        [wrong[1]]: "Die obere Folge wird kleiner – sie nähert sich von oben.",
        [wrong[2]]: "Auch die Werte der anderen Folge ändern sich immer weniger.",
      })], `Vergleiche die letzten Zeilen der Spalten zu ${fmt(lo)} und ${fmt(hi)}.`, correct, [
        wl("Letzte Zeilen", "Schau in der Tabelle auf die letzte Zeile beider Spalten.", undefined, [`Start ${fmt(lo)}: B(12) = ${fixed(vLo[12], 2)}`, `Start ${fmt(hi)}: B(12) = ${fixed(vHi[12], 2)}`]),
        wl("Richtung", `Die Folge mit Start ${fmt(lo)} wird größer (von unten), die mit Start ${fmt(hi)} wird kleiner (von oben). Beide kommen auf fast denselben Wert zu.`),
        wl("Ergebnis", correct),
      ], `In der letzten Zeile steht bei Start ${fmt(lo)} der Wert ${fixed(vLo[12], 2)} und bei Start ${fmt(hi)} der Wert ${fixed(vHi[12], 2)}. Beide liegen nah beieinander.`),
      step2("Berechne die Grenze und deute sie.", [text(`Auf Dauer sind etwa `, num(G, { mistakes: [mk(hi, "Der Startwert ist nicht die Grenze.", "Die Grenze hängt nur von b und c ab.", "grenze.start")] }), ` ${ctx.unit} vorhanden – egal, womit man anfängt.`)],
        `An der Grenze gilt G = ${fmt(b)} · G + ${fmt(c)}.`, `G = ${fmt(c)} : (1 − ${fmt(b)}) = ${fmt(G)}`, [
        wl("Gleichung für G", "An der Grenze ändert sich nichts mehr: Der neue und der alte Wert sind beide G.", undefined, [`G = ${fmt(b)} · G + ${fmt(c)}`]),
        wl("Umstellen", `Ziehe auf beiden Seiten ${fmt(b)} · G ab und fasse G zusammen.`, undefined, [`G − ${fmt(b)} · G = ${fmt(c)}`, `${fmt(r6(1 - b))} · G = ${fmt(c)}`]),
        wl("Teilen", `Teile durch ${fmt(r6(1 - b))}.`, undefined, [`G = ${fmt(c)} : ${fmt(r6(1 - b))} = ${fmt(G)}`]),
        wl("Deuten", `Auf Dauer sind etwa ${fmt(G)} ${ctx.unit} vorhanden. Der Startwert kommt in der Rechnung gar nicht vor, deshalb ist die Grenze für jeden Start dieselbe.`),
      ], `Zieh auf beiden Seiten ${fmt(b)} · G ab, links bleibt ${fmt(r6(1 - b))} · G. Teile dann ${fmt(c)} durch ${fmt(r6(1 - b))}.`),
    ],
  };
}

// wmodell-bewerten -----------------------------------------------------------

const BEW_CTX = [
  { id: "sonnenblume", w: "Höhe einer Sonnenblume", brake: "begrenzen Licht, Wasser und die Pflanze selbst das Wachstum", yl: "Höhe in dm", S: 300, s: "Eine Sonnenblume ist 10 cm hoch und wächst anfangs jede Woche um 25 %.", a: 10, b: 1.25, T: 30, unit: "cm", tu: "Wochen", limit: "Eine Sonnenblume wird höchstens etwa 3 m hoch." },
  { id: "kaninchen", w: "Kaninchen auf einer Insel", brake: "bremsen Platz und Futter das Wachstum", yl: "Anzahl in 100", S: 600, s: "Auf einer kleinen Insel leben 20 Kaninchen; ihre Zahl wächst anfangs jedes Jahr um 60 %.", a: 20, b: 1.6, T: 20, unit: "Kaninchen", tu: "Jahren", limit: "Auf der Insel ist nur Platz und Futter für einige hundert Tiere." },
  { id: "seerosen", w: "Seerosenfläche auf einem Teich", brake: "ist der Teich zugewachsen", yl: "Fläche in 100 m²", S: 500, s: "Auf einem Teich bedecken Seerosen 2 m²; die Fläche wächst anfangs jede Woche um 40 %.", a: 2, b: 1.4, T: 20, unit: "m²", tu: "Wochen", limit: "Der Teich ist nur 500 m² groß." },
  { id: "video", w: "Aufrufe eines Schulvideos", brake: "haben fast alle Interessierten es schon gesehen", yl: "Aufrufe in 1000", S: null, s: "Ein Schulvideo hat 100 Aufrufe; die Zahl verdreifacht sich anfangs jeden Tag.", a: 100, b: 3, T: 20, unit: "Aufrufe", tu: "Tagen", limit: "Auf der Erde leben rund 8 Milliarden Menschen." },
  { id: "hefe", w: "Hefezellen in einer Nährlösung", brake: "reicht die Nährlösung nicht mehr", yl: "Anzahl in Mio.", S: 1000000, s: "In einem Glas mit Nährlösung sind 1000 Hefezellen; ihre Zahl verdoppelt sich anfangs jede Stunde.", a: 1000, b: 2, T: 40, unit: "Zellen", tu: "Stunden", limit: "Die Nährlösung reicht nur für eine begrenzte Zahl von Zellen." },
  { id: "app", w: "Nutzer einer Schul-App", brake: "sind fast alle an der Schule schon dabei", yl: "Nutzer in 100", S: 900, s: "Eine Schul-App hat 50 Nutzer; ihre Zahl wächst anfangs jede Woche um 30 %.", a: 50, b: 1.3, T: 30, unit: "Nutzer", tu: "Wochen", limit: "Die Schule hat 900 Schülerinnen und Schüler." },
];

function bewerten(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, BEW_CTX);
  if (level === 1) {
    const T = ctx.T + randInt(rng, -6, 6);
    const val = ctx.a * ctx.b ** T;
    const correct = `Das Modell beschreibt nur den Anfang gut; später ${ctx.brake}.`;
    const wrong = ["Das Modell passt immer, weil exponentielles Wachstum nie aufhört und die Werte immer weiter steigen.", "Das Modell ist von Anfang an falsch, weil die Werte schon in den ersten Schritten viel zu schnell wachsen.", "Das Modell passt nur für spätere Zeiten, weil es am Anfang langsamer wächst als die Messwerte."];
    return {
      context: ctx.id,
      intro: [text(`${ctx.s} Modell: ${$(`f(t) = ${texNum(ctx.a)} \\cdot ${texNum(ctx.b)}^{t}`)} (t in ${ctx.tu}). ${ctx.limit}`)],
      steps: [
        step2(`Berechne mit dem Modell den Wert nach ${T} ${ctx.tu} (auf Ganze gerundet).`, [text(`f(${T}) ≈ `, numR(val, 0, { width: 12, mistakes: [mk(Math.round(ctx.a * ctx.b * T), "Das Modell ist exponentiell: b hoch t, nicht b mal t.", "Du hast a · b · t gerechnet.", "potenz.mal")] }), ` ${ctx.unit}`)],
          `Tippe ${fmt(ctx.a)} · ${fmt(ctx.b)}^${T} in den Taschenrechner.`, `f(${T}) = ${fmt(ctx.a)} · ${fmt(ctx.b)}^${T} ≈ ${fmt(Math.round(val))}`, [
          wl("Einsetzen", `Setze t = ${T} in f(t) = ${fmt(ctx.a)} · ${fmt(ctx.b)}ᵗ ein.`, undefined, [`f(${T}) = ${fmt(ctx.a)} · ${fmt(ctx.b)}^${T}`]),
          wl("Reihenfolge", `Beim Eintippen gilt Potenz vor Punkt: erst die Potenz ${fmt(ctx.b)}^${T}, dann mal ${fmt(ctx.a)}. Das Malnehmen mit ${fmt(ctx.a)} darf nicht vor dem Potenzieren stattfinden.`),
          wl("Ergebnis", `Der Taschenrechner liefert den Wert, den du auf Ganze rundest.`, undefined, [`f(${T}) ≈ ${fmt(Math.round(val))} ${ctx.unit}`]),
        ], `Rechne zuerst ${fmt(ctx.b)}^${T} ≈ ${fixed(ctx.b ** T, 2)}. Dann mal ${fmt(ctx.a)}.`),
        step2("Beurteile das Modell.", [choice(rng, correct, wrong, {
          [wrong[0]]: "Vergleiche deinen Wert mit der Angabe im Text.",
          [wrong[1]]: "Für die ersten Zeitschritte stimmen die Werte gut.",
          [wrong[2]]: "Gerade am Anfang passt das Modell – später wird es unrealistisch.",
        })], `Vergleiche dein Ergebnis mit der Angabe „${ctx.limit}“.`, correct, [
          wl("Modellwert", `Das Modell sagt nach ${T} ${ctx.tu} etwa ${fmt(Math.round(val))} ${ctx.unit} voraus.`),
          wl("Mit der Wirklichkeit vergleichen", ctx.S != null && val > ctx.S ? `Hinweis im Text: ${ctx.limit} Der Modellwert liegt weit darüber, das ist unmöglich.` : `Hinweis im Text: ${ctx.limit} Das Modell kennt keine Obergrenze: Es multipliziert in jedem Zeitschritt mit ${fmt(ctx.b)} und würde diese Grenze bald überschreiten.`),
          wl("Schluss", `Am Anfang, solange noch genug Platz und Vorrat da ist, passt das Modell. Später wird es knapp und das Wachstum wird gebremst, das kennt das Modell nicht. Deshalb gilt: ${correct}`),
        ], ctx.id === "sonnenblume"
          ? `Rechne die 3 m aus dem Text in cm um: ${fmt(ctx.S as number)} cm. Vergleiche das mit deinem Modellwert.`
          : ctx.S != null
            ? `Die Grenze aus dem Text sind ${fmt(ctx.S)} ${ctx.unit}. Vergleiche sie mit deinem Modellwert.`
            : `Im Text sind es rund 8 Milliarden Menschen. Rechne deinen Modellwert in Milliarden um und vergleiche.`),
      ],
    };
  }
  if (level === 2) {
    // zwei Zeiträume, zwei Modelle
    const kind = pick(rng, ["exp-begr", "lin-begr", "exp-lin"] as const);
    const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const G = pick(rng, [6, 6.5, 7]);
    const f = (x: number) => kind === "exp-begr" ? G / (1 + 30 * Math.exp(-0.9 * x))
      : kind === "lin-begr" ? (x <= 4 ? 0.5 + 1.2 * x : G - (G - 5.3) * 0.6 ** (x - 4))
        : (x <= 5 ? 0.2 * 1.5 ** x : 0.2 * 1.5 ** 5 + 0.62 * (x - 5));
    const ys = xs.map((x) => Math.max(0.05, rd(f(x) + 0.1 * (2 * rng() - 1), 2)));
    const names = { exp: "exponentielles Wachstum", begr: "begrenztes Wachstum", lin: "lineares Wachstum" };
    const [m1, m2] = kind === "exp-begr" ? ["exp", "begr"] as const : kind === "lin-begr" ? ["lin", "begr"] as const : ["exp", "lin"] as const;
    const pers = kind === "exp-begr" ? ["Zeitraum 0 bis 3", "Zeitraum 7 bis 10"] : ["Zeitraum 0 bis 4", "Zeitraum 6 bis 10"];
    const right = shuffle(rng, [names.exp, names.begr, names.lin]);
    const leftOrder = shuffle(rng, [0, 1]);
    const left = leftOrder.map((i) => pers[i]);
    const answer = leftOrder.map((i) => right.indexOf(names[i === 0 ? m1 : m2]));
    const why: Record<string, string> = { exp: "Die Zunahme wird von Schritt zu Schritt größer – die Punkte werden immer steiler.", begr: "Die Zunahme wird immer kleiner, die Werte nähern sich einer Grenze.", lin: "Die Punkte steigen gleichmäßig – wie auf einer Geraden." };
    return {
      context: ctx.id,
      intro: [text(`Messwerte: ${ctx.w} (Zeit in ${ctx.tu}).`), coord({ xMin: 0, xMax: 10, yMin: 0, yMax: 8 }, { dots: dotsOf(xs, ys), xLabel: `Zeit in ${ctx.tu}`, yLabel: ctx.yl })],
      steps: [step2("Welches Modell passt in welchem Zeitraum?", [{ t: "match", left, right, answer,
        mistakes: leftOrder.flatMap((i, li) => right.map((_, j) => (j === answer[li] ? null : { left: li, right: j, message: why[i === 0 ? m1 : m2] })).filter((m): m is { left: number; right: number; message: string } => !!m)),
      }], `Vergleiche ${left[0]} und ${left[1]}: Wird die Punktwolke dort steiler, flacher oder gleichmäßig?`, `${pers[0]}: ${names[m1]}; ${pers[1]}: ${names[m2]}`, [
        wl(pers[0], why[m1]),
        wl(pers[1], why[m2]),
      ], `Im ${pers[0]} ist der Abstand von 0 zu 1 etwa ${fmt(r6(ys[1] - ys[0]))}. Vergleiche ihn mit dem von 1 zu 2.`)],
    };
  }
  // Stufe 3: zwei Modelle vergleichen
  const c3 = ctx.S === null || ctx.S > 1000 ? pickWhere(rng, BEW_CTX, (c) => c.S !== null && c.S <= 1000) : ctx;
  const a = c3.a, bb = c3.b, S = c3.S as number;
  const q = rd(((S - a * bb ** 2) / (S - a)) ** 0.5, 3);
  const T1 = pick(rng, [1, 2, 3]), T2 = pick(rng, [12, 15, 18, 20, 25, 30]);
  const f = (x: number) => a * bb ** x, g = (x: number) => S - (S - a) * q ** x;
  const correct = `Kurzfristig passen beide Modelle ähnlich gut; langfristig überschreitet das exponentielle Modell die Obergrenze, das begrenzte bleibt darunter.`;
  const wrong = ["Kurzfristig sind beide Modelle brauchbar; langfristig ist das exponentielle Modell genauer, weil es den Trend am Anfang besser trifft und so weiter wächst.", "Das exponentielle Modell ist langfristig realistischer, weil es größere Werte liefert und so die Obergrenze überschreitet.", "Beide Modelle sind unbrauchbar, weil ihre Prognosen weit auseinanderliegen und niemand entscheiden kann, welchem man glauben soll."];
  return {
    context: c3.id,
    intro: [text(`${c3.s} Zwei Modelle (t in ${c3.tu}): ${$(`f(t) = ${texNum(a)} \\cdot ${texNum(bb)}^{t}`)} und ${$(`g(t) = ${texNum(S)} - ${texNum(S - a)} \\cdot ${texNum(q)}^{t}`)}. ${c3.limit}`)],
    steps: [
      step2("Berechne die Prognosen beider Modelle (auf Ganze gerundet).", [
        text(`f(${T1}) ≈ `, numR(f(T1), 0), `     g(${T1}) ≈ `, numR(g(T1), 0)),
        text(`f(${T2}) ≈ `, numR(f(T2), 0, { width: 12 }), `     g(${T2}) ≈ `, numR(g(T2), 0)),
      ], `Setz t = ${T1} und t = ${T2} in beide Gleichungen ein.`, `f(${T1}) ≈ ${fmt(Math.round(f(T1)))}, g(${T1}) ≈ ${fmt(Math.round(g(T1)))}; f(${T2}) ≈ ${fmt(Math.round(f(T2)))}, g(${T2}) ≈ ${fmt(Math.round(g(T2)))}`, [
        wl("Modell f", `Setze die Zeiten in f(t) = ${fmt(a)} · ${fmt(bb)}ᵗ ein: erst die Potenz, dann mal ${fmt(a)}.`, undefined, [`f(${T1}) = ${fmt(a)} · ${fmt(bb)}^${T1} ≈ ${fmt(Math.round(f(T1)))}`, `f(${T2}) = ${fmt(a)} · ${fmt(bb)}^${T2} ≈ ${fmt(Math.round(f(T2)))}`]),
        wl("Modell g", `Setze die Zeiten in g(t) = ${fmt(S)} − ${fmt(S - a)} · ${fmt(q)}ᵗ ein: erst die Potenz, dann mal ${fmt(S - a)}, dann von ${fmt(S)} abziehen.`, undefined, [`g(${T1}) = ${fmt(S)} − ${fmt(S - a)} · ${fmt(q)}^${T1} ≈ ${fmt(Math.round(g(T1)))}`, `g(${T2}) = ${fmt(S)} − ${fmt(S - a)} · ${fmt(q)}^${T2} ≈ ${fmt(Math.round(g(T2)))}`]),
      ], `Rechne zuerst ${fmt(bb)}^${T1} ≈ ${fixed(bb ** T1, 3)} und ${fmt(q)}^${T1} ≈ ${fixed(q ** T1, 3)}. Daraus bekommst du f und g.`),
      step2("Deute die Abweichung.", [choice(rng, correct, wrong, {
        [wrong[0]]: `Vergleiche die Werte bei t = ${T2}.`,
        [wrong[1]]: "Größere Werte sind nicht automatisch realistischer – denk an die Angabe im Text.",
        [wrong[2]]: `Bei t = ${T1} liegen die Werte nah beieinander.`,
      })], `Vergleiche die Prognosen für die kleine und die große Zeit: Wo liegen sie nah beieinander?`, correct, [
        wl("Kurzfristig", `Bei t = ${T1} sagen beide Modelle ähnliche Werte voraus. Am Anfang lassen sich beide verwenden.`, undefined, [`f(${T1}) ≈ ${fmt(Math.round(f(T1)))}`, `g(${T1}) ≈ ${fmt(Math.round(g(T1)))}`]),
        wl("Langfristig", `Bei t = ${T2} liegen die Werte weit auseinander. Die Obergrenze ist ${fmt(S)}: ${f(T2) > S ? `f liefert ${fmt(Math.round(f(T2)))} und liegt darüber, das ist unmöglich` : `f wächst weiter und überschreitet sie bald`}; g bleibt immer unter ${fmt(S)}.`, undefined, [`f(${T2}) ≈ ${fmt(Math.round(f(T2)))}`, `g(${T2}) ≈ ${fmt(Math.round(g(T2)))}`, `Obergrenze: ${fmt(S)}`]),
        wl("Schluss", correct),
      ], `Bei t = ${T1} sind die Werte ähnlich, bei t = ${T2} weit auseinander. Die Obergrenze liegt bei ${fmt(S)}.`),
    ],
  };
}

// ===========================================================================
// 3.6 Exponentialgleichungen und Logarithmus

const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
/** log₂(8) als Text (ganzzahlige Basis) */
const logTxt = (b: number, a: string) => `log${fmt(b).split("").map((d) => SUB[d] ?? d).join("")}(${a})`;
const logTex = (b: number | string, a: string) => `\\log_{${typeof b === "number" ? texNum(b) : b}}\\left(${a}\\right)`;

/** Umformungskette mit wählbarem Relationszeichen (= oder ≈) je Zeile */
function chainR(lines: { l: TexArg; rel?: string; r: TexArg; cmd?: [string, string] }[]): MathContent {
  const parts: TexArg[] = ["\\begin{aligned}"];
  lines.forEach((ln, i) => { if (i) parts.push(" \\\\ "); parts.push(ln.l, ` &${ln.rel ?? "="} `, ln.r, ln.cmd ? ` && \\cmd{${ln.cmd[0]}}{${ln.cmd[1]}}` : " && "); });
  parts.push("\\end{aligned}");
  return { ...joinTex(parts, ""), align: "left" };
}

// logarithmus-definition -----------------------------------------------------

function logDefinition(level: Level, rng: Rng): Draft {
  const toPow = coin(rng);
  if (level <= 2) {
    const { b, n } = retry(() => {
      if (level === 1) { const b = pick(rng, [2, 3, 4, 5, 6, 7, 10]); const n = randInt(rng, 1, 6); return b ** n <= 100000 && !(n === 1 && coin(rng, 0.7)) ? { b, n } : null; }
      const b = pick(rng, [2, 4, 5, 8, 10, 20, 0.5, 0.1, 0.2, 0.25, 0.4, 3, 7]);
      const n = pick(rng, [-3, -2, -1, 0, 0]);
      const a = b ** n;
      return okDec(a, 4) && a <= 1000 && !(n === 0 && b < 1) ? { b, n } : null;
    });
    const a = r6(b ** n);
    const aT = valTex(a);
    if (toPow) {
      return {
        steps: [step("Schreibe als Potenz.", [
          mathC(`${logTex(b, aT)} = ${texNum(n)}`),
          { t: "math", tex: "\\slot{0}^{\\slot{1}} = \\slot{2}", slots: [
            num(b, { mistakes: [mk(n, "Die Basis des Logarithmus wird die Basis der Potenz.", "$\\log_b(a) = n$ heißt $b^n = a$.", "log.basis-exponent")] }),
            num(n, { mistakes: [mk(a, "Der Logarithmus ist der Exponent – nicht der Potenzwert.", "Das Ergebnis des Logarithmus steht oben im Exponenten.", "log.exponent-wert")] }),
            num(a, { mistakes: [mk(n, "Rechts steht der Wert, von dem der Logarithmus genommen wird.", "$\\log_b(a) = n$ heißt $b^n = a$.", "log.wert-exponent")] }),
          ] },
        ], `Der Logarithmuswert ${n < 0 ? "rechts vom Gleichheitszeichen" : t(n)} ist der Exponent. Die Basis steht unten am log.`, `${logTxt(b, valTxt(a))} = ${t(n)} bedeutet ${fmt(b)}^${n < 0 ? `(${t(n)})` : n} = ${valTxt(a)}`, [
          wl("Bedeutung", `${logTxt(b, valTxt(a))} ist der Exponent, mit dem man ${fmt(b)} potenzieren muss, um ${valTxt(a)} zu erhalten.`),
          wl("Potenz", `${fmt(b)}^${n < 0 ? `(${t(n)})` : n} = ${valTxt(a)}`),
        ])],
      };
    }
    return {
      steps: [step("Schreibe mit dem Logarithmus.", [
        mathC(`${b < 1 ? `\\left(${texNum(b)}\\right)` : texNum(b)}^{${texNum(n)}} = ${aT}`),
        { t: "math", tex: "\\log_{\\slot{0}}\\left(\\slot{1}\\right) = \\slot{2}", slots: [
          num(b, { mistakes: [mk(n, "Die Basis der Potenz wird die Basis des Logarithmus.", "$b^n = a$ heißt $\\log_b(a) = n$.", "log.basis-exponent")] }),
          num(a, { mistakes: [mk(n, "In die Klammer kommt der Potenzwert.", "Der Logarithmus fragt: b hoch wie viel ergibt a?", "log.wert-exponent")] }),
          num(n, { mistakes: [mk(a, "Das Ergebnis des Logarithmus ist der Exponent.", "$\\log_b(a) = n$.", "log.exponent-wert")] }),
        ] },
      ], `Der Exponent ${n < 0 ? `(${t(n)})` : n} ist das Ergebnis des Logarithmus. Der Potenzwert kommt in die Klammer.`, `${fmt(b)}^${n < 0 ? `(${t(n)})` : n} = ${valTxt(a)} bedeutet ${logTxt(b, valTxt(a))} = ${t(n)}`, [
        wl("Teile der Potenz benennen", `In ${fmt(b)}^${n < 0 ? `(${t(n)})` : n} = ${valTxt(a)} ist ${fmt(b)} die Basis, ${t(n)} der Exponent und ${valTxt(a)} der Wert der Potenz.`),
        wl("Was der Logarithmus fragt", `Der Logarithmus fragt: „${fmt(b)} hoch wie viel ergibt ${valTxt(a)}?“ Die Antwort ist der Exponent ${t(n)}.`),
        wl("Aufschreiben", "Die Basis bleibt unten am log, der Wert der Potenz kommt in die Klammer, der Exponent ist das Ergebnis.", undefined, [`${fmt(b)}^${n < 0 ? `(${t(n)})` : n} = ${valTxt(a)}  ⇔  ${logTxt(b, valTxt(a))} = ${t(n)}`]),
      ])],
    };
  }
  // Stufe 3: Bruch im Exponenten
  const cands: { b: number; p: number; q: number; a: number }[] = [];
  for (const k of [2, 3, 5, 10]) for (const q of [2, 3, 4]) for (let p = 1; p <= 5; p++) {
    const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
    if (g(p, q) !== 1) continue;
    const b = k ** q, a = k ** p;
    if (b <= 1000 && a <= 1000) cands.push({ b, p, q, a });
  }
  const { b, p, q, a } = pick(rng, cands);
  if (toPow) {
    return {
      steps: [step("Schreibe als Potenz.", [
        mathC(`${logTex(b, texNum(a))} = \\frac{${p}}{${q}}`),
        { t: "math", tex: "\\slot{0}^{\\frac{\\slot{1}}{\\slot{2}}} = \\slot{3}", slots: [num(b, { mistakes: [mk(a, "Die Basis des Logarithmus wird die Basis der Potenz.", "$\\log_b(a) = n$ heißt $b^n = a$.", "log.basis-wert")] }), num(p), num(q), num(a, { mistakes: [mk(b, "Rechts steht der Wert aus der Klammer.", "$\\log_b(a) = n$ heißt $b^n = a$.", "log.wert-basis")] })],
          groups: [{ kind: "frac", num: 1, den: 2, value: [p, q], reduce: "remark" }] },
      ], `Der Logarithmuswert ${p}/${q} ist der Exponent. Die Basis steht unten am log.`, `${fmt(b)}^(${p}/${q}) = ${fmt(a)}`, [
        wl("Umschreiben", `${logTxt(b, fmt(a))} = ${p}/${q} bedeutet ${fmt(b)}^(${p}/${q}) = ${fmt(a)}`),
        wl("Probe", `${fmt(b)}^(1/${q}) = ${fmt(Math.round(b ** (1 / q)))}, hoch ${p}: ${fmt(a)}`),
      ])],
    };
  }
  return {
    steps: [step("Schreibe mit dem Logarithmus.", [
      mathC(`${texNum(b)}^{\\frac{${p}}{${q}}} = ${texNum(a)}`),
      { t: "math", tex: "\\log_{\\slot{0}}\\left(\\slot{1}\\right) = \\frac{\\slot{2}}{\\slot{3}}", slots: [num(b, { mistakes: [mk(a, "Die Basis der Potenz wird die Basis des Logarithmus.", "$b^n = a$ heißt $\\log_b(a) = n$.", "log.basis-wert")] }), num(a, { mistakes: [mk(b, "In die Klammer kommt der Potenzwert.", "$b^n = a$ heißt $\\log_b(a) = n$.", "log.wert-basis")] }), num(p), num(q)],
        groups: [{ kind: "frac", num: 2, den: 3, value: [p, q], reduce: "remark" }] },
    ], `Der Exponent ${p}/${q} ist das Ergebnis des Logarithmus. Der Potenzwert kommt in die Klammer.`, `${logTxt(b, fmt(a))} = ${p}/${q}`, [
      wl("Teile der Potenz benennen", `In ${fmt(b)}^(${p}/${q}) = ${fmt(a)} ist ${fmt(b)} die Basis, ${p}/${q} der Exponent und ${fmt(a)} der Wert der Potenz. Der Exponent darf auch ein Bruch sein.`),
      wl("Aufschreiben", "Die Basis bleibt unten am log, der Wert der Potenz kommt in die Klammer, der Exponent ist das Ergebnis.", undefined, [`${fmt(b)}^(${p}/${q}) = ${fmt(a)}  ⇔  ${logTxt(b, fmt(a))} = ${p}/${q}`]),
      wl("Probe", `Die ${q}. Wurzel aus ${fmt(b)} ist ${fmt(Math.round(b ** (1 / q)))}, hoch ${p} ergibt ${fmt(a)}. Das passt.`),
    ])],
  };
}

// logarithmus-kopf -----------------------------------------------------------

interface LogItem { b: number; a: number; x: number; bT: string; aT: string; txt: string }
function logItem(b: number, a: number, x: number): LogItem {
  const bT = texNum(b), aT = valTex(a);
  return { b, a, x, bT, aT, txt: logTxt(b, valTxt(a)) };
}

function logKopf(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const make = (): LogItem => retry(() => {
      if (level === 1) { const b = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10]); const n = randInt(rng, 1, 10); return b ** n <= (b === 2 ? 1024 : 1000) && (n > 1 || coin(rng, 0.3)) ? logItem(b, b ** n, n) : null; }
      const kind = randInt(rng, 0, 3);
      if (kind === 0) { const b = pick(rng, [2, 3, 4, 5, 10]); const n = randInt(rng, 1, 4); return logItem(b, r6(b ** -n), -n); }
      if (kind === 1) { const b = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]); return coin(rng) ? logItem(b, b, 1) : logItem(b, 1, 0); }
      const b = pick(rng, [0.5, 0.1, 0.2, 0.25]); const n = pick(rng, [-4, -3, -2, 2, 3]); const a = r6(b ** n); return a <= 1000 ? logItem(b, a, n) : null;
    });
    const items = retry(() => { const it = [make(), make(), make()]; return new Set(it.map((i) => i.txt)).size === 3 ? it : null; });
    const ri = items.find((it) => it.x !== 0 && it.x !== 1);
    const retryKopf = !ri ? undefined
      : ri.x > 1 ? `Multipliziere ${fmt(ri.b)} so oft mit sich selbst, bis ${valTxt(ri.a)} herauskommt, und zähl die Faktoren.`
      : `Bilde den Kehrwert von ${valTxt(ri.a)} und zähle, wie oft ${fmt(ri.b)} als Faktor darin steckt.`;
    return {
      steps: [step2("Bestimme.", items.map((it) => ({ t: "math", tex: `${logTex(it.b, it.aT)} = \\slot{0}`, slots: [num(it.x, { mistakes: [
        ...(it.x !== 0 && Math.abs(it.a) >= 1 ? [mk(r6(it.a / it.b), "Der Logarithmus ist der Exponent – nicht der Quotient.", "Frag: Basis hoch wie viel ergibt den Wert?", "log.quotient")] : []),
        ...(it.x !== 0 ? [mk(-it.x, "Prüfe das Vorzeichen: Ist der Wert größer oder kleiner als 1?", it.b > 1 ? "Werte zwischen 0 und 1 haben bei einer Basis größer als 1 einen negativen Logarithmus." : "Bei einer Basis unter 1 dreht sich das Vorzeichen: bˣ wächst, wenn x kleiner wird.", "log.vorzeichen")] : []),
        ...(it.a === 1 ? [mk(1, "b¹ = b, aber b hoch wie viel ergibt 1?", "Jede Zahl hoch 0 ergibt 1.", "log.eins")] : []),
      ] })] }) as Content),
      `Frag bei der ersten Aufgabe: ${Number.isInteger(items[0].b) ? fmt(items[0].b) : "die Basis"} hoch wie viel ergibt den Wert in der Klammer?`, items.map((it) => `${it.txt} = ${t(it.x)}, weil ${fmt(it.b)}^${it.x < 0 ? `(${t(it.x)})` : it.x} = ${valTxt(it.a)}`).join("; "),
      items.map((it) => wl(it.txt, `${fmt(it.b)}^${it.x < 0 ? `(${t(it.x)})` : it.x} = ${valTxt(it.a)}, also ${t(it.x)}`)), retryKopf)],
    };
  }
  // Stufe 3: Ergebnis ist ein Bruch
  const make3 = (): { b: number; a: number; p: number; q: number } => retry(() => {
    const k = pick(rng, [2, 3, 5]);
    const qa = randInt(rng, 1, k === 5 ? 2 : 4), pa = randInt(rng, 1, k === 5 ? 3 : 5);
    const bInv = coin(rng, 0.25), aInv = coin(rng, 0.3);
    const b = bInv ? k ** -qa : k ** qa;
    const a = aInv ? k ** -pa : k ** pa;
    if (qa === 1 && !bInv) return null;
    if (b > 100 || a > 1000 || (bInv && !okDec(b, 4))) return null;
    let p = (aInv ? -pa : pa) * (bInv ? -1 : 1), q = qa;
    const g = (x: number, y: number): number => (y ? g(y, x % y) : Math.abs(x));
    const d = g(p, q); p /= d; q /= d;
    return q === 1 ? null : { b, a, p, q };
  });
  const items = retry(() => { const it = [make3(), make3()]; return it[0].b !== it[1].b || it[0].a !== it[1].a ? it : null; });
  return {
    steps: [step2("Bestimme und gib das Ergebnis als Bruch an.", items.map((it) => ({
      t: "math", tex: `${logTex(it.b, valTex(it.a))} = \\frac{\\slot{0}}{\\slot{1}}`, slots: [num(it.p), num(it.q)], groups: [{ kind: "frac", num: 0, den: 1, value: [it.p, it.q], reduce: "remark" }],
    }) as Content), `Schreib ${Number.isInteger(items[0].b) ? fmt(items[0].b) : "die Basis"} und den Wert aus der Klammer als Potenzen derselben Zahl und vergleiche die Exponenten.`,
    items.map((it) => `${logTxt(it.b, valTxt(it.a))} = ${t(it.p)}/${it.q}`).join("; "),
    items.map((it) => {
      const k = [2, 3, 5].find((k) => Math.abs(logb(it.b, k) - Math.round(logb(it.b, k))) < 1e-9 && Math.abs(logb(it.a, k) - Math.round(logb(it.a, k))) < 1e-9) ?? 2;
      const eb = Math.round(logb(it.b, k)), ea = Math.round(logb(it.a, k));
      const pw = (e: number) => `${k}^${e < 0 ? `(${t(e)})` : e}`;
      return wl(logTxt(it.b, valTxt(it.a)), `${fmt(it.b)} = ${pw(eb)} und ${valTxt(it.a)} = ${pw(ea)}; aus (${pw(eb)})ˣ = ${pw(ea)} folgt ${t(eb)} · x = ${t(ea)}, also x = ${t(it.p)}/${it.q}`);
    }), `Schreib beide Zahlen als Potenzen derselben Zahl. Teile dann die Hochzahl von ${valTxt(items[0].a)} durch die Hochzahl von ${fmt(items[0].b)}.`)],
  };
}

// logarithmus-taschenrechner -------------------------------------------------

function logTR(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { b, n } = retry(() => { const b = pick(rng, [2, 3, 5, 7, 1.5, 4, 6, 8, 9, 11, 12, 1.2]); const n = randInt(rng, 4, 12); const a = b ** n; return okDec(a, 4) && a <= 1e7 && a >= 100 ? { b, n } : null; });
    const a = r6(b ** n);
    return {
      steps: [
        step2("Berechne.", [{ t: "math", tex: `${logTex(b, texNum(a))} = \\slot{0}`, slots: [num(n, { mistakes: [mk(rd(Math.log10(a), 2), "Das ist lg(a) – du brauchst die Basis " + fmt(b) + ".", "Nutze die Taste log mit Basis oder lg(a) : lg(b).", "log.basis-10")] })] }],
          `Rechne lg(${fmt(a)}) : lg(${Number.isInteger(b) ? fmt(b) : "Basis"}) oder nutze die Taste log mit Basis.`, `${logTxt(b, fmt(a))} = ${n}`, [
          wl("Was gesucht ist", `${logTxt(b, fmt(a))} ist der Exponent, mit dem man ${fmt(b)} potenzieren muss, um ${fmt(a)} zu erhalten.`),
          wl("Rechnen", `Gib den Logarithmus mit Basis ${fmt(b)} in den Taschenrechner ein. Hat er nur die Taste lg, rechnest du lg(Wert) : lg(Basis).`, undefined, [`lg(${fmt(a)}) ≈ ${fixed(Math.log10(a), 4)}`, `lg(${fmt(b)}) ≈ ${fixed(Math.log10(b), 4)}`, `${logTxt(b, fmt(a))} ≈ ${fixed(Math.log10(a), 4)} : ${fixed(Math.log10(b), 4)} ≈ ${n}`]),
          wl("Probe", "Potenziere die Basis mit dem Ergebnis: Es muss der Wert in der Klammer herauskommen.", undefined, [`${fmt(b)}^${n} = ${fmt(a)}`]),
        ], `lg(${fmt(a)}) ≈ ${fixed(Math.log10(a), 4)} und lg(${fmt(b)}) ≈ ${fixed(Math.log10(b), 4)}. Teile den ersten Wert durch den zweiten.`),
        (() => {
          const claimOk = coin(rng, 0.4);
          const n2 = retry(() => { const k = randInt(rng, 3, 9); const v = b ** k; return k !== n && okDec(v, 4) && v <= 1e7 ? k : null; });
          const a2 = r6(b ** n2);
          const m = claimOk ? n2 : n2 + pick(rng, [-1, 1]);
          const who = pick(rng, NAMES);
          const pm = r6(b ** m);
          return step2(`${who} behauptet: Der Logarithmus unten hat den Wert ${m}. Prüfe durch Potenzieren, ohne den Logarithmus zu berechnen.`, [
            mathC(`${logTex(b, texNum(a2))} = ${m}\\;?`),
            text(`${fmt(b)}^${m} = `, num(pm, { width: 9, mistakes: [mk(r6(b * m), "Potenzieren heißt: die Basis mehrmals mit sich selbst multiplizieren.", "b · m statt bᵐ.", "potenz.mal")] })),
            text("Die Behauptung ", selR(rng, ["stimmt", "stimmt nicht"], claimOk ? 0 : 1, { 0: `Vergleiche ${fmt(b)}^${m} mit ${fmt(a2)}.`, 1: `Vergleiche ${fmt(b)}^${m} mit ${fmt(a2)}.` }), "."),
          ], `Rechne ${fmt(b)} hoch ${m} aus und vergleiche mit ${fmt(a2)}.`, claimOk ? `${fmt(b)}^${m} = ${fmt(a2)}: stimmt` : `${fmt(b)}^${m} = ${fmt(pm)} ≠ ${fmt(a2)}: stimmt nicht`, [
            wl("Idee", `${logTxt(b, fmt(a2))} = ${m} würde bedeuten: ${fmt(b)}^${m} = ${fmt(a2)}. Das kannst du nachprüfen, ohne den Logarithmus zu berechnen.`),
            wl("Potenz ausrechnen", `Multipliziere die Basis ${m}-mal mit sich selbst (oder nutze die Potenztaste).`, undefined, [`${fmt(b)}^${m} = ${fmt(pm)}`]),
            wl("Vergleichen", claimOk ? `${fmt(pm)} ist gleich ${fmt(a2)}, dem Wert in der Klammer. Die Behauptung stimmt.` : `${fmt(pm)} ist nicht ${fmt(a2)}, der Wert in der Klammer. Die Behauptung stimmt nicht. Richtig wäre ${logTxt(b, fmt(a2))} = ${n2}, denn ${fmt(b)}^${n2} = ${fmt(a2)}.`),
          ], `Fang mit ${fmt(b)} · ${fmt(b)} an und rechne bis ${m} Faktoren weiter.`);
        })(),
      ],
    };
  }
  if (level === 2) {
    const { b, a } = retry(() => { const b = pick(rng, [2, 3, 5, 1.5, 1.2, 0.5, 0.8, 4, 1.05]); const a = pick(rng, [7, 10, 12, 15, 20, 30, 50, 100, 0.3, 0.1, 2, 3, 25]); const x = logb(a, b); return Math.abs(x) >= 0.3 && Math.abs(x) < 60 && !nearHalf(x) && Math.abs(x - Math.round(x)) > 0.02 ? { b, a } : null; });
    const x = logb(a, b), xR = rd(x, 2);
    return {
      steps: [
        step2("Berechne und runde auf Hundertstel.", [{ t: "math", tex: `${logTex(b, texNum(a))} \\approx \\slot{0}`, slots: [numR(x, 2, { mistakes: [mk(rd(logb(b, a), 2), "Basis und Wert vertauscht: lg(a) : lg(b).", "Der Wert in der Klammer kommt in den Zähler.", "log.vertauscht"), mk(rd(Math.log10(a), 2), `Das ist lg(${fmt(a)}) – teile noch durch lg(${fmt(b)}).`, "Die Basis fehlt.", "log.basis-10")] })] }],
          `Rechne lg(${Number.isInteger(a) ? fmt(a) : "Wert"}) : lg(${Number.isInteger(b) ? fmt(b) : "Basis"}) oder nutze die Taste log mit Basis.`, `${logTxt(b, fmt(a))} ≈ ${fixed(x, 2)}`.replace(/log(\d)/, "log$1"), [
          wl("Was gesucht ist", `Gesucht ist der Exponent x mit ${fmt(b)}^x = ${fmt(a)}. Er ist keine ganze Zahl, deshalb brauchst du den Taschenrechner.`),
          wl("Rechnen", "Nutze die Taste log mit Basis oder rechne lg(Wert) : lg(Basis).", undefined, [`lg(${fmt(a)}) ≈ ${fixed(Math.log10(a), 4)}`, `lg(${fmt(b)}) ≈ ${fixed(Math.log10(b), 4)}`, `${fixed(Math.log10(a), 4)} : ${fixed(Math.log10(b), 4)} ≈ ${fixed(x, 4)}`]),
          wl("Runden", "Runde auf Hundertstel.", undefined, [`${logTxt(b, fmt(a))} ≈ ${fixed(x, 2)}`]),
        ], `lg(${fmt(a)}) ≈ ${fixed(Math.log10(a), 4)} und lg(${fmt(b)}) ≈ ${fixed(Math.log10(b), 4)}. Teile den ersten Wert durch den zweiten.`),
        step2("Mach die Probe mit dem gerundeten Wert (auf Zehntel).", [mathC(`${texNum(b)}^{${texNum(xR)}} \\approx \\,?`), text(`${fmt(b)}^${fmt(xR)} ≈ `, numR(b ** xR, 1))],
          "Setz dein gerundetes Ergebnis als Exponent ein.", `${fmt(b)}^${fmt(xR)} ≈ ${fixed(b ** xR, 1)} – fast ${fmt(a)}; der kleine Unterschied kommt vom Runden.`, [
          wl("Potenzieren", `Setze das gerundete Ergebnis ${fmt(xR)} als Exponent ein.`, undefined, [`${fmt(b)}^${fmt(xR)} ≈ ${fixed(b ** xR, 1)}`]),
          wl("Vergleichen", `Es kommt fast ${fmt(a)} heraus. Ganz genau stimmt es nicht, weil ${fmt(xR)} schon gerundet ist. Das Ergebnis ist also richtig.`),
        ], `Rechne ${fmt(b)} hoch ${fmt(xR)} mit der Potenztaste und runde auf eine Nachkommastelle.`),
      ],
    };
  }
  // Stufe 3: nur lg-Taste
  const { b, a } = retry(() => { const b = pick(rng, [2, 3, 5, 7, 1.5, 1.1, 0.5, 6]); const a = pick(rng, [5, 10, 20, 50, 100, 200, 1000, 40, 75, 0.2]); const x = logb(a, b); return b !== a && Math.abs(x) >= 0.3 && !nearHalf(x) && Math.abs(x - Math.round(x)) > 0.02 ? { b, a } : null; });
  const x = logb(a, b);
  return {
    steps: [step2("Dein Taschenrechner hat nur die Taste lg. Berechne auf Hundertstel gerundet.", [{
      t: "math", tex: `${logTex(b, texNum(a))} = \\frac{\\lg\\left(\\slot{0}\\right)}{\\lg\\left(\\slot{1}\\right)} \\approx \\slot{2}`,
      slots: [num(a, { mistakes: [mk(b, "Oben steht der Wert aus der Klammer.", "$\\log_b(a) = \\lg(a) : \\lg(b)$.", "lg.vertauscht")] }), num(b, { mistakes: [mk(a, "Unten steht die Basis.", "$\\log_b(a) = \\lg(a) : \\lg(b)$.", "lg.vertauscht")] }),
        numR(x, 2, { mistakes: [mk(rd(1 / x, 2), "Zähler und Nenner vertauscht.", "lg(a) : lg(b), nicht lg(b) : lg(a).", "lg.kehrwert"), mk(rd(Math.log10(a / b), 2), "lg(a) : lg(b) ist nicht lg(a : b).", "Du hast erst geteilt und dann logarithmiert.", "lg.quotient")] })],
    }], `Der Wert ${Number.isInteger(a) ? fmt(a) : "aus der Klammer"} kommt nach oben, die Basis ${Number.isInteger(b) ? fmt(b) : "aus der Angabe"} nach unten.`, `lg(${fmt(a)}) : lg(${fmt(b)}) ≈ ${fixed(Math.log10(a), 4)} : ${fixed(Math.log10(b), 4)} ≈ ${fixed(x, 2)}`, [
      wl("Umschreiben", `${logTxt(b, fmt(a))} = lg(${fmt(a)}) : lg(${fmt(b)})`),
      wl("Rechnen", `≈ ${fixed(Math.log10(a), 4)} : ${fixed(Math.log10(b), 4)} ≈ ${fixed(x, 2)}`),
    ], `Der lg des Werts in der Klammer ist ≈ ${fixed(Math.log10(a), 4)}, der lg der Basis ≈ ${fixed(Math.log10(b), 4)}. Teile den ersten Wert durch den zweiten.`)],
  };
}

// logarithmus-ordnen ---------------------------------------------------------

function logOrdnen(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    let items: { txt: string; v: number }[];
    let byBase = false;
    if (level === 1) {
      const b = pick(rng, [2, 3, 10]);
      const pool = b === 2 ? [0.25, 0.5, 1, 3, 5, 8, 10, 20, 32, 50, 100] : b === 3 ? [1 / 9, 1, 2, 3, 5, 10, 27, 50, 81, 100] : [0.01, 0.5, 1, 5, 10, 50, 200, 1000, 5000];
      items = sample(rng, pool, 4).map((a) => ({ txt: b === 10 ? `lg(${valTxt(a)})` : logTxt(b, valTxt(a)), v: logb(a, b) }));
    } else {
      // gleicher Wert, verschiedene Basen – auch nicht ganzzahlige Logarithmen; manchmal ein Logarithmus mit anderem Wert
      const lt = (b: number, a: number) => (b === 10 ? `lg(${fmt(a)})` : logTxt(b, fmt(a)));
      items = retry(() => {
        const V = pick(rng, [16, 20, 50, 64, 81, 100, 200, 256, 1000]);
        const bs = sample(rng, [2, 3, 4, 5, 8, 10, 16], randInt(rng, 3, 4)).filter((b) => b !== V);
        const list = bs.map((b) => ({ txt: lt(b, V), v: logb(V, b) }));
        if (coin(rng, 0.5)) { const b2 = pick(rng, [2, 3, 4, 5, 8, 10]), a2 = pick(rng, [8, 9, 30, 32, 125, 500]); list.push({ txt: lt(b2, a2), v: logb(a2, b2) }); }
        const vs = list.map((x) => x.v).sort((p, q) => p - q);
        return list.length >= 3 && list.length <= 5 && new Set(list.map((x) => x.txt)).size === list.length && vs.every((v, i) => i === 0 || v - vs[i - 1] >= 0.3) ? list : null;
      });
      byBase = true;
    }
    const { shown, answer } = retry(() => { const shown = shuffle(rng, items); const answer = shown.map((_, i) => i).sort((p, q) => shown[p].v - shown[q].v); return answer.every((v, i) => v === i) ? null : { shown, answer }; });
    const rev = [...answer].reverse();
    return {
      steps: [step2("Ordne der Größe nach. Beginne mit dem kleinsten Wert.", [
        { t: "sort", items: shown.map((s) => s.txt), answer, direction: "vom kleinsten zum größten Wert", mistakes: [{ order: rev, message: byBase && new Set(items.map((it) => it.txt.replace(/^.*\(/, ""))).size === 1 ? "Genau umgekehrt: Je größer die Basis, desto kleiner der Exponent, der zum selben Wert führt." : byBase ? "Genau umgekehrt – beginne mit dem kleinsten Wert." : "Genau umgekehrt – je größer der Wert in der Klammer, desto größer der Logarithmus." }] },
      ], byBase ? `Frag bei ${shown[0].txt}: Basis hoch wie viel ergibt den Wert? Große Basis heißt kleiner Exponent.` : `Frag bei ${shown[0].txt}: Basis hoch wie viel ergibt den Wert? Werte unter 1 haben negative Logarithmen.`,
      answer.map((i) => `${shown[i].txt} ${Number.isInteger(r6(shown[i].v)) ? "= " + t(r6(shown[i].v)) : "≈ " + fixed(shown[i].v, 1)}`).join(" < "),
      answer.map((i) => wl(shown[i].txt, Number.isInteger(r6(shown[i].v)) ? `= ${t(r6(shown[i].v))}` : `liegt zwischen ${t(Math.floor(shown[i].v))} und ${t(Math.floor(shown[i].v) + 1)}`)), `Beginne mit ${shown[0].txt} ≈ ${fixed(shown[0].v, 1)}. Vergleiche dann die anderen Einträge mit diesem Wert.`)],
    };
  }
  // Stufe 3: einschachteln
  const make = () => retry(() => {
    const b = pick(rng, [2, 3, 5, 10]);
    const a = b === 10 ? pick(rng, [3, 20, 50, 300, 700, 2000, 0.5, 0.03]) : randInt(rng, 3, b === 2 ? 200 : 300);
    const x = logb(a, b);
    return Math.abs(x - Math.round(x)) > 1e-9 && a !== b ? { b, a, lo: Math.floor(x), hi: Math.floor(x) + 1 } : null;
  });
  const items = retry(() => { const it = [make(), make()]; return it[0].a !== it[1].a || it[0].b !== it[1].b ? it : null; });
  return {
    steps: [step("Schachtele zwischen zwei aufeinanderfolgende ganze Zahlen ein.", items.map((it) => ({
      t: "math", tex: `\\slot{0} < ${it.b === 10 ? `\\lg\\left(${valTex(it.a)}\\right)` : logTex(it.b, valTex(it.a))} < \\slot{1}`,
      slots: [num(it.lo, { mistakes: [mk(r6(it.b ** it.lo), "Gesucht ist der Exponent, nicht die Potenz.", "Zwischen den Potenzen liegt der Wert – die Exponenten sind die Grenzen.", "einschachteln.potenz")] }), num(it.hi, { mistakes: [mk(r6(it.b ** it.hi), "Gesucht ist der Exponent, nicht die Potenz.", "Zwischen den Potenzen liegt der Wert – die Exponenten sind die Grenzen.", "einschachteln.potenz")] })],
    }) as Content), `Suche die Potenzen von ${items[0].b} um ${Number.isInteger(items[0].a) ? fmt(items[0].a) : "den Wert aus der Klammer"}.`,
    items.map((it) => `${valTxt(r6(it.b ** it.lo))} < ${valTxt(it.a)} < ${valTxt(r6(it.b ** it.hi))}, also ${t(it.lo)} < log < ${t(it.hi)}`).join("; "),
    items.map((it) => wl(`Basis ${it.b}`, `${it.b}^${it.lo < 0 ? `(${t(it.lo)})` : it.lo} = ${valTxt(r6(it.b ** it.lo))} < ${valTxt(it.a)} < ${valTxt(r6(it.b ** it.hi))} = ${it.b}^${it.hi < 0 ? `(${t(it.hi)})` : it.hi}`)))],
  };
}

// expgl-grafisch -------------------------------------------------------------

function expglGrafisch(level: Level, rng: Rng): Draft {
  if (level <= 2) {
    const { b, r, x } = retry(() => {
      const b = pick(rng, level === 1 ? [2, 3, 0.5, 1.5, 4, 0.25, 2.5, 0.4] : [2, 3, 0.5, 1.5, 2.5, 4, 0.25, 0.4]);
      if (level === 1) { const x = randInt(rng, -3, 4); const r = b ** x; return okDec(r, 2) && r <= 9 && r >= 0.25 && x !== 0 ? { b, r, x } : null; }
      const r = pick(rng, [1.5, 2.5, 3, 5, 6, 7, 4.5, 3.5, 8, 1.8, 2.2, 5.5]);
      const x = logb(r, b);
      return Math.abs(x) <= 4.5 && Math.abs(x - Math.round(x * 2) / 2) > 0.12 && Math.abs(x) > 0.2 && Math.abs(r * Math.log(b)) >= 0.8 ? { b, r, x } : null;
    });
    const name = pick(rng, FN);
    return {
      steps: [step("Löse die Gleichung grafisch: Lies die x-Koordinate des Schnittpunkts ab.", [
        mathC(`${texNum(b)}^{x} = ${texNum(r)}`),
        coord({ xMin: -5, xMax: 5, yMin: -1, yMax: 9, xStep: 0.5 }, { xLabelEvery: 1, graphs: [{ fn: `${b}^x`, label: name }], hlines: [{ y: r, color: "coral" }] }),
        text("x ≈ ", num(x, { tolerance: level === 1 ? 0.1 : 0.2, mistakes: level === 1 ? [mk(r, "Das ist der y-Wert – gesucht ist die x-Koordinate des Schnittpunkts.", "Die Lösung steht auf der x-Achse.", "grafisch.y-wert")] : [] })),
      ], `Der Graph ist die Kurve y = ${fmt(b)}ˣ, die markierte Linie liegt auf der Höhe von ${fmt(r)}. Geh vom Schnittpunkt senkrecht zur x-Achse.`,
      level === 1 ? `x = ${t(x)}, denn ${fmt(b)}^${x < 0 ? `(${t(x)})` : x} = ${fmt(r)}` : `x ≈ ${fixed(x, 1)}`, [
        wl("Beide Seiten als Graph", `Die linke Seite ${fmt(b)}ˣ ist die Kurve ${name}, die rechte Seite ${fmt(r)} ist die waagerechte Linie bei y = ${fmt(r)}. Die Lösung der Gleichung ist die Stelle, an der beide gleich sind.`),
        wl("Schnittpunkt finden", `Suche den Punkt, an dem die Kurve die Linie bei y = ${fmt(r)} schneidet. Dort ist ${fmt(b)}ˣ genau ${fmt(r)}.`),
        wl("x ablesen", "Gehe vom Schnittpunkt senkrecht nach unten zur x-Achse. Die Zahl dort ist die Lösung, nicht die Höhe der Linie.", undefined, [level === 1 ? `x = ${t(x)}` : `x ≈ ${fixed(x, 1)}`]),
        wl("Probe", level === 1 ? `Setze den Wert in die Gleichung ein.` : `Setze den abgelesenen Wert ein. Weil du nur ablesen kannst, trifft es nicht ganz genau.`, undefined, [level === 1 ? `${fmt(b)}^${x < 0 ? `(${t(x)})` : x} = ${fmt(r)}` : `${fmt(b)}^${fixed(x, 1)} ≈ ${fixed(b ** rd(x, 1), 1)}`]),
      ])],
    };
  }
  // Stufe 3: passende Grafik wählen, dann ablesen
  const two = coin(rng);
  let eqTex: string, cards: Content[], ans: number, x: number, hintTxt: string, wrongMsg: string[];
  let w1: WorkedLine[], w2: WorkedLine[];
  const win = { xMin: -3, xMax: 4, yMin: -1, yMax: 8 };
  if (!two) {
    const { c, b, r } = retry(() => { const c = pick(rng, [5, 6, 8, 7]); const b = pick(rng, [2, 3]); const r = pick(rng, [1, 2, 3, 4, 5]); const rhs = c - r; const x = logb(rhs, b); return rhs > 0.4 && rhs < c && Math.abs(x) <= 2.5 && Math.abs(x) > 0.2 ? { c, b, r } : null; });
    x = logb(c - r, b);
    eqTex = `${c} - ${b}^{x} = ${r}`;
    w1 = [
      wl("Linke Seite", `Die linke Seite ${c} − ${b}ˣ ist ein Graph: Er entsteht aus dem Graphen von ${b}ˣ durch Spiegeln an der x-Achse und Verschieben um ${c} nach oben. Er fällt und beginnt bei x = 0 auf der Höhe ${c - 1}.`, undefined, [`x = 0: ${c} − ${b}^0 = ${c - 1}`]),
      wl("Rechte Seite", `Die rechte Seite ${r} ist eine waagerechte Linie bei y = ${r}.`),
      wl("Grafik wählen", `Die Lösung steht in der Grafik, die genau diesen fallenden Graphen und die Linie bei y = ${r} zeigt. Die anderen Grafiken zeigen ${b}ˣ allein oder eine Linie auf der falschen Höhe.`),
    ];
    w2 = [
      wl("Schnittpunkt finden", `Suche den Punkt, an dem Graph und Linie sich schneiden. Dort gilt ${c} − ${b}ˣ = ${r}.`),
      wl("x ablesen", "Gehe vom Schnittpunkt senkrecht nach unten zur x-Achse und lies den Wert ab.", undefined, [`x ≈ ${fixed(x, 1)}`]),
      wl("Probe", "Setze den abgelesenen Wert ein. Weil du nur ablesen kannst, stimmt es nicht ganz genau.", undefined, [`${c} − ${b}^${fixed(x, 1)} ≈ ${fixed(c - b ** rd(x, 1), 1)}`]),
    ];
    const opts: Content[] = [
      card([{ fn: `${c}-${b}^x` }], { hlines: [{ y: r, color: "coral" }] }, win),
      card([{ fn: `${b}^x` }], { hlines: [{ y: r, color: "coral" }] }, win),
      card([{ fn: `${c}-${b}^x` }], { hlines: [{ y: c - r === r ? r + 1 : c - r, color: "coral" }] }, win),
      card([{ fn: `${b}^x` }], { hlines: [{ y: c + r > 7.5 ? 7.5 : c + r, color: "coral" }] }, win),
    ];
    const order = shuffle(rng, [0, 1, 2, 3]);
    cards = order.map((i) => opts[i]);
    ans = order.indexOf(0);
    hintTxt = `Links steht ${c} − ${b}ˣ, rechts ${r}: Zeichne beide Seiten als Graph bzw. Linie.`;
    wrongMsg = ["", `Links steht nicht ${b}ˣ allein – ${c} − ${b}ˣ ist der Graph.`, `Die Linie muss bei y = ${r} liegen – so steht es rechts in der Gleichung.`, `Das passt weder zur linken noch zur rechten Seite.`];
    wrongMsg = order.map((i) => wrongMsg[i]);
  } else {
    const { a1, b1, a2, b2 } = retry(() => { const a1 = pick(rng, [1, 2, 0.5]); const b1 = pick(rng, [2, 1.5, 3]); const a2 = pick(rng, [4, 6, 3, 5]); const b2 = pick(rng, [0.5, 0.6, 0.8]); const x = Math.log(a2 / a1) / Math.log(b1 / b2); const y = a1 * b1 ** x; return x > 0.3 && x < 3.5 && y < 7.5 && Math.abs(x - Math.round(x * 2) / 2) > 0.1 ? { a1, b1, a2, b2 } : null; });
    x = Math.log(a2 / a1) / Math.log(b1 / b2);
    const tx = (a: number, b: number) => `${fmt(a)} · ${fmt(b)}ˣ`;
    w1 = [
      wl("Linke Seite", `Die linke Seite ${tx(a1, b1)} ist ein Graph. Er steigt (Basis ${fmt(b1)} > 1) und beginnt bei x = 0 auf der Höhe ${fmt(a1)}.`),
      wl("Rechte Seite", `Auch die rechte Seite ${tx(a2, b2)} ist ein Graph. Er fällt (Basis ${fmt(b2)} < 1) und beginnt bei x = 0 auf der Höhe ${fmt(a2)}.`),
      wl("Grafik wählen", "Die Lösung steht in der Grafik, in der genau diese beiden Graphen gezeichnet sind: ein steigender, der unten startet, und ein fallender, der oben startet. Sie schneiden sich dann irgendwo."),
    ];
    w2 = [
      wl("Schnittpunkt finden", `Suche den Punkt, an dem sich die beiden Graphen schneiden. Dort sind beide Seiten der Gleichung gleich groß.`),
      wl("x ablesen", "Gehe vom Schnittpunkt senkrecht nach unten zur x-Achse und lies den Wert ab.", undefined, [`x ≈ ${fixed(x, 1)}`]),
      wl("Probe", "Setze den abgelesenen Wert in beide Seiten ein. Die Ergebnisse sind fast gleich.", undefined, [`${tx(a1, b1)}: ${fmt(a1)} · ${fmt(b1)}^${fixed(x, 1)} ≈ ${fixed(a1 * b1 ** rd(x, 1), 1)}`, `${tx(a2, b2)}: ${fmt(a2)} · ${fmt(b2)}^${fixed(x, 1)} ≈ ${fixed(a2 * b2 ** rd(x, 1), 1)}`]),
    ];
    const term = (a: number, b: number) => (b === 1 ? texNum(a) : `${a === 1 ? "" : texNum(a) + " \\cdot "}${texNum(b)}^{x}`);
    eqTex = `${term(a1, b1)} = ${term(a2, b2)}`;
    const opts: Content[] = [
      card([{ fn: `${a1}*${b1}^x` }, { fn: `${a2}*${b2}^x`, color: "coral" }], {}, win),
      card([{ fn: `${a1}*${b1}^x` }], { hlines: [{ y: a2, color: "coral" }] }, win),
      card([{ fn: `${a2}*${b1}^x` }, { fn: `${a1}*${b2}^x`, color: "coral" }], {}, win),
      card([{ fn: `${a1}*${b1}^x` }, { fn: `${a2}*${1 / b2}^x`, color: "coral" }], {}, win),
    ];
    const order = shuffle(rng, [0, 1, 2, 3]);
    cards = order.map((i) => opts[i]);
    ans = order.indexOf(0);
    hintTxt = "Vergleiche beide Graphen bei x = 0. Wo schneiden sie sich?";
    const msgs = ["", "Die rechte Seite ist keine Konstante, sondern auch eine Exponentialfunktion.", "Hier sind die Startwerte vertauscht – prüfe die Schnittpunkte mit der y-Achse.", "Steigt oder fällt der Graph der rechten Seite?"];
    wrongMsg = order.map((i) => msgs[i]);
  }
  return {
    intro: [mathC(eqTex)],
    steps: [
      step("Welche Grafik zeigt die Lösung der Gleichung?", [{ t: "choice", options: LET, answer: [ans], cards, mistakes: LET.map((_, i) => (i === ans ? null : { option: i, message: wrongMsg[i] || "Prüfe beide Seiten der Gleichung." })).filter((m): m is { option: number; message: string } => !!m) }],
        hintTxt, `Grafik ${LET[ans]}`, w1),
      step("Lies die Lösung in dieser Grafik ab.", [{ ...(cards[ans] as Extract<Content, { t: "coord" }>), xStep: 0.5, xLabelEvery: 1 }, text("x ≈ ", num(x, { tolerance: 0.2 }))],
        `Geh in Grafik ${LET[ans]} vom Schnittpunkt senkrecht zur x-Achse.`, `x ≈ ${fixed(x, 1)}`, w2),
    ],
  };
}

// expgl-loesen ---------------------------------------------------------------

function expglLoesen(level: Level, rng: Rng): Draft {
  const exact = coin(rng, level === 1 ? 0.5 : 0.35);
  if (level === 1) {
    const { b, r, x } = retry(() => {
      const b = pick(rng, [2, 3, 5, 4, 1.5, 7, 10]);
      if (exact) { const n = randInt(rng, 2, 6); const r = b ** n; return okDec(r, 3) && r <= 20000 && Number.isInteger(b) && !(b >= 5 && n > 4) ? { b, r, x: n } : null; }
      const r = pick(rng, [20, 50, 30, 100, 12, 75, 200]); const x = logb(r, b); return !nearHalf(x) && Math.abs(x - Math.round(x)) > 0.02 ? { b, r, x } : null;
    });
    return {
      steps: [step2(exact ? "Löse die Gleichung." : "Löse die Gleichung. Runde auf Hundertstel.", [
        chainR([
          { l: `${texNum(b)}^{x}`, r: texNum(r), cmd: ["\\log_{" + texNum(b) + "}", ""] },
          { l: "x", r: m`\log_{${num(b, { mistakes: [mk(r, "Die Basis bleibt die Basis der Potenz.", "Aus $b^x = r$ wird $x = \\log_b(r)$.", "log.basis-wert")] })}}\left(${num(r, { mistakes: [mk(b, "In die Klammer kommt der Wert rechts.", "$x = \\log_b(r)$.", "log.wert-basis")] })}\right)` },
          { l: "x", rel: exact ? "=" : "\\approx", r: exact ? num(x) : (numR(x, 2, { mistakes: [mk(rd(r / b, 2), "Logarithmieren ist nicht Teilen.", "$x = \\log_b(r)$, nicht r : b.", "log.geteilt")] })) },
        ]),
      ], `Logarithmiere die Potenz zur Basis ${Number.isInteger(b) ? fmt(b) : "aus der Angabe"}. Der Exponent x ist dann der Logarithmus.`, `x = ${logTxt(b, fmt(r))} ${exact ? "=" : "≈"} ${exact ? x : fixed(x, 2)}`, [
        wl("Logarithmieren", `${fmt(b)}ˣ = ${fmt(r)} bedeutet x = ${logTxt(b, fmt(r))}`),
        wl("Ausrechnen", exact ? `${fmt(b)}^${x} = ${fmt(r)}, also x = ${x}` : `x = lg(${fmt(r)}) : lg(${fmt(b)}) ≈ ${fixed(x, 2)}`),
      ], `Bilde auf beiden Seiten den Logarithmus: lg(${Number.isInteger(b) ? fmt(b) : "Basis"}ˣ) = lg(${fmt(r)}), also x · lg(${Number.isInteger(b) ? fmt(b) : "Basis"}) = lg(${fmt(r)}).`)],
    };
  }
  if (level === 2) {
    const { a, b, q } = retry(() => {
      const a = pick(rng, [2, 3, 4, 5, 8, 10, 20, 0.5]);
      const b = pick(rng, [1.5, 2, 3, 1.2, 0.8, 1.05, 5, 0.5]);
      const q = exact && Number.isInteger(b) ? b ** randInt(rng, 2, 5) : pick(rng, [7.5, 6, 12, 2.5, 30, 15, 0.2, 0.3, 8, 40]);
      const x = logb(q, b);
      return okDec(a * q, 3) && a * q <= 5000 && Math.abs(x) > 0.3 && (exact ? Number.isInteger(r6(x)) : !nearHalf(x) && Math.abs(x - Math.round(x)) > 0.02) ? { a, b, q } : null;
    });
    const r = r6(a * q), x = logb(q, b);
    const isInt = Number.isInteger(r6(x));
    return {
      steps: [step2(isInt ? "Löse die Gleichung." : "Löse die Gleichung. Runde auf Hundertstel.", [
        chainR([
          { l: `${texNum(a)} \\cdot ${texNum(b)}^{x}`, r: texNum(r), cmd: [":", texNum(a)] },
          { l: `${texNum(b)}^{x}`, r: num(q, { mistakes: [mk(r6(r - a), "Der Faktor wird durch Teilen entfernt, nicht durch Subtrahieren.", `${fmt(a)} · ${fmt(b)}ˣ: Teile beide Seiten durch ${fmt(a)}.`, "expgl.minus-faktor"), mk(r6(r * a), "Teilen, nicht multiplizieren.", "Durch den Faktor teilen.", "expgl.mal")] }), cmd: ["\\log_{" + texNum(b) + "}", ""] },
          { l: "x", rel: isInt ? "=" : "\\approx", r: isInt ? num(r6(x)) : (numR(x, 2, { mistakes: [mk(rd(logb(r, a * b), 2), `${fmt(a)} · ${fmt(b)}ˣ ist nicht (${fmt(a)} · ${fmt(b)})ˣ.`, "Erst den Faktor abtrennen, dann logarithmieren.", "expgl.zusammengefasst"), mk(rd(logb(r, b), 2), `Du hast den Faktor ${fmt(a)} nicht abgetrennt.`, "Erst durch den Faktor teilen, dann logarithmieren.", "expgl.faktor-vergessen")] })) },
        ]),
      ], `Teile ${Number.isInteger(r) ? fmt(r) : "die Zahl rechts"} durch ${Number.isInteger(a) ? fmt(a) : "den Faktor"}. Dann logarithmiere zur Basis ${Number.isInteger(b) ? fmt(b) : "der Potenz"}.`, `${fmt(b)}ˣ = ${fmt(q)}; x = ${logTxt(b, fmt(q)).replace(/log(\S+?)\(/, "log$1(")} ${isInt ? "=" : "≈"} ${isInt ? t(r6(x)) : fixed(x, 2)}`, [
        wl("Faktor abtrennen", `${fmt(r)} : ${fmt(a)} = ${fmt(q)}`),
        wl("Logarithmieren", `x = ${logTxt(b, fmt(q))} ${isInt ? "=" : "≈"} ${isInt ? t(r6(x)) : fixed(x, 2)}`),
      ], `Teile beide Seiten durch ${fmt(a)}: ${fmt(b)}ˣ = ${fmt(r)} : ${fmt(a)}.`)],
    };
  }
  // Stufe 3
  const kind = randInt(rng, 0, 2);
  if (kind === 0) {
    const { c, a, b, n } = retry(() => { const c = pick(rng, [20, 50, 100, 120, 15, 8]); const a = pick(rng, [2, 3, 5, 4]); const b = pick(rng, [2, 3]); const n = randInt(rng, 2, 6); return a * b ** n + c <= 2000 ? { c, a, b, n } : null; });
    const r = a * b ** n + c;
    return {
      steps: [step2("Löse die Gleichung.", [chainR([
        { l: `${c} + ${a} \\cdot ${b}^{x}`, r: texNum(r), cmd: ["-", String(c)] },
        { l: `${a} \\cdot ${b}^{x}`, r: num(r - c, { mistakes: [mk(r + c, "Subtrahieren, nicht addieren.", `Auf beiden Seiten − ${c}.`, "expgl.plus")] }), cmd: [":", String(a)] },
        { l: `${b}^{x}`, r: num(b ** n, { mistakes: [mk(r6((r - c) - a), "Durch den Faktor teilen.", "Der Faktor wird durch Teilen entfernt.", "expgl.minus-faktor")] }), cmd: ["\\log_{" + b + "}", ""] },
        { l: "x", r: num(n, { mistakes: [mk(r6(b ** n / b), "Logarithmieren ist nicht Teilen.", "Basis hoch wie viel ergibt den Wert?", "log.geteilt")] }) },
      ])], `Zieh zuerst ${c} ab, dann teile durch ${a}.`, `${a} · ${b}ˣ = ${r - c}; ${b}ˣ = ${b ** n}; x = ${n}`, [
        wl("Summand entfernen", `Die Potenz soll allein stehen. Ziehe zuerst auf beiden Seiten ${c} ab, denn ${c} wird addiert.`, undefined, [`${c} + ${a} · ${b}ˣ = ${r}   | − ${c}`, `${a} · ${b}ˣ = ${r - c}`]),
        wl("Faktor entfernen", `Teile auf beiden Seiten durch ${a}, denn ${a} wird mit der Potenz multipliziert.`, undefined, [`${a} · ${b}ˣ = ${r - c}   | : ${a}`, `${b}ˣ = ${b ** n}`]),
        wl("Exponent bestimmen", `Jetzt fragst du: ${b} hoch wie viel ergibt ${b ** n}? Das ist der Logarithmus zur Basis ${b}.`, undefined, [`x = ${logTxt(b, String(b ** n))} = ${n}`, `Probe: ${b}^${n} = ${b ** n}`]),
      ], `Zieh auf beiden Seiten ${c} ab: ${a} · ${b}ˣ = ${fmt(r)} − ${c}.`)],
    };
  }
  if (kind === 1) {
    const { b, k, r } = retry(() => { const b = pick(rng, [2, 3, 1.5]); const k = pick(rng, [1, 2, 3, -1, -2]); const r = pick(rng, [40, 50, 20, 100, 30, 70]); const x = logb(r, b) - k; return !nearHalf(x) && !nearHalf(logb(r, b)) && Math.abs(x - Math.round(x)) > 0.02 ? { b, k, r } : null; });
    const L = logb(r, b), x = L - k;
    const sh = k > 0 ? `x + ${k}` : `x - ${-k}`;
    return {
      steps: [step2("Löse die Gleichung. Runde auf Hundertstel.", [chainR([
        { l: `${texNum(b)}^{${sh}}`, r: texNum(r), cmd: ["\\log_{" + texNum(b) + "}", ""] },
        { l: sh, rel: "\\approx", r: (numR(L, 2, { mistakes: [mk(rd(r / b, 2), "Logarithmieren ist nicht Teilen.", "Logarithmiere zur Basis b: $\\log_b(r)$.", "log.geteilt")] })), cmd: [k > 0 ? "-" : "+", String(Math.abs(k))] },
        { l: "x", rel: "\\approx", r: (numR(x, 2, { mistakes: [mk(rd(L + k, 2), "Andersherum: Prüfe, ob du addieren oder subtrahieren musst.", `Aus ${sh.replace("-", "−")} ≈ … folgt x.`, "expgl.verschiebung")] })) },
      ])], `Logarithmiere die Potenz mit dem Exponenten ${sh} zur Basis ${Number.isInteger(b) ? fmt(b) : "der Potenz"}.`, `${sh.replace("-", "−")} = ${logTxt(Number(b), fmt(r))} ≈ ${fixed(L, 2)}; x ≈ ${fixed(x, 2)}`, [
        wl("Logarithmieren", `Die Potenz steht schon allein. Logarithmiere zur Basis ${fmt(b)}: Der ganze Exponent ${sh.replace("-", "−")} ist der Logarithmus von ${fmt(r)}.`, undefined, [`${fmt(b)}^(${sh.replace("-", "−")}) = ${fmt(r)}`, `${sh.replace("-", "−")} = ${logTxt(Number(b), fmt(r))}`]),
        wl("Ausrechnen", "Rechne den Logarithmus mit dem Taschenrechner aus, zum Beispiel als lg(Wert) : lg(Basis).", undefined, [`${sh.replace("-", "−")} = lg(${fmt(r)}) : lg(${fmt(b)}) ≈ ${fixed(L, 2)}`]),
        wl("Nach x umstellen", `Gleiche die Verschiebung im Exponenten aus: ${k > 0 ? `ziehe ${k} ab` : `addiere ${-k}`}.`, undefined, [`x ≈ ${fixed(L, 2)} ${k > 0 ? "−" : "+"} ${Math.abs(k)} ≈ ${fixed(x, 2)}`]),
      ], `Logarithmiere beide Seiten: ${sh.replace("-", "−")} = ${logTxt(b, fmt(r))}.`)],
    };
  }
  const { b, k, n } = { b: pick(rng, [0.5, 2, 3]), k: randInt(rng, 1, 4), n: randInt(rng, 2, 5) };
  const rhs = b ** n;
  const sh = `x - ${k}`;
  return {
    steps: [step2("Löse die Gleichung.", [chainR([
      { l: `${texNum(b)}^{${sh}}`, r: valTex(rhs), cmd: ["\\log_{" + texNum(b) + "}", ""] },
      { l: sh, r: num(n, { mistakes: [mk(-n, "Prüfe das Vorzeichen: Welcher Exponent ergibt diesen Wert?", `${fmt(b)} hoch wie viel ergibt ${valTxt(rhs)}?`, "log.vorzeichen")] }), cmd: ["+", String(k)] },
      { l: "x", r: num(n + k, { mistakes: [mk(n - k, "Plus, nicht minus: Du musst die − " + k + " ausgleichen.", `x − ${k} = … | + ${k}`, "expgl.verschiebung")] }) },
    ])], `Schreib ${Number.isInteger(rhs) ? fmt(rhs) : "die Zahl rechts"} als Potenz von ${Number.isInteger(b) ? fmt(b) : "der Basis"}.`, `${valTxt(rhs)} = ${fmt(b)}^${n}; x − ${k} = ${n}; x = ${n + k}`, [
      wl("Rechte Seite als Potenz", `Schreibe ${valTxt(rhs)} als Potenz der Basis ${fmt(b)}: ${fmt(b)} hoch wie viel ergibt ${valTxt(rhs)}?`, undefined, [`${valTxt(rhs)} = ${fmt(b)}^${n}`]),
      wl("Exponenten vergleichen", "Beide Seiten haben dieselbe Basis. Dann müssen auch die Exponenten gleich sein.", undefined, [`${fmt(b)}^(x − ${k}) = ${fmt(b)}^${n}`, `x − ${k} = ${n}`]),
      wl("Nach x umstellen", `Addiere auf beiden Seiten ${k}.`, undefined, [`x = ${n} + ${k} = ${n + k}`, `Probe: ${fmt(b)}^(${n + k} − ${k}) = ${fmt(b)}^${n} = ${valTxt(rhs)}`]),
    ], `Teile ${valTxt(rhs)} so oft durch ${fmt(b)}, bis 1 übrig bleibt, und zähl die Schritte.`)],
  };
}

// expgl-sachaufgaben ---------------------------------------------------------

const DOUBLE_CTX = [
  { id: "konto", ps: [1, 1.5, 2, 2.5, 3, 3.5, 4, 5], s: (p: number) => `Ein Guthaben wird jährlich mit ${fmt(p)} % verzinst.`, what: "das Guthaben", unit: "Jahren" },
  { id: "stadt", ps: [0.5, 1, 1.5, 2, 2.5, 3], s: (p: number) => `Eine Stadt wächst jährlich um ${fmt(p)} %.`, what: "die Einwohnerzahl", unit: "Jahren" },
  { id: "follower", ps: [4, 5, 6, 8, 10, 12, 15], s: (p: number) => `Ein Kanal gewinnt jeden Monat ${fmt(p)} % Abonnenten dazu.`, what: "die Zahl der Abonnenten", unit: "Monaten" },
  { id: "wald", ps: [2, 3, 4, 5, 6, 8], s: (p: number) => `Ein neu gepflanzter Wald wächst anfangs jährlich um ${fmt(p)} % Holzmasse.`, what: "die Holzmasse", unit: "Jahren" },
  { id: "algen", ps: [8, 10, 12, 15, 20, 25], s: (p: number) => `Eine Algenfläche wächst jeden Tag um ${fmt(p)} %.`, what: "die Algenfläche", unit: "Tagen" },
  { id: "strom", ps: [2, 2.5, 3, 4, 5, 6], s: (p: number) => `Der Strompreis steigt jedes Jahr um ${fmt(p)} %.`, what: "der Strompreis", unit: "Jahren" },
];
const DECAY_CTX = [
  { id: "medikament", ps: [10, 15, 20, 25], s: (p: number) => `Der Körper baut jede Stunde ${fmt(p)} % eines Medikaments ab.`, what: "des Medikaments", unit: "Stunden" },
  { id: "koffein", ps: [10, 12, 13, 15], s: (p: number) => `Der Körper baut jede Stunde ${fmt(p)} % des Koffeins ab.`, what: "des Koffeins", unit: "Stunden" },
  { id: "auto", ps: [10, 12, 15, 20], s: (p: number) => `Ein Auto verliert jedes Jahr ${fmt(p)} % seines Werts.`, what: "des Neupreises", unit: "Jahren" },
  { id: "licht", ps: [10, 15, 20, 25, 30], s: (p: number) => `In einem See nimmt die Helligkeit je Meter Tiefe um ${fmt(p)} % ab.`, what: "der Helligkeit an der Oberfläche", unit: "Metern" },
  { id: "handy", ps: [2, 3, 5, 8], s: (p: number) => `Ein Handyakku verliert im Ruhezustand jeden Tag ${fmt(p)} % seiner Ladung.`, what: "der Ladung", unit: "Tagen" },
];
const TWO_CTX = [
  { id: "orte", s: "Zwei Orte", u: "Jahren", a: "Einwohner", pair: ["Ort A", "Ort B"] },
  { id: "kanaele", s: "Zwei Kanäle", u: "Monaten", a: "Abonnenten", pair: ["Kanal A", "Kanal B"] },
  { id: "pflanzen", s: "Zwei Pflanzenarten in einem Teich", u: "Wochen", a: "Pflanzen", pair: ["Art A", "Art B"] },
  { id: "apps", s: "Zwei Apps", u: "Monaten", a: "Nutzer", pair: ["App A", "App B"] },
  { id: "vereine", s: "Zwei Sportvereine", u: "Jahren", a: "Mitglieder", pair: ["Verein A", "Verein B"] },
];

function expglSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ctx = pick(rng, DOUBLE_CTX);
    const p = pick(rng, ctx.ps);
    const k = coin(rng, 0.65) ? 2 : 3;
    const verb = k === 2 ? "verdoppelt" : "verdreifacht";
    const b = r6(1 + p / 100), T = logb(k, b);
    return {
      context: ctx.id,
      intro: [text(ctx.s(p) + ` Nach wie vielen ${ctx.unit} hat sich ${ctx.what} ${verb}? (t in ${ctx.unit})`)],
      steps: [
        step2(`Stelle die Gleichung auf (${k === 2 ? "Verdopplung" : "Verdreifachung"}).`, [{ t: "math", tex: "\\slot{0}^{t} = \\slot{1}", slots: [num(b, { mistakes: [mk(p, "Der Wachstumsfaktor ist 1 + p/100.", `${fmt(p)} % Zunahme: Faktor 1 + ${fmt(p / 100)}.`, "faktor.prozent"), mk(r6(p / 100), "Das ist nur die Rate – der Faktor ist 1 + p/100.", "Zu 100 % kommen p % dazu.", "faktor.rate")] }), num(k, { mistakes: [mk(k * 100, `${k === 2 ? "Verdoppeln" : "Verdreifachen"} heißt: Faktor ${k}.`, "Der Anfangswert kürzt sich weg.", "verdopplung.prozent")] })] }],
          `Links steht der Faktor, mit dem der Bestand je Zeitschritt multipliziert wird, rechts das Wievielfache, auf das er wachsen soll. Was passiert bei ${fmt(p)} % Zunahme mit den 100 %?`, `${fmt(b)}ᵗ = ${k}`, [
            wl("Wachstumsfaktor", `${fmt(p)} % mehr bedeutet: Zu 100 % kommen ${fmt(p)} % dazu. Das sind ${fmt(r6(100 + p))} %, also der Faktor ${fmt(b)}.`, undefined, [`b = 1 + ${fmt(p)} : 100 = ${fmt(b)}`]),
            wl("Ansatz", `Nach t ${ctx.unit} ist der Anfangswert a mit ${fmt(b)} genau t-mal multipliziert worden. ${k === 2 ? "Verdoppelt" : "Verdreifacht"} heißt: Es ist ${k}-mal so viel wie am Anfang.`, undefined, [`a · ${fmt(b)}^t = ${k} · a`]),
            wl("Anfangswert kürzen", "Teile beide Seiten durch a. Der Anfangswert fällt weg, die Antwort hängt nicht von ihm ab.", undefined, [`${fmt(b)}^t = ${k}`]),
          ], `Zu 100 % kommen ${fmt(p)} % dazu. Teile die Summe durch 100.`),
        step2("Berechne t (auf Zehntel).", [text(`Nach etwa `, numR(T, 1, { mistakes: [mk(rd((k - 1) * 100 / p, 1), "Das wäre lineares Wachstum – bei prozentualem Wachstum geht es schneller.", "Die Zunahme wächst mit.", "verdopplung.linear"), mk(rd(Math.log10(k) / b, 1), `Teile lg(${k}) durch lg(b), nicht durch b.`, `t = lg(${k}) : lg(b).`, "log.durch-b")] }), ` ${ctx.unit} hat sich ${ctx.what} ${verb}.`)],
          `Setz den Wachstumsfaktor aus ${fmt(p)} % in die Gleichung ein. Wie löst du nach t auf?`, `t = lg(${k}) : lg(${fmt(b)}) ≈ ${fixed(T, 1)}`, [wl("Logarithmieren", `t = ${logTxt(b, String(k))} = lg(${k}) : lg(${fmt(b)})`), wl("Ergebnis", `t ≈ ${fixed(T, 1)} ${ctx.unit}`)], `Bilde auf beiden Seiten den Logarithmus: lg(${fmt(b)}ᵗ) = lg(${k}), also t · lg(${fmt(b)}) = lg(${k}).`),
      ],
    };
  }
  if (level === 2) {
    const ctx = pick(rng, DECAY_CTX);
    const p = pick(rng, ctx.ps);
    const share = pick(rng, [10, 25, 50, 5, 1, 20]);
    const b = r6(1 - p / 100), s = r6(share / 100), T = logb(s, b);
    return {
      context: ctx.id,
      intro: [text(ctx.s(p) + ` Wann sind nur noch ${share} % ${ctx.what} übrig? (t in ${ctx.unit})`)],
      steps: [
        step2("Stelle die Gleichung auf.", [{ t: "math", tex: "\\slot{0}^{t} = \\slot{1}", slots: [num(b, { mistakes: [mk(r6(p / 100), "Das ist die Abnahmerate – es bleiben 100 % − p % übrig.", "Faktor = 1 − p/100.", "faktor.rate"), mk(r6(1 + p / 100), "Es wird weniger – der Faktor ist kleiner als 1.", "Abnahme: 1 − p/100.", "faktor.plus")] }), num(s, { mistakes: [mk(share, "Prozent als Dezimalzahl: p % = p/100.", `${share} % = ${fmt(s)}.`, "prozent.dezimal"), mk(r6(1 - s), "Gesucht ist der Rest, der übrig ist.", `Übrig sind ${share} %.`, "prozent.gegen")] })] }],
          `Links steht der Faktor, mit dem der Bestand je Zeitschritt multipliziert wird, rechts der Anteil, der übrig sein soll. Was bleibt bei ${fmt(p)} % Abnahme von den 100 % übrig?`, `${fmt(b)}ᵗ = ${fmt(s)}`, [
          wl("Faktor der Abnahme", `${fmt(p)} % weniger bedeutet: Von 100 % bleiben ${fmt(r6(100 - p))} % übrig. Das ist der Faktor ${fmt(b)}.`, undefined, [`b = 1 − ${fmt(p)} : 100 = ${fmt(b)}`]),
          wl("Anteil als Dezimalzahl", `${share} % von a ist ${fmt(s)} · a.`, undefined, [`${share} % = ${share} : 100 = ${fmt(s)}`]),
          wl("Ansatz", `Nach t ${ctx.unit} ist der Anfangswert a mit ${fmt(b)} genau t-mal multipliziert worden. Gesucht ist, wann nur noch der Anteil ${fmt(s)} von a übrig ist.`, undefined, [`a · ${fmt(b)}^t = ${fmt(s)} · a`, `${fmt(b)}^t = ${fmt(s)}`]),
        ], `Von 100 % bleiben ${fmt(r6(100 - p))} % übrig. Der Faktor ist ${fmt(r6(100 - p))} : 100.`),
        step2("Berechne t (auf Zehntel).", [text("Nach etwa ", numR(T, 1, { mistakes: [mk(rd(logb(s, 1 + p / 100), 1), "Der Faktor muss kleiner als 1 sein.", "Abnahme: b = 1 − p/100.", "faktor.plus")] }), ` ${ctx.unit} sind nur noch ${share} % übrig.`)],
          `Schreib die Gleichung mit dem Anteil aus ${share} % als Logarithmus. Warum ist das Ergebnis trotz negativer Logarithmen positiv?`, `t = lg(${fmt(s)}) : lg(${fmt(b)}) ≈ ${fixed(T, 1)}`, [
          wl("Logarithmieren", `Gesucht ist der Exponent t. Das ist der Logarithmus zur Basis ${fmt(b)}.`, undefined, [`t = ${logTxt(b, fmt(s))}`]),
          wl("Mit lg rechnen", "Rechne mit der lg-Taste: lg(Wert) : lg(Basis). Beide Logarithmen sind negativ, weil Wert und Basis kleiner als 1 sind. Das Ergebnis ist trotzdem positiv.", undefined, [`lg(${fmt(s)}) ≈ ${fixed(Math.log10(s), 4)}`, `lg(${fmt(b)}) ≈ ${fixed(Math.log10(b), 4)}`, `t ≈ ${fixed(Math.log10(s), 4)} : ${fixed(Math.log10(b), 4)} ≈ ${fixed(T, 1)}`]),
          wl("Antwort", `Nach etwa ${fixed(T, 1)} ${ctx.unit} sind nur noch ${share} % ${ctx.what} übrig.`),
        ], `Bilde auf beiden Seiten den Logarithmus: lg(${fmt(b)}ᵗ) = lg(${fmt(s)}), also t · lg(${fmt(b)}) = lg(${fmt(s)}).`),
      ],
    };
  }
  const ctx = pick(rng, TWO_CTX);
  const { a1, p1, a2, p2 } = retry(() => {
    const a1 = pick(rng, [2000, 3000, 5000, 8000, 1200, 1500]), a2 = pick(rng, [6000, 9000, 12000, 4000, 20000]);
    const p1 = pick(rng, [5, 8, 10, 12, 4, 6]), p2 = pick(rng, [-2, -3, 1, 2, -1, 0.5]);
    const T = Math.log(a2 / a1) / Math.log((1 + p1 / 100) / (1 + p2 / 100));
    return a2 > a1 && T > 2 && T < 60 && !nearHalf(T, 1) ? { a1, p1, a2, p2 } : null;
  });
  const b1 = r6(1 + p1 / 100), b2 = r6(1 + p2 / 100);
  const T = Math.log(a2 / a1) / Math.log(b1 / b2);
  const desc2 = p2 > 0 ? `wächst um ${fmt(p2)} % pro ${ctx.u === "Jahren" ? "Jahr" : ctx.u === "Monaten" ? "Monat" : "Woche"}` : `nimmt um ${fmt(-p2)} % pro ${ctx.u === "Jahren" ? "Jahr" : ctx.u === "Monaten" ? "Monat" : "Woche"} ab`;
  const per = ctx.u === "Jahren" ? "Jahr" : ctx.u === "Monaten" ? "Monat" : "Woche";
  return {
    context: ctx.id,
    intro: [text(`${ctx.s}: ${ctx.pair[0]} hat ${fmt(a1)} ${ctx.a} und wächst um ${fmt(p1)} % pro ${per}. ${ctx.pair[1]} hat ${fmt(a2)} ${ctx.a} und ${desc2}. Wann haben beide gleich viele ${ctx.a}? (t in ${ctx.u})`)],
    steps: [
      step2("Stelle für beide Bestände die Funktionsgleichung auf.", [
        text(`${ctx.pair[0]}:`), { t: "math", tex: "N_A(t) = \\slot{0} \\cdot \\slot{1}^{t}", slots: [num(a1, { width: 6 }), num(b1, { mistakes: [mk(p1, "Der Faktor ist 1 + p/100.", "Prozent in Faktor umrechnen.", "faktor.prozent")] })] },
        text(`${ctx.pair[1]}:`), { t: "math", tex: "N_B(t) = \\slot{0} \\cdot \\slot{1}^{t}", slots: [num(a2, { width: 6 }), num(b2, { mistakes: [mk(r6(1 - p2 / 100), "Prüfe: Wächst oder schrumpft der zweite Bestand?", "Zunahme: 1 + p/100, Abnahme: 1 − p/100.", "faktor.richtung"), mk(p2, "Der Faktor ist 1 ± p/100.", "Prozent in Faktor umrechnen.", "faktor.prozent")] })] }],
        `Welchen Faktor ergibt die Zunahme von ${fmt(p1)} %? Und welchen Faktor brauchst du für ${ctx.pair[1]}?`, `N_A(t) = ${fmt(a1)} · ${fmt(b1)}ᵗ; N_B(t) = ${fmt(a2)} · ${fmt(b2)}ᵗ`, [
        wl("Anfangswerte", `Die Anfangswerte stehen im Text: ${ctx.pair[0]} startet mit ${fmt(a1)}, ${ctx.pair[1]} mit ${fmt(a2)}.`, undefined, [`a₁ = ${fmt(a1)}`, `a₂ = ${fmt(a2)}`]),
        wl(`Faktor von ${ctx.pair[0]}`, `${fmt(p1)} % Zunahme: Zu 100 % kommen ${fmt(p1)} % dazu.`, undefined, [`b₁ = 1 + ${fmt(p1)} : 100 = ${fmt(b1)}`]),
        wl(`Faktor von ${ctx.pair[1]}`, p2 > 0 ? `${fmt(p2)} % Zunahme: Zu 100 % kommen ${fmt(p2)} % dazu.` : `${fmt(-p2)} % Abnahme: Von 100 % bleiben ${fmt(r6(100 + p2))} % übrig. Der Faktor ist kleiner als 1.`, undefined, [p2 > 0 ? `b₂ = 1 + ${fmt(p2)} : 100 = ${fmt(b2)}` : `b₂ = 1 − ${fmt(-p2)} : 100 = ${fmt(b2)}`]),
        wl("Gleichungen", "Jeder Bestand ist Anfangswert mal Faktor hoch t.", undefined, [`N_A(t) = ${fmt(a1)} · ${fmt(b1)}^t`, `N_B(t) = ${fmt(a2)} · ${fmt(b2)}^t`]),
      ], `Bei ${ctx.pair[0]} sind es 100 % plus ${fmt(p1)} %, bei ${ctx.pair[1]} 100 % ${p2 > 0 ? "plus" : "minus"} ${fmt(Math.abs(p2))} %. Teile beide Summen durch 100.`),
      step2("Setz beide Terme gleich und berechne t (auf Zehntel).", [mathC(`${texNum(a1)} \\cdot ${texNum(b1)}^{t} = ${texNum(a2)} \\cdot ${texNum(b2)}^{t}`), text("Nach etwa ", numR(T, 1, { mistakes: [mk(rd(Math.log(a2 / a1) / Math.log(b1), 1), `Auch der zweite Bestand ändert sich – teile durch ${fmt(b2)}ᵗ.`, "Beide Potenzen auf eine Seite bringen.", "expgl.zweiter-faktor")] }), ` ${ctx.u} haben beide gleich viele ${ctx.a}.`)],
        `Teile durch ${fmt(a1)} und durch den Faktor aus ${fmt(p2)} %. Was bleibt auf beiden Seiten?`, `(${fmt(b1)} : ${fmt(b2)})ᵗ = ${fmt(a2)} : ${fmt(a1)} → t = lg(${fmt(a2)} : ${fmt(a1)}) : lg(${fmt(b1)} : ${fmt(b2)}) ≈ ${fixed(T, 1)}`, [
          wl("Umformen", `(${fmt(b1)} : ${fmt(b2)})ᵗ = ${fmt(a2)} : ${fmt(a1)}`),
          wl("Logarithmieren", `t = lg(${fmt(a2)} : ${fmt(a1)}) : lg(${fmt(b1)} : ${fmt(b2)}) ≈ ${fixed(T, 1)}`),
        ], `Teile durch ${fmt(a1)} und durch ${fmt(b2)}ᵗ. Übrig bleibt (${fmt(b1)} : ${fmt(b2)})ᵗ = ${fmt(a2)} : ${fmt(a1)}.`),
    ],
  };
}

// logarithmus-regeln ---------------------------------------------------------

const LG: Record<number, number> = { 2: 0.301, 3: 0.477, 5: 0.699, 7: 0.845 };
const STIMMT = ["stimmt", "stimmt nicht"];
/** Aussage zu den Logarithmusregeln mit Begründung `w` und Rechnung `c` für den Lösungsweg */
interface RegStmt { tex: string; ok: boolean; why: string; w: string; c: string[] }

function logRegeln(level: Level, rng: Rng): Draft {
  const stmt = (tex: string, ok: boolean, why: string): Content[] => [mathC(tex), text("Die Gleichung ", selM(STIMMT, ok ? 0 : 1, { 0: why, 1: why }), ".")];
  const pickStmts = (pool: RegStmt[]) => retry(() => { const ch = sample(rng, pool, 3); const k = ch.filter((c) => c.ok).length; return k >= 1 && k <= 2 ? ch : null; });
  if (level === 1) {
    const b = pick(rng, [2, 3]);
    const [m1, m2] = sample(rng, b === 2 ? [2, 3, 4, 5] : [1, 2, 3, 4], 2).sort((x, y) => y - x);
    const A = b ** m1, B = b ** m2;
    const L = (v: number, base = b) => logTxt(base, String(v));
    const pool: RegStmt[] = [
      { tex: `${logTex(b, `${A} \\cdot ${B}`)} = ${logTex(b, String(A))} + ${logTex(b, String(B))}`, ok: true, why: "Rechne beide Seiten aus und vergleiche.", w: `Links: ${A} · ${B} = ${A * B} = ${b}^${m1 + m2}, also ist der Logarithmus ${m1 + m2}. Rechts: ${L(A)} = ${m1} und ${L(B)} = ${m2}, die Summe ist ${m1 + m2}. Beide Seiten sind gleich: Das ist die Produktregel.`, c: [`links: ${L(A * B)} = ${m1 + m2}`, `rechts: ${m1} + ${m2} = ${m1 + m2}`] },
      { tex: `${logTex(b, `${A} \\cdot ${B}`)} = ${logTex(b, String(A))} \\cdot ${logTex(b, String(B))}`, ok: m1 * m2 === m1 + m2, why: "Rechne beide Seiten aus und vergleiche.", w: `Links: ${A} · ${B} = ${b}^${m1 + m2}, der Logarithmus ist ${m1 + m2}. Rechts: ${m1} · ${m2} = ${m1 * m2}. Die Seiten sind verschieden, ein Produkt im Logarithmus wird zur Summe, nicht zum Produkt.`, c: [`links: ${L(A * B)} = ${m1 + m2}`, `rechts: ${m1} · ${m2} = ${m1 * m2}`] },
      { tex: `${logTex(b, `${A} : ${B}`)} = ${logTex(b, String(A))} - ${logTex(b, String(B))}`, ok: true, why: "Rechne beide Seiten aus und vergleiche.", w: `Links: ${A} : ${B} = ${A / B} = ${b}^${m1 - m2}, der Logarithmus ist ${m1 - m2}. Rechts: ${m1} − ${m2} = ${m1 - m2}. Beide Seiten sind gleich: Das ist die Quotientenregel.`, c: [`links: ${L(A / B)} = ${m1 - m2}`, `rechts: ${m1} − ${m2} = ${m1 - m2}`] },
      { tex: `${logTex(b, `${A} + ${B}`)} = ${logTex(b, String(A))} + ${logTex(b, String(B))}`, ok: false, why: `Rechne ${A} + ${B} aus: Ist das eine Potenz von ${b} mit Exponent ${m1 + m2}?`, w: `Rechts: ${m1} + ${m2} = ${m1 + m2}. Das wäre richtig, wenn ${A} + ${B} gleich ${b}^${m1 + m2} = ${fmt(b ** (m1 + m2))} wäre. Es ist aber ${A} + ${B} = ${A + B}. Für Summen gibt es keine solche Regel.`, c: [`${A} + ${B} = ${A + B}`, `${b}^${m1 + m2} = ${fmt(b ** (m1 + m2))}`, `${A + B} ≠ ${fmt(b ** (m1 + m2))}`] },
      { tex: `\\lg\\left(${10 ** m1} \\cdot ${10 ** m2}\\right) = ${m1 + m2}`, ok: true, why: "Rechne das Produkt aus und bestimme den Exponenten zur Basis 10.", w: `${10 ** m1} · ${10 ** m2} = ${fmt(10 ** (m1 + m2))} = 10^${m1 + m2}. Der lg ist der Exponent zur Basis 10, also ${m1 + m2}. Die Gleichung stimmt.`, c: [`${fmt(10 ** m1)} · ${fmt(10 ** m2)} = ${fmt(10 ** (m1 + m2))} = 10^${m1 + m2}`, `lg(${fmt(10 ** (m1 + m2))}) = ${m1 + m2}`] },
      { tex: `\\lg\\left(${10 ** m1} + ${10 ** m2}\\right) = ${m1 + m2}`, ok: false, why: "Rechne die Summe aus: Ist sie eine Zehnerpotenz?", w: `${fmt(10 ** m1)} + ${fmt(10 ** m2)} = ${fmt(10 ** m1 + 10 ** m2)}. Das ist keine Zehnerpotenz, erst 10^${m1 + m2} = ${fmt(10 ** (m1 + m2))} hätte den lg(${m1 + m2}). Die Gleichung stimmt nicht.`, c: [`${fmt(10 ** m1)} + ${fmt(10 ** m2)} = ${fmt(10 ** m1 + 10 ** m2)}`, `10^${m1 + m2} = ${fmt(10 ** (m1 + m2))}`] },
    ].filter((x) => !(x.tex.includes("\\cdot \\log") && x.ok));
    const st = pickStmts(pool);
    const [p, q] = sample(rng, [2, 3, 5, 7], 2);
    const val = Math.log10(p * q);
    return {
      steps: [
        step("Prüfe jede Gleichung.", st.flatMap((x) => stmt(x.tex, x.ok, x.why)), `Rechne bei $${st[0].tex}$ beide Seiten einzeln aus.`, `Produktregel: log(a · b) = log(a) + log(b); Quotientenregel: log(a : b) = log(a) − log(b). ${st.map((x) => (x.ok ? "stimmt" : "stimmt nicht")).join(", ")}`, [
          wl("Vorgehen", "Rechne bei jeder Gleichung die linke und die rechte Seite einzeln aus. Der Logarithmus ist der Exponent: Basis hoch wie viel ergibt den Wert? Dann vergleichst du beide Ergebnisse."),
          ...st.map((x, i) => wl(`Gleichung ${i + 1}`, `${x.w} → ${x.ok ? "stimmt" : "stimmt nicht"}.`, undefined, x.c)),
        ]),
        step2("Berechne mit den gegebenen Werten (auf Hundertstel).", [
          text(`Es gilt lg(${p}) ≈ ${fmt(LG[p])} und lg(${q}) ≈ ${fmt(LG[q])}.`),
          text(`lg(${p * q}) ≈ `, numR(val, 2, { roundSlack: 1, mistakes: [mk(rd(LG[p] * LG[q], 2), "Produktregel: Der Logarithmus eines Produkts ist die Summe der Logarithmen.", "lg(a · b) = lg(a) + lg(b).", "logregel.produkt-mal")] })),
        ], `${p * q} = ${p} · ${q}. Welche Regel gilt für den Logarithmus eines Produkts?`, `lg(${p * q}) = lg(${p}) + lg(${q}) ≈ ${fmt(LG[p])} + ${fmt(LG[q])} ≈ ${fixed(val, 2)}`, [
          wl("Produkt zerlegen", `${p * q} ist ${p} mal ${q}. Für ein Produkt gilt die Produktregel: Der Logarithmus wird zur Summe.`, undefined, [`${p * q} = ${p} · ${q}`, `lg(${p * q}) = lg(${p}) + lg(${q})`]),
          wl("Werte einsetzen", "Setze die gegebenen Werte ein und addiere.", undefined, [`lg(${p * q}) ≈ ${fmt(LG[p])} + ${fmt(LG[q])} = ${fixed(LG[p] + LG[q], 3)}`]),
          wl("Runden", "Runde auf Hundertstel.", undefined, [`lg(${p * q}) ≈ ${fixed(val, 2)}`]),
        ], `lg(${p * q}) = lg(${p}) + lg(${q}). Setz die beiden gegebenen lg-Werte ein.`),
      ],
    };
  }
  if (level === 2) {
    const b = pick(rng, [2, 3]);
    const { k, n } = retry(() => { const k = pick(rng, [1, 2, 3]), n = randInt(rng, 2, 5); return k * n !== k ** n && k * n !== k + n ? { k, n } : null; });
    const A = b ** k;
    const An = b ** (k * n);
    const pool: RegStmt[] = [
      { tex: `${logTex(b, `${A}^{${n}}`)} = ${n} \\cdot ${logTex(b, String(A))}`, ok: true, why: "Rechne beide Seiten aus.", w: `Links: ${A}^${n}${k > 1 ? ` = ${b}^${k * n}` : ""}, der Logarithmus ist ${k * n}. Rechts: ${logTxt(b, String(A))} = ${k}, mal ${n} ergibt ${k * n}. Beide Seiten sind gleich: Das ist die Potenzregel.`, c: [`links: ${logTxt(b, `${A}^${n}`)} = ${logTxt(b, fmt(An))} = ${k * n}`, `rechts: ${n} · ${k} = ${k * n}`] },
      { tex: `${logTex(b, `${A}^{${n}}`)} = \\left(${logTex(b, String(A))}\\right)^{${n}}`, ok: false, why: "Rechne beide Seiten aus und vergleiche.", w: `Links ist der Logarithmus ${k * n}. Rechts ist ${logTxt(b, String(A))} = ${k}, hoch ${n} ergibt ${fmt(k ** n)}. Die Seiten sind verschieden: Der Exponent wird zum Faktor, nicht zur Hochzahl.`, c: [`links: ${k * n}`, `rechts: ${k}^${n} = ${fmt(k ** n)}`] },
      { tex: `\\lg\\left(10^{${n + 1}}\\right) = ${n + 1}`, ok: true, why: "10 hoch wie viel ergibt den Wert?", w: `10 hoch ${n + 1} ergibt 10^${n + 1}, also ist der lg gleich dem Exponenten ${n + 1}. Die Gleichung stimmt.`, c: [`lg(10^${n + 1}) = ${n + 1}`] },
      { tex: `\\lg\\left(10^{${n + 1}}\\right) = ${10 * (n + 1)}`, ok: false, why: "10 hoch wie viel ergibt den Wert?", w: `Der lg von 10^${n + 1} ist der Exponent ${n + 1}. ${10 * (n + 1)} ist das Zehnfache davon, das wäre falsch gerechnet.`, c: [`lg(10^${n + 1}) = ${n + 1} ≠ ${10 * (n + 1)}`] },
      { tex: `${logTex(b, `${A}^{${n}}`)} = ${logTex(b, String(A))} + ${n}`, ok: false, why: "Rechne beide Seiten aus und vergleiche.", w: `Links ist der Logarithmus ${k * n}. Rechts ist ${logTxt(b, String(A))} + ${n} = ${k} + ${n} = ${k + n}. Die Seiten sind verschieden: Der Exponent wird mit dem Logarithmus multipliziert, nicht addiert.`, c: [`links: ${k * n}`, `rechts: ${k} + ${n} = ${k + n}`] },
    ];
    const st = pickStmts(pool);
    const p = pick(rng, [2, 3, 5, 7]), e = randInt(rng, 2, 12);
    const val = e * Math.log10(p);
    return {
      steps: [
        step("Prüfe jede Gleichung.", st.flatMap((x) => stmt(x.tex, x.ok, x.why)), `Rechne bei $${st[0].tex}$ beide Seiten einzeln aus.`, `Potenzregel: log(aⁿ) = n · log(a). ${logTxt(b, `${A}^${n}`)} = ${k * n}. ${st.map((x) => (x.ok ? "stimmt" : "stimmt nicht")).join(", ")}`, [
          wl("Vorgehen", "Rechne bei jeder Gleichung die linke und die rechte Seite einzeln aus. Der Logarithmus ist der Exponent: Basis hoch wie viel ergibt den Wert? Dann vergleichst du beide Ergebnisse."),
          ...st.map((x, i) => wl(`Gleichung ${i + 1}`, `${x.w} → ${x.ok ? "stimmt" : "stimmt nicht"}.`, undefined, x.c)),
        ]),
        step2("Berechne mit dem gegebenen Wert (auf Hundertstel).", [
          text(`Es gilt lg(${p}) ≈ ${fmt(LG[p])}.`),
          text(`lg(${p}^${e}) = ${e} · lg(${p}) ≈ `, numR(val, 2, { roundSlack: 1, mistakes: [mk(rd(LG[p] ** e, 2), "Potenzregel: n mal lg(a), nicht lg(a) hoch n.", "lg(aⁿ) = n · lg(a).", "logregel.hoch")] })),
        ], `Der Exponent ${e} in ${p}^${e} wird zum Faktor vor lg(${p}).`, `lg(${p}^${e}) = ${e} · lg(${p}) ≈ ${e} · ${fmt(LG[p])} ≈ ${fixed(val, 2)}`, [
          wl("Potenzregel anwenden", `Der Exponent ${e} in ${p}^${e} wird beim Logarithmus zum Faktor vor dem lg.`, undefined, [`lg(${p}^${e}) = ${e} · lg(${p})`]),
          wl("Wert einsetzen", `Setze lg(${p}) ≈ ${fmt(LG[p])} ein und multipliziere.`, undefined, [`${e} · ${fmt(LG[p])} = ${fixed(e * LG[p], 3)}`]),
          wl("Runden", "Runde auf Hundertstel.", undefined, [`lg(${p}^${e}) ≈ ${fixed(val, 2)}`]),
        ], `Setz lg(${p}) ≈ ${fmt(LG[p])} ein: ${e} · ${fmt(LG[p])}.`),
      ],
    };
  }
  // Stufe 3: falsche Regeln widerlegen
  const rules: RegStmt[] = shuffle(rng, [
    { tex: "\\lg(a + b) = \\lg(a) + \\lg(b)", ok: false, why: "Setz zum Beispiel a = b = 10 ein.", w: "Probiere a = b = 10: Links ist lg(10 + 10) = lg(20), rechts lg(10) + lg(10) = 1 + 1 = 2. Weil 20 kleiner als 100 ist, ist lg(20) kleiner als 2. Die Seiten sind verschieden. Ein Gegenbeispiel genügt: Die Regel gilt nicht.", c: ["links: lg(10 + 10) = lg(20) ≈ 1,30", "rechts: lg(10) + lg(10) = 1 + 1 = 2"] },
    { tex: "\\lg(a) : \\lg(b) = \\lg(a : b)", ok: false, why: "Setz zum Beispiel a = 1000 und b = 10 ein.", w: "Probiere a = 1000 und b = 10: Links ist lg(1000) : lg(10) = 3 : 1 = 3, rechts lg(1000 : 10) = lg(100) = 2. Die Seiten sind verschieden: Die Regel gilt nicht.", c: ["links: lg(1000) : lg(10) = 3 : 1 = 3", "rechts: lg(1000 : 10) = lg(100) = 2"] },
    { tex: "\\lg(a : b) = \\lg(a) - \\lg(b)", ok: true, why: "Das ist die Quotientenregel – probier a = 1000, b = 10.", w: "Das ist die Quotientenregel. Probe mit a = 1000 und b = 10: Beide Seiten ergeben 2. Sie gilt für alle positiven a und b.", c: ["links: lg(1000 : 10) = lg(100) = 2", "rechts: lg(1000) − lg(10) = 3 − 1 = 2"] },
    { tex: "\\lg(a \\cdot b) = \\lg(a) \\cdot \\lg(b)", ok: false, why: "Setz zum Beispiel a = b = 10 ein.", w: "Probiere a = b = 10: Links ist lg(10 · 10) = lg(100) = 2, rechts lg(10) · lg(10) = 1 · 1 = 1. Die Seiten sind verschieden: Die Regel gilt nicht (richtig ist die Summe der Logarithmen).", c: ["links: lg(10 · 10) = lg(100) = 2", "rechts: lg(10) · lg(10) = 1 · 1 = 1"] },
    { tex: "\\lg\\left(a^{n}\\right) = n \\cdot \\lg(a)", ok: true, why: "Das ist die Potenzregel – probier a = 10, n = 3.", w: "Das ist die Potenzregel. Probe mit a = 10 und n = 3: Beide Seiten ergeben 3. Sie gilt für alle positiven a und alle n.", c: ["links: lg(10^3) = lg(1000) = 3", "rechts: 3 · lg(10) = 3 · 1 = 3"] },
  ]).slice(0, 3);
  const ex = pick(rng, [
    { l: "\\lg(10 + 10)", lv: Math.log10(20), r: "\\lg(10) + \\lg(10)", rv: 2, inner: 20 },
    { l: "\\lg(100 + 100)", lv: Math.log10(200), r: "\\lg(100) + \\lg(100)", rv: 4, inner: 200 },
    { l: "\\lg(10 + 100)", lv: Math.log10(110), r: "\\lg(10) + \\lg(100)", rv: 3, inner: 110 },
    { l: "\\lg(1000 + 10)", lv: Math.log10(1010), r: "\\lg(1000) + \\lg(10)", rv: 4, inner: 1010 },
    { l: "\\lg(100 + 1000)", lv: Math.log10(1100), r: "\\lg(100) + \\lg(1000)", rv: 5, inner: 1100 },
    { l: "\\lg(1 + 10)", lv: Math.log10(11), r: "\\lg(1) + \\lg(10)", rv: 1, inner: 11 },
  ]);
  const add = ex.l.match(/(\d+) \+ (\d+)/)!;
  return {
    steps: [
      step("Gilt die Regel für alle positiven a und b? Prüfe jede.", rules.flatMap((r) => stmt(r.tex, r.ok, r.why)),
        "Setz für a und b Zehnerpotenzen wie 10 und 100 ein und rechne beide Seiten aus. Ein Gegenbeispiel genügt.", rules.map((r) => `${r.ok ? "stimmt" : "stimmt nicht"}: ${textOfTex(r.tex)}`).join("; "), [
        wl("Vorgehen", "Setze für a und b einfache Zahlen ein, zum Beispiel Zehnerpotenzen, und rechne beide Seiten aus. Sind sie bei einem Beispiel verschieden, gilt die Regel nicht. Ein einziges Gegenbeispiel genügt zum Widerlegen."),
        ...rules.map((r, i) => wl(`Regel ${i + 1}`, `${r.w}`, undefined, r.c)),
      ]),
      step2("Widerlege die Regel lg(a + b) = lg(a) + lg(b) mit einem Gegenbeispiel (auf Hundertstel).", [
        { t: "math", tex: `${ex.l} \\approx \\slot{0}`, slots: [numR(ex.lv, 2)] },
        { t: "math", tex: `${ex.r} = \\slot{0}`, slots: [num(ex.rv)] },
      ], `Rechne ${textOfTex(ex.l)} und ${textOfTex(ex.r)} getrennt aus.`, `${textOfTex(ex.l)} ≈ ${fixed(ex.lv, 2)}, aber ${textOfTex(ex.r)} = ${ex.rv} – die Regel stimmt nicht.`, [
        wl("Linke Seite", "Rechne zuerst die Summe in der Klammer aus und nimm davon den Logarithmus.", undefined, [`${textOfTex(ex.l)} ≈ ${fixed(ex.lv, 2)}`]),
        wl("Rechte Seite", "Nimm die Logarithmen einzeln, jeder ergibt eine ganze Zahl, und addiere.", undefined, [`${textOfTex(ex.r)} = ${ex.rv}`]),
        wl("Vergleichen", `${fixed(ex.lv, 2)} und ${ex.rv} sind verschieden. Damit ist die Regel lg(a + b) = lg(a) + lg(b) widerlegt: Für eine Summe im Logarithmus gibt es keine Rechenregel.`),
      ], `Addiere zuerst ${add[1]} + ${add[2]} = ${ex.inner}. Nimm davon den lg, rechts addierst du die beiden einzelnen lg-Werte.`),
    ],
  };
}
const textOfTex = (tex: string) => tex.replace(/\\lg/g, "lg").replace(/\\cdot/g, "·").replace(/\\left|\\right/g, "").replace(/\^\{([^}]*)\}/g, "^$1").replace(/[{}]/g, "").replace(/ - /g, " − ");

// expgl-fehler ---------------------------------------------------------------

function expglFehler(level: Level, rng: Rng): Draft {
  const who = pick(rng, NAMES);
  const lgB = (v: number, b: number) => rd(logb(v, b), 2);
  let lines: string[], err: number, whyBad = "", fix: { l: string; ans: number }[], hint: string, expl: string;
  let good: string[] = [], solve: WorkedLine[] = [], firstStep = "";
  /** TeX-Zeile als Klartext für den Lösungsweg */
  const lineTxt = (tex: string) => tex
    .replace(/\\log_\{([^}]*)\}\\left\(([^)]*)\\right\)/g, (_, bb: string, aa: string) => logTxt(Number(bb), aa))
    .replace(/\\lg/g, "lg").replace(/\\cdot/g, "·").replace(/\\approx/g, "≈").replace(/\\left|\\right/g, "")
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1) : ($2)")
    .replace(/\^\{x\}/g, "ˣ").replace(/\^\{([^}]*)\}/g, "^$1").replace(/[{}]/g, "").replace(/ - /g, " − ").replace(/(^|[\s(=≈])-(?=\d)/g, "$1−");
  const ok = coin(rng, 0.28);
  if (level === 1) {
    const a = pick(rng, [2, 3, 4, 5]), b = pick(rng, [2, 3, 5]), n = retry(() => { const k = randInt(rng, 2, 4); return b ** (k - 1) !== k ? k : null; }), r = a * b ** n;
    const correct = [`${a} \\cdot ${b}^{x} = ${r}`, `${b}^{x} = ${b ** n}`, `x = \\log_{${b}}\\left(${b ** n}\\right)`, `x = ${n}`];
    lines = [...correct];
    err = ok ? -1 : pick(rng, [1, 1, 2, 3]);
    good = lines.slice();
    if (err === 1) {
      if (coin(rng)) { lines[1] = `${a * b}^{x} = ${r}`; lines[2] = `x = \\log_{${a * b}}\\left(${r}\\right)`; lines[3] = `x \\approx ${texNum(lgB(r, a * b))}`; whyBad = `${a} · ${b}ˣ ist nicht (${a} · ${b})ˣ – der Faktor gehört nicht in die Potenz.`; }
      else { lines[1] = `${b}^{x} = ${r - a}`; lines[2] = `x = \\log_{${b}}\\left(${r - a}\\right)`; lines[3] = `x \\approx ${texNum(lgB(r - a, b))}`; whyBad = `Den Faktor ${a} entfernt man durch Teilen, nicht durch Subtrahieren.`; }
    } else if (err === 2) { lines[2] = `x = ${b ** n} : ${b}`; lines[3] = `x = ${b ** (n - 1)}`; whyBad = "Logarithmieren ist nicht Teilen durch die Basis."; }
    else if (err === 3) { lines[3] = `x = ${n + pick(rng, [-1, 1])}`; whyBad = `${b} hoch dieser Zahl ergibt nicht ${b ** n}.`; }
    fix = [{ l: `${b}^{x}`, ans: b ** n }, { l: "x", ans: n }];
    hint = `Geh die Zeilen durch: Folgt (2) aus (1) durch Teilen durch ${a}? Folgt (3) aus (2) durch Logarithmieren?`;
    firstStep = `Teile beide Seiten durch ${a}: ${b}ˣ = ${r} : ${a}.`;
    expl = `${b}ˣ = ${r} : ${a} = ${b ** n}; x = ${n}`;
    solve = [
      wl("Faktor abtrennen", `Die Potenz soll allein stehen. Teile beide Seiten durch ${a}, denn ${a} wird mit der Potenz multipliziert.`, undefined, [`${a} · ${b}ˣ = ${r}   | : ${a}`, `${b}ˣ = ${b ** n}`]),
      wl("Logarithmieren", `${b} hoch wie viel ergibt ${b ** n}? Das ist der Logarithmus zur Basis ${b}.`, undefined, [`x = ${logTxt(b, String(b ** n))} = ${n}`, `Probe: ${b}^${n} = ${b ** n}`]),
    ];
  } else if (level === 2) {
    const c = pick(rng, [3, 5, 7, 10, 12]), b = pick(rng, [2, 3]), n = retry(() => { const k = randInt(rng, 2, 5); return b ** (k - 1) !== k ? k : null; }), r = b ** n + c;
    lines = [`${b}^{x} + ${c} = ${r}`, `${b}^{x} = ${b ** n}`, `x = \\log_{${b}}\\left(${b ** n}\\right)`, `x = ${n}`];
    err = ok ? -1 : pick(rng, [1, 1, 2, 3]);
    good = lines.slice();
    if (err === 1) {
      if (coin(rng)) { lines[1] = `x + ${c} = \\log_{${b}}\\left(${r}\\right)`; lines[2] = `x = \\log_{${b}}\\left(${r}\\right) - ${c}`; lines[3] = `x \\approx ${texNum(rd(logb(r, b) - c, 2))}`; whyBad = `Der Summand ${c} muss vor dem Logarithmieren abgezogen werden.`; }
      else { lines[1] = `${b}^{x} = ${r + c}`; lines[2] = `x = \\log_{${b}}\\left(${r + c}\\right)`; lines[3] = `x \\approx ${texNum(lgB(r + c, b))}`; whyBad = `Auf beiden Seiten muss ${c} abgezogen werden – nicht addiert.`; }
    } else if (err === 2) { lines[2] = `x = \\log_{${b}}\\left(${r}\\right) - \\log_{${b}}\\left(${c}\\right)`; lines[3] = `x \\approx ${texNum(rd(logb(r, b) - logb(c, b), 2))}`; whyBad = `Aus ${b}ˣ = ${b ** n} folgt x = ${logTxt(b, String(b ** n))} – die ursprünglichen Zahlen ${r} und ${c} gehören nicht mehr hinein.`; }
    else if (err === 3) { lines[3] = `x = ${b ** n} : ${b} = ${b ** (n - 1)}`; whyBad = "Logarithmieren ist nicht Teilen durch die Basis."; }
    fix = [{ l: `${b}^{x}`, ans: b ** n }, { l: "x", ans: n }];
    hint = `Geh die Zeilen durch und frag bei jedem Übergang, welche Rechnung auf beiden Seiten gemacht wurde. Rechne jede Zeile mit der Zeile davor nach: Stimmen beide überein?`;
    firstStep = `Ziehe auf beiden Seiten ${c} ab: ${b}ˣ = ${r} − ${c}.`;
    expl = `${b}ˣ = ${r} − ${c} = ${b ** n}; x = ${n}`;
    solve = [
      wl("Summand abziehen", `Die Potenz soll allein stehen. Ziehe auf beiden Seiten ${c} ab, denn ${c} wird addiert.`, undefined, [`${b}ˣ + ${c} = ${r}   | − ${c}`, `${b}ˣ = ${b ** n}`]),
      wl("Logarithmieren", `${b} hoch wie viel ergibt ${b ** n}? Das ist der Logarithmus zur Basis ${b}.`, undefined, [`x = ${logTxt(b, String(b ** n))} = ${n}`, `Probe: ${b}^${n} + ${c} = ${b ** n + c}`]),
    ];
  } else {
    const a = pick(rng, [2, 3, 4, 5]), b = pick(rng, [2, 3]), c = pick(rng, [4, 6, 8, 10, 12]), n = retry(() => { const k = randInt(rng, 2, 4); return b ** (k - 1) !== k ? k : null; }), r = a * b ** n + c;
    lines = [`${a} \\cdot ${b}^{x} + ${c} = ${r}`, `${a} \\cdot ${b}^{x} = ${r - c}`, `${b}^{x} = ${b ** n}`, `x = \\log_{${b}}\\left(${b ** n}\\right)`, `x = ${n}`];
    err = ok ? -1 : pick(rng, [1, 2, 3, 4]);
    good = lines.slice();
    if (err === 1) { lines[1] = `\\lg(${a}) + x \\cdot \\lg(${b}) + \\lg(${c}) = \\lg(${r})`; lines[2] = `x \\cdot \\lg(${b}) = \\lg(${r}) - \\lg(${a}) - \\lg(${c})`; lines[3] = `x = \\frac{\\lg(${r}) - \\lg(${a}) - \\lg(${c})}{\\lg(${b})}`; lines[4] = `x \\approx ${texNum(rd((Math.log10(r) - Math.log10(a) - Math.log10(c)) / Math.log10(b), 2))}`; whyBad = "Der Logarithmus einer Summe ist nicht die Summe der Logarithmen."; }
    else if (err === 2) {
      if (coin(rng)) { lines[2] = `\\lg(${a}) \\cdot x \\cdot \\lg(${b}) = \\lg(${r - c})`; lines[3] = `x = \\frac{\\lg(${r - c})}{\\lg(${a}) \\cdot \\lg(${b})}`; lines[4] = `x \\approx ${texNum(rd(Math.log10(r - c) / (Math.log10(a) * Math.log10(b)), 2))}`; whyBad = "lg(a · bˣ) = lg(a) + x · lg(b) – ein Produkt wird zur Summe der Logarithmen."; }
      else { lines[2] = `${b}^{x} = ${r - c - a}`; lines[3] = `x = \\log_{${b}}\\left(${r - c - a}\\right)`; lines[4] = `x \\approx ${texNum(lgB(r - c - a, b))}`; whyBad = `Den Faktor ${a} entfernt man durch Teilen, nicht durch Subtrahieren.`; }
    } else if (err === 3) { lines[3] = `x = ${b ** n} : ${b}`; lines[4] = `x = ${b ** (n - 1)}`; whyBad = "Logarithmieren ist nicht Teilen durch die Basis."; }
    else if (err === 4) { lines[4] = `x = ${n + 1}`; whyBad = `${b} hoch dieser Zahl ergibt nicht ${b ** n}.`; }
    fix = [{ l: `${b}^{x}`, ans: b ** n }, { l: "x", ans: n }];
    hint = `Geh die Zeilen einzeln durch und prüfe bei jeder Umformung, ob auf beiden Seiten dasselbe gemacht wurde. Wo ein Logarithmus vorkommt, prüfe auch die Regel für Summe und Produkt.`;
    firstStep = `Ziehe zuerst ${c} ab: ${a} · ${b}ˣ = ${r} − ${c}.`;
    expl = `${a} · ${b}ˣ = ${r - c}; ${b}ˣ = ${b ** n}; x = ${n}`;
    solve = [
      wl("Summand abziehen", `Ziehe zuerst auf beiden Seiten ${c} ab, denn ${c} wird addiert.`, undefined, [`${a} · ${b}ˣ + ${c} = ${r}   | − ${c}`, `${a} · ${b}ˣ = ${r - c}`]),
      wl("Faktor abtrennen", `Teile beide Seiten durch ${a}, denn ${a} wird mit der Potenz multipliziert.`, undefined, [`${a} · ${b}ˣ = ${r - c}   | : ${a}`, `${b}ˣ = ${b ** n}`]),
      wl("Logarithmieren", `${b} hoch wie viel ergibt ${b ** n}? Das ist der Logarithmus zur Basis ${b}.`, undefined, [`x = ${logTxt(b, String(b ** n))} = ${n}`, `Probe: ${a} · ${b}^${n} + ${c} = ${r}`]),
    ];
  }
  const opts = [...lines.slice(1).map((_, i) => `Zeile (${i + 2}) enthält den ersten Fehler.`), "Kein Fehler – die Rechnung ist richtig."];
  const ans = ok ? opts.length - 1 : err - 1;
  const lineOpts = opts.map((_, i) => i).filter((i) => i < opts.length - 1);
  return {
    intro: [text(`${who} hat die Gleichung so gelöst:`), { t: "math", tex: `\\begin{aligned}${lines.map((l, i) => `\\lbl{(${i + 1})} && ${l.includes("=") ? l.replace("=", "&=") : l.replace("\\approx", "&\\approx")}`).join(" \\\\ ")}\\end{aligned}`, align: "left" }],
    steps: [
      step("Ist die Rechnung richtig? Wenn nicht: In welcher Zeile steckt der erste Fehler?", [{ t: "choice", options: opts, answer: [ans], mistakes: opts.map((_, i) => (i === ans ? null : { option: i, message: i === opts.length - 1 ? "Prüfe jeden Übergang genau – einer stimmt nicht." : ok ? "Diese Zeile folgt richtig aus der vorigen." : i < ans ? "Diese Zeile stimmt noch – prüfe die nächsten Übergänge." : "Der Fehler passiert schon vorher." })).filter((m): m is { option: number; message: string } => !!m) }],
        hint, ok ? "Alle Übergänge stimmen." : `Zeile (${err + 1}): ${whyBad}`, ok ? [
          wl("Zeile für Zeile prüfen", "Prüfe bei jedem Übergang, ob die neue Zeile aus der vorigen folgt.", undefined, lines.map((l, i) => `(${i + 1}) ${lineTxt(l)}`)),
          wl("Ergebnis", `Jeder Übergang ist richtig (${expl}). Es gibt keinen Fehler.`),
        ] : [
          wl("Zeile für Zeile prüfen", "Prüfe bei jedem Übergang, ob die neue Zeile aus der vorigen folgt.", undefined, lines.map((l, i) => `(${i + 1}) ${lineTxt(l)}`)),
          wl("Der erste Fehler", `Bis Zeile (${err}) stimmt alles. Der Fehler steckt in Zeile (${err + 1}): ${whyBad}`),
          wl("Richtig wäre", `So müsste Zeile (${err + 1}) lauten:`, undefined, [`(${err + 1}) ${lineTxt(good[err])}`]),
        ]),
      { ...step2("Löse die Gleichung richtig.", [chainR(fix.map((f) => ({ l: f.l, r: num(f.ans) })))], `In ${lineTxt(lines[0])} steht die Potenz nicht allein. Was nimmst du zuerst weg?`, expl, solve, firstStep), showIf: { step: 0, equals: lineOpts } },
    ],
  };
}

// ===========================================================================
// Streifzug: Regression

interface RegCtx { id: string; s: string; x: string; y: string; kind: "grow" | "decay" | "limit" | "cool"; d: number; a?: [number, number]; years?: boolean; bs?: number[] }
const REG_CTX: RegCtx[] = [
  { id: "schachklub", s: "Mitglieder eines Schachklubs", x: "Jahre seit der Gründung", y: "Mitglieder", kind: "grow", d: 0, years: true },
  { id: "einwohner", s: "Einwohner eines Neubaugebiets", x: "Jahre", y: "Einwohner", kind: "grow", d: 0, years: true, a: [200, 600] },
  { id: "verein", s: "Mitglieder eines Klettervereins", x: "Jahre", y: "Mitglieder", kind: "grow", d: 0, years: true },
  { id: "bakterien", s: "Bakterien in einer Probe", x: "Stunden", y: "Anzahl in Tausend", kind: "grow", d: 1 },
  { id: "podcast", s: "Abonnenten eines Schulpodcasts", x: "Monate", y: "Abonnenten", kind: "grow", d: 0 },
  { id: "algen", s: "Algenfläche auf einem Teich", x: "Wochen", y: "Fläche in m²", kind: "grow", d: 1 },
  { id: "kaffee", s: "Koffein im Blut", x: "Stunden", y: "Koffein in mg", kind: "decay", d: 0, a: [60, 150], bs: [0.85, 0.87, 0.88, 0.9] },
  { id: "auto", s: "Wert eines Autos", x: "Jahre", y: "Wert in 1000 €", kind: "decay", d: 1, a: [15, 45] },
  { id: "licht", s: "Helligkeit unter Wasser", x: "Tiefe in m", y: "Helligkeit in %", kind: "decay", d: 1, a: [80, 100] },
  { id: "schaum", s: "Höhe des Schaums in einem Glas Limonade", x: "Minuten", y: "Höhe in mm", kind: "decay", d: 0 },
  { id: "tee", s: "Temperatur eines Tees", x: "Minuten", y: "Temperatur in °C", kind: "cool", d: 1 },
  { id: "vokabeln", s: "Gelernte Vokabeln", x: "Tage", y: "Vokabeln", kind: "limit", d: 0 },
  { id: "pflanze", s: "Höhe einer Pflanze", x: "Wochen", y: "Höhe in cm", kind: "limit", d: 1 },
];

/** Messreihe a · bˣ (· Streuung), gerundet; a, b der GeoGebra-Regression nicht zu nah an einer Rundungsgrenze */
function expData(rng: Rng, xs: number[], a: number, b: number, rel: number, d: number) {
  return retry(() => {
    const ys = xs.map((x) => noisy(rng, a * b ** x, rel, d));
    if (ys.some((y) => y <= 0)) return null;
    const fit = expFit(xs, ys);
    return nearHalf(fit.a) || nearHalf(fit.b) ? null : { ys, fit };
  });
}
const dataTable = (ctx: { x: string; y: string }, xs: (number | string)[], ys: (number | Inline[])[], copy = false) => hTable([ctx.x, ...xs], [[ctx.y, ...ys]], copy);
const expFields = (fa: number, fb: number, lhs = "f(x)"): Content => ({ t: "math", tex: `${lhs} = \\slot{0} \\cdot \\slot{1}^{x}`, slots: [
  numR(fa, 2, { roundSlack: 1, paste: true, role: "a" }),
  numR(fb, 2, { roundSlack: 1, paste: true, role: "b", mistakes: [mk(rd(Math.log(fb), 2), "Das sieht nach der Form a · e^(kx) aus – gesucht ist die Basis b in a · bˣ.", "Bei a · e^(kx) steht k im Exponenten, nicht die Basis b. Rechne dann b = eᵏ (Taste eˣ).", "regression.trendexp")] }),
] });

/** Lösungsweg für eine Regression mit GeoGebra: exponentiell (a · bˣ) oder linear (m · x + b) */
function ggbLines(ys: number[], fit: { a: number; b: number }, lhs = "f(x)", kind: "exp" | "lin" = "exp"): WorkedLine[] {
  const exp = kind === "exp";
  return [
    wl("Daten eingeben", "Übernimm die x-Werte und die y-Werte der Tabelle in GeoGebra (Tabelle, zwei Spalten) und markiere beide Spalten."),
    wl("Regression wählen", `Wähle ⋯ → Regression und als Typ „${exp ? "exponentiell" : "linear"}“. GeoGebra legt eine Funktion der Form ${exp ? "a · bˣ" : "m · x + b"} so durch die Punkte, dass sie möglichst gut passt.`),
    wl("Werte übernehmen", exp ? "Lies a und b ab, runde auf Hundertstel und trage sie ein (oder kopiere das Ergebnis und nutze „Einfügen“). Zeigt GeoGebra a · e^(kx), rechne b = eᵏ." : "Lies m und b ab, runde auf Hundertstel und trage sie ein (oder kopiere das Ergebnis und nutze „Einfügen“).", undefined,
      [exp ? `${lhs} ≈ ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ` : `${lhs} ≈ ${fixed(fit.a, 2)}x ${fit.b < 0 ? "−" : "+"} ${fixed(Math.abs(fit.b), 2)}`]),
    wl("Kontrolle", exp
      ? `Plausibel? a ist ungefähr der Wert bei x = 0 (${fmt(ys[0])}). b ist ungefähr der Quotient zweier Nachbarwerte (${fmt(ys[1])} : ${fmt(ys[0])} ≈ ${fixed(ys[1] / ys[0], 2)}).`
      : `Plausibel? m ist ungefähr der Zuwachs pro Schritt (${fmt(ys[ys.length - 1])} − ${fmt(ys[0])}) : ${ys.length - 1} ≈ ${fixed((ys[ys.length - 1] - ys[0]) / (ys.length - 1), 2)}, b ungefähr der Wert bei x = 0 (${fmt(ys[0])}).`),
  ];
}
/** Differenzen und Quotienten aufeinanderfolgender Werte als Rechenzeilen */
const dqLines = (ys: number[]): string[] => [`Differenzen: ${ys.slice(1).map((y, i) => fmt(rd(y - ys[i], 1))).join(" | ")}`, `Quotienten: ${ys.slice(1).map((y, i) => fixed(y / ys[i], 2)).join(" | ")}`];

/** schöner Achsenschritt (höchstens 12 Kästchen bis max) und passende Obergrenze */
function niceAxis(max: number): { yMax: number; yStep: number } {
  const yStep = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((st) => Math.ceil(max / st) + 1 <= 12) ?? 1000;
  return { yMax: (Math.ceil(max / yStep) + 1) * yStep, yStep };
}

// expreg-modell-waehlen ------------------------------------------------------

const REASONS = {
  lin: "Die Differenzen aufeinanderfolgender Werte sind etwa gleich groß und werden weder größer noch kleiner.",
  exp: "Die Quotienten aufeinanderfolgender Werte sind etwa gleich groß und bleiben über alle Schritte konstant.",
  lim: "Die Werte nähern sich einer Grenze; die Abstände zur Grenze nehmen mit etwa festem Faktor ab.",
  big: "Die Punkte liegen auf einer gekrümmten Kurve, und gekrümmte Kurven gehören immer zum exponentiellen Modell.",
};
const MODELS3 = ["lineares Modell", "exponentielles Modell", "begrenztes Wachstum"];

function modellWaehlen(level: Level, rng: Rng): Draft {
  const xs = [0, 1, 2, 3, 4, 5, 6];
  if (level <= 2) {
    const kind = level === 1 ? pick(rng, [0, 1]) : pick(rng, [2, 2, 0, 1]);
    const ctx = pick(rng, REG_CTX.filter((c) => (kind === 2 ? c.kind === "limit" : kind === 0 ? c.id === "schachklub" || c.id === "podcast" : c.kind === "grow")));
    let ys: number[];
    if (kind === 0) { const y0 = randInt(rng, 10, 40), m = randInt(rng, 3, 9); ys = xs.map((x) => noisy(rng, y0 + m * x, 0.02)); }
    else if (kind === 1) { const y0 = randInt(rng, 5, 15), b = pick(rng, [1.4, 1.5, 1.6, 1.8]); ys = xs.map((x) => noisy(rng, y0 * b ** x, 0.03)); }
    else { const S = pick(rng, [60, 80, 100]), d = S - randInt(rng, 5, 20), q = pick(rng, [0.5, 0.6, 0.65]); ys = xs.map((x) => noisy(rng, S - d * q ** x, 0.01)); }
    const { yMax, yStep } = niceAxis(Math.max(...ys));
    const intro: Content[] = [text(`Messwerte: ${ctx.s}.`), dataTable(ctx, xs, ys), coord({ xMin: 0, xMax: 7, yMin: 0, yMax, yStep }, { dots: dotsOf(xs, ys), xLabel: ctx.x, yLabel: ctx.y })];
    const reasons = [REASONS.lin, REASONS.exp, REASONS.lim, REASONS.big];
    const correctReason = [REASONS.lin, REASONS.exp, REASONS.lim][kind];
    return {
      context: ctx.id,
      intro,
      steps: [
        step("Welcher Funktionstyp beschreibt die Daten am besten?", [{ t: "choice", options: MODELS3, answer: [kind], mistakes: [0, 1, 2].filter((o) => o !== kind).map((o) => ({ option: o, message: ["Liegen die Punkte auf einer Geraden? Prüfe die Differenzen.", "Werden die Punkte immer steiler? Prüfe die Quotienten.", "Nähern sich die Werte einer Grenze?"][o] })) }],
          `Vergleiche ${fmt(ys[0])}, ${fmt(ys[1])} und ${fmt(ys[2])}: Bleibt die Differenz oder der Quotient in den Schritten gleich?`, MODELS3[kind], [
            wl("Differenzen", "Ziehe jeden Wert vom nächsten ab: Wie viel kommt in jedem Schritt dazu?", undefined, [ys.slice(1).map((y, i) => fmt(rd(y - ys[i], 1))).join(" | ")]),
            wl("Quotienten", "Teile jeden Wert durch den davor: Mit welchem Faktor wächst er in jedem Schritt?", undefined, [ys.slice(1).map((y, i) => fixed(y / ys[i], 2)).join(" | ")]),
            wl("Entscheiden", kind === 0 ? "Die Differenzen sind etwa gleich groß, die Quotienten werden immer kleiner. Es kommt in jedem Schritt etwa dasselbe dazu: lineares Modell." : kind === 1 ? "Die Quotienten sind etwa gleich groß, die Differenzen werden immer größer. Die Werte werden in jedem Schritt mit etwa demselben Faktor multipliziert: exponentielles Modell." : "Die Differenzen werden immer kleiner, die Quotienten nähern sich 1. Die Werte kommen einer Grenze immer näher: begrenztes Wachstum.", undefined, [MODELS3[kind]]),
          ]),
        step("Wähle die passende Begründung.", [choice(rng, correctReason, reasons.filter((r) => r !== correctReason), { [REASONS.big]: "Auch begrenztes Wachstum hat eine gekrümmte Kurve – entscheidend sind Differenzen oder Quotienten." })],
          `Welche Rechnung ergibt bei ${fmt(ys[0])}, ${fmt(ys[1])} und ${fmt(ys[2])} jedes Mal fast dasselbe?`, correctReason, [
            wl("Differenzen", ys.slice(1).map((y, i) => fmt(rd(y - ys[i], 1))).join("; ")),
            wl("Quotienten", ys.slice(1).map((y, i) => fixed(y / ys[i], 2)).join("; ")),
          ]),
      ],
    };
  }
  // Stufe 3: vier Gleichungen, passende durch Einsetzen finden
  // Kontext passend zu den Werten: Anzahlen nur ganzzahlig, Auto nur mit b = 0,8, Helligkeit mit Startwert 100 %
  const { a, b, ctx } = retry(() => {
    const a = pick(rng, [2, 4, 5, 8, 10, 16, 20, 25, 40, 50, 100]); const b = pick(rng, [1.5, 2, 3, 0.5, 1.2, 0.8]);
    if (a === b || Math.abs(r6(b + (b > 1 ? 0.5 : 0.1)) - a) < 1e-9 || ![0, 1, 2, 3].every((x) => okDec(a * b ** x, 3))) return null;
    const ints = [0, 1, 2, 3].every((x) => Number.isInteger(r6(a * b ** x)));
    const ok = (c: RegCtx) => b > 1
      ? c.kind === "grow" && (c.d === 1 || ints) && (c.id !== "einwohner" || a >= 20) && (b < 2 || c.id === "bakterien" || c.id === "algen")
      : c.kind === "decay" && c.id !== "kaffee" && (c.id !== "auto" || (b === 0.8 && a >= 10 && a <= 50)) && (c.id !== "licht" || a === 100) && (c.id !== "schaum" || a >= 20);
    const list = REG_CTX.filter(ok);
    return list.length ? { a, b, ctx: pick(rng, list) } : null;
  });
  const xs4 = [0, 1, 2, 3];
  const ys = xs4.map((x) => r6(a * b ** x));
  const lin = { m: r6(ys[1] - ys[0]), c: a };
  const opts = [
    `$f(x) = ${texNum(a)} \\cdot ${powTex(bd(b), "x")}$`,
    `$f(x) = ${texNum(b)} \\cdot ${powTex(bd(a), "x")}$`,
    `$f(x) = ${texNum(lin.m)}x ${lin.c < 0 ? "-" : "+"} ${texNum(Math.abs(lin.c))}$`,
    `$f(x) = ${texNum(a)} \\cdot ${powTex(bd(r6(b + (b > 1 ? 0.5 : 0.1))), "x")}$`,
  ];
  const order = shuffle(rng, [0, 1, 2, 3]);
  const options = order.map((i) => opts[i]);
  const why = ["", "Setz x = 0 ein: Der Startwert passt nicht.", "Bei x = 0 und x = 1 passt die Gerade – prüfe noch einen dritten Wert.", "Bei x = 0 passt es – prüfe x = 1."];
  return {
    context: ctx.id,
    intro: [text(`Messwerte: ${ctx.s}.`), dataTable(ctx, xs4, ys)],
    steps: [step("Welche Gleichung passt zu allen Werten der Tabelle?", [{ t: "choice", options, answer: [order.indexOf(0)], mistakes: order.map((i, k) => (i === 0 ? null : { option: k, message: why[i] })).filter((x): x is { option: number; message: string } => !!x) }],
      `Setz x = 0, 1 und 2 in die Gleichungen ein: Welche trifft ${fmt(ys[2])}?`, `${opts[0]}: f(0) = ${fmt(ys[0])}, f(1) = ${fmt(ys[1])}, f(2) = ${fmt(ys[2])}`, [
        wl("x = 0", `Startwert ${fmt(ys[0])}: Es passen nur die Exponentialfunktion mit Startwert ${fmt(a)} und die Gerade mit Achsenabschnitt ${fmt(a)}.`),
        wl("x = 1 und x = 2", `${fmt(a)} · ${fmt(b)} = ${fmt(ys[1])} und ${fmt(a)} · ${fmt(b)}² = ${fmt(ys[2])}`),
      ])],
  };
}

// expreg-schritte-ordnen -----------------------------------------------------

const SCHRITT_CTX = [
  { id: "tee", what: "Temperatur eines Tees", S: [18, 19, 20, 21, 22, 23, 24], unit: "°C", grenze: "die Raumtemperatur", above: true },
  { id: "suppe", what: "Temperatur einer Suppe", S: [18, 19, 20, 21, 22, 23], unit: "°C", grenze: "die Raumtemperatur", above: true },
  { id: "saft", what: "Temperatur eines Safts aus dem Kühlschrank", S: [18, 19, 20, 21, 22, 23, 24], unit: "°C", grenze: "die Raumtemperatur", above: false },
  { id: "vokabeln", what: "Zahl der gelernten Vokabeln", S: [40, 50, 60, 80, 100, 120, 150, 200], unit: "Vokabeln", grenze: "die Zahl aller Vokabeln", above: false },
  { id: "pflanze", what: "Höhe einer Pflanze", S: [30, 40, 50, 60, 80, 90, 120], unit: "cm", grenze: "die Endhöhe laut Samentüte", above: false },
  { id: "akku", what: "Ladung eines Akkus", S: [100], unit: "%", grenze: "der volle Akku", above: false },
  { id: "geruecht", what: "Zahl der Kinder einer Schule, die von einem Gerücht gehört haben", S: [480, 520, 600, 650, 720, 800, 850, 900], unit: "Kinder", grenze: "die Schülerzahl", above: false },
  { id: "brot", what: "Temperatur eines Brots aus dem Ofen", S: [18, 19, 20, 21, 22, 23, 24], unit: "°C", grenze: "die Raumtemperatur", above: true },
  { id: "teichfische", what: "Zahl der Fische in einem neu besetzten Teich", S: [200, 250, 300, 400, 500], unit: "Fische", grenze: "die Zahl, die der Teich ernähren kann", above: false },
  { id: "kakao", what: "Temperatur eines Kakaos", S: [18, 19, 20, 21, 22, 23, 24], unit: "°C", grenze: "die Raumtemperatur", above: true },
  { id: "ofen", what: "Temperatur in einem Backofen nach dem Ausschalten", S: [18, 19, 20, 21, 22, 23, 24], unit: "°C", grenze: "die Küchentemperatur", above: true },
  { id: "becken", what: "Wassertemperatur eines Planschbeckens in der Sonne", S: [24, 25, 26, 27, 28, 29, 30], unit: "°C", grenze: "die Lufttemperatur", above: false },
];

function schritteOrdnen(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, SCHRITT_CTX);
  const S = pick(rng, ctx.S);
  const diff = ctx.above ? `y − ${S}` : `${S} − y`;
  const back = ctx.above ? `f(x) = ${S} + a · bˣ` : `f(x) = ${S} − a · bˣ`;
  const core = [
    `Grenze festlegen: S = ${S} ${ctx.unit} (${ctx.grenze})`,
    `Differenzen ${diff} zu allen Messwerten berechnen`,
    "Exponentielle Regression der Differenzen: d(x) = a · bˣ",
    `Zurückrechnen: ${back}`,
  ];
  const full = [
    "Messwerte als Punkte darstellen",
    "An der Punktwolke erkennen: Die Werte nähern sich einer Grenze",
    ...core.slice(0, 3),
    `Zurückrechnen: ${back} und mit den Messwerten vergleichen`,
  ];
  const items = level === 1 ? core : full;
  const { shown, answer } = retry(() => { const shown = shuffle(rng, items); const answer = items.map((it) => shown.indexOf(it)); return answer.every((v, i) => v === i) ? null : { shown, answer }; });
  const why: Record<string, WorkedLine> = {
    "Messwerte als Punkte darstellen": wl("Punkte zeichnen", "Zuerst stellst du die Messwerte als Punkte dar. Erst die Punktwolke zeigt, wie sich die Werte verhalten."),
    "An der Punktwolke erkennen: Die Werte nähern sich einer Grenze": wl("Verlauf erkennen", "Die Punkte werden immer flacher und kommen einer waagerechten Linie nahe. Das ist begrenztes Wachstum. Deshalb passt eine einfache exponentielle Regression der Messwerte nicht."),
    [core[0]]: wl("Grenze festlegen", `Die Grenze S = ${S} ${ctx.unit} ergibt sich aus dem Sachzusammenhang (${ctx.grenze}). Ohne sie kann man keine Abstände zur Grenze bilden.`),
    [core[1]]: wl("Differenzen berechnen", `Ziehe jeden Messwert von der Grenze ab (${diff}). Die Abstände zur Grenze nehmen exponentiell ab, nur mit ihnen funktioniert die Regression.`),
    [core[2]]: wl("Regression der Differenzen", "Führe mit GeoGebra die exponentielle Regression durch, aber mit den Differenzen, nicht mit den Messwerten. Du erhältst d(x) = a · bˣ."),
    [core[3]]: wl("Zurückrechnen", `Aus den Abständen wird wieder die gesuchte Funktion: ${back}.`),
    [`Zurückrechnen: ${back} und mit den Messwerten vergleichen`]: wl("Zurückrechnen und prüfen", `Aus den Abständen wird wieder die gesuchte Funktion: ${back}. Zeichne sie zu den Punkten und prüfe, ob sie passt.`),
  };
  const sortStep = step2("Bring die Schritte in die richtige Reihenfolge.", [{ t: "sort", items: shown, answer, direction: "vom ersten zum letzten Schritt" }],
    `Die Grenze ist ${S} ${ctx.unit}: Welche Werte müssen exponentiell abnehmen, damit die Regression passt?`, items.map((it, i) => `${i + 1}. ${it}`).join(" · "),
    items.map((it, i) => ({ ...why[it], title: `${i + 1}. ${why[it].title}`, calc: [it] })), level === 1 ? `Fang mit der Grenze an: Ohne S kannst du keine Abstände bilden.` : `Fang mit den Messwerten als Punkten an; daraus erkennst du den Verlauf.`);
  const intro: Content[] = [text(`Gemessen wird die ${ctx.what}. Die Werte sollen durch begrenztes Wachstum beschrieben werden.`)];
  if (level < 3) return { context: ctx.id, intro, steps: [sortStep] };
  const extras = [
    "Lineare Regression der Messwerte durchführen",
    "Den größten Messwert als Grenze nehmen",
    "Die Messwerte addieren und durch die Anzahl teilen",
    `Die Differenzen ${diff} addieren`,
  ];
  const extraWhy: Record<string, string> = {
    "Lineare Regression der Messwerte durchführen": "Eine Gerade passt nicht: Die Messwerte steigen erst und werden dann flacher – erst die Differenzen zur Grenze nehmen exponentiell ab.",
    "Den größten Messwert als Grenze nehmen": "Die Werte nähern sich der Grenze nur – der größte Messwert ist noch nicht die Grenze.",
    "Die Messwerte addieren und durch die Anzahl teilen": "Der Mittelwert ist keine Regression und beschreibt den Verlauf nicht.",
    [`Die Differenzen ${diff} addieren`]: "Die Summe der Differenzen sagt nichts über den Faktor – die Regression braucht die einzelnen Differenzen.",
  };
  const extra = pick(rng, extras);
  const all = shuffle(rng, [...full, extra]);
  const belongs: Record<string, string> = {
    "Messwerte als Punkte darstellen": "Gehört dazu: Erst die Punktwolke zeigt, ob sich die Werte einer Grenze nähern.",
    "An der Punktwolke erkennen: Die Werte nähern sich einer Grenze": "Gehört dazu: Ohne diese Beobachtung ist nicht klar, dass begrenztes Wachstum vorliegt.",
    [`Grenze festlegen: S = ${S} ${ctx.unit} (${ctx.grenze})`]: "Gehört dazu: Die Differenzen werden immer zur Grenze gebildet.",
    [`Differenzen ${diff} zu allen Messwerten berechnen`]: "Gehört dazu: Nur die Differenzen zur Grenze nehmen exponentiell ab.",
    "Exponentielle Regression der Differenzen: d(x) = a · bˣ": "Gehört dazu: Die Regression wird mit den Differenzen gerechnet, nicht mit den Messwerten.",
    [`Zurückrechnen: ${back} und mit den Messwerten vergleichen`]: "Gehört dazu: Aus d(x) entsteht erst die gesuchte Funktion.",
  };
  return {
    context: ctx.id,
    intro,
    steps: [
      step("Ein Kärtchen gehört nicht zu diesem Vorgehen. Welches?", [{ t: "choice", options: all, answer: [all.indexOf(extra)], mistakes: all.flatMap((it, i) => (it === extra ? [] : [{ option: i, message: belongs[it] ?? "Dieser Schritt gehört zum Vorgehen." }])) }],
        `Der Weg geht über die Grenze ${S} ${ctx.unit}, die Differenzen ${diff} und die exponentielle Regression der Differenzen. Welches Kärtchen gehört nicht in diesen Weg?`, extraWhy[extra], [
          wl("Das Vorgehen", "Zum Vorgehen gehört: Punkte zeichnen, den Verlauf erkennen, die Grenze festlegen, die Differenzen zur Grenze berechnen, die exponentielle Regression der Differenzen durchführen und zurückrechnen."),
          wl("Das passt nicht", `Der Schritt „${extra}“ gehört nicht dazu. ${extraWhy[extra]}`),
        ]),
      sortStep,
    ],
  };
}

// expreg-anpassen ------------------------------------------------------------

const ANPASS_LIMIT: RegCtx[] = [
  { id: "sonnenblume", s: "Höhe einer jungen Sonnenblume", x: "Wochen", y: "Höhe in dm", kind: "limit", d: 1 },
  { id: "akku", s: "Ladestand eines Akkus", x: "Zeit in 10 min", y: "Ladung in 10 %", kind: "limit", d: 1 },
  { id: "vokabeln", s: "Gelernte Vokabeln", x: "Tage", y: "Vokabeln in 10", kind: "limit", d: 1 },
  { id: "saft", s: "Temperatur eines Safts aus dem Kühlschrank", x: "Minuten", y: "Temperatur in 2 °C", kind: "limit", d: 1 },
];

function anpassen(level: Level, rng: Rng): Draft {
  const ctx = level === 3 ? pick(rng, ANPASS_LIMIT) : pick(rng, REG_CTX.filter((c) => (level === 1 ? c.kind === "grow" && c.d === 1 : c.kind === "decay" && c.id !== "licht" && c.id !== "kaffee")));
  const onGrid = (v: number) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
  const xs = [0, 1, 2, 3, 4, 5, 6];
  const { a, b, c, bAt, ys, win, fit } = retry(() => {
    const { a, b, c, bAt } = retry(() => {
      if (level === 1) { const a = randInt(rng, 2, 16) / 2; const b = pick(rng, [1.15, 1.2, 1.25, 1.3, 1.35, 1.4, 1.45, 1.5, 1.6, 1.75, 1.8, 2]); const bAt = pick(rng, [1, 2, 3, 4]); const v = a * b ** bAt; return okDec(v, 3) && a * b ** 6 <= 34 && a * b ** 6 >= 6 ? { a, b, c: 0, bAt } : null; }
      if (level === 2) { const a = pick(rng, [6, 8, 10, 12, 16, 20]); const b = ctx.id === "auto" ? pick(rng, [0.75, 0.8]) : pick(rng, [0.5, 0.6, 0.75, 0.8]); const bAt = pick(rng, [1, 2, 3]); const v = a * b ** bAt; return okDec(v, 3) && v >= 1 ? { a, b, c: 0, bAt } : null; }
      const S = ctx.id === "akku" ? 10 : pick(rng, [8, 10, 12]); const d = S - pick(rng, [1, 2, 3]); const q = pick(rng, [0.5, 0.75, 0.8]); const bAt = pick(rng, [1, 2, 3]); const v = S - d * q ** bAt; return onGrid(v) ? { a: -d, b: q, c: S, bAt } : null;
    });
    const rel = level === 1 ? 0.03 : 0.07;
    const ys = xs.map((x) => (level === 3 ? rd(c + a * b ** x + (2 * rng() - 1) * 0.3, 1) : noisy(rng, a * b ** x, rel, 1)));
    const yMax = Math.ceil(Math.max(...ys, c) + 1);
    const win = { xMin: 0, xMax: 6, yMin: -1, yMax };
    // Musterkurve = die Rasterkurve (Anfasser auf dem 0,5-Raster) mit der kleinsten mittleren Abweichung zu den Messpunkten.
    // Toleranz (die App vergleicht im Fenster = Datenbereich mit der Musterkurve): gute Kurven
    // sollen passen (rms ≤ best + 5 % der Spanne), deutlich schlechtere (rms > best + 15 %) nie; höchstens 10 % der Spanne.
    const fit = (() => {
      const grid = (lo: number, hi: number) => { const out: number[] = []; for (let v = Math.ceil(lo * 2) / 2; v <= hi + 1e-9; v += 0.5) out.push(v); return out; };
      const levels = [c]; // Asymptote fest: Stufe 3 bei der Grenze S, sonst y = 0
      const cands: { p: { a: number; b: number; c: number }; rms: number }[] = [];
      for (const lv of levels) for (const yA2 of grid(-1, yMax)) for (const yB2 of grid(-1, yMax)) {
        if (yA2 === lv) continue;
        const ratio = (yB2 - lv) / (yA2 - lv);
        if (!(ratio > 0) || ratio === 1) continue;
        const pp = { a: yA2 - lv, b: ratio ** (1 / bAt), c: lv };
        const rms = Math.sqrt(xs.reduce((sum, x, i) => sum + (pp.a * pp.b ** x + pp.c - ys[i]) ** 2, 0) / xs.length);
        cands.push({ p: pp, rms });
      }
      const bestC = cands.reduce((m, k) => (k.rms < m.rms ? k : m));
      const g0 = (x: number) => bestC.p.a * bestC.p.b ** x + bestC.p.c;
      const span = yMax + 1;
      const probes = Array.from({ length: 41 }, (_, i) => (6 * i) / 40).filter((x) => { const y = g0(x); return y >= -1 - span && y <= yMax + span; });
      const dev = (pp: { a: number; b: number; c: number }) => Math.max(...probes.map((x) => Math.abs(pp.a * pp.b ** x + pp.c - g0(x))));
      const range = Math.max(...ys) - Math.min(...ys);
      const goodDev = Math.max(0.05, ...cands.filter((k) => k.rms <= bestC.rms + 0.05 * range).map((k) => dev(k.p)));
      const badDev = Math.min(...cands.filter((k) => k.rms > bestC.rms + 0.15 * range).map((k) => dev(k.p)));
      const tol = Math.max(0.05, Math.min(goodDev, 0.1 * range, badDev - 0.02));
      return { p: bestC.p, tol: rd(tol, 3), rms: bestC.rms, range, dev };
    })();
    // Stufe 1 (wenig Streuung): Die beste Rasterkurve muss gut passen, und die Kurve mit den Anfassern auf den
    // Messpunkten (x = 0 und x = bAt, gerastet) muss angenommen werden.
    if (level === 1) {
      if (fit.rms > 0.05 * fit.range || Math.abs(fit.p.a + fit.p.c - ys[0]) >= 1) return null;
      const A = Math.round(ys[0] * 2) / 2, B = Math.round(ys[bAt] * 2) / 2;
      if (A === 0 || !(B / A > 0) || B === A) return null;
      const bM = (B / A) ** (1 / bAt);
      const rmsM = Math.sqrt(xs.reduce((sum, x, i) => sum + (A * bM ** x - ys[i]) ** 2, 0) / xs.length);
      if (rmsM > fit.rms + 0.05 * fit.range) return null;
    }
    return { a, b, c, bAt, ys, yMax, win, fit };
  });
  const tol = fit.tol;
  // Prüfung gegen die Messpunkte (fitTo): richtig ist jede Rasterlage, deren mittlere Abweichung zu den Punkten höchstens
  // 5 % der Datenspanne größer ist als die der besten Rasterlage (mit fester Asymptote wie in der Aufgabe). Die App sucht
  // die beste Lage auch mit verschobener Asymptote – dieser Vorsprung wird in maxWorse ausgeglichen. Die kleine Toleranz zur
  // Musterkurve bleibt als Rückfall.
  const gap: CurveGap = { gap: "curve", kind: "exp", answer: { a: fit.p.a, b: fit.p.b, c: fit.p.c }, tolerance: Math.min(tol, 0.05), snapY: 0.5, fitTo: { points: dotsOf(xs, ys) }, ...(bAt !== 1 ? { bAt } : {}) };
  setCurveWindow(gap, [win.xMin, win.xMax, win.yMin, win.yMax]);
  gap.fitTo!.maxWorse = rd(Math.max(0, fit.rms - bestFitError(gap)) + 0.05 * fit.range, 4);
  const yA = r6(a + c), yB = r6(a * b ** bAt + c);
  const step1 = step2(level === 3 ? "Leg zuerst die Asymptote auf die Grenze. Pass dann die Kurve mit A und B an die Punkte an." : `Pass die Kurve an die Punkte an: A liegt auf der y-Achse, B bei x = ${bAt}.`, [
    coord(win, { dots: dotsOf(xs, ys), draw: [gap], xLabel: ctx.x, yLabel: ctx.y }),
  ], level === 3 ? `Vergleiche die letzten Messwerte ${fmt(ys[5])} und ${fmt(ys[6])}: Wie weit ist es bis zur Grenze?` : `Schieb A bei x = 0 oder B bei x = ${bAt}: Wird die Zahl der Punkte über und unter der Kurve ausgeglichener?`,
  `Am besten passt die Kurve durch A(0 | ${fmt(r6(fit.p.a + fit.p.c))}) und B(${bAt} | ${fmt(r6(fit.p.a * fit.p.b ** bAt + fit.p.c))})${level === 3 ? ` mit der Asymptote y = ${fit.p.c}` : ""}.`, [
    wl("Verlauf ansehen", level === 3 ? "Die Punkte steigen erst schnell und werden dann flacher. Sie nähern sich einer waagerechten Linie, der Grenze." : "Die Punkte liegen auf einer gekrümmten Kurve. Die Kurve soll diesem Verlauf folgen."),
    ...(level === 3 ? [wl("Asymptote", `Schiebe die Asymptote auf die Höhe, der sich die Punkte nähern.`, undefined, [`Asymptote: y = ${fmt(fit.p.c)}`])] : []),
    wl("Punkt A", "A liegt auf der y-Achse (x = 0). Setze A ungefähr auf den ersten Messpunkt.", undefined, [`A(0 | ${fmt(r6(fit.p.a + fit.p.c))})`]),
    wl("Punkt B", `B liegt bei x = ${bAt}. Setze B ungefähr auf den Messpunkt an dieser Stelle.`, undefined, [`B(${bAt} | ${fmt(r6(fit.p.a * fit.p.b ** bAt + fit.p.c))})`]),
    wl("Kontrolle", "Schau, ob etwa gleich viele Punkte über und unter der Kurve liegen und die Kurve dem Verlauf der Punkte folgt. Sonst verschiebe A oder B ein wenig."),
  ], level === 3 ? `Schieb die Asymptote auf die Höhe, der sich die letzten Messwerte nähern, und lies die Grenze dort ab.` : `Lies den ersten Messwert bei x = 0 ab und setz A auf diese Höhe. Prüfe dann die Punkte über und unter der Kurve.`);
  const intro: Content[] = [text(`Messwerte: ${ctx.s}.`)];
  if (level < 3) {
    return {
      context: ctx.id,
      intro,
      steps: [step1, step2(`Eine gut passende Kurve f(x) = a · bˣ (ähnlich wie deine) geht durch P(0 | ${fmt(yA)}) und Q(${bAt} | ${fmt(yB)}). Bestimme a und b.`, [
        { t: "math", tex: "f(x) = \\slot{0} \\cdot \\slot{1}^{x}", slots: [num(a, { mistakes: [mk(yB, "a ist der Wert bei x = 0.", "Der Startwert steht bei P.", "start.q")] }), num(b, { mistakes: [mk(r6(yB / yA), `Zwischen P und Q liegen ${bAt} Schritte – zieh die ${bAt}. Wurzel.`, "Der Quotient ist b hoch Anzahl der Schritte.", "faktor.b-hoch")] })] },
      ], `Zwischen P und Q ${bAt === 1 ? "liegt ein Schritt" : `liegen ${bAt} Schritte`}. Mit welchem Faktor kommst du von P zu Q?`, `a = ${fmt(a)}; b^${bAt} = ${fmt(r6(yB / yA))} → b = ${fmt(b)}`, [
        wl("a", `f(0) = a = ${fmt(a)}`), wl("b", `b^${bAt} = ${fmt(yB)} : ${fmt(yA)} = ${fmt(r6(yB / yA))}, b = ${fmt(b)}`),
      ], bAt === 1 ? undefined : `Zwischen P und Q liegen ${bAt} Schritte, also ist ${fmt(yB)} : a = b${bAt === 2 ? "²" : bAt === 3 ? "³" : "⁴"}. Zieh daraus ${bAt === 2 ? "die Wurzel" : bAt === 3 ? "die dritte Wurzel" : "die vierte Wurzel"}.`)],
    };
  }
  const d = -a;
  return {
    context: ctx.id,
    intro,
    steps: [step1, step2(`Mit der Grenze S = ${c} geht eine gut passende Kurve (ähnlich wie deine) durch P(0 | ${fmt(yA)}) und Q(${bAt} | ${fmt(yB)}). Gib die Gleichung an.`, [
      { t: "math", tex: "f(x) = \\slot{0} - \\slot{1} \\cdot \\slot{2}^{x}", slots: [num(c), num(d, { mistakes: [mk(yA, "In der Mitte steht der Abstand S − f(0).", "S − f(0), nicht f(0).", "begrenzt.anfangswert")] }), num(b, { mistakes: [mk(r6(yB / yA), "Der Faktor gilt für die Abstände zur Grenze.", "b^n = (S − f(n)) : (S − f(0)).", "faktor.ohne-grenze")] })] },
    ], `Rechne zuerst die Abstände ${c} − ${fmtPar(yA)} und ${c} − ${fmtPar(yB)} aus. Welcher Faktor führt in ${bAt === 1 ? "einem Schritt" : `${bAt} Schritten`} von einem zum anderen?`, `f(x) = ${c} − ${fmt(d)} · ${fmt(b)}ˣ`, [
      wl("Abstände", `${c} − ${fmt(yA)} = ${fmt(d)}; ${c} − ${fmt(yB)} = ${fmt(r6(c - yB))}`),
      wl("Faktor", `b^${bAt} = ${fmt(r6(c - yB))} : ${fmt(d)} = ${fmt(r6((c - yB) / d))} → b = ${fmt(b)}`),
    ], bAt === 1 ? undefined : `Teile die Abstände: (${c} − ${fmt(yB)}) : (${c} − ${fmt(yA)}) = ${fmt(r6((c - yB) / d))}. Zieh daraus ${bAt === 2 ? "die Wurzel" : bAt === 3 ? "die dritte Wurzel" : "die vierte Wurzel"}, denn zwischen P und Q liegen ${bAt} Schritte.`)],
  };
}

// expreg-ergebnis-exponentiell ----------------------------------------------

function ergebnisExp(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, REG_CTX.filter((c) => (level === 2 ? c.kind === "decay" : level === 3 ? c.years : c.kind === "grow")));
  const n = level === 1 ? 5 : 6;
  const xs = Array.from({ length: n }, (_, i) => i);
  const a0 = ctx.a ? randInt(rng, ctx.a[0], ctx.a[1]) : ctx.kind === "decay" ? randInt(rng, 40, 120) : randInt(rng, 20, 80);
  const b0 = ctx.bs ? pick(rng, ctx.bs) : ctx.kind === "decay" ? pick(rng, [0.7, 0.75, 0.8, 0.85, 0.9]) : pick(rng, [1.1, 1.15, 1.2, 1.25, 1.3, 1.4]);
  if (level === 3) {
    const start = pick(rng, [2008, 2010, 2012, 2015, 2016]);
    const off = retry(() => { const o = [0, ...sample(rng, [1, 2, 3, 4, 5, 6, 7, 8], 4).sort((p, q) => p - q)]; return o; });
    const { ys, fit } = expData(rng, off, a0, b0, 0.03, ctx.d);
    const years = off.map((o) => start + o);
    const rate = (fit.b - 1) * 100;
    return {
      context: ctx.id,
      intro: [text(`Messwerte: ${ctx.s}.`), hTable(["Jahr", ...years.map(String)], [[ctx.y, ...ys]])],
      steps: [
        step2(`Rechne die Jahreszahlen in x = Jahre seit ${start} um.`, [hTable(["Jahr", ...years.map(String)], [["x", ...off.map((o, i) => (i === 0 ? "0" : [num(o, { mistakes: [mk(start + o, "Gesucht sind die Jahre seit Beobachtungsbeginn, nicht die Jahreszahl.", `x = Jahr − ${start}.`, "zeit.jahreszahl")] })] as Inline[]))]])],
          `Zieh von jeder Jahreszahl ${start} ab.`, off.map((o, i) => `${years[i]} → ${o}`).join("; "), [
          wl("Warum umrechnen?", `Mit Jahreszahlen wie ${years[1]} wären die Zahlen für die Regression sehr groß und die Startstelle unklar. Darum zählst du die Jahre seit Beobachtungsbeginn ${start}: Das erste Jahr bekommt x = 0.`),
          wl("Rechnen", `Ziehe von jeder Jahreszahl ${start} ab.`, undefined, years.map((yr, i) => `${yr} − ${start} = ${off[i]}`)),
        ], `Die erste Jahreszahl ${years[0]} ist der Beobachtungsbeginn und bekommt x = 0. Bei ${years[1]} rechnest du ${years[1]} − ${start}.`),
        step("Bestimme eine Funktion f(x) = a · bˣ zu den umgerechneten Daten (a und b auf Hundertstel).", [dataTable({ x: "x", y: ctx.y }, off, ys, true), expFields(fit.a, fit.b)], `Wähle in GeoGebra die Regression „exponentiell“ und lies a und b ab. a ist der gefittete Wert bei x = 0, nicht der Messwert.`, `f(x) ≈ ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ`, ggbLines(ys, fit)),
        step2("Gib die jährliche Wachstumsrate in Prozent an (auf ganze Prozent).", [text("Wachstumsrate ≈ ", numR(rate, 0, { roundSlack: 1, unit: "%", mistakes: [mk(Math.round(fit.b * 100), "Das ist der Faktor in Prozent – die Rate ist der Teil über 100 %.", "p = (b − 1) · 100.", "rate.faktor")] }))],
          "Der Faktor b = 1 + p/100.", `p ≈ (${fixed(fit.b, 2)} − 1) · 100 ≈ ${Math.round(rate)} %`, [
          wl("Faktor und Rate", "Der Wachstumsfaktor b ist 1 plus die Rate: b = 1 + p : 100. Löse nach p auf.", undefined, [`b = 1 + p : 100`, `p = (b − 1) · 100`]),
          wl("Einsetzen", `Setze das genaue b aus GeoGebra ein (b ≈ ${fixed(fit.b, 3)}, auf Hundertstel gerundet ${fixed(fit.b, 2)}) und runde das Ergebnis auf ganze Prozent.`, undefined, [`p ≈ (${fixed(fit.b, 3)} − 1) · 100 = ${fixed(rate, 1)}`, `p ≈ ${Math.round(rate)} %`]),
          wl("Antwort", `Der Bestand wächst pro Jahr um etwa ${Math.round(rate)} %.`),
        ], `Zieh vom Faktor ${fixed(fit.b, 2)} die 1 ab. Der Rest ist der Anteil über 100 %.`),
      ],
    };
  }
  const { ys, fit } = expData(rng, xs, a0, b0, level === 1 ? 0.025 : 0.06, ctx.d);
  const intro: Content[] = [text(`Messwerte: ${ctx.s} (x: ${ctx.x}).`), dataTable({ x: "x", y: ctx.y }, xs, ys, true)];
  const regStep = step2("Bestimme eine Funktion f(x) = a · bˣ, die zu den Daten passt, und trage a und b ein (auf Hundertstel gerundet).", [expFields(fit.a, fit.b)], `Wähle in GeoGebra die Regression „exponentiell“ und lies a und b ab. a ist der gefittete Wert bei x = 0, nicht der Messwert.`, `f(x) ≈ ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ`, ggbLines(ys, fit), `Bilde ${fmt(ys[1])} : ${fmt(ys[0])}; bleibt dieser Quotient bei den nächsten Schritten fast gleich?`);
  if (level === 1) return { context: ctx.id, intro, steps: [regStep] };
  const T = pick(rng, [8, 10, 12]);
  const pred = fit.a * fit.b ** T, predR = rd(fit.a, 2) * rd(fit.b, 2) ** T;
  return {
    context: ctx.id,
    intro,
    steps: [regStep, step2(`Sag mit deinem Modell den Wert für x = ${T} voraus (auf Zehntel).`, [text(`f(${T}) ≈ `, num(rd(predR, 1), { tolerance: rd(Math.abs(pred - predR) + 0.2 + 0.02 * pred, 1), mistakes: [mk(rd(fit.a * fit.b * T, 1), "Exponentiell: b hoch x, nicht b mal x.", "f(x) = a · bˣ.", "potenz.mal")] }))],
      `Setz x = ${T} in deine Gleichung ein.`, `f(${T}) ≈ ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}^${T} ≈ ${fixed(predR, 1)}`, [
        wl("Einsetzen", `Setze x = ${T} in deine Gleichung f(x) = ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ ein.`, undefined, [`f(${T}) = ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}^${T}`]),
        wl("Ausrechnen", "Rechne erst die Potenz, dann mal a.", undefined, [`${fixed(fit.b, 2)}^${T} ≈ ${fixed(rd(fit.b, 2) ** T, 3)}`, `f(${T}) ≈ ${fixed(fit.a, 2)} · ${fixed(rd(fit.b, 2) ** T, 3)} ≈ ${fixed(predR, 1)}`]),
        wl("Antwort", `Das Modell sagt für x = ${T} etwa ${fixed(predR, 1)} voraus.`),
      ], `Setz x = ${T} ein: ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}^${T}. Rechne zuerst die Potenz.`)],
  };
}

// expreg-ergebnis-vergleichen ------------------------------------------------

function ergebnisVergleichen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const ctx = pick(rng, REG_CTX.filter((c) => c.kind === "limit" || c.kind === "cool"));
    const S = ctx.id === "tee" ? pick(rng, [20, 21, 22]) : pick(rng, [60, 80, 100]);
    const above = ctx.id === "tee";
    const d0 = above ? pick(rng, [60, 65, 70]) : S - pick(rng, [5, 10, 15]);
    const q = pick(rng, [0.7, 0.75, 0.8, 0.85]);
    const xs = [0, 1, 2, 3, 4, 5];
    const { ys: diffs, fit } = expData(rng, xs, d0, q, 0.03, 1);
    const ys = diffs.map((dd) => r6(above ? S + dd : S - dd));
    const T = pick(rng, [8, 10, 12]);
    const fT = above ? S + fit.a * fit.b ** T : S - fit.a * fit.b ** T;
    const fTR = above ? S + rd(fit.a, 2) * rd(fit.b, 2) ** T : S - rd(fit.a, 2) * rd(fit.b, 2) ** T;
    const dh = above ? `y − ${S}` : `${S} − y`;
    return {
      context: ctx.id,
      intro: [text(`Messwerte: ${ctx.s} (x: ${ctx.x}). Die Grenze ist S = ${S}.`), dataTable({ x: "x", y: ctx.y }, xs, ys, true)],
      steps: [
        step2(`Berechne die Differenzen d = ${dh} zur Grenze.`, [hTable(["x", ...xs], [[`d = ${dh}`, ...diffs.map((dd, i) => [num(dd, { mistakes: [mk(r6(-dd), "Die Differenzen sollen positiv sein.", `d = ${dh}.`, "differenz.vorzeichen"), mk(ys[i], "Das ist der Messwert selbst.", "Zieh die Grenze ab.", "differenz.wert")] })] as Inline[])]])],
          `Rechne für jeden Messwert ${dh}.`, diffs.map(fmt).join("; "), [
            wl("Warum Differenzen?", `Die Messwerte nähern sich der Grenze S = ${S}. Der Abstand zur Grenze nimmt dabei exponentiell ab, nur diese Abstände kannst du mit einer exponentiellen Regression beschreiben.`),
            wl("Rechnen", `Bilde für jeden Messwert den Abstand zur Grenze: ${above ? "Messwert minus Grenze" : "Grenze minus Messwert"}.`, undefined, ys.map((y, i) => `x = ${i}: ${above ? `${fmt(y)} − ${S}` : `${S} − ${fmt(y)}`} = ${fmt(diffs[i])}`)),
          ], `Fang beim ersten Messwert an: ${above ? `${fmt(ys[0])} − ${S}` : `${S} − ${fmt(ys[0])}`}. So gehst du alle Messwerte durch.`),
        step("Führe eine exponentielle Regression der Differenzen durch (auf Hundertstel).", [expFields(fit.a, fit.b, "d(x)")], `Wähle in GeoGebra die Regression „exponentiell“; a ist die Differenz bei x = 0. Bei a·e^(kx) rechne b = eᵏ.`, `d(x) ≈ ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ`, ggbLines(diffs, fit, "d(x)")),
        step2(`Rechne zurück und sag den Wert für x = ${T} voraus (auf Zehntel).`, [mathC(above ? `f(x) = ${S} + d(x)` : `f(x) = ${S} - d(x)`), text(`f(${T}) ≈ `, num(rd(fTR, 1), { tolerance: rd(Math.abs(fT - fTR) + 0.2, 1), mistakes: [mk(rd(fit.a * fit.b ** T, 1), "Das ist nur die Differenz – rechne zurück zur Temperatur bzw. Höhe.", above ? "f(x) = S + d(x)." : "f(x) = S − d(x).", "begrenzt.zurueck")] }))],
          `f(${T}) = ${S} ${above ? "+" : "−"} d(${T}).`, `d(${T}) ≈ ${fixed(fit.a * fit.b ** T, 1)}; f(${T}) ≈ ${fixed(fTR, 1)}`, [
          wl("Differenz vorhersagen", `Setze x = ${T} in d(x) = ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ ein. Das ist der Abstand zur Grenze.`, undefined, [`d(${T}) = ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}^${T} ≈ ${fixed(rd(fit.a, 2) * rd(fit.b, 2) ** T, 2)}`]),
          wl("Zurückrechnen", above ? `Die Werte liegen über der Grenze, also kommt der Abstand zur Grenze ${S} dazu.` : `Die Werte liegen unter der Grenze, also ziehst du den Abstand von der Grenze ${S} ab.`, undefined, [`f(${T}) = ${S} ${above ? "+" : "−"} d(${T}) ≈ ${S} ${above ? "+" : "−"} ${fixed(rd(fit.a, 2) * rd(fit.b, 2) ** T, 2)} ≈ ${fixed(fTR, 1)}`]),
          wl("Antwort", `Das Modell sagt für x = ${T} etwa ${fixed(fTR, 1)} voraus.`),
        ], `Setz x = ${T} in d(x) = ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ ein: ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}^${T}.`),
      ],
    };
  }
  const ctx = pick(rng, REG_CTX.filter((c) => c.kind === "grow"));
  const xs = level === 1 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];
  const a0 = level === 1 ? randInt(rng, 20, 60) : randInt(rng, 100, 400);
  const b0 = level === 1 ? pick(rng, [1.3, 1.4, 1.5, 1.6]) : pick(rng, [1.03, 1.04, 1.05, 1.06]);
  const { ys, fit } = expData(rng, xs, a0, b0, level === 1 ? 0.02 : 0.01, ctx.d);
  const lf = linFit(xs, ys);
  if (nearHalf(lf.m) || nearHalf(lf.b)) return ergebnisVergleichen(level, rng);
  const intro: Content[] = [text(`Messwerte: ${ctx.s} (x: ${ctx.x}).`), dataTable({ x: "x", y: ctx.y }, xs, ys, true)];
  const linStep = step("Bestimme eine lineare Regression f(x) = mx + b (auf Hundertstel).", [{ t: "math", tex: "f(x) = \\slot{0}\\,x + \\slot{1}", slots: [numR(lf.m, 2, { roundSlack: 1, paste: true, role: "m" }), numR(lf.b, 2, { roundSlack: 1, paste: true, role: "b" })] }], `Lies m und b aus der Regression ab. b ist der Modellwert bei x = 0, nicht der Messwert.`, `f(x) ≈ ${fixed(lf.m, 2)}x + ${fixed(lf.b, 2)}`.replace("+ −", "− "), ggbLines(ys, { a: lf.m, b: lf.b }, "f(x)", "lin"));
  const expStep = step("Bestimme eine exponentielle Regression g(x) = a · bˣ (auf Hundertstel).", [expFields(fit.a, fit.b, "g(x)")], `Wähle in GeoGebra die Regression „exponentiell“ und lies a und b ab. a ist der gefittete Wert bei x = 0, nicht der Messwert.`, `g(x) ≈ ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ`, ggbLines(ys, fit, "g(x)"));
  if (level === 1) {
    const correct = "Das exponentielle Modell, weil die Quotienten aufeinanderfolgender Werte fast gleich sind.";
    const wrong = ["Das lineare Modell, weil die Differenzen aufeinanderfolgender Werte nur wenig zunehmen und fast gleich bleiben.", "Das lineare Modell, weil seine Gleichung einfacher ist.", "Das exponentielle Modell, weil die Werte größer werden."];
    return {
      context: ctx.id, intro,
      steps: [linStep, expStep, step("Welches Modell passt besser? Wähle die Begründung.", [choice(rng, correct, wrong, {
        [wrong[0]]: "Rechne die Differenzen nach – sie werden immer größer.",
        [wrong[1]]: "Einfach ist kein Grund – entscheidend ist, wie gut das Modell die Daten beschreibt.",
        [wrong[2]]: "Größer werdende Werte gibt es auch beim linearen Modell.",
      })], `Vergleiche bei ${fmt(ys[0])}, ${fmt(ys[1])} und ${fmt(ys[2])} Differenzen und Quotienten.`, correct, [
        wl("Differenzen", ys.slice(1).map((y, i) => fmt(rd(y - ys[i], 1))).join("; ")),
        wl("Quotienten", ys.slice(1).map((y, i) => fixed(y / ys[i], 2)).join("; ")),
      ])],
    };
  }
  const T = pick(rng, [30, 40, 50]);
  const fT = lf.m * T + lf.b, gT = fit.a * fit.b ** T;
  const fTR = rd(lf.m, 2) * T + rd(lf.b, 2), gTR = rd(fit.a, 2) * rd(fit.b, 2) ** T;
  const correct = "Im Messbereich passen beide Modelle ähnlich gut; weit außerhalb unterscheiden sich die Vorhersagen stark.";
  const wrong = ["Weil beide im Messbereich ähnlich gut passen, liefern sie auch weit außerhalb gleiche Vorhersagen.", "Das lineare Modell ist immer genauer, weil es kleinere Werte liefert und dadurch vorsichtiger schätzt.", "Man kann keines der beiden Modelle benutzen, weil ihre Vorhersagen weit außerhalb so stark voneinander abweichen."];
  return {
    context: ctx.id, intro,
    steps: [linStep, expStep,
      step2(`Vergleiche die Vorhersagen für x = ${T} (auf Ganze).`, [text(`f(${T}) ≈ `, num(Math.round(fTR), { tolerance: Math.ceil(Math.abs(fT - fTR)) + 1 }), `     g(${T}) ≈ `, num(Math.round(gTR), { tolerance: Math.ceil(Math.abs(gT - gTR) + 0.02 * gT) + 1 }))],
        `Setz x = ${T} in beide Gleichungen ein.`, `f(${T}) ≈ ${fmt(Math.round(fTR))}, g(${T}) ≈ ${fmt(Math.round(gTR))}`, [
        wl("Lineares Modell", `Setze x = ${T} in f(x) = ${fixed(lf.m, 2)}x ${lf.b < 0 ? "−" : "+"} ${fixed(Math.abs(lf.b), 2)} ein.`, undefined, [`f(${T}) = ${fixed(lf.m, 2)} · ${T} ${lf.b < 0 ? "−" : "+"} ${fixed(Math.abs(lf.b), 2)} ≈ ${fmt(Math.round(fTR))}`]),
        wl("Exponentielles Modell", `Setze x = ${T} in g(x) = ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}ˣ ein: erst die Potenz, dann mal a.`, undefined, [`g(${T}) = ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}^${T} ≈ ${fmt(Math.round(gTR))}`]),
        wl("Vergleich", `Die beiden Vorhersagen für x = ${T} liegen weit auseinander (${fmt(Math.round(fTR))} und ${fmt(Math.round(gTR))}), obwohl beide Modelle im Messbereich ähnlich gut passen.`),
      ], `Setz x = ${T} ein: ${fixed(lf.m, 2)} · ${T} ${lf.b < 0 ? "−" : "+"} ${fixed(Math.abs(lf.b), 2)} und ${fixed(fit.a, 2)} · ${fixed(fit.b, 2)}^${T}.`),
      step("Was folgt daraus?", [choice(rng, correct, wrong, {
        [wrong[0]]: `Vergleiche deine Werte für x = ${T}.`,
        [wrong[1]]: "Kleiner heißt nicht genauer.",
        [wrong[2]]: "Im Messbereich sind beide brauchbar – nur weit außerhalb wird es unsicher.",
      })], `Vergleiche bei x = ${xs[xs.length - 1]} und weit außerhalb: Wo liegen die Vorhersagen nah beieinander?`, correct, (() => {
        const xl = xs[xs.length - 1];
        return [
          wl("Im Messbereich", `Bei x = ${xl}, dem letzten Messwert, sagen beide Modelle ähnliche Werte voraus. Dort passen beide gut zu den Daten.`, undefined, [`f(${xl}) ≈ ${fixed(rd(lf.m, 2) * xl + rd(lf.b, 2), 1)}`, `g(${xl}) ≈ ${fixed(rd(fit.a, 2) * rd(fit.b, 2) ** xl, 1)}`, `gemessen: ${fmt(ys[ys.length - 1])}`]),
          wl("Weit außerhalb", `Bei x = ${T} liegen die Vorhersagen weit auseinander. Das lineare Modell wächst um immer denselben Betrag, das exponentielle Modell um immer denselben Faktor.`, undefined, [`f(${T}) ≈ ${fmt(Math.round(fTR))}`, `g(${T}) ≈ ${fmt(Math.round(gTR))}`]),
          wl("Schluss", `${correct} Das heißt: Dem Modell darfst du im Messbereich trauen, weit außerhalb ist die Vorhersage unsicher.`),
        ];
      })()),
    ],
  };
}

// expreg-beurteilen ----------------------------------------------------------

function beurteilen(level: Level, rng: Rng): Draft {
  const xs = [0, 1, 2, 3, 4, 5, 6];
  let ys: number[], fnStr: string, eq: string, correct: string, wrong: string[], msgs: Record<string, string>;
  let ctxKind: "grow" | "limit" = "grow";
  let flag = false, outl = -1;
  if (level === 1) {
    const fits = coin(rng, 0.7);
    flag = fits;
    ys = fits ? xs.map((x) => noisy(rng, 10 * 1.45 ** x, 0.02)) : xs.map((x) => noisy(rng, 12 + 9 * x, 0.04));
    const lf = linFit(xs, ys);
    fnStr = `${r6(lf.m)}*x+(${r6(lf.b)})`; eq = `f(x) = ${texNum(rd(lf.m, 2))}x ${lf.b < 0 ? "-" : "+"} ${texNum(Math.abs(rd(lf.b, 2)))}`;
    const bad = "Die Punkte liegen auf einer gekrümmten Kurve – eine Gerade passt nicht; ein exponentielles Modell ist besser.";
    const good = "Die Punkte liegen fast auf einer Geraden – das lineare Modell beschreibt die Messwerte gut.";
    correct = fits ? bad : good;
    wrong = [fits ? good : bad, "Die Gerade passt immer gut, weil sie mit einer Regression berechnet wurde und die Abweichungen insgesamt klein hält.", "Das kann man erst beurteilen, wenn man deutlich mehr Messpunkte aufnimmt und die Modelle vergleicht."];
    msgs = { [wrong[0]]: fits ? "Schau auf die Enden: Liegen die Punkte dort über oder unter der Geraden?" : "Die Punkte weichen nur wenig und unregelmäßig von der Geraden ab.", [wrong[1]]: "Regression findet die beste Gerade – ob eine Gerade überhaupt passt, sagt sie nicht.", [wrong[2]]: "Schon diese Punkte zeigen, ob sie auf einer Geraden liegen oder nicht." };
  } else if (level === 2) {
    const limitData = coin(rng, 0.7);
    flag = limitData;
    if (limitData) ctxKind = "limit";
    const S = randInt(rng, 6, 24) * 5, q = pick(rng, [0.4, 0.5, 0.55, 0.6, 0.65, 0.7]), y0 = rd(S * pick(rng, [0.1, 0.15, 0.2, 0.25]), 0);
    const a0 = randInt(rng, 2, 12), b0 = pick(rng, [1.3, 1.4, 1.5, 1.6, 1.7]);
    ys = limitData ? xs.map((x) => noisy(rng, S - (S - y0) * q ** x, 0.02)) : xs.map((x) => noisy(rng, a0 * b0 ** x, 0.03));
    const ef = expFit(xs, ys);
    fnStr = `${r6(ef.a)}*${r6(ef.b)}^x`; eq = `f(x) = ${texNum(rd(ef.a, 2))} \\cdot ${texNum(rd(ef.b, 2))}^{x}`;
    const bad = "Die Werte nähern sich einer Grenze – ein exponentielles Modell wächst aber immer schneller; begrenztes Wachstum passt besser.";
    const good = "Die Punkte liegen gut auf der Kurve – das exponentielle Modell beschreibt den Verlauf passend.";
    correct = limitData ? bad : good;
    wrong = [limitData ? good : bad, "Das Modell passt, weil die Parameter a und b positiv sind und die Kurve immer steiler wird.", "Das Modell passt nicht, weil die Kurve nicht durch den Ursprung geht und deshalb die Messwerte im gesamten Bereich nicht beschreiben kann."];
    msgs = { [wrong[0]]: limitData ? "Schau auf die letzten Punkte: Werden sie immer steiler oder flacher?" : "Die Punkte werden immer steiler – genau wie die Kurve.", [wrong[1]]: "Positive Parameter sagen nichts darüber, ob der Verlauf passt.", [wrong[2]]: "Exponentialfunktionen gehen nie durch den Ursprung – das ist kein Argument." };
  } else {
    const typo = coin(rng);
    flag = typo;
    if (typo) {
      ys = xs.map((x) => noisy(rng, randInt(rng, 180, 220) * 1.3 ** x, 0.02));
      const i = randInt(rng, 2, 5);
      ys[i] = Math.floor(ys[i] / 10);
      outl = i;
    } else { ctxKind = "limit"; ys = xs.map((x) => noisy(rng, 45 - 35 * 0.6 ** x, 0.02)); }
    const ef = expFit(xs, ys);
    fnStr = `${r6(ef.a)}*${r6(ef.b)}^x`; eq = `f(x) = ${texNum(rd(ef.a, 2))} \\cdot ${texNum(rd(ef.b, 2))}^{x}`;
    const t1 = "Der Modelltyp passt, aber ein Messwert wurde vermutlich falsch übertragen (eine Ziffer fehlt); er verfälscht die Regression.";
    const t2 = "Der Modelltyp passt nicht: Die Punkte folgen insgesamt keinem exponentiellen Verlauf, sie werden zu schnell flacher.";
    correct = typo ? t1 : t2;
    wrong = [typo ? t2 : t1, "Die Regression passt gut, weil sie alle Messwerte gleichberechtigt berücksichtigt und die Abweichungen insgesamt bestmöglich ausgleicht.", "Statt über den Modelltyp nachzudenken, sollte man einfach eine lineare Regression durchführen."];
    msgs = { [wrong[0]]: typo ? "Alle Punkte bis auf einen folgen einem exponentiellen Verlauf." : "Hier weicht nicht nur ein einzelner Punkt ab.", [wrong[1]]: "Gerade weil alle Werte zählen, kann ein falscher Wert die Kurve verschieben.", [wrong[2]]: "Die Punkte sind auch nicht linear." };
  }
  const ctx = pick(rng, REG_CTX.filter((c) => c.kind === ctxKind && (level !== 3 || (ctxKind === "limit" ? c.id === "pflanze" : c.d === 0))));
  const { yMax, yStep } = niceAxis(Math.max(...ys));
  return {
    context: ctx.id,
    intro: [text(`Zu Messwerten (${ctx.s}) wurde dieses Modell bestimmt: ${$(eq)}`), dataTable({ x: "x", y: ctx.y }, xs, ys), coord({ xMin: 0, xMax: 7, yMin: 0, yMax, yStep }, { dots: dotsOf(xs, ys), graphs: [{ fn: fnStr, label: "f" }], xLabel: "x", yLabel: ctx.y })],
    steps: [step("Beurteile das Ergebnis der Regression.", [choice(rng, correct, wrong, msgs)], level === 3 ? `Vergleiche alle Messwerte mit dem Graphen. Liegt ein einzelner Punkt viel weiter von der Kurve entfernt als die anderen, oder weichen mehrere Punkte in dieselbe Richtung ab?` : `Vergleiche ${fmt(ys[0])} und ${fmt(ys[xs.length - 1])} mit dem Graphen: Liegen die Punkte beidseits oder nur auf einer Seite?`, correct, [
      wl("Punkte und Graph ansehen", "Vergleiche die Punkte mit dem Graphen des Modells: Liegen sie rundherum verteilt, oder weichen sie in eine Richtung ab, zum Beispiel am Anfang und am Ende auf der einen Seite und in der Mitte auf der anderen?"),
      wl("Differenzen und Quotienten", level === 1 ? "Bei einem linearen Verlauf sind die Differenzen aufeinanderfolgender Werte gleich, bei einem exponentiellen die Quotienten." : "Bei einem exponentiellen Verlauf sind die Quotienten aufeinanderfolgender Werte gleich. Nähern sich die Werte einer Grenze, werden die Differenzen immer kleiner und die Quotienten nähern sich 1.", undefined, dqLines(ys)),
      wl("Deuten", level === 1
        ? (flag ? "Die Quotienten sind fast gleich, die Differenzen werden immer größer. Der Verlauf ist exponentiell, die Gerade passt nicht zu den Punkten." : "Die Differenzen sind fast gleich. Der Verlauf ist linear, die Gerade passt gut zu den Punkten.")
        : level === 2
          ? (flag ? "Die Differenzen werden immer kleiner, die Quotienten nähern sich 1. Die Werte kommen einer Grenze näher. Eine Exponentialfunktion wächst aber immer schneller, sie passt nicht." : "Die Quotienten sind fast gleich. Der Verlauf ist exponentiell, das Modell passt gut zu den Punkten.")
          : (flag ? `Ein Messwert fällt aus der Reihe (x = ${outl}, y = ${fmt(ys[outl])}): Seine Quotienten zu den Nachbarn weichen stark ab. Die übrigen Werte folgen einem exponentiellen Verlauf. Vermutlich ist beim Übertragen eine Ziffer verloren gegangen.` : "Die Differenzen werden immer kleiner, die Werte nähern sich einer Grenze. Das passt nicht zu einem exponentiellen Verlauf, der Modelltyp ist falsch."), undefined, [correct]),
    ])],
  };
}

// ===========================================================================

export const k10ExpFktBlocks: BlockDef[] = texFixBlocks([
  blk("expfkt-eigenschaften", eigenschaften),
  blk("expfkt-basis-punkt", basisPunkt),
  blk("expfkt-graph-zuordnen", graphZuordnen),
  blk("expfkt-skizzieren", skizzieren),
  blk("expfkt-streckung", streckung),
  blk("expfkt-verschiebung", verschiebung),
  blk("expfkt-parameter-ablesen", parameterAblesen),
  blk("expfkt-zwei-punkte", zweiPunkte),
  blk("expfkt-parameter-wirkung", parameterWirkung),
  blk("wmodell-art-zuordnen", artZuordnen),
  blk("wmodell-begrenzt-erkennen", begrenztErkennen),
  blk("wmodell-begrenzt-gleichung", begrenztGleichung),
  blk("wmodell-begrenzt-graph", begrenztGraph),
  blk("wmodell-ueberlagerung-rekursiv", ueberRekursiv),
  blk("wmodell-ueberlagerung-parameter", ueberParameter),
  blk("wmodell-grenze-iterativ", grenzeIterativ),
  blk("wmodell-bewerten", bewerten),
  blk("logarithmus-definition", logDefinition),
  blk("logarithmus-kopf", logKopf),
  blk("logarithmus-taschenrechner", logTR),
  blk("logarithmus-ordnen", logOrdnen),
  blk("expgl-grafisch", expglGrafisch),
  blk("expgl-loesen", expglLoesen),
  blk("expgl-sachaufgaben", expglSach),
  blk("logarithmus-regeln", logRegeln),
  blk("expgl-fehler", expglFehler),
  blk("expreg-modell-waehlen", modellWaehlen),
  blk("expreg-schritte-ordnen", schritteOrdnen),
  blk("expreg-anpassen", anpassen),
  blk("expreg-ergebnis-exponentiell", ergebnisExp),
  blk("expreg-ergebnis-vergleichen", ergebnisVergleichen),
  blk("expreg-beurteilen", beurteilen),
]);
