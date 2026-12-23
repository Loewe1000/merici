// Qualifikationsphase · Kapitel 8 (Zufallsexperimente und Zufallsgrößen) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen
// (accept, sum, family an Zahlenlücken). Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, NumberGap, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, blk, text, tn, fmt, pick, randInt, retry, N } from "./util-k12-k6";
import { S, wl, mr, poolChoice } from "./util-knobel-k12b";
import { safeRound } from "./util-k12-k9";

const fm = (v: number, d = 2): string => String(Math.round(v * 10 ** d) / 10 ** d).replace(".", ",").replace("-", "−");
const eur = (v: number): string => (Number.isInteger(v) ? `${v}` : fm(v, 2).padEnd(0)) + " €";
const tab = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows });

// ===========================================================================
// knobel-fair-wuerfel: das faire Pausenspiel

const PAIRS_FAIR = [
  { a: "Augensumme 7", b: "Pasch (beide Würfel zeigen dieselbe Zahl)", cnt: 6, wa: 7, wb: 1, pa: "(1|6), (2|5), (3|4), (4|3), (5|2), (6|1)", pb: "(1|1) bis (6|6)" },
  { a: "Augensumme 5", b: "Augensumme 9", cnt: 4, wa: 5, wb: 9, pa: "(1|4), (2|3), (3|2), (4|1)", pb: "(3|6), (4|5), (5|4), (6|3)" },
  { a: "Augensumme 4", b: "Augensumme 10", cnt: 3, wa: 4, wb: 10, pa: "(1|3), (2|2), (3|1)", pb: "(4|6), (5|5), (6|4)" },
  { a: "Augensumme 3", b: "Augensumme 11", cnt: 2, wa: 3, wb: 11, pa: "(1|2), (2|1)", pb: "(5|6), (6|5)" },
] as const;

function fairL1(rng: Rng): Draft {
  const e = pick(rng, [1, 2, 3, 4, 5, 6]);
  const raw = pick(rng, PAIRS_FAIR);
  const sw = rng() < 0.5;
  const P = sw ? { a: raw.b, b: raw.a, cnt: raw.cnt, wa: raw.wb, wb: raw.wa, pa: raw.pb, pb: raw.pa } : raw;
  const total = (36 * e) / P.cnt;
  const first = randInt(rng, 1, total - 1);
  const frac = `\\frac{${P.cnt}}{36}`;
  const sumCfg = { group: "auszahlung", total, message: "Zusammen passt das noch nicht: Das Spiel wäre nicht fair. Die mittlere Auszahlung pro Spiel muss gleich dem Einsatz sein." };
  const g = (v: number): NumberGap => N(v, [], { width: 2, signed: false, accept: "x > 0", sum: sumCfg, acceptMessage: "Die Auszahlung soll größer als 0 € sein." });
  const count = (v: number, wrong: number, why: string): NumberGap => N(v, [mr(wrong, why, 0)], { width: 2, signed: false });
  const sumWhy = "Das ist die Augensumme. Gefragt ist, wie viele Paare (erster Würfel | zweiter Würfel) zu diesem Ereignis gehören.";
  const paschWhy = "Es gibt mehr als ein Ergebnis, bei dem beide Würfel dieselbe Zahl zeigen. Zähle alle.";
  const s1 = S("Zwei Würfel werden geworfen. Wie viele der 36 gleich wahrscheinlichen Ergebnisse gehören zu den beiden Ereignissen?",
    [tab([["Ereignis"], ["günstige Ergebnisse von 36"]], [[[P.a], [count(P.cnt, P.wa, P.wa === 1 ? paschWhy : sumWhy)]], [[P.b], [count(P.cnt, P.wb, P.wb === 1 ? paschWhy : sumWhy)]]])],
    "Schreibe die Ergebnisse als Paare (erster Würfel | zweiter Würfel). Wie viele Paare gehören zu jedem Ereignis?",
    "Beginne bei jedem Ereignis mit dem ersten passenden Paar und gehe dann systematisch weiter. Vergleiche am Ende die beiden Anzahlen.", [
      W(P.a, `Diese Paare gehören dazu: ${P.pa}.`, `\\frac{${P.cnt}}{36}`),
      W(P.b, `Diese Paare gehören dazu: ${P.pb}.`, `\\frac{${P.cnt}}{36}`),
    ]);
  const s2 = S(`Du zahlst ${eur(e)} Einsatz und wirfst zwei Würfel. Das Spiel soll fair sein. Lege die beiden Auszahlungen so fest, dass beide größer als 0 € sind.`,
    [text(`Bei einem Wurf mit dem Ereignis „${P.a}“ zahlt das Spiel `, g(first), " € aus."), text(`Bei einem Wurf mit dem Ereignis „${P.b}“ zahlt das Spiel `, g(total - first), " € aus."), text("In allen anderen Fällen zahlt es nichts aus.")],
    "Ein Spiel ist fair, wenn die mittlere Auszahlung pro Spiel gleich dem Einsatz ist. Wie berechnest du die mittlere Auszahlung? Wie wahrscheinlich sind die beiden Ereignisse?",
    "Beide Ereignisse haben dieselbe Wahrscheinlichkeit. Schreibe die mittlere Auszahlung als Summe auf und setze sie gleich dem Einsatz. Was folgt für die Summe der beiden Auszahlungen?", [
      W("Fairness", "Das Spiel ist fair, wenn der Erwartungswert der Auszahlung gleich dem Einsatz ist.", `E=${frac}\\cdot a+${frac}\\cdot b=${e}`),
      W("Summe", `Beide Ereignisse haben die Wahrscheinlichkeit ${P.cnt}/36. Multipliziere die Gleichung mit 36 und teile durch ${P.cnt}.`, `a+b=${total}`),
      wl("Viele Lösungen", `Jedes Paar positiver Zahlen mit Summe ${total} geht, zum Beispiel ${first} und ${total - first}.`),
    ]);
  const s3 = S("Das Spiel ist fair. Was heißt das?", [poolChoice(rng, ["Auf lange Sicht ist der Gewinn pro Spiel im Mittel null."], [
    { text: "Jeder zweite Spieler gewinnt auf lange Sicht seinen Einsatz zurück.", message: "Fair sagt nichts darüber, wie oft jemand gewinnt. Auch ein faires Spiel kann einzelne Spiele verlieren." },
    { text: "Nach genau 36 Spielen hat man den eingesetzten Betrag zurück.", message: "Der Erwartungswert gilt im Mittel auf lange Sicht, nicht nach einer bestimmten Zahl von Spielen." },
    { text: "Man gewinnt in jedem Spiel genau den Einsatz zurück.", message: "Im einzelnen Spiel gewinnt oder verliert man fast immer etwas. Fair bezieht sich auf den Mittelwert." },
    { text: "Der Veranstalter und alle Spieler gewinnen gleich oft.", message: "Fair sagt nichts über die Zahl der Gewinner. Es geht um die mittlere Auszahlung im Vergleich zum Einsatz." },
    { text: "Spielt man dreimal, hat man sicher einmal gewonnen.", message: "Auch ein faires Spiel kann mehrere Spiele hintereinander verlieren. Fair gilt im Mittel auf lange Sicht." },
  ])], "Was sagt der Erwartungswert der Auszahlung minus Einsatz?", "Spielst du sehr oft, wohin geht der Durchschnitt des Gewinns?", [
    wl("Fairness", "Mittlere Auszahlung minus Einsatz ist null. Einzelne Spiele können trotzdem Gewinn oder Verlust bringen."),
  ]);
  return { steps: [s1, s2, s3] };
}

