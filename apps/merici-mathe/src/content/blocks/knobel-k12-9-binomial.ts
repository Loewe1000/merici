// Qualifikationsphase · Kapitel 9 (Binomialverteilung) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen
// (accept, distinct an Zahlenlücken). Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.
// Rechnungen mit dem Taschenrechner (Einstufung in src/content/tools-table.ts).

import type { BlockDef, Content, Inline, Rng, SelectGap } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, blk, text, tn, fmt, pick, randInt, retry, shuffle, N, selGap } from "./util-k12-k6";
import { S, wl, mr, poolChoice, vermute, mehrfach } from "./util-knobel-k12b";
import { binomPmf, binomCdf, roundDec, safeRound } from "./util-k12-k9";

const d4 = (v: number): string => String(roundDec(v, 4)).replace(".", ",");
const pct2 = (v: number): string => `${String(Math.round(v * 10000) / 100).replace(".", ",")} %`;
const pct = (v: number): string => `${String(roundDec(v * 100, 1)).replace(".", ",")} %`;
const tab = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows });
const tex = (v: number): string => tn(v);
/** Zahlfeld mit Rundungsvorgabe (Taschenrechner): answer ungerundet */
const rg = (v: number, round: number, mistakes: ReturnType<typeof mr>[] = [], extra = {}) => N(v, mistakes, { width: round + 2, signed: false, decimal: true, round, ...extra });

// ===========================================================================
// knobel-bin-mindestens: welche Wette lohnt sich? (Chevalier de Méré, Newton und Pepys)

const einsMinus = (p: number, n: number): number => 1 - Math.pow(1 - p, n);
const WETTEN = [
  { id: "wuerfel", p1: 1 / 6, p2: 1 / 36, a: [3, 4, 5], spiel1: "Würfe mit einem Würfel", ziel1: "mindestens eine Sechs fällt", spiel2: "Würfe mit zwei Würfeln", ziel2: "mindestens eine Doppelsechs fällt", q1: "\\frac{5}{6}", q2: "\\frac{35}{36}", f: 6, seltener: "sechsmal" },
  { id: "muenze", p1: 1 / 2, p2: 1 / 4, a: [2, 3, 4], spiel1: "Würfe mit einer Münze", ziel1: "mindestens einmal Zahl fällt", spiel2: "Würfe mit zwei Münzen", ziel2: "bei mindestens einem Wurf beide Münzen Zahl zeigen", q1: "\\frac{1}{2}", q2: "\\frac{3}{4}", f: 2, seltener: "doppelt" },
  { id: "rad4", p1: 1 / 4, p2: 1 / 16, a: [2, 3, 4], spiel1: "Drehungen eines Rads (1 von 4 Feldern ist rot)", ziel1: "mindestens einmal Rot kommt", spiel2: "Drehungen von zwei solchen Rädern", ziel2: "bei mindestens einer Drehung beide Räder Rot zeigen", q1: "\\frac{3}{4}", q2: "\\frac{15}{16}", f: 4, seltener: "viermal" },
  { id: "rad8", p1: 1 / 8, p2: 1 / 64, a: [4, 5, 6], spiel1: "Drehungen eines Rads (1 von 8 Feldern ist rot)", ziel1: "mindestens einmal Rot kommt", spiel2: "Drehungen von zwei solchen Rädern", ziel2: "bei mindestens einer Drehung beide Räder Rot zeigen", q1: "\\frac{7}{8}", q2: "\\frac{63}{64}", f: 8, seltener: "achtmal" },
] as const;

/** Newton und Pepys: k Treffer in k · m Versuchen */
const PEPYS = [
  { p: 1 / 6, pTex: "\\frac{1}{6}", m: 6, was: "Sechser", sit: "Du würfelst mit einem Würfel." },
  { p: 1 / 5, pTex: "0{,}2", m: 5, was: "Treffer", sit: "Du drehst ein Glücksrad, das mit der Wahrscheinlichkeit 0,2 einen Treffer zeigt." },
  { p: 1 / 4, pTex: "0{,}25", m: 4, was: "Treffer", sit: "Du ziehst mit Zurücklegen eine Karte aus vier Farben. Treffer ist Herz." },
  { p: 1 / 3, pTex: "\\frac{1}{3}", m: 3, was: "Treffer", sit: "Du drehst ein Rad mit drei gleich großen Feldern, eines ist rot. Treffer ist Rot." },
  { p: 1 / 2, pTex: "\\frac{1}{2}", m: 2, was: "Treffer", sit: "Du wirfst eine Münze. Treffer ist Zahl." },
] as const;

function wettGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    if (level === 3) {
      const C = pick(rng, PEPYS);
      const nWord = (k: number) => `Mindestens ${C.was === "Sechser" ? ["eine Sechs", "zwei Sechsen", "drei Sechsen"][k - 1] : ["ein", "zwei", "drei"][k - 1] + " Treffer"} bei ${k * C.m} Versuchen`;
      const wetten = [1, 2, 3].map((k) => ({ k, n: k * C.m, P: 1 - binomCdf(k * C.m, C.p, k - 1) }));
      const liste = tab([["Wette"], ["du gewinnst bei"]], wetten.map((w, i) => [[`Wette ${"ABC"[i]}`], [nWord(w.k)]]));
      const intro = [text(C.sit), liste];
      const s0 = vermute("Welche Wette gewinnst du am ehesten?", ["Wette A", "Wette B", "Wette C", "Alle gleich"], "Die Trefferzahl wächst so schnell wie die Zahl der Versuche.", intro);
      const s1 = S("Berechne für jede Wette die Wahrscheinlichkeit, zu gewinnen. Runde auf vier Stellen.",
        [...intro, ...wetten.map((w, i) => text(`Wette ${"ABC"[i]} `, rg(w.P, 4, i === 0 ? [mr(1 - w.P, "Das ist die Wahrscheinlichkeit für keinen Treffer. Gefragt ist das Gegenteil.", 0)] : [mr(binomPmf(w.n, C.p, w.k), "Das ist die Wahrscheinlichkeit für genau so viele Treffer. Mehr Treffer gewinnen auch.", i)])))],
        "Jede Wette ist eine Binomialverteilung. Was ist n, was ist p, was heißt „mindestens“?",
        "Rechne 1 minus P(X ≤ k − 1) mit der kumulierten Binomialverteilung deines Taschenrechners.",
        wetten.map((w, i) => W(`Wette ${"ABC"[i]}`, `${w.n} Versuche, mindestens ${w.k}.`, `P(X\\ge ${w.k})=1-P(X\\le ${w.k - 1})\\approx ${tex(roundDec(w.P, 4))}`)));
      const s2 = S("Die Versuche wachsen genauso schnell wie die geforderten Treffer. Warum sinkt die Chance trotzdem?", [poolChoice(rng, ["Gefordert ist genau der Erwartungswert, und den erreicht man immer seltener.", "Jede Wette fordert den Erwartungswert. Ihn zu erreichen gelingt bei vielen Versuchen seltener."], [
        { text: "Die Trefferwahrscheinlichkeit p wird bei mehr Versuchen mit jedem Wurf etwas kleiner.", message: "p bleibt bei jedem Versuch gleich. Vergleiche die Erwartungswerte mit den geforderten Treffern." },
        { text: "Wer mehr Treffer fordert, hat auch weniger Versuche, die sie liefern können.", message: "Die Versuche wachsen mit. Schau, wie viele Treffer man im Mittel erwartet." },
        { text: "Mit mehr Versuchen wird es wahrscheinlicher, gar nichts zu treffen.", message: "Die Wahrscheinlichkeit für keinen Treffer sinkt mit mehr Versuchen." },
        { text: "Die Versuche hängen voneinander ab, deshalb wird es schwerer.", message: "Die Versuche sind unabhängig. Vergleiche, wie oft mindestens der Erwartungswert erreicht wird." },
      ])], "Wie viele Treffer erwartest du im Mittel bei jeder Wette?", "Der Erwartungswert ist bei jeder Wette genau die geforderte Zahl. Bei nur einer Sechs hilft viel Spielraum.", [
        wl("Erwartungswert", "Jede Wette fordert genau den Erwartungswert. Bei vielen Versuchen verteilt sich die Wahrscheinlichkeit auf viele Werte, der eine Wert zählt weniger. Die Chance auf mindestens den Erwartungswert nähert sich 50 %."),
      ]);
      return { steps: [s0, s1, s2] };
    }
    const G = pick(rng, level === 1 ? WETTEN.slice(0, 3) : WETTEN);
    const a = pick(rng, [...G.a]);
    const b = G.f * a;
    const P1 = einsMinus(G.p1, a), P2 = einsMinus(G.p2, b);
    const wetten = tab([["Wette"], ["Du spielst"], ["Du gewinnst, wenn"]], [[["A"], [`${a} ${G.spiel1}`], [G.ziel1]], [["B"], [`${b} ${G.spiel2}`], [G.ziel2]]]);
    const idee = text(`Ein Spieler sagt: „Ein Treffer in Wette B ist ${G.f === 2 ? "nur halb so wahrscheinlich" : `nur ein ${["", "", "", "", "Viertel", "", "Sechstel", "", "Achtel"][G.f]} so wahrscheinlich`}, dafür habe ich ${G.seltener} so viele Versuche. Also sind beide Wetten gleich gut.“`);
    const s0 = vermute("Welche Wette ist besser?", ["Wette A", "Wette B", "Beide gleich gut"], "Kann man Wahrscheinlichkeiten einfach vervielfachen?", [wetten, idee]);
    const s1 = S("Berechne für beide Wetten die Wahrscheinlichkeit, zu gewinnen. Runde auf vier Stellen.",
      [wetten, text("Wette A ", rg(P1, 4, [mr(a * G.p1, "Du hast die Wahrscheinlichkeiten addiert. Rechne mit dem Gegenereignis „kein Treffer“.", 0)].filter((m) => Math.abs(m.value - P1) > 1e-3))), text("Wette B ", rg(P2, 4, [mr(b * G.p2, "Du hast die Wahrscheinlichkeiten addiert. Rechne mit dem Gegenereignis „kein Treffer“.", 1)].filter((m) => Math.abs(m.value - P2) > 1e-3)))],
      "Mindestens ein Treffer ist das Gegenteil von keinem Treffer.",
      "Berechne die Wahrscheinlichkeit für „kein Treffer“ in einem Versuch. Potenziere mit der Zahl der Versuche und ziehe das von 1 ab.", [
        W("Wette A", `In einem Versuch kein Treffer: ${G.q1.replace("\\frac{", "").replace("}{", " durch ").replace("}", "")}.`, `P=1-\\left(${G.q1}\\right)^{${a}}\\approx ${tex(roundDec(P1, 4))}`),
        W("Wette B", `In einem Versuch kein Treffer: ${G.q2.replace("\\frac{", "").replace("}{", " durch ").replace("}", "")}.`, `P=1-\\left(${G.q2}\\right)^{${b}}\\approx ${tex(roundDec(P2, 4))}`),
        wl("Vergleich", `Wette A ist besser. „${G.seltener === "doppelt" ? "Doppelt" : G.seltener.charAt(0).toUpperCase() + G.seltener.slice(1)} so viele Versuche“ klingt nach Ausgleich, ist aber keiner.`),
      ]);
    if (level === 1) {
      const s2 = S("Warum ist die Rechnung des Spielers falsch?", [poolChoice(rng, [`Die Wahrscheinlichkeiten addieren sich nicht. Entscheidend ist, wie oft man gar nichts trifft.`], [
        { text: "Bei mehr Versuchen ist die Trefferwahrscheinlichkeit in jedem einzelnen Versuch kleiner als vorher.", message: "Die Wahrscheinlichkeit je Versuch bleibt gleich. Sie ändert sich nicht durch mehr Versuche." },
        { text: "Die Versuche beeinflussen sich, weshalb viele Versuche am Ende weniger wert sind als gedacht.", message: "Die Versuche sind unabhängig. Schau, was in deiner Rechnung potenziert wurde." },
        { text: "Er hat recht, die kleine Abweichung entsteht nur durch das Runden auf vier Stellen.", message: "Der Unterschied ist größer als jeder Rundungsfehler. Vergleiche die beiden Werte." },
        { text: "Man darf zwei Würfel oder Räder nie mit einem vergleichen, weil sie zu verschieden sind.", message: "Vergleichen darf man sie. Man muss nur richtig rechnen." },
      ])], "Was wurde in deiner Rechnung potenziert?", "Der Spieler rechnet mal. In der Rechnung steht aber eine Potenz.", [
        wl("Potenz statt Vielfaches", "Die Chance wächst mit den Versuchen nicht proportional. Man multipliziert die Wahrscheinlichkeiten für „kein Treffer“."),
      ]);
      return { steps: [s0, s1, s2] };
    }
    const schwelle = pick(rng, [0.5, 0.75, 0.9]), sp = schwelle * 100;
    let n = 1;
    while (einsMinus(G.p2, n) <= schwelle) n++;
    const s2 = S(`Ab wie vielen Versuchen gewinnst du Wette B mit mehr als ${sp} %?`,
      [wetten, text("kleinste Zahl ", N(n, [mr(n - 1, `Mit ${n - 1} Versuchen sind es erst ${pct2(einsMinus(G.p2, n - 1))}.`, 1), mr(n + 1, "Es geht auch mit weniger. Gesucht ist die kleinste Zahl.", 1)], { width: 3, signed: false }), " Versuche")],
      `Die Wahrscheinlichkeit für „kein Treffer“ muss unter ${100 - sp} % fallen.`, "Löse die Ungleichung mit dem Logarithmus oder probiere verschiedene Anzahlen mit dem Taschenrechner.", [
        W("Ansatz", `Mehr als ${sp} % zu gewinnen heißt weniger als ${100 - sp} % ohne Treffer.`, `\\left(${G.q2}\\right)^{n}<${tex(1 - schwelle)}`),
        wl("Ergebnis", `Bei ${n - 1} Versuchen sind es ${pct2(einsMinus(G.p2, n - 1))}, bei ${n} Versuchen ${pct2(einsMinus(G.p2, n))}.`),
      ]);
    return { steps: [s0, s1, s2] };
  };
}

