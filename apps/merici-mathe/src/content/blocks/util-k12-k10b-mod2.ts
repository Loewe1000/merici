// Jahrgang 12/13 · Kapitel 10 (Datei b): normmod-sachkontext-pruefen, normmod-simulation (10.2).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts, util-k12-k10a.ts, util-k12-k10b.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, choiceOpts, nf, pick, randInt, retry, shuffle, text, wl, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { normCdf, normSf } from "./util-k12-k10";
import { choiceBal, edgeOk } from "./util-k12-k10a";
import { bellCoord as bellPic, type BellSpec } from "@schule/luecken/src/content/bell";
import { keyless } from "@schule/luecken/src/content/helpers";
import { bandStr, chain, farKs, frac, fx, fd, mixMulti, nearestK, ORD_M, outward, sumPmf, sumRange, tn, tt, U, type Draft } from "./util-k12-k10b";

const mis = (value: number, message: string, why?: string, next?: string): Mistake => ({ value, message, ...(why ? { why } : {}), ...(next ? { next } : {}) });
const near = (a: number, b: number, d: number): boolean => roundDec(a, d) === roundDec(b, d);

// ===========================================================================
// normmod-sachkontext-pruefen

interface PCtx { id: string; lead: (mu: number, s: number) => string; letter: string; unit: string; whoGen: string; has: string; pairs: [number, number][] }
const PCTX: PCtx[] = [
  { id: "puls", lead: (m, s) => `Der Ruhepuls F von Erwachsenen (in 1/min) wird als normalverteilt mit μ = ${m} und σ = ${s} modelliert.`, letter: "F", unit: "1/min", whoGen: "Erwachsenen", has: "einen Ruhepuls", pairs: [[68, 9], [64, 8], [72, 10], [70, 6]] },
  { id: "taille", lead: (m, s) => `Der Taillenumfang U von Erwachsenen (in cm) wird als normalverteilt mit μ = ${m} und σ = ${s} modelliert.`, letter: "U", unit: "cm", whoGen: "Erwachsenen", has: "einen Taillenumfang", pairs: [[84, 10], [90, 8], [78, 6], [88, 12]] },
  { id: "groesse", lead: (m, s) => `Die Körpergröße H von Männern (in cm) wird als normalverteilt mit μ = ${m} und σ = ${s} modelliert.`, letter: "H", unit: "cm", whoGen: "Männer", has: "eine Körpergröße", pairs: [[180, 7], [178, 8], [182, 6]] },
  { id: "iq", lead: (m, s) => `Der Intelligenzquotient Q einer Bevölkerungsgruppe wird als normalverteilt mit μ = ${m} und σ = ${s} modelliert.`, letter: "Q", unit: "", whoGen: "Personen", has: "einen Intelligenzquotienten", pairs: [[100, 15], [100, 10], [105, 12]] },
  { id: "blutdruck", lead: (m, s) => `Der systolische Blutdruck B von Erwachsenen (in mmHg) wird als normalverteilt mit μ = ${m} und σ = ${s} modelliert.`, letter: "B", unit: "mmHg", whoGen: "Erwachsenen", has: "einen systolischen Blutdruck", pairs: [[120, 12], [124, 10], [118, 8]] },
  { id: "schritt", lead: (m, s) => `Die Zahl der Schritte S pro Tag bei Jugendlichen (in Hundert) wird als normalverteilt mit μ = ${m} und σ = ${s} modelliert.`, letter: "S", unit: "Hundert Schritte", whoGen: "Jugendlichen", has: "eine Schrittzahl", pairs: [[80, 15], [90, 12], [70, 10]] },
];
type EvKind = "in1" | "in2" | "in3" | "out2" | "up2" | "low2";
interface EvInfo { kind: EvKind; share: number; cond: (a: number, b: number, mu: number, s: number, u: string) => string; k: string; true: string[]; less: string[]; more: string[] }
const uu = (u: string): string => (u ? ` ${u}` : "");
const EVS: EvInfo[] = [
  { kind: "in1", share: 68.3, k: "einer", cond: (_a, _b, m, s, u) => `zwischen ${tt(m - s)} und ${tt(m + s)}${uu(u)}`, true: ["gut zwei Drittel", "etwa 68 %"], less: ["etwa die Hälfte", "etwa 50 %"], more: ["fast alle", "über 90 %"] },
  { kind: "in2", share: 95.4, k: "zwei", cond: (_a, _b, m, s, u) => `zwischen ${tt(m - 2 * s)} und ${tt(m + 2 * s)}${uu(u)}`, true: ["über 95 %", "etwa 95 %"], less: ["gut zwei Drittel", "etwa 80 %"], more: ["praktisch alle (über 99 %)"] },
  { kind: "in3", share: 99.7, k: "drei", cond: (_a, _b, m, s, u) => `zwischen ${tt(m - 3 * s)} und ${tt(m + 3 * s)}${uu(u)}`, true: ["praktisch alle (über 99 %)", "fast alle"], less: ["gut zwei Drittel", "etwa 95 %"], more: [] },
  { kind: "out2", share: 4.6, k: "zwei", cond: (_a, _b, m, s, u) => `von weniger als ${tt(m - 2 * s)}${uu(u)} oder mehr als ${tt(m + 2 * s)}${uu(u)}`, true: ["knapp 5 %", "etwa jeder Zwanzigste"], less: ["etwa 1 %", "nur etwa jeder Hundertste"], more: ["etwa 10 %", "etwa jeder Zehnte"] },
  { kind: "up2", share: 2.3, k: "zwei", cond: (_a, _b, m, s, u) => `von mehr als ${tt(m + 2 * s)}${uu(u)}`, true: ["etwa 2 %", "etwa jeder Vierzigste"], less: ["nur etwa 0,1 %", "weniger als jeder Hundertste"], more: ["etwa 5 %", "etwa jeder Zehnte"] },
  { kind: "low2", share: 2.3, k: "zwei", cond: (_a, _b, m, s, u) => `von weniger als ${tt(m - 2 * s)}${uu(u)}`, true: ["etwa 2 %", "etwa jeder Vierzigste"], less: ["nur etwa 0,1 %", "weniger als jeder Hundertste"], more: ["etwa 5 %", "etwa jeder Zehnte"] },
];
const SIGMA_SHARES = [68.3, 95.4, 99.7, 4.6, 2.3, 0.3];
/** Glockenkurve des Modells mit markierten Bereichen, ohne Prozentzahlen; Achse mit der Einheit (lange Einheiten: Buchstabe) */
function modelPic(c: PCtx, mu: number, sg: number, areas: NonNullable<BellSpec["areas"]>, marks: number[]): Content {
  return keyless(bellPic({ mu, sigma: sg, areas, marks, ticks: [...new Set([...marks, mu])].sort((a, b) => a - b), xLabel: c.unit && c.unit.length <= 6 ? c.unit : c.letter }));
}
const EV_AREAS: Record<EvKind, (mu: number, s: number) => { areas: NonNullable<BellSpec["areas"]>; marks: number[] }> = {
  in1: (m, s) => ({ areas: [{ from: m - s, to: m + s }], marks: [m - s, m + s] }),
  in2: (m, s) => ({ areas: [{ from: m - 2 * s, to: m + 2 * s }], marks: [m - 2 * s, m + 2 * s] }),
  in3: (m, s) => ({ areas: [{ from: m - 3 * s, to: m + 3 * s }], marks: [m - 3 * s, m + 3 * s] }),
  out2: (m, s) => ({ areas: [{ to: m - 2 * s }, { from: m + 2 * s }], marks: [m - 2 * s, m + 2 * s] }),
  up2: (m, s) => ({ areas: [{ from: m + 2 * s }], marks: [m + 2 * s] }),
  low2: (m, s) => ({ areas: [{ to: m - 2 * s }], marks: [m - 2 * s] }),
};
const CLAIM_OPTS = ["Stimmt, der Anteil passt zur Aussage.", "Stimmt nicht, der Anteil ist größer.", "Stimmt nicht, der Anteil ist kleiner."];
function scS1(rng: Rng): Draft {
  const c = pick(rng, PCTX), [mu, sg] = pick(rng, c.pairs);
  const ev = pick(rng, EVS);
  const cond = ev.cond(0, 0, mu, sg, c.unit);
  const mode = pick(rng, ["true", "less", "more"] as const);
  const pool = ev[mode].length ? ev[mode] : ev.true;
  const used: "true" | "less" | "more" = ev[mode].length ? mode : "true";
  const claim = pick(rng, pool);
  const verb = /jeder/.test(claim) ? "hat" : "haben";
  const sentence = `${claim.charAt(0).toUpperCase()}${claim.slice(1)} der ${c.whoGen} ${verb} ${c.has} ${cond}.`;
  const kVal = ev.k === "einer" ? 1 : ev.k === "zwei" ? 2 : 3;
  const kNum = String(kVal);
  const mi: Mistake[] = SIGMA_SHARES.filter((v) => v !== ev.share).map((v) => mis(v, `Zähle nach: Die Grenzen liegen ${kNum}σ von μ entfernt; das ergibt nicht ${tt(v)} %.`, "Jede Grenze gehört zu einem festen Vielfachen von σ.", "Wie viele σ liegen zwischen μ und den Grenzen?"));
  mi.push(mis(roundDec(100 - ev.share, 1), "Das ist der Anteil auf der anderen Seite der Grenzen.", "Gefragt ist die Fläche, die zur Bedingung gehört.", "Prüfe, welche Fläche zur Bedingung gehört."));
  const s1 = {
    ...step(`Bestimme mit den Sigma-Regeln den Anteil der ${c.whoGen}, die ${c.has} ${cond} haben.`, [text("Anteil = ", nf(ev.share, { decimal: true, unit: "%", mistakes: mi.filter((x, i, a) => x.value !== ev.share && a.findIndex((y) => y.value === x.value) === i) }))],
      `μ = ${mu} ${c.unit}, σ = ${sg} ${c.unit}. Wie viele σ sind es bis zur Grenze?`, `${tt(ev.share)} %`, [wl("Sigma-Regeln", `Die Grenzen liegen ${kNum}σ von μ = ${mu} entfernt (σ = ${sg}):`, ev.kind.startsWith("in") ? `P(\\mu-${ev.k === "einer" ? "" : ev.k === "zwei" ? "2" : "3"}\\sigma\\le X\\le \\mu+${ev.k === "einer" ? "" : ev.k === "zwei" ? "2" : "3"}\\sigma)\\approx ${tn(ev.share)}\\,\\%` : ev.kind === "out2" ? `1-0{,}954=0{,}046=4{,}6\\,\\%` : `${frac("1-0{,}954", 2)}=0{,}023=2{,}3\\,\\%`)]),
    hintRetry: `Der Abstand zur Grenze beträgt ${kNum}σ = ${tt(kVal * sg)}${uu(c.unit)}. ${ev.kind.startsWith("in") ? "Welchen Anteil nennt die Sigma-Regel für diesen Bereich?" : ev.kind === "out2" ? "Welcher Anteil liegt außerhalb?" : ev.kind === "up2" ? "Welcher Anteil liegt oberhalb?" : "Welcher Anteil liegt unterhalb?"}`,
  };
  const idx = used === "true" ? 0 : used === "more" ? 2 : 1;
  const claimMsg = (i: number): string => (i === 0 ? `„${claim}“ passt nicht zu ${tt(ev.share)} %.` : `Prüfe die Richtung: Vergleiche „${claim}“ mit ${tt(ev.share)} %.`);
  const s2 = step(`Ein Zeitungsartikel schreibt: „${sentence}“ Stimmt das?`, [choiceFixed(CLAIM_OPTS, [idx], Object.fromEntries([0, 1, 2].filter((i) => i !== idx).map((i) => [i, claimMsg(i)])))],
    `Die Grenzen liegen ${kNum}σ von μ entfernt. Vergleiche „${claim}“ mit dem Anteil dazu.`, CLAIM_OPTS[idx], [wl("Beurteilen", `Berechnet: ${tt(ev.share)} %. Aussage: ${claim}.`)]);
  const evPic = EV_AREAS[ev.kind](mu, sg);
  return { intro: [text(c.lead(mu, sg)), modelPic(c, mu, sg, evPic.areas, evPic.marks)], steps: [s1, s2], context: `sachkontext 1 ${c.id} ${ev.kind} ${used}` };
}
function scS2(rng: Rng): Draft {
  const { c, mu, sg, z1, z2, a, b, p1, p2, k1, k2 } = retry(() => {
    const c0 = pick(rng, PCTX), [m0, s0] = pick(rng, c0.pairs);
    const zs = [1, 1.5, 2];
    const za = pick(rng, zs), zb = pick(rng, zs);
    if (za === zb) return null;
    const A = m0 + za * s0, B = m0 - zb * s0;
    if (!Number.isInteger(A) || !Number.isInteger(B)) return null;
    const q1 = normSf(A, m0, s0), q2 = normCdf(B, m0, s0);
    const kk1 = nearestK(q1, 0.09), kk2 = nearestK(q2, 0.09);
    if (!kk1 || !kk2 || !edgeOk(q1 * 100, 1, 0.1) || !edgeOk(q2 * 100, 1, 0.1)) return null;
    return { c: c0, mu: m0, sg: s0, z1: za, z2: zb, a: A, b: B, p1: q1, p2: q2, k1: kk1, k2: kk2 };
  });
  const u = c.unit;
  void z1; void z2;
  const s1 = {
    ...step(`Bestimme den Anteil der ${c.whoGen}, die ${c.has} von mehr als ${tt(a)}${uu(u)} haben. Runde auf eine Dezimale.`, [text("Anteil = ", nf(p1 * 100, { round: 1, unit: "%", mistakes: [mis(roundDec(100 - p1 * 100, 1), "Das ist der Anteil auf der anderen Seite der Grenze.", "Gefragt ist die Seite „mehr als“.", "Betrachte die Fläche rechts der Grenze.")] }))],
      `Wie viele σ liegt ${tt(a)} ${u} über μ = ${mu} ${u}?`, `${fd(p1 * 100, 1)} %`, [wl("Rechter Rand", `Mit dem Gerät (${c.letter}${u ? ` in ${u}` : ""}):`, chain(`P(${c.letter}>${tn(a)})`, [`=1-\\Phi_{${mu}{;}\\,${sg}}(${tn(a)})`, `\\approx ${fx(p1, 4)}`, `\\approx ${fx(p1 * 100, 1)}\\,\\%`]))]),
    hintRetry: `Die Grenze ${tt(a)} liegt ${tt(roundDec(a - mu, 2))} über μ, also ${tt(z1)}σ. Welchen Anteil schneidet die Kurve rechts davon ab?`,
  };
  const s2 = {
    ...step(`Bestimme den Anteil der ${c.whoGen}, die ${c.has} von weniger als ${tt(b)}${uu(u)} haben. Runde auf eine Dezimale.`, [text("Anteil = ", nf(p2 * 100, { round: 1, unit: "%", mistakes: [mis(roundDec(100 - p2 * 100, 1), "Das ist der Anteil auf der anderen Seite der Grenze.", "Gefragt ist die Seite „weniger als“.", "Betrachte die Fläche links der Grenze.")] }))],
      `Wie viele σ liegt ${tt(b)} ${u} unter μ = ${mu} ${u}?`, `${fd(p2 * 100, 1)} %`, [wl("Linker Rand", `Mit dem Gerät (${c.letter}${u ? ` in ${u}` : ""}):`, chain(`P(${c.letter}<${tn(b)})`, [`=\\Phi_{${mu}{;}\\,${sg}}(${tn(b)})`, `\\approx ${fx(p2, 4)}`, `\\approx ${fx(p2 * 100, 1)}\\,\\%`]))]),
    hintRetry: `Die Grenze ${tt(b)} liegt ${tt(roundDec(mu - b, 2))} unter μ, also ${tt(z2)}σ. Welchen Anteil schneidet die Kurve links davon ab?`,
  };
  const T: MOpt[] = [
    { text: `Etwa jeder ${ORD_M[k1]} hat ${c.has} von mehr als ${tt(a)}${uu(u)}.`, ok: true },
    { text: `Etwa jeder ${ORD_M[k2]} hat ${c.has} von weniger als ${tt(b)}${uu(u)}.`, ok: true },
  ];
  const f1 = farKs(k1), f2 = farKs(k2);
  const F: MOpt[] = [
    ...[pick(rng, f1), pick(rng, f1)].filter((x, i, ar) => ar.indexOf(x) === i).map((k) => ({ text: `Etwa jeder ${ORD_M[k]} hat ${c.has} von mehr als ${tt(a)}${uu(u)}.`, ok: false, msg: `Das wären nur etwa ${tt(roundDec(100 / k, 1))} % der ${c.whoGen}; zu mehr als ${tt(a)}${uu(u)} gehört ein anderer Anteil.` })),
    ...[pick(rng, f2), pick(rng, f2)].filter((x, i, ar) => ar.indexOf(x) === i).map((k) => ({ text: `Etwa jeder ${ORD_M[k]} hat ${c.has} von weniger als ${tt(b)}${uu(u)}.`, ok: false, msg: `Das wären nur etwa ${tt(roundDec(100 / k, 1))} % der ${c.whoGen}; zu weniger als ${tt(b)}${uu(u)} gehört ein anderer Anteil.` })),
  ].filter((o) => !T.some((t) => t.text === o.text));
  const nT = pick(rng, [1, 2]);
  const mx = mixMulti(rng, T, F, nT, 4 - nT);
  const s3 = step("Welche Zeitungsaussagen stimmen? Mehrere Antworten sind möglich.", [mx.content], "Rechne die Anteile in „jeder Soundsovielte“ um: Bilde 1 : Anteil.", mx.rights.join(" | "),
    [wl("Umrechnen", "Der Kehrwert des Anteils gibt an, der wievielte betroffen ist:", `${frac(1, tn(roundDec(p1, 4)))}\\approx ${tn(roundDec(1 / p1, 1))},\\quad ${frac(1, tn(roundDec(p2, 4)))}\\approx ${tn(roundDec(1 / p2, 1))}`)]);
  return { intro: [text(c.lead(mu, sg)), modelPic(c, mu, sg, [{ from: a }, { to: b }], [b, a])], steps: [s1, s2, s3], context: `sachkontext 2 ${c.id}` };
}

