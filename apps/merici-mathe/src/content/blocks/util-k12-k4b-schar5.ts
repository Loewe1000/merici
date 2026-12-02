// Jahrgang 12/13 · Kapitel 4.4 (Agent B), Teil 5: schar-wirkung.
// Regler (coord.sliders, ein Regler je Aufgabe, ohne Zahlanzeige) und Zuordnen von Kurven-Kärtchen zu Parameterwerten.

import type { BlockDef, Content, Rng, SliderGap } from "../types";
import { blk, byLevel, cl, pick, randInt, retry, shuffle, step, text, wl, type Draft, type Opt } from "./util-k12-k2c";
import { choiceOf, mathC } from "./util-k12-k4b-sc";

export const schar5Blocks: BlockDef[] = [];
const W = (title: string, t: string, math?: string) => wl(title, t, math);
const LETTERS = ["t", "a", "k", "b", "m"];
const dsp = (s: string) => s.replace(/-/g, "−").replace(".", ",");

interface Win { xMin: number; xMax: number; yMin: number; yMax: number; xStep: number; yStep: number }
const coordOf = (w: Win, extra: Record<string, unknown> = {}): Content =>
  ({ t: "coord", xMin: w.xMin, xMax: w.xMax, yMin: w.yMin, yMax: w.yMax, xStep: w.xStep, yStep: w.yStep, xLabelEvery: w.xStep, yLabelEvery: w.yStep, ...extra }) as Content;

interface RF { id: string; fn: string; tex: (L: string) => string; min: number; max: number; step: number; ps: number[]; xs: number[]; win: Win; y: (x: number, p: number) => number; start: (p0: number) => number; effect: { right: string; wrong: string[] }; q: (L: string) => string; high: string; low: string }
const RFAMS: RF[] = [
  { id: "px2", fn: "p*x^2", tex: (L) => `${L}x^{2}`, min: -2, max: 2, step: 0.5, ps: [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2], xs: [1, 2, -1, -2], win: { xMin: -3, xMax: 3, yMin: -9, yMax: 9, xStep: 1, yStep: 3 }, y: (x, p) => p * x * x, start: (p0) => (p0 === 1 ? -1 : 1),
    effect: { right: "enger", wrong: ["weiter", "nach oben verschoben"] }, q: (L) => `Für ${L} > 0: Wird ${L} größer, so wird die Parabel …`, high: "Der Graph ist noch zu steil.", low: "Der Graph ist noch zu flach." },
  { id: "px", fn: "p*x", tex: (L) => `${L}x`, min: -3, max: 3, step: 0.5, ps: [-3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3], xs: [1, 2, 3, -1, -2], win: { xMin: -4, xMax: 4, yMin: -10, yMax: 10, xStep: 1, yStep: 2 }, y: (x, p) => p * x, start: (p0) => (p0 === 1 ? -1 : 1),
    effect: { right: "steiler", wrong: ["flacher", "nach oben verschoben"] }, q: (L) => `Für ${L} > 0: Wird ${L} größer, so wird die Gerade …`, high: "Der Graph liegt noch zu hoch bei P.", low: "Der Graph liegt noch zu tief bei P." },
  { id: "x2p", fn: "x^2+p", tex: (L) => `x^{2}+${L}`, min: -4, max: 4, step: 0.5, ps: [-3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3], xs: [0, 1, -1, 2, -2], win: { xMin: -3, xMax: 3, yMin: -6, yMax: 12, xStep: 1, yStep: 2 }, y: (x, p) => x * x + p, start: () => 0,
    effect: { right: "nach oben verschoben", wrong: ["enger", "nach rechts verschoben"] }, q: (L) => `Wird ${L} größer, so wird die Parabel …`, high: "Der Graph liegt noch zu hoch.", low: "Der Graph liegt noch zu tief." },
];

