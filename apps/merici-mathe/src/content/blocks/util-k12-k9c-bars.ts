// Jahrgang 12/13 · Kapitel 9 (Datei c): Blöcke mit Säulendiagramm (Anzeige)
// binkenn-histogramm-parameter (9.6), sigmareg-skizze (9.7), binsim-histogramm-vergleichen (9.8).
// Siehe scratchpad q/DESIGN-KAP9.md. Diagramme: binomBars/barsCoord (coord mit Rechtecken, util-k12-k9c.ts).

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, choiceOpts, nf, pick, randInt, retry, sample, shuffle, tableOf, text, wl, type MOpt } from "./util-k12-k8";
import { binomPmf, binomSigma, roundDec, safeRound } from "./util-k12-k9";
import { dText, dTex, mis, step } from "./util-k12-k9a";
import { balanceOpts, barsCoord, binomHeights, modeOf, sharedAxes, simBinom, barWindow, type Bar } from "./util-k12-k9c";

type Draft = ReturnType<BlockDef["generate"]>;
const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
const LET = ["A", "B", "C"];
const ftex = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}");
const fmt = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", ",");
const GRID = [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9];
const GIPFEL_MSG = "Der Gipfel liegt in der Nähe von n · p. Berechne n · p und suche die höchste Säule.";

/** Diagramme mit gleichem Fenster und gleicher Höhe */
function shared(specs: { n: number; p: number }[], hideY = false): Content[] {
  const wins = specs.map((s) => barWindow(s.n, s.p));
  const lo = Math.min(...wins.map((w) => w[0])), hi = Math.max(...wins.map((w) => w[1]));
  const lists = specs.map((s) => binomHeights(s.n, s.p, [lo, hi]));
  const axes = sharedAxes(lists);
  return lists.map((l) => barsCoord(l, { axes, mu: null, hideY }));
}

// ===========================================================================
// binkenn-histogramm-parameter

function histStufe1(rng: Rng): Draft {
  const { n, pa, pb } = retry(() => {
    const n0 = pick(rng, [10, 12, 15, 16, 20]);
    const [x, y] = sample(rng, GRID, 2);
    const ma = modeOf(n0, x), mb = modeOf(n0, y);
    if (ma === null || mb === null || Math.abs(ma - mb) < 2) return null;
    return { n: n0, pa: x, pb: y };
  });
  const ps = [pa, pb];
  const modes = ps.map((p) => modeOf(n, p)!);
  const cards = shared(ps.map((p) => ({ n, p })));
  const ask = randInt(rng, 0, 1);
  const intro: Content[] = [text(`Zwei Säulendiagramme zeigen Binomialverteilungen mit n = ${n} Versuchen. Die Trefferwahrscheinlichkeiten p sind verschieden.`), text("Diagramm A"), cards[0], text("Diagramm B"), cards[1]];
  const s1 = { ...step(`Zu welchem Diagramm gehört p = ${dText(ps[ask])}?`,
    [choiceFixed(["Diagramm A", "Diagramm B"], [ask], { [1 - ask]: GIPFEL_MSG })],
    `Bei p = ${dText(ps[ask])} und n = ${n}: Welche Trefferzahl erwartest du? Welches Diagramm hat dort seinen Gipfel?`, `Diagramm ${LET[ask]}`,
    [wl("Erwartungswert", "Der Gipfel des Diagramms liegt in der Nähe von μ = n · p.", `\\mu=n\\cdot p=${n}\\cdot ${dTex(ps[ask])}=${dTex(n * ps[ask])}\\,\\text{Treffer}`),
      wl("Vergleich", `Die höchste Säule liegt in Diagramm ${LET[ask]} bei ${modes[ask]}, in Diagramm ${LET[1 - ask]} bei ${modes[1 - ask]}.`)]),
    hintRetry: `Rechne zuerst ${n} · ${dText(ps[ask])} = ${dText(roundDec(n * ps[ask], 2))} Treffer. In welchem Diagramm liegt die höchste Säule ${Number.isInteger(roundDec(n * ps[ask], 2)) ? "bei dieser Zahl" : "in der Nähe dieser Zahl"}?` };
  const which = randInt(rng, 0, 1);
  const s2 = step(`Bei welcher Trefferzahl liegt der Gipfel von Diagramm ${LET[which]}?`,
    [text("Gipfel bei k = ", nf(modes[which], { mistakes: [mis(modes[1 - which], "Das ist der Gipfel des anderen Diagramms.", "Beide Diagramme haben verschiedene Gipfel.", "Sieh dir Diagramm " + LET[which] + " an.")] }))],
    `Im Diagramm ${LET[which]} zu n = ${n}: Lies die Lage der höchsten Säule ab.`, `k = ${modes[which]}`,
    [wl("Ablesen", `In Diagramm ${LET[which]} ist die Säule bei k = ${modes[which]} am höchsten.`, `n\\cdot p=${n}\\cdot ${dTex(ps[which])}=${dTex(n * ps[which])}\\,\\text{Treffer}`)]);
  return { intro, steps: [s1, s2], context: `hist1 n=${n}` };
}

