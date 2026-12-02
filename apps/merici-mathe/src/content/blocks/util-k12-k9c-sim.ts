// Jahrgang 12/13 · Kapitel 9 (Datei c): 9.8 Prognosen durch Simulation (ohne Zufallsfunktion in der App).
// binsim-ablauf, binsim-zufallswerte-erzeugen, binsim-intervall-simulation, binsim-vertraeglichkeit-simulation, binsim-nicht-binomial.
// Die Kinder simulieren auf dem eigenen Gerät (GeoGebra, Tabellenkalkulation); die Aufgabe nennt den Auftrag in Worten, keine Befehle.
// Eigene Ergebnisse werden gegen ein Toleranzband aus Binomial-Quantilen geprüft (NumberGap.accept), `answer` ist der exakte Wert.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, choiceOpts, nf, pick, randInt, retry, sample, shuffle, tableOf, text, wl, type MOpt } from "./util-k12-k8";
import { binomRange, binomSigma, roundDec, safeRound, binomCdf } from "./util-k12-k9";
import { dText, dTex, mis, step } from "./util-k12-k9a";
import { balanceOpts, zText, ZROWS, betaTex, betaText, between, meanBand, progInt, propBand, sdBand, sitOf, withinP, xBand, xExact, type Sit } from "./util-k12-k9c";

type Draft = ReturnType<BlockDef["generate"]>;
const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
const ftex = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}");
const fmt = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", ",");
const bDec = (b: number): number => roundDec(b / 100, 4);
const zOfBeta = (beta: number): number => ZROWS.find((r) => r.beta === beta)!.z;
const SIM_BETA = [90, 95, 95.4, 99];

/** Paare (n, p) mit ganzzahligem μ und σ ≥ 4 */
function simPair(rng: Rng, ns: readonly number[], pMin = 0.1, pMax = 0.6, sMin = 4): Sit {
  return sitOf(rng, ns, (n, p) => p >= pMin && p <= pMax && Math.abs(n * p - Math.round(n * p)) < 1e-9 && binomSigma(n, p) >= sMin);
}
const muOf = (s: Sit): number => Math.round(s.n * s.p);
const nWord = (s: Sit): string => `n = ${s.n} und p = ${s.pText.includes("/") ? s.pText : dText(s.p)}`;
const ptex = (s: Sit): string => (s.kind === "dev" ? `\\frac{${s.pText.split("/")[0]}}{${s.pText.split("/")[1]}}` : dTex(s.p));
/** Auftrag in Worten, ohne Befehle */
const orderText = (s: Sit, N: number): string => `Erzeuge ${N} Zufallswerte einer Binomialverteilung mit ${nWord(s)}.`;
// ---- Auswahl-Fragen zum Verständnis (Pool, kein konstantes Ratespiel) ----
interface Concept { q: string; ok: string; bad: string[]; msg: string; hint: (n: number) => string }
const SIM_CONCEPTS: Concept[] = [
  { q: "Wie erhöht man die Genauigkeit der Simulation?", ok: "Man erzeugt deutlich mehr Zufallswerte als vorher.", bad: ["Man rundet alle Ergebnisse noch stärker.", "Man simuliert mit einem kleineren n, weil sich das Ergebnis dann schneller berechnen lässt.", "Man erzeugt deutlich weniger Zufallswerte als vorher.", "Man ändert den Erwartungswert der Verteilung ab.", "Man wertet nur die erste Hälfte der Werte aus."], msg: "Mit mehr Werten schwankt das Ergebnis weniger.", hint: (n) => `Bei n = ${n}: Was ändert sich am Bild, wenn du deutlich mehr Werte erzeugst?` },
  { q: "Warum liefern zwei Durchgänge verschiedene Ergebnisse?", ok: "Bei jedem Durchgang entstehen andere Zufallswerte.", bad: ["Das Programm hat einen Fehler.", "Das Gerät verschiebt die Verteilung bei jedem Durchgang durch Rundung etwas.", "Das Gerät rechnet bei jedem Durchgang etwas falsch.", "Die Binomialverteilung ändert sich bei jedem Durchgang.", "Man hat zwischen den Durchgängen n oder p verändert."], msg: "Die Simulation arbeitet mit Zufall; die Verteilung bleibt gleich.", hint: (n) => `Bei n = ${n}: Was ist bei zwei Durchgängen gleich, was ist jedes Mal neu?` },
  { q: "Wie weit kann das Ergebnis einer Simulation vom exakten Wert abweichen?", ok: "Etwas, vor allem bei nur wenigen Zufallswerten.", bad: ["Immer sehr stark.", "Nur dann, wenn die Wahrscheinlichkeit p genau 0,5 beträgt, sonst nie.", "Gar nicht, denn die Simulation ist ganz exakt.", "Immer um genau zehn Prozent des exakten Werts.", "Nur dann, wenn n und p sehr klein gewählt sind."], msg: "Zufall: Die Abweichung ist klein, aber nicht null.", hint: (n) => `Bei n = ${n}: Wie nah liegt eine einzelne Simulation am exakten Wert?` },
];
const RULE_CONCEPTS = (z: number): Concept[] => [
  { q: `Die Sigma-Regel gibt für das ${z}σ-Intervall etwa ${dText(z === 1 ? 0.683 : z === 2 ? 0.954 : 0.997)} an. Warum stimmt dieser Wert nicht genau mit der exakt berechneten Wahrscheinlichkeit überein?`, ok: "Die Regel ist nur eine Näherung; zudem sind die Grenzen ganze Trefferzahlen.", bad: ["Es gibt keinen Unterschied.", "Die Simulation liefert grundsätzlich größere Werte als jede exakte Rechnung.", "Die Simulation ist falsch, weil sie nur mit Zufallswerten arbeitet.", "Die Regel gilt nur für n = 1000 und sonst gar nicht mehr.", "Es gibt keinen Unterschied, beide liefern immer genau dasselbe."], msg: "Die Sigma-Regel gilt näherungsweise; Abweichungen sind normal.", hint: () => `Beim ${z}σ-Intervall: Woher kommt der kleine Unterschied zur Regel?` },
  { q: "Wie ändert sich die exakte Wahrscheinlichkeit des Intervalls, wenn man die obere Grenze um eine Trefferzahl vergrößert?", ok: "Sie wird größer, weil eine mögliche Trefferzahl dazukommt.", bad: ["Sie halbiert sich.", "Sie ändert sich nicht, weil die Grenze nur der Rand des Intervalls ist.", "Sie wird kleiner, weil das Intervall länger geworden ist.", "Sie bleibt gleich, weil nur die Grenze verschoben wird.", "Sie hängt dann nicht mehr von n und p ab."], msg: "Eine weitere Trefferzahl mit positiver Wahrscheinlichkeit erhöht die Summe.", hint: () => `Beim ${z}σ-Intervall: Welche Trefferzahl kommt an der oberen Grenze hinzu?` },
  { q: "Warum schwankt der Anteil in der Simulation um den exakt berechneten Wert?", ok: "Jeder Durchgang liefert andere Zufallswerte; die Verteilung bleibt gleich.", bad: ["Weil sich μ ändert.", "Die exakte Rechnung gilt nur für sehr kleine Stichproben genau, nicht bei vielen Werten.", "Das Gerät rundet bei jedem Durchgang ein wenig unterschiedlich ab.", "Die exakte Rechnung gilt immer nur für eine einzige Zufallsfolge.", "Von Durchgang zu Durchgang ändert sich der Wert μ jedes Mal etwas."], msg: "Die Simulation arbeitet mit Zufall; die Wahrscheinlichkeit bleibt gleich.", hint: (n) => `Bei n = ${n}: Was ist in jedem Durchgang neu, was bleibt fest?` },
];
const MEAN_CONCEPTS = (N1: number, N2: number): Concept[] => [
  { q: `Was passiert, wenn man statt ${N1} nun ${N2} Zufallswerte erzeugt?`, ok: "Der Mittelwert schwankt von Durchgang zu Durchgang weniger um μ.", bad: ["Er schwankt gleich stark.", "Der Mittelwert schwankt von Durchgang zu Durchgang überhaupt nicht mehr um μ.", "Der Mittelwert schwankt von Durchgang zu Durchgang stärker um μ.", "Der Mittelwert wird größer und liegt dann über μ.", "Der Mittelwert ist dann bei jedem Durchgang genau μ."], msg: "Mit mehr Werten liegt der Mittelwert meist näher an μ.", hint: () => `Vergleiche ${N1} und ${N2} Werte: Wie stark schwankt der Mittelwert um μ?` },
  { q: `Wie ändert sich der Erwartungswert des Mittelwerts, wenn man statt ${N1} nun ${N2} Zufallswerte erzeugt?`, ok: "Er bleibt μ; nur die Schwankung wird kleiner.", bad: ["Er verdoppelt sich.", "Er wird zehnmal so groß, weil zehnmal so viele Werte erzeugt wurden.", "Er wird größer, weil mehr Werte addiert werden.", "Er wird kleiner, weil mehr Werte gemittelt werden.", "Er wird zur Standardabweichung σ der Werte."], msg: "Der Mittelwert vieler Durchgänge liegt immer bei μ.", hint: () => `Bei ${N2} statt ${N1} Werten: Wo bleibt der Mittelwert vieler Durchgänge?` },
  { q: `Wie ändert sich die Streuung der einzelnen Zufallswerte, wenn man statt ${N1} nun ${N2} Werte erzeugt?`, ok: "Sie bleibt etwa gleich: Die Werte streuen weiter um σ.", bad: ["Sie halbiert sich.", "Sie wird kleiner, weil sich die Werte bei mehr Durchgängen gegenseitig ausgleichen.", "Sie wird kleiner, weil es insgesamt mehr Werte gibt.", "Sie wird größer, weil es insgesamt mehr Werte gibt.", "Sie verschwindet ganz, wenn man genug Werte erzeugt."], msg: "Die einzelnen Werte folgen derselben Verteilung, egal wie viele es sind.", hint: () => `Bei ${N2} statt ${N1} Werten: Streuen die einzelnen Werte weiter um σ?` },
];
function conceptStep(rng: Rng, c: Concept, n: number): ReturnType<typeof step> {
  const hint = c.hint(n);
  const opts: MOpt[] = balanceOpts(rng, { text: c.ok, ok: true }, c.bad.map((t) => ({ text: t, ok: false, msg: c.msg })));
  return step(c.q, [choiceOpts(rng, opts)], hint, c.ok, [wl("Antwort", c.ok)]);
}

