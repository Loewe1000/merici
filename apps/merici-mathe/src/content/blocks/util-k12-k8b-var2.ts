// Jahrgang 12/13 · Kapitel 8.3 (Teil 2): varianz-experiment, varianz-einsatz-faktor, varianz-summe-wiederholungen.
// Alle Rechnungen exakt über Brüche (util-k12-k8b).

import type { BlockDef, Content, Level, Mistake, Rng } from "../types";
import {
  ALL, binomDist, choose, coin, distAff, distE, distV, eWorked, fgq, fh, mcq, mq, ng, ngq, nText, nTex, pcell, pick, powTex, q, qadd, qdiv, qeq, qint, qmul, qpow, qsq, qsub, qText, qTex, qv, randInt, retry, sWorked,
  sample, shuffle, sigmaOf, step, tabH, tabV, text, tex, utex, vWorked, wl, roundTo, withU, type Dist, type Opt, type Q, type Draft,
} from "./util-k12-k8b";
import { sigmaMath, sigmaRetryHint } from "./util-k12-k8b-var1";
import { sigText } from "./util-k12-k8b";
import { NAMES } from "./util-k8-k4";

const isSq = (n: number): boolean => { const r = Math.round(Math.sqrt(n)); return r * r === n; };
const NAMES2 = ["Lea", "Mia", "Emma", "Hanna", "Ida", "Lina", "Nele", "Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Milan", "Emil", "Leon", "Theo"];
void NAMES;

// ===========================================================================
// varianz-experiment

/** Farbwörter: Stamm, Form vor Nomen (rote), Genitiv Plural (roter) */
type Col = [string, string, string];
const COLORS: [Col, Col][] = [[["rot", "rote", "roter"], ["blau", "blaue", "blauer"]], [["grün", "grüne", "grüner"], ["gelb", "gelbe", "gelber"]], [["schwarz", "schwarze", "schwarzer"], ["weiß", "weiße", "weißer"]], [["rot", "rote", "roter"], ["weiß", "weiße", "weißer"]]];
const kugel = (n: number, c: Col): string => `${n} ${c[1]} Kugel${n === 1 ? "" : "n"}`;
const pathLine = (n: number, k: number, p: Q, sty: "frac" | "dec"): string => {
  const c = choose(n, k);
  const parts = [c > 1 ? String(c) : "", powTex(qTex(p, sty), k), powTex(qTex(qsub(q(1), p), sty), n - k)].filter(Boolean);
  return `P(X=${k})=${parts.join("\\cdot ")}`;
};

/** Verteilungstabelle (waagerecht) mit Bruch- oder Dezimalfeldern und Fehlerhinweisen je Wert */
function distFields(d: Dist, n: number, p: Q, frac: boolean): Content {
  const hints = (k: number): [Q, string][] => {
    const out: [Q, string][] = [];
    const base = qmul(qpow(p, k), qpow(qsub(q(1), p), n - k));
    if (choose(n, k) > 1) out.push([base, "Es gibt mehrere Pfade mit gleich vielen Treffern. Zähle sie und multipliziere mit ihrer Anzahl."]);
    const swap = d.ps[n - k];
    if (!qeq(swap, d.ps[k])) out.push([swap, "Die Treffer gehören zu p, die Nicht-Treffer zu 1 − p. Prüfe die Hochzahlen."]);
    return out;
  };
  if (frac) return tabH(d, (i) => [fgq(d.ps[i], fh(...hints(d.xs[i])))], { xHead: "k", pHead: "P(X = k)" });
  return tabH(d, (i) => [ngq(d.ps[i], { mistakes: hints(d.xs[i]).map(([a, m]) => mq(a, m, undefined, m.startsWith("Es gibt") ? "pfade.anzahl" : "pfade.hochzahlen", { tag: m.startsWith("Es gibt") ? "Pfade nicht gezählt" : "Hochzahlen vertauscht" })) })], { xHead: "k", pHead: "P(X = k)" });
}

function veKette(_rng: Rng, o: {
  level: Level; intro: string; d: Dist; n: number; p: Q; frac: boolean; /** μ und V als Bruchfelder (sonst Zahlfelder) */ vFrac?: boolean; distStep: boolean; muBf: boolean; sigmaKind: "exact" | "approx"; digits?: number; wordsX: string; pathWorked: (k: number) => string;
}): Draft {
  const { d, level } = o;
  const mu = distE(d), V = distV(d, mu), sg = sigmaOf(V);
  const intro: Content[] = [text(o.intro)];
  const steps = [];
  const vFrac = o.vFrac ?? o.frac;
  const wo = { name: "X", sty: (vFrac ? "frac" : "dec") as "frac" | "dec" | "auto" };
  if (o.distStep) {
    steps.push({ ...step(`Bestimme die Wahrscheinlichkeitsverteilung von X (${o.wordsX}).`, [distFields(d, o.n, o.p, o.frac)],
      `Bei ${o.n} Zügen: Wie viele Pfade führen zu X = ${o.n - 1}, und welche Wahrscheinlichkeit hat jeder?`,
      `P(X = k): ${d.ps.map((x) => qText(x, o.frac ? "frac" : "dec")).join("; ")}.`,
      d.xs.map((k) => wl(`X = ${k}`, "Anzahl der Pfade mal Wahrscheinlichkeit eines Pfades.", `${o.pathWorked(k)}=${qTex(d.ps[k], o.frac ? "frac" : "dec")}`))),
      hintRetry: `Zu X = ${o.n - 1} gehören ${choose(o.n, o.n - 1)} Pfade. Jeder Pfad hat ${o.n - 1} Treffer und einen Nichttreffer.`,
    });
  }
  const dTable = tabH(d, (i) => [pcell(d.ps[i], vFrac ? "frac" : o.frac ? "frac" : "dec")], { xHead: "k", pHead: "P(X = k)" });
  const dContent: Content[] = o.distStep ? [] : [dTable];
  const muMis: Mistake[] = [mq(q(d.xs[d.xs.length - 1]), `μ = ${d.xs[d.xs.length - 1]} hieße: immer ${d.xs[d.xs.length - 1]} Treffer; das ist der größte mögliche Wert.`, undefined, "erwwert.maximum", { tag: "größter Wert" })];
  const mean = o.muBf && vFrac
    ? text("$\\mu=$", fgq(mu, fh([q(d.xs.reduce((a, b) => a + b, 0), d.xs.length), "Jeder Wert zählt so oft, wie er wahrscheinlich ist: gewichte mit den Wahrscheinlichkeiten."])))
    : text("$\\mu=$", ngq(mu, { mistakes: muMis.filter((m) => !qeq(q(m.value * 1000, 1000), mu)) }));
  steps.push({ ...step("Berechne den Erwartungswert μ.", [...dContent, mean],
    `Nimm X = ${o.n}: Welches Produkt aus Wert und Wahrscheinlichkeit gehört zu μ?`, `μ = ${qText(mu, wo.sty)}.`,
    [wl("Erwartungswert", "Werte mit Wahrscheinlichkeiten gewichten und addieren.", eWorked(d, { ...wo, meanName: "\\mu" }))]),
    hintRetry: `Der Beitrag von X = ${o.n} ist das Produkt aus ${o.n} und ${qText(d.ps[o.n], "dec")}. Addiere die Beiträge aller Werte.`,
  });
  const vMis = (): Mistake[] => {
    const out: Mistake[] = [];
    if (!qeq(mu, V)) out.push(mq(mu, "V ist nicht μ: Quadrate der Abstände mit P gewichten und addieren.", "Du hast μ statt V eingetragen.", "varianz.mu-statt-v", { tag: "μ statt V" }));
    return out;
  };
  steps.push({ ...step("Berechne die Varianz V(X).", [text("$V(X)=$", vFrac ? fgq(V, fh()) : ngq(V, { mistakes: vMis() }))],
    `Wie weit liegt X = ${o.n} von μ entfernt? Quadriere danach den Abstand.`, `V(X) = ${qText(V, wo.sty)}.`,
    [wl("Varianz", "Abstände zu μ quadrieren, mit P gewichten, addieren.", vWorked(d, wo, mu))]),
    hintRetry: `Der Abstand von X = ${o.n} zu μ ist ${o.n} − (${qText(mu, wo.sty)}) = ${qText(qsub(q(o.n), mu), wo.sty)}. Quadriere ihn und gewichte mit P.`,
  });
  if (o.sigmaKind === "exact") {
    steps.push({ ...step("Berechne σ exakt (Wurzel so weit wie möglich vereinfachen).", [sigmaMath("\\sigma=\\sqrt{V}", V, "rootfrac")],
      `V = ${qText(V, "frac")}: Erweitere den Bruch, bis der Nenner eine Quadratzahl ist. Was bleibt unter der Wurzel?`, `σ = ${sigText(sg)}.`,
      [wl("Standardabweichung", "Wurzel aus V, Brüche unter der Wurzel getrennt ziehen.", sWorked(V, wo, level === 3 ? 2 : undefined))]),
      hintRetry: sigmaRetryHint(V, true),
    });
  } else {
    const digits = o.digits ?? 2;
    steps.push(step(`Berechne σ (auf ${digits === 1 ? "Zehntel" : "Hundertstel"} gerundet).`,
      [text("$\\sigma\\approx$", ng(sg.val, { round: digits, mistakes: [mq(V, "Das ist V. σ ist die Wurzel daraus.", "Du hast die Varianz statt der Standardabweichung eingetragen.", "varianz.v-statt-sigma", { tag: "V statt σ" })].filter((m) => !qeq(q(Math.round(m.value * 1e6), 1e6), q(Math.round(sg.val * 1e6), 1e6))) }))],
      "Wie viele Stellen nach dem Komma verlangt die Aufgabe? Runde die Wurzel aus V darauf.", `σ ≈ ${nText(roundTo(sg.val, digits))}.`,
      [wl("Standardabweichung", "Wurzel aus V, dann runden.", sWorked(V, wo, digits))]));
  }
  return { context: "experiment", intro, steps };
}

