// Jahrgang 12/13 · Kapitel 9.3 (Datei a, Teil 2): binform-berechnen-rechner, binform-verteilung-tabelle, binform-fehlersuche.
// Siehe scratchpad q/DESIGN-KAP9.md (9.3). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k8.ts.

import type { BlockDef, Content, Inline, Mistake, Rng } from "../types";
import {
  type MOpt, type Rat, type WrongFrac,
  bf, blk, choiceOpts, choiceFixed, nf, pick, pm, randInt, rat, R1, retry, rEq, rMul, rPow, rSub, shuffle,  tableOf, text, wl,
} from "./util-k12-k8";
import { BANNED_PCT, LIFE, binomCoef, binomPmf, devOf, eventSentence, kNearOpt, lifeOf, roundDec, roundSig, safeRound, sigTex } from "./util-k12-k9";
import { dText, dTex, fr, frPow, frText, step } from "./util-k12-k9a";
import { G, R, fixRowStep, rel, rowsContent, type RRow, type Seg } from "./util-k12-fehlerab";
import { withWheel } from "./util-k12-k9a-b3";
import { keyLike } from "@schule/luecken/src/content/helpers";

type Draft = ReturnType<BlockDef["generate"]>;
const lifeNoBan = LIFE.map((c) => ({ ...c, ps: c.ps.filter((v) => !BANNED_PCT.includes(v)) }));
const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
const t4 = (v: number): string => sigTex(v, 4);
const fmt = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", ",");
const ftex = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}");
const rechnerHint = (n: number, k: number): string => `Für (${n} über ${k}): Suche die nCr-Taste und gib zuerst ${n}, dann ${k} ein.`;

const SG_VERB: Record<string, string> = { sind: "ist", werden: "wird", haben: "hat", kommen: "kommt", wählen: "wählt", hören: "hört", halten: "hält", keimen: "keimt", bleiben: "bleibt" };
const DATIVE_PL: Record<string, string> = { Würfe: "Würfen", Züge: "Zügen" };
const hitVerbSg = (v: string): string => { const [first, ...rest] = v.split(" "); return [SG_VERB[first] ?? first, ...rest].join(" "); };
/** Ereignissatz mit angepasstem Verb, wenn genau ein Treffer gezählt wird */
const eventSentenceNum = (c: (typeof LIFE)[number], n: number, k: number): string => `Genau ${k} der ${n} ${c.unit} ${k === 1 ? hitVerbSg(c.hitVerb) : c.hitVerb}.`;

/** Rechenkette für P(X = k): Ansatz, Zwischenwerte mit vier geltenden Stellen, Ergebnis mit der verlangten Stelle (percent: in Prozent) */
function pmfChain(n: number, k: number, p: number, q: number, o: { percent?: boolean; places: number }): string {
  const a = p ** k, b = q ** (n - k), c = binomCoef(n, k), val = binomPmf(n, p, k);
  const ptex = dTex(Math.round(p * 1000) / 1000), qtex = dTex(Math.round(q * 1000) / 1000);
  const pa = k === 1 ? ptex : `${ptex}^{${k}}`, qb = n - k === 1 ? qtex : `${qtex}^{${n - k}}`;
  const rows = [
    `P(X=${k})&=\\binom{${n}}{${k}}\\cdot ${pa}\\cdot ${qb}`,
    `&\\approx ${c}\\cdot ${t4(a)}\\cdot ${t4(b)}`,
    `&\\approx ${t4(val)}`,
  ];
  rows.push(o.percent ? `&\\approx ${ftex(val * 100, o.places)}\\,\\%` : `&\\approx ${ftex(val, o.places)}`);
  return aligned(rows);
}
const pmfDerived = (n: number, k: number, p: number, q: number): number => binomCoef(n, k) * roundSig(p ** k, 4) * roundSig(q ** (n - k), 4);

// ===========================================================================
// binform-berechnen-rechner

function rechnerStufe1(rng: Rng): Draft {
  const { dev, n, k, v } = retry(() => {
    const d = devOf(rng, (x) => [2, 4, 5, 8].includes(x.p.d));
    const n0 = randInt(rng, 6, 14);
    const p0 = d.p.n / d.p.d;
    const k0 = kNearOpt(rng, n0, p0, 2, 0.05);
    if (k0 === null) return null;
    const val = binomPmf(n0, p0, k0);
    return val >= 0.03 && safeRound(val, 3, [pmfDerived(n0, k0, p0, 1 - p0)]) ? { dev: d, n: n0, k: k0, v: val } : null;
  });
  const p = dev.p.n / dev.p.d, q = 1 - p;
  const introStr = `${dev.setup(n)} Gesucht ist die Wahrscheinlichkeit für genau ${k}-mal ${dev.hit}.`;
  // „3‑mal“ mit geschütztem Bindestrich: kein Umbruch zwischen Zahl und „mal“ (zählt wie die frühere Fassung)
  const intro = withWheel([keyLike(text(introStr.replace(/(\d)-mal\b/g, "$1\u2011mal")), text(introStr))], dev, dev.setup(n));
  const c = binomCoef(n, k);
  const s1 = {
    ...step(`Bestimme $\\binom{${n}}{${k}}$.`, [text(`(${n} über ${k}) = `, nf(c, { mistakes: [pm(n * k, "(n über k) ist nicht n · k.", "Der Binomialkoeffizient zählt Möglichkeiten.", "Nutze die nCr-Taste.")].filter((m) => m.value !== c) }))],
      rechnerHint(n, k), `${c}`, [wl("Rechner", "Mit der Taste nCr.", `\\binom{${n}}{${k}}=${c}`)]),
    ...(k > 1 && n - k > 1 ? { hintRetry: k === 2 ? `Der Zähler ist ${n} · ${n - 1} = ${n * (n - 1)}. Im Nenner steht 2 · 1.` : k > n / 2 ? `Es gilt (${n} über ${k}) = (${n} über ${n - k}). Beginne mit ${n} · ${n - 1} = ${n * (n - 1)}.` : `Beginne mit ${n} · ${n - 1} = ${n * (n - 1)}. Multipliziere dann die restlichen Faktoren bis ${n - k + 1}.` } : {}),
  };
  const nocoef = Math.round(p ** k * q ** (n - k) * 1e6) / 1e6;
  const mi: Mistake[] = [{ ...pm(nocoef, "Der Binomialkoeffizient fehlt.", "Es gibt mehrere Folgen mit k Treffern.", "Multipliziere mit der Zahl der Folgen."), tag: "Koeffizient vergessen", rule: "P(X=k) = $\\binom{n}{k}\\cdot p^{k}\\cdot(1-p)^{n-k}$" }, pm(binomPmf(n, q, k), "Prüfe, welche Basis zu den Treffern gehört.", "Treffer und Nieten sind vertauscht.", "Die Basis p gehört zu den k Treffern.")].filter((m) => m.value > 0.0005 && roundDec(m.value, 3) !== roundDec(v, 3));
  const s2 = {
    ...step("Berechne $P(X=k)$. Runde auf Tausendstel.", [text(`P(X = ${k}) = `, nf(v, { round: 3, mistakes: mi }))], `Wie viele Folgen mit ${k === 1 ? "genau einem Treffer" : `genau ${k} Treffern`} gibt es, und welche Basis gehört zu den Treffern?`, `P ≈ ${fmt(v, 3)}`,
      [wl("Rechnen", "Binomialkoeffizient mal Potenzen, Zwischenwerte mit vier Stellen, Ergebnis auf Tausendstel.", pmfChain(n, k, p, q, { places: 3 }))]),
    hintRetry: `$\\binom{${n}}{${k}}=${c}$ und ${dText(p)}${k === 1 ? "" : ` hoch ${k}`}. Das ergibt ${fmt(c * p ** k, 4)}; die Nieten-Potenz fehlt noch.`,
  };
  return { intro, steps: [s1, s2], context: `rech1 ${dev.id} ${n},${k}` };
}