/** zwei Zahlfelder „von … bis …“ mit Toleranz je Feld; Fehlerwerte μ und σ */
function ivBand(lo: { v: number; lo: number; hi: number }, hi: { v: number; lo: number; hi: number }, unit: string, extraLo: Mistake[] = [], extraHi: Mistake[] = []): Content {
  return text("Prognoseintervall: von ", nf(lo.v, { accept: between(lo.lo, lo.hi), mistakes: extraLo }), " bis ", nf(hi.v, { accept: between(hi.lo, hi.hi), mistakes: extraHi }), ` ${unit}`);
}
const notPrefixSim = (): string => "Das ergibt dein Gerät – die Aufgabe prüft, ob dein Ergebnis in dem Bereich liegt, den man bei dieser Simulation erwarten kann.";

// ===========================================================================
// binsim-ablauf

function ablaufS1(rng: Rng): Draft {
  const n = pick(rng, [100, 150, 200, 250, 400]);
  const p = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]);
  const beta = pick(rng, SIM_BETA);
  const five = rng() < 0.5;
  const cards = [
    "Viele Werte der Zufallsgröße erzeugen",
    "Für wachsendes x den Anteil der Werte in [μ − x; μ + x] bestimmen",
    "Das kleinste x wählen, bei dem der Anteil mindestens β beträgt",
    "Das Prognoseintervall [μ − x; μ + x] angeben",
    ...(five ? ["Das Ergebnis mit einer exakten Rechnung vergleichen"] : []),
  ];
  const order = retry(() => { const o = shuffle(rng, cards.map((_, i) => i)); return o.some((v, i) => v !== i) ? o : null; }); // Anzeige-Reihenfolge: items[j] = cards[order[j]]
  const items = order.map((i) => cards[i]);
  const answer = cards.map((_, i) => order.indexOf(i));
  const swapped = answer.slice(); [swapped[1], swapped[2]] = [swapped[2], swapped[1]];
  const tail = answer.slice(); [tail[2], tail[3]] = [tail[3], tail[2]];
  const mistakes = [
    { order: swapped, message: "Erst den Anteil für verschiedene x bestimmen, dann das kleinste x wählen.", why: "Das kleinste passende x kennt man erst, wenn die Anteile für mehrere x vorliegen.", next: "Was muss vorliegen, bevor man auswählen kann?" },
    { order: tail, message: "Das Intervall kann man erst angeben, wenn x gewählt ist.", why: "Die Grenzen des Intervalls hängen von x ab.", next: "Was braucht man für die Grenzen μ − x und μ + x?" },
  ];
  const intro = [text(`Eine Zufallsgröße X ist binomialverteilt mit n = ${n} und p = ${dText(p)}. Du willst durch Simulation ein Prognoseintervall der Form [μ − x; μ + x] mit der Sicherheit β = ${betaText(beta)} bestimmen.`)];
  const s1 = { ...step("Bringe die Schritte der Simulation in die richtige Reihenfolge.", [{ t: "sort", items, answer, direction: "erster Schritt oben", mistakes }],
    `Bei n = ${n} und p = ${dText(p)}: Was muss vorliegen, bevor du x wählen kannst?`, cards.map((c, i) => `${i + 1}. ${c}`).join(" "),
    [wl("Reihenfolge", "Erst Daten erzeugen, dann die Anteile für wachsendes x, dann das kleinste passende x, dann das Intervall" + (five ? ", zuletzt der Vergleich mit der Rechnung." : "."))]),
    hintRetry: `Zuerst erzeugst du sehr viele Werte der Zufallsgröße, jeder Wert ist ein Durchgang mit allen ${n} Versuchen. Danach bestimmst du für mehrere x den Anteil im Intervall [μ − x; μ + x].` };
  return { intro, steps: [s1], context: `abl1 ${five ? 5 : 4}` };
}

/** Anteilstabelle f(x): aus exakten Anteilen mit Zufallsabweichung, nicht fallend; plateau = ein Wert wie der Vorgänger vor dem Schwellenwert; null, wenn der Versuch nicht passt */
function fTable(rng: Rng, n: number, p: number, beta: number, N: number, plateau: boolean): { xs: number[]; fs: number[]; xStar: number } | null {
  const bd = bDec(beta);
  const xe = xExact(n, p, bd);
  const rows = pick(rng, [4, 5]);
  const x0 = xe - randInt(rng, 1, rows - 2);
  if (x0 < 1) return null;
  const xs = Array.from({ length: rows }, (_, i) => x0 + i);
  const cs: number[] = [];
  xs.forEach((x, i) => {
    let c = Math.round(N * withinP(n, p, x)) + randInt(rng, -3, 3);
    if (i > 0) c = Math.max(c, cs[i - 1]);
    cs.push(Math.min(N, c));
  });
  const idx = cs.findIndex((c) => c / N >= bd - 1e-12);
  if (idx <= 0) return null;
  if (plateau) {
    // Plateau erst nach dem Erreichen von β (am Rand wenige Treffer pro x erwartet)
    if (idx + 1 >= cs.length) return null;
    cs[idx + 1] = cs[idx];
    for (let j = idx + 2; j < cs.length; j++) cs[j] = Math.max(cs[j], cs[j - 1]);
  }
  const fs = cs.map((c) => c / N);
  if (Math.abs(fs[idx] - bd) < 0.008 || Math.abs(fs[idx - 1] - bd) < 0.008) return null;
  return { xs, fs, xStar: xs[idx] };
}
const fTableContent = (xs: number[], fs: number[]): Content => tableOf([["x"], ["Anteil f(x)"]], xs.map((x, i) => [[String(x)], [fmt(fs[i], 3)]]));
const ivPlain = (lo: number, hi: number, unit: string, mu: number, x: number): Content => text("Prognoseintervall: von ", nf(lo, { mistakes: [mis(mu, "Gib die untere Grenze an, nicht μ.", "μ liegt in der Mitte des Intervalls.", "Ziehe x von μ ab."), mis(x, "Gib die untere Grenze an, nicht x.", "x ist der Abstand von μ.", "Ziehe x von μ ab.")].filter((m) => m.value !== lo) }), " bis ", nf(hi, { mistakes: [mis(mu, "Gib die obere Grenze an, nicht μ.", "μ liegt in der Mitte des Intervalls.", "Addiere x zu μ."), mis(x, "Gib die obere Grenze an, nicht x.", "x ist der Abstand von μ.", "Addiere x zu μ.")].filter((m) => m.value !== hi) }), ` ${unit}`);

