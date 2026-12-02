// Jahrgang 12/13 · Kapitel 10 (Datei b): normmod-parameter, normmod-wahrscheinlichkeit-modell, normmod-sigma-anteil-guete (10.2).
// Siehe scratchpad q/DESIGN-KAP10.md. Bausteine: util-k12-k10.ts, util-k12-k10a.ts, util-k12-k10b.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { blk, choiceFixed, nf, pick, randInt, retry, tableOf, text, wl, type MOpt } from "./util-k12-k8";
import { roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { NCTX, gridRound, nctxLead, nevProb, nevText, nevTex, normSf, normCdf, type NEv } from "./util-k12-k10";
import { aligned, choiceBal, edgeOk } from "./util-k12-k10a";
import { chain, fd, fx, frac, hasDec, listText, mean, normSample, normStrata, nearestK, ORD_F, farKs, sdN, sdN1, ssq, tn, tt, U, sortedAsc, mixMulti, type Draft } from "./util-k12-k10b";

const mis = (value: number, message: string, why?: string, next?: string): Mistake => ({ value, message, ...(why ? { why } : {}), ...(next ? { next } : {}) });
/** Summe der Terme, bei mehr als drei Termen gekürzt: a + … + z */
const abbr = (terms: string[]): string => (terms.length > 3 ? `${terms[0]}+\\ldots+${terms[terms.length - 1]}` : terms.join("+"));
const near = (a: number, b: number, d: number): boolean => roundDec(a, d) === roundDec(b, d);

// ===========================================================================
// normmod-parameter

interface LCtx { id: string; lead: (n: number) => string; unit: string; dec: number; base: number[]; stepV: number; kmax: number }
const LCTX: LCtx[] = [
  { id: "schraube", lead: (n) => `Bei ${n} Schrauben wurde die Länge gemessen (in mm):`, unit: "mm", dec: 1, base: [25, 30, 40, 50, 60], stepV: 0.1, kmax: 5 },
  { id: "glas", lead: (n) => `Bei ${n} Honiggläsern wurde das Füllgewicht gemessen (in g):`, unit: "g", dec: 0, base: [250, 340, 380, 500], stepV: 1, kmax: 7 },
  { id: "akku", lead: (n) => `Bei ${n} Tablets wurde die Akkulaufzeit gemessen (in h):`, unit: "h", dec: 1, base: [9, 10, 11, 12, 14], stepV: 0.1, kmax: 6 },
  { id: "druck", lead: (n) => `Bei ${n} Fahrradreifen wurde der Luftdruck gemessen (in bar):`, unit: "bar", dec: 1, base: [3.5, 4, 4.5, 5], stepV: 0.1, kmax: 4 },
  { id: "temp", lead: (n) => `An ${n} Tagen wurde die Mittagstemperatur gemessen (in °C):`, unit: "°C", dec: 1, base: [18, 20, 22, 24], stepV: 0.5, kmax: 5 },
  { id: "bahn", lead: (n) => `Bei ${n} Fahrten wurde die Fahrzeit einer Buslinie gemessen (in min):`, unit: "min", dec: 0, base: [24, 30, 36, 42], stepV: 1, kmax: 6 },
];

function pmS1(rng: Rng): Draft {
  const { c, xs, m, s, sA } = retry(() => {
    const c0 = pick(rng, LCTX);
    const n0 = pick(rng, [8, 10]);
    const b = pick(rng, c0.base);
    const xs0 = Array.from({ length: n0 }, () => roundDec(b + randInt(rng, -c0.kmax, c0.kmax) * c0.stepV, c0.dec));
    const m0 = mean(xs0), s0 = sdN(xs0), sa0 = sdN1(xs0);
    const ok = new Set(xs0).size >= 5 && hasDec(m0, 2) && s0 > 0 && edgeOk(s0, 2, 0.1) && !near(s0, sa0, 2) && s0 >= (c0.dec === 0 ? 0.8 : 0.1);
    return ok ? { c: c0, xs: xs0, m: roundDec(m0, 4), s: s0, sA: sa0 } : null;
  });
  const n = xs.length, dec = c.dec;
  const sum = roundDec(xs.reduce((a, b) => a + b, 0), 4);
  const s1 = {
    ...step("Bestimme den Mittelwert x̄. Runde auf zwei Dezimalen.", [text("x̄ = ", nf(m, { round: 2, unit: c.unit, mistakes: [mis(sum, "Das ist die Summe aller Werte.", "Der Mittelwert ist die Summe geteilt durch die Anzahl der Werte.", "Teile durch die Anzahl der Werte.")] }))],
      `Welche Summe ergeben die ${n} Messwerte in ${c.unit}?`, `x̄ = ${fd(m, 2)} ${c.unit}`,
      [wl("Mittelwert", "Summe aller Werte durch ihre Anzahl:", `\\bar{x}=${frac(`${fx(sum, dec)}${U(c.unit)}`, n)}=${fx(m, 2)}${U(c.unit)}`)]),
    hintRetry: `Beginne mit ${tt(xs[0])} + ${tt(xs[1])} = ${tt(roundDec(xs[0] + xs[1], 2))} ${c.unit}. Addiere die übrigen ${n - 2} Werte dazu.`,
  };
  const ss = roundDec(ssq(xs), 6);
  const s2 = {
    ...step("Bestimme die Standardabweichung s. Teile bei der Rechnung durch n und runde auf zwei Dezimalen.", [text("s = ", nf(s, { round: 2, unit: c.unit, mistakes: [mis(roundDec(sA, 2), "Hier wird durch n − 1 geteilt, nicht durch n.", "Im Modell wird s als Standardabweichung der Werte selbst verwendet: Division durch n.", "Wähle am Gerät die Standardabweichung der Grundgesamtheit."), mis(roundDec(s * s, 2), "Das ist die Varianz s²; gesucht ist s.", "s ist die Wurzel aus der Varianz.", "Ziehe die Wurzel.")].filter((x) => !near(x.value, s, 2)) }))],
      `Wie weit weichen die ${n} Messwerte vom Mittelwert ab?`, `s ≈ ${fd(s, 2)} ${c.unit}`,
      [wl("Standardabweichung", "Mittlere quadratische Abweichung vom Mittelwert, Wurzel daraus (Division durch n):", aligned([`s=\\sqrt{${frac(`${tn(ss)}${U(c.unit)}^{2}`, n)}}`, `\\approx ${fx(s, 2)}${U(c.unit)}`]))]),
    hintRetry: `Die quadrierten Abweichungen ergeben zusammen ${fd(ss, 2)} ${c.unit}². Wie groß ist der Mittelwert dieser Quadrate?`,
  };
  const Q: { q: string; ok: string; bad: [string, string][]; hint: string }[] = [
    { q: "Wofür ist x̄ ein Schätzwert?", ok: "für den Erwartungswert μ der Verteilung", bad: [["für die Standardabweichung σ", "Die Standardabweichung beschreibt die Streuung; x̄ beschreibt die Lage."], ["für die Varianz σ²", "Die Varianz beschreibt die Streuung; x̄ beschreibt die Lage."], ["für die Anzahl n der gemessenen Werte", "n wird gezählt, nicht geschätzt."], ["für den größten möglichen Wert der Messgröße", "x̄ liegt in der Mitte der Werte, nicht am Rand."], ["für den Median, also den mittleren Wert", "x̄ schätzt den Erwartungswert; der Median ist ein anderer Kennwert."]], hint: `x̄ liegt in der Mitte der ${n} Werte. Schätzt x̄ die Lage oder die Streuung?` },
    { q: "Wofür ist s ein Schätzwert?", ok: "für die Standardabweichung σ der Verteilung", bad: [["für den Erwartungswert μ", "μ beschreibt die Lage; s beschreibt die Streuung."], ["für die Varianz σ²", "Die Varianz ist das Quadrat der Standardabweichung, also s²."], ["für den Mittelwert x̄ der Werte", "x̄ ist selbst der Schätzwert für μ."], ["für die Anzahl n der gemessenen Werte", "n wird gezählt; s misst, wie weit die Werte streuen."], ["für die Spannweite, also größter minus kleinster Wert", "Die Spannweite nutzt nur zwei Werte; s mittelt die Abweichungen vom Mittelwert."]], hint: `Die ${n} Werte streuen um x̄. Ist s ein Schätzwert für die Lage oder für die Streuung?` },
    { q: "Wofür ist s² ein Schätzwert?", ok: "für die Varianz σ² der Verteilung", bad: [["für den Erwartungswert μ", "μ beschreibt die Lage, s² die Streuung."], ["für die Standardabweichung σ", "Die Standardabweichung wäre s, nicht s²."], ["für die Anzahl n der gemessenen Werte", "n wird gezählt, nicht geschätzt."], ["für den Mittelwert x̄ der Werte", "x̄ schätzt μ."], ["für das Quadrat des Mittelwerts x̄", "Der Mittelwert wird nicht quadriert; s² misst die Streuung."]], hint: `s² ist das Quadrat von s. Schätzt s² die Lage oder die Streuung?` },
  ];
  const q = pick(rng, Q);
  const s3 = step(q.q, [choiceBal(rng, { text: q.ok, ok: true }, q.bad.map(([t, m]) => ({ text: t, ok: false, msg: m })))], q.hint, q.ok, [wl("Schätzwerte", "Mittelwert und Standardabweichung der Werte dienen als μ und σ der Normalverteilung.")]);
  return { intro: [text(c.lead(n)), text(listText(xs, dec))], steps: [s1, s2, s3], context: `normmod-parameter 1 ${c.id}` };
}

interface FCtx { id: string; lead: (n: number) => string; head: string; unit: string; starts: number[]; steps: number[] }
const FCTX: FCtx[] = [
  { id: "groesse", lead: (n) => `Die Körpergröße von ${n} Jugendlichen wurde gemessen.`, head: "Größe in cm", unit: "cm", starts: [160, 162, 164, 166, 168, 170], steps: [1, 2, 3] },
  { id: "schulweg", lead: (n) => `${n} Schülerinnen und Schüler haben ihre Schulweg-Dauer angegeben.`, head: "Dauer in min", unit: "min", starts: [5, 10, 15, 20], steps: [2, 3, 5] },
  { id: "paket", lead: (n) => `Von ${n} Päckchen wurde das Gewicht bestimmt.`, head: "Gewicht in g", unit: "g", starts: [480, 490, 500, 520], steps: [2, 5, 10] },
  { id: "lampe", lead: (n) => `Bei ${n} LED-Lampen wurde die Brenndauer getestet.`, head: "Dauer in h", unit: "h", starts: [1000, 1100, 1200], steps: [20, 25, 50] },
  { id: "puls", lead: (n) => `Bei ${n} Personen wurde der Ruhepuls gemessen.`, head: "Puls in 1/min", unit: "1/min", starts: [56, 58, 60, 62], steps: [2, 3, 4] },
];
function pmS2(rng: Rng): Draft {
  const { c, vals, cnt, tot, m, s, sA } = retry(() => {
    const c0 = pick(rng, FCTX);
    const st = pick(rng, c0.steps), a0 = pick(rng, c0.starts);
    const vals0 = [0, 1, 2, 3, 4].map((i) => a0 + i * st);
    const prof = [1, 3, 5, 3, 1];
    const f = randInt(rng, 1, 2) + rng() * 0.8;
    let cnt0 = prof.map((p) => Math.max(1, Math.round(p * f * (0.7 + rng() * 0.6))));
    if (rng() < 0.5) cnt0 = cnt0.map((v, i) => (i < 2 ? Math.max(1, v + randInt(rng, 0, 2) * (i === 1 ? 1 : 0)) : v));
    const t0 = cnt0.reduce((a, b) => a + b, 0);
    const xs = vals0.flatMap((v, i) => Array(cnt0[i]).fill(v));
    const m0 = mean(xs), s0 = sdN(xs), sa0 = sdN1(xs);
    const ok = t0 >= 20 && t0 <= 40 && Math.max(...cnt0) <= 12 && !hasDec(m0, 0) && s0 >= 0.5 && edgeOk(m0, 2, 0.1) && edgeOk(s0, 2, 0.1) && !near(s0, sa0, 2);
    return ok ? { c: c0, vals: vals0, cnt: cnt0, tot: t0, m: m0, s: s0, sA: sa0 } : null;
  });
  const xs = vals.flatMap((v, i) => Array(cnt[i]).fill(v) as number[]);
  const tab = tableOf([[c.head], ["Anzahl"]], vals.map((v, i) => [[String(v)], [String(cnt[i])]]));
  const s1 = {
    ...step("Wie viele Werte enthält die Tabelle insgesamt?", [text("Gesamtzahl = ", nf(tot, { mistakes: [mis(vals.length, "Das ist die Zahl der Zeilen; gezählt wird mit den Anzahlen.", "Jede Zeile steht für mehrere Werte.", "Addiere die Anzahlen.")] }))], `Addiere die ${vals.length} Anzahlen aus der Zeile „Anzahl“, zum Beispiel ${cnt[0]} aus der ersten Zeile.`, `${tot}`,
      [wl("Gesamtzahl", "Die Anzahlen werden addiert:", `${cnt.join("+")}=${tot}`)]),
    hintRetry: `Die ersten beiden Anzahlen ergeben ${cnt[0]} + ${cnt[1]} = ${cnt[0] + cnt[1]}. Zähle die weiteren Anzahlen dazu.`,
  };
  const sumX = vals.reduce((a, v, i) => a + v * cnt[i], 0);
  const s2 = {
    ...step("Bestimme den Mittelwert x̄. Runde auf zwei Dezimalen.", [text("x̄ = ", nf(m, { round: 2, unit: c.unit, mistakes: [mis(roundDec(mean(vals), 2), "Jeder Wert zählt so oft, wie seine Anzahl angibt.", "Das ist der ungewichtete Mittelwert der Tabellenwerte.", "Gewichte jeden Wert mit seiner Anzahl.")].filter((x) => !near(x.value, m, 2)) }))],
      `Der Wert ${vals[0]} ${c.unit} steht ${cnt[0]}-mal in der Tabelle. Wie viel trägt er zur Summe bei?`, `x̄ ≈ ${fd(m, 2)} ${c.unit}`,
      [wl("Gewichteter Mittelwert", "Summe aus Wert mal Anzahl, geteilt durch die Gesamtzahl:", aligned([`\\bar{x}=${frac(abbr(vals.map((v, i) => `${v}\\cdot ${cnt[i]}`)), tot)}`, `=${frac(sumX, tot)}\\approx ${fx(m, 2)}${U(c.unit)}`]))]),
    hintRetry: `Die erste Zeile trägt ${vals[0]} · ${cnt[0]} = ${vals[0] * cnt[0]} ${c.unit} bei. Rechne das für die weiteren Zeilen genauso.`,
  };
  const s3 = {
    ...step("Bestimme die Standardabweichung s (Division durch n). Runde auf zwei Dezimalen.", [text("s = ", nf(s, { round: 2, unit: c.unit, mistakes: [mis(roundDec(sA, 2), "Hier wird durch n − 1 geteilt, nicht durch n.", "Das Modell nutzt die Standardabweichung der Werte selbst.", "Wähle am Gerät die Standardabweichung der Grundgesamtheit.")].filter((x) => !near(x.value, s, 2)) }))],
      `Welche Abweichung vom Mittelwert hat der Wert ${vals[0]} ${c.unit}?`, `s ≈ ${fd(s, 2)} ${c.unit}`,
      [wl("Standardabweichung", "Gewichtete Abweichungsquadrate, Division durch die Gesamtzahl:", aligned([`s^{2}&=${frac(abbr(vals.map((v, i) => `${cnt[i]}\\cdot(${v}-\\bar{x})^{2}`)), tot)}`, `&=${frac(tn(roundDec(vals.reduce((a, v, i) => a + cnt[i] * (v - m) ** 2, 0), 2)), tot)}`, `&\\approx ${fx(s * s, 2)}${U(c.unit)}^{2}`, `s&=\\sqrt{${fx(s * s, 2)}}${U(c.unit)}\\approx ${fx(s, 2)}${U(c.unit)}`]))]),
    hintRetry: `Die erste Abweichung ist ${vals[0]} − ${fd(m, 2)} = ${tt(roundDec(vals[0] - m, 2))} ${c.unit}. Was machst du mit dieser Abweichung?`,
  };
  const mp = `μ = ${fd(m, 2)} ${c.unit} und σ = ${fd(s, 2)} ${c.unit}`;
  const wrongs: MOpt[] = [
    { text: `μ = ${fd(s, 2)} ${c.unit} und σ = ${fd(m, 2)} ${c.unit}`, ok: false, msg: "Der Mittelwert x̄ schätzt μ, die Standardabweichung s schätzt σ." },
    { text: `μ = ${fd(m, 2)} ${c.unit} und σ = ${fd(s * s, 2)} ${c.unit}`, ok: false, msg: "Für σ wird die Standardabweichung s genommen, nicht die Varianz." },
    { text: `μ = ${fd(vals[2], 2)} ${c.unit} und σ = ${fd(s, 2)} ${c.unit}`, ok: false, msg: "μ wird aus allen Werten mit ihren Anzahlen bestimmt, nicht nur der mittleren Zeile." },
    { text: `μ = ${fd(m, 2)} ${c.unit} und σ = ${fd(sA, 2)} ${c.unit}`, ok: false, msg: "Hier wird s mit Division durch n − 1 gerechnet." },
    { text: `μ = ${fd(mean(vals), 2)} ${c.unit} und σ = ${fd(s, 2)} ${c.unit}`, ok: false, msg: "Für μ zählt jeder Wert so oft, wie seine Anzahl angibt." },
  ].filter((o, i, a) => o.text !== mp && a.findIndex((x) => x.text === o.text) === i);
  const s4 = step("Welche Normalverteilung beschreibt die Daten?", [choiceBal(rng, { text: mp, ok: true }, wrongs)], `Für die ${tot} Werte hast du x̄ und s berechnet. Welche Antwort setzt beide an die richtigen Stellen?`, mp, [wl("Modell", "Mittelwert und Standardabweichung der Daten werden zu μ und σ:", `\\mu=\\bar{x}\\approx ${fx(m, 2)}${U(c.unit)},\\quad \\sigma=s\\approx ${fx(s, 2)}${U(c.unit)}`)]);
  void xs;
  return { intro: [text(c.lead(tot)), tab], steps: [s1, s2, s3, s4], context: `normmod-parameter 2 ${c.id}` };
}

interface CCtx { id: string; lead: string; unit: string; starts: number[]; widths: number[] }
const CCTX: CCtx[] = [
  { id: "tempo", lead: "Die Geschwindigkeiten von Fahrzeugen an einer Messstelle wurden in Klassen erfasst.", unit: "km/h", starts: [20, 30, 40, 50], widths: [10] },
  { id: "groesse", lead: "Die Körpergrößen der Jugendlichen eines Jahrgangs wurden in Klassen erfasst.", unit: "cm", starts: [150, 155, 160], widths: [5] },
  { id: "zeit", lead: "Die Bearbeitungszeiten einer Prüfung wurden in Klassen erfasst.", unit: "min", starts: [30, 40, 50, 60], widths: [5, 10] },
  { id: "gewicht", lead: "Die Füllgewichte von Zuckertüten wurden in Klassen erfasst.", unit: "g", starts: [980, 985, 990], widths: [5] },
  { id: "akku", lead: "Die Laufzeiten von Fahrrad-Akkus wurden in Klassen erfasst.", unit: "h", starts: [6, 8, 10], widths: [1, 2] },
];
interface Cls { a: number; b: number; w: number; rel: number; mid: number }
function classesOf(rng: Rng, c: CCtx, unequal: boolean): Cls[] | null {
  const w = pick(rng, c.widths), a0 = pick(rng, c.starts);
  const ws = unequal ? [2 * w, w, w, 2 * w] : [w, w, w, w];
  const e = 2 * randInt(rng, 2, 8), d = 2 * randInt(rng, 5, 15), f = 2 * randInt(rng, 5, 20);
  const rest = 100 - e - d - f;
  if (rest < 4 || rest % 2 !== 0 || rest > 30) return null;
  const rel = [e, d, f, rest];
  const top = Math.max(...rel);
  if (rel[0] === top || rel[3] === top || rel[0] > rel[1] || rel[3] > rel[2]) return null;
  let a = a0;
  return ws.map((wi, i) => { const k = { a, b: a + wi, w: wi, rel: rel[i], mid: a + wi / 2 }; a += wi; return k; });
}
const clsLabel = (k: Cls): string => `[${tt(k.a)}; ${tt(k.b)})`;
const clsStats = (cl: Cls[]): { m: number; s: number; lowM: number } => {
  const m = cl.reduce((a, k) => a + k.mid * k.rel / 100, 0);
  const v = cl.reduce((a, k) => a + ((k.mid - m) ** 2) * k.rel / 100, 0);
  return { m: roundDec(m, 6), s: Math.sqrt(v), lowM: cl.reduce((a, k) => a + k.a * k.rel / 100, 0) };
};
function pmS3(rng: Rng): Draft {
  const { c, cls, unequal, m, s, lowM, r } = retry(() => {
    const c0 = pick(rng, CCTX);
    const un = rng() < 0.5;
    const k = classesOf(rng, c0, un);
    if (!k) return null;
    const st = clsStats(k);
    const rr = st.s >= 3 ? 1 : 2;
    return hasDec(st.m, 2) && edgeOk(st.s, rr, 0.1) && st.s > 0.3 ? { c: c0, cls: k, unequal: un, m: st.m, s: st.s, lowM: st.lowM, r: rr } : null;
  });
  const u = c.unit;
  const rows = cls.map((k) => unequal ? [[clsLabel(k)], [`${fd(k.rel / k.w, 1)}`]] : [[clsLabel(k)], [`${k.rel} %`]]);
  const tab = tableOf([["Klasse"], [unequal ? `Dichte (in % je ${u})` : "Anteil"]], rows);
  const steps = [];
  if (unequal) {
    const wide = rng() < 0.5 ? cls[0] : cls[3];
    steps.push(step(`Wie groß ist der Anteil der Klasse ${clsLabel(wide)}? Gib ihn in Prozent an.`, [text("Anteil = ", nf(wide.rel, { unit: "%", mistakes: [mis(roundDec(wide.rel / wide.w, 1), "Das ist die Dichte, nicht der Anteil.", "Anteil = Dichte mal Klassenbreite.", "Multipliziere mit der Klassenbreite.")] }))], `Die Dichte der Klasse ${clsLabel(wide)} steht in der Tabelle. Womit multiplizierst du sie?`, `${wide.rel} %`,
      [wl("Anteil", "Der Anteil einer Klasse ist Dichte mal Klassenbreite:", `${fx(wide.rel / wide.w, 1)}\\,\\frac{\\%}{\\text{${u}}}\\cdot ${tn(wide.w)}\\,\\text{${u}}=${wide.rel}\\,\\%`)]));
  } else {
    steps.push(step("Alle Klassen sind gleich breit. Warum lassen sich die Anteile in der Tabelle direkt vergleichen?",
      [choiceBal(rng,
        { text: "Weil bei gleicher Breite jede Klasse gleich viele Einheiten umfasst: Der Anteil zeigt direkt die Höhe des Rechtecks.", ok: true },
        [
          { text: "Weil die Anteile in Prozent angegeben sind.", ok: false, msg: "Auch Prozente muss man auf die Klassenbreite beziehen, wenn die Breiten verschieden sind." },
          { text: "Weil die Summe der Anteile 100 % ergibt.", ok: false, msg: "Das gilt bei jeder Einteilung; über den Vergleich der Klassen sagt es nichts." },
          { text: "Weil die Klassenmitten gleich weit auseinanderliegen.", ok: false, msg: "Der Abstand der Mitten allein reicht nicht: Bei verschieden breiten Klassen braucht man die Dichte (Anteil : Breite)." },
        ])],
      `Alle Klassen sind ${cls[0].w} ${u} breit. Was gilt dann für jedes Rechteck?`,
      "gleiche Klassenbreite → Anteile direkt vergleichbar",
      [wl("Klassenbreite", "Bei gleicher Breite ist der Anteil proportional zur Höhe; bei verschieden breiten Klassen vergleicht man die Dichte (Anteil : Breite).", `\\text{Anteil}=\\text{Dichte}\\cdot\\text{Klassenbreite}`)]));
  }
  steps.push({
    ...step("Bestimme die Klassenmitten.", [tableOf([["Klasse"], ["Mitte"]], cls.map((k) => [[clsLabel(k)], [nf(k.mid, { decimal: true, unit: u, mistakes: [mis(k.a, "Das ist die untere Klassengrenze, gesucht ist die Mitte der Klasse.", "Die Klassenmitte liegt genau zwischen den Grenzen.", "Bilde das Mittel der beiden Grenzen.")] })]]))],
      `Welche Zahl liegt genau zwischen ${tt(cls[0].a)} und ${tt(cls[0].b)} ${u}?`, cls.map((k) => tt(k.mid)).join(" · "), [wl("Klassenmitten", "Mitte einer Klasse = Mittel der beiden Grenzen:", cls.map((k) => `${tn(k.mid)}\\,\\text{${u}}`).join(",\\,"))]),
    hintRetry: `Für die Klasse ${clsLabel(cls[0])} ergibt ${tt(cls[0].a)} + ${tt(cls[0].b)} = ${tt(cls[0].a + cls[0].b)}. Was machst du mit dieser Summe?`,
  });
  const meanT = cls.map((k) => `${tn(k.mid)}\\cdot ${tn(k.rel / 100)}`);
  steps.push({
    ...step("Bestimme den Mittelwert x̄ mit den Klassenmitten. Runde auf zwei Dezimalen.", [text("x̄ = ", nf(m, { round: 2, unit: u, mistakes: [mis(roundDec(lowM, 2), "Rechne mit den Klassenmitten, nicht mit den unteren Grenzen.", "Die Mitte repräsentiert alle Werte der Klasse.", "Setze die Klassenmitten ein.")].filter((x) => !near(x.value, m, 2)) }))],
      `Mit welchem Anteil geht die Mitte zwischen ${tt(cls[0].a)} und ${tt(cls[0].b)} in die Summe ein?`, `x̄ = ${fd(m, 2)} ${u}`, [wl("Mittelwert", "Jede Klassenmitte wird mit dem Anteil der Klasse gewichtet:", aligned([`\\bar{x}&=${meanT[0]}+${meanT[1]}`, `&\\quad+${meanT[2]}+${meanT[3]}`, `&=${fx(m, 2)}${U(u)}`]))]),
    hintRetry: `Die erste Klasse trägt ${tt(cls[0].mid)} · ${tt(roundDec(cls[0].rel / 100, 2))} = ${fd(cls[0].mid * cls[0].rel / 100, 2)} ${u} bei. Rechne die weiteren Klassen genauso.`,
  });
  const varT = cls.map((k) => `${tn(k.rel / 100)}\\cdot(${tn(k.mid)}-${tn(m)})^{2}`);
  const varV = cls.reduce((a, k) => a + (k.rel / 100) * (k.mid - m) ** 2, 0);
  steps.push({
    ...step(`Bestimme die Standardabweichung s. Runde auf ${r === 1 ? "eine Dezimale" : "zwei Dezimalen"}.`, [text("s = ", nf(s, { round: r, unit: u, mistakes: [mis(roundDec(s * s, r), "Das ist die Varianz s²; gesucht ist s.", "s ist die Wurzel aus der Varianz.", "Ziehe die Wurzel.")].filter((x) => !near(x.value, s, r)) }))],
      `Wie groß sind die Abweichungen der ${cls.length} Klassenmitten vom Mittelwert?`, `s ≈ ${fd(s, r)} ${u}`, [wl("Standardabweichung", "Gewichtete Abweichungsquadrate der Klassenmitten:", aligned([`s^{2}&=${varT[0]}`, `&\\quad+${varT[1]}`, `&\\quad+${varT[2]}`, `&\\quad+${varT[3]}`, `&=${fx(varV, 2)}${U(u)}^{2}`, `s&=\\sqrt{${fx(varV, 2)}}${U(u)}\\approx ${fx(s, r)}${U(u)}`]))]),
    hintRetry: `Die erste Abweichung ist ${tt(cls[0].mid)} − ${fd(m, 2)} = ${tt(roundDec(cls[0].mid - m, 2))} ${u}. Was machst du mit dieser Abweichung?`,
  });
  return { intro: [text(c.lead), tab], steps, context: `normmod-parameter 3 ${c.id} ${unequal ? "u" : "g"}` };
}
export const parameterBlock: BlockDef = blk("normmod-parameter", (level, rng) => (level === 1 ? pmS1(rng) : level === 2 ? pmS2(rng) : pmS3(rng)));

// ===========================================================================
// normmod-wahrscheinlichkeit-modell

const kOpts = (rng: Rng, p: number, k: number): Content => {
  const ok: MOpt = { text: `Etwa jede ${ORD_F[k]} Messung`, ok: true };
  const bads: MOpt[] = farKs(k).map((x) => ({ text: `Etwa jede ${ORD_F[x]} Messung`, ok: false, msg: `Jede ${ORD_F[x]} Messung sind etwa ${tt(roundDec(100 / x, 1))} %, nicht ${tt(roundDec(p * 100, 0))} %.` }));
  return choiceBal(rng, ok, bads);
};
function wmS1(rng: Rng): Draft {
  const { c, mu, sigma, ev, p, pct, k } = retry(() => {
    const c0 = pick(rng, NCTX), [m0, s0] = pick(rng, c0.pairs);
    let e: NEv;
    try { e = pickEventLocal(rng, c0, m0, s0); } catch { return null; }
    const pp = nevProb(e, m0, s0);
    const kk = nearestK(pp, 0.09);
    return kk && pp >= 0.04 && pp <= 0.45 && edgeOk(pp * 100, 0, 0.1) ? { c: c0, mu: m0, sigma: s0, ev: e, p: pp, pct: roundDec(pp * 100, 0), k: kk } : null;
  });
  const muT = tt(mu), sigT = tt(sigma);
  const evHint = ev.kind === "btw" || ev.kind === "btwx"
    ? `Die Grenzen ${tt(ev.a)} und ${tt(ev.b!)} ${c.unit} liegen um μ = ${muT} ${c.unit}. Welche Fläche zwischen ihnen liest du bei σ = ${sigT} ${c.unit} ab?`
    : `Die Grenze ${tt(ev.a)} ${c.unit} liegt ${ev.a < mu ? "unter" : "über"} μ = ${muT} ${c.unit}. Zählt bei σ = ${sigT} ${c.unit} die Fläche links oder rechts der Grenze?`;
  const s1 = {
    ...step(`Bestimme ${nevText(ev, c.letter)} im Modell. Gib den Anteil in ganzen Prozent an.`, [text(`${nevText(ev, c.letter)} = `, nf(p * 100, { round: 0, unit: "%", mistakes: [mis(roundDec(100 - p * 100, 0), "Das ist der Anteil auf der anderen Seite der Grenze.", "Prüfe, welche Seite zum Ereignis gehört.", "Betrachte die Fläche, die das Ereignis beschreibt.")] }))],
      evHint, `${fd(p * 100, 0)} %`, [wl("Anteil", `Mit dem Gerät (${c.letter} in ${c.unit}):`, `${nevTex(ev, c.letter)}\\approx ${fx(p, 4)}\\approx ${fx(pct, 0)}\\,\\%`)]),
    hintRetry: `Die Grenze ${tt(ev.a)} liegt ${tt(roundDec(Math.abs(ev.a - mu), 2))} von μ entfernt. Wie viele σ sind das?`,
  };
  const s2 = step(`Wie lässt sich das ausdrücken? Der Anteil liegt bei ${tt(pct)} %.`, [kOpts(rng, p, k)], "Wie oft passt der Anteil von " + `${tt(pct)} % in 100 %?`, `etwa jede ${ORD_F[k]} Messung`, [wl("Deuten", `Der Kehrwert des Anteils sagt, die wievielte Messung etwa betroffen ist:`, `${frac(1, tn(roundDec(p, 3)))}\\approx ${tn(roundDec(1 / p, 1))}`)]);
  void mu; void sigma;
  return { intro: [text(nctxLead(c, mu, sigma))], steps: [s1, s2], context: `wahrsch-modell 1 ${c.id}` };
}
/** Ereignis mit Grenzen aus μ ± z·σ (Raster des Kontexts); einseitig oder zwischen */
function pickEventLocal(rng: Rng, c: { dec: number }, mu: number, sigma: number): NEv {
  const kinds: NEv["kind"][] = ["le", "lt", "ge", "gt", "btw"];
  const kind = pick(rng, kinds);
  const zs = [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2];
  const a = gridRound(mu + pick(rng, zs) * sigma, c.dec);
  if (kind === "btw") { const b = gridRound(mu + pick(rng, zs) * sigma, c.dec); if (b <= a) throw new Error("x"); return { kind, a, b }; }
  return { kind, a };
}

function wmS2(rng: Rng): Draft {
  const { c, xs, m, s, g, kind, p, cntOver, expect } = retry(() => {
    const c0 = pick(rng, NCTX.filter((x) => x.dec === 0)), [m0, s0] = pick(rng, c0.pairs);
    const xs0 = normSample(rng, 10, m0, s0, 0);
    const mm = mean(xs0), ss = sdN(xs0);
    if (!hasDec(mm, 1) || !edgeOk(ss, 1, 0.1) || ss < 1) return null;
    const upper = rng() < 0.5;
    const g0 = Math.round(mm + (upper ? 1 : -1) * pick(rng, [1, 1.5, 2]) * ss);
    if (xs0.includes(g0)) return null;
    const pp = upper ? normSf(g0, mm, ss) : normCdf(g0, mm, ss);
    const pp2 = upper ? normSf(g0, mm, roundDec(ss, 1)) : normCdf(g0, mm, roundDec(ss, 1));
    const cnt = xs0.filter((x) => (upper ? x > g0 : x < g0)).length;
    if (!(pp >= 0.03 && pp <= 0.35) || !edgeOk(pp, 4, 0.1) || !near(pp, pp2, 4) || cnt > 3 || !edgeOk(10 * pp, 1, 0.1)) return null;
    return { c: c0, xs: xs0, m: roundDec(mm, 4), s: ss, g: g0, kind: upper ? "gt" as const : "lt" as const, p: pp, cntOver: cnt, expect: 10 * pp };
  });
  const ev: NEv = { kind, a: g };
  const evT = nevText(ev, c.letter);
  const s1 = { ...step("Bestimme den Mittelwert x̄ der Liste. Runde auf eine Dezimale.", [text("x̄ = ", nf(m, { round: 1, unit: c.unit }))], `Welche Summe ergeben die 10 Werte in ${c.unit}?`, `x̄ = ${fd(m, 1)} ${c.unit}`, [wl("Mittelwert", "Summe durch Anzahl:", `\\bar{x}=${frac(`${fx(xs.reduce((a, b) => a + b, 0), 0)}${U(c.unit)}`, 10)}=${fx(m, 1)}${U(c.unit)}`)]), hintRetry: `Beginne mit ${tt(xs[0])} + ${tt(xs[1])} = ${tt(xs[0] + xs[1])}. Addiere die übrigen 8 Werte dazu.` };
  const s2 = {
    ...step("Bestimme die Standardabweichung s (Division durch n). Runde auf eine Dezimale.", [text("s = ", nf(s, { round: 1, unit: c.unit, mistakes: [mis(roundDec(sdN1(xs), 1), "Hier wird durch n − 1 geteilt, nicht durch n.", "Das Modell nutzt die Standardabweichung der Werte selbst.", "Wähle die Standardabweichung der Grundgesamtheit.")].filter((x) => !near(x.value, s, 1)) }))],
      "Wie weit weichen die 10 Werte voneinander und vom Mittelwert ab?", `s ≈ ${fd(s, 1)} ${c.unit}`, [wl("Standardabweichung", "Wurzel aus der mittleren quadratischen Abweichung:", `s=\\sqrt{${frac(`${tn(roundDec(ssq(xs), 6))}${U(c.unit)}^{2}`, 10)}}\\approx ${fx(s, 1)}${U(c.unit)}`)]),
    hintRetry: `Die quadrierten Abweichungen ergeben zusammen ${fd(ssq(xs), 1)}. Durch welche Zahl teilst du diese Summe?`,
  };
  const s3 = {
    ...step(`Das Modell lautet: ${c.letter} ist normalverteilt mit μ = x̄ und σ = s. Bestimme ${evT}. Rechne mit den ungerundeten Werten deines Geräts und runde auf vier Stellen.`, [text(`${evT} = `, nf(p, { round: 4, mistakes: [mis(roundDec(1 - p, 4), "Das ist die Wahrscheinlichkeit auf der anderen Seite der Grenze.", "Prüfe, welche Seite zum Ereignis gehört.", "Betrachte die Fläche, die das Ereignis beschreibt.")] }))],
      `Welche Fläche neben der Grenze ${tt(g)} ${c.unit} gehört zu ${evT}?`, fd(p, 4), [wl("Modell", `Mit dem Gerät (${c.letter} in ${c.unit}); rechne mit den ungerundeten Werten:`, chain(nevTex(ev, c.letter), [`=${kind === "gt" ? `1-\\Phi_{${fx(m, 1)}{;}\\,${fx(s, 1)}}(${g})` : `\\Phi_{${fx(m, 1)}{;}\\,${fx(s, 1)}}(${g})`}`, `\\approx ${fx(p, 4)}`]))]),
    hintRetry: `Die Grenze ${tt(g)} liegt ${tt(roundDec(Math.abs(g - m), 1))} von μ = ${fd(m, 1)} entfernt. Wie viele σ sind das?`,
  };
  const s4 = {
    ...step(`Welche relative Häufigkeit hat die Liste für „${c.letter} ${kind === "gt" ? ">" : "<"} ${g}“? Gib sie als Dezimalzahl an.`, [text("h = ", nf(cntOver / 10, { decimal: true, mistakes: [mis(cntOver, "Das ist die Anzahl; die relative Häufigkeit ist Anzahl durch 10.", "Eine relative Häufigkeit ist ein Anteil.", "Teile durch die Anzahl aller Werte.")].filter((x) => x.value !== cntOver / 10) }))],
      `Welche der 10 Werte sind ${kind === "gt" ? "größer" : "kleiner"} als ${tt(g)} ${c.unit}?`, fd(cntOver / 10, 1), [wl("Zählen", `${cntOver} von 10 Werten erfüllen das Ereignis:`, `h=${frac(cntOver, 10)}=${tn(cntOver / 10)}`)]),
    hintRetry: `Genau ${cntOver} der 10 Werte ${cntOver === 1 ? "erfüllt" : "erfüllen"} das Ereignis. Wie machst du daraus eine relative Häufigkeit?`,
  };
  const e1 = roundDec(expect, 1);
  const okO: MOpt = { text: `etwa ${tt(e1)} der 10 Werte`, ok: true };
  const bO: MOpt[] = [
    { text: `etwa ${tt(roundDec(10 - expect, 1))} der 10 Werte`, ok: false, msg: "Das wäre die Zahl auf der anderen Seite der Grenze." },
    { text: `etwa ${tt(roundDec(100 * p, 1))} der 10 Werte`, ok: false, msg: "Die Wahrscheinlichkeit muss mit der Zahl der Werte multipliziert werden, nicht mit 100." },
    { text: `etwa ${tt(roundDec(p, 4))} der 10 Werte`, ok: false, msg: "Das ist die Wahrscheinlichkeit selbst; mit 10 multiplizieren." },
    { text: `etwa ${tt(roundDec(expect * 2, 1))} der 10 Werte`, ok: false, msg: "Erwartet wird 10 mal die Wahrscheinlichkeit, nicht 20 mal." },
  ].filter((o) => o.text !== okO.text);
  const s5 = step("Wie viele der 10 Werte erwartet man nach dem Modell für dieses Ereignis?", [choiceBal(rng, okO, bO)], "Die Wahrscheinlichkeit steht im Modell. Wie oft passt sie in die 10 Werte?", okO.text,
    [wl("Erwartungswert", `Bei 10 Werten erwartet man 10 mal die Wahrscheinlichkeit; die Liste hat ${cntOver}. Bei so wenigen Werten sind Abweichungen normal:`, `10\\cdot ${fx(p, 4)}\\approx ${fx(expect, 1)}`)]);
  return { intro: [text(`${c.setup} Die Liste zeigt ${c.letter} (in ${c.unit}) für 10 Messungen:`), text(xs.join(" · "))], steps: [s1, s2, s3, s4, s5], context: `wahrsch-modell 2 ${c.id}` };
}

interface GCtx { id: string; lead: string; unit: string; items: string; dat: string; letter: string; starts: number[]; widths: number[]; threshStep?: number }
const GCTX: GCtx[] = [
  { id: "tempo", lead: "Bei einer Verkehrszählung wurden die Geschwindigkeiten in Klassen erfasst.", unit: "km/h", items: "Fahrzeuge", dat: "Fahrzeugen", letter: "V", starts: [20, 30, 40], widths: [10] },
  { id: "groesse", lead: "Die Körpergrößen eines Jahrgangs wurden in Klassen erfasst.", unit: "cm", items: "Jugendliche", dat: "Jugendlichen", letter: "H", starts: [150, 155, 160], widths: [5] },
  { id: "zeit", lead: "Die Bearbeitungszeiten einer Prüfung wurden in Klassen erfasst.", unit: "min", items: "Teilnehmende", dat: "Teilnehmenden", letter: "T", starts: [30, 40, 50], widths: [10] },
  { id: "tuete", lead: "Die Füllgewichte von Zuckertüten wurden in Klassen erfasst.", unit: "g", items: "Tüten", dat: "Tüten", letter: "G", starts: [980, 985, 990], widths: [5] },
];
function wmS3(rng: Rng): Draft {
  const { c, cls, m, s, g, kind, p, pc, N, np, d, restV, relV } = retry(() => {
    const c0 = pick(rng, GCTX);
    const k = classesOf(rng, c0, false);
    if (!k) return null;
    const st = clsStats(k);
    if (!hasDec(st.m, 1) || st.s < 1) return null;
    const sPrint = roundDec(st.s, 2);
    const idx = pick(rng, [1, 2]);
    const g0 = k[idx].mid;
    const upper = rng() < 0.5;
    const pp = upper ? normSf(g0, st.m, sPrint) : normCdf(g0, st.m, sPrint);
    const rest = upper ? k.slice(idx + 1).reduce((a, x) => a + x.rel, 0) : k.slice(0, idx).reduce((a, x) => a + x.rel, 0);
    const pcc = (rest + k[idx].rel / 2) / 100;
    const n0 = pick(rng, [1000, 2000, 5000]);
    const pp4 = roundDec(pp, 4);
    const diff = 100 * (pp - pcc), diff4 = 100 * (pp4 - pcc);
    const ok = pp >= 0.08 && pp <= 0.45 && edgeOk(pp, 4, 0.1) && edgeOk(n0 * pp, 0, 0.25) && near(n0 * pp, n0 * pp4, 0) && edgeOk(Math.abs(diff), 1, 0.1) && near(Math.abs(diff), Math.abs(diff4), 1) && Math.abs(diff) >= 0.3 && nearestK(pp, 0.09) !== null;
    return ok ? { c: c0, cls: k, m: st.m, s: sPrint, g: g0, kind: upper ? "gt" as const : "lt" as const, p: pp, pc: pcc, N: n0, np: n0 * pp, d: diff, restV: rest / 100, relV: k[idx].rel / 100 } : null;
  });
  const u = c.unit;
  const ev: NEv = { kind, a: g };
  const tab = tableOf([["Klasse"], ["Anteil"]], cls.map((k) => [[clsLabel(k)], [`${k.rel} %`]]));
  const kk = nearestK(p, 0.09)!;
  const evT = nevText(ev, c.letter);
  const evHint = `Die Grenze ${tt(g)} ${u} liegt ${g < m ? "unter" : "über"} μ = ${tt(m)} ${u}. Zählt bei σ = ${tt(s)} ${u} die Fläche links oder rechts der Grenze?`;
  const s1 = {
    ...step(`Bestimme ${evT} im Modell. Runde auf vier Stellen.`, [text(`${evT} = `, nf(p, { round: 4, mistakes: [mis(roundDec(1 - p, 4), "Das ist die Wahrscheinlichkeit auf der anderen Seite der Grenze.", "Prüfe, welche Seite zum Ereignis gehört.", "Betrachte die Fläche, die das Ereignis beschreibt.")] }))],
      evHint, fd(p, 4), [wl("Modell", `Mit dem Gerät (${c.letter} in ${u}):`, chain(nevTex(ev, c.letter), [`=${kind === "gt" ? `1-\\Phi_{${fx(m, 1)}{;}\\,${fx(s, 2)}}(${tn(g)})` : `\\Phi_{${fx(m, 1)}{;}\\,${fx(s, 2)}}(${tn(g)})`}`, `\\approx ${fx(p, 4)}`]))]),
    hintRetry: `Die Grenze ${tt(g)} liegt ${tt(roundDec(Math.abs(g - m), 1))} ${u} ${g < m ? "unter" : "über"} μ = ${fd(m, 1)} ${u}. Wie viele σ sind das?`,
  };
  const okO: MOpt = { text: `Etwa jede ${ORD_F[kk]} Messung`, ok: true };
  const s2 = step("Wie lässt sich dieser Wert ausdrücken?", [choiceBal(rng, okO, farKs(kk).map((x) => ({ text: `Etwa jede ${ORD_F[x]} Messung`, ok: false, msg: `Jede ${ORD_F[x]} Messung sind etwa ${tt(roundDec(100 / x, 1))} %, nicht ${tt(roundDec(p * 100, 0))} %.` })))], "Wie oft passt der Anteil aus Schritt 1 in 100 %?", okO.text, [wl("Deuten", "Der Kehrwert gibt an, die wievielte Messung etwa betroffen ist:", `${frac(1, fx(p, 4))}\\approx ${tn(roundDec(1 / p, 1))}`)]);
  const s3 = step(`Wie viele von ${N} ${c.dat} liegen im Bereich „${c.letter} ${kind === "gt" ? ">" : "<"} ${tt(g)}“? Rechne mit dem ungerundeten Wert deines Geräts.`, [text("etwa ", nf(np, { round: 0, unit: c.items, mistakes: [mis(roundDec(N * (1 - p), 0), `Das sind die ${c.items} auf der anderen Seite der Grenze.`, "Gefragt ist die Seite des Ereignisses.", "Multipliziere N mit der Wahrscheinlichkeit des Ereignisses.")] }))],
    `Welcher Anteil aus dem Modell gehört zu „${c.letter} ${kind === "gt" ? ">" : "<"} ${tt(g)}“?`, `${roundDec(np, 0)}`, [wl("Hochrechnen", "N mal Wahrscheinlichkeit; mit dem ungerundeten Wert des Geräts:", `${N}\\cdot ${fx(p, 4)}\\approx ${fx(np, 0)}\\,\\text{${c.items}}`)]);
  const s4 = {
    ...step(`Bestimme „${c.letter} ${kind === "gt" ? ">" : "<"} ${tt(g)}“ nur aus den Klassen: Die Werte der Klasse mit der Grenze ${tt(g)} liegen gleichmäßig verteilt. Gib den Anteil als Dezimalzahl an.`, [text("Anteil = ", nf(pc, { decimal: true, mistakes: [mis(roundDec(restV + relV, 2), "Die Klasse mit der Grenze wird nur zur Hälfte gezählt.", "Die Hälfte der Klasse liegt auf jeder Seite der Grenze.", "Halbiere den Anteil dieser Klasse."), mis(roundDec(restV, 2), "Die Klasse mit der Grenze gehört zur Hälfte dazu.", "Die Werte dieser Klasse verteilen sich gleichmäßig auf beide Seiten der Grenze.", "Zähle die halbe Klasse mit.")].filter((x) => x.value !== pc) }))],
      `In welcher Klasse liegt die Grenze ${tt(g)} ${u}? Wie viel von dieser Klasse zählt zur Seite?`, fd(pc, 2), [wl("Aus den Klassen", "Ganze Klassen auf dieser Seite plus die Hälfte der Klasse, in der die Grenze liegt:", `${tn(restV)}+${frac(1, 2)}\\cdot ${tn(relV)}=${tn(pc)}`)]),
    hintRetry: `Die halbe Klasse, in der ${tt(g)} ${u} liegt, trägt ${fd(relV / 2, 2)} bei. Welcher Anteil kommt aus den ganzen Klassen auf dieser Seite dazu?`,
  };
  const s5 = step("Um wie viele Prozentpunkte unterscheiden sich die beiden Anteile (Modell und Klassen)? Runde auf eine Dezimale.", [text("Unterschied = ", nf(Math.abs(d), { round: 1, unit: "Prozentpunkte", mistakes: [mis(roundDec(Math.abs(d) / 100, 1), "Gesucht sind Prozentpunkte, nicht der Unterschied der Dezimalzahlen.", "Multipliziere den Unterschied der Anteile mit 100.", "Rechne in Prozent.")].filter((x) => !near(x.value, Math.abs(d), 1)) }))],
    "Dein Modellanteil aus Schritt 3 und dein Anteil aus den Klassen in Schritt 4: Wie viele Prozentpunkte liegen dazwischen?", `${fd(Math.abs(d), 1)} Prozentpunkte`, [wl("Vergleich", "Differenz der Anteile in Prozent:", chain("d", [`=\\left|${fx(p * 100, 2)}\\,\\%-${fx(pc * 100, 0)}\\,\\%\\right|`, `\\approx ${fx(Math.abs(d), 1)}\\,\\text{Prozentpunkte}`]))]);
  return { intro: [text(`${c.lead} Daraus ergibt sich x̄ = ${fd(m, 1)} ${u} und s = ${fd(s, 2)} ${u}; ${c.letter} wird als normalverteilt mit μ = x̄ und σ = s modelliert.`), tab], steps: [s1, s2, s3, s4, s5], context: `wahrsch-modell 3 ${c.id}` };
}
export const wahrscheinlichkeitModellBlock: BlockDef = blk("normmod-wahrscheinlichkeit-modell", (level, rng) => (level === 1 ? wmS1(rng) : level === 2 ? wmS2(rng) : wmS3(rng)));

// ===========================================================================
// normmod-sigma-anteil-guete

interface SCtx { id: string; lead: (n: number) => string; unit: string; mu: [number, number]; sigma: [number, number]; lo: number }
const SCTX: SCtx[] = [
  { id: "groesse", lead: (n) => `Die Körpergrößen von ${n} Jugendlichen (in cm), der Größe nach geordnet:`, unit: "cm", mu: [160, 178], sigma: [5, 8], lo: 1 },
  { id: "zeit", lead: (n) => `Die Bearbeitungszeiten von ${n} Schülerinnen und Schülern (in min), der Größe nach geordnet:`, unit: "min", mu: [30, 60], sigma: [4, 8], lo: 1 },
  { id: "gewicht", lead: (n) => `Die Füllgewichte von ${n} Zuckertüten (in g), der Größe nach geordnet:`, unit: "g", mu: [498, 1002], sigma: [3, 6], lo: 1 },
  { id: "puls", lead: (n) => `Der Ruhepuls von ${n} Personen (in 1/min), der Größe nach geordnet:`, unit: "1/min", mu: [62, 74], sigma: [6, 9], lo: 1 },
  { id: "reaktion", lead: (n) => `Die Reaktionszeiten von ${n} Versuchen (in ms), der Größe nach geordnet:`, unit: "ms", mu: [230, 280], sigma: [20, 32], lo: 1 },
];
type Shape = "normal" | "flat" | "peaked" | "heavy";
function shapeList(rng: Rng, shape: Shape, n: number, mu: number, sg: number): number[] {
  if (shape === "normal") return normStrata(rng, n, mu, sg, 0, 0.9);
  if (shape === "flat") return Array.from({ length: n }, (_, i) => roundDec(mu + sg * 1.7 * (-1 + (2 * (i + 0.5 + (rng() - 0.5) * 0.6)) / n), 0));
  if (shape === "peaked") return Array.from({ length: n }, (_, i) => { const u = (i + 0.5 + (rng() - 0.5) * 0.6) / n; return roundDec(mu - (sg / Math.SQRT2) * Math.sign(u - 0.5) * Math.log(1 - 2 * Math.abs(u - 0.5)), 0); });
  const base = normStrata(rng, n - 3, mu, sg * 0.55, 0, 0.9);
  return [...base, roundDec(mu - 3.2 * sg, 0), roundDec(mu + 3.4 * sg, 0), roundDec(mu + 3.0 * sg, 0)];
}
const inside = (xs: number[], lo: number, hi: number): number => xs.filter((x) => x >= lo && x <= hi).length;
/** keine Daten näher als 0,05 an einer Grenze */
const clearOf = (xs: number[], b: number): boolean => xs.every((x) => Math.abs(x - b) >= 0.05);
interface GL { xs: number[]; m: number; s: number; mr: number; sr: number; c1: number; c2: number; c: SCtx }
function makeList(rng: Rng, c: SCtx, shape: Shape): GL | null {
  const mu = randInt(rng, c.mu[0], c.mu[1]), sg = randInt(rng, c.sigma[0], c.sigma[1]);
  const xs = sortedAsc(shapeList(rng, shape, 20, mu, sg));
  const m = mean(xs), s = sdN(xs), mr = roundDec(m, 2), sr = roundDec(s, 2);
  if (sr < 1 || xs.some((x) => x <= 0)) return null;
  const b = [mr - sr, mr + sr, mr - 2 * sr, mr + 2 * sr];
  if (!b.every((v) => clearOf(xs, v))) return null;
  return { xs, m, s, mr, sr, c, c1: inside(xs, b[0], b[1]), c2: inside(xs, b[2], b[3]) };
}
const showMS = (g: GL, u: string): string => `x̄ = ${fd(g.mr, 2)} ${u}, s = ${fd(g.sr, 2)} ${u} (Division durch n).`;
function sgS1(rng: Rng): Draft {
  const g = retry(() => makeList(rng, pick(rng, SCTX), "normal"));
  const u = g.c.unit, lo = roundDec(g.mr - g.sr, 2), hi = roundDec(g.mr + g.sr, 2);
  const outLo = g.xs.filter((x) => x < lo).length ? Math.max(...g.xs.filter((x) => x < lo)) : null;
  const outHi = g.xs.filter((x) => x > hi).length ? Math.min(...g.xs.filter((x) => x > hi)) : null;
  const inVals = g.xs.filter((x) => x >= lo && x <= hi);
  const firstIn = inVals.length ? inVals[0] : null;
  const lastIn = inVals.length ? inVals[inVals.length - 1] : null;
  const s1 = step("Bestimme die untere Grenze x̄ − s.", [text("x̄ − s = ", nf(lo, { decimal: true, unit: u }))], `x̄ = ${fd(g.mr, 2)} ${u}, s = ${fd(g.sr, 2)} ${u}. Welche Grenze liegt eine Standardabweichung unter x̄?`, `${fd(lo, 2)} ${u}`, [wl("Untere Grenze", "Mittelwert minus Standardabweichung:", chain("\\bar{x}-s", [`=${fx(g.mr, 2)}${U(u)}-${fx(g.sr, 2)}${U(u)}`, `=${fx(lo, 2)}${U(u)}`]))]);
  const s2 = step("Bestimme die obere Grenze x̄ + s.", [text("x̄ + s = ", nf(hi, { decimal: true, unit: u }))], `Welche Grenze liegt eine Standardabweichung über x̄ = ${fd(g.mr, 2)} ${u}?`, `${fd(hi, 2)} ${u}`, [wl("Obere Grenze", "Mittelwert plus Standardabweichung:", chain("\\bar{x}+s", [`=${fx(g.mr, 2)}${U(u)}+${fx(g.sr, 2)}${U(u)}`, `=${fx(hi, 2)}${U(u)}`]))]);
  const mi: Mistake[] = [];
  if (outLo !== null) mi.push(mis(g.c1 + g.xs.filter((x) => x === outLo).length, `Prüfe die Randwerte: ${tt(outLo)} liegt unter ${tt(lo)}.`, "Ein Wert außerhalb der Grenzen wurde mitgezählt.", "Zähle nur Werte zwischen den beiden Grenzen."));
  if (outHi !== null) mi.push(mis(g.c1 + g.xs.filter((x) => x === outHi).length, `Prüfe die Randwerte: ${tt(outHi)} liegt über ${tt(hi)}.`, "Ein Wert außerhalb der Grenzen wurde mitgezählt.", "Zähle nur Werte zwischen den beiden Grenzen."));
  mi.push(mis(20 - g.c1, "Das ist die Anzahl der Werte außerhalb des Intervalls.", "Gefragt ist die Anzahl im Intervall.", "Zähle die Werte zwischen den Grenzen."));
  const s3 = {
    ...step(`Wie viele der 20 Werte liegen im Intervall [${tt(lo)}; ${tt(hi)}]?`, [text("Anzahl = ", nf(g.c1, { unit: "Werte", mistakes: mi.filter((x, i, a) => x.value !== g.c1 && a.findIndex((y) => y.value === x.value) === i) }))], "Wie viele der 20 Werte liegen unter " + `${tt(lo)} ${u}, wie viele über ${tt(hi)} ${u}?`, `${g.c1}`, [wl("Zählen", `Werte zwischen ${tt(lo)} und ${tt(hi)}: ${g.c1} von 20.`, `${tn(lo)}\\,\\text{${u}}\\le x\\le ${tn(hi)}\\,\\text{${u}}`)]),
    hintRetry: outLo !== null && firstIn !== null
      ? `Der erste Wert im Intervall ist ${tt(firstIn)} ${u}. Zähle von dort bis ${tt(hi)} ${u}.`
      : outHi !== null && lastIn !== null
        ? `Der letzte Wert im Intervall ist ${tt(lastIn)} ${u}. Zähle von dort bis ${tt(lo)} ${u}.`
        : `Zähle die Werte von der unteren bis zur oberen Grenze.`,
  };
  return { intro: [text(g.c.lead(20)), text(listText2(g.xs)), text(`Gegeben: ${showMS(g, u)}`)], steps: [s1, s2, s3], context: `sigma-anteil 1 ${g.c.id}` };
}
const listText2 = (xs: number[]): string => xs.map((x) => tt(x)).join(" · ");
/** Bewertung eines Anteils (in Prozent) gegenüber der Sigma-Regel */
type Verdict = "gut" | "hoch" | "tief";
function verdict(share: number, ref: number): Verdict | null {
  const d = share - ref;
  if (Math.abs(d) <= 6) return "gut";
  if (Math.abs(d) >= 9) return d > 0 ? "hoch" : "tief";
  return null;
}
const VERDICT_OPTS = ["weicht kaum von dem Wert der Regel ab", "liegt spürbar über dem Wert der Regel", "liegt spürbar unter dem Wert der Regel"];
const vMsgs = (share: number, ref: number, v: Verdict): Record<number, string> => {
  const d = tt(roundDec(Math.abs(share - ref), 1)), r = tt(ref);
  if (v === "gut") { const m = `Der Anteil weicht nur um ${d} Prozentpunkte von ${r} % ab; bei 20 Werten ist das kein deutlicher Unterschied.`; return { 1: m, 2: m }; }
  return { 0: `Der Anteil weicht um ${d} Prozentpunkte von ${r} % ab; das ist deutlich.`, [v === "hoch" ? 2 : 1]: `${share} % liegt ${v === "hoch" ? "über" : "unter"} ${r} %.` };
};
const verdictIdx = (v: Verdict): number => (v === "gut" ? 0 : v === "hoch" ? 1 : 2);
/** Vergleichszeile: ≈ nur bei kleiner Abweichung, sonst die Differenz in Prozentpunkten */
const cmpTex = (share: number, ref: number, v: Verdict): string => {
  const r = tt(ref).replace(",", "{,}");
  if (v === "hoch") return `${share}\\,\\%>${r}\\,\\%`;
  if (v === "tief") return `${share}\\,\\%<${r}\\,\\%`;
  const d = roundDec(Math.abs(share - ref), 1);
  return d <= 3 ? `${share}\\,\\%\\approx ${r}\\,\\%` : `\\bigl|${share}\\,\\%-${r}\\,\\%\\bigr|=${fx(d, 1)}\\,\\text{Prozentpunkte}`;
};
function sgS2(rng: Rng): Draft {
  const g = retry(() => {
    const shape: Shape = pick(rng, ["normal", "normal", "flat", "peaked", "heavy", "heavy"]);
    const l = makeList(rng, pick(rng, SCTX), shape);
    if (!l) return null;
    const v1 = verdict(l.c1 * 5, 68.3), v2 = verdict(l.c2 * 5, 95.4);
    return v1 && v2 ? l : null;
  });
  const u = g.c.unit, a1 = g.c1 * 5, a2 = g.c2 * 5;
  const v1 = verdict(a1, 68.3)!, v2 = verdict(a2, 95.4)!;
  const lo1 = roundDec(g.mr - g.sr, 2), hi1 = roundDec(g.mr + g.sr, 2), lo2 = roundDec(g.mr - 2 * g.sr, 2), hi2 = roundDec(g.mr + 2 * g.sr, 2);
  const s1 = {
    ...step(`Wie viel Prozent der Werte liegen in [x̄ − s; x̄ + s] = [${tt(lo1)}; ${tt(hi1)}]?`, [text("Anteil = ", nf(a1, { unit: "%", mistakes: [mis(g.c1, "Das ist die Anzahl; der Anteil ist Anzahl durch 20.", "Ein Anteil bezieht sich auf alle 20 Werte.", "Teile durch 20 und rechne in Prozent.")].filter((x) => x.value !== a1) }))],
      `Wie viele der 20 Werte liegen zwischen ${tt(lo1)} und ${tt(hi1)} ${u}?`, `${a1} %`, [wl("Anteil", `${g.c1} von 20 Werten liegen im Intervall:`, `${frac(g.c1, 20)}=${a1}\\,\\%`)]),
    hintRetry: `Im Intervall liegen ${g.c1} aller Werte. Wie viel Prozent sind das?`,
  };
  const s2 = step(`Wie verhält sich dieser Anteil zu den 68,3 % der Sigma-Regel für eine Standardabweichung?`, [choiceFixed(VERDICT_OPTS, [verdictIdx(v1)], vMsgs(a1, 68.3, v1))], `Im Intervall [${tt(lo1)}; ${tt(hi1)}] liegen ${g.c1} von 20 Werten. Wie viele wären es bei 68,3 %?`, VERDICT_OPTS[verdictIdx(v1)], [wl("Vergleich", `Anteil ${a1} % gegenüber 68,3 %:`, cmpTex(a1, 68.3, v1))]);
  const s3 = {
    ...step(`Wie viel Prozent der Werte liegen in [x̄ − 2s; x̄ + 2s] = [${tt(lo2)}; ${tt(hi2)}]?`, [text("Anteil = ", nf(a2, { unit: "%", mistakes: [mis(g.c2, "Das ist die Anzahl; der Anteil ist Anzahl durch 20.", "Ein Anteil bezieht sich auf alle 20 Werte.", "Teile durch 20 und rechne in Prozent.")].filter((x) => x.value !== a2) }))],
      `Wie viele der 20 Werte liegen zwischen ${tt(lo2)} und ${tt(hi2)} ${u}?`, `${a2} %`, [wl("Anteil", `${g.c2} von 20 Werten liegen im Intervall:`, `${frac(g.c2, 20)}=${a2}\\,\\%`)]),
    hintRetry: `Im Intervall liegen ${g.c2} aller Werte. Wie viel Prozent sind das?`,
  };
  const s4 = step("Wie verhält sich dieser Anteil zu den 95,4 % der Sigma-Regel für zwei Standardabweichungen?", [choiceFixed(VERDICT_OPTS, [verdictIdx(v2)], vMsgs(a2, 95.4, v2))], `95,4 % von 20 wären etwa 19 Werte; du hast ${g.c2} im Intervall [${tt(lo2)}; ${tt(hi2)}]. Liegt das nah an 19?`, VERDICT_OPTS[verdictIdx(v2)], [wl("Vergleich", `Anteil ${a2} % gegenüber 95,4 %:`, cmpTex(a2, 95.4, v2))]);
  return { intro: [text(g.c.lead(20)), text(listText2(g.xs)), text(`Gegeben: ${showMS(g, u)}`)], steps: [s1, s2, s3, s4], context: `sigma-anteil 2 ${g.c.id}` };
}
function skewList(rng: Rng, n: number, shift: number, scale: number): number[] {
  return Array.from({ length: n }, (_, i) => { const u = (i + 0.5 + (rng() - 0.5) * 0.8) / n; return Math.round(shift - scale * Math.log(1 - Math.min(0.97, u))); });
}
function sgS3(rng: Rng): Draft {
  const { good, bad, goodFirst } = retry(() => {
    const c: SCtx = { id: "warte", lead: () => "", unit: "min", mu: [10, 14], sigma: [3, 4], lo: 1 };
    const gd = makeList(rng, c, "normal");
    if (!gd || verdict(gd.c1 * 5, 68.3) !== "gut" || gd.xs[0] <= 3) return null;
    const xs = sortedAsc(skewList(rng, 20, 1, pick(rng, [4, 5, 6])));
    const m = mean(xs), s = sdN(xs), mr = roundDec(m, 2), sr = roundDec(s, 2);
    if (!(m - 2 * s < 0) || xs.some((x) => x <= 0) || ![mr - sr, mr + sr, mr - 2 * sr].every((v) => clearOf(xs, v))) return null;
    const c1 = inside(xs, mr - sr, mr + sr);
    if (c1 * 5 < 80) return null;
    const bd: GL = { xs, m, s, mr, sr, c1, c2: inside(xs, mr - 2 * sr, mr + 2 * sr), c };
    return { good: gd, bad: bd, goodFirst: rng() < 0.5 };
  });
  const A = goodFirst ? good : bad, B = goodFirst ? bad : good;
  const gName = goodFirst ? "Liste 1" : "Liste 2", bName = goodFirst ? "Liste 2" : "Liste 1";
  const sh = (l: GL) => l.c1 * 5;
  const intro = [text("Bei zwei Filialen wurde die Wartezeit am Schalter notiert (in min), je 20 Werte der Größe nach geordnet."), text(`Liste 1: ${listText2(A.xs)}`), text(`Liste 2: ${listText2(B.xs)}`), text(`Gegeben, Liste 1: ${showMS(A, "min")} Liste 2: ${showMS(B, "min")}`)];
  const mkS = (l: GL, name: string, no: string) => ({
    ...step(`Wie viel Prozent der Werte von ${name} liegen in [x̄ − s; x̄ + s]?`, [text("Anteil = ", nf(sh(l), { unit: "%", mistakes: [mis(l.c1, "Das ist die Anzahl; der Anteil ist Anzahl durch 20.", "Ein Anteil bezieht sich auf alle 20 Werte.", "Teile durch 20 und rechne in Prozent.")] }))],
      `Für ${name} gilt x̄ = ${fd(l.mr, 2)} min und s = ${fd(l.sr, 2)} min. Wo liegen die Grenzen?`, `${sh(l)} %`, [wl(`Anteil ${no}`, `Intervall [${tt(roundDec(l.mr - l.sr, 2))}; ${tt(roundDec(l.mr + l.sr, 2))}] enthält ${l.c1} von 20 Werten:`, `${frac(l.c1, 20)}=${sh(l)}\\,\\%`)]),
    hintRetry: `Die Grenzen sind ${tt(roundDec(l.mr - l.sr, 2))} und ${tt(roundDec(l.mr + l.sr, 2))} min. Wie viele der 20 Werte liegen dazwischen?`,
  });
  const s1 = mkS(A, "Liste 1", "Liste 1"), s2 = mkS(B, "Liste 2", "Liste 2");
  const s3 = step("Welche Liste lässt sich besser durch eine Normalverteilung beschreiben?", [choiceFixed(["Liste 1", "Liste 2"], [goodFirst ? 0 : 1], { [goodFirst ? 1 : 0]: "Vergleiche die Anteile mit 68,3 % und prüfe, ob alle Werte positiv sind." })], "Vergleiche die Anteile aus Schritt 1 und Schritt 2 mit der Glockenform.", gName, [wl("Beurteilen", `${gName} liegt nahe an 68,3 %:`, `${sh(good)}\\,\\%\\approx 68{,}3\\,\\%,\\quad ${sh(bad)}\\,\\%>68{,}3\\,\\%`)]);
  const lowB = roundDec(bad.mr - 2 * bad.sr, 2);
  const T: MOpt[] = [
    { text: `Bei ${gName} liegt der Anteil in [x̄ − s; x̄ + s] mit ${sh(good)} % nahe bei 68,3 %.`, ok: true },
    { text: `Bei ${bName} liegt der Anteil in [x̄ − s; x̄ + s] mit ${sh(bad)} % deutlich über 68,3 %.`, ok: true },
    { text: `Bei ${bName} ist x̄ − 2s negativ (${tt(lowB)}), obwohl alle Wartezeiten positiv sind.`, ok: true },
    { text: `${bName} hat nur positive Werte; eine Normalverteilung würde aber auch negative zulassen.`, ok: true },
  ];
  const F: MOpt[] = [
    { text: `${bName} passt besser, weil ihr Mittelwert kleiner ist.`, ok: false, msg: "Die Größe des Mittelwerts entscheidet nicht über die Glockenform." },
    { text: "Beide Listen passen gleich gut, weil beide 20 Werte enthalten.", ok: false, msg: "Die Zahl der Werte sagt nichts über die Form der Verteilung." },
    { text: `Bei ${gName} liegt der Anteil in [x̄ − s; x̄ + s] weit unter 68,3 %.`, ok: false, msg: "Rechne den Anteil von " + gName + " noch einmal nach." },
    { text: `${bName} passt besser, weil ihre Werte stärker streuen.`, ok: false, msg: "Eine große Streuung allein spricht weder für noch gegen die Normalverteilung." },
    { text: `Bei ${gName} ist x̄ − 2s negativ.`, ok: false, msg: "Bei dieser Liste liegt x̄ − 2s im Bereich der Werte." },
  ];
  const nT = pick(rng, [1, 2, 3]);
  const mx = mixMulti(rng, T, F, nT, 4 - nT);
  const s4 = step("Welche Begründungen sind richtig? Mehrere Antworten sind möglich.", [mx.content], "Welche Aussagen passen zu x̄ − 2s der beiden Listen?", mx.rights.join(" | "), [wl("Begründung", `${gName} verhält sich wie eine Normalverteilung, ${bName} nicht:`, aligned([`\\text{${gName}: }${sh(good)}\\,\\%\\approx 68{,}3\\,\\%`, `\\text{${bName}: }\\bar{x}-2s=${fx(lowB, 2)}\\,\\text{min}<0`]))]);
  return { intro, steps: [s1, s2, s3, s4], context: "sigma-anteil 3" };
}
export const sigmaAnteilBlock: BlockDef = blk("normmod-sigma-anteil-guete", (level, rng) => (level === 1 ? sgS1(rng) : level === 2 ? sgS2(rng) : sgS3(rng)));
export type { Content };