const euro2 = (v: number): string => v.toFixed(2).replace(".", ",");
const FAIR_G = [{ name: "Augensumme 7", c: 6 }, { name: "Augensumme 5 oder 9", c: 8 }, { name: "Augensumme 2, 3 oder 12", c: 4 }] as const;

function fairL2(rng: Rng): Draft {
  const { e, u, pay, x } = retry(() => {
    const e = pick(rng, [2, 3, 4, 5, 6]);
    const u = randInt(rng, 0, 2);
    const pay = FAIR_G.map(() => randInt(rng, 1, 6));
    const rest = FAIR_G.reduce((sum, g, i) => (i === u ? sum : sum + g.c * pay[i]), 0);
    const num = 36 * e - rest;
    return num > 0 && num % FAIR_G[u].c === 0 && num / FAIR_G[u].c <= 40 ? { e, u, pay, x: num / FAIR_G[u].c } : null;
  });
  const U = FAIR_G[u];
  const gap = N(x, [mr(e, "Das ist der Einsatz, nicht die Auszahlung. Die Auszahlung muss den Anteil der anderen Ereignisse mit ausgleichen.", 0)].filter((m) => m.value !== x), { width: 3, signed: false });
  const rows = FAIR_G.map((g, i) => [[g.name], [String(g.c)], i === u ? [gap, " €"] : [`${pay[i]} €`]]);
  rows.push([["alle anderen Summen"], [String(36 - FAIR_G.reduce((sum, g) => sum + g.c, 0))], ["0 €"]]);
  const terms = FAIR_G.map((g, i) => (i === u ? `\\frac{${g.c}}{36}\\cdot x` : `\\frac{${g.c}}{36}\\cdot ${pay[i]}`)).join("+");
  const s1 = S(`Du zahlst ${eur(e)} Einsatz und wirfst zwei Würfel. Wie hoch muss die Auszahlung für „${U.name}“ sein, damit das Spiel fair ist?`,
    [tab([["Ereignis"], ["günstige Ergebnisse von 36"], ["Auszahlung"]], rows as Inline[][][])],
    "Das Spiel ist fair, wenn die mittlere Auszahlung gleich dem Einsatz ist. Wie berechnest du die mittlere Auszahlung aus der Tabelle?",
    "Multipliziere jede Auszahlung mit ihrer Wahrscheinlichkeit (günstige Ergebnisse durch 36), addiere und setze die Summe gleich dem Einsatz. Löse nach der Unbekannten auf.", [
      W("Erwartungswert", "Jede Auszahlung wird mit ihrer Wahrscheinlichkeit gewichtet. Die Summe soll den Einsatz ergeben.", `${terms}=${e}`),
      W("Mit 36 multiplizieren", "So verschwinden die Brüche.", `${FAIR_G.map((g, i) => (i === u ? `${g.c}x` : String(g.c * pay[i]))).join("+")}=${36 * e}`),
      W("Auflösen", `Ziehe die bekannten Teile ab und teile durch ${U.c}.`, `x=${x}`),
    ]);
  const delta = 36 / U.c;
  const s2 = S(`Der Einsatz steigt um 1 €. Um wie viel Euro muss die Auszahlung für „${U.name}“ steigen, damit das Spiel fair bleibt? Die anderen Auszahlungen bleiben gleich.`,
    [text("Anstieg ", N(delta, [mr(1, `Das Ereignis tritt nur bei ${U.c} von 36 Würfen auf. Seine Auszahlung zählt nur mit diesem Anteil in den Erwartungswert.`, 0), mr(36, "Das Ereignis tritt nicht nur bei einem von 36 Würfen auf. Prüfe, mit welchem Anteil es zählt.", 0)], { width: 4, signed: false, decimal: true }), " €")],
    "Mit welchem Anteil geht die Auszahlung für dieses Ereignis in den Erwartungswert ein?", "Der Erwartungswert soll um 1 € wachsen. Wie viel muss die Auszahlung wachsen, wenn sie nur mit ihrem Anteil zählt?", [
      wl("Gewicht", `Die Auszahlung zählt mit dem Gewicht ${U.c}/36. Wächst der Erwartungswert um 1, muss sie um 36 geteilt durch ${U.c} wachsen.`),
    ]);
  return { steps: [s1, s2] };
}

function fairL3(rng: Rng): Draft {
  const { e, m, g7, total } = retry(() => {
    const e = pick(rng, [3, 4, 5]), m = pick(rng, [0.5, 1, 1.5]), g7 = randInt(rng, 1, 6);
    const num = 36 * (e - m) - 6 * g7;
    return num > 0 && num % 5 === 0 && num / 5 >= 4 && num / 5 <= 30 ? { e, m, g7, total: num / 5 } : null;
  });
  const first = randInt(rng, 1, total - 1);
  const sumCfg = { group: "veranstalter", total, message: "Zusammen passt das noch nicht: Der Veranstalter verdient im Mittel nicht den gewünschten Betrag. Prüfe den Erwartungswert der Auszahlung." };
  const g = (v: number): NumberGap => N(v, [], { width: 2, signed: false, accept: "x > 0", sum: sumCfg, acceptMessage: "Die Auszahlung soll größer als 0 € sein." });
  const table = tab([["Ereignis"], ["günstige Ergebnisse von 36"], ["Auszahlung"]], [
    [["Augensumme 7"], ["6"], [`${g7} €`]], [["Augensumme 6"], ["5"], [g(first), " €"]], [["Augensumme 8"], ["5"], [g(total - first), " €"]], [["alle anderen Summen"], ["20"], ["0 €"]],
  ] as Inline[][][]);
  const s1 = S(`Du zahlst ${eur(e)} Einsatz und wirfst zwei Würfel. Der Veranstalter will im Mittel ${euro2(m)} € pro Spiel verdienen. Lege die Auszahlungen für „Augensumme 6“ und „Augensumme 8“ so fest, dass beide größer als 0 € sind.`, [table],
    "Der Gewinn des Veranstalters ist Einsatz minus mittlere Auszahlung. Wie groß muss die mittlere Auszahlung also sein?",
    "Schreibe die mittlere Auszahlung als Summe auf. Beide unbekannten Ereignisse haben dieselbe Wahrscheinlichkeit. Was folgt für die Summe ihrer Auszahlungen?", [
      W("Mittlere Auszahlung", "Einsatz minus gewünschter Gewinn ergibt die mittlere Auszahlung.", `E=${tn(e)}-${tn(m)}=${tn(e - m)}`),
      W("Gleichung", "Die beiden unbekannten Ereignisse haben je die Wahrscheinlichkeit 5/36.", `\\frac{6}{36}\\cdot ${g7}+\\frac{5}{36}\\cdot (a+b)=${tn(e - m)}`),
      wl("Summe", `Aufgelöst ergibt sich a + b = ${total}. Jedes Paar positiver Zahlen mit dieser Summe geht, zum Beispiel ${first} und ${total - first}.`),
    ]);
  const s2 = S(`Bei 1 000 Spielen ist der mittlere Gewinn des Veranstalters etwa wie hoch?`, [text("Gewinn ", N(1000 * m, [mr(m, "Das ist der Gewinn pro Spiel. Gefragt ist der Gewinn bei 1 000 Spielen.", 0)], { width: 5, signed: false, decimal: true }), " €")],
    "Wie viel verdient der Veranstalter im Mittel bei einem einzigen Spiel?", "Multipliziere den mittleren Gewinn pro Spiel mit der Zahl der Spiele.", [
      wl("Hochrechnen", `Pro Spiel ${euro2(m)} €, bei 1 000 Spielen ${euro2(1000 * m)} €.`),
    ]);
  return { steps: [s1, s2] };
}