function ablaufS2(rng: Rng, plateau: boolean): Draft {
  const { n, p, beta, N, tab } = retry(() => {
    const pr = pick(rng, [[100, 0.4], [150, 0.4], [200, 0.25], [250, 0.2], [300, 0.1], [400, 0.1], [120, 0.5], [160, 0.25], [300, 0.2], [180, 0.5]]);
    const b = pick(rng, SIM_BETA);
    const NN = pick(rng, [200, 250, 500]);
    const t = fTable(rng, pr[0], pr[1], b, NN, plateau);
    return t ? { n: pr[0], p: pr[1], beta: b, N: NN, tab: t } : null;
  });
  const mu = Math.round(n * p);
  const { xs, fs, xStar } = tab;
  const intro = [text(`${N} Zufallswerte einer Binomialverteilung mit n = ${n} und p = ${dText(p)} wurden simuliert (μ = ${mu}). Die Tabelle zeigt den Anteil f(x) der Werte im Intervall [μ − x; μ + x].`), fTableContent(xs, fs)];
  const bd = bDec(beta);
  const idx = xs.indexOf(xStar);
  const s1 = { ...step(`Bestimme das kleinste x, bei dem der Anteil mindestens ${dText(bd)} beträgt.`, [text("x = ", nf(xStar, { mistakes: [mis(xStar + 1, `Mit x = ${xStar} ist der Anteil schon mindestens ${dText(bd)}: Gesucht ist das kleinste x.`, "Es wird das erste x gesucht, bei dem β erreicht ist, nicht ein späteres.", "Gehe die Tabelle von oben durch.")].concat(idx > 0 ? [mis(xStar - 1, `Bei x = ${xStar - 1} ist der Anteil noch kleiner als ${dText(bd)}.`, "Das Ziel β ist dort noch nicht erreicht.", "Lies f(x) in der Zeile ab.")] : []) }))],
    `Vergleiche zwei benachbarte Zeilen: Wo springt f(x) von unter ${dText(bd)} auf mindestens ${dText(bd)}?`, `x = ${xStar}`,
    [wl("Tabelle lesen", `Das erste x mit f(x) ≥ ${dText(bd)} ist x = ${xStar} (f = ${fmt(fs[idx], 3)}).`, `f(${xStar})=${ftex(fs[idx], 3)}\\ge ${ftex(bd, 3)}`)]),
    hintRetry: `Vergleiche die Zeilen: Bei x = ${xs[idx - 1]} beträgt der Anteil ${fmt(fs[idx - 1], 3)}. Reicht das für ${dText(bd)}?` };
  const s2 = step("Gib das Prognoseintervall [μ − x; μ + x] an.", [ivPlain(mu - xStar, mu + xStar, "Treffer", mu, xStar)], `μ = ${mu}; wie weit liegt die untere Grenze links, wie weit die obere rechts?`, `[${mu - xStar}; ${mu + xStar}]`,
    [wl("Intervall", "Das Intervall reicht x nach links und rechts von μ.", aligned([`\\mu-x&=${mu}\\,\\text{Treffer}-${xStar}\\,\\text{Treffer}=${mu - xStar}\\,\\text{Treffer}`, `\\mu+x&=${mu}\\,\\text{Treffer}+${xStar}\\,\\text{Treffer}=${mu + xStar}\\,\\text{Treffer}`]))]);
  // Warum nicht x−1 / x+1
  const askBelow = rng() < 0.5;
  const q = askBelow ? `Warum ist x = ${xStar - 1} nicht das gesuchte x?` : `Warum ist nicht x = ${xStar + 1} das gesuchte x?`;
  const fbelow = fs[idx - 1];
  const mk = (t: string, msg: string): MOpt => ({ text: t, ok: false, msg });
  const opts: MOpt[] = askBelow
    ? balanceOpts(rng, { text: `Der Anteil ${fmt(fbelow, 3)} ist kleiner als ${dText(bd)}.`, ok: true }, [mk(`Der Anteil ${fmt(fbelow, 3)} ist größer als ${dText(bd)}.`, "Vergleiche den Anteil mit β in der Tabelle."), mk("Weil x in diesem Fall ungerade sein müsste.", "x kann jede ganze Zahl sein."), mk("Weil das Intervall dann schon zu breit wäre.", "Bei diesem x ist der Anteil noch zu klein, nicht das Intervall zu breit."), mk("Weil x höchstens so groß wie σ sein darf.", "Eine solche Grenze gibt es nicht."), mk("Weil bei diesem x der Anteil nur zufällig zu klein ausgefallen ist und man ihn daher ignoriert.", "Die Tabelle gilt so, wie sie ist.")])
    : balanceOpts(rng, { text: `Schon x = ${xStar} erreicht den Anteil ${dText(bd)}; gesucht ist das kleinste x.`, ok: true }, [mk(`Der Anteil bei x = ${xStar + 1} ist kleiner als ${dText(bd)}, also zu klein.`, "Der Anteil wächst mit x, er wird nicht kleiner."), mk("Weil x höchstens so groß wie σ sein darf, um sicher zu sein.", "Eine solche Grenze gibt es nicht."), mk("Weil ein größeres x immer ein schlechteres Intervall liefert.", "Ein größeres x ist sicherer, aber breiter; gesucht ist das kleinste x, das β erreicht."), mk("Weil x gerade ist.", "Es kommt nur darauf an, ob β erreicht ist."), mk("Weil der Anteil bei x = " + xStar + " größer als β sein müsste, damit man ihn verwenden darf, und das ist hier nicht verlangt.", "Verlangt ist nur: Anteil mindestens β.")]);
  const s3 = step(q, [choiceOpts(rng, opts)], askBelow ? `Vergleiche f(${xStar - 1}) mit ${dText(bd)}: Ist dieser Anteil schon groß genug?` : `Vergleiche f(${xStar}) mit ${dText(bd)}: Erreicht schon dieses x die Sicherheit?`, opts[0].text, [wl("Begründung", opts[0].text)]);
  return { intro, steps: [s1, s2, s3], context: `abl2 ${beta}` };
}
function ablaufS3(rng: Rng): Draft {
  const { n, p, beta, N, tab, pi2 } = retry(() => {
    const pr = pick(rng, [[100, 0.4], [150, 0.4], [200, 0.25], [250, 0.2], [300, 0.2], [400, 0.1], [120, 0.5], [160, 0.25], [180, 0.5]]);
    const b = pick(rng, SIM_BETA);
    const NN = pick(rng, [200, 250, 500]);
    const t = fTable(rng, pr[0], pr[1], b, NN, true);
    const q = progInt(pr[0], pr[1], zOfBeta(b));
    return t && q ? { n: pr[0], p: pr[1], beta: b, N: NN, tab: t, pi2: q } : null;
  });
  const mu = Math.round(n * p);
  const sg = binomSigma(n, p);
  const { xs, fs, xStar } = tab;
  const bd = bDec(beta);
  const intro = [text(`${N} Zufallswerte einer Binomialverteilung mit n = ${n} und p = ${dText(p)} wurden simuliert (μ = ${mu}, σ = ${fmt(sg, 2)}). Die Tabelle zeigt den Anteil f(x) der Werte im Intervall [μ − x; μ + x].`), fTableContent(xs, fs)];
  const idx = xs.indexOf(xStar);
  const s1 = { ...step(`Bestimme das kleinste x mit f(x) ≥ ${dText(bd)}.`, [text("x = ", nf(xStar, { mistakes: [mis(xStar + 1, `Mit x = ${xStar} ist der Anteil schon mindestens ${dText(bd)}: Gesucht ist das kleinste x.`, "Es wird das erste x gesucht, bei dem β erreicht ist.", "Gehe die Tabelle von oben durch.")] }))],
    `Gehe die Spalte f(x) von oben durch: In welcher ersten Zeile ist der Anteil mindestens ${dText(bd)}? Bei gleichen Werten in mehreren Zeilen zählt das kleinste x.`, `x = ${xStar}`,
    [wl("Tabelle lesen", `Das erste x mit f(x) ≥ ${dText(bd)} ist x = ${xStar}.`, `f(${xStar})=${ftex(fs[idx], 3)}\\ge ${ftex(bd, 3)}`)]),
    hintRetry: `Vergleiche die Zeilen: Bei x = ${xs[idx - 1]} beträgt der Anteil ${fmt(fs[idx - 1], 3)}. Reicht das für ${dText(bd)}?` };
  const s2 = step("Gib das Prognoseintervall [μ − x; μ + x] an.", [ivPlain(mu - xStar, mu + xStar, "Treffer", mu, xStar)], `μ = ${mu}; wie weit liegt die untere Grenze links, wie weit die obere rechts?`, `[${mu - xStar}; ${mu + xStar}]`,
    [wl("Intervall", "Das Intervall reicht x nach links und rechts von μ.", aligned([`\\mu-x&=${mu}\\,\\text{Treffer}-${xStar}\\,\\text{Treffer}=${mu - xStar}\\,\\text{Treffer}`, `\\mu+x&=${mu}\\,\\text{Treffer}+${xStar}\\,\\text{Treffer}=${mu + xStar}\\,\\text{Treffer}`]))]);
  const xs2 = Math.min(mu - pi2.lo, pi2.hi - mu);
  const rel = xs2 < xStar ? 0 : xs2 > xStar ? 1 : 2; // 0: σ-Intervall schmaler, 1: breiter, 2: gleich
  const labels = ["schmaler", "breiter", "gleich breit"];
  const s3 = step(`Das ${zText(zOfBeta(beta))}σ-Intervall ist [${pi2.lo}; ${pi2.hi}]. Im Vergleich zu deinem Intervall ist es …`, [choiceFixed(labels, [rel], Object.fromEntries(labels.map((_, i) => [i, "Vergleiche die Längen: Wie weit reichen beide Intervalle von μ?"]).filter((_, i) => i !== rel)))],
    `Dein Intervall reicht ${xStar} Treffer von μ. Wie weit reicht das angegebene σ-Intervall?`, labels[rel],
    [wl("Vergleich", `Das ${zText(zOfBeta(beta))}σ-Intervall reicht ${xs2} von μ, dein Intervall ${xStar}.`, `${xs2}\\,\\text{Treffer}${rel === 0 ? "<" : rel === 1 ? ">" : "="}${xStar}\\,\\text{Treffer}`)]);
  return { intro, steps: [s1, s2, s3], context: `abl3 ${beta}` };
}
export const ablaufBlock: BlockDef = blk("binsim-ablauf", (level, rng) => (level === 1 ? ablaufS1(rng) : level === 2 ? ablaufS2(rng, false) : ablaufS3(rng)));