function slideDraft(rng: Rng, L: string, fam: RF, name: string): { steps: ReturnType<typeof step>[]; ctx: string } {
  const { p0, x0 } = retry(() => {
    const pp = pick(rng, fam.ps), xx = pick(rng, fam.xs);
    const y = fam.y(xx, pp);
    return Math.abs(y) < fam.win.yMax - 0.5 && Math.abs(y) < fam.win.yMax && fam.y(xx, pp) !== fam.y(xx, fam.start(pp)) ? { p0: pp, x0: xx } : null;
  });
  const y0 = cl(fam.y(x0, p0), 6);
  const slider: SliderGap = { gap: "slider", fn: fam.fn, min: fam.min, max: fam.max, step: fam.step, start: fam.start(p0), answer: p0, label: L, graphLabel: name, hintHigh: fam.high, hintLow: fam.low, mistakes: [{ value: -p0, message: "Der Graph liegt auf der anderen Seite. Beobachte, wie sich der Graph bewegt, wenn du den Regler verschiebst.", why: `Setze P in den Term ein: Nur für ${L} = ${dsp(String(p0))} liegt P auf dem Graphen; der entgegengesetzte Wert liegt auf der anderen Seite.`, next: "Setze den x-Wert von P in den Term ein und löse nach dem Parameter auf.", short: "P in den Term einsetzen." }].filter((m) => m.value !== p0 && Math.abs(m.value) <= fam.max) };
  const eff = fam.effect;
  const opts: Opt[] = eff.wrong.map((t): Opt => ({ text: t, message: "Beobachte den Graphen, während du den Regler nach rechts schiebst.", why: "Der Parameter wirkt anders auf den Graphen.", next: "Schiebe den Regler und schau, was mit dem Graphen passiert.", short: "Wirkung beim Verschieben beobachten." }));
  const retryTxt = fam.id === "px2"
    ? `Setze $x = ${dsp(String(x0))}$ ein: $\\left(${dsp(String(x0))}\\right)^{2} = ${dsp(String(x0 * x0))}$, der Term lautet also $${x0 * x0 === 1 ? L : `${dsp(String(x0 * x0))}${L}`}$. Wie erhältst du daraus ${L}?`
    : fam.id === "px"
      ? `Setze $x = ${dsp(String(x0))}$ ein: Der Term lautet dort $${dsp(String(x0))} \\cdot ${L}$. Wie erhältst du daraus ${L}?`
      : `Setze $x = ${dsp(String(x0))}$ ein: $x^{2}$ wird ${dsp(String(x0 * x0))}, der Term lautet also $${dsp(String(x0 * x0))} + ${L}$. Wie erhältst du daraus ${L}?`;
  return {
    ctx: `wirk1: ${fam.id}`,
    steps: [
      { ...step(`Stell den Regler ${L} so ein, dass der Graph durch P geht.`, [mathC(`${name}_{${L}}(x)=${fam.tex(L)}`), coordOf(fam.win, { points: [{ at: [x0, y0], label: "P" }], sliders: [slider] })],
        `Setze $P(${dsp(String(x0))} | ${dsp(String(y0))})$ in $${name}_{${L}}(x) = ${fam.tex(L)}$ ein und löse die Gleichung nach ${L} auf.`, `${dsp(String(p0))}: ${name}_${L}(${dsp(String(x0))}) = ${dsp(String(y0))}`,
        [W("Bedingung", "P liegt auf dem Graphen.", `${name}_{${L}}(${x0 < 0 ? `-${-x0}` : x0})=${y0 < 0 ? `-${-y0}` : y0}\\;\\Rightarrow\\;${L}=${p0 < 0 ? `-${-p0}` : p0}`.replace(/\./g, "{,}"))]), hintRetry: retryTxt },
      step(fam.q(L), [choiceOf(rng, eff.right, opts, 1)], `Vergleiche die Graphen für ${L} = 1, ${L} = 2 und ${L} = 3: Was ändert sich?`, eff.right, [W("Wirkung", `Größeres ${L} wirkt so auf den Graphen.`)]),
    ],
  };
}

