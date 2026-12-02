// Jahrgang 12/13 · Kapitel 2.10 (eA): Differenzialgleichungen für Wachstumsvorgänge – 7 Blöcke
// dglw-typ-zuordnen, dglw-aus-funktion, dglw-loesung-anfangswert, dglw-probe, dglw-aufstellen-sach,
// dglw-aenderungsrate-saettigung, dglw-wachstumsgesetze-vergleichen. Siehe scratchpad q/DESIGN-KAP2.md (2.10).
// Gleichungen stehen als Formel/Kärtchen; Eingaben sind Lücken in Formeln (nie freie Gleichungen).

import type { BlockDef, Content, Rng, Step } from "../types";
import { m, mathToText } from "@schule/luecken/src/content/math";
import {
  N, T, Tc, blk, byLevel, choiceOf, cl, coin, dglTex, dglText, expInput, expTex, ep, fm, misSel, pick, pm, retry, sample, shuffle,
  step, text, tm, tx, wl, type Opt,
} from "./util-k12-k2c";

export const dglBlocks: BlockDef[] = [];

const plus = (v: number) => (v < 0 ? "-" : "+") + String(Math.abs(cl(v)));
const dsp = (t: string) => t.replace(/-/g, "−").replace(/\./g, ",");
const gcdN = (x: number, y: number): number => (y === 0 ? x : gcdN(y, x % y));
/** Bruch a/b gekürzt als Term-Feld-Text und als TeX */
const frIn = (a: number, b: number) => { const g = gcdN(a, b); return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`; };
const frTx = (a: number, b: number) => { const g = gcdN(a, b); return b / g === 1 ? tx(a / g) : `\\frac{${tx(a / g)}}{${tx(b / g)}}`; };
const W = (title: string, t: string, math?: string) => wl(title, t, math);
/** Schritt mit zweitem Tipp (hintRetry, nach dem ersten Fehler) */
const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });

// ===========================================================================
// 1. dglw-typ-zuordnen

type TKind = "expUp" | "expDown" | "lim" | "lin" | "log";
interface Item { kind: TKind; dgl: string; dglTexS: string; sol: string; art: string; hint: string; k: number; logS?: number; logA?: number; logE?: number }
const ARTS: Record<TKind, string> = { expUp: "exponentielle Zunahme", expDown: "exponentielle Abnahme", lim: "begrenztes Wachstum", lin: "lineares Wachstum", log: "logistisches Wachstum" };
const FEATURE: Record<TKind, string> = {
  expUp: "Rechts steht ein positives Vielfaches von f: Die Änderungsrate ist proportional zum Bestand.",
  expDown: "Rechts steht ein negatives Vielfaches von f: Je mehr da ist, desto stärker sinkt der Bestand.",
  lim: "Die Klammer mit dem Bestand bremst: Der Zuwachs wird kleiner, wenn sich f dem Zahlenwert in der Klammer nähert.",
  lin: "Rechts kommt f gar nicht vor: Die Änderungsrate ist konstant.",
  log: "Rechts stehen f und die Klammer mit f als Faktoren: Die Rate ist am Anfang klein, wird größer und dann wieder kleiner.",
};
const K_POOL = [0.05, 0.1, 0.2, 0.25, 0.3, 0.5];
const R_POOL: [number, number][] = [[0.01, 100], [0.02, 50], [0.004, 250], [0.05, 20], [0.1, 10], [0.02, 100], [0.01, 50], [0.5, 8]];

function makeItem(rng: Rng, kind: TKind, k: number, alt: boolean): Item {
  const c = pick(rng, [2, 3, 4, 5]);
  if (kind === "expUp") return { kind, k, dgl: dglText({ kind: "exp", k }), dglTexS: dglTex({ kind: "exp", k }), sol: `f(x)=${c}\\,${expTex(k)}`, art: ARTS[kind], hint: FEATURE[kind] };
  if (kind === "expDown") return { kind, k, dgl: dglText({ kind: "exp", k: -k }), dglTexS: dglTex({ kind: "exp", k: -k }), sol: `f(x)=${c}\\,${expTex(-k)}`, art: ARTS[kind], hint: FEATURE[kind] };
  if (kind === "lim") {
    const S = pick(rng, [5, 8, 10, 20, 40, 50, 100]);
    const up = coin(rng);
    const cc = pick(rng, [1, 2, 3, 4].filter((v) => v < S));
    const sol = up ? `f(x)=${tx(S)}-${tx(cc)}\\,${expTex(-k)}` : `f(x)=${tx(S)}+${tx(cc)}\\,${expTex(-k)}`;
    let dgl = dglText({ kind: "lim", k, S }), dTex = dglTex({ kind: "lim", k, S });
    if (alt) { const pq = cl(k * S); dgl = `f′(x) = ${fm(pq)} − ${fm(k)} · f(x)`; dTex = `f'(x)=${tx(pq)}-${tx(k)}\\cdot f(x)`; }
    return { kind, k, dgl, dglTexS: dTex, sol, art: ARTS[kind], hint: FEATURE[kind] };
  }
  if (kind === "lin") {
    const r = pick(rng, [2, 3, 4, 0.5, 1.5]);
    return { kind, k: r, dgl: `f′(x) = ${fm(r)}`, dglTexS: `f'(x)=${tx(r)}`, sol: `f(x)=${tx(r)}x+${tx(c)}`, art: ARTS[kind], hint: FEATURE[kind] };
  }
  const [r, S] = pick(rng, R_POOL);
  const a = pick(rng, [4, 9, 19, 24, 99]);
  return { kind, k: r * S, logS: S, logA: a, logE: cl(r * S), dgl: dglText({ kind: "log", k: r, S }), dglTexS: dglTex({ kind: "log", k: r, S }), sol: `f(x)=\\frac{${tx(S)}}{1+${tx(a)}\\,${expTex(-r * S)}}`, art: ARTS[kind], hint: FEATURE[kind] };
}

function zuordnen(rng: Rng, level: 1 | 2 | 3) {
  const kinds: TKind[] = level === 1 ? ["expUp", "expDown"] : level === 2 ? sample(rng, ["expUp", "expDown", "lim", "lin"] as TKind[], 3) : ["log", ...sample(rng, ["expUp", "expDown", "lim", "lin"] as TKind[], 3)];
  const ks = sample(rng, K_POOL, kinds.length);
  const items = shuffle(rng, kinds).map((kd, i) => makeItem(rng, kd, ks[i], level === 3 && kd === "lim" && coin(rng)));
  // Auswahl je Gleichung (schmale Zeilen, auch bei 375 px lesbar): gleiche Optionen für alle Gleichungen, Reihenfolge einmal gemischt
  const perItem = (opts: string[], ansOf: (i: number) => number, msg: (it: Item) => string, why: string, next: string, list: Item[] = items): Content[] =>
    list.flatMap((it, i) => [{ t: "math", tex: it.dglTexS } as Content, { t: "choice", options: opts, answer: [ansOf(i)], mistakes: opts.map((_, j) => (j === ansOf(i) ? null : { option: j, message: msg(it), why, next, row: 0, short: msg(it) })).filter((x): x is NonNullable<typeof x> => !!x) } as Content]);
  const artOrder = shuffle(rng, items.map((it) => it.art));
  const s1 = step("Welche Wachstumsart gehört zu jeder Gleichung?", perItem(artOrder, (i) => artOrder.indexOf(items[i].art), (it) => it.hint, "Die Art der Gleichung steckt in der Form der rechten Seite.", "Vergleiche die rechte Seite mit f, mit einer Klammer (S − f) oder mit einer Zahl."),
    level === 1 ? "Beide Gleichungen sind proportional zu f. Welches Vorzeichen vor f(x) gehört zur Zunahme?" : "Wie hängt f′(x) von f(x) ab: gar nicht, proportional, mit Klammer (S − f) oder mit f und Klammer?",
    items.map((it) => `${it.dgl}: ${it.art}`).join("; "),
    items.map((it) => W(it.art, it.hint, it.dglTexS)));
  const solItems = level === 3 ? items.filter((it) => it.kind !== "log") : items;
  const solOrder = shuffle(rng, solItems.map((it) => `$${it.sol}$`));
  const s2 = step(level === 3 ? "Welche Funktion löst jede dieser Gleichungen?" : "Welche Funktion löst jede Gleichung?", perItem(solOrder, (i) => solOrder.indexOf(`$${solItems[i].sol}$`), () => "Leite die Funktion ab und vergleiche mit der rechten Seite der Gleichung.", "Eine Lösung muss die Gleichung beim Einsetzen erfüllen.", "Berechne f′(x) für die Funktion und setze f(x) rechts ein.", solItems),
    "Welche Funktion hat die Form, die zur Gleichung passt (c·e^(kx), S − c·e^(−kx), S/(1 + a·e^(−kx)), Gerade)? Der Faktor im Exponenten gehört zur Rate.",
    solItems.map((it) => `${it.dgl} ↔ ${mathToText(it.sol)}`).join("; "),
    solItems.map((it) => W(it.art, "Die Gleichung gehört zu dieser Lösungsform.", `${it.dglTexS}\\quad\\text{wird gelöst von}\\quad ${it.sol}`)));
  const steps: Step[] = [s1, s2];
  const lg = items.find((it) => it.kind === "log");
  if (level === 3 && lg) {
    const S = lg.logS!, a = lg.logA!, e = lg.logE!;
    const right = `\\frac{${tx(S)}}{1+${tx(a)}\\,${expTex(-e)}}`;
    const tex = (s: string) => `$${s}$`;
    const opts: Opt[] = [
      { text: tex(right), },
      { text: tex(`\\frac{${tx(S)}}{1+${tx(a)}\\,${expTex(-e / S)}}`), message: "Im Exponenten steht das Produkt aus Faktor und Grenze, nicht die Rate allein.", why: "Der Wert im Exponenten ist der Faktor vor der Klammer mal die Grenze.", next: "Multipliziere den Faktor in der Gleichung mit dem Zahlenwert in der Klammer.", short: "Im Exponenten steht Faktor mal Grenze." },
      { text: tex(`\\frac{${tx(S)}}{1-${tx(a)}\\,${expTex(-e)}}`), message: "Im Nenner steht 1 + a·e^(…), nicht 1 − a·e^(…).", why: "Mit einem Minus im Nenner würde der Nenner für kleine x null werden.", next: "Prüfe das Vorzeichen im Nenner.", short: "Im Nenner steht ein Plus." },
      { text: tex(`\\frac{${tx(S)}}{1+${tx(a)}\\,${expTex(e)}}`), message: "Mit positivem Exponenten würde der Graph fallen, die Gleichung beschreibt aber Wachstum.", why: "e^(+kx) wächst für große x über alle Grenzen, der Nenner wird riesig und f fällt gegen null.", next: "Prüfe das Vorzeichen im Exponenten.", short: "Der Exponent muss negativ sein." },
    ];
    steps.push(step("Welche Funktion löst die logistische Gleichung?", [choiceOf(rng, tex(right), opts.slice(1), 0)], "Vergleiche Aufbau und Exponent mit der Gleichung: Der Exponent hängt von beiden Zahlen in der Gleichung ab.", "S/(1 + a·e^(−r·S·x))",
      [W("Aufbau", "Die logistische Gleichung hat Lösungen der Form S geteilt durch (1 + a·e^(−r·S·x)).", lg.dglTexS), W("Zahlen einsetzen", `S ist die Zahl in der Klammer, der Exponent ist Faktor mal S.`, right)]));
  }
  return { steps, context: kinds.join("-") };
}
dglBlocks.push(blk("dglw-typ-zuordnen", byLevel((_l, r) => zuordnen(r, 1), (_l, r) => zuordnen(r, 2), (_l, r) => zuordnen(r, 3))));