// ===========================================================================
// binsim-zufallswerte-erzeugen

function anteilStep(rng: Rng, s: Sit, N: number, lo: number, hi: number, P: number, z: number): ReturnType<typeof step>[] {
  const bandP = propBand(N, P);
  const bd = z === 1 ? 0.683 : z === 2 ? 0.954 : 0.997;
  const bands: MOpt[] = [
    { text: "von 0,00 bis 0,30", ok: false, msg: "Das Intervall ist ziemlich breit: Der Anteil ist deutlich größer." },
    { text: "von 0,60 bis 0,85", ok: P >= 0.6 && P <= 0.85, msg: P > 0.85 ? "Das Intervall reicht weiter als 1σ: Es liegen noch mehr Werte darin." : "Prüfe, wie viele Werte im 1σ-Intervall liegen." },
    { text: "von 0,85 bis 1,00", ok: P > 0.85, msg: P < 0.6 ? "Das Intervall ist nicht so breit." : "Das Intervall reicht nur bis 1σ: Es liegen weniger Werte darin." },
    { text: `genau ${dText(bd)} (Sigma-Regel)`, ok: false, msg: "Eine Simulation liefert nie genau einen vorhergesagten Wert; sie schwankt." },
  ];
  const s1 = step(`Schätze vorher: Wie groß wird der Anteil der Werte im Intervall [${lo}; ${hi}] etwa sein?`, [choiceOpts(rng, bands)], `Die Sigma-Regel gilt nur ungefähr, eine Simulation schwankt darum. In welchem Bereich liegt der Anteil dann?`, P > 0.85 ? "von 0,85 bis 1,00" : "von 0,60 bis 0,85",
    [wl("Sigma-Regel", `Das ${z}σ-Intervall enthält etwa ${z === 1 ? "68" : z === 2 ? "95" : "99,7"} % der Werte.`, `P(${lo}\\le X\\le ${hi})\\approx ${z === 1 ? "0{,}68" : z === 2 ? "0{,}95" : "0{,}997"}`)]);
  const mi: Mistake[] = [mis(roundDec(P * 100, 0), "Das ist eine Angabe in Prozent. Gib den Anteil als Dezimalzahl an (z. B. 0,73).", "Ein Anteil liegt zwischen 0 und 1.", "Teile durch 100.")];
  const s2 = step(`${orderText(s, N)} Bestimme den Anteil der Werte im Intervall [${lo}; ${hi}], als Dezimalzahl.`, [text("Anteil = ", nf(P, { accept: between(bandP.lo, bandP.hi), mistakes: mi }))],
    `Zähle die Werte zwischen ${lo} und ${hi} und teile durch ${N}.`, `Anteil ≈ ${fmt(P, 3)}`,
    [wl("Auswertung", "Anzahl der Werte im Intervall durch die Zahl aller Werte teilen; das Ergebnis schwankt von Durchgang zu Durchgang.", `\\text{Anteil}=\\frac{\\text{Zahl der Werte in }[${lo};\\ ${hi}]}{${N}}\\approx ${ftex(P, 2)}`),
      wl("Exakter Wert", "Zum Vergleich: die Wahrscheinlichkeit.", `P(${lo}\\le X\\le ${hi})\\approx ${ftex(P, 3)}`)]);
  void notPrefixSim;
  return [s1, s2];
}
function zufS1(rng: Rng, z: number): { intro: Content[]; steps: ReturnType<typeof step>[]; ctx: string; N: number; n: number } {
  const { s, pi, N, P } = retry(() => {
    const ss = simPair(rng, [100, 120, 150, 160, 180, 200, 240, 250, 300, 400]);
    const p = progInt(ss.n, ss.p, z, z === 1);
    if (!p) return null;
    const NN = pick(rng, [100, 200, 500]);
    const PP = binomRange(p.n, p.p, p.lo, p.hi);
    return (z === 1 ? PP >= 0.62 && PP <= 0.84 : PP > 0.87 && PP < 0.9995) ? { s: ss, pi: p, N: NN, P: PP } : null;
  });
  const steps = anteilStep(rng, s, N, pi.lo, pi.hi, P, z);
  const intro = [text(`${s.lead} ${s.xDef} Das ${z}σ-Intervall um den Erwartungswert ist [${pi.lo}; ${pi.hi}].`)];
  return { intro, steps, ctx: `zuf ${s.id} z=${z}`, N, n: s.n };
}
function zufStufe1(rng: Rng): Draft {
  const { intro, steps, ctx, n } = zufS1(rng, pick(rng, [1, 2]));
  // Deutung als dritter Schritt
  const c = SIM_CONCEPTS[randInt(rng, 0, 2)];
  return { intro, steps: [...steps, conceptStep(rng, c, n)], context: ctx };
}
function zufStufe2(rng: Rng): Draft {
  const { s, N } = retry(() => ({ s: simPair(rng, [100, 120, 150, 160, 180, 200, 240, 250, 300, 400]), N: pick(rng, [100, 200, 500]) }));
  const mu = muOf(s), sg = binomSigma(s.n, s.p);
  const band = meanBand(mu, sg, N);
  const intro = [text(`${s.lead} ${s.xDef}`)];
  const s1 = step(`${orderText(s, N)} Bestimme den Mittelwert der ${N} Werte. Runde auf Zehntel.`, [text("Mittelwert = ", nf(mu, { accept: between(band.lo, band.hi), mistakes: [mis(roundDec(sg, 1), "Das ist die Streuung σ. Gefragt ist der Mittelwert der Werte.", "Der Mittelwert liegt in der Nähe von μ = n · p.", "Vergleiche mit n · p.")] }))],
    `Addiere die ${N} Werte und teile die Summe durch ${N}.`, `Mittelwert ≈ ${dText(mu)}`,
    [wl("Auswertung", "Der Mittelwert vieler Zufallswerte liegt nahe am Erwartungswert.", `\\mu=n\\cdot p=${s.n}\\cdot ${ptex(s)}=${dTex(mu)}\\,\\text{Treffer}`), wl("Streuung des Mittelwerts", "Das Ergebnis schwankt von Durchgang zu Durchgang etwas um μ.")]);
  const N2 = N * 10;
  const mc = pick(rng, MEAN_CONCEPTS(N, N2));
  return { intro, steps: [s1, conceptStep(rng, mc, s.n)], context: `zuf2 ${s.id}` };
}
function zufStufe3(rng: Rng): Draft {
  const z = pick(rng, [1, 2, 3]);
  const { intro, steps, ctx, n } = zufS1(rng, z);
  const rule = pick(rng, RULE_CONCEPTS(z));
  const c1 = pick(rng, SIM_CONCEPTS);
  return { intro, steps: [...steps, conceptStep(rng, rule, n), conceptStep(rng, c1, n)], context: ctx };
}
export const zufallswerteBlock: BlockDef = blk("binsim-zufallswerte-erzeugen", (level, rng) => (level === 1 ? zufStufe1(rng) : level === 2 ? zufStufe2(rng) : zufStufe3(rng)));

// ===========================================================================
// binsim-intervall-simulation