// ===========================================================================
// knobel-bin-wahrscheinlichster: der wahrscheinlichste Wert und der Erwartungswert

const MODE_P = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
/** Stufe 1: zwei Verteilungen mit demselben (nicht ganzen) Erwartungswert, aber verschiedenen häufigsten Werten */
interface Zwilling { n: number; p: number; mu: number; modes: number[] }
const ZWILLINGE: [Zwilling, Zwilling][] = (() => {
  const all: Zwilling[] = [];
  for (let n = 3; n <= 15; n++) for (const p of MODE_P) {
    const mu = Math.round(n * p * 1000) / 1000, lo = Math.floor(mu);
    if (Number.isInteger(mu) || Math.abs(mu - lo - 0.5) < 1e-9 || lo + 1 > n) continue;
    const a = binomPmf(n, p, lo), b = binomPmf(n, p, lo + 1);
    const gleich = Math.abs(a - b) < 1e-9;
    if ((!gleich && Math.abs(a - b) < 0.004) || !safeRound(a, 4) || !safeRound(b, 4)) continue;
    all.push({ n, p, mu, modes: gleich ? [lo, lo + 1] : [a > b ? lo : lo + 1] });
  }
  const out: [Zwilling, Zwilling][] = [];
  for (const x of all) for (const y of all) {
    const gerundet = String(Math.round(x.mu));
    if (x.n !== y.n && x.mu === y.mu && x.modes.join() !== y.modes.join() && (x.modes.join() !== gerundet || y.modes.join() !== gerundet)) out.push([x, y]);
  }
  return out;
})();

function zwillingGen(rng: Rng): Draft {
  const [X, Y] = pick(rng, ZWILLINGE);
  const lo = Math.floor(X.mu), mu = fmt(X.mu);
  const intro = text(`X ist binomialverteilt mit n = ${X.n} und p = ${fmt(X.p)}. Y ist binomialverteilt mit n = ${Y.n} und p = ${fmt(Y.p)}. Beide haben den Erwartungswert μ = ${mu}.`);
  const s0 = vermute("Haben X und Y dann auch denselben häufigsten Wert?", ["Ja, bei beiden ist es der gerundete Erwartungswert.", "Ja, denselben, aber nicht immer den gerundeten.", "Nein, das kann verschieden sein."], "Legt der Erwartungswert die ganze Verteilung fest?", [intro]);
  const zeile = (name: string, Z: Zwilling): Inline[][] => [[name], [rg(binomPmf(Z.n, Z.p, lo), 4)], [rg(binomPmf(Z.n, Z.p, lo + 1), 4)]];
  const s1 = S("Der häufigste Wert liegt direkt neben μ. Berechne die vier Wahrscheinlichkeiten und runde auf vier Stellen.",
    [intro, tab([["Größe"], [`P(… = ${lo})`], [`P(… = ${lo + 1})`]], [zeile("X", X), zeile("Y", Y)])],
    "Wende die Formel von Bernoulli an. Welche n und p gehören zu welcher Zeile?", "Rechne für jedes k die Zahl der Pfade mal p hoch k mal (1 − p) hoch (n − k).", [
      W("Bernoulli", "Für jede Zeile mit ihren eigenen Werten von n und p.", `P(k)=\\binom{n}{k}\\cdot p^{k}\\cdot (1-p)^{n-k}`),
      wl("Werte für X", `P(X = ${lo}) = ${d4(binomPmf(X.n, X.p, lo))} und P(X = ${lo + 1}) = ${d4(binomPmf(X.n, X.p, lo + 1))}.`),
      wl("Werte für Y", `P(Y = ${lo}) = ${d4(binomPmf(Y.n, Y.p, lo))} und P(Y = ${lo + 1}) = ${d4(binomPmf(Y.n, Y.p, lo + 1))}.`),
    ]);
  const opts = [String(lo), String(lo + 1), "beide gleich"];
  const wahl = (Z: Zwilling) => {
    const right = Z.modes.length === 2 ? 2 : Z.modes[0] - lo;
    return selGap(opts, right, Object.fromEntries(opts.map((_, i) => [i, "Vergleiche deine beiden Wahrscheinlichkeiten in dieser Zeile noch einmal."]).filter(([i]) => i !== right)));
  };
  const s2 = S("Welcher Wert kommt jeweils am häufigsten vor?", [intro, tab([["Größe"], ["häufigster Wert"]], [[["X"], [wahl(X)]], [["Y"], [wahl(Y)]]])],
    "Schau auf deine Tabelle von eben.", "Vergleiche je Zeile die beiden Werte. Sind sie genau gleich, so gibt es zwei häufigste Werte.", [
      { ...wl("Bild zu X", `Bei X ist am häufigsten ${X.modes.join(" und ")}.`), show: [pmfHist(X.n, X.p)] },
      { ...wl("Bild zu Y", `Bei Y ist am häufigsten ${Y.modes.join(" und ")}.`), show: [pmfHist(Y.n, Y.p)] },
    ]);
  const s3 = S("Was zeigen die beiden Beispiele?", [poolChoice(rng, ["Der Erwartungswert allein legt den häufigsten Wert nicht fest."], [
    { text: "Der häufigste Wert ist immer der gerundete Erwartungswert.", message: "Vergleiche X und Y: gleicher Erwartungswert, aber verschiedene häufigste Werte." },
    { text: "Der häufigste Wert ist immer der abgerundete Erwartungswert.", message: "Schau auf beide Zeilen. Ist es wirklich bei beiden der kleinere Wert?" },
    { text: "Bei größerem n ist immer der größere Wert der häufigste.", message: "Aus zwei Beispielen folgt das nicht. Sicher ist nur, was X und Y widerlegen." },
    { text: "Bei gleichem Erwartungswert sind auch die Verteilungen gleich.", message: "Deine Wahrscheinlichkeiten für X und Y sind verschieden." },
  ])], "Was ist bei X und Y gleich und was nicht?", "Beide haben dasselbe μ. Vergleiche die häufigsten Werte.", [
    wl("Folgerung", "Der häufigste Wert liegt neben μ. Welcher der beiden Nachbarn es ist, hängt von n und p einzeln ab."),
  ]);
  return { steps: [s0, s1, s2, s3] };
}