// ===========================================================================
// 2. dglw-aus-funktion

const VERL = ["f wächst über alle Grenzen", "f fällt und nähert sich 0", "f wächst und nähert sich einer Grenze", "f fällt und nähert sich einer Grenze"];
function verlauf(ans: number, S: number, f0: number): Step {
  const msg = [
    "Der Exponent ist positiv: f wird immer größer.", "Der Exponent ist negativ und es gibt keine Konstante: f nähert sich 0.",
    "Der Anfangswert liegt unter der Grenze: f wächst und nähert sich ihr.", "Der Anfangswert liegt über der Grenze: f fällt und nähert sich ihr.",
  ];
  return step("Wie verändert sich f mit wachsendem x?", [{ t: "choice", options: VERL, answer: [ans], mistakes: [0, 1, 2, 3].filter((i) => i !== ans).map((i) => ({ option: i, message: ans < 2 ? (i < 2 ? "Prüfe das Vorzeichen im Exponenten." : "In der Funktion steht keine Konstante, der sich f nähert.") : (i < 2 ? "Mit einer Grenze bleibt f beschränkt oder nähert sich der Grenze." : "Vergleiche f(0) mit der Grenze."), why: "Vorzeichen des Exponenten und Lage des Anfangswerts bestimmen den Verlauf.", next: "Berechne f(0) und vergleiche mit der Grenze bzw. prüfe das Vorzeichen im Exponenten.", row: 0, short: "Anfangswert und Exponent entscheiden." })) }],
    "Prüfe das Vorzeichen im Exponenten und vergleiche f(0) mit einer möglichen Grenze.", VERL[ans],
    [W("Verlauf", msg[ans], ans >= 2 ? `f(0)=${tx(f0)},\\quad S=${tx(S)}` : undefined)]);
}
function ausFunktion(rng: Rng, level: 1 | 2 | 3) {
  const k = pick(rng, [0.05, 0.1, 0.2, 0.25, 0.5]);
  const type: "exp" | "lim" = level === 1 ? "exp" : coin(rng) ? "exp" : "lim";
  const ARTO = ["exponentielle Zunahme", "exponentielle Abnahme", "begrenztes Wachstum", "lineares Wachstum"];
  if (type === "exp") {
    const c = pick(rng, [0.2, 0.5, 2, 3, 4, 5, 0.4]);
    const neg = coin(rng);
    const kk = neg ? -k : k;
    const typeIdx = neg ? 1 : 0;
    const s1 = step("Welche Wachstumsart beschreibt die Funktion?", [{ t: "math", tex: `f(x)=${tx(c)}\\,${expTex(kk)}` }, { t: "choice", options: ARTO, answer: [typeIdx], mistakes: [0, 1, 2, 3].filter((i) => i !== typeIdx).map((i) => misSel(i, i === 3 ? "Die Funktion enthält e^(…): Sie ist nicht linear." : i === 2 ? "In der Funktion steht keine Konstante, der sich f nähert." : "Achte auf das Vorzeichen im Exponenten.", "Das Vorzeichen des Exponenten sagt, ob der Bestand wächst oder abnimmt.", "Prüfe, ob der Exponent positiv oder negativ ist.", 0, "Das Vorzeichen im Exponenten entscheidet.")) }],
      "Hat die Funktion eine Konstante, der sie sich nähert, oder ist es ein reines Vielfaches von e^(kx)? Wie ist das Vorzeichen im Exponenten?", ARTO[typeIdx],
      [W("Form erkennen", "Die Funktion hat die Form c·e^(kx).", `f(x)=${tx(c)}\\,${expTex(kk)}`), W("Vorzeichen", kk > 0 ? "Der Exponent ist positiv: Zunahme." : "Der Exponent ist negativ: Abnahme.")]);
    const s2 = hr(step("Ergänze die Differenzialgleichung.", [m`f'(x)=${N(kk, [pm(c * kk, "Der Faktor vor e steht schon in f und f′ – er kürzt sich.", "Du hast die Rate mit c multipliziert.", "Leite ab und vergleiche das Ergebnis mit f(x): Was bleibt als Faktor?", 1), pm(c, "c ist der Anfangswert, nicht die Rate.", "Du hast den Faktor vor e genommen statt den im Exponenten.", "Die Rate steht im Exponenten bei x.", 1)])}\cdot f(x)`],
      "Leite f ab und vergleiche mit f.", `f′(x) = ${fm(kk)} · f(x)`,
      [W("Ableiten", "Kettenregel: Der Faktor im Exponenten kommt nach vorn.", `f'(x)=${tx(c)}\\cdot ${txp0(kk)}\\cdot ${expTex(kk)}`), W("Vergleichen", "Das Vielfache von e^(kx) ist wieder f(x): Der Faktor ist k.", `f'(x)=${tx(kk)}\\cdot f(x)`)]),
      Math.abs(c) === Math.abs(kk)
        ? "Der e-Teil bleibt beim Ableiten stehen. Beim Vergleich mit f(x) kürzt sich der Vorfaktor vor e, übrig bleibt der Faktor aus dem Exponenten."
        : `Der e-Teil bleibt beim Ableiten stehen. Beim Vergleich mit f(x) kürzt sich der Vorfaktor ${fm(c)}, übrig bleibt der Faktor aus dem Exponenten.`);
    return { steps: level === 3 ? [s1, s2, verlauf(neg ? 1 : 0, 0, c)] : [s1, s2], context: `exp${neg ? "-" : "+"}` };
  }
  // begrenzt
  const S = pick(rng, [5, 8, 10, 20, 50, 100]);
  const c = pick(rng, [1, 2, 3, 4, 6].filter((v) => v < S));
  const up = level === 3 ? coin(rng) : true;
  const cc1 = c === 1 ? "" : `${tx(c)}\\,`;
  const fx = up ? `${tx(S)}-${cc1}${expTex(-k)}` : `${tx(S)}+${cc1}${expTex(-k)}`;
  const typeIdx = 2;
  const s1 = step("Welche Wachstumsart beschreibt die Funktion?", [{ t: "math", tex: `f(x)=${fx}` }, { t: "choice", options: ARTO, answer: [typeIdx], mistakes: [0, 1, 3].map((i) => misSel(i, i === 3 ? "Die Funktion enthält e^(…): Sie ist nicht linear." : "Die Funktion nähert sich einer Konstanten, sie wächst nicht über alle Grenzen.", "Eine Konstante in der Funktion bedeutet eine Grenze.", "Suche den Summanden ohne e-Funktion: Das ist die Grenze.", 0, "Es gibt eine Grenze.")) }],
    "Gibt es einen Summanden ohne e-Funktion? Wohin strebt f für große x?", ARTO[typeIdx],
    [W("Form erkennen", "Konstante plus oder minus Vielfaches von e^(−kx): begrenztes Wachstum.", `f(x)=${fx}`), W("Grenze", `Für große x geht e^(−kx) gegen 0, also nähert sich f dem Wert ${fm(S)}.`)]);
  const ms = [pm(-k, "f nähert sich der Grenze: Der Faktor vor der Klammer ist positiv.", "Das Minus im Exponenten ist nicht das Vorzeichen der Rate.", "Bestimme zuerst f′ und vergleiche mit S − f(x).", 2)];
  const s2 = hr(step("Ergänze die Differenzialgleichung.", [m`f'(x)=${N(k, ms)}\cdot\left(${N(S, [pm(k, "Zuerst steht die Rate, dann die Grenze in der Klammer.", "Du hast die beiden Zahlen vertauscht.", "Der Faktor vor der Klammer ist die Rate im Exponenten.", 2)])}-f(x)\right)`],
    "Berechne f′(x) und S − f(x) und vergleiche die beiden Ergebnisse.", `f′(x) = ${fm(k)} · (${fm(S)} − f(x))`,
    [W("Ableiten", "Kettenregel, der Summand ohne e fällt weg.", `f'(x)=${up ? "" : "-"}${tx(c * k)}\\,${expTex(-k)}`), W("Restbestand", up ? "S − f(x) ist genau das Vielfache von e^(−kx) in f." : "S − f(x) ist das negative Vielfache von e^(−kx).", `${tx(S)}-f(x)=${up ? "" : "-"}${cc1}${expTex(-k)}`), W("Vergleichen", "f′ ist das k-Fache von S − f.", `f'(x)=${tx(k)}\\cdot\\left(${tx(S)}-f(x)\\right)`)]),
    "Beim Ableiten fällt der Summand ohne e weg. Im e-Teil kommt der Faktor aus dem Exponenten nach vorn; vergleiche ihn mit der Klammer.");
  const steps = [s1, s2];
  if (level === 3) steps.push(verlauf(up ? 2 : 3, S, up ? S - c : S + c));
  return { steps, context: `lim${up ? "+" : "-"}` };
}
dglBlocks.push(blk("dglw-aus-funktion", byLevel((_l, r) => ausFunktion(r, 1), (_l, r) => ausFunktion(r, 2), (_l, r) => ausFunktion(r, 3))));

