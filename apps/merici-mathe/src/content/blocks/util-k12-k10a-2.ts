// Jahrgang 12/13 · Kapitel 10 (Datei a): normv-sigma-regeln, normv-wahrscheinlichkeit-rechner, normv-intervall-umkehr, normv-mu-sigma-bestimmen (10.1).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts, util-k12-k10a.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, fml, nf, pick, randInt, retry, selGap, shuffle, tableOf, text, wl, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { dText, step } from "./util-k12-k9a";
import { cl } from "./util-k12-k2c";
import { NCTX, bellCoord, bellFn, bellWin, gridRound, nctxLead, nevAreas, nevPhiTex, nevProb, nevWords, nevText, nevTex, normCdf, normInv, normRange, normSf, stdInv, zOfBeta, type NCtx, type NEv } from "./util-k12-k10";
import { artD, artL, aligned, choiceBal, choiceBalPick, edgeOk, f4, fmtD, misFar, pctT, pctX, t4, texD, mis } from "./util-k12-k10a";
import { bellCoord as bellPic, type BellSpec } from "@schule/luecken/src/content/bell";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
/** Größenname im Einstieg in Formelschrift ($X$); zählt wie der frühere Klartext (Fingerabdruck unverändert) */
const introL = (plain: string, letter: string): Content => keyLike(text(plain.replace(` ${letter} (in `, ` $${letter}$ (in `)), text(plain));

type Draft = ReturnType<BlockDef["generate"]>;
const tx = (v: number): string => String(cl(v, 6)).replace(".", "{,}");
const tN = (v: number): string => String(cl(v, 6)).replace(".", ",").replace("-", "−");
const FILL = NCTX.filter((c) => ["honig", "saft", "zucker"].includes(c.id));

// ---------------------------------------------------------------------------
// Bilder (Glockenkurve aus src/content/bell.ts) – zählen nicht zum Fingerabdruck (keyless/keyLike)

type BellArea = NonNullable<BellSpec["areas"]>[number];
/**
 * Auswahl mit Bildkarten: je Option eine Glockenkurve mit der Fläche, die die Option beschreibt (die Optionstexte bleiben).
 * Fehlt zu einer Option die Fläche, bleibt die Auswahl ohne Bilder. Zählt wie die Auswahl ohne Bilder.
 */
function bellCards(choice: Content, areaOf: (option: string) => BellArea | undefined, spec: Omit<BellSpec, "areas">): Content {
  if (choice.t !== "choice") return choice;
  const areas = choice.options.map(areaOf);
  if (areas.some((a) => !a)) return choice;
  return keyLike({ ...choice, cards: areas.map((a) => bellPic({ ...spec, areas: [a!] })) }, choice);
}
/** Fenster der Skizze: eng genug, dass die Marken auf dem Handy nicht zusammenstoßen, weit genug für die Kurve */
const spanFor = (...zs: number[]): number => Math.min(4, Math.max(3, ...zs.map((z) => Math.abs(z) + 1.2)));

// ===========================================================================
// normv-sigma-regeln

const BETA: Record<number, number> = { 1: 68.3, 2: 95.4, 3: 99.7 };
const HALF: Record<number, number> = { 1: 34.15, 2: 47.7, 3: 49.85 };
const TAIL: Record<number, number> = { 1: 15.85, 2: 2.3, 3: 0.15 };
const zS = (z: number): string => (z === 1 ? "σ" : `${z}σ`);
/** TeX für kσ (1σ als σ); untereinander stehende Zeilen gleicht ein Platzhalter in Ziffernbreite hinter der Klammer an */
const zT = (z: number): string => (z === 1 ? "\\sigma" : `${z}\\sigma`);
const sigTable = (): Content => tableOf([["Intervall"], ["Anteil"]], [1, 2, 3].map((z) => [[`μ ± ${zS(z)}`], [pctT(BETA[z])]]));
const pField = (v: number, mistakes: Mistake[]) => nf(v, { tolerance: 0.06, unit: "%", mistakes });
const pRange = (a: number, b: number): string => `${tN(a)} ≤ X ≤ ${tN(b)}`;
/** σ-Bänder μ ± σ, μ ± 2σ, μ ± 3σ mit den Grenzen als Zahlen, ohne Prozentangaben (die stehen in der Tabelle) */
/** Achsenname mit Einheit („X in g“): lange Namen stehen aufrecht, der Buchstabe kursiv */
const axName = (c: NCtx): string => (c.unit ? `${c.letter} in ${c.unit}` : c.letter);
const sigmaBands = (c: NCtx, mu: number, sigma: number): Content => keyless(bellPic({ mu, sigma, span: 3.4, bands: [1, 2, 3], ticks: "values", xLabel: axName(c) }));