// ===========================================================================
// knobel-erwartung-gleich: gleicher Erwartungswert, verschiedene Streuung


function sumGap(v: number, group: string, total: number, accept: string, msg: string): NumberGap {
  return N(v, [], { width: 3, accept, acceptMessage: msg, distinct: group, sum: { group, total, family: "verteilung", message: "Die Werte haben nicht den Erwartungswert, den die Aufgabe verlangt. Der Erwartungswert ist die Summe der Werte mal ihre Wahrscheinlichkeiten." } });
}

function gleichL(level: 1 | 2) {
  return (rng: Rng): Draft => {
    const n = level === 1 ? 2 : 4;
    const mu = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const dA = 2, dB = 4;
    const accA = `x >= ${mu - dA} and x <= ${mu + dA}`, accB = `x <= ${mu - dB} or x >= ${mu + dB}`;
    const msgA = "Dieser Wert liegt zu weit vom Erwartungswert entfernt. Für eine kleine Streuung müssen alle Werte nahe am Erwartungswert liegen.";
    const msgB = "Dieser Wert liegt zu nah am Erwartungswert. Für eine große Streuung müssen alle Werte weit vom Erwartungswert entfernt liegen.";
    const exA = level === 1 ? [mu - 1, mu + 1] : [mu - 2, mu - 1, mu + 1, mu + 2];
    const exB = level === 1 ? [mu - 4, mu + 4] : [mu - 6, mu - 4, mu + 4, mu + 6];
    const probRow: Inline[][] = [["Wahrscheinlichkeit"], ...exA.map(() => [level === 1 ? "0,5" : "0,25"])];
    const rowsFor = (ex: number[], grp: string, acc: string, msg: string): Inline[][][] => [
      [["Wert"], ...ex.map((v) => [sumGap(v, grp, n * mu, acc, msg)] as Inline[])],
      [probRow[0], ...probRow.slice(1)],
    ];
    const head = (name: string): Inline[][] => [[name], ...exA.map((_, i) => [`x${"₁₂₃₄"[i]}`] as Inline[])];
    const ctx = pick(rng, ["Die Zufallsgröße X", "Die Zufallsgröße X (Gewinn in Euro bei einem Spiel)", "Die Zufallsgröße X (Punktzahl bei einem Spiel)"]);
    const s1 = S(`${ctx} hat den Erwartungswert ${mu}. Ihre ${n} verschiedenen Werte sind gleich wahrscheinlich. Gib Werte an, sodass die Streuung klein ist. Alle Werte sollen höchstens ${dA} vom Erwartungswert entfernt sein.`,
      [tab(head("X"), rowsFor(exA, "A", accA, msgA))],
      "Der Erwartungswert ist bei gleich wahrscheinlichen Werten der Mittelwert. Welche Summe müssen die Werte haben?",
      `Die Summe der ${n} Werte ist ${n} mal der Erwartungswert. Verteile sie so, dass alle Werte im erlaubten Bereich um den Erwartungswert liegen.`, [
        W("Summe", `Bei ${n} gleich wahrscheinlichen Werten ist der Erwartungswert die Summe geteilt durch ${n}.`, `\\frac{x_1+\\dots +x_{${n}}}{${n}}=${mu}\\ \\Rightarrow\\ x_1+\\dots +x_{${n}}=${n * mu}`),
        wl("Beispiel", `Ein Beispiel: ${exA.join(", ")}. Alle Werte liegen im Bereich von ${mu - dA} bis ${mu + dA}.`),
      ]);
    const s2 = S(`Gib nun Werte für eine Zufallsgröße Y an, die ebenfalls den Erwartungswert ${mu} hat. Alle Werte sollen verschieden sein und jeder soll mindestens ${dB} vom Erwartungswert entfernt liegen.`,
      [tab(head("Y"), rowsFor(exB, "B", accB, msgB))],
      "Die Summe der Werte muss dieselbe sein wie bei X. Wie verteilst du sie, wenn kein Wert nahe am Erwartungswert liegen darf?",
      "Wähle einige Werte weit unter und einige weit über dem Erwartungswert. Sie müssen sich so ausgleichen, dass die Summe stimmt.", [
        wl("Ausgleichen", "Werte unter dem Erwartungswert und Werte darüber gleichen sich aus. Die Summe bleibt gleich."),
        wl("Beispiel", `Ein Beispiel: ${exB.join(", ")}.`),
      ]);
    const s3 = S("X und Y haben denselben Erwartungswert. Was folgt daraus?", [poolChoice(rng, ["Die Standardabweichung kann sich trotzdem stark unterscheiden.", "Die Streuung der beiden Zufallsgrößen kann trotzdem sehr verschieden sein."], [
      { text: "Die beiden Zufallsgrößen haben dieselbe Verteilung.", message: "Vergleiche die Werte deiner beiden Tabellen. Gleiche Mitte, aber ganz andere Werte." },
      { text: "Die beiden Zufallsgrößen haben dieselbe Standardabweichung.", message: "Vergleiche die Abstände der Werte vom Erwartungswert in deinen beiden Verteilungen." },
      { text: "Die Werte von Y liegen alle auf derselben Seite vom Erwartungswert.", message: "Dann könnte der Erwartungswert nicht in der Mitte der Werte liegen. Prüfe deine Werte von Y." },
      { text: "Y hat mehr Werte als X, sonst wären die Erwartungswerte verschieden.", message: "Die Zahl der Werte spielt für den Erwartungswert keine entscheidende Rolle. Ausgleichen kommt auf die Lage an." },
      { text: "Wer den Erwartungswert kennt, kennt auch die Standardabweichung.", message: "Der Erwartungswert beschreibt die Mitte, die Standardabweichung die Streuung. Das sind zwei Kennzahlen." },
    ])], "Vergleiche die Abstände vom Erwartungswert in deinen beiden Verteilungen.", "Was misst die Standardabweichung, und was misst der Erwartungswert?", [
      wl("Mitte und Streuung", "Der Erwartungswert beschreibt die Mitte, die Standardabweichung die Streuung. Zwei Verteilungen mit gleicher Mitte können unterschiedlich weit streuen."),
    ]);
    return { steps: [s1, s2, s3] };
  };
}