// ===========================================================================
// 3. dglw-loesung-anfangswert

function anfangswert(rng: Rng, level: 1 | 2 | 3) {
  if (level <= 2) {
    const k = level === 1 ? pick(rng, [0.1, 0.2, 0.5, 2, 0.05, 0.25, 0.3, 0.4, 1.5, 3, 0.15]) : pick(rng, [-0.25, -0.1, -0.5, -0.2, -2, 0.3, -0.05, -0.4, -0.15, 0.15, -1.5, 0.6]);
    const c = level === 1 ? pick(rng, [1, 2, 3, 4, 5, 10, 6, 8, 12, 0.5]) : pick(rng, [20, 50, 100, 500, 1000, 250, 80, 40, 200, 300, 600, 150]);
    const s = step("Gib die Lösung an.", [{ t: "math", tex: `f'(x)=${tx(k)}\\cdot f(x),\\quad f(0)=${tx(c)}` },
      m`f(x)=${N(c, [pm(k, "c ist der Anfangswert f(0), nicht die Rate.", "Du hast die beiden Zahlen vertauscht.", "Der Faktor vor e^(…) ist f(0), die Zahl im Exponenten ist der Faktor aus der Gleichung.", 1)])}\cdot e^{${N(k, [pm(c, "Im Exponenten steht die Rate aus der Gleichung.", "Du hast f(0) in den Exponenten geschrieben.", "Die Rate steht in der Gleichung vor f(x).", 1)])}\,x}`],
      "Die Lösung hat die Form c·e^(kx). Was bedeutet c für x = 0?", `f(x) = ${fm(c)} · e^(${fm(k)}x)`,
      [W("Ansatz", "Alle Lösungen von f′ = k·f haben die Form c·e^(kx).", `f(x)=c\\cdot ${expTex(k)}`), W("Anfangswert", "x = 0 einsetzen: e^0 = 1, also ist c = f(0).", `f(0)=c\\cdot e^{0}=c=${tx(c)}`), W("Lösung", "", `f(x)=${tx(c)}\\,${expTex(k)}`)]);
    return { steps: [s], context: "exp" };
  }
  const v = pick(rng, ["A", "A", "B", "C"]);
  if (v === "A") {
    const k = pick(rng, [0.05, 0.1, 0.2, 0.25, 0.5, 0.3, 0.4]);
    const S = pick(rng, [5, 8, 10, 20, 40, 30, 50]);
    const f0 = retry(() => { const val = pick(rng, [0, 1, 2, 3, 12, 15, 25, 50, 60, 4]); return val !== S ? val : null; });
    const c = cl(f0 - S);
    const eqn: Content = { t: "math", tex: `f'(x)=${tx(k)}\\left(${tx(S)}-f(x)\\right),\\quad f(0)=${tx(f0)}` };
    const s1 = hr(step("Berechne f(0) − S.", [eqn, m`f(0)-S=${N(c, [pm(f0, "Von f(0) muss noch die Grenze abgezogen werden.", "Du hast nur f(0) eingetragen.", "Rechne f(0) minus den Wert in der Klammer.", 0), pm(-c, "f(0) minus S, nicht S minus f(0).", "Vorzeichenfehler.", "Die Reihenfolge ist f(0) − S.", 0)])}`],
      "Die Grenze steht in der Klammer der Gleichung.", fm(c), [W("Rechnen", "Anfangswert minus Grenze.", `f(0)-S=${tx(f0)}-${txp0(S)}=${tx(c)}`)]),
      `Setze f(0) = ${fm(f0)} und die Grenze ${fm(S)} aus der Klammer ein. Rechne dann ${fm(f0)} minus ${fm(S)}.`);
    const s2 = hr(step("Gib die Lösung an.", [eqn,
      m`f(x)=${N(S, [pm(f0, "Die Grenze steht in der Klammer der Gleichung, nicht der Anfangswert.", "Du hast f(0) als Grenze genommen.", "Die Grenze ist der Wert in der Klammer.", 0)])}+${N(c, [pm(f0, "Vor e^(−kx) steht f(0) − S, nicht f(0).", "Du hast den Anfangswert direkt eingesetzt.", "Verwende das Ergebnis aus Schritt 1.", 1)])}\cdot e^{-${N(k, [], {})}\,x}`],
      "Lösung der Form S + c·e^(−kx) mit c = f(0) − S.", `f(x) = ${fm(S)} ${c < 0 ? "−" : "+"} ${fm(Math.abs(c))}·e^(−${fm(k)}x)`,
      [W("Ansatz", "Die Gleichung hat die Form f′ = k(S − f); die Lösungen sind S + c·e^(−kx).", `f(x)=${tx(S)}+c\\,${expTex(-k)}`), W("Anfangswert", "x = 0 einsetzen.", `f(0)=${tx(S)}+c=${tx(f0)}\\Rightarrow c=${tx(c)}`), W("Lösung", "", `f(x)=${tx(S)}+${txp0(c)}\\,${expTex(-k)}`)]),
      `Nimm S = ${fm(S)} aus der Klammer der Gleichung. Für den Faktor vor e^(−kx) setzt du das Ergebnis aus Schritt 1 ein, nicht f(0).`);
    return { steps: [s1, s2], context: "lim" };
  }
  if (v === "B") {
    const q = pick(rng, [0.1, 0.2, 0.5, 2, 0.25]);
    const S = pick(rng, [3, 4, 5, 10, 8]);
    const p = cl(q * S);
    const s1 = hr(step("Forme die Gleichung um.", [{ t: "math", tex: `f'(x)=${tx(p)}-${tx(q)}\\cdot f(x),\\quad f(0)=0` }, m`f'(x)=${N(q, [pm(p, "Vor der Klammer steht der Faktor von f(x), nicht die Zahl allein.", "Du hast die Zahl ohne f genommen.", "Klammere den Faktor von f(x) aus.", 0)])}\cdot\left(${N(S, [pm(-S, "Die Grenze ist positiv.", "Vorzeichenfehler beim Ausklammern.", "Teile die Zahl durch den Faktor von f(x).", 0)])}-f(x)\right)`],
      "Klammere den Faktor von f(x) aus: p − q·f = q·(? − f).", `f′ = ${fm(q)}·(${fm(S)} − f)`, [W("Ausklammern", "p − q·f = q·(p/q − f).", `${tx(p)}-${tx(q)}f=${tx(q)}\\left(${tx(S)}-f\\right)`)]),
      `Teile ${fm(p)} durch den Faktor vor f. Das Ergebnis ist die Zahl in der Klammer.`);
    const s2 = hr(step("Gib die Lösung an.", [m`f(x)=${N(S, [pm(0, "Die Grenze ist nicht 0.", "Du hast f(0) als Grenze genommen.", "Die Grenze steht in der Klammer.", 0)])}+${N(-S, [pm(S, "Vor e steht f(0) − S, hier also negativ.", "Du hast das Vorzeichen vergessen.", "Setze x = 0 und löse nach c.", 0)])}\cdot e^{-${N(q)}\,x}`],
      "f(0) = S + c · 1.", `f(x) = ${fm(S)} − ${fm(S)}·e^(−${fm(q)}x)`, [W("Anfangswert", "x = 0 einsetzen.", `f(0)=${tx(S)}+c=0\\Rightarrow c=-${tx(S)}`), W("Lösung", "", `f(x)=${tx(S)}-${tx(S)}\\,${expTex(-q)}`)]),
      "Bei x = 0 ist e^0 = 1, also f(0) = S + c. Mit f(0) = 0 wird c negativ.");
    return { steps: [s1, s2], context: "lim-umformen" };
  }
  // C: Parameter k aus Gleichung
  const r = pick(rng, [-1, 1, 2, -2, 0.5, -0.5]);
  const c = pick(rng, [2, 3, 4, 5]);
  const s1 = hr(step("Leite f ab. Das k bleibt stehen.", [{ t: "math", tex: `f'(x)=${tx(r)}\\cdot f(x),\\qquad \\text{Ansatz: }f(x)=${c}\\,e^{kx}` },
    m`f'(x)=${T(`${c}ke^(kx)`, [tm(`${c}e^(kx)`, "Kettenregel: Die innere Ableitung k fehlt.", "Beim Ableiten von e^(kx) kommt k als Faktor nach vorn.", "Leite den Exponenten kx nach x ab.", 0), tm(`kx${c}e^(kx)`, "Hier wird nach x abgeleitet, k ist eine Konstante.", "Das x vor e kommt nicht aus der Ableitung.", "Die Ableitung von kx nach x ist k.", 0)], { vars: ["x", "k"] })}`],
    "Kettenregel: innere Ableitung von kx nach x.", `f′(x) = ${c}k·e^(kx)`, [W("Ableiten", "Kettenregel, k ist eine Zahl.", `f'(x)=${c}\\cdot k\\cdot e^{kx}`)]),
    `Der Vorfaktor ${c} bleibt beim Ableiten stehen. Der Exponent kx liefert beim Ableiten den Faktor k nach vorn.`);
  const s2 = hr(step("Bestimme k.", [m`${c}k\,e^{kx}=${tx(r)}\cdot ${c}\,e^{kx}\ \Rightarrow\ k=${N(r, [pm(-r, "Vergleiche die Faktoren vor c·e^(kx): k steht auf der linken Seite.", "Vorzeichenfehler.", "Teile beide Seiten durch c·e^(kx).", 0)])}`],
    "Teile beide Seiten durch c·e^(kx).", fm(r), [W("Vergleichen", "Beide Seiten haben den Faktor c·e^(kx); es bleibt k = r.", `k=${tx(r)}`)]),
    `Nach dem Kürzen von ${c} und e^(kx) bleiben nur die Faktoren davor übrig. Vergleiche sie links und rechts.`);
  return { steps: [s1, s2], context: "param" };
}
const txp0 = (v: number) => (v < 0 ? `(${tx(v)})` : tx(v));
dglBlocks.push(blk("dglw-loesung-anfangswert", byLevel((_l, r) => anfangswert(r, 1), (_l, r) => anfangswert(r, 2), (_l, r) => anfangswert(r, 3))));