const zStr = (beta: number): string => String(zOfBeta(beta)).replace(".", ",");
function intSimSetup(rng: Rng, N: number, tight = true): { s: Sit; beta: number; xe: number; band: { lo: number; hi: number }; sg: number } {
  return retry(() => {
    const s = simPair(rng, [100, 120, 150, 160, 180, 200, 240, 250, 300, 400, 500], 0.1, 0.5, 5);
    const beta = pick(rng, SIM_BETA);
    const bd = bDec(beta);
    const xe = xExact(s.n, s.p, bd);
    const band = xBand(s.n, s.p, bd, N);
    const sg = binomSigma(s.n, s.p);
    if (band.hi - band.lo > (tight ? 6 : 7) || xe < band.lo || xe > band.hi) return null;
    if (Math.abs(sg - xe) <= band.hi - band.lo + 1 && sg >= band.lo - 1 && sg <= band.hi + 1) return null; // σ als falsches x muss außerhalb liegen
    return { s, beta, xe, band, sg };
  });
}
function intSimSteps(_rng: Rng, s: Sit, beta: number, xe: number, band: { lo: number; hi: number }, sg: number, N: number, withMu: boolean): ReturnType<typeof step>[] {
  const mu = muOf(s);
  const out: ReturnType<typeof step>[] = [];
  if (withMu) out.push(step("Bestimme den Erwartungswert μ.", [text("μ = ", nf(mu, { unit: s.unit }))], `Setze n = ${s.n} und p = ${s.pText} in μ = n · p ein.`, `μ = ${mu}`, [wl("Erwartungswert", "Erwartungswert einer Binomialverteilung.", `\\mu=n\\cdot p=${s.n}\\cdot ${ptex(s)}=${dTex(mu)}\\,\\text{${s.unit}}`)]));
  const bd = bDec(beta);
  out.push(step(`${orderText(s, N)} Bestimme das kleinste x, für das mindestens ${betaText(beta)} der Werte im Intervall [μ − x; μ + x] liegen.`, [text("x = ", nf(xe, { accept: between(band.lo, band.hi), mistakes: [mis(roundDec(sg, 1), "σ ist nicht das gesuchte x: Das Intervall muss mindestens " + betaText(beta) + " der Werte enthalten.", "σ ist die Streuung; x ergibt sich aus dem verlangten Anteil.", "Erhöhe x, bis der Anteil β erreicht.")] }))],
    `Bei n = ${s.n} und p = ${s.pText}: Wie verändert sich der Anteil im Intervall [μ − x; μ + x], wenn x wächst?`, `x ≈ ${xe}`,
    [wl("Probieren", "Für wachsendes x den Anteil der Werte im Intervall bestimmen, bis β erreicht ist.", `\\text{Anteil}(x)\\ge ${ftex(bd, 3)}\\;\\Rightarrow\\;x\\approx ${xe}`)]));
  return out;
}
function ivStep(s: Sit, xe: number, band: { lo: number; hi: number }): ReturnType<typeof step> {
  const mu = muOf(s);
  const mi = (v: number, msg: string): Mistake[] => [mis(mu, msg, "μ liegt in der Mitte des Intervalls.", `Gehe x von μ aus nach links und rechts.`)].filter((m) => m.value !== v);
  const fieldsLo = { v: mu - xe, lo: mu - band.hi, hi: mu - band.lo }, fieldsHi = { v: mu + xe, lo: mu + band.lo, hi: mu + band.hi };
  return step("Gib das Prognoseintervall [μ − x; μ + x] an.", [ivBand(fieldsLo, fieldsHi, "Treffer", mi(fieldsLo.v, "Gib die untere Grenze an, nicht μ."), mi(fieldsHi.v, "Gib die obere Grenze an, nicht μ."))], `Von μ aus je x nach links und rechts. μ folgt aus n = ${s.n} und p = ${s.pText}.`, `[${mu - xe}; ${mu + xe}]`,
    [wl("Intervall", "Das Intervall reicht x nach links und rechts von μ.", aligned([`\\mu-x&\\approx ${mu - xe}\\,\\text{Treffer}`, `\\mu+x&\\approx ${mu + xe}\\,\\text{Treffer}`]))]);
}
function isimStufe1(rng: Rng): Draft {
  const N = 500;
  const { s, beta, xe, band, sg } = intSimSetup(rng, N);
  const intro = [text(`${s.lead} ${s.xDef} Du ermittelst durch Simulation ein ${betaText(beta)}-Prognoseintervall.`)];
  const [s1, s2] = intSimSteps(rng, s, beta, xe, band, sg, N, true);
  const s3 = ivStep(s, xe, band);
  return { intro, steps: [s1, s2, s3], context: `isim1 ${s.id} ${beta}` };
}
function isimStufe2(rng: Rng): Draft {
  const N = pick(rng, [500, 1000]);
  const { s, beta, xe, band, sg } = retry(() => { const st = intSimSetup(rng, N); return safeRound(zOfBeta(st.beta) * st.sg, 1, [roundDec(zOfBeta(st.beta) * roundDec(st.sg, 2), 1)]) ? st : null; });
  const intro = [text(`${s.lead} ${s.xDef} Du ermittelst durch Simulation ein ${betaText(beta)}-Prognoseintervall.`)];
  const [x] = intSimSteps(rng, s, beta, xe, band, sg, N, false);
  const s2 = ivStep(s, xe, band);
  const z = zOfBeta(beta);
  const zs = roundDec(z * sg, 1);
  const s3 = { ...step(`Zum Vergleich: Berechne ${zStr(beta)} · σ. Runde auf Zehntel.`, [text(`${zStr(beta)} · σ = `, nf(z * sg, { round: 1, mistakes: [mis(roundDec(sg, 1), "Es fehlt der Faktor " + zStr(beta) + ".", "Das Prognoseintervall reicht z · σ von μ weg.", "Multipliziere σ mit z.")].filter((m) => roundDec(m.value, 1) !== zs) }))],
    `Setze n = ${s.n} und p = ${s.pText} in σ = √(n · p · (1 − p)) ein, dann mal ${zStr(beta)}.`, `${zStr(beta)} · σ ≈ ${fmt(z * sg, 1)}`,
    [wl("Sigma-Regel", "Zum Vergleich mit dem Ergebnis der Simulation.", `\\sigma=\\sqrt{${s.n}\\cdot ${ptex(s)}\\cdot ${s.kind === "dev" ? "(1-" + ptex(s) + ")" : dTex(1 - s.p)}}\\approx ${ftex(sg, 2)}\\,\\text{Treffer}`),
      wl("Faktor", "z mal σ.", `${zStr(beta).replace(",", "{,}")}\\cdot ${ftex(sg, 2)}\\,\\text{Treffer}\\approx ${ftex(z * sg, 1)}\\,\\text{Treffer}`)]),
    hintRetry: `Rechne zuerst σ ≈ ${fmt(sg, 2)}. Multipliziere σ dann mit ${zStr(beta)}.` };
  return { intro, steps: [x, s2, s3], context: `isim2 ${s.id} ${beta}` };
}
function isimStufe3(rng: Rng): Draft {
  const N = pick(rng, [500, 1000]);
  const { s, beta, xe, band, sg, xp, P, cHi, cLo, derived } = retry(() => {
    const st = intSimSetup(rng, N, false);
    const mu0 = muOf(st.s);
    const off = pick(rng, [-3, -2, 2, 3]);
    const xq = st.xe + off;
    const l = mu0 - xq, h = mu0 + xq;
    if (xq < 2 || l < 2 || h > st.s.n) return null;
    const PP = binomRange(st.s.n, st.s.p, l, h);
    const ch = binomCdf(st.s.n, st.s.p, h), cl0 = binomCdf(st.s.n, st.s.p, l - 1);
    const dv = (roundDec(ch, 4) - roundDec(cl0, 4)) * 100;
    return safeRound(PP * 100, 1, [dv]) ? { ...st, xp: xq, P: PP, cHi: ch, cLo: cl0, derived: dv } : null;
  });
  void derived;
  const mu = muOf(s);
  const lo = mu - xp, hi = mu + xp;
  const intro = [text(`${s.lead} ${s.xDef} Du ermittelst durch Simulation ein ${betaText(beta)}-Prognoseintervall.`)];
  const [x] = intSimSteps(rng, s, beta, xe, band, sg, N, false);
  const concept = conceptStep(rng, pick(rng, SIM_CONCEPTS), s.n);
  const noShift = binomRange(s.n, s.p, lo + 1, hi) * 100;
  const mi: Mistake[] = [mis(roundDec(noShift, 1), `Die ${lo} gehört zum Intervall: Es müssen alle Werte bis ${lo - 1} abgezogen werden.`, "Es fehlt die untere Grenze selbst.", "Welche Werte gehören nicht mehr zum Intervall?")].filter((m) => roundDec(m.value, 1) !== roundDec(P * 100, 1));
  const bd = bDec(beta);
  const s3 = { ...step(`Prüfe mit einer genauen Rechnung ein anderes Intervall: Berechne P(${lo} ≤ X ≤ ${hi}). Runde auf Zehntel Prozent.`, [text(`P(${lo} ≤ X ≤ ${hi}) = `, nf(P * 100, { round: 1, unit: "%", mistakes: mi }))],
    `Welche Trefferzahlen unterhalb von ${lo} gehören nicht mehr zum Intervall?`, `P ≈ ${fmt(P * 100, 1)} %`,
    [wl("Differenz", `Bis ${hi} summieren und die Werte bis ${lo - 1} abziehen.`, `P(${lo}\\le X\\le ${hi})=P(X\\le ${hi})-P(X\\le ${lo - 1})`), wl("Rechnen", "Mit dem Rechner.", `\\approx ${ftex(cHi, 4)}-${ftex(cLo, 4)}\\approx ${ftex(P * 100, 1)}\\,\\%`),
      wl("Vergleich mit β", `Das Intervall ${P >= bd ? "erreicht" : "verfehlt"} die Sicherheit ${betaText(beta)}.`, `${ftex(P * 100, 1)}\\,\\%${P >= bd ? "\\ge" : "<"}${betaTex(beta)}`)]),
    hintRetry: `Summiere zuerst bis ${hi}: P(X ≤ ${hi}) ≈ ${fmt(cHi, 4)}. Davon ziehst du die Werte bis ${lo - 1} ab.` };
  return { intro, steps: [x, concept, s3], context: `isim3 ${s.id} ${beta}` };
}
export const intervallSimBlock: BlockDef = blk("binsim-intervall-simulation", (level, rng) => (level === 1 ? isimStufe1(rng) : level === 2 ? isimStufe2(rng) : isimStufe3(rng)));

