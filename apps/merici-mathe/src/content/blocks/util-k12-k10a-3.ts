// Jahrgang 12/13 · Kapitel 10 (Datei a): normv-naeherung-parameter, normv-stetigkeitskorrektur, normv-naeherung-rechnen, normv-glockenfunktion-analysis (10.1).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts, util-k12-k10a.ts, Kapitel 9 (util-k12-k9.ts, util-k12-k9c.ts).

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, choiceOpts, fml, mt, nf, pick, rat, retry, selGap, shuffle, text, wl, type MOpt } from "./util-k12-k8";
import { binomCdf, binomRange, roundDec } from "./util-k12-k9";
import { dText, step } from "./util-k12-k9a";
import { binomBars, sitOf, sitPTex, type Sit } from "./util-k12-k9c";
import { cl, T, tm } from "./util-k12-k2c";
import { normCdf, normRange, normSf, safeSigma2 } from "./util-k12-k10";
import { aligned, choiceBal, choiceBalPick, edgeOk, f4, fmtD, misFar, pctX, t4, texD } from "./util-k12-k10a";
import { keyLike } from "@schule/luecken/src/content/helpers";

type Draft = ReturnType<BlockDef["generate"]>;
const tx = (v: number): string => String(cl(v, 6)).replace(".", "{,}");
const tN = (v: number): string => String(cl(v, 6)).replace(".", ",").replace("-", "−");
const mis = (value: number, message: string, why?: string, next?: string): Mistake => ({ value, message, ...(why ? { why } : {}), ...(next ? { next } : {}) });
const sig = (n: number, p: number): number => Math.sqrt(n * p * (1 - p));
const muOf = (n: number, p: number): number => cl(n * p, 6);

// ===========================================================================
// normv-naeherung-parameter

/** (n, p in ganzen Prozent) mit μ ganzzahlig und n · p · (1 − p) ganzzahlig (σ rational bzw. Wurzel einer ganzen Zahl) */
interface NP { n: number; pct: number; v: number; sq: boolean }
const NPS: NP[] = (() => {
  const out: NP[] = [];
  for (const pct of [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90]) for (let n = 16; n <= 900; n++) {
    if ((n * pct) % 100 !== 0) continue;
    const v4 = n * pct * (100 - pct);
    if (v4 % 10000 !== 0) continue;
    const v = v4 / 10000;
    if (n % 10 !== 0 && ![16, 25, 36, 64, 144, 225].includes(n)) continue;
    out.push({ n, pct, v, sq: Number.isInteger(Math.sqrt(v)) });
  }
  return out;
})();
const SQ_BIG = NPS.filter((x) => x.sq && Math.sqrt(x.v) > 3 && x.n <= 900);
const SQ_SMALL = NPS.filter((x) => x.sq && Math.sqrt(x.v) <= 3);
const NSQ = NPS.filter((x) => !x.sq && x.v >= 4 && x.v <= 30 && edgeOk(Math.sqrt(x.v), 2, 0.1));