/** Histogramm der Binomialverteilung (nur Anzeige) */
function pmfHist(n: number, p: number): Content;
function pmfHist(kMax: number, n: number, p: number): Content;
function pmfHist(a: number, b: number, c?: number): Content {
  const [kMax, n, p] = c === undefined ? [a, a, b] : [a, b, c];
  const hs = Array.from({ length: kMax + 1 }, (_, k) => roundDec(binomPmf(n, p, k) * 100, 1));
  const max = Math.max(...hs);
  const yStep = max > 25 ? 10 : 5;
  return { t: "hist", edges: Array.from({ length: kMax + 2 }, (_, i) => i), heights: hs, yMax: Math.ceil(max / yStep) * yStep + yStep, yStep, yLabel: "Wahrscheinlichkeit in %", xLabel: "k", discrete: true };
}

/** Aussage über die gesuchte Regel */
const regelWahl = (rng: Rng): Content => poolChoice(rng, ["(n + 1) · p ist eine ganze Zahl."], [
  { text: "n · p ist eine ganze Zahl, also der Erwartungswert.", message: "Rechne n · p für deine Beispiele aus. Das ist dort meist keine ganze Zahl." },
  { text: "p ist ein Vielfaches von 0,5.", message: "Du hast auch andere Werte von p gefunden." },
  { text: "n ist gerade und p ist kleiner als 0,5.", message: "Prüfe deine Beispiele. Ist n bei allen gerade?" },
  { text: "n + p ist eine ganze Zahl.", message: "Das ist bei p zwischen 0 und 1 nie der Fall." },
]);

function modeGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    if (level === 1) return zwillingGen(rng);
    if (level === 2) {
      const d = retry(() => {
        const k = pick(rng, [2, 3, 4, 5]), p = pick(rng, [0.1, 0.2, 0.25, 0.4, 0.5]);
        const n = Math.round(((k + 1) / p - 1) * 1000) / 1000;
        return Number.isInteger(n) && n >= k + 2 && n <= 40 ? { k, p, n } : null;
      });
      const d2 = retry(() => {
        const n = pick(rng, [9, 19]), k = pick(rng, n === 9 ? [1, 2, 3, 5, 6] : [3, 4, 5, 8, 11]);
        const p = (k + 1) / (n + 1);
        return Math.abs(p - d.p) > 1e-9 ? { n, k, p } : null;
      });
      const s1 = S(`X ist binomialverteilt mit p = ${fmt(d.p)}. Bei welchem n sind X = ${d.k} und X = ${d.k + 1} genau gleich wahrscheinlich?`,
        [text("n = ", N(d.n, [mr((d.k + 1) / d.p, "Fast: Prüfe mit diesem n die beiden Wahrscheinlichkeiten. Sie sind noch nicht gleich.", 1), mr(d.k / d.p, "Hier wäre der Erwartungswert gleich k. Das genügt nicht für Gleichheit.", 1)].filter((m) => m.value !== d.n), { width: 3, signed: false }))],
        "Wann ist der Quotient P(X = k + 1) geteilt durch P(X = k) genau 1?", "Der Quotient ist (n − k) durch (k + 1) mal p durch (1 − p). Setze ihn gleich 1 und löse nach n auf.", [
          W("Quotient", "Beide Wahrscheinlichkeiten sind gleich, wenn ihr Quotient 1 ist.", `\\frac{n-${d.k}}{${d.k + 1}}\\cdot \\frac{${tex(d.p)}}{${tex(roundDec(1 - d.p, 2))}}=1`),
          W("Auflösen", "Nach n umstellen.", `n=${d.n}`),
        ]);
      const s2 = S(`Jetzt ist n = ${d2.n}. Welches p macht X = ${d2.k} und X = ${d2.k + 1} genau gleich wahrscheinlich?`,
        [text("p = ", N(d2.p, [mr(d2.k / d2.n, "Damit ist der Erwartungswert gleich k. Die Wahrscheinlichkeiten sind aber noch nicht gleich.", 0)].filter((m) => Math.abs(m.value - d2.p) > 1e-6), { width: 4, signed: false, decimal: true, tolerance: 1e-6 }))],
        "Schreibe den Quotienten wie eben auf.", "Setze (n − k) durch (k + 1) mal p durch (1 − p) gleich 1 und löse nach p auf.", [
          W("Ansatz", "Quotient gleich 1.", `\\frac{${d2.n - d2.k}}{${d2.k + 1}}\\cdot \\frac{p}{1-p}=1`),
          W("Auflösen", "Nach p umstellen.", `p=\\frac{${d2.k + 1}}{${d2.n + 1}}=${tex(d2.p)}`),
        ]);
      const s3 = S("Schau dir beide Beispiele an. Welche Regel steckt dahinter?", [regelWahl(rng)],
        "Rechne n + 1 mal p für beide Beispiele aus.", "Vergleiche mit n · p. Welcher Ausdruck ist bei beiden Beispielen ganz?", [
          { ...wl("Regel", `Ist (n + 1) · p eine ganze Zahl, so sind die beiden Werte direkt darunter gleich wahrscheinlich und am häufigsten. Das Bild zeigt das zweite Beispiel.`), show: [pmfHist(d2.n, d2.p)] },
        ]);
      return { steps: [s1, s2, s3] };
    }
    const n = pick(rng, [7, 9, 19, 39, 49]);
    const ps = Array.from({ length: n }, (_, i) => (i + 1) / (n + 1));
    const cond = ps.map((v) => `x = ${roundDec(v, 4)}`).join(" or ");
    const gp = (v: number) => N(v, [], { width: 4, signed: false, decimal: true, accept: cond, distinct: "p", acceptMessage: "Bei diesem p gibt es nur einen wahrscheinlichsten Wert. Prüfe den Quotienten benachbarter Wahrscheinlichkeiten." });
    const s1 = S(`X ist binomialverteilt mit n = ${n}. Gib zwei verschiedene Werte für p an, bei denen es zwei gleich große höchste Wahrscheinlichkeiten gibt.`,
      [text("p = ", gp(ps[1]), " oder p = ", gp(ps[ps.length - 3]))],
      "Zwei Nachbarwerte sind gleich wahrscheinlich, wenn ihr Quotient 1 ist. Was folgt daraus für p?",
      "Setze (n − k) durch (k + 1) mal p durch (1 − p) gleich 1 und löse nach p auf. Wähle zwei Werte für k.", [
        W("Quotient gleich 1", "Nach p umstellen.", `\\frac{${n}-k}{k+1}\\cdot\\frac{p}{1-p}=1\\ \\Rightarrow\\ p=\\frac{k+1}{${n + 1}}`),
        wl("Beispiele", `Jedes k von 0 bis ${n - 1} liefert ein passendes p, zum Beispiel ${fmt(ps[1])} und ${fmt(ps[ps.length - 3])}.`),
      ]);
    const m2 = retry(() => { const m = randInt(rng, 2, n - 1); return 2 * m === n + 1 || rng() < 0.3 ? m : null; });
    const p2 = m2 / (n + 1);
    const gk = (v: number) => N(v, [], { width: 3, signed: false, accept: `x = ${m2 - 1} or x = ${m2}`, distinct: "k", acceptMessage: "Dieser Wert gehört nicht zu den höchsten Wahrscheinlichkeiten. Vergleiche benachbarte Werte mit dem Quotienten." });
    const s2 = S(`Nimm p = ${fmt(p2)}. Welche beiden Werte sind dann am wahrscheinlichsten?`, [text(`n = ${n}. Werte `, gk(m2 - 1), " und ", gk(m2))],
      "Wo liegt der Erwartungswert? Die beiden Werte liegen dicht daneben.", "Prüfe mit dem Quotienten P(X = k + 1) durch P(X = k), bei welchem k er genau 1 ist.", [
        W("Quotient gleich 1", "Setze p ein und löse nach k auf.", `\\frac{${n}-k}{k+1}\\cdot\\frac{${tex(p2)}}{1-${tex(p2)}}=1\\ \\Rightarrow\\ k=${m2 - 1}`),
        { ...wl("Beide Werte", `Also sind ${m2 - 1} und ${m2} gleich wahrscheinlich.`), show: [pmfHist(n, p2)] },
      ]);
    const s3 = S("Welche Regel beschreibt alle deine Beispiele?", [regelWahl(rng)],
      "Rechne n + 1 mal p für deine Werte aus.", "Vergleiche mit n · p. Welcher Ausdruck ist in allen Fällen ganz?", [
        wl("Regel", `Es gibt genau dann zwei wahrscheinlichste Werte, wenn (n + 1) · p eine ganze Zahl von 1 bis n ist.`),
      ]);
    return { steps: [s1, s2, s3] };
  };
}

// ===========================================================================
// knobel-bin-lotto: Sechser im Lotto?

const LOTTO = [
  { name: "Lotto 6 aus 49", q: 13983816, draws: [1, 2], drawName: ["einmal pro Woche", "zweimal pro Woche"] },
  { name: "Lotto 6 aus 45", q: 8145060, draws: [1], drawName: ["einmal pro Woche"] },
  { name: "Eurojackpot (5 aus 50 und 2 aus 12)", q: 139838160, draws: [1, 2], drawName: ["einmal pro Woche", "zweimal pro Woche"] },
  { name: "Lotto 6 aus 42", q: 5245786, draws: [1, 2], drawName: ["einmal pro Woche", "zweimal pro Woche"] },
] as const;
const thin = (n: number): string => fmt(n);

/** Kleine Wahrscheinlichkeit als Zehnerpotenz statt in Computerschreibweise (7,4e-7) */
function klein(x: number): string {
  if (x >= 0.001) return tn(roundDec(x, 6));
  let k = -Math.floor(Math.log10(x));
  let m = roundDec(x * 10 ** k, 2);
  if (m >= 10) { m /= 10; k--; }
  return `${tn(m)}\\cdot 10^{-${k}}`;
}

function lottoGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const L = pick(rng, LOTTO);
    const di = randInt(rng, 0, L.draws.length - 1);
    const perWeek = L.draws[di];
    const years = level === 1 ? pick(rng, [1, 2, 3, 4]) : pick(rng, [5, 10, 20, 40]);
    const n = 52 * perWeek * years;
    const p = 1 / L.q;
    const pAny = 1 - Math.pow(1 - p, n);
    const names = pick(rng, [["Eva", "Ben"], ["Carla", "Deniz"], ["Anna", "Faruk"], ["Mia", "Jonas"]]);
    const muster = L.name.startsWith("Eurojackpot") ? "die Zahlen 1, 2, 3, 4, 5 und 1, 2" : "die Zahlen 1, 2, 3, 4, 5, 6";
    const intro = text(`Bei „${L.name}“ ist die Wahrscheinlichkeit für den Hauptgewinn bei einem Tipp 1 : ${thin(L.q)}. Gespielt wird ${L.drawName[di]}. Ein Jahr hat 52 Wochen.`);
    const chance = () => {
      const ans = Math.round(1 / pAny);
      return S(`Wie groß ist die Chance auf mindestens einen Hauptgewinn in ${years === 1 ? "einem Jahr" : `${years} Jahren`}? Schreibe sie als 1 : ☐.`, [intro, text("1 : ", N(ans, [mr(n, "Das ist die Zahl der Ziehungen, nicht die Zahl hinter dem Doppelpunkt.", 1)], { width: 10, signed: false, relTolerance: 0.02 }))],
        "Wie viele Ziehungen sind es? Wie groß ist die Wahrscheinlichkeit, in keiner zu gewinnen?",
        "Rechne 1 minus (1 − p) hoch n und bilde dann den Kehrwert.", [
          W("Wahrscheinlichkeit", `Es sind ${thin(n)} Ziehungen.`, `P=1-\\left(1-\\frac{1}{${L.q}}\\right)^{${n}}\\approx ${klein(pAny)}`),
          W("Kehrwert", "1 durch die Wahrscheinlichkeit.", `\\frac{1}{P}\\approx ${thin(ans)}`),
        ]);
    };
    if (level === 1) {
      const [a, b] = names;
      const sit = text(`${a} tippt jede Woche ${muster}. ${b} lässt jedes Mal neue Zufallszahlen würfeln.`);
      const s1 = S("Wer hat bei einer Ziehung die größere Chance auf den Hauptgewinn?", [intro, sit, poolChoice(rng, ["Beide gleich, weil jede einzelne Zahlenreihe gleich wahrscheinlich ist."], [
        { text: `${a}, weil dieselben Zahlen jede Woche irgendwann an der Reihe sein müssen.`, message: "Die Kugeln haben kein Gedächtnis. Jede Ziehung ist neu." },
        { text: `${b}, weil Zufallszahlen besser zum zufälligen Ziehen passen.`, message: "Jede Zahlenkombination ist gleich wahrscheinlich, egal wie sie gewählt wurde." },
        { text: `${b}, weil eine Reihe wie 1 bis 6 praktisch nie gezogen wird.`, message: "Die Reihe 1 bis 6 ist genauso wahrscheinlich wie jede andere bestimmte Kombination." },
      ])], "Vergleiche die Wahrscheinlichkeit einer bestimmten Kombination.", "Wie viele Kombinationen gibt es? Hat eine davon einen Vorteil?", [
        wl("Gleiche Chance", "Jede Zahlenkombination wird mit derselben Wahrscheinlichkeit gezogen."),
      ]);
      const s2 = S(`Der Hauptgewinn wird unter allen geteilt, die ihn treffen. Sehr viele Menschen tippen ${muster}. Wer bekommt im Gewinnfall vermutlich mehr Geld?`, [poolChoice(rng, [`${b}, weil sich den Gewinn vermutlich weniger andere teilen.`], [
        { text: `${a}, weil eine auffällige Reihe mehr Gewinn bringt.`, message: "Die Höhe hängt nicht von der Form der Zahlen ab, sondern davon, wie viele teilen." },
        { text: "Beide gleich viel, denn die Ziehung ist fair.", message: "Die Chance ist gleich, aber der Gewinn wird geteilt. Wie viele Menschen teilen sich die Reihe 1 bis 6?" },
        { text: "Beide gleich viel, denn der Hauptgewinn hat immer denselben Betrag.", message: "Der Gewinn wird unter allen Treffern aufgeteilt. Überlege, wer mehr Mitgewinner hat." },
      ])], "Wie viele Menschen teilen sich den Gewinn mit dir?", "Die Wahrscheinlichkeit ist gleich. Unterschiedlich ist nur, wie viele andere dieselben Zahlen haben.", [
        wl("Aufteilen", "Die Chance ist für alle gleich. Wer beliebte Reihen tippt, teilt den Gewinn aber mit mehr Menschen."),
      ]);
      return { steps: [s1, s2, chance()] };
    }
    const km = (L.q * 2) / 1e6;
    if (level === 2) {
      const bild = text(`Stell dir einen Turm aus ${thin(L.q)} Münzen vor, jede 2 mm dick. Eine einzige ist markiert. Du ziehst blind eine. Das ist so wahrscheinlich wie ein Hauptgewinn.`);
      const s0 = vermute("Wie hoch ist dieser Münzturm?", ["einige Meter", "einige hundert Meter", "viele Kilometer"], "Rechne nicht, schätze.", [intro, bild]);
      const s1 = S("Berechne die Höhe des Turms in Kilometern. Runde auf eine ganze Zahl.", [bild, text("Höhe ", N(km, [mr(L.q * 2, "Das sind Millimeter. Rechne in Kilometer um.", 0), mr(L.q / 1000000, "Du hast die Dicke der Münze noch nicht berücksichtigt.", 0)], { width: 5, signed: false, decimal: true, round: 0 }), " km")],
        "Wie viele Millimeter sind alle Münzen zusammen?", "Multipliziere mit 2 mm. Teile dann durch 1 000 000, denn 1 km sind 1 000 000 mm.", [
          W("Millimeter", "Jede Münze ist 2 mm dick.", `${thin(L.q)}\\cdot 2=${thin(L.q * 2)}`),
          W("Kilometer", "1 km sind 1 000 000 mm.", `${thin(L.q * 2)} : 1\\,000\\,000\\approx ${tex(roundDec(km, 0))}`),
        ]);
      const s2 = chance();
      const zieh = Math.log(1 - 1 / 5000) / Math.log(1 - p), jahre10 = zieh / (52 * perWeek);
      const s3 = vermute("Der Turm soll nur noch 10 m hoch sein. Wie lange müsstest du dafür spielen?", ["einige Jahre", "fast ein ganzes Leben", "länger als ein Menschenleben"], "Wie viele Münzen passen in 10 m?", [intro]);
      const s4 = S("Nach wie vielen Jahren ist deine Chance auf mindestens einen Hauptgewinn so groß, wie es der Turm von 10 m zeigt? Runde auf ein Jahr.",
        [intro, text(`Jede Münze ist 2 mm dick. Jahre `, rg(jahre10, 0, [mr(Math.round(zieh), "Das ist die Zahl der Ziehungen. Teile noch durch die Ziehungen pro Jahr.", 2)]))],
        "Wie viele Münzen hat ein Turm von 10 m? Welche Chance gehört dazu?",
        "Die Chance ist 1 durch die Zahl der Münzen. Setze 1 minus (1 − p) hoch n gleich diese Chance und löse mit dem Logarithmus nach n auf.", [
          W("Münzen", "10 m sind 10 000 mm.", `10\\,000 : 2=5\\,000`),
          W("Ansatz", "Die eine markierte Münze ziehst du mit 1 zu 5000.", `1-(1-p)^{n}=\\frac{1}{5000}`),
          W("Ziehungen", "Mit dem Logarithmus nach n auflösen.", `n=\\frac{\\ln(1-\\frac{1}{5000})}{\\ln(1-p)}\\approx ${thin(Math.round(zieh))}`),
          W("Jahre", `Pro Jahr gibt es ${52 * perWeek} Ziehungen.`, `${thin(Math.round(zieh))} : ${52 * perWeek}\\approx ${thin(Math.round(jahre10))}`),
        ]);
      return { steps: [s0, s1, s2, s3, s4] };
    }
    const hoch = pick(rng, [90, 99, 99.9]);
    const faktor = Math.log(1 - hoch / 100) / Math.log(0.5), fTxt = fmt(roundDec(faktor, 1)), hTxt = fmt(hoch);
    const nHalf = Math.log(0.5) / Math.log(1 - p), n99 = Math.log(1 - hoch / 100) / Math.log(1 - p);
    const y50 = nHalf / (52 * perWeek), y99 = n99 / (52 * perWeek);
    const s0 = vermute(`Um mit ${hTxt} % statt 50 % mindestens einen Hauptgewinn zu haben: Wie viel länger muss man spielen?`, ["knapp doppelt so lange", `etwa ${Math.round(faktor)}-mal so lange`, "etwa hundertmal so lange"], "Was passiert mit der Wahrscheinlichkeit, nichts zu gewinnen?", [intro]);
    const jahre = (ziel: number, val: number, num: number, row: number) => S(`Wie viele Jahre müsste man spielen, damit mit ${ziel} % mindestens ein Hauptgewinn dabei ist? Runde auf ein Jahr.`, [intro, text("Jahre ", N(Math.round(val), [mr(Math.round(num), "Das ist die Zahl der Ziehungen. Teile noch durch die Ziehungen pro Jahr.", 0), ...(row ? [mr(Math.round(2 * y50), "Doppelt so lange reicht nicht. Rechne mit der Potenz nach.", 0)] : [])], { width: 9, signed: false, relTolerance: 0.01 }))],
      "Wann ist die Wahrscheinlichkeit, gar nicht zu gewinnen, klein genug? Wie holst du n aus dem Exponenten?",
      "Löse (1 − p) hoch n gleich die Wahrscheinlichkeit für keinen Gewinn mit dem Logarithmus. Teile dann durch die Ziehungen pro Jahr.", [
        W("Ansatz", "Keinen Gewinn darf es nur selten geben.", `(1-p)^{n}=${tex(roundDec(1 - ziel / 100, 3))}`),
        W("Logarithmus", "Der Logarithmus holt n aus dem Exponenten.", `n=\\frac{\\ln(${tex(roundDec(1 - ziel / 100, 3))})}{\\ln(1-p)}\\approx ${thin(Math.round(num))}`),
        W("Jahre", `Pro Jahr gibt es ${52 * perWeek} Ziehungen.`, `\\frac{${thin(Math.round(num))}}{${52 * perWeek}}\\approx ${thin(Math.round(val))}`),
      ]);
    const s3 = S(`Von 50 % auf ${hTxt} % braucht man etwa ${fTxt}-mal so lange, nicht doppelt so lange. Warum?`, [poolChoice(rng, ["Jeder weitere Zeitabschnitt halbiert nur die Chance, noch leer auszugehen."], [
      { text: "Die Gewinnwahrscheinlichkeit p wird mit jedem Jahr ein wenig kleiner.", message: "p ist in jeder Ziehung gleich. Schau, wie sich (1 − p) hoch n verhält." },
      { text: "Wer lange spielt, gewinnt am Ende sicher, deshalb braucht man mehr Zeit.", message: "Sicher ist der Gewinn nie. Die Chance auf keinen Gewinn wird nur immer kleiner." },
      { text: "Nach einem Gewinn sinkt die Chance auf einen weiteren, darum dauert es länger.", message: "Die Ziehungen sind unabhängig. Betrachte die Wahrscheinlichkeit für gar keinen Gewinn." },
    ])], "Wie groß ist die Chance, nach der Zeit für 50 % noch immer nichts gewonnen zu haben? Und nach der doppelten Zeit?", "Nach einer Zeit ist sie 50 %, nach zwei Zeiten 25 %, nach drei Zeiten 12,5 %.", [
      wl("Halbieren", `In jedem Zeitabschnitt für 50 % halbiert sich die Chance, leer auszugehen. Bis ${fmt(roundDec(100 - hoch, 1))} % braucht es rund ${fTxt} solche Abschnitte.`),
    ]);
    return { steps: [s0, jahre(50, y50, nHalf, 0), jahre(hoch, y99, n99, 1), s3] };
  };
}