// --- Zuordnen -----------------------------------------------------------------------
interface MF { id: string; tex: (L: string) => string; fn: (p: number) => string; ps: number[]; win: Win; right: string; wrong: string[]; q: (L: string) => string; asked: string }
const MFAMS: MF[] = [
  { id: "par", tex: (L) => `x^{2}-2${L}x`, fn: (p) => `x^2-2*(${p})*x`, ps: [1, 2, 3], win: { xMin: -2, xMax: 8, yMin: -10, yMax: 8, xStep: 1, yStep: 2 }, right: "Der Scheitel wandert nach rechts und nach unten.", wrong: ["Der Scheitel wandert nur nach rechts.", "Der Scheitel wandert nur nach unten.", "Die Parabel wird enger."], q: (L) => `Was bewirkt ein größeres ${L}?`, asked: "Scheitel" },
  { id: "exp", tex: (L) => `e^{x-${L}}`, fn: (p) => `e^(x-(${p}))`, ps: [1, 2, 3], win: { xMin: -2, xMax: 5, yMin: -1, yMax: 6, xStep: 1, yStep: 1 }, right: "Der Graph wird nach rechts verschoben.", wrong: ["Der Graph wird nach links verschoben.", "Der Graph wird steiler.", "Der Graph wird nach oben verschoben."], q: (L) => `Was bewirkt ein größeres ${L}?`, asked: "Stelle" },
];
function matchDraft(rng: Rng, L: string, fam: MF, name: string, level: 2 | 3): { steps: ReturnType<typeof step>[]; ctx: string } {
  const ps = level === 3 ? [1, 2, 3, 4] : fam.ps;
  const hard = level === 3;
  const shift = (p: number) => `0.5*e^(1-0.2*x^2)+0.5*(${p})`;
  const win: Win = hard ? { xMin: -4, xMax: 4, yMin: 0, yMax: 4, xStep: 1, yStep: 0.5 } : fam.win;
  const order = shuffle(rng, ps.map((_p, i) => i));
  const letters = ["A", "B", "C", "D"].slice(0, ps.length);
  const fn = hard ? shift : fam.fn;
  // Karte j zeigt Parameter ps[order[j]]
  const cards: Content[] = order.map((i) => coordOf(win, { graphs: [{ fn: fn(ps[i]) }] }));
  const left = ps.map((p) => `${L} = ${p}`);
  const answer = ps.map((_p, i) => order.indexOf(i));
  const right = hard
    ? "Der Graph wird um t/2 nach oben verschoben, die Form bleibt."
    : fam.right;
  const wrongs = hard ? ["Der Graph wird in y-Richtung gestreckt.", "Der Graph wird nach rechts verschoben.", "Der Graph wird breiter."] : fam.wrong;
  const rr0 = hard ? right.replace("t/2", `${L}/2`) : right;
  const rr = rng() < 0.35 ? rr0.replace(/\.$/, ", ohne dass sich sonst etwas ändert.") : rr0;
  const o: Opt[] = wrongs.slice(0, 3).map((t): Opt => ({ text: rng() < 0.5 ? t : t.replace(/\.$/, ", ohne dass sich sonst etwas ändert."), message: "Vergleiche die Kurven nebeneinander: Was ändert sich von einem Parameterwert zum nächsten?", why: "Entscheidend ist, wie sich die Kurven mit wachsendem Parameter verändern.", next: hard ? "Vergleiche die Höhe der Hochpunkte." : `Vergleiche, wo die Kurven ${fam.asked === "Scheitel" ? "ihren Scheitel" : "die Höhe 1"} haben.`, short: "Kurven vergleichen." }));
  const defTex = hard ? `${name}_{${L}}(x)=\\frac{1}{2}e^{1-0{,}2x^{2}}+\\frac{${L}}{2}` : `${name}_{${L}}(x)=${fam.tex(L)}`;
  return {
    ctx: `wirk${level}: ${hard ? "shift" : fam.id}`,
    steps: [
      step("Ordne jedem Parameterwert die passende Kurve zu.", [mathC(defTex), { t: "match", left, right: letters, answer, rightCards: cards } as Content],
        hard ? `Vergleiche die Hochpunkte der ${ps.length} Kurven: Welche Höhe gehört zu ${L} = ${ps[0]}?` : fam.asked === "Scheitel" ? `Lies den Scheitel der Kurve für ${L} = ${ps[0]} ab: Wo liegt er?` : `Lies ab, wo jede Kurve die Höhe 1 erreicht, und vergleiche mit ${L} = ${ps[0]}.`, answer.map((a, i) => `${left[i]} → ${letters[a]}`).join("; "),
        [W("Ablesen", hard ? `Der Hochpunkt liegt bei y = ½·e + ½·${L}.` : fam.asked === "Scheitel" ? `Der Scheitel liegt bei (${L} | −${L}²).` : `e^(x−${L}) = 1 bei x = ${L}.`)]),
      step(fam.q(L), [choiceOf(rng, rr, o, 1)], `Vergleiche die Kurven für ${L} = ${ps[0]} und ${L} = ${ps[1]}: Was ändert sich?`, rr, [W("Wirkung", "Beschreibe die Veränderung von einer Kurve zur nächsten.")]),
    ],
  };
}

