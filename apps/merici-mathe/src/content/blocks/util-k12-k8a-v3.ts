// Jahrgang 12/13 · Kapitel 8.1 (Agent a): zgroesse-haeufigkeit-passt, zgroesse-ereignis-pxk.
// Siehe scratchpad q/DESIGN-KAP8.md (8.1). Bausteine: util-k12-k8.ts.

import type { BlockDef, Rng } from "../types";
import {
  type Dist, type MOpt, type Op, type Rat, type Sty, type WrongFrac,
  aligned, bf, binomDist, blk, choiceOpts, compose, evTex, evWords, evXs, iText, joinSum, mcqMulti, nTex, nf, pCell, pEv, pick, pm, range, rDec, rSub, rSum, rTex, rText, rVal, rat,
  shuffle, step, tabAuto, tabH, tabV, text, until, wl,
} from "./util-k12-k8";
import { multinom } from "./util-f7-k6";

type Draft = ReturnType<BlockDef["generate"]>;
const LETTERS = ["A", "B", "C", "D"];

// ===========================================================================
// zgroesse-haeufigkeit-passt

const zOf = (k: number, n: number, p: number): number => (k - n * p) / Math.sqrt(n * p * (1 - p));
const zMax = (counts: number[], n: number, ps: number[]): number => Math.max(...counts.map((c, i) => Math.abs(zOf(c, n, ps[i]))));

const NORMAL_OPTS = {
  normal: "Das ist bei einer Versuchsreihe normal: Die relativen Häufigkeiten schwanken zufällig um die Wahrscheinlichkeiten.",
  passtNicht: "Das passt nicht zu den Wahrscheinlichkeiten: Die Abweichungen sind für diese Länge der Reihe viel zu groß.",
  zaehlen: "Beim Zählen muss ein Fehler passiert sein, denn die Häufigkeiten müssten genau mit den Wahrscheinlichkeiten übereinstimmen.",
  falsch: "Die angegebenen Wahrscheinlichkeiten sind falsch, sobald eine relative Häufigkeit davon abweicht.",
  nie: "Eine Versuchsreihe kann prinzipiell nichts darüber aussagen, ob Wahrscheinlichkeiten stimmen.",
};