function sitFrom(rng: Rng, np: NP): Sit | null {
  try { return sitOf(rng, [np.n], (n, p) => n === np.n && Math.abs(p - np.pct / 100) < 1e-9, { sigmaFree: true, pcts: [np.pct] }); } catch { return null; }
}
const unitOf = (s: Sit): string => s.unit;
/** 1 − p als TeX (Bruch bei Zufallsgeräten) */
const qTexOf = (s: Sit): string => { if (s.kind === "dev") { const [a, b] = s.pText.split("/").map(Number); return `\\frac{${b - a}}{${b}}`; } return tx(cl(1 - s.p, 6)); };
function npStufe1(rng: Rng): Draft {
  const { np, s } = retry(() => {
    const r = rng();
    const np0 = r < 0.4 ? pick(rng, SQ_BIG) : r < 0.75 ? pick(rng, SQ_SMALL) : pick(rng, NSQ);
    const s0 = sitFrom(rng, np0);
    return s0 ? { np: np0, s: s0 } : null;
  });
  const p = np.pct / 100, mu = muOf(np.n, p), sg = Math.sqrt(np.v);
  const exact = np.sq;
  const ptex = sitPTex(s);
  const s1 = step("Bestimme den Erwartungswert μ der Näherungskurve.", [text("μ = ", nf(mu, { unit: unitOf(s) }))], `Mit n = ${np.n} und p = ${s.pText}: Welches Produkt ergibt μ?`, `μ = ${dText(mu)}`,
    [wl("Erwartungswert", "Erwartungswert einer Binomialverteilung:", `\\mu=n\\cdot p=${np.n}\\cdot ${ptex}=${tx(mu)}\\,\\text{${unitOf(s)}}`)]);
  const mi: Mistake[] = [mis(np.v, "σ ist die Wurzel daraus.", "n · p · (1 − p) ist die Varianz, nicht die Standardabweichung.", "Ziehe die Wurzel."), mis(roundDec(Math.sqrt(np.n * p), 2), "Der Faktor (1 − p) fehlt unter der Wurzel.", "σ = √(n · p · (1 − p)).", "Multipliziere unter der Wurzel noch mit 1 − p.")].filter((m) => (exact ? Math.abs(m.value - sg) > 1e-9 : roundDec(m.value, 2) !== roundDec(sg, 2)));
  const s2 = { ...step(exact ? "Bestimme die Standardabweichung σ." : "Bestimme die Standardabweichung σ. Runde auf zwei Dezimalen.", [text("σ = ", nf(sg, { ...(exact ? {} : { round: 2 }), unit: unitOf(s), mistakes: mi }))], `Mit n = ${np.n}: Was steht unter der Wurzel, wenn du n · p · (1 − p) ausrechnest?`, exact ? `σ = ${dText(sg)}` : `σ ≈ ${fmtD(sg, 2)}`,
    [wl("Standardabweichung", "Wurzel aus der Varianz:", `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}=\\sqrt{${np.n}\\cdot ${ptex}\\cdot ${qTexOf(s)}}${exact ? `=${tx(sg)}` : `\\approx ${texD(sg, 2)}`}\\,\\text{${unitOf(s)}}`)]),
    hintRetry: `Unter der Wurzel steht n · p · (1 − p) = ${dText(cl(np.v, 6))}. Ziehe daraus die Wurzel.` };
  const yes = sg > 3;
  const s3 = step("Ist die Laplace-Bedingung σ > 3 erfüllt?", [choiceFixed(["Ja, σ > 3.", "Nein, σ ≤ 3."], [yes ? 0 : 1], { [yes ? 1 : 0]: sg === 3 ? "Die Bedingung heißt σ > 3, nicht σ ≥ 3." : "Vergleiche σ mit 3." })], `Vergleiche den Wert von σ mit 3: Ist er größer oder kleiner?`, yes ? "Ja" : "Nein",
    [wl("Laplace-Bedingung", "Die Näherung gilt gut für σ > 3.", `\\sigma=${exact ? tx(sg) : `${texD(sg, 2)}`}\\;${yes ? ">" : "\\le"}\\;3`)]);
  return { intro: [text(`${s.lead} ${s.xDef} Man nähert die Verteilung von X durch eine Normalverteilung.`)], steps: [s1, s2, s3], context: `naeherung-par 1 ${np.n}/${np.pct}` };
}
function npStufe2(rng: Rng): Draft {
  const want = rng() < 0.5;
  const s = retry(() => {
    try {
      return sitOf(rng, Array.from({ length: 21 }, (_, i) => 20 + 5 * i), (n, p) => p >= 0.1 && p <= 0.9 && (want ? sig(n, p) > 3.08 && sig(n, p) < 7 : sig(n, p) < 2.92 && sig(n, p) > 1.2) && Math.abs(n * p - Math.round(n * p)) < 1e-9, {});
    } catch { return null; }
  });
  const p = s.p, n = s.n, mu = muOf(n, p), sg = sig(n, p), v = n * p * (1 - p);
  const ptex = sitPTex(s);
  const s1 = step("Bestimme den Erwartungswert μ.", [text("μ = ", nf(mu, { unit: unitOf(s) }))], `Mit n = ${n} und p = ${s.pText}: Welches Produkt ergibt μ?`, `μ = ${dText(mu)}`, [wl("Erwartungswert", "Erwartungswert einer Binomialverteilung:", `\\mu=n\\cdot p=${n}\\cdot ${ptex}=${tx(mu)}\\,\\text{${unitOf(s)}}`)]);
  const s2 = { ...step("Bestimme die Standardabweichung σ. Runde auf zwei Dezimalen.", [text("σ = ", nf(sg, { round: 2, unit: unitOf(s), mistakes: [mis(roundDec(v, 2), "σ ist die Wurzel aus n · p · (1 − p).", "n · p · (1 − p) ist die Varianz.", "Ziehe die Wurzel."), mis(roundDec(Math.sqrt(n * p), 2), "Der Faktor (1 − p) fehlt unter der Wurzel.", "σ = √(n · p · (1 − p)).", "Multipliziere unter der Wurzel noch mit 1 − p.")].filter((m) => roundDec(m.value, 2) !== roundDec(sg, 2)) }))],
    `Mit n = ${n}: Was steht unter der Wurzel, wenn du n · p · (1 − p) ausrechnest?`, `σ ≈ ${fmtD(sg, 2)}`,
    [wl("Standardabweichung", `Mit n = ${n} und p = ${s.pText.replace(".", ",")}:`, `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}=\\sqrt{${tx(roundDec(v, 4))}}\\,\\text{${unitOf(s)}}\\approx ${texD(sg, 2)}\\,\\text{${unitOf(s)}}`)]),
    hintRetry: `Unter der Wurzel steht n · p · (1 − p) = ${dText(cl(v, 6))}. Ziehe daraus die Wurzel.` };
  const yes = sg > 3;
  const s3 = step("Ist die Näherung durch die Normalverteilung brauchbar?", [choiceFixed(["Ja", "Nein"], [yes ? 0 : 1], { [yes ? 1 : 0]: "Die Bedingung heißt σ > 3, nicht σ ≥ 3 und nicht n ≥ 30." })], `Die Bedingung heißt σ > 3: Ist dein σ aus dem Schritt davor größer?`, yes ? "Ja" : "Nein",
    [wl("Laplace-Bedingung", "Die Näherung ist brauchbar, wenn σ > 3 gilt.", `\\sigma\\approx ${texD(sg, 2)}\\;${yes ? ">" : "\\le"}\\;3`)]);
  const okR: MOpt[] = yes ? [{ text: `Weil σ ≈ ${fmtD(sg, 2)} größer als 3 ist.`, ok: true }, { text: `Weil σ ≈ ${fmtD(sg, 2)} die Bedingung σ > 3 erfüllt.`, ok: true }, { text: `Weil σ ≈ ${fmtD(sg, 2)} größer als 3 ist, die Verteilung also breit genug ist.`, ok: true }]
    : [{ text: `Weil σ ≈ ${fmtD(sg, 2)} nicht größer als 3 ist.`, ok: true }, { text: `Weil σ ≈ ${fmtD(sg, 2)} die Bedingung σ > 3 nicht erfüllt.`, ok: true }, { text: `Weil σ ≈ ${fmtD(sg, 2)} zu klein ist: Das Säulendiagramm ist zu grob.`, ok: true }];
  const badR: MOpt[] = yes
    ? [{ text: `Weil σ ≈ ${fmtD(sg, 2)} kleiner als 3 ist.`, ok: false, msg: "Vergleiche σ noch einmal mit 3." }, { text: `Weil n = ${n} größer als 30 ist, wie bei jeder Näherung.`, ok: false, msg: "Die Bedingung heißt σ > 3, nicht n > 30." }, { text: `Weil μ = ${tN(mu)} positiv und damit groß genug ist.`, ok: false, msg: "μ entscheidet nicht über die Güte der Näherung." }, { text: "Weil p zwischen 0 und 1 liegt, wie bei jeder Wahrscheinlichkeit.", ok: false, msg: "Das gilt immer; die Güte hängt von σ ab." }]
    : [{ text: `Weil σ ≈ ${fmtD(sg, 2)} größer als 3 ist.`, ok: false, msg: "Vergleiche σ noch einmal mit 3." }, { text: `Weil n = ${n} kleiner als 100 ist, wie bei kleinen Stichproben.`, ok: false, msg: "Die Bedingung heißt σ > 3, nicht n ≥ 100." }, { text: "Weil p nicht genau 0,5 ist, wie es die Näherung verlangt.", ok: false, msg: "Auch bei p ≠ 0,5 gilt die Näherung, wenn σ groß genug ist." }, { text: `Weil μ = ${tN(mu)} zu klein ist, um genähert zu werden.`, ok: false, msg: "Die Bedingung gilt für σ, nicht für μ." }];
  const rR = choiceBalPick(rng, okR, badR);
  const s4 = step("Wie begründest du das?", [rR.content], `Deine Rechnung liefert σ; vergleiche es mit 3: Welche der Begründungen passt dazu?`, rR.ok.text,
    [wl("Begründung", "Laplace-Bedingung σ > 3.", `\\sigma\\approx ${texD(sg, 2)}\\;${yes ? ">" : "\\le"}\\;3`)]);
  return { intro: [text(`${s.lead} ${s.xDef} Man nähert die Verteilung von X durch eine Normalverteilung.`)], steps: [s1, s2, s3, s4], context: `naeherung-par 2 ${n}` };
}
/** kleinstes n mit n · pct · (100 − pct) > 9 · 10 000 (exakt) */
const minN = (pct: number): number => { let n = 1; while (n * pct * (100 - pct) <= 90000) n++; return n; };
function npStufe3(rng: Rng): Draft {
  if (rng() < 0.5) {
    const pct = pick(rng, [2, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50]);
    const nmin = minN(pct), p = pct / 100;
    const w = rng() < 0.5;
    const pT = dText(p);
    const ineq = (strict: boolean, f: string) => `$${f}${strict ? ">" : "\\ge"}9$`;
    const okI: MOpt = { text: ineq(true, `n\\cdot ${tx(p)}\\cdot ${tx(cl(1 - p, 6))}`), ok: true };
    const badI: MOpt[] = [{ text: ineq(false, `n\\cdot ${tx(p)}\\cdot ${tx(cl(1 - p, 6))}`), ok: false, msg: "Die Bedingung heißt σ > 3, also strikt größer; auch σ = 3 genügt nicht." },
      { text: `$n\\cdot ${tx(p)}\\cdot ${tx(cl(1 - p, 6))}>3$`, ok: false, msg: "Das ist die Varianz; σ > 3 heißt Varianz > 9." },
      { text: `$n\\cdot ${tx(p)}>3$`, ok: false, msg: "Unter der Wurzel steht n · p · (1 − p), nicht n · p." },
      { text: `$\\sqrt{n\\cdot ${tx(p)}\\cdot ${tx(cl(1 - p, 6))}}>9$`, ok: false, msg: "σ soll größer als 3 sein, nicht größer als 9." }];
    const s1 = step(`Eine Binomialverteilung hat p = ${pT}. Welche Ungleichung beschreibt σ > 3?`, [choiceBal(rng, okI, badI)], `Quadriere die Bedingung σ > 3: Was steht dann auf der rechten Seite?`, `n · ${pT} · ${dText(cl(1 - p, 6))} > 9`,
      [wl("Ungleichung", "Quadriert man σ > 3, erhält man:", `\\sqrt{n\\cdot p\\cdot(1-p)}>3\\;\\Leftrightarrow\\;n\\cdot p\\cdot(1-p)>9`)]);
    const raw = 9 / (p * (1 - p));
    const s2 = { ...step(`Wie viele Versuche braucht man mindestens bei p = ${pT}, damit σ > 3 gilt?`, [text("n = ", nf(nmin, { unit: "Versuche", mistakes: [mis(nmin - 1, `Mit ${nmin - 1} Versuchen ist σ noch nicht größer als 3.`, "Die Bedingung ist strikt: σ muss größer als 3 sein.", "Setze die Nachbarzahl ein und prüfe."), mis(roundDec(raw, 1), "Gesucht ist eine ganze Zahl von Versuchen.", "Es wird n so gewählt, dass die Ungleichung erfüllt ist.", "Runde so, dass σ > 3 gilt."), mis(roundDec(raw, 2), "Gesucht ist eine ganze Zahl von Versuchen.", "Es wird n so gewählt, dass die Ungleichung erfüllt ist.", "Runde so, dass σ > 3 gilt.")].filter((m) => m.value !== nmin) }))],
      `Mit p = ${pT}: Welche zwei ganzen Zahlen liegen um 3² : (p · (1 − p))?`, `n = ${nmin}`,
      [wl("Auflösen", "Aus der Ungleichung folgt:", `n>\\frac{9}{${tx(p)}\\cdot ${tx(cl(1 - p, 6))}}\\approx ${texD(raw, 2)}`),
        wl("Kleinste ganze Zahl", `n = ${nmin} erfüllt die Ungleichung, n = ${nmin - 1} nicht:`, aligned([`${nmin - 1}\\cdot ${tx(p)}\\cdot ${tx(cl(1 - p, 6))}&\\approx ${texD((nmin - 1) * p * (1 - p), 3)}\\le 9`, `${nmin}\\cdot ${tx(p)}\\cdot ${tx(cl(1 - p, 6))}&\\approx ${texD(nmin * p * (1 - p), 3)}>9`]))]),
      hintRetry: `Unter dem Bruch steht ${dText(p)} · ${dText(cl(1 - p, 6))} = ${dText(cl(p * (1 - p), 6))}. Teile 9 durch diesen Wert und nimm die nächste ganze Zahl darüber.` };
    void w;
    return { intro: [text("Bei einer Binomialverteilung soll die Laplace-Bedingung σ > 3 gelten.")], steps: [s1, s2], context: `naeherung-par 3a ${pct}` };
  }
  // (b) drei Säulendiagramme
  const k = pick(rng, [1, 2]);
  const specs = retry(() => {
    const symN = shuffle(rng, [12, 16, 20, 24, 30, 40, 100]);
    const skew: [number, number][] = shuffle(rng, [[20, 0.1], [25, 0.08], [30, 0.05], [20, 0.9], [25, 0.92], [16, 0.12], [30, 0.07], [40, 0.04]]);
    const sp = shuffle(rng, [...symN.slice(0, k).map((n) => ({ n, p: 0.5, sym: true })), ...skew.slice(0, 3 - k).map(([n, p]) => ({ n, p, sym: false }))]);
    return edgeOk(sig(sp[1].n, sp[1].p), 2, 0.05) ? sp : null;
  });
  const L = ["A", "B", "C"];
  const intro: Content[] = [text("Drei Säulendiagramme zeigen Binomialverteilungen. Die Parameter stehen über den Bildern.")];
  specs.forEach((sp, i) => { intro.push(text(`Bild ${L[i]}: n = ${sp.n}, p = ${dText(sp.p)}`)); intro.push(binomBars(sp.n, sp.p)); });
  const ans = specs.flatMap((sp, i) => (sp.sym ? [i] : []));
  const s1 = step("Bei welchen Bildern sieht die Verteilung annähernd symmetrisch aus?", [{ t: "choice", options: ["Bild A", "Bild B", "Bild C"], answer: ans, multiple: true, mistakes: [0, 1, 2].filter((i) => !ans.includes(i)).map((i) => ({ option: i, message: "Hier ist ein Ast der Verteilung länger als der andere: p liegt weit von 0,5 entfernt." })) }],
    `Zu den Bildern mit n = ${specs[0].n}, ${specs[1].n} und ${specs[2].n}: Bei welchen Bildern liegt der Gipfel in der Mitte?`, ans.map((i) => `Bild ${L[i]}`).join(", "),
    [wl("Symmetrie", "Eine Binomialverteilung ist symmetrisch, wenn p = 0,5 ist; für p nahe 0 oder 1 ist sie schief.", undefined, specs.map((sp, i) => `Bild ${L[i]}: p = ${dText(sp.p)} ${sp.sym ? "→ symmetrisch" : "→ schief"}`))]);
  const mid = specs[1], sgm = sig(mid.n, mid.p);
  const s2s = { ...step("Bestimme σ des mittleren Bildes (Bild B). Runde auf zwei Dezimalen.", [text("σ = ", nf(sgm, { round: 2, mistakes: [mis(roundDec(mid.n * mid.p * (1 - mid.p), 2), "σ ist die Wurzel aus n · p · (1 − p).", "n · p · (1 − p) ist die Varianz.", "Ziehe die Wurzel.")].filter((m) => roundDec(m.value, 2) !== roundDec(sgm, 2)) }))],
    `Mit n = ${mid.n} und p = ${dText(mid.p)}: Was setzt du unter die Wurzel, um σ zu erhalten?`, `σ ≈ ${fmtD(sgm, 2)}`,
    [wl("Standardabweichung", "Mit den Parametern von Bild B:", `\\sigma=\\sqrt{${mid.n}\\cdot ${tx(mid.p)}\\cdot ${tx(cl(1 - mid.p, 6))}}\\approx ${texD(sgm, 2)}`)]),
    hintRetry: `Unter der Wurzel steht n · p · (1 − p) = ${dText(cl(mid.n * mid.p * (1 - mid.p), 6))}. Ziehe daraus die Wurzel.` };
  return { intro, steps: [s1, s2s], context: `naeherung-par 3b ${specs.map((x) => x.n).join(",")}` };
}
export const naeherungParameterBlock: BlockDef = blk("normv-naeherung-parameter", (level, rng) => (level === 1 ? npStufe1(rng) : level === 2 ? npStufe2(rng) : npStufe3(rng)));

// ===========================================================================
// normv-stetigkeitskorrektur