// ===========================================================================
// knobel-bin-bernoulli: Bernoulli-Kette oder nicht?

interface Sit { text: string; kind: "ja" | "nein" | "naehe"; why: string }
const SITS: Sit[] = [
  { text: "Eine Münze wird 20-mal geworfen. X zählt, wie oft Zahl fällt.", kind: "ja", why: "Jeder Wurf hat zwei Ausgänge, p bleibt 0,5, die Würfe sind unabhängig." },
  { text: "Aus einer Urne mit 5 roten und 5 blauen Kugeln wird viermal mit Zurücklegen gezogen. X zählt die roten Kugeln.", kind: "ja", why: "Durch das Zurücklegen bleibt p bei jedem Zug 0,5 und die Züge sind unabhängig." },
  { text: "Aus einer Urne mit 5 roten und 5 blauen Kugeln wird viermal ohne Zurücklegen gezogen. X zählt die roten Kugeln.", kind: "nein", why: "Ohne Zurücklegen ändert sich die Wahrscheinlichkeit für Rot von Zug zu Zug." },
  { text: "Ein Würfel wird so lange geworfen, bis die erste Sechs fällt. X zählt die Würfe.", kind: "nein", why: "Die Zahl der Versuche steht nicht von vornherein fest." },
  { text: "Zwei Würfel werden 12-mal geworfen. X zählt, wie oft die Summe 7 ist.", kind: "ja", why: "Bei jedem Wurf ist die Summe 7 mit Wahrscheinlichkeit 1/6, die Würfe sind unabhängig." },
  { text: "Eine Maschine liefert Teile, jedes ist mit 3 % Wahrscheinlichkeit defekt, unabhängig von den anderen. Man prüft 50 Teile. X zählt die defekten.", kind: "ja", why: "Zwei Ausgänge, gleichbleibende Wahrscheinlichkeit und Unabhängigkeit sind gegeben." },
  { text: "Aus einem Skatblatt mit 32 Karten werden drei Karten ohne Zurücklegen gezogen. X zählt die Asse.", kind: "nein", why: "Ohne Zurücklegen und bei nur 32 Karten ändert sich die Wahrscheinlichkeit für ein Ass merklich." },
  { text: "Eine Münze wird 8-mal geworfen. X zählt, wie oft zweimal hintereinander Kopf fällt.", kind: "nein", why: "Benachbarte Paare teilen sich einen Wurf. Ob ein Paar zählt, hängt davon ab, ob das Nachbarpaar zählt." },
  { text: "Eine Schützin trifft mit Wahrscheinlichkeit 0,7 und schießt 15-mal, jeder Schuss unabhängig. X zählt die Treffer.", kind: "ja", why: "Zwei Ausgänge, p bleibt 0,7, die Schüsse sind unabhängig." },
  { text: "Ein Glücksrad hat drei gleich große Felder, eines davon ist rot. Es wird 9-mal gedreht. X zählt, wie oft Rot erscheint.", kind: "ja", why: "Bei jeder Drehung ist die Wahrscheinlichkeit für Rot 1/3, die Drehungen sind unabhängig." },
  { text: "Eine Münze wird geworfen, bis zum dritten Mal Zahl gefallen ist. X zählt die Würfe.", kind: "nein", why: "Die Zahl der Versuche steht nicht von vornherein fest." },
  { text: "Drei Freunde würfeln nacheinander. Jeder wirft nur, wenn der Vorige keine Sechs hatte. X zählt die Sechsen.", kind: "nein", why: "Ob ein Freund überhaupt würfelt, hängt vom Ergebnis des Vorigen ab. Die Zahl der Versuche ist nicht fest." },
  { text: "Aus einer Stadt mit 12 000 Einwohnern, davon 30 % Raucher, werden 8 zufällig ohne Zurücklegen befragt. X zählt die Raucher.", kind: "naehe", why: "Ohne Zurücklegen ändert sich p nur minimal, weil 8 gegenüber 12 000 winzig ist." },
  { text: "Ein Basketballspieler wirft 10 Freiwürfe und trifft jeden unabhängig mit Wahrscheinlichkeit 0,8. X zählt die Treffer.", kind: "ja", why: "Zwei Ausgänge, p bleibt 0,8, unabhängig." },
  { text: "Aus einer Lieferung von 20 000 Schrauben mit 4 % Ausschuss werden 5 ohne Zurücklegen geprüft. X zählt den Ausschuss.", kind: "naehe", why: "Genau genommen ändert sich p, aber bei so großer Menge kaum. Die Binomialverteilung ist eine gute Näherung." },
  { text: "Aus 5 000 Wählern mit 40 % Zustimmung werden 10 ohne Zurücklegen befragt. X zählt die Zustimmenden.", kind: "naehe", why: "Ohne Zurücklegen ändert sich p nur minimal, weil 10 gegenüber 5 000 winzig ist. Näherungsweise binomialverteilt." },
  { text: "Eine Familie hat vier Kinder. X zählt die Mädchen (Wahrscheinlichkeit 0,5, unabhängig).", kind: "ja", why: "Zwei Ausgänge je Kind, gleichbleibende Wahrscheinlichkeit, unabhängig." },
  { text: "10 Schüler werden nacheinander gefragt, ob sie ein Handy haben. Das Ergebnis eines Schülers beeinflusst die anderen nicht, 90 % haben eins. X zählt die mit Handy.", kind: "ja", why: "Zwei Ausgänge, p bleibt 0,9, unabhängig." },
];
const nudge = (s: Sit): string => /bis die erste/.test(s.text) ? "Steht die Zahl der Versuche von Anfang an fest?" : /hintereinander Kopf/.test(s.text) ? "Teilen sich benachbarte Paare einen Wurf? Was bedeutet das für die Unabhängigkeit?" : /bis zum dritten|wirft nur/.test(s.text) ? "Steht die Zahl der Versuche von Anfang an fest?" : "Wie ändert sich die Wahrscheinlichkeit für einen Treffer nach dem ersten Zug?";
const OPT_JA = "Bernoulli-Kette";
const OPT_NEIN = "Keine Bernoulli-Kette";
const OPT_NAEHE = "Keine Bernoulli-Kette, aber gute binomiale Näherung";

const REPARATUR: { sit: string; why: string; richtig: string[]; falsch: { text: string; message: string }[] }[] = [
  { sit: "Aus einer Urne mit 5 roten und 5 blauen Kugeln wird viermal ohne Zurücklegen gezogen. X zählt die roten Kugeln.", why: "Vor jedem Zug muss wieder dieselbe Mischung in der Urne liegen, und kein Zug darf den nächsten beeinflussen.", richtig: [
    "Jede gezogene Kugel wird durch eine neue in derselben Farbe ersetzt.",
    "Man zieht je eine Kugel aus vier Urnen mit je 5 roten und 5 blauen.",
  ], falsch: [
    { text: "Jede gezogene Kugel wird durch eine in der anderen Farbe ersetzt.", message: "Dann ändert sich die Mischung in der Urne nach jedem Zug." },
    { text: "In der Urne liegen 500 rote und 500 blaue Kugeln.", message: "Das macht die Näherung gut, aber p ändert sich weiterhin ein wenig." },
    { text: "Es werden nur zwei statt vier Kugeln gezogen.", message: "Auch beim zweiten Zug hat sich die Mischung schon geändert." },
  ] },
  { sit: "Ein Würfel wird so lange geworfen, bis die erste Sechs fällt. X zählt die Würfe.", why: "Die Zahl der Versuche muss von Anfang an feststehen und X muss die Treffer zählen.", richtig: [
    "Man wirft genau zehnmal und X zählt die Sechsen.",
    "Man wirft genau zehnmal und X zählt die geraden Zahlen.",
  ], falsch: [
    { text: "Man wirft höchstens zehnmal und hört bei der ersten Sechs auf.", message: "Wie oft geworfen wird, hängt weiter vom Zufall ab." },
    { text: "Man wirft, bis drei Sechsen da sind, und X zählt die Würfe.", message: "Die Zahl der Versuche steht noch immer nicht fest." },
    { text: "Der Würfel wird durch eine Münze ersetzt.", message: "Auch bei der Münze ist die Zahl der Würfe offen." },
  ] },
  { sit: "Eine Münze wird 8-mal geworfen. X zählt, wie oft zweimal hintereinander Kopf fällt.", why: "Die gezählten Versuche dürfen sich keinen Wurf teilen.", richtig: [
    "Man wirft 4 getrennte Paare und zählt die Paare mit zweimal Kopf.",
    "Man wirft 8-mal und zählt einfach, wie oft Kopf fällt.",
  ], falsch: [
    { text: "Die Münze wird 9-mal geworfen, das gibt 8 Nachbarpaare.", message: "Benachbarte Paare teilen sich weiterhin einen Wurf." },
    { text: "Man zählt, wie oft zweimal hintereinander Zahl fällt.", message: "Auch dann teilen sich benachbarte Paare einen Wurf." },
    { text: "Man nimmt eine gezinkte Münze mit p = 0,6.", message: "Der Wert von p ist nicht das Problem. Schau auf die Abhängigkeit." },
  ] },
  { sit: "Drei Freunde würfeln nacheinander. Jeder wirft nur, wenn der Vorige keine Sechs hatte. X zählt die Sechsen.", why: "Ob gewürfelt wird, darf nicht vom Ergebnis eines anderen Wurfs abhängen.", richtig: [
    "Jeder der drei würfelt auf jeden Fall genau einmal.",
    "Nur ein Freund würfelt, und zwar genau dreimal.",
  ], falsch: [
    { text: "Jeder wirft nur, wenn der Vorige eine Sechs hatte.", message: "Die Zahl der Versuche hängt weiter vom Ergebnis ab." },
    { text: "Es spielen sechs statt drei Freunde nach derselben Regel.", message: "Die Regel, die die Versuche voneinander abhängig macht, bleibt." },
    { text: "Der Erste würfelt immer, die anderen nur, wenn er keine Sechs hatte.", message: "Ob die anderen würfeln, hängt noch vom ersten Wurf ab." },
  ] },
  { sit: "Aus einem Skatblatt mit 32 Karten werden drei Karten ohne Zurücklegen gezogen. X zählt die Asse.", why: "Bei jedem Zug muss die Wahrscheinlichkeit für ein Ass 4/32 sein, egal was vorher kam.", richtig: [
    "Jede Karte wird nach dem Ziehen zurückgelegt und neu gemischt.",
    "Man zieht aus drei vollständigen Blättern je eine Karte.",
  ], falsch: [
    { text: "Man mischt zehn Blätter zusammen und zieht daraus drei Karten.", message: "Das macht die Näherung gut, aber p ändert sich weiterhin ein wenig." },
    { text: "Man zieht nur zwei statt drei Karten.", message: "Auch beim zweiten Zug hat sich das Blatt schon geändert." },
    { text: "Man zählt die Könige statt der Asse.", message: "Auch dann ändert sich die Wahrscheinlichkeit nach jedem Zug." },
  ] },
];

function bernGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const need = level === 1 ? { ja: 2, nein: 2, naehe: 0 } : level === 2 ? { ja: 2, nein: 2, naehe: 1 } : { ja: 1, nein: 2, naehe: 2 };
    const pickKind = (kind: Sit["kind"], count: number): Sit[] => shuffle(rng, SITS.filter((s) => s.kind === kind && (level >= 2 || kind !== "nein" || (!/hintereinander Kopf/.test(s.text) && !/Skat/.test(s.text) && !/wirft nur/.test(s.text))))).slice(0, count);
    const rows = shuffle(rng, [...pickKind("ja", need.ja), ...pickKind("nein", need.nein), ...pickKind("naehe", need.naehe)]);
    const options = level >= 2 ? [OPT_JA, OPT_NEIN, OPT_NAEHE] : [OPT_JA, OPT_NEIN];
    const label = (k: Sit["kind"]) => (k === "ja" ? OPT_JA : k === "nein" ? OPT_NEIN : OPT_NAEHE);
    const msgFor = (s: Sit, chosen: string): string => {
      if (s.kind === "ja") return `Hier sind alle Bedingungen erfüllt: Zwei Ausgänge je Versuch, feste Zahl der Versuche, gleichbleibende Wahrscheinlichkeit und Unabhängigkeit. ${chosen === OPT_NAEHE ? "Eine Näherung ist nicht nötig." : ""}`.trim();
      if (s.kind === "nein") return chosen === OPT_JA ? nudge(s) : "Hier ist die Abweichung von einer Bernoulli-Kette zu groß, als dass die Binomialverteilung eine brauchbare Näherung wäre.";
      return chosen === OPT_JA ? "Die Wahrscheinlichkeit ändert sich ohne Zurücklegen von Zug zu Zug. Genau genommen liegt keine Bernoulli-Kette vor. Wie groß ist die Gesamtmenge im Vergleich zur Stichprobe?" : "Die Menge ist im Vergleich zur Stichprobe so groß, dass sich p kaum ändert. Dann ist die Näherung brauchbar.";
    };
    const cells = rows.map((s, si) => {
      const msgs: Record<number, string> = {};
      options.forEach((o, j) => { if (o !== label(s.kind)) msgs[j] = msgFor(s, o); });
      const g: SelectGap = selGap(options, options.indexOf(label(s.kind)), msgs);
      g.mistakes = g.mistakes?.map((m) => ({ ...m, row: 1 + si }));
      return [[s.text], [g]] as Inline[][];
    });
    const s1 = S("Entscheide bei jeder Situation, ob eine Bernoulli-Kette vorliegt. Dann ist X binomialverteilt.", [tab([["Situation"], ["Einordnung"]], cells)],
      "Prüfe jeweils vier Bedingungen: Wie viele Versuche gibt es, wie viele Ausgänge hat jeder Versuch, bleibt die Wahrscheinlichkeit gleich, sind die Versuche unabhängig?",
      "Frage dich bei jedem Beispiel: Ändert sich die Wahrscheinlichkeit zwischen den Versuchen? Steht die Zahl der Versuche von Anfang an fest?", [
        wl("Bernoulli-Kette", "Eine Bernoulli-Kette hat eine feste Zahl von Versuchen mit je zwei Ausgängen (Treffer oder Niete). Die Trefferwahrscheinlichkeit p bleibt gleich und die Versuche sind unabhängig."),
        ...rows.map((s, i) => wl(`Situation ${i + 1}`, s.why)),
      ]);
    const fix = pick(rng, REPARATUR);
    const anzahl = level === 1 ? 1 : pick(rng, [1, 2]);
    const reparatur = S("Repariere die Situation. Welche Änderungen machen daraus eine Bernoulli-Kette? Tippe alle an, die allein schon reichen.",
      [text(fix.sit), mehrfach(rng, shuffle(rng, fix.richtig).slice(0, anzahl), shuffle(rng, fix.falsch).slice(0, 4 - anzahl), "Es gibt noch eine Änderung, die reicht. Prüfe jede einzeln.")],
      "Welche Bedingung ist verletzt?", "Prüfe bei jeder Änderung einzeln: feste Zahl der Versuche, gleichbleibendes p, Unabhängigkeit.", [
        wl("Reparatur", fix.why),
      ]);
    if (level === 1) return { steps: [s1, reparatur] };
    if (level === 2) return { steps: [reparatur, s1] };
    return { steps: [reparatur, s1, ...naeherung(rng)] };
  };
}

const exaktNull = (ges: number, def: number, n: number): number => Array.from({ length: n }, (_, i) => (ges - def - i) / (ges - i)).reduce((a, b) => a * b, 1);

/** Stufe 3: Wann taugt die Näherung? Dieselbe Stichprobe aus einer kleinen und einer hundertmal so großen Lieferung */
function naeherung(rng: Rng): Draft["steps"] {
  const n = 5;
  const d = retry(() => {
    const [klein, def] = pick(rng, [[20, 4], [20, 5], [25, 5], [30, 6], [20, 3], [25, 4], [30, 9]]);
    const gross = klein * 100;
    const ek = exaktNull(klein, def, n), eg = exaktNull(gross, def * 100, n), bin = Math.pow(1 - def / klein, n);
    return safeRound(ek, 4) && safeRound(eg, 4) && safeRound(bin, 4) ? { klein, def, gross, ek, eg, bin } : null;
  });
  const { klein, def, gross, ek, eg, bin } = d;
  const lage = text(`Zwei Lieferungen haben denselben Anteil defekter Teile. In der kleinen sind ${def} von ${klein} Teilen defekt, in der großen ${thin(def * 100)} von ${thin(gross)}. Aus jeder prüft man ${n} Teile ohne Zurücklegen. X zählt die defekten.`);
  const faktoren = (ges: number, k: number) => Array.from({ length: n }, (_, i) => `\\frac{${ges - k - i}}{${ges - i}}`).join("\\cdot ");
  const s2 = S("Berechne für die kleine Lieferung P(X = 0) zweimal. Einmal genau mit den Pfadregeln, einmal mit der Binomialverteilung als Näherung. Runde auf vier Stellen.",
    [lage, text("genau ", rg(ek, 4, [mr(bin, "Das ist die Näherung. Beim genauen Wert ändert sich der Bruch nach jedem Zug.", 0)])), text("Näherung ", rg(bin, 4, [mr(ek, "Das ist der genaue Wert. Die Näherung rechnet mit gleichbleibendem p.", 1)]))],
    "Was passiert beim Ziehen ohne Zurücklegen mit der Zahl der guten Teile und der Zahl aller Teile?",
    "Genau: fünf Brüche multiplizieren, Zähler und Nenner werden jedes Mal um 1 kleiner. Näherung: fünfmal derselbe Bruch.", [
      W("Genau", "Nach jedem guten Teil ist eines weniger da.", `${faktoren(klein, def)}\\approx ${d4(ek)}`),
      W("Näherung", "Die Wahrscheinlichkeit für ein gutes Teil bleibt gleich.", `\\left(\\frac{${klein - def}}{${klein}}\\right)^{${n}}\\approx ${d4(bin)}`),
    ]);
  const s3 = S("Jetzt die große Lieferung. Berechne den genauen Wert von P(X = 0) und runde auf vier Stellen.",
    [lage, text("genau ", rg(eg, 4, [mr(ek, "Das ist der Wert der kleinen Lieferung. Setze die großen Zahlen ein.", 0)]))],
    "Die Rechnung ist dieselbe wie eben, nur mit größeren Zahlen.", "Fünf Brüche multiplizieren. Zähler und Nenner werden jedes Mal um 1 kleiner.", [
      W("Genau", "Fünf Züge ohne Zurücklegen.", `${faktoren(gross, def * 100)}\\approx ${d4(eg)}`),
      wl("Vergleich", `Die Näherung ${d4(bin)} passt hier viel besser als bei der kleinen Lieferung.`),
    ]);
  const s4 = S("Wann taugt die Näherung mit der Binomialverteilung?", [poolChoice(rng, ["Wenn die Stichprobe im Vergleich zur ganzen Menge sehr klein ist."], [
    { text: "Wenn der Anteil der defekten Teile in der ganzen Menge klein ist.", message: "Beide Lieferungen haben denselben Anteil. Trotzdem passt die Näherung verschieden gut." },
    { text: "Wenn man höchstens fünf Teile aus der Lieferung zieht.", message: "Beide Male wurden fünf Teile gezogen. Was war verschieden?" },
    { text: "Wenn man ohne Zurücklegen zieht und genau null Treffer sucht.", message: "Beide Male war das so, und trotzdem ist der Unterschied verschieden groß." },
    { text: "Wenn die Wahrscheinlichkeit für null Treffer unter 50 % liegt.", message: "Vergleiche die beiden Lieferungen. Der Wert von P(X = 0) ist bei beiden ähnlich." },
  ])], "Was ist bei beiden Lieferungen gleich und was nicht?", "Wie stark ändert ein gezogenes Teil den Anteil in der kleinen und in der großen Lieferung?", [
    wl("Faustidee", "Ist die Menge viel größer als die Stichprobe, ändert ein gezogenes Teil fast nichts am Anteil. Dann bleibt p fast gleich."),
  ]);
  return [s2, s3, s4];
}