function haeufigkeitStufe1(rng: Rng): Draft {
  const xs = pick(rng, [[1, 2, 3], [1, 2, 4], [2, 4, 6], [0, 1, 2], [1, 3, 5]]);
  const cnt = until(() => compose(rng, 10, 3, 1), (c) => Math.max(...c) <= 6);
  const ps = cnt.map((c) => c / 10);
  const psR = cnt.map((c) => rat(c, 10));
  const n = pick(rng, [50, 100, 200]);
  const implausible = rng() < 0.35;
  let counts: number[];
  if (!implausible) counts = until(() => multinom(rng, n, ps), (c) => zMax(c, n, ps) < 2);
  else {
    const alt = until(() => compose(rng, 10, 3, 1), (c) => Math.max(...c.map((v, i) => Math.abs(v - cnt[i]))) >= 3);
    counts = until(() => multinom(rng, n, alt.map((v) => v / 10)), (c) => zMax(c, n, ps) > 4.5);
  }
  const rel = counts.map((c) => rat(c, n));
  const d: Dist = { xs, ps: psR };
  const wrongNum = (c: number, i: number) => [
    pm(c, "Das ist die absolute Häufigkeit (Anzahl).", "Die relative Häufigkeit ist der Anteil an allen Drehungen.", "Teile die Anzahl durch die Gesamtzahl der Drehungen."),
    pm(ps[i], "Das ist die Wahrscheinlichkeit aus der Tabelle, nicht die gemessene Häufigkeit.", "Gesucht ist, wie oft das Feld in der Versuchsreihe vorkam.", "Teile die Anzahl durch die Gesamtzahl der Drehungen."),
  ];
  const fields = rel.map((r, i) => [nf(rVal(r), { mistakes: wrongNum(counts[i], i) })]);
  const t1 = tabH(d, { sty: "dec", pHead: "Wahrscheinlichkeit", extra: [
    { head: `Anzahl bei ${n} Drehungen`, cells: counts.map((c) => [String(c)]) },
    { head: "relative Häufigkeit", cells: fields },
  ] });
  const intro = [text(`Ein Glücksrad hat drei Felder mit den Zahlen ${xs.map(iText).join(", ")}. Die Herstellerin gibt die Wahrscheinlichkeiten an. Das Rad wurde ${n}-mal gedreht.`)];
  const s1 = step(
    "Bestimme die relativen Häufigkeiten der Versuchsreihe (als Dezimalzahl).",
    [...intro, t1],
    `Das Rad wurde ${n}-mal gedreht. Durch welche Zahl teilst du die gezählten Treffer?`,
    `Relative Häufigkeiten: ${rel.map((r) => rText(r, "dec")).join("; ")}`,
    [wl("Anteil bilden", "Jede Anzahl wird durch die Gesamtzahl der Drehungen geteilt.", aligned(xs.map((x, i) => `h(${nTex(x)})&=\\frac{${counts[i]}}{${n}}=${rTex(rel[i], "dec")}`)))],
  );
  const opts: MOpt[] = implausible
    ? [
      { text: NORMAL_OPTS.passtNicht, ok: true },
      { text: NORMAL_OPTS.normal, ok: false, msg: "So große Abweichungen sind bei dieser Zahl von Drehungen nicht mehr zufällig." },
      { text: NORMAL_OPTS.zaehlen, ok: false, msg: "Auch beim Zählen müssen die Zahlen nicht genau stimmen. Hier ist die Abweichung aber zu groß für Zufall." },
      { text: NORMAL_OPTS.nie, ok: false, msg: "Versuchsreihen sagen sehr wohl etwas über Wahrscheinlichkeiten." },
    ]
    : [
      { text: NORMAL_OPTS.normal, ok: true },
      { text: NORMAL_OPTS.passtNicht, ok: false, msg: "Die Abweichungen sind für diese Zahl von Drehungen noch im Rahmen des Zufalls." },
      { text: NORMAL_OPTS.zaehlen, ok: false, msg: "Relative Häufigkeiten stimmen bei Zufall nie genau mit den Wahrscheinlichkeiten überein." },
      { text: NORMAL_OPTS.falsch, ok: false, msg: "Kleine Abweichungen sind bei Zufallsexperimenten normal und beweisen nichts gegen die Wahrscheinlichkeiten." },
    ];
  const dev = counts.map((c, i) => Math.abs(c - n * ps[i]));
  const s2 = step(
    "Vergleiche die relativen Häufigkeiten mit den Wahrscheinlichkeiten. Wie beurteilst du die Versuchsreihe?",
    [tabH(d, { sty: "dec", pHead: "Wahrscheinlichkeit", extra: [{ head: "relative Häufigkeit", cells: rel.map((r) => pCell(r, "dec")) }] }), choiceOpts(rng, opts)],
    `Wie viele Drehungen erwartest du für das Feld mit der Zahl ${iText(xs[0])}?`,
    implausible ? "Die Abweichungen sind viel zu groß für Zufall." : "Die Abweichungen sind normal.",
    [
      wl("Erwartete Anzahl", "Erwartet werden n · p Drehungen je Feld.", aligned(xs.map((_, i) => `${n}\\cdot ${rTex(psR[i], "dec")}&=${rTex(rat(Math.round(n * ps[i] * 1000), 1000), "dec")}\\,(\\text{gezählt: }${counts[i]})`))),
      wl("Urteil", implausible ? `Die größte Abweichung beträgt ${Math.round(Math.max(...dev) * 10) / 10} Drehungen und ist für ${n} Drehungen viel zu groß.` : "Die Abweichungen sind klein und liegen im Rahmen des Zufalls."),
    ],
  );
  s2.hintRetry = `Erwartet sind ${n} · ${rText(psR[0], "dec")} = ${rText(rat(n * cnt[0], 10), "dec")} Drehungen für die Zahl ${iText(xs[0])}. Vergleiche das mit den gezählten ${counts[0]}.`;
  return { steps: [s1, s2], context: implausible ? "unplausibel" : "plausibel" };
}

// --- Stufe 2: drei Listen zu Münzwürfen ----------------------------------------