const PHI = "\\Phi_{\\mu{;}\\,\\sigma}";
function binSit(rng: Rng, kinds = 0): { s: Sit; mu: number; sg: number } {
  void kinds;
  const s = retry(() => {
    try { return sitOf(rng, Array.from({ length: 17 }, (_, i) => 40 + 5 * i), (n, p) => p >= 0.2 && p <= 0.8 && sig(n, p) > 3.2 && Math.abs(n * p - Math.round(n * p)) < 1e-9, { sigmaFree: true }); } catch { return null; }
  });
  return { s, mu: muOf(s.n, s.p), sg: sig(s.n, s.p) };
}
const near = (rng: Rng, mu: number, sg: number, lo: number, hi: number): number => pick(rng, Array.from({ length: Math.round(hi - lo) + 1 }, (_, i) => Math.round(mu + (lo + i) * sg)).filter((v, i, a) => a.indexOf(v) === i && v > 1));
function skStufe1(rng: Rng): Draft {
  const { s, mu, sg } = binSit(rng);
  const k = near(rng, mu, sg, -1, 1);
  const pic = binomBars(s.n, s.p, { hl: [{ from: k, to: k, color: "coral" }] });
  const okV: MOpt = { text: `von ${tN(k - 0.5)} bis ${tN(k + 0.5)}`, ok: true };
  const badV: MOpt[] = [[k, k + 1], [k - 1, k], [k, k], [k - 0.5, k + 1.5], [k - 1.5, k + 0.5], [k + 0.5, k + 1.5], [k - 0.5, k]].map(([a, b]) => ({ text: `von ${tN(a)} bis ${tN(b)}`, ok: false, msg: "Die Säule über k reicht 0,5 nach links und 0,5 nach rechts." }));
  const s1 = step(`Welche Fläche gehört zu P(X = ${k})? Die Säule bei ${k} ist hervorgehoben.`, [choiceBal(rng, okV, badV)], `Die Säule ist über ${k} zentriert: Wie weit reicht sie nach links und rechts?`, `von ${tN(k - 0.5)} bis ${tN(k + 0.5)}`,
    [wl("Säulenbreite", "Jede Säule hat die Breite 1 und ist um ihren Wert zentriert.", `P(X=${k})\\;\\widehat{=}\\;\\text{Fläche von }${tx(k - 0.5)}\\text{ bis }${tx(k + 0.5)}`)]);
  const swap = rng() < 0.5;
  const f2 = swap
    ? fml([`P(X=${k})\\approx${PHI}(`, nf(k + 0.5, { mistakes: [mis(k + 1, "Die Säule reicht nur 0,5 über den Wert hinaus.", "Die Säule hat die Breite 1 und ist um den Wert zentriert.", "Wie weit reicht sie nach rechts?"), mis(k - 0.5, "Von der größeren Zahl die kleinere: Φ(b) − Φ(a) mit b > a.", "Die obere Grenze gehört zum ersten Φ.", "Welche Grenze ist größer?")] }), `)-${PHI}(`, nf(k - 0.5, { mistakes: [mis(k - 1, "Die Säule reicht nur 0,5 unter den Wert.", "Die Säule hat die Breite 1 und ist um den Wert zentriert.", "Wie weit reicht sie nach links?"), mis(k + 0.5, "Von der größeren Zahl die kleinere: Φ(b) − Φ(a) mit b > a.", "Die untere Grenze gehört zum zweiten Φ.", "Welche Grenze ist kleiner?")] }), ")"])
    : fml([`P(X=${k})\\approx${PHI}(`, nf(k + 0.5, { mistakes: [mis(k + 1, "Die Säule reicht nur 0,5 über den Wert hinaus.", "Die Säule hat die Breite 1 und ist um den Wert zentriert.", "Wie weit reicht sie nach rechts?"), mis(k - 0.5, "Von der größeren Zahl die kleinere: Φ(b) − Φ(a) mit b > a.", "Die obere Grenze gehört zum ersten Φ.", "Welche Grenze ist größer?")] }), `)-${PHI}(`, nf(k - 0.5, { mistakes: [mis(k - 1, "Die Säule reicht nur 0,5 unter den Wert.", "Die Säule hat die Breite 1 und ist um den Wert zentriert.", "Wie weit reicht sie nach links?"), mis(k + 0.5, "Von der größeren Zahl die kleinere: Φ(b) − Φ(a) mit b > a.", "Die untere Grenze gehört zum zweiten Φ.", "Welche Grenze ist kleiner?")] }), ")"]);
  const s2 = { ...step("Setze die Grenzen der Näherung ein (obere Grenze zuerst).", [f2], `Wie weit reicht die Säule über ${k} hinaus? Und wie weit nach links?`, `Φ(${tN(k + 0.5)}) − Φ(${tN(k - 0.5)})`,
    [wl("Näherung", "Die Säule von k reicht von k − 0,5 bis k + 0,5.", `P(X=${k})\\approx\\Phi_{\\mu{;}\\,\\sigma}(${tx(k + 0.5)})-\\Phi_{\\mu{;}\\,\\sigma}(${tx(k - 0.5)})`)]),
    hintRetry: `Die obere Grenze liegt 0,5 über ${k}, die untere 0,5 darunter. Trage die größere Zahl zuerst ein.` };
  const a = near(rng, mu, sg, -2, -0.4), b = near(rng, mu, sg, 0.4, 2);
  const lo = Math.min(a, b - 1), hi = Math.max(b, lo + 2);
  const f3 = fml([`P(${lo}\\le X\\le ${hi})\\approx${PHI}(`, nf(hi + 0.5, { mistakes: [mis(hi, "Die äußere Säule gehört ganz dazu: Die Fläche reicht noch 0,5 weiter.", "Die Säule von " + hi + " endet erst 0,5 rechts davon.", "Wie weit reicht die letzte Säule?"), mis(hi - 0.5, "Die Säule von " + hi + " gehört zum Ereignis: Sie reicht über " + hi + " hinaus.", "Bei ≤ gehört der Wert dazu.", "Wie weit reicht die letzte Säule?")] }), `)-${PHI}(`, nf(lo - 0.5, { mistakes: [mis(lo, "Die äußere Säule gehört ganz dazu: Die Fläche beginnt schon 0,5 früher.", "Die Säule von " + lo + " beginnt schon 0,5 links davon.", "Wie weit reicht die erste Säule?"), mis(lo + 0.5, "Die Säule von " + lo + " gehört zum Ereignis: Sie beginnt links von " + lo + ".", "Bei ≤ gehört der Wert dazu.", "Wie weit reicht die erste Säule?")] }), ")"]);
  const s3 = { ...step(`Setze die Grenzen für P(${lo} ≤ X ≤ ${hi}) ein (obere Grenze zuerst).`, [f3], `Die erste Säule bei ${lo} und die letzte bei ${hi} gehören ganz dazu: Wie weit reichen ihre Ränder?`, `Φ(${tN(hi + 0.5)}) − Φ(${tN(lo - 0.5)})`,
    [wl("Näherung", `Die Säulen von ${lo} bis ${hi} reichen zusammen von ${tN(lo - 0.5)} bis ${tN(hi + 0.5)}.`, `P(${lo}\\le X\\le ${hi})\\approx\\Phi_{\\mu{;}\\,\\sigma}(${tx(hi + 0.5)})-\\Phi_{\\mu{;}\\,\\sigma}(${tx(lo - 0.5)})`)]),
    hintRetry: `Die letzte Säule reicht 0,5 über ${hi} hinaus, die erste beginnt 0,5 vor ${lo}. Trage die größere Grenze zuerst ein.` };
  return { intro: [text(`${s.lead} ${s.xDef} Man nähert durch eine Normalverteilung mit μ und σ.`), pic], steps: [s1, s2, s3], context: `stetig 1 ${s.n}` };
}
type Op = "le" | "lt" | "ge" | "gt";
const corr = (op: Op, k: number): number => (op === "le" ? k + 0.5 : op === "lt" ? k - 0.5 : op === "ge" ? k - 0.5 : k + 0.5);
const opTex = (op: Op, k: number): string => `P(X${op === "le" ? "\\le " : op === "lt" ? "<" : op === "ge" ? "\\ge " : ">"}${k})`;
const opMsg = (op: Op, k: number): string => op === "le" ? `Bei höchstens ${k} gehört der Balken von ${k} dazu: Die Fläche reicht über diesen Balken hinaus.` : op === "lt" ? `Bei weniger als ${k} gehört ${k} nicht dazu: Die Fläche endet vor dem Balken von ${k}.` : op === "ge" ? `Bei mindestens ${k} gehört der Balken von ${k} dazu: Die Fläche beginnt vor diesem Balken.` : `Bei mehr als ${k} gehört ${k} nicht dazu: Die Fläche beginnt erst nach dem Balken von ${k}.`;
function skStufe2(rng: Rng): Draft {
  const { s, mu, sg } = binSit(rng);
  const op = pick(rng, ["le", "lt", "ge", "gt"] as Op[]);
  const k = near(rng, mu, sg, -1.6, 1.6);
  const bound = corr(op, k);
  const form = op === "le" || op === "lt" ? 0 : 1;
  const formsT = ["Φ(…)", "1 − Φ(…)", "Φ(…) − Φ(…)"];
  const msgsF: Record<number, string> = {};
  [0, 1, 2].filter((i) => i !== form).forEach((i) => { msgsF[i] = i === 2 ? "Das Ereignis hat nur eine Grenze: Man braucht nur ein Φ." : form === 0 ? "Das Ereignis liegt links der Grenze: Das ist die Fläche links, also Φ." : "Das Ereignis liegt rechts der Grenze: Man zieht die Fläche links von 1 ab."; });
  const s1 = step("Welche Form hat die Näherung?", [text(`${opTex(op, k).replace("\\le ", " ≤ ").replace("\\ge ", " ≥ ")} ≈ `, selGap(formsT, form, msgsF))], `Gehört der Balken von ${k} zum Ereignis? Liegt die Fläche dann links oder rechts der Grenze?`, formsT[form],
    [wl("Form", form === 0 ? "Bei „höchstens“ oder „weniger als“ ist die Fläche links der Grenze gesucht: Φ." : "Bei „mindestens“ oder „mehr als“ ist die Fläche rechts der Grenze gesucht: 1 − Φ.", `${opTex(op, k)}\\approx${form === 0 ? "" : "1-"}\\Phi_{\\mu{;}\\,\\sigma}(\\ldots)`)]);
  const wrong = [
    mis(k, "Hier fehlt die Korrektur um 0,5.", "Die Säulen haben die Breite 1; die Grenze liegt zwischen zwei Säulen.", "Wie weit reicht die letzte Säule des Ereignisses?"),
    mis(cl(2 * k - bound, 2), opMsg(op, k), "Die Korrektur geht in die falsche Richtung.", "Gehört der Balken von k dazu oder nicht?"),
    mis(k + (bound > k ? 1 : -1), "Der Balken hat die Breite 1: Die Grenze liegt nur 0,5 neben dem Wert.", "Man geht nur eine halbe Säulenbreite.", "Wie breit ist eine halbe Säule?"),
  ].filter((m, i, a) => m.value !== bound && a.findIndex((x) => x.value === m.value) === i);
  const f = fml([`${opTex(op, k)}\\approx ${form === 1 ? "1-" : ""}${PHI}(`, nf(bound, { mistakes: wrong }), ")"]);
  const s2 = step("Setze die Grenze der Näherung ein.", [f], `Gehört der Balken von ${k} zum Ereignis? Wohin rückt dann die Grenze?`, `${tN(bound)}`,
    [wl("Grenze", opMsg(op, k).replace(/ Die Fläche.*$/, ""), `${opTex(op, k)}\\approx ${form === 1 ? "1-" : ""}\\Phi_{\\mu{;}\\,\\sigma}(${tx(bound)})`)]);
  return { intro: [text(`${s.lead} ${s.xDef} Man nähert durch eine Normalverteilung mit μ und σ.`)], steps: [s1, s2], context: `stetig 2 ${op}` };
}
/** p für die Diagramm-Überschrift: kurze Dezimalzahl oder Bruch (1/3 statt 0,333…) */
function pLabel(p: number): string {
  if (Math.abs(p * 1e4 - Math.round(p * 1e4)) < 1e-9) return `p = ${String(Number(p.toFixed(4))).replace(".", ",")}`;
  for (let d = 2; d <= 20; d++) { const z = Math.round(p * d); if (Math.abs(z / d - p) < 1e-9) return `p = ${z}/${d}`; }
  return `p ≈ ${p.toFixed(3).replace(".", ",")}`;
}
/** Säulendiagramm um μ, Säule bei k ≈ μ hervorgehoben; edges: mit ihren Rändern k ± 0,5 (Stetigkeitskorrektur, nur im Lösungsweg) */
function edgesPic(n: number, p: number, mu: number, edges = true): Content {
  const k = Math.round(mu);
  return { t: "dist", series: [{ binom: { n, p }, label: `n = ${n}, ${pLabel(p)}` }], from: Math.max(0, k - 10), to: Math.min(n, k + 10), highlight: [[k, k]], ...(edges ? { edges: [k] } : {}), xLabel: "k" };
}
type Op2 = { lo: ">" | "≥"; hi: "≤" | "<" };
function skStufe3(rng: Rng): Draft {
  const { s, mu, sg } = binSit(rng);
  const a = near(rng, mu, sg, -1.8, -0.3), b = near(rng, mu, sg, 0.3, 1.8);
  const lo = Math.min(a, b - 2), hi = Math.max(b, lo + 3);
  const o: Op2 = { lo: pick(rng, [">", "≥"] as const), hi: pick(rng, ["≤", "<"] as const) };
  const L = o.lo === ">" ? lo + 0.5 : lo - 0.5, H = o.hi === "≤" ? hi + 0.5 : hi - 0.5;
  const evTex = `P(${lo}${o.lo === ">" ? "<" : "\\le "}X${o.hi === "≤" ? "\\le " : "<"}${hi})`;
  const mHi = [mis(hi, "Hier fehlt die Korrektur um 0,5.", "Die Grenze liegt zwischen zwei Säulen.", "Gehört der Balken von " + hi + " dazu?"), mis(o.hi === "≤" ? hi - 0.5 : hi + 0.5, o.hi === "≤" ? `Bei X ≤ ${hi} gehört der Balken von ${hi} dazu: Die Fläche reicht über ihn hinaus.` : `Bei X < ${hi} gehört ${hi} nicht dazu: Die Fläche endet vor dem Balken von ${hi}.`, "Die Korrektur geht in die falsche Richtung.", "Gehört der Balken von " + hi + " dazu?"), mis(L, "Von der größeren Zahl die kleinere: Φ(b) − Φ(a) mit b > a.", "Die obere Grenze gehört zum ersten Φ.", "Welche Grenze ist größer?")].filter((m) => m.value !== H);
  const mLo = [mis(lo, "Hier fehlt die Korrektur um 0,5.", "Die Grenze liegt zwischen zwei Säulen.", "Gehört der Balken von " + lo + " dazu?"), mis(o.lo === ">" ? lo - 0.5 : lo + 0.5, o.lo === ">" ? `Bei ${lo} < X beginnt das Ereignis bei ${lo + 1}; der Balken von ${lo + 1} beginnt bei ${tN(lo + 0.5)}.` : `Bei ${lo} ≤ X gehört der Balken von ${lo} dazu: Die Fläche beginnt vor ihm.`, "Die Korrektur geht in die falsche Richtung.", "Gehört der Balken von " + lo + " dazu?"), mis(H, "Von der größeren Zahl die kleinere: Φ(b) − Φ(a) mit b > a.", "Die untere Grenze gehört zum zweiten Φ.", "Welche Grenze ist kleiner?")].filter((m) => m.value !== L);
  // Am Handy sonst stark verkleinert: Ereignis oben, Φ-Differenz darunter (zählt wie die einzeilige Fassung)
  const eqOf = (stack: boolean) => fml([`${stack ? "\\begin{aligned}&" : ""}${evTex}${stack ? "\\\\&" : ""}\\approx${PHI}(`, nf(H, { mistakes: mHi }), `)-${PHI}(`, nf(L, { mistakes: mLo }), `)${stack ? "\\end{aligned}" : ""}`]);
  const s1 = step("Setze die Grenzen der Näherung ein (obere Grenze zuerst).", [keyLike(eqOf(true), eqOf(false))], `Bei ${lo} und ${hi}: Gehören die Balken an den Rändern noch zum Ereignis?`, `Φ(${tN(H)}) − Φ(${tN(L)})`,
    [wl("Ganze Zahlen", `Zum Ereignis gehören die ganzen Zahlen von ${o.lo === ">" ? lo + 1 : lo} bis ${o.hi === "≤" ? hi : hi - 1}.`, `${evTex}=P(${o.lo === ">" ? lo + 1 : lo}\\le X\\le ${o.hi === "≤" ? hi : hi - 1})`),
      wl("Grenzen", "Die erste Säule beginnt 0,5 vor ihrem Wert, die letzte endet 0,5 dahinter.", `${evTex}\\approx\\Phi_{\\mu{;}\\,\\sigma}(${tx(H)})-\\Phi_{\\mu{;}\\,\\sigma}(${tx(L)})`)]);
  // Fehlersuche: drei Zeilen
  const nFalse = pick(rng, [1, 2]);
  const falseIdx = shuffle(rng, [0, 1, 2]).slice(0, nFalse);
  const used: Op[] = shuffle(rng, ["le", "lt", "ge", "gt"] as Op[]).slice(0, 3);
  const lines = used.map((op, i) => {
    const k = near(rng, mu, sg, -1.6, 1.6) + i * 0;
    const right = corr(op, k);
    const bad = falseIdx.includes(i);
    const claimed = bad ? pick(rng, [cl(2 * k - right, 2), k]) : right;
    const tex = `${opTex(op, k)}\\approx ${op === "ge" || op === "gt" ? "1-" : ""}\\Phi_{\\mu;\\,\\sigma}(${tx(claimed)})`.replace(";\\,", "{;}\\,");
    return { tex, bad, op, k };
  });
  const s2 = step("Welche Zeilen enthalten einen Fehler?", [{ t: "choice", options: lines.map((l) => `$${l.tex}$`), answer: lines.flatMap((l, i) => (l.bad ? [i] : [])), multiple: true, mistakes: lines.flatMap((l, i) => (l.bad ? [] : [{ option: i, message: "Diese Zeile ist richtig: Prüfe, ob der Balken zum Ereignis gehört." }])) }],
    `Gehe die 3 Zeilen durch: Gehört in jeder Zeile der Balken am Rand zum Ereignis?`, lines.flatMap((l, i) => (l.bad ? [`Zeile ${i + 1}`] : [])).join(", "),
    [wl("Prüfung", "Jede Zeile wird mit der Regel der Stetigkeitskorrektur verglichen.", undefined, lines.map((l, i) => `Zeile ${i + 1}: richtig wäre ${l.op === "ge" || l.op === "gt" ? "1 − " : ""}Φ(${tN(corr(l.op, l.k))}) – ${l.bad ? "Fehler" : "stimmt"}`))]);
  const okB: MOpt[] = [{ text: "Der Balken hat die Breite 1 und reicht je 0,5 nach links und rechts.", ok: true }, { text: "Jede Säule ist 1 breit und liegt mittig über ihrer Trefferzahl.", ok: true }, { text: "Die Säule über k reicht von k − 0,5 bis k + 0,5, ihre Breite ist also 1.", ok: true }];
  const badB: MOpt[] = [{ text: "Damit die Näherung immer etwas größer ausfällt als der exakte Wert.", ok: false, msg: "Die Korrektur soll den Balken genau abdecken, nicht die Wahrscheinlichkeit vergrößern." }, { text: "Weil die Normalverteilung ihren Mittelwert um 0,5 verschiebt.", ok: false, msg: "μ bleibt gleich; es geht um die Breite der Säulen." }, { text: "Weil man immer auf halbe Zahlen rundet, wenn man ein Intervall betrachtet.", ok: false, msg: "Der Grund ist die Breite der Säulen, nicht eine Rundung." }, { text: "Weil σ bei der Näherung um die Hälfte kleiner wird.", ok: false, msg: "σ bleibt gleich; es geht um die Breite der Säulen." }];
  const rB = choiceBalPick(rng, okB, badB);
  const s3 = step("Warum addiert bzw. subtrahiert man 0,5 und nicht 1?", [rB.content], `Jede Säule gehört zu einer Trefferzahl: Wie breit ist sie, wenn 0,5 je Seite dazukommt?`, rB.ok.text,
    // Bild nur im Lösungsweg: die Säule mit ihren Rändern k ± 0,5 ist die Antwort auf „warum 0,5“
    [{ ...wl("Säulenbreite", "Jede Säule der Binomialverteilung hat die Breite 1; ihre Mitte liegt bei der Trefferzahl.", "\\text{Säule von }k:\\;[k-0{,}5;\\ k+0{,}5]".replace("[k", "\\bigl[k").replace("0{,}5]", "0{,}5\\bigr]")), show: [edgesPic(s.n, s.p, mu)] }], [edgesPic(s.n, s.p, mu, false)]);
  return { intro: [text(`${s.lead} ${s.xDef} Man nähert durch eine Normalverteilung mit μ und σ.`)], steps: [s1, s2, s3], context: `stetig 3 ${s.n}` };
}
export const stetigkeitskorrekturBlock: BlockDef = blk("normv-stetigkeitskorrektur", (level, rng) => (level === 1 ? skStufe1(rng) : level === 2 ? skStufe2(rng) : skStufe3(rng)));