function veL1(rng: Rng): Draft {
  const [c1, c2] = pick(rng, COLORS);
  const { t, r, n } = retry(() => {
    const t = randInt(rng, 3, 6), r = randInt(rng, 1, t - 1), n = pick(rng, [2, 3]);
    const p = q(r, t), d = binomDist(n, p), V = distV(d);
    const mu = distE(d);
    if (qint(mu) || qint(V) || sigmaOf(V).rational) return null;
    return { t, r, n };
  });
  const p = q(r, t), d = binomDist(n, p);
  const intro = `Eine Urne enthält ${kugel(r, c1)} und ${kugel(t - r, c2)}. Es werden ${n} Kugeln nacheinander mit Zurücklegen gezogen. X ist die Anzahl der gezogenen ${c1[1]}n Kugeln.`;
  return veKette(rng, { level: 1, intro, d, n, p, frac: true, distStep: true, muBf: true, sigmaKind: "exact", wordsX: `Anzahl ${c1[2]} Kugeln`, pathWorked: (k) => pathLine(n, k, p, "frac") });
}

interface Shot { who: string; ps: number[]; text: (name: string, p: string, n: number) => string; unitX: string }
const SHOTS: Shot[] = [
  { who: "Torwand", ps: [0.2, 0.3, 0.4, 0.5], text: (nm, p, n) => `${nm} schießt ${n}-mal auf die Torwand. Jeder Schuss trifft unabhängig mit der Wahrscheinlichkeit ${p}. X ist die Anzahl der Treffer.`, unitX: "Treffer" },
  { who: "Freiwurf", ps: [0.6, 0.7, 0.8, 0.9], text: (nm, p, n) => `${nm} wirft ${n} Freiwürfe. Jeder Wurf trifft unabhängig mit der Wahrscheinlichkeit ${p}. X ist die Anzahl der Treffer.`, unitX: "Treffer" },
  { who: "Dosen", ps: [0.3, 0.4, 0.5, 0.6, 0.7], text: (nm, p, n) => `${nm} wirft ${n}-mal auf eine Dosenpyramide. Jeder Wurf wirft unabhängig mit der Wahrscheinlichkeit ${p} mindestens eine Dose um. X ist die Anzahl der erfolgreichen Würfe.`, unitX: "erfolgreichen Würfe" },
  { who: "Quiz", ps: [0.2, 0.3, 0.4, 0.6], text: (nm, p, n) => `Bei einem Quiz beantwortet ${nm} ${n} Fragen. Jede Antwort ist unabhängig mit der Wahrscheinlichkeit ${p} richtig. X ist die Anzahl der richtigen Antworten.`, unitX: "richtigen Antworten" },
];

function veL2(rng: Rng): Draft {
  if (coin(rng, 0.3)) {
    const n = pick(rng, [4, 4, 5]);
    const d = binomDist(n, q(1, 2));
    const what = pick(rng, [`Eine Münze wird ${n}-mal geworfen. X ist die Anzahl von „Wappen“.`, `Ein Würfel wird ${n}-mal geworfen. X ist die Anzahl der geraden Augenzahlen.`, `${n} Kinder erhalten je eine faire Münze und werfen sie. X ist die Anzahl der Kinder mit „Zahl“.`]);
    return veKette(rng, { level: 2, intro: what, d, n, p: q(1, 2), frac: true, vFrac: false, distStep: true, muBf: false, sigmaKind: "approx", digits: 2, wordsX: "Anzahl der Treffer", pathWorked: (k) => pathLine(n, k, q(1, 2), "frac") });
  }
  const sh = pick(rng, SHOTS);
  const nm = pick(rng, NAMES2);
  const pv = pick(rng, sh.ps);
  const n = pick(rng, [2, 3, 3]);
  const p = q(Math.round(pv * 100), 100);
  const d = binomDist(n, p);
  return veKette(rng, { level: 2, intro: sh.text(nm, nText(pv), n), d, n, p, frac: false, distStep: true, muBf: false, sigmaKind: "approx", digits: 2, wordsX: `Anzahl der ${sh.unitX}`, pathWorked: (k) => pathLine(n, k, p, "dec") });
}

