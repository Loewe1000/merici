// Jahrgang 12/13 · Kapitel 10 (Datei c): Streifzug Exponentialverteilung – expvert-modell-dichte, expvert-wahrscheinlichkeit, expvert-halbwertszeit.
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (nur importieren), util-k12-k10c.ts.

import type { BlockDef, Content, Rng } from "../types";
import { blk, choiceOpts, fml, pick, rat, retry, shuffle, text, wl, type MOpt } from "./util-k12-k8";
import { step } from "./util-k12-k9a";
import { cl, T, tm } from "./util-k12-k2c";
import { roundDec, safeRound } from "./util-k12-k9";
import { histBars, histData, niceAxis, type HistClass, type HistKind } from "./util-k12-k10";
import { choiceBalPick, mis } from "./util-k12-k10a";
import { nfx as nf, conceptStep, edge, type Concept, type Draft } from "./util-k12-k10c";

type Coord = Extract<Content, { t: "coord" }>;
const dT = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", ",");
const dX = (v: number, d: number): string => cl(v, d).toFixed(d).replace(".", "{,}");
/** Zahl ohne Endnullen als Text und TeX */
const nT = (v: number): string => String(cl(v, 6)).replace(".", ",");
const nX = (v: number): string => String(cl(v, 6)).replace(".", "{,}");
const nI = (v: number): string => String(cl(v, 6)); // Eingabe mit Punkt (Term-Feld)

// ===========================================================================
// Kontexte

interface ECtx { id: string; dat: string; /** Satz: „Die Wartezeit T an einem Schalter (in min) ist exponentialverteilt.“ */ lead: string; letter: string; unit: string; per: string; mus: number[]; thing: string }
const ECTX: ECtx[] = [
  { id: "schalter", dat: "min", lead: "Die Wartezeit T an einem Schalter (in min) ist exponentialverteilt.", letter: "T", unit: "min", per: "pro Minute", mus: [1.25, 2, 2.5, 4, 5, 8, 10], thing: "Wartezeit" },
  { id: "telefon", dat: "min", lead: "Die Dauer T eines Telefongesprächs (in min) ist exponentialverteilt.", letter: "T", unit: "min", per: "pro Minute", mus: [1.25, 2, 2.5, 4, 5, 8, 10], thing: "Gesprächsdauer" },
  { id: "geraet", dat: "Jahren", lead: "Die Lebensdauer T eines Geräts (in Jahren) ist exponentialverteilt.", letter: "T", unit: "Jahre", per: "pro Jahr", mus: [2, 2.5, 4, 5, 8, 10, 20, 25], thing: "Lebensdauer" },
  { id: "stoerung", dat: "Tagen", lead: "Die Zeit T bis zur nächsten Störung einer Anlage (in Tagen) ist exponentialverteilt.", letter: "T", unit: "Tage", per: "pro Tag", mus: [4, 5, 8, 10, 20, 25, 40, 50], thing: "Zeit bis zur Störung" },
  { id: "lampe", dat: "Monaten", lead: "Die Lebensdauer T einer Lampe (in Monaten) ist exponentialverteilt.", letter: "T", unit: "Monate", per: "pro Monat", mus: [20, 25, 40, 50], thing: "Lebensdauer" },
  { id: "hotline", dat: "min", lead: "Die Zeit T bis zum nächsten Anruf bei einer Hotline (in min) ist exponentialverteilt.", letter: "T", unit: "min", per: "pro Minute", mus: [1.25, 2, 2.5, 4, 5, 8, 10], thing: "Zeit bis zum Anruf" },
];
/** Fenster und Dichtekurve der Exponentialverteilung; optional Fläche */
function expCoord(lambda: number, unit: string, area?: { from: number; to: number }): Coord {
  const need = 4.5 / lambda;
  const ax = niceAxis(0, need, 10, [0.5, 1, 2, 4, 5, 10, 20, 25, 50, 100]);
  const ay = niceAxis(0, 1.15 * lambda, 8, [0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.5, 1]);
  const fn = `${nI(lambda)}*exp(-${nI(lambda)}*x)`;
  const c: Coord = {
    t: "coord", xMin: 0, xMax: ax.max, yMin: 0, yMax: ay.max, xStep: ax.step, yStep: ay.step, xLabelEvery: ax.step * Math.max(1, Math.ceil(ax.cells / 5)), yLabelEvery: ay.step, xLabel: `Zeit in ${unit}`, yLabel: "Dichte",
    graphs: [{ fn, domain: [0, ax.max] }],
  };
  if (area) c.areas = [{ fn, from: area.from, to: Math.min(area.to, ax.max), sign: "pos" }];
  return c;
}

// ===========================================================================
// expvert-modell-dichte

