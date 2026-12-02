// Jahrgang 12/13 · Kapitel 9.6 (Datei b): binkenn-abhaengigkeit, binkenn-erwartungswert, binkenn-varianz-sigma, binkenn-parameter-rueckwaerts.
// Siehe scratchpad q/DESIGN-KAP9.md (9.6). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k9b.ts, util-k12-k8.ts.

import type { BlockDef, Content, Rng } from "../types";
import { distPmf } from "@schule/luecken/src/content/dist";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { fml, text, wl, retry } from "./util-k12-k8";
import { LIFE, binomPmf, roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { blkSafe, type Draft, aligned, choiceFixed, dt, dx, edgeDist, f4, fx, nf, nx, pick, pm, randInt, shuffle, t4, tx } from "./util-k12-k9b";

const isSq = (v: number): boolean => Number.isInteger(Math.sqrt(v));
/** Paare (n, a %) mit ganzzahliger Varianz V = n · p · (1 − p) */
interface VP { n: number; a: number; v: number }
const VPAIRS: VP[] = [];
for (let n = 16; n <= 900; n++) for (const a of [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95]) {
  const num = n * a * (100 - a);
  if (num % 10000 === 0) VPAIRS.push({ n, a, v: num / 10000 });
}
const SQUARES = VPAIRS.filter((x) => x.v >= 4 && isSq(x.v) && x.n <= 900);
/** V ganz, nicht quadratisch, Quadratfaktor c² > 1: σ = c√r */
function simplify(v: number): { c: number; r: number } | null {
  for (let c = Math.floor(Math.sqrt(v)); c >= 2; c--) if (v % (c * c) === 0) { const r = v / (c * c); return r > 1 && !isSq(r) ? { c, r } : null; }
  return null;
}
const SURDS = VPAIRS.filter((x) => x.v >= 8 && x.v <= 60 && !isSq(x.v) && simplify(x.v) !== null && x.n <= 900);
const muOf = (x: { n: number; a: number }): number => (x.n * x.a) / 100;
const pOf = (a: number): number => a / 100;
const pTxt = (p: number): string => dt(p);
const unitSq = (u: string): string => `${u}²`;

// ===========================================================================
// binkenn-abhaengigkeit

/**
 * Säulendiagramm(e) der Binomialverteilung(en) mit gemeinsamer Achse und Höhe (Fenster μ ± 4σ aller Reihen).
 * In der Aufgabe nur das alte n – beide Diagramme zeigen die Antwort auf „wie verändert es sich“, daher nur im Lösungsweg.
 */
function binDists(ns: number[], p: number): Content {
  const lo = Math.max(0, Math.floor(Math.min(...ns.map((n) => n * p - 4 * Math.sqrt(n * p * (1 - p)))))), hi = Math.min(Math.max(...ns), Math.ceil(Math.max(...ns.map((n) => n * p + 4 * Math.sqrt(n * p * (1 - p))))));
  const yMax = Math.max(...ns.map((n) => Math.max(...distPmf({ binom: { n, p } }).p))) * 1.1;
  return { t: "dist", series: ns.map((n) => ({ binom: { n, p }, label: `n = ${n}` })), from: lo, to: hi, yMax, xLabel: "k" };
}

function abhStufe1(rng: Rng): Draft {
  const w = retry(() => {
    const c = pick(rng, LIFE);
    const a = pick(rng, c.ps);
    const up = rng() < 0.6;
    const f = up ? pick(rng, [2, 3, 5]) : 2;
    const n = up ? randInt(rng, 3, 20) * 5 : randInt(rng, 5, 30) * 2 * 5;
    const n2 = up ? n * f : n / f;
    const mu2 = (n2 * a) / 100;
    if (Math.abs(mu2 * 10 - Math.round(mu2 * 10)) > 1e-9 || Math.abs((n * a) / 100 * 10 - Math.round((n * a) / 100 * 10)) > 1e-9) return null;
    if (n2 < 10 || n2 > 600) return null;
    return { c, a, up, f, n, n2, mu: (n * a) / 100, mu2 };
  });
  const { c, a, up, f, n, n2, mu, mu2 } = w;
  const introStr = `${c.rate(`${a} %`)} Man betrachtet zunächst ${n} ${c.unit}. Die Zufallsgröße X ist ${c.xCount}; ihr Erwartungswert ist μ = ${dt(mu)} ${c.unit}. Nun ${up ? `werden ${f === 2 ? "doppelt" : f === 3 ? "dreimal" : "fünfmal"} so viele` : "wird nur die Hälfte der"} ${c.unit} betrachtet.`;
  // „X“ als Formelzeichen (kursiv); zählt wie die frühere Fassung
  const intro = [keyLike(text(introStr.replace("Die Zufallsgröße X ist", "Die Zufallsgröße $X$ ist")), text(introStr))];
  const s1 = step(`Wie groß ist der neue Erwartungswert μ? Es werden jetzt ${n2} ${c.unit} betrachtet.`, [text("μ = ", nx(mu2, { unit: c.unit, mistakes: [pm(mu, "Das ist der alte Erwartungswert. Die Zahl der betrachteten Fälle hat sich geändert.", "μ = n · p hängt von n ab.", "Rechne mit der neuen Zahl n.")].filter((m) => Math.abs(m.value - mu2) > 1e-9) }))],
    `Bei n = ${n2} statt ${n}: Was bedeutet das für μ = n · p?`, dt(mu2), [wl("Erwartungswert", "μ wächst bzw. sinkt im gleichen Verhältnis wie n.", `\\mu=n\\cdot p=${n2}\\cdot ${dx(pOf(a))}=${dx(mu2)}\\,\\text{${c.unit}}`)]);
  const mv: Record<string, string> = { rb: "wandert nach rechts, wird breiter und flacher", rs: "wandert nach rechts, wird schmaler und höher", ls: "wandert nach links, wird schmaler und höher", lb: "wandert nach links, wird breiter und flacher", sb: "bleibt an der Stelle, wird breiter und flacher", ss: "bleibt an der Stelle, wird schmaler und höher" };
  const rightKey = up ? "rb" : "ls";
  const keys = ["rb", "rs", "ls", "lb", "sb", "ss"];
  const wrongKeys = shuffle(rng, keys.filter((k) => k !== rightKey)).slice(0, 3);
  const all = shuffle(rng, [rightKey, ...wrongKeys]);
  const msgs: Record<string, string> = {
    rs: "Die Streuung σ = √(n · p · (1 − p)) wächst mit n: Das Diagramm wird nicht schmaler.", lb: "Mit kleinerem n sinkt σ: Das Diagramm wird nicht breiter.",
    rb: up ? "" : "Mit kleinerem n wandert der Gipfel nach links, nicht nach rechts.", ls: up ? "Mit größerem n wandert der Gipfel nach rechts, nicht nach links." : "",
    sb: "μ = n · p ändert sich mit n: Der Gipfel bleibt nicht an derselben Stelle.", ss: "μ = n · p ändert sich mit n: Der Gipfel bleibt nicht an derselben Stelle.",
  };
  const s2 = step("Wie verändert sich das Säulendiagramm der Verteilung von X?", [{ t: "choice", options: all.map((k) => mv[k]), answer: [all.indexOf(rightKey)], mistakes: all.flatMap((k, i) => (k === rightKey ? [] : [{ option: i, message: msgs[k] || "Prüfe, wie sich μ und σ ändern." }])) }],
    `μ = ${dt(mu)} ${c.unit} bei ${n} ${c.unit}. Wie verändert sich σ, wenn n ${up ? "wächst" : "sinkt"}?`, mv[rightKey], [{ ...wl("Bild", up ? "μ wächst und σ wächst; die Säulen verteilen sich auf mehr Werte und werden niedriger." : "μ sinkt und σ sinkt; die Säulen rücken zusammen und werden höher."), show: [binDists([n, n2], pOf(a))] }]);
  return { intro: [...intro, keyless(binDists([n], pOf(a)))], steps: [s1, s2], context: `abh1 ${up ? "up" : "down"}` };
}

function abhStufe2(rng: Rng): Draft {
  const base = pick(rng, SQUARES.filter((x) => x.n <= 225));
  const sig = Math.sqrt(base.v);
  const f = pick(rng, [4, 9, 16]);
  const g = pick(rng, [2, 3, 4]);
  const intro = [text(`X ist binomialverteilt mit n = ${base.n} und p = ${pTxt(pOf(base.a))}. Die Standardabweichung ist σ = ${dt(sig)}.`)];
  const sigNew = sig * Math.sqrt(f);
  const s1 = step(`Wie groß ist σ, wenn n auf das ${f}-Fache wächst (p bleibt gleich)?`, [text("σ = ", nx(sigNew, { mistakes: [pm(sig * f, "σ wächst nur mit der Wurzel von n.", "σ = √(n · p · (1 − p)): Vervielfachst du n, vervielfacht sich das unter der Wurzel.", "Ziehe die Wurzel aus dem Faktor.")].filter((m) => Math.abs(m.value - sigNew) > 1e-9) }))],
    `n wird ${f}-mal so groß. Was macht die Wurzel mit diesem Faktor?`, dt(sigNew),
    [wl("Rechnen", "σ wächst mit der Wurzel aus dem Faktor.", `\\sigma_{\\text{neu}}=\\sqrt{${f}\\cdot n\\cdot p\\cdot(1-p)}=\\sqrt{${f}}\\cdot ${dx(sig)}=${dx(sigNew)}`)]);
  s1.hintRetry = `Unter der Wurzel steht der Faktor ${f}, also √${f} = ${dt(Math.sqrt(f))}. Was geschieht mit der bisherigen Standardabweichung ${dt(sig)}?`;
  const s2 = step(`Mit welchem Faktor muss n multipliziert werden, damit σ auf das ${g}-Fache wächst?`, [text("Faktor: ", nf(g * g, { mistakes: [pm(g, `Wird n mit ${g} multipliziert, wächst σ nur um den Faktor √${g}.`, "σ wächst mit der Wurzel von n.", "Quadriere den gewünschten Faktor.")].filter((m) => m.value !== g * g) }))],
    `σ soll auf das ${g}-Fache wachsen. Was muss dann unter der Wurzel stehen?`, `${g * g}`,
    [wl("Umkehren", "Der Faktor unter der Wurzel ist das Quadrat des Faktors von σ.", `\\sqrt{k}=${g}\\;\\Rightarrow\\;k=${g * g}`)]);
  return { intro, steps: [s1, s2], context: `abh2 ${f} ${g}` };
}

interface Stm { t: string; ok: boolean; why: string }
const STATEMENTS: Stm[] = [
  { t: "σ ist bei p = 0,5 am größten, wenn n fest ist.", ok: true, why: "p · (1 − p) ist bei p = 0,5 am größten." },
  { t: "σ halbiert sich, wenn n halbiert wird.", ok: false, why: "σ hängt von √n ab: Bei halbem n sinkt σ nur auf den Bruchteil 1/√2." },
  { t: "σ bleibt gleich, wenn p durch 1 − p ersetzt wird.", ok: true, why: "p · (1 − p) ist bei p und 1 − p dasselbe Produkt." },
  { t: "μ und σ ändern sich beide, wenn p durch 1 − p ersetzt wird.", ok: false, why: "Nur μ ändert sich; σ bleibt gleich." },
  { t: "Wird n vervierfacht, verdoppelt sich σ.", ok: true, why: "σ wächst mit √n, und √4 = 2." },
  { t: "Wird n verdoppelt, verdoppelt sich σ.", ok: false, why: "σ wächst nur mit √n: Der Faktor ist √2." },
  { t: "Wird n vervierfacht, vervierfacht sich μ.", ok: true, why: "μ = n · p wächst im gleichen Verhältnis wie n." },
  { t: "Für p nahe 0 ist σ klein.", ok: true, why: "Dann ist p · (1 − p) nahe 0." },
  { t: "σ ist immer mindestens so groß wie μ.", ok: false, why: "Beispiel p = 0,5: σ = √n / 2 ist kleiner als μ = n / 2 (für n > 1)." },
  { t: "σ ist nie größer als die Hälfte von √n.", ok: true, why: "p · (1 − p) ≤ 1/4, also σ ≤ √n / 2." },
  { t: "σ wächst, wenn p von 0,5 auf 0,6 steigt.", ok: false, why: "p · (1 − p) ist bei p = 0,5 am größten und sinkt danach." },
  { t: "μ bleibt gleich, wenn n verdoppelt und p halbiert wird.", ok: true, why: "n · p ändert sich dabei nicht." },
];
function abhStufe3(rng: Rng): Draft {
  const nBase = pick(rng, [100, 400]);
  const [pa, pb] = retry(() => {
    const ps = [0.1, 0.2, 0.5, 0.8, 0.9];
    const a = pick(rng, ps), b = pick(rng, ps);
    return a !== b ? ([a, b] as [number, number]) : null;
  });
  const sa = Math.round(Math.sqrt(nBase * pa * (1 - pa)) * 1e9) / 1e9, sb = Math.round(Math.sqrt(nBase * pb * (1 - pb)) * 1e9) / 1e9;
  const intro = [text(`X ist binomialverteilt mit n = ${nBase}. Verglichen werden die Trefferwahrscheinlichkeiten p = ${pTxt(pa)} und p = ${pTxt(pb)}.`)];
  const s1 = step(`Wie groß ist σ für p = ${pTxt(pa)}?`, [text("σ = ", nx(sa, { mistakes: [pm(nBase * pa * (1 - pa), "Das ist die Varianz. σ ist die Wurzel daraus.", "σ = √V.", "Ziehe die Wurzel.")].filter((m) => Math.abs(m.value - sa) > 1e-9) }))],
    `Bei n = ${nBase} und p = ${pTxt(pa)}: Setze in n · p · (1 − p) ein und ziehe die Wurzel.`, dt(sa), [wl("Rechnen", "σ aus n und p.", `\\sigma=\\sqrt{${nBase}\\cdot ${dx(pa)}\\cdot ${dx(1 - pa)}}=\\sqrt{${dx(nBase * pa * (1 - pa))}}=${dx(sa)}`)]);
  s1.hintRetry = `Die Varianz ist ${nBase} · ${dt(pa)} · ${dt(1 - pa)} = ${dt(nBase * pa * (1 - pa))}. Ziehe daraus die Wurzel.`;
  const equal = Math.abs(sa - sb) < 1e-9;
  const opts = [`bei p = ${pTxt(pa)}`, `bei p = ${pTxt(pb)}`, "bei beiden gleich groß"];
  const right = equal ? 2 : sa > sb ? 0 : 1;
  const s2 = step("Bei welchem p ist σ größer?", [choiceFixed(opts, [right], Object.fromEntries(opts.map((_, i) => [i, equal ? "Berechne σ für beide Werte: Das Produkt p · (1 − p) ist bei beiden gleich." : "Berechne σ für beide Werte und vergleiche."])))],
    `Vergleiche die Produkte p · (1 − p) für ${pTxt(pa)} und ${pTxt(pb)}.`, opts[right], [wl("Vergleich", "σ ist am größten, wenn p · (1 − p) am größten ist.", `\\sigma_{${dx(pa)}}=${dx(sa)},\\quad\\sigma_{${dx(pb)}}=${dx(sb)}`)]);
  const trues = STATEMENTS.filter((x) => x.ok), falses = STATEMENTS.filter((x) => !x.ok);
  const nt = randInt(rng, 1, 3);
  const pickT = shuffle(rng, trues).slice(0, nt), pickF = shuffle(rng, falses).slice(0, 4 - nt);
  const all = shuffle(rng, [...pickT, ...pickF]);
  const s3 = step("Welche Aussagen sind richtig?", [{ t: "choice", multiple: true, options: all.map((x) => x.t), answer: all.flatMap((x, i) => (x.ok ? [i] : [])), mistakes: all.flatMap((x, i) => (x.ok ? [] : [{ option: i, message: x.why }])) }],
    `Bei n = ${nBase}: Prüfe jede Aussage mit σ = √V und μ = n · p.`, all.filter((x) => x.ok).map((x) => x.t).join(" "), pickT.map((x) => wl("Richtig", x.t, undefined)).concat(pickF.map((x) => wl("Falsch", x.why))));
  return { intro, steps: [s1, s2, s3], context: `abh3 ${nt}` };
}
export const abhaengigkeitBlock: BlockDef = blkSafe("binkenn-abhaengigkeit", (level, rng) => (level === 1 ? abhStufe1(rng) : level === 2 ? abhStufe2(rng) : abhStufe3(rng)));

// ===========================================================================
// binkenn-erwartungswert

const MU_P: { a: number }[] = [10, 12, 15, 20, 25, 30, 40, 45, 50, 60, 75, 80].map((a) => ({ a }));
const COUNT = (c: (typeof LIFE)[number]): string => c.unit;
function erwStufe1(rng: Rng): Draft {
  const w = retry(() => {
    const c = pick(rng, LIFE);
    const a = pick(rng, c.ps);
    const n = randInt(rng, 4, 40) * 5;
    const mu = (n * a) / 100;
    return Number.isInteger(mu) && n >= 40 ? { c, a, n, mu } : null;
  });
  const { c, a, n, mu } = w;
  const intro = [text(`${c.rate(`${a} %`)} Man betrachtet ${n} ${c.unit}. Die Zufallsgröße X ist ${c.xCount}.`)];
  const s1 = step("Bestimme den Erwartungswert μ von X.", [text("μ = ", nx(mu, { unit: c.unit, mistakes: [pm(n * (100 - a) / 100, "Das ist der Erwartungswert des Gegenteils. X zählt den anderen Fall.", "p gehört zu dem, was X zählt.", "Nimm die Wahrscheinlichkeit aus dem Text.")].filter((m) => Math.abs(m.value - mu) > 1e-9) }))],
    `Wie viele ${c.unit} sind ${a} % von ${n}? Dieser Wert ist der Mittelwert.`, dt(mu), [wl("Erwartungswert", "μ = n · p.", `\\mu=n\\cdot p=${n}\\cdot ${dx(a / 100)}=${mu}\\,\\text{${c.unit}}`)]);
  const opts = [
    { t: `Auf lange Sicht beträgt der Mittelwert ${mu} ${c.unit}.`, ok: true, m: "" },
    { t: `In jeder Reihe sind es genau ${mu} ${c.unit}.`, ok: false, m: "μ ist ein Mittelwert auf lange Sicht, keine Garantie für eine einzelne Reihe." },
    { t: `Mehr als ${mu} ${c.unit} sind in keiner einzelnen Reihe möglich.`, ok: false, m: "μ ist keine Obergrenze: Einzelne Reihen können mehr haben." },
    { t: `Weniger als ${mu} ${c.unit} sind in keiner Reihe möglich.`, ok: false, m: "μ ist keine Untergrenze: Einzelne Reihen können weniger haben." },
  ];
  const all = shuffle(rng, opts);
  const s2 = step("Was sagt der Erwartungswert aus?", [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Was bedeutet μ = ${dt(mu)} ${c.unit} für eine einzelne Reihe, was für viele Reihen? Vergleiche mit den Sätzen.`, opts[0].t, [wl("Deutung", "μ ist der Mittelwert auf lange Sicht.", `\\mu=${mu}\\,\\text{${c.unit}}`)]);
  void COUNT;
  return { intro, steps: [s1, s2], context: `erw1 ${c.id}` };
}

function erwStufe2(rng: Rng): Draft {
  const w = retry(() => {
    const c = pick(rng, LIFE);
    const a = pick(rng, c.ps);
    const n = randInt(rng, 10, 80) * 5;
    const mu = (n * a) / 100;
    return Math.abs(mu * 10 - Math.round(mu * 10)) < 1e-9 && mu >= 3 ? { c, a, n, mu } : null;
  });
  const { c, a, n, mu } = w;
  const intro = [text(`${c.rate(`${a} %`)} Man betrachtet ${n} ${c.unit}. Die Zufallsgröße X ist ${c.xCount}.`)];
  const s1 = step("Bestimme den Erwartungswert μ von X.", [text("μ = ", nx(mu, { unit: c.unit, mistakes: [pm(roundDec((n * (100 - a)) / 100, 2), "Das ist der Erwartungswert des Gegenteils. X zählt den anderen Fall.", "p gehört zu dem, was X zählt.", "Nimm die Wahrscheinlichkeit aus dem Text.")].filter((m) => Math.abs(m.value - mu) > 1e-9) }))],
    `Wie viele ${c.unit} sind ${a} % von ${n}?`, dt(mu), [wl("Erwartungswert", "μ = n · p.", `\\mu=n\\cdot p=${n}\\cdot ${dx(a / 100)}=${dx(mu)}\\,\\text{${c.unit}}`)]);
  const mt = dt(mu);
  const opts = [
    { t: `Auf lange Sicht gehören im Mittel etwa ${mt} der ${n} ${c.unit} dazu.`, ok: true, m: "" },
    { t: `In jeder Reihe gehören genau ${mt} der ${n} ${c.unit} dazu.`, ok: false, m: "Der Erwartungswert ist ein Mittelwert, keine feste Zahl in jeder Reihe." },
    { t: `Mehr als ${mt} der ${n} ${c.unit} können in keiner Reihe dazugehören.`, ok: false, m: "Es können auch mehr als μ dazugehören." },
    { t: `Weniger als ${mt} der ${n} ${c.unit} können nie dazugehören.`, ok: false, m: "Einzelne Reihen können weniger haben als μ." },
  ];
  const all = shuffle(rng, opts);
  const s2 = step("Wie deutest du μ im Zusammenhang?", [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Gilt μ ≈ ${mt} ${c.unit} in jeder einzelnen Reihe genau oder nur im Mittel vieler Reihen?`, opts[0].t, [wl("Deutung", "μ beschreibt den Mittelwert auf lange Sicht.", `\\mu=${dx(mu)}\\,\\text{${c.unit}}`)]);
  const fac = pick(rng, n % 2 === 0 ? [2, 3, 0.5] : [2, 3]);
  const n3 = Math.round(n * fac);
  const mu3 = (n3 * a) / 100;
  const s3 = step(`Wie groß ist μ, wenn ${n3} ${c.unit} betrachtet werden?`, [text("μ = ", nx(mu3, { unit: c.unit, mistakes: [pm(mu, "Das ist der Erwartungswert für die ursprüngliche Zahl. Die Zahl der betrachteten Fälle ist jetzt eine andere.", "μ = n · p hängt von n ab.", "Rechne mit dem neuen n.")].filter((m) => Math.abs(m.value - mu3) > 1e-9) }))],
    `Der Anteil ${a} % bleibt gleich. Wie ändert sich μ bei ${n3} statt ${n} ${c.unit}?`, dt(mu3), [wl("Erwartungswert", "μ = n · p mit dem neuen n.", `\\mu=${n3}\\cdot ${dx(a / 100)}=${dx(mu3)}\\,\\text{${c.unit}}`)]);
  void MU_P;
  return { intro, steps: [s1, s2, s3], context: `erw2 ${c.id}` };
}

function erwStufe3(rng: Rng): Draft {
  const w = retry(() => {
    const c = pick(rng, LIFE);
    const okPs = c.ps.filter((q) => q >= 10 && q <= 90);
    if (!okPs.length) return null;
    const a = pick(rng, okPs);
    const n = randInt(rng, 20, 50);
    const p = a / 100, mu = n * p;
    const fr = mu - Math.floor(mu);
    if (fr < 0.1 || fr > 0.9) return null;
    const mode = Math.floor((n + 1) * p);
    if (mode === Math.round(mu)) return null;
    const lo = Math.floor(mu), hi = Math.ceil(mu);
    const pl = binomPmf(n, p, lo), ph = binomPmf(n, p, hi);
    if (Math.abs(pl - ph) < 0.003 || edgeDist(pl, 4) < 0.05 || edgeDist(ph, 4) < 0.05) return null;
    return { c, a, n, p, mu, lo, hi, pl, ph, mode };
  });
  const { c, a, n, p, mu, lo, hi, pl, ph, mode } = w;
  const intro = [text(`${c.rate(`${a} %`)} Man betrachtet ${n} ${c.unit}. Die Zufallsgröße X ist ${c.xCount}.`)];
  const s1 = step("Bestimme den Erwartungswert μ von X.", [text("μ = ", nx(roundDec(mu, 2), { unit: c.unit }))], `Wie viele ${c.unit} sind ${a} % von ${n}?`, dt(mu), [wl("Erwartungswert", "μ = n · p.", `\\mu=n\\cdot p=${n}\\cdot ${dx(p)}=${dx(roundDec(mu, 2))}\\,\\text{${c.unit}}`)]);
  const mk = (k: number, v: number) => { const st = step(`Berechne $P(X=${k})$. Runde auf Zehntausendstel.`, [text(`P(X = ${k}) = `, nf(v, { round: 4, mistakes: [pm(roundDec(p ** k * (1 - p) ** (n - k), 4), "Der Binomialkoeffizient fehlt.", "Es gibt mehrere Möglichkeiten, die Treffer zu verteilen.", "Multipliziere mit (n über k).")].filter((m) => m.value > 0.00005) }))],
    `Berechne die Einzelwahrscheinlichkeit für k = ${k} bei n = ${n} mit p aus dem Text.`, f4(v),
    [wl("Rechner", `Einzelwahrscheinlichkeit der Binomialverteilung mit n = ${n} und p = ${dt(p)}.`, aligned([`P(X=${k})&=\\binom{${n}}{${k}}\\cdot ${dx(p)}^{${k}}\\cdot ${dx(roundDec(1 - p, 2))}^{${n - k}}`, `&\\approx ${t4(v)}`]))]);
    st.hintRetry = `Beginne mit ${dt(p)}^${k}. Welche beiden Faktoren fehlen noch?`;
    return st;
  };
  const s2 = mk(lo, pl), s3 = mk(hi, ph);
  const cand = [lo, hi, lo - 1, hi + 1];
  const opts = shuffle(rng, cand);
  const s4 = step("Welche Trefferzahl ist am wahrscheinlichsten?", [choiceFixed(opts.map(String), [opts.indexOf(mode)], Object.fromEntries(opts.map((o, i) => [i, o === lo - 1 || o === hi + 1 ? "Die höchste Säule liegt nahe bei μ: Vergleiche die beiden Nachbarwerte von μ." : "Vergleiche die beiden berechneten Wahrscheinlichkeiten."])))],
    `Vergleiche P(X = ${lo}) und P(X = ${hi}).`, `${mode}`, [wl("Vergleich", `Die höchste Säule steht bei ${mode}, nicht bei dem gerundeten Wert von μ.`, `P(X=${lo})\\approx ${t4(pl)},\\quad P(X=${hi})\\approx ${t4(ph)}`)]);
  return { intro, steps: [s1, s2, s3, s4], context: `erw3 ${c.id}` };
}
export const erwartungswertBlock: BlockDef = blkSafe("binkenn-erwartungswert", (level, rng) => (level === 1 ? erwStufe1(rng) : level === 2 ? erwStufe2(rng) : erwStufe3(rng)));

// ===========================================================================
// binkenn-varianz-sigma

function varStufe1(rng: Rng): Draft {
  const w = pick(rng, SQUARES);
  const p = pOf(w.a);
  const sg = Math.sqrt(w.v);
  const intros = [
    `X ist binomialverteilt mit n = ${w.n} und p = ${pTxt(p)}.`,
    `Ein Zufallsexperiment wird ${w.n}-mal durchgeführt. In jedem Versuch tritt ein Treffer mit der Wahrscheinlichkeit ${pTxt(p)} ein; X zählt die Treffer.`,
    `Ein Glücksrad wird ${w.n}-mal gedreht. Bei jeder Drehung bleibt der Zeiger mit der Wahrscheinlichkeit ${pTxt(p)} im Gewinnsektor stehen; X zählt die Gewinne.`,
    `Bei einer Serie aus ${w.n} unabhängigen Versuchen gelingt jeder mit der Wahrscheinlichkeit ${pTxt(p)}; X ist die Zahl der gelungenen Versuche.`,
  ];
  const intro = [text(pick(rng, intros))];
  const s1 = step("Berechne die Varianz V(X).", [text("V(X) = ", nx(w.v, { mistakes: [pm(muOf(w), "Das ist der Erwartungswert n · p. Für die Varianz fehlt der Faktor 1 − p.", "V(X) = n · p · (1 − p).", "Multipliziere noch mit 1 − p.")].filter((m) => m.value !== w.v) }))],
    `Setze n = ${w.n} und p = ${pTxt(p)} in n · p · (1 − p) ein.`, `${w.v}`, [wl("Varianz", "n · p · (1 − p).", `V(X)=n\\cdot p\\cdot(1-p)=${w.n}\\cdot ${dx(p)}\\cdot ${dx(roundDec(1 - p, 2))}=${w.v}`)]);
  s1.hintRetry = `Berechne zuerst n · p = ${w.n} · ${dt(p)} = ${dt(muOf(w))}. Welcher Faktor aus der Formel fehlt noch?`;
  const s2 = step("Berechne die Standardabweichung σ.", [text("σ = ", nx(sg, { mistakes: [pm(w.v, `${w.v} ist die Varianz. Die Standardabweichung ist die Wurzel daraus.`, "σ = √V.", "Ziehe die Wurzel aus der Varianz."), pm(roundDec(Math.sqrt(muOf(w)), 2), "Die Wurzel muss aus der Varianz gezogen werden, nicht aus μ.", "σ = √(n · p · (1 − p)).", "Verwende die Varianz.")].filter((m) => Math.abs(m.value - sg) > 1e-9) }))],
    `Ziehe die Wurzel aus n · p · (1 − p) mit n = ${w.n} und p = ${pTxt(p)}.`, `${sg}`, [wl("Standardabweichung", "σ = √V.", `\\sigma=\\sqrt{V(X)}=\\sqrt{${w.v}}=${sg}`)]);
  return { intro, steps: [s1, s2], context: `var1 ${w.n},${w.a}` };
}

function varStufe2(rng: Rng): Draft {
  const w = pick(rng, SURDS);
  const p = pOf(w.a);
  const sm = simplify(w.v)!;
  const sg = Math.sqrt(w.v);
  const intro = [text(`X ist binomialverteilt mit n = ${w.n} und p = ${pTxt(p)}.`)];
  const s1 = step("Berechne die Varianz V(X).", [text("V(X) = ", nx(w.v, { mistakes: [pm(muOf(w), "Das ist der Erwartungswert n · p. Für die Varianz fehlt der Faktor 1 − p.", "V(X) = n · p · (1 − p).", "Multipliziere noch mit 1 − p.")].filter((m) => m.value !== w.v) }))],
    `Setze n = ${w.n} und p = ${pTxt(p)} in n · p · (1 − p) ein.`, `${w.v}`, [wl("Varianz", "n · p · (1 − p).", `V(X)=${w.n}\\cdot ${dx(p)}\\cdot ${dx(roundDec(1 - p, 2))}=${w.v}`)]);
  s1.hintRetry = `Berechne zuerst n · p = ${w.n} · ${dt(p)} = ${dt(muOf(w))}. Welcher Faktor aus der Formel fehlt noch?`;
  const exact = rng() < 0.5;
  const s2 = exact
    ? step(`Gib σ als vereinfachte Wurzel an: ${"$"}\\sigma=a\\sqrt{b}${"$"} mit möglichst kleinem b.`, [fml(["\\sigma=", nf(sm.c, { mistakes: [pm(1, "Unter der Wurzel steht noch eine Quadratzahl als Faktor: Ziehe sie vor die Wurzel.", "Aus √(c² · r) wird c · √r.", "Zerlege V in ein Produkt mit einer Quadratzahl.")].filter((m) => m.value !== sm.c) }), "\\sqrt{", nf(sm.r, { mistakes: [pm(w.v, "Die Wurzel lässt sich noch vereinfachen.", "Unter der Wurzel steht noch eine Quadratzahl als Faktor.", "Zerlege V in ein Produkt mit einer Quadratzahl.")] }), "}"])],
      `Zerlege ${w.v} in ein Produkt mit einer Quadratzahl.`, `${sm.c}√${sm.r}`, [wl("Vereinfachen", `${w.v} = ${sm.c * sm.c} · ${sm.r}.`, `\\sigma=\\sqrt{${w.v}}=\\sqrt{${sm.c * sm.c}\\cdot ${sm.r}}=${sm.c}\\sqrt{${sm.r}}`)])
    : step("Berechne σ. Runde auf Hundertstel.", [text("σ = ", nf(sg, { round: 2, mistakes: [pm(w.v, "Das ist die Varianz. σ ist die Wurzel daraus.", "σ = √V.", "Ziehe die Wurzel aus der Varianz.")] }))],
      `Ziehe die Wurzel aus n · p · (1 − p) mit n = ${w.n} und p = ${pTxt(p)}.`, fx(sg, 2), [wl("Standardabweichung", "σ = √V.", `\\sigma=\\sqrt{${w.v}}\\approx ${tx(sg, 2)}`)]);
  void tx;
  return { intro, steps: [s1, s2], context: `var2 ${exact ? "exakt" : "gerundet"}` };
}

function varStufe3(rng: Rng): Draft {
  const w = retry(() => {
    const c = pick(rng, LIFE.filter((x) => ["led", "rad", "ticket"].includes(x.id)));
    const okPs = c.ps.filter((q) => ![2, 3, 9].includes(q));
    if (!okPs.length) return null;
    const a = pick(rng, okPs);
    const n = randInt(rng, 20, 160) * 5;
    const p = a / 100, v = n * p * (1 - p), sg = Math.sqrt(v);
    if (Math.abs(v * 100 - Math.round(v * 100)) > 1e-7) return null;
    if (edgeDist(sg, 2) < 0.05 || v < 6 || isSq(Math.round(v * 100) / 100)) return null;
    return { c, a, n, p, v: Math.round(v * 100) / 100, mu: n * p, sg };
  });
  const { c, a, n, p, v, mu, sg } = w;
  const intro = [text(`${c.rate(`${a} %`)} Man betrachtet ${n} ${c.unit}. Die Zufallsgröße X ist ${c.xCount}.`)];
  const s1 = step("Bestimme den Erwartungswert μ von X.", [text("μ = ", nx(roundDec(mu, 2), { unit: c.unit }))], `Wie viele ${c.unit} sind ${a} % von ${n}?`, dt(mu), [wl("Erwartungswert", "μ = n · p.", `\\mu=${n}\\cdot ${dx(p)}=${dx(roundDec(mu, 2))}\\,\\text{${c.unit}}`)]);
  const s2 = step("Berechne die Varianz V(X).", [text("V(X) = ", nx(v, { unit: unitSq(c.unit), mistakes: [pm(roundDec(mu, 2), "Das ist der Erwartungswert. Für die Varianz fehlt der Faktor 1 − p.", "V(X) = n · p · (1 − p).", "Multipliziere noch mit 1 − p.")].filter((m) => Math.abs(m.value - v) > 1e-9) }))],
    `Setze n = ${n} und den Anteil ${a} % in n · p · (1 − p) ein.`, dt(v), [wl("Varianz", "n · p · (1 − p).", `V(X)=${n}\\cdot ${dx(p)}\\cdot ${dx(roundDec(1 - p, 2))}=${dx(v)}\\,\\text{${c.unit}}^{2}`)]);
  s2.hintRetry = `Berechne zuerst n · p = ${n} · ${dt(p)} = ${dt(mu)}. Welcher Faktor aus der Formel fehlt noch?`;
  const s3 = step("Berechne die Standardabweichung σ. Runde auf Hundertstel.", [text("σ = ", nf(sg, { round: 2, unit: c.unit, mistakes: [pm(roundDec(Math.sqrt(mu), 2), "Die Wurzel muss aus der Varianz gezogen werden, nicht aus μ.", "σ = √(n · p · (1 − p)).", "Verwende die Varianz.")].filter((m) => roundDec(m.value, 2) !== roundDec(sg, 2)) }))],
    `Welche der berechneten Zahlen in ${c.unit}² ist die Varianz V? Was machst du damit für σ?`, fx(sg, 2), [wl("Standardabweichung", "σ = √V.", `\\sigma=\\sqrt{${dx(v)}}\\,\\text{${c.unit}}\\approx ${tx(sg, 2)}\\,\\text{${c.unit}}`)]);
  const mu1 = roundDec(mu, 1), sg1 = Math.round(sg);
  const opts = [
    { t: `Die Anzahl weicht typischerweise um etwa ${sg1} ${c.unit} vom Erwartungswert ${dt(mu1)} ab.`, ok: true, m: "" },
    { t: `In jeder Reihe ist die Anzahl genau gleich dem Erwartungswert ${dt(mu1)}, höchstens ${sg1} ${c.unit} weniger.`, ok: false, m: "σ misst die typische Abweichung, keine Obergrenze." },
    { t: `Die Anzahl weicht nie um mehr als ${sg1} ${c.unit} vom Erwartungswert ${dt(mu1)} ab.`, ok: false, m: "Auch größere Abweichungen kommen vor; σ ist keine Höchstgrenze." },
    { t: `Im Mittel sind es ${sg1} ${c.unit}; die Abweichung beträgt ${dt(mu1)}.`, ok: false, m: "Der Mittelwert ist μ, nicht σ." },
  ];
  const all = shuffle(rng, opts);
  const s4 = step("Wie deutest du σ?", [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Vergleiche die vier Sätze zu μ ≈ ${dt(mu1)} und ${sg1} ${c.unit}: Welcher beschreibt eine Streuung, welcher eine Obergrenze?`, opts[0].t, [wl("Deutung", "σ ist ein Maß für die typische Abweichung vom Erwartungswert.", `\\mu\\approx ${dx(mu1)}\\,\\text{${c.unit}},\\quad\\sigma\\approx ${dx(sg1)}\\,\\text{${c.unit}}`)]);
  return { intro, steps: [s1, s2, s3, s4], context: `var3 ${c.id}` };
}
export const varianzBlock: BlockDef = blkSafe("binkenn-varianz-sigma", (level, rng) => (level === 1 ? varStufe1(rng) : level === 2 ? varStufe2(rng) : varStufe3(rng)));

// ===========================================================================
// binkenn-parameter-rueckwaerts

function rueckStufe1(rng: Rng): Draft {
  const askN = rng() < 0.6;
  const w = retry(() => {
    const a = pick(rng, [10, 20, 25, 30, 40, 50, 60, 75, 80]);
    const n = randInt(rng, 4, 60) * 10;
    const mu = (n * a) / 100;
    return Number.isInteger(mu) ? { a, n, mu } : null;
  });
  const { a, n, mu } = w;
  const p = pOf(a);
  const intro = [text(askN ? `X ist binomialverteilt mit der Trefferwahrscheinlichkeit p = ${pTxt(p)} und dem Erwartungswert μ = ${mu}.` : `X ist binomialverteilt mit n = ${n} und dem Erwartungswert μ = ${mu}.`)];
  const s1 = askN
    ? step("Wie groß ist n?", [text("n = ", nx(n, { mistakes: [pm(roundDec(mu * p, 2), "Das ist μ · p. Gesucht ist die Zahl, die mit p multipliziert μ ergibt: Teile durch p.", "μ = n · p.", "Stelle μ = n · p nach n um.")].filter((m) => m.value !== n) }))],
      `Welche Zahl mal ${pTxt(p)} ergibt ${mu}?`, `${n}`, [wl("Umstellen", "μ = n · p, also n = μ : p.", `n=\\frac{\\mu}{p}=\\frac{${mu}}{${dx(p)}}=${n}`)])
    : step("Wie groß ist p?", [text("p = ", nx(p, { mistakes: [pm(n / mu, "Das ist n : μ, also der Kehrwert von p.", "μ = n · p.", "Stelle μ = n · p nach p um."), pm(mu, "Das ist μ, keine Wahrscheinlichkeit.", "p liegt zwischen 0 und 1.", "Teile μ durch n.")].filter((m) => m.value !== p && m.value > 0) }))],
      `Welcher Anteil von ${n} ergibt ${mu}?`, dt(p), [wl("Umstellen", "μ = n · p, also p = μ : n.", `p=\\frac{\\mu}{n}=\\frac{${mu}}{${n}}=${dx(p)}`)]);
  return { intro, steps: [s1], context: `rueck1 ${askN ? "n" : "p"}` };
}

function rueckStufe2(rng: Rng): Draft {
  const w = retry(() => {
    const a = pick(rng, [10, 20, 25, 30, 40, 60, 70, 75, 80, 90]);
    const n = randInt(rng, 4, 50) * 10;
    const mu = (n * a) / 100;
    const v = (n * a * (100 - a)) / 10000;
    return Number.isInteger(mu) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 ? { a, n, mu, v } : null;
  });
  const { a, n, mu, v } = w;
  const p = pOf(a), q = roundDec(1 - p, 2);
  const intro = [text(`X ist binomialverteilt mit dem Erwartungswert μ = ${mu} und der Varianz V(X) = ${dt(v)}.`)];
  const s1 = step("Bestimme 1 − p.", [text("1 − p = ", nx(q, { mistakes: [pm(p, "Das ist p. Der Quotient V : μ ergibt 1 − p.", "V : μ = (n · p · (1 − p)) : (n · p) = 1 − p.", "Teile V durch μ.")].filter((m) => m.value !== q) }))],
    `Teile V = ${dt(v)} durch μ = ${mu}. Welcher Anteil bleibt übrig?`, dt(q), [wl("Quotient", "V : μ = 1 − p.", `1-p=\\frac{V(X)}{\\mu}=\\frac{${dx(v)}}{${mu}}=${dx(q)}`)]);
  const s2 = step("Bestimme p.", [text("p = ", nx(p, { mistakes: [pm(q, "Das ist 1 − p.", "p = 1 − (1 − p).", "Ziehe 1 − p von 1 ab.")].filter((m) => m.value !== p) }))],
    `Ziehe V : μ = ${dt(v)} : ${mu} von 1 ab.`, dt(p), [wl("p", "p = 1 − (1 − p).", `p=1-${dx(q)}=${dx(p)}`)]);
  const s3 = step("Bestimme n.", [text("n = ", nx(n, { mistakes: [pm(roundDec(mu * p, 2), "Teile μ durch p, multipliziere nicht.", "μ = n · p.", "Stelle μ = n · p nach n um.")].filter((m) => m.value !== n) }))],
    `Es gilt n · p = ${mu}. Wie stellst du diese Gleichung nach n um?`, `${n}`, [wl("n", "n = μ : p.", `n=\\frac{\\mu}{p}=\\frac{${mu}}{${dx(p)}}=${n}`)]);
  return { intro, steps: [s1, s2, s3], context: `rueck2 ${a}` };
}

function rueckStufe3(rng: Rng): Draft {
  const w = retry(() => {
    const a = pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 45]);
    const n = pick(rng, [40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400]);
    const v = (n * a * (100 - a)) / 10000;
    return Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 ? { a, n, v } : null;
  });
  const { a, n, v } = w;
  const p1 = pOf(a), p2 = roundDec(1 - p1, 2);
  const vp = Math.round(p1 * p2 * 1e6) / 1e6;
  const intro = [text(`X ist binomialverteilt mit n = ${n} und der Varianz V(X) = ${dt(v)}.`)];
  const s1 = step("Stelle die Gleichung für p auf: Wie groß ist p · (1 − p)?", [fml(["p\\cdot(1-p)=", nf(vp, { mistakes: [pm(v, "Das ist V. Teile V noch durch n.", "V = n · p · (1 − p).", "Teile durch n.")].filter((m) => m.value !== vp) })])],
    `Teile V = ${dt(v)} durch n = ${n}.`, dt(vp), [wl("Gleichung", "V(X) = n · p · (1 − p).", `p\\cdot(1-p)=\\frac{V(X)}{n}=\\frac{${dx(v)}}{${n}}=${dx(vp)}`)]);
  const acc = `x = ${p1} or x = ${p2}`;
  const s2 = step("Bestimme beide möglichen Werte für p.", [text("p = ", nf(p1, { accept: acc, distinct: "p" }), " oder p = ", nf(p2, { accept: acc, distinct: "p" }))],
    `Gesucht sind zwei Zahlen mit Summe 1 und Produkt V : n = ${dt(v)} : ${n}.`, `${dt(p1)}; ${dt(p2)}`,
    [wl("Lösen", "Die beiden Lösungen ergeben zusammen 1.", `p^{2}-p+${dx(vp)}=0\\;\\Rightarrow\\;p=${dx(p1)}\\;\\text{oder}\\;p=${dx(p2)}`)]);
  const big = Math.max(p1, p2);
  const mu = n * big;
  const s3 = step("Bestimme den Erwartungswert μ für die größere der beiden Trefferwahrscheinlichkeiten.", [text("μ = ", nx(mu, { mistakes: [pm(n * Math.min(p1, p2), "Das ist μ für die kleinere Wahrscheinlichkeit.", "μ = n · p mit dem größeren p.", "Nimm die größere der beiden Wahrscheinlichkeiten.")].filter((m) => m.value !== mu) }))],
    `Setze n = ${n} und das größere p aus dem zweiten Schritt in μ = n · p ein.`, dt(mu), [wl("Erwartungswert", "μ = n · p mit dem größeren p.", `\\mu=${n}\\cdot ${dx(big)}=${dx(mu)}`)]);
  void s3;
  return { intro, steps: [s1, s2, s3], context: `rueck3 ${a}` };
}
export const rueckwaertsBlock: BlockDef = blkSafe("binkenn-parameter-rueckwaerts", (level, rng) => (level === 1 ? rueckStufe1(rng) : level === 2 ? rueckStufe2(rng) : rueckStufe3(rng)));