// ===========================================================================
// 4. dglw-probe

function probe(rng: Rng, level: 1 | 2 | 3) {
  const holds = coin(rng);
  const OPTS = ["f ist eine Lösung der Gleichung", "f ist keine Lösung der Gleichung"];
  const ans = holds ? 0 : 1;
  const decide = (row: number, whyHolds: string) => step("Ist f eine Lösung der Gleichung?", [{ t: "choice", options: OPTS, answer: [ans], mistakes: [{ option: 1 - ans, message: holds ? "Beide Seiten sind gleich: Die Gleichung ist erfüllt." : "Die beiden Seiten unterscheiden sich: Die Gleichung ist nicht erfüllt.", why: "Eine Funktion ist Lösung, wenn linke und rechte Seite für alle x übereinstimmen.", next: "Vergleiche die beiden berechneten Terme.", row, short: "Vergleiche die beiden Seiten." }] }],
    "Vergleiche die beiden Terme aus den Schritten davor.", holds ? "Ja" : "Nein", [W("Vergleichen", whyHolds)]);
  if (level === 1) {
    const k = pick(rng, [2, 3, -1, -2, 0.5, 4, -3]), c = pick(rng, [2, 3, 5, 4]);
    const d = pick(rng, [1, 2, 3, -1, -2]);
    const f = holds ? ep([c], k) : null;
    const fTx = holds ? `${tx(c)}\\,${expTex(k)}` : `${tx(c)}\\,${expTex(k)}${d > 0 ? "+" : "-"}${tx(Math.abs(d))}`;
    void f;
    const fpIn = `${cl(c * k)}${expInput(k)}`;
    const rhsIn = holds ? fpIn : `${cl(c * k)}${expInput(k)}${plus(k * d)}`;
    const s1 = hr(step("Berechne f′(x).", [{ t: "math", tex: `f'(x)=${tx(k)}\\cdot f(x),\\qquad f(x)=${fTx}` }, m`f'(x)=${T(fpIn, [tm(`${c}${expInput(k)}`, "Kettenregel: Der Faktor im Exponenten kommt nach vorn.", "Du hast e^(kx) wie e^x abgeleitet.", "Leite den Exponenten nach x ab und multipliziere.", 0)])}`],
      `Der Faktor ${fm(c)} vor ${dsp(expInput(k))} bleibt stehen. Welche Zahl kommt beim Ableiten des Exponenten ${fm(k)}x dazu?`, dsp(fpIn), [W("Ableiten", "Kettenregel für e^(kx); die Konstante wird zu 0.", `f'(x)=${tx(c * k)}\\,${expTex(k)}`)]),
      `Der e-Teil ${dsp(expInput(k))} wird beim Ableiten zu ${fm(k)}·${dsp(expInput(k))}. ${holds ? "In f steht kein weiterer Summand ohne e." : "Der Summand ohne e fällt weg."}`);
    const s2 = hr(step(`Berechne die rechte Seite ${fm(k)}·f(x) der Gleichung.`, [m`${tx(k)}\cdot f(x)=${T(rhsIn, [tm(fpIn, "Die rechte Seite ist das k-Fache von f, inklusive aller Summanden von f.", "Du hast nur den e-Term mit k multipliziert.", "Multipliziere jeden Summanden von f mit k.", 0)])}`],
      "Setze f(x) ein und multipliziere jeden Summanden.", dsp(rhsIn), [W("Einsetzen", "Jeden Summanden von f mit k multiplizieren.", `${tx(k)}\\cdot f(x)=${tx(k)}\\left(${fTx}\\right)`)]),
      holds ? `Rechts wird jeder Teil von f mit ${fm(k)} multipliziert. Beginne beim Vorfaktor ${fm(c)}.` : `Rechts wird jeder Summand von f mit ${fm(k)} multipliziert. Der Summand ohne e wird dabei zu ${fm(cl(k * d))}.`);
    return { steps: [s1, s2, decide(1, holds ? "Beide Seiten sind gleich." : "Rechts steht zusätzlich ein Summand ohne e-Funktion, links nicht.")], context: "exp" + holds };
  }
  if (level === 2) {
    const q = pick(rng, [2, 0.5, 1, 4]), S = pick(rng, [2, 3, 5, 10]);
    const p = cl(q * S), c = pick(rng, [1, 2, 3, 4, -1, -2, 5]);
    const k2 = holds ? q : pick(rng, [q + 1, q * 2, q + 0.5].filter((v) => v !== q));
    const fTx = `${tx(S)}${c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : tx(Math.abs(c)) + "\\,"}${expTex(-k2)}`;
    const dIn = `${cl(-c * k2)}${expInput(-k2)}`;
    const rIn = holds ? dIn : `${cl(p - q * S)}${cl(-q * c) >= 0 ? "+" : ""}${cl(-q * c)}${expInput(-k2)}`;
    const rTrue = `${cl(-q * c)}${expInput(-k2)}`;
    const rhs = holds ? rTrue : `${cl(-q * c)}${expInput(-k2)}`;
    void rIn;
    const s1 = hr(step("Berechne f′(x).", [{ t: "math", tex: `f'(x)=${tx(p)}-${tx(q)}\\,f(x),\\qquad f(x)=${fTx}` }, m`f'(x)=${T(dIn, [tm(`${cl(c)}${expInput(-k2)}`, "Kettenregel: Der Faktor −k kommt nach vorn.", "Die innere Ableitung von −kx wurde vergessen.", "Leite den Exponenten −kx nach x ab.", 0)])}`],
      `Der e-Teil ${dsp(expInput(-k2))} wird mit der Kettenregel abgeleitet: Welche Zahl kommt vor das e? Der Summand ${fm(S)} fällt weg.`, dsp(dIn), [W("Ableiten", "Kettenregel; die Konstante fällt weg.", `f'(x)=${tx(-c * k2)}\\,${expTex(-k2)}`)]),
      `Der e-Teil ${dsp(expInput(-k2))} bekommt beim Ableiten den Faktor −${fm(k2)} nach vorn. Der Summand ${fm(S)} fällt weg.`);
    const s2 = hr(step("Berechne die rechte Seite der Gleichung.", [m`${tx(p)}-${tx(q)}\,f(x)=${T(rhs, [tm(`${cl(p)}${plus(-q * c)}${expInput(-k2)}`, "Die Konstante hebt sich weg: p − q·S = 0.", "Du hast p nicht mit q·S verrechnet.", "Setze f ein: q·S ergibt p.", 0)])}`],
      "Setze f(x) ein und fasse zusammen.", dsp(rhs), [W("Einsetzen", "f(x) in die rechte Seite einsetzen.", `${tx(p)}-${tx(q)}\\left(${fTx}\\right)`), W("Zusammenfassen", "p − q·S fällt weg.", `=${tx(-q * c)}\\,${expTex(-k2)}`)]),
      `Setze f ein: ${fm(p)} − ${fm(q)}·${fm(S)} hebt sich weg, weil ${fm(q)}·${fm(S)} gerade ${fm(p)} ergibt. Übrig bleibt nur der e-Teil.`);
    return { steps: [s1, s2, decide(1, holds ? "Beide Seiten stimmen für alle x überein." : "Die Exponenten unterscheiden sich: Die beiden Seiten sind verschieden.")], context: "lim" + holds };
  }
  // Stufe 3
  const kind = pick(rng, ["inv", "gauss"]);
  if (kind === "inv") {
    const a = pick(rng, [1, 2, 3, 4, 5]);
    const c = holds ? 1 : pick(rng, [2, 3, 4, 5]);
    const fTx = `\\frac{${c}}{x+${a}}`;
    const dIn = `-${c}/(x+${a})^2`;
    const rIn = `-${c * c}/(x+${a})^2`;
    const s1 = hr(step("Berechne f′(x).", [{ t: "math", tex: `f'(x)=-\\left(f(x)\\right)^{2},\\qquad f(x)=${fTx}` }, m`f'(x)=${T(dIn, [tm(`${c}/(x+${a})^2`, "Das Vorzeichen: Die Ableitung von 1/(x + a) ist negativ.", "Beim Ableiten von (x + a)^(−1) kommt der Faktor −1.", "Schreibe f als c·(x + a)^(−1).", 0)])}`],
      "Schreibe f als c·(x + a)^(−1) und leite mit Potenz- und Kettenregel ab.", dsp(dIn), [W("Umschreiben", "Als Potenz schreiben.", `f(x)=${c}\\,(x+${a})^{-1}`), W("Ableiten", "Potenzregel mit innerer Ableitung 1.", `f'(x)=-${c}\\,(x+${a})^{-2}`)]),
      `Schreibe ${c}/(x+${a}) als ${c}·(x+${a})^(−1). Beim Ableiten wird der Exponent zu −2 und der Faktor −1 kommt nach vorn.`);
    const s2 = hr(step("Berechne die rechte Seite der Gleichung.", [m`-\left(f(x)\right)^{2}=${T(rIn, [tm(`-${c}/(x+${a})^2`, "Quadriere f ganz: Der Zähler wird mit quadriert.", "Du hast nur den Nenner quadriert.", "(c/(x + a))² = c²/(x + a)².", 0)])}`],
      "Quadriere den ganzen Bruch.", dsp(rIn), [W("Quadrieren", "Zähler und Nenner werden quadriert.", `-\\left(\\frac{${c}}{x+${a}}\\right)^{2}=-\\frac{${c * c}}{(x+${a})^{2}}`)]),
      `Quadriere zuerst den Zähler: ${c}² = ${c * c}. Setze dann den quadrierten Nenner (x+${a})² ein.`);
    return { steps: [s1, s2, decide(1, holds ? "Beide Seiten sind gleich." : "Im Zähler steht links " + c + ", rechts " + c * c + ".")], context: "inv" + holds };
  }
  const r = pick(rng, [1, 2, 3, 4]), c = pick(rng, [2, 3, 4, 5, 6]);
  const h = cl(r / 2);
  const variant = holds ? "true" : pick(rng, ["sq", "lin"]);
  const hs = h === 1 ? "" : String(h);
  const inner = variant === "true" ? `${hs}x^2` : variant === "sq" ? `${r === 1 ? "" : r}x^2` : `${hs}x`;
  const innerTx = variant === "true" ? `${h === 1 ? "" : tx(h)}x^{2}` : variant === "sq" ? `${r === 1 ? "" : tx(r)}x^{2}` : `${h === 1 ? "" : tx(h)}x`;
  const dIn = variant === "true" ? `${c * r}xe^(${inner})` : variant === "sq" ? `${2 * c * r}xe^(${inner})` : `${cl((c * r) / 2)}e^(${inner})`;
  const rIn = `${c * r}xe^(${inner})`;
  const rx = r === 1 ? "x" : `${r}x`;
  const innerPlain = variant === "true" ? `${h === 1 ? "" : fm(h)}x²` : variant === "sq" ? `${r === 1 ? "" : r}x²` : `${h === 1 ? "" : fm(h)}x`;
  const derivPlain = variant === "lin" ? fm(h) : `${variant === "sq" ? 2 * r : r}x`;
  const s1 = hr(step("Berechne f′(x).", [{ t: "math", tex: `f'(x)=${r === 1 ? "" : r}x\\cdot f(x),\\qquad f(x)=${c}\\,e^{${innerTx}}` }, m`f'(x)=${T(dIn, [tm(`${c}e^(${inner})`, "Kettenregel: Die innere Ableitung fehlt.", "Du hast e^(…) wie e^x abgeleitet.", "Leite den Exponenten nach x ab und multipliziere.", 0)])}`],
    "Kettenregel: äußere Ableitung e^(…) bleibt, mal die Ableitung des Exponenten.", dsp(dIn), [W("Ableiten", "Kettenregel: Ableitung des Exponenten mal e^(…).", `f'(x)=${c}\\cdot\\left(${innerTx}\\right)'\\cdot e^{${innerTx}}`)]),
    `Der Exponent ist ${innerPlain}; abgeleitet ergibt er ${derivPlain}.`);
  const s2 = hr(step("Berechne die rechte Seite der Gleichung.", [m`${rx}\cdot f(x)=${T(rIn, [tm(`${c}e^(${inner})`, `Der Faktor ${rx} muss mitmultipliziert werden.`, "Du hast die rechte Seite nicht mit dem Faktor vor f(x) multipliziert.", "Multipliziere f(x) mit dem Faktor.", 0)])}`],
    "Setze f(x) ein und multipliziere.", dsp(rIn), [W("Einsetzen", "Faktor mal f(x).", `${rx}\\cdot ${c}\\,e^{${innerTx}}=${c * r}x\\,e^{${innerTx}}`)]),
    `Rechts steht ${rx} mal die ganze Funktion f. Multipliziere die Vorfaktoren und behalte den e-Teil bei.`);
  return { steps: [s1, s2, decide(1, holds ? "Beide Seiten sind gleich." : "Die Terme links und rechts unterscheiden sich.")], context: "gauss" + variant };
}
dglBlocks.push(blk("dglw-probe", byLevel((_l, r) => probe(r, 1), (_l, r) => probe(r, 2), (_l, r) => probe(r, 3))));