interface DCtx { id: string; lead: (mu: number, s: number) => string; letter: string; unit: string; sigmas: number[] }
const DCTX: DCtx[] = [
  { id: "warte", lead: (m, s) => `Die Wartezeit T am Schalter einer Behörde (in min) wird als normalverteilt mit μ = ${tt(m)} und σ = ${tt(s)} modelliert.`, letter: "T", unit: "min", sigmas: [2, 4, 6] },
  { id: "telefon", lead: (m, s) => `Die Dauer T eines Telefonats im Kundenservice (in min) wird als normalverteilt mit μ = ${tt(m)} und σ = ${tt(s)} modelliert.`, letter: "T", unit: "min", sigmas: [2, 4, 6, 8] },
  { id: "liefer", lead: (m, s) => `Die Lieferzeit L einer Bestellung (in Tagen) wird als normalverteilt mit μ = ${tt(m)} und σ = ${tt(s)} modelliert.`, letter: "L", unit: "Tage", sigmas: [2, 4] },
  { id: "repar", lead: (m, s) => `Die Reparaturdauer D eines Geräts (in h) wird als normalverteilt mit μ = ${tt(m)} und σ = ${tt(s)} modelliert.`, letter: "D", unit: "h", sigmas: [2, 4, 6] },
  { id: "museum", lead: (m, s) => `Die Aufenthaltsdauer A in einem Museum (in min) wird als normalverteilt mit μ = ${tt(m)} und σ = ${tt(s)} modelliert.`, letter: "A", unit: "min", sigmas: [10, 20, 30] },
  { id: "bearb", lead: (m, s) => `Die Bearbeitungszeit B eines Antrags (in Tagen) wird als normalverteilt mit μ = ${tt(m)} und σ = ${tt(s)} modelliert.`, letter: "B", unit: "Tage", sigmas: [2, 4, 6] },
];
function scS3(rng: Rng): Draft {
  const { c, mu, sg, z0, p } = retry(() => {
    const c0 = pick(rng, DCTX), s0 = pick(rng, c0.sigmas), z = pick(rng, [1, 1.5, 2.5, 3]);
    const m0 = z * s0;
    if (!Number.isInteger(m0)) return null;
    const pp = normCdf(0, m0, s0);
    return edgeOk(pp * 100, 1, 0.1) ? { c: c0, mu: m0, sg: s0, z0: z, p: pp } : null;
  });
  const bad = z0 <= 1.5;
  const s1 = {
    ...step(`Bestimme ${c.letter === "T" ? "P(T < 0)" : `P(${c.letter} < 0)`} im Modell. Runde auf eine Dezimale.`, [text(`P(${c.letter} < 0) = `, nf(p * 100, { round: 1, unit: "%", mistakes: [mis(roundDec(100 - p * 100, 1), "Das ist der Anteil auf der anderen Seite der Grenze.", "Gefragt ist die Fläche links von 0.", "Betrachte die Fläche links von 0.")] }))],
      `μ = ${tn(mu)} ${c.unit}, σ = ${tn(sg)} ${c.unit}. Wie viele σ liegt 0 unter dem Mittelwert?`, `${fd(p * 100, 1)} %`, [wl("Linker Rand", `Mit dem Gerät (${c.letter} in ${c.unit}):`, chain(`P(${c.letter}<0)`, [`=\\Phi_{${tn(mu)}{;}\\,${tn(sg)}}(0)`, `\\approx ${fx(p, 4)}`, `\\approx ${fx(p * 100, 1)}\\,\\%`]))]),
    hintRetry: `0 liegt ${tt(mu)} ${c.unit} unter μ, also ${tt(z0)}σ. Welchen Anteil schneidet die Kurve links von 0 ab?`,
  };
  const okT = bad ? "Das Modell ist fragwürdig: Es gibt negativen Werten eine spürbare Wahrscheinlichkeit." : "Das Modell ist brauchbar: Negative Werte haben nur eine verschwindend kleine Wahrscheinlichkeit.";
  const badOpts: MOpt[] = bad ? [
    { text: "Das Modell ist brauchbar: Ein positives μ genügt, damit keine negativen Werte vorkommen.", ok: false, msg: "Auch bei positivem μ hat die Fläche links von 0 einen Inhalt; es kommt auf den Abstand zu σ an." },
    { text: "Das Modell ist brauchbar: Der Anteil unter 0 ist nur ein kleiner Bruchteil.", ok: false, msg: "Dieser Anteil ist nicht klein genug, um ihn zu übergehen." },
    { text: "Das Modell ist ungeeignet, weil Dauern nie normalverteilt sein können.", ok: false, msg: "Wenn μ weit genug von 0 entfernt ist, ist die Normalverteilung für Dauern brauchbar." },
    { text: "Das Modell ist sehr gut, weil σ kleiner als μ ist.", ok: false, msg: "σ kleiner als μ genügt nicht; μ sollte etwa dreimal so groß wie σ sein." },
  ] : [
    { text: "Das Modell ist ungeeignet, weil jede Normalverteilung auch negative Werte zulässt.", ok: false, msg: "Die Wahrscheinlichkeit für negative Werte ist hier so klein, dass sie nicht stört." },
    { text: "Das Modell ist ungeeignet, weil P(T < 0) größer als 0 ist.", ok: false, msg: "Größer als 0 ist sie immer; entscheidend ist, wie groß sie ist." },
    { text: "Das Modell ist fragwürdig, weil μ deutlich größer als σ ist.", ok: false, msg: "Gerade weil μ deutlich größer als σ ist, ist das Modell brauchbar." },
    { text: "Das Modell ist fragwürdig, weil Dauern nur ganze Zahlen annehmen.", ok: false, msg: "Dauern sind stetig; das spricht nicht gegen die Normalverteilung." },
    { text: "Das Modell ist ungeeignet, weil jede Normalverteilung auch negative Werte zulässt, selbst wenn deren Wahrscheinlichkeit verschwindend klein ist.", ok: false, msg: "Entscheidend ist, wie groß diese Wahrscheinlichkeit ist; hier ist sie vernachlässigbar." },
  ];
  const s2 = step("Was sagt das Ergebnis über das Modell?", [choiceBal(rng, { text: okT, ok: true }, badOpts)], `Dein Anteil ${fd(p * 100, 1)} % aus Schritt 1: Ist er größer oder kleiner als 1 %?`, okT, [wl("Beurteilen", `${fd(p * 100, 1)} % der Werte lägen unter 0: ${bad ? "das ist zu viel" : "das ist vernachlässigbar"}.`)]);
  const T: MOpt[] = [
    { text: "wenn μ etwa dreimal so groß wie σ oder größer ist", ok: true },
    { text: "wenn P(X < 0) praktisch 0 ist", ok: true },
    { text: "wenn die Werte annähernd symmetrisch um μ liegen", ok: true },
    { text: "wenn die Fläche links von 0 kaum Inhalt hat", ok: true },
  ];
  const F: MOpt[] = [
    { text: "wenn σ größer als μ ist", ok: false, msg: "Dann liegt ein großer Teil der Fläche links von 0." },
    { text: "wenn die Werte stark rechtsschief sind", ok: false, msg: "Die Normalverteilung ist symmetrisch; eine schiefe Verteilung passt nicht." },
    { text: "wenn μ eine ganze Zahl ist", ok: false, msg: "Ob μ ganz ist, sagt nichts über die Glockenform." },
    { text: "wenn die Dauern in Minuten angegeben sind", ok: false, msg: "Die Einheit entscheidet nicht über die Verteilung." },
    { text: "wenn es sehr viele Messwerte gibt, auch bei kleinem μ", ok: false, msg: "Viele Messwerte ändern nichts daran, dass negative Werte Wahrscheinlichkeit bekommen." },
  ];
  const nT = pick(rng, [1, 2, 3]);
  const mx = mixMulti(rng, T, F, nT, 4 - nT);
  const s3 = step("Wann ist die Normalverteilung für eine Dauer plausibel? Mehrere Antworten sind möglich.", [mx.content], "Was muss für die Fläche links von 0 gelten?", mx.rights.join(" | "), [wl("Begründung", `Richtig ${mx.rights.length === 1 ? "ist" : "sind"}: ${mx.rights.join("; ")}.`)]);
  void z0;
  return { intro: [text(c.lead(mu, sg))], steps: [s1, s2, s3], context: `sachkontext 3 ${c.id} ${bad ? "b" : "g"}` };
}
export const sachkontextBlock: BlockDef = blk("normmod-sachkontext-pruefen", (level, rng) => (level === 1 ? scS1(rng) : level === 2 ? scS2(rng) : scS3(rng)));