function threeSpecs(rng: Rng): { n: number; p: number }[] {
  return retry(() => {
    const n = pick(rng, [20, 24, 25, 30, 40]);
    const ps = sample(rng, [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8], 3);
    const ms = ps.map((p) => modeOf(n, p));
    if (ms.some((m) => m === null)) return null;
    const s = [...ms as number[]].sort((a, b) => a - b);
    if (s[1] - s[0] < 2 || s[2] - s[1] < 2) return null;
    return ps.map((p) => ({ n, p }));
  });
}
function histStufe2(rng: Rng): Draft {
  const specs = threeSpecs(rng);
  const n = specs[0].n;
  const cards = shared(specs);
  // Diagramme A, B, C in der Reihenfolge der Ziehung; die Aussagen links in anderer Reihenfolge
  const lefts = shuffle(rng, [0, 1, 2]);
  const answer = lefts.slice();
  const mistakes: { left: number; right: number; message: string }[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== answer[i]) mistakes.push({ left: i, right: j, message: GIPFEL_MSG });
  const match: Content = { t: "match", left: lefts.map((i) => `p = ${dText(specs[i].p)}`), right: ["A", "B", "C"].map((l) => `Diagramm ${l}`), answer, mistakes };
  const intro: Content[] = [text(`Die drei Säulendiagramme zeigen Binomialverteilungen mit n = ${n} Versuchen und verschiedenen Trefferwahrscheinlichkeiten p.`), ...cards.flatMap((c, i) => [text(`Diagramm ${LET[i]}`), c])];
  const s1 = { ...step("Ordne jedem p das Diagramm zu.", [match],
    `Rechne n · p mit n = ${n} für die drei p-Werte. Wo liegt dann jeweils der Gipfel?`, lefts.map((i, j) => `p = ${dText(specs[i].p)} → ${LET[answer[j]]}`).join(", "),
    [wl("Erwartungswerte", "Der Gipfel liegt in der Nähe von μ = n · p.", aligned(lefts.map((i) => `\\mu&=${n}\\cdot ${dTex(specs[i].p)}=${dTex(n * specs[i].p)}\\,\\text{Treffer}`))),
      wl("Zuordnung", "Das Diagramm mit dem Gipfel bei μ gehört zu dem p.")]),
    hintRetry: `Für p = ${dText(specs[0].p)} liegt der Gipfel ${Number.isInteger(roundDec(n * specs[0].p, 2)) ? `bei ${n} · ${dText(specs[0].p)} = ${dText(roundDec(n * specs[0].p, 2))} Treffern` : `in der Nähe von ${n} · ${dText(specs[0].p)} = ${dText(roundDec(n * specs[0].p, 2))} Treffern`}. Rechne die anderen p genauso und ordne zu.` };
  const which = randInt(rng, 0, 2);
  const mode = modeOf(n, specs[which].p)!;
  const mi: Mistake[] = specs.map((s, i) => (i === which ? null : mis(modeOf(n, s.p)!, "Das ist der Gipfel eines anderen Diagramms.", "Jedes Diagramm hat einen eigenen Gipfel.", `Sieh dir Diagramm ${LET[which]} an.`))).filter((m): m is Mistake => m !== null);
  const s2 = step(`Bei welcher Trefferzahl liegt der Gipfel von Diagramm ${LET[which]}?`, [text("Gipfel bei k = ", nf(mode, { mistakes: mi }))],
    `Im Diagramm ${LET[which]} zu n = ${n}: Suche die höchste Säule und lies ihre Lage ab.`, `k = ${mode}`,
    [wl("Ablesen", `In Diagramm ${LET[which]} ist die Säule bei k = ${mode} am höchsten.`, `\\mu=${n}\\cdot ${dTex(specs[which].p)}=${dTex(n * specs[which].p)}\\,\\text{Treffer}`)]);
  return { intro, steps: [s1, s2], context: `hist2 n=${n}` };
}