function gleichL3(rng: Rng): Draft {
  const mu = pick(rng, [5, 6, 7, 8, 10, 12, 15, 18, 20, 24]);
  const d = pick(rng, [4, 8, 12]);
  const sigma = d / 2;
  const t = sigma + 2;
  const table = tab([["Wert"], [`${mu - d}`], [`${mu}`], [`${mu + d}`]], [[["Wahrscheinlichkeit"], ["0,125"], ["0,75"], ["0,125"]]]);
  const s1 = S("Die Zufallsgröße X hat diese Verteilung. Berechne den Erwartungswert und die Standardabweichung.", [table,
    text("Erwartungswert ", N(mu, [], { width: 3 })),
    text("Standardabweichung ", N(sigma, [mr(sigma * sigma, "Das ist die Varianz. Die Standardabweichung ist die Wurzel daraus.", 1)], { width: 3, signed: false }))],
    "Der Erwartungswert ist die Summe aus Wert mal Wahrscheinlichkeit. Die Verteilung ist symmetrisch. Wie hilft dir das? Für die Standardabweichung brauchst du zuerst die Varianz.",
    "Die Varianz ist die Summe der Wahrscheinlichkeiten mal die Quadrate der Abstände zum Erwartungswert. Die Standardabweichung ist die Wurzel der Varianz.", [
      W("Erwartungswert", "Die Verteilung ist symmetrisch um die mittlere Zahl.", `\\mu=${tn(mu - d)}\\cdot 0{,}125+${tn(mu)}\\cdot 0{,}75+${tn(mu + d)}\\cdot 0{,}125=${tn(mu)}`),
      W("Varianz", "Die Abstände zum Erwartungswert sind d, 0 und d. Sie werden quadriert und gewichtet.", `V=${d}^{2}\\cdot 0{,}125+0\\cdot 0{,}75+${d}^{2}\\cdot 0{,}125=${tn(sigma * sigma)}`),
      W("Standardabweichung", "Die Wurzel der Varianz.", `\\sigma=\\sqrt{${tn(sigma * sigma)}}=${tn(sigma)}`),
    ]);
  const acc = `x <= ${mu - t} or x >= ${mu + t}`;
  const cfg = (v: number): NumberGap => sumGap(v, "B", 2 * mu, acc, `Dieser Wert liegt zu nah am Erwartungswert. Die Standardabweichung der neuen Zufallsgröße soll mindestens 2 größer sein als die von X.`);
  const s2 = S("Gib eine Zufallsgröße Y mit zwei gleich wahrscheinlichen Werten an. Sie soll denselben Erwartungswert wie X haben und eine um mindestens 2 größere Standardabweichung.",
    [tab([["Y"], ["x₁"], ["x₂"]], [[["Wert"], [cfg(mu - t - 1)], [cfg(mu + t + 1)]], [["Wahrscheinlichkeit"], ["0,5"], ["0,5"]]])],
    "Bei zwei gleich wahrscheinlichen Werten haben beide denselben Abstand zum Erwartungswert. Wie hängt dieser Abstand mit der Standardabweichung zusammen?",
    "Bei zwei gleich wahrscheinlichen Werten ist die Standardabweichung der Abstand der Werte vom Erwartungswert. Welche Abstände sind dann erlaubt?", [
      W("Standardabweichung von Y", "Beide Werte liegen gleich weit vom Erwartungswert entfernt. Dieser Abstand ist die Standardabweichung.", `\\sigma_Y=\\left|x_1-\\mu\\right|`),
      W("Bedingung", `Gefordert ist σ_Y ≥ ${sigma} + 2 = ${t}.`, `\\left|x_1-${mu}\\right|\\ge ${t}`),
      wl("Summe", `Die beiden Werte müssen zusammen ${2 * mu} ergeben, damit der Erwartungswert ${mu} bleibt.`),
    ]);
  return { steps: [s1, s2] };
}

// ===========================================================================
// knobel-test-positiv: das positive Testergebnis

function testData(rng: Rng, level: 1 | 2 | 3) {
  return retry(() => {
    const total = level === 1 ? pick(rng, [1000, 2000]) : pick(rng, [10000, 20000]);
    const prev = pick(rng, level === 1 ? [5, 10, 20] : level === 2 ? [0.5, 1, 2, 5] : [1, 2, 5]);
    const sens = pick(rng, level === 1 ? [70, 80, 90, 95] : level === 2 ? [90, 95, 98, 99] : [80, 90]);
    const fp = pick(rng, level === 1 ? [2, 4, 5, 10, 20] : level === 2 ? [1, 2, 5, 10] : [10, 20]);
    const sick = (total * prev) / 100, healthy = total - sick;
    const tp = (sens * sick) / 100, f1 = (fp * healthy) / 100;
    if (![sick, tp, f1].every(Number.isInteger)) return null;
    const tp2 = (sens * tp) / 100, f2 = (fp * f1) / 100;
    if (level === 3 && !(Number.isInteger(tp2) && Number.isInteger(f2))) return null;
    const post = (100 * tp) / (tp + f1), post2 = (100 * tp2) / (tp2 + f2);
    return post <= sens / 2 && safeRound(post, 1) && (level < 3 || safeRound(post2, 1)) ? { N: total, sick, sens, fp, p: `${String(prev).replace(".", ",")} %` } : null;
  });
}

function testGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { N: total, sick, sens, fp, p } = testData(rng, level);
    const healthy = total - sick;
    const tp = (sens * sick) / 100, fn = sick - tp, fpn = (fp * healthy) / 100, tn_ = healthy - fpn;
    const post = (100 * tp) / (tp + fpn);
    const g = (v: number, wrong: number, msg: string) => N(v, wrong !== v ? [mr(wrong, msg, 0)] : [], { width: 4, signed: false });
    const table = tab([[""], ["Test positiv"], ["Test negativ"], ["zusammen"]], [
      [["krank"], [g(tp, sick, "Das sind alle Kranken. Wie viele davon bekommen ein positives Ergebnis?")], [g(fn, tp, "Das sind die Kranken mit positivem Ergebnis. Hier stehen die Kranken mit negativem Ergebnis.")], [fmt(sick)]],
      [["gesund"], [g(fpn, healthy, "Das sind alle Gesunden. Wie viele davon bekommen fälschlich ein positives Ergebnis?")], [g(tn_, fpn, "Das sind die Gesunden mit positivem Ergebnis. Hier stehen die Gesunden mit negativem Ergebnis.")], [fmt(healthy)]],
    ]);
    const intro = text(pick(rng, [
      `Eine Krankheit hat in der Bevölkerung die Häufigkeit ${p}. Ein Test erkennt ${sens} % der Kranken. Er schlägt bei ${fp} % der Gesunden fälschlich an. Stell dir ${fmt(total)} Personen vor.`,
      `Bei ${p} aller Personen liegt eine Infektion vor. Ein Schnelltest zeigt bei ${sens} % der Infizierten ein positives Ergebnis. Bei ${fp} % der Nichtinfizierten zeigt er fälschlich ebenfalls eines. Stell dir ${fmt(total)} Personen vor.`,
    ]));
    const filled = tab([[""], ["Test positiv"], ["Test negativ"], ["zusammen"]], [
      [["krank"], [fmt(tp)], [fmt(fn)], [fmt(sick)]],
      [["gesund"], [fmt(fpn)], [fmt(tn_)], [fmt(healthy)]],
    ]);
    const s1 = S("Fülle die Tafel mit den erwarteten Anzahlen.", [table],
      "Die erste Zeile gilt für die Kranken, die zweite für die Gesunden. Welcher Prozentsatz gehört zu welcher Zeile?",
      "Bestimme zuerst, wie viele Kranke ein positives Ergebnis bekommen. Der Rest der Kranken bekommt ein negatives. Gehe bei den Gesunden genauso vor.", [
        W("Kranke", `Von ${sick} Kranken erkennt der Test ${sens} %.`, `${sick}\\cdot ${tn(sens / 100)}=${tp}`),
        W("Gesunde", `Von ${healthy} Gesunden schlägt er bei ${fp} % fälschlich an.`, `${healthy}\\cdot ${tn(fp / 100)}=${fpn}`),
        wl("Rest", "Die übrigen Kranken und Gesunden bekommen ein negatives Ergebnis."),
      ]);
    const postGap = (v: number, wrong: number, msg: string) => N(v, [mr(Math.round(wrong * 10) / 10, msg, 1)], { width: 4, signed: false, decimal: true, round: 1 });
    const s2 = S("Ein Test fällt positiv aus. Wie wahrscheinlich ist es, dass die Person tatsächlich krank ist? Runde auf eine Dezimale.", [filled, text("Wahrscheinlichkeit ", postGap(post, sens, `Das ist der Anteil der Kranken, die erkannt werden. Gefragt ist, wie viele von allen positiv Getesteten wirklich krank sind.`), " %")],
      "Wie viele Personen haben insgesamt ein positives Ergebnis? Welcher Teil davon ist wirklich krank?", "Teile die Zahl der Kranken mit positivem Ergebnis durch die Zahl aller Personen mit positivem Ergebnis.", [
        W("Alle Positiven", "Positiv sind die Erkannten und die falschen Alarme.", `${tp}+${fpn}=${tp + fpn}`),
        W("Anteil", "Der Anteil der Kranken unter den Positiven.", `\\frac{${tp}}{${tp + fpn}}\\approx ${tn(Math.round(post * 10) / 10)}\\,\\%`),
      ]);
    const s3 = S("Warum ist die Wahrscheinlichkeit bei einem positiven Test viel kleiner als die Trefferquote des Tests?", [poolChoice(rng, ["Es gibt viel mehr Gesunde als Kranke, daher entstehen viele falsche Alarme."], [
      { text: "Die Trefferquote gilt für alle Personen, nicht nur für die Kranken.", message: "Die Trefferquote gehört zu den Kranken. Für die Gesunden gilt die Rate der falschen Alarme." },
      { text: "Von den Kranken sind die meisten positiv, also sind auch die meisten Positiven krank.", message: "Das vertauscht die Richtung. Vergleiche in der Spalte „Test positiv“ die Kranken mit den Gesunden." },
      { text: "Beim positiven Ergebnis zählt nur die Zahl der erkannten Kranken, falsche Alarme spielen keine Rolle.", message: "Auch die Gesunden mit positivem Ergebnis gehören zu allen Positiven. Zähle beide Gruppen." },
      { text: "Der Test erkennt Gesunde schlechter als Kranke, darum steht hier ein kleiner Wert.", message: "Vergleiche die Anzahlen in der Spalte „Test positiv“, nicht die Güte für die beiden Gruppen." },
    ])], "Vergleiche in der Spalte „Test positiv“ die Zahl der Kranken mit der Zahl der Gesunden.", "Wie viele falsche Alarme entstehen, wenn viele Gesunde getestet werden?", [
      wl("Viele Gesunde", "Es gibt viel mehr Gesunde als Kranke. Auch wenn nur ein kleiner Anteil der Gesunden fälschlich anschlägt, sind es mehr Personen als die erkannten Kranken."),
    ]);
    const steps = [s1, s2];
    steps.push({ ...s3, content: [filled, ...s3.content] });
    if (level === 3) {
      const tp2 = (sens * sens * sick) / 10000, fp2 = (fp * fp * healthy) / 10000;
      const post2 = (100 * tp2) / (tp2 + fp2);
      const sd = S("Dieselbe Person lässt den Test wiederholen, das Ergebnis ist wieder positiv. Wie wahrscheinlich ist sie jetzt krank? Der zweite Test ist unabhängig vom ersten. Runde auf eine Dezimale.",
        [filled, text("Wahrscheinlichkeit ", N(post2, [mr(Math.round(post * 10) / 10, "Das ist das Ergebnis nach dem ersten Test. Der zweite positive Test ändert die Zahlen noch einmal.", 1)], { width: 4, signed: false, decimal: true, round: 1 }), " %")],
        "Wende den Test auf die Gruppe der positiv Getesteten an. Wie viele der Kranken und wie viele der Gesunden fallen wieder positiv aus?",
        "Von den erkannten Kranken fallen wieder positiv aus. Von den fälschlich Angeschlagenen auch. Wie hoch ist dann der Anteil Kranker unter den zweimal Positiven?", [
          W("Zweiter Test, Kranke", `Von ${tp} Kranken fallen ${sens} % wieder positiv aus.`, `${tp}\\cdot ${tn(sens / 100)}=${tn(tp2)}`),
          W("Zweiter Test, Gesunde", `Von ${fpn} Gesunden mit falschem Alarm fallen ${fp} % wieder positiv aus.`, `${fpn}\\cdot ${tn(fp / 100)}=${tn(fp2)}`),
          W("Anteil", "Der Anteil der Kranken unter den zweimal Positiven.", `\\frac{${tn(tp2)}}{${tn(tp2)}+${tn(fp2)}}\\approx ${tn(Math.round(post2 * 10) / 10)}\\,\\%`),
        ]);
      steps.push(sd);
    }
    return { intro: [intro], steps };
  };
}