// ===========================================================================
// normmod-simulation (Eigene Auswertung am Gerät; Prüfung gegen ein Toleranzband)

interface SCtx { id: string; lo: number; hi: number; lead: (k: number) => string; order: (k: number, N: number) => string; unit: string }
const SIMC: SCtx[] = [
  { id: "w6", lo: 1, hi: 6, lead: (k) => `Eine Summe S entsteht, indem man die Augenzahlen von ${k} Würfeln addiert.`, order: (k, N) => `Erzeuge ${N} solche Summen aus je ${k} Würfen eines Würfels.`, unit: "" },
  { id: "z10", lo: 1, hi: 10, lead: (k) => `Eine Summe S entsteht, indem man ${k} ganze Zufallszahlen von 1 bis 10 addiert.`, order: (k, N) => `Erzeuge ${N} Summen aus je ${k} ganzen Zufallszahlen von 1 bis 10.`, unit: "" },
  { id: "z0", lo: 0, hi: 9, lead: (k) => `Eine Summe S entsteht, indem man ${k} Ziffern von 0 bis 9 addiert, die zufällig gezogen werden.`, order: (k, N) => `Erzeuge ${N} Summen aus je ${k} zufällig gezogenen Ziffern von 0 bis 9.`, unit: "" },
  { id: "z20", lo: 1, hi: 20, lead: (k) => `Eine Summe S entsteht, indem man ${k} ganze Zufallszahlen von 1 bis 20 addiert.`, order: (k, N) => `Erzeuge ${N} Summen aus je ${k} ganzen Zufallszahlen von 1 bis 20.`, unit: "" },
];
const sMean1 = (c: SCtx): number => (c.lo + c.hi) / 2;
const sVar1 = (c: SCtx): number => ((c.hi - c.lo + 1) ** 2 - 1) / 12;
const BAND_HINT = "Prüfe Anzahl und Auswertung. Liegt dein Ergebnis weit weg von dem, was zu erwarten ist, hat sich meist ein Fehler im Auftrag eingeschlichen.";
function simS1(rng: Rng): Draft {
  const c = pick(rng, SIMC), k = pick(rng, [4, 5, 6, 8]), N = pick(rng, [80, 100, 120, 150, 200]);
  const mu = k * sMean1(c), sd = Math.sqrt(k * sVar1(c));
  const d = 4.5 * sd / Math.sqrt(N);
  const bd = outward(mu - d, mu + d, 1);
  const cs = Math.round(mu);
  const okO: MOpt = { text: `zwischen ${tt(cs - 1)} und ${tt(cs + 1)}`, ok: true };
  const m1 = sMean1(c), mx = k * c.hi;
  const bads: MOpt[] = [
    { text: `zwischen ${tt(m1 - 1)} und ${tt(m1 + 1)}`, ok: false, msg: `Das wäre der Mittelwert einer einzelnen Zahl; hier werden ${k} Zahlen addiert.` },
    { text: `zwischen ${tt(mx - 2)} und ${tt(mx)}`, ok: false, msg: "Solche Summen kommen nur selten vor; der Mittelwert liegt in der Mitte der möglichen Summen." },
    { text: `zwischen ${tt(Math.round(mu / 2) - 1)} und ${tt(Math.round(mu / 2) + 1)}`, ok: false, msg: `Das wäre etwa der Mittelwert von ${k / 2} Zahlen, nicht von ${k}.` },
    { text: `zwischen ${tt(cs + 4)} und ${tt(cs + 6)}`, ok: false, msg: "Der Mittelwert liegt in der Mitte der möglichen Summen." },
    { text: `zwischen ${tt(cs - 6)} und ${tt(cs - 4)}`, ok: false, msg: "Der Mittelwert liegt in der Mitte der möglichen Summen." },
  ].filter((o) => o.text !== okO.text);
  const s1 = step("Mit welchem Wert rechnest du für den Mittelwert x̄ der Summen?", [choiceBal(rng, okO, bads)], `Mittelwert der Summe = ${k} mal Mittelwert einer Zahl.`, okO.text, [wl("Erwartung", `Eine Zahl hat den Mittelwert ${tt(m1)}; bei ${k} Zahlen addieren sich die Mittelwerte:`, `\\mu=${k}\\cdot ${tn(m1)}=${tn(mu)}`)]);
  const s2 = {
    ...step(`${c.order(k, N)} Bestimme den Mittelwert x̄ deiner ${N} Summen.`, [text("x̄ = ", nf(mu, { decimal: true, accept: bandStr(bd.lo, bd.hi), mistakes: [mis(m1, `Das ist der Mittelwert einer einzelnen Zahl; gesucht ist der Mittelwert der Summen aus je ${k} Zahlen.`, `Die Summen sind etwa ${k} mal so groß wie eine einzelne Zahl.`, "Rechne mit den Summen, nicht mit den Einzelwerten."), mis(mx, "Das ist die größtmögliche Summe, nicht der Mittelwert der Summen.", "Die Summen liegen meist weit darunter.", "Bilde den Mittelwert der erzeugten Summen.")] }))],
      `Addiere deine ${N} Summen und teile durch ${N}. Liegt das Ergebnis nahe bei ${tt(mu)}?`, `x̄ ≈ ${tt(mu)}`, [wl("Auswertung", "Dein Ergebnis hängt vom Zufall ab; es liegt in der Nähe des Erwartungswerts:", chain("\\mu", [`=${tn(mu)}`, `\\text{Toleranzband: ${tt(bd.lo)} bis ${tt(bd.hi)}}`]))]),
    hintRetry: `Eine einzelne Zahl hat den Mittelwert ${tt(m1)}. Wie oft kommt sie in einer Summe vor?`,
  };
  return { intro: [text(c.lead(k))], steps: [s1, s2], context: `simulation 1 ${c.id} ${k} ${N}` };
}
const SIM_CONCEPTS: { q: string; ok: string; bad: [string, string][]; hint: (n: number) => string }[] = [
  { q: "Warum weicht dein Simulationsanteil vom Näherungswert ab?", ok: "Die Summen sind zufällig, und die Normalverteilung ist nur eine Näherung.", bad: [["Das Gerät rechnet falsch.", "Das Gerät rechnet richtig; der Zufall ist die Ursache."], ["Die Simulation ist grundsätzlich nicht brauchbar, weil sie Zufall nutzt.", "Mit genügend vielen Wiederholungen liefert sie brauchbare Ergebnisse."], ["Die Näherung ist exakt, nur die Simulation ist ungenau und daher falsch.", "Auch die Normalverteilung ist hier nur eine Näherung der Summenverteilung."], ["Die Abweichung zeigt, dass die Summen nicht zufällig entstehen.", "Zufallssummen schwanken von Durchgang zu Durchgang."], ["Die Stetigkeitskorrektur ist falsch und muss immer weggelassen werden, wenn man simuliert.", "Die Korrektur ist richtig; sie verkleinert den Fehler der Näherung nur."]], hint: () => "Vergleiche deinen Anteil aus Schritt 2 mit dem Näherungswert aus Schritt 3. Woher kommt der Unterschied?" },
  { q: "Was verkleinert die Schwankung deines Simulationsergebnisses?", ok: "Mehr Wiederholungen der Simulation, also mehr Summen.", bad: [["Weniger Wiederholungen mit denselben Zahlen.", "Mit weniger Werten schwankt das Ergebnis stärker."], ["Eine Rundung der Summen auf Zehner.", "Rundung ändert die Schwankung nicht und verfälscht die Werte."], ["Ein größerer Erwartungswert der Summen, zum Beispiel durch mehr Summanden.", "Die Lage der Verteilung ändert die Schwankung des Ergebnisses nicht."], ["Das Weglassen der kleinsten Summen.", "Das würde das Ergebnis verfälschen."], ["Ein anderes Tabellenprogramm, das die Zufallszahlen genauer erzeugt.", "Das Programm ändert die Schwankung nicht; der Zufall bleibt."]], hint: (n) => `Vergleiche einen Durchgang mit ${n} Summen mit einem mit doppelt so vielen. Welcher schwankt stärker?` },
  { q: "Was ändert sich nicht, wenn du die Simulation mehrfach wiederholst?", ok: "Die Verteilung der Summen mit Erwartungswert und Standardabweichung.", bad: [["Das Ergebnis deiner Auswertung.", "Das Ergebnis schwankt von Durchgang zu Durchgang."], ["Die Reihenfolge der erzeugten Zufallssummen in der Liste.", "Die erzeugten Summen sind jedes Mal andere."], ["Der kleinste erzeugte Wert aller Durchgänge.", "Auch Minimum und Maximum schwanken."], ["Der Anteil im Intervall.", "Auch der Anteil schwankt von Durchgang zu Durchgang."], ["Der Mittelwert der erzeugten Summen, wenn man ihn auf sehr viele Stellen genau angibt.", "Auch der Mittelwert schwankt leicht."]], hint: () => "Was gehört zur Verteilung der Summe und bleibt in jedem Durchgang gleich?" },
];
const conceptStep = (rng: Rng, q: { q: string; ok: string; bad: [string, string][] }, hint: string): ReturnType<typeof step> =>
  step(q.q, [choiceBal(rng, { text: q.ok, ok: true }, q.bad.map(([t, m]) => ({ text: t, ok: false, msg: m })))], hint, q.ok, [wl("Antwort", q.ok)]);