function paramLines(nn: number, pHit: number, k: number, direct: boolean): { t: string; ok: boolean; msg: string; v: number }[] {
  const qHit = Math.round((1 - pHit) * 100) / 100;
  return [
    { t: `n = ${nn}, p = ${dText(pHit)}, k = ${k}`, ok: true, msg: "", v: binomPmf(nn, pHit, k) },
    { t: `n = ${nn}, p = ${dText(qHit)}, k = ${k}`, ok: false, msg: direct ? "Treffer ist der Fall, den X zählt. p gehört zu diesem Fall." : "Treffer ist der Fall, nach dem gefragt ist. Prüfe, zu welchem Fall p gehört.", v: binomPmf(nn, qHit, k) },
    { t: `n = ${k}, p = ${dText(pHit)}, k = ${nn}`, ok: false, msg: "n ist die Zahl der betrachteten Fälle, k die Zahl der Treffer.", v: 0 },
    { t: `n = ${nn}, p = ${dText(pHit)}, k = ${nn - k}`, ok: false, msg: "k ist die gefragte Trefferzahl, nicht die Zahl der Nieten.", v: binomPmf(nn, pHit, nn - k) },
  ];
}

function rechnerStufe2(rng: Rng): Draft {
  const { c, p, n, k, v, direct } = retry(() => {
    const lc = lifeOf(rng, lifeNoBan);
    const n0 = Math.min(Math.max(lc.n, 8), 20);
    const dir = rng() < 0.6;
    const pd = lc.p / 100;
    const ph = dir ? pd : Math.round((1 - pd) * 100) / 100;
    const k0 = kNearOpt(rng, n0, ph, 2, 0.05);
    if (k0 === null || k0 * 2 === n0) return null;
    const val = binomPmf(n0, ph, k0);
    const lines = paramLines(n0, ph, k0, dir);
    const unique = lines.slice(1).every((l) => Math.abs(l.v - val) > 1e-9);
    return unique && val >= 0.03 && safeRound(val * 100, 1, [pmfDerived(n0, k0, ph, 1 - ph) * 100]) ? { c: lc.c, p: lc.p, n: n0, k: k0, v: val, direct: dir } : null;
  });
  const pd = p / 100;
  const ph = direct ? pd : Math.round((1 - pd) * 100) / 100, qh = Math.round((1 - ph) * 100) / 100;
  const ev = direct ? eventSentence(c, n, k) : `Genau ${k} der ${n} ${c.unit} ${c.missVerb}.`;
  const intro = [text(`${c.rate(`${p} %`)} Man betrachtet ${n} ${c.unit}. Gesucht ist die Wahrscheinlichkeit für das Ereignis „${ev.replace(/\.$/, "")}“.`)];
  const lines = paramLines(n, ph, k, direct);
  const s1 = step("Welche Parameter passen zur Aufgabe?", [choiceOpts(rng, lines.map((l) => ({ text: l.t, ok: l.ok, msg: l.msg })))], `Die Angabe nennt ${n} ${c.unit}: Zählt X den Fall aus dem Text oder sein Gegenteil?`, lines[0].t,
    [wl("Parameter", direct ? `Treffer: der Fall im Text, p = ${p} % = ${dText(pd)}.` : `Gefragt ist das Gegenteil des Falls im Text: p = 1 − ${dText(pd)} = ${dText(ph)}.`, `n=${n}\\,\\text{${c.unit}},\\quad k=${k}\\,\\text{${c.unit}},\\quad p=${direct ? dTex(ph) : `1-${dTex(pd)}=${dTex(ph)}`}`)]);
  const wrongPct = (x: number) => roundDec(x * 100, 1);
  const mi: Mistake[] = [pm(wrongPct(binomPmf(n, qh, k)), "Prüfe, welche Basis zu den Treffern gehört.", "Treffer und Nieten sind vertauscht.", "Die Basis p gehört zu den k Treffern."), { ...pm(wrongPct(ph ** k * qh ** (n - k)), "Es fehlt die Zahl der Möglichkeiten, die Treffer zu verteilen.", "Der Binomialkoeffizient fehlt.", "Multipliziere mit der Zahl der Folgen."), tag: "Koeffizient vergessen", rule: "P(X=k) = $\\binom{n}{k}\\cdot p^{k}\\cdot(1-p)^{n-k}$" }].filter((m) => m.value >= 0.05 && roundDec(m.value, 1) !== roundDec(v * 100, 1));
  const s2 = {
    ...step("Berechne die Wahrscheinlichkeit. Runde auf Zehntel Prozent.", [text(`P(X = ${k}) = `, nf(v * 100, { round: 1, unit: "%", mistakes: mi }))], `Wie viele Folgen mit ${k === 1 ? "genau einem Treffer" : `genau ${k} Treffern`} gibt es, und welche Basis gehört zu den Treffern?`, `P ≈ ${fmt(v * 100, 1)} %`,
      [wl("Rechnen", "Binomialkoeffizient mal Potenzen, Zwischenwerte mit vier Stellen, Ergebnis in Prozent auf Zehntel.", pmfChain(n, k, ph, qh, { percent: true, places: 1 })), wl("Probe", "Erwartungswert zum Vergleich.", `\\mu=n\\cdot p=${n}\\cdot ${dTex(ph)}=${t4(n * ph)}\\,\\text{${c.unit}}`)]),
    hintRetry: `Beginne mit ${binomCoef(n, k)} · ${dText(ph)}${k === 1 ? "" : ` hoch ${k}`}. Das ergibt ${fmt(binomCoef(n, k) * ph ** k, 4)}; die Nieten-Potenz kommt danach.`,
  };
  return { intro, steps: [s1, s2], context: `rech2 ${c.id} ${direct}` };
}

