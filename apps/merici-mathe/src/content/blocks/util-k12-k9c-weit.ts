// Jahrgang 12/13 · Kapitel 9 (Datei c): Streifzug „Weitere Verteilungen“ (fakultativ, gA und eA).
// weitvert-hypergeometrisch, weitvert-hypergeo-binomial, weitvert-poisson. Siehe scratchpad q/DESIGN-KAP9.md.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { bf, blk, choiceOpts, fml, mt, nf, pick, randInt, rat, retry, sample, shuffle, text, wl, type MOpt, type WrongFrac } from "./util-k12-k8";
import { binomCdf, binomCoef, binomPmf, roundDec, safeRound } from "./util-k12-k9";
import { dText, dTex, mis, step } from "./util-k12-k9a";
import { sitOf } from "./util-k12-k9c";

type Draft = ReturnType<BlockDef["generate"]>;
const aligned = (rows: string[]): string => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;
const ftex = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", "{,}");
const fmt = (v: number, d: number): string => roundDec(v, d).toFixed(d).replace(".", ",");
const t4 = (v: number): string => ftex(v, 4);

/** hypergeometrische Wahrscheinlichkeit P(X = k): N Objekte, M markiert, n gezogen (ohne Zurücklegen) */
export const hyperPmf = (N: number, M: number, n: number, k: number): number => (k < 0 || k > n || k > M || n - k > N - M ? 0 : (binomCoef(M, k) * binomCoef(N - M, n - k)) / binomCoef(N, n));
const hyperCdf = (N: number, M: number, n: number, k: number): number => { let s = 0; for (let i = 0; i <= k; i++) s += hyperPmf(N, M, n, i); return Math.min(1, s); };

interface HCtx { id: string; setup: (N: number, M: number, n: number) => string; xDef: string; unit: string; sg: string; hit: string; miss: string }
const HCTX: HCtx[] = [
  { id: "urne", setup: (N, M, n) => `In einer Urne liegen ${N} Kugeln, davon ${M} rot. Es werden ${n} Kugeln ohne Zurücklegen gezogen.`, xDef: "X ist die Anzahl der gezogenen roten Kugeln.", unit: "rote Kugeln", sg: "rote Kugel", hit: "die roten Kugeln", miss: "die übrigen Kugeln" },
  { id: "lose", setup: (N, M, n) => `In einer Lostrommel liegen ${N} Lose, davon ${M} Gewinne. Es werden ${n} Lose gezogen.`, xDef: "X ist die Anzahl der gezogenen Gewinne.", unit: "Gewinne", sg: "Gewinn", hit: "die Gewinne", miss: "die Nieten" },
  { id: "kurs", setup: (N, M, n) => `Von ${N} Teilnehmenden eines Kurses sind ${M} Frühaufsteher. Es werden ${n} Teilnehmende zufällig ausgelost.`, xDef: "X ist die Anzahl der ausgelosten Frühaufsteher.", unit: "Frühaufsteher", sg: "Frühaufsteher", hit: "die Frühaufsteher", miss: "die übrigen Teilnehmenden" },
  { id: "teile", setup: (N, M, n) => `Eine Lieferung enthält ${N} Teile, davon ${M} defekt. Es werden ${n} Teile zufällig entnommen und geprüft.`, xDef: "X ist die Anzahl der defekten Teile unter den geprüften.", unit: "defekte Teile", sg: "defektes Teil", hit: "die defekten Teile", miss: "die einwandfreien Teile" },
];

// ===========================================================================
// weitvert-hypergeometrisch

function hypStufe1(rng: Rng): Draft {
  const { c, N, M, n, k } = retry(() => {
    const NN = randInt(rng, 6, 10), MM = randInt(rng, 2, Math.min(4, NN - 3)), nn = randInt(rng, 2, 3);
    const kk = randInt(rng, 1, Math.min(nn, MM));
    const P = hyperPmf(NN, MM, nn, kk);
    return P > 0.1 && P < 0.9 ? { c: pick(rng, HCTX), N: NN, M: MM, n: nn, k: kk } : null;
  });
  const P = hyperPmf(N, M, n, k);
  const ways = binomCoef(M, k) * binomCoef(N - M, n - k), total = binomCoef(N, n);
  const frac = rat(ways, total);
  const intro = [text(`${c.setup(N, M, n)} ${c.xDef} Gesucht ist die Wahrscheinlichkeit für genau ${k} ${k === 1 ? c.sg : c.unit}.`)];
  const s1 = step("Bestimme die Zahl der Möglichkeiten.", [
    fml([`\\text{für ${c.hit}: }\\binom{`, nf(M), "}{", nf(k, { accept: `x = ${k} or x = ${M - k}` }), "}"], "left"),
    fml([`\\text{für ${c.miss}: }\\binom{`, nf(N - M), "}{", nf(n - k, { accept: `x = ${n - k} or x = ${N - M - (n - k)}` }), "}"], "left"),
    fml(["\\text{insgesamt: }\\binom{", nf(N), "}{", nf(n, { accept: `x = ${n} or x = ${N - n}` }), "}"], "left"),
  ], `Von ${N} Objekten sind ${M} markiert, gezogen werden ${n}. Wie viele Markierte und wie viele Übrige brauchst du?`, `(${M} über ${k}), (${N - M} über ${n - k}), (${N} über ${n})`,
    [wl("Möglichkeiten", "Günstig: k aus den M markierten und n − k aus den übrigen. Insgesamt: n aus N.", aligned([`\\binom{${M}}{${k}}&=${binomCoef(M, k)}`, `\\binom{${N - M}}{${n - k}}&=${binomCoef(N - M, n - k)}`, `\\binom{${N}}{${n}}&=${total}`]))]);
  const wrong: WrongFrac[] = [[rat(M, N), "Das ist die Wahrscheinlichkeit für den ersten Zug, nicht für die gesuchte."]];
  const s2 = step("Berechne die Wahrscheinlichkeit als Bruch.", [text(`P(X = ${k}) = `, bf(frac, wrong))], `Nimm die günstigen Möglichkeiten als Zähler und ${N} über ${n} als Nenner.`, `P = ${frac.n}/${frac.d}`,
    [wl("Formel", "Zähler: günstige Möglichkeiten, Nenner: alle Möglichkeiten.", `P(X=${k})=\\frac{\\binom{${M}}{${k}}\\cdot\\binom{${N - M}}{${n - k}}}{\\binom{${N}}{${n}}}=\\frac{${binomCoef(M, k)}\\cdot ${binomCoef(N - M, n - k)}}{${total}}=\\frac{${frac.n}}{${frac.d}}`)]);
  void P;
  return { intro, steps: [s1, s2], context: `hyp1 ${c.id}` };
}