// ===========================================================================
// knobel-bin-verdaechtig: das verdächtige Los

const CTX_V = [
  { claim: (p: string) => `Ein Hersteller behauptet, höchstens ${p} % seiner Teile seien defekt.`, obs: (n: number, k: number) => `In einer Stichprobe aus ${n} Teilen sind ${k} Teile defekt.`, sample: (n: number) => `Man prüft eine Stichprobe aus ${n} Teilen.`, count: "X zählt die defekten Teile." },
  { claim: (p: string) => `Ein Saatguthändler behauptet, höchstens ${p} % seiner Samen keimten nicht.`, obs: (n: number, k: number) => `Von ${n} ausgesäten Samen keimen ${k} nicht.`, sample: (n: number) => `Man sät ${n} Samen aus.`, count: "X zählt die Samen, die nicht keimen." },
  { claim: (p: string) => `Eine Bäckerei behauptet, höchstens ${p} % ihrer Brötchen seien zu leicht.`, obs: (n: number, k: number) => `Von ${n} gewogenen Brötchen sind ${k} zu leicht.`, sample: (n: number) => `Man wiegt ${n} Brötchen.`, count: "X zählt die zu leichten Brötchen." },
] as const;

/** Stufe 2: Zwei Stichproben mit demselben Anteil, nur eine führt zur Ablehnung */
function zweiProben(rng: Rng, c: (typeof CTX_V)[number]): Draft {
  const { p0, n, k, u1, u2 } = retry(() => {
    const p0 = pick(rng, [0.02, 0.03, 0.05, 0.1]);
    const n = pick(rng, [50, 100, 150]);
    const k = randInt(rng, Math.max(2, Math.round(n * p0) + 1), Math.round(n * p0) + 6);
    const u1 = 1 - binomCdf(n, p0, k - 1), u2 = 1 - binomCdf(2 * n, p0, 2 * k - 1);
    return u1 > 0.058 && u1 < 0.3 && u2 < 0.043 && u2 > 0.002 && safeRound(u1, 4) && safeRound(u2, 4) ? { p0, n, k, u1, u2 } : null;
  });
  const intro = text(`${c.claim(fmt(p0 * 100))} Zwei Prüfungen kommen zum gleichen Anteil. ${c.count}`);
  const proben = tab([["Prüfung"], ["Stichprobe"], ["davon Treffer"]], [[["1"], [String(n)], [String(k)]], [["2"], [String(2 * n)], [String(2 * k)]]]);
  const s0 = vermute("Beide Prüfungen haben denselben Anteil an Treffern. Welche spricht stärker gegen die Behauptung?", ["Prüfung 1, die kleine", "Prüfung 2, die große", "Beide sprechen gleich stark dagegen."], "Was passiert mit dem Zufall bei großen Stichproben?", [intro, proben]);
  const w = (nn: number, kk: number, u: number, row: number) => rg(u, 4, [mr(binomPmf(nn, p0, kk), `Das ist die Wahrscheinlichkeit für genau ${kk}. Gefragt ist ${kk} oder mehr.`, row), mr(binomCdf(nn, p0, kk), `Das ist P(X ≤ ${kk}), die falsche Richtung.`, row)]);
  const s1 = S(`Nimm an, die Behauptung stimmt (p = ${String(p0).replace(".", ",")}). Berechne für beide Prüfungen die Wahrscheinlichkeit, so viele Treffer oder mehr zu finden. Runde auf vier Stellen.`,
    [intro, proben, text(`Prüfung 1: P(X ≥ ${k}) = `, w(n, k, u1, 0)), text(`Prüfung 2: P(X ≥ ${2 * k}) = `, w(2 * n, 2 * k, u2, 1))],
    "„So viele oder mehr“ ist das Gegenteil von „höchstens eins weniger“.", "Rechne 1 minus die kumulierte Wahrscheinlichkeit bis eins unter der Trefferzahl.", [
      W("Prüfung 1", "Gegenereignis.", `P(X\\ge ${k})=1-P(X\\le ${k - 1})\\approx ${tex(roundDec(u1, 4))}`),
      W("Prüfung 2", "Gegenereignis.", `P(X\\ge ${2 * k})=1-P(X\\le ${2 * k - 1})\\approx ${tex(roundDec(u2, 4))}`),
    ]);
  const opts = ["ablehnen", "nicht ablehnen"];
  const s2 = S("Lehne ab, wenn die Wahrscheinlichkeit unter 5 % liegt. Wie entscheidest du bei jeder Prüfung?",
    [tab([["Prüfung"], ["Entscheidung"]], [[["1"], [selGap(opts, 1, { 0: "Vergleiche mit 5 %. Die Wahrscheinlichkeit ist größer." })]], [["2"], [selGap(opts, 0, { 1: "Vergleiche mit 5 %. Die Wahrscheinlichkeit ist kleiner." })]]])],
    "Vergleiche deine beiden Werte mit 5 %.", "Ist die Wahrscheinlichkeit kleiner als 5 %, so wäre das Ergebnis bei wahrer Behauptung sehr selten.", [
      wl("Entscheidung", `Prüfung 1: ${pct(u1)} liegt über 5 %, nicht ablehnen. Prüfung 2: ${pct(u2)} liegt unter 5 %, ablehnen.`),
    ]);
  const s3 = S("Der Anteil ist gleich, das Urteil verschieden. Warum?", [poolChoice(rng, ["In großen Stichproben schwankt der Anteil weniger, eine Abweichung fällt dort mehr auf."], [
    { text: "In großen Stichproben ist der wahre Anteil p größer, deshalb ist die Abweichung dort echt.", message: "p hängt nicht davon ab, wie viele man prüft. Was ändert sich mit n?" },
    { text: "In großen Stichproben gibt es mehr Treffer, und viele Treffer sind immer ein Beweis.", message: "Auch kleine Zahlen können auffallen. Entscheidend ist der Vergleich mit dem Erwartungswert und der Schwankung." },
    { text: "Die Grenze von 5 % gilt für große Stichproben strenger als für kleine.", message: "Die Grenze ist gleich. Unterschiedlich ist die Wahrscheinlichkeit, die du berechnet hast." },
    { text: "Die kleine Prüfung war ungenau gezählt, die große ist deshalb verlässlicher.", message: "Beide sind richtig gezählt. Überlege, wie stark Anteile bei kleinen Zahlen streuen." },
  ])], "Wie weit streut ein Anteil bei wenigen und wie weit bei vielen Versuchen?", "Die Abweichung vom erwarteten Anteil ist gleich. Ungewöhnlich ist sie aber nur, wenn die Streuung klein ist.", [
    wl("Stichprobengröße", "Je größer die Stichprobe, desto weniger streut der Anteil. Derselbe Unterschied zum behaupteten Anteil wird dann ungewöhnlicher."),
  ]);
  return { steps: [s0, s1, s2, s3] };
}

const WARE_V = [
  { ware: "Schrauben", fehler: "defekt", probe: "geprüft" },
  { ware: "Samen", fehler: "ohne Keim", probe: "ausgesät" },
  { ware: "Brötchen", fehler: "zu leicht", probe: "gewogen" },
] as const;