function haeufigkeitStufe2(rng: Rng): Draft {
  const coins = pick(rng, [3, 4]);
  const d = binomDist(coins, rat(1, 2));
  const ps = d.ps.map(rVal);
  const n = coins === 3 ? pick(rng, [40, 80, 120]) : pick(rng, [48, 80, 96, 160]);
  const exp = ps.map((p) => Math.round(n * p));
  const bad = Math.floor(rng() * 3);
  const lists: number[][] = [0, 1, 2].map((i) => {
    if (i !== bad) return until(() => multinom(rng, n, ps), (c) => zMax(c, n, ps) < 1.8 && c.some((v, j) => v !== exp[j]));
    // unplausibel: Masse aus dem Zentrum zu den Rändern oder umgekehrt verschieben
    return until(() => {
      const alt = ps.map((p, j) => (j === 0 || j === ps.length - 1 ? p * 2.2 : p));
      const s = alt.reduce((a, b) => a + b, 0);
      return multinom(rng, n, alt.map((v) => v / s));
    }, (c) => zMax(c, n, ps) > 3.8 && c.reduce((a, b) => a + b, 0) === n);
  });
  const intro = text(`Eine Münze wird ${coins}-mal geworfen. X ist die Anzahl der Wappen. Das Experiment wurde ${n}-mal durchgeführt (Liste = Anzahl der Durchführungen je Wert).`);
  const miss = (i: number) => [pm(Math.round(n / d.xs.length), "Die Werte von X sind nicht gleich wahrscheinlich.", "Du hast die Durchführungen gleichmäßig auf die Werte verteilt.", "Multipliziere die Wahrscheinlichkeit des Werts mit der Zahl der Durchführungen.")].filter((m) => m.value !== exp[i]);
  const t1 = tabV(d, { pHead: "P(X = k)", extra: [{ head: `erwartete Anzahl bei ${n}`, cells: exp.map((e, i) => [nf(e, { mistakes: miss(i) })]) }] });
  const s1 = step(
    `Wie oft erwartest du jeden Wert von X bei ${n} Durchführungen?`,
    [intro, t1],
    `Das Experiment läuft ${n}-mal. Welche Anzahl erwartest du für X = ${iText(d.xs[0])}?`,
    `Erwartet: ${exp.join(", ")}`,
    [wl("Erwartete Anzahl", "Anzahl der Durchführungen mal Wahrscheinlichkeit.", aligned(d.xs.map((x, i) => `${n}\\cdot ${rTex(d.ps[i], "frac")}&=${exp[i]}\\,(X=${nTex(x)})`)))],
  );
  const t2 = tabV(d, { pHead: "erwartet", pCells: exp.map((e) => [String(e)]), extra: lists.map((l, i) => ({ head: `Liste ${LETTERS[i]}`, cells: l.map((c) => [String(c)]) })) });
  const maxDev = lists.map((l) => Math.max(...l.map((c, j) => Math.abs(c - exp[j]))));
  const s2 = step(
    "Welche der drei Listen ist bei einer fairen Münze unwahrscheinlich?",
    [intro, t2, choiceOpts(rng, [0, 1, 2].map((i) => ({ text: `Liste ${LETTERS[i]}`, ok: i === bad, msg: `In Liste ${LETTERS[i]} weichen die Anzahlen nur wenig von den erwarteten ab, wie es bei Zufall üblich ist.` })), false, true)],
    `Vergleiche die ${lists.length} Listen mit den erwarteten Anzahlen. Welche weicht bei ${n} Durchführungen am stärksten ab?`,
    `Unwahrscheinlich: Liste ${LETTERS[bad]}`,
    [
      wl("Abweichungen", "Je Liste die größte Abweichung von den erwarteten Anzahlen.", aligned(maxDev.map((m, i) => `\\text{Liste ${LETTERS[i]}:}&\\,\\text{größte Abweichung }${m}`))),
      wl("Urteil", `In Liste ${LETTERS[bad]} sind die Abweichungen viel größer, als bei dieser Zahl von Durchführungen zufällig zu erwarten ist.`),
    ],
  );
  s2.hintRetry = `Bei X = ${iText(d.xs[0])} stehen in den Listen A, B und C die Werte ${lists.map((l) => l[0]).join(", ")}, erwartet sind ${exp[0]}. Vergleiche sie dann.`;
  return { steps: [s1, s2], context: `${coins} münzen` };
}

// --- Stufe 3: Messreihen den Verteilungen zuordnen -----------------------------