function hypStufe2(rng: Rng): Draft {
  const { c, N, M, n, j } = retry(() => {
    const NN = randInt(rng, 10, 20), MM = randInt(rng, 3, 6), nn = randInt(rng, 4, 6), jj = randInt(rng, 1, 3);
    if (jj > Math.min(nn, MM)) return null;
    const low = hyperCdf(NN, MM, nn, jj - 1);
    const tail = 1 - low;
    const d2 = 1 - roundDec(low, 4);
    return low > 0.05 && tail > 0.2 && tail < 0.92 && safeRound(low, 4, [roundDec(low, 4)]) && safeRound(tail, 3, [d2]) ? { c: pick(rng, HCTX), N: NN, M: MM, n: nn, j: jj } : null;
  });
  const Pj = hyperPmf(N, M, n, j - 1), low = hyperCdf(N, M, n, j - 1), tail = 1 - low;
  const intro = [text(`${c.setup(N, M, n)} ${c.xDef} Gesucht ist die Wahrscheinlichkeit für mindestens ${j}.`)];
  const comp = Array.from({ length: j }, (_, i) => `P(X=${i})`);
  const right = `1-${comp.join("-")}`;
  const wrongSel = `1-${[...Array.from({ length: j - 1 }, (_, i) => `P(X=${i})`), `P(X=${j})`].join("-")}`;
  const opts: MOpt[] = [
    { text: `$${right}$`, ok: true },
    { text: `$${comp.join("+")}$`, ok: false, msg: "Das ist die Wahrscheinlichkeit für weniger als " + j + ", das Gegenereignis." },
    { text: `$${wrongSel}$`, ok: false, msg: "Ziehe die Werte unterhalb von " + j + " ab, nicht den Wert " + j + " selbst." },
    { text: `$1-P(X\\le ${j})$`, ok: false, msg: "Das ist P(X ≥ " + (j + 1) + "): Es fehlt der Fall X = " + j + "." },
  ];
  const s1 = step(`Wie lässt sich P(X ≥ ${j}) mit dem Gegenereignis berechnen?`, [choiceOpts(rng, opts)], `P(X ≥ ${j}) und P(X ≤ ${j - 1}) sind Gegenereignisse. Wie ergänzen sie sich bei ${n} Zügen zu 1?`, `1 − ${comp.join(" − ")}`,
    [wl("Gegenereignis", `„Mindestens ${j}“ und „weniger als ${j}“ ergeben zusammen 1.`, `P(X\\ge ${j})=${right}`)]);
  const lowTerms = Array.from({ length: j }, (_, i) => `\\frac{\\binom{${M}}{${i}}\\cdot\\binom{${N - M}}{${n - i}}}{\\binom{${N}}{${n}}}`).join("+");
  const miLow: Mistake[] = j > 1 ? [mis(roundDec(Pj, 4), `Das ist nur der Fall X = ${j - 1}. Gesucht ist P(X ≤ ${j - 1}).`, "Es fehlen die kleineren Trefferzahlen.", "Addiere die Einzelwahrscheinlichkeiten von 0 bis " + (j - 1) + ".")].filter((x) => roundDec(x.value, 4) !== roundDec(low, 4)) : [];
  const s2 = { ...step(`Berechne ${j > 1 ? `P(X ≤ ${j - 1})` : "P(X = 0)"}. Runde auf vier Stellen.`, [text(`${j > 1 ? `P(X ≤ ${j - 1})` : "P(X = 0)"} = `, nf(low, { round: 4, mistakes: miLow }))], j > 1 ? `Addiere die Einzelwahrscheinlichkeiten für 0 bis ${j - 1}; der Nenner bleibt ${N} über ${n}.` : `Für X = 0 kommen alle ${n} aus den ${N - M} übrigen.`, `P ≈ ${fmt(low, 4)}`,
    [wl("Formel", "Zähler: günstige Möglichkeiten, Nenner: alle; für jede Trefferzahl unterhalb von " + j + ".", `${j > 1 ? `P(X\\le ${j - 1})` : "P(X=0)"}=${lowTerms}\\approx ${t4(low)}`)]),
    ...(j > 1 ? { hintRetry: `Beginne mit P(X = 0) ≈ ${fmt(hyperPmf(N, M, n, 0), 4)}. Dazu addierst du die Werte bis X = ${j - 1}.` } : {}) };
  const mi3: Mistake[] = [mis(roundDec(low, 3), `Das ist die Wahrscheinlichkeit für weniger als ${j}, das Gegenereignis.`, "Gefragt ist mindestens " + j + ".", "Ziehe das Ergebnis von 1 ab.")].filter((x) => roundDec(x.value, 3) !== roundDec(tail, 3));
  const s3 = step(`Berechne P(X ≥ ${j}). Runde auf Tausendstel.`, [text(`P(X ≥ ${j}) = `, nf(tail, { round: 3, mistakes: mi3 }))], `Nutze dein Ergebnis für P(X ≤ ${j - 1}) bei ${n} Zügen: Was fehlt zu 1?`, `P ≈ ${fmt(tail, 3)}`,
    [wl("Rechnen", "Eins minus die Wahrscheinlichkeit für weniger als " + j + ".", `P(X\\ge ${j})=1-${t4(low)}\\approx ${ftex(tail, 3)}`)]);
  return { intro, steps: [s1, s2, s3], context: `hyp2 ${c.id} j=${j}` };
}