function veL3(rng: Rng): Draft {
  if (coin(rng)) {
    // zwei Kugeln ohne Zurücklegen
    const [c1, c2] = pick(rng, COLORS);
    const { t, r } = retry(() => {
      const t = randInt(rng, 4, 9), r = randInt(rng, 2, t - 2);
      const d = hyper2(t, r);
      const V = distV(d);
      if (qint(distE(d)) || qint(V) || sigmaOf(V).rational) return null;
      return { t, r };
    });
    const d = hyper2(t, r), b = t - r;
    const intro = `Eine Urne enthält ${kugel(r, c1)} und ${kugel(b, c2)}. Es werden 2 Kugeln nacheinander ohne Zurücklegen gezogen. X ist die Anzahl der gezogenen ${c1[1]}n Kugeln.`;
    const hints = (k: number): [Q, string][] => {
      const out: [Q, string][] = [];
      const pr = qmul(q(r, t), q(r, t));
      if (k === 2) out.push([pr, "Nach dem ersten Zug liegt eine Kugel weniger in der Urne: Der Nenner des zweiten Zuges ist kleiner."]);
      if (k === 1) out.push([qmul(q(2), qmul(q(r, t), q(b, t))), "Nach dem ersten Zug liegt eine Kugel weniger in der Urne: Der Nenner des zweiten Zuges ist kleiner."]);
      if (k === 1) out.push([qmul(q(r, t), q(b, t - 1)), "Es gibt zwei Pfade mit einer Kugel jeder Farbe: Zähle beide."]);
      return out;
    };
    const base = veKette(rng, { level: 3, intro, d, n: 2, p: q(r, t), frac: true, distStep: false, muBf: true, sigmaKind: "exact", wordsX: "", pathWorked: () => "" });
    const distStep = step(`Bestimme die Wahrscheinlichkeitsverteilung von X (Anzahl ${c1[2]} Kugeln).`, [tabH(d, (i) => [fgq(d.ps[i], fh(...hints(d.xs[i])))], { xHead: "k", pHead: "P(X = k)" })],
      "Zähle die Pfade zu jedem Wert von X; nach dem ersten Zug hat die Urne eine Kugel weniger.", `P(X = k): ${d.ps.map((x) => qText(x, "frac")).join("; ")}.`,
      [wl("X = 0", `Zweimal ${c2[0]}: Beide Züge ${c2[0]}.`, tex`P(X=0)=\frac{${b}}{${t}}\cdot\frac{${b - 1}}{${t - 1}}=${qTex(d.ps[0], "frac")}`),
        wl("X = 1", `Ein Pfad ${c1[0]}–${c2[0]}, ein Pfad ${c2[0]}–${c1[0]}.`, tex`P(X=1)=2\cdot\frac{${r}}{${t}}\cdot\frac{${b}}{${t - 1}}=${qTex(d.ps[1], "frac")}`),
        wl("X = 2", `Zweimal ${c1[0]}.`, tex`P(X=2)=\frac{${r}}{${t}}\cdot\frac{${r - 1}}{${t - 1}}=${qTex(d.ps[2], "frac")}`)]);
    return { ...base, context: "ohne zuruecklegen", steps: [distStep, ...base.steps] };
  }
  return coin(rng, 0.5) ? diceMax(rng) : diceSum(rng);
}

/** Augensumme zweier Würfel mit m Seiten */
function diceSum(rng: Rng): Draft {
  const m = pick(rng, [4, 6, 6, 8]);
  const xs: number[] = [], ps: Q[] = [];
  for (let s = 2; s <= 2 * m; s++) { xs.push(s); ps.push(q(m - Math.abs(s - (m + 1)), m * m)); }
  const d: Dist = { xs, ps };
  const mu = distE(d), V = distV(d, mu);
  const intro: Content[] = [text(`Zwei faire Würfel mit den Zahlen von 1 bis ${m} werden gleichzeitig geworfen. X ist die Augensumme. Die Tabelle zeigt die Verteilung.`),
    tabV(["k", "P(X = k)"], xs.map((x, i) => [[String(x)], [pcell(ps[i], "frac")]]))];
  const s1 = step("Berechne den Erwartungswert μ.", [text("$\\mu=$", ng(qv(mu)))], `Die Würfel zeigen 1 bis ${m}. Welche kleinste und welche größte Summe stehen in der Tabelle?`, `μ = ${qv(mu)}.`,
    [wl("Erwartungswert", "Die Verteilung ist symmetrisch um die Mitte zwischen kleinster und größter Summe.", tex`\mu=\frac{2+${2 * m}}{2}=${qv(mu)}`)]);
  const row1 = [0, 1, "…", xs.length - 1].map((i) => (i === "…" ? "\\dots" : `\\left(${xs[i as number]}-${qv(mu)}\\right)^{2}\\cdot ${qTex(ps[i as number], "frac")}`)).join("+");
  const num36 = xs.reduce((a2, x) => a2 + (x - qv(mu)) ** 2 * (m - Math.abs(x - (m + 1))), 0);
  const s2 = step("Berechne die Varianz V(X).", [text("$V(X)=$", fgq(V, fh([mu, "Das ist μ. Gesucht ist die gewichtete Summe der quadrierten Abstände."])))],
    `Welchen gemeinsamen Nenner haben die Wahrscheinlichkeiten bei 2 Würfeln mit 1 bis ${m}?`, `V(X) = ${qText(V, "frac")}.`,
    [wl("Varianz", "Die Summe läuft über alle Augensummen; zusammengefasst:", al2("V(X)", [row1, `\\frac{${num36}}{${m * m}}`, qTex(V, "frac")]))]);
  return { context: "augensumme", intro, steps: [s1, s2, ...sigmaSteps(V, d, "frac", 2)] };
}

/** Größere Augenzahl zweier Würfel (Maximum) */
function diceMax(rng: Rng): Draft {
  const m = pick(rng, [3, 4, 5]);
  const xs = Array.from({ length: m }, (_, i) => i + 1);
  const d: Dist = { xs, ps: xs.map((k) => q(2 * k - 1, m * m)) };
  const mu = distE(d), V = distV(d, mu);
  const intro: Content[] = [text(`Zwei faire Würfel mit den Zahlen von 1 bis ${m} werden gleichzeitig geworfen. X ist die größere der beiden Zahlen (bei zwei gleichen Zahlen diese Zahl). Die Tabelle zeigt die Verteilung.`), tabH(d, (i) => [pcell(d.ps[i], "frac")], { xHead: "k", pHead: "P(X = k)" })];
  const plain = q(m + 1, 2);
  const s1 = step("Berechne den Erwartungswert μ.", [text("$\\mu=$", fgq(mu, fh([plain, "Jeder Wert zählt so oft, wie er wahrscheinlich ist: gewichte mit den Wahrscheinlichkeiten."])))],
    `Die größere Zahl reicht von 1 bis ${m}. Welchen Beitrag leistet X = 1 zu μ?`, `μ = ${qText(mu, "frac")}.`,
    [wl("Erwartungswert", "Werte mit Wahrscheinlichkeiten gewichten und addieren.", eWorked(d, { name: "X", sty: "frac", meanName: "\\mu" }))]);
  const s2 = step("Berechne die Varianz V(X).", [text("$V(X)=$", fgq(V, fh([mu, "Das ist μ. Gesucht ist die gewichtete Summe der quadrierten Abstände."])))],
    `Wie weit liegt X = 1 von μ entfernt, wenn die Zahlen bis ${m} gehen?`, `V(X) = ${qText(V, "frac")}.`,
    [wl("Varianz", "Abstände zu μ quadrieren, mit P gewichten, addieren.", vWorked(d, { name: "X", sty: "frac" }, mu))]);
  return { context: "augenmaximum", intro, steps: [s1, s2, ...sigmaSteps(V, d, "frac", 2)] };
}