function haeufigkeitStufe3(rng: Rng): Draft {
  const dists = until(() => [0, 1, 2].map(() => compose(rng, 20, 4, 1)), (ds) => {
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (Math.max(...ds[i].map((c, k) => Math.abs(c - ds[j][k]))) < 2) return false;
    return ds.every((c) => Math.max(...c) <= 10);
  });
  const stys: Sty[] = shuffle(rng, ["dec", "frac", "pct"] as Sty[]);
  const n = 1000;
  const probs = dists.map((c) => c.map((v) => v / 20));
  const order = shuffle(rng, [0, 1, 2]); // Reihe i gehört zu Verteilung order[i]
  const series = order.map((di) => until(() => multinom(rng, n, probs[di]), (c) => zMax(c, n, probs[di]) < 2.8));
  const fourthFrom = pick(rng, [0, 1, 2, -1]);
  let fourth: number[];
  if (fourthFrom >= 0) fourth = until(() => multinom(rng, n, probs[fourthFrom]), (c) => zMax(c, n, probs[fourthFrom]) < 2.8);
  else {
    const other = until(() => compose(rng, 20, 4, 1), (c) => dists.every((dd) => Math.max(...dd.map((v, k) => Math.abs(v - c[k]))) >= 3));
    fourth = until(() => multinom(rng, n, other.map((v) => v / 20)), (c) => dists.every((_, i) => zMax(c, n, probs[i]) > 4));
  }
  const xs = [1, 2, 3, 4];
  const dTab = tabV({ xs, ps: dists[0].map((c) => rat(c, 20)) }, {
    xHead: "Zahl", pHead: "Verteilung A", pCells: dists[0].map((c) => pCell(rat(c, 20), stys[0])),
    extra: [1, 2].map((i) => ({ head: `Verteilung ${LETTERS[i]}`, cells: dists[i].map((c) => pCell(rat(c, 20), stys[i])) })),
  });
  const intro = [text(`Drei Spielsteine mit den Zahlen 1 bis 4 sind unterschiedlich unfair (Verteilungen A, B und C). Mit jedem Spielstein wurde ${n}-mal gewürfelt; die Ergebnisse der Messreihen stehen in der Tabelle darunter.`), dTab];
  const rTab = tabV({ xs, ps: [] as Rat[] }, {
    xHead: "Zahl", pHead: "Reihe 1", pCells: series[0].map((c) => pCell(rat(c, n), "dec")),
    extra: [1, 2].map((i) => ({ head: `Reihe ${i + 1}`, cells: series[i].map((c) => pCell(rat(c, n), "dec")) })),
  });
  const kFar = (i: number, wrongD: number): number => {
    const dTrue = dists[order[i]], dWrong = dists[wrongD];
    return dTrue.reduce((best, c, k) => (Math.abs(c - dWrong[k]) > Math.abs(dTrue[best] - dWrong[best]) ? k : best), 0);
  };
  const mistakes: { left: number; right: number; message: string }[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== order[i]) mistakes.push({ left: i, right: j, message: `Bei der Zahl ${xs[kFar(i, j)]} unterscheiden sich Reihe ${i + 1} und Verteilung ${LETTERS[j]} deutlich. Vergleiche dort.` });
  const s1 = step(
    "Ordne jeder Messreihe die Verteilung zu, aus der sie stammt.",
    [...intro, rTab, { t: "match", left: [1, 2, 3].map((i) => `Reihe ${i}`), right: LETTERS.slice(0, 3).map((l) => `Verteilung ${l}`), answer: order, mistakes }],
    `Bei ${n} Würfen liegt die relative Häufigkeit nahe an der Wahrscheinlichkeit. Vergleiche zuerst die Zahl ${xs[order[0]]} und dann die Zahl ${xs[(order[0] + 1) % 4]}.`,
    `Zuordnung: ${order.map((o, i) => `Reihe ${i + 1} → ${LETTERS[o]}`).join(", ")}`,
    [
      wl("Passende Verteilung", "Wähle zu jeder Reihe die Verteilung, deren Wahrscheinlichkeiten überall nahe an den relativen Häufigkeiten liegen.", aligned(order.map((o, i) => {
        const dev = Math.max(...series[i].map((c, k) => Math.abs(c / n - probs[o][k])));
        return `\\text{Reihe ${i + 1}:}&\\,\\text{Verteilung ${LETTERS[o]}, größte Abweichung }${rTex(rDec(Math.round(dev * 1000) / 1000), "dec")}`;
      }))),
    ],
  );
  const gapAt = (k: number): number => Math.min(Math.abs(dists[0][k] - dists[1][k]), Math.abs(dists[0][k] - dists[2][k]), Math.abs(dists[1][k] - dists[2][k]));
  const kClear = [0, 1, 2, 3].reduce((best, k) => (gapAt(k) > gapAt(best) ? k : best), 0); // Zahl, bei der sich die drei Verteilungen am deutlichsten unterscheiden
  s1.hintRetry = `Bei der Zahl ${iText(xs[kClear])} liegt Reihe 1 bei ${rText(rat(series[0][kClear], n), "dec")}. Welche Verteilung hat dort einen ähnlichen Wert (${dists.map((c) => rText(rat(c[kClear], 20), "dec")).join(", ")})?`;
  const dev4 = (di: number) => Math.max(...fourth.map((c, k) => Math.abs(c / n - probs[di][k])));
  const t4 = tabV({ xs, ps: [] as Rat[] }, {
    xHead: "Zahl", pHead: "Verteilung A", pCells: dists[0].map((c) => pCell(rat(c, 20), stys[0])),
    extra: [
      { head: "Verteilung B", cells: dists[1].map((c) => pCell(rat(c, 20), stys[1])) },
      { head: "Verteilung C", cells: dists[2].map((c) => pCell(rat(c, 20), stys[2])) },
      { head: "Reihe 4", cells: fourth.map((c) => pCell(rat(c, n), "dec")) },
    ],
  });
  const ok4 = fourthFrom;
  const opts: MOpt[] = [
    ...[0, 1, 2].map((i) => ({ text: `Ja, sie passt zu Verteilung ${LETTERS[i]}.`, ok: ok4 === i, msg: ok4 < 0 ? `Bei Verteilung ${LETTERS[i]} weicht die Reihe an mindestens einer Zahl deutlich ab.` : `Bei dieser Verteilung weicht die Reihe an mindestens einer Zahl deutlich ab.` })),
    { text: "Nein, sie passt zu keiner der drei Verteilungen.", ok: ok4 < 0, msg: "Vergleiche noch einmal: Eine der Verteilungen passt überall nahe." },
  ];
  const s2 = step(
    `Eine vierte Messreihe (${n} Würfe) liegt vor. Passt sie zu einer der drei Verteilungen?`,
    [t4, choiceOpts(rng, opts, false, true)],
    `Vergleiche Reihe 4 bei der Zahl ${xs[order[0]]} mit den ${dists.length} Verteilungen. Bei welcher liegt sie am nächsten?`,
    ok4 >= 0 ? `Passt zu Verteilung ${LETTERS[ok4]}.` : "Passt zu keiner.",
    [wl("Größte Abweichung je Verteilung", "Vergleiche Reihe 4 mit jeder Verteilung.", aligned([0, 1, 2].map((i) => `\\text{Verteilung ${LETTERS[i]}:}&\\,${rTex(rDec(Math.round(dev4(i) * 1000) / 1000), "dec")}`))),
      wl("Urteil", ok4 >= 0 ? `Nur bei Verteilung ${LETTERS[ok4]} liegen alle Abweichungen im üblichen Rahmen.` : "Bei jeder Verteilung gibt es eine Zahl mit deutlich zu großer Abweichung.")],
  );
  s2.hintRetry = `Vergleiche zuerst bei Zahl ${iText(xs[order[0]])} die Reihe 4 mit den drei Verteilungen: ${rText(rat(fourth[order[0]], n), "dec")} gegen ${dists.map((c) => rText(rat(c[order[0]], 20), "dec")).join(", ")}.`;
  return { steps: [s1, s2], context: "messreihen" };
}