// ===========================================================================
// normv-naeherung-rechnen (TR)

const binEv = (n: number, p: number, op: Op, k: number): number => (op === "le" ? binomCdf(n, p, k) : op === "lt" ? binomCdf(n, p, k - 1) : op === "ge" ? 1 - binomCdf(n, p, k - 1) : 1 - binomCdf(n, p, k));
const appEv = (mu: number, sg: number, op: Op, k: number): number => (op === "le" || op === "lt" ? normCdf(corr(op, k), mu, sg) : normSf(corr(op, k), mu, sg));
const opText = (op: Op, k: number): string => `P(X ${op === "le" ? "≤" : op === "lt" ? "<" : op === "ge" ? "≥" : ">"} ${k})`;
function nrStufe1(rng: Rng): Draft {
  const { s, a, b, app, appNo } = retry(() => {
    let ss: Sit;
    try { ss = sitOf(rng, Array.from({ length: 20 }, (_, i) => 80 + 10 * i), (n, p) => p >= 0.25 && p <= 0.75 && sig(n, p) > 4 && Math.abs(n * p - Math.round(n * p)) < 1e-9, {}); } catch { return null; }
    const mu0 = muOf(ss.n, ss.p), sg0 = sig(ss.n, ss.p);
    const a0 = Math.round(mu0 + pick(rng, [-1.6, -1.2, -0.8, -0.4, 0.2]) * sg0), b0 = Math.round(mu0 + pick(rng, [0.4, 0.8, 1.2, 1.6]) * sg0);
    if (b0 - a0 < 4) return null;
    const v = normRange(a0 - 0.5, b0 + 0.5, mu0, sg0);
    const derived = roundDec(normCdf(b0 + 0.5, mu0, sg0), 4) - roundDec(normCdf(a0 - 0.5, mu0, sg0), 4);
    const nc = normRange(a0, b0, mu0, sg0);
    return edgeOk(v, 4) && safeSigma2(sg0, (x) => normRange(a0 - 0.5, b0 + 0.5, mu0, x), 4) && roundDec(derived, 4) === roundDec(v, 4) && Math.abs(nc - v) > 0.0006 ? { s: ss, a: a0, b: b0, app: v, appNo: nc } : null;
  });
  const mu = muOf(s.n, s.p), sg = sig(s.n, s.p);
  const phi = `\\Phi_{${tx(mu)}{;}\\,${tx(roundDec(sg, 2))}}`;
  const frm = mt(`P(${a}\\le X\\le ${b})\\approx${phi}(${tx(b + 0.5)})-${phi}(${tx(a - 0.5)})`);
  const s1 = { ...step("Berechne den Näherungswert mit deinem Gerät. Runde auf vier Stellen.", [frm, text(`P(${a} ≤ X ≤ ${b}) ≈ `, nf(app, { round: 4, mistakes: misFar(app, 4, [[appNo, "Hier fehlen die ± 0,5 der Stetigkeitskorrektur.", "Die Grenzen müssen um 0,5 nach außen verschoben werden.", "Welche Grenzen stehen im Φ-Ausdruck?"]]) }))],
    `Rechne mit μ = ${tN(mu)} und σ ≈ ${tN(roundDec(sg, 2))}: Welche Grenzen stehen im Φ-Ausdruck?`, f4(app),
    [wl("Rechnen", `Mit den Grenzen ${tN(a - 0.5)} und ${tN(b + 0.5)} (Stetigkeitskorrektur):`, `${phi}(${tx(b + 0.5)})-${phi}(${tx(a - 0.5)})\\approx ${t4(normCdf(b + 0.5, mu, sg))}-${t4(normCdf(a - 0.5, mu, sg))}\\approx ${t4(app)}`)]),
    hintRetry: `Beim Gerät gibst du μ = ${tN(mu)}, σ ≈ ${tN(roundDec(sg, 2))} sowie die Grenzen ${tN(a - 0.5)} und ${tN(b + 0.5)} ein. Die Fläche zwischen ihnen ist gesucht.` };
  return { intro: [text(`${s.lead} ${s.xDef} Es gilt μ = ${tN(mu)}${" "}${s.unit} und σ ≈ ${tN(roundDec(sg, 2))} ${s.unit}. Die Binomialverteilung wird durch die Normalverteilung genähert; die Grenzen mit Stetigkeitskorrektur sind angegeben.`)], steps: [s1], context: `naeherung 1 ${s.n}` };
}
function nrStufe2(rng: Rng): Draft {
  const want = rng() < 0.65;
  const { s, a, b, app, ex, appNo } = retry(() => {
    let ss: Sit;
    try { ss = sitOf(rng, Array.from({ length: 30 }, (_, i) => 60 + 10 * i), (n, p) => p >= 0.1 && p <= 0.5 && (want ? sig(n, p) > 3.1 : sig(n, p) < 2.9 && sig(n, p) > 2) && Math.abs(n * p - Math.round(n * p)) < 1e-9, {}); } catch { return null; }
    const mu0 = muOf(ss.n, ss.p), sg0 = sig(ss.n, ss.p);
    const a0 = Math.round(mu0 + pick(rng, [-1.6, -1.2, -0.8, -0.4]) * sg0), b0 = Math.round(mu0 + pick(rng, [0.4, 0.8, 1.2, 1.6]) * sg0);
    if (b0 - a0 < 3 || a0 < 1) return null;
    const v = normRange(a0 - 0.5, b0 + 0.5, mu0, sg0), e = binomRange(ss.n, ss.p, a0, b0);
    const dv = roundDec(normCdf(b0 + 0.5, mu0, sg0), 4) - roundDec(normCdf(a0 - 0.5, mu0, sg0), 4);
    const diff = roundDec(v, 4) - roundDec(e, 4);
    return edgeOk(v, 4) && edgeOk(e, 4) && safeSigma2(sg0, (x) => normRange(a0 - 0.5, b0 + 0.5, mu0, x), 4) && roundDec(dv, 4) === roundDec(v, 4) && Math.abs(diff) >= 0.0003 ? { s: ss, a: a0, b: b0, app: v, ex: e, appNo: normRange(a0, b0, mu0, sg0) } : null;
  });
  const n = s.n, p = s.p, mu = muOf(n, p), sg = sig(n, p), yes = sg > 3;
  const ptex = sitPTex(s);
  const s1 = step("Bestimme μ.", [text("μ = ", nf(mu, { unit: s.unit }))], `Mit n = ${n} und p = ${s.pText}: Welches Produkt ergibt μ?`, `μ = ${dText(mu)}`, [wl("Erwartungswert", "Erwartungswert der Binomialverteilung:", `\\mu=n\\cdot p=${n}\\cdot ${ptex}=${tx(mu)}\\,\\text{${s.unit}}`)]);
  const v = n * p * (1 - p);
  const s2 = { ...step("Bestimme σ. Runde auf zwei Dezimalen.", [text("σ = ", nf(sg, { round: 2, unit: s.unit, mistakes: [mis(roundDec(v, 2), "σ ist die Wurzel aus n · p · (1 − p).", "n · p · (1 − p) ist die Varianz.", "Ziehe die Wurzel.")].filter((m) => roundDec(m.value, 2) !== roundDec(sg, 2)) }))], `Mit n = ${n}: Was steht unter der Wurzel, wenn du n · p · (1 − p) ausrechnest?`, `σ ≈ ${fmtD(sg, 2)}`,
    [wl("Standardabweichung", "Wurzel aus der Varianz:", `\\sigma=\\sqrt{n\\cdot p\\cdot(1-p)}=\\sqrt{${tx(roundDec(v, 4))}}\\,\\text{${s.unit}}\\approx ${texD(sg, 2)}\\,\\text{${s.unit}}`)]),
    hintRetry: `Unter der Wurzel steht n · p · (1 − p) = ${dText(cl(v, 6))}. Ziehe daraus die Wurzel.` };
  const s3 = step("Prüfe die Laplace-Bedingung.", [choiceFixed(["Ja, σ > 3.", "Nein, σ ≤ 3."], [yes ? 0 : 1], { [yes ? 1 : 0]: "Vergleiche σ mit 3." })], `Die Bedingung heißt σ > 3: Ist dein σ aus dem Schritt davor größer?`, yes ? "Ja" : "Nein",
    [wl("Laplace-Bedingung", "Die Näherung ist gut, wenn σ > 3 gilt.", `\\sigma\\approx ${texD(sg, 2)}\\;${yes ? ">" : "\\le"}\\;3`)]);
  const phi = `\\Phi_{${tx(mu)}{;}\\,${tx(roundDec(sg, 2))}}`;
  const s4 = { ...step(`Berechne den Näherungswert P(${a} ≤ X ≤ ${b}) mit Stetigkeitskorrektur. Runde auf vier Stellen.`, [text(`P(${a} ≤ X ≤ ${b}) ≈ `, nf(app, { round: 4, mistakes: misFar(app, 4, [[appNo, "Hier fehlen die ± 0,5 der Stetigkeitskorrektur.", "Die Grenzen müssen um 0,5 nach außen verschoben werden.", "Welche Grenzen gehören zum Ereignis?"]]) }))],
    `Von ${a} bis ${b}: Wie weit rücken die Grenzen durch die Stetigkeitskorrektur nach außen?`, f4(app),
    [wl("Näherung", "Mit Stetigkeitskorrektur:", `P(${a}\\le X\\le ${b})\\approx${phi}(${tx(b + 0.5)})-${phi}(${tx(a - 0.5)})\\approx ${t4(normCdf(b + 0.5, mu, sg))}-${t4(normCdf(a - 0.5, mu, sg))}\\approx ${t4(app)}`)]),
    hintRetry: `Rücke beide Grenzen um 0,5 nach außen: ${a} − 0,5 = ${tN(cl(a - 0.5, 6))} und ${b} + 0,5 = ${tN(cl(b + 0.5, 6))}. Diese Werte gibst du ins Gerät.` };
  const s5 = { ...step(`Berechne den exakten Wert P(${a} ≤ X ≤ ${b}) mit der Binomialverteilung. Runde auf vier Stellen.`, [text(`P(${a} ≤ X ≤ ${b}) = `, nf(ex, { round: 4, mistakes: misFar(ex, 4, [[app, "Das ist der Näherungswert; hier ist der exakte Binomialwert gefragt.", "Der exakte Wert kommt aus der Binomialverteilung.", "Nutze die kumulierte Binomialverteilung deines Geräts."]]) }))],
    `Nutze die kumulierte Binomialverteilung mit n = ${n}: Welche zwei Werte ziehst du voneinander ab?`, f4(ex),
    [wl("Exakter Wert", "Mit der kumulierten Binomialverteilung:", `P(${a}\\le X\\le ${b})=P(X\\le ${b})-P(X\\le ${a - 1})\\approx ${t4(binomCdf(n, p, b))}-${t4(binomCdf(n, p, a - 1))}\\approx ${t4(ex)}`)]),
    hintRetry: `Berechne mit n = ${n} und p = ${s.pText} zuerst P(X ≤ ${b}). Danach brauchst du noch P(X ≤ ${a - 1}).` };
  const diff = cl(roundDec(app, 4) - roundDec(ex, 4), 4);
  const s6 = step("Bestimme die Differenz Näherung − exakter Wert aus deinen beiden Ergebnissen. Runde auf vier Stellen.", [text("Differenz = ", nf(diff, { round: 4, mistakes: [] }))],
    `Deine Werte aus den Schritten davor: Welche Reihenfolge verlangt „Näherung − exakter Wert“?`, f4(diff),
    [wl("Differenz", "Näherungswert minus exakter Wert:", `${t4(app)}-${t4(ex)}=${nfix(diff)}`)]);
  return { intro: [text(`${s.lead} ${s.xDef} Gesucht ist P(${a} ≤ X ≤ ${b}). Berechne den Wert mit der Normalverteilung und exakt und vergleiche.`)], steps: [s1, s2, s3, s4, s5, s6], context: `naeherung 2 ${n}` };
}
const nfix = (v: number): string => roundDec(v, 4).toFixed(4).replace(".", "{,}");
function nrStufe3(rng: Rng): Draft {
  const { s, op, k, app, ex, rel, relD } = retry(() => {
    let ss: Sit;
    try { ss = sitOf(rng, Array.from({ length: 30 }, (_, i) => 90 + 10 * i), (n, p) => ((p >= 0.04 && p <= 0.15) || (p >= 0.3 && p <= 0.5)) && sig(n, p) > 3.1 && sig(n, p) < 7 && Math.abs(n * p - Math.round(n * p)) < 1e-9, {}); } catch { return null; }
    const mu0 = muOf(ss.n, ss.p), sg0 = sig(ss.n, ss.p);
    const o0 = pick(rng, ["ge", "gt", "le", "lt"] as Op[]);
    const k0 = Math.round(mu0 + pick(rng, o0 === "ge" || o0 === "gt" ? [0.5, 0.9, 1.3, 1.7] : [-1.7, -1.3, -0.9, -0.5]) * sg0);
    if (k0 < 2) return null;
    const a0 = appEv(mu0, sg0, o0, k0), e0 = binEv(ss.n, ss.p, o0, k0);
    const r0 = ((a0 - e0) / e0) * 100;
    const rd = ((roundDec(a0, 4) - roundDec(e0, 4)) / roundDec(e0, 4)) * 100;
    return a0 > 0.02 && a0 < 0.9 && edgeOk(a0, 4) && edgeOk(e0, 4) && edgeOk(r0, 1) && roundDec(r0, 1) === roundDec(rd, 1) && Math.abs(r0) >= 0.15 ? { s: ss, op: o0, k: k0, app: a0, ex: e0, rel: r0, relD: rd } : null;
  });
  void relD;
  const n = s.n, p = s.p, mu = muOf(n, p), sg = sig(n, p);
  const bound = corr(op, k);
  const evT = opText(op, k);
  const s1 = step(`Gib die Grenze der Näherung für ${evT} an (Stetigkeitskorrektur).`, [fml([`${opTex(op, k)}\\approx ${op === "ge" || op === "gt" ? "1-" : ""}${PHI}(`, nf(bound, { mistakes: [mis(k, "Hier fehlt die Korrektur um 0,5.", "Die Grenze liegt zwischen zwei Säulen.", "Gehört der Balken von k zum Ereignis?"), mis(cl(2 * k - bound, 2), opMsg(op, k), "Die Korrektur geht in die falsche Richtung.", "Gehört der Balken von k dazu?")] }), ")"])],
    `Gehört der Balken von ${k} zum Ereignis? Wohin rückt dann die Grenze?`, tN(bound), [wl("Grenze", opMsg(op, k).replace(/ Die Fläche.*$/, ""), `${opTex(op, k)}\\approx ${op === "ge" || op === "gt" ? "1-" : ""}\\Phi_{\\mu{;}\\,\\sigma}(${tx(bound)})`)]);
  const s2 = { ...step(`Berechne ${evT} mit der Normalverteilung (μ = ${tN(mu)}, σ ≈ ${tN(roundDec(sg, 2))}). Runde auf vier Stellen.`, [text(`${evT} ≈ `, nf(app, { round: 4, mistakes: misFar(app, 4, [[(op === "ge" || op === "gt" ? normSf(k, mu, sg) : normCdf(k, mu, sg)), "Hier fehlen die ± 0,5 der Stetigkeitskorrektur.", "Die Grenze muss um 0,5 verschoben werden.", "Welche Grenze steht im Φ-Ausdruck?"]]) }))],
    `Rechne mit μ = ${tN(mu)} und σ ≈ ${tN(roundDec(sg, 2))}: Welche Grenze hast du im Schritt davor bestimmt?`, f4(app),
    [wl("Näherung", "Mit Stetigkeitskorrektur:", `${opTex(op, k)}\\approx ${op === "ge" || op === "gt" ? "1-" : ""}\\Phi_{${tx(mu)}{;}\\,${tx(roundDec(sg, 2))}}(${tx(bound)})\\approx ${t4(app)}`)]),
    hintRetry: `Setze die Grenze ${tN(bound)} mit μ = ${tN(mu)} und σ ≈ ${tN(roundDec(sg, 2))} ins Gerät ein. ${op === "ge" || op === "gt" ? "Ziehe die Fläche links von 1 ab." : "Lies die Fläche links davon ab."}` };
  const s3 = { ...step(`Berechne ${evT} exakt mit der Binomialverteilung (n = ${n}, p = ${s.pText.replace(".", ",")}). Runde auf vier Stellen.`, [text(`${evT} = `, nf(ex, { round: 4, mistakes: misFar(ex, 4, [[app, "Das ist der Näherungswert; hier ist der exakte Binomialwert gefragt.", "Der exakte Wert kommt aus der Binomialverteilung.", "Nutze die kumulierte Binomialverteilung deines Geräts."]]) }))],
    op === "ge" || op === "gt"
      ? `Bei ${op === "ge" ? `mindestens ${k}` : `mehr als ${k}`}: Welche kumulierte Fläche bis wohin ziehst du von 1 ab?`
      : `Bei ${op === "le" ? `höchstens ${k}` : `weniger als ${k}`}: Bis zu welchem Wert reicht die kumulierte Fläche?`, f4(ex),
    [wl("Exakter Wert", "Mit der kumulierten Binomialverteilung:", `${opTex(op, k)}=${op === "le" ? `P(X\\le ${k})` : op === "lt" ? `P(X\\le ${k - 1})` : op === "ge" ? `1-P(X\\le ${k - 1})` : `1-P(X\\le ${k})`}\\approx ${t4(ex)}`)]),
    hintRetry: `Berechne mit n = ${n} und p = ${s.pText.replace(".", ",")} zuerst P(X ≤ ${op === "le" || op === "gt" ? k : k - 1}). ${op === "ge" || op === "gt" ? "Ziehe diesen Wert von 1 ab." : "Diesen Wert trägst du als Ergebnis ein."}` };
  const s4 = { ...step("Wie groß ist die relative Abweichung der Näherung vom exakten Wert in Prozent? Runde auf eine Dezimale.", [text("Abweichung = ", nf(rel, { round: 1, unit: "%", mistakes: misFar(rel, 1, [[(app - ex) * 100, "Das ist die Differenz in Prozentpunkten; relativ heißt: durch den exakten Wert teilen.", "Die relative Abweichung vergleicht die Differenz mit dem exakten Wert.", "Teile die Differenz durch den exakten Wert."]]) }))],
    `Die Differenz ist bekannt: Worauf beziehst du sie, damit daraus Prozent werden?`, `${fmtD(rel, 1)} %`,
    [wl("Relative Abweichung", "Differenz durch den exakten Wert:", `\\frac{${t4(app)}-${t4(ex)}}{${t4(ex)}}\\approx ${texD(rel, 1)}\\,\\%`.replace("\\,\\%", "\\,\\%"))]),
    hintRetry: `Die Differenz ist ${f4(app)} − ${f4(ex)} = ${f4(cl(app - ex, 6))}. Teile sie durch den exakten Wert und rechne das Ergebnis in Prozent um.` };
  const small = p <= 0.15;
  const mid = !small && p < 0.4;
  const pStr = String(roundDec(p, 2)).replace(".", ",");
  const okG: MOpt[] = small ? [{ text: "Die Verteilung ist schief, weil p nahe an 0 liegt.", ok: true }, { text: "Die Verteilung ist schief, weil p nahe an 0 liegt und der rechte Ast länger ist.", ok: true }, { text: "Die Binomialverteilung ist schief, weil p nahe an 0 liegt.", ok: true }] : mid ? [{ text: `Die Verteilung ist nur mäßig schief: p = ${pStr} liegt unter 0,4, aber σ > 3.`, ok: true }, { text: `p = ${pStr} liegt nicht nahe bei 0,5; wegen σ > 3 passt die Glockenkurve aber noch.`, ok: true }, { text: "Die Verteilung ist leicht schief, die Näherung bleibt wegen σ > 3 brauchbar.", ok: true }] : [{ text: "Die Verteilung ist fast symmetrisch, weil p nahe bei 0,5 liegt.", ok: true }, { text: "p liegt nahe bei 0,5: Die Säulen sind fast spiegelbildlich um μ angeordnet.", ok: true }, { text: "Die Verteilung ist fast symmetrisch.", ok: true }];
  const badG: MOpt[] = small
    ? [{ text: "Die Zahl n ist kleiner als 30, deshalb gilt die Näherung nicht.", ok: false, msg: "Hier ist n deutlich größer als 30; die Schiefe kommt von p." }, { text: "σ ist kleiner als 3, deshalb ist die Näherung ungenau.", ok: false, msg: "Hier gilt σ > 3; die Schiefe kommt von p nahe 0." }, { text: "Die Stetigkeitskorrektur wurde nicht angewendet.", ok: false, msg: "Sie wurde angewendet." }, { text: "Die Verteilung ist fast symmetrisch, wie bei jedem n.", ok: false, msg: "Bei p nahe 0 ist die Binomialverteilung schief." }]
    : mid
      ? [{ text: "Die Verteilung ist fast symmetrisch, weil p nahe bei 0,5 liegt.", ok: false, msg: `Hier liegt p = ${pStr} deutlich unter 0,5: Die Verteilung ist merklich schief, wenn auch nicht stark.` }, { text: "Die Zahl n ist kleiner als 30, deshalb gilt die Näherung nicht.", ok: false, msg: "Hier ist n deutlich größer als 30." }, { text: "σ ist kleiner als 3, deshalb ist die Näherung besonders unsicher.", ok: false, msg: "Hier gilt σ > 3." }, { text: "Die Stetigkeitskorrektur wurde nicht angewendet.", ok: false, msg: "Sie wurde angewendet." }, { text: "Die Näherung ist unbrauchbar, weil p nicht genau 0,5 ist.", ok: false, msg: "Die Näherung ist brauchbar, solange σ > 3 gilt; sie wird nur etwas ungenauer." }]
      : [{ text: "Die Verteilung ist stark schief, weil p nahe an 0 liegt.", ok: false, msg: "Hier liegt p nicht nahe an 0." }, { text: "Die Zahl n ist kleiner als 30, deshalb ist alles genau.", ok: false, msg: "Hier ist n deutlich größer als 30." }, { text: "Die Stetigkeitskorrektur wurde nicht angewendet.", ok: false, msg: "Sie wurde angewendet." }, { text: "σ ist kleiner als 3, deshalb ist die Näherung besonders genau.", ok: false, msg: "Hier gilt σ > 3." },
      { text: "Die Zahl n ist so klein, dass die Näherung hier kaum anwendbar wäre.", ok: false, msg: "Hier ist n deutlich größer als 30." },
      { text: "Die Verteilung ist schief.", ok: false, msg: "Bei p nahe 0,5 ist die Binomialverteilung fast symmetrisch." },
      { text: "Wegen des kleinen σ ist die Näherung hier besonders genau, weil p klein ist.", ok: false, msg: "Hier gilt σ > 3, und p ist nicht klein." }];
  const rG = choiceBalPick(rng, okG, badG);
  const s5 = step("Wovon hängt die Güte der Näherung hier vor allem ab?", [rG.content], small ? `Bei p = ${s.pText} nahe 0: Ist die Verteilung symmetrisch oder schief?` : mid ? `Bei p = ${s.pText}: Wie stark weicht die Verteilung von der Glockenform ab?` : `Bei p = ${s.pText}: Wie symmetrisch sind die Säulen um μ?`, rG.ok.text,
    [wl("Güte", small ? "Für p nahe 0 ist die Binomialverteilung schief; die symmetrische Glockenkurve passt weniger gut." : mid ? `p = ${pStr} liegt unter 0,4: Die Verteilung ist nur mäßig schief; wegen σ > 3 ist die Glockenkurve noch brauchbar.` : "Für p nahe 0,5 ist die Binomialverteilung fast symmetrisch; die Glockenkurve passt gut.", `p=${tx(p)},\\quad\\sigma\\approx ${texD(sg, 2)}`)]);
  return { intro: [text(`${s.lead} ${s.xDef} Berechne ${evT} näherungsweise und exakt (μ = ${tN(mu)}, σ ≈ ${tN(roundDec(sg, 2))}).`)], steps: [s1, s2, s3, s4, s5], context: `naeherung 3 ${n}/${tN(p)}` };
}
export const naeherungRechnenBlock: BlockDef = blk("normv-naeherung-rechnen", (level, rng) => (level === 1 ? nrStufe1(rng) : level === 2 ? nrStufe2(rng) : nrStufe3(rng)));