function hypStufe3(rng: Rng): Draft {
  const cumMode = rng() < 0.5; // P(X ≤ 1) oder P(X ≥ 2)
  const { c, N, M, n } = retry(() => {
    const NN = randInt(rng, 30, 60), MM = randInt(rng, 3, 6), nn = randInt(rng, 5, 8);
    const p0 = hyperPmf(NN, MM, nn, 0), p1 = hyperPmf(NN, MM, nn, 1);
    const le1 = p0 + p1;
    const ok = [p0, p1].every((v) => v > 0.05) && le1 > 0.3 && le1 < 0.97;
    const d = roundDec(p0, 4) + roundDec(p1, 4);
    return ok && safeRound(p0, 4, [roundDec(p0, 4)]) && safeRound(p1, 4, [roundDec(p1, 4)]) && safeRound(cumMode ? le1 : 1 - le1, 3, [cumMode ? d : 1 - d]) ? { c: pick(rng, HCTX), N: NN, M: MM, n: nn } : null;
  });
  const p0 = hyperPmf(N, M, n, 0), p1 = hyperPmf(N, M, n, 1), le1 = p0 + p1;
  const target = cumMode ? le1 : 1 - le1;
  const intro = [text(`${c.setup(N, M, n)} ${c.xDef} Gesucht ist die Wahrscheinlichkeit für ${cumMode ? "höchstens 1" : "mindestens 2"}.`)];
  const s1 = { ...step("Berechne P(X = 0). Runde auf vier Stellen.", [text("P(X = 0) = ", nf(p0, { round: 4 }))], `Alle ${n} gezogenen Objekte kommen aus den übrigen: Wie viele Möglichkeiten gibt es dafür?`, `P ≈ ${fmt(p0, 4)}`,
    [wl("Formel", "Null markierte, n übrige.", `P(X=0)=\\frac{\\binom{${M}}{0}\\cdot\\binom{${N - M}}{${n}}}{\\binom{${N}}{${n}}}=\\frac{${binomCoef(N - M, n)}}{${binomCoef(N, n)}}\\approx ${t4(p0)}`)]),
    hintRetry: `Im Zähler steht ${N - M} über ${n} = ${binomCoef(N - M, n)}. Der Nenner bleibt ${N} über ${n}.` };
  const miNo: Mistake[] = [mis(roundDec(hyperPmf(N, M, n, 1) / M, 4), `Es fehlt der Faktor (${M} über 1): Es gibt ${M} Möglichkeiten, die markierte Auswahl zu treffen.`, "Es gibt mehrere Möglichkeiten für das eine markierte Objekt.", "Multipliziere mit der Zahl der Auswahlen.")].filter((x) => roundDec(x.value, 4) !== roundDec(p1, 4));
  const s2 = { ...step("Berechne P(X = 1). Runde auf vier Stellen.", [text("P(X = 1) = ", nf(p1, { round: 4, mistakes: miNo }))], `Eines der ${M} markierten und der Rest aus den übrigen: Welche zwei Binomialkoeffizienten gehören dazu?`, `P ≈ ${fmt(p1, 4)}`,
    [wl("Formel", "Eine markierte, n − 1 übrige.", `P(X=1)=\\frac{\\binom{${M}}{1}\\cdot\\binom{${N - M}}{${n - 1}}}{\\binom{${N}}{${n}}}=\\frac{${binomCoef(M, 1)}\\cdot ${binomCoef(N - M, n - 1)}}{${binomCoef(N, n)}}\\approx ${t4(p1)}`)]),
    hintRetry: `Im Zähler steht ${M} über 1 = ${M} und ${N - M} über ${n - 1} = ${binomCoef(N - M, n - 1)}. Multipliziere beide Zahlen.` };
  const miW: Mistake[] = cumMode
    ? [mis(roundDec(p1, 3), "Gefragt ist „höchstens 1“: addiere die Werte für 0 und 1.", "Es fehlt der Fall X = 0.", "Addiere beide Einzelwahrscheinlichkeiten.")]
    : [mis(roundDec(le1, 3), "Das ist die Wahrscheinlichkeit für höchstens 1, das Gegenereignis.", "Gefragt ist mindestens 2.", "Ziehe das Ergebnis von 1 ab.")];
  const s3 = { ...step(`Berechne P(X ${cumMode ? "≤ 1" : "≥ 2"}). Runde auf Tausendstel.`, [text(`P(X ${cumMode ? "≤ 1" : "≥ 2"}) = `, nf(target, { round: 3, mistakes: miW.filter((x) => roundDec(x.value, 3) !== roundDec(target, 3)) }))],
    cumMode ? "Addiere die Wahrscheinlichkeiten für X = 0 und X = 1." : "Das Gegenereignis von „mindestens 2“ ist „höchstens 1“.", `P ≈ ${fmt(target, 3)}`,
    [wl("Rechnen", cumMode ? "Beide Einzelwahrscheinlichkeiten addieren." : "Eins minus die beiden Einzelwahrscheinlichkeiten.", cumMode ? `P(X\\le 1)=${t4(p0)}+${t4(p1)}\\approx ${ftex(target, 3)}` : `P(X\\ge 2)=1-(${t4(p0)}+${t4(p1)})\\approx ${ftex(target, 3)}`)]),
    hintRetry: cumMode
      ? `P(X = 0) beträgt ${fmt(p0, 4)}. Dazu kommt noch P(X = 1), dann steht die Summe.`
      : `P(X = 0) beträgt ${fmt(p0, 4)}; zusammen mit P(X = 1) ergibt das P(X ≤ 1). Was fehlt dann bis 1?` };
  return { intro, steps: [s1, s2, s3], context: `hyp3 ${c.id} ${cumMode}` };
}
export const hypergeometrischBlock: BlockDef = blk("weitvert-hypergeometrisch", (level, rng) => (level === 1 ? hypStufe1(rng) : level === 2 ? hypStufe2(rng) : hypStufe3(rng)));