// ===========================================================================
// 5./6. Sachkontexte: Zufluss und Abbau m′ = z − p·m

interface Flow {
  key: string; f: string; amt: string; time: string; timeN: string; quantity: string;
  S: number[]; P: number[];
  intro: (z: string, pp: string) => string;
}
const FLOWS: Flow[] = [
  { key: "infusion", f: "m", amt: "ml", time: "min", timeN: "Minute", quantity: "die Wirkstoffmenge im Körper (in ml)", S: [40, 50, 60, 75, 80, 100, 120, 150, 200, 250], P: [0.02, 0.04, 0.05, 0.08, 0.1, 0.2],
    intro: (z, pp) => `Über eine Infusion gelangen ${z} ml Wirkstoff pro Minute in den Körper. Zugleich scheidet der Körper ${pp} % der vorhandenen Menge pro Minute aus.` },
  { key: "behaelter", f: "B", amt: "l", time: "s", timeN: "Sekunde", quantity: "der Wasserinhalt des Behälters (in l)", S: [20, 24, 30, 40, 50, 60, 80, 100], P: [0.05, 0.1, 0.2, 0.25, 0.04, 0.08],
    intro: (z, pp) => `In einen Behälter fließen ${z} l Wasser pro Sekunde zu. Zugleich fließen ${pp} % des Inhalts pro Sekunde ab.` },
  { key: "teich", f: "V", amt: "m³", time: "d", timeN: "Tag", quantity: "das Wasservolumen des Teichs (in m³)", S: [100, 120, 150, 200, 250, 300, 400, 500], P: [0.02, 0.04, 0.05, 0.1, 0.08, 0.025],
    intro: (z, pp) => `Ein Teich erhält ${z} m³ Wasser pro Tag aus einem Bach. Zugleich versickern und verdunsten ${pp} % des vorhandenen Wassers pro Tag.` },
];
const pct = (p: number) => fm(cl(p * 100));
function flowNums(rng: Rng, fl: Flow) {
  return retry(() => {
    const S = pick(rng, fl.S), p = pick(rng, fl.P), z = cl(S * p);
    if (Math.abs(z * 10 - Math.round(z * 10)) > 1e-9 || z < 0.5 || z > 40) return null;
    return { S, p, z };
  });
}
const rateUnit = (fl: Flow) => `\\frac{\\text{${fl.amt}}}{\\text{${fl.time}}}`;
const perT = (fl: Flow) => `\\frac{1}{\\text{${fl.time}}}`;

