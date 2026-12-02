// Jahrgang 12/13 · Kapitel 10 (Datei b): prognrel-herleitung, prognrel-intervall-berechnen, prognrel-n-gesetz (10.3).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts (progRel, Z_TABLE), util-k12-k10a.ts, util-k12-k10b.ts.

import { numberedRows } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, Mistake, Rng } from "../types";
import { bf, blk, choiceFixed, choiceOpts, fml, nf, pick, rat, retry, shuffle, text, wl, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { Z_TABLE, laplaceOk, progRel } from "./util-k12-k10";
import { aligned, choiceBal, edgeOk } from "./util-k12-k10a";
import { BETA_OF_Z, betaStr, chain, frac, rows, mixMulti, pTexOf, qTexOf, relIntro, sitFor, tn, tt, U, zStr, fd, fx, type Draft, type Sit } from "./util-k12-k10b";
import { sitPTex } from "./util-k12-k9c";

const mis = (value: number, message: string, why?: string, next?: string): Mistake => ({ value, message, ...(why ? { why } : {}), ...(next ? { next } : {}) });
const near = (a: number, b: number, d: number): boolean => roundDec(a, d) === roundDec(b, d);
const dec = (v: number, d: number): boolean => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-7;
const br = (lo: string, hi: string): string => `\\bigl[${lo}{;}\\,${hi}\\bigr]`;

// ===========================================================================
// prognrel-herleitung

interface HN { n: number; pct: number; z: number; sigma: number; mu: number; lo: number; hi: number }
const HNS: HN[] = (() => {
  const out: HN[] = [];
  for (const pct of [5, 10, 12, 15, 20, 25, 30, 40, 50, 60, 45, 55, 28, 32]) for (let n = 25; n <= 1000; n++) {
    const mu = (n * pct) / 100;
    if (!Number.isInteger(mu)) continue;
    const s = Math.sqrt((n * pct * (100 - pct)) / 10000);
    if (!Number.isInteger(s) || s <= 3) continue;
    for (const z of [1, 2, 3]) {
      const lo = mu - z * s, hi = mu + z * s;
      if (lo <= 0 || hi >= n || !dec(lo / n, 3) || !dec(hi / n, 3)) continue;
      out.push({ n, pct, z, sigma: s, mu, lo, hi });
    }
  }
  return out;
})();
const SQ = HNS.filter((e) => [10, 20, 50].includes(e.pct) && Number.isInteger(Math.sqrt(e.n)));
function hnPick(rng: Rng, pool: HN[]): { e: HN; s: Sit } {
  return retry(() => { const e = pick(rng, pool); const s = sitFor(rng, e.n, e.pct / 100); return s ? { e, s } : null; });
}
const zPair = (z: number): number => (z === 1 ? 2 : z === 2 ? 3 : 2);
function hlS1(rng: Rng): Draft {
  const { e, s } = hnPick(rng, HNS);
  const { n, sigma: sg, mu, z, lo, hi } = e;
  const p = e.pct / 100, beta = BETA_OF_Z[z], u = s.unit;
  const pT = pTexOf(s), qT = qTexOf(s);
  const s1 = {
    ...step("Bestimme die Standardabweichung σ der Trefferzahl X.", [text("σ = ", nf(sg, { unit: u, mistakes: [mis(sg * sg, "Das ist die Varianz; σ ist die Wurzel daraus.", "n · p · (1 − p) steht unter der Wurzel.", "Ziehe die Wurzel."), mis(mu, "Das ist μ = n · p, nicht σ.", "σ = √(n · p · (1 − p)).", "Multipliziere auch mit 1 − p und ziehe die Wurzel.")] }))],
      `Mit n = ${n}: Was ergibt n · p · (1 − p)?`, `σ = ${sg} ${u}`, [wl("Standardabweichung", "σ ist die Wurzel aus n · p · (1 − p):", chain("\\sigma", [`=\\sqrt{n\\cdot p\\cdot(1-p)}`, `=\\sqrt{${n}\\cdot ${pT}\\cdot ${qT}}`, `=${sg}${U(u)}`]))]),
    hintRetry: `n · p · (1 − p) = ${n} · ${tt(p)} · ${tt(roundDec(1 - p, 2))} = ${tt(roundDec(n * p * (1 - p), 2))}. Was machst du mit dieser Zahl?`,
  };
  const zz = zPair(z);
  const s2 = {
    ...step(`Gib das Prognoseintervall für X zur Sicherheit ${betaStr(beta)} (z = ${zStr(z)}) an.`, [text("von ", nf(lo, { mistakes: [mis(mu - zz * sg, `Prüfe z: Hier gilt z = ${zStr(z)}, nicht z = ${zStr(zz)}.`, "Die Sicherheit legt z fest.", "Rechne mit dem z der Aufgabe.")].filter((m) => m.value !== lo) }), " bis ", nf(hi, { mistakes: [mis(mu + zz * sg, `Prüfe z: Hier gilt z = ${zStr(z)}, nicht z = ${zStr(zz)}.`, "Die Sicherheit legt z fest.", "Rechne mit dem z der Aufgabe.")].filter((m) => m.value !== hi) }), ` ${u}`)],
      `Mit z = ${zStr(z)}: Wie oft steht σ auf jeder Seite von μ?`, `von ${lo} bis ${hi}`, [wl("Prognoseintervall", "Von μ − z · σ bis μ + z · σ:", rows([br("\\mu-z\\cdot\\sigma", "\\mu+z\\cdot\\sigma"), `=${br(`${mu}-${z}\\cdot ${sg}`, `${mu}+${z}\\cdot ${sg}`)}`, `=${br(String(lo), String(hi))}${U(u)}`]))]),
    hintRetry: `Der Mittelpunkt ist ${n} · ${tt(p)} = ${tt(mu)}. Wie weit liegen die Grenzen mit z = ${tt(z)} und σ = ${tt(sg)} entfernt?`,
  };
  const s3 = step("Gib das zugehörige Intervall für die relative Häufigkeit h = X : n an.", [text("von ", nf(lo / n, { decimal: true, mistakes: [mis(lo, "h ist ein Anteil: Teile die Grenze durch n.", "Die Grenzen der Trefferzahl gelten noch nicht für den Anteil.", "Teile durch die Anzahl n.")] }), " bis ", nf(hi / n, { decimal: true, mistakes: [mis(hi, "h ist ein Anteil: Teile die Grenze durch n.", "Die Grenzen der Trefferzahl gelten noch nicht für den Anteil.", "Teile durch die Anzahl n.")] }))],
    `Durch n = ${n} teilen: Wie heißen die beiden Grenzen für h?`, `von ${tt(lo / n)} bis ${tt(hi / n)}`, [wl("Durch n teilen", `Beide Grenzen werden durch n = ${n} geteilt:`, aligned([`${frac(lo, n)}=${tn(lo / n)}`, `${frac(hi, n)}=${tn(hi / n)}`]))]);
  const len = (hi - lo) / n;
  const s4 = step("Wie lang ist das Intervall für h?", [text("Länge = ", nf(len, { decimal: true, mistakes: [mis(hi - lo, "Das ist die Länge des Intervalls für X; für h wird sie durch n geteilt.", "Die Länge ändert sich wie die Grenzen.", "Teile durch n.")] }))],
    "Die Grenzen für h stehen in Schritt 3. Wie groß ist ihr Abstand?", tt(len), [wl("Länge", "Obere minus untere Grenze:", `${tn(hi / n)}-${tn(lo / n)}=${tn(len)}`)]);
  void p;
  return { intro: [text(relIntro(s))], steps: [s1, s2, s3, s4], context: `herleitung 1 ${s.id} ${n}/${e.pct}/${z}` };
}
function hlS2(rng: Rng): Draft {
  const { e, s } = hnPick(rng, SQ);
  const { n, sigma: sg, z, lo, hi } = e;
  const p = e.pct / 100, u = s.unit;
  const sq = Math.sqrt(p * (1 - p)), sn = Math.sqrt(n);
  const rAbs = z * sg, rRel = rAbs / n;
  const pT = sitPTex(s), qT = qTexOf(s);
  const s1 = {
    ...step("Bestimme die Standardabweichung σ der Trefferzahl X.", [text("σ = ", nf(sg, { unit: u, mistakes: [mis(sg * sg, "Das ist die Varianz; σ ist die Wurzel daraus.", "n · p · (1 − p) steht unter der Wurzel.", "Ziehe die Wurzel.")] }))],
      `Mit n = ${n}: Was ergibt n · p · (1 − p)?`, `σ = ${sg} ${u}`, [wl("Standardabweichung", "σ ist die Wurzel aus n · p · (1 − p):", chain("\\sigma", [`=\\sqrt{${n}\\cdot ${pT}\\cdot ${qT}}`, `=${sg}${U(u)}`]))]),
    hintRetry: `n · p · (1 − p) = ${n} · ${tt(p)} · ${tt(roundDec(1 - p, 2))} = ${tt(roundDec(n * p * (1 - p), 2))}. Was machst du mit dieser Zahl?`,
  };
  const s2 = step(`Bestimme den Radius des Prognoseintervalls für X zu z = ${zStr(z)}.`, [text("Radius = ", nf(rAbs, { unit: u, mistakes: [mis(sg, `Der Radius ist z · σ; hier gilt z = ${zStr(z)}.`, "σ allein ist nur der Radius für z = 1.", "Multipliziere mit z.")].filter((m) => m.value !== rAbs) }))],
    `Mit z = ${zStr(z)}: Wie oft passt σ in den Radius?`, `${rAbs} ${u}`, [wl("Radius", "Radius = z · σ:", `r_{X}=z\\cdot\\sigma=${z}\\cdot ${sg}${U(u)}=${rAbs}${U(u)}`)]);
  const s3 = step("Bestimme den Radius des Prognoseintervalls für die relative Häufigkeit h.", [text("Radius = ", nf(rRel, { decimal: true, mistakes: [mis(rAbs, "Der Radius für h ist ein Anteil, deutlich kleiner als 1.", "Der Radius der Trefferzahl wird durch n geteilt.", "Teile durch n.")] }))],
    `Durch n = ${n} teilen: Welcher Radius gehört zu h?`, tt(rRel), [wl("Radius für h", "Der Radius wird durch n geteilt:", `r=${frac(`${rAbs}${U(u)}`, n)}=${tn(rRel)}`)]);
  const f = fml([`r=z\\cdot\\frac{\\sqrt{p\\,(1-p)}}{\\sqrt{`, nf(n), `}}=${z}\\cdot\\frac{`, nf(sq, { decimal: true }), "}{", nf(sn), "}"]);
  const s4 = {
    ...step("Ergänze die Formel für den Radius mit den Zahlen der Aufgabe.", [f], `Welche Zahl gehört bei p = ${s.pText} unter die Wurzel √(p · (1 − p))?`, `n = ${n}, √(p(1−p)) = ${tt(sq)}, √n = ${tt(sn)}`, [wl("Formel", "Aus σ : n wird die Wurzel aus p(1 − p) : n:", `r=${z}\\cdot${frac(tn(sq), tn(sn))}=${tn(rRel)}`)]),
    hintRetry: `p · (1 − p) ergibt ${fd(p * (1 - p), 2)}. Was ziehst du aus dieser Zahl?`,
  };
  void lo; void hi;
  return { intro: [text(relIntro(s))], steps: [s1, s2, s3, s4], context: `herleitung 2 ${s.id} ${n}/${e.pct}/${z}` };
}
// --- Stufe 3: Termumformung
interface TL { tex: string; l: (n: number, p: number, z: number) => number; r: (n: number, p: number, z: number) => number }
const sq = Math.sqrt;
const LINES: { id: string; ok: boolean; line: TL; kind?: string; note?: string }[] = [
  { id: "r1", ok: true, note: "Hier wird n als n² unter die Wurzel gebracht; die Gleichung stimmt.", line: { tex: "\\frac{z\\cdot\\sqrt{n\\,p\\,(1-p)}}{n}=z\\cdot\\sqrt{\\frac{n\\,p\\,(1-p)}{n^{2}}}", l: (n, p, z) => (z * sq(n * p * (1 - p))) / n, r: (n, p, z) => z * sq((n * p * (1 - p)) / n ** 2) } },
  { id: "r2", ok: true, note: "Hier wird gekürzt: n · p · (1 − p) : n² wird zu p · (1 − p) : n; die Gleichung stimmt.", line: { tex: "z\\cdot\\sqrt{\\frac{n\\,p\\,(1-p)}{n^{2}}}=z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}", l: (n, p, z) => z * sq((n * p * (1 - p)) / n ** 2), r: (n, p, z) => z * sq((p * (1 - p)) / n) } },
  { id: "r3", ok: true, note: "Hier wird der Bruch in zwei Teile zerlegt; die Gleichung stimmt.", line: { tex: "\\frac{n\\,p+z\\cdot\\sigma}{n}=p+\\frac{z\\cdot\\sigma}{n}", l: (n, p, z) => (n * p + z * sq(n * p * (1 - p))) / n, r: (n, p, z) => p + (z * sq(n * p * (1 - p))) / n } },
  { id: "r4", ok: true, note: "Die Wurzel aus einem Bruch ist der Bruch der Wurzeln; die Gleichung stimmt.", line: { tex: "\\sqrt{\\frac{p\\,(1-p)}{n}}=\\frac{\\sqrt{p\\,(1-p)}}{\\sqrt{n}}", l: (n, p) => sq((p * (1 - p)) / n), r: (n, p) => sq(p * (1 - p)) / sq(n) } },
  { id: "w1", ok: false, kind: "n statt n²", line: { tex: "\\frac{z\\cdot\\sqrt{n\\,p\\,(1-p)}}{n}=z\\cdot\\sqrt{\\frac{n\\,p\\,(1-p)}{n}}", l: (n, p, z) => (z * sq(n * p * (1 - p))) / n, r: (n, p, z) => z * sq((n * p * (1 - p)) / n) } },
  { id: "w2", ok: false, kind: "Wurzel vergessen", line: { tex: "z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}=z\\cdot\\frac{p\\,(1-p)}{n}", l: (n, p, z) => z * sq((p * (1 - p)) / n), r: (n, p, z) => (z * p * (1 - p)) / n } },
  { id: "w3", ok: false, kind: "nur der Mittelpunkt geteilt", line: { tex: "\\frac{n\\,p+z\\cdot\\sigma}{n}=p+z\\cdot\\sigma", l: (n, p, z) => (n * p + z * sq(n * p * (1 - p))) / n, r: (n, p, z) => p + z * sq(n * p * (1 - p)) } },
  { id: "w4", ok: false, kind: "n statt √n", line: { tex: "\\sqrt{\\frac{p\\,(1-p)}{n}}=\\frac{\\sqrt{p\\,(1-p)}}{n}", l: (n, p) => sq((p * (1 - p)) / n), r: (n, p) => sq(p * (1 - p)) / n } },
];
for (const x of LINES) {
  const a = x.line.l(100, 0.3, 2), b = x.line.r(100, 0.3, 2), a2 = x.line.l(400, 0.2, 3), b2 = x.line.r(400, 0.2, 3);
  const eq = Math.abs(a - b) < 1e-9 && Math.abs(a2 - b2) < 1e-9, ne = Math.abs(a - b) > 1e-4 && Math.abs(a2 - b2) > 1e-4;
  if (x.ok ? !eq : !ne) throw new Error(`prognrel-herleitung: Zeile ${x.id} falsch klassifiziert`);
}
const FAMS: string[][] = [
  ["\\frac{z\\cdot\\sqrt{n\\,p\\,(1-p)}}{n}", "z\\cdot\\sqrt{\\frac{n\\,p\\,(1-p)}{n^{2}}}", "z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}"],
  ["\\frac{z\\cdot\\sqrt{n\\,p\\,(1-p)}}{n}", "\\frac{z\\cdot\\sqrt{n}\\cdot\\sqrt{p\\,(1-p)}}{\\sqrt{n}\\cdot\\sqrt{n}}", "\\frac{z\\cdot\\sqrt{p\\,(1-p)}}{\\sqrt{n}}", "z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}"],
  ["\\frac{n\\,p+z\\cdot\\sqrt{n\\,p\\,(1-p)}}{n}", "\\frac{n\\,p}{n}+\\frac{z\\cdot\\sqrt{n\\,p\\,(1-p)}}{n}", "p+\\frac{z\\cdot\\sqrt{n\\,p\\,(1-p)}}{n}", "p+z\\cdot\\sqrt{\\frac{p\\,(1-p)}{n}}"],
];
function hlS3(rng: Rng): Draft {
  const fam = pick(rng, FAMS);
  const order = retry(() => { const o = shuffle(rng, fam.map((_, i) => i)); return o.some((v, i) => v !== i) ? o : null; });
  const items = order.map((i) => `$${fam[i]}$`);
  const answer = fam.map((_, i) => order.indexOf(i));
  const rev = [...answer].reverse();
  const mistakes = [{ order: rev, message: "Beginne mit dem Term, der noch das Intervall der Trefferzahl enthält.", why: "Die Umformung führt vom absoluten zum relativen Intervall.", next: "Welcher Term enthält noch n · p und σ?" }];
  const s1 = step("Ordne die Terme zu einer Umformungskette: Beginne mit dem Term der Trefferzahl.", [{ t: "sort", items, answer, direction: "Anfang der Umformung zuerst", mistakes }],
    `Welcher der ${fam.length} Terme steht am Anfang, welcher am Ende?`, "von der Trefferzahl zum Anteil", [wl("Umformung", "Schritt für Schritt vereinfachen:", aligned([fam[0], ...fam.slice(1).map((f) => `=${f}`)]))]);
  const pool = shuffle(rng, LINES);
  const wrong = pool.find((x) => !x.ok)!;
  const rights = pool.filter((x) => x.ok).slice(0, 2);
  const lines = shuffle(rng, [wrong, ...rights]);
  const idx = lines.indexOf(wrong);
  const opts = ["Zeile 1", "Zeile 2", "Zeile 3"];
  const s2 = step("In einer der drei Zeilen steckt ein Fehler. Welche?", [{ t: "math", tex: numberedRows(lines.map((x) => x.line.tex)), align: "left" } as Content, choiceFixed(opts, [idx], Object.fromEntries([0, 1, 2].filter((i) => i !== idx).map((i) => [i, lines[i].note ?? "Rechne diese Zeile mit Zahlen nach."])))],
    "Setze für n, p und z einfache Zahlen wie 100 und 2 ein und vergleiche beide Seiten.", opts[idx], [wl("Fehlerzeile", `Zeile ${idx + 1} stimmt nicht: Die beiden Seiten haben für Zahlen verschiedene Werte.`, wrong.line.tex)]);
  const kinds = ["n statt n²", "Wurzel vergessen", "nur der Mittelpunkt geteilt", "n statt √n"];
  const KMSG: Record<string, string> = { "n statt n²": "Unter der Wurzel steht in dieser Zeile kein falsches n².", "Wurzel vergessen": "In dieser Zeile bleibt die Wurzel auf beiden Seiten erhalten.", "nur der Mittelpunkt geteilt": "Hier wird nicht nur ein Teil des Ausdrucks durch n geteilt.", "n statt √n": "Im Nenner steht hier nicht n statt √n." };
  const KTXT: Record<string, string> = { "n statt n²": "Unter der Wurzel wurde nur durch n statt durch n² geteilt.", "Wurzel vergessen": "Die Wurzel wurde beim Umformen weggelassen.", "nur der Mittelpunkt geteilt": "Nur ein Teil des Ausdrucks wurde durch n geteilt.", "n statt √n": "Im Nenner steht n statt √n." };
  const optsK: MOpt[] = kinds.map((k) => ({ text: KTXT[k], ok: k === wrong.kind, msg: KMSG[k] }));
  const s3 = step("Welche Art von Fehler liegt vor?", [choiceBal(rng, optsK.find((o) => o.ok)!, optsK.filter((o) => !o.ok), 3)], "Setze n = 100, p = 0,3 und z = 2 in beide Seiten der Zeile ein, die du gefunden hast. Wo weichen sie ab?", optsK.find((o) => o.ok)!.text, [wl("Fehlerart", "Die rechte Seite stimmt nicht mit der linken überein:", wrong.line.tex)]);
  return { intro: [text("Das relative Prognoseintervall entsteht aus dem Intervall der Trefferzahl, indem man alle Grenzen durch n teilt.")], steps: [s1, s2, s3], context: `herleitung 3 ${wrong.id}` };
}
export const herleitungBlock: BlockDef = blk("prognrel-herleitung", (level, rng) => (level === 1 ? hlS1(rng) : level === 2 ? hlS2(rng) : hlS3(rng)));

// ===========================================================================
// prognrel-intervall-berechnen

interface IL { n: number; p: number; z: number; sr: number; r: number; lo: number; hi: number }
const IL1: IL[] = (() => {
  const out: IL[] = [];
  for (const p of [0.5, 0.2, 0.1]) for (const n of [25, 100, 400, 625, 900]) for (const z of [1, 2, 3]) {
    const sr = Math.sqrt((p * (1 - p)) / n), r = z * sr;
    if (!dec(sr, 3) || !dec(r, 3) || p - r <= 0.004 || !laplaceOk(n, p)) continue;
    out.push({ n, p, z, sr: roundDec(sr, 4), r: roundDec(r, 4), lo: roundDec(p - r, 4), hi: roundDec(p + r, 4) });
  }
  return out;
})();
function ilS1(rng: Rng): Draft {
  const { e, s } = retry(() => { const e0 = pick(rng, IL1); const s0 = sitFor(rng, e0.n, e0.p); return s0 ? { e: e0, s: s0 } : null; });
  const { n, p, z, sr, r, lo, hi } = e;
  const beta = BETA_OF_Z[z];
  const pT = pTexOf(s), qT = qTexOf(s);
  const s1 = {
    ...step("Bestimme σ_rel = √(p · (1 − p) : n), die Standardabweichung der relativen Häufigkeit.", [text("σ_rel = ", nf(sr, { decimal: true, mistakes: [mis(roundDec(Math.sqrt(n * p * (1 - p)), 2), "Das ist σ der Trefferzahl; für die relative Häufigkeit wird durch n geteilt.", "σ_rel = σ : n bzw. √(p(1 − p) : n).", "Teile durch n.")] }))],
      `Mit n = ${n}: Was ergibt p · (1 − p) : n?`, tt(sr), [wl("Standardabweichung", "Wurzel aus p(1 − p) : n:", `\\sigma_{rel}=\\sqrt{${frac(`${pT}\\cdot ${qT}`, n)}}=${tn(sr)}`)]),
    hintRetry: `Rechne p · (1 − p) = ${tt(p)} · ${tt(roundDec(1 - p, 2))} = ${tt(roundDec(p * (1 - p), 2))}. Durch welche Zahl teilst du das?`,
  };
  const s2 = step(`Bestimme den Radius r = z · σ_rel für z = ${zStr(z)}.`, [text("r = ", nf(r, { decimal: true, mistakes: [mis(roundDec(z * Math.sqrt(n * p * (1 - p)), 2), "Der Radius ist ein Anteil; hier ist er kleiner als 1.", "z wird mit σ_rel multipliziert, nicht mit σ.", "Nimm σ_rel aus dem ersten Schritt.")] }))],
    `Mit z = ${zStr(z)}: Wie oft steht σ_rel im Radius?`, tt(r), [wl("Radius", "Radius = z mal Standardabweichung:", `r=${z}\\cdot ${tn(sr)}=${tn(r)}`)]);
  const s3 = step(`Gib das Prognoseintervall für h zur Sicherheit ${betaStr(beta)} an.`, [text("von ", nf(lo, { decimal: true, mistakes: [mis(roundDec(p + r, 4), "Die untere Grenze ist p − r.", "Der Radius wird nach unten abgezogen.", "Ziehe r von p ab.")].filter((m) => m.value !== lo) }), " bis ", nf(hi, { decimal: true, mistakes: [mis(roundDec(p - r, 4), "Die obere Grenze ist p + r.", "Der Radius wird nach oben addiert.", "Addiere r zu p.")].filter((m) => m.value !== hi) }))],
    `Rechne ${tt(p)} − r und ${tt(p)} + r mit dem Radius aus Schritt 2.`, `von ${tt(lo)} bis ${tt(hi)}`, [wl("Intervall", "p − r bis p + r:", chain(br("p-r", "p+r"), [`=${br(`${tn(p)}-${tn(r)}`, `${tn(p)}+${tn(r)}`)}`, `=${br(tn(lo), tn(hi))}`]))]);
  return { intro: [text(relIntro(s))], steps: [s1, s2, s3], context: `intervall-berechnen 1 ${s.id} ${n}/${p}/${z}` };
}
const PCTS2 = [10, 12, 14, 15, 18, 20, 22, 25, 28, 30, 32, 38, 40, 42, 45, 55, 60, 65];
const ZS2 = [1, 1.64, 1.96, 2, 2.58, 3];
function ilS2(rng: Rng): Draft {
  const { s, n, p, z, sg, r, lo, hi, sr } = retry(() => {
    const n0 = 100 + 25 * Math.floor(rng() * 33), p0 = pick(rng, PCTS2) / 100, z0 = pick(rng, ZS2);
    if (!laplaceOk(n0, p0) || Math.sqrt(n0 * p0 * (1 - p0)) < 3.2) return null;
    const pi = progRel(p0, n0, z0);
    const s0 = sitFor(rng, n0, p0, false);
    const sg0 = Math.sqrt(n0 * p0 * (1 - p0));
    if (!s0 || pi.lo < 0.004 || !edgeOk(pi.r, 3, 0.1) || !edgeOk(sg0, 2, 0.1)) return null;
    return { s: s0, n: n0, p: p0, z: z0, sg: sg0, r: pi.r, lo: pi.lo, hi: pi.hi, sr: pi.sigmaRel };
  });
  const beta = BETA_OF_Z[z];
  const pT = pTexOf(s), qT = qTexOf(s);
  const s1 = {
    ...step("Bestimme σ der Trefferzahl. Runde auf zwei Dezimalen. So prüfst du, ob die Näherung durch die Normalverteilung gilt (σ > 3).", [text("σ = ", nf(sg, { round: 2, mistakes: [mis(roundDec(sg * sg, 2), "Das ist die Varianz; σ ist die Wurzel daraus.", "n · p · (1 − p) steht unter der Wurzel.", "Ziehe die Wurzel.")] }))],
      `Mit n = ${n}: Was ergibt n · p · (1 − p)?`, `σ ≈ ${fd(sg, 2)}`, [wl("Standardabweichung", "σ ist die Wurzel aus n · p · (1 − p); σ > 3 ist erfüllt:", chain("\\sigma", [`=\\sqrt{${n}\\cdot ${pT}\\cdot ${qT}}`, `\\approx ${fx(sg, 2)}\\,\\text{${s.unit}}`]))]),
    hintRetry: `n · p · (1 − p) = ${n} · ${tt(p)} · ${tt(roundDec(1 - p, 2))} = ${fd(n * p * (1 - p), 2)}. Was machst du mit dieser Zahl?`,
  };
  const zOpts: MOpt[] = Z_TABLE.map((row) => ({ text: `z = ${zStr(row.z)}`, ok: row.z === z, msg: `z = ${zStr(row.z)} gehört zu ${betaStr(row.beta)}, nicht zu ${betaStr(beta)}.` }));
  const zk = zOpts.find((o) => o.ok)!;
  const s2 = step(`Welches z gehört zur Sicherheit ${betaStr(beta)}?`, [choiceBal(rng, zk, zOpts.filter((o) => !o.ok), 3)], `Lies in der Sigma-Tabelle die Zeile mit ${betaStr(beta)}. Welches z steht daneben?`, zk.text, [wl("z-Wert", `Zur Sicherheit ${betaStr(beta)} gehört in der Tabelle:`, `z=${tn(z)}`)]);
  const mi3: Mistake[] = [
    mis(roundDec(z * p * (1 - p) / n, 3), "Unter der Wurzel steht p(1 − p) : n; erst danach wird mit z multipliziert.", "Die Wurzel gehört zum ganzen Bruch p(1 − p) : n.", "Ziehe zuerst die Wurzel aus p(1 − p) : n."),
    mis(roundDec(z * sg, 3), "Der Radius für h ist ein Anteil, deutlich kleiner als 1.", "z · σ ist der Radius der Trefferzahl.", "Teile durch n."),
  ].filter((m) => !near(m.value, r, 3));
  const s3 = {
    ...step(`Bestimme den Radius r des Prognoseintervalls für h mit dem z aus dem vorigen Schritt. Runde auf drei Dezimalen.`, [text("r = ", nf(r, { round: 3, mistakes: mi3 }))],
      "r = z · Wurzel aus p(1 − p) : n.", `r ≈ ${fd(r, 3)}`, [wl("Radius", "Radius = z mal Wurzel aus p(1 − p) : n:", `r=${tn(z)}\\cdot\\sqrt{${frac(`${pT}\\cdot ${qT}`, n)}}\\approx ${fx(r, 3)}`)]),
    hintRetry: `p · (1 − p) ergibt ${tt(roundDec(p * (1 - p), 4))}. Was ergibt das geteilt durch ${n}?`,
  };
  const s4 = step(`Gib das Prognoseintervall für h zur Sicherheit ${betaStr(beta)} an. Runde auf drei Dezimalen.`, [text("von ", nf(lo, { round: 3, mistakes: [mis(roundDec(n * lo, 0), "Gib die relative Häufigkeit an, nicht die Trefferzahl.", "Das Intervall gilt für h = X : n.", "Teile durch n.")] }), " bis ", nf(hi, { round: 3, mistakes: [mis(roundDec(n * hi, 0), "Gib die relative Häufigkeit an, nicht die Trefferzahl.", "Das Intervall gilt für h = X : n.", "Teile durch n.")] }))],
    `Bei n = ${n}: Wie weit liegen die Grenzen nach Schritt 3 um p?`, `von ${fd(lo, 3)} bis ${fd(hi, 3)}`, [wl("Intervall", "Mittelpunkt p, Radius r; mit dem ungerundeten r:", rows([br("p-r", "p+r"), `=${br(`${tn(p)}-${fx(r, 4)}`, `${tn(p)}+${fx(r, 4)}`)}`, `\\approx ${br(fx(lo, 3), fx(hi, 3))}`]))]);
  void sr;
  return { intro: [text(relIntro(s))], steps: [s1, s2, s3, s4], context: `intervall-berechnen 2 ${s.id}` };
}
function ilS3(rng: Rng): Draft {
  const { s, n, p, b1, b2, z1, z2, sg } = retry(() => {
    const n0 = 200 + 50 * Math.floor(rng() * 13), p0 = pick(rng, PCTS2) / 100;
    const [r1, r2] = shuffle(rng, Z_TABLE).slice(0, 2);
    if (r1.beta === r2.beta) return null;
    const s0 = sitFor(rng, n0, p0, false);
    if (!s0 || !laplaceOk(n0, p0)) return null;
    const a = progRel(p0, n0, r1.z), b = progRel(p0, n0, r2.z);
    const sg0 = Math.sqrt(n0 * p0 * (1 - p0));
    const ok = [a.lo, a.hi, b.lo, b.hi].every((v) => v > 0.004 && v < 0.996 && edgeOk(v, 3, 0.1)) && edgeOk(sg0, 2, 0.1) && edgeOk(n0 * a.lo, 0, 0.1) && edgeOk(n0 * a.hi, 0, 0.1);
    return ok ? { s: s0, n: n0, p: p0, b1: r1, b2: r2, z1: r1.z, z2: r2.z, sg: sg0 } : null;
  });
  const A = progRel(p, n, z1), B = progRel(p, n, z2);
  const pT = pTexOf(s), qT = qTexOf(s);
  const mkInt = (b: { beta: number; z: number }, I: ReturnType<typeof progRel>, nr: number) => step(`Gib das Prognoseintervall für h zur Sicherheit ${betaStr(b.beta)} (z = ${zStr(b.z)}) an. Runde auf drei Dezimalen.`, [text("von ", nf(I.lo, { round: 3, mistakes: [mis(roundDec(n * I.lo, 0), "Gib die relative Häufigkeit an, nicht die Trefferzahl.", "Das Intervall gilt für h = X : n.", "Teile durch n.")] }), " bis ", nf(I.hi, { round: 3, mistakes: [mis(roundDec(n * I.hi, 0), "Gib die relative Häufigkeit an, nicht die Trefferzahl.", "Das Intervall gilt für h = X : n.", "Teile durch n.")] }))],
    `Für ${betaStr(b.beta)} gilt z = ${zStr(b.z)}. Wie groß ist der Radius?`, `von ${fd(I.lo, 3)} bis ${fd(I.hi, 3)}`, [wl(`Intervall ${nr}`, "Radius und Intervall (mit dem ungerundeten Radius des Geräts):", aligned([`r&=${tn(b.z)}\\cdot\\sqrt{${frac(`${pT}\\cdot ${qT}`, n)}}\\approx ${fx(I.r, 4)}`, `${br("p-r", "p+r")}&\\approx ${br(fx(I.lo, 3), fx(I.hi, 3))}`]))]);
  const s1 = {
    ...step("Bestimme σ der Trefferzahl. Runde auf zwei Dezimalen.", [text("σ = ", nf(sg, { round: 2, mistakes: [mis(roundDec(sg * sg, 2), "Das ist die Varianz; σ ist die Wurzel daraus.", "n · p · (1 − p) steht unter der Wurzel.", "Ziehe die Wurzel.")] }))], `Mit n = ${n}: Was ergibt n · p · (1 − p)?`, `σ ≈ ${fd(sg, 2)}`, [wl("Standardabweichung", "σ ist die Wurzel aus n · p · (1 − p):", chain("\\sigma", [`=\\sqrt{${n}\\cdot ${pT}\\cdot ${qT}}`, `\\approx ${fx(sg, 2)}\\,\\text{${s.unit}}`]))]),
    hintRetry: `n · p · (1 − p) = ${n} · ${tt(p)} · ${tt(roundDec(1 - p, 2))} = ${fd(n * p * (1 - p), 2)}. Was machst du mit dieser Zahl?`,
  };
  const s2 = mkInt(b1, A, 1), s3 = mkInt(b2, B, 2);
  const lo1 = Math.round(n * A.lo), hi1 = Math.round(n * A.hi);
  const s4 = step(`Gib das Intervall zur Sicherheit ${betaStr(b1.beta)} in absoluten Zahlen an (${s.unit}). Runde auf ganze Zahlen. Rechnen mit den gerundeten Grenzen ist erlaubt.`, [text("von ", nf(lo1, { tolerance: 1, unit: s.unit }), " bis ", nf(hi1, { tolerance: 1, unit: s.unit }))],
    `Anteile mal n = ${n}: Welche Trefferzahlen ergeben die Grenzen?`, `von ${lo1} bis ${hi1} ${s.unit}`, [wl("Umrechnen", "Multiplikation mit n; mit den ungerundeten Grenzen des Geräts:", aligned([`${n}\\cdot ${fx(A.lo, 4)}\\approx ${lo1}\\,\\text{${s.unit}}`, `${n}\\cdot ${fx(A.hi, 4)}\\approx ${hi1}\\,\\text{${s.unit}}`]))]);
  const wide = z1 > z2 ? b1 : b2;
  const o1 = `das ${betaStr(b1.beta)}-Intervall`, o2 = `das ${betaStr(b2.beta)}-Intervall`;
  const s5 = step(`Welches der beiden Intervalle (${betaStr(b1.beta)} und ${betaStr(b2.beta)}) ist breiter?`, [choiceOpts(rng, [{ text: o1, ok: wide === b1, msg: "Ein größeres z bedeutet einen größeren Radius." }, { text: o2, ok: wide === b2, msg: "Ein größeres z bedeutet einen größeren Radius." }, { text: "beide sind gleich breit", ok: false, msg: "z ist verschieden; damit auch der Radius." }])], `Bei gleichem n = ${n} und p: Wovon hängt die Breite ab?`, wide === b1 ? o1 : o2, [wl("Vergleich", "Die Breite wächst mit z:", `z=${tn(z1)}\\;${z1 > z2 ? ">" : "<"}\\;z=${tn(z2)}`)]);
  return { intro: [text(relIntro(s))], steps: [s1, s2, s3, s4, s5], context: `intervall-berechnen 3 ${s.id}` };
}
export const intervallBerechnenBlock: BlockDef = blk("prognrel-intervall-berechnen", (level, rng) => (level === 1 ? ilS1(rng) : level === 2 ? ilS2(rng) : ilS3(rng)));

// ===========================================================================
// prognrel-n-gesetz

function ngS1(rng: Rng): Draft {
  const { e, s, k } = retry(() => {
    const k0 = pick(rng, [4, 9, 16, 25]);
    const e0 = pick(rng, IL1.filter((x) => dec(x.r / Math.sqrt(k0), 3) && x.n * k0 <= 3000));
    if (!e0) return null;
    const s0 = sitFor(rng, e0.n, e0.p);
    return s0 ? { e: e0, s: s0, k: k0 } : null;
  });
  const sk = Math.sqrt(k), r0 = e.r, r1 = roundDec(r0 / sk, 4), n0 = e.n, z = e.z;
  const s1 = {
    ...step(`Für das Prognoseintervall zur Sicherheit ${betaStr(BETA_OF_Z[z])} bei n = ${n0} ist der Radius ${tt(r0)}. Wie groß ist der Radius bei n = ${k * n0}?`, [text("Radius = ", nf(r1, { decimal: true, mistakes: [mis(roundDec(r0 / k, 4), `Die Wurzel beachten: ${k}-faches n verkleinert den Radius nicht auf den ${k}. Teil.`, "r ist proportional zu 1 : √n, nicht zu 1 : n.", "Teile durch die Wurzel des Faktors."), mis(roundDec(r0 * sk, 4), "Mehr Versuche machen das Intervall schmaler, nicht breiter.", "r nimmt mit wachsendem n ab.", "Teile durch die Wurzel des Faktors.")].filter((m) => !near(m.value, r1, 4)) }))],
      `n steigt von ${n0} auf ${k * n0}. Welche Wurzel gehört zum Faktor ${k}?`, tt(r1), [wl("Radius", `n wird mit ${k} multipliziert, r wird durch √${k} = ${sk} geteilt:`, `r_{neu}=${frac(tn(r0), `\\sqrt{${k}}`)}=${frac(tn(r0), sk)}=${tn(r1)}`)]),
    hintRetry: `Die Wurzel aus ${k} ist ${tt(sk)}. Durch welche Zahl teilst du den Radius ${tt(r0)}?`,
  };
  const fr = (v: number): string => (v >= 1 ? tn(roundDec(v, 4)) : frac(1, tn(roundDec(1 / v, 4))));
  const mk = (v: number, ok: boolean, msg?: string): MOpt => ({ text: `$${fr(v)}$`, ok, ...(msg ? { msg } : {}) });
  const opts = [mk(1 / sk, true), mk(1 / k, false, "Der Radius sinkt nur mit 1/√n, nicht mit 1/n."), mk(sk, false, "Mit mehr Versuchen wird der Radius kleiner, nicht größer."), mk(k, false, "Mit mehr Versuchen wird der Radius kleiner."), mk(1 / (k + 1), false, "Der Faktor kommt aus der Wurzel des Faktors für n.")];
  const s2 = step(`Mit welchem Faktor wird der Radius multipliziert, wenn n mit ${k} multipliziert wird?`, [choiceBal(rng, opts[0], opts.slice(1), 3)], `n wird ${k}-mal so groß. Was macht das mit √n und damit mit r?`, `1/${sk}`, [wl("Faktor", "Aus r ~ 1 : √n folgt:", `${frac("\\sqrt{n}", `\\sqrt{${k}\\cdot n}`)}=${frac(1, sk)}`)]);
  return { intro: [text(relIntro(s).replace(/\s*Man betrachtet \d+ [^.]*\./, "").trim())], steps: [s1, s2], context: `n-gesetz 1 ${k} ${s.id} ${n0}` };
}
function ngS2(rng: Rng): Draft {
  const k1 = pick(rng, [4, 9, 16]);
  const zs = pick(rng, [[1, 2], [1, 3], [2, 3], [2, 1], [3, 2], [3, 1], [1.64, 2.58], [1.96, 2.58]]);
  const [za, zb] = zs, sk = Math.sqrt(k1);
  const fnum = Math.round(zb * 100) / (sk * Math.round(za * 100));
  const num = Math.round(zb * 100), den = Math.round(za * 100) * sk;
  const g = ((a: number, b: number): number => { while (b) [a, b] = [b, a % b]; return a; })(num, den);
  const fr0 = rat(num / g, den / g);
  void fnum;
  if (fr0.d === 1) return ngS2(rng);
  const n0 = pick(rng, [25, 50, 100, 200]);
  const s = retry(() => sitFor(rng, n0, pick(rng, [0.1, 0.2, 0.25, 0.3, 0.4, 0.15, 0.12, 0.5])));
  const s1 = {
    ...step(`Der Umfang n wird mit ${k1} multipliziert und die Sicherheit steigt von ${betaStr(BETA_OF_Z[za])} (z = ${zStr(za)}) auf ${betaStr(BETA_OF_Z[zb])} (z = ${zStr(zb)}). Mit welchem Faktor wird der Radius multipliziert?`, [text("Faktor = ", bf(fr0, [[rat(zb > za ? Math.round(zb * 100) : Math.round(za * 100), Math.round(za * 100)), "Auch n wirkt: Wie ändert sich r bei einem größeren n?"], [rat(1, sk), "Auch z wirkt: Es ändert sich ebenfalls."]]))],
      `n wird mit ${k1} multipliziert, z ändert sich von ${zStr(za)} auf ${zStr(zb)}. Welcher Faktor gehört zu n, welcher zu z?`, `${fr0.n}/${fr0.d}`, [wl("Faktor", "Faktor für z mal Faktor für n:", `${frac(tn(zb), tn(za))}\\cdot ${frac(1, sk)}=${frac(fr0.n, fr0.d)}`)]),
    hintRetry: `Der Faktor für n ist ${tt(roundDec(1 / sk, 2))}. Welcher Faktor kommt für z dazu?`,
  };
  const EFF: { l: string; r: string }[] = [
    { l: "n wird vervierfacht", r: "r wird halbiert" }, { l: "n wird mit 9 multipliziert", r: "r wird gedrittelt" }, { l: "n wird durch 4 geteilt", r: "r wird verdoppelt" }, { l: "n wird durch 9 geteilt", r: "r wird verdreifacht" },
    { l: "n wird mit 16 multipliziert", r: "r wird geviertelt" }, { l: "z steigt von 2 auf 3", r: "r wird mit 1,5 multipliziert" },
  ];
  const chosen = shuffle(rng, EFF).slice(0, 3);
  const extra = pick(rng, ["r bleibt gleich", "r wird vervierfacht", "r wird mit dem Faktor 4 multipliziert"].filter((t) => !chosen.some((c) => c.r === t)));
  const right = shuffle(rng, [...chosen.map((c) => c.r), extra]);
  const ans = chosen.map((c) => right.indexOf(c.r));
  const mm = chosen.flatMap((_c, i) => right.map((rt, j) => ({ left: i, right: j, rt })).filter((x) => x.right !== ans[i] && x.rt !== extra).slice(0, 1).map((x) => ({ left: i, right: x.right, message: "Der Radius ist proportional zu 1 : √n; prüfe die Wurzel." })));
  const s2 = step("Ordne jeder Änderung die Wirkung auf den Radius r zu.", [{ t: "match", left: chosen.map((c) => c.l), right, answer: ans, mistakes: mm }], "Was macht ein 2-mal größeres n mit dem Radius?", chosen.map((c) => `${c.l}: ${c.r}`).join("; "), [wl("Zuordnung", "r ~ z : √n:", `r\\sim\\frac{z}{\\sqrt{n}}`)]);
  return { intro: [text(relIntro(s).replace(/\s*Man betrachtet \d+ [^.]*\./, "").trim())], steps: [s1, s2], context: `n-gesetz 2 ${k1} ${za}/${zb}` };
}
const NG_T: { t: string; ok: boolean; msg?: string }[] = [
  { t: "Je größer β, desto länger ist das Prognoseintervall.", ok: true },
  { t: "Das 99 %-Intervall ist etwa 1,3-mal so lang wie das 95 %-Intervall.", ok: true },
  { t: "Wird n vervierfacht, halbiert sich die Länge des Intervalls.", ok: true },
  { t: "Der Radius ist proportional zu 1 : √n.", ok: true },
  { t: "Mit wachsendem n geht der Radius gegen 0.", ok: true },
  { t: "Bei festem n hat das 68,3 %-Intervall einen kleineren Radius als das 95,4 %-Intervall.", ok: true },
  { t: "Verdoppelt man den Radius, verdoppelt sich die Sicherheitswahrscheinlichkeit.", ok: false, msg: "β ist keine Größe, die mit dem Radius proportional wächst." },
  { t: "Das 99 %-Intervall ist doppelt so lang wie das 95 %-Intervall.", ok: false, msg: "z = 2,58 gegen z = 1,96: nur etwa das 1,3-fache." },
  { t: "Wird n verdoppelt, halbiert sich der Radius.", ok: false, msg: "Der Radius halbiert sich erst bei vierfachem n." },
  { t: "Der Radius hängt nicht von p ab.", ok: false, msg: "Unter der Wurzel steht p · (1 − p)." },
  { t: "Der Radius ist bei p = 0,5 am kleinsten.", ok: false, msg: "Gerade bei p = 0,5 ist p · (1 − p) am größten." },
  { t: "Je kleiner n, desto genauer ist die Aussage.", ok: false, msg: "Mit kleinerem n wird der Radius größer, die Aussage ungenauer." },
];
function ngS3(rng: Rng): Draft {
  const nT = pick(rng, [1, 2, 3]);
  const mx = mixMulti(rng, NG_T.filter((x) => x.ok).map((x) => ({ text: x.t, ok: true })), NG_T.filter((x) => !x.ok).map((x) => ({ text: x.t, ok: false, msg: x.msg })), nT, 4 - nT);
  const s1 = step("Welche Aussagen über Prognoseintervalle für relative Häufigkeiten sind richtig? Mehrere Antworten sind möglich.", [mx.content], "Prüfe jede Aussage an r = z · √(p(1 − p) : n): Welche Größen stehen im Radius, und was passiert mit r, wenn sich eine davon ändert?", mx.rights.join(" | "), [wl("Radius", "Daran lassen sich alle Aussagen prüfen:", `r=z\\cdot\\sqrt{${frac("p\\,(1-p)", "n")}}`)]);
  const k = pick(rng, [2, 3, 4, 5]);
  const frW = ["", "", "die Hälfte", "ein Drittel", "ein Viertel", "ein Fünftel"][k];
  const s2 = step(`Die Breite des Intervalls soll auf ${frW} schrumpfen. Wie viel mal so viele Versuche braucht man?`, [text("Faktor = ", nf(k * k, { mistakes: [mis(k, `Die Breite sinkt nur mit 1 : √n; ${k}-mal so viele Versuche genügen nicht.`, "n muss quadratisch wachsen.", "Quadriere den Faktor."), mis(roundDec(Math.sqrt(k), 2), "Der Faktor für n ist das Quadrat des Faktors für die Breite.", "r ~ 1 : √n.", "Quadriere statt die Wurzel zu ziehen.")] }))],
    `Die Breite soll durch ${k} geteilt werden. Mit welchem Faktor wächst dann n?`, `${k * k}`, [wl("Quadrieren", `Breite durch ${k} heißt √n mit ${k} multiplizieren:`, `\\sqrt{n_{neu}}=${k}\\cdot\\sqrt{n}\\;\\Rightarrow\\;n_{neu}=${k * k}\\cdot n`)]);
  const m = pick(rng, [4, 9, 16, 25]), sm = Math.sqrt(m);
  const cands: number[] = [];
  for (let q = 2; q <= 20; q++) if (dec(q / 100 / sm, 3)) cands.push(q / 100);
  const r0 = pick(rng, cands), r1 = roundDec(r0 / sm, 4);
  const s3 = {
    ...step(`Bei einer Stichprobe ist der Radius ${tt(r0)}. n wird mit ${m} multipliziert. Wie groß ist der Radius danach?`, [text("Radius = ", nf(r1, { decimal: true, mistakes: [mis(roundDec(r0 / m, 4), "Beachte die Wurzel: Der Radius sinkt nur um den Faktor √n.", "r ~ 1 : √n.", "Teile durch die Wurzel aus dem Faktor.")].filter((x) => !near(x.value, r1, 4)) }))],
      `n wird mit ${m} multipliziert. Durch welche Zahl teilst du den Radius ${tt(r0)}?`, tt(r1), [wl("Radius", `Multiplikation von n mit ${m} teilt r durch ${tn(sm)}:`, `r_{neu}=${frac(tn(r0), sm)}=${tn(r1)}`)]),
    hintRetry: `Die Wurzel aus ${m} ist ${sm}. Teile ${tt(r0)} durch ${sm}; wie groß ist der Radius danach?`,
  };
  return { intro: [text("Für p und die Sicherheitswahrscheinlichkeit β sei ein Prognoseintervall für relative Häufigkeiten gegeben; n ist der Umfang der Stichprobe.")], steps: [s1, s2, s3], context: `n-gesetz 3 ${k} ${m}` };
}
export const nGesetzBlock: BlockDef = blk("prognrel-n-gesetz", (level, rng) => (level === 1 ? ngS1(rng) : level === 2 ? ngS2(rng) : ngS3(rng)));
void choiceBal; void tt;