// ===========================================================================
// binsim-vertraeglichkeit-simulation

function verdictOpts(inside: boolean, kText: string, iv: string): MOpt[] {
  const inn = `${kText} liegt innerhalb des Intervalls${iv}`, out = `${kText} liegt außerhalb des Intervalls${iv}`;
  return [
    { text: `${inn}; p ist verträglich.`, ok: inside, msg: "Vergleiche k noch einmal mit den Grenzen." },
    { text: `${inn}; p ist nicht verträglich.`, ok: false, msg: "Liegt k im Intervall, spricht das Ergebnis nicht gegen p." },
    { text: `${out}; p ist verträglich.`, ok: false, msg: "Liegt k außerhalb des Intervalls, ist p nicht verträglich." },
    { text: `${out}; p ist nicht verträglich.`, ok: !inside, msg: "Vergleiche k noch einmal mit den Grenzen." },
  ];
}
function vsimSetup(rng: Rng, N: number, betas: readonly number[] = SIM_BETA): { s: Sit; beta: number; xe: number; band: { lo: number; hi: number }; mu: number; sg: number } {
  return retry(() => {
    const s = simPair(rng, [100, 120, 150, 180, 200, 240, 250, 300, 400], 0.15, 0.6, 5);
    const beta = pick(rng, betas);
    const bd = bDec(beta);
    const xe = xExact(s.n, s.p, bd);
    const band = xBand(s.n, s.p, bd, N);
    return band.hi - band.lo <= 6 && xe >= band.lo && xe <= band.hi ? { s, beta, xe, band, mu: muOf(s), sg: binomSigma(s.n, s.p) } : null;
  });
}
function vsimStufe1(rng: Rng): Draft {
  const inside = rng() < 0.5;
  const { s, beta, xe, mu } = vsimSetup(rng, 500);
  const k = retry(() => {
    const d = inside ? randInt(rng, 0, Math.max(0, xe - 2)) : xe + randInt(rng, 2, 6);
    const sign = rng() < 0.5 ? 1 : -1;
    const kk = mu + sign * d;
    return kk >= 0 && kk <= s.n && (Math.abs(kk - mu) <= xe) === inside ? kk : null;
  });
  const lo = mu - xe, hi = mu + xe;
  const intro = [text(`${s.lead} ${s.xDef} Eine Simulation liefert für β = ${betaText(beta)} das Prognoseintervall [${lo}; ${hi}]. Bei einer Stichprobe wird X = ${k} beobachtet.`)];
  const dev = Math.abs(k - mu);
  const s1 = step("Um wie viele Treffer weicht X = " + k + " vom Erwartungswert μ = " + mu + " ab?", [text("Abweichung = ", nf(dev, { unit: "Treffer", mistakes: [mis(k, "Das ist die Trefferzahl selbst. Gefragt ist der Abstand zu μ.", "Der Abstand ist die Differenz zu μ.", "Ziehe μ ab und nimm den Betrag.")].filter((m) => m.value !== dev) }))],
    `X = ${k}, μ = ${mu}: Wie groß ist der Abstand ohne Vorzeichen?`, `${dev} Treffer`, [wl("Abstand", "Betrag der Differenz.", `|${k}-${mu}|=${dev}\\,\\text{Treffer}`)]);
  const s2 = step(`Das Intervall reicht ${xe} von μ nach links und rechts. Liegt X im Intervall, und ist p verträglich?`, [choiceOpts(rng, verdictOpts(inside, `${k}`, ` [${lo}; ${hi}]`))], `Vergleiche die Abweichung ${dev} mit der halben Breite ${xe}.`, inside ? "im Intervall, verträglich" : "außerhalb, nicht verträglich",
    [wl("Vergleich", `Abweichung ${dev} gegen halbe Breite ${xe}.`, `${dev}\\,\\text{Treffer}${dev <= xe ? "\\le" : ">"}${xe}\\,\\text{Treffer}`)]);
  return { intro, steps: [s1, s2], context: `vsim1 ${s.id} ${inside}` };
}
function vsimK(rng: Rng, s: Sit, mu: number, xe: number, band: { lo: number; hi: number }, inside: boolean): number {
  return retry(() => {
    const kk = mu + (rng() < 0.5 ? 1 : -1) * (inside ? randInt(rng, 0, Math.max(0, band.lo - 2)) : band.hi + randInt(rng, 2, 6));
    const dd = Math.abs(kk - mu);
    return kk >= 0 && kk <= s.n && (inside ? dd <= band.lo - 2 : dd >= band.hi + 2) ? kk : null;
  });
  void xe;
}
function vsimStufe2(rng: Rng): Draft {
  const inside = rng() < 0.5;
  const N = 500;
  const { s, beta, xe, band, mu } = vsimSetup(rng, N);
  if (band.lo < 2) return vsimStufe2(rng);
  const k = vsimK(rng, s, mu, xe, band, inside);
  const intro = [text(`${s.lead} ${s.xDef} Bei einer Stichprobe wird X = ${k} beobachtet. Prüfe mit β = ${betaText(beta)}, ob die Angabe p = ${s.pText} verträglich ist. Ermittle das Prognoseintervall durch eine Simulation mit ${N} Werten.`)];
  const fieldsLo = { v: mu - xe, lo: mu - band.hi, hi: mu - band.lo }, fieldsHi = { v: mu + xe, lo: mu + band.lo, hi: mu + band.hi };
  const s1 = step(`${orderText(s, N)} Bestimme das kleinste x, für das mindestens ${betaText(beta)} der Werte in [μ − x; μ + x] liegen, und gib das Intervall an.`, [ivBand(fieldsLo, fieldsHi, "Treffer", [mis(mu, "Gib die untere Grenze an, nicht μ.", "μ liegt in der Mitte des Intervalls.", "Ziehe x von μ ab.")], [mis(mu, "Gib die obere Grenze an, nicht μ.", "μ liegt in der Mitte des Intervalls.", "Addiere x zu μ.")])],
    `Erhöhe x ab 1, bis der Anteil in [μ − x; μ + x] mindestens ${betaText(beta)} beträgt.`, `[${mu - xe}; ${mu + xe}]`,
    [wl("Intervall", "Das Intervall reicht x nach links und rechts von μ.", aligned([`\\mu-x&\\approx ${mu - xe}\\,\\text{Treffer}`, `\\mu+x&\\approx ${mu + xe}\\,\\text{Treffer}`]))]);
  const s2 = step("Liegt X im Intervall deiner Simulation, und ist p verträglich?", [choiceOpts(rng, verdictOpts(inside, `${k}`, " deiner Simulation"))], `X = ${k}: Liegt es zwischen den Grenzen deines Intervalls?`, inside ? "im Intervall, verträglich" : "außerhalb, nicht verträglich",
    [wl("Vergleich", `Das Intervall der Simulation ist etwa [${mu - xe}; ${mu + xe}].`, `${k}\\,\\text{Treffer}${inside ? "\\in" : "\\notin"}[${mu - xe};\\ ${mu + xe}]`)]);
  return { intro, steps: [s1, s2], context: `vsim2 ${s.id} ${inside}` };
}
function vsimStufe3(rng: Rng): Draft {
  const N = 500;
  const { s, beta, xe, band, mu } = vsimSetup(rng, N, [95, 95.4, 99]);
  if (band.lo < 2) return vsimStufe3(rng);
  const ks: number[] = [];
  const nIn = pick(rng, [1, 1, 2]);
  const flags = shuffle(rng, [true, ...Array.from({ length: 2 }, (_, i) => i < nIn - 1)]);
  for (const f of flags) {
    for (let t = 0; t < 50; t++) { const kk = vsimK(rng, s, mu, xe, band, f); if (!ks.includes(kk)) { ks.push(kk); break; } }
  }
  if (ks.length !== 3) return vsimStufe3(rng);
  const intro = [text(`${s.lead} ${s.xDef} Drei Messungen ergeben X = ${ks[0]}, X = ${ks[1]} und X = ${ks[2]}. Prüfe mit β = ${betaText(beta)}, welche davon mit der Angabe p = ${s.pText} verträglich sind. Ermittle das Prognoseintervall durch eine Simulation mit ${N} Werten.`)];
  const fieldsLo = { v: mu - xe, lo: mu - band.hi, hi: mu - band.lo }, fieldsHi = { v: mu + xe, lo: mu + band.lo, hi: mu + band.hi };
  const s1 = step(`${orderText(s, N)} Bestimme das Prognoseintervall [μ − x; μ + x] zur Sicherheit ${betaText(beta)}.`, [ivBand(fieldsLo, fieldsHi, "Treffer", [mis(mu, "Gib die untere Grenze an, nicht μ.", "μ liegt in der Mitte des Intervalls.", "Ziehe x von μ ab.")], [mis(mu, "Gib die obere Grenze an, nicht μ.", "μ liegt in der Mitte des Intervalls.", "Addiere x zu μ.")])],
    `Erhöhe x ab 1, bis der Anteil in [μ − x; μ + x] mindestens ${betaText(beta)} beträgt.`, `[${mu - xe}; ${mu + xe}]`,
    [wl("Intervall", "Das Intervall reicht x nach links und rechts von μ.", aligned([`\\mu-x&\\approx ${mu - xe}\\,\\text{Treffer}`, `\\mu+x&\\approx ${mu + xe}\\,\\text{Treffer}`]))]);
  const inner = ks.map((k) => Math.abs(k - mu) <= xe);
  const labels = ks.map((k) => `X = ${k}`);
  const ansIdx = inner.flatMap((v, i) => (v ? [i] : []));
  const mistakes = ks.flatMap((_, i) => (ansIdx.includes(i) ? [{ option: i, message: "Diese Messung liegt im Intervall: p ist dafür verträglich." }] : [{ option: i, message: "Diese Messung liegt außerhalb des Intervalls: p ist dafür nicht verträglich." }]));
  const sel: Content = { t: "choice", options: labels, answer: ansIdx, multiple: true, mistakes };
  const s2 = step("Welche Messungen sind mit p verträglich?", [sel], `Nimm eine der Messungen, etwa ${ks[0]}: Liegt sie zwischen deinen Grenzen?`, ansIdx.map((i) => labels[i]).join(", "),
    [wl("Vergleich", `Das Intervall der Simulation ist etwa [${mu - xe}; ${mu + xe}].`, aligned(ks.map((k, i) => `${k}\\,\\text{Treffer}&${inner[i] ? "\\in" : "\\notin"}[${mu - xe};\\ ${mu + xe}]`)))]);
  return { intro, steps: [s1, s2], context: `vsim3 ${s.id} ${ansIdx.length}` };
}
export const vertraeglichkeitSimBlock: BlockDef = blk("binsim-vertraeglichkeit-simulation", (level, rng) => (level === 1 ? vsimStufe1(rng) : level === 2 ? vsimStufe2(rng) : vsimStufe3(rng)));