function histStufe3(rng: Rng): Draft {
  const { a, b } = retry(() => {
    const n1 = pick(rng, [20, 24, 30, 40]);
    const f = pick(rng, [2, 2, 3]);
    const p1 = pick(rng, [0.5, 0.6, 0.4, 0.3].filter((p) => Number.isInteger(Math.round(n1 * p * 1e6) / 1e6) && Number.isInteger(Math.round(n1 * f * (p / f) * 1e6) / 1e6)));
    if (p1 === undefined) return null;
    const p2 = Math.round((p1 / f) * 1e6) / 1e6;
    const n2 = n1 * f;
    if (Math.abs(n2 * p2 - n1 * p1) > 1e-9 || p2 * 100 !== Math.round(p2 * 100)) return null;
    if (Math.abs(binomSigma(n1, p1) - binomSigma(n2, p2)) < 0.45) return null;
    if (modeOf(n1, p1) !== n1 * p1 || modeOf(n2, p2) !== n2 * p2) return null;
    return { a: { n: n1, p: p1 }, b: { n: n2, p: p2 } };
  });
  const mu = a.n * a.p;
  const sa = binomSigma(a.n, a.p), sb = binomSigma(b.n, b.p);
  const flip = rng() < 0.5; // Diagramm A zeigt das größere n?
  const dia = flip ? [b, a] : [a, b]; // A, B
  const cards = shared(dia);
  const leftN = [a.n, b.n];
  const answer = leftN.map((nn) => dia.findIndex((d) => d.n === nn));
  const mistakes = [0, 1].map((i) => ({ left: i, right: answer[1 - i], message: "Bei gleichem Erwartungswert wird die Verteilung mit größerem n breiter: σ = √(n · p · (1 − p)).", why: "Beide Diagramme haben ihren Gipfel an derselben Stelle; sie unterscheiden sich in der Streuung.", next: "Welches Diagramm ist breiter und niedriger? Berechne σ für beide." }));
  const match: Content = { t: "match", left: leftN.map((x) => `n = ${x}`), right: ["Diagramm A", "Diagramm B"], answer, mistakes };
  const intro: Content[] = [text(`Die beiden Diagramme gehören zu n = ${a.n} und n = ${b.n}. Die Trefferwahrscheinlichkeiten sind so gewählt, dass der Erwartungswert gleich ist.`), ...cards.flatMap((c, i) => [text(`Diagramm ${LET[i]}`), c])];
  const s1 = { ...step("Ordne jedem n das passende Diagramm zu.", [match],
    `Vergleiche bei n = ${a.n} und n = ${b.n} die Breite der Glocken. Welche ist breiter und niedriger?`, leftN.map((x, i) => `n = ${x} → ${LET[answer[i]]}`).join(", "),
    [wl("Erwartungswert", "Beide Verteilungen haben denselben Erwartungswert.", aligned([`\\mu_{n=${a.n}}&=${a.n}\\cdot ${dTex(a.p)}=${dTex(mu)}\\,\\text{Treffer}`, `\\mu_{n=${b.n}}&=${b.n}\\cdot ${dTex(b.p)}=${dTex(mu)}\\,\\text{Treffer}`])),
      wl("Streuung", `Das Diagramm mit der größeren Standardabweichung ist breiter und niedriger.`, aligned([`\\sigma_{n=${a.n}}&=\\sqrt{${a.n}\\cdot ${dTex(a.p)}\\cdot ${dTex(1 - a.p)}}\\approx ${ftex(sa, 2)}\\,\\text{Treffer}`, `\\sigma_{n=${b.n}}&=\\sqrt{${b.n}\\cdot ${dTex(b.p)}\\cdot ${dTex(1 - b.p)}}\\approx ${ftex(sb, 2)}\\,\\text{Treffer}`]))]),
    hintRetry: `Bei gleichem μ = ${mu} gilt p = μ : n. Welches p gehört zu n = ${a.n}, welches zu n = ${b.n}, und was bedeutet das für σ?` };
  const s2 = step("Beide Diagramme haben ihren Gipfel bei derselben Trefferzahl. Welche ist das?", [text("Gipfel bei k = ", nf(mu))],
    `Beide Verteilungen haben denselben Erwartungswert. Rechne n · p für n = ${a.n} und n = ${b.n} aus: Warum liegt der Gipfel gleich?`, `k = ${mu}`,
    [wl("Ablesen", "Die höchste Säule liegt bei der Trefferzahl μ.", `\\mu=n\\cdot p=${a.n}\\cdot ${dTex(a.p)}=${dTex(mu)}\\,\\text{Treffer}`)]);
  const steps = [s1, s2];
  {
    const c = retry(() => {
      const nn = pick(rng, [20, 30, 40, 50]);
      const pp = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7]);
      const m = nn * pp;
      return Math.abs(m - Math.round(m)) < 1e-9 && modeOf(nn, pp) === Math.round(m) ? { n: nn, p: pp } : null;
    });
    const kk = c.n * c.p;
    const [card] = shared([c]);
    const mi = c.p !== kk && kk <= 1 ? [] : [mis(kk, "Das ist die Trefferzahl des Gipfels. Gesucht ist die Wahrscheinlichkeit.", "Der Gipfel liegt bei μ = n · p, nicht bei p.", "Teile durch n.")];
    steps.push({ ...step(`Das Diagramm gehört zu n = ${c.n}. Bestimme p.`, [card, text("p = ", nf(c.p, { tolerance: 0.015, mistakes: mi }))],
      `Lies die Trefferzahl der höchsten Säule ab. Was ergibt diese Zahl geteilt durch ${c.n}?`, `p = ${dText(c.p)}`,
      [wl("Gipfel ablesen", `Die höchste Säule liegt bei k = ${kk}.`), wl("p bestimmen", "Aus μ = n · p folgt p = μ : n.", `p=\\frac{\\mu}{n}=\\frac{${kk}\\,\\text{Treffer}}{${c.n}\\,\\text{Versuche}}=${dTex(c.p)}`)]),
      hintRetry: `Die höchste Säule steht bei k = ${kk}. Teile diese Trefferzahl dann durch ${c.n}.` });
  }
  return { intro, steps, context: `hist3 ${a.n}/${b.n}` };
}
export const histogrammParameterBlock: BlockDef = blk("binkenn-histogramm-parameter", (level, rng) => (level === 1 ? histStufe1(rng) : level === 2 ? histStufe2(rng) : histStufe3(rng)));

// ===========================================================================
// sigmareg-skizze

const heightApprox = (sigma: number): number => roundDec(0.4 / sigma, 2);