const RANGES: { label: string; lo: number; hi: number }[] = [
  { label: "unter 2 %", lo: 0, hi: 0.02 }, { label: "2 % bis 10 %", lo: 0.02, hi: 0.1 }, { label: "10 % bis 25 %", lo: 0.1, hi: 0.25 }, { label: "über 25 %", lo: 0.25, hi: 1 },
];
function rechnerStufe3(rng: Rng): Draft {
  const target = randInt(rng, 0, 3);
  let attempts = 0;
  const { c, p, n, k, v } = retry(() => {
    attempts++;
    const lc = lifeOf(rng, lifeNoBan.filter((x) => Math.min(...x.ps) <= 15).map((x) => ({ ...x, ps: x.ps.filter((q) => q <= 15) })));
    const n0 = randInt(rng, 20, 40);
    const pd = lc.p / 100;
    const k0 = kNearOpt(rng, n0, pd, 1, 0.006, 7);
    if (k0 === null) return null;
    const val = binomPmf(n0, pd, k0);
    const margin = [0.02, 0.1, 0.25].every((b) => Math.abs(val - b) / b > 0.15);
    const ri = RANGES.findIndex((r) => val >= r.lo && val < r.hi);
    if (attempts < 400 && ri !== target) return null;
    return margin && safeRound(val * 100, 1, [pmfDerived(n0, k0, pd, 1 - pd) * 100]) && roundDec(val * 100, 1) > 0.5 ? { c: lc.c, p: lc.p, n: n0, k: k0, v: val } : null;
  });
  const intro = [text(`${c.rate(`${p} %`)} Man betrachtet ${n} ${c.unit}. Gesucht ist die Wahrscheinlichkeit für das Ereignis „${eventSentenceNum(c, n, k).replace(/\.$/, "")}“.`)];
  const pd = p / 100, mu = Math.round(n * pd * 100) / 100;
  const lines = paramLines(n, pd, k, true);
  const s1 = step("Welche Parameter passen zur Aufgabe?", [choiceOpts(rng, lines.map((l) => ({ text: l.t, ok: l.ok, msg: l.msg })))], `Die Angabe nennt ${n} ${c.unit}: Welcher Fall im Text ist der Treffer, den X zählt?`, lines[0].t,
    [wl("Parameter", `Treffer: der Fall im Text, p = ${p} % = ${dText(pd)}.`, `n=${n}\\,\\text{${c.unit}},\\quad ${k === 1 ? `k=${k}` : `k=${k}\\,\\text{${c.unit}}`},\\quad p=${dTex(pd)}`)]);
  const rIdx = RANGES.findIndex((r) => v >= r.lo && v < r.hi);
  const rangeMsg = (i: number) => (i < rIdx ? "Bei k in der Nähe von μ ist die Säule höher: P(X = k) ist größer." : "Weit von μ entfernt wird P(X = k) klein; so groß ist sie hier nicht.");
  const msgs: Record<number, string> = {};
  RANGES.forEach((_, i) => { if (i !== rIdx) msgs[i] = rangeMsg(i); });
  const s2 = step(`Schätze zuerst: Wie groß ist $P(X=${k})$ etwa? Der Erwartungswert ist μ = n · p = ${String(mu).replace(".", ",")}.`, [choiceFixed(RANGES.map((r) => r.label), [rIdx], msgs)],
    `k = ${k} und μ = ${mu}: Liegen die beiden nah beieinander?`, RANGES[rIdx].label,
    [wl("Erwartungswert", "μ ist die Trefferzahl, um die sich die Säulen gruppieren.", `\\mu=n\\cdot p=${n}\\cdot ${dTex(pd)}=${dTex(mu)}\\,\\text{${c.unit}}`), wl("Schätzung", `k = ${k} liegt ${Math.abs(k - mu) < 1 ? "sehr nah" : Math.abs(k - mu) < 2.5 ? "nicht weit" : "weit"} von μ entfernt.`)]);
  const mi: Mistake[] = [{ ...pm(roundDec(pd ** k * (1 - pd) ** (n - k) * 100, 1), "Es fehlt die Zahl der Möglichkeiten, die Treffer zu verteilen.", "Der Binomialkoeffizient fehlt.", "Multipliziere mit der Zahl der Folgen."), tag: "Koeffizient vergessen", rule: "P(X=k) = $\\binom{n}{k}\\cdot p^{k}\\cdot(1-p)^{n-k}$" }, pm(roundDec(binomPmf(n, 1 - pd, k) * 100, 1), "Prüfe, welche Basis zu den Treffern gehört.", "Treffer und Nieten sind vertauscht.", "Die Basis p gehört zu den k Treffern.")].filter((m) => m.value >= 0.05 && roundDec(m.value, 1) !== roundDec(v * 100, 1));
  const s3 = {
    ...step("Berechne die Wahrscheinlichkeit. Runde auf Zehntel Prozent.", [text(`P(X = ${k}) = `, nf(v * 100, { round: 1, unit: "%", mistakes: mi }))], `Wie viele Folgen mit ${k === 1 ? "genau einem Treffer" : `genau ${k} Treffern`} gibt es, und welche Basis gehört zu den Treffern?`, `P ≈ ${fmt(v * 100, 1)} %`,
      [wl("Rechnen", "Binomialkoeffizient mal Potenzen, Zwischenwerte mit vier Stellen, Ergebnis in Prozent auf Zehntel.", pmfChain(n, k, pd, 1 - pd, { percent: true, places: 1 }))]),
    hintRetry: `Beginne mit ${binomCoef(n, k)} · ${dText(pd)}${k === 1 ? "" : ` hoch ${k}`}. Das ergibt ${fmt(binomCoef(n, k) * pd ** k, 4)}; die Nieten-Potenz kommt danach.`,
  };
  return { intro, steps: [s1, s2, s3], context: `rech3 ${c.id}` };
}
export const rechnerBlock: BlockDef = blk("binform-berechnen-rechner", (level, rng) => (level === 1 ? rechnerStufe1(rng) : level === 2 ? rechnerStufe2(rng) : rechnerStufe3(rng)));