// ===========================================================================
// weitvert-hypergeo-binomial

const BIN_SIT = ["Die Zahl der Sechsen bei 10 Würfen eines Würfels", "Die Zahl der Wappen bei 12 Würfen einer Münze", "Die Zahl der roten Kugeln bei 6 Zügen mit Zurücklegen aus einer Urne", "Die Zahl der Treffer bei 8 Drehungen eines Glücksrads (Sektor blau)", "Die Zahl der Dreien bei 9 Drehungen eines Kreisels mit den Zahlen 1 bis 8"];
const HYP_SIT = ["Die Zahl der Gewinne, wenn 3 Lose aus einer Lostrommel mit 12 Losen gezogen werden", "Die Zahl der Herzkarten, wenn 5 Karten aus einem Skatblatt mit 32 Karten gezogen werden", "Die Zahl der roten Kugeln, wenn 4 Kugeln aus einer Urne mit 10 Kugeln ohne Zurücklegen gezogen werden", "Die Zahl der Frühaufsteher, wenn 5 von 20 Teilnehmenden ausgelost werden", "Die Zahl der Asse, wenn 4 Karten aus 32 ohne Zurücklegen gezogen werden"];
function hbStufe1(rng: Rng): Draft {
  const nH = pick(rng, [1, 2, 2, 3]);
  const hs = sample(rng, HYP_SIT, nH), bs = sample(rng, BIN_SIT, 4 - nH);
  const items = shuffle(rng, [...hs.map((t) => ({ t, h: true })), ...bs.map((t) => ({ t, h: false }))]);
  const mistakes = items.map((it, i) => ({ left: i, right: it.h ? 1 : 0, message: it.h ? "Hier wird ohne Zurücklegen gezogen: Die Wahrscheinlichkeit ändert sich von Zug zu Zug." : "Hier wiederholt sich der Versuch unter gleichen Bedingungen (oder es wird zurückgelegt): Die Wahrscheinlichkeit bleibt gleich." }));
  const s1 = step("Ordne jeder Situation die passende Verteilung zu.", [{ t: "match", left: items.map((i) => i.t), right: ["hypergeometrisch", "binomial"], answer: items.map((i) => (i.h ? 0 : 1)), mistakes }],
    "Die 2 Verteilungen unterscheiden sich darin, ob p bei jedem Zug gleich bleibt. Welche Situation gehört wozu?", items.map((i) => `${i.t} → ${i.h ? "hypergeometrisch" : "binomial"}`).join("; "),
    [wl("Unterscheidung", "Mit Zurücklegen (oder unabhängigen Wiederholungen) gilt die Binomialverteilung, ohne Zurücklegen die hypergeometrische Verteilung.")]);
  return { steps: [s1], context: `hb1 ${nH}` };
}
function hbStufe2(rng: Rng): Draft {
  const { c, N, M, n } = retry(() => {
    const NN = pick(rng, [12, 15, 16, 20, 24, 25, 30, 32, 40]), nn = randInt(rng, 3, 6);
    const MM = randInt(rng, 3, Math.floor(NN / 2));
    const mu = (nn * MM) / NN;
    const P0 = (1 - MM / NN) ** nn;
    return Math.abs(mu * 100 - Math.round(mu * 100)) < 1e-9 && mu > 0.5 && mu < 3.5 && MM < NN && safeRound(P0, 3, [roundDec(P0, 3)]) && Math.abs(P0 - hyperPmf(NN, MM, nn, 0)) > 0.002 ? { c: pick(rng, HCTX), N: NN, M: MM, n: nn } : null;
  });
  const mu = (n * M) / N;
  const p = rat(M, N);
  const intro = [text(`${c.setup(N, M, n)} ${c.xDef}`)];
  const s1 = step("Berechne den Erwartungswert μ = n · M : N.", [text("μ = ", nf(mu, { unit: c.unit, mistakes: [mis(M / N, "Das ist der Anteil M : N. Multipliziere noch mit n.", "μ ist die erwartete Anzahl, nicht der Anteil.", "Mal n.")].filter((x) => x.value !== mu) }))], `Setze n = ${n} und den Anteil ${M}/${N} in μ = n · M : N ein.`, `μ = ${dText(mu)}`,
    [wl("Erwartungswert", "Anteil mal Zahl der Gezogenen.", `\\mu=n\\cdot\\frac{M}{N}=${n}\\cdot\\frac{${M}}{${N}}=${dTex(mu)}\\,\\text{${c.unit}}`)]);
  const s2 = step("Wie groß ist der Anteil p = M : N der markierten Objekte?", [text("p = ", p.d === 1 ? nf(p.n) : bf(p))], `Von ${N} Objekten sind ${M} markiert. Welcher Anteil ist das?`, `p = ${p.n}/${p.d}`, [wl("Anteil", "Markierte geteilt durch alle.", `p=\\frac{M}{N}=\\frac{${M}}{${N}}=\\frac{${p.n}}{${p.d}}`)]);
  const P0b = (1 - M / N) ** n, P0h = hyperPmf(N, M, n, 0);
  const s3 = { ...step(`Zum Vergleich: Wie groß wäre P(X = 0), wenn man mit Zurücklegen zieht (Binomialverteilung mit p = ${p.n}/${p.d})? Runde auf Tausendstel.`, [text("P(X = 0) = ", nf(P0b, { round: 3, mistakes: [mis(roundDec(P0h, 3), "Das ist die Wahrscheinlichkeit ohne Zurücklegen.", "Mit Zurücklegen bleibt die Wahrscheinlichkeit bei jedem Zug gleich.", "Nimm (1 − p) hoch n.")].filter((x) => roundDec(x.value, 3) !== roundDec(P0b, 3)) }))],
    `Mit Zurücklegen bleibt p bei jedem der ${n} Züge gleich. Wie groß ist dann die Wahrscheinlichkeit für ${n} Nieten hintereinander?`, `P ≈ ${fmt(P0b, 3)}`,
    [wl("Binomial", "Mit Zurücklegen: n Nieten hintereinander, jede mit der Wahrscheinlichkeit 1 − p.", `P(X=0)=\\left(1-\\frac{${p.n}}{${p.d}}\\right)^{${n}}\\approx ${ftex(P0b, 3)}`), wl("Erwartungswert", "Mit Zurücklegen ergibt sich derselbe Erwartungswert.", `\\mu=n\\cdot p=${n}\\cdot\\frac{${p.n}}{${p.d}}=${dTex(mu)}\\,\\text{${c.unit}}`)]),
    hintRetry: `Die Nieten-Wahrscheinlichkeit ist 1 − ${p.n}/${p.d} = ${p.d - p.n}/${p.d}. Diese Wahrscheinlichkeit multiplizierst du ${n}-mal mit sich selbst.` };
  return { intro, steps: [s1, s2, s3], context: `hb2 ${c.id}` };
}
function hbStufe3(rng: Rng): Draft {
  const big = rng() < 0.5;
  const { N, M, n, k, P1, P2 } = retry(() => {
    const NN = big ? pick(rng, [300, 400, 500, 600]) : pick(rng, [15, 16, 20, 24, 25]);
    const nn = big ? randInt(rng, 4, 6) : randInt(rng, 4, 6);
    const share = pick(rng, [0.2, 0.25, 0.3, 0.4]);
    const MM = Math.round(NN * share);
    if (Math.abs(MM - NN * share) > 1e-9) return null;
    const kk = randInt(rng, 1, 2);
    const hp = hyperPmf(NN, MM, nn, kk), bp = binomPmf(nn, MM / NN, kk);
    const diff = Math.abs(hp - bp);
    if (hp < 0.1) return null;
    if (big ? diff > 0.004 : diff < 0.03) return null;
    return safeRound(hp, 4, [roundDec(hp, 4)]) && safeRound(bp, 4, [roundDec(bp, 4)]) ? { N: NN, M: MM, n: nn, k: kk, P1: hp, P2: bp } : null;
  });
  const c = pick(rng, HCTX);
  const intro = [text(`${c.setup(N, M, n)} ${c.xDef} Die hypergeometrische Verteilung soll mit der Binomialverteilung (Anteil p = M : N) verglichen werden.`)];
  const s1 = { ...step(`Berechne P(X = ${k}) ohne Zurücklegen. Runde auf vier Stellen.`, [text(`P(X = ${k}) = `, nf(P1, { round: 4, mistakes: [mis(roundDec(P2, 4), "Das ist die Wahrscheinlichkeit mit Zurücklegen. Hier wird ohne Zurücklegen gezogen.", "Ohne Zurücklegen ändert sich die Wahrscheinlichkeit von Zug zu Zug.", "Nimm die Formel mit den drei Binomialkoeffizienten.")].filter((x) => roundDec(x.value, 4) !== roundDec(P1, 4)) }))],
    `Zähler: ${k} aus den ${M} markierten und der Rest aus den übrigen; Nenner: ${n} aus ${N}.`, `P ≈ ${fmt(P1, 4)}`,
    [wl("Hypergeometrisch", "Formel mit drei Binomialkoeffizienten.", `P(X=${k})=\\frac{\\binom{${M}}{${k}}\\cdot\\binom{${N - M}}{${n - k}}}{\\binom{${N}}{${n}}}\\approx ${t4(P1)}`)]),
    hintRetry: `Im Zähler stehen ${M} über ${k} = ${binomCoef(M, k)} und ${N - M} über ${n - k} = ${binomCoef(N - M, n - k)}. Im Nenner steht ${N} über ${n}.` };
  const p = M / N;
  const s2 = { ...step(`Berechne P(X = ${k}) mit Zurücklegen und p = ${dText(p)}. Runde auf vier Stellen.`, [text(`P(X = ${k}) = `, nf(P2, { round: 4 }))], `Setze p = ${dText(p)} und k = ${k} in die Formel von Bernoulli ein.`, `P ≈ ${fmt(P2, 4)}`,
    [wl("Binomial", "Formel von Bernoulli.", `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${pw(dTex(p), k)}\\cdot ${pw(dTex(1 - p), n - k)}\\approx ${t4(P2)}`)]),
    hintRetry: bernoulliRetry(n, k) };
  const opts: MOpt[] = [
    { text: "gut: Die Abweichung ist kleiner als 0,01.", ok: big, msg: "Berechne die Abweichung beider Werte: Ist sie größer als 0,03?" },
    { text: "schlecht: Die Abweichung ist größer als 0,03.", ok: !big, msg: `Eine Abweichung von ${fmt(Math.abs(P1 - P2), 3)} ist sehr klein.` },
    { text: "nicht möglich: Die Binomialverteilung ist hier nicht anwendbar.", ok: false, msg: "Man kann die Binomialverteilung immer berechnen; die Frage ist, wie gut sie passt." },
    { text: "gut, weil beide Verteilungen dieselbe Ziehung beschreiben und deshalb immer fast gleich sind.", ok: false, msg: "Entscheidend ist der Unterschied der beiden Werte." },
  ];
  opts[1].msg = big ? `Eine Abweichung von ${fmt(Math.abs(P1 - P2), 3)} ist sehr klein.` : opts[1].msg;
  opts[0].msg = big ? opts[0].msg : `Eine Abweichung von ${fmt(Math.abs(P1 - P2), 3)} ist deutlich größer als 0,01.`;
  const s3 = step("Die Näherung durch die Binomialverteilung ist …", [choiceOpts(rng, opts)], `Bei ${n} Ziehungen: Wie groß ist der Unterschied der beiden Wahrscheinlichkeiten?`, big ? "gut" : "schlecht",
    [wl("Beurteilung", `Die Werte unterscheiden sich um ${fmt(Math.abs(P1 - P2), 4)}; die Stichprobe ist ${big ? "klein" : "groß"} im Verhältnis zur Gesamtmenge.`, `|${t4(P1)}-${t4(P2)}|\\approx ${ftex(Math.abs(P1 - P2), 3)}`)]);
  return { intro, steps: [s1, s2, s3], context: `hb3 ${big ? "A" : "B"}` };
}
export const hyperBinomialBlock: BlockDef = blk("weitvert-hypergeo-binomial", (level, rng) => (level === 1 ? hbStufe1(rng) : level === 2 ? hbStufe2(rng) : hbStufe3(rng)));