function skizzeSpec(rng: Rng, ns: number[], ps: number[]): { n: number; p: number; mu: number; sigma: number; h: number } {
  return retry(() => {
    const n = pick(rng, ns), p = pick(rng, ps);
    const mu = n * p, sigma = binomSigma(n, p);
    if (Math.abs(mu - Math.round(mu)) > 1e-9 || sigma < 3) return null;
    const h = heightApprox(sigma);
    let exact = 0;
    for (let k = 0; k <= n; k++) exact = Math.max(exact, binomPmf(n, p, k));
    // Näherung muss zum exakten Wert passen (Toleranz 0,01) und nicht auf einer Rundungsgrenze liegen
    if (Math.abs(exact - h) > 0.008 || !safeRound(sigma, 2) || !safeRound(0.4 / sigma, 2, [roundDec(0.4 / roundDec(sigma, 2), 2)])) return null;
    return { n, p, mu, sigma, h };
  });
}
function heightStep(sp: { n: number; p: number; sigma: number; h: number }, instruction: string, hint: string): ReturnType<typeof step> {
  const mi: Mistake[] = [mis(0.4, "Das wäre fast die ganze Fläche in einer Säule.", "Die Fläche aller Säulen ist 1.", "Teile durch σ."), mis(roundDec(0.4 * sp.sigma, 2), "Die Säule wird niedriger, wenn σ wächst: teile durch σ.", "Breitere Verteilungen haben niedrigere Säulen.", "Rechne 0,4 : σ.")].filter((m) => Math.abs(m.value - sp.h) > 0.012);
  return { ...step(instruction, [text("Höhe ≈ ", nf(sp.h, { tolerance: 0.01, mistakes: mi }))], hint, `h ≈ ${fmt(sp.h, 2)}`,
    [wl("Faustformel", "Die Fläche aller Säulen ist 1 und die Glocke ist etwa 2,5 σ breit; die höchste Säule ist daher etwa 0,4 : σ hoch.", `h\\approx\\frac{0{,}4}{\\sigma}=\\frac{0{,}4}{${ftex(sp.sigma, 2)}}\\approx ${ftex(sp.h, 2)}`)]),
    hintRetry: `Rechne 0,4 : ${fmt(sp.sigma, 2)}. Je kleiner σ ist, desto höher wird die Säule.` };
}
function skizzeS1S2(sp: { n: number; p: number; mu: number; sigma: number }): ReturnType<typeof step>[] {
  const s1 = step("Bestimme den Erwartungswert μ.", [text("μ = ", nf(sp.mu, { unit: "Treffer" }))], `Setze n = ${sp.n} und p = ${dText(sp.p)} in μ = n · p ein.`, `μ = ${dText(sp.mu)}`,
    [wl("Erwartungswert", "Erwartungswert einer Binomialverteilung.", `\\mu=n\\cdot p=${sp.n}\\cdot ${dTex(sp.p)}=${dTex(sp.mu)}\\,\\text{Treffer}`)]);
  const mi: Mistake[] = [mis(roundDec(sp.n * sp.p * (1 - sp.p), 2), "Das ist die Varianz. Ziehe noch die Wurzel.", "σ ist die Wurzel aus der Varianz.", "Wurzel ziehen.")];
  const varianz = roundDec(sp.n * sp.p * (1 - sp.p), 2);
  const s2 = { ...step("Bestimme die Standardabweichung σ. Runde auf Hundertstel.", [text("σ = ", nf(sp.sigma, { round: 2, unit: "Treffer", mistakes: mi }))], `Setze n = ${sp.n} und p = ${dText(sp.p)} in σ = √(n · p · (1 − p)) ein.`, `σ ≈ ${fmt(sp.sigma, 2)}`,
    [wl("Standardabweichung", "Wurzel aus der Varianz.", `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}=\\sqrt{${sp.n}\\cdot ${dTex(sp.p)}\\cdot ${dTex(1 - sp.p)}}\\approx ${ftex(sp.sigma, 2)}\\,\\text{Treffer}`)]),
    hintRetry: `Unter der Wurzel steht ${sp.n} · ${dText(sp.p)} · ${dText(1 - sp.p)}, das ergibt ${fmt(varianz, 2)}. Daraus ziehst du nun die Wurzel.` };
  return [s1, s2];
}
function skizzeStufe1(rng: Rng): Draft {
  const sp = skizzeSpec(rng, [40, 48, 50, 60, 64, 72, 80, 90, 100, 120, 140, 150, 160, 180, 200], [0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75]);
  const intro = [text(`Eine Zufallsgröße X ist binomialverteilt mit n = ${sp.n} und p = ${dText(sp.p)}. Du sollst das Säulendiagramm von Hand skizzieren.`)];
  const [s1, s2] = skizzeS1S2(sp);
  const s3 = heightStep(sp, "Wie hoch ist die höchste Säule ungefähr? Nutze die Faustformel: Höhe ≈ 0,4 : σ. Runde auf Hundertstel.", `Wie groß ist σ bei n = ${sp.n} und p = ${dText(sp.p)}?`);
  return { intro, steps: [s1, s2, s3], context: `skiz1 n=${sp.n}` };
}
function skizzeStufe2(rng: Rng): Draft {
  const sp = skizzeSpec(rng, [50, 60, 80, 100], [0.2, 0.3, 0.4]);
  // zwei weitere Skizzen mit anderem Erwartungswert (Gipfel mindestens 3 Trefferzahlen entfernt)
  const others = retry(() => {
    const ps = sample(rng, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].filter((q) => Math.abs(q - sp.p) > 0.05), 2);
    const ms = ps.map((q) => sp.n * q);
    const all = [sp.mu, ...ms].sort((a, b) => a - b);
    return all[1] - all[0] >= 0.1 * sp.n && all[2] - all[1] >= 0.1 * sp.n ? ps : null;
  });
  const specs = shuffle(rng, [{ n: sp.n, p: sp.p }, { n: sp.n, p: others[0] }, { n: sp.n, p: others[1] }]);
  const idx = specs.findIndex((s) => s.p === sp.p);
  const cards = shared(specs, true);
  const intro: Content[] = [text(`Eine Zufallsgröße X ist binomialverteilt mit n = ${sp.n} und p = ${dText(sp.p)}. Drei Skizzen haben dieselbe Achse; die Höhen sind nicht beschriftet.`), ...cards.flatMap((c, i) => [text(`Skizze ${LET[i]}`), c])];
  const msgs: Record<number, string> = {};
  for (let i = 0; i < 3; i++) if (i !== idx) msgs[i] = "Prüfe, wo der Gipfel bei μ = n · p liegt.";
  const ch: Content = { t: "choice", options: LET.map((l) => `Skizze ${l}`), answer: [idx], mistakes: Object.entries(msgs).map(([k, message]) => ({ option: Number(k), message, why: "Der Gipfel einer Binomialverteilung liegt bei μ.", next: "Berechne μ und suche die Skizze mit dem Gipfel dort." })) };
  const s1 = { ...step("Welche Skizze passt?", [ch], `Setze n = ${sp.n} und p = ${dText(sp.p)} in μ = n · p ein. Welche Skizze hat dort den Gipfel?`, `Skizze ${LET[idx]}`,
    [wl("Erwartungswert", "Der Gipfel liegt bei μ.", `\\mu=n\\cdot p=${sp.n}\\cdot ${dTex(sp.p)}=${dTex(sp.mu)}\\,\\text{Treffer}`), wl("Skizze", `Die Skizze ${LET[idx]} hat ihren Gipfel bei ${dText(sp.mu)}.`)]),
    hintRetry: `Rechne ${sp.n} · ${dText(sp.p)} = ${dText(sp.mu)} Treffer. Suche die Skizze, deren Gipfel bei dieser Zahl liegt.` };
  const s2 = heightStep(sp, "Wie hoch ist die höchste Säule ungefähr? Runde auf Hundertstel.", `Wie groß ist σ bei n = ${sp.n} und p = ${dText(sp.p)}?`);
  return { intro, steps: [s1, s2], context: `skiz2 n=${sp.n}` };
}
function skizzeStufe3(rng: Rng): Draft {
  const a = pick(rng, [16, 20, 36]);
  const ns = [a, 4 * a, 9 * a];
  const sig = ns.map((n) => binomSigma(n, 0.5));
  const order = shuffle(rng, [0, 1, 2]); // Skizze A, B, C zeigt n = ns[order[i]]
  const lists = order.map((i) => binomHeights(ns[i], 0.5));
  const axes = sharedAxes(lists, order.map((i) => ns[i] / 2));
  const cards = lists.map((l, j) => barsCoord(l, { axes, shift: ns[order[j]] / 2, hideY: true, mu: null }) as Content);
  const leftIdx = shuffle(rng, [0, 1, 2]);
  const answer = leftIdx.map((i) => order.indexOf(i));
  const mistakes: { left: number; right: number; message: string }[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== answer[i]) mistakes.push({ left: i, right: j, message: "Berechne σ für dieses n und vergleiche mit der Breite der Skizze: Sie reicht etwa 3 σ nach links und rechts." });
  const match: Content = { t: "match", left: leftIdx.map((i) => `n = ${ns[i]}`), right: LET.map((l) => `Skizze ${l}`), answer, mistakes };
  const intro: Content[] = [text("Die drei Skizzen zeigen Binomialverteilungen mit p = 0,5, aber verschiedenem n. Die Achse zeigt den Abstand k − μ vom Erwartungswert; die Höhen sind nicht beschriftet."), ...cards.flatMap((c, i) => [text(`Skizze ${LET[i]}`), c])];
  const s1 = { ...step("Ordne jedem n die passende Skizze zu.", [match], `Berechne σ für n = ${ns.join(", ")}. Wie breit ist jede Glocke?`,
    leftIdx.map((i, j) => `n = ${ns[i]} → ${LET[answer[j]]}`).join(", "),
    [wl("Standardabweichungen", "Die Glocke reicht etwa 3 σ nach links und rechts; je größer σ, desto breiter und niedriger.", aligned(ns.map((n, i) => `\\sigma_{${n}}&=\\sqrt{${n}\\cdot 0{,}5\\cdot 0{,}5}\\approx ${ftex(sig[i], 2)}\\,\\text{Treffer}`))),
      wl("Zuordnung", "Die schmalste und höchste Skizze gehört zum kleinsten n.")]),
    hintRetry: `Ziehe aus ${ns[0]} · 0,5 · 0,5 die Wurzel, das ergibt σ ≈ ${fmt(sig[0], 2)}. Die breiteste Skizze gehört zum größten σ.` };
  const f = pick(rng, [4, 9, 16, 25]);
  const heightQ = rng() < 0.5;
  const fac = Math.sqrt(f);
  const s2 = { ...step(heightQ ? `n wird auf das ${f}-Fache vergrößert, p = 0,5 bleibt. Um welchen Faktor wird die höchste Säule niedriger?` : `n wird auf das ${f}-Fache vergrößert, p = 0,5 bleibt. Um welchen Faktor wird σ größer?`,
    [text("Faktor ", nf(fac, { mistakes: [mis(f, heightQ ? "Die Höhe sinkt nur mit dem Faktor √n." : "σ wächst nur mit dem Faktor √n.", "σ = √(n · p · (1 − p)) enthält n unter der Wurzel.", "Ziehe die Wurzel aus dem Faktor.")] }))],
    heightQ ? `Bei ${f}-fachem n: Wie ändert sich σ unter der Wurzel?` : `Bei ${f}-fachem n: Was passiert mit n unter der Wurzel?`, `Faktor ${fac}`,
    [wl("Wurzelgesetz", "σ wächst mit √n, die Höhe sinkt entsprechend.", `\\frac{\\sigma_{\\text{neu}}}{\\sigma_{\\text{alt}}}=\\sqrt{\\frac{${f}\\cdot n\\cdot 0{,}25}{n\\cdot 0{,}25}}=\\sqrt{${f}}=${fac}`)]),
    hintRetry: `Unter der Wurzel steckt n · 0,25. Beim ${f}-fachen n bleibt als Faktor √${f} übrig.` };
  return { intro, steps: [s1, s2], context: `skiz3 a=${a} ${heightQ ? "h" : "s"}` };
}
export const skizzeBlock: BlockDef = blk("sigmareg-skizze", (level, rng) => (level === 1 ? skizzeStufe1(rng) : level === 2 ? skizzeStufe2(rng) : skizzeStufe3(rng)));