function aufstellen(rng: Rng, level: 1 | 2 | 3) {
  if (level === 3) {
    const kind = pick(rng, ["newton", "newton", "abbau"]);
    if (kind === "newton") {
      const Tu = pick(rng, [18, 20, 22, 25]), T0 = pick(rng, [5, 8, 10, 12, 70, 80, 90]), k = pick(rng, [0.05, 0.1, 0.2, 0.25]);
      const warm = T0 < Tu;
      const intro = warm ? `Eine Flasche Saft (${T0} °C) steht in einem Raum mit ${Tu} °C. Die Änderungsrate der Temperatur T(t) ist proportional zum Unterschied zur Raumtemperatur; der Faktor ist ${pct(k)} % pro Minute (t in Minuten).`
        : `Ein Tee (${T0} °C) kühlt in einem Raum mit ${Tu} °C ab. Die Änderungsrate der Temperatur T(t) ist proportional zum Unterschied zur Raumtemperatur; der Faktor ist ${pct(k)} % pro Minute (t in Minuten).`;
      const ms = [pm(Tu, "Vor der Klammer steht der Faktor pro Minute, in der Klammer die Raumtemperatur.", "Die beiden Zahlen sind vertauscht.", "Der Faktor ist die Rate in Prozent, geteilt durch 100.", 0, undefined)];
      const s1 = step("Ergänze die Differenzialgleichung.", [text(intro), m`T'(t)=${N(k, ms)}\cdot\left(${N(Tu, [pm(T0, "In der Klammer steht die Raumtemperatur, nicht die Anfangstemperatur.", "Du hast T(0) statt der Umgebungstemperatur genommen.", "Welche Temperatur strebt T an?", 0), pm(k, "Zuerst kommt der Faktor, dann die Umgebung.", "Zahlen vertauscht.", "Der Faktor ist ein Prozentsatz.", 0)])}-T(t)\right)`],
        "Die Temperatur nähert sich der Raumtemperatur: Je größer der Unterschied, desto schneller die Änderung.", `T′(t) = ${fm(k)}·(${fm(Tu)} − T(t))`,
        [W("Faktor", `${pct(k)} % pro Minute sind ${fm(k)} pro Minute.`, `k=${tx(k)}\\,\\frac{1}{\\text{min}}`), W("Gleichung", "Änderung proportional zum Unterschied zur Raumtemperatur.", `T'(t)=${tx(k)}\\,\\frac{1}{\\text{min}}\\cdot\\left(${tx(Tu)}\\,^\\circ\\text{C}-T(t)\\right)`)]);
      const ansTxt = `T nähert sich ${Tu} °C`;
      const opts: Opt[] = [{ text: ansTxt }, { text: `T nähert sich ${T0} °C`, message: "Das ist die Anfangstemperatur.", why: "Die Temperatur strebt der Umgebung zu, nicht zurück zum Anfangswert.", next: "Wohin zeigt der Unterschied in der Klammer?", short: "Das ist der Startwert." }, { text: `T wächst über alle Grenzen`, message: "T bleibt beschränkt: T′ wird 0, wenn T die Raumtemperatur erreicht.", why: "In der Klammer steht die Differenz zur Raumtemperatur.", next: "Wann ist T′(t) = 0?", short: "Bei T = Raumtemperatur ist T′ = 0." }, { text: `T fällt unter 0 °C`, message: "T′ ist 0, wenn T die Raumtemperatur erreicht, es gibt keine weitere Abkühlung.", why: "Das Gesetz bremst, wenn T nahe der Raumtemperatur ist.", next: "Wann ist T′(t) = 0?", short: "Es gibt eine Grenze." }];
      const s2 = step("Wohin strebt die Temperatur auf lange Sicht?", [choiceOf(rng, ansTxt, opts.slice(1), 0)], "Wann ist T′(t) = 0?", ansTxt, [W("Gleichgewicht", "T′ = 0 gilt für T = Raumtemperatur.", `T'(t)=0\\iff T(t)=${tx(Tu)}\\,^\\circ\\text{C}`)]);
      return { steps: [s1, s2], context: "newton" };
    }
    const m0 = pick(rng, [80, 100, 120, 150, 200]), pp = pick(rng, [8, 10, 12, 15, 20, 25]);
    const p = pp / 100;
    const s1 = step("Ergänze die Differenzialgleichung.", [text(`Ein Patient nimmt ${m0} mg eines Medikaments ein. Der Körper baut pro Stunde ${pp} % der vorhandenen Menge m(t) ab (t in Stunden). Es kommt nichts nach.`), m`m'(t)=${N(0, [pm(p, "Es fließt nichts zu: Der Zufluss ist 0.", "Du hast die Rate an die Stelle des Zuflusses gesetzt.", "Der erste Summand ist der Zufluss.", 0)])}-${N(p, [pm(m0, "Der Faktor ist der Prozentsatz als Dezimalzahl.", "Du hast die Anfangsmenge als Faktor genommen.", "Rechne den Prozentsatz in einen Faktor um.", 0), pm(pp, "Prozent in Dezimalzahl umrechnen.", "Du hast den Prozentwert ohne Umrechnung eingesetzt.", "Teile den Prozentwert durch 100.", 0)])}\cdot m(t)`],
      "Zufluss minus Abbau: Welche Menge kommt pro Stunde hinzu?", `m′(t) = 0 − ${fm(p)}·m(t)`,
      [W("Zufluss", "Es kommt nichts hinzu: z = 0.", `z=0\\,\\frac{\\text{mg}}{\\text{h}}`), W("Abbau", `${pp} % pro Stunde sind ${fm(p)} pro Stunde.`, `p=${tx(p)}\\,\\frac{1}{\\text{h}}`), W("Gleichung", "Zufluss minus Abbau.", `m'(t)=0\\,\\frac{\\text{mg}}{\\text{h}}-${tx(p)}\\,\\frac{1}{\\text{h}}\\cdot m(t)`)]);
    const right = "m nähert sich 0 mg";
    const s2 = step("Wohin strebt die Menge auf lange Sicht?", [choiceOf(rng, right, [{ text: `m nähert sich ${m0} mg`, message: "Das ist die Anfangsmenge.", why: "Der Abbau läuft immer weiter.", next: "Wann ist m′(t) = 0?", short: "Das ist der Startwert." }, { text: "m wächst über alle Grenzen", message: "m′ ist immer negativ, solange m > 0.", why: "Es kommt nichts nach.", next: "Wie ist das Vorzeichen von m′?", short: "m′ ist negativ." }, { text: `m nähert sich ${fm(m0 / 2)} mg`, message: "Es gibt keine Menge ungleich 0, bei der der Abbau stoppt.", why: "m′ = 0 gilt nur für m = 0.", next: "Löse −p·m = 0.", short: "Nur m = 0 stoppt." }], 0)], "Wann ist m′(t) = 0?", right, [W("Gleichgewicht", "−p·m = 0 gilt nur für m = 0.", `m'(t)=0\\iff m(t)=0\\,\\text{mg}`)]);
    return { steps: [s1, s2], context: "abbau" };
  }
  const fl = pick(rng, FLOWS);
  const { S, p, z } = flowNums(rng, fl);
  const pp = pct(p), zs = fm(z);
  const intro = fl.intro(zs, pp);
  const QW: Record<string, [string, string]> = {
    infusion: ["die Zufuhr durch die Infusion (in ml pro min, wie viel pro Minute zufließt)", "die Ausscheidung (in ml)"],
    behaelter: ["der Zufluss in den Behälter (in l pro s, wie viel pro Sekunde zufließt)", "der Abfluss (in l)"],
    teich: ["der Zufluss aus dem Bach (in m³ pro d, wie viel pro Tag zufließt)", "die Verdunstung (in m³)"],
  };
  const s1opts = [{ text: fl.quantity }, { text: QW[fl.key][0], message: "Die Funktion beschreibt den Bestand, nicht den Zufluss.", why: "Der Zufluss ist eine Rate, f(t) ist eine Menge.", next: "Welche Größe verändert sich mit der Zeit?", short: "Gesucht ist der Bestand." }, { text: QW[fl.key][1], message: "Das ist ein Abfluss, kein Bestand.", why: "Die Funktion gibt an, wie viel vorhanden ist.", next: "Welche Größe ändert sich durch Zu- und Abfluss?", short: "Gesucht ist der Bestand." }];
  const f = fl.f;
  const ms = [pm(p, "Der Zufluss ist die Zahl ohne Prozent: Er steht im ersten Feld.", "Die beiden Zahlen sind vertauscht.", "Der Zufluss ist eine feste Menge pro Zeit, der Abfluss ein Prozentsatz des Bestands.", 1), pm(cl(z * p), "Der Zufluss kommt unverändert in die Gleichung.", "Du hast Zufluss und Prozentsatz multipliziert.", "Der Zufluss kommt unverändert in die Gleichung.", 1)];
  const sForm = hr(step("Ergänze die Differenzialgleichung.", [m`${f}'(t)=${N(z, ms)}-${N(p, [pm(z, "Der Prozentsatz wirkt auf den Bestand: Er ist der Faktor vor " + f + "(t).", "Du hast Zufluss und Prozentsatz vertauscht.", "Rechne den Prozentsatz in eine Dezimalzahl um.", 1), pm(cl(p * 100), "Prozent in Dezimalzahl umrechnen.", "Du hast die Prozentzahl ohne Umrechnung eingesetzt.", "Teile den Prozentwert durch 100.", 1)])}\cdot ${f}(t)`],
    "Änderungsrate = Zufluss minus Abfluss. Der Abfluss ist ein Anteil des Bestands.", `${f}′(t) = ${zs} − ${fm(p)}·${f}(t)`,
    [W("Zufluss", "Eine feste Menge pro Zeit kommt hinzu.", `z=${tx(z)}\\,${rateUnit(fl)}`), W("Abfluss", `${pp} % des Bestands pro ${fl.timeN === "Minute" ? "Minute" : fl.timeN} sind ${fm(p)} mal ${f}(t).`, `p=${tx(p)}\\,${perT(fl)}`), W("Gleichung", "Zufluss minus Abfluss.", `${f}'(t)=${tx(z)}\\,${rateUnit(fl)}-${tx(p)}\\,${perT(fl)}\\cdot ${f}(t)`)]),
    level === 1
      ? "Der Zufluss bleibt als feste Menge stehen. Rechne den Prozentsatz des Bestands in eine Dezimalzahl um."
      : `Der Zufluss ${fm(z)} steht unverändert in der Gleichung. Rechne den Prozentsatz ${pp} % in eine Dezimalzahl um.`);
  const steps: Step[] = [];
  if (level === 1) {
    steps.push(step(`Was beschreibt ${f}(t)?`, [text(intro), choiceOf(rng, fl.quantity, s1opts.slice(1), 0)], "Welche Größe ändert sich durch Zu- und Abfluss?", fl.quantity, [W("Bestand", "Die Funktion gibt an, wie viel zur Zeit t vorhanden ist.")]));
    steps.push(sForm);
  } else steps.push({ ...sForm, content: [text(intro), ...sForm.content] });
  const sS = hr(step("Bei welchem Bestand ändert sich nichts mehr?", [m`${f}'(t)=0\ \Rightarrow\ ${f}=${N(S, [pm(z, "Setze z − p·f = 0 und löse nach f.", "Du hast nur den Zufluss genommen.", "Stelle die Gleichung nach f um.", 2), pm(cl(p), "Löse z − p·f = 0 nach f.", "Du hast die Rate als Bestand genommen.", "Teile durch p.", 2)], { unit: fl.amt })}`],
    f + "′ = 0 setzen und nach " + f + " umstellen.", `${fm(S)} ${fl.amt}`,
    [W("Ansatz", "Keine Änderung heißt Änderungsrate gleich null.", `${tx(z)}-${tx(p)}\\,${f}=0`), W("Umstellen", `Nach ${f} auflösen.`, `${f}=\\frac{${tx(z)}\\,${rateUnit(fl)}}{${tx(p)}\\,${perT(fl)}}=${tx(S)}\\,\\text{${fl.amt}}`), W("Ergebnis", `Der Bestand nähert sich ${fm(S)} ${fl.amt}.`)]),
    `Setze ${f}′(t) = 0: Dann steht rechts ${fm(z)} − ${fm(p)}·${f}(t) = 0. Bringe den Term mit ${f} auf die andere Seite.`);
  if (level === 1) steps.push(sS); else steps.push(sS);
  return { steps, context: fl.key };
}
dglBlocks.push(blk("dglw-aufstellen-sach", byLevel((_l, r) => aufstellen(r, 1), (_l, r) => aufstellen(r, 2), (_l, r) => aufstellen(r, 3))));