/** σ exakt und als Näherung (Schritte 3 und 4 der Dice-Varianten) */
function sigmaSteps(V: Q, d: Dist, sty: "frac" | "dec", digits: number) {
  const sg = sigmaOf(V);
  void d;
  return [
    step("Berechne σ exakt (Wurzel so weit wie möglich vereinfachen).", [sigmaMath("\\sigma=\\sqrt{V}", V, "rootfrac")], "Welche Quadratzahl steckt in V? Zieh ihre Wurzel aus Zähler und Nenner getrennt.", `σ = ${sigText(sg)}.`,
      [wl("Standardabweichung", "Wurzel aus V, Brüche unter der Wurzel getrennt ziehen.", sWorked(V, { name: "X", sty }))]),
    step(`Gib σ als Dezimalzahl an (auf ${digits === 1 ? "Zehntel" : "Hundertstel"} gerundet).`, [text("$\\sigma\\approx$", ng(sg.val, { round: digits, mistakes: [mq(V, "Das ist V. σ ist die Wurzel daraus.", "Du hast die Varianz statt der Standardabweichung eingetragen.", "varianz.v-statt-sigma", { tag: "V statt σ" })].filter((m) => Math.abs(roundTo(m.value, digits) - roundTo(sg.val, digits)) > 1e-9) }))],
      "Wie viele Stellen nach dem Komma verlangt die Aufgabe? Runde die Wurzel aus V darauf.", `σ ≈ ${nText(roundTo(sg.val, digits))}.`, [wl("Näherung", "Auf Hundertstel gerundet.", sWorked(V, { name: "X", sty }, digits))]),
  ];
}
const al2 = (lhs: string, rows: string[]): string => `\\begin{aligned}${lhs} &= ${rows[0]}${rows.slice(1).map((r) => ` \\\\ &= ${r}`).join("")}\\end{aligned}`;

function hyper2(t: number, r: number): Dist {
  const b = t - r;
  return { xs: [0, 1, 2], ps: [q(b * (b - 1), t * (t - 1)), q(2 * r * b, t * (t - 1)), q(r * (r - 1), t * (t - 1))] };
}

const veBlock = (level: Level, rng: Rng): Draft => (level === 1 ? veL1(rng) : level === 2 ? veL2(rng) : veL3(rng));

// ===========================================================================
// varianz-einsatz-faktor

/** Auszahlung A: drei Werte a, a+k, a+2k mit Gewichten aus Vierteln/Fünfteln */
function auszahlung(rng: Rng): { d: Dist; a: number; k: number } {
  return retry(() => {
    const a = pick(rng, [0, 0, 1, 2, 3]), k = randInt(rng, 1, 4);
    const w = pick(rng, [[1, 2, 1], [2, 1, 1], [1, 1, 2], [1, 3, 1], [3, 1, 1], [1, 1, 3]]);
    const tot = w[0] + w[1] + w[2];
    const d: Dist = { xs: [a, a + k, a + 2 * k], ps: [q(w[0], tot), q(w[1], tot), q(w[2], tot)] };
    const V = distV(d);
    if (V[1] > 4 || qeq(V, q(0)) || qv(V) > 12) return null;
    return { d, a, k };
  });
}
const dTab = (d: Dist, head: string): Content => tabH(d, (i) => [pcell(d.ps[i], "auto")], { xHead: head, pHead: "P" });

function efL1(rng: Rng): Draft {
  const { d } = auszahlung(rng);
  const e1 = randInt(rng, 1, 3), dd = pick(rng, [1, 2]);
  const e2 = e1 + dd;
  const mu = distE(d);
  const G1 = distAff(d, 1, -e1), G2 = distAff(d, 1, -e2);
  const intro: Content[] = [text(`Bei einem Spiel wird die Auszahlung A (in €) ausgezahlt; der Einsatz wird davon abgezogen. Der Gewinn ist G = A − Einsatz.`), dTab(d, "a in €")];
  const fields = (g: Dist) => text("$E(G)=$", ngq(distE(g), { unit: "€", mistakes: [mq(mu, "Der Einsatz wird abgezogen: Der Gewinn ist kleiner als die Auszahlung.", "Du hast E(A) statt E(G) eingetragen.", "einsatz.vergessen", { tag: "Einsatz vergessen", next: "Ziehe den Einsatz von jeder Auszahlung ab." })] }), "$\\quad V(G)=$", ngq(distV(g), { unit: "€²" }));
  const s1 = { ...step(`Der Einsatz beträgt ${e1} €. Berechne E(G) und V(G).`, [fields(G1)],
    `Der Einsatz ${e1} € wird von jeder Auszahlung abgezogen. Welchen Gewinn ergibt die Auszahlung ${d.xs[0]} €?`, `E(G) = ${qText(distE(G1), "dec")} €, V(G) = ${qText(distV(G1), "dec")} €².`,
    [wl("Gewinn", `G = A − ${e1} €`, eWorked(G1, { name: "G", unit: "€", sty: "dec" })), wl("Varianz", "Abstände zu E(G) quadrieren und mit P gewichten.", vWorked(G1, { name: "G", unit: "€", sty: "dec" }))]),
    hintRetry: `Aus der Auszahlung ${nText(d.xs[0])} € wird mit dem Einsatz ${nText(e1)} € der Gewinn ${nText(d.xs[0])} − ${nText(e1)} = ${nText(d.xs[0] - e1)} €. Rechne so auch die anderen Gewinne.`,
  };
  const s2 = { ...step(`Jetzt beträgt der Einsatz ${e2} €. Berechne E(G) und V(G) erneut.`, [text("$E(G)=$", ngq(distE(G2), { unit: "€", mistakes: [mq(distE(G1), `Der Einsatz ist jetzt ${e2} €, nicht ${e1} €.`, undefined, "einsatz.alt", { tag: "alter Einsatz", next: "Setze den neuen Einsatz in G = A − Einsatz ein." })] }), "$\\quad V(G)=$", ngq(distV(G2), { unit: "€²", mistakes: [mq(q(0), "Die Abstände der Gewinne zu E(G) ändern sich nicht, wenn alle Gewinne um denselben Betrag verschoben werden.", "V ist nicht 0: Die Gewinne streuen weiter.", "einsatz.v-null", { tag: "V = 0", next: "Verschiebe alle Gewinne und berechne die Abstände zu E(G) neu." })] }))],
    `Jetzt beträgt der Einsatz ${e2} €. Was ändert sich an E(G), was bleibt gleich?`, `E(G) = ${qText(distE(G2), "dec")} €, V(G) = ${qText(distV(G2), "dec")} €².`,
    [wl("Gewinn", `G = A − ${e2} €`, eWorked(G2, { name: "G", unit: "€", sty: "dec" })), wl("Varianz", "Abstände zu E(G) quadrieren und mit P gewichten.", vWorked(G2, { name: "G", unit: "€", sty: "dec" }))]),
    hintRetry: `Mit dem Einsatz ${nText(e2)} € wird aus ${nText(d.xs[0])} € der Gewinn ${nText(d.xs[0])} − ${nText(e2)} = ${nText(d.xs[0] - e2)} €. Die Abstände zwischen den Gewinnen bleiben gleich.`,
  };
  const right = `E(G) sinkt um ${dd} €, V(G) bleibt gleich`;
  const wrong = [`E(G) sinkt um ${dd} €, V(G) sinkt ebenfalls um ${dd} €²`, `E(G) bleibt gleich, V(G) sinkt um ${dd} €²`, `E(G) sinkt um ${dd} €, V(G) wird dadurch kleiner`, `E(G) und V(G) bleiben beide gleich`, `E(G) steigt um ${dd} €, V(G) bleibt gleich`];
  const s3 = step(`Wenn der Einsatz um ${dd} € steigt, dann …`, [mcq(rng, { text: right }, sample(rng, wrong, 3).map((w) => ({ text: w, message: "Vergleiche deine beiden Rechnungen: Was hat sich bei E(G), was bei V(G) geändert?" })), 4)],
    `Der Einsatz steigt um ${dd} €. Ändern sich dadurch die Abstände der Gewinne untereinander?`, "Eine Verschiebung ändert den Mittelwert, nicht die Streuung.",
    [wl("Regel", "Wird jeder Wert um b verschoben, verschiebt sich μ um b; die Abstände zu μ bleiben gleich.", tex`E(X+b)=E(X)+b,\qquad V(X+b)=V(X)`)]);
  return { context: "einsatz", intro, steps: [s1, s2, s3] };
}