function simS2(rng: Rng): Draft {
  const { c, k, N, mu, sd, a, b, P, pn, sp, bs, bp } = retry(() => {
    const c0 = pick(rng, SIMC), kk = pick(rng, [4, 5, 6, 8]);
    const NN = pick(rng, [100, 120, 150, 200]);
    const m0 = kk * sMean1(c0), s0 = Math.sqrt(kk * sVar1(c0));
    const A = Math.round(m0 - pick(rng, [1, 1.25, 1.5]) * s0), B = Math.round(m0 + pick(rng, [1, 1.25, 1.5]) * s0);
    if (B <= A) return null;
    const pm = sumPmf(c0.lo, c0.hi, kk);
    const PP = sumRange(pm, A, B);
    const sPrint = roundDec(s0, 2);
    const q = normCdf(B + 0.5, m0, sPrint) - normCdf(A - 0.5, m0, sPrint);
    const q4 = roundDec(normCdf(B + 0.5, m0, sPrint), 4) - roundDec(normCdf(A - 0.5, m0, sPrint), 4);
    if (!(PP >= 0.45 && PP <= 0.92) || !edgeOk(q, 4, 0.1) || !near(q, q4, 4)) return null;
    const dd = 4.5 * Math.sqrt(PP * (1 - PP) / NN);
    const pb = outward(Math.max(0, PP - dd), Math.min(1, PP + dd), 2);
    const sd0 = 4.5 * s0 * 1.1 / Math.sqrt(2 * NN);
    const sb = outward(s0 - sd0, s0 + sd0, 2);
    return { c: c0, k: kk, N: NN, mu: m0, sd: s0, a: A, b: B, P: PP, pn: q, sp: sPrint, bs: sb, bp: pb };
  });
  const sv = sVar1(c) * k;
  const s1 = {
    ...step(`${c.order(k, N)} Bestimme die Standardabweichung s deiner ${N} Summen.`, [text("s = ", nf(sd, { decimal: true, accept: bandStr(bs.lo, bs.hi), mistakes: [mis(roundDec(sv, 2), "Das ist die Varianz; gesucht ist die Standardabweichung.", "s ist die Wurzel aus der Varianz.", "Ziehe die Wurzel."), mis(roundDec(Math.sqrt(sVar1(c)), 2), `Das ist die Standardabweichung einer einzelnen Zahl; die Summe aus ${k} Zahlen streut stärker.`, "Die Streuung der Summe wächst mit der Zahl der Summanden.", "Rechne mit den Summen, nicht mit den Einzelwerten.")].filter((x) => x.value < bs.lo || x.value > bs.hi) }))],
      `Wie stark weichen deine ${N} Summen von ihrem Mittelwert ab?`, `s ≈ ${tt(roundDec(sd, 2))}`, [wl("Erwartung", `Die Varianz einer Summe ist die Summe der Varianzen (${k} gleiche Summanden):`, `\\sigma=\\sqrt{${k}\\cdot ${tn(roundDec(sVar1(c), 4))}}\\approx ${fx(sd, 2)}`)]),
    hintRetry: `Eine einzelne Zahl hat die Varianz ${fd(sVar1(c), 2)}. Wie oft kommt sie in der Summe vor?`,
  };
  const s2 = step(`Wie groß ist der Anteil deiner Summen, die zwischen ${a} und ${b} liegen (Grenzen eingeschlossen)? Gib ihn als Dezimalzahl an.`, [text("Anteil = ", nf(P, { decimal: true, accept: bandStr(bp.lo, bp.hi), mistakes: [mis(roundDec(P * 100, 0), "Gib den Anteil als Dezimalzahl zwischen 0 und 1 an.", "Ein Anteil in Prozent wäre eine Zahl über 1.", "Teile durch 100.")] }))],
    `Zähle die Summen zwischen ${a} und ${b}. Durch welche Zahl teilst du?`, `etwa ${tt(roundDec(P, 2))}`, [wl("Erwartung", "Der exakte Wert folgt aus der Verteilung der Summe; deine Simulation liegt in der Nähe:", `P(${a}\\le S\\le ${b})\\approx ${fx(P, 2)}`)]);
  const s3 = {
    ...step(`Nähere die Verteilung von S durch eine Normalverteilung mit μ = ${tt(mu)} und σ = ${fd(sp, 2)}. Bestimme P(${a} ≤ S ≤ ${b}) mit der Stetigkeitskorrektur. Runde auf vier Stellen.`, [text(`P(${a} ≤ S ≤ ${b}) ≈ `, nf(pn, { round: 4, mistakes: [mis(roundDec(normCdf(b, mu, sp) - normCdf(a, mu, sp), 4), "Die Stetigkeitskorrektur fehlt: Die Grenzen sind a − 0,5 und b + 0,5.", "Die Summe ist ganzzahlig; jede Zahl steht für einen Streifen der Breite 1.", "Ersetze a durch a − 0,5 und b durch b + 0,5.")].filter((x) => !near(x.value, pn, 4)) }))],
      `Die Grenzen ${a} und ${b} sind ganze Zahlen. Welchen Streifen der Breite 1 umschließen sie?`, fd(pn, 4), [wl("Näherung", `Mit der Stetigkeitskorrektur (S in Augen-Einheiten der Summe) und dem Gerät:`, chain(`P(${a}\\le S\\le ${b})`, [`\\approx\\Phi_{${tn(mu)}{;}\\,${fx(sp, 2)}}(${tn(b + 0.5)})`, `\\quad-\\Phi_{${tn(mu)}{;}\\,${fx(sp, 2)}}(${tn(a - 0.5)})`, `\\approx ${fx(pn, 4)}`]))]),
    hintRetry: `Die Grenzen werden zu ${tt(a - 0.5)} und ${tt(b + 0.5)}. Was rechnest du mit diesen beiden Werten?`,
  };
  const cq = pick(rng, SIM_CONCEPTS);
  const s4 = conceptStep(rng, cq, cq.hint(N));
  return { intro: [text(c.lead(k))], steps: [s1, s2, s3, s4], context: `simulation 2 ${c.id} ${k} ${N}` };
}
interface PQ { id: string; lead: string; p: number; sq: number; unitTxt: string }
const PQS: PQ[] = [
  { id: "muenze", lead: "Eine Münze wird n-mal geworfen. h ist der Anteil der Würfe mit „Kopf“.", p: 0.5, sq: 0.5, unitTxt: "Münzwürfe" },
  { id: "rad", lead: "Ein Glücksrad hat fünf gleich große Felder, eines davon ist rot. Es wird n-mal gedreht; h ist der Anteil der Drehungen, die auf Rot enden.", p: 0.2, sq: 0.4, unitTxt: "Drehungen" },
  { id: "ziffer", lead: "Aus den Ziffern 0 bis 9 wird n-mal zufällig gezogen. h ist der Anteil der Züge, bei denen die Sieben erscheint.", p: 0.1, sq: 0.3, unitTxt: "Züge" },
];
const FACTORS = [4, 9, 16];
function simS3(rng: Rng): Draft {
  const q = pick(rng, PQS), n = pick(rng, [25, 64, 100, 144, 225, 400]), M = pick(rng, [200, 300, 400]);
  const sh = q.sq / Math.sqrt(n);
  const d = 4.5 * sh * 1.1 / Math.sqrt(2 * M);
  const bd = outward(sh - d, sh + d, 4);
  const s1 = {
    ...step(`Simuliere: Führe n = ${n} ${q.unitTxt} aus und bestimme den Anteil h; wiederhole das ${M}-mal. Bestimme die Standardabweichung s der ${M} Anteile.`, [text("s = ", nf(sh, { decimal: true, accept: bandStr(bd.lo, bd.hi), mistakes: [mis(roundDec(q.sq, 4), "Das ist die Standardabweichung eines einzelnen Versuchs; hier streuen Anteile aus je mehreren Versuchen.", "Mit mehr Versuchen je Anteil streut der Anteil weniger.", `Werte die ${M} Anteile aus, nicht die Einzelversuche.`)].filter((x) => x.value < bd.lo || x.value > bd.hi) }))],
      `Führe je ${n} Versuche aus, ${M}-mal. Wie stark streuen die ${M} Anteile?`, `s ≈ ${tt(roundDec(sh, 4))}`, [wl("Erwartung", "Die Streuung des Anteils nimmt mit der Wurzel aus n ab:", chain("\\sigma_{h}", [`=${frac(`\\sqrt{p\\,(1-p)}`, `\\sqrt{n}`)}`, `=${frac(tn(q.sq), `\\sqrt{${n}}`)}`, `=${fx(sh, 4)}`]))]),
    hintRetry: `Für einen einzelnen Versuch ist √(p(1 − p)) = ${tt(q.sq)}. Wie teilst du das auf ${n} Versuche auf?`,
  };
  const f = pick(rng, FACTORS), r = Math.sqrt(f);
  const fr = (v: number): string => (v >= 1 ? `${tn(roundDec(v, 4))}` : `\\frac{1}{${tn(roundDec(1 / v, 4))}}`);
  const mk = (v: number, ok: boolean, msg?: string): MOpt => ({ text: `$${fr(v)}$`, ok, ...(msg ? { msg } : {}) });
  const opts: MOpt[] = [mk(1 / r, true), mk(1 / f, false, "Die Streuung sinkt nur mit 1/√n, nicht mit 1/n."), mk(r, false, "Mehr Versuche machen die Anteile genauer; s wird kleiner."), mk(f, false, "s wird bei mehr Versuchen kleiner, nicht größer."), mk(1 / (f + 1), false, "Der Faktor hängt von der Wurzel aus dem Faktor für n ab.")];
  const s2 = step(`Die Zahl n der Versuche je Anteil wird mit ${f} multipliziert. Mit welchem Faktor wird s multipliziert?`, [choiceBal(rng, opts[0], opts.slice(1), 3)], "s ist proportional zu 1 : √n.", `${tt(roundDec(1 / r, 4))} bzw. 1/${tt(r)}`, [wl("Faktor", `Aus σ_h = c : √n folgt für das ${f}-fache n:`, `${frac(`\\sqrt{n}`, `\\sqrt{${f}\\cdot n}`)}=${frac(1, tn(r))}`)]);
  const n0 = pick(rng, [25, 100, 400, 625, 2500].filter((v) => v !== n));
  const star = roundDec(q.sq / Math.sqrt(n0), 4);
  const s3 = {
    ...step(`Wie viele Versuche je Anteil braucht man, damit s ≈ ${tt(star)} gilt?`, [text("n = ", nf(n0, { unit: q.unitTxt, mistakes: [mis(roundDec(q.sq / star, 2), "Hier fehlt das Quadrieren: s = c : √n führt auf n = (c : s)².", "Aus der Wurzel wird beim Auflösen ein Quadrat.", "Quadriere das Ergebnis."), mis(roundDec(q.sq * q.sq / star, 2), "Beim Auflösen nach n wird (c : s) quadriert, nicht c².", "n = (c : s)² = c² : s².", "Quadriere auch s.")] }))],
      `Setze s ≈ ${tt(star)} in s = c : √n ein. Was ergibt sich für n?`, `${n0}`, [wl("Auflösen", "Quadrieren nach dem Umstellen:", `n=\\left(${frac(tn(q.sq), tn(star))}\\right)^{2}=${tn(roundDec(q.sq / star, 2))}^{2}=${n0}`)]),
    hintRetry: `Teile ${tt(q.sq)} durch ${tt(star)}, das ergibt ${tt(roundDec(q.sq / star, 2))}. Was machst du dann?`,
  };
  return { intro: [text(q.lead)], steps: [s1, s2, s3], context: `simulation 3 ${q.id} ${n} ${f}` };
}
export const simulationBlock: BlockDef = blk("normmod-simulation", (level, rng) => (level === 1 ? simS1(rng) : level === 2 ? simS2(rng) : simS3(rng)));
void choiceOpts; void shuffle; void randInt; void U;
export type { Content };
void BAND_HINT;
