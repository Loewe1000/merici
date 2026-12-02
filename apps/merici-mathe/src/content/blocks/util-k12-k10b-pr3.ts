// Jahrgang 12/13 · Kapitel 10 (Datei b): prognrel-wurzeltrichter, prognrel-simulation (10.3).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (progRel), util-k12-k10a.ts, util-k12-k10b.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, nf, pick, retry, shuffle, text, wl, type MOpt } from "./util-k12-k8";
import { binomRange, roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { Z_TABLE, laplaceOk, progRel } from "./util-k12-k10";
import { aligned, choiceBal, edgeOk } from "./util-k12-k10a";
import { BETA_OF_Z, bandStr, rows, betaStr, ctxNoN, frac, mixMulti, outward, sitFor, tn, tt, zStr, fd, fx, type Draft } from "./util-k12-k10b";

type Coord = Extract<Content, { t: "coord" }>;
const mis = (value: number, message: string, why?: string, next?: string): Mistake => ({ value, message, ...(why ? { why } : {}), ...(next ? { next } : {}) });
const br = (lo: string, hi: string): string => `\\bigl[${lo}{;}\\,${hi}\\bigr]`;
const numS = (v: number): string => String(roundDec(v, 9));

// ===========================================================================
// prognrel-wurzeltrichter

/** Randkurven p ± z · √(p(1 − p) : n) ab n = nStart; Fenster so, dass beide Kurven vollständig im Bild bleiben */
function trichter(p: number, z: number, o: { nMax?: number; vl?: number[]; hl?: number[] } = {}): Coord {
  const nMax = o.nMax ?? 500;
  const rOf = (n: number): number => z * Math.sqrt((p * (1 - p)) / n);
  const nStart = [10, 20, 25, 50].find((n) => p - rOf(n) >= 0.01 && p + rOf(n) <= 0.99) ?? 50;
  const r0 = rOf(nStart);
  const lo0 = Math.max(0, p - 1.1 * r0), hi0 = Math.min(1, p + 1.1 * r0);
  const yStep = (hi0 - lo0) / 0.05 > 14 ? 0.1 : 0.05;
  const yMin = roundDec(Math.floor(lo0 / yStep + 1e-9) * yStep, 6), yMax = roundDec(Math.ceil(hi0 / yStep - 1e-9) * yStep, 6);
  const q = `sqrt(${numS(p * (1 - p))}/x)`;
  return {
    t: "coord", xMin: 0, xMax: nMax, yMin, yMax, xStep: 50, yStep, xLabelEvery: 250, yLabelEvery: 0.1, xLabel: "n", yLabel: "h",
    graphs: [{ fn: `${numS(p)}+${numS(z)}*${q}`, domain: [nStart, nMax] }, { fn: `${numS(p)}-${numS(z)}*${q}`, domain: [nStart, nMax] }],
    hlines: [{ y: p, color: "muted" }, ...(o.hl ?? []).map((y) => ({ y: roundDec(y, 6), color: "coral" as const }))],
    ...(o.vl?.length ? { vlines: o.vl.map((x) => ({ x, color: "coral" as const })) } : {}),
  };
}
const TP = [10, 20, 25, 30, 40, 50];
function trCtx(rng: Rng, pct: number): { lead: string; id: string } {
  const c = retry(() => ctxNoN(rng, pct));
  return { lead: c.lead, id: c.id };
}
function twS1(rng: Rng): Draft {
  const { pct, z, n1, n2 } = retry(() => {
    const pct0 = pick(rng, TP), z0 = pick(rng, [1, 2]), n10 = pick(rng, [100, 150, 200]), n20 = pick(rng, [300, 400, 450]);
    const p = pct0 / 100;
    const r1 = z0 * Math.sqrt((p * (1 - p)) / n10), r2 = z0 * Math.sqrt((p * (1 - p)) / n20);
    return r2 >= 0.035 && r1 <= 0.12 && ctxNoN(rng, pct0) ? { pct: pct0, z: z0, n1: n10, n2: n20 } : null;
  });
  const p = pct / 100, c = trCtx(rng, pct);
  const mk = (n: number): { lo: number; hi: number; r: number } => { const r = z * Math.sqrt((p * (1 - p)) / n); return { lo: p - r, hi: p + r, r }; };
  const fields = (n: number): Content => { const I = mk(n); return text("von ", nf(I.lo, { decimal: true, tolerance: 0.015, mistakes: [mis(p, "Das ist die Mittellinie. Lies die untere Randkurve ab.", "Das Intervall liegt zwischen den beiden Randkurven.", "Gehe vom Wert n senkrecht nach oben bis zur Kurve.")] }), " bis ", nf(I.hi, { decimal: true, tolerance: 0.015, mistakes: [mis(p, "Das ist die Mittellinie. Lies die obere Randkurve ab.", "Das Intervall liegt zwischen den beiden Randkurven.", "Gehe vom Wert n senkrecht nach oben bis zur Kurve.")] })); };
  const coord = trichter(p, z, { vl: [n1, n2] });
  const wlr = (n: number): ReturnType<typeof wl> => { const I = mk(n); return wl(`n = ${n}`, "Randkurven bei der senkrechten Linie, Mittellinie bei p:", rows([br("p-r", "p+r"), `=${br(`${tn(roundDec(p, 3))}-${fx(I.r, 3)}`, `${tn(roundDec(p, 3))}+${fx(I.r, 3)}`)}`, `\\approx ${br(fx(I.lo, 3), fx(I.hi, 3))}`])); };
  const s1 = step(`Lies das Prognoseintervall für h bei n = ${n1} ab.`, [fields(n1)], "Gehe von n = " + n1 + " senkrecht nach oben und lies beide Kurven ab.", `von ${fd(mk(n1).lo, 3)} bis ${fd(mk(n1).hi, 3)}`, [wlr(n1)]);
  const s2 = step(`Lies das Prognoseintervall für h bei n = ${n2} ab.`, [fields(n2)], "Gehe von n = " + n2 + " senkrecht nach oben.", `von ${fd(mk(n2).lo, 3)} bis ${fd(mk(n2).hi, 3)}`, [wlr(n2)]);
  return { intro: [text(`${c.lead} Das Bild zeigt für p = ${tt(p)} und die Sicherheit ${betaStr(BETA_OF_Z[z])} (z = ${zStr(z)}) die Randkurven des Prognoseintervalls für h in Abhängigkeit von n. Die graue Linie liegt bei p, die roten Linien stehen bei n = ${n1} und n = ${n2}.`), coord], steps: [s1, s2], context: `trichter 1 ${c.id} ${pct}/${z}/${n1}` };
}
const TERMS = {
  up: "$p+z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}$",
  lo: "$p-z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}$",
  d: ["$p+z\\cdot\\frac{p\\,(1-p)}{n}$", "$p+z\\cdot\\sqrt{n\\,p\\,(1-p)}$", "$p-z\\cdot\\frac{\\sqrt{p\\,(1-p)}}{n}$", "$p+\\frac{z\\cdot p\\,(1-p)}{\\sqrt{n}}$"],
};
function twS2(rng: Rng): Draft {
  const { pct, z, rt, nEx } = retry(() => {
    const pct0 = pick(rng, TP), z0 = pick(rng, [1, 1.64, 2]), rr = pick(rng, [0.03, 0.04, 0.05, 0.06]);
    const p = pct0 / 100;
    const nn = (z0 * z0 * p * (1 - p)) / (rr * rr);
    return nn >= 90 && nn <= 420 && ctxNoN(rng, pct0) ? { pct: pct0, z: z0, rt: rr, nEx: nn } : null;
  });
  const p = pct / 100, c = trCtx(rng, pct);
  const coord = trichter(p, z, { hl: [p + rt, p - rt] });
  const dist = shuffle(rng, TERMS.d).slice(0, 2);
  const right = shuffle(rng, [TERMS.up, TERMS.lo, ...dist]);
  const ans = [right.indexOf(TERMS.up), right.indexOf(TERMS.lo)];
  const mm = [
    { left: 0, right: ans[1], message: "Die obere Randkurve liegt über der Mittellinie: Dort steht p plus etwas." },
    { left: 1, right: ans[0], message: "Die untere Randkurve liegt unter der Mittellinie: Dort steht p minus etwas." },
    ...right.map((_, j) => j).filter((j) => !ans.includes(j)).flatMap((j) => [{ left: 0, right: j, message: "Der Radius enthält die Wurzel aus p(1 − p) : n; prüfe, wo n steht." }, { left: 1, right: j, message: "Der Radius enthält die Wurzel aus p(1 − p) : n; prüfe, wo n steht." }]),
  ];
  const s1 = step("Ordne den Randkurven ihre Terme zu.", [{ t: "match", left: ["obere Randkurve", "untere Randkurve"], right, answer: ans, mistakes: mm }], `Die Mittellinie liegt bei p = ${tt(p)}. Welche Randkurve liegt darüber?`, "oben: p + z · Wurzel aus p(1 − p) : n; unten: p − z · Wurzel aus p(1 − p) : n", [wl("Randkurven", "Prognoseintervall für h:", `p\\pm z\\cdot\\sqrt{${frac("p\\,(1-p)", "n")}}`)]);
  const tol = Math.max(25, Math.round(0.1 * nEx));
  const s2 = step(`Die gestrichelten roten Linien liegen im Abstand ${tt(rt)} von p. Ab welchem n ist der Radius des Intervalls höchstens ${tt(rt)}? Lies es am Bild ab.`, [text("n ≥ ", nf(nEx, { tolerance: tol, decimal: true, unit: "Versuche" }))],
    `Wo liegen die Randkurven genau ${tt(rt)} von p entfernt?`, `etwa ${Math.round(nEx)} Versuche`, [wl("Abstand", `Der Radius sinkt mit wachsendem n; er erreicht ${tt(rt)} bei:`, `n=\\left(${frac(`${tn(z)}\\cdot\\sqrt{${tn(roundDec(p * (1 - p), 4))}}`, tn(rt))}\\right)^{2}\\approx ${fx(nEx, 0)}`)]);
  return { intro: [text(`${c.lead} Das Bild zeigt für p = ${tt(p)} und die Sicherheit ${betaStr(BETA_OF_Z[z])} (z = ${zStr(z)}) die Randkurven des Prognoseintervalls für h in Abhängigkeit von n. Die graue Linie liegt bei p.`), coord], steps: [s1, s2], context: `trichter 2 ${c.id} ${pct}/${z}/${rt}` };
}
function twS3(rng: Rng): Draft {
  const { pct, z, n1, n2 } = retry(() => {
    const pct0 = pick(rng, [20, 25, 30, 40]), z0 = pick(rng, [1, 1.64, 1.96, 2]);
    const [a, b] = pick(rng, [[50, 450], [50, 450], [100, 400], [50, 200], [50, 450]] as [number, number][]);
    const p = pct0 / 100, r2 = z0 * Math.sqrt((p * (1 - p)) / b);
    return r2 >= 0.035 && ctxNoN(rng, pct0) ? { pct: pct0, z: z0, n1: a, n2: b } : null;
  });
  const p = pct / 100, c = trCtx(rng, pct);
  const mk = (n: number): { lo: number; hi: number } => { const r = z * Math.sqrt((p * (1 - p)) / n); return { lo: p - r, hi: p + r }; };
  const k = n2 / n1;
  const coord = trichter(p, z, { vl: [n1, n2] });
  const I1 = mk(n1);
  const s1 = step(`Lies das Prognoseintervall für h bei n = ${n1} ab.`, [text("von ", nf(I1.lo, { decimal: true, tolerance: 0.015, mistakes: [mis(p, "Das ist die Mittellinie. Lies die untere Randkurve ab.", "Das Intervall liegt zwischen den Randkurven.", "Gehe senkrecht bis zur Kurve.")] }), " bis ", nf(I1.hi, { decimal: true, tolerance: 0.015, mistakes: [mis(p, "Das ist die Mittellinie. Lies die obere Randkurve ab.", "Das Intervall liegt zwischen den Randkurven.", "Gehe senkrecht bis zur Kurve.")] }))],
    `Gehe von n = ${n1} senkrecht nach oben.`, `von ${fd(I1.lo, 3)} bis ${fd(I1.hi, 3)}`, [wl("Ablesen", "Randkurven bei der ersten senkrechten Linie:", br(fx(I1.lo, 3), fx(I1.hi, 3)))]);
  const [za, zb] = [z, pick(rng, [1, 1.64, 1.96, 2, 2.58, 3].filter((v) => Math.abs(v - z) > 0.1))];
  const wider = zb > za;
  const optsZ: MOpt[] = [
    { text: "Die Randkurven liegen weiter von der Mittellinie entfernt.", ok: wider, msg: "Ein kleineres z verkleinert den Radius; die Kurven rücken zusammen." },
    { text: "Die Randkurven rücken näher an die Mittellinie heran.", ok: !wider, msg: "Ein größeres z vergrößert den Radius; die Kurven rücken auseinander." },
    { text: "Die Randkurven behalten genau ihren bisherigen Verlauf bei.", ok: false, msg: "z ist ein Faktor des Radius; er ändert die Kurven." },
    { text: "Die Mittellinie bei p wandert ein Stück nach oben.", ok: false, msg: "Die Mittellinie liegt bei p; p bleibt gleich." },
  ];
  const okZ = optsZ.find((o) => o.ok)!;
  const s2 = step(`Die Sicherheit wird so geändert, dass z von ${zStr(za)} auf ${zStr(zb)} ${wider ? "steigt" : "sinkt"}. Wie ändern sich die Randkurven?`, [choiceBal(rng, okZ, optsZ.filter((o) => !o.ok), 3)], `z ${wider ? "steigt" : "sinkt"} von ${zStr(za)} auf ${zStr(zb)}. Was macht das mit dem Radius?`, okZ.text, [wl("Wirkung von z", "Der Radius ist proportional zu z:", `r=z\\cdot\\sqrt{${frac("p\\,(1-p)", "n")}}`)]);
  const fr = (v: number): string => (v >= 1 ? tn(v) : frac(1, tn(roundDec(1 / v, 4))));
  const sk = Math.sqrt(k);
  const mkO = (v: number, ok: boolean, msg?: string): MOpt => ({ text: `$${fr(v)}$`, ok, ...(msg ? { msg } : {}) });
  const cands = [mkO(1 / sk, true), mkO(1 / k, false, "Die Länge sinkt nur mit 1 : √n, nicht mit 1 : n."), mkO(sk, false, "Bei größerem n wird das Intervall schmaler, nicht breiter."), mkO(k, false, "Bei größerem n wird das Intervall schmaler."), mkO(1 / (k + 1), false, "Der Faktor kommt aus der Wurzel des Verhältnisses der Umfänge.")];
  const s3 = step(`Mit welchem Faktor ist das Intervall bei n = ${n2} kürzer als bei n = ${n1}?`, [choiceBal(rng, cands[0], cands.slice(1), 3)], "Länge ~ 1 : √n.", `1/${sk}`, [wl("Verhältnis", `Das Verhältnis der Umfänge ist ${k}; die Länge sinkt um die Wurzel daraus:`, `${frac("\\sqrt{n_{1}}", "\\sqrt{n_{2}}")}=${frac(1, sk)}`)]);
  void I1;
  return { intro: [text(`${c.lead} Das Bild zeigt für p = ${tt(p)} und die Sicherheit ${betaStr(BETA_OF_Z[z])} (z = ${zStr(z)}) die Randkurven des Prognoseintervalls für h in Abhängigkeit von n. Die graue Linie liegt bei p, die roten Linien stehen bei n = ${n1} und n = ${n2}.`), coord], steps: [s1, s2, s3], context: `trichter 3 ${c.id} ${pct}/${z}/${n1}/${k}` };
}
export const wurzeltrichterBlock: BlockDef = blk("prognrel-wurzeltrichter", (level, rng) => (level === 1 ? twS1(rng) : level === 2 ? twS2(rng) : twS3(rng)));

// ===========================================================================
// prognrel-simulation

/** ganzzahlige Trefferzahlen im Prognoseintervall: untere Grenze auf-, obere abrunden; null, wenn eine Rohgrenze nahe an einer ganzen Zahl liegt */
function intRange(n: number, lo: number, hi: number): { kLo: number; kHi: number } | null {
  const a = n * lo, b = n * hi;
  if (Math.abs(a - Math.round(a)) < 0.05 || Math.abs(b - Math.round(b)) < 0.05) return null;
  if (Math.ceil(n * roundDec(lo, 3)) !== Math.ceil(a) || Math.floor(n * roundDec(hi, 3)) !== Math.floor(b)) return null;
  return { kLo: Math.ceil(a), kHi: Math.floor(b) };
}
const SIMW = [100, 150, 200, 250];
function simBand(P: number, W: number): { lo: number; hi: number } {
  const d = 4.5 * Math.sqrt((P * (1 - P)) / W);
  const b = outward(Math.max(0, P - d), Math.min(1, P + d), 2);
  return { lo: b.lo, hi: Math.min(1, b.hi) };
}
const simOrder = (n: number, p: number, W: number): string => `Erzeuge ${W} Zufallswerte X einer Binomialverteilung mit n = ${n} und p = ${tt(p)} und bilde jeweils h = X : n.`;
const SIMPAIRS: [number, number][] = [[100, 0.25], [100, 0.3], [150, 0.2], [200, 0.25], [200, 0.3], [250, 0.4], [150, 0.4], [100, 0.4], [200, 0.2], [250, 0.3], [150, 0.3], [100, 0.5], [200, 0.4], [250, 0.2]];
function smS1(rng: Rng): Draft {
  const { n, p, z, pi, ir, W, P } = retry(() => {
    const [n0, p0] = pick(rng, SIMPAIRS), z0 = pick(rng, [1, 2, 3]), W0 = pick(rng, SIMW);
    const pi0 = progRel(p0, n0, z0);
    const ir0 = intRange(n0, pi0.lo, pi0.hi);
    if (!ir0 || !laplaceOk(n0, p0) || !edgeOk(pi0.lo, 3, 0.1) || !edgeOk(pi0.hi, 3, 0.1) || pi0.lo < 0.004) return null;
    return { n: n0, p: p0, z: z0, pi: pi0, ir: ir0, W: W0, P: binomRange(n0, p0, ir0.kLo, ir0.kHi) };
  });
  const bd = simBand(P, W);
  const s = sitFor(rng, n, p, false);
  const s1 = {
    ...step(`Bestimme das Prognoseintervall für h zur Sicherheit ${betaStr(BETA_OF_Z[z])} (z = ${zStr(z)}). Runde auf drei Dezimalen.`, [text("von ", nf(pi.lo, { round: 3, mistakes: [mis(roundDec(n * pi.lo, 0), "Gib die relative Häufigkeit an, nicht die Trefferzahl.", "Das Intervall gilt für h = X : n.", "Teile durch n.")] }), " bis ", nf(pi.hi, { round: 3, mistakes: [mis(roundDec(n * pi.hi, 0), "Gib die relative Häufigkeit an, nicht die Trefferzahl.", "Das Intervall gilt für h = X : n.", "Teile durch n.")] }))],
      "p ± z · Wurzel aus p(1 − p) : n.", `von ${fd(pi.lo, 3)} bis ${fd(pi.hi, 3)}`, [wl("Prognoseintervall", "p ± z · Wurzel aus p(1 − p) : n; mit dem ungerundeten Radius des Geräts:", aligned([`r=${tn(z)}\\cdot\\sqrt{${frac(`${tn(p)}\\cdot ${tn(roundDec(1 - p, 4))}`, n)}}\\approx ${fx(pi.r, 4)}`, `${br("p-r", "p+r")}\\approx ${br(fx(pi.lo, 3), fx(pi.hi, 3))}`]))]),
    hintRetry: `p · (1 − p) = ${tt(p)} · ${tt(roundDec(1 - p, 2))} = ${tt(roundDec(p * (1 - p), 4))}. Teile das durch ${n}.`,
  };
  const s2 = step(`${simOrder(n, p, W)} Wie groß ist der Anteil deiner ${W} Werte h, die im Intervall aus dem ersten Schritt liegen? Gib ihn als Dezimalzahl an.`, [text("Anteil = ", nf(P, { decimal: true, accept: bandStr(bd.lo, bd.hi), mistakes: [mis(roundDec(P * 100, 0), "Gib den Anteil als Dezimalzahl zwischen 0 und 1 an.", "Ein Anteil in Prozent wäre eine Zahl über 1.", "Teile durch 100.")] }))],
    `Wie viele deiner ${W} Werte h liegen im Intervall aus Schritt 1?`, `etwa ${tt(roundDec(P, 2))}`, [wl("Erwartung", `Die exakte Wahrscheinlichkeit für Trefferzahlen von ${ir.kLo} bis ${ir.kHi} liegt nahe bei β; deine Simulation schwankt darum:`, `P(${ir.kLo}\\le X\\le ${ir.kHi})\\approx ${fx(P, 2)}`)]);
  return { intro: [text(s ? s.lead : `Eine Zufallsgröße X ist binomialverteilt mit n = ${n} und p = ${tt(p)}.`)], steps: [s1, s2], context: `simulation-prognose 1 ${n}/${p}/${z}/${W}` };
}
const SIM_CONCEPTS: { q: string; ok: string; bad: [string, string][]; hint: (n: number) => string }[] = [
  { q: "Warum liegt der Anteil deiner Simulation nicht genau bei β?", ok: "Zufall, ganzzahlige Grenzen und die Normalverteilungsnäherung wirken zusammen.", bad: [["Das Gerät rechnet falsch.", "Das Gerät rechnet richtig; der Zufall ist die Ursache."], ["Das Prognoseintervall wurde falsch berechnet und muss neu bestimmt werden.", "Das Intervall wurde richtig berechnet; die Simulation schwankt."], ["β ist nur für sehr große Stichproben mit n über 1000 definiert.", "β gilt für jedes n, wenn σ > 3 ist."], ["Die Binomialverteilung wird in der Simulation nicht richtig erzeugt.", "Die Werte folgen der Binomialverteilung; der Anteil schwankt trotzdem."], ["Der Anteil muss bei jeder Simulation genau β sein, und jede Abweichung zeigt einen Rechenfehler an.", "Auch ein richtig berechnetes Intervall liefert in der Simulation schwankende Anteile."]], hint: () => "Vergleiche deinen Anteil aus Schritt 3 mit der Sicherheit β. Warum sind die beiden Zahlen nicht gleich?" },
  { q: "Warum sind die Trefferzahlen im Intervall ganze Zahlen?", ok: "X zählt Treffer; h = X : n kann nur Werte wie 0, 1 : n, 2 : n annehmen.", bad: [["Weil das Gerät nur ganze Zahlen erzeugen kann.", "Das Gerät erzeugt auch Dezimalzahlen; die Treffer werden aber gezählt."], ["Weil p eine ganze Zahl sein muss.", "p liegt zwischen 0 und 1."], ["Weil n immer eine gerade Zahl ist, die man halbieren kann.", "Ob n gerade ist, spielt keine Rolle."], ["Weil man so rechnen darf, ohne zu runden, was bei Anteilen nie nötig ist.", "Die Rundung ist nötig, weil das Intervall reelle Grenzen hat."]], hint: (n) => `X zählt Treffer bei ${n} Versuchen. Welche Werte kann h = X : n dann annehmen?` },
  { q: "Was verändert sich nicht, wenn du die Simulation wiederholst?", ok: "Die Wahrscheinlichkeit der Trefferzahlen und damit der exakte Anteil im Intervall.", bad: [["Dein Ergebnis für den Anteil.", "Dein Ergebnis schwankt von Durchgang zu Durchgang."], ["Die erzeugten Zufallswerte aller Durchgänge.", "Bei jedem Durchgang entstehen andere Werte."], ["Die kleinste erzeugte Trefferzahl in der Liste.", "Auch das Minimum schwankt."], ["Der Anteil der Werte, der im Intervall liegt, in jedem Durchgang.", "Auch dieser Anteil schwankt von Durchgang zu Durchgang."], ["Die Reihenfolge, in der die Treffer innerhalb jeder einzelnen Stichprobe auftreten.", "Auch die Reihenfolge der Treffer ist bei jedem Durchgang eine andere."]], hint: () => "Was gehört zur Binomialverteilung selbst und ändert sich nicht von Durchgang zu Durchgang?" },
];
function smS2(rng: Rng): Draft {
  const { n, p, z, pi, ir, W, P } = retry(() => {
    const n0 = pick(rng, [40, 50, 60, 80]), p0 = pick(rng, [0.25, 0.3, 0.4, 0.5]), z0 = pick(rng, [1, 1.64, 1.96, 2]), W0 = pick(rng, [150, 200, 250]);
    const pi0 = progRel(p0, n0, z0);
    const ir0 = intRange(n0, pi0.lo, pi0.hi);
    if (!ir0 || !laplaceOk(n0, p0) || !edgeOk(pi0.lo, 3, 0.1) || !edgeOk(pi0.hi, 3, 0.1) || ir0.kLo >= ir0.kHi) return null;
    return { n: n0, p: p0, z: z0, pi: pi0, ir: ir0, W: W0, P: binomRange(n0, p0, ir0.kLo, ir0.kHi) };
  });
  const bd = simBand(P, W);
  const s = sitFor(rng, n, p, false);
  const rawLo = n * pi.lo, rawHi = n * pi.hi;
  const s1 = {
    ...step(`Bestimme das Prognoseintervall für h zur Sicherheit ${betaStr(BETA_OF_Z[z])} (z = ${zStr(z)}). Runde auf drei Dezimalen.`, [text("von ", nf(pi.lo, { round: 3 }), " bis ", nf(pi.hi, { round: 3 }))],
      `z = ${zStr(z)} ist gegeben. Wie groß ist der Radius um p?`, `von ${fd(pi.lo, 3)} bis ${fd(pi.hi, 3)}`, [wl("Prognoseintervall", "p ± z · Wurzel aus p(1 − p) : n:", aligned([`r=${tn(z)}\\cdot\\sqrt{${frac(`${tn(p)}\\cdot ${tn(roundDec(1 - p, 4))}`, n)}}\\approx ${fx(pi.r, 4)}`, `${br("p-r", "p+r")}\\approx ${br(fx(pi.lo, 3), fx(pi.hi, 3))}`]))]),
    hintRetry: `p · (1 − p) = ${tt(p)} · ${tt(roundDec(1 - p, 2))} = ${tt(roundDec(p * (1 - p), 4))}. Teile das durch ${n}.`,
  };
  const s2 = {
    ...step("Rechne das Intervall in Trefferzahlen um: untere Grenze aufrunden, obere abrunden, damit nur Trefferzahlen im Intervall bleiben.", [text("von ", nf(ir.kLo, { mistakes: [mis(ir.kLo - 1, "Nur ganze Trefferzahlen im Intervall zählen: untere Grenze aufrunden.", "Die untere Grenze wurde abgerundet; dann läge eine Trefferzahl unter dem Intervall dabei.", "Runde die untere Grenze auf."), mis(roundDec(rawLo, 0) === ir.kLo ? ir.kLo - 1 : roundDec(rawLo, 0), "Nur ganze Trefferzahlen im Intervall zählen: untere Grenze aufrunden.", "Runden auf die nächste Zahl kann eine Trefferzahl außerhalb des Intervalls erlauben.", "Runde die untere Grenze auf.")].filter((x, i, a) => x.value !== ir.kLo && a.findIndex((y) => y.value === x.value) === i) }), " bis ", nf(ir.kHi, { mistakes: [mis(ir.kHi + 1, "Nur ganze Trefferzahlen im Intervall zählen: obere Grenze abrunden.", "Die obere Grenze wurde aufgerundet; dann läge eine Trefferzahl über dem Intervall dabei.", "Runde die obere Grenze ab."), mis(roundDec(rawHi, 0) === ir.kHi ? ir.kHi + 1 : roundDec(rawHi, 0), "Nur ganze Trefferzahlen im Intervall zählen: obere Grenze abrunden.", "Runden auf die nächste Zahl kann eine Trefferzahl außerhalb des Intervalls erlauben.", "Runde die obere Grenze ab.")].filter((x, i, a) => x.value !== ir.kHi && a.findIndex((y) => y.value === x.value) === i) }), " Treffer")],
      `Rechne die Grenzen aus Schritt 1 mal n = ${n}. Wie rundest du die untere Grenze?`, `von ${ir.kLo} bis ${ir.kHi}`, [wl("Trefferzahlen", `Grenzen mal n = ${n}:`, aligned([`${n}\\cdot ${fx(pi.lo, 4)}\\approx ${fx(rawLo, 2)}\\;\\Rightarrow\\;${ir.kLo}`, `${n}\\cdot ${fx(pi.hi, 4)}\\approx ${fx(rawHi, 2)}\\;\\Rightarrow\\;${ir.kHi}`]))]),
    hintRetry: `${n} · ${tt(roundDec(pi.lo, 4))} = ${fd(rawLo, 2)} Treffer. Wie rundest du diesen Wert für die untere Grenze?`,
  };
  const s3 = step(`${simOrder(n, p, W)} Wie groß ist der Anteil deiner ${W} Werte, die zu Trefferzahlen von ${ir.kLo} bis ${ir.kHi} gehören? Gib ihn als Dezimalzahl an.`, [text("Anteil = ", nf(P, { decimal: true, accept: bandStr(bd.lo, bd.hi), mistakes: [mis(roundDec(P * 100, 0), "Gib den Anteil als Dezimalzahl zwischen 0 und 1 an.", "Ein Anteil in Prozent wäre eine Zahl über 1.", "Teile durch 100.")] }))],
    `Wie viele deiner ${W} Werte liegen im Bereich aus Schritt 2?`, `etwa ${tt(roundDec(P, 2))}`, [wl("Erwartung", "Die exakte Wahrscheinlichkeit liegt nahe bei der Sicherheit, weicht aber wegen der ganzzahligen Grenzen etwas ab:", `P(${ir.kLo}\\le X\\le ${ir.kHi})\\approx ${fx(P, 2)}`)]);
  const q = pick(rng, SIM_CONCEPTS);
  const s4 = step(q.q, [choiceBal(rng, { text: q.ok, ok: true }, q.bad.map(([t, m]) => ({ text: t, ok: false, msg: m })), 3)], q.hint(n), q.ok, [wl("Antwort", q.ok)]);
  return { intro: [text(s ? s.lead : `Eine Zufallsgröße X ist binomialverteilt mit n = ${n} und p = ${tt(p)}.`)], steps: [s1, s2, s3, s4], context: `simulation-prognose 2 ${n}/${p}/${z}/${W}` };
}
const SIM3_TRUE = [
  "Der Zufall: Bei jedem Durchgang entstehen andere Werte.",
  "Die Normalverteilung ist nur eine Näherung der Binomialverteilung.",
  "Die Grenzen müssen auf ganze Trefferzahlen gerundet werden.",
  "Mit endlich vielen Wiederholungen schwankt der Anteil um seinen Erwartungswert.",
];
const SIM3_FALSE: { t: string; msg: string }[] = [
  { t: "Das Gerät rechnet bei Zufallszahlen ungenau.", msg: "Das Gerät erzeugt die Werte richtig; die Abweichung gehört zum Zufall." },
  { t: "Das Prognoseintervall ist falsch berechnet.", msg: "Das Intervall ist richtig; die Simulation schwankt." },
  { t: "β gilt nur für n über 1000.", msg: "β gilt für jedes n mit σ > 3." },
  { t: "Der Anteil muss immer genau β sein, sonst ist p falsch.", msg: "Selbst bei richtigem p schwankt der Anteil." },
  { t: "Das Intervall wurde mit dem falschen z berechnet.", msg: "Das z gehört zur Sicherheit und wurde richtig verwendet." },
];
function smS3(rng: Rng): Draft {
  const nT = pick(rng, [1, 2, 3]);
  const mx = mixMulti(rng, SIM3_TRUE.map((t) => ({ text: t, ok: true })), SIM3_FALSE.map((x) => ({ text: x.t, ok: false, msg: x.msg })), nT, 4 - nT);
  const s1 = step("Der Anteil der simulierten Werte h im 95,4 %-Prognoseintervall liegt nicht genau bei 0,954. Die Schwankung des simulierten Anteils um den exakten Wert beschreibt man durch ein Toleranzband. Welche Gründe passen? Mehrere Antworten sind möglich.", [mx.content], "Das Intervall gilt zu 95,4 %. Was schwankt bei jeder Wiederholung, was bleibt gleich?", mx.rights.join(" | "), [wl("Gründe", "Der Anteil schwankt, und die exakte Wahrscheinlichkeit weicht leicht von β ab:", `P(h\\in I)\\ne\\beta\\;\\text{(nur näherungsweise gleich)}`)]);
  const k = pick(rng, [4, 9, 16, 25, 100]), sk = Math.sqrt(k);
  const fr = (v: number): string => (v >= 1 ? tn(v) : frac(1, tn(roundDec(1 / v, 4))));
  const mkO = (v: number, ok: boolean, msg?: string): MOpt => ({ text: `$${fr(v)}$`, ok, ...(msg ? { msg } : {}) });
  const cands = [mkO(1 / sk, true), mkO(1 / k, false, "Die Schwankung sinkt nur mit 1 : √W, nicht mit 1 : W."), mkO(sk, false, "Mehr Wiederholungen verkleinern die Schwankung."), mkO(k, false, "Mehr Wiederholungen verkleinern die Schwankung."), mkO(1 / (k + 1), false, "Der Faktor ist der Kehrwert der Wurzel aus dem Faktor für W.")];
  const s2 = step(`Die Zahl W der Wiederholungen wird mit ${k} multipliziert. Mit welchem Faktor wird die Breite des Toleranzbands um den exakten Wert multipliziert?`, [choiceBal(rng, cands[0], cands.slice(1), 3)], "Die Breite des Bands ist proportional zu 1 : √W.", `1/${sk}`, [wl("Wurzelgesetz", "Wie beim Prognoseintervall wirkt die Wurzel aus W:", `${frac("\\sqrt{W}", `\\sqrt{${k}\\cdot W}`)}=${frac(1, sk)}`)]);
  const k2 = pick(rng, [2, 3, 5, 10].filter((v) => v !== k));
  const f2 = 1 / Math.sqrt(k2);
  const s3 = {
    ...step(`Wie verändert sich die Breite des Toleranzbands, wenn W mit ${k2} multipliziert wird? Gib den Faktor als Dezimalzahl an und runde auf zwei Dezimalen.`, [text("Faktor = ", nf(f2, { round: 2, mistakes: [mis(roundDec(1 / k2, 2), "Beachte die Wurzel: Die Breite sinkt nur mit 1 : √W.", "Die Breite ist proportional zu 1 : √W, nicht zu 1 : W.", "Ziehe die Wurzel aus dem Faktor.")].filter((x) => roundDec(x.value, 2) !== roundDec(f2, 2)) }))],
      "Faktor = 1 : √k.", fd(f2, 2), [wl("Faktor", `Bei ${k2}-facher Wiederholungszahl:`, `${frac(1, `\\sqrt{${k2}}`)}\\approx ${fx(f2, 2)}`)]),
    hintRetry: `Die Wurzel aus ${k2} ist ${fd(Math.sqrt(k2), 2)}. Was ergibt 1 geteilt durch diese Zahl?`,
  };
  void Z_TABLE;
  return { intro: [text("Ein Prognoseintervall für relative Häufigkeiten wird mit einer Simulation überprüft: Man erzeugt viele Stichproben und zählt, wie oft h im Intervall liegt.")], steps: [s1, s2, s3], context: `simulation-prognose 3 ${k}/${k2}` };
}
export const simulationPrognoseBlock: BlockDef = blk("prognrel-simulation", (level, rng) => (level === 1 ? smS1(rng) : level === 2 ? smS2(rng) : smS3(rng)));
void choiceFixed; void tt;