function efL2(rng: Rng): Draft {
  const { d } = auszahlung(rng);
  const f = pick(rng, [2, 3, 4]);
  const d2 = distAff(d, f, 0);
  const mu = distE(d), V = distV(d), mu2 = distE(d2), V2 = distV(d2);
  const intro: Content[] = [text(`Ein Spiel hat die Auszahlung X (in €) mit der Verteilung unten. Beim neuen Spiel ${f === 2 ? "wird" : "wird"} jede Auszahlung mit ${f} multipliziert; es gibt keinen Einsatz.`), dTab(d, "x in €")];
  const s1 = { ...step(`Berechne E(Y) und V(Y) für die neue Auszahlung Y = ${f}·X mit der Tabelle unten.`,
    [dTab(d2, "y in €"), text("$E(Y)=$", ngq(mu2, { unit: "€", mistakes: [mq(mu, "Das ist E(X). Die neuen Auszahlungen sind größer.", "Du hast mit der alten Tabelle gerechnet.", "faktor.alte-tabelle", { tag: "alte Tabelle", next: "Multipliziere die Werte der neuen Tabelle mit ihren Wahrscheinlichkeiten." })] }), "$\\quad V(Y)=$", ngq(V2, { unit: "€²", mistakes: [mq(qmul(V, q(f)), `Der Faktor ${f} wirkt auf V quadratisch: Die Abstände zu μ werden mit ${f} multipliziert, ihre Quadrate mit ${f * f}.`, "Du hast V nur mit dem Faktor multipliziert, nicht mit seinem Quadrat.", "faktor.nicht-quadriert", { tag: "Faktor nicht quadriert", next: `Multipliziere V(X) mit ${f * f}.` }), mq(V, "Das ist V(X). Die neuen Auszahlungen streuen stärker.", undefined, "faktor.alte-tabelle", { tag: "alte Tabelle", next: "Berechne die Varianz mit den neuen Werten." })] }))],
    `Die neuen Auszahlungen sind ${f}-mal so groß. Welchen Beitrag leistet ${f}·${d.xs[0]} € zu E(Y)?`, `E(Y) = ${qText(mu2, "dec")} €, V(Y) = ${qText(V2, "dec")} €².`,
    [wl("Erwartungswert", "Neue Werte mit P gewichten.", eWorked(d2, { name: "Y", unit: "€", sty: "dec" })), wl("Varianz", "Abstände zu E(Y) quadrieren und mit P gewichten.", vWorked(d2, { name: "Y", unit: "€", sty: "dec" }))]),
    hintRetry: `Aus ${d.xs[0]} € wird ${f}·${d.xs[0]} = ${f * d.xs[0]} €. Gewichte die neuen Werte mit ihren Wahrscheinlichkeiten.`,
  };
  const rightV = `V wird mit ${f * f} multipliziert`;
  const wrongV = [`V wird mit ${f} multipliziert`, `V wird um ${f} größer`, "V bleibt gleich", `V wird mit ${f * f * f} multipliziert`];
  const s2 = step(`Vergleiche V(Y) mit V(X) = ${qText(V, "dec")} €²: Was passiert mit der Varianz?`, [mcq(rng, { text: rightV }, wrongV.map((w) => ({ text: w, message: `Vergleiche ${qText(V2, "dec")} und ${qText(V, "dec")}: Durch welche Zahl teilst du?` })), 4)],
    `Jeder Wert wird mit ${f} multipliziert. Wie ändert sich dadurch jeder Abstand zu E(Y)?`, `V(Y) : V(X) = ${f * f}.`,
    [wl("Verhältnis", "Der Faktor wirkt auf die Abstände, V enthält ihre Quadrate.", tex`V(Y)=V(${f}X)=${f}^{2}\cdot V(X)=${f * f}\cdot ${qTex(V, "dec")}\,\text{€}^{2}=${qTex(V2, "dec")}\,\text{€}^{2}`)]);
  const right3 = `σ wird mit ${f} multipliziert`;
  const s3 = step("Was passiert mit der Standardabweichung?", [mcq(rng, { text: right3 }, [`σ wird mit ${f * f} multipliziert`, `σ wird um ${f} größer`, "σ bleibt gleich"].map((w) => ({ text: w, message: "σ ist die Wurzel aus V. Ziehe die Wurzel aus dem Faktor bei V." })), 4)],
    `Der Faktor ${f} steckt in V. Was wird daraus unter der Wurzel?`, `σ(Y) = ${f} · σ(X).`,
    [wl("Regel", "Die Wurzel aus dem Faktor bei V ist der Faktor bei σ.", tex`\sigma(${f}X)=\sqrt{${f}^{2}\cdot V(X)}=${f}\cdot\sigma(X)`)]);
  return { context: "faktor", intro, steps: [s1, s2, s3] };
}