const SIT_EXP = ["Die Dauer von Telefongesprächen", "Die Wartezeit bis zum nächsten Anruf bei einer Hotline", "Die Zeit zwischen zwei Störungen einer Anlage", "Die Lebensdauer eines Bauteils, das ohne Verschleiß zufällig ausfällt", "Die Zeit zwischen zwei Fehlalarmen einer Brandmeldeanlage"];
const SIT_NORM = ["Die Körpergröße der Jungen eines Jahrgangs", "Die Füllmenge von Saftkartons aus einer Anlage", "Der Durchmesser gefertigter Bolzen", "Die Masse von Äpfeln einer Sorte", "Die Länge von Schrauben aus einer Maschine"];
const SIT_BI = ["Die Körpergröße in einer Gruppe aus Kindern und Erwachsenen", "Die Schuhgröße in einer gemischten Gruppe aus Männern und Frauen", "Die Tageszeit, zu der Gäste in einem Café sitzen (Frühstück und Mittagessen)", "Die Masse der Fahrzeuge auf einer Landstraße (Pkw und Lastwagen)"];
function histClasses(counts: number[], a0: number, w: number): HistClass[] {
  const n = counts.reduce((s, c) => s + c, 0);
  return counts.map((c, i) => ({ a: a0 + i * w, b: a0 + (i + 1) * w, h: c / (n * w) }));
}
function mdS1(rng: Rng): Draft {
  const K = 8, w = pick(rng, [1, 2]), a0 = pick(rng, [10, 20, 30, 40]);
  const mu = a0 + (K * w) / 2 + pick(rng, [-0.5, 0, 0.5]) * w, sg = pick(rng, [1.3, 1.5, 1.7]) * w;
  const kinds: HistKind[] = shuffle(rng, ["normal", "skewed", "bimodal"]);
  const sets = kinds.map((k) => histData(k, { mu, sigma: sg, a0, w, k: K, n: 200 }, rng));
  const base = sets.map((s) => histClasses(s, a0, w));
  const ref = histBars(base[sets.findIndex((s) => Math.max(...s) === Math.max(...sets.map((x) => Math.max(...x))))], { hideY: true });
  const cards = base.map((cl0) => histBars(cl0, { hideY: true, yStep: ref.yStep, yMax: ref.yMax, xLabel: "Messwert" }));
  const target: HistKind = pick(rng, ["skewed", "skewed", "normal", "bimodal"]);
  const sit = pick(rng, target === "skewed" ? SIT_EXP : target === "normal" ? SIT_NORM : SIT_BI);
  const L = ["A", "B", "C"];
  const ans = kinds.indexOf(target);
  const msg = (k: HistKind): string => (k === "skewed" ? "Dieses Histogramm fällt von links nach rechts ab: Kleine Werte sind am häufigsten." : k === "normal" ? "Dieses Histogramm hat genau einen Gipfel in der Mitte und ist symmetrisch." : "Dieses Histogramm hat zwei Gipfel.");
  const s1 = step(`Welches Histogramm passt zu „${sit}“?`, [{ t: "choice", options: L, answer: [ans], cards, mistakes: [0, 1, 2].filter((i) => i !== ans).map((i) => ({ option: i, message: msg(kinds[i]) })) }],
    target === "skewed" ? `Zu „${sit}“: Wird es nach rechts seltener oder häufiger?` : target === "normal" ? `Zu „${sit}“: Gibt es eine typische Größe in der Mitte?` : `Zu „${sit}“: Zeigen sich zwei getrennte Gruppen?`, `Histogramm ${L[ans]}`,
    [wl("Form zuordnen", target === "skewed" ? "Bei exponentialverteilten Größen sind kurze Werte am häufigsten, die Häufigkeit nimmt nach rechts ab." : target === "normal" ? "Bei einer Normalverteilung gibt es einen Gipfel in der Mitte und die Verteilung ist symmetrisch." : "Mischt man zwei Gruppen, entstehen zwei Gipfel.", undefined, kinds.map((k, i) => `${L[i]}: ${k === "skewed" ? "fällt von links nach rechts ab" : k === "normal" ? "ein Gipfel, symmetrisch" : "zwei Gipfel"}`))]);
  const c = pick(rng, ECTX);
  const dirMu = rng() < 0.5;
  const mu0 = pick(rng, c.mus);
  const lam = cl(1 / mu0, 6);
  const per = c.per;
  const s2 = dirMu
    ? step(`${c.lead} Der Erwartungswert ist μ = ${nT(mu0)} ${c.unit}. Bestimme den Parameter λ (${per}).`, [text("λ = ", nf(lam, { unit: per, mistakes: [mis(mu0, "Das ist μ. Der Parameter λ ist der Kehrwert von μ.", "Für die Exponentialverteilung gilt μ = 1 : λ.", "Bilde den Kehrwert.")] }))],
      `μ = ${nT(mu0)} ${c.unit}: Bilde den Kehrwert 1 : ${nT(mu0)}. Welche Einheit hat das Ergebnis?`, nT(lam),
      [wl("Kehrwert", "Der Erwartungswert ist der Kehrwert von λ.", al([`\\lambda&=\\frac{1}{\\mu}=\\frac{1}{${nX(mu0)}\\,\\text{${c.unit}}}`, `&=${nX(lam)}\\,\\text{${per}}`]))])
    : step(`${c.lead} Der Parameter ist λ = ${nT(lam)} ${per}. Bestimme den Erwartungswert μ.`, [text("μ = ", nf(mu0, { unit: c.unit, mistakes: [mis(lam, "Das ist λ. Der Erwartungswert ist der Kehrwert von λ.", "Für die Exponentialverteilung gilt μ = 1 : λ.", "Bilde den Kehrwert.")] }))],
      `λ = ${nT(lam)} ${per}: Bilde den Kehrwert 1 : ${nT(lam)}. Welche Einheit hat das Ergebnis?`, nT(mu0),
      [wl("Kehrwert", "Der Erwartungswert ist der Kehrwert von λ.", `\\mu=\\frac{1}{\\lambda}=\\frac{1}{${nX(lam)}}=${nX(mu0)}\\,\\text{${c.unit}}`)]);
  return { steps: [s1, s2], context: `md 1 ${target} ${c.id} ${mu0} ${dirMu}` };
}
const al = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\ ")}\\end{aligned}`;
function mdS2(rng: Rng): Draft {
  const c = pick(rng, ECTX);
  const mu0 = pick(rng, c.mus);
  const lam = cl(1 / mu0, 6);
  const ansTerm = `-${nI(mu0)}c*e^(-${nI(lam)}x)`;
  const wrongs = [
    tm(`${nI(mu0)}c*e^(-${nI(lam)}x)`, "Das Vorzeichen stimmt nicht: Beim Integrieren von e^(−λx) entsteht ein Faktor mit Minus.", "Die Ableitung von e^(−λx) ist −λ · e^(−λx); beim Integrieren ist es umgekehrt.", "Achte auf das Minus im Exponenten."),
    tm(`-${nI(lam)}c*e^(-${nI(lam)}x)`, "Beim Integrieren wird durch λ geteilt, nicht mit λ multipliziert.", "Der Faktor ist 1 : λ.", "Teile durch den Faktor im Exponenten."),
    tm(`-c*e^(-${nI(lam)}x)`, "Der Faktor 1 : λ fehlt.", "Die innere Ableitung des Exponenten ist −λ; beim Integrieren braucht man deren Kehrwert.", "Teile durch −λ."),
  ].filter((m) => m.term !== ansTerm);
  const slot0 = T(ansTerm, wrongs, { vars: ["x", "c"], powers: false, fraction: true });
  const slot1 = nf(mu0, { mistakes: [mis(lam, "Der Faktor vor c ist 1 : λ, nicht λ.", "Aus dem Term in der Klammer ergibt sich 0 − (−(1 : λ) · c).", "Setze die Grenzen 0 und ∞ ein.")] });
  const m: Content = { t: "math", tex: "\\bigl[F(x)\\bigr]_{0}^{\\infty}=\\slot{0}\\cdot c", slots: [slot1] };
  const intg: Content = { t: "math", tex: `\\int_{0}^{\\infty}c\\cdot e^{-${nX(lam)}x}\\,\\mathrm{d}x`, align: "left" };
  const s0 = { ...step("Gib eine Stammfunktion F von c · e^(−λx) bezüglich x an (ohne + C).", [intg, text("F(x) = ", slot0)], `Für λ = ${nT(lam)}: Welcher Faktor tritt beim Integrieren von e^(−λx) auf?`, `−${nT(mu0)}c · e^(−${nT(lam)}x)`, [wl("Stammfunktion", `Der Faktor ist −1 : ${nT(lam)} = −${nT(mu0)}.`, `F(x)=-${nX(mu0)}\\,c\\cdot e^{-${nX(lam)}x}`)]), hintRetry: `Beim Integrieren von e^(−${nT(lam)}x) bleibt der Exponent. Du teilst durch den Faktor im Exponenten und setzt ein Minus davor.` };
  const s1 = { ...step("Setze die Grenzen 0 und ∞ ein: Der Wert des Integrals ist ein Vielfaches von c.", [m],
    `Bei λ = ${nT(lam)}: Welcher Wert bleibt von F an der unteren Grenze 0 übrig?`, `−${nT(mu0)}c · e^(−${nT(lam)}x) und ${nT(mu0)}`,
    [wl("Stammfunktion", `Beim Integrieren von e^(−${nT(lam)}x) kommt der Faktor −1 : ${nT(lam)} = −${nT(mu0)} hinzu.`, al([`\\int_{0}^{\\infty}c\\cdot e^{-${nX(lam)}x}\\,\\mathrm{d}x&=\\Bigl[-${nX(mu0)}\\,c\\cdot e^{-${nX(lam)}x}\\Bigr]_{0}^{\\infty}`, `&=0-\\bigl(-${nX(mu0)}\\,c\\bigr)`, `&=${nX(mu0)}\\cdot c`]))]), hintRetry: `Für x → ∞ geht e^(−${nT(lam)}x) gegen 0, also ist F(∞) = 0. Setze dann x = 0 ein.` };
  const s2 = step("Bestimme c aus der Bedingung, dass die Fläche 1 ist.", [text("c = ", nf(lam, { mistakes: [mis(mu0, "Das ist der Faktor vor c, nicht c selbst: Löse die Gleichung nach c auf.", "Aus (1 : λ) · c = 1 folgt c = λ.", "Teile beide Seiten durch den Faktor vor c.")] }))],
    `Teile beide Seiten der Gleichung ${nT(mu0)} · c = 1 durch ${nT(mu0)}.`, nT(lam),
    [wl("Gleichung lösen", "Teile durch den Faktor vor c:", `${nX(mu0)}\\cdot c=1\\;\\Rightarrow\\;c=\\frac{1}{${nX(mu0)}}=${nX(lam)}`)]);
  const dAns = `${nI(lam)}e^(-${nI(lam)}x)`;
  const dWrong = [
    tm(`e^(-${nI(lam)}x)`, "Dann ist die Fläche unter der Kurve nicht 1: Der Faktor c fehlt.", "Die Dichte ist c · e^(−λx) mit dem berechneten c.", "Setze c ein."),
    tm(`${nI(mu0)}e^(-${nI(lam)}x)`, "Hier steht der Kehrwert von c vor der e-Funktion.", "Der Vorfaktor ist c = λ, nicht 1 : λ.", "Setze das berechnete c ein."),
  ].filter((x) => x.term !== dAns);
  const s3 = step("Gib die Dichte f(x) für x ≥ 0 an.", [text("f(x) = ", T(dAns, dWrong, { vars: ["x"], fraction: true }))], `Für λ = ${nT(lam)}: Welchen Vorfaktor braucht die Dichte, damit die Fläche 1 bleibt?`, `f(x) = ${nT(lam)} · e^(−${nT(lam)}x)`,
    [wl("Dichte", "Mit c = λ gilt für x ≥ 0:", `f(x)=${nX(lam)}\\cdot e^{-${nX(lam)}x}`)]);
  const viaMu = rng() < 0.5;
  const head = viaMu ? c.lead.replace(" ist exponentialverteilt.", " ist exponentialverteilt mit dem Erwartungswert ") + `${nT(mu0)} ${c.unit}.` : c.lead.replace(" ist exponentialverteilt.", " ist exponentialverteilt mit dem Parameter λ = ") + `${nT(lam)} ${c.per}.`;
  return { intro: [text(`${head} Gesucht ist die Dichte f(x) = c · e^(−λx) für x ≥ 0.`)], steps: [s0, s1, s2, s3], context: `md 2 ${c.id} ${mu0} ${viaMu}` };
}
const CARDS3B = [
  "Zuerst eine Stammfunktion von $c\\,e^{-\\lambda x}$ suchen: $-\\frac{c}{\\lambda}\\,e^{-\\lambda x}$",
  "Die Grenzen 0 und b einsetzen und die Differenz bilden: $-\\frac{c}{\\lambda}\\,e^{-\\lambda b}+\\frac{c}{\\lambda}$",
  "b gegen unendlich gehen lassen: $e^{-\\lambda b}\\to 0$, der Wert des Integrals ist $\\frac{c}{\\lambda}$",
  "Die Fläche muss 1 sein: Aus $\\frac{c}{\\lambda}=1$ folgt $c=\\lambda$",
];
const CARDS3 = [
  "Eine Stammfunktion bilden: $-\\frac{c}{\\lambda}\\,e^{-\\lambda x}$",
  "Obere Grenze b und untere Grenze 0 einsetzen: $-\\frac{c}{\\lambda}\\,e^{-\\lambda b}-\\bigl(-\\frac{c}{\\lambda}\\bigr)$",
  "Grenzwert für b → ∞: $e^{-\\lambda b}\\to 0$, also ist das Integral $\\frac{c}{\\lambda}$",
  "Die Gleichung $\\frac{c}{\\lambda}=1$ nach c auflösen: $c=\\lambda$",
];
function mdS3(rng: Rng): Draft {
  const CS = rng() < 0.5 ? CARDS3 : CARDS3B;
  const order = retry(() => { const o = shuffle(rng, CS.map((_, i) => i)); return o.some((v, i) => v !== i) ? o : null; });
  const sortC: Content = { t: "sort", items: order.map((i) => CS[i]), answer: [0, 1, 2, 3].map((i) => order.indexOf(i)), direction: "Die Herleitung von c = λ von oben (zuerst) nach unten (zuletzt)." };
  const s1 = { ...step(pick(rng, ["Bringe die Schritte der Herleitung c = λ in die richtige Reihenfolge.", "Ordne die Schritte, mit denen man zeigt, dass c = λ gelten muss.", "In welcher Reihenfolge leitet man aus der Normierung c = λ her?"]), [sortC], "Welcher Schritt mit der Stammfunktion kommt vor dem Einsetzen von 0 und b?", "Stammfunktion, Grenzen, Grenzwert, Gleichung",
    [wl("Herleitung", "Die Normierung verlangt, dass das Integral über die Dichte 1 ist.", al(["\\int_{0}^{\\infty}c\\,e^{-\\lambda x}\\,\\mathrm{d}x&=\\Bigl[-\\frac{c}{\\lambda}e^{-\\lambda x}\\Bigr]_{0}^{\\infty}", "&=0-\\Bigl(-\\frac{c}{\\lambda}\\Bigr)=\\frac{c}{\\lambda}", "\\frac{c}{\\lambda}=1\\;&\\Rightarrow\\;c=\\lambda"]))]), hintRetry: `Zuerst wird die Stammfunktion −(c : λ) · e^(−λx) gebildet. Danach setzt du die Grenzen 0 und b ein.` };
  const lam = pick(rng, [0.25, 0.4, 0.5, 0.2, 0.1, 0.8, 0.05, 0.125, 0.04]);
  const f = (cc: number, ll: number): string => `${cc === 1 ? "" : nX(cc)}e^{-${ll === 1 ? "" : nX(ll)}x}`;
  const intg = (cc: number, ll: number): number => cc / ll;
  const raw: { c: number; l: number }[] = [{ c: 1, l: lam }, { c: cl(2 * lam, 6), l: lam }, { c: lam, l: cl(2 * lam, 6) }, { c: cl(lam / 2, 6), l: lam }, { c: cl(3 * lam, 6), l: lam }, { c: lam, l: cl(lam / 2, 6) }];
  const seen = new Set<string>([f(lam, lam)]);
  const cands = raw.filter((x) => { const t = f(x.c, x.l); if (seen.has(t)) return false; seen.add(t); return true; });
  const optsB: MOpt[] = cands.map((x) => ({ text: `$${f(x.c, x.l)}$`, ok: false, msg: `Hier ergibt das Integral ${nT(cl(intg(x.c, x.l), 4))}, nicht 1: Der Vorfaktor muss gleich dem Faktor im Exponenten sein.` }));
  const right: MOpt = { text: `$${nX(lam)}e^{-${nX(lam)}x}$`, ok: true };
  const c2 = choiceBalPick(rng, right, optsB, 3);
  const s2 = step(pick(rng, ["Welche Funktion ist eine Dichte für x ≥ 0?", "Welche dieser Funktionen kann als Dichte einer Exponentialverteilung dienen (x ≥ 0)?", "Bei welcher Funktion ist die Fläche unter der Kurve von 0 bis ∞ gleich 1?"]), [c2.content], `Mit λ = ${nT(lam)}: Wann ergibt die Fläche unter c · e^(−λx) den Wert 1?`, `${nT(lam)} · e^(−${nT(lam)}x)`,
    [wl("Normierung", "Für f(x) = c · e^(−λx) ist das Integral über [0; ∞) gleich c : λ. Es ist 1, wenn c = λ gilt.", `\\int_{0}^{\\infty}c\\,e^{-\\lambda x}\\,\\mathrm{d}x=\\frac{c}{\\lambda}`)]);
  const g = retry(() => { const mu = pick(rng, [1.5, 2.5, 3.5, 4.5, 0.4, 0.75, 0.6, 1.25]); const r = rat(100, Math.round(mu * 100)); return r.d !== 1 ? { mu, r } : null; });
  const muR = rat(Math.round(g.mu * 100), 100);
  const m3 = fml(["\\lambda=\\frac{1}{", nX(g.mu), "}=", { fg: g.r, wrong: [[muR, "Das ist μ. Der Parameter λ ist der Kehrwert von μ."]] }]);
  const s3 = { ...step(`Eine Größe ist exponentialverteilt mit dem Erwartungswert μ = ${nT(g.mu)}. Bestimme λ als Bruch.`, [m3], `Mit μ = ${nT(g.mu)}: Welcher Bruch entsteht aus 1 : μ?`, `λ = ${g.r.n}/${g.r.d}`,
    [wl("Kehrwert", "λ ist der Kehrwert von μ:", `\\lambda=\\frac{1}{${nX(g.mu)}}=\\frac{${g.r.n}}{${g.r.d}}`)]), hintRetry: `Schreibe 1 : ${nT(g.mu)} als 100 : ${Math.round(g.mu * 100)}. Kürze diesen Bruch.` };
  return { steps: [s1, s2, s3], context: `md 3 ${lam} ${g.mu}` };
}
export const modellDichteBlock: BlockDef = blk("expvert-modell-dichte", (level, rng) => (level === 1 ? mdS1(rng) : level === 2 ? mdS2(rng) : mdS3(rng)));

