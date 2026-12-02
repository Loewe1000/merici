// Jahrgang 12/13 · Kapitel 10 (Datei b): prognrel-n-bestimmen, prognrel-vertraeglichkeit, prognrel-deuten (10.3).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (progRel, ceilExact), util-k12-k10a.ts, util-k12-k10b.ts.
// Entscheidung (Design A8): Zweifelsgrade nach d = |h − p| : σ_rel mit Schwellen 2σ und 3σ.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, choiceOpts, fml, nf, pick, retry, selGap, shuffle, text, wl, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { ceilExact, laplaceOk, progRel } from "./util-k12-k10";
import { aligned, choiceBal, edgeOk } from "./util-k12-k10a";
import { BETA_OF_Z, betaStr, ctxNoN, frac, mixMulti, pTexOf, qTexOf, relIntro, sitFor, tn, tt, zStr, fd, fx, type Draft, type Sit } from "./util-k12-k10b";

const mis = (value: number, message: string, why?: string, next?: string): Mistake => ({ value, message, ...(why ? { why } : {}), ...(next ? { next } : {}) });
const near = (a: number, b: number, d: number): boolean => roundDec(a, d) === roundDec(b, d);
const dec = (v: number, d: number): boolean => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-7;
const br = (lo: string, hi: string): string => `\\bigl[${lo}{;}\\,${hi}\\bigr]`;
const stripN = (t: string): string => t.replace(/\s*Man betrachtet \d+ [^.]*\./, "").trim();

// ===========================================================================
// prognrel-n-bestimmen