// ===========================================================================
// binsim-histogramm-vergleichen

/** relative Häufigkeiten einer Stichprobe als Säulen; zugleich Abstand zur Theorie (Summe der Beträge) */
function sampleBars(rng: Rng, n: number, p: number, N: number, win: [number, number]): { bars: Bar[]; dist: number; counts: number[] } {
  const draws = simBinom(rng, n, p, N);
  const counts = new Array(n + 1).fill(0);
  draws.forEach((k) => counts[k]++);
  let dist = 0;
  for (let k = 0; k <= n; k++) dist += Math.abs(counts[k] / N - binomPmf(n, p, k));
  const bars: Bar[] = [];
  for (let k = win[0]; k <= win[1]; k++) bars.push({ k, h: counts[k] / N });
  return { bars, dist, counts };
}
const dotsOf = (n: number, p: number, win: [number, number]): [number, number][] => Array.from({ length: win[1] - win[0] + 1 }, (_, i) => [win[0] + i, binomPmf(n, p, win[0] + i)] as [number, number]);

interface ConceptQ { q: string; ok: string; bad: string[]; msg: string }
const HIST_CONCEPTS: ConceptQ[] = [
  { q: "Was passiert mit dem Bild, wenn die Zahl der Stichproben wächst?", ok: "Es nähert sich der Binomialverteilung an.", bad: ["Es bleibt immer gleich.", "Es wird symmetrisch, weil die Binomialverteilung immer symmetrisch ist.", "Es wird unruhiger und weicht stärker ab.", "Der Gipfel wandert nach links oder rechts.", "Alle Säulen werden mit der Zeit gleich hoch."], msg: "Vergleiche die drei Diagramme mit den Punkten der Binomialverteilung." },
  { q: "Welche Aussage über die Abweichungen von den Punkten stimmt?", ok: "Bei wenigen Stichproben sind sie meist größer.", bad: ["Sie sind immer groß.", "Bei vielen Stichproben wachsen sie, weil mehr Werte mehr Fehler bringen.", "Bei wenigen Stichproben sind sie immer genau null.", "Sie hängen nicht von der Zahl der Stichproben ab.", "Bei vielen Stichproben sind sie meist deutlich größer."], msg: "Betrachte, wie weit die Säulen von den Punkten entfernt sind." },
  { q: "Was gilt in jedem Diagramm für die Summe aller Säulenhöhen?", ok: "Sie ist 1, denn es sind relative Häufigkeiten.", bad: ["Sie ist 100.", "Sie hängt davon ab, wie groß n gewählt wurde, und ist meist deutlich größer als 1.", "Sie wächst mit der Zahl der Stichproben an.", "Sie ist so groß wie die Zahl der Stichproben.", "Sie ist kleiner als 1, wenn die Stichprobe klein ist."], msg: "Alle Stichproben zusammen ergeben 100 %." },
];
function vglStufe1(rng: Rng): Draft {
  const { n, p, sets, win } = retry(() => {
    const n0 = pick(rng, [10, 12, 16, 20]);
    const p0 = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6]);
    const w = barWindow(n0, p0);
    const s = [50, 500, 5000].map((N) => sampleBars(rng, n0, p0, N, w));
    return s[0].dist >= 1.5 * s[1].dist && s[1].dist >= 1.5 * s[2].dist && s[0].dist > 0.2 ? { n: n0, p: p0, sets: s, win: w } : null;
  });
  const order = shuffle(rng, [0, 1, 2]); // Diagramm A, B, C zeigt sets[order[i]]
  const Ns = [50, 500, 5000];
  const dots = dotsOf(n, p, win);
  const lists = order.map((i) => sets[i].bars);
  const th = binomHeights(n, p, win);
  const axes = sharedAxes([...lists, th]);
  const cards = lists.map((l) => barsCoord(l, { axes, dots, mu: null, yLabel: "relative Häufigkeit" }) as Content);
  const leftIdx = shuffle(rng, [0, 1, 2]);
  const answer = leftIdx.map((i) => order.indexOf(i));
  const mistakes: { left: number; right: number; message: string }[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== answer[i]) mistakes.push({ left: i, right: j, message: "Je mehr Stichproben, desto näher liegen die Säulen an den Punkten. Welches Bild weicht am stärksten ab?" });
  const match: Content = { t: "match", left: leftIdx.map((i) => `${Ns[i]} Stichproben`), right: LET.map((l) => `Diagramm ${l}`), answer, mistakes };
  const intro: Content[] = [text(`Eine Zufallsgröße ist binomialverteilt mit n = ${n} und p = ${dText(p)}. Die Punkte zeigen die Wahrscheinlichkeiten P(X = k). Die drei Diagramme zeigen die relativen Häufigkeiten aus Simulationen mit verschieden vielen Stichproben.`), ...cards.flatMap((c, i) => [text(`Diagramm ${LET[i]}`), c])];
  const s1 = { ...step("Ordne jeder Zahl von Stichproben das Diagramm zu.", [match], `Vergleiche die Diagramme zu 50, 500 und 5000 Stichproben: Welches liegt am nächsten an den Punkten?`, leftIdx.map((i, j) => `${Ns[i]} Stichproben → ${LET[answer[j]]}`).join(", "),
    [wl("Abweichungen", "Mit mehr Stichproben nähert sich die Häufigkeitsverteilung der Binomialverteilung an: Die Säulen liegen näher an den Punkten.", undefined), wl("Zuordnung", "Das unruhigste Bild gehört zu den wenigsten Stichproben, das glatteste zu den meisten.")]),
    hintRetry: `Die Abstände zu den Punkten werden mit mehr Stichproben kleiner. Ordne zuerst 50 und 5000 den beiden Extremen zu, dann bleibt 500.` };
  const cq = pick(rng, HIST_CONCEPTS);
  const opts: MOpt[] = balanceOpts(rng, { text: cq.ok, ok: true }, cq.bad.map((t) => ({ text: t, ok: false, msg: cq.msg })));
  const s2 = step(cq.q, [choiceOpts(rng, opts)], `Vergleiche die drei Diagramme zu n = ${n}. Was bleibt gleich, was schwankt?`, cq.ok, [wl("Antwort", cq.ok)]);
  return { intro, steps: [s1, s2], context: `vgl1 ${n}/${p}` };
}