export const haeufigkeitBlock: BlockDef = blk("zgroesse-haeufigkeit-passt", (level, rng) => (level === 1 ? haeufigkeitStufe1(rng) : level === 2 ? haeufigkeitStufe2(rng) : haeufigkeitStufe3(rng)));

// ===========================================================================
// zgroesse-ereignis-pxk

const startOf = (rng: Rng) => pick(rng, [0, 1, 1, 2]);
const OPS: Op[] = ["=", "<=", ">=", "<", ">"];
const symT = (op: Op) => ({ "=": "=", "<=": "≤", ">=": "≥", "<": "<", ">": ">" } as Record<Op, string>)[op];

function ereignisStufe1(rng: Rng): Draft {
  const n = 4;
  const s = startOf(rng);
  const c = until(() => compose(rng, 10, n, 1), (v) => Math.max(...v) <= 5);
  const d: Dist = { xs: range(s, s + n - 1), ps: c.map((x) => rat(x, 10)) };
  const key = (op: Op, k: number) => evXs(d, op, k).join(",");
  // vier Ereignisse mit verschiedenen Wertemengen
  const evs = until(() => Array.from({ length: 4 }, () => [pick(rng, OPS), pick(rng, d.xs)] as [Op, number]), (list) => {
    const keys = list.map(([o, k]) => key(o, k));
    return new Set(keys).size === 4 && list.every(([o, k]) => evXs(d, o, k).length >= 1 && evXs(d, o, k).length < d.xs.length) && new Set(list.map(([o]) => o)).size >= 3;
  });
  const right = shuffle(rng, evs.map((_, i) => i));
  const left = evs.map(([o, k]) => evWords(o, k));
  const rightTxt = right.map((i) => `$${evTex(evs[i][0], evs[i][1])}$`);
  const answer = evs.map((_, i) => right.indexOf(i));
  const t = tabAuto(d, { sty: "dec" });
  const s1 = step(
    "Ordne jedem Ereignis in Worten die passende Schreibweise zu.",
    [t, { t: "match", left, right: rightTxt, answer }],
    `Prüfe zuerst das Ereignis „${evWords(evs[0][0], evs[0][1])}“. Gehört der Wert ${iText(evs[0][1])} selbst dazu?`,
    "Zuordnung der Wörter zu den Zeichen ≤, ≥, <, > und =.",
    [wl("Wörter und Zeichen", "Jedes Wort steht für ein Zeichen.", aligned(evs.map(([o, k]) => `\\text{${evWords(o, k)}}&\\,\\to\\,${evTex(o, k)}`)))],
  );
  const [op, k] = until((): [Op, number] => [pick(rng, ["<=", ">=", "<", ">"] as Op[]), pick(rng, d.xs)], ([o, kk]) => {
    const l = evXs(d, o, kk).length;
    return l >= 2 && l < d.xs.length;
  });
  const val = pEv(d, op, k);
  const evx = evXs(d, op, k);
  const strictOther: Op = op === "<=" ? "<" : op === ">=" ? ">" : op === "<" ? "<=" : ">=";
  const pk = d.ps[d.xs.indexOf(k)];
  const s2 = step(
    `Bestimme ${"P(X " + symT(op) + " " + iText(k) + ")"} aus der Tabelle.`,
    [t, text(`P(X ${symT(op)} ${iText(k)}) = `, nf(rVal(val), { mistakes: [
      pm(rVal(pk), `Du hast nur P(X = ${iText(k)}) genommen.`, "Zum Ereignis gehören mehrere Werte von X.", "Schreibe alle Werte von X auf, die zum Ereignis gehören."),
      pm(rVal(pEv(d, strictOther, k)), "Prüfe, ob der Wert k selbst zum Ereignis gehört.", "Bei „≤“ und „≥“ gehört k dazu, bei „<“ und „>“ nicht.", "Lies das Zeichen noch einmal genau."),
      pm(rVal(rSub(rat(1), val)), "Das ist die Wahrscheinlichkeit des Gegenteils.", "Du hast die Werte addiert, die nicht zum Ereignis gehören.", "Welche Werte gehören zum Ereignis?"),
    ].filter((m) => Math.abs(m.value - rVal(val)) > 1e-9) }))],
    `Für P(X ${symT(op)} ${iText(k)}) kommen mehrere Werte von X infrage. Welche Werte gehören dazu?`,
    `Summe: ${rText(val, "dec")}`,
    [wl("Werte bestimmen", `Zum Ereignis gehören die Werte ${evx.map(iText).join(", ")}.`),
      wl("Addieren", "Die Wahrscheinlichkeiten dieser Werte werden addiert.", `${evTex(op, k)}=${joinSum(evx.map((x) => rTex(d.ps[d.xs.indexOf(x)], "dec")))}=${rTex(val, "dec")}`)],
  );
  s2.hintRetry = `Zum Ereignis gehören die Werte ${evx.map(iText).join(", ")}. Addiere dann ihre Wahrscheinlichkeiten aus der Tabelle.`;
  return { steps: [s1, s2], context: "ereignisse" };
}