// ===========================================================================
// weitvert-poisson

interface RCtx { id: string; lead: (n: number, p: string) => string; xDef: string; unit: string; ps: number[] }
const RARE: RCtx[] = [
  { id: "bauteile", lead: (n, p) => `Von den Bauteilen einer Produktion sind ${p} defekt. Es werden ${n} Bauteile geprüft.`, xDef: "X ist die Anzahl der defekten Bauteile.", unit: "Treffer", ps: [0.5, 0.8, 1, 1.5, 2.5, 4] },
  { id: "loetfehler", lead: (n, p) => `Bei ${p} der Leiterplatten einer Fertigung gibt es einen Lötfehler. Es werden ${n} Leiterplatten geprüft.`, xDef: "X ist die Anzahl der Leiterplatten mit Lötfehler.", unit: "Treffer", ps: [0.5, 0.8, 1, 1.5, 2.5, 4] },
  { id: "pakete", lead: (n, p) => `Bei ${p} der versendeten Pakete wird die Verpackung beschädigt. Es werden ${n} Pakete verschickt.`, xDef: "X ist die Anzahl der beschädigten Pakete.", unit: "Treffer", ps: [0.8, 1, 1.5, 2.5, 4, 5] },
  { id: "hotline", lead: (n, p) => `Bei ${p} der Anrufe in einer Hotline legt die Anruferin schon in der Warteschleife auf. Es gehen ${n} Anrufe ein.`, xDef: "X ist die Anzahl der Anrufe mit frühem Auflegen.", unit: "Treffer", ps: [2.5, 4, 5] },
];
const pNum = (p: number): string => String(p).replace(".", ",");
/** Poisson-Wahrscheinlichkeit P(X = k) */
const poisPmf = (mu: number, k: number): number => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return (mu ** k * Math.exp(-mu)) / f; };
const poisCdf = (mu: number, k: number): number => { let s = 0; for (let i = 0; i <= k; i++) s += poisPmf(mu, i); return s; };
const rel = (a: number, b: number): number => Math.abs(a - b) / b;
/** Potenz: Hochzahl 1 entfällt, Hochzahl 0 gibt 1 */
const pw = (base: string, e: number): string => (e === 1 ? base : e === 0 ? "1" : `${base}^{${e}}`);
const FORMEL = "P(X=k)\\approx\\frac{\\mu^{k}}{k!}\\cdot e^{-\\mu}";