// ===========================================================================
// binsim-nicht-binomial

const DIE = { 4: { name: "Tetraeder mit den Zahlen 1 bis 4", pl: "Tetraeder" }, 6: { name: "Würfel", pl: "Würfel" }, 8: { name: "Oktaeder mit den Zahlen 1 bis 8", pl: "Oktaeder" }, 10: { name: "Zehnflächner mit den Zahlen 1 bis 10", pl: "Zehnflächner" }, 12: { name: "Zwölfflächner mit den Zahlen 1 bis 12", pl: "Zwölfflächner" } } as const;
type Sides = 4 | 6 | 8 | 10 | 12;
const dieMean = (m: number, s: number): number => (m * (s + 1)) / 2;
const dieVar = (m: number, s: number): number => (m * (s * s - 1)) / 12;
const dieText = (m: number, s: Sides, N: number): string => `Erzeuge ${N} Werte der Augensumme von ${m} ${s === 6 ? "Würfeln" : s === 4 ? "Tetraedern (Zahlen 1 bis 4)" : s === 8 ? "Oktaedern (Zahlen 1 bis 8)" : s === 10 ? "Zehnflächnern (Zahlen 1 bis 10)" : "Zwölfflächnern (Zahlen 1 bis 12)"}: Jeder Wert ist die Summe von ${m} zufälligen ganzen Zahlen von 1 bis ${s}.`;