const sumTexOf = (xs: number[]) => xs.map((x) => `P(X=${nTex(x)})`).join("+");
const compTexOf = (all: number[], inside: number[]) => `1-${all.filter((x) => !inside.includes(x)).map((x) => `P(X=${nTex(x)})`).join("-")}`;

function coinDist(rng: Rng): { d: Dist; n: number } {
  const n = pick(rng, [4, 5]);
  return { d: binomDist(n, rat(1, 2)), n };
}

function ereignisStufe2(rng: Rng): Draft {
  const { d } = coinDist(rng);
  const all = d.xs;
  const [op, k] = until((): [Op, number] => [pick(rng, ["<=", ">=", "<", ">"] as Op[]), pick(rng, all)], ([o, kk]) => {
    const l = evXs(d, o, kk).length;
    return l >= 2 && all.length - l >= 1 && Math.abs(l - (1 + all.length - l)) >= 2;
  });
  const inside = evXs(d, op, k);
  const outside = all.filter((x) => !inside.includes(x));
  const directShort = inside.length <= outside.length;
  const rightTex = directShort ? sumTexOf(inside) : compTexOf(all, inside);
  const longOk = directShort ? compTexOf(all, inside) : sumTexOf(inside);
  // falsche Rechnungen: eine Menge, die nicht zum Ereignis gehört (ein Wert fehlt, vertauscht oder zu viel)
  const cands: number[][] = [];
  const sortN = (l: number[]) => [...l].sort((x, y) => x - y);
  if (inside.length >= 2) { const m = pick(rng, inside); cands.push(inside.filter((x) => x !== m)); }
  { const m = pick(rng, inside), e = pick(rng, outside); cands.push(sortN([...inside.filter((x) => x !== m), e])); }
  if (inside.length + 1 < all.length) cands.push(sortN([...inside, pick(rng, outside)]));
  const wrongSets = shuffle(rng, cands.filter((w, i) => w.length >= 1 && w.length < all.length && JSON.stringify(w) !== JSON.stringify(inside) && cands.findIndex((x) => JSON.stringify(x) === JSON.stringify(w)) === i));
  const wrongA = directShort ? sumTexOf(wrongSets[0]) : compTexOf(all, wrongSets[0]);
  const wrongB = directShort ? sumTexOf(wrongSets[1] ?? wrongSets[0]) : compTexOf(all, wrongSets[1] ?? wrongSets[0]);
  const opts: MOpt[] = [
    { text: `$${rightTex}$`, ok: true },
    { text: `$${longOk}$`, ok: false, msg: "Diese Rechnung stimmt, ist aber nicht die kürzeste." },
    { text: `$${wrongA}$`, ok: false, msg: "Mit dieser Rechnung fehlt ein Wert oder einer ist zu viel: Sie berechnet ein anderes Ereignis." },
    { text: `$${wrongB}$`, ok: false, msg: "Mit dieser Rechnung fehlt ein Wert oder einer ist zu viel: Sie berechnet ein anderes Ereignis." },
  ].filter((o, i, a) => a.findIndex((x) => x.text === o.text) === i);
  const val = pEv(d, op, k);
  const tab = tabV(d, { sty: "frac" });
  const s1 = step(
    `Welche Rechnung ist für ${"P(X " + symT(op) + " " + iText(k) + ")"} am kürzesten?`,
    [tab, choiceOpts(rng, opts)],
    `Zähle die Werte, die zu X ${symT(op)} ${iText(k)} gehören. Sind es mehr oder weniger als die übrigen Werte?`,
    directShort ? "Direkt addieren ist am kürzesten." : "Das Gegenereignis ist am kürzesten.",
    [wl("Zwei Wege", directShort ? "Es gehören wenige Werte zum Ereignis: Die direkte Summe ist am kürzesten." : "Fast alle Werte gehören zum Ereignis: Mit dem Gegenereignis rechnest du am kürzesten.", `${evTex(op, k)}=${rightTex}`)],
  );
  s1.hintRetry = `Zum Ereignis gehören ${inside.length} der ${all.length} Werte, zu den übrigen gehören ${outside.length}. Vergleiche die beiden Zahlen.`;
  const ans = val;
  const wrongs: WrongFrac[] = [
    [pEv(d, op === "<=" ? "<" : op === ">=" ? ">" : op === "<" ? "<=" : ">=", k), "Prüfe, ob der Wert k selbst zum Ereignis gehört."],
    [rSub(rat(1), ans), "Das ist die Wahrscheinlichkeit des Gegenteils."],
  ];
  const s2 = step(
    `Berechne ${"P(X " + symT(op) + " " + iText(k) + ")"} als Bruch.`,
    [tab, text(`P(X ${symT(op)} ${iText(k)}) = `, bf(ans, wrongs))],
    `Bei X ${symT(op)} ${iText(k)} gibt es zwei Rechenwege. Welchen wählst du bei ${inside.length} passenden Werten?`,
    `Ergebnis: ${rText(ans, "frac")}`,
    [wl("Rechnen", "Mit dem kürzeren Weg: Brüche mit gleichem Nenner addieren.", `${evTex(op, k)}=${directShort ? joinSum(inside.map((x) => rTex(pEv(d, "=", x), "frac"))) : `1-${joinSum(outside.map((x) => rTex(pEv(d, "=", x), "frac"))).replace(/\+/g, "-")}`}=${rTex(ans, "frac")}`)],
  );
  s2.hintRetry = directShort
    ? `Beginne mit P(X = ${iText(inside[0])}) = ${rText(pEv(d, "=", inside[0]), "frac")}. Addiere dann die übrigen passenden Brüche.`
    : outside.length === 1
      ? `Beginne mit dem einen Bruch P(X = ${iText(outside[0])}) = ${rText(pEv(d, "=", outside[0]), "frac")}. Ziehe ihn dann von 1 ab.`
      : `Addiere zuerst die ${outside.length} Brüche der übrigen Werte, beginnend mit P(X = ${iText(outside[0])}) = ${rText(pEv(d, "=", outside[0]), "frac")}. Ziehe ihre Summe dann von 1 ab.`;
  return { steps: [s1, s2], context: "ereignisse münzen" };
}