interface RareSit { c: RCtx; n: number; p: number; pText: string; mu: number }
function rareSit(rng: Rng, mus: number[], nRange: [number, number]): RareSit {
  return retry(() => {
    const c = pick(rng, RARE);
    const pp = pick(rng, c.ps);
    const mu = pick(rng, mus);
    const n = (mu * 100) / pp;
    return Number.isInteger(n) && n >= nRange[0] && n <= nRange[1] && Math.abs(n * (pp / 100) - mu) < 1e-9 ? { c, n, p: pp / 100, pText: `${pNum(pp)} %`, mu } : null;
  });
}
function muStepP(c: { unit: string }, n: number, p: number, mu: number, pText: string): ReturnType<typeof step> {
  return step("Bestimme μ = n · p.", [text("μ = ", nf(mu, { unit: c.unit, mistakes: [mis(p, "μ ist n · p, nicht p.", "μ ist die erwartete Anzahl.", "Multipliziere mit n.")] }))], `Setze n = ${n} und p = ${pText} in μ = n · p ein.`, `μ = ${dText(mu)}`,
    [wl("Erwartungswert", "Erwartete Anzahl der Treffer.", `\\mu=n\\cdot p=${n}\\cdot ${dTex(p)}=${dTex(mu)}\\,\\text{${c.unit}}`)]);
}
/** zweiter Tipp zur Bernoulli-Rechnung: erste Hochzahl */
const bernoulliRetry = (n: number, k: number): string => `Rechne zuerst ${n} − ${k} = ${n - k}, das ist die Hochzahl beim zweiten Faktor.`;
function poisStep(mu: number, k: number, p: number, n: number, pText: string): ReturnType<typeof step> {
  const v = poisPmf(mu, k);
  const mi: Mistake[] = [mis(roundDec(poisPmf(p, k), 4), "μ ist n · p, nicht p.", "In die Formel gehört der Erwartungswert μ.", "Setze μ = n · p ein.")].filter((x) => roundDec(x.value, 4) !== roundDec(v, 4) && x.value > 0);
  return { ...step(`Berechne P(X = ${k}) näherungsweise mit der Formel von Poisson. Runde auf vier Stellen.`, [mt(FORMEL), text(`P(X = ${k}) ≈ `, nf(v, { round: 4, mistakes: mi }))],
    `Was ist μ bei n = ${n} und p = ${pText}?`, `P ≈ ${fmt(v, 4)}`,
    [wl("Einsetzen", "μ und k in die Formel einsetzen.", `P(X=${k})\\approx\\frac{${pw(dTex(mu), k)}}{${k}!}\\cdot e^{-${dTex(mu)}}\\approx ${t4(v)}`)]),
    hintRetry: `Rechne zuerst μ = ${n} · ${dText(roundDec(p, 3))} = ${fmt(mu, 2)}. Dann setzt du μ und k = ${k} in die Formel ein.` };
}
function poisCumStep(mu: number, k: number, n: number, pText: string): ReturnType<typeof step> {
  const v = poisCdf(mu, k);
  const mi: Mistake[] = [mis(roundDec(poisPmf(mu, k), 4), `Gefragt ist „höchstens ${k}“: addiere die Werte von 0 bis ${k}.`, `Es fehlen die Fälle X = 0 bis X = ${k - 1}.`, "Addiere die einzelnen Wahrscheinlichkeiten.")].filter((x) => roundDec(x.value, 4) !== roundDec(v, 4));
  const terms = Array.from({ length: k + 1 }, (_, i) => `P(X=${i})`).join("+");
  const p0 = poisPmf(mu, 0);
  return { ...step(`Berechne P(X ≤ ${k}) näherungsweise mit der Formel von Poisson. Runde auf vier Stellen.`, [mt(FORMEL), text(`P(X ≤ ${k}) ≈ `, nf(v, { round: 4, mistakes: mi }))],
    `Berechne zuerst μ aus n = ${n} und p = ${pText}, dann die Einzelwahrscheinlichkeiten von 0 bis ${k}.`, `P ≈ ${fmt(v, 4)}`,
    [wl("Summe", "Alle Einzelwahrscheinlichkeiten von 0 bis " + k + " addieren.", `P(X\\le ${k})=${terms}\\approx ${t4(v)}`)]),
    hintRetry: p0 >= 0.0005 ? `Beginne mit P(X = 0) ≈ ${fmt(p0, 4)}. Dazu addierst du die Werte bis X = ${k}.` : `Der Erwartungswert ist μ = ${fmt(mu, 2)}. Beginne mit dem Wert für X = 0.` };
}
const closeOpts = (r: number, ratio: string): MOpt[] => [
  { text: "gut: Die Abweichung beträgt weniger als 3 %.", ok: r < 0.03, msg: `Die beiden Werte weichen um ${ratio} voneinander ab.` },
  { text: "brauchbar, aber ungenau: Die Abweichung liegt zwischen 3 % und 15 %.", ok: r >= 0.03 && r <= 0.15, msg: `Die beiden Werte weichen um ${ratio} voneinander ab.` },
  { text: "schlecht: Die Abweichung beträgt mehr als 15 %.", ok: r > 0.15, msg: `Die beiden Werte weichen um ${ratio} voneinander ab.` },
  { text: "nicht berechenbar, weil p zu klein ist.", ok: false, msg: "Beide Werte lassen sich berechnen; man vergleicht sie." },
  { text: "gut, weil beide Werte mit demselben Rechner bestimmt wurden und daher immer übereinstimmen müssen.", ok: false, msg: "Entscheidend ist der Unterschied der beiden Werte." },
];
const pctRel = (r: number): string => `${fmt(r * 100, 1)} %`;
function closeStep(rng: Rng, a: number, b: number, hint: string): ReturnType<typeof step> {
  const r = rel(a, b);
  const opts = closeOpts(r, pctRel(r));
  const right = opts.find((o) => o.ok)!.text;
  return step("Die Poisson-Näherung ist …", [choiceOpts(rng, opts)], hint, right,
    [wl("Abweichung", "Abweichung der Näherung, bezogen auf den exakten Binomialwert.", `\\frac{|${t4(a)}-${t4(b)}|}{${t4(b)}}\\approx ${ftex(r * 100, 1)}\\,\\%`)]);
}
const margin = (r: number): boolean => Math.abs(r - 0.03) > 0.006 && Math.abs(r - 0.15) > 0.03;