// ===========================================================================
// binform-verteilung-tabelle

const binomRat = (n: number, p: Rat, k: number): Rat => rMul(rat(binomCoef(n, k), 1), rMul(rPow(p, k), rPow(rSub(R1, p), n - k)));
const cellFrac = (r: Rat): Inline[] => (r.d === 1 ? [String(r.n)] : [{ frac: { num: r.n, den: r.d } }]);

function tabelle(n: number, p: Rat, gaps: Set<number>): Content {
  const rows: Inline[][][] = Array.from({ length: n + 1 }, (_, k) => {
    const r = binomRat(n, p, k);
    const q = rSub(R1, p);
    const wrong: WrongFrac[] = [[rMul(rPow(p, k), rPow(q, n - k)), `Der Binomialkoeffizient fehlt: Du hast nur die Wahrscheinlichkeit einer Folge berechnet. Multipliziere noch mit $\\binom{${n}}{${k}}=${binomCoef(n, k)}$.`]];
    return [[String(k)], gaps.has(k) ? [bf(r, wrong)] : cellFrac(r)];
  });
  return tableOf([["k"], ["P(X = k)"]], rows);
}
function tabWorked(n: number, p: Rat, ks: number[]): ReturnType<typeof wl>[] {
  const q = rSub(R1, p);
  return ks.map((k) => {
    const r = binomRat(n, p, k);
    const pk = rPow(p, k), qn = rPow(q, n - k);
    const factors = [k > 0 ? frPow(p, k) : "", n - k > 0 ? frPow(q, n - k) : ""].filter(Boolean).join("\\cdot ");
    return wl(`k = ${k}`, "Anzahl der Folgen mal Wahrscheinlichkeit einer Folge.", `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${factors}=${binomCoef(n, k)}\\cdot ${fr(rMul(pk, qn))}=${fr(r)}`);
  });
}
function tabStufe(rng: Rng, level: 1 | 2 | 3): Draft {
  let n: number, p: Rat;
  if (level === 1) { n = pick(rng, [3, 4]); p = rat(1, 2); }
  else if (level === 2) { n = 4; p = pick(rng, [rat(1, 3), rat(2, 3), rat(1, 5), rat(4, 5), rat(1, 4), rat(3, 4)]); }
  else { [n, p] = pick(rng, [[4, rat(1, 4)], [4, rat(3, 4)], [3, rat(1, 3)], [3, rat(2, 3)]] as [number, Rat][]); }
  let devPic: Content[] = [];
  let introText = `Eine Bernoulli-Kette hat die Länge n = ${n} und die Trefferwahrscheinlichkeit p = ${frText(p)}. X zählt die Treffer. Gesucht ist die Verteilung von X.`;
  if (rng() < 0.6) {
    try { const dev = devOf(rng, (d) => rEq(d.p, p)); introText = `${dev.setup(n)} X zählt ${dev.xCount}. Gesucht ist die Verteilung von X.`; devPic = withWheel([], dev, dev.setup(n)); } catch { /* kein passendes Gerät: allgemeine Fassung */ }
  }
  const all = Array.from({ length: n + 1 }, (_, k) => k);
  const gapSet = level === 1 ? new Set(rng() < 0.5 ? all : shuffle(rng, all).slice(0, n)) : new Set(shuffle(rng, all).slice(0, 3));
  const gapKs = all.filter((k) => gapSet.has(k));
  const intro = [text(introText), ...devPic];
  const s1 = {
    ...step(level === 1 ? "Ergänze alle Wahrscheinlichkeiten der Tabelle als gekürzte Brüche." : "Ergänze die fehlenden Wahrscheinlichkeiten als gekürzte Brüche.", [tabelle(n, p, gapSet)], `Berechne für jedes k von 0 bis ${n} den Binomialkoeffizienten (${n} über k).`, gapKs.map((k) => `P(X=${k}) = ${frText(binomRat(n, p, k))}`).join("; "), tabWorked(n, p, gapKs)),
    hintRetry: `Für k = 0 und k = ${n} ist der Binomialkoeffizient eins. Multipliziere damit die passenden Potenzen.`,
  };
  const sumTex = all.map((k) => fr(binomRat(n, p, k))).join("+");
  const s2 = step("Wie groß ist die Summe aller Wahrscheinlichkeiten?", [tabelle(n, p, new Set()), text("Summe: ", nf(1))],
    `Addiere die ${n + 1} Brüche der Tabelle.`, "Summe = 1", [wl("Probe", "Alle Möglichkeiten zusammen sind sicher.", `${sumTex}=1`)]);
  if (level < 3) return { intro, steps: [s1, s2], context: `tab${level} ${n} ${frText(p)}` };
  const maxK = all.reduce((best, k) => (rVal2(binomRat(n, p, k)) > rVal2(binomRat(n, p, best)) ? k : best), 0);
  const optsK = all.map((k) => `k = ${k}`);
  const msgs: Record<number, string> = {};
  all.forEach((k) => { if (k !== maxK) msgs[k] = k < maxK ? "Vergleiche mit der Nachbarsäule rechts: Sie ist höher." : "Vergleiche mit der Nachbarsäule links: Sie ist höher."; });
  const s3 = step("Bei welchem k ist die Säule am höchsten?", [tabelle(n, p, new Set()), choiceFixed(optsK, [maxK], msgs)], `Vergleiche die ${n + 1} Brüche der Tabelle: Welcher ist am größten?`, `k = ${maxK}`,
    [wl("Vergleich", "Auf gleichen Nenner bringen oder in Dezimalzahlen umrechnen.", `P(X=${maxK})=${fr(binomRat(n, p, maxK))}\\;\\text{ist am größten}`)]);
  const mu = n * (p.n / p.d);
  const mean = (n * (n + 1)) / 2 / (n + 1);
  const s4 = {
    ...step("Berechne den Erwartungswert μ aus der Tabelle: Summiere alle Produkte k · P(X = k).", [tabelle(n, p, new Set()), text("μ = ", nf(mu, { mistakes: [pm(mean, "Das ist das einfache Mittel der Werte.", "Nicht jeder Wert von X ist gleich wahrscheinlich: Die Werte werden mit ihren Wahrscheinlichkeiten gewichtet.", "Multipliziere jedes k mit P(X = k) und addiere.")].filter((m) => m.value !== mu) }))],
      `Für die ${n + 1} Werte von X: Multipliziere jeden Wert mit seiner Wahrscheinlichkeit.`, `μ = ${mu}`,
      [wl("Erwartungswert", "Summe der Produkte aus Wert und Wahrscheinlichkeit.", `\\mu=${all.map((k) => `${k}\\cdot ${fr(binomRat(n, p, k))}`).join("+")}=${mu}`)]),
    hintRetry: `Beginne mit 2 · ${frText(binomRat(n, p, 2))} = ${frText(rMul(rat(2, 1), binomRat(n, p, 2)))}. Addiere dann die übrigen Produkte.`,
  };
  const s5 = step("Berechne zur Kontrolle n · p.", [text(`n · p = ${n} · ${frText(p)} = `, nf(mu))], `In der Angabe stehen ${n} Durchführungen und ${frText(p)}: Welche Zahl ist n, welche ist p?`, `n · p = ${mu}`,
    [wl("Vergleich", "Der Erwartungswert einer Binomialverteilung ist n · p.", `n\\cdot p=${n}\\cdot ${fr(p)}=${mu}`)]);
  return { intro, steps: [s1, s2, s3, s4, s5], context: `tab3 ${n} ${frText(p)}` };
}
const rVal2 = (r: Rat): number => r.n / r.d;
export const tabelleBlock: BlockDef = blk("binform-verteilung-tabelle", (level, rng) => tabStufe(rng, level));