// ===========================================================================
// knobel-unabhaengig-tafel: unabhängig oder nur zufällig gleich?

/** P(A), P(A ∩ B) … in Auswahltexten ganz als Formel setzen (sonst nur P und A kursiv); der Fingerabdruck bleibt */
function texChoice(node: Extract<Content, { t: "choice" }>): Content {
  const tex = (s: string) => s.replace(/P\([^()]*\)/g, (m) => `$${m.replace("∩", "\\cap ").replace("nicht B", "\\overline{B}")}$`);
  return { ...node, options: node.options.map(tex), keyAs: [node] };
}

function unabData(rng: Rng) {
  return retry(() => {
    const a = pick(rng, [10, 20, 25, 30, 40, 50, 60, 70, 75, 80]), b = pick(rng, [10, 20, 25, 30, 40, 50, 60, 70, 75, 80]);
    if ((a * b) % 100 !== 0 || a === b) return null;
    return { a, b, ab: (a * b) / 100 };
  });
}

function unabGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { a, b, ab } = unabData(rng);
    const g = (v: number, wrong: number | null, msg: string) => N(v, wrong !== null && wrong !== v ? [mr(wrong, msg, 0)] : [], { width: 3, signed: false, unit: "%" });
    const tableFor = (c: number): Content => tab([[""], ["B"], ["nicht B"], ["zusammen"]], [
      [["A"], [g(c, Math.min(a, b), "Das wäre der größte mögliche Wert. Bei Unabhängigkeit gilt P(A ∩ B) = P(A) · P(B).")], [g(a - c, null, "")], [`${a} %`]],
      [["nicht A"], [g(b - c, null, "")], [g(100 - a - b + c, null, "")], [`${100 - a} %`]],
      [["zusammen"], [`${b} %`], [`${100 - b} %`], ["100 %"]],
    ]);
    const intro = text(`Von den Ereignissen A und B ist bekannt: P(A) = ${a} % und P(B) = ${b} %.`);
    if (level < 3) {
      const s1 = S("Fülle die Tafel so, dass A und B stochastisch unabhängig sind. Alle Angaben sind in Prozent.", [intro, tableFor(ab)],
        "Bei Unabhängigkeit gilt P(A ∩ B) = P(A) · P(B). Welches Feld der Tafel ist das? Die übrigen Felder ergeben sich aus den Randsummen.",
        "Rechne P(A) · P(B) als Produkt der Prozentzahlen, dann durch 100. Die anderen Felder ergeben sich durch Subtraktion von den Randwerten.", [
          W("Unabhängig", "Bei stochastischer Unabhängigkeit ist P(A ∩ B) das Produkt der Einzelwahrscheinlichkeiten.", `P(A\\cap B)=${a}\\,\\%\\cdot ${b}\\,\\%=${tn(ab)}\\,\\%`),
          wl("Übrige Felder", "Mit den Randsummen folgen die anderen drei Felder durch Subtraktion."),
        ]);
      if (level === 1) {
        const s2 = S("Zwei Ereignisse A und B schließen sich aus, es gilt also P(A ∩ B) = 0. Sind sie unabhängig, wenn P(A) und P(B) beide größer als 0 sind?", [texChoice(poolChoice(rng, ["Nein, weil P(A) · P(B) positiv ist, P(A ∩ B) aber 0."], [
          { text: "Ja, weil sich beide Ereignisse ausschließen.", message: "Tritt A ein, kann B nicht mehr eintreten. Das ist die stärkste Art von Beeinflussung." },
          { text: "Nein, weil unabhängige Ereignisse dieselbe Wahrscheinlichkeit haben müssten.", message: "Unabhängige Ereignisse dürfen verschieden wahrscheinlich sein. Entscheidend ist P(A ∩ B) = P(A) · P(B)." },
          { text: "Ja, weil sich ausschließende Ereignisse einander nicht beeinflussen.", message: "Tritt A ein, kann B nicht mehr eintreten. Das ist die stärkste Art von Beeinflussung." },
          { text: "Ja, weil die Schnittmenge leer ist und dort nichts schiefgehen kann.", message: "Eine leere Schnittmenge bedeutet P(A ∩ B) = 0. Bei Unabhängigkeit müsste es aber P(A) · P(B) sein." },
          { text: "Nein, weil P(A ∩ B) dann gleich P(A) + P(B) sein müsste.", message: "Bei Unabhängigkeit gilt das Produkt, nicht die Summe." },
          { text: "Das lässt sich nur mit konkreten Zahlen für P(A) und P(B) entscheiden.", message: "Es hängt nicht von den Zahlen ab. Prüfe, ob das Produkt zweier positiver Zahlen 0 sein kann." },
        ]))], "Wie ist P(A ∩ B) bei Unabhängigkeit definiert? Kann ein Produkt zweier positiver Zahlen 0 sein?", "Vergleiche das Produkt zweier positiver Wahrscheinlichkeiten mit 0.", [
          wl("Ausschließen ist nicht unabhängig", "Schließen sich A und B aus, ist die Wahrscheinlichkeit von A ∩ B gleich 0. Das Produkt zweier positiver Zahlen ist nie 0. Also sind sie abhängig."),
        ]);
        return { steps: [s1, s2] };
      }
      // Stufe 2: nicht unabhängig, mit denselben Randsummen
      const lo = Math.max(0, a + b - 100), hi = Math.min(a, b);
      const sol = retry(() => { const v = randInt(rng, lo, hi); return v !== ab ? v : null; });
      const s2 = S("Gib jetzt einen Wert für P(A ∩ B) an, bei dem A und B nicht unabhängig sind. Die Randsummen bleiben gleich.", [intro, text("P(A ∩ B) = ", N(sol, [mr(ab, "Mit diesem Wert sind A und B unabhängig. Gesucht ist ein Wert, der ihnen nicht entspricht.", 0)], { width: 3, signed: false, accept: `x >= ${lo} and x <= ${hi} and x != ${ab}`, acceptMessage: `Dieser Wert ist nicht möglich oder macht A und B unabhängig. P(A ∩ B) kann höchstens so groß sein wie P(A) und P(B), und die übrigen Felder der Tafel dürfen nicht negativ werden.` }), " %")],
        "Welcher Wert für P(A ∩ B) würde A und B unabhängig machen? Welche Werte sind überhaupt möglich, wenn alle Felder der Tafel nicht negativ sein sollen?",
        "P(A ∩ B) darf nicht größer sein als die kleinere der beiden Einzelwahrscheinlichkeiten. Und alle vier Felder der Tafel müssen mindestens 0 sein. Dann wähle einen Wert, der nicht das Produkt ist.", [
          W("Zulässige Werte", "P(A ∩ B) liegt zwischen dem größeren Wert aus 0 und P(A) + P(B) − 100 % und dem kleineren der beiden Einzelwerte.", `${lo}\\,\\%\\le P(A\\cap B)\\le ${hi}\\,\\%`),
          W("Unabhängig wäre", "Bei diesem einen Wert wären A und B unabhängig. Jeder andere zulässige Wert gibt abhängige Ereignisse.", `${tn(ab)}\\,\\%`),
        ]);
      return { steps: [s1, s2] };
    }
    // Stufe 3: P(A) und P(A ∪ B) gegeben, gesucht P(B) bei Unabhängigkeit
    const u = a + b - ab;
    const s1 = S("Von A und B kennst du P(A) und P(A ∪ B). Wie groß muss P(B) sein, damit A und B stochastisch unabhängig sind?", [text(`P(A) = ${a} % und P(A ∪ B) = ${u} %.`), text("P(B) = ", N(b, [mr(u - a, "Das wäre P(B) bei sich ausschließenden Ereignissen. Dann gäbe es keine Überschneidung, aber unabhängige Ereignisse mit positiver Wahrscheinlichkeit schneiden sich immer.", 0)], { width: 3, signed: false }), " %")],
      "Für die Vereinigung gilt P(A ∪ B) = P(A) + P(B) − P(A ∩ B). Was ist P(A ∩ B) bei Unabhängigkeit?",
      "Ersetze P(A ∩ B) durch das Produkt P(A) · P(B). In der Gleichung bleibt P(B) als einzige Unbekannte. Löse sie nach P(B) auf.", [
        W("Vereinigung", "Die Vereinigungsformel mit dem Produkt aus der Unabhängigkeit.", `P(A\\cup B)=P(A)+P(B)-P(A)\\cdot P(B)`),
        W("Zahlen einsetzen", "Rechne in Prozent von 100: Setze P(B) = x.", `${tn(u / 100)}=${tn(a / 100)}+x-${tn(a / 100)}\\cdot x`),
        W("Auflösen", "Fasse die Glieder mit x zusammen.", `x\\cdot ${tn(1 - a / 100)}=${tn((u - a) / 100)}\\ \\Rightarrow\\ x=${tn(b / 100)}`),
      ]);
    const s2 = S("A und B sind stochastisch unabhängig. Gilt das dann auch für A und das Gegenereignis von B?", [texChoice(poolChoice(rng, ["Ja, denn P(A ∩ nicht B) = P(A) · P(nicht B) lässt sich herleiten."], [
      { text: "Nein, denn das Gegenereignis von B hängt von B ab.", message: "Das Gegenteil von B ist nicht abhängig von A. Rechne P(A ∩ nicht B) aus und vergleiche mit P(A) · P(nicht B)." },
      { text: "Nein, denn die Unabhängigkeit von A und B gilt nur für B selbst und niemals für Gegenereignisse oder Vereinigungen.", message: "Die Unabhängigkeit überträgt sich auf die Gegenereignisse. Prüfe es mit der Vierfeldertafel." },
      { text: "Nein, Unabhängigkeit gilt immer nur für ein Paar von Ereignissen.", message: "Die Unabhängigkeit überträgt sich auf die Gegenereignisse. Prüfe es mit der Vierfeldertafel." },
      { text: "Ja, aber nur wenn P(A) = P(B) ist.", message: "Die Gleichheit der Wahrscheinlichkeiten spielt keine Rolle. Rechne P(A ∩ nicht B) = P(A) − P(A ∩ B) aus." },
      { text: "Das hängt von den Wahrscheinlichkeiten von A und B ab.", message: "Es hängt nicht von den Zahlen ab. Das Ergebnis gilt für alle unabhängigen Ereignisse." },
      { text: "Ja, denn nicht B hat dieselbe Wahrscheinlichkeit wie B.", message: "P(nicht B) = 1 − P(B) ist im Allgemeinen nicht P(B). Der Grund liegt in der Rechnung mit P(A ∩ B)." },
    ]))], "Schreibe P(A ∩ nicht B) mit Hilfe von P(A) und P(A ∩ B) auf. Was weißt du über P(A ∩ B)?", "Setze für P(A ∩ B) das Produkt P(A) · P(B) ein und klammere P(A) aus.", [
      wl("Gegenereignis", "P(A ∩ nicht B) = P(A) − P(A ∩ B) = P(A) − P(A) · P(B) = P(A) · (1 − P(B)). Das ist P(A) · P(nicht B)."),
    ]);
    return { steps: [s1, s2] };
  };
}