function poisStufe1(rng: Rng): Draft {
  const { c, n, p, pText, mu, k } = retry(() => {
    const s = rareSit(rng, [1, 1.5, 2, 2.5, 3], [80, 600]);
    const kk = randInt(rng, 0, 4);
    const a = poisPmf(s.mu, kk), b = binomPmf(s.n, s.p, kk);
    return kk >= 1 && a > 0.05 && margin(rel(a, b)) && rel(a, b) < 0.03 && safeRound(a, 4, [roundDec(a, 4)]) && safeRound(b, 4, [roundDec(b, 4)]) ? { ...s, k: kk } : null;
  });
  const intro = [text(`${c.lead(n, pText)} ${c.xDef} Gesucht ist die Wahrscheinlichkeit für genau ${k}.`)];
  const s1 = muStepP(c, n, p, mu, pText);
  const s2 = poisStep(mu, k, p, n, pText);
  const b = binomPmf(n, p, k);
  const s3 = { ...step(`Berechne P(X = ${k}) exakt mit der Binomialverteilung. Runde auf vier Stellen.`, [text(`P(X = ${k}) = `, nf(b, { round: 4 }))], `Setze n = ${n}, p = ${pText} und k = ${k} in die Formel von Bernoulli ein.`, `P ≈ ${fmt(b, 4)}`,
    [wl("Binomial", "Formel von Bernoulli.", `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${pw(dTex(p), k)}\\cdot ${pw(dTex(1 - p), n - k)}\\approx ${t4(b)}`)]),
    hintRetry: bernoulliRetry(n, k) };
  return { intro, steps: [s1, s2, s3], context: `pois1 ${c.id}` };
}
function poisStufe2(rng: Rng): Draft {
  const bad = rng() < 0.5;
  if (bad) {
    const { s, k } = retry(() => {
      const ss = sitOf(rng, [40, 45, 50, 55, 60], (n, p) => p >= 0.3 && p <= 0.45 && Math.abs(n * p - Math.round(n * p)) < 1e-9, { allowDev: false });
      const kk = Math.round(ss.n * ss.p) + randInt(rng, -3, 3);
      const a = poisPmf(ss.n * ss.p, kk), b = binomPmf(ss.n, ss.p, kk);
      return kk >= 1 && b > 0.03 && rel(a, b) > 0.17 && safeRound(a, 4, [roundDec(a, 4)]) && safeRound(b, 4, [roundDec(b, 4)]) ? { s: ss, k: kk } : null;
    });
    const mu = s.n * s.p;
    const intro = [text(`${s.lead} ${s.xDef} Gesucht ist die Wahrscheinlichkeit für genau ${k}.`)];
    const a = poisPmf(mu, k), b = binomPmf(s.n, s.p, k);
    const s1 = poisStep(mu, k, s.p, s.n, s.pText);
    const s2 = { ...step(`Berechne P(X = ${k}) exakt mit der Binomialverteilung. Runde auf vier Stellen.`, [text(`P(X = ${k}) = `, nf(b, { round: 4 }))], `Setze n = ${s.n}, p = ${s.pText} und k = ${k} in die Formel von Bernoulli ein.`, `P ≈ ${fmt(b, 4)}`,
      [wl("Binomial", "Formel von Bernoulli.", `P(X=${k})=\\binom{${s.n}}{${k}}\\cdot ${pw(dTex(s.p), k)}\\cdot ${pw(dTex(1 - s.p), s.n - k)}\\approx ${t4(b)}`)]),
      hintRetry: bernoulliRetry(s.n, k) };
    const s3 = closeStep(rng, a, b, `Vergleiche beide Werte bei n = ${s.n}: Wie groß ist der Unterschied bezogen auf den Binomialwert?`);
    return { intro, steps: [s1, s2, s3], context: `pois2 schlecht ${s.id}` };
  }
  const { c, n, p, pText, mu, k } = retry(() => {
    const s = rareSit(rng, [1, 1.5, 2, 2.5, 3, 4, 5], [80, 1000]);
    const kk = randInt(rng, 1, 6);
    const a = poisPmf(s.mu, kk), b = binomPmf(s.n, s.p, kk);
    return a > 0.04 && margin(rel(a, b)) && rel(a, b) < 0.03 && safeRound(a, 4, [roundDec(a, 4)]) && safeRound(b, 4, [roundDec(b, 4)]) ? { ...s, k: kk } : null;
  });
  const intro = [text(`${c.lead(n, pText)} ${c.xDef} Gesucht ist die Wahrscheinlichkeit für genau ${k}.`)];
  const a = poisPmf(mu, k), b = binomPmf(n, p, k);
  const s1 = poisStep(mu, k, p, n, pText);
  const s2 = { ...step(`Berechne P(X = ${k}) exakt mit der Binomialverteilung. Runde auf vier Stellen.`, [text(`P(X = ${k}) = `, nf(b, { round: 4 }))], `Setze n = ${n}, p = ${pText} und k = ${k} in die Formel von Bernoulli ein.`, `P ≈ ${fmt(b, 4)}`,
    [wl("Binomial", "Formel von Bernoulli.", `P(X=${k})=\\binom{${n}}{${k}}\\cdot ${pw(dTex(p), k)}\\cdot ${pw(dTex(1 - p), n - k)}\\approx ${t4(b)}`)]),
    hintRetry: bernoulliRetry(n, k) };
  const s3 = closeStep(rng, a, b, `Vergleiche beide Werte bei n = ${n}: Wie groß ist der Unterschied bezogen auf den Binomialwert?`);
  return { intro, steps: [s1, s2, s3], context: `pois2 gut ${c.id}` };
}
function poisStufe3(rng: Rng): Draft {
  const cat = pick(rng, [0, 1, 2]);
  const { c, n, p, pText, mu, k } = retry(() => {
    let s: { c: { xDef: string; unit: string; lead: (n: number, p: string) => string }; n: number; p: number; pText: string; mu: number };
    if (cat === 2) {
      const ss = sitOf(rng, [30, 40, 45, 50, 60], (n, p) => p >= 0.25 && p <= 0.45 && Math.abs(n * p - Math.round(n * p)) < 1e-9, { allowDev: false, sigmaFree: true });
      s = { c: { xDef: ss.xDef, unit: "Treffer", lead: () => ss.lead }, n: ss.n, p: ss.p, pText: ss.pText, mu: ss.n * ss.p };
    } else s = rareSit(rng, [4, 5, 6, 8, 10], [100, 800]);
    const kk = Math.max(2, Math.round(s.mu) + randInt(rng, -6, 2));
    const a = poisCdf(s.mu, kk), b = binomCdf(s.n, s.p, kk);
    const r = rel(a, b);
    const inCat = cat === 0 ? r < 0.025 && r > 0.006 : cat === 1 ? r >= 0.045 && r <= 0.12 : r > 0.18;
    return b > 0.015 && b < 0.985 && inCat && safeRound(a, 4, [roundDec(a, 4)]) && safeRound(b, 4, [roundDec(b, 4)]) ? { ...s, k: kk } : null;
  });
  const intro = [text(`${c.lead(n, pText)} ${c.xDef} Gesucht ist die Wahrscheinlichkeit für höchstens ${k}.`)];
  const a = poisCdf(mu, k), b = binomCdf(n, p, k);
  const s1 = poisCumStep(mu, k, n, pText);
  const s2 = step(`Berechne P(X ≤ ${k}) exakt mit der Binomialverteilung. Runde auf vier Stellen.`, [text(`P(X ≤ ${k}) = `, nf(b, { round: 4 }))], `Addiere mit dem Rechner die Werte von X = 0 bis X = ${k}.`, `P ≈ ${fmt(b, 4)}`,
    [wl("Binomial", "Kumulierte Binomialverteilung.", `P(X\\le ${k})\\approx ${t4(b)}`)]);
  const s3 = closeStep(rng, a, b, `Vergleiche beide Werte bei n = ${n}: Wie groß ist der Unterschied bezogen auf den Binomialwert?`);
  return { intro, steps: [s1, s2, s3], context: `pois3 cat=${cat}` };
}
export const poissonBlock: BlockDef = blk("weitvert-poisson", (level, rng) => (level === 1 ? poisStufe1(rng) : level === 2 ? poisStufe2(rng) : poisStufe3(rng)));
export type { Content };