// ---------------------------------------------------------------------------
function saettigung(rng: Rng, level: 1 | 2 | 3) {
  const fl = pick(rng, FLOWS);
  const f = fl.f;
  const fr = pick(rng, [[1, 3], [1, 4], [2, 3]] as [number, number][]);
  const { S, p, z } = retry(() => {
    const v = flowNums(rng, fl);
    if (level < 3) return v;
    const mT0 = (v.S * (fr[1] - fr[0])) / fr[1], tg = (v.z * fr[0]) / fr[1];
    return Math.abs(mT0 * 10 - Math.round(mT0 * 10)) < 1e-9 && Math.abs(tg * 10 - Math.round(tg * 10)) < 1e-9 ? v : null;
  });
  const eq = `${f}'(t)=${tx(z)}\\,${rateUnit(fl)}-${tx(p)}\\,${perT(fl)}\\cdot ${f}(t)`;
  const head = text(fl.intro(fm(z), pct(p)) + ` Die Änderungsrate beschreibt die Gleichung ${f}′(t) = ${fm(z)} − ${fm(p)}·${f}(t).`);
  if (level === 1) {
    const val = retry(() => { const v = pick(rng, [0, 10, 20, 25, 40, 50, 60, 80, 100, 120, 150]); return v !== S ? v : null; });
    const rate = cl(z - p * val);
    const abfluss = cl(p * val);
    const s = hr(step(`Berechne die Änderungsrate für ${f} = ${fm(val)} ${fl.amt}.`, [head, m`${f}'(t)=${N(rate, [pm(z, "Setze den Bestand in die Gleichung ein: Der zweite Summand fällt nicht weg.", "Du hast den Abbau vergessen.", `Berechne ${fm(p)} mal ${fm(val)} und ziehe ab.`, 1), pm(cl(p * val), "Vom Zufluss muss noch der Abfluss abgezogen werden.", "Du hast nur den Abbau berechnet.", "Zufluss minus Abbau.", 1)], { unit: `${fl.amt} pro ${fl.time}` })}`],
      "Setze " + f + " in die Gleichung ein.", `${fm(rate)} ${fl.amt} pro ${fl.time}`,
      [W("Einsetzen", "Bestand in die Gleichung.", `${f}'=${tx(z)}\\,${rateUnit(fl)}-${tx(p)}\\,${perT(fl)}\\cdot ${tx(val)}\\,\\text{${fl.amt}}`), W("Rechnen", "", `${f}'=${tx(z)}\\,${rateUnit(fl)}-${tx(cl(p * val))}\\,${rateUnit(fl)}=${tx(rate)}\\,${rateUnit(fl)}`)]),
      abfluss === rate
        ? `Setze ${f} = ${fm(val)} ein: Im Abflussterm steht ${fm(p)}·${fm(val)}. Der Zufluss ${fm(z)} bleibt als Summand stehen.`
        : `Setze ${f} = ${fm(val)} ein: Der Abfluss ist ${fm(p)}·${fm(val)} = ${fm(abfluss)}. Der Zufluss ${fm(z)} bleibt stehen.`);
    return { steps: [s], context: "rate" };
  }
  if (level === 2) {
    const start = retry(() => { const v = pick(rng, [0, 0.2, 0.4, 1.5, 1.6, 2]) * S; return Math.abs(v - S) > 1e-9 && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? v : null; });
    const up = start < S;
    const OPT = ["nimmt zu", "nimmt ab", "bleibt gleich"];
    const s1 = hr(step("Bei welchem Bestand ändert sich nichts mehr?", [head, m`${f}'(t)=0\ \Rightarrow\ ${f}=${N(S, [pm(z, "Löse z − p·f = 0 nach f.", "Du hast den Zufluss als Bestand genommen.", "Teile durch p.", 1)], { unit: fl.amt })}`],
      f + "′ = 0 setzen.", `${fm(S)} ${fl.amt}`, [W("Ansatz", "Keine Änderung: Rate gleich 0.", `${tx(z)}-${tx(p)}\\,${f}=0`), W("Umstellen", "", `${f}=\\frac{${tx(z)}}{${tx(p)}}=${tx(S)}\\,\\text{${fl.amt}}`)]),
      `Setze ${f}′(t) = 0: Dann steht rechts ${fm(z)} − ${fm(p)}·${f}(t) = 0. Bringe den Term mit ${f} auf die andere Seite.`);
    const s2 = step(`Wie entwickelt sich der Bestand, wenn zu Beginn ${fm(start)} ${fl.amt} vorhanden sind?`, [{ t: "choice", options: OPT, answer: [up ? 0 : 1], mistakes: [{ option: up ? 1 : 0, message: up ? "Bei diesem Bestand ist die Änderungsrate positiv." : "Bei diesem Bestand ist die Änderungsrate negativ.", why: "Das Vorzeichen von f′ gibt an, ob der Bestand zu- oder abnimmt.", next: "Setze den Anfangsbestand in die Gleichung ein.", row: 0, short: "Das Vorzeichen von f′ entscheidet." }, { option: 2, message: "Nur beim Gleichgewichtswert ändert sich nichts.", why: "Der Anfangsbestand liegt nicht beim Gleichgewicht.", next: "Vergleiche den Anfangsbestand mit dem Wert aus Schritt 1.", row: 0, short: "Vergleiche mit dem Gleichgewicht." }] }],
      "Vergleiche den Anfangsbestand mit dem Gleichgewicht oder berechne das Vorzeichen von f′.", OPT[up ? 0 : 1],
      [W("Rate berechnen", "Anfangsbestand einsetzen.", `${f}'=${tx(z)}-${tx(p)}\\cdot ${tx(start)}=${tx(cl(z - p * start))}\\,${rateUnit(fl)}`), W("Vorzeichen", up ? "Die Rate ist positiv: Der Bestand nimmt zu." : "Die Rate ist negativ: Der Bestand nimmt ab.")]);
    return { steps: [s1, s2], context: up ? "zu" : "ab" };
  }
  // Stufe 3: Zielrate = Bruchteil der Startrate
  const [num, den] = fr;
  const r0 = z;
  const target = cl((r0 * num) / den);
  const mT = cl((S * (den - num)) / den);
  const s1 = step(`Wie groß ist die Änderungsrate, wenn noch nichts vorhanden ist (${f} = 0 ${fl.amt})?`, [head, m`${f}'=${N(z, [pm(0, "Bei " + f + " = 0 fällt der Abbau weg, der Zufluss bleibt.", "Du hast den Zufluss vergessen.", "Setze " + f + " = 0 in die Gleichung ein.", 0)], { unit: `${fl.amt} pro ${fl.time}` })}`],
    `Setze ${f} = 0 ein.`, `${fm(z)}`, [W("Einsetzen", "Bei leerem Bestand fällt der Abbau weg.", `${f}'=${tx(z)}\\,${rateUnit(fl)}-${tx(p)}\\,${perT(fl)}\\cdot 0=${tx(z)}\\,${rateUnit(fl)}`)]);
  const frac = den === 3 ? (num === 1 ? "ein Drittel" : "zwei Drittel") : "ein Viertel";
  const s2 = hr(step(`Bei welchem Bestand beträgt die Änderungsrate nur noch ${frac} der Rate bei ${f} = 0?`, [m`${f}=${N(mT, [pm(cl(S / 2), "Das wäre die Hälfte der Grenze; gesucht ist die Rate " + frac + " der Startrate.", "Du hast den halben Gleichgewichtswert genommen.", "Setze z − p·f gleich der Zielrate.", 1), pm(target, "Das ist die gesuchte Rate, nicht der Bestand.", "Du hast die Rate als Bestand eingetragen.", "Löse z − p·f = Zielrate nach f.", 1)], { unit: fl.amt })}`],
    "Setze die Zielrate in z − p·f ein und löse nach f.", `${fm(mT)} ${fl.amt}`,
    [W("Zielrate", `${frac.charAt(0).toUpperCase() + frac.slice(1)} von ${fm(z)} ${fl.amt} pro ${fl.time}.`, `${tx(z)}\\cdot\\frac{${num}}{${den}}=${tx(target)}\\,${rateUnit(fl)}`), W("Gleichung", "In die Differenzialgleichung einsetzen.", `${tx(z)}-${tx(p)}\\,${f}=${tx(target)}`), W("Umstellen", `Nach ${f} auflösen.`, `${f}=\\frac{${tx(z)}-${tx(target)}}{${tx(p)}}=${tx(mT)}\\,\\text{${fl.amt}}`)]),
    `Die Startrate ist ${fm(z)} ${fl.amt} pro ${fl.time}. ${frac.charAt(0).toUpperCase() + frac.slice(1)} davon ist ${fm(target)}, das ist die Zielrate.`);
  void eq;
  return { steps: [s1, s2], context: "ziel" };
}
dglBlocks.push(blk("dglw-aenderungsrate-saettigung", byLevel((_l, r) => saettigung(r, 1), (_l, r) => saettigung(r, 2), (_l, r) => saettigung(r, 3))));

// ===========================================================================
// 7. dglw-wachstumsgesetze-vergleichen: Fischbestand (in Tausend), Jahre