function srStufe1(rng: Rng): Draft {
  const c = pick(rng, NCTX), [mu, sigma] = pick(rng, c.pairs);
  const order = shuffle(rng, [1, 2, 3]);
  const steps = order.map((z) => {
    const lo = cl(mu - z * sigma, 6), hi = cl(mu + z * sigma, 6);
    const wrong = [1, 2, 3].filter((k) => k !== z).map((k) => mis(BETA[k], `Die Grenzen sind μ ± ${zS(z)}, nicht μ ± ${zS(k)}.`, `Das Intervall reicht ${z === 1 ? "einmal" : `${z}-mal`} σ nach links und rechts von μ.`, "Wie weit liegen die Grenzen von μ entfernt?"));
    return { ...step(`Bestimme P(${tN(lo)} ≤ ${c.letter} ≤ ${tN(hi)}). Nutze die Tabelle.`, [text(`P(${pRange(lo, hi)}) = `.replace("X", c.letter), pField(BETA[z], wrong))],
      `Wie oft passt σ = ${tN(sigma)} ${c.unit} in den Abstand von μ = ${tN(mu)} bis zur Grenze ${tN(hi)}?`, `μ ± ${zS(z)}: ${pctT(BETA[z])}`,
      [wl("σ-Umgebung", `Die Grenzen liegen ${z === 1 ? "genau 1" : z} · σ von μ entfernt (${c.letter} in ${c.unit}).`, aligned([`\\mu\\pm ${z === 1 ? "" : z}\\sigma&=${tx(mu)}\\pm ${z === 1 ? "" : `${z}\\cdot `}${tx(sigma)}`, `\\bigl[${tx(lo)}{;}\\,${tx(hi)}\\bigr]&\\;\\Rightarrow\\;${pctX(BETA[z])}`]))]),
      hintRetry: `Der Abstand von μ = ${tN(mu)} bis ${tN(hi)} beträgt ${z === 1 ? tN(sigma) : `${z} · ${tN(sigma)} = ${tN(cl(z * sigma, 6))}`} ${c.unit}. Welcher Anteil steht bei μ ± ${zS(z)} in der Tabelle?` };
  });
  return { intro: [text(`${nctxLead(c, mu, sigma)} Für die Normalverteilung gilt:`), sigTable(), sigmaBands(c, mu, sigma)], steps, context: `sigma 1 ${c.id}` };
}
function srStufe2(rng: Rng): Draft {
  const c = pick(rng, NCTX), [mu, sigma] = pick(rng, c.pairs);
  const z1 = pick(rng, [1, 2, 3]), z2 = pick(rng, [1, 2, 3]), z3 = pick(rng, [1, 2, 3]);
  const upper = rng() < 0.5, upper2 = rng() < 0.5;
  const g = (z: number, s: number) => cl(mu + s * z * sigma, 6);
  const win = { xMin: cl(mu - 4 * sigma, 6), xMax: cl(mu + 4 * sigma, 6), xStep: sigma };
  const ev1: NEv = upper ? { kind: "ge", a: g(z1, 1) } : { kind: "le", a: g(z1, -1) };
  const pic = bellCoord(mu, sigma, { win, areas: nevAreas(ev1, bellFn(mu, sigma), win), hideY: true, xLabel: `${c.letter} in ${c.unit}` });
  const side = upper ? "rechte" : "linke";
  const mt1: Mistake[] = [
    mis(roundDec(2 * TAIL[z1], 2), `Das sind beide Ränder zusammen; hier ist nur der ${side} Rand gefragt.`, "Die Randflächen links und rechts sind gleich groß; zusammen ergeben sie 100 % minus den Anteil des Intervalls.", "Teile die Restfläche außerhalb des Intervalls durch 2."),
    mis(roundDec(100 - TAIL[z1], 2), upper ? "Das ist die Fläche links der Grenze; gefragt ist der rechte Rand." : "Das ist die Fläche rechts der Grenze; gefragt ist der linke Rand.", "Das ist die Fläche auf der anderen Seite der Grenze.", "Welche Seite der Grenze ist gesucht?"),
  ].filter((m) => Math.abs(m.value - TAIL[z1]) > 0.2);
  const s1 = { ...step(`Bestimme ${nevText(ev1, c.letter)}. Das Bild zeigt die Fläche. Nutze die Tabelle.`, [pic, text(`${nevText(ev1, c.letter)} = `, pField(TAIL[z1], mt1))],
    `Außerhalb von μ ± ${zS(z1)} bleiben zwei gleich große Ränder: Welcher Anteil gehört zu einem davon?`, `${pctT(TAIL[z1], 2)}`,
    [wl("Restfläche", "Außerhalb des Intervalls liegen zwei gleich große Randflächen.", `100\\,\\%-${pctX(BETA[z1])}=${pctX(100 - BETA[z1])}`),
      wl("Ein Rand", `Ein Rand ist die Hälfte davon (${c.letter} in ${c.unit}).`, `${nevTex(ev1, c.letter)}=\\frac{${pctX(100 - BETA[z1])}}{2}=${pctX(TAIL[z1], 2)}`)]),
    hintRetry: `Außerhalb von μ ± ${zS(z1)} bleibt die Fläche ${pctT(100 - BETA[z1])}. Diesen Rest teilst du auf zwei gleich große Ränder auf.` };
  const lo2 = upper2 ? mu : g(z2, -1), hi2 = upper2 ? g(z2, 1) : mu;
  const mt2: Mistake[] = [
    mis(BETA[z2], `Das ist das ganze Intervall μ ± ${zS(z2)}; gesucht ist nur eine Hälfte.`, "Das Intervall reicht auf beiden Seiten von μ; gesucht ist die Seite zwischen μ und der Grenze.", "Teile den Tabellenwert durch 2."),
    mis(roundDec(TAIL[z2], 2), "Das ist der Rand außerhalb der Grenze; gesucht ist der Bereich zwischen μ und der Grenze.", "Zwischen μ und der Grenze liegt die Hälfte des Intervalls.", "Halbiere den Tabellenwert."),
  ].filter((m) => Math.abs(m.value - HALF[z2]) > 0.2);
  const s2 = { ...step(`Bestimme P(${tN(lo2)} ≤ ${c.letter} ≤ ${tN(hi2)}).`, [text(`P(${pRange(lo2, hi2)}) = `.replace("X", c.letter), pField(HALF[z2], mt2))],
    `Der Bereich von μ = ${tN(mu)} bis zur Grenze ${tN(upper2 ? hi2 : lo2)} ist die Hälfte von μ ± ${zS(z2)}: Welcher Anteil gehört dazu?`, pctT(HALF[z2], 2),
    [wl("Hälfte", `Von μ bis zur Grenze liegt die Hälfte des Intervalls μ ± ${zS(z2)} (${c.letter} in ${c.unit}).`, `P(${tx(lo2)}\\le ${c.letter}\\le ${tx(hi2)})=\\frac{${pctX(BETA[z2])}}{2}=${pctX(HALF[z2], 2)}`)]),
    hintRetry: `Für μ ± ${zS(z2)} steht in der Tabelle ${pctT(BETA[z2])}. Davon gehört die Hälfte zu einer Seite.` };
  const a3 = g(z3, -1), b3 = g(z3, 1);
  const s3 = { ...step(`Das Intervall [${tN(a3)}; ${tN(b3)}] liegt symmetrisch um μ = ${tN(mu)}. Wie viele σ reicht es nach jeder Seite?`, [text("Das Intervall reicht auf jeder Seite ", nf(z3, { mistakes: [mis(2 * z3, "Das ist die ganze Breite in σ; gesucht ist der Abstand je Seite.", "Von μ bis zu einer Grenze ist es die Hälfte der Breite.", "Teile durch 2.")] }), " σ weit.")],
    `Wie oft passt σ = ${tN(sigma)} in den Abstand von μ = ${tN(mu)} bis zur Grenze ${tN(b3)}?`, `${z3} σ`,
    [wl("Abstand", `Der Abstand von μ = ${tN(mu)} ${c.unit} zu einer Grenze geteilt durch σ = ${tN(sigma)} ${c.unit} ergibt:`, `\\frac{${tx(b3)}-${tx(mu)}}{${tx(sigma)}}=${z3}`)]),
    hintRetry: `Die Grenze ${tN(b3)} liegt ${tN(cl(b3 - mu, 6))} ${c.unit} von μ = ${tN(mu)} entfernt. Teile diesen Abstand durch σ = ${tN(sigma)} ${c.unit}.` };
  return { intro: [text(`${nctxLead(c, mu, sigma)} Für die Normalverteilung gilt:`), sigTable()], steps: [s1, s2, s3], context: `sigma 2 ${c.id}` };
}
function srStufe3(rng: Rng): Draft {
  const c = pick(rng, NCTX), [mu, sigma] = pick(rng, c.pairs);
  const [a, b] = pick(rng, [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]]);
  const lo = cl(mu - a * sigma, 6), hi = cl(mu + b * sigma, 6);
  const v1 = (BETA[a] + BETA[b]) / 2;
  const s1 = { ...step(`Bestimme P(${tN(lo)} ≤ ${c.letter} ≤ ${tN(hi)}). Ein Wert auf Zehntel Prozent genügt.`, [text(`P(${pRange(lo, hi)}) = `.replace("X", c.letter), pField(v1, [
    mis(BETA[Math.max(a, b)], `Das ist das ganze Intervall μ ± ${zS(Math.max(a, b))}; die andere Seite reicht aber weniger weit.`, "Links und rechts von μ reichen die Grenzen verschieden weit.", "Berechne beide Seiten getrennt."),
    mis(BETA[Math.min(a, b)], `Das ist das ganze Intervall μ ± ${zS(Math.min(a, b))}; eine Seite reicht weiter.`, "Links und rechts von μ reichen die Grenzen verschieden weit.", "Berechne beide Seiten getrennt.")].filter((m) => Math.abs(m.value - v1) > 0.2)))],
  `Links reicht das Intervall ${a}σ, rechts ${b}σ: Welche Hälften der Tabellenwerte addierst du?`, pctT(v1, 2),
  [wl("Linke Seite", `Von μ − ${zS(a)} bis μ liegt die Hälfte des Intervalls μ ± ${zS(a)}.`, `P(${tx(lo)}\\le ${c.letter}\\le ${tx(mu)})=\\frac{${pctX(BETA[a])}}{2}=${pctX(BETA[a] / 2, 2)}`),
    wl("Rechte Seite", `Von μ bis μ + ${zS(b)} liegt die Hälfte des Intervalls μ ± ${zS(b)}.`, `P(${tx(mu)}\\le ${c.letter}\\le ${tx(hi)})=\\frac{${pctX(BETA[b])}}{2}=${pctX(BETA[b] / 2, 2)}`),
    wl("Summe", "Beide Seiten zusammen:", `${pctX(BETA[a] / 2, 2)}+${pctX(BETA[b] / 2, 2)}=${pctX(v1, 2)}`)]),
    hintRetry: `Bis μ − ${zS(a)} liegt die Hälfte von ${pctT(BETA[a])}, also ${pctT(BETA[a] / 2, 2)}. Bis μ + ${zS(b)} kommt die Hälfte von ${pctT(BETA[b])} dazu.` };
  const zt = pick(rng, [2, 3]);
  const up = rng() < 0.5;
  const evT: NEv = up ? { kind: "ge", a: cl(mu + zt * sigma, 6) } : { kind: "le", a: cl(mu - zt * sigma, 6) };
  const s2 = { ...step(`Bestimme ${nevText(evT, c.letter)}.`, [text(`${nevText(evT, c.letter)} = `, pField(TAIL[zt], [
    mis(roundDec(2 * TAIL[zt], 2), `Das sind beide Ränder zusammen; gefragt ist nur der ${up ? "rechte" : "linke"} Rand.`, "Die beiden Ränder sind gleich groß.", "Teile durch 2."),
    mis(roundDec(100 - TAIL[zt], 2), up ? "Das ist die Fläche links der Grenze; gefragt ist der rechte Rand." : "Das ist die Fläche rechts der Grenze; gefragt ist der linke Rand.", "Das ist die Fläche auf der anderen Seite der Grenze.", "Welche Seite ist gesucht?")]))],
  `Außerhalb von μ ± ${zS(zt)} bleiben zwei gleich große Ränder: Wie groß ist der ${up ? "rechte" : "linke"} davon?`, pctT(TAIL[zt], 2),
  [wl("Rand", `Außerhalb von μ ± ${zS(zt)} liegen ${pctT(100 - BETA[zt])}, ein Rand ist die Hälfte.`, `${nevTex(evT, c.letter)}=\\frac{100\\,\\%-${pctX(BETA[zt])}}{2}=${pctX(TAIL[zt], 2)}`)]),
    hintRetry: `Außerhalb von μ ± ${zS(zt)} liegen ${pctT(100 - BETA[zt])}. Diesen Rest teilst du auf zwei gleich große Ränder auf.` };
  const k = pick(rng, [1, 2]);
  const okV = (BETA[k + 1] - BETA[k]) / 2;
  const cand = [roundDec(2 * okV, 2), roundDec(HALF[k + 1], 2), roundDec(HALF[k], 2), roundDec(BETA[k + 1] - BETA[k], 2), roundDec(TAIL[k], 2)];
  const bads: MOpt[] = [...new Set(cand.filter((v) => Math.abs(v - okV) > 1e-9))].map((v) => ({ text: pctT(v, 2).replace(/0 %$/, " %").replace(",00 %", " %").replace(/(,\d)0 %/, "$1 %"), ok: false, msg: v === roundDec(2 * okV, 2) ? "Das ist der Bereich auf beiden Seiten; gefragt ist nur die rechte Seite." : "Dieser Wert gehört zu einem anderen Teilbereich: Bilde die Differenz der beiden Hälften." }));
  const fix = (v: number) => pctT(v, 2).replace(/(,\d)0 %/, "$1 %").replace(/,00 %/, " %");
  const s3 = step(`Welcher Anteil liegt zwischen μ + ${zS(k)} und μ + ${zS(k + 1)}?`, [choiceBal(rng, { text: fix(okV), ok: true }, bads.map((m) => ({ ...m, text: m.text })))],
    `Von μ bis μ + ${zS(k + 1)} und bis μ + ${zS(k)}: Welche zwei Hälften der Tabelle ziehst du voneinander ab?`, fix(okV),
    [wl("Hälften", "Von μ bis zur Grenze liegt jeweils die Hälfte des Tabellenwerts.", aligned([`P(\\mu\\le ${c.letter}\\le\\mu+${zT(k + 1)})&=${pctX(HALF[k + 1], 2)}`, `P(\\mu\\le ${c.letter}\\le\\mu+${zT(k)})${k === 1 ? "\\phantom{2}" : ""}&=${pctX(HALF[k], 2)}`])),
      wl("Differenz", "Der Anteil dazwischen:", `${pctX(HALF[k + 1], 2)}-${pctX(HALF[k], 2)}=${pctX(okV, 2)}`)]);
  void [roundDec, texD];
  return { intro: [text(`${nctxLead(c, mu, sigma)} Für die Normalverteilung gilt:`), sigTable(), sigmaBands(c, mu, sigma)], steps: [s1, s2, s3], context: `sigma 3 ${c.id}` };
}
export const sigmaRegelnBlock: BlockDef = blk("normv-sigma-regeln", (level, rng) => (level === 1 ? srStufe1(rng) : level === 2 ? srStufe2(rng) : srStufe3(rng)));

// ===========================================================================
// normv-wahrscheinlichkeit-rechner (TR)