interface NB { z: number; r: number; t: number; n: number }
const NB1: NB[] = (() => {
  const out: NB[] = [];
  for (const z of [1, 2, 3]) for (const r of [0.05, 0.1, 0.02, 0.025, 0.04, 0.03, 0.01]) {
    const t = (z * 0.5) / r;
    if (Math.abs(t - Math.round(t)) > 1e-9 || t < 4) continue;
    const n = Math.round(t) ** 2;
    if (n <= 6000) out.push({ z, r, t: Math.round(t), n });
  }
  return out;
})();
const REICHT = ["Ja, das genügt.", "Nein, das genügt nicht."];
/** m in der Nähe von n: unterhalb oder oberhalb (50 : 50), nie gleich n und n − 1 */
function nearM(rng: Rng, n: number): { m: number; enough: boolean } {
  const below = rng() < 0.5;
  const f = pick(rng, [0.6, 0.7, 0.8, 0.9, 0.95]);
  const m = below ? Math.max(10, Math.floor((n * f) / 10) * 10) : Math.ceil((n / f) / 10) * 10 + 10;
  return { m: m === n ? m + 10 : m, enough: m >= n };
}
function nbS1(rng: Rng): Draft {
  const e = pick(rng, NB1);
  const s = ctxNoN(rng, 50)!;
  const beta = BETA_OF_Z[e.z];
  const { m, enough } = nearM(rng, e.n);
  const s1 = {
    ...step(`Bei Sicherheit ${betaStr(beta)} (z = ${zStr(e.z)}) und p = 0,5 soll der Radius höchstens ${tt(e.r)} sein. Es gilt z · 0,5 : √n ≤ r. Wie groß muss √n mindestens sein?`, [text("√n ≥ ", nf(e.t, { mistakes: [mis(e.n, "Das ist n selbst; gefragt ist zuerst √n.", "√n steht im Nenner der Ungleichung.", "Löse nach √n auf.")] }))],
      `z · 0,5 : √n ≤ ${tt(e.r)}: Wie bringst du √n allein auf eine Seite?`, `${e.t}`, [wl("Umstellen", "Aus z · 0,5 : √n ≤ r folgt √n ≥ z · 0,5 : r:", `\\sqrt{n}\\ge ${frac(`${tn(e.z)}\\cdot 0{,}5`, tn(e.r))}=${e.t}`)]),
    hintRetry: `z · 0,5 = ${tt(e.z)} · 0,5 = ${fd(e.z * 0.5, 2)}. Durch welche Zahl teilst du das?`,
  };
  const s2 = step("Wie groß muss n mindestens sein?", [text("n ≥ ", nf(e.n, { unit: "Versuche", mistakes: [mis(e.t, "Quadriere beide Seiten: n = (√n)².", "Aus √n ≥ ... wird n ≥ ...².", "Quadriere.")] }))],
    "Quadriere beide Seiten: n ist das Produkt aus 2 gleichen Faktoren √n.", `${e.n}`, [wl("Quadrieren", "Beide Seiten quadrieren:", `n\\ge ${e.t}^{2}=${e.n}`)]);
  const s3 = step(`Reichen ${m} Versuche?`, [choiceFixed(REICHT, [enough ? 0 : 1], { [enough ? 1 : 0]: enough ? `${m} ist mindestens so groß wie die Grenze aus dem zweiten Schritt.` : `${m} ist kleiner als die Grenze aus dem zweiten Schritt.` })],
    `Ist ${m} größer oder kleiner als der Mindestumfang aus Schritt 2?`, REICHT[enough ? 0 : 1], [wl("Vergleich", `${m} gegen ${e.n}:`, `${m}\\;${enough ? "\\ge" : "<"}\\;${e.n}`)]);
  return { intro: [text(s.lead)], steps: [s1, s2, s3], context: `n-bestimmen 1 ${s.id} ${e.z}/${e.r}` };
}
const NBP = [10, 12, 15, 18, 20, 22, 25, 28, 30, 32, 38, 40, 42, 45, 55, 60];
const NBZ = [1.64, 1.96, 2.58];
const NBR = [0.02, 0.025, 0.03, 0.04, 0.05];
function nbS2(rng: Rng): Draft {
  const { s, p, z, r, raw, n } = retry(() => {
    const p0 = pick(rng, NBP) / 100, z0 = pick(rng, NBZ), r0 = pick(rng, NBR);
    const rw = (z0 * z0 * p0 * (1 - p0)) / (r0 * r0);
    const s0 = ctxNoN(rng, Math.round(p0 * 100));
    if (!s0 || rw < 50 || rw > 5000 || !edgeOk(rw, 2, 0.1) || Math.abs(rw - Math.round(rw)) < 0.05) return null;
    return { s: s0, p: p0, z: z0, r: r0, raw: rw, n: ceilExact(z0, p0, r0) };
  });
  const beta = BETA_OF_Z[z], pq = roundDec(p * (1 - p), 4);
  const flip = rng() < 0.5;
  const frc = [`\\frac{`, nf(z, { decimal: true }), `\\cdot\\sqrt{`, nf(pq, { decimal: true }), `}}{\\sqrt{n}}`] as const;
  const f = flip ? fml([nf(r, { decimal: true }), selGap(["≤", "≥"], 1, { 0: "Ist der Radius höchstens so groß wie die Grenze r, steht der Bruch links von ≤." }), ...frc]) : fml([...frc, selGap(["≤", "≥"], 0, { 1: "Der Radius soll höchstens so groß sein: Bruch ≤ r." }), nf(r, { decimal: true })]);
  const s1 = step(`Der Radius soll bei Sicherheit ${betaStr(beta)} höchstens ${tt(r)} sein. Ergänze die Ungleichung: z · Wurzel aus p(1 − p) durch √n und die Grenze r.`, [f],
    `Der Bruch ist der Radius und wird mit größerem n kleiner. Was muss für ihn gelten, damit er höchstens ${tt(r)} ist?`, `z = ${zStr(z)}, p(1 − p) = ${tt(pq)}, r = ${tt(r)}`, [wl("Ungleichung", "Radius höchstens r:", `${frac(`${tn(z)}\\cdot\\sqrt{${tn(pq)}}`, "\\sqrt{n}")}\\le ${tn(r)}`)]);
  const s2 = {
    ...step("Löse nach n auf, ohne zu runden. Runde nur das Endergebnis auf zwei Dezimalen.", [text("n ≥ ", nf(raw, { round: 2, mistakes: [mis(roundDec(Math.sqrt(raw), 2), "Quadriere beide Seiten: n = (√n)².", "Zuerst ergibt sich √n.", "Quadriere.")] }))],
      "Zuerst √n, dann quadrieren: In 2 Schritten steht n allein.", `n ≥ ${fd(raw, 2)}`, [wl("Auflösen", "Nach √n umstellen, dann quadrieren:", aligned([`\\sqrt{n}\\ge ${frac(`${tn(z)}\\cdot\\sqrt{${tn(pq)}}`, tn(r))}`, `n\\ge\\left(${frac(`${tn(z)}\\cdot\\sqrt{${tn(pq)}}`, tn(r))}\\right)^{2}\\approx ${fx(raw, 2)}`]))]),
    hintRetry: `Zuerst ergibt sich √n ≈ ${fd(Math.sqrt(raw), 2)}. Was machst du damit?`,
  };
  const s3 = step("Wie viele Versuche braucht man mindestens?", [text("Mindestens ", nf(n, { unit: "Versuche", mistakes: [mis(n - 1, `Mit ${n - 1} Versuchen wird die Genauigkeit noch nicht erreicht.`, "Es muss aufgerundet werden, damit der Radius höchstens r ist.", "Runde auf."), mis(roundDec(raw, 0) === n ? n - 1 : roundDec(raw, 0), "Es muss aufgerundet werden, damit der Radius höchstens r ist.", "Eine Abrundung unterschreitet die geforderte Genauigkeit.", "Runde auf.")].filter((x, i, a) => x.value !== n && a.findIndex((y) => y.value === x.value) === i) }))],
    `Der berechnete Wert ist ${fd(raw, 2)} Versuche. Wie viele Versuche gibst du mindestens an?`, `${n} Versuche`, [wl("Aufrunden", "Der Umfang ist eine ganze Zahl und muss die Ungleichung erfüllen:", `n\\ge ${fx(raw, 2)}\\;\\Rightarrow\\;n=${n}`)]);
  const { m, enough } = nearM(rng, n);
  const s4 = step(`Reichen ${m} Versuche?`, [choiceFixed(REICHT, [enough ? 0 : 1], { [enough ? 1 : 0]: enough ? `${m} ist mindestens so groß wie der Mindestumfang.` : `${m} ist kleiner als der Mindestumfang.` })],
    `Vergleiche ${m} mit dem Mindestumfang aus Schritt 3.`, REICHT[enough ? 0 : 1], [wl("Vergleich", `${m} gegen ${n}:`, `${m}\\;${enough ? "\\ge" : "<"}\\;${n}`)]);
  return { intro: [text(s.lead)], steps: [s1, s2, s3, s4], context: `n-bestimmen 2 ${s.id} ${p}/${z}/${r}` };
}
const NBEXACT: [number, number][] = [[1.96, 0.02], [1.96, 0.028], [2.58, 0.03], [1.96, 0.035], [1.64, 0.02]];
function nbS3(rng: Rng): Draft {
  const a = retry(() => {
    const p0 = pick(rng, NBP) / 100, z0 = pick(rng, [1.64, 1.96, 2.58]), r0 = pick(rng, [0.01, 0.015, 0.02, 0.025, 0.03]);
    const rw = (z0 * z0 * p0 * (1 - p0)) / (r0 * r0);
    const s0 = ctxNoN(rng, Math.round(p0 * 100));
    return s0 && rw >= 200 && rw <= 9000 && Math.abs(rw - Math.round(rw)) >= 0.05 ? { s: s0, p: p0, z: z0, r: r0, raw: rw, n: ceilExact(z0, p0, r0) } : null;
  });
  const [zb, rb] = rng() < 0.5 ? pick(rng, NBEXACT) : [a.z, a.r];
  const nb = ceilExact(zb, 0.5, rb), rawb = (zb * zb * 0.25) / (rb * rb);
  const exactB = Math.abs(rawb - Math.round(rawb)) < 1e-6;
  const s = a.s;
  const pqA = roundDec(a.p * (1 - a.p), 4);
  const s1 = {
    ...step(`Der Anteil p soll mit der Sicherheit ${betaStr(BETA_OF_Z[a.z])} und einem Radius von höchstens ${tt(a.r)} geschätzt werden. Wie viele ${s.unit} muss man dafür mindestens betrachten?`, [text("Mindestens ", nf(a.n, { unit: s.unit, mistakes: [mis(a.n - 1, `Mit ${a.n - 1} wird die Genauigkeit noch nicht erreicht.`, "Es muss aufgerundet werden.", "Runde auf."), mis(roundDec(Math.sqrt(a.raw), 0), "Quadriere beide Seiten: n = (√n)².", "Zuerst ergibt sich √n.", "Quadriere.")].filter((x) => x.value !== a.n) }))],
      `Der Radius soll höchstens ${tt(a.r)} sein. Was setzt du für p(1 − p) ein?`, `${a.n}`, [wl("Mindestumfang", "Ungleichung nach n auflösen und aufrunden:", aligned([`n\\ge\\left(${frac(`${tn(a.z)}\\cdot\\sqrt{${tn(pqA)}}`, tn(a.r))}\\right)^{2}\\approx ${fx(a.raw, 2)}`, `n=${a.n}\\,\\text{${s.unit}}`]))]),
    hintRetry: `z · √(p(1 − p)) = ${tt(a.z)} · ${tt(roundDec(Math.sqrt(pqA), 3))} = ${tt(roundDec(a.z * Math.sqrt(pqA), 3))}. Teile das durch ${tt(a.r)}.`,
  };
  const { m, enough } = nearM(rng, a.n);
  const s2 = step(`Reichen ${m} ${s.unit}?`, [choiceFixed(REICHT, [enough ? 0 : 1], { [enough ? 1 : 0]: enough ? `${m} ist mindestens so groß wie der Mindestumfang.` : `${m} ist kleiner als der Mindestumfang.` })],
    `Vergleiche ${m} mit dem Mindestumfang aus Schritt 1.`, REICHT[enough ? 0 : 1], [wl("Vergleich", `${m} gegen ${a.n}:`, `${m}\\;${enough ? "\\ge" : "<"}\\;${a.n}`)]);
  const mi3: Mistake[] = exactB ? [mis(nb + 1, `Bei n = ${nb} ist der Radius genau ${tt(rb)}; das genügt.`, "Ist der Wert genau eine ganze Zahl, wird nicht weiter aufgerundet.", "Prüfe, ob die Rechnung glatt aufgeht.")] : [mis(nb - 1, `Mit ${nb - 1} wird die Genauigkeit noch nicht erreicht.`, "Es muss aufgerundet werden.", "Runde auf.")];
  const s3 = {
    ...step(`Man kennt p nicht. Mit welchem Umfang ist die Genauigkeit ${tt(rb)} bei Sicherheit ${betaStr(BETA_OF_Z[zb])} auch im schlechtesten Fall p = 0,5 sicher erreicht?`, [text("Mindestens ", nf(nb, { unit: s.unit, mistakes: mi3 }))],
      "Bei unbekanntem p: Für welches p zwischen 0 und 1 wird p(1 − p) am größten?", `${nb}`, [wl("Schlechtester Fall", "Mit p(1 − p) = 0,25:", aligned([`n\\ge\\left(${frac(`${tn(zb)}\\cdot 0{,}5`, tn(rb))}\\right)^{2}${exactB ? `=${tn(rawb)}` : `\\approx ${fx(rawb, 2)}`}`, `n=${nb}`]))]),
    hintRetry: `Im schlechtesten Fall steht 0,5 für p: ${tt(zb)} · 0,5 = ${tt(roundDec(zb * 0.5, 2))}. Teile das durch ${tt(rb)}.`,
  };
  const k = pick(rng, [2, 3, 4]);
  const frW = ["", "", "die Hälfte", "ein Drittel", "ein Viertel"][k];
  const mkO = (v: number, ok: boolean, msg?: string): MOpt => ({ text: v === 1 ? "bleibt gleich" : `wird mit ${v} multipliziert`, ok, ...(msg ? { msg } : {}) });
  const bads = [mkO(k, false, `Der Radius sinkt mit 1 : √n; mit nur ${k}-fachem n wird er nicht auf den ${k}. Teil kleiner.`), mkO(k * k + 1, false, "Der Faktor für n ist genau das Quadrat des Faktors für den Radius."), mkO(2 * k, false, "Der Faktor für n ist das Quadrat, nicht das Doppelte."), mkO(1, false, "n beeinflusst den Radius.")].filter((o) => o.text !== mkO(k * k, true).text);
  const s4 = step(`Der Radius soll auf ${frW} schrumpfen. Was geschieht mit dem nötigen Umfang n?`, [choiceBal(rng, mkO(k * k, true), bads, 3)], "Der Radius ist proportional zu 1 : √n.", mkO(k * k, true).text, [wl("Quadrat", `Der Radius sinkt wie 1 : √n; durch ${k} geteilt bedeutet n mit ${k * k} multiplizieren:`, `n=\\left(${frac("z\\cdot\\sqrt{p\\,(1-p)}", "r")}\\right)^{2}`)]);
  return { intro: [text(s.lead)], steps: [s1, s2, s3, s4], context: `n-bestimmen 3 ${s.id} ${a.p}/${a.z}/${a.r}` };
}
export const nBestimmenBlock: BlockDef = blk("prognrel-n-bestimmen", (level, rng) => (level === 1 ? nbS1(rng) : level === 2 ? nbS2(rng) : nbS3(rng)));