function vergleichen(rng: Rng, level: 1 | 2 | 3) {
  const k = pick(rng, [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4]);
  const S = pick(rng, [10, 20, 25, 30, 40, 50, 100]);
  const N0 = pick(rng, [1, 2, 4, 5].filter((v) => v < S / 4));
  const intro = text(`In einem See leben zu Beginn ${fm(N0)} Tausend Fische. Zwei Gesetze für den Bestand N(t) (in Tausend, t in Jahren) werden verglichen: (I) Die Zunahme ist proportional zum Bestand. (II) Die Zunahme ist proportional zum Abstand zur Kapazität ${fm(S)} Tausend. In beiden Gesetzen ist der Faktor ${fm(k)} pro Jahr.`);
  if (level === 1) {
    const s1 = step("Gesetz (I): Ergänze die Gleichung.", [intro, m`N'(t)=${N(k, [pm(k * N0, "Der Faktor ist die Rate, nicht der Anfangsbestand mal Rate.", "Du hast die Rate mit dem Anfangsbestand multipliziert.", "Der Faktor k steht direkt vor N(t).", 0)])}\cdot N(t)`], "Proportional zum Bestand heißt: Rate gleich Faktor mal Bestand.", `N′(t) = ${fm(k)}·N(t)`, [W("Gesetz I", "Rate = k · Bestand.", `N'(t)=${tx(k)}\\,\\frac{1}{\\text{Jahr}}\\cdot N(t)`)]);
    const s2 = step("Gesetz (II): Ergänze die Gleichung.", [m`N'(t)=${N(k, [pm(S, "Zuerst steht der Faktor, dann die Kapazität.", "Die beiden Zahlen sind vertauscht.", "Die Kapazität steht in der Klammer.", 0)])}\cdot\left(${N(S, [pm(N0, "In der Klammer steht die Kapazität, nicht der Anfangsbestand.", "Du hast N(0) statt der Kapazität genommen.", "Der Bestand nähert sich der Kapazität.", 0), pm(k, "Faktor und Kapazität sind vertauscht.", "Zahlen vertauscht.", "Der Faktor steht vor der Klammer.", 0)])}-N(t)\right)`], `Proportional zum Abstand zur Kapazität heißt: Rate = Faktor mal (Kapazität − Bestand).`, `N′(t) = ${fm(k)}·(${fm(S)} − N(t))`, [W("Gesetz II", "Rate = k · (Kapazität − Bestand).", `N'(t)=${tx(k)}\\,\\frac{1}{\\text{Jahr}}\\cdot\\left(${tx(S)}-N(t)\\right)`)]);
    return { steps: [s1, s2], context: "gesetze" };
  }
  if (level === 2) {
    const s1 = step("Gesetz (I): Ergänze die Lösung zu N(0) = Anfangsbestand.", [intro, m`N(t)=${N(N0, [pm(k, "Vor e steht der Anfangsbestand, im Exponenten die Rate.", "Die beiden Zahlen sind vertauscht.", "N(0) ist der Faktor vor e.", 0)])}\cdot e^{${N(k, [pm(N0, "Im Exponenten steht die Rate k.", "Du hast den Anfangsbestand in den Exponenten geschrieben.", "Der Faktor k aus der Gleichung N′ = k·N.", 0)])}\,t}`], "Die Lösung von N′ = k·N ist c·e^(kt) mit c = N(0).", `N(t) = ${fm(N0)}·e^(${fm(k)}t)`, [W("Gesetz I", "Lösung von N′ = k·N.", `N(t)=N(0)\\,e^{kt}=${N0 === 1 ? "" : tx(N0) + "\\,"}${expTex(k).replace("x", "t")}`)]);
    const c = cl(S - N0);
    const s2 = hr(step("Gesetz (II) mit demselben Faktor: Ergänze die Lösung.", [m`N(t)=${N(S, [pm(N0, "Die Kapazität ist die Grenze des Bestands.", "Du hast den Anfangsbestand als Grenze genommen.", "Die Grenze steht in der Klammer der Gleichung.", 0)])}-${N(c, [pm(N0, "Vor e steht S − N(0).", "Du hast N(0) statt der Differenz genommen.", "Setze t = 0 in S − c·e^0 = N(0) ein.", 0)])}\cdot e^{-${N(k)}\,t}`], "Lösung der Form S − c·e^(−kt) mit c = S − N(0).", `N(t) = ${fm(S)} − ${fm(c)}·e^(−${fm(k)}t)`, [W("Gesetz II", "Lösung von N′ = k(S − N).", `N(t)=S-(S-N(0))\\,e^{-kt}=${tx(S)}-${tx(c)}\\,${expTex(-k).replace("x", "t")}`)]),
      `Setze t = 0: Dann ist e^(−k·0) = 1 und N(0) = ${fm(N0)}. Aus S − c = N(0) folgt dann c.`);
    return { steps: [s1, s2], context: "loesungen" };
  }
  // Stufe 3: Bedingung „nach 10 Jahren B Tausend“
  const B = retry(() => { const v = pick(rng, [4, 5, 8, 10, 12]) * N0; return v > N0 && v < S * 0.9 ? v : null; });
  const tt = pick(rng, [5, 20]);
  const k1v = Math.log(B / N0) / 10, k2v = Math.log((S - N0) / (S - B)) / 10;
  const bq = cl(B / N0);
  const exact1 = `ln(${bq})/10`;
  const exact2 = `ln(${frIn(S - N0, S - B)})/10`;
  const intro3 = text(`Zu Beginn leben ${fm(N0)} Tausend Fische, nach 10 Jahren sind es ${fm(B)} Tausend. Gesetz (I): N(t) = N(0)·e^(kt). Gesetz (II): N(t) = ${fm(S)} − (${fm(S)} − N(0))·e^(−kt) (Kapazität ${fm(S)} Tausend).`);
  const s1 = hr(step("Gesetz (I): Bestimme k exakt.", [intro3, m`k=${Tc(exact1, [tm(`ln(${B})/10`, "Setze N(10)/N(0) ein: Der Quotient steht im ln.", "Du hast nicht durch N(0) geteilt.", "e^(10k) = N(10)/N(0).", 0), tm(`ln(${bq})`, "Der Exponent ist 10k, also noch durch 10 teilen.", "Du hast e^(10k) = Quotient mit ln aufgelöst, aber 10 vergessen.", "Teile durch 10.", 0)])}`],
    "Setze t = 10 ein, teile durch N(0) und logarithmiere.", `k = ln(${fm(bq)})/10`, [W("Ansatz", "t = 10 einsetzen.", `${tx(B)}=${tx(N0)}\\,e^{10k}`), W("Auflösen", "Durch N(0) teilen, ln anwenden, durch 10 teilen.", `e^{10k}=${tx(bq)}\\Rightarrow k=\\frac{\\ln(${tx(bq)})}{10}`)]),
    `Setze t = 10 ein und teile durch ${fm(N0)}: ${fm(B)}/${fm(N0)} = ${fm(bq)}. Rechts bleibt e^(10k).`);
  const s2 = step("Runde k auf drei Nachkommastellen.", [m`k\approx ${N(k1v, [], { round: 3, unit: "pro Jahr" })}`], `Nutze k = ln(${frIn(B, N0)})/10 aus dem Schritt davor und runde auf drei Nachkommastellen.`, fm(Math.round(k1v * 1000) / 1000), [W("Näherung", "Mit dem Taschenrechner.", `k=\\frac{\\ln(${tx(bq)})}{10}\\approx ${tx(Math.round(k1v * 1000) / 1000)}\\,\\frac{1}{\\text{Jahr}}`)]);
  const s3 = hr(step("Gesetz (II): Bestimme k exakt.", [m`k=${Tc(exact2, [tm(`ln(${frIn(S - B, S - N0)})/10`, "Der Quotient ist umgekehrt: e^(−10k) steht links.", "Du hast e^(−10k) mit e^(10k) verwechselt.", "(S − N(0))·e^(−10k) = S − N(10).", 0), tm(`ln(${frIn(S - N0, S - B)})`, "Der Exponent ist 10k, also noch durch 10 teilen.", "Der Faktor 10 fehlt.", "Teile durch 10.", 0)])}`],
    "Setze t = 10 ein: S − (S − N(0))e^(−10k) = N(10). Löse nach e^(−10k) auf.", `k = ln(${frIn(S - N0, S - B)})/10`, [W("Ansatz", "t = 10 einsetzen.", `${tx(B)}=${tx(S)}-${tx(S - N0)}\\,e^{-10k}`), W("Auflösen", "e-Term isolieren, ln anwenden.", `e^{-10k}=\\frac{${tx(S - B)}}{${tx(S - N0)}}\\Rightarrow k=\\frac{\\ln(${frTx(S - N0, S - B)})}{10}`)]),
    `Setze t = 10 ein: ${fm(S)} − ${fm(S - N0)}·e^(−10k) = ${fm(B)}. Ziehe dann ${fm(B)} von ${fm(S)} ab.`);
  const s4 = step("Runde k auf drei Nachkommastellen.", [m`k\approx ${N(k2v, [], { round: 3, unit: "pro Jahr" })}`], `Nutze k = ln(${frIn(S - N0, S - B)})/10 aus dem Schritt davor und runde auf drei Nachkommastellen.`, fm(Math.round(k2v * 1000) / 1000), [W("Näherung", "Mit dem Taschenrechner.", `k=\\frac{\\ln(${frTx(S - N0, S - B)})}{10}\\approx ${tx(Math.round(k2v * 1000) / 1000)}\\,\\frac{1}{\\text{Jahr}}`)]);
  const n1 = N0 * Math.exp(k1v * tt), n2 = S - (S - N0) * Math.exp(-k2v * tt);
  const higher = n1 > n2 ? "Gesetz (I)" : "Gesetz (II)";
  const other = n1 > n2 ? "Gesetz (II)" : "Gesetz (I)";
  const s5 = step(`Welches Gesetz sagt für t = ${tt} Jahre den größeren Bestand voraus?`, [choiceOf(rng, higher, [{ text: other, message: "Setze t in beide Lösungen ein oder überlege, wie die beiden Kurven zwischen und nach den Zeitpunkten 0 und 10 verlaufen.", why: "Beide Kurven laufen durch (0 | N(0)) und (10 | N(10)); danach unterscheiden sie sich in der Krümmung.", next: "Das exponentielle Gesetz ist nach oben gekrümmt, das begrenzte nach unten.", short: "Krümmung vergleichen." }], 0)],
    "Beide Kurven schneiden sich bei t = 0 und t = 10. Wie sind sie gekrümmt?", higher,
    [W("Werte vergleichen", `Bei t = ${tt} liegt die ${higher === "Gesetz (I)" ? "exponentielle" : "begrenzte"} Kurve oben.`, `N_{\\text{I}}(${tt})\\approx ${tx(Math.round(n1 * 100) / 100)},\\quad N_{\\text{II}}(${tt})\\approx ${tx(Math.round(n2 * 100) / 100)}`), W("Begründung", tt < 10 ? "Zwischen 0 und 10 liegt die Sehne über der nach oben gekrümmten exponentiellen Kurve; die begrenzte Kurve ist nach unten gekrümmt und liegt darüber." : "Nach dem Schnittpunkt bei t = 10 wächst die exponentielle Kurve weiter, die begrenzte flacht ab.")]);
  return { steps: [s1, s2, s3, s4, s5], context: `t${tt}` };
}
dglBlocks.push(blk("dglw-wachstumsgesetze-vergleichen", byLevel((_l, r) => vergleichen(r, 1), (_l, r) => vergleichen(r, 2), (_l, r) => vergleichen(r, 3))));