const muS = (mu: number, sigma: number) => ({ m: tx(mu), s: tx(sigma) });
/** Ereignis mit Rundungsrand für vier Stellen */
function rechnerEv(rng: Rng, c: NCtx, mu: number, sigma: number, kinds: NEv["kind"][], zs?: number[]): NEv {
  return retry(() => {
    const ev = pickEvent2(rng, c, mu, sigma, kinds, zs);
    const p = nevProb(ev, mu, sigma);
    return p >= 0.005 && p <= 0.995 && edgeOk(p, 4) ? ev : null;
  });
}
function pickEvent2(rng: Rng, c: NCtx, mu: number, sigma: number, kinds: NEv["kind"][], zs: number[] = [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]): NEv {
  for (let t = 0; t < 400; t++) {
    const kind = pick(rng, kinds);
    const a = gridRound(mu + pick(rng, zs) * sigma, c.dec);
    if (Math.abs(a - mu) < 0.4 * sigma) continue;
    if (kind === "btw" || kind === "btwx") {
      const b = gridRound(mu + pick(rng, zs) * sigma, c.dec);
      if (b <= a + 0.4 * sigma) continue;
      return { kind, a, b };
    }
    return { kind, a };
  }
  throw new Error("pickEvent2");
}
const phiWorked = (ev: NEv, mu: number, sigma: number, c: NCtx, round = 4) => {
  const p = nevProb(ev, mu, sigma);
  return wl("Rechnen", `Mit dem Gerät (${c.letter} in ${c.unit}).`, `${nevTex(ev, c.letter)}=${nevPhiTex(ev, tx(mu), tx(sigma))}\\approx ${texD(p, round)}`);
};
function rcStufe1(rng: Rng): Draft {
  const c = pick(rng, NCTX), [mu, sigma] = pick(rng, c.pairs);
  const ev = rechnerEv(rng, c, mu, sigma, ["le", "lt", "ge", "gt"]);
  const left = ev.kind === "le" || ev.kind === "lt";
  const a = `${tN(ev.a)} ${c.unit}`;
  const m2 = `${tN(gridRound(2 * mu - ev.a, c.dec + 1))} ${c.unit}`;
  const ok: MOpt = { text: left ? `Die Fläche links von ${a}` : `Die Fläche rechts von ${a}`, ok: true };
  const side = left ? "rechts" : "links";
  const bads: MOpt[] = [{ text: `Die Fläche ${side} von ${a}`, ok: false, msg: "Prüfe, ob die gesuchte Fläche links oder rechts der Grenze liegt." }, { text: `Die Fläche zwischen μ und ${a}`, ok: false, msg: `Gesucht ist die Fläche von ${left ? "ganz links bis zur Grenze" : "der Grenze bis ganz nach rechts"}, nicht nur bis μ.` },
    { text: left ? `Die Fläche zwischen ${a} und ${m2}` : `Die Fläche zwischen ${m2} und ${a}`, ok: false, msg: "Gesucht ist eine einseitige Fläche, keine Fläche zwischen zwei Grenzen." }, { text: `Die Fläche ${left ? "links" : "rechts"} von ${m2}`, ok: false, msg: "Lies die Grenze im Ereignis ab." }];
  // Bildkarten: je Option die beschriebene Fläche (die Optionstexte nennen sie ohnehin)
  const m2v = gridRound(2 * mu - ev.a, c.dec + 1);
  const lo2 = Math.min(ev.a, m2v), hi2 = Math.max(ev.a, m2v);
  const areas: Record<string, BellArea> = {
    [`Die Fläche links von ${a}`]: { to: ev.a }, [`Die Fläche rechts von ${a}`]: { from: ev.a },
    [`Die Fläche zwischen μ und ${a}`]: { from: Math.min(mu, ev.a), to: Math.max(mu, ev.a) },
    [`Die Fläche zwischen ${a} und ${m2}`]: { from: lo2, to: hi2 }, [`Die Fläche zwischen ${m2} und ${a}`]: { from: lo2, to: hi2 },
    [`Die Fläche links von ${m2}`]: { to: m2v }, [`Die Fläche rechts von ${m2}`]: { from: m2v },
  };
  const cards = bellCards(choiceBal(rng, ok, bads), (o) => areas[o], {
    mu, sigma, span: spanFor((ev.a - mu) / sigma), xLabel: axName(c), marks: [ev.a, m2v],
    ticks: [{ at: ev.a, label: tN(ev.a) }, { at: mu, label: "μ" }, { at: m2v, label: tN(m2v) }],
  });
  const s1 = step(`Welche Fläche gehört zu ${nevText(ev, c.letter)}?`, [cards], `Liegt die gesuchte Fläche links oder rechts der Grenze ${tN(ev.a)} ${c.unit}?`, left ? "links von der Grenze" : "rechts von der Grenze",
    [wl("Fläche", `${nevWords(ev, c.unit)}: ${left ? "alles links der Grenze" : "alles rechts der Grenze"}.`, nevTex(ev, c.letter))]);
  const p = nevProb(ev, mu, sigma);
  const s2 = { ...step(`Bestimme ${nevText(ev, c.letter)} mit deinem Gerät. Runde auf vier Stellen.`, [text(`${nevText(ev, c.letter)} = `, nf(p, { round: 4, mistakes: misFar(p, 4, [[1 - p, "Das ist die Fläche auf der anderen Seite der Grenze.", "Gesucht ist die Fläche auf der Seite, die das Ereignis beschreibt.", "Prüfe die Seite der Grenze."]]) }))],
    `Rechne mit μ = ${tN(mu)}, σ = ${tN(sigma)} und der Grenze ${tN(ev.a)} ${c.unit}: Welche Fläche liefert das Gerät?`, f4(p), [phiWorked(ev, mu, sigma, c)]),
    hintRetry: `Der Abstand der Grenze ${tN(ev.a)} von μ = ${tN(mu)} beträgt ${tN(cl(Math.abs(ev.a - mu), 6))} ${c.unit}. Teile ihn durch σ = ${tN(sigma)}.` };
  return { intro: [text(nctxLead(c, mu, sigma))], steps: [s1, s2], context: `rechner 1 ${c.id}` };
}
function rcStufe2(rng: Rng): Draft {
  const { c, mu, sigma, d, p1, evR, evL, evM } = retry(() => {
    const c0 = pick(rng, NCTX), [m0, s0] = pick(rng, c0.pairs);
    const d0 = gridRound(pick(rng, [1, 1.5, 2, 2.5]) * s0, c0.dec);
    const r: NEv = { kind: "ge", a: gridRound(m0 + d0, c0.dec) }, l: NEv = { kind: "lt", a: gridRound(m0 - d0, c0.dec) };
    const pp = nevProb(r, m0, s0);
    const lo = gridRound(m0 - pick(rng, [0.5, 1, 1.5, 2]) * s0, c0.dec), hi = gridRound(m0 + pick(rng, [0.5, 1, 1.5, 2]) * s0, c0.dec);
    const mid: NEv = { kind: "btw", a: lo, b: hi };
    const pm = nevProb(mid, m0, s0);
    const derived = roundDec(normCdf(hi, m0, s0), 4) - roundDec(normCdf(lo, m0, s0), 4);
    const ok = d0 > 0 && edgeOk(pp, 4) && pp > 0.005 && edgeOk(pm, 4) && roundDec(derived, 4) === roundDec(pm, 4) && lo < hi && Math.abs(hi - lo) > 0.5 * s0 && !(hi - m0 === m0 - lo);
    return ok ? { c: c0, mu: m0, sigma: s0, d: d0, p1: pp, evR: r, evL: l, evM: mid } : null;
  });
  void d;
  const pm = nevProb(evM, mu, sigma);
  const s1 = { ...step(`Bestimme ${nevText(evR, c.letter)} mit deinem Gerät. Runde auf vier Stellen.`, [text(`${nevText(evR, c.letter)} = `, nf(p1, { round: 4, mistakes: misFar(p1, 4, [[1 - p1, "Das ist die Fläche links der Grenze; gesucht ist die rechts.", "Gesucht ist die Fläche auf der Seite, die das Ereignis beschreibt.", "Prüfe die Seite."]]) }))], `Rechne mit μ = ${tN(mu)}, σ = ${tN(sigma)} und der Grenze ${tN(evR.a)} ${c.unit}: Was ergibt sich rechts davon?`, f4(p1), [phiWorked(evR, mu, sigma, c)]),
    hintRetry: `Der Abstand der Grenze ${tN(evR.a)} von μ = ${tN(mu)} beträgt ${tN(cl(Math.abs(evR.a - mu), 6))} ${c.unit}. Teile ihn durch σ = ${tN(sigma)}.` };
  const s2 = { ...step(`Bestimme ${nevText(evL, c.letter)} mit deinem Gerät. Runde auf vier Stellen.`, [text(`${nevText(evL, c.letter)} = `, nf(p1, { round: 4, mistakes: misFar(p1, 4, [[1 - p1, "Das ist die Fläche rechts der Grenze; gesucht ist die links.", "Gesucht ist die Fläche auf der Seite, die das Ereignis beschreibt.", "Prüfe die Seite."]]) }))], `Rechne mit μ = ${tN(mu)}, σ = ${tN(sigma)} und der Grenze ${tN(evL.a)} ${c.unit}: Was ergibt sich links davon?`, f4(p1), [phiWorked(evL, mu, sigma, c)]),
    hintRetry: `Der Abstand der Grenze ${tN(evL.a)} von μ = ${tN(mu)} beträgt ${tN(cl(Math.abs(evL.a - mu), 6))} ${c.unit}. Teile ihn durch σ = ${tN(sigma)}.` };
  const okE: MOpt[] = [
    { text: "Die Kurve ist symmetrisch zu x = μ, beide Grenzen liegen gleich weit von μ entfernt.", ok: true },
    { text: "Symmetrie: Beide Grenzen haben denselben Abstand von μ.", ok: true },
    { text: "Beide Grenzen sind gleich weit von μ entfernt, deshalb sind die Flächen gleich: Symmetrie der Kurve.", ok: true }];
  const badE: MOpt[] = [
    { text: "Beide Werte sind Wahrscheinlichkeiten und damit immer gleich.", ok: false, msg: "Wahrscheinlichkeiten sind nicht immer gleich; hier liegt es an der Lage der Grenzen." },
    { text: "Die Grenzen liegen auf derselben Seite von μ, deshalb sind die Flächen gleich.", ok: false, msg: "Eine Grenze liegt links, die andere rechts von μ." },
    { text: "Das Gerät rundet beide Werte auf dieselbe Zahl, deshalb stimmen sie überein.", ok: false, msg: "Die Werte stimmen auch ohne Rundung überein." },
    { text: "σ ist bei beiden Ereignissen verschieden, das gleicht sich aus.", ok: false, msg: "Beide Ereignisse gehören zur selben Verteilung." },
    { text: "Das Gerät gibt für beide Ereignisse denselben Wert aus.", ok: false, msg: "Dass die Werte übereinstimmen, hat einen mathematischen Grund." },
    { text: "Beide Ereignisse beschreiben dieselbe Fläche, nur mit anderen Zeichen geschrieben, und müssen daher gleich sein.", ok: false, msg: "Die Flächen liegen an verschiedenen Enden der Kurve; sie sind nur gleich groß." }];
  const s3 = step(`Warum stimmen ${nevText(evR, c.letter)} und ${nevText(evL, c.letter)} überein?`, [choiceBal(rng, okE, badE)], `Die Grenzen ${tN(evL.a)} und ${tN(evR.a)} ${c.unit} liegen zu μ = ${tN(mu)}: Wie groß ist der Abstand jeder Grenze zu μ?`, "Symmetrie der Normalverteilungskurve",
    [wl("Symmetrie", `Die Grenzen ${tN(evL.a)} und ${tN(evR.a)} liegen gleich weit von μ = ${tN(mu)} entfernt.`, `${nevTex(evR, c.letter)}=${nevTex(evL, c.letter)}`)]);
  const fh = roundDec(normCdf(evM.b!, mu, sigma), 4), fl = roundDec(normCdf(evM.a, mu, sigma), 4);
  const s4 = { ...step(`Bestimme ${nevText(evM, c.letter)} mit deinem Gerät. Runde auf vier Stellen.`, [text(`${nevText(evM, c.letter)} = `, nf(pm, { round: 4, mistakes: misFar(pm, 4, [[fh, "Das ist die Fläche von ganz links bis zur oberen Grenze; gesucht ist die Fläche zwischen den Grenzen.", "Zwei Grenzen: Die Fläche links der unteren Grenze muss noch abgezogen werden.", "Ziehe die Fläche links der unteren Grenze ab."], [1 - pm, "Das ist die Fläche außerhalb des Intervalls.", "Gesucht ist die Fläche zwischen den Grenzen.", "Prüfe, welche Fläche gesucht ist."], [fl, "Das ist die Fläche links der unteren Grenze.", "Gesucht ist die Fläche zwischen den beiden Grenzen.", "Ziehe sie von der Fläche links der oberen Grenze ab."]]) }))],
    `Das Ereignis hat zwei Grenzen, ${tN(evM.a)} und ${tN(evM.b!)} ${c.unit}: Welche Fläche zwischen ihnen suchst du?`, f4(pm), [wl("Rechnen", `Mit dem Gerät (${c.letter} in ${c.unit}); rechne mit den ungerundeten Werten deines Geräts.`, `${nevTex(evM, c.letter)}=${nevPhiTex(evM, tx(mu), tx(sigma))}\\approx ${t4(fh)}-${t4(fl)}\\approx ${t4(pm)}`)]),
    hintRetry: `Für die obere Grenze ${tN(evM.b!)} ${c.unit}: ${tN(evM.b!)} − ${tN(mu)} = ${tN(cl(evM.b! - mu, 6))} ${c.unit}, geteilt durch σ = ${tN(sigma)}.` };
  return { intro: [text(nctxLead(c, mu, sigma))], steps: [s1, s2, s3, s4], context: `rechner 2 ${c.id}` };
}
function rcStufe3(rng: Rng): Draft {
  const { c, mu, sigma, lo, hi, p1, p2, ps, N } = retry(() => {
    const c0 = pick(rng, NCTX.filter((x) => x.dec === 0)), [m0, s0] = pick(rng, c0.pairs);
    const lo0 = gridRound(m0 - pick(rng, [1.5, 2, 2.5]) * s0, 0), hi0 = gridRound(m0 + pick(rng, [1.5, 2, 2.5]) * s0, 0);
    const a = normCdf(lo0, m0, s0), b = normSf(hi0, m0, s0), sum = a + b;
    const n0 = pick(rng, [500, 1000, 2000, 5000]);
    const ok = edgeOk(a, 4) && edgeOk(b, 4) && edgeOk(sum, 4) && roundDec(roundDec(a, 4) + roundDec(b, 4), 4) === roundDec(sum, 4) && sum > 0.01 && sum < 0.2 && Math.abs(n0 * sum - Math.round(n0 * sum)) > 0.1;
    return ok ? { c: c0, mu: m0, sigma: s0, lo: lo0, hi: hi0, p1: a, p2: b, ps: sum, N: n0 } : null;
  });
  const intro = text(`${nctxLead(c, mu, sigma)} Werte unter ${tN(lo)} ${c.unit} und über ${tN(hi)} ${c.unit} gelten als auffällig.`);
  const e1: NEv = { kind: "lt", a: lo }, e2: NEv = { kind: "gt", a: hi };
  const s1 = { ...step(`Bestimme ${nevText(e1, c.letter)} mit deinem Gerät. Runde auf vier Stellen.`, [text(`${nevText(e1, c.letter)} = `, nf(p1, { round: 4, mistakes: misFar(p1, 4, [[1 - p1, "Das ist die Fläche rechts der Grenze; gesucht ist die links.", "Gesucht ist die Fläche auf der Seite, die das Ereignis beschreibt.", "Prüfe die Seite."]]) }))], `Rechne mit μ = ${tN(mu)}, σ = ${tN(sigma)} und der Grenze ${tN(lo)} ${c.unit}: Was ergibt sich links davon?`, f4(p1), [phiWorked(e1, mu, sigma, c)]),
    hintRetry: `Der Abstand der Grenze ${tN(lo)} von μ = ${tN(mu)} beträgt ${tN(cl(Math.abs(lo - mu), 6))} ${c.unit}. Teile ihn durch σ = ${tN(sigma)}.` };
  const s2 = { ...step(`Bestimme ${nevText(e2, c.letter)} mit deinem Gerät. Runde auf vier Stellen.`, [text(`${nevText(e2, c.letter)} = `, nf(p2, { round: 4, mistakes: misFar(p2, 4, [[1 - p2, "Das ist die Fläche links der Grenze; gesucht ist die rechts.", "Gesucht ist die Fläche auf der Seite, die das Ereignis beschreibt.", "Prüfe die Seite."]]) }))], `Rechne mit μ = ${tN(mu)}, σ = ${tN(sigma)} und der Grenze ${tN(hi)} ${c.unit}: Was ergibt sich rechts davon?`, f4(p2), [phiWorked(e2, mu, sigma, c)]),
    hintRetry: `Der Abstand der Grenze ${tN(hi)} von μ = ${tN(mu)} beträgt ${tN(cl(Math.abs(hi - mu), 6))} ${c.unit}. Teile ihn durch σ = ${tN(sigma)}.` };
  const s3 = { ...step(`Wie groß ist der Anteil außerhalb von [${tN(lo)}; ${tN(hi)}]? Rechne mit den ungerundeten Werten deines Geräts und runde auf vier Stellen.`, [text("Anteil außerhalb = ", nf(ps, { round: 4, mistakes: misFar(ps, 4, [[1 - ps, "Das ist der Anteil innerhalb des Bereichs.", "Gefragt ist der Anteil außerhalb.", "Wie viele Ränder gehören zu „außerhalb“?"], [p1, "Das ist nur der linke Rand.", "Außerhalb gehören beide Ränder.", "Addiere den rechten Rand."], [p2, "Das ist nur der rechte Rand.", "Außerhalb gehören beide Ränder.", "Addiere den linken Rand."]]) }))],
    `Außerhalb von [${tN(lo)}; ${tN(hi)}] liegt links ein Rand und rechts ein Rand: Welche zwei Flächen addierst du?`, f4(ps),
    [wl("Zwei Ränder", `Außerhalb liegen der linke und der rechte Rand (${c.letter} in ${c.unit}); mit den ungerundeten Werten des Geräts:`, `P(${c.letter}<${tx(lo)})+P(${c.letter}>${tx(hi)})=${nevPhiTex(e1, tx(mu), tx(sigma))}+\\bigl(1-\\Phi_{${tx(mu)}{;}\\,${tx(sigma)}}(${tx(hi)})\\bigr)\\approx ${texD(ps, 4)}`)]),
    hintRetry: `Der linke Rand aus Schritt 1 ergibt ${f4(p1)}, der rechte Rand aus Schritt 2 ergibt ${f4(p2)}. Beide gehören zu „außerhalb“.` };
  const cnt = N * ps;
  const s4 = { ...step(`Wie viele von ${N} ${c.dat} sind etwa auffällig?`, [text(`etwa `, nf(cnt, { tolerance: 1, unit: c.items, mistakes: [mis(roundDec(N * (1 - ps), 0), "Das ist die Zahl der unauffälligen.", "Gefragt ist die Zahl der auffälligen.", "Multipliziere N mit dem Anteil außerhalb.")] }))],
    `Zu „auffällig“ gehört der Anteil außerhalb: Die Gesamtzahl ist ${N}, womit multiplizierst du den Anteil?`, `${Math.round(cnt)}`,
    [wl("Hochrechnen", `Die Anzahl der auffälligen ${c.items} ist der Anteil mal N.`, `${N}\\cdot ${texD(ps, 4)}\\,\\text{${c.items}}\\approx ${Math.round(cnt)}\\,\\text{${c.items}}`)]),
    hintRetry: `Der Anteil außerhalb aus Schritt 3 gilt für alle ${c.items}. Bei ${N} ${c.dat} rechnest du ${N} mal diesen Anteil.` };
  void muS;
  return { intro: [intro], steps: [s1, s2, s3, s4], context: `rechner 3 ${c.id}` };
}
export const rechnerBlock: BlockDef = blk("normv-wahrscheinlichkeit-rechner", (level, rng) => (level === 1 ? rcStufe1(rng) : level === 2 ? rcStufe2(rng) : rcStufe3(rng)));