// ===========================================================================
// binform-fehlersuche

const FP = [0.2, 0.25, 0.3, 0.4, 0.6, 0.7, 0.8];
const pol = (n: number, k: number, p: number, q: number): { a: number; b: number; c: number; v: number } => ({ a: p ** k, b: q ** (n - k), c: binomCoef(n, k), v: binomPmf(n, p, k) });
const dd = (v: number): number => Math.round(v * 100) / 100;
const exTex = (base: number, e: number): string => (e === 1 ? dTex(base) : `${dTex(base)}^{${e}}`);

function fehlerStufe1(rng: Rng): Draft {
  const { n, k, p, errLine } = retry(() => {
    const n0 = randInt(rng, 5, 9), p0 = pick(rng, FP), e0 = rng() < 0.5 ? 1 : 2;
    const k0 = kNearOpt(rng, n0, p0, 2, 0.08, 4);
    if (k0 === null) return null;
    const o = pol(n0, k0, p0, dd(1 - p0));
    return roundDec(o.v, 3) !== roundDec(o.a * o.b, 3) && o.a * o.b >= 0.0005 && safeRound(o.v, 3) ? { n: n0, k: k0, p: p0, errLine: e0 } : null;
  });
  const q = dd(1 - p);
  const o = pol(n, k, p, q);
  const wrongV = o.a * o.b;
  const lhs = `P(X=${k})`, pa = exTex(p, k), qb = exTex(q, n - k), ab = `${t4(o.a)}\\cdot ${t4(o.b)}`;
  const gC = G(o.c, { w: String(o.c).length, wrong: [{ v: 1, msg: "Mit dem Faktor 1 rechnet man nur eine einzige Folge: Genau das ist Leas Fehler." }, { v: n * k, msg: "(n über k) ist nicht n · k." }, { v: n, msg: "(n über k) ist nicht n." }].filter((x) => x.v !== o.c) });
  const lea: RRow[] = [
    R(lhs, errLine === 1 ? `${pa}\\cdot ${qb}` : `\\binom{${n}}{${k}}\\cdot ${pa}\\cdot ${qb}`),
    R("", ab),
    rel(R("", t4(wrongV)), "\\approx"),
  ];
  const ok: RRow[] = [
    errLine === 1 ? R(lhs, [gC, `\\cdot ${pa}\\cdot ${qb}`]) : lea[0],
    errLine === 1 ? R("", `${o.c}\\cdot ${ab}`) : R("", [gC, `\\cdot ${ab}`]),
    rel(R("", t4(o.v)), "\\approx"),
  ];
  const intro = [text(`Lea berechnet für n = ${n}, p = ${dText(p)} die Wahrscheinlichkeit für genau ${k} Treffer. Eine Zeile ihrer Rechnung enthält einen Fehler.`), rowsContent(lea)];
  const m1: Record<number, string> = { 2: "Das Ergebnis folgt richtig aus Zeile (2). Prüfe den Ansatz." };
  if (errLine !== 1) m1[0] = "Der Ansatz in Zeile (1) ist richtig.";
  m1[1] = errLine === 1 ? "Zeile (2) rechnet nur den Ansatz aus Zeile (1) aus. Prüfe den Ansatz." : "";
  if (!m1[1]) delete m1[1];
  const s1 = step("In welcher Zeile steckt der erste Fehler?", [choiceFixed(["Zeile (1)", "Zeile (2)", "Zeile (3)"], [errLine - 1], m1)],
    `Schreibe die Formel für P(X=${k}) mit n = ${n} und p = ${dText(p)} auf. Vergleiche damit Zeile (1), prüfe dann, ob (2) aus (1) und (3) aus (2) folgt.`, `Zeile (${errLine})`,
    [wl("Ansatz prüfen", `Für genau ${k} Treffer gehört der Binomialkoeffizient dazu.`, `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${exTex(p, k)}\\cdot ${exTex(q, n - k)}`)]);
  const opts: MOpt[] = [
    { text: "Der Binomialkoeffizient fehlt.", ok: true },
    { text: "Die Exponenten sind vertauscht.", ok: false, msg: `Die Exponenten ${k} bei ${dText(p)} und ${n - k} bei ${dText(q)} stimmen.` },
    { text: "p und 1 − p sind vertauscht.", ok: false, msg: `Die Basis ${dText(p)} gehört zu den Treffern, das stimmt.` },
    { text: "Das Ergebnis wurde falsch gerundet.", ok: false, msg: "Die Rundung ist nicht der erste Fehler." },
  ];
  const s2 = step("Welcher Fehler liegt vor?", [choiceOpts(rng, opts)], `Vergleiche den Ansatz für ${k} Treffer bei ${n} Versuchen mit der Formel von Bernoulli.`, "Der Binomialkoeffizient fehlt.",
    [wl("Fehler", "In der Formel steht (n über k) · p^k · (1 − p)^(n − k): Der erste Faktor fehlt.", `P(X=k)=\\binom{n}{k}\\cdot p^{k}\\cdot(1-p)^{n-k}`)]);
  const s3 = {
    ...fixRowStep({
      ok, lea, errRow: errLine - 1, rowName: (i) => `Zeile (${i + 1})`,
      why: errLine === 1 ? `In Zeile (1) fehlt der Binomialkoeffizient (n über k): Für genau ${k} Treffer gibt es mehrere Folgen, nicht nur eine.` : `In Zeile (2) fehlt der Faktor (n über k) aus Zeile (1): Er wurde beim Einsetzen weggelassen.`,
      hint: `Für ${k} Treffer unter ${n} Versuchen: Wie viele Folgen mit genau diesen Treffern gibt es?`,
      answer: `(${n} über ${k}) = ${o.c}`,
    }),
    hintRetry: `Für die ${k} Treffer gibt es $\\binom{${n}}{${k}}$ Folgen. Setze dafür die Zahlen ein.`,
  };
  return { intro, steps: [s1, s2, s3], context: `fehl1 ${errLine}` };
}