// --- Stufe 3: zwei Grenzen, Aussagen ------------------------------------------

const STATEMENTS = (k: number): { tex: string; ok: boolean; why: string }[] => [
  { tex: `P(X\\ge ${k})\\ge P(X\\ge ${k + 1})`, ok: true, why: "Wer „mindestens k“ erfüllt, hat mehr Möglichkeiten als bei „mindestens k + 1“." },
  { tex: `P(X\\le ${k})=1-P(X\\ge ${k + 1})`, ok: true, why: "„Höchstens k“ und „mindestens k + 1“ sind Gegenereignisse." },
  { tex: `P(X<${k})=P(X\\le ${k - 1})`, ok: true, why: "Bei ganzzahligem X ist „kleiner als k“ dasselbe wie „höchstens k − 1“." },
  { tex: `P(X>${k})=1-P(X\\le ${k})`, ok: true, why: "„Mehr als k“ ist das Gegenteil von „höchstens k“." },
  { tex: `P(X\\le ${k + 1})\\ge P(X\\le ${k})`, ok: true, why: "„Höchstens k + 1“ umfasst „höchstens k“ und noch mehr." },
  { tex: `P(X=${k})\\le P(X\\ge ${k})`, ok: true, why: "„Genau k“ gehört zu „mindestens k“." },
  { tex: `P(X\\ge ${k})<P(X\\ge ${k + 1})`, ok: false, why: "„Mindestens k“ ist nie unwahrscheinlicher als „mindestens k + 1“." },
  { tex: `P(X>${k})=1-P(X\\le ${k + 1})`, ok: false, why: "Das Gegenteil von „mehr als k“ ist „höchstens k“, nicht „höchstens k + 1“." },
  { tex: `P(X\\le ${k})=1-P(X\\ge ${k})`, ok: false, why: "„Höchstens k“ und „mindestens k“ überlappen sich bei k, sie sind keine Gegenereignisse." },
  { tex: `P(X<${k})=P(X\\le ${k})`, ok: false, why: `Bei „höchstens k“ gehört ${k} dazu, bei „kleiner als k“ nicht.` },
  { tex: `P(X\\ge ${k + 1})=1-P(X\\le ${k + 1})`, ok: false, why: "Das Gegenteil von „mindestens k + 1“ ist „höchstens k“." },
  { tex: `P(X>${k - 1})=P(X>${k})`, ok: false, why: `Bei „mehr als ${k - 1}“ gehört ${k} dazu, bei „mehr als ${k}“ nicht.` },
];