const HIST_STATEMENTS: { t: string; ok: boolean; msg?: string }[] = [
  { t: "Mit mehr Stichproben nähert sich die relative Häufigkeit eines Wertes seiner Wahrscheinlichkeit P(X = k).", ok: true },
  { t: "Zwei Simulationen mit je 50 Stichproben liefern in der Regel verschiedene Bilder.", ok: true },
  { t: "Die Summe aller Säulenhöhen ist 1.", ok: true },
  { t: "Der höchste Balken kann bei wenigen Stichproben neben dem Gipfel der Binomialverteilung liegen.", ok: true },
  { t: "Der höchste Balken liegt immer genau bei μ.", ok: false, msg: "μ = n · p ist der Erwartungswert; eine kleine Stichprobe kann daneben liegen." },
  { t: "Eine kleine Stichprobe stimmt genau mit der Verteilung überein.", ok: false, msg: "Zufall: Die relativen Häufigkeiten schwanken um die Wahrscheinlichkeiten." },
  { t: "Mit mehr Stichproben wandert der Gipfel zu größeren Trefferzahlen.", ok: false, msg: "Der Gipfel bleibt bei etwa μ; nur das Bild wird glatter." },
  { t: "Die Summe aller Säulenhöhen wächst mit der Zahl der Stichproben.", ok: false, msg: "Relative Häufigkeiten ergeben zusammen immer 1." },
];
function vglStufe2(rng: Rng): Draft {
  const { n, p, s, win } = retry(() => {
    const n0 = pick(rng, [16, 20, 24]);
    const p0 = pick(rng, [0.3, 0.4, 0.5, 0.25]);
    const w = barWindow(n0, p0);
    const st = sampleBars(rng, n0, p0, 50, w);
    // eindeutiger höchster Balken
    const mx = Math.max(...st.counts);
    return st.counts.filter((c) => c === mx).length === 1 ? { n: n0, p: p0, s: st, win: w } : null;
  });
  const th = binomHeights(n, p, win);
  const axes = sharedAxes([s.bars, th]);
  const card = barsCoord(s.bars, { axes, dots: dotsOf(n, p, win), mu: null, yLabel: "relative Häufigkeit" });
  const top = s.counts.indexOf(Math.max(...s.counts));
  const nOk = pick(rng, [1, 2, 2, 3]);
  const oks = sample(rng, HIST_STATEMENTS.filter((x) => x.ok), nOk), bads = sample(rng, HIST_STATEMENTS.filter((x) => !x.ok), 4 - nOk);
  const opts: MOpt[] = [...oks.map((x) => ({ text: x.t, ok: true })), ...bads.map((x) => ({ text: x.t, ok: false, msg: x.msg }))];
  const intro = [text(`Eine Zufallsgröße ist binomialverteilt mit n = ${n} und p = ${dText(p)}. Das Diagramm zeigt die relativen Häufigkeiten aus 50 Stichproben, die Punkte die Wahrscheinlichkeiten P(X = k).`), card];
  const s1 = step("Welche Aussagen stimmen?", [choiceOpts(rng, opts, true)], `Prüfe jede Aussage am Bild zu n = ${n}, p = ${dText(p)}. Zufall heißt: nie genau, aber meist nah.`, "Richtig sind: " + oks.map((x) => `„${x.t}“`).join("; "),
    [wl("Beurteilung", "Relative Häufigkeiten aus einer Simulation schwanken um die Wahrscheinlichkeiten; mit mehr Stichproben werden die Abweichungen kleiner.")]);
  const mu = n * p;
  const mi: Mistake[] = Math.abs(mu - top) > 1e-9 ? [mis(Math.round(mu), "Das ist der Erwartungswert. Gefragt ist, wo der höchste Balken im Bild liegt.", "Der Balken im Bild kann vom Gipfel der Binomialverteilung abweichen.", "Lies die Trefferzahl der höchsten Säule ab.")].filter((m) => m.value !== top) : [];
  const s2 = step("Bei welcher Trefferzahl liegt der höchste Balken im Bild?", [text("k = ", nf(top, { mistakes: mi }))], `Im Bild zu n = ${n}: Welcher Balken liegt am höchsten?`, `k = ${top}`, [wl("Ablesen", `Der höchste Balken liegt bei k = ${top}.`)]);
  return { intro, steps: [s1, s2], context: `vgl2 ${n}/${p}` };
}