// ===========================================================================
// normv-intervall-umkehr (TR)

const rOf = (sigma: number): number => (sigma < 1 ? 2 : 1);
function iuStufe1(rng: Rng): Draft {
  const { c, mu, sigma, q, left, k, r } = retry(() => {
    const c0 = pick(rng, NCTX), [m0, s0] = pick(rng, c0.pairs);
    const q0 = pick(rng, [0.02, 0.05, 0.1, 0.15, 0.2, 0.9, 0.95, 0.975]);
    const l0 = rng() < 0.5;
    const kk = l0 ? normInv(q0, m0, s0) : m0 + s0 * stdInv(1 - q0);
    const rr = rOf(s0);
    return edgeOk(kk, rr) ? { c: c0, mu: m0, sigma: s0, q: q0, left: l0, k: kk, r: rr } : null;
  });
  const kk = k;
  const evT = left ? `P(${c.letter} ≤ k)` : `P(${c.letter} ≥ k)`;
  const mirror = 2 * mu - kk;
  const sideWord = left ? "links" : "rechts";
  const ok: MOpt = { text: `Die Fläche ${sideWord} von k`, ok: true };
  const other = left ? "rechts" : "links";
  const bads: MOpt[] = [{ text: `Die Fläche ${other} von k`, ok: false, msg: `Prüfe die Richtung: In ${evT} geht die Fläche nach ${sideWord}.` }, { text: "Die Fläche zwischen μ und k", ok: false, msg: `Das Ereignis beschreibt alles ${sideWord} von k, nicht nur den Teil bis μ.` }, { text: "Die Fläche zwischen k und 2μ − k", ok: false, msg: "Gesucht ist eine einseitige Fläche." }, { text: `Die Fläche ${other} von 2μ − k`, ok: false, msg: "Die Grenze k selbst ist gesucht, nicht ihr Spiegelbild." },
    { text: left ? "Die Fläche bis μ" : "Die Fläche ab μ", ok: false, msg: "Bis μ bzw. ab μ liegt genau die halbe Fläche; gesucht ist ein kleinerer oder größerer Teil." }];
  // Bildkarten schematisch (k ist gesucht: keine Zahlen an der Achse, nur k, μ und 2μ − k an ihrer Lage)
  const zk = (kk - mu) / sigma;
  const areasK: Record<string, BellArea> = {
    "Die Fläche links von k": { to: zk }, "Die Fläche rechts von k": { from: zk }, "Die Fläche zwischen μ und k": { from: Math.min(0, zk), to: Math.max(0, zk) },
    "Die Fläche zwischen k und 2μ − k": { from: -Math.abs(zk), to: Math.abs(zk) }, "Die Fläche links von 2μ − k": { to: -zk }, "Die Fläche rechts von 2μ − k": { from: -zk },
    "Die Fläche bis μ": { to: 0 }, "Die Fläche ab μ": { from: 0 },
  };
  const cardsK = bellCards(choiceBal(rng, ok, bads), (o) => areasK[o], {
    mu: 0, sigma: 1, span: spanFor(zk), xLabel: axName(c), marks: [zk, -zk],
    ticks: [{ at: zk, label: "k" }, { at: 0, label: "μ" }, { at: -zk, label: "2μ\u2009−\u2009k" }],
  });
  const s1 = step(`Welche Fläche gehört zu ${evT} = ${dText(q)}?`, [cardsK], `Bei ${evT} = ${dText(q)}: Liegt die Fläche links oder rechts der Grenze k?`, `Fläche ${sideWord} von k`,
    [wl("Fläche", `${evT} = ${tN(q)}: Die Fläche ${sideWord} von k hat den Inhalt ${tN(q)}.`)]);
  const s2 = { ...step(`Bestimme k mit der Umkehrfunktion deines Geräts. Runde auf ${r === 1 ? "eine Dezimale" : "zwei Dezimalen"}.`, [text("k = ", nf(kk, { round: r, unit: c.unit, mistakes: misFar(kk, r, [[mirror, left ? "Das ist die Grenze für die Fläche rechts; hier ist die Fläche links gefragt." : "Das ist die Grenze für die Fläche links; hier ist die Fläche rechts gefragt.", "Die Grenze liegt auf der anderen Seite von μ.", "Prüfe, auf welcher Seite von μ die Grenze liegt."]]) }))],
    `Rechne mit μ = ${tN(mu)} und σ = ${tN(sigma)}: Welche Fläche links von k gehört zu ${evT} = ${dText(q)}?`, `k ≈ ${fmtD(kk, r)} ${c.unit}`,
    [wl("Umkehrfunktion", `Das Gerät liefert zu der Fläche ${tN(left ? q : 1 - q)} links von k (${c.letter} in ${c.unit}) die Grenze:`, `${left ? `P(${c.letter}\\le k)=${tx(q)}` : `P(${c.letter}\\ge k)=${tx(q)}\\;\\Leftrightarrow\\;P(${c.letter}\\le k)=${tx(1 - q)}`}\\;\\Rightarrow\\;k=\\Phi_{${tx(mu)}{;}\\,${tx(sigma)}}^{-1}(${tx(left ? q : 1 - q)})\\approx ${texD(kk, r)}`)]),
    hintRetry: left
      ? `Links von k liegt die Fläche ${dText(q)}. Diese Fläche gibst du mit μ = ${tN(mu)} und σ = ${tN(sigma)} ein.`
      : `Links von k liegt 1 − ${dText(q)} = ${dText(cl(1 - q, 6))}. Diese Fläche gibst du mit μ = ${tN(mu)} und σ = ${tN(sigma)} ein.` };
  return { intro: [text(`${nctxLead(c, mu, sigma)} Gesucht ist die Grenze k mit ${evT} = ${dText(q)}.`)], steps: [s1, s2], context: `umkehr 1 ${c.id}` };
}
function iuStufe2(rng: Rng): Draft {
  const { c, mu, sigma, beta, u, v, r } = retry(() => {
    const c0 = pick(rng, NCTX), [m0, s0] = pick(rng, c0.pairs);
    const b0 = pick(rng, [0.6, 0.7, 0.8, 0.85, 0.9, 0.95]);
    const rr = rOf(s0);
    const uu = normInv((1 - b0) / 2, m0, s0), vv = normInv((1 + b0) / 2, m0, s0);
    return edgeOk(uu, rr) && edgeOk(vv, rr) ? { c: c0, mu: m0, sigma: s0, beta: b0, u: uu, v: vv, r: rr } : null;
  });
  const rand = cl((1 - beta) / 2, 6), B = tN(beta);
  const optsNum = [rand, cl(1 - beta, 6), beta, cl(beta / 2, 6), cl((1 + beta) / 2, 6)].filter((x, i, a) => a.indexOf(x) === i);
  const useChoice = rng() < 0.5;
  const f1: Content = useChoice
    ? choiceBal(rng, { text: dText(rand), ok: true }, optsNum.filter((x) => x !== rand).map((x) => ({ text: dText(x), ok: false, msg: x === cl(1 - beta, 6) ? `1 − ${B} sind beide Ränder zusammen; links liegt die Hälfte davon.` : `Die Restfläche 1 − ${B} verteilt sich auf zwei gleich große Ränder.` })))
    : text("Randfläche links = ", nf(rand, { mistakes: [mis(cl(1 - beta, 6), "Das sind beide Ränder zusammen; gesucht ist der linke Rand.", `Die Restfläche 1 − ${B} verteilt sich auf zwei gleich große Ränder.`, `Halbiere 1 − ${B}.`)] }));
  const s1 = { ...step(`Das Intervall [u; v] um μ soll mit Wahrscheinlichkeit ${dText(beta)} liegen. Wie groß ist die Randfläche links von u?`, [f1],
    `Das Intervall hat die Fläche ${dText(beta)}: Wie verteilt sich der Rest auf die zwei Ränder?`, dText(rand),
    [wl("Randfläche", `Außerhalb liegt die Restfläche 1 − ${B}, links davon die Hälfte.`, `\\frac{1-${tx(beta)}}{2}=${tx(rand)}`)]),
    hintRetry: `Außerhalb des Intervalls bleiben 1 − ${dText(beta)} = ${dText(cl(1 - beta, 6))} der Fläche. Diese Restfläche verteilt sich auf zwei gleich große Ränder.` };
  const s2 = { ...step(`Bestimme die untere Grenze u. Runde auf ${r === 1 ? "eine Dezimale" : "zwei Dezimalen"}.`, [text("u = ", nf(u, { round: r, unit: c.unit, mistakes: misFar(u, r, [[normInv(1 - beta, mu, sigma), `Die Randfläche links ist die Hälfte von 1 − ${B}.`, `Es wurde die ganze Restfläche 1 − ${B} links angesetzt.`, `Halbiere 1 − ${B}.`], [v, "Das ist die obere Grenze; gesucht ist die untere.", "Die untere Grenze liegt links von μ.", "Prüfe, auf welcher Seite von μ die Grenze liegt."]]) }))],
    `Welche Fläche links von u gehört zum linken Rand? Rechne mit μ = ${tN(mu)} und σ = ${tN(sigma)}.`, `u ≈ ${fmtD(u, r)} ${c.unit}`,
    [wl("Untere Grenze", `Links von u liegt die Fläche ${tN(rand)} (${c.letter} in ${c.unit}).`, `u=\\Phi_{${tx(mu)}{;}\\,${tx(sigma)}}^{-1}(${tx(rand)})\\approx ${texD(u, r)}`)]),
    hintRetry: `Links von u liegt die Randfläche ${dText(rand)} aus Schritt 1. Mit μ = ${tN(mu)} und σ = ${tN(sigma)} liefert die Umkehrfunktion die untere Grenze.` };
  const s3 = { ...step(`Bestimme die obere Grenze v. Runde auf ${r === 1 ? "eine Dezimale" : "zwei Dezimalen"}.`, [text("v = ", nf(v, { round: r, unit: c.unit, mistakes: misFar(v, r, [[normInv(beta, mu, sigma), `Rechts von v liegt nur die Hälfte von 1 − ${B}, nicht ganz 1 − ${B}.`, `Es wurde links von v die Fläche ${B} angesetzt; links liegen aber ${B} und der linke Rand.`, `Links von v liegt die Fläche (1 + ${B}) : 2.`], [u, "Das ist die untere Grenze; gesucht ist die obere.", "Die obere Grenze liegt rechts von μ.", "Prüfe, auf welcher Seite von μ die Grenze liegt."]]) }))],
    `Bei μ = ${tN(mu)} und σ = ${tN(sigma)}: Links von v liegt das Intervall und der linke Rand, welche Fläche gibst du ein?`, `v ≈ ${fmtD(v, r)} ${c.unit}`,
    [wl("Obere Grenze", `Links von v liegt die Fläche ${tN(cl(1 - rand, 6))} (${c.letter} in ${c.unit}).`, `v=\\Phi_{${tx(mu)}{;}\\,${tx(sigma)}}^{-1}(${tx(cl(1 - rand, 6))})\\approx ${texD(v, r)}`)]),
    hintRetry: `Links von v liegen ${dText(beta)} und der linke Rand ${dText(rand)} zusammen: ${dText(beta)} + ${dText(rand)} = ${dText(cl(1 - rand, 6))}. Diese Fläche in die Umkehrfunktion eingeben.` };
  // schematisch: u und v sind gesucht (keine Zahlen an der Achse); die Randflächen ohne Wert
  const zu = (u - mu) / sigma, zv = (v - mu) / sigma;
  const pic = keyless(bellPic({ mu: 0, sigma: 1, span: spanFor(zu, zv), xLabel: axName(c), marks: [zu, zv],
    ticks: [{ at: zu, label: "u" }, { at: 0, label: "μ" }, { at: zv, label: "v" }],
    areas: [{ to: zu }, { from: zv }, { from: zu, to: zv, color: "muted", plain: true, label: tN(beta) }] }));
  return { intro: [text(`${nctxLead(c, mu, sigma)} Gesucht ist ein symmetrisches Intervall [u; v] um μ mit P(u ≤ ${c.letter} ≤ v) = ${dText(beta)}.`), pic], steps: [s1, s2, s3], context: `umkehr 2 ${c.id}` };
}
const COUNTS: { setup: string; items: string; letter: string }[] = [
  { setup: "Die Zahl der Besucherinnen und Besucher einer Sprechstunde", items: "Besucher", letter: "B" },
  { setup: "Die Zahl der Anrufe pro Stunde in einem Servicecenter", items: "Anrufe", letter: "A" },
  { setup: "Die Zahl der Fahrgäste einer Buslinie pro Fahrt", items: "Fahrgäste", letter: "F" },
];
function iuStufe3(rng: Rng): Draft {
  if (rng() < 0.5) {
    const beta = pick(rng, [0.6, 0.7, 0.75, 0.8, 0.85, 0.95, 0.98, 0.99]);
    const rand = cl((1 - beta) / 2, 6), B = tN(beta);
    const z = zOfBeta(beta);
    if (!edgeOk(z, 2, 0.05)) return iuStufe3(rng);
    const cmp = beta < 0.9 ? 0 : beta > 0.9 ? 2 : 1;
    const s1 = { ...step(`Eine Zufallsgröße Z ist standardnormalverteilt. Das Intervall [−z; z] soll Wahrscheinlichkeit ${dText(beta)} haben. Wie groß ist die Randfläche links von −z?`, [text("Randfläche = ", nf(rand, { mistakes: [mis(cl(1 - beta, 6), "Das sind beide Ränder zusammen; gesucht ist der linke Rand.", `Die Restfläche 1 − ${B} verteilt sich auf zwei gleich große Ränder.`, `Halbiere 1 − ${B}.`)] }))], `Das Intervall [−z; z] hat die Fläche ${dText(beta)}: Wie viel bleibt für beide Ränder zusammen?`, dText(rand),
      [wl("Randfläche", `Außerhalb liegt die Restfläche 1 − ${B}, auf jeder Seite die Hälfte.`, `\\frac{1-${tx(beta)}}{2}=${tx(rand)}`)]),
      hintRetry: `Das Intervall [−z; z] hat die Fläche ${dText(beta)}, außerhalb bleiben 1 − ${dText(beta)} = ${dText(cl(1 - beta, 6))}. Diese Restfläche teilst du auf links und rechts auf.` };
    const s2 = { ...step("Bestimme z mit der Umkehrfunktion deines Geräts. Runde auf zwei Dezimalen.", [text("z = ", nf(z, { round: 2, mistakes: misFar(z, 2, [[stdInv(beta), `Links von z liegt nicht ${B}, sondern ${B} und der linke Rand zusammen.`, `Links von z liegt die Fläche (1 + ${B}) : 2.`, "Wie groß ist die Fläche links von z?"], [stdInv(rand), "Das ist die Grenze links: Sie ist negativ; gesucht ist z > 0.", "z ist der positive Wert des symmetrischen Intervalls.", "Wende die Symmetrie an."]]) }))],
      `Beim Gerät mit μ = 0 und σ = 1: Welche Fläche links von z gehört zum Intervall und dem linken Rand?`, `z ≈ ${fmtD(z, 2)}`,
      [wl("z bestimmen", `Links von z liegt die Fläche (1 + ${B}) : 2.`, `z=\\Phi^{-1}\\Bigl(\\frac{1+${tx(beta)}}{2}\\Bigr)=\\Phi^{-1}(${tx(cl((1 + beta) / 2, 6))})\\approx ${texD(z, 2)}`)]),
      hintRetry: `Links von z liegen ${dText(beta)} und der linke Rand ${dText(rand)} zusammen: ${dText(beta)} + ${dText(rand)} = ${dText(cl(1 - rand, 6))}. Diese Fläche in die Umkehrfunktion eingeben.` };
    const s3 = step("Vergleiche mit dem 90 %-Intervall (z = 1,64).", [text("Das Intervall ist ", selGap(["schmaler", "genauso breit", "breiter"], cmp, Object.fromEntries([0, 1, 2].filter((i) => i !== cmp).map((i) => [i, "Vergleiche z mit 1,64: ein größeres z bedeutet ein breiteres Intervall."]))), " als das 90 %-Intervall.")],
      `Vergleiche dein z mit 1,64: Liegt es darüber oder darunter, und was heißt das für die Breite?`, ["schmaler", "genauso breit", "breiter"][cmp],
      [wl("Vergleich", `Hier gilt z ≈ ${fmtD(z, 2)}; beim 90 %-Intervall z = 1,64.`, `${texD(z, 2)}\\;${cmp === 0 ? "<" : cmp === 2 ? ">" : "="}\\;1{,}64`)]);
    return { intro: [text("Ein symmetrisches Intervall um den Erwartungswert wird als μ ± z · σ geschrieben.")], steps: [s1, s2, s3], context: `umkehr 3a ${beta}` };
  }
  const { cx, mu, sigma, beta, kk, lo, hi, P } = retry(() => {
    const cx0 = pick(rng, COUNTS), m0 = pick(rng, [17.5, 24, 31.5, 40, 52.5, 60]), s0 = pick(rng, [2.8, 3.4, 4.2, 5.5, 6.4, 7.2]);
    const b0 = pick(rng, [0.8, 0.85, 0.9, 0.95]);
    const z0 = zOfBeta(b0), k0 = z0 * s0;
    const lr = m0 - k0, hr = m0 + k0;
    if (Math.abs(lr - Math.round(lr)) < 0.05 || Math.abs(hr - Math.round(hr)) < 0.05 || !edgeOk(k0, 1, 0.05)) return null;
    const lo0 = Math.floor(lr), hi0 = Math.ceil(hr);
    const p0 = normRange(lo0 - 0.5, hi0 + 0.5, m0, s0);
    const derived = roundDec(normCdf(hi0 + 0.5, m0, s0), 4) - roundDec(normCdf(lo0 - 0.5, m0, s0), 4);
    return edgeOk(p0, 4) && roundDec(derived, 4) === roundDec(p0, 4) && lo0 > 0 ? { cx: cx0, mu: m0, sigma: s0, beta: b0, kk: k0, lo: lo0, hi: hi0, P: p0 } : null;
  });
  const introPlain = `${cx.setup} ist näherungsweise normalverteilt mit μ = ${tN(mu)} und σ = ${tN(sigma)}. Gesucht ist ein symmetrisches Intervall um μ mit ganzen Grenzen, das mindestens ${pctT(beta * 100, 0)} der Fälle enthält.`;
  // β wird in den Schritten benutzt: hier einführen (zählt wie die frühere Fassung)
  const intro = keyLike(text(introPlain.replace(/ der Fälle enthält\.$/, ` der Fälle enthält (β = ${tN(beta)}).`)), text(introPlain));
  const s1 = { ...step("Bestimme den Abstand k, sodass [μ − k; μ + k] die Wahrscheinlichkeit β hat. Runde auf eine Dezimale.", [text("k = ", nf(kk, { round: 1, mistakes: misFar(kk, 1, [[sigma * stdInv(beta), "Rechts von μ + k liegt nur die Hälfte der Restfläche.", "Links von μ + k liegt die Fläche (1 + β) : 2.", "Wie groß ist die Fläche links von μ + k?"]]) }))],
    `Welche Fläche gehört zu einem Rand, wenn das Intervall die Fläche ${tN(beta)} hat?`, `k ≈ ${fmtD(kk, 1)}`,
    [wl("Abstand k", `Mit der Umkehrfunktion des Geräts (μ = ${tN(mu)}, σ = ${tN(sigma)}):`, `k=\\Phi_{${tx(mu)}{;}\\,${tx(sigma)}}^{-1}\\Bigl(\\frac{1+${tx(beta)}}{2}\\Bigr)-${tx(mu)}\\approx ${texD(kk, 1)}`)]),
    hintRetry: `Links von μ + k liegt die Fläche (1 + ${tN(beta)}) : 2 = ${dText(cl((1 + beta) / 2, 6))}. Dazu suchst du z beim Gerät.` };
  const loR = mu - kk, hiR = mu + kk;
  const lm = (v: number, msg: string): Mistake => mis(v, msg, "Es soll mindestens β erreicht werden: Die Grenzen dürfen nicht nach innen gerundet werden.", "Runde die untere Grenze ab und die obere auf.");
  const lowMist = [lm(Math.ceil(loR), "Dann liegt weniger als β im Intervall: Die untere Grenze wird abgerundet."), lm(roundDec(loR, 2), "Gib eine ganze Zahl an: untere Grenze abrunden.")].filter((m) => m.value !== lo);
  const hiMist = [lm(Math.floor(hiR), "Dann liegt weniger als β im Intervall: Die obere Grenze wird aufgerundet."), lm(roundDec(hiR, 2), "Gib eine ganze Zahl an: obere Grenze aufrunden.")].filter((m) => m.value !== hi);
  const s2 = { ...step("Bestimme die Grenzen des Intervalls. Untere Grenze abrunden, obere Grenze aufrunden, damit mindestens β erreicht wird.", [text("von ", nf(lo, { mistakes: lowMist }), " bis ", nf(hi, { mistakes: hiMist }), ` ${cx.items}`)],
    `Von den zwei ganzen Zahlen um die untere Grenze vor dem Runden: Welche wählst du, damit das Intervall ${pctT(beta * 100, 0)} der Fälle enthält?`, `[${lo}; ${hi}]`,
    [wl("Rohgrenzen", "Abstand k von μ nach beiden Seiten:", aligned([`\\mu-k&=${tx(mu)}\\,\\text{${cx.items}}-${texD(kk, 3)}\\,\\text{${cx.items}}\\approx ${texD(loR, 2)}\\,\\text{${cx.items}}`, `\\mu+k&=${tx(mu)}\\,\\text{${cx.items}}+${texD(kk, 3)}\\,\\text{${cx.items}}\\approx ${texD(hiR, 2)}\\,\\text{${cx.items}}`])),
      wl("Nach außen runden", "Untere Grenze abrunden, obere aufrunden:", `[${lo}{;}\\,${hi}]\\,\\text{${cx.items}}`)]),
    hintRetry: `Die Grenzen vor dem Runden sind μ − k = ${tN(cl(mu - kk, 6))} und μ + k = ${tN(cl(mu + kk, 6))} ${cx.items}. Runde nach außen.` };
  const s3 = { ...step("Wie groß ist die tatsächliche Wahrscheinlichkeit des Intervalls mit diesen ganzen Grenzen (Stetigkeitskorrektur ± 0,5)? Runde auf vier Stellen.", [text(`P(${lo} ≤ ${cx.letter} ≤ ${hi}) = `, nf(P, { round: 4, mistakes: misFar(P, 4, [[beta, "Das ist die geforderte Wahrscheinlichkeit; durch das Runden nach außen ist sie etwas größer.", "Die ganzen Grenzen liegen weiter außen als die Rohgrenzen.", "Berechne die Wahrscheinlichkeit mit den ganzen Grenzen."]]) }))],
    `Bei der Stetigkeitskorrektur rückt jede Grenze um 0,5 nach außen: Welche Werte setzt du ins Gerät ein?`, f4(P),
    [wl("Rechnen", `Die ganzen Grenzen sind weiter außen; die Wahrscheinlichkeit ist größer als ${tN(beta)}.`, `P(${lo}\\le ${cx.letter}\\le ${hi})\\approx\\Phi_{${tx(mu)}{;}\\,${tx(sigma)}}(${tx(hi + 0.5)})-\\Phi_{${tx(mu)}{;}\\,${tx(sigma)}}(${tx(lo - 0.5)})\\approx ${t4(P)}`)]),
    hintRetry: `Rücke beide Grenzen um 0,5 nach außen: ${lo} − 0,5 = ${tN(cl(lo - 0.5, 6))} und ${hi} + 0,5 = ${tN(cl(hi + 0.5, 6))}. Diese Werte gibst du ins Gerät.` };
  return { intro: [intro], steps: [s1, s2, s3], context: `umkehr 3b ${cx.items}` };
}
export const intervallUmkehrBlock: BlockDef = blk("normv-intervall-umkehr", (level, rng) => (level === 1 ? iuStufe1(rng) : level === 2 ? iuStufe2(rng) : iuStufe3(rng)));