function ereignisStufe3(rng: Rng): Draft {
  const coins = rng() < 0.55;
  let d: Dist, sty: Sty;
  if (coins) { d = coinDist(rng).d; sty = "frac"; } else {
    const n = pick(rng, [5, 6]);
    d = { xs: range(0, n - 1), ps: compose(rng, 20, n, 1).map((v) => rat(v, 20)) };
    sty = "dec";
  }
  const xs = d.xs;
  const [a, b] = until((): [number, number] => [pick(rng, xs), pick(rng, xs)], ([lo, hi]) => hi - lo >= 1 && hi - lo <= xs.length - 2);
  const inside = xs.filter((x) => x >= a && x <= b);
  const valAB = rSum(inside.map((x) => d.ps[xs.indexOf(x)]));
  const tab = tabAuto(d, { sty });
  const field = sty === "frac"
    ? bf(valAB, [[pEv(d, "=", a), "Du hast nur einen Wert genommen. Alle Werte von a bis b gehören dazu."], [rSub(rat(1), valAB), "Das ist die Wahrscheinlichkeit des Gegenteils."]])
    : nf(rVal(valAB), { mistakes: [pm(rVal(pEv(d, "=", a)), "Du hast nur einen Wert genommen.", "Alle Werte von a bis b gehören dazu.", "Schreibe die Werte auf, die zum Ereignis gehören."), pm(rVal(rSub(rat(1), valAB)), "Das ist die Wahrscheinlichkeit des Gegenteils.", "Du hast die Werte addiert, die nicht dazugehören.", "Welche Werte gehören zum Ereignis?")].filter((m) => Math.abs(m.value - rVal(valAB)) > 1e-9) });
  const s1 = step(
    `Bestimme die Wahrscheinlichkeit, dass X mindestens ${iText(a)}, aber höchstens ${iText(b)} ist.`,
    [tab, text(`P(${iText(a)} ≤ X ≤ ${iText(b)}) = `, field)],
    `X soll mindestens ${iText(a)} und höchstens ${iText(b)} sein. Welche der ${d.xs.length} Zahlen liegen dazwischen?`,
    `Ergebnis: ${rText(valAB, sty)}`,
    [wl("Werte", `Zum Ereignis gehören die Werte ${inside.map(iText).join(", ")}.`),
      wl("Addieren", "Die Wahrscheinlichkeiten dieser Werte werden addiert.", `P(${nTex(a)}\\le X\\le ${nTex(b)})=${joinSum(inside.map((x) => rTex(d.ps[xs.indexOf(x)], sty)))}=${rTex(valAB, sty)}`)],
  );
  s1.hintRetry = `Zum Ereignis gehören die Werte ${inside.map(iText).join(", ")}. Addiere dann ihre Wahrscheinlichkeiten.`;
  const k = pick(rng, xs.slice(1, -1));
  const stm = STATEMENTS(k);
  const multi = mcqMulti(
    rng,
    stm.filter((x) => x.ok).map((x) => ({ text: `$${x.tex}$`, message: x.why })),
    stm.filter((x) => !x.ok).map((x) => ({ text: `$${x.tex}$`, message: x.why })),
    4, 1, 3,
  )!;
  const s2 = step(
    `Wähle alle Aussagen, die für jede Wahrscheinlichkeitsverteilung mit den Werten ${xs[0]} bis ${xs[xs.length - 1]} (alle Wahrscheinlichkeiten größer als 0) richtig sind.`,
    [multi],
    `Die Werte reichen von ${xs[0]} bis ${xs[xs.length - 1]}. Prüfe am Zahlenstrahl, ob ${k} zur Aussage gehört.`,
    "Prüfe jede Aussage mit dem Zahlenstrahl.",
    stm.filter((x) => multi.options.includes(`$${x.tex}$`)).map((x) => wl(x.ok ? "stimmt" : "stimmt nicht", x.why, x.tex)),
  );
  const cntK = xs.filter((x) => x >= k).length;
  const cntK1 = xs.filter((x) => x >= k + 1).length;
  s2.hintRetry = `Bei „mindestens ${iText(k)}“ gehören ${cntK} Werte dazu, bei „mindestens ${iText(k + 1)}“ nur ${cntK1}. Vergleiche die beiden Zahlen.`;
  return { steps: [s1, s2], context: coins ? "münzen" : "zehntel" };
}

export const ereignisBlock: BlockDef = blk("zgroesse-ereignis-pxk", (level, rng) => (level === 1 ? ereignisStufe1(rng) : level === 2 ? ereignisStufe2(rng) : ereignisStufe3(rng)));