type ErrType = "exp" | "nbin" | "pp";
function fehlerStufe2(rng: Rng): Draft {
  const { n, k, p, wrongType, letters } = retry(() => {
    const n0 = randInt(rng, 5, 8), p0 = pick(rng, FP);
    const k0 = kNearOpt(rng, n0, p0, 2, 0.1, 3);
    if (k0 === null) return null;
    const wt = pick(rng, ["exp", "nbin", "pp"] as ErrType[]);
    const o = pol(n0, k0, p0, dd(1 - p0));
    const q0 = dd(1 - p0);
    const wv = wt === "exp" ? binomCoef(n0, k0) * p0 ** (n0 - k0) * q0 ** k0 : wt === "nbin" ? n0 * o.a * o.b : binomCoef(n0, k0) * p0 ** k0 * p0 ** (n0 - k0);
    if (wt === "exp" && (k0 < 2 || n0 - k0 < 2)) return null;
    return Math.abs(wv - o.v) > 0.01 && wv < 1 && wv >= 0.002 && safeRound(o.v, 3) && safeRound(wv, 3) ? { n: n0, k: k0, p: p0, wrongType: wt, letters: shuffle(rng, [0, 1, 2]) } : null;
  });
  const q = dd(1 - p);
  const o = pol(n, k, p, q);
  const bin = `\\binom{${n}}{${k}}`, binSym = `\\binom{${n}}{${n - k}}`;
  const pw = (base: Seg, e: number): Seg[] => (e === 1 ? [base] : [base, `^{${e}}`]);
  const wv = wrongType === "exp" ? binomCoef(n, k) * p ** (n - k) * q ** k : wrongType === "nbin" ? n * o.a * o.b : binomCoef(n, k) * p ** k * p ** (n - k);
  const pk = exTex(p, k), qb = exTex(q, n - k);
  const std: RRow = R([bin, "\\cdot ", pk, "\\cdot ", qb], ftex(o.v, 3));
  const sym: RRow = R([binSym, "\\cdot ", pk, "\\cdot ", qb], ftex(o.v, 3));
  const ord: RRow = R([pk, "\\cdot ", qb, "\\cdot ", bin], ftex(o.v, 3));
  const rights = shuffle(rng, [std, sym, ord]).slice(0, 2);
  const resG = G(o.v, { round: 3, show: roundDec(o.v, 3), w: 5, wrong: [{ v: roundDec(wv, 3), msg: "Das ist das Ergebnis der falschen Rechnung: Rechne mit dem richtigen Ansatz.", next: "Setze erst die richtigen Zahlen ein, rechne dann aus." }] });
  const wrongRows: Record<ErrType, { lea: RRow; ok: RRow }> = {
    exp: {
      lea: R([bin, "\\cdot ", dTex(p), "^{", G(n - k, { w: 1 }), "}\\cdot ", dTex(q), "^{", G(k, { w: 1 }), "}"], ftex(wv, 3)),
      ok: R([bin, "\\cdot ", dTex(p), "^{", G(k, { w: 1 }), "}\\cdot ", dTex(q), "^{", G(n - k, { w: 1 }), "}"], [resG]),
    },
    nbin: {
      lea: R([G(n, { w: 1 }), "\\cdot ", pk, "\\cdot ", qb], ftex(wv, 3)),
      ok: R([G(binomCoef(n, k), { w: 3 }), "\\cdot ", pk, "\\cdot ", qb], [resG]),
    },
    pp: {
      lea: R([bin, "\\cdot ", pk, "\\cdot ", ...pw(G(p, { w: 3 }), n - k)], ftex(wv, 3)),
      ok: R([bin, "\\cdot ", pk, "\\cdot ", ...pw(G(q, { w: 3 }), n - k)], [resG]),
    },
  };
  const L = ["A", "B", "C"];
  const rowsOf = (w: RRow) => { const arr = [w, rights[0], rights[1]]; return letters.map((li) => arr[li]); };
  const wrongIdx = letters.indexOf(0);
  const lea: RRow[] = rowsOf(wrongRows[wrongType].lea);
  const ok: RRow[] = rowsOf(wrongRows[wrongType].ok);
  const sameAsSym = (r: RRow) => r === sym;
  const placedRights = letters.map((li, i) => ({ i, li })).filter((x) => x.li !== 0).map((x) => ({ i: x.i, r: x.li === 1 ? rights[0] : rights[1] }));
  const intro = [text(`Lea berechnet für n = ${n}, p = ${dText(p)} die Wahrscheinlichkeit für genau ${k} Treffer auf drei Wegen. Genau eine Rechnung ist falsch.`), rowsContent(lea, (i) => L[i])];
  const msgs: Record<number, string> = {};
  placedRights.forEach(({ i, r }) => { msgs[i] = sameAsSym(r) ? `Rechnung ${L[i]} ist richtig: (${n} über ${n - k}) hat denselben Wert wie (${n} über ${k}).` : `In Rechnung ${L[i]} stimmen Ansatz und Ergebnis.`; });
  const s1 = step("Welche Rechnung ist falsch?", [choiceFixed(L, [wrongIdx], msgs)], `Bei n = ${n}, k = ${k} und p = ${dText(p)}: Zähle in jeder Rechnung Treffer und Nieten. Passen die Exponenten?`, `Rechnung ${L[wrongIdx]}`,
    [wl("Prüfung", "Die Formel von Bernoulli ist (n über k) · p^k · (1 − p)^(n − k).", `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${exTex(p, k)}\\cdot ${exTex(q, n - k)}`)]);
  const opts: MOpt[] = [
    { text: "Die Exponenten sind vertauscht.", ok: wrongType === "exp", msg: "In dieser Rechnung stimmen die Exponenten." },
    { text: "Statt des Binomialkoeffizienten steht nur n.", ok: wrongType === "nbin", msg: "In dieser Rechnung steht der Binomialkoeffizient." },
    { text: "Für die Nieten wurde nicht 1 − p verwendet.", ok: wrongType === "pp", msg: "Die zweite Basis ist hier 1 − p." },
    { text: "Das Ergebnis wurde falsch gerundet.", ok: false, msg: "Die Rundung ist nicht der erste Fehler." },
  ];
  const s2 = step("Welcher Fehler liegt vor?", [choiceOpts(rng, opts)], `Vergleiche die drei Rechnungen bei n = ${n} und k = ${k}: Welcher Faktor weicht vom Ansatz ab?`, opts.find((x) => x.ok)!.text,
    [wl("Fehler", `Rechnung ${L[wrongIdx]} weicht von der Formel ab.`, `\\binom{${n}}{${k}}\\cdot p^{${k}}\\cdot(1-p)^{${n - k}}`)]);
  const s3 = {
    ...fixRowStep({
      ok, lea, errRow: wrongIdx, label: (i) => L[i], rowName: (i) => `Rechnung ${L[i]}`,
      why: wrongType === "exp" ? "Treffer und Nieten haben die Exponenten getauscht: p gehört zu den k Treffern, 1 − p zu den n − k Nieten." : wrongType === "nbin" ? "Statt des Binomialkoeffizienten (n über k) steht nur n: n ist nicht die Zahl der Folgen mit genau k Treffern." : "Für die Nieten gehört die Basis 1 − p, nicht p.",
      hint: `Setze n = ${n}, k = ${k} und p = ${dText(p)} in die Formel von Bernoulli ein.`,
      answer: `P ≈ ${fmt(o.v, 3)}`,
    }),
    hintRetry: `Beginne mit ${dText(p)}${k === 1 ? "" : ` hoch ${k}`} = ${fmt(p ** k, 4)}. Danach folgen die Nieten-Potenz und der Binomialkoeffizient.`,
  };
  return { intro, steps: [s1, s2, s3], context: `fehl2 ${wrongType}` };
}