function wirkL1(rng: Rng): Draft {
  const L = pick(rng, LETTERS);
  const r = slideDraft(rng, L, pick(rng, RFAMS), "f");
  return { context: r.ctx, steps: r.steps };
}
function wirkL2(rng: Rng): Draft {
  const L = pick(rng, LETTERS);
  const r = matchDraft(rng, L, pick(rng, MFAMS), "f", 2);
  return { context: r.ctx, steps: r.steps };
}
function wirkL3(rng: Rng): Draft {
  const L = pick(rng, LETTERS);
  const v = randInt(rng, 0, 2);
  if (v === 0) { const r = matchDraft(rng, L, MFAMS[0], "f", 3); return { context: r.ctx, steps: r.steps }; }
  // Regler: e^(x − p) durch (p0 | 1) bzw. p·e^x durch (0 | p0)
  const up = rng() < 0.5; // P(x0 | e): p = x0 − 1; P(x0 | 1/e): p = x0 + 1
  const p0 = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5, 4]);
  const x0 = up ? p0 + 1 : p0 - 1;
  const y0 = up ? Math.E : 1 / Math.E;
  const w: Win = { xMin: -1, xMax: 7, yMin: -1, yMax: 5, xStep: 1, yStep: 1 };
  const slider: SliderGap = { gap: "slider", fn: "e^(x-p)", min: 0, max: 5, step: 0.5, start: 0, answer: p0, label: L, graphLabel: "f", hintHigh: "Der Graph liegt noch zu weit links.", hintLow: "Der Graph liegt noch zu weit rechts.", mistakes: [{ value: -p0, message: `Bei x − ${L} wird der Graph für positives ${L} nach rechts verschoben.` }].filter((m) => m.value >= 0) };
  const o: Opt[] = [
    { text: "nach links verschoben", message: "Beobachte, wohin der Graph wandert, wenn du den Regler nach rechts schiebst.", why: `Der Parameter steht im Exponenten als x − ${L}: Größeres ${L} verschiebt den Graphen nach rechts, nicht nach links.`, next: "Schiebe den Regler und beobachte den Graphen.", short: "Wirkung beobachten." },
    { text: "in y-Richtung gestreckt", message: "Beobachte, wohin der Graph wandert, wenn du den Regler nach rechts schiebst.", why: `Der Parameter steht im Exponenten als x − ${L}; er verschiebt den Graphen, statt ihn in y-Richtung zu strecken.`, next: "Schiebe den Regler und beobachte den Graphen.", short: "Wirkung beobachten." },
  ];
  return {
    context: "wirk3: exp",
    steps: [
      { ...step(`Stell den Regler ${L} so ein, dass der Graph durch P(${String(x0).replace(".", ",")} | ${up ? "e" : "1/e"}) geht.`, [mathC(`f_{${L}}(x)=e^{x-${L}}`), coordOf(w, { points: [{ at: [x0, y0], label: `P(${String(x0).replace(".", ",")} | ${up ? "e" : "1/e"})` }], sliders: [slider] })],
        `Setze $x = ${dsp(String(x0))}$ in $e^{x-${L}}$ ein: Welcher Exponent ergibt den y-Wert von P?`, `${dsp(String(p0))}`, [W("Bedingung", `Der Exponent x − ${L} muss an der Stelle von P gleich ${up ? "1" : "−1"} sein.`, `f_{${L}}(${String(x0).replace(".", "{,}")})=e^{${String(x0).replace(".", "{,}")}-${L}}=e^{${up ? "1" : "-1"}}\\;\\Rightarrow\\;${L}=${String(p0).replace(".", "{,}")}`)]), hintRetry: `Setze $x = ${dsp(String(x0))}$ ein: Der Exponent wird $${dsp(String(x0))} - ${L}$. Er soll ${up ? "1" : "−1"} ergeben.` },
      step(`Wird ${L} größer, so wird der Graph …`, [choiceOf(rng, "nach rechts verschoben", o, 1)], `Vergleiche die Graphen für ${L} = 1 und ${L} = 2: In welche Richtung wandert die Kurve?`, "nach rechts verschoben", [W("Wirkung", "Ein größerer Parameter schiebt den Graphen nach rechts.")]),
    ],
  };
}
schar5Blocks.push(blk("schar-wirkung", byLevel((_l, r) => wirkL1(r), (_l, r) => wirkL2(r), (_l, r) => wirkL3(r))));
void text;