// ===========================================================================
// normv-glockenfunktion-analysis

const pretty = (t: string): string => t.replace(/\*/g, " · ").replace(/-/g, "−").replace(/\^\(/g, "^(");
const lin = (mu: number): string => (mu === 0 ? "x" : mu > 0 ? `x-${mu}` : `x+${-mu}`);
const linP = (mu: number): string => (mu === 0 ? "x" : `(${lin(mu)})`);
/** TeX von e^(−(x−μ)²/(2σ²)) */
const eTex = (mu: number, s: number): string => `e^{-\\frac{${linP(mu)}^{2}}{${2 * s * s}}}`.replace("x^{2}", "x^{2}");
const eTexQ = (mu: number, s: number): string => `e^{-\\frac{${mu === 0 ? "x" : `(${lin(mu)})`}^{2}}{${2 * s * s}}}`;
/** Term-Feld-Schreibweise */
const eIn = (mu: number, s: number): string => `e^(-${mu === 0 ? "x" : `(${lin(mu)})`}^2/${2 * s * s})`;
const d1Tex = (mu: number, s: number, k = ""): string => `-${s === 1 ? "" : "\\frac{"}${k}${s === 1 ? (mu === 0 ? "x" : `(${lin(mu)})`) : mu === 0 ? "x" : lin(mu)}${s === 1 ? "" : `}{${s * s}}`}\\cdot ${eTexQ(mu, s)}`;
const d2Tex = (mu: number, s: number, sign = 1, form = 0): string => {
  const sq = `${mu === 0 ? "x" : `(${lin(mu)})`}^{2}`;
  const inner = s === 1 ? `${sq}${sign > 0 ? "-" : "+"}1` : `\\frac{${sq}}{${s * s}}${sign > 0 ? "-" : "+"}1`;
  if (form === 1) return s === 1 ? `${sq}\\cdot ${eTexQ(mu, s)}` : `\\frac{${sq}}{${s * s * s * s}}\\cdot ${eTexQ(mu, s)}`;
  return s === 1 ? `\\bigl(${inner}\\bigr)\\cdot ${eTexQ(mu, s)}` : `\\frac{1}{${s * s}}\\Bigl(${inner}\\Bigr)\\cdot ${eTexQ(mu, s)}`;
};
function gaStufe1(rng: Rng): Draft {
  const mu = pick(rng, [0, 0, 1, 2, 3, 4, 5, 6]), s = pick(rng, [1, 2, 3]);
  const fx = `g(x)=${eTexQ(mu, s)}`;
  const optsD1: MOpt[] = [{ text: `$${d1Tex(mu, s)}$`, ok: true },
    { text: `$${d1Tex(mu, s).replace(/^-/, "")}$`, ok: false, msg: "Das Vorzeichen fehlt: Die innere Ableitung des Exponenten ist negativ." },
    { text: `$-${eTexQ(mu, s)}$`, ok: false, msg: "Die Kettenregel verlangt die innere Ableitung des Exponenten als Faktor." },
    { text: `$${eTexQ(mu, s)}$`, ok: false, msg: "Der Faktor aus der inneren Ableitung fehlt." },
    { text: `$-\\frac{${mu === 0 ? "x" : lin(mu)}}{${2 * s * s}}\\cdot ${eTexQ(mu, s)}$`, ok: false, msg: "Der Exponent hat die Form (x − μ)² : (2σ²): Beim Ableiten kommt der Faktor 2 aus der Potenz hinzu." },
    { text: `$-${s === 1 ? `${mu === 0 ? "x" : `(${lin(mu)})`}^{2}` : `\\frac{${mu === 0 ? "x" : `(${lin(mu)})`}^{2}}{${s * s}}`}\\cdot ${eTexQ(mu, s)}$`, ok: false, msg: "Die Potenz im Exponenten wird beim Ableiten um eins kleiner." }];
  const s1 = step("Wähle die Ableitung g′(x).", [mt(fx), choiceBal(rng, optsD1[0], optsD1.slice(1), 3)], `Leite den Exponenten ab: Was wird aus (x − ${mu})² : (2σ²)?`, "g′(x) = −(x − μ) : σ² · e^(…)",
    [wl("Kettenregel", "Äußere Funktion e^u, innere Funktion u = −(x − μ)² : (2σ²) mit u′ = −(x − μ) : σ².", `g'(x)=${d1Tex(mu, s)}`)]);
  const s2 = step("Für welches x gilt g′(x) = 0?", [text("g′(x) = 0 bei x = ", nf(mu, { mistakes: [mis(0, "Setze x − μ = 0: Der Faktor e^(…) ist nie 0.", "Ein Produkt ist 0, wenn ein Faktor 0 ist; e^(…) ist immer positiv.", "Wann ist (x − μ) gleich 0?"), mis(mu + s, "Das ist die Stelle, an der die Krümmung wechselt, nicht die Extremstelle.", "Die Extremstelle ist die Nullstelle der ersten Ableitung.", "Setze den Faktor vor e^(…) gleich 0.")].filter((m) => m.value !== mu) }))],
    `Der Faktor e^(…) ist nie 0: Wann wird (x − ${mu}) gleich 0?`, `x = ${mu}`,
    [wl("Nullstelle", "Der Faktor e^(…) ist immer positiv, also muss der andere Faktor 0 sein.", `${d1Tex(mu, s)}=0\\;\\Leftrightarrow\\;${mu === 0 ? "x=0" : `${lin(mu)}=0\\;\\Leftrightarrow\\;x=${mu}`}`)]);
  const optsD2: MOpt[] = [{ text: `$${d2Tex(mu, s)}$`, ok: true },
    { text: `$${d2Tex(mu, s, -1)}$`, ok: false, msg: "Das Vorzeichen der 1 stimmt nicht: Die Produktregel liefert einen Term mit „− 1“." },
    { text: `$-${d2Tex(mu, s)}$`, ok: false, msg: "Das Gesamtvorzeichen stimmt nicht: Prüfe, wie die Produktregel angewendet wird." },
    { text: `$${d2Tex(mu, s, 1, 1)}$`, ok: false, msg: "Bei der Produktregel fehlt der Term, bei dem der Vorfaktor abgeleitet wird." }];
  const s3 = step("Wähle die zweite Ableitung g″(x).", [choiceBal(rng, optsD2[0], optsD2.slice(1), 3)], `Bei −(x − ${mu}) : σ² · e^(…): Welcher Faktor wird beim Ableiten zu −1 : σ²?`, "g″(x) = 1/σ² · ((x − μ)²/σ² − 1) · e^(…)",
    [wl("Produktregel", "Ableiten von −(x − μ) : σ² · e^(…): Faktor ableiten mal e^(…), plus Faktor mal Ableitung von e^(…).", `g''(x)=${d2Tex(mu, s)}`)]);
  const s4 = { ...step("Für welche x gilt g″(x) = 0? Gib den Abstand von μ an.", [text("g″(x) = 0 bei x = " + (mu === 0 ? "" : `${mu} `) + "± ", nf(s, { mistakes: [mis(s * s, "Das ist (x − μ)²; ziehe noch die Wurzel.", "Aus (x − μ)² = σ² folgt x − μ = ± σ.", "Ziehe die Wurzel.")].filter((m) => m.value !== s) }))],
    `In der Klammer steht (x − ${mu})² : σ² − 1: Wann wird sie 0?`, `x = ${mu} ± ${s}`,
    [wl("Wendestellen", "Der Faktor in der Klammer muss 0 sein:", aligned([`\\frac{${linP(mu)}^{2}}{${s * s}}-1&=0`, `${linP(mu)}^{2}&=${s * s}`, `x&=${mu === 0 ? "" : mu}\\pm ${s}`].map((r) => (s === 1 ? r.replace(`\\frac{${linP(mu)}^{2}}{1}`, `${linP(mu)}^{2}`) : r))))]),
    hintRetry: `Aus ${linP(mu)}² : ${s * s} = 1 folgt ${linP(mu)}² = ${s * s}. Ziehe daraus die Wurzel.` };
  return { intro: [text(`Gegeben ist g(x) = e^(−(x − μ)² : (2σ²)) mit μ = ${mu} und σ = ${s}. Das ist die Dichte einer Normalverteilung ohne Vorfaktor.`)], steps: [s1, s2, s3, s4], context: `glockenfkt 1 ${mu}/${s}` };
}
function gaStufe2(rng: Rng): Draft {
  const mu = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), s = pick(rng, [1, 2, 3, 4, 5]);
  const d1In = s === 1 ? `-${mu === 0 ? "x" : `(${lin(mu)})`}*${eIn(mu, s)}` : `-${mu === 0 ? "x" : `(${lin(mu)})`}/${s * s}*${eIn(mu, s)}`;
  const wrongs = [
    tm(`-${mu === 0 ? "x" : `(${lin(mu)})`}*${eIn(mu, s)}`, "Die innere Ableitung von −(x − μ)² : (2σ²) ist −(x − μ) : σ².", "Der Faktor 1 : σ² fehlt.", "Leite den Exponenten ab: Potenz, dann Konstante im Nenner."),
    tm(`-${mu === 0 ? "x" : `(${lin(mu)})`}/${2 * s * s}*${eIn(mu, s)}`, "Die Potenz im Exponenten liefert beim Ableiten den Faktor 2: (2σ²) wird zu σ².", "Aus (x − μ)² wird 2 · (x − μ).", "Kürze die 2 mit dem Nenner."),
    tm(`${mu === 0 ? "x" : `(${lin(mu)})`}/${s * s}*${eIn(mu, s)}`, "Das Vorzeichen stimmt nicht: Der Exponent ist negativ.", "Die innere Ableitung ist negativ.", "Achte auf das Minus im Exponenten."),
  ].filter((m) => m.term !== d1In);
  const fx = `f(x)=${eTexQ(mu, s)}`;
  const s1 = step("Bilde die erste Ableitung f′.", [mt(fx), text("f′(x) = ", T(d1In, wrongs, { powers: true, fraction: true }))], `Leite den Exponenten von e^(−(x − ${mu})² : (2 · ${s}²)) ab: Welcher Faktor kommt vor das e?`, pretty(`f′(x) = ${d1In}`),
    [wl("Kettenregel", "Innere Funktion ist der Exponent; seine Ableitung ist −(x − μ) : σ².", `f'(x)=${d1Tex(mu, s)}`)]);
  const s2 = step("Bestimme die Stelle des Hochpunkts.", [text("Hochpunkt bei x = ", nf(mu, { mistakes: [mis(mu + s, "Das ist eine Wendestelle, kein Hochpunkt.", "Die Extremstelle ist die Nullstelle von f′.", "Setze f′(x) = 0.")] }))], `Setze f′(x) = 0: Bei welchem x wird der Faktor (x − ${mu}) gleich 0?`, `x = ${mu}`,
    [wl("Extremstelle", "Nur der Faktor vor e^(…) kann 0 werden:", `${d1Tex(mu, s)}=0\\;\\Leftrightarrow\\;x=${mu}`)]);
  const optsD2: MOpt[] = [{ text: `$${d2Tex(mu, s)}$`, ok: true },
    { text: `$${d2Tex(mu, s, -1)}$`, ok: false, msg: "Das Vorzeichen der 1 stimmt nicht: Die Produktregel liefert „− 1“ in der Klammer." },
    { text: `$-${d2Tex(mu, s)}$`, ok: false, msg: "Das Gesamtvorzeichen stimmt nicht." },
    { text: `$${d2Tex(mu, s, 1, 1)}$`, ok: false, msg: "Bei der Produktregel fehlt der Term, bei dem der Vorfaktor abgeleitet wird." }];
  const s3 = step("Wähle die zweite Ableitung f″.", [choiceBal(rng, optsD2[0], optsD2.slice(1), 3)], `Bei −(x − ${mu}) : σ² · e^(…): Wie lautet die Ableitung des ersten Faktors?`, "f″(x) = 1/σ² · ((x − μ)²/σ² − 1) · e^(…)",
    [wl("Produktregel", "Faktor ableiten mal e^(…) plus Faktor mal (e^(…))′:", `f''(x)=${d2Tex(mu, s)}`)]);
  const swap = rng() < 0.5;
  const s4 = { ...step("Bestimme die Wendestellen (kleinere zuerst).", [text("x₁ = ", nf(mu - s, { mistakes: [mis(mu + s, "Die kleinere Wendestelle zuerst.", "Die Wendestellen liegen symmetrisch um μ.", "Welche Stelle ist kleiner?"), mis(s, "Das ist der Abstand von μ; gesucht ist die Stelle selbst.", "Die Wendestellen liegen bei μ ± σ.", "Rechne μ − σ.")].filter((m) => m.value !== mu - s) }), "; x₂ = ", nf(mu + s, { mistakes: [mis(mu - s, "Die größere Wendestelle als zweites.", "Die Wendestellen liegen symmetrisch um μ.", "Welche Stelle ist größer?"), mis(s, "Das ist der Abstand von μ; gesucht ist die Stelle selbst.", "Die Wendestellen liegen bei μ ± σ.", "Rechne μ + σ.")].filter((m) => m.value !== mu + s) }))],
    `In der Klammer steht (x − ${mu})² : ${s}² − 1: Wann wird sie 0?`, `x₁ = ${mu - s}, x₂ = ${mu + s}`,
    [wl("Wendestellen", "Klammer gleich 0:", aligned([`\\frac{${linP(mu)}^{2}}{${s * s}}-1&=0`, `${linP(mu)}^{2}&=${s * s}`, `x&=${mu}\\pm ${s}`].map((r) => (s === 1 ? r.replace(`\\frac{${linP(mu)}^{2}}{1}`, `${linP(mu)}^{2}`) : r))))]),
    hintRetry: `Aus ${linP(mu)}² : ${s * s} = 1 folgt ${linP(mu)}² = ${s * s}. Ziehe daraus die Wurzel.` };
  const okS: MOpt = { text: `${s}`, ok: true };
  const cand = [2 * s, s * s, s + 1, cl(s / 2, 2), mu + s, mu].filter((v, i, a) => v !== s && a.indexOf(v) === i);
  const s5 = step("Wie groß ist σ der zugehörigen Normalverteilung?", [choiceBal(rng, okS, cand.map((v) => ({ text: `${tN(v)}`, ok: false, msg: v === 2 * s ? "Das ist der Abstand der beiden Wendestellen; σ ist der Abstand von μ." : "σ ist der Abstand zwischen μ und einer Wendestelle." })), 3)], `Welche zwei x-Werte sind die Wendestellen? Welchen Abstand haben sie von μ = ${mu}?`, `σ = ${s}`,
    [wl("σ", "Die Wendestellen liegen bei μ ± σ.", `\\sigma=${mu + s}-${mu}=${s}`)]);
  void swap;
  return { intro: [text("Die Funktion f beschreibt eine normalverteilte Zufallsgröße bis auf einen Vorfaktor.")], steps: [s1, s2, s3, s4, s5], context: `glockenfkt 2 ${mu}/${s}` };
}
function gaStufe3(rng: Rng): Draft {
  const mu = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]), s = pick(rng, [2, 3, 4, 5]);
  const kk = pick(rng, ["k", "c", "a"]);
  const d1In = `-${kk}*${mu === 0 ? "x" : `(${lin(mu)})`}/${s * s}*${eIn(mu, s)}`;
  const wrongs = [
    tm(`-${kk}*${mu === 0 ? "x" : `(${lin(mu)})`}*${eIn(mu, s)}`, "Die innere Ableitung von −(x − μ)² : (2σ²) ist −(x − μ) : σ².", "Der Faktor 1 : σ² fehlt.", "Leite den Exponenten ab."),
    tm(`-${mu === 0 ? "x" : `(${lin(mu)})`}/${s * s}*${eIn(mu, s)}`, `Der konstante Faktor ${kk} bleibt beim Ableiten erhalten.`, `Der Faktor ${kk} steht vor der ganzen Funktion.`, `Multipliziere mit ${kk}.`),
  ].filter((m) => m.term !== d1In);
  const fx = `f(x)=${kk}\\cdot ${eTexQ(mu, s)}\\quad(${kk}>0)`;
  const s1 = step("Bilde die erste Ableitung f′.", [mt(fx), text("f′(x) = ", T(d1In, wrongs, { powers: true, fraction: true, vars: ["x", kk] }))], `Der Faktor ${kk} bleibt stehen: Was ergibt die Kettenregel für e^(−(x − ${mu})² : (2 · ${s}²))?`, pretty(`f′(x) = ${d1In}`),
    [wl("Kettenregel", `Konstanter Faktor ${kk}, äußere Funktion e^u, innere Funktion der Exponent:`, `f'(x)=-\\frac{${kk}\\,(${lin(mu)})}{${s * s}}\\cdot ${eTexQ(mu, s)}`)]);
  const okH: MOpt = { text: `Hochpunkt, weil f″(${mu}) < 0 ist`, ok: true };
  const badH: MOpt[] = [{ text: `Tiefpunkt, weil f″(${mu}) > 0 ist`, ok: false, msg: `Mit ${kk} > 0 ist f″(${mu}) negativ.` }, { text: `Hochpunkt, weil f′(${mu}) < 0 ist`, ok: false, msg: `An der Extremstelle gilt f′(${mu}) = 0; das Vorzeichen von f″ entscheidet.` }, { text: `Wendepunkt, weil f″(${mu}) = 0 ist`, ok: false, msg: `f″(${mu}) ist nicht 0, sondern negativ.` }, { text: `Tiefpunkt, weil f′(${mu}) = 0 ist`, ok: false, msg: "f′ = 0 allein sagt noch nicht, ob Hoch- oder Tiefpunkt vorliegt." }];
  const s2 = step("Bestimme die Extremstelle und begründe die Art.", [text("Extremstelle bei x = ", nf(mu, { mistakes: [mis(mu + s, "Das ist eine Wendestelle.", "Die Extremstelle ist die Nullstelle von f′.", "Setze f′(x) = 0.")] })), choiceBal(rng, okH, badH, 3)], `Bei x = ${mu} ist f′(x) = 0: Was sagt das Vorzeichen von f″ dort über die Art?`, `x = ${mu}, ${okH.text}`,
    [wl("Extremstelle", "f′ ist 0, wenn x − μ = 0 ist.", `f'(x)=0\\;\\Leftrightarrow\\;x=${mu}`), wl("Art", `Mit ${kk} > 0 ist f″(${mu}) negativ.`, `f''(${mu})=-\\frac{${kk}}{${s * s}}<0`)]);
  const s3 = { ...step("Setze f″(x) = 0. Welcher Wert ergibt sich für (x − μ)²?", [text(`(x − ${mu})² = `, nf(s * s, { mistakes: [mis(s, "Das ist die Wurzel daraus: Gesucht ist (x − μ)², noch ohne Wurzel.", "Aus f″(x) = 0 folgt (x − μ)² : σ² = 1.", "Multipliziere mit σ².")] }))],
    `In der Klammer steht (x − ${mu})² : ${s}² − 1: Welchen Wert muss (x − ${mu})² haben?`, `${s * s}`,
    [wl("Klammer gleich 0", "Der Faktor e^(…) und der Vorfaktor sind nie 0:", aligned([`\\frac{(x-${mu})^{2}}{${s * s}}-1&=0`, `(x-${mu})^{2}&=${s * s}`]))]),
    hintRetry: `In der Klammer steht (x − ${mu})² : σ² − 1 = 0. Bringe die 1 auf die andere Seite.` };
  const s4 = { ...step("Bestimme die Wendestellen.", [text(`Wendestellen bei x = ${mu} ± `, nf(s, { mistakes: [mis(s * s, "Das ist (x − μ)²; ziehe noch die Wurzel.", "Aus (x − μ)² = σ² folgt x − μ = ± σ.", "Ziehe die Wurzel.")] }))],
    `Ziehe aus (x − ${mu})² = σ² die Wurzel: Welche zwei Stellen liegen symmetrisch um ${mu}?`, `x = ${mu} ± ${s}`,
    [wl("Wurzel ziehen", "Beide Lösungen berücksichtigen:", aligned([`x-${mu}&=\\pm ${s}`, `x&=${mu}\\pm ${s}`, `x_{1}&=${mu - s},\\quad x_{2}=${mu + s}`]))]),
    hintRetry: `Aus (x − ${mu})² = ${s * s} ziehst du die Wurzel. Eine Stelle liegt links von ${mu}, eine rechts.` };
  return { intro: [text(`Die Funktion f mit f(x) = ${kk} · e^(−(x − ${mu})² : ${2 * s * s}) und ${kk} > 0 gehört zur Dichte einer Normalverteilung (bis auf den Faktor ${kk}).`)], steps: [s1, s2, s3, s4], context: `glockenfkt 3 ${mu}/${s}` };
}
export const glockenfunktionBlock: BlockDef = blk("normv-glockenfunktion-analysis", (level, rng) => (level === 1 ? gaStufe1(rng) : level === 2 ? gaStufe2(rng) : gaStufe3(rng)));
void [rat, choiceOpts, pctX, eTex, eIn];