// ===========================================================================
// prognrel-vertraeglichkeit

const RULE_D = "Regel: Liegt h höchstens 2 · σ_rel von p entfernt, besteht kein Anlass zum Zweifel. Bei mehr als 2 bis 3 · σ_rel gibt es Anlass zum Zweifel, bei mehr als 3 · σ_rel Anlass zu starkem Zweifel.";
const DEG = ["kein Anlass zum Zweifel", "Anlass zum Zweifel", "Anlass zu starkem Zweifel"];
const degOf = (d: number): number => (d <= 2 ? 0 : d <= 3 ? 1 : 2);
const degMsg = (d: number): string => `Der Abstand von ${tt(roundDec(d, 1))} · σ_rel liegt ${d <= 2 ? "nicht über" : d <= 3 ? "zwischen" : "über"} den Schwellen 2 und 3.`;
const HNZ2 = (() => {
  const out: { n: number; pct: number; lo: number; hi: number; sg: number }[] = [];
  for (const pct of [10, 20, 25, 30, 40, 50]) for (let n = 25; n <= 1000; n++) {
    const mu = (n * pct) / 100, sg = Math.sqrt((n * pct * (100 - pct)) / 10000);
    if (!Number.isInteger(mu) || !Number.isInteger(sg) || sg <= 3) continue;
    const lo = mu - 2 * sg, hi = mu + 2 * sg;
    if (lo > 0 && hi < n && dec(lo / n, 3) && dec(hi / n, 3)) out.push({ n, pct, lo: lo / n, hi: hi / n, sg });
  }
  return out;
})();
function vtS1(rng: Rng): Draft {
  const { e, s, inside, h, X } = retry(() => {
    const e0 = pick(rng, HNZ2), p = e0.pct / 100;
    const s0 = sitFor(rng, e0.n, p);
    if (!s0) return null;
    const ins = rng() < 0.5, r = e0.hi - p;
    const u = ins ? (rng() * 1.6 - 0.8) * r : (rng() < 0.5 ? -1 : 1) * (1.2 + rng() * 0.8) * r;
    const hh = roundDec(p + u, 3), XX = hh * e0.n;
    if (Math.abs(XX - Math.round(XX)) > 1e-6 || Math.abs(hh - e0.lo) < 0.004 || Math.abs(hh - e0.hi) < 0.004 || hh <= 0 || hh >= 1) return null;
    const real = hh >= e0.lo - 1e-9 && hh <= e0.hi + 1e-9;
    return real === ins ? { e: e0, s: s0, inside: ins, h: hh, X: Math.round(XX) } : null;
  });
  const lo = roundDec(e.lo, 3), hi = roundDec(e.hi, 3);
  const s1 = step(`In einer Stichprobe vom Umfang ${e.n} gab es X = ${X} Treffer. Bestimme h.`, [text("h = ", nf(h, { decimal: true, mistakes: [mis(X, "h ist ein Anteil: Teile die Trefferzahl durch n.", "h = X : n.", "Teile durch n.")] }))],
    `X = ${X} Treffer bei ${e.n} Versuchen. Durch welche Zahl teilst du?`, tt(h), [wl("Relative Häufigkeit", "Anzahl der Treffer durch Umfang:", `h=${frac(X, e.n)}=${tn(h)}`)]);
  const opts = ["Ja, h liegt im Intervall.", "Nein, h liegt nicht im Intervall."];
  const s2 = step(`Das Prognoseintervall zur Sicherheit 95,4 % ist [${tt(lo)}; ${tt(hi)}]. Liegt h im Intervall?`, [choiceFixed(opts, [inside ? 0 : 1], { [inside ? 1 : 0]: inside ? `${tt(h)} liegt zwischen ${tt(lo)} und ${tt(hi)}.` : `${tt(h)} liegt ${h < lo ? "unter" : "über"} dem Intervall.` })],
    `Wo liegt dein h im Vergleich zu ${tt(lo)} und ${tt(hi)}?`, opts[inside ? 0 : 1], [wl("Vergleich", `${tt(h)} gegen das Intervall:`, `${tn(lo)}\\le ${tn(h)}\\le ${tn(hi)}\\;${inside ? "\\text{ist erfüllt}" : "\\text{ist nicht erfüllt}"}`)]);
  const fo = ["Kein Anlass, an p zu zweifeln.", "Es besteht Anlass, p zu bezweifeln."];
  const s3 = step("Was folgt daraus für die Angabe p?", [choiceFixed(fo, [inside ? 0 : 1], { [inside ? 1 : 0]: inside ? "Liegt h im Intervall, spricht das Ergebnis nicht gegen p." : "Liegt h außerhalb des Intervalls, ist es bei diesem p selten." })],
    `${inside ? "h liegt im 95,4-%-Intervall." : "h liegt außerhalb des 95,4-%-Intervalls."} Spricht das für oder gegen die Annahme p?`, fo[inside ? 0 : 1], [wl("Folgerung", inside ? "h liegt im Intervall: kein Anlass zum Zweifel." : "h liegt außerhalb des Intervalls: Anlass zum Zweifel.")]);
  return { intro: [text(relIntro(s))], steps: [s1, s2, s3], context: `vertraeglichkeit 1 ${s.id} ${e.n}/${e.pct} ${inside ? "i" : "o"}` };
}
const VP = [4, 5, 6, 8, 10, 12, 15, 18, 20, 22, 25, 28, 30, 32, 38, 40, 42, 45];
function pickD(rng: Rng): { s: Sit; n: number; p: number; X: number; h: number; d: number; sr: number } {
  return retry(() => {
    const p = pick(rng, VP) / 100, n = 100 + 25 * Math.floor(rng() * 33);
    const s = sitFor(rng, n, p, false);
    if (!s || !laplaceOk(n, p) || Math.sqrt(n * p * (1 - p)) < 3.2) return null;
    const sr = Math.sqrt((p * (1 - p)) / n);
    const dT = 0.3 + rng() * 3.5;
    const X = Math.round(n * (p + (rng() < 0.5 ? 1 : -1) * dT * sr));
    const h = X / n, d = Math.abs(h - p) / sr;
    if (X <= 0 || X >= n || d < 0.3 || Math.abs(d - 2) < 0.12 || Math.abs(d - 3) < 0.12 || !dec(h, 3)) return null;
    return { s, n, p, X, h, d, sr };
  });
}
function vtS2(rng: Rng): Draft {
  const { s, n, p, X, h, d } = pickD(rng);
  const pi = progRel(p, n, 2);
  if (!edgeOk(pi.lo, 3, 0.1) || !edgeOk(pi.hi, 3, 0.1)) return vtS2(rng);
  const inside = h >= pi.lo && h <= pi.hi, pT = pTexOf(s), qT = qTexOf(s);
  const s1 = step("Bestimme das Prognoseintervall für h zur Sicherheit 95,4 % (z = 2). Runde auf drei Dezimalen.", [text("von ", nf(pi.lo, { round: 3, mistakes: [mis(roundDec(p - 2 * Math.sqrt((h * (1 - h)) / n), 3), "Unter der Wurzel steht die angenommene Wahrscheinlichkeit p, nicht h.", "Das Prognoseintervall gehört zu p.", "Setze p unter die Wurzel.")].filter((x) => !near(x.value, pi.lo, 3)) }), " bis ", nf(pi.hi, { round: 3, mistakes: [mis(roundDec(p + 2 * Math.sqrt((h * (1 - h)) / n), 3), "Unter der Wurzel steht die angenommene Wahrscheinlichkeit p, nicht h.", "Das Prognoseintervall gehört zu p.", "Setze p unter die Wurzel.")].filter((x) => !near(x.value, pi.hi, 3)) }))],
    `p = ${tt(roundDec(p * 100, 6))} %, n = ${n}. Was ergibt p(1 − p) : n unter der Wurzel?`, `von ${fd(pi.lo, 3)} bis ${fd(pi.hi, 3)}`, [wl("Prognoseintervall", "p ± z · Wurzel aus p(1 − p) : n mit z = 2:", aligned([`r=2\\cdot\\sqrt{${frac(`${pT}\\cdot ${qT}`, n)}}\\approx ${fx(pi.r, 4)}`, `${br("p-r", "p+r")}\\approx ${br(fx(pi.lo, 3), fx(pi.hi, 3))}`]))]);
  const opts = ["Ja, h liegt im Intervall.", "Nein, h liegt nicht im Intervall."];
  const s2 = step(`In der Stichprobe gab es X = ${X} Treffer, also h = ${tt(h)}. Liegt h im Intervall?`, [choiceFixed(opts, [inside ? 0 : 1], { [inside ? 1 : 0]: inside ? `${tt(h)} liegt zwischen den Grenzen.` : `${tt(h)} liegt ${h < pi.lo ? "unter" : "über"} dem Intervall.` })],
    `h = ${tt(h)}. Zwischen welchen Grenzen aus Schritt 1 liegt dieser Wert?`, opts[inside ? 0 : 1], [wl("Vergleich", `h gegen das Intervall:`, `${tn(h)}\\;${inside ? "\\in" : "\\notin"}\\;${br(fx(pi.lo, 3), fx(pi.hi, 3))}`)]);
  const di = degOf(d);
  const s3 = step(`Der Abstand von h zu p beträgt ${tt(roundDec(d, 1))} · σ_rel. Wie ist das zu beurteilen?`, [choiceFixed(DEG, [di], Object.fromEntries([0, 1, 2].filter((i) => i !== di).map((i) => [i, degMsg(d)])))],
    `Der Abstand ist ${tt(roundDec(d, 1))} · σ_rel. Welche Schwelle 2 oder 3 ist als Nächstes zu prüfen?`, DEG[di], [wl("Beurteilung", `d = ${tt(roundDec(d, 1))}:`, `d\\approx ${fx(d, 1)}\\;\\Rightarrow\\;\\text{${DEG[di]}}`)]);
  return { intro: [text(relIntro(s)), text(RULE_D)], steps: [s1, s2, s3], context: `vertraeglichkeit 2 ${s.id} ${DEG[di]}` };
}
function vtS3(rng: Rng): Draft {
  const bands: [number, number][] = [[0.3, 1.8], [2.15, 2.85], [3.15, 4.4]];
  const { base, Xs, hs, ds } = retry(() => {
    const b0 = pickD(rng);
    const kinds0 = [0, 1, 2].map(() => Math.floor(rng() * 3));
    if (new Set(kinds0).size < 2 || !edgeOk(b0.sr, 3, 0.1)) return null;
    const xs: number[] = [];
    for (const k of kinds0) {
      let found: number | null = null;
      for (let t = 0; t < 60 && found === null; t++) {
        const dT = bands[k][0] + rng() * (bands[k][1] - bands[k][0]), sign = rng() < 0.5 ? 1 : -1;
        const X = Math.round(b0.n * (b0.p + sign * dT * b0.sr)), h = X / b0.n, d = Math.abs(h - b0.p) / b0.sr;
        if (X > 0 && X < b0.n && d >= bands[k][0] && d <= bands[k][1] && dec(h, 3) && Math.abs(d - 2) > 0.12 && Math.abs(d - 3) > 0.12 && !xs.includes(X)) found = X;
      }
      if (found === null) return null;
      xs.push(found);
    }
    const h0 = xs.map((x) => x / b0.n), d0 = h0.map((h) => Math.abs(h - b0.p) / b0.sr);
    return edgeOk(d0[0], 1, 0.1) && near(Math.abs(h0[0] - b0.p) / roundDec(b0.sr, 3), d0[0], 1) ? { base: b0, Xs: xs, hs: h0, ds: d0 } : null;
  });
  const { s, n, p, sr } = base;
  void Xs;
  const sg = Math.sqrt(n * p * (1 - p));
  void sg;
  const pT = pTexOf(s), qT = qTexOf(s);
  const s1 = {
    ...step(`Bestimme σ_rel = Wurzel aus p(1 − p) : n für p = ${tt(p)} und n = ${n}. Runde auf drei Dezimalen.`, [text("σ_rel = ", nf(sr, { round: 3, mistakes: [mis(roundDec(Math.sqrt(n * p * (1 - p)), 3), "Das ist σ der Trefferzahl; für die relative Häufigkeit wird durch n geteilt.", "σ_rel = σ : n.", "Teile durch n.")].filter((x) => !near(x.value, sr, 3)) }))],
      `Setze p = ${tt(p)} und n = ${n} ein: Welche Rechnung steht unter der Wurzel?`, `σ_rel ≈ ${fd(sr, 3)}`, [wl("Standardabweichung", "Wurzel aus p(1 − p) : n:", `\\sigma_{rel}=\\sqrt{${frac(`${pT}\\cdot ${qT}`, n)}}\\approx ${fx(sr, 3)}`)]),
    hintRetry: `p · (1 − p) = ${tt(p)} · ${tt(roundDec(1 - p, 2))} = ${tt(roundDec(p * (1 - p), 4))}. Teile das durch ${n}.`,
  };
  const s2 = {
    ...step(`In einer Stichprobe ist h = ${tt(hs[0])}. Wie viele σ_rel liegt h von p entfernt? Rechne mit dem ungerundeten σ_rel und runde auf eine Dezimale.`, [text("d = ", nf(ds[0], { round: 1, mistakes: [mis(roundDec(Math.abs(hs[0] - p), 3), "Das ist der Abstand in Prozentpunkten; gesucht ist er in σ_rel.", "d = |h − p| : σ_rel.", "Teile durch σ_rel.")] }))],
      `h = ${tt(hs[0])}: Welche Strecke teilst du durch σ_rel?`, `d ≈ ${fd(ds[0], 1)}`, [wl("Abstand", "Abstand von h zu p, gemessen in σ_rel:", `d=${frac("|h-p|", "\\sigma_{rel}")}=${frac(`${tn(roundDec(Math.abs(hs[0] - p), 4))}`, fx(sr, 4))}\\approx ${fx(ds[0], 1)}`)]),
    hintRetry: `h liegt ${tt(roundDec(Math.abs(hs[0] - p), 3))} von p entfernt. Wie viele σ_rel sind das?`,
  };
  const right = DEG;
  const ans = ds.map((d) => degOf(d));
  const mm = hs.flatMap((_h, i) => [0, 1, 2].filter((j) => j !== ans[i]).map((j) => ({ left: i, right: j, message: `Der Abstand ${tt(roundDec(ds[i], 1))} · σ_rel liegt ${ds[i] <= 2 ? "nicht über 2" : ds[i] <= 3 ? "zwischen 2 und 3" : "über 3"}.` })));
  const s3 = step("Ordne jeder Beobachtung die Beurteilung zu.", [{ t: "match", left: hs.map((h) => `h = ${tt(h)}`), right: [...right], answer: ans, mistakes: mm }], `Für h = ${tt(hs[0])}: Vergleiche den Abstand zu p mit 2 und 3.`, hs.map((h, i) => `h = ${tt(h)}: ${right[ans[i]]}`).join("; "),
    [wl("Beurteilung", "Abstände in σ_rel:", aligned(hs.map((h, i) => `h=${tn(h)}\\colon\\ d\\approx ${fx(ds[i], 1)}`)))]);
  const POOL: { t: string; ok: boolean; msg: string }[] = [
    { t: "Liegt h höchstens 2 · σ_rel von p entfernt, besteht kein Anlass zum Zweifel an p.", ok: true, msg: "Nach der Regel besteht dann kein Anlass zum Zweifel." },
    { t: "Liegt h mehr als 3 · σ_rel von p entfernt, besteht starker Zweifel an p.", ok: true, msg: "Nach der Regel besteht dann starker Zweifel." },
    { t: "Ein h außerhalb des 68,3 %-Intervalls ist noch kein Grund, an p zu zweifeln.", ok: true, msg: "Nach der Regel beginnt der Zweifel erst bei mehr als 2 · σ_rel." },
    { t: "Je größer d, desto stärker der Zweifel an p.", ok: true, msg: "Ein größerer Abstand macht den beobachteten Wert unwahrscheinlicher." },
    { t: "Schon bei d = 1,2 besteht Anlass, an p zu zweifeln.", ok: false, msg: "Bis 2 · σ_rel liegt h im üblichen Schwankungsbereich." },
    { t: "Bei d = 2,5 besteht kein Anlass zum Zweifel.", ok: false, msg: "Zwischen 2 und 3 · σ_rel beginnt der Zweifel." },
    { t: "Bei d = 3,4 besteht nur leichter Zweifel.", ok: false, msg: "Über 3 · σ_rel besteht starker Zweifel." },
    { t: "Liegt h genau bei p, besteht starker Zweifel an p.", ok: false, msg: "Dann ist der Abstand 0; es besteht kein Anlass zum Zweifel." },
  ];
  const st = pick(rng, POOL);
  const s4 = step(`Beurteile die Aussage: „${st.t}“`, [choiceFixed(["richtig", "falsch"], [st.ok ? 0 : 1], { [st.ok ? 1 : 0]: st.msg })], "Welche Schwelle 2 oder 3 · σ_rel entscheidet über die Aussage?", st.ok ? "richtig" : "falsch", [wl("Regel", "Schwellen für d:", aligned([`d\\le 2&\\colon\\ \\text{kein Anlass zum Zweifel}`, `2<d\\le 3&\\colon\\ \\text{Anlass zum Zweifel}`, `d>3&\\colon\\ \\text{Anlass zu starkem Zweifel}`]))]);
  return { intro: [text(relIntro(s)), text(RULE_D)], steps: [s1, s2, s3, s4], context: `vertraeglichkeit 3 ${s.id} ${ans.join("")}` };
}
export const vertraeglichkeitBlock: BlockDef = blk("prognrel-vertraeglichkeit", (level, rng) => (level === 1 ? vtS1(rng) : level === 2 ? vtS2(rng) : vtS3(rng)));