// ===========================================================================
// expvert-wahrscheinlichkeit

const AUS = (s: string): string => `$${s}$`;
function bGrid(rng: Rng, lam: number, lo = 0.25, hi = 3): number {
  const cands: number[] = [];
  for (let b = 0.5; b <= 100; b += 0.5) { const k = lam * b; if (k >= lo && k <= hi) cands.push(b); }
  return pick(rng, cands);
}
const e0 = (lam: number, x: number): number => Math.exp(-lam * x);
function pickCtxLam(rng: Rng): { c: ECtx; mu: number; lam: number } {
  const c = pick(rng, ECTX);
  const mu = pick(rng, c.mus);
  return { c, mu, lam: cl(1 / mu, 6) };
}
function wsS1(rng: Rng): Draft {
  const g = retry(() => {
    const { c, mu, lam } = pickCtxLam(rng);
    const b = bGrid(rng, lam, 0.3, 2.5);
    const P = 1 - e0(lam, b);
    if (!safeRound(P, 4, [1 - roundDec(e0(lam, b), 4)])) return null;
    return { c, mu, lam, b, P };
  });
  const { c, lam, b, P } = g;
  const pic = expCoord(lam, c.unit, { from: 0, to: b });
  const ex = `-${nX(lam)}\\cdot ${nX(b)}`;
  const ok = `1-e^{${ex}}`;
  const bads: MOpt[] = [
    { text: AUS(`e^{${ex}}`), ok: false, msg: "Das ist die Wahrscheinlichkeit für das Gegenereignis X > b, also die Fläche rechts von b." },
    { text: AUS(`${nX(lam)}\\cdot ${nX(b)}`), ok: false, msg: "Das Produkt λ · b ist keine Fläche unter der Kurve: Die Fläche ist das Integral über die Dichte." },
    { text: AUS(`1-e^{-${nX(b)}}`), ok: false, msg: "Der Faktor λ im Exponenten fehlt: Es steht e^(−λb)." },
    { text: AUS(`${nX(lam)}\\cdot e^{${ex}}`), ok: false, msg: "Das ist der Wert der Dichte an der Stelle b, nicht die Fläche links davon." },
  ];
  const c1 = choiceBalPick(rng, { text: AUS(ok), ok: true }, bads, 3);
  const intro = text(`${c.lead.replace(" ist exponentialverteilt.", " ist exponentialverteilt mit λ = ")}${nT(lam)} ${c.per}. Die Fläche unter der Dichte von 0 bis ${nT(b)} ist grün.`);
  const s1 = { ...step(`Welcher Ansatz gehört zu P(${c.letter} ≤ ${nT(b)})?`, [c1.content], `Für die Grenze b = ${nT(b)}: Welcher Term beschreibt die Fläche links davon?`, `1 − e^(−${nT(cl(lam * b, 6))})`,
    [wl("Ansatz", "Mit der Stammfunktion −e^(−λx) ergibt sich:", al([`P(${c.letter}\\le ${nX(b)})&=\\int_{0}^{${nX(b)}}${nX(lam)}\\,e^{-${nX(lam)}x}\\,\\mathrm{d}x`, `&=\\Bigl[-e^{-${nX(lam)}x}\\Bigr]_{0}^{${nX(b)}}`, `&=1-e^{${ex}}`]))]), hintRetry: `Die Stammfunktion der Dichte ist −e^(−λx). Setze die Grenzen 0 und b ein und ziehe den unteren Wert vom oberen ab.` };
  const s2 = { ...step("Berechne die Wahrscheinlichkeit. Runde auf vier Dezimalen.", [text(`P(${c.letter} ≤ ${nT(b)}) ≈ `, nf(P, { round: 4, mistakes: [mis(roundDec(e0(lam, b), 4), "Das ist die Wahrscheinlichkeit für X > b. Gefragt ist die Fläche links von b.", "P(X ≤ b) = 1 − P(X > b).", "Ziehe den Wert von 1 ab.")] }))],
    `Mit λ = ${nT(lam)} und b = ${nT(b)}: Wie groß ist λ · b?`, dT(P, 4),
    [wl("Rechnen", `Mit λ = ${nT(lam)} und b = ${nT(b)} ist λ · b = ${nT(cl(lam * b, 6))}:`, `1-e^{-${nX(cl(lam * b, 6))}}\\approx ${dX(P, 4)}`)]), hintRetry: `λ · b = ${nT(lam)} · ${nT(b)} = ${nT(cl(lam * b, 6))}. Setze diesen Exponenten in 1 − e^(−λ · b) ein.` };
  return { intro: [intro, pic], steps: [s1, s2], context: `ws 1 ${c.id} ${lam} ${b}` };
}
function wsS2(rng: Rng): Draft {
  const g = retry(() => {
    const { c, mu, lam } = pickCtxLam(rng);
    const a = bGrid(rng, lam, 0.15, 1.5), d = bGrid(rng, lam, 0.4, 3);
    if (d <= a + 0.5) return null;
    const cc = bGrid(rng, lam, 0.3, 3);
    const P1 = e0(lam, a) - e0(lam, d), P2 = e0(lam, cc);
    if (!safeRound(P1, 4, [roundDec(e0(lam, a), 4) - roundDec(e0(lam, d), 4)]) || !safeRound(P2, 4, [roundDec(P2, 4)])) return null;
    if (P1 < 0.03) return null;
    return { c, mu, lam, a, d, cc, P1, P2 };
  });
  const { c, lam, a, d, cc, P1, P2 } = g;
  const pic = expCoord(lam, c.unit, { from: a, to: d });
  const ea = `-${nX(lam)}\\cdot ${nX(a)}`, ed = `-${nX(lam)}\\cdot ${nX(d)}`;
  const bads: MOpt[] = [
    { text: AUS(`e^{${ed}}-e^{${ea}}`), ok: false, msg: "Das Ergebnis wäre negativ: Die Wahrscheinlichkeit ist e^(−λa) − e^(−λb), die untere Grenze zuerst." },
    { text: AUS(`e^{${ed}}`), ok: false, msg: "Das ist nur die Wahrscheinlichkeit für X > b; der Teil bis zur unteren Grenze wird nicht abgezogen." },
    { text: AUS(`1-e^{${ed}}-e^{${ea}}`), ok: false, msg: "Es wird die Fläche zwischen den Grenzen gesucht, nicht eine Summe aus zwei Rändern." },
    { text: AUS(`e^{${ea}}+e^{${ed}}`), ok: false, msg: "Die beiden Werte müssen subtrahiert werden: Die Fläche zwischen a und b ist Differenz der Flächen rechts von a und rechts von b." },
  ];
  const c1 = choiceBalPick(rng, { text: AUS(`e^{${ea}}-e^{${ed}}`), ok: true }, bads, 3);
  const intro = text(`${c.lead.replace(" ist exponentialverteilt.", " ist exponentialverteilt mit λ = ")}${nT(lam)} ${c.per}. Die Fläche zwischen ${nT(a)} und ${nT(d)} ist grün.`);
  const s1 = { ...step(`Welcher Ansatz gehört zu P(${nT(a)} ≤ ${c.letter} ≤ ${nT(d)})?`, [c1.content], `Bei a = ${nT(a)} und b = ${nT(d)}: Welche zwei Flächen rechts davon werden voneinander abgezogen?`, `e^(−${nT(cl(lam * a, 6))}) − e^(−${nT(cl(lam * d, 6))})`,
    [wl("Ansatz", "Mit der Stammfunktion −e^(−λx):", al([`\\int_{${nX(a)}}^{${nX(d)}}${nX(lam)}\\,e^{-${nX(lam)}x}\\,\\mathrm{d}x&=\\Bigl[-e^{-${nX(lam)}x}\\Bigr]_{${nX(a)}}^{${nX(d)}}`, `&=e^{${ea}}-e^{${ed}}`]))]), hintRetry: `λ · a = ${nT(cl(lam * a, 6))} und λ · b = ${nT(cl(lam * d, 6))}. Welche Formel passt zu diesen Werten?` };
  const s2 = { ...step(`Berechne P(${nT(a)} ≤ ${c.letter} ≤ ${nT(d)}). Runde auf vier Dezimalen.`, [text("P ≈ ", nf(P1, { round: 4, mistakes: [mis(roundDec(e0(lam, d) - e0(lam, a), 4), "Eine Wahrscheinlichkeit ist nie negativ: Die untere Grenze kommt zuerst.", "Die Fläche zwischen a und b ist e^(−λa) − e^(−λb).", "Vertausche die beiden Werte.")] }))],
    `Mit λ = ${nT(lam)}: Welche Werte haben e^(−λ · ${nT(a)}) und e^(−λ · ${nT(d)})?`, dT(P1, 4),
    [wl("Rechnen", `Mit λ = ${nT(lam)}:`, `e^{-${nX(cl(lam * a, 6))}}-e^{-${nX(cl(lam * d, 6))}}\\approx ${dX(P1, 4)}`)]), hintRetry: `e^(−λ · a) ≈ ${dT(e0(lam, a), 4)} und e^(−λ · b) ≈ ${dT(e0(lam, d), 4)}. Welche Wahrscheinlichkeit ergibt sich daraus für ${nT(a)} ≤ ${c.letter} ≤ ${nT(d)}?` };
  const s3 = { ...step(`Berechne P(${c.letter} > ${nT(cc)}). Runde auf vier Dezimalen.`, [text("P ≈ ", nf(P2, { round: 4, mistakes: [mis(roundDec(1 - P2, 4), "Das ist die Wahrscheinlichkeit für X ≤ c, die Fläche links von c.", "P(X > c) = e^(−λc).", "Rechne e^(−λc) ohne die Differenz zu 1.")] }))],
    `Für die Grenze c = ${nT(cc)}: Welche Fläche der Dichte bleibt rechts davon übrig?`, dT(P2, 4),
    [wl("Rechnen", `Mit λ = ${nT(lam)} und c = ${nT(cc)}:`, `P(${c.letter}>${nX(cc)})=e^{-${nX(cl(lam * cc, 6))}}\\approx ${dX(P2, 4)}`)]), hintRetry: `λ · c = ${nT(lam)} · ${nT(cc)} = ${nT(cl(lam * cc, 6))}. Setze das in e^(−λ · c) ein.` };
  return { intro: [intro, pic], steps: [s1, s2, s3], context: `ws 2 ${c.id} ${lam} ${a} ${d} ${cc}` };
}
const DEV = [
  { name: "ein Akku", gen: "eines Akkus", pl: "Akkus", unit: "Jahre" }, { name: "eine Pumpe", gen: "einer Pumpe", pl: "Pumpen", unit: "Jahre" }, { name: "ein Lüfter", gen: "eines Lüfters", pl: "Lüfter", unit: "Jahre" }, { name: "ein Sensor", gen: "eines Sensors", pl: "Sensoren", unit: "Jahre" },
  { name: "ein Netzteil", gen: "eines Netzteils", pl: "Netzteile", unit: "Jahre" }, { name: "ein Motor", gen: "eines Motors", pl: "Motoren", unit: "Jahre" }, { name: "eine Festplatte", gen: "einer Festplatte", pl: "Festplatten", unit: "Jahre" }, { name: "ein Router", gen: "eines Routers", pl: "Router", unit: "Jahre" },
];
function wsS3(rng: Rng): Draft {
  const g = retry(() => {
    const d = pick(rng, DEV);
    const q = pick(rng, [0.05, 0.1, 0.15, 0.2, 0.25]);
    const t = pick(rng, [2, 3, 4, 5]);
    const lam = -Math.log(1 - q);
    const P = Math.pow(1 - q, t);
    const lamR = roundDec(lam, 4);
    if (!safeRound(lam, 4)) return null;
    if (!safeRound(P, 4, [Math.exp(-lamR * t)])) return null;
    const N = pick(rng, [100, 200, 500, 1000]);
    if (!edge(N * P, 0)) return null;
    return { d, q, t, lam, P, N };
  });
  const { d, q, t, lam, P, N } = g;
  const pct = Math.round(q * 100);
  const intro = text(`Die Lebensdauer X (in Jahren) ${d.gen} ist exponentialverteilt. Mit der Wahrscheinlichkeit ${nT(q)} (${pct} %) fällt ${d.name} innerhalb des ersten Jahres aus, also P(X ≤ 1) = ${nT(q)}.`);
  const s1 = { ...step("Bestimme den Parameter λ (pro Jahr). Runde auf vier Dezimalen.", [text("λ ≈ ", nf(lam, { round: 4, unit: "pro Jahr", mistakes: [mis(q, "Das ist die Wahrscheinlichkeit P(X ≤ 1). Es gilt 1 − e^(−λ) = q; löse das nach λ auf.", "Aus 1 − e^(−λ) = q folgt λ = −ln(1 − q).", "Löse die Gleichung mit dem Logarithmus."), mis(cl(-Math.log(q), 6), "Das ist −ln(q). Es muss −ln(1 − q) heißen.", "Aus 1 − e^(−λ) = q folgt e^(−λ) = 1 − q.", "Isoliere e^(−λ) und logarithmiere.")] }))],
    `Mit P(X ≤ 1) = ${nT(q)}: Welche Gleichung für e^(−λ) bleibt nach dem Umstellen?`, dT(lam, 4),
    [wl("λ bestimmen", "Aus P(X ≤ 1) = q:", `\\begin{aligned}1-e^{-\\lambda}&=${nX(q)}\\\\ e^{-\\lambda}&=${nX(cl(1 - q, 6))}\\\\ \\lambda&=-\\ln(${nX(cl(1 - q, 6))})\\approx ${dX(lam, 4)}\\,\\text{pro Jahr}\\end{aligned}`)]), hintRetry: `1 − ${nT(q)} = ${nT(cl(1 - q, 6))}, also e^(−λ) = ${nT(cl(1 - q, 6))}. Bilde davon den Logarithmus.` };
  const s2 = { ...step(`Mit welcher Wahrscheinlichkeit hält ${d.name} länger als ${t} Jahre? Rechne mit dem genauen λ und runde auf vier Dezimalen.`, [text(`P(X > ${t}) ≈ `, nf(P, { round: 4, mistakes: [mis(roundDec(1 - P, 4), `Das ist die Wahrscheinlichkeit, dass ${d.name} innerhalb von ${t} Jahren ausfällt.`, "P(X > t) = e^(−λt) = (1 − q)^t.", "Rechne mit der Fläche rechts von t.")] }))],
    `Für t = ${t}: Welche Potenz von e^(−λ) gehört zur Überlebenswahrscheinlichkeit?`, dT(P, 4),
    [wl("Überlebenswahrscheinlichkeit", `Mit e^(−λ) = ${nT(cl(1 - q, 6))}:`, al([`P(X>${t})&=e^{-\\lambda\\cdot ${t}}=\\bigl(e^{-\\lambda}\\bigr)^{${t}}`, `&=${nX(cl(1 - q, 6))}^{${t}}\\approx ${dX(P, 4)}`]))]), hintRetry: `Aus Schritt 1 ist e^(−λ) = ${nT(cl(1 - q, 6))}. Welchen Wert hat die Potenz mit dem Exponenten ${t}?` };
  const s3 = { ...step(`${N} gleichartige ${d.pl} werden ${t} Jahre lang beobachtet. Wie viele davon sind nach ${t} Jahren vermutlich noch intakt? Runde auf ganze ${d.pl}.`, [text("etwa ", nf(N * P, { round: 0, unit: d.pl }))],
    `Multipliziere die Überlebenswahrscheinlichkeit aus Schritt 2 mit ${N}.`, String(Math.round(N * P)),
    [wl("Hochrechnen", "Anzahl mal Wahrscheinlichkeit:", `${N}\\cdot ${dX(P, 4)}\\approx ${Math.round(N * P)}\\,\\text{${d.pl}}`)]), hintRetry: `Rechne mit ${dT(P, 4)} als Anteil, nicht in Prozent.` };
  return { intro: [intro], steps: [s1, s2, s3], context: `ws 3 ${d.pl} ${q} ${t} ${N}` };
}
export const wahrscheinlichkeitBlock: BlockDef = blk("expvert-wahrscheinlichkeit", (level, rng) => (level === 1 ? wsS1(rng) : level === 2 ? wsS2(rng) : wsS3(rng)));