// ===========================================================================
// knobel-geburtstag: Geburtstagsparadox

const pAllDiff = (d: number, n: number): number => { let p = 1; for (let i = 0; i < n; i++) p *= (d - i) / d; return p; };
/** kleinste Personenzahl, bei der P(mindestens zwei gleich) über der Schwelle liegt */
const minPeople = (d: number, thr: number): number => { let n = 1; while (1 - pAllDiff(d, n) <= thr) n++; return n; };

function geburtstagGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { d, thr } = level === 1 ? { d: pick(rng, [6, 7, 8, 9, 10, 11, 12, 14, 16]), thr: 0.5 }
      : level === 2 ? retry(() => { const d = pick(rng, [15, 20, 25, 30, 40, 50]); const thr = pick(rng, [0.5, 0.5, 0.6, 0.8]); const n = minPeople(d, thr); return n >= 4 && n <= 12 && Math.abs(1 - pAllDiff(d, n) - thr) > 0.01 && Math.abs(1 - pAllDiff(d, n - 1) - thr) > 0.01 ? { d, thr } : null; })
        // d^n muss unter 10^99 bleiben, sonst rechnet der Taschenrechner die Potenz nicht mehr
        : retry(() => { const t = pick(rng, [0.5, 0.6, 0.8, 0.9]); const d = pick(rng, [365, 365, 200, 500, 1000]); return minPeople(d, t) * Math.log10(d) < 99 ? { d, thr: t } : null; });
    const n = minPeople(d, thr);
    const small = [level === 3 ? 4 : 3, 3, 4, 5].find((kk) => safeRound((1 - pAllDiff(d, kk)) * 100, 1)) ?? 3;
    const pSmall = Math.round((1 - pAllDiff(d, small)) * 1000) / 10;
    const prod = Array.from({ length: small }, (_, i) => (i === 0 ? "1" : `\\frac{${d - i}}{${d}}`)).join("\\cdot ");
    const pct = (v: number) => `${fm(v * 100, 1)} %`;
    const place = pick(rng, ["Auf einem Planeten", "Auf einer Insel", "In einem Märchenreich"]);
    const intro = text(d === 365 ? pick(rng, ["Das Jahr hat 365 Tage. Jede Person hat mit gleicher Wahrscheinlichkeit an jedem Tag Geburtstag. Schaltjahre bleiben unberücksichtigt.", "Ein Jahr hat 365 Tage. Jede Person hat mit gleicher Wahrscheinlichkeit an jedem Tag Geburtstag, Schaltjahre bleiben unberücksichtigt."]) : `${place} hat das Jahr nur ${d} Tage. Jede Person hat mit gleicher Wahrscheinlichkeit an jedem Tag Geburtstag.`);
    const s1 = S(`In einer Gruppe sind ${small} Personen. Wie wahrscheinlich ist es, dass mindestens zwei am selben Tag Geburtstag haben? Runde auf eine Dezimale.`,
      [intro, text("Wahrscheinlichkeit ", N((1 - pAllDiff(d, small)) * 100, [mr(Math.round(pAllDiff(d, small) * 1000) / 10, "Das ist die Wahrscheinlichkeit, dass alle verschieden sind. Gefragt ist das Gegenteil davon.", 1)], { width: 4, signed: false, decimal: true, round: 1 }), " %")],
      `Rechne mit dem Gegenereignis: alle ${small} haben an verschiedenen Tagen Geburtstag. Wie viele Tage bleiben für ${small === 3 ? "die zweite und die dritte" : small === 4 ? "die zweite, die dritte und die vierte" : "die zweite bis fünfte"} Person?`,
      "Multipliziere die Wahrscheinlichkeiten der einzelnen Personen und ziehe das Ergebnis von 1 ab. Die erste Person hat keine Einschränkung.", [
        W("Gegenereignis", `Das Gegenteil von „mindestens zwei am selben Tag“ ist „alle an verschiedenen Tagen“. Jede weitere Person darf nur auf einen noch nicht gewählten Tag fallen.`, `P(\\text{alle verschieden})=${prod}`),
        W("Ergebnis", "Von 1 abziehen.", `P=1-${tn(Math.round(pAllDiff(d, small) * 10000) / 10000)}\\approx ${tn(pSmall / 100)}`),
      ]);
    const nGap = N(n, [mr(n - 1, `Bei ${n - 1} Personen sind es erst ${pct(1 - pAllDiff(d, n - 1))}. Das reicht noch nicht über ${fm(thr * 100, 0)} %.`, 1), mr(n + 1, `Mit ${n + 1} Personen geht es, aber es geht auch mit weniger. Gesucht ist die kleinste Zahl.`, 1)], { width: 3, signed: false });
    const s2 = S(`Wie viele Personen müssen mindestens in der Gruppe sein, damit die Wahrscheinlichkeit für mindestens zwei gleiche Geburtstage größer als ${fm(thr * 100, 0)} % ist? Du darfst den Taschenrechner nutzen.`,
      [intro, text("kleinste Zahl ", nGap, " Personen")],
      "Probiere nacheinander größere Gruppen. Die Wahrscheinlichkeit des Gegenereignisses sinkt mit jeder zusätzlichen Person. Ab wann ist sie kleiner als " + fm((1 - thr) * 100, 0) + " %?",
      "Rechne das Produkt für verschiedene Personenzahlen aus. Bei welcher Zahl springt die Wahrscheinlichkeit über die Schwelle?", [
        W("Rechenweg", "Mit jeder Person kommt ein Faktor dazu. Das Produkt sinkt.", `P(\\text{alle verschieden})=\\frac{${d}}{${d}}\\cdot \\frac{${d - 1}}{${d}}\\cdot \\ldots`),
        wl("Ergebnis", `Bei ${n - 1} Personen ist P(mindestens zwei gleich) = ${pct(1 - pAllDiff(d, n - 1))}, bei ${n} Personen ${pct(1 - pAllDiff(d, n))}. Erst ${n} Personen überschreiten die Schwelle.`),
      ]);
    const pairs = (n * (n - 1)) / 2;
    const s3 = S("Warum kommt es schon bei so wenigen Personen zu einer Übereinstimmung?", [poolChoice(rng, [`Verglichen werden Paare, nicht Personen: Bei ${n} Personen sind es ${pairs} Paare.`], [
      { text: "Geburtstage häufen sich in bestimmten Monaten, deshalb stimmen viele überein.", message: "Hier ist jeder Tag gleich wahrscheinlich. Die Häufung entsteht nicht durch bevorzugte Tage." },
      { text: "Jede neue Person hat nur noch die halbe Chance, mit einer anderen übereinzustimmen.", message: "Mit jeder neuen Person kommen mehr Vergleiche dazu, nicht weniger. Zähle die Paare." },
      { text: "Bei jeder Gruppengröße ist die Wahrscheinlichkeit für eine Übereinstimmung gleich hoch.", message: "Die Wahrscheinlichkeit wächst mit jeder Person. Vergleiche deine Ergebnisse für verschiedene Gruppengrößen." },
      { text: "Das Gegenereignis „alle verschieden“ wird mit jeder Person genau um 1 % kleiner.", message: "Die Abnahme ist nicht gleichmäßig. Jede Person bringt einen anderen Faktor ins Produkt." },
      { text: "Die Rechnung mit dem Gegenereignis überschätzt die Wahrscheinlichkeit.", message: "Das Gegenereignis liefert den genauen Wert. Der Grund liegt in der Zahl der Paare." },
    ])], "Wie viele Paare gibt es bei " + n + " Personen? Vergleiche das mit der Zahl der Personen.", "Jedes Paar könnte am selben Tag Geburtstag haben. Wie schnell wächst die Zahl der Paare?", [
      wl("Paare", `Bei ${n} Personen gibt es ${n}·${n - 1}/2 = ${pairs} Paare. Jedes Paar kann übereinstimmen, darum wächst die Wahrscheinlichkeit schnell.`),
    ]);
    return { steps: [s1, s2, s3] };
  };
}

export const knobelK12ZufallBlocks: BlockDef[] = [
  blk("knobel-fair-wuerfel", (l, r) => (l === 1 ? fairL1(r) : l === 2 ? fairL2(r) : fairL3(r))),
  blk("knobel-erwartung-gleich", (l, r) => (l === 1 ? gleichL(1)(r) : l === 2 ? gleichL(2)(r) : gleichL3(r))),
  blk("knobel-test-positiv", (l, r) => testGen(l as 1 | 2 | 3)(r)),
  blk("knobel-unabhaengig-tafel", (l, r) => unabGen(l as 1 | 2 | 3)(r)),
  blk("knobel-geburtstag", (l, r) => geburtstagGen(l as 1 | 2 | 3)(r)),
];