// ===========================================================================
// prognrel-deuten

interface DS { t: (b: string) => string; ok: boolean; msg: string }
const DPOOL: DS[] = [
  { t: (b) => `Bei vielen Stichproben liegt h in etwa ${b} von 1000 Stichproben im Prognoseintervall.`, ok: true, msg: "Das ist die Bedeutung der Sicherheitswahrscheinlichkeit." },
  { t: () => "Je größer n, desto schmaler ist das Prognoseintervall.", ok: true, msg: "Der Radius ist proportional zu 1 : √n." },
  { t: () => "Mit wachsendem n liegt h meistens näher bei p.", ok: true, msg: "Die Streuung der relativen Häufigkeit nimmt mit 1 : √n ab." },
  { t: () => "Ein h außerhalb des Intervalls ist selten, aber möglich.", ok: true, msg: "Das Intervall gilt nur mit der Wahrscheinlichkeit β." },
  { t: () => "Das Intervall wird breiter, wenn man β erhöht.", ok: true, msg: "Ein größeres β verlangt ein größeres z." },
  { t: () => "Die nächste Stichprobe liegt sicher im Intervall.", ok: false, msg: "Sicher ist nur eine Wahrscheinlichkeit, nie das einzelne Ergebnis." },
  { t: () => "Liegt h außerhalb des Intervalls, dann ist die Stichprobe fehlerhaft.", ok: false, msg: "Auch außerhalb zu liegen ist möglich, nur selten." },
  { t: () => "Bei größerem n wird das Prognoseintervall breiter.", ok: false, msg: "Der Radius sinkt mit 1 : √n." },
  { t: () => "Das Prognoseintervall gibt an, wo die Wahrscheinlichkeit p liegt.", ok: false, msg: "p ist gegeben; das Intervall beschreibt, wo h liegt." },
  { t: (b) => `In etwa ${b} von 1000 Stichproben ist h genau gleich p.`, ok: false, msg: "h ist nur selten genau p; das Intervall beschreibt einen Bereich." },
  { t: () => "Bei einer Verdopplung von n halbiert sich der Radius.", ok: false, msg: "Er halbiert sich erst bei vierfachem n." },
];
function dnS1(rng: Rng): Draft {
  const { e, s, row, pi } = retry(() => {
    const x = pick(rng, HNZ2), r0 = pick(rng, [{ z: 1, beta: 68.3 }, { z: 1.64, beta: 90 }, { z: 1.96, beta: 95 }, { z: 2, beta: 95.4 }, { z: 2.58, beta: 99 }]);
    const s0 = sitFor(rng, x.n, x.pct / 100);
    const p0 = progRel(x.pct / 100, x.n, r0.z);
    return s0 && p0.lo > 0.004 ? { e: x, s: s0, row: r0, pi: p0 } : null;
  });
  const beta = row.beta, b1000 = Math.round(beta * 10);
  const ok: MOpt = { text: `Von 1000 Stichproben vom Umfang ${e.n} liegt h in etwa ${b1000} im Intervall.`, ok: true };
  const bads: MOpt[] = [
    { text: `Von 1000 Stichproben vom Umfang ${e.n} liegt h in jeder einzelnen im Intervall.`, ok: false, msg: "Das Intervall gilt nur mit der Wahrscheinlichkeit β, nicht immer." },
    { text: `Von 1000 Stichproben vom Umfang ${e.n} ist h in etwa ${b1000} genau gleich p.`, ok: false, msg: "h ist nur selten genau p; das Intervall beschreibt einen Bereich." },
    { text: `Mit der Sicherheit ${betaStr(beta)} liegt die Wahrscheinlichkeit p im Intervall.`, ok: false, msg: "p ist festgelegt; das Intervall beschreibt, wo h liegt." },
    { text: `Von 1000 Stichproben vom Umfang ${e.n} liegt h nur in etwa ${1000 - b1000} im Intervall.`, ok: false, msg: "Das wäre der Anteil der Stichproben außerhalb des Intervalls." },
    { text: `Die nächste Stichprobe vom Umfang ${e.n} liegt sicher im Intervall.`, ok: false, msg: "Sicher ist nur eine Wahrscheinlichkeit, nie das einzelne Ergebnis." },
    { text: "Das Intervall zeigt, dass p wahrscheinlich nicht der angegebene Wert ist.", ok: false, msg: "Das Intervall wird unter der Annahme berechnet, dass p stimmt." },
  ];
  const s1 = step(`Zur Sicherheit ${betaStr(beta)} ist das Prognoseintervall für h gleich [${tt(roundDec(pi.lo, 3))}; ${tt(roundDec(pi.hi, 3))}]. Was bedeutet das?`, [choiceBal(rng, ok, bads)], `Das Intervall ist [${tt(roundDec(pi.lo, 3))}; ${tt(roundDec(pi.hi, 3))}]. Was bedeutet es für h bei 1000 Stichproben?`, ok.text, [wl("Bedeutung", `Das Prognoseintervall gilt mit der Wahrscheinlichkeit ${tt(beta)} %:`, `P(h\\in I)\\approx ${tn(beta / 100)}`)]);
  return { intro: [text(stripN(relIntro(s)))], steps: [s1], context: `deuten 1 ${s.id}` };
}
function dnS2(rng: Rng): Draft {
  const beta = pick(rng, [68.3, 90, 95.4, 99]), b = String(Math.round(beta * 10));
  const trues = DPOOL.filter((x) => x.ok), falses = DPOOL.filter((x) => !x.ok);
  const nT = pick(rng, [1, 2]);
  const chosen = shuffle(rng, [...shuffle(rng, trues).slice(0, nT), ...shuffle(rng, falses).slice(0, 3 - nT)]);
  const right = ["richtig", "falsch"];
  const ans = chosen.map((c) => (c.ok ? 0 : 1));
  const mm = chosen.map((c, i) => ({ left: i, right: c.ok ? 1 : 0, message: c.msg }));
  const s1 = step("Ordne jeder Aussage zu, ob sie richtig oder falsch ist.", [{ t: "match", left: chosen.map((c) => c.t(b)), right, answer: ans, mistakes: mm }], "Geht es in jeder Aussage um eine einzelne Stichprobe oder um viele? Suche außerdem Wörter wie „sicher“, „genau“, „selten“ sowie n, β und p.", chosen.map((c) => `${c.t(b)} → ${c.ok ? "richtig" : "falsch"}`).join(" | "),
    [wl("Deuten", `Prognoseintervall zur Sicherheit ${tt(beta)} %: Es sagt etwas darüber, wo h bei vielen Stichproben liegt.`)]);
  const CLAIMS: { c: string; ok: boolean; reasons: { t: string; ok: boolean; msg: string }[] }[] = [
    { c: "Bei sehr langen Serien entfernt sich h immer weiter von p.", ok: false, reasons: [{ t: "Der Radius sinkt mit 1 : √n, also liegt h meist näher bei p.", ok: true, msg: "" }, { t: "p ändert sich mit der Länge der Serie.", ok: false, msg: "p ist eine feste Zahl." }, { t: "Bei langen Serien wird die Streuung der relativen Häufigkeit immer größer.", ok: false, msg: "Der Radius sinkt mit 1 : √n." }, { t: "Das Gesetz der großen Zahlen gilt nur für kurze Serien.", ok: false, msg: "Gerade für lange Serien gilt es." }, { t: "Das Intervall wird breiter, weil n im Zähler steht.", ok: false, msg: "n steht unter der Wurzel im Nenner." }] },
    { c: "Wird n vervierfacht, halbiert sich der Radius des Prognoseintervalls.", ok: true, reasons: [{ t: "Der Radius ist proportional zu 1 : √n, und √4 ist 2.", ok: true, msg: "" }, { t: "Der Radius ist proportional zu 1 : n, also gilt der Faktor 4.", ok: false, msg: "Unter der Wurzel steht n; der Radius sinkt wie 1 : √n." }, { t: "Der Radius hängt gar nicht von n ab.", ok: false, msg: "n steht im Nenner unter der Wurzel." }, { t: "Der Radius ist proportional zu √n und wächst daher mit n an.", ok: false, msg: "Der Radius sinkt mit größerem n." }, { t: "Beim Vervierfachen verdoppelt sich der Radius, weil n im Zähler steht.", ok: false, msg: "n steht im Nenner." }] },
    { c: "Wird n verdoppelt, halbiert sich der Radius des Prognoseintervalls.", ok: false, reasons: [{ t: "Der Radius sinkt wie 1 : √n; bei doppeltem n bleiben etwa 71 %.", ok: true, msg: "" }, { t: "Der Radius sinkt wie 1 : n, also halbiert sich der Radius.", ok: false, msg: "Unter der Wurzel steht n." }, { t: "Der Radius wächst mit n.", ok: false, msg: "Er sinkt mit wachsendem n." }, { t: "Der Radius ändert sich bei doppeltem n überhaupt nicht.", ok: false, msg: "n steht im Nenner." }, { t: "Der Radius wird bei doppeltem n genau doppelt so groß, weil n im Nenner steht.", ok: false, msg: "Ein größeres n im Nenner verkleinert den Radius." }] },
    { c: "Je größer die Sicherheit β, desto breiter ist das Prognoseintervall.", ok: true, reasons: [{ t: "Ein größeres β verlangt ein größeres z, und z ist ein Faktor im Radius.", ok: true, msg: "" }, { t: "Ein größeres β ändert nur p.", ok: false, msg: "p ist unabhängig von β." }, { t: "Ein größeres β verkleinert z, deshalb wird der Radius kleiner.", ok: false, msg: "Zu größerem β gehört größeres z." }, { t: "β hat keinen Einfluss auf den Radius der Prognoseintervalle.", ok: false, msg: "Der Radius ist z mal Wurzel aus p(1 − p) : n." }, { t: "Ein größeres β verändert n, nicht aber den Radius.", ok: false, msg: "β bestimmt z, und z steht im Radius." }] },
  ];
  const cl = pick(rng, CLAIMS);
  const s2 = step(`Eine Schülerin sagt: „${cl.c}“ Stimmt das?`, [choiceFixed(["richtig", "falsch"], [cl.ok ? 0 : 1], { [cl.ok ? 1 : 0]: cl.ok ? "Die Aussage trifft zu; prüfe die Begründung am Radius." : "Die Aussage trifft nicht zu; prüfe sie am Radius." })], "Der Radius ist z · Wurzel aus p(1 − p) : n.", cl.ok ? "richtig" : "falsch", [wl("Radius", "Radius des Prognoseintervalls:", `r=z\\cdot\\sqrt{${frac("p\\,(1-p)", "n")}}`)]);
  const okR = cl.reasons.find((r) => r.ok)!;
  const s3 = step("Welche Begründung passt?", [choiceBal(rng, { text: okR.t, ok: true }, cl.reasons.filter((r) => !r.ok).map((r) => ({ text: r.t, ok: false, msg: r.msg })), 3)], `Bei β = ${tt(beta)} %: Wo steht z im Radius, wo n?`, okR.t, [wl("Begründung", okR.t)]);
  return { intro: [text(`Ein Prognoseintervall für relative Häufigkeiten gilt für Stichproben vom Umfang n, hier zur Sicherheit β = ${tt(beta)} %.`)], steps: [s1, s2, s3], context: `deuten 2 ${chosen.map((c) => (c.ok ? 1 : 0)).join("")} ${cl.ok ? "w" : "f"}` };
}
const DIAG: { s: string; ok: string; bad: [string, string][] }[] = [
  { s: "Mit 95,4 % Wahrscheinlichkeit verlässt der Graph der relativen Häufigkeit den Trichter nie.", ok: "Die Aussage gilt für ein festes n, nicht für den ganzen Verlauf der Serie.", bad: [["Der Trichter gehört zu p und nicht zur relativen Häufigkeit.", "Der Trichter beschreibt das Prognoseintervall der relativen Häufigkeit."], ["Für β = 95,4 % ist der Wert z = 2 hier falsch gewählt.", "95,4 % gehört zu z = 2, das ist in Ordnung."], ["Der Graph bleibt wegen des Gesetzes der großen Zahlen immer außerhalb des Trichters.", "Der Graph liegt meist innerhalb des Trichters."]] },
  { s: "Bei p = 0,5 liegt jede Serie von 100 Würfen im Intervall [0,4; 0,6].", ok: "Das Intervall gilt nur mit der Wahrscheinlichkeit β, nicht für jede Serie.", bad: [["Das Intervall ist für p = 0,5 mit 100 Würfen zu eng gewählt.", "Die Grenzen sind für 95,4 % richtig, nur die Aussage „jede“ ist falsch."], ["Das Intervall gehört zur Trefferzahl, nicht zum Anteil h.", "Dieses Intervall gehört zum Anteil."], ["Man müsste die Grenzen noch durch n dividieren, weil sie sonst in Trefferzahlen angegeben sind.", "Das ist bereits geschehen; sonst stünden Zahlen über 1 da."]] },
  { s: "Nach 1000 Würfen liegt der Anteil sicher genau bei p.", ok: "Der Anteil liegt nur sehr wahrscheinlich nahe bei p, genau gleich ist er selten.", bad: [["Nach 1000 Würfen gilt das Gesetz der großen Zahlen noch nicht.", "Es gilt, aber es sagt nur etwas über Nähe."], ["Der Anteil liegt nach 1000 Würfen immer außerhalb des Intervalls.", "Er liegt meist darin."], ["Bei jeder Serienlänge ist der Anteil genau gleich p.", "h schwankt stets."], ["Bei 1000 Würfen ist der Anteil genau gleich p, weil das Gesetz der großen Zahlen exakt gilt.", "Das Gesetz der großen Zahlen sagt nur, dass h meist nahe bei p liegt."]] },
  { s: "Das 95,4 %-Intervall gilt für jede einzelne Stichprobe.", ok: "Es sagt nur etwas über viele Stichproben, eine einzelne kann außerhalb liegen.", bad: [["Es gilt nur für sehr kleine Stichproben.", "Es gilt für Stichproben jeder Größe, wenn σ > 3 ist."], ["Das Intervall müsste für 99 % berechnet werden.", "Die Sicherheit ist frei wählbar; der Fehler liegt woanders."], ["Es gilt nur für die Trefferzahl, nicht für den Anteil h.", "Es gibt Intervalle für beide."], ["Man muss es für jede Stichprobe neu mit h statt p berechnen, damit es stimmt.", "Das Prognoseintervall wird mit p berechnet."], ["Es gilt nur für die Trefferzahl und muss für den Anteil h mit anderen Grenzen neu berechnet werden.", "Es gibt das Intervall für den Anteil, es wurde mit den richtigen Grenzen gerechnet."]] },
  { s: "Weil h außerhalb des Intervalls liegt, ist p bewiesen falsch.", ok: "Ein Wert außerhalb ist selten, aber möglich; es entsteht nur Anlass zum Zweifel.", bad: [["Außerhalb liegende Werte gibt es bei richtigem p nie.", "Sie sind selten, aber möglich."], ["Das Intervall hätte für die Trefferzahl berechnet werden müssen.", "Das Intervall gilt für den Anteil und ist dort richtig."], ["Intervalle können p nie beweisen, aber auch keinen Zweifel begründen.", "Intervalle liefern Hinweise, keine Beweise."], ["Liegt h außerhalb, muss man das Intervall mit dem Wert von h noch einmal neu berechnen.", "Das Intervall wird mit p berechnet, nicht mit h."]] },
  { s: "Wenn man n verdoppelt, ist der Radius nur noch halb so groß.", ok: "Der Radius sinkt wie 1 : √n; er halbiert sich erst bei vierfachem n.", bad: [["Der Radius wächst mit n.", "Er sinkt mit wachsendem n."], ["Der Radius hängt nicht von n ab, sondern nur von p.", "n steht im Nenner unter der Wurzel."], ["Der Radius sinkt wie 1 : n, also stimmt die Rechnung der Aussage.", "Unter der Wurzel steht n; der Radius sinkt wie 1 : √n."], ["Bei doppeltem n verdoppelt sich der Radius, weil n im Nenner unter der Wurzel steht.", "Ein größeres n im Nenner verkleinert den Radius."]] },
];
function dnS3(rng: Rng): Draft {
  const dg = pick(rng, DIAG);
  const s1 = step(`Was ist an dieser Aussage falsch? „${dg.s}“`, [choiceBal(rng, { text: dg.ok, ok: true }, dg.bad.map(([t, m]) => ({ text: t, ok: false, msg: m })), 3)], "Prüfe die Aussage in 2 Fällen: eine einzelne Stichprobe und viele Stichproben.", dg.ok, [wl("Korrektur", dg.ok)]);
  const A = pick(rng, DPOOL), B = pick(rng, DPOOL.filter((x) => x !== A));
  const beta = "954";
  const optsW = ["nur A", "nur B", "beide", "keine"];
  const idx = A.ok && B.ok ? 2 : A.ok ? 0 : B.ok ? 1 : 3;
  const wmsg: Record<number, string> = {};
  [0, 1, 2, 3].filter((i) => i !== idx).forEach((i) => { wmsg[i] = i === 3 ? "Mindestens eine der beiden Aussagen trifft zu." : i === 2 ? "Prüfe jede Aussage einzeln: Nicht beide stimmen." : `Prüfe die Aussage von ${i === 0 ? "A" : "B"} noch einmal.`; });
  const s2 = step(`Zwei Schüler diskutieren über das 95,4 %-Intervall. A: „${A.t(beta)}“ B: „${B.t(beta)}“ Welche der beiden Aussagen stimmt?`, [choiceFixed(optsW, [idx], wmsg)], "Vergleiche A und B mit der Bedeutung von β = 95,4 %: Wo geht es um viele Stichproben, wo um eine?", optsW[idx], [wl("Prüfen", `A: ${A.ok ? A.msg : "falsch. " + A.msg}`), wl("Prüfen", `B: ${B.ok ? B.msg : "falsch. " + B.msg}`)]);
  const nT = pick(rng, [1, 2, 3]);
  const mx = mixMulti(rng, DPOOL.filter((x) => x.ok).map((x) => ({ text: x.t(beta), ok: true })), DPOOL.filter((x) => !x.ok).map((x) => ({ text: x.t(beta), ok: false, msg: x.msg })), nT, 4 - nT);
  const s3 = step("Welche Aussagen folgen aus dem Prognoseintervall? Mehrere Antworten sind möglich.", [mx.content], "Welche Aussagen gelten für viele Stichproben, welche beschreiben die Breite bei größerem n?", mx.rights.join(" | "), [wl("Deuten", "Das Prognoseintervall beschreibt, wo h bei vielen Stichproben liegt:", `P(h\\in I_{\\beta})\\approx\\beta`)]);
  void Math;
  return { intro: [text("Es geht um die Bedeutung von Prognoseintervallen für relative Häufigkeiten.")], steps: [s1, s2, s3], context: `deuten 3 ${idx}` };
}
export const deutenBlock: BlockDef = blk("prognrel-deuten", (level, rng) => (level === 1 ? dnS1(rng) : level === 2 ? dnS2(rng) : dnS3(rng)));
void choiceOpts; void fx;
export type { Content };