// ===========================================================================
// normv-mu-sigma-bestimmen (TR)

const pc = (q: number): string => tN(cl(q * 100, 4));
/** gerundetes z (zwei Dezimalen) */
const z2of = (z: number): number => roundDec(z, 2);
function msOk(v: number): boolean { return edgeOk(v, 2, 0.05); }
/**
 * Randfläche an der Grenze G, schematisch (μ bzw. σ ist gesucht: keine Zahlen außer G an der Achse). z = Lage von G in σ;
 * zeigt, auf welcher Seite von μ die Grenze liegt – daher erst nach dem Schritt mit dem Vorzeichen von z bzw. als Tipp.
 */
const tailPic = (c: NCtx, G: number, z: number, lower: boolean): Content => keyless(bellPic({
  mu: 0, sigma: 1, span: spanFor(z), xLabel: axName(c), marks: [z], areas: [lower ? { to: z } : { from: z }],
  ticks: [{ at: 0, label: "μ" }, { at: z, label: tN(G) }],
}));
function msStufe1(rng: Rng): Draft {
  const { c, sg, q, G, lower, z, mu } = retry(() => {
    const c0 = pick(rng, FILL), [m0, s0] = pick(rng, c0.pairs);
    const q0 = pick(rng, [0.01, 0.02, 0.03, 0.04, 0.1]);
    const low = rng() < 0.5;
    const zz = low ? stdInv(q0) : stdInv(1 - q0);
    const Gg = gridRound(m0 + zz * s0, 0);
    if (!msOk(zz)) return null;
    const muX = Gg - zz * s0;
    const f = (zzz: number) => Gg - zzz * s0;
    return edgeOk(muX, 1, 0.05) && edgeOk(f(z2of(zz)), 1, 0.05) && roundDec(muX, 1) === roundDec(f(z2of(zz)), 1) ? { c: c0, sg: s0, q: q0, G: Gg, lower: low, z: zz, mu: muX } : null;
  });
  const z2 = z2of(z);
  const stmt = lower ? `Höchstens ${pc(q)} % der ${c.gen} dürfen weniger als ${tN(G)} ${c.unit} enthalten.` : `Höchstens ${pc(q)} % der ${c.gen} dürfen mehr als ${tN(G)} ${c.unit} enthalten.`;
  const ev = lower ? `P(${c.letter} < ${tN(G)}) = ${dText(q)}` : `P(${c.letter} > ${tN(G)}) = ${dText(q)}`;
  const neg = (v: number) => -v;
  const s1 = { ...step(`Standardisiere: Bestimme z mit ${lower ? `Φ(z) = ${dText(q)}` : `Φ(z) = ${dText(cl(1 - q, 6))}`} (Standardnormalverteilung). Runde auf zwei Dezimalen.`, [text("z = ", nf(z, { round: 2, signed: true, mistakes: misFar(z, 2, [[neg(z), lower ? "Die Grenze liegt links von μ, z ist negativ." : "Die Grenze liegt rechts von μ, z ist positiv.", "Das Vorzeichen von z zeigt, auf welcher Seite von μ die Grenze liegt.", "Liegt die Grenze links oder rechts von μ?"]]) }))],
    lower ? `Die ${pc(q)} % liegen unter der Grenze ${tN(G)} ${c.unit}. Welche Fläche liegt dann links von z?` : `Die ${pc(q)} % liegen über der Grenze ${tN(G)} ${c.unit}. Wie viel Fläche liegt dann links von z?`, `z ≈ ${fmtD(z, 2)}`,
    [wl("z bestimmen", (lower ? `Links der Grenze liegt die Fläche ${tN(q)}: Φ(z) = ${tN(q)}.` : `Rechts der Grenze liegt ${tN(q)}, links davon ${tN(cl(1 - q, 6))}: Φ(z) = ${tN(cl(1 - q, 6))}.`), `z=\\Phi^{-1}(${tx(lower ? q : cl(1 - q, 6))})\\approx ${texD(z, 2)}`)]),
    hintRetry: lower
      ? `Links von der Grenze liegt nur die Fläche ${dText(q)}, also weniger als 0,5. Diese Fläche setzt du in die Umkehrfunktion ein.`
      : `Links von der Grenze liegt die Fläche 1 − ${dText(q)} = ${dText(cl(1 - q, 6))}. Diese Fläche setzt du in die Umkehrfunktion ein.` };
  const okVar = rng() < 0.5;
  const G_ = tx(G);
  const okO: MOpt = okVar ? { text: `$\\mu+z\\cdot\\sigma=${G_}$`, ok: true } : { text: `$\\mu=${G_}-z\\cdot\\sigma$`, ok: true };
  const badsO: MOpt[] = [
    { text: `$\\mu-z\\cdot\\sigma=${G_}$`, ok: false, msg: "Die Grenze liegt z · σ von μ entfernt: μ + z · σ = Grenze (mit dem Vorzeichen von z)." },
    { text: `$\\mu=${G_}\\cdot z\\cdot\\sigma$`, ok: false, msg: "Die Grenze ist eine Summe aus μ und z · σ, kein Produkt." },
    { text: `$\\mu\\cdot z+\\sigma=${G_}$`, ok: false, msg: "z gehört zu σ: Die Grenze ist μ plus z mal σ." },
    { text: `$\\mu+\\sigma=${G_}\\cdot z$`, ok: false, msg: "Standardisieren heißt (Grenze − μ) : σ = z." },
    { text: `$\\mu=${G_}+z\\cdot\\sigma$`, ok: false, msg: "Das Vorzeichen stimmt nicht: Löse μ + z · σ = Grenze nach μ auf." }];
  const tail1 = tailPic(c, G, z, lower);
  s1.hintShow = [tail1];
  const s2 = step("Welcher Ansatz verbindet μ, σ, z und die Grenze?", [tail1, choiceBal(rng, okO, badsO)], `Die Grenze ${tN(G)} liegt z Abstände σ von μ entfernt: Wie schreibst du das als Gleichung?`, (okVar ? `μ + z · σ = ${tN(G)}` : `μ = ${tN(G)} − z · σ`),
    [wl("Ansatz", "Die Grenze liegt z Standardabweichungen von μ entfernt.", `\\frac{${G_}-\\mu}{\\sigma}=z\\;\\Leftrightarrow\\;\\mu+z\\cdot\\sigma=${G_}`)]);
  const s3 = { ...step("Berechne μ. Rechne mit dem ungerundeten z deines Geräts. Runde auf eine Dezimale.", [text("μ = ", nf(mu, { round: 1, unit: c.unit, mistakes: misFar(mu, 1, [[G + z * sg, lower ? "Die Grenze liegt unter μ; μ ist also größer als die Grenze." : "Die Grenze liegt über μ; μ ist also kleiner als die Grenze.", "Das Vorzeichen von z wurde beim Auflösen nicht beachtet.", "Löse μ + z · σ = Grenze nach μ auf."]]) }))],
    `Die Grenze ${tN(G)} liegt ${lower ? "unter" : "über"} μ: Wie groß ist μ dann im Vergleich zur Grenze?`, `μ ≈ ${fmtD(mu, 1)} ${c.unit}`,
    [wl("Auflösen", `Mit σ = ${tN(sg)} ${c.unit} und z ≈ ${fmtD(z2, 2)}:`, `\\mu=${G_}-z\\cdot\\sigma=${G_}\\,\\text{${c.unit}}-(${texD(z2, 2)})\\cdot ${tx(sg)}\\,\\text{${c.unit}}\\approx ${texD(mu, 1)}\\,\\text{${c.unit}}`)]),
    hintRetry: `Der Abstand ist |z| · σ = ${fmtD(Math.abs(z2), 2)} · ${tN(sg)} = ${tN(cl(Math.abs(z2) * sg, 6))} ${c.unit}. μ liegt um diesen Betrag ${lower ? "über" : "unter"} der Grenze ${tN(G)} ${c.unit}.` };
  return { intro: [introL(`${c.setup} ${artD(c)} ${c.qName} ${c.letter} (in ${c.unit}) ist normalverteilt mit σ = ${tN(sg)} ${c.unit}. ${stmt} Der Erwartungswert μ ist so zu wählen, dass ${ev} gilt.`, c.letter)], steps: [s1, s2, s3], context: `musigma 1 ${c.id}` };
}
const TIMEC = NCTX.filter((c) => ["akku", "reaktion", "klausur", "schraube", "lampe"].includes(c.id));
function msStufe2(rng: Rng): Draft {
  const { c, mu, q, G, upper, z, sg, r } = retry(() => {
    const c0 = pick(rng, TIMEC), [m0, s0] = pick(rng, c0.pairs);
    const q0 = pick(rng, [0.01, 0.02, 0.04, 0.1, 0.15]);
    const up = rng() < 0.5;
    const zz = up ? stdInv(1 - q0) : stdInv(q0);
    const Gg = gridRound(m0 + zz * s0, c0.dec);
    if (!msOk(zz) || (up ? Gg <= m0 : Gg >= m0)) return null;
    const sgX = (Gg - m0) / zz;
    const rr = sgX < 2 ? 2 : 1;
    const f = (zzz: number) => (Gg - m0) / zzz;
    return edgeOk(sgX, rr, 0.05) && roundDec(sgX, rr) === roundDec(f(z2of(zz)), rr) && edgeOk(f(z2of(zz)), rr, 0.05) ? { c: c0, mu: m0, q: q0, G: Gg, upper: up, z: zz, sg: sgX, r: rr } : null;
  });
  const z2 = z2of(z);
  const stmt = upper ? `Bei höchstens ${pc(q)} % der ${c.gen} liegt ${artL(c)} ${c.qName} über ${tN(G)} ${c.unit}.` : `Bei höchstens ${pc(q)} % der ${c.gen} liegt ${artL(c)} ${c.qName} unter ${tN(G)} ${c.unit}.`;
  const s1 = { ...step(`Standardisiere: Bestimme z mit ${upper ? `Φ(z) = ${dText(cl(1 - q, 6))}` : `Φ(z) = ${dText(q)}`}. Runde auf zwei Dezimalen.`, [text("z = ", nf(z, { round: 2, signed: true, mistakes: misFar(z, 2, [[-z, upper ? "Die Grenze liegt rechts von μ, z ist positiv." : "Die Grenze liegt links von μ, z ist negativ.", "Das Vorzeichen von z zeigt, auf welcher Seite von μ die Grenze liegt.", "Liegt die Grenze links oder rechts von μ?"]]) }))],
    `Der Anteil ${pc(q)} % liegt ${upper ? "über" : "unter"} der Grenze ${tN(G)} ${c.unit}: Welche Fläche links gehört dazu?`, `z ≈ ${fmtD(z, 2)}`,
    [wl("z bestimmen", "Die Umkehrfunktion liefert:", `z=\\Phi^{-1}(${tx(upper ? cl(1 - q, 6) : q)})\\approx ${texD(z, 2)}`)]),
    hintRetry: upper
      ? `Links von der Grenze liegt die Fläche 1 − ${dText(q)} = ${dText(cl(1 - q, 6))}. Diese Fläche setzt du in die Umkehrfunktion ein.`
      : `Links von der Grenze liegt nur die Fläche ${dText(q)}, also weniger als 0,5. Diese Fläche setzt du in die Umkehrfunktion ein.` };
  const diff = Math.abs(G - mu);
  const tail2 = tailPic(c, G, z, !upper);
  s1.hintShow = [tail2];
  const s2 = { ...step(`Berechne σ. Rechne mit dem ungerundeten z deines Geräts. Runde auf ${r === 1 ? "eine Dezimale" : "zwei Dezimalen"}.`, [tail2, text("σ = ", nf(sg, { round: r, unit: c.unit, mistakes: misFar(sg, r, [[diff, "Die Differenz Grenze − μ muss noch durch z geteilt werden.", "Der Abstand der Grenze von μ ist z · σ, nicht σ.", "Teile durch z."], [diff * Math.abs(z2), "Du musst durch z teilen, nicht mit z multiplizieren.", "Der Abstand der Grenze von μ ist z · σ.", "Löse (Grenze − μ) = z · σ nach σ auf."]]) }))],
    `Der Abstand von μ = ${tN(mu)} zur Grenze ${tN(G)} ist z · σ: Wie kommst du von dort auf σ?`, `σ ≈ ${fmtD(sg, r)} ${c.unit}`,
    [wl("Auflösen", `Mit μ = ${tN(mu)} ${c.unit}:`, `\\sigma=\\frac{${tx(G)}-${tx(mu)}}{z}\\,\\text{${c.unit}}=\\frac{${tx(cl(G - mu, 6))}}{${texD(z2, 2)}}\\,\\text{${c.unit}}\\approx ${texD(sg, r)}\\,\\text{${c.unit}}`)]),
    hintRetry: `Rechne zuerst ${tN(G)} − ${tN(mu)} = ${tN(cl(G - mu, 6))} ${c.unit}. Diesen Wert teilst du durch z = ${fmtD(z2, 2)}.` };
  const bigger = rng() < 0.5;
  const s3 = step(`Die Streuung ${bigger ? "wächst" : "sinkt"} bei gleichem μ. Wie ändert sich der Anteil ${upper ? "oberhalb" : "unterhalb"} von ${tN(G)} ${c.unit}?`, [choiceBalFixed(bigger ? 1 : 0)],
    `Die Grenze liegt bei ${tN(G)} ${c.unit}: Wird die Kurve ${bigger ? "breiter" : "schmaler"}, liegt dann mehr oder weniger Fläche jenseits?`, bigger ? "Der Anteil wird größer." : "Der Anteil wird kleiner.",
    [wl("Wirkung von σ", `Die Grenze liegt ${upper ? "rechts" : "links"} von μ. ${bigger ? "Ein größeres σ verbreitert die Kurve und schiebt mehr Fläche über die Grenze hinaus." : "Ein kleineres σ macht die Kurve schmaler: Weniger Fläche liegt jenseits der Grenze."}`)]);
  return { intro: [introL(`${c.setup} ${artD(c)} ${c.qName} ${c.letter} (in ${c.unit}) ist normalverteilt mit μ = ${tN(mu)} ${c.unit}. ${stmt} Gesucht ist σ.`, c.letter)], steps: [s1, s2, s3], context: `musigma 2 ${c.id}` };
}
const choiceBalFixed = (idx: number): Content => ({ t: "choice", options: ["Der Anteil nimmt ab.", "Der Anteil nimmt zu.", "Der Anteil bleibt gleich."], answer: [idx], mistakes: [0, 1, 2].filter((i) => i !== idx).map((i) => ({ option: i, message: i === 2 ? "Bei gleichem μ ändert eine andere Streuung den Anteil." : "Überlege, ob die Kurve breiter oder schmaler wird." })) });
function msStufe3(rng: Rng): Draft {
  if (rng() < 0.5) {
    const { c, sg, q, G, z, mu } = retry(() => {
      const c0 = pick(rng, FILL), [m0, s0] = pick(rng, c0.pairs);
      const q0 = pick(rng, [0.01, 0.005, 0.02]);
      const zz = stdInv(q0);
      const Gg = gridRound(m0 + zz * s0, 0);
      const muX = Gg - zz * s0;
      const f = (zzz: number) => Gg - zzz * s0;
      return msOk(zz) && edgeOk(muX, 1, 0.05) && roundDec(muX, 1) === roundDec(f(z2of(zz)), 1) && edgeOk(f(z2of(zz)), 1, 0.05) ? { c: c0, sg: s0, q: q0, G: Gg, z: zz, mu: muX } : null;
    });
    const z2 = z2of(z);
    const s1 = { ...step(`Bestimme z mit Φ(z) = ${dText(q)}. Runde auf zwei Dezimalen.`, [text("z = ", nf(z, { round: 2, signed: true, mistakes: misFar(z, 2, [[-z, "Die Grenze liegt links von μ, z ist negativ.", "Das Vorzeichen von z zeigt, auf welcher Seite von μ die Grenze liegt.", "Liegt die Grenze links oder rechts von μ?"]]) }))],
      `Der Anteil ${pc(q)} % liegt unter der Grenze ${tN(G)} ${c.unit}: Welche Fläche links von z gehört dazu?`, `z ≈ ${fmtD(z, 2)}`, [wl("z bestimmen", "Die Umkehrfunktion liefert:", `z=\\Phi^{-1}(${tx(q)})\\approx ${texD(z, 2)}`)]),
      hintRetry: `Links von der Grenze liegt nur die Fläche ${dText(q)}, also weniger als 0,5. Diese Fläche setzt du in die Umkehrfunktion ein.` };
    const tail3 = tailPic(c, G, z, true);
    s1.hintShow = [tail3];
    const s2 = { ...step("Berechne μ. Rechne mit dem ungerundeten z deines Geräts. Runde auf eine Dezimale.", [tail3, text("μ = ", nf(mu, { round: 1, unit: c.unit, mistakes: misFar(mu, 1, [[G + z * sg, "Die Grenze liegt unter μ; μ ist also größer als die Grenze.", "Das Vorzeichen von z wurde beim Auflösen nicht beachtet.", "Löse μ + z · σ = Grenze nach μ auf."]]) }))],
      `Die Grenze liegt z Abstände σ unter μ: Wie groß ist dieser Abstand mit σ = ${tN(sg)}?`, `μ ≈ ${fmtD(mu, 1)} ${c.unit}`,
      [wl("Auflösen", `Mit σ = ${tN(sg)} ${c.unit}:`, `\\mu=${tx(G)}\\,\\text{${c.unit}}-(${texD(z2, 2)})\\cdot ${tx(sg)}\\,\\text{${c.unit}}\\approx ${texD(mu, 1)}\\,\\text{${c.unit}}`)]),
      hintRetry: `Der Abstand ist |z| · σ = ${fmtD(Math.abs(z2), 2)} · ${tN(sg)} = ${tN(cl(Math.abs(z2) * sg, 6))} ${c.unit}. μ liegt um diesen Betrag über der Grenze ${tN(G)} ${c.unit}.` };
    const up = rng() < 0.5;
    const okF: MOpt[] = up
      ? [{ text: "Weniger Packungen sind unterfüllt, aber jede enthält im Mittel mehr.", ok: true }, { text: "Der Anteil unterfüllter Packungen sinkt, dafür steigt der Materialverbrauch.", ok: true }, { text: "Weniger Packungen sind zu leicht, dafür wird mehr Füllgut verbraucht.", ok: true }]
      : [{ text: "Mehr Packungen sind unterfüllt, dafür wird im Mittel weniger eingefüllt.", ok: true }, { text: "Der Anteil unterfüllter Packungen steigt, dafür sinkt der Materialverbrauch.", ok: true }, { text: "Mehr Packungen sind zu leicht, dafür wird weniger Füllgut verbraucht.", ok: true }];
    const badF: MOpt[] = up
      ? [{ text: "Der Anteil unterfüllter Packungen steigt, der Materialverbrauch sinkt.", ok: false, msg: "Ein größeres μ verschiebt die Kurve nach rechts: weniger Fläche unter der Grenze." },
        { text: "Beides bleibt gleich, nur die Streuung ändert sich.", ok: false, msg: "μ bestimmt die Lage der Kurve und damit den Anteil unter der Grenze." },
        { text: "Der Anteil unterfüllter Packungen sinkt, der Verbrauch bleibt gleich.", ok: false, msg: "Mit größerem μ wird im Mittel mehr eingefüllt." },
        { text: "Mehr Packungen sind unterfüllt, weil die Kurve nach rechts rückt.", ok: false, msg: "Rückt die Kurve nach rechts, liegt weniger Fläche unter der Grenze." }]
      : [{ text: "Der Anteil unterfüllter Packungen sinkt, der Materialverbrauch steigt.", ok: false, msg: "Ein kleineres μ verschiebt die Kurve nach links: mehr Fläche unter der Grenze." },
        { text: "Beides bleibt gleich, nur die Streuung ändert sich.", ok: false, msg: "μ bestimmt die Lage der Kurve und damit den Anteil unter der Grenze." },
        { text: "Der Anteil unterfüllter Packungen steigt, der Verbrauch bleibt gleich.", ok: false, msg: "Mit kleinerem μ wird im Mittel weniger eingefüllt." },
        { text: "Weniger Packungen sind unterfüllt, weil die Kurve nach links rückt.", ok: false, msg: "Rückt die Kurve nach links, liegt mehr Fläche unter der Grenze." }];
    const rF = choiceBalPick(rng, okF, badF);
    const s3 = step(`Der Hersteller ${up ? "erhöht" : "senkt"} μ, σ bleibt gleich. Was folgt?`, [rF.content], `Die Grenze bei ${tN(G)} ${c.unit} bleibt: Wohin verschiebt sich die Kurve bei ${up ? "größerem" : "kleinerem"} μ?`, rF.ok.text,
      [wl("Wirkung von μ", `Rückt die Kurve nach ${up ? "rechts, liegt weniger" : "links, liegt mehr"} Fläche links der Grenze; im Mittel wird ${up ? "mehr" : "weniger"} eingefüllt.`)]);
    return { intro: [introL(`${c.setup} ${artD(c)} ${c.qName} ${c.letter} (in ${c.unit}) ist normalverteilt mit σ = ${tN(sg)} ${c.unit}. Höchstens ${pc(q)} % der ${c.gen} dürfen weniger als ${tN(G)} ${c.unit} enthalten. Der Hersteller stellt μ so ein, dass dies gerade erfüllt ist.`, c.letter)], steps: [s1, s2, s3], context: `musigma 3a ${c.id}` };
  }
  const { c, q1, q2, A, B, z1, z2, sg, mu, mu6 } = retry(() => {
    const c0 = pick(rng, NCTX.filter((x) => x.dec === 0 && x.pairs[0][1] >= 3)), [m0, s0] = pick(rng, c0.pairs);
    const qa = pick(rng, [0.1, 0.05, 0.02]), qb = pick(rng, [0.05, 0.1, 0.02]);
    const za = z2of(stdInv(1 - qa)), zb = z2of(stdInv(1 - qb));
    const a0 = gridRound(m0 - za * s0, 0), b0 = gridRound(m0 + zb * s0, 0);
    const s6 = (b0 - a0) / (zb + za), mm = a0 + za * s6;
    const mmR = a0 + za * roundDec(s6, 1);
    return a0 > 0 && b0 > a0 && edgeOk(s6, 1, 0.05) && edgeOk(mm, 1, 0.05) && roundDec(mm, 1) === roundDec(mmR, 1) ? { c: c0, q1: qa, q2: qb, A: a0, B: b0, z1: za, z2: zb, sg: s6, mu: mm, mu6: mmR } : null;
  });
  void mu6;
  const lead = `${c.setup} ${artD(c)} ${c.qName} ${c.letter} (in ${c.unit}) ist normalverteilt, μ und σ sind unbekannt. ${c.art === "Der" ? "Er" : "Sie"} soll in höchstens ${pc(q1)} % der Fälle unter ${tN(A)} ${c.unit} und in höchstens ${pc(q2)} % der Fälle über ${tN(B)} ${c.unit} liegen. Aus der Tabelle der Standardnormalverteilung (Beträge): `;
  const introOld = text(`${lead}Randfläche ${tN(q1)} gehört zu |z| = ${tN(z1)}, Randfläche ${tN(q2)} gehört zu |z| = ${tN(z2)}.`);
  // gleiche Randflächen: den Tabellenwert nur einmal nennen (zählt wie die frühere Fassung)
  const leadM = lead.replace(` ${c.letter} (in `, ` $${c.letter}$ (in `);
  const intro = keyLike(text(q1 === q2 ? `${leadM}Für beide Ränder gehört die Randfläche ${tN(q1)} zu |z| = ${tN(z1)}.` : `${leadM}Randfläche ${tN(q1)} gehört zu |z| = ${tN(z1)}, Randfläche ${tN(q2)} gehört zu |z| = ${tN(z2)}.`), introOld);
  const f1 = fml([`${tx(A)}=\\mu+`, nf(-z1, { signed: true, mistakes: [mis(z1, "Die Grenze liegt links von μ, z ist negativ.", "Das Vorzeichen von z zeigt, auf welcher Seite von μ die Grenze liegt.", "Liegt die Grenze links oder rechts von μ?")] }), "\\cdot\\sigma"]);
  const f2 = fml([`${tx(B)}=\\mu+`, nf(z2, { signed: true, mistakes: [mis(-z2, "Die Grenze liegt rechts von μ, z ist positiv.", "Das Vorzeichen von z zeigt, auf welcher Seite von μ die Grenze liegt.", "Liegt die Grenze links oder rechts von μ?")] }), "\\cdot\\sigma"]);
  const s1 = step("Stelle für beide Grenzen die Gleichung μ + z · σ = Grenze auf. Setze die z-Werte mit Vorzeichen ein.", [f1, f2], `Bei der unteren Grenze ${tN(A)} und der oberen ${tN(B)}: Welches Vorzeichen haben die zugehörigen z-Werte?`, `${tN(A)} = μ − ${tN(z1)}σ und ${tN(B)} = μ + ${tN(z2)}σ`,
    [wl("Gleichungen", "Links von μ ist z negativ, rechts von μ positiv.", aligned([`${tx(A)}&=\\mu+(-${tx(z1)})\\cdot\\sigma`, `${tx(B)}&=\\mu+${tx(z2)}\\cdot\\sigma`]))]);
  const s2 = { ...step("Berechne σ aus beiden Gleichungen. Runde auf eine Dezimale.", [text("σ = ", nf(sg, { round: 1, unit: c.unit, mistakes: misFar(sg, 1, [[(B - A) / z2, "Beide Gleichungen zusammen: Die Differenz der Grenzen ist (z₂ − z₁) · σ.", "Die Differenz der beiden Grenzen entspricht dem Abstand der z-Werte mal σ, mit beiden Vorzeichen.", "Subtrahiere die erste Gleichung von der zweiten."], [(B - A) / z1, "Beide Gleichungen zusammen: Die Differenz der Grenzen ist (z₂ − z₁) · σ.", "Die Differenz der beiden Grenzen entspricht dem Abstand der z-Werte mal σ, mit beiden Vorzeichen.", "Subtrahiere die erste Gleichung von der zweiten."]]) }))],
    `Mit ${tN(A)} und ${tN(B)}: Wie bringst du μ aus den zwei Gleichungen heraus?`, `σ ≈ ${fmtD(sg, 1)} ${c.unit}`,
    [wl("Subtrahieren", "Zieht man die erste Gleichung von der zweiten ab, fällt μ weg.", aligned([`${tx(B)}-${tx(A)}&=(${tx(z2)}-(-${tx(z1)}))\\cdot\\sigma`, `\\sigma&=\\frac{${tx(B - A)}}{${tx(roundDec(z2 + z1, 2))}}\\,\\text{${c.unit}}\\approx ${texD(sg, 1)}\\,\\text{${c.unit}}`]))]),
    hintRetry: `Ziehe die Grenzen voneinander ab: ${tN(B)} − ${tN(A)} = ${tN(cl(B - A, 6))} ${c.unit}. Teile diese Differenz durch die Summe der beiden z-Werte.` };
  const s3 = { ...step("Berechne μ. Rechne mit dem ungerundeten σ. Runde auf eine Dezimale.", [text("μ = ", nf(mu, { round: 1, unit: c.unit, mistakes: misFar(mu, 1, [[A - z1 * sg, "Die Grenze liegt unter μ; μ ist also größer als die Grenze.", "Das Vorzeichen von z wurde beim Auflösen nicht beachtet.", "Löse μ + z · σ = Grenze nach μ auf."]]) }))],
    `Du kennst σ jetzt: Welche Gleichung mit ${tN(A)} oder ${tN(B)} löst du nach μ auf?`, `μ ≈ ${fmtD(mu, 1)} ${c.unit}`,
    [wl("Einsetzen", "Aus der ersten Gleichung:", `\\mu=${tx(A)}\\,\\text{${c.unit}}+${tx(z1)}\\cdot\\sigma\\approx ${tx(A)}\\,\\text{${c.unit}}+${tx(z1)}\\cdot ${texD(sg, 1)}\\,\\text{${c.unit}}\\approx ${texD(mu, 1)}\\,\\text{${c.unit}}`)]),
    hintRetry: `z · σ = ${fmtD(z1, 2)} · ${tN(sg)} = ${tN(cl(z1 * sg, 6))} ${c.unit}. μ liegt um diesen Betrag über der Grenze ${tN(A)} ${c.unit}.` };
  // schematisch: μ und σ sind gesucht; nur die Grenzen A und B an ihrer Lage, Randflächen ohne Werte
  const pic = keyless(bellPic({ mu: 0, sigma: 1, span: spanFor(z1, z2), xLabel: axName(c), marks: [-z1, z2], areas: [{ to: -z1 }, { from: z2 }],
    ticks: [{ at: -z1, label: tN(A) }, { at: 0, label: "μ" }, { at: z2, label: tN(B) }] }));
  return { intro: [intro, pic], steps: [s1, s2, s3], context: `musigma 3b ${c.id}` };
}
export const muSigmaBlock: BlockDef = blk("normv-mu-sigma-bestimmen", (level, rng) => (level === 1 ? msStufe1(rng) : level === 2 ? msStufe2(rng) : msStufe3(rng)));
void [randInt, bellWin, normSf, normCdf];