function efL3(rng: Rng): Draft {
  const m = randInt(rng, 2, 8), sA = randInt(rng, 1, 5), v = sA * sA;
  const f = pick(rng, [2, 3, 4, 5]), e = randInt(rng, 1, 3);
  const EG = f * m - e, VG = f * f * v, SG = f * sA;
  const intro: Content[] = [text(`Für die Auszahlung A (in €) eines Spiels gilt E(A) = ${m} € und V(A) = ${v} €². Beim neuen Spiel wird das ${f}-Fache von A ausgezahlt; der Einsatz beträgt ${e} €. Der Gewinn ist G = ${f}·A − ${e}.`)];
  const s1 = { ...step("Berechne E(G), ohne eine neue Tabelle aufzustellen.", [text("$E(G)=$", ng(EG, { unit: "€", mistakes: [mq(q(f * m), "Der Einsatz wird einmal abgezogen.", "Du hast den Einsatz vergessen.", "einsatz.vergessen", { tag: "Einsatz vergessen", next: "Ziehe den Einsatz einmal ab." }), mq(q(f * (m - e)), `Der Einsatz wird nicht mit ${f} multipliziert: Er wird nur einmal gezahlt.`, "Du hast die Klammer falsch gesetzt: f·(A − e) statt f·A − e.", "einsatz.faktor", { tag: "Einsatz mit Faktor", next: "Rechne f·E(A) und ziehe den Einsatz einmal ab." })] }))],
    `E(A) = ${m} €. Welchen Beitrag leistet das ${f}-Fache, bevor der Einsatz abgezogen wird?`, `E(G) = ${EG} €.`,
    [wl("Erwartungswert", "E(f·A − e) = f·E(A) − e.", tex`E(G)=${f}\cdot E(A)-${e}\,\text{€}=${f}\cdot ${m}\,\text{€}-${e}\,\text{€}=${EG}\,\text{€}`)]),
    hintRetry: `Das ${f}-Fache von E(A) ist ${f}·${m} = ${f * m} €. Ziehe den Einsatz einmal ab.`,
  };
  const s2 = { ...step("Berechne V(G).", [text("$V(G)=$", ng(VG, { unit: "€²", mistakes: [mq(q(f * v), `Der Faktor ${f} wirkt auf V quadratisch.`, "Du hast V nur mit dem Faktor multipliziert.", "faktor.nicht-quadriert", { tag: "Faktor nicht quadriert", next: `Multipliziere V(A) mit ${f * f}.` }), mq(q(f * f * v - e), "Der Einsatz verschiebt nur; V ändert sich dadurch nicht.", "Du hast den Einsatz von V abgezogen.", "einsatz.in-v", { tag: "Einsatz in V", next: "Lass den Einsatz bei der Varianz außer Acht." }), mq(q(v), "Das ist V(A). Die Auszahlung wurde aufgestockt.", undefined, "faktor.alt", { tag: "alte Varianz", next: `Multipliziere V(A) mit ${f * f}.` })] }))],
    `Der Einsatz ${e} € verschiebt alle Werte gleich. Wie wirkt der Faktor ${f} auf die Abstände?`, `V(G) = ${VG} €².`,
    [wl("Varianz", "V(f·A − e) = f² · V(A); die Verschiebung ändert nichts.", tex`V(G)=${f}^{2}\cdot V(A)=${f * f}\cdot ${v}\,\text{€}^{2}=${VG}\,\text{€}^{2}`)]),
    hintRetry: `Der Faktor ${f} wirkt auf die Abstände: ${f}² · V(A) = ${f * f} · ${v} €². Der Einsatz verschiebt nur und zählt hier nicht.`,
  };
  const s3 = { ...step("Berechne σ(G).", [text("$\\sigma(G)=$", ng(SG, { unit: "€", mistakes: [mq(q(VG), "Das ist V(G). σ ist die Wurzel daraus.", "Du hast die Varianz statt der Standardabweichung eingetragen.", "varianz.v-statt-sigma", { tag: "V statt σ" })] }))],
    `Der Faktor ${f} steht auch in der Varianz. Was wird aus ihm, wenn du die Wurzel ziehst?`, `σ(G) = ${SG} €.`,
    [wl("Standardabweichung", "Wurzel aus V(G), mit Einheit.", tex`\sigma(G)=\sqrt{${VG}\,\text{€}^{2}}=${SG}\,\text{€}`)]),
    hintRetry: `Welche Zahl zum Quadrat ergibt ${VG}? Die Einheit €² wird dabei zu €.`,
  };
  return { context: "aufstocken", intro, steps: [s1, s2, s3] };
}

const efBlock = (level: Level, rng: Rng): Draft => (level === 1 ? efL1(rng) : level === 2 ? efL2(rng) : efL3(rng));

// ===========================================================================
// varianz-summe-wiederholungen

interface Ctx2 { sym: string; unit: string; once: string; many: (n: number) => string }
const SUMCTX: Ctx2[] = [
  { sym: "S", unit: "€", once: "Ein Glücksrad", many: (n) => `${n}-mal gedreht` },
  { sym: "S", unit: "€", once: "Ein Spielautomat", many: (n) => `${n}-mal gespielt` },
  { sym: "S", unit: "€", once: "Eine Losbude", many: (n) => `${n} Lose gezogen` },
];