function fehlerStufe3(rng: Rng): Draft {
  const { dev, n, order } = retry(() => {
    const d = devOf(rng);
    const n0 = randInt(rng, 4, 8);
    const p0 = d.p.n / d.p.d;
    const a = n0 * p0 * (1 - p0) ** (n0 - 1), b = 1 - (1 - p0) ** n0, c = n0 * p0;
    const ok = [a, b, c].every((x) => x < 0.999 && x > 0.001) && new Set([a, b, c].map((x) => roundDec(x, 3))).size === 3 && safeRound(b, 3) && safeRound(a, 3) && safeRound(c, 3);
    return ok ? { dev: d, n: n0, order: shuffle(rng, [0, 1, 2]) } : null;
  });
  const p = dev.p, q = rSub(R1, p), pv = p.n / p.d, qv = 1 - pv;
  const a = n * pv * qv ** (n - 1), b = 1 - qv ** n, c = n * pv;
  const forms = [
    { tex: `${n}\\cdot ${fr(p)}\\cdot ${frPow(q, n - 1)}\\approx ${ftex(a, 3)}`, ok: false, kind: "genau" },
    { tex: `1-${frPow(q, n)}\\approx ${ftex(b, 3)}`, ok: true, kind: "gegen" },
    { tex: `\\binom{${n}}{1}\\cdot ${fr(p)}\\approx ${ftex(c, 3)}`, ok: false, kind: "summe" },
  ];
  const L = ["A", "B", "C"];
  const placed = order.map((i) => forms[i]);
  const wrongIdx = placed.flatMap((f, i) => (f.ok ? [] : [i]));
  const introStr3 = `${dev.setup(n)} Gesucht ist die Wahrscheinlichkeit, dass bei den ${n} ${DATIVE_PL[dev.trialPl] ?? dev.trialPl} mindestens einmal ${dev.hit} auftritt. Drei Schüler rechnen:`;
  // „5‑mal“ mit geschütztem Bindestrich (zählt wie die frühere Fassung)
  const intro = [keyLike(text(introStr3.replace(/(\d)-mal\b/g, "$1\u2011mal")), text(introStr3)), ...withWheel([], dev, dev.setup(n)), { t: "math", tex: aligned(placed.map((f, i) => `\\text{${L[i]}:}\\quad &${f.tex}`)), align: "left" } as Content];
  const msgs: Record<number, string> = {};
  placed.forEach((f, i) => { if (f.ok) msgs[i] = `Rechnung ${L[i]} ist richtig: Sie nutzt das Gegenereignis „kein Treffer“.`; });
  const s1 = step("Welche Rechnungen sind falsch?", [choiceFixed(L, wrongIdx, msgs, true)], `Prüfe bei den ${n} Versuchen jede Rechnung: Zählt sie wirklich „mindestens einmal“?`, wrongIdx.map((i) => `Rechnung ${L[i]}`).join(" und "),
    [wl("Frage lesen", "„Mindestens einmal“ ist das Gegenteil von „kein Treffer“.", `P(\\text{mindestens einmal})=1-P(\\text{kein Treffer})=1-${frPow(q, n)}`)]);
  const first = wrongIdx[0];
  const firstKind = placed[first].kind;
  const opts: MOpt[] = [
    { text: "Die Rechnung beantwortet „genau einmal“, nicht „mindestens einmal“.", ok: firstKind === "genau", msg: "Hier steht kein Produkt mit den Nieten; prüfe, was die Rechnung zählt." },
    { text: "Es steht (n über 1) · p, aber die Nieten und das Gegenereignis fehlen.", ok: firstKind === "summe", msg: "Hier kommen die Nieten als zweite Potenz vor." },
    { text: "Es wurde mit p statt mit 1 − p potenziert.", ok: false, msg: "Die Basis in dieser Rechnung ist passend gewählt." },
    { text: "Die Rechnung ist richtig, nur das Ergebnis ist zu groß.", ok: false, msg: "Der Ansatz selbst passt nicht zur Frage." },
  ];
  const s2 = step(`Welcher Fehler steckt in Rechnung ${L[first]}?`, [choiceOpts(rng, opts)], `Was zählt Rechnung ${L[first]} bei den ${n} Versuchen: genau einen Treffer oder mindestens einen?`, opts.find((x) => x.ok)!.text,
    [wl("Fehler", firstKind === "genau" ? "Der Term (n über 1) · p · (1 − p)^(n − 1) ist P(X = 1)." : "(n über 1) · p ist nur ein Teil von P(X = 1) und kein Gegenereignis.", firstKind === "genau" ? "n\\cdot p\\cdot(1-p)^{n-1}=P(X=1)" : "\\binom{n}{1}\\cdot p")]);
  const mi: Mistake[] = [pm(a, "Das ist P(X = 1), nicht „mindestens einmal“.", "Die Zahl der Treffer ist nicht festgelegt.", "Rechne über das Gegenereignis."), pm(c, "Das ist n · p, nicht die gesuchte Wahrscheinlichkeit.", "Der Erwartungswert ist keine Wahrscheinlichkeit.", "Rechne über das Gegenereignis.")].filter((m) => roundDec(m.value, 3) !== roundDec(b, 3));
  const s3 = {
    ...step("Berechne die richtige Wahrscheinlichkeit. Runde auf Tausendstel.", [text("P = ", nf(b, { round: 3, mistakes: mi.filter((m) => m.value < 1) }))], `Bei ${n} Versuchen: Wie wahrscheinlich ist „kein Treffer“?`, `P ≈ ${fmt(b, 3)}`,
      [wl("Gegenereignis", "Kein Treffer in allen Durchführungen, dann von 1 abziehen.", `P=1-${frPow(q, n)}\\approx ${ftex(b, 3)}`)]),
    hintRetry: `Rechne zuerst ${frText(q)}${n === 1 ? "" : ` hoch ${n}`} = ${fmt(qv ** n, 4)}. Das ist die Wahrscheinlichkeit für keinen Treffer.`,
  };
  return { intro, steps: [s1, s2, s3], context: `fehl3 ${dev.id}` };
}
export const fehlersucheBlock: BlockDef = blk("binform-fehlersuche", (level, rng) => (level === 1 ? fehlerStufe1(rng) : level === 2 ? fehlerStufe2(rng) : fehlerStufe3(rng)));