/** Stufe 1: Die Probe mit mehr Fehlern ist die harmlosere */
function zweiFirmen(rng: Rng): Draft {
  const w = pick(rng, WARE_V);
  const d = retry(() => {
    const n = pick(rng, [100, 150, 200]), pA = pick(rng, [0.02, 0.03]), pB = pick(rng, [0.1, 0.15, 0.2]);
    const mehr = randInt(rng, 3, 7);
    const kA = Math.round(n * pA) + mehr, kB = Math.round(n * pB) + mehr + randInt(rng, 0, 2);
    const uA = 1 - binomCdf(n, pA, kA - 1), uB = 1 - binomCdf(n, pB, kB - 1);
    return uA > 0.002 && uA < 0.042 && uB > 0.062 && uB < 0.4 && safeRound(uA, 4) && safeRound(uB, 4) ? { n, pA, pB, kA, kB, uA, uB } : null;
  });
  const namen = shuffle(rng, ["Nord", "Süd"]);
  const A = { name: namen[0], p: d.pA, k: d.kA, u: d.uA }, B = { name: namen[1], p: d.pB, k: d.kB, u: d.uB };
  const firmen = [A, B].sort((x, y) => x.name.localeCompare(y.name));
  const intro = text(`Zwei Firmen liefern ${w.ware}. Von jeder werden ${d.n} Stück ${w.probe}. Jede Firma nennt einen Höchstanteil für „${w.fehler}“.`);
  const proben = tab([["Firma"], ["Behauptung"], [w.fehler]], firmen.map((f) => [[f.name], [`höchstens ${fmt(Math.round(f.p * 100))} %`], [`${f.k} von ${d.n}`]]));
  const s0 = vermute("Welcher Firma glaubst du weniger?", [...firmen.map((f) => `Firma ${f.name}`), "Beiden gleich wenig"], "Mit wie vielen rechnet man bei jeder Firma, und wie stark schwankt diese Zahl?", [intro, proben]);
  const feld = (f: typeof A, row: number) => rg(f.u, 4, [mr(binomPmf(d.n, f.p, f.k), `Das ist die Wahrscheinlichkeit für genau ${f.k}. Gefragt ist ${f.k} oder mehr.`, row), mr(binomCdf(d.n, f.p, f.k), `Das ist P(X ≤ ${f.k}), die falsche Richtung.`, row)]);
  const s1 = S("Nimm an, jede Behauptung stimmt. Wie wahrscheinlich sind dann so viele Treffer oder mehr? Runde auf vier Stellen.",
    [intro, proben, ...firmen.map((f) => text(`Firma ${f.name}: P(X ≥ ${f.k}) = `, feld(f, firmen.indexOf(f))))],
    "„So viele oder mehr“ ist das Gegenteil von „höchstens eins weniger“.", "Rechne mit dem p der jeweiligen Firma 1 minus die kumulierte Wahrscheinlichkeit.",
    firmen.map((f) => W(`Firma ${f.name}`, `Mit p = ${fmt(f.p)}.`, `P(X\\ge ${f.k})=1-P(X\\le ${f.k - 1})\\approx ${tex(roundDec(f.u, 4))}`)));
  const opts = ["ablehnen", "nicht ablehnen"];
  const s2 = S("Lehne eine Behauptung ab, wenn die Wahrscheinlichkeit unter 5 % liegt. Wie entscheidest du?",
    [tab([["Firma"], ["Entscheidung"]], firmen.map((f) => [[f.name], [selGap(opts, f.u < 0.05 ? 0 : 1, f.u < 0.05 ? { 1: "Vergleiche mit 5 %. Die Wahrscheinlichkeit ist kleiner." } : { 0: "Vergleiche mit 5 %. Die Wahrscheinlichkeit ist größer." })]]))],
    "Vergleiche deine beiden Werte mit 5 %.", "Ein Wert unter 5 % heißt, dass das Ergebnis bei wahrer Behauptung sehr selten wäre.", [
      wl("Entscheidung", `Firma ${A.name} liegt mit ${pct(A.u)} unter 5 %, also ablehnen. Firma ${B.name} liegt mit ${pct(B.u)} darüber, also nicht ablehnen.`),
    ]);
  const s3 = S(`Firma ${B.name} hat mehr Treffer, abgelehnt wird aber Firma ${A.name}. Warum?`, [poolChoice(rng, ["Entscheidend ist, wie ungewöhnlich die Zahl für die jeweilige Behauptung ist."], [
    { text: "Wer einen kleineren Anteil behauptet, wird immer strenger als mit 5 % geprüft.", message: "Die Grenze von 5 % ist für beide gleich. Verschieden ist, was man jeweils erwartet." },
    { text: "Bei einem kleinen Anteil zählt jeder Treffer doppelt, bei einem großen nur einfach.", message: "Treffer werden immer einfach gezählt. Vergleiche mit dem Erwartungswert und der Schwankung." },
    { text: "Die Zahl der Treffer ist unwichtig, es kommt nur auf den behaupteten Anteil an.", message: "Ohne die Trefferzahl könntest du P(X ≥ k) gar nicht berechnen." },
    { text: "Bei der anderen Firma ist die Stichprobe zu klein, um sie abzulehnen.", message: "Beide Stichproben sind gleich groß." },
  ])], "Wie viele Treffer erwartest du bei jeder Firma? Wie weit streut die Zahl?", "Vergleiche den Abstand zum Erwartungswert mit der Standardabweichung der jeweiligen Firma.", [
    wl("Erwartung", `Man erwartet ${fmt(Math.round(d.n * A.p * 10) / 10)} Treffer bei Firma ${A.name} und ${fmt(Math.round(d.n * B.p * 10) / 10)} bei Firma ${B.name}. Bei kleinem p streut die Zahl wenig, deshalb fällt dort schon eine kleinere Abweichung auf.`),
  ]);
  return { steps: [s0, s1, s2, s3] };
}

function verdGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    if (level === 1) return zweiFirmen(rng);
    const c = pick(rng, CTX_V);
    if (level === 2) return zweiProben(rng, c);
    const data = retry(() => {
      const p0 = pick(rng, [0.02, 0.03, 0.05, 0.1]);
      const n = pick(rng, [50, 80, 100, 200]);
      // Stufe 3: kleinste Zahl, ab der man ablehnt (Irrtumsrisiko höchstens 5 %)
      let kk = Math.ceil(n * p0);
      while (1 - binomCdf(n, p0, kk - 1) > 0.05) kk++;
      const u = 1 - binomCdf(n, p0, kk - 1), uPrev = 1 - binomCdf(n, p0, kk - 2);
      const miss = binomCdf(n, 2 * p0, kk - 1);
      return kk >= 3 && 0.05 - u > 0.004 && uPrev - 0.05 > 0.004 && miss > 0.005 && safeRound(miss, 4) ? { p0, n, k: kk, upper: u, miss } : null;
    });
    const { p0, n, k, upper, miss } = data;
    const steps = [];
    steps.push(S(`Ab welcher Anzahl k lehnst du die Behauptung ab, wenn das Irrtumsrisiko höchstens 5 % sein soll? Gesucht ist das kleinste solche k.`, [{ ...text(`${c.claim(fmt(p0 * 100))} ${c.sample(n)} ${c.count} Geprüft wird die Behauptung mit p = ${String(p0).replace(".", ",")}. Sie wird abgelehnt, wenn X ≥ k.`), keyAs: [text(`${c.claim(fmt(p0 * 100))} ${c.sample(n)} ${c.count} Sie soll gelten, solange p = ${String(p0).replace(".", ",")} ist. Die Behauptung wird abgelehnt, wenn X ≥ k.`)] }, text("k = ", N(k, [mr(k - 1, `Bei k = ${k - 1} wäre P(X ≥ ${k - 1}) = ${pct(1 - binomCdf(n, p0, k - 2))}. Das ist größer als 5 %.`, 0), mr(k + 1, `Mit k = ${k + 1} liegt das Irrtumsrisiko unter 5 %, aber es gibt ein kleineres k mit derselben Eigenschaft. Gesucht ist das kleinste.`, 0)], { width: 3, signed: false }))],
      "Das Irrtumsrisiko ist die Wahrscheinlichkeit für „k oder mehr“ unter der Annahme der Behauptung. Sie soll höchstens 5 % betragen. Wie wächst sie, wenn k kleiner wird?",
      "Berechne P(X ≥ k) mit dem Taschenrechner für verschiedene k, beginnend beim Erwartungswert. Suche das kleinste k, bei dem sie unter 5 % liegt.", [
        W("Ansatz", "Die Wahrscheinlichkeit für k oder mehr darf höchstens 5 % sein.", "P(X\\ge k)=1-P(X\\le k-1)\\le 0{,}05"),
        wl("Ergebnis", `Für k = ${k} ist P(X ≥ k) = ${pct(upper)}, für k = ${k - 1} dagegen ${pct(1 - binomCdf(n, p0, k - 2))}.`),
      ]));
    const p1 = 2 * p0, p1Txt = fmt(roundDec(p1, 2));
    steps.push(vermute(`In Wahrheit ist der Anteil sogar doppelt so groß: p = ${p1Txt}. Wie oft lehnst du trotzdem nicht ab?`, ["fast nie", "in etwa 5 % der Fälle", "viel öfter"], "Auch mit dem schlechteren Anteil schwankt die Trefferzahl."));
    steps.push(S(`Berechne die Wahrscheinlichkeit, dass der schlechtere Anteil p = ${p1Txt} unentdeckt bleibt. Du lehnst erst ab ${k} Treffern ab, die Stichprobe hat ${n} Stück. Runde auf vier Stellen.`,
      [text(`P(X ≤ ${k - 1}) = `, rg(miss, 4, [mr(1 - miss, "Das ist die Wahrscheinlichkeit, den schlechteren Anteil zu bemerken. Gefragt ist das Gegenteil.", 0), mr(1 - upper, `Du hast mit dem behaupteten Anteil gerechnet. Jetzt gilt p = ${p1Txt}.`, 0)]))],
      "Unentdeckt heißt: Du lehnst nicht ab. Welche Trefferzahlen sind das?",
      `Rechne die kumulierte Binomialverteilung bis ${k - 1} mit p = ${p1Txt}.`, [
        W("Unentdeckt", `Nicht abgelehnt wird bei höchstens ${k - 1} Treffern.`, `P(X\\le ${k - 1})\\approx ${tex(roundDec(miss, 4))}`),
        wl("Fazit", "Die 5 % schützen nur eine wahre Behauptung. Wie oft eine falsche durchrutscht, hängt von p und von der Stichprobengröße ab."),
      ]));
    steps.push(S("Was bedeutet das Irrtumsrisiko von höchstens 5 % hier?", [poolChoice(rng, ["Eine wahre Behauptung wird höchstens in 5 % der Fälle fälschlich abgelehnt."], [
      { text: "In höchstens 5 % der Stichproben liegt k oder mehr bei einer falschen Behauptung.", message: "Das Irrtumsrisiko bezieht sich auf den Fall, dass die Behauptung stimmt, nicht auf den Fall, dass sie falsch ist." },
      { text: "Der Hersteller liefert in 5 % der Fälle absichtlich zu viel Ausschuss.", message: "Das Irrtumsrisiko sagt nichts über die Absicht des Herstellers. Es geht um die Entscheidungsregel." },
      { text: "Die Behauptung ist mit einer Wahrscheinlichkeit von 95 % richtig.", message: "Das Irrtumsrisiko sagt nichts über die Wahrscheinlichkeit der Behauptung selbst. Es bezieht sich auf das Verfahren." },
      { text: "Die Stichprobe weicht in 5 % der Fälle vom wahren Anteil ab.", message: "Die Stichprobe liegt nicht falsch. Sie schwankt zufällig. Entscheidend ist, wie oft das Verfahren zu einer falschen Ablehnung führt." },
      { text: "Ist die Behauptung falsch, wird sie in 95 % der Fälle abgelehnt.", message: "Das wäre die Wahrscheinlichkeit, eine falsche Behauptung zu erkennen. Das Irrtumsrisiko meint den anderen Fall: Die Behauptung stimmt." },
    ])], "Wann irrst du dich beim Ablehnen: wenn die Behauptung stimmt oder wenn sie nicht stimmt?", "Wie oft passiert es bei wahrer Behauptung, dass k oder mehr gezählt werden?", [
      wl("Irrtum erster Art", "Das Irrtumsrisiko ist die Wahrscheinlichkeit, eine wahre Behauptung fälschlich abzulehnen."),
    ]));
    return { steps };
  };
}

export const knobelK12BinomialBlocks: BlockDef[] = [
  blk("knobel-bin-mindestens", (l, r) => wettGen(l as 1 | 2 | 3)(r)),
  blk("knobel-bin-wahrscheinlichster", (l, r) => modeGen(l as 1 | 2 | 3)(r)),
  blk("knobel-bin-lotto", (l, r) => lottoGen(l as 1 | 2 | 3)(r)),
  blk("knobel-bin-bernoulli", (l, r) => bernGen(l as 1 | 2 | 3)(r)),
  blk("knobel-bin-verdaechtig", (l, r) => verdGen(l as 1 | 2 | 3)(r)),
];