// ===========================================================================
// expvert-halbwertszeit

const LN2 = Math.LN2;
function hzS1(rng: Rng): Draft {
  const c = pick(rng, ECTX.filter((x) => ["geraet", "lampe", "stoerung"].includes(x.id)));
  const mu = pick(rng, c.mus.filter((m) => [4, 5, 8, 10, 20, 25, 50].includes(m)));
  const lam = cl(1 / mu, 6);
  const t = LN2 / lam;
  if (!edge(t, 1)) return hzS1(rng);
  const L = nX(lam);
  const intro = text(`${c.lead.replace(" ist exponentialverteilt.", " ist exponentialverteilt mit λ = ")}${nT(lam)} ${c.per}. Gesucht ist die Zeit t, nach der die Hälfte ausgefallen ist: P(${c.letter} ≤ t) = 0,5.`);
  const okA: MOpt = { text: AUS(`e^{-${L}t}=0{,}5`), ok: true };
  const badA: MOpt[] = [{ text: AUS(`e^{-${L}t}=1{,}5`), ok: false, msg: "Aus 1 − e^(−λt) = 0,5 folgt e^(−λt) = 1 − 0,5, nicht 1 + 0,5." }, { text: AUS(`e^{${L}t}=0{,}5`), ok: false, msg: "Das Minus im Exponenten bleibt beim Umstellen erhalten." }, { text: AUS(`-e^{-${L}t}=0{,}5`), ok: false, msg: "Beim Umstellen von 1 − e^(−λt) = 0,5 steht e^(−λt) allein, ohne Minuszeichen davor." }, { text: AUS(`e^{-${L}t}=-0{,}5`), ok: false, msg: "e^(−λt) ist immer positiv; es steht dort 1 − 0,5 = 0,5." }];
  const c1 = choiceBalPick(rng, okA, badA, 3);
  const s1 = step(`Aus 1 − e^(−${nT(lam)}t) = 0,5 soll e^(−${nT(lam)}t) isoliert werden. Welche Gleichung ergibt sich?`, [c1.content], `Mit λ = ${nT(lam)}: Bringe zuerst die 0,5 auf die linke Seite. Was ist 1 − 0,5?`, `e^(−${nT(lam)}t) = 0,5`,
    [wl("Umformen", "Subtrahiere 1 und multipliziere mit −1:", `1-e^{-${L}t}=0{,}5\\;\\Leftrightarrow\\;e^{-${L}t}=0{,}5`)]);
  const okB: MOpt = { text: AUS(`-${L}t=\\ln(0{,}5)`), ok: true };
  const badB: MOpt[] = [{ text: AUS(`${L}t=\\ln(0{,}5)`), ok: false, msg: "Das Minus im Exponenten bleibt beim Logarithmieren erhalten." }, { text: AUS(`-${L}t=0{,}5`), ok: false, msg: "Es wird auf beiden Seiten der Logarithmus gebildet: Rechts steht ln(0,5)." }, { text: AUS(`-${L}t=\\ln(1{,}5)`), ok: false, msg: "Rechts steht der Logarithmus von 0,5, nicht von 1,5." }, { text: AUS(`-${L}t=\\frac{1}{\\ln(0{,}5)}`), ok: false, msg: "Beim Logarithmieren entsteht ln(0,5), nicht sein Kehrwert." }];
  const c2 = choiceBalPick(rng, okB, badB, 3);
  const s2 = { ...step("Wende auf beide Seiten den natürlichen Logarithmus an. Welche Gleichung ergibt sich?", [c2.content], `Bei e^(−${nT(lam)}t) = 0,5: Was ergibt der Logarithmus der linken Seite?`, `−${nT(lam)}t = ln(0,5)`,
    [wl("Logarithmieren", "ln hebt e^… auf:", al([`\\ln\\bigl(e^{-${L}t}\\bigr)&=\\ln(0{,}5)`, `-${L}t&=\\ln(0{,}5)`]))]), hintRetry: `Der Logarithmus von e^(−${nT(lam)}t) ist −${nT(lam)}t. Was steht dann auf der rechten Seite?` };
  const s3 = { ...step(`Bestimme t. Runde auf Zehntel.`, [text("t ≈ ", nf(t, { round: 1, unit: c.unit, mistakes: [mis(roundDec(mu, 1), "Das ist der Erwartungswert μ = 1 : λ, nicht die Halbwertszeit.", "t = ln(2) : λ.", "Rechne −ln(0,5) durch λ.")].filter((m) => m.value !== roundDec(t, 1)) }))],
    `Mit λ = ${nT(lam)}: Welche Zeit t ergibt sich aus −${nT(lam)}t = ln(0,5)?`, dT(t, 1),
    [wl("Lösen", "Teile durch −λ:", `t=\\frac{\\ln(0{,}5)}{-${L}}=\\frac{\\ln(2)}{${L}}\\approx ${dX(t, 1)}\\,\\text{${c.unit}}`)]), hintRetry: `ln(0,5) ≈ −0,6931. Welche Zeit ergibt sich beim Teilen durch −${nT(lam)}?` };
  return { intro: [intro], steps: [s1, s2, s3], context: `hz 1 ${c.id} ${mu}` };
}
function hzS2(rng: Rng): Draft {
  const branchA = rng() < 0.5;
  const c = pick(rng, ECTX.filter((x) => ["geraet", "lampe", "stoerung"].includes(x.id)));
  if (branchA) {
    const g = retry(() => { const mu = pick(rng, c.mus); const lam = cl(1 / mu, 6); const t = LN2 / lam; return edge(t, 1) ? { mu, lam, t } : null; });
    const { mu, lam, t } = g;
    const intro = text(`${c.lead.replace(" ist exponentialverteilt.", " ist exponentialverteilt mit λ = ")}${nT(lam)} ${c.per}.`);
    const s1 = { ...step("Bestimme die Halbwertszeit t, also die Zeit mit P(T ≤ t) = 0,5. Runde auf Zehntel.", [text("t ≈ ", nf(t, { round: 1, unit: c.unit, mistakes: [mis(roundDec(mu, 1), "Das ist der Erwartungswert μ = 1 : λ, nicht die Halbwertszeit.", "t = ln(2) : λ.", "Löse 1 − e^(−λt) = 0,5.")].filter((m) => m.value !== roundDec(t, 1)) }))],
      `Bei λ = ${nT(lam)}: Welche Gleichung für t entsteht aus 1 − e^(−λt) = 0,5?`, dT(t, 1),
      [wl("Halbwertszeit", "Aus 1 − e^(−λt) = 0,5 folgt:", `t=\\frac{\\ln(2)}{\\lambda}=\\frac{0{,}6931}{${nX(lam)}}\\approx ${dX(t, 1)}\\,\\text{${c.unit}}`)]), hintRetry: `ln(2) ≈ 0,6931. Welche Zeit ergibt sich beim Teilen durch λ = ${nT(lam)}?` };
    const q2 = pick(rng, [2, 3]);
    const pct = cl(100 / 2 ** q2, 3);
    const okT = `Nach ${nT(roundDec(t, 1))} ${c.dat} ist etwa die Hälfte ausgefallen.`;
    const dev = ["Hälfte", "ein Viertel", "alle"];
    void dev;
    const tt = `${nT(roundDec(t, 1))} ${c.dat}`;
    const c2 = choiceBalPick(rng, [{ text: okT, ok: true }, { text: `Etwa die Hälfte fällt vor Ablauf von ${tt} aus.`, ok: true }, { text: `Schon in ${tt} fällt etwa jedes zweite Element aus.`, ok: true }], [
      { text: `Nach ${tt} sind etwa drei Viertel ausgefallen.`, ok: false, msg: "Die Halbwertszeit ist so definiert, dass nach t die Hälfte ausgefallen ist." },
      { text: `Jedes Element hält mit Sicherheit genau ${tt}.`, ok: false, msg: "Die Lebensdauer ist zufällig; die Halbwertszeit gibt nur an, wann die Hälfte ausgefallen ist." },
      { text: `Nach ${tt} ist jedes Element ausgefallen, danach gibt es keines mehr.`, ok: false, msg: "Bei einer Exponentialverteilung bleibt zu jedem Zeitpunkt ein Rest intakt: Nach t ist die Hälfte ausgefallen." },
      { text: `Nach ${tt} ist erst ein Viertel ausgefallen.`, ok: false, msg: "Die Halbwertszeit ist so definiert, dass nach t die Hälfte ausgefallen ist." },
      { text: `Die Hälfte der Elemente hält mindestens doppelt so lang wie ${tt}.`, ok: false, msg: "Bis zur Halbwertszeit fällt die Hälfte aus; danach bleibt die andere Hälfte." },
    ].map((x): MOpt => x), 3);
    const s2 = step("Was bedeutet das Ergebnis?", [c2.content], `Nach t ≈ ${nT(roundDec(t, 1))} ${c.dat}: Welcher Anteil ist dann ausgefallen?`, c2.ok.text, [wl("Deutung", "Nach der Halbwertszeit t ist die Hälfte der Elemente ausgefallen.", "P(T\\le t)=0{,}5")]);
    const s3 = step(`Wie viel Prozent sind nach der ${q2}-fachen Halbwertszeit noch nicht ausgefallen?`, [text("noch intakt: ", nf(pct, { unit: "%", mistakes: [mis(cl(100 - pct, 3), "Das ist der Anteil, der schon ausgefallen ist.", `Nach jeder Halbwertszeit halbiert sich der intakte Anteil.`, "Halbiere mehrfach.")] }))],
      `Bei ${q2} Halbwertszeiten: Wie oft halbierst du den intakten Anteil?`, `${nT(pct)} %`,
      [wl("Mehrfaches Halbieren", `Der intakte Anteil halbiert sich ${q2}-mal:`, `\\left(\\frac{1}{2}\\right)^{${q2}}=${nX(cl(100 / 2 ** q2 / 100, 6))}=${nX(pct)}\\,\\%`)]);
    return { intro: [intro], steps: [s1, s2, s3], context: `hz 2a ${c.id} ${mu} ${q2}` };
  }
  const g = retry(() => {
    const q = pick(rng, [0.03, 0.05, 0.08, 0.1, 0.12, 0.15, 0.2]);
    const lam = -Math.log(1 - q);
    const lamR = roundDec(lam, 4);
    const mu = 1 / lam, t = LN2 / lam;
    if (!safeRound(lam, 4) || !safeRound(mu, 1, [1 / lamR]) || !safeRound(t, 1, [LN2 / lamR])) return null;
    return { q, lam, mu, t };
  });
  const { q, lam, mu, t } = g;
  const intro = text(`${c.lead.replace("ist exponentialverteilt.", "ist exponentialverteilt.")} Innerhalb der ersten Zeiteinheit ist ein Anteil von ${nT(q)} ausgefallen: P(${c.letter} ≤ 1) = ${nT(q)}. Rechne mit den genauen Werten deines Geräts.`);
  const s1 = { ...step("Bestimme λ aus P(T ≤ 1) = q. Runde auf vier Dezimalen.", [text("λ ≈ ", nf(lam, { round: 4, unit: c.per, mistakes: [mis(q, "Das ist q, nicht λ. Es gilt 1 − e^(−λ) = q.", "Aus 1 − e^(−λ) = q folgt λ = −ln(1 − q).", "Löse die Gleichung nach λ.")] }))],
    `Mit P(T ≤ 1) = ${nT(q)}: Welche Gleichung für λ entsteht nach dem Logarithmieren?`, dT(lam, 4),
    [wl("λ bestimmen", "Aus P(T ≤ 1) = q:", `\\lambda=-\\ln(${nX(cl(1 - q, 6))})\\approx ${dX(lam, 4)}`)]), hintRetry: `1 − ${nT(q)} = ${nT(cl(1 - q, 6))}. Bilde daraus den Logarithmus.` };
  const s2 = step("Bestimme den Erwartungswert μ = 1 : λ. Runde auf Zehntel.", [text("μ ≈ ", nf(mu, { round: 1, unit: c.unit }))], `Bei λ ≈ ${dT(lam, 4)}: Welche Zeit μ gehört als Kehrwert dazu?`, dT(mu, 1),
    [wl("Erwartungswert", "μ = 1 : λ:", `\\mu=\\frac{1}{${dX(lam, 4)}}\\approx ${dX(mu, 1)}\\,\\text{${c.unit}}`)]);
  const s3 = { ...step("Bestimme die Halbwertszeit t. Runde auf Zehntel.", [text("t ≈ ", nf(t, { round: 1, unit: c.unit, mistakes: [mis(roundDec(mu, 1), "Das ist der Erwartungswert, nicht die Halbwertszeit.", "t = ln(2) : λ.", "Löse 1 − e^(−λt) = 0,5.")] }))], `Mit λ ≈ ${dT(lam, 4)}: Welche Zeit t ergibt 1 − e^(−λt) = 0,5?`, dT(t, 1),
    [wl("Halbwertszeit", "Aus 1 − e^(−λt) = 0,5:", `t=\\frac{\\ln(2)}{\\lambda}\\approx\\frac{0{,}6931}{${dX(lam, 4)}}\\approx ${dX(t, 1)}\\,\\text{${c.unit}}`)]), hintRetry: `ln(2) ≈ 0,6931. Welche Zeit ergibt sich beim Teilen durch λ ≈ ${dT(lam, 4)}?` };
  return { intro: [intro], steps: [s1, s2, s3], context: `hz 2b ${c.id} ${q}` };
}
function hzS3(rng: Rng): Draft {
  const c = pick(rng, ECTX.filter((x) => ["geraet", "lampe", "stoerung"].includes(x.id)));
  const g = retry(() => {
    const mu = pick(rng, c.mus);
    const lam = cl(1 / mu, 6);
    const a = pick(rng, [75, 90, 95]);
    const ta = -Math.log(1 - a / 100) / lam;
    const k = pick(rng, [0.5, 1, 2, 3]);
    const rest = 100 * Math.exp(-k);
    if (!edge(ta, 1) || !edge(rest, 1)) return null;
    return { mu, lam, a, ta, k, rest };
  });
  const { mu, lam, a, ta, k, rest } = g;
  const intro = text(`${c.lead.replace(" ist exponentialverteilt.", " ist exponentialverteilt mit λ = ")}${nT(lam)} ${c.per}.`);
  const s1 = step("Bestimme den Erwartungswert μ.", [text("μ = ", nf(mu, { unit: c.unit, mistakes: [mis(lam, "Das ist λ. Der Erwartungswert ist der Kehrwert von λ.", "μ = 1 : λ.", "Bilde den Kehrwert.")] }))], `Bei λ = ${nT(lam)} ${c.per}: Welche Zeit μ gehört als Kehrwert dazu?`, nT(mu),
    [wl("Erwartungswert", "Der Erwartungswert ist der Kehrwert von λ:", `\\mu=\\frac{1}{${nX(lam)}}=${nX(mu)}\\,\\text{${c.unit}}`)]);
  const s2 = { ...step(`Nach welcher Zeit sind ${a} % ausgefallen? Runde auf Zehntel.`, [text("t ≈ ", nf(ta, { round: 1, unit: c.unit, mistakes: [mis(roundDec(LN2 / lam, 1), "Das ist die Halbwertszeit, bei der 50 % ausgefallen sind.", `Gesucht ist die Zeit, bei der ${a} % ausgefallen sind.`, `Löse 1 − e^(−λt) = ${nT(a / 100)}.`)] }))],
    `Bei λ = ${nT(lam)} und ${a} % Ausfall: Welche Gleichung für t bleibt nach dem Logarithmieren?`, dT(ta, 1),
    [wl("Zeit bestimmen", "Aus 1 − e^(−λt) = Anteil folgt:", `t=\\frac{-\\ln(${nX(cl(1 - a / 100, 6))})}{${nX(lam)}}\\approx ${dX(ta, 1)}\\,\\text{${c.unit}}`)]), hintRetry: `1 − ${nT(a / 100)} = ${nT(cl(1 - a / 100, 6))}. Setze diesen Wert in den Logarithmus ein.` };
  const kt = k === 1 ? "μ" : `${nT(k)} · μ`;
  const s3 = { ...step(`Wie viel Prozent sind nach der Zeit ${kt} = ${nT(cl(k * mu, 6))} ${c.dat} noch nicht ausgefallen? Runde auf Zehntel.`, [text("noch intakt ≈ ", nf(rest, { round: 1, unit: "%", mistakes: [mis(roundDec(100 - rest, 1), "Das ist der Anteil, der schon ausgefallen ist.", "P(T > t) = e^(−λt).", "Rechne e^(−λt) statt 1 − e^(−λt).")] }))],
    `Bei λ · t = ${nT(k)}: Wie groß ist e^(−λt)?`, dT(rest, 1),
    [wl("Intakter Anteil", `Mit λ · t = ${nT(k)}:`, `P(T>t)=e^{-${nX(k)}}\\approx ${dX(rest / 100, 4)}=${dX(rest, 1)}\\,\\%`)]), hintRetry: `Mit λ · t = ${nT(k)} ist e^(−${nT(k)}) ≈ ${dT(Math.exp(-k), 4)}. Wie viel Prozent ergibt das?` };
  const askLarge = rng() < 0.5;
  const badCommon = (small: string): { t: string; msg: string }[] => [
    { t: small, msg: "Es gilt t = ln(2) : λ ≈ 0,69 : λ, und das ist kleiner als μ = 1 : λ." },
    { t: "Beide sind gleich groß, weil beide nur von λ abhängen.", msg: "Die Halbwertszeit ist das 0,69-Fache von μ." },
    { t: "Das hängt von λ ab.", msg: "Das Verhältnis ln(2) : 1 ≈ 0,69 hängt nicht von λ ab." },
    { t: askLarge ? "Die Halbwertszeit ist größer, weil die Hälfte erst spät ausfällt." : "Der Erwartungswert ist kleiner, weil er der Mittelwert ist.", msg: "Es gilt t = ln(2) : λ ≈ 0,69 · μ." },
  ];
  const cs: Concept = askLarge
    ? { q: "Welche Zeit ist bei einer Exponentialverteilung größer: die Halbwertszeit oder der Erwartungswert?", ok: ["Der Erwartungswert ist größer.", "Der Erwartungswert, denn wenige lange Lebensdauern heben ihn an.", "Der Erwartungswert: μ ist etwa das 1,44-Fache der Halbwertszeit."], bad: badCommon("Die Halbwertszeit ist größer."), hint: `Vergleiche bei λ = ${nT(lam)} die Zeiten ln(2) : λ und 1 : λ.`, why: "Es gilt t = ln(2) : λ ≈ 0,69 · μ. Die Verteilung ist schief: Wenige lange Lebensdauern erhöhen μ." }
    : { q: "Welche Zeit ist bei einer Exponentialverteilung kleiner: die Halbwertszeit oder der Erwartungswert?", ok: ["Die Halbwertszeit ist kleiner.", "Die Halbwertszeit, denn die Hälfte fällt schon vor μ aus.", "Die Halbwertszeit: Sie ist etwa das 0,69-Fache von μ."], bad: badCommon("Der Erwartungswert ist kleiner."), hint: `Vergleiche bei λ = ${nT(lam)} die Zeiten ln(2) : λ und 1 : λ.`, why: "Es gilt t = ln(2) : λ ≈ 0,69 · μ." };
  return { intro: [intro], steps: [s1, s2, s3, conceptStep(rng, cs)], context: `hz 3 ${c.id} ${mu} ${a} ${k} ${askLarge}` };
}
export const halbwertszeitBlock: BlockDef = blk("expvert-halbwertszeit", (level, rng) => (level === 1 ? hzS1(rng) : level === 2 ? hzS2(rng) : hzS3(rng)));
void [choiceOpts, pick, fml];