function svL1(rng: Rng): Draft {
  const c = pick(rng, SUMCTX);
  const n = pick(rng, [2, 2, 3]);
  const a = pick(rng, [0, 0, 1, 2]), dd = randInt(rng, 1, 4), pt = randInt(rng, 1, 9);
  const p = q(pt, 10);
  const b = a + dd;
  const X: Dist = { xs: [a, b], ps: [qsub(q(1), p), p] };
  const bin = binomDist(n, p);
  const S: Dist = { xs: bin.xs.map((k) => n * a + k * dd), ps: bin.ps };
  const muX = distE(X), VX = distV(X), muS = distE(S), VS = distV(S);
  const times = n === 2 ? "zweimal" : "dreimal";
  const intro: Content[] = [text(`${c.once} zahlt ${a} € mit der Wahrscheinlichkeit ${qText(X.ps[0], "dec")} und ${b} € mit der Wahrscheinlichkeit ${qText(p, "dec")} aus. Es wird ${times} unabhängig gespielt; S ist die Summe der ${n} Auszahlungen (in €). Für eine einzelne Auszahlung X gilt μ = ${qText(muX, "dec")} € und V(X) = ${qText(VX, "dec")} €².`)];
  const sHints = (k: number): Mistake[] => {
    const base = qmul(qpow(p, k), qpow(qsub(q(1), p), n - k));
    return choose(n, k) > 1 && !qeq(base, S.ps[k]) ? [mq(base, "Die Summe kann auf mehreren Wegen zustande kommen: Zähle die Pfade und multipliziere mit ihrer Anzahl.", undefined, "summe.pfade", { tag: "Pfade nicht gezählt" })] : [];
  };
  const s1 = { ...step("Bestimme die Verteilung von S.", [tabH(S, (i) => [ngq(S.ps[i], { mistakes: sHints(i) })], { xHead: "s in €", pHead: "P(S = s)" })],
    `S = ${S.xs[1]} €: Auf wie vielen Wegen kommt diese Summe zustande?`, `P(S = s): ${S.ps.map((x) => qText(x, "dec")).join("; ")}.`,
    S.xs.map((s, i) => wl(`S = ${s} €`, "Pfade zählen, Wahrscheinlichkeiten der einzelnen Spiele multiplizieren.", `P(S=${s})=${choose(n, i) > 1 ? choose(n, i) + "\\cdot " : ""}${powTex(qTex(p, "dec"), i)}${i > 0 && n - i > 0 ? "\\cdot " : ""}${powTex(qTex(qsub(q(1), p), "dec"), n - i)}=${qTex(S.ps[i], "dec")}`))),
    hintRetry: `Zu S = ${S.xs[1]} € gehören ${choose(n, 1)} Pfade. Zähle die Pfade auch für die anderen Summen.`,
  };
  const s2 = { ...step("Berechne E(S) und V(S).", [tabH(S, (i) => [pcell(S.ps[i], "dec")], { xHead: "s in €", pHead: "P(S = s)" }), text("$E(S)=$", ngq(muS, { unit: "€", mistakes: [mq(muX, "Das ist μ für ein einzelnes Spiel. S ist die Summe aus mehreren Spielen.", undefined, "summe.einzel", { tag: "ein Spiel" })] }), "$\\quad V(S)=$", ngq(VS, { unit: "€²", mistakes: [mq(VX, "Das ist V für ein einzelnes Spiel.", undefined, "summe.einzel", { tag: "ein Spiel" })] }))],
    `Welchen Beitrag leistet S = ${S.xs[0]} € zu E(S)?`, `E(S) = ${qText(muS, "dec")} €, V(S) = ${qText(VS, "dec")} €².`,
    [wl("Erwartungswert", "Werte von S mit P gewichten.", eWorked(S, { name: "S", unit: "€", sty: "dec" })), wl("Varianz", "Abstände zu E(S) quadrieren, mit P gewichten.", vWorked(S, { name: "S", unit: "€", sty: "dec" }))]),
    hintRetry: `Der Beitrag von S = ${S.xs[0]} € ist ${S.xs[0]} · ${qText(S.ps[0], "dec")} = ${qText(qmul(q(S.xs[0]), S.ps[0]), "dec")} €. Addiere die Beiträge aller Summen.`,
  };
  const s3 = step(`Vergleiche mit einem einzelnen Spiel: V(S) = ☐ · V(X).`, [text("$V(S)=$", ng(n, { width: 2, mistakes: [mq(q(n * n), "E und V wachsen beide mit der Zahl der Wiederholungen n, nicht mit n².", "Du hast den Faktor quadriert.", "summe.n-quadrat", { tag: "n²" }), mq(q(1), "V(S) ist größer als V(X): mehrere Spiele streuen mehr als eines.", undefined, "summe.eins", { tag: "Faktor 1" })] }), "$\\cdot\\,V(X)=$", ngq(VS, { unit: "€²" }))],
    `V(X) = ${qText(VX, "dec")}, ${n} Spiele: Addieren sich die Varianzen oder multiplizieren sie sich?`, `V(S) = ${n} · V(X) = ${qText(VS, "dec")} €².`,
    [wl("Regel", "Bei unabhängigen Wiederholungen addieren sich die Varianzen.", `V(S)=${Array.from({ length: n }, () => "V(X)").join("+")}=${n}\\cdot ${qTex(VX, "dec")}\\,\\text{€}^{2}=${qTex(VS, "dec")}\\,\\text{€}^{2}`)]);
  return { context: `summe${n} ${SUMCTX.indexOf(c)}`, intro, steps: [s1, s2, s3] };
}

function svL2(rng: Rng): Draft {
  const pv = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]);
  const n = pick(rng, [2, 3, 4, 5]);
  const sh = pick(rng, SHOTS.slice(0, 3));
  const nm = pick(rng, NAMES2);
  const p = q(Math.round(pv * 10), 10);
  const muY = qmul(q(n), p), VY = qmul(q(n), qmul(p, qsub(q(1), p)));
  const sg = Math.sqrt(qv(VY));
  const one = sh.text(nm, nText(pv), 1).replace(/ X ist die Anzahl.*$/, "");
  const intro: Content[] = [text(`${one.replace(/schießt 1-mal auf die Torwand/, "schießt auf die Torwand").replace(/wirft 1 Freiwürfe/, "wirft einen Freiwurf").replace(/wirft 1-mal auf eine Dosenpyramide/, "wirft auf eine Dosenpyramide")} Ein einzelner Versuch hat μ = ${nText(pv)} und V = ${nText(roundTo(pv * (1 - pv), 2))}. Y ist die Zahl der Erfolge bei ${n} unabhängigen Versuchen.`)];
  const s1 = { ...step("Berechne E(Y).", [text("$E(Y)=$", ngq(muY, { mistakes: [mq(p, `Das ist μ eines einzelnen Versuchs. Y zählt ${n} Versuche.`, undefined, "summe.einzel", { tag: "ein Versuch" })] }))],
    `Y zählt ${n} Versuche mit je μ = ${nText(pv)}. Wie oft zählt dieser Wert in E(Y)?`, `E(Y) = ${nText(qv(muY))}.`,
    [wl("Erwartungswert", "Die Erwartungswerte addieren sich.", tex`E(Y)=${n}\cdot ${qTex(p, "dec")}=${qTex(muY, "dec")}`)]),
    hintRetry: `Y zählt ${n} Versuche, jeder mit μ = ${nText(pv)}. Rechne ${n} · ${nText(pv)}.`,
  };
  const s2 = { ...step("Berechne V(Y).", [text("$V(Y)=$", ngq(VY, { mistakes: [mq(qmul(q(n * n), qmul(p, qsub(q(1), p))), "Bei unabhängigen Wiederholungen wächst V mit n, nicht mit n².", "Du hast den Faktor n quadriert.", "summe.n-quadrat", { tag: "n²" })] }))],
    `V eines Versuchs ist ${nText(roundTo(pv * (1 - pv), 2))}. Wie oft addierst du sie bei ${n} Versuchen?`, `V(Y) = ${nText(qv(VY))}.`,
    [wl("Varianz", "Die Varianzen addieren sich.", tex`V(Y)=${n}\cdot ${qTex(qmul(p, qsub(q(1), p)), "dec")}=${qTex(VY, "dec")}`)]),
    hintRetry: `Bei ${n} Versuchen zählst du die Varianz eines Versuchs ${n}-mal, also ${n} · ${nText(roundTo(pv * (1 - pv), 2))}.`,
  };
  const s3 = step("Ergänze die Regeln für n gleiche, unabhängige Versuche.", [{ t: "math", tex: tex`E(Y)=\slot{0}\cdot p,\qquad V(Y)=\slot{1}\cdot p\cdot(1-p)`, slots: [ng(n, { width: 2 }), ng(n, { width: 2 })] }],
    `Es sind ${n} Versuche. Welche Zahl steht in beiden Formeln?`, `Beide Faktoren sind ${n}.`,
    [wl("Regeln", "Aus den Rechnungen oben ergeben sich die Formeln.", tex`E(Y)=n\cdot p,\qquad V(Y)=n\cdot p\cdot(1-p)`)]);
  const s4 = step("Berechne σ(Y) (auf Hundertstel gerundet).", [text("$\\sigma(Y)\\approx$", ng(sg, { round: 2, mistakes: [mq(VY, "Das ist V(Y). σ ist die Wurzel daraus.", "Du hast die Varianz statt der Standardabweichung eingetragen.", "varianz.v-statt-sigma", { tag: "V statt σ" })] }))],
    "Wie viele Stellen nach dem Komma verlangt die Aufgabe? Runde die Wurzel aus V(Y) darauf.", `σ ≈ ${nText(roundTo(sg, 2))}.`,
    [wl("Standardabweichung", "Wurzel aus V, auf Hundertstel runden.", sWorked(VY, { name: "Y", sty: "dec" }, 2))]);
  void sh;
  return { context: `summe-n ${SHOTS.indexOf(sh)}`, intro, steps: [s1, s2, s3, s4] };
}