const NB_SCEN = [
  { t: (m: number) => `Die Augensumme von ${m} Würfeln`, reason: "Jeder Wurf hat mehr als zwei Ergebnisse; die Summe zählt keine Treffer." },
  { t: () => "Die Zahl der Asse beim Ziehen von 5 Karten aus einem Kartenspiel ohne Zurücklegen", reason: "Die Wahrscheinlichkeit ändert sich von Zug zu Zug; die Züge sind abhängig." },
  { t: () => "Die Zahl der Würfe bis zur ersten Sechs", reason: "Die Zahl der Versuche steht vorher nicht fest." },
  { t: () => "Die Zahl der Sechsen, wenn man einen fairen Würfel und einen gezinkten Würfel nacheinander wirft", reason: "Die Trefferwahrscheinlichkeit ist nicht in jedem Versuch gleich." },
];
const NB_STM: { t: string; ok: boolean; msg?: string }[] = [
  { t: "Die Zahl der Sechsen bei 20 Würfen eines Würfels", ok: true },
  { t: "Die Zahl der Wappen bei 15 Münzwürfen", ok: true },
  { t: "Die Zahl der defekten Teile unter 30 unabhängig geprüften Teilen (jedes mit 4 % Ausschuss)", ok: true },
  { t: "Die Zahl der roten Kugeln bei 8 Zügen mit Zurücklegen aus einer Urne", ok: true },
  { t: "Die Augensumme bei 3 Würfen eines Würfels", ok: false, msg: "Ein Wurf hat sechs mögliche Werte, nicht nur Treffer und Niete." },
  { t: "Die Zahl der Würfe bis zur ersten Sechs", ok: false, msg: "Die Zahl der Versuche steht vorher nicht fest." },
  { t: "Die Augenzahl bei einem einzigen Wurf", ok: false, msg: "Es gibt sechs Ergebnisse, die nicht als Treffer oder Niete zählen." },
  { t: "Die Zahl der roten Kugeln beim Ziehen von 3 aus 10 Kugeln ohne Zurücklegen", ok: false, msg: "Ohne Zurücklegen ändert sich die Wahrscheinlichkeit von Zug zu Zug." },
];
function nbStufe1(rng: Rng): Draft {
  const m = pick(rng, [3, 4, 5]);
  const sc = pick(rng, NB_SCEN);
  const gm = "Prüfe die Voraussetzungen: zwei Ergebnisse je Versuch, gleiche Wahrscheinlichkeit, unabhängig, feste Anzahl.";
  const decoys = ["Die Würfel sind nicht fair.", "Es gibt zu viele Versuche; die Binomialverteilung gilt nur bis n = 30.", "Es ist zu wenig bekannt über die Gegenstände, mit denen gearbeitet wird.", "Die Versuche sind zu schwer zu zählen.", "Die Zahl der möglichen Ergebnisse ist so groß, dass man sie in einer Tabelle gar nicht mehr darstellen kann."];
  const opts: MOpt[] = balanceOpts(rng, { text: sc.reason, ok: true }, [...NB_SCEN.filter((x) => x !== sc).map((x) => x.reason), ...decoys].map((t) => ({ text: t, ok: false, msg: gm })));
  const s1 = step(`Warum ist „${sc.t(m)}“ nicht binomialverteilt?`, [choiceOpts(rng, opts)], `Prüfe die 4 Bedingungen an „${sc.t(m)}“: Welche ist hier nicht erfüllt?`, sc.reason, [wl("Begründung", sc.reason)]);
  const nOk = pick(rng, [1, 2]);
  const oks = sample(rng, NB_STM.filter((x) => x.ok), nOk), bads = sample(rng, NB_STM.filter((x) => !x.ok), 4 - nOk);
  const o2: MOpt[] = [...oks.map((x) => ({ text: x.t, ok: true })), ...bads.map((x) => ({ text: x.t, ok: false, msg: x.msg }))];
  const s2 = step("Für welche Zufallsgrößen gilt die Binomialverteilung?", [choiceOpts(rng, o2, true)], "Die 4 Bedingungen: zwei Ergebnisse, gleiche Wahrscheinlichkeit, unabhängig, feste Anzahl. Welche erfüllen die Beispiele?", "Binomialverteilt: " + oks.map((x) => x.t).join("; "),
    [wl("Voraussetzungen", "Zwei Ergebnisse je Versuch, gleiche Wahrscheinlichkeit, unabhängige Versuche, feste Anzahl n.")]);
  return { steps: [s1, s2], context: `nb1 ${NB_SCEN.indexOf(sc)}` };
}
function nbStufe2(rng: Rng): Draft {
  const m = pick(rng, [2, 3, 4, 5]);
  const sd = pick(rng, [4, 6, 6, 8, 10, 12]) as Sides;
  const N = pick(rng, [200, 500, 1000]);
  const mu = dieMean(m, sd), sg = Math.sqrt(dieVar(m, sd));
  const bm = meanBand(mu, sg, N), bs = sdBand(sg, N);
  const intro = [text(`${dieText(m, sd, N)} Danach wertest du die Liste aus.`)];
  const one = (sd + 1) / 2;
  const s1 = step("Bestimme den Mittelwert der Augensummen. Runde auf Zehntel.", [text("Mittelwert = ", nf(mu, { accept: between(bm.lo, bm.hi), mistakes: [mis(one, `Das ist der Mittelwert eines einzelnen ${DIE[sd].pl}s; hier werden ${m} addiert.`, "Die Augensumme addiert die Zahlen mehrerer Würfe.", `Der Mittelwert der Summe ist das ${m}-Fache des Mittelwerts eines Wurfs.`)] }))],
    `Für ${m} ${DIE[sd].pl}: Was erwartest du pro Wurf, und was dann für alle ${m} zusammen?`, `Mittelwert ≈ ${dText(mu)}`,
    [wl("Erwartung", "Der Mittelwert der Summe ist die Summe der Mittelwerte.", `${m}\\cdot\\frac{${sd}+1}{2}=${dTex(mu)}`)]);
  const s2 = { ...step("Bestimme die Standardabweichung der Augensummen. Runde auf Zehntel.", [text("Standardabweichung = ", nf(sg, { accept: between(bs.lo, bs.hi), mistakes: [mis(roundDec(dieVar(m, sd), 1), "Das ist die Varianz. Die Standardabweichung ist die Wurzel daraus.", "σ = √V.", "Ziehe die Wurzel.")].filter((x) => x.value < bs.lo || x.value > bs.hi) }))],
    `Berechne die Streuung der ${m} Augensummen mit der Funktion deines Rechners.`, `s ≈ ${fmt(sg, 1)}`,
    [wl("Streuung", "Varianzen unabhängiger Würfe addieren sich.", `\\sigma=\\sqrt{${m}\\cdot\\frac{${sd}^{2}-1}{12}}\\approx ${ftex(sg, 2)}`)]),
    hintRetry: `Die Varianz eines einzelnen ${DIE[sd].pl}s ist (${sd}² − 1) : 12 = ${fmt(dieVar(1, sd), 4)}. Bei ${m} Würfen zählst du sie ${m}-mal.` };
  return { intro, steps: [s1, s2], context: `nb2 m=${m} s=${sd} N=${N}` };
}
function nbStufe3(rng: Rng): Draft {
  const m = randInt(rng, 4, 10);
  const sd = pick(rng, [6, 6, 4]) as Sides;
  const N = pick(rng, [200, 500, 1000]);
  const mu = dieMean(m, sd), V = dieVar(m, sd), sg = Math.sqrt(V);
  const bm = meanBand(mu, sg, N), bs = sdBand(sg, N);
  const loE = mu - 2 * sg, hiE = mu + 2 * sg;
  // Band für Grenzen: Mittel ± 2s mit Fehler σ·√(3/N)·3,3
  const dB = 3.3 * sg * Math.sqrt(3 / N);
  const lb = { lo: roundDec(Math.floor((loE - dB) * 10) / 10, 1), hi: roundDec(Math.ceil((loE + dB) * 10) / 10, 1) };
  const ub = { lo: roundDec(Math.floor((hiE - dB) * 10) / 10, 1), hi: roundDec(Math.ceil((hiE + dB) * 10) / 10, 1) };
  void bs;
  const intro = [text(`${dieText(m, sd, N)} Du bestimmst das Prognoseintervall [m − 2s; m + 2s] aus dem Mittelwert m und der Standardabweichung s der Liste.`)];
  const s1 = step("Bestimme den Mittelwert m der Augensummen. Runde auf Zehntel.", [text("m = ", nf(mu, { accept: between(bm.lo, bm.hi), mistakes: [mis((sd + 1) / 2, `Das ist der Mittelwert eines einzelnen ${DIE[sd].pl}s; hier werden ${m} addiert.`, "Die Augensumme addiert die Zahlen mehrerer Würfe.", `Multipliziere mit ${m}.`)] }))],
    `Bilde aus den ${N} Werten der Spalte den Mittelwert.`, `m ≈ ${dText(mu)}`,
    [wl("Erwartung", "Der Mittelwert der Summe ist die Summe der Mittelwerte.", `${m}\\cdot\\frac{${sd}+1}{2}=${dTex(mu)}`)]);
  const s2 = step("Gib das Prognoseintervall [m − 2s; m + 2s] an. Runde auf Zehntel.", [text("von ", nf(loE, { accept: between(lb.lo, lb.hi) }), " bis ", nf(hiE, { accept: between(ub.lo, ub.hi) }))],
    `Bestimme zuerst s der ${N} Werte, dann m − 2s und m + 2s.`, `[${fmt(loE, 1)}; ${fmt(hiE, 1)}]`,
    [wl("Intervall", "Zwei Standardabweichungen links und rechts vom Mittelwert.", aligned([`m-2s&\\approx ${dTex(roundDec(mu, 1))}-2\\cdot ${ftex(sg, 2)}\\approx ${ftex(loE, 1)}`, `m+2s&\\approx ${dTex(roundDec(mu, 1))}+2\\cdot ${ftex(sg, 2)}\\approx ${ftex(hiE, 1)}`]))]);
  const Vs = roundDec(V, 2);
  const pExact = 1 - V / mu;
  const nExact = mu / pExact;
  const vDisplay = `${String(Vs).replace(".", ",")}`;
  if (!safeRound(pExact, 3, [1 - Vs / mu])) return nbStufe3(rng);
  const s3p = step(`Eine Binomialverteilung soll denselben Erwartungswert μ = ${dText(mu)} und dieselbe Varianz V = ${vDisplay} haben. Aus μ = n · p und V = n · p · (1 − p) folgt p. Runde auf Tausendstel.`, [text("p = ", nf(pExact, { round: 3, mistakes: [mis(roundDec(V / mu, 3), "V : μ ist 1 − p, nicht p.", "Aus V = μ · (1 − p) folgt V : μ = 1 − p.", "Ziehe das Ergebnis von 1 ab.")].filter((x) => roundDec(x.value, 3) !== roundDec(pExact, 3)) }))],
    `Wie verbindet V = n · p · (1 − p) die Werte μ = ${dText(mu)} und V = ${vDisplay}?`, `p ≈ ${fmt(pExact, 3)}`,
    [wl("p bestimmen", "V : μ ergibt 1 − p.", `1-p=\\frac{V}{\\mu}=\\frac{${vDisplay.replace(",", "{,}")}}{${dTex(mu)}}\\approx ${ftex(V / mu, 3)}\\;\\Rightarrow\\;p\\approx ${ftex(pExact, 3)}`)]);
  const s3n = { ...step("Bestimme n. Runde auf ganze Zahlen.", [text("n = ", nf(nExact, { round: 0, mistakes: [mis(roundDec(mu * pExact, 0), "n = μ : p, nicht μ · p.", "Aus μ = n · p folgt n = μ : p.", "Teile μ durch p.")].filter((x) => x.value !== roundDec(nExact, 0) && x.value > 0) }))],
    `Die ${N} Werte ergeben das μ aus dem vorigen Schritt; p steht im Schritt davor. Wie isolierst du n?`, `n = ${Math.round(nExact)}`,
    [wl("n bestimmen", "Aus μ = n · p.", `n=\\frac{\\mu}{p}=\\frac{${dTex(mu)}}{${ftex(pExact, 3)}}\\approx ${Math.round(nExact)}`)]),
    hintRetry: `Mit μ = ${dText(mu)} und p ≈ ${dText(roundDec(pExact, 3))} lautet die Gleichung ${dText(mu)} = n · ${dText(roundDec(pExact, 3))}. Wie groß ist n?` };
  const lo = m, hi = m * sd, nn = Math.round(nExact);
  const opts: MOpt[] = [
    { text: `ähnlich in Lage und Breite; die Summe nimmt aber nur Werte von ${lo} bis ${hi} an, die Binomialverteilung von 0 bis ${nn}`, ok: true },
    { text: "identisch, weil Erwartungswert und Varianz übereinstimmen und beide Verteilungen aus gleichartigen Würfen entstehen", ok: false, msg: "Gleiche Kenngrößen heißen nicht gleiche Verteilung." },
    { text: "völlig verschieden, weil die Augensumme nicht binomialverteilt ist und daher ganz andere Werte annimmt als sonst", ok: false, msg: "Mit gleichem μ und V liegen Gipfel und Breite an gleicher Stelle." },
    { text: "gleich, nur um die Zahl der Würfe nach rechts verschoben, sonst ohne jeden Unterschied zwischen den Histogrammen", ok: false, msg: "Verschiebung allein erklärt den Unterschied nicht." },
  ];
  const s4 = step("Die Histogramme beider Verteilungen sind …", [choiceOpts(rng, opts)], `Vergleiche Gipfel und Breite. Welche Werte kann die Summe aus ${m} Würfen annehmen?`, opts[0].text, [wl("Vergleich", opts[0].text)]);
  return { intro, steps: [s1, s2, s3p, s3n, s4], context: `nb3 m=${m} s=${sd}` };
}
export const nichtBinomialBlock: BlockDef = blk("binsim-nicht-binomial", (level, rng) => (level === 1 ? nbStufe1(rng) : level === 2 ? nbStufe2(rng) : nbStufe3(rng)));
export { retry };