function vglStufe3(rng: Rng): Draft {
  const { n, d, m, N } = retry(() => {
    const n0 = pick(rng, [15, 20, 24, 25, 30]);
    const p = pick(rng, [0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55]);
    const N0 = 30;
    const draws = simBinom(rng, n0, p, N0);
    const counts = new Map<number, number>();
    draws.forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1));
    const mm = draws.reduce((a, b) => a + b, 0) / N0;
    const est = mm / n0;
    const derived = roundDec(mm, 2) / n0;
    if (!safeRound(mm, 2, [roundDec(mm, 2)]) || !safeRound(est, 2, [derived]) || counts.size < 5) return null;
    return { n: n0, d: counts, m: mm, N: N0 };
  });
  const ks = [...d.keys()];
  const lo = Math.min(...ks), hi = Math.max(...ks);
  const rows = Array.from({ length: hi - lo + 1 }, (_, i) => [[String(lo + i)], [String(d.get(lo + i) ?? 0)]]);
  const tab: Content = tableOf([["Trefferzahl k"], ["Häufigkeit"]], rows);
  const intro = [text(`Eine Zufallsgröße ist binomialverteilt mit n = ${n}, p ist unbekannt. In ${N} Stichproben wurden diese Trefferzahlen beobachtet.`), tab];
  const terms = Array.from({ length: hi - lo + 1 }, (_, i) => [lo + i, d.get(lo + i) ?? 0]).filter((x) => x[1] > 0);
  const num = terms.map(([k, h]) => `${k}\\cdot ${h}`).join("+");
  const simple = roundDec(ks.reduce((a, b) => a + b, 0) / ks.length, 2);
  const mi1: Mistake[] = [mis(simple, "Jede Trefferzahl zählt so oft, wie sie vorkommt.", "Das ist der Mittelwert der verschiedenen Trefferzahlen, nicht der Stichproben.", "Gewichte jede Trefferzahl mit ihrer Häufigkeit.")].filter((x) => roundDec(x.value, 2) !== roundDec(m, 2));
  const s1 = { ...step("Bestimme den Mittelwert der Trefferzahlen der Stichproben. Runde auf Hundertstel.", [text("Mittelwert = ", nf(m, { round: 2, unit: "Treffer", mistakes: mi1 }))],
    `Die Tabelle hat ${N} Stichproben. Wie rechnest du den Mittelwert aus Trefferzahl und Häufigkeit?`, `Mittelwert ≈ ${fmt(m, 2)}`,
    [wl("Mittelwert", "Jede Trefferzahl zählt so oft, wie sie vorkommt.", `\\bar{x}=\\frac{${num}}{${N}}=\\frac{${terms.reduce((a, [k, h]) => a + k * h, 0)}}{${N}}\\,\\text{Treffer}\\approx ${ftex(m, 2)}\\,\\text{Treffer}`)]),
    hintRetry: `Zähle zuerst die gewichteten Trefferzahlen zusammen, das ergibt ${terms.reduce((a, [k, h]) => a + k * h, 0)}. Teile die Summe danach durch ${N}.` };
  const est = m / n;
  const mi2: Mistake[] = [mis(roundDec(m, 2), "Das ist die mittlere Trefferzahl, nicht die Wahrscheinlichkeit.", "Der Mittelwert schätzt n · p, nicht p.", "Teile den Mittelwert durch n.")];
  const s2 = step("Schätze p. Runde auf Hundertstel.", [text("p ≈ ", nf(est, { round: 2, mistakes: mi2 }))], `Der Mittelwert gehört zu n = ${n}. Was schätzt er: n · p oder p?`, `p ≈ ${fmt(est, 2)}`,
    [wl("Schätzung", "Der Mittelwert schätzt den Erwartungswert n · p.", `p\\approx\\frac{\\bar{x}}{n}=\\frac{${ftex(m, 2)}\\,\\text{Treffer}}{${n}\\,\\text{Versuche}}\\approx ${ftex(est, 2)}`)]);
  // Behauptung q: Ja (nahe) oder Nein (weit weg)
  const near = rng() < 0.5;
  const q = retry(() => {
    const cand = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7]);
    const dd = Math.abs(cand * n - m);
    return near ? (dd <= 0.8 ? cand : null) : (dd >= 2.5 ? cand : null);
  });
  const dist = Math.abs(q * n - m);
  const opts: MOpt[] = [
    { text: `Ja, das Mittel ${fmt(m, 2)} liegt nahe bei n · p = ${dText(roundDec(q * n, 2))}.`, ok: near, msg: "Vergleiche den Mittelwert mit n · p: Wie weit liegen sie auseinander?" },
    { text: `Nein, das Mittel ${fmt(m, 2)} weicht stark von n · p = ${dText(roundDec(q * n, 2))} ab.`, ok: !near, msg: "Vergleiche den Mittelwert mit n · p: Wie weit liegen sie auseinander?" },
  ];
  const s3 = step(`Ist die Behauptung p = ${dText(q)} mit dieser Liste vereinbar?`, [choiceOpts(rng, opts, false, true)], `Bei p = ${dText(q)} und n = ${n}: Welcher Mittelwert wäre zu erwarten?`, near ? "Ja, nahe bei n · p" : "Nein, stark abweichend",
    [wl("Erwartungswert", "Bei der Behauptung wäre der Mittelwert nahe bei n · p.", `n\\cdot p=${n}\\cdot ${dTex(q)}=${dTex(roundDec(q * n, 2))}\\,\\text{Treffer}`), wl("Vergleich", `Der Mittelwert ${fmt(m, 2)} liegt ${dist <= 0.8 ? "nahe an" : "weit weg von"} ${dText(roundDec(q * n, 2))}.`)]);
  return { intro, steps: [s1, s2, s3], context: `vgl3 n=${n}` };
}
export const histogrammVergleichenBlock: BlockDef = blk("binsim-histogramm-vergleichen", (level, rng) => (level === 1 ? vglStufe1(rng) : level === 2 ? vglStufe2(rng) : vglStufe3(rng)));
export { choiceFixed };