const MEAS = [
  { what: "Länge eines Bauteils", unit: "mm", art: "die" },
  { what: "Masse eines Päckchens", unit: "g", art: "die" },
  { what: "Dauer eines Laufs", unit: "s", art: "die" },
  { what: "Höhe einer Pflanze", unit: "cm", art: "die" },
];
const FACT: [number, string][] = [[4, "halbiert"], [9, "auf ein Drittel"], [16, "auf ein Viertel"], [25, "auf ein Fünftel"]];

function svL3(rng: Rng): Draft {
  const c = pick(rng, MEAS);
  const { sg, ns, k } = retry(() => {
    const sgm = pick(rng, [1, 2, 3, 4, 6]);
    const ns = sample(rng, [4, 9, 16, 25, 36, 64, 100], 3).sort((a, b) => a - b);
    const kk = pick(rng, [2, 3, 4, 5, 6, 8]);
    const tOk = (v: number) => Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-9;
    if (!ns.every((n) => tOk(sgm / Math.sqrt(n)))) return null;
    if (!tOk(sgm / kk) || sgm / kk < 0.05) return null;
    return { sg: sgm, ns, k: kk };
  });
  const target = sg / k, nNeeded = k * k;
  const intro: Content[] = [text(`Die ${c.what} schwankt von Messung zu Messung mit der Standardabweichung σ = ${sg} ${c.unit}. Aus n unabhängigen Messungen wird der Mittelwert gebildet. Seine Standardabweichung ist $\\frac{\\sigma}{\\sqrt{n}}$.`)];
  const wlsig = (n: number) => tex`\sigma_{\bar{x}}=\frac{\sigma}{\sqrt{n}}=\frac{${sg}\,\text{${c.unit}}}{\sqrt{${n}}}=\frac{${sg}\,\text{${c.unit}}}{${Math.sqrt(n)}}=${nTex(sg / Math.sqrt(n))}\,\text{${c.unit}}`;
  const s1 = { ...step("Berechne die Standardabweichung des Mittelwerts für die drei Anzahlen.",
    [tabV(["n", "Standardabweichung des Mittelwerts"], ns.map((n) => [[String(n)], [ng(sg / Math.sqrt(n), { unit: c.unit, mistakes: [mq(q(Math.round(sg * 1000 / n), 1000), "Die Streuung des Mittels sinkt mit der Wurzel aus n, nicht mit n.", "Du hast durch n statt durch √n geteilt.", "summe.durch-n", { tag: "durch n" })] })]]))],
    `Für n = ${ns[0]}: Welche Wurzel steht im Nenner von σ/√n?`, `σ/√n: ${ns.map((n) => nText(sg / Math.sqrt(n))).join("; ")} ${c.unit}.`,
    ns.map((n) => wl(`n = ${n}`, "$\\sigma$ geteilt durch $\\sqrt{n}$.", wlsig(n)))),
    hintRetry: `Für n = ${ns[0]} ist √${ns[0]} = ${Math.sqrt(ns[0])}. Teile ${sg} durch diese Wurzel.`,
  };
  const s2 = { ...step(`Wie viele Messungen braucht man mindestens, damit die Standardabweichung des Mittelwerts höchstens ${nText(target)} ${c.unit} beträgt?`,
    [text("n = ", ng(nNeeded, { mistakes: [mq(q(k), "Das ist $\\sqrt{n}$. Gesucht ist n selbst.", "Du hast die Gleichung nicht ganz aufgelöst.", "summe.wurzel", { tag: "√n" }), mq(q(Math.round(sg / target * 2)), "", undefined)].filter((m) => m.value !== nNeeded && m.message) }))],
    `Mit σ = ${sg} und Ziel ${nText(target)}: Wie groß muss √n mindestens sein?`, `n = ${nNeeded}.`,
    [wl("Gleichung", "Nach √n umstellen, dann quadrieren.", tex`\frac{${sg}}{\sqrt{n}}\le ${nTex(target)}\;\Rightarrow\;\sqrt{n}\ge\frac{${sg}}{${nTex(target)}}=${k}\;\Rightarrow\;n\ge ${k}^{2}=${nNeeded}`)]),
    hintRetry: `Mit σ = ${sg} und Ziel ${nText(target)} rechnest du ${sg} : ${nText(target)} = ${k}. Quadriere dieses Ergebnis.`,
  };
  const [fm, fw] = pick(rng, FACT);
  const root = Math.sqrt(fm);
  const opts: Opt[] = [{ text: `σ des Mittelwerts wird ${fw}` }];
  const wrongs = [`σ des Mittelwerts wird durch ${fm} geteilt`, `σ des Mittelwerts wird mit ${root} multipliziert`, "σ des Mittelwerts bleibt gleich"].map((w): Opt => ({ text: w, message: "Die Streuung des Mittels sinkt mit √n: Teile durch die Wurzel aus dem Faktor bei n." }));
  const s3 = step(`Man macht ${fm}-mal so viele Messungen. Was passiert mit der Standardabweichung des Mittelwerts?`, [mcq(rng, opts[0], wrongs, 4)],
    "Wie ändert sich $\\sqrt{n}$ in $\\frac{\\sigma}{\\sqrt{n}}$, wenn n mit " + fm + " multipliziert wird?", `√${fm} = ${root}: σ des Mittelwerts wird durch ${root} geteilt.`,
    [wl("Regel", `Mit ${fm}n Messungen wird der Nenner $\\sqrt{${fm}n}=${root}\\cdot\\sqrt{n}$: Die Streuung des Mittels wird durch ${root} geteilt.`, tex`\frac{\sigma}{\sqrt{${fm}\,n}}=\frac{1}{\sqrt{${fm}}}\cdot\frac{\sigma}{\sqrt{n}}=\frac{1}{${root}}\cdot\frac{\sigma}{\sqrt{n}}`)]);
  void utex; void withU; void shuffle; void qdiv; void qsq; void qadd; void isSq; void powTex;
  return { context: `messung ${c.unit}`, intro, steps: [s1, s2, s3] };
}

const svBlock = (level: Level, rng: Rng): Draft => (level === 1 ? svL1(rng) : level === 2 ? svL2(rng) : svL3(rng));

export const k8bVar2: BlockDef[] = [
  { id: "varianz-experiment", levels: ALL, generate: veBlock },
  { id: "varianz-einsatz-faktor", levels: ALL, generate: efBlock },
  { id: "varianz-summe-wiederholungen", levels: ALL, generate: svBlock },
];
