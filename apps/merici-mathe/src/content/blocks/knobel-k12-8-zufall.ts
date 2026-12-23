// Qualifikationsphase · Kapitel 8 (Zufallsexperimente und Zufallsgrößen) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen
// (accept, sum, family an Zahlenlücken). Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Rng } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, blk, text, tn, fmt, pick, randInt, retry, shuffle, N } from "./util-k12-k6";
import { S, wl, mr, poolChoice, vermute, mehrfach } from "./util-knobel-k12b";
import { safeRound } from "./util-k12-k9";

const fm = (v: number, d = 2): string => String(Math.round(v * 10 ** d) / 10 ** d).replace(".", ",").replace("-", "−");
const eur = (v: number): string => (Number.isInteger(v) ? `${v}` : v.toFixed(2).replace(".", ",")) + " €";
const tab = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows });

// ===========================================================================
// knobel-fair-wuerfel: das Pausenspiel mit dem großen Gewinn

interface Ereignis { name: string; c: number; pairs: string }
const HAEUFIG: Ereignis[] = [
  { name: "Augensumme 7", c: 6, pairs: "(1|6), (2|5), (3|4), (4|3), (5|2), (6|1)" },
  { name: "Augensumme 6", c: 5, pairs: "(1|5), (2|4), (3|3), (4|2), (5|1)" },
  { name: "Pasch", c: 6, pairs: "(1|1), (2|2), (3|3), (4|4), (5|5), (6|6)" },
  { name: "Augensumme 5", c: 4, pairs: "(1|4), (2|3), (3|2), (4|1)" },
];
const SELTEN: Ereignis[] = [
  { name: "Augensumme 12", c: 1, pairs: "(6|6)" },
  { name: "Augensumme 2", c: 1, pairs: "(1|1)" },
  { name: "Augensumme 11", c: 2, pairs: "(5|6), (6|5)" },
  { name: "Augensumme 3", c: 2, pairs: "(1|2), (2|1)" },
];

/** Verlauf des Gewinns des Veranstalters über 200 Spiele als Kurve (zufällig, aber fest je Aufgabe) */
function kontoBild(rng: Rng, gewinne: { c: number; pay: number }[], e: number): { bild: Content; ende: number } {
  let summe = 0;
  const pts: [number, number][] = [[0, 0]];
  for (let i = 1; i <= 200; i++) {
    let z = Math.floor(rng() * 36);
    let pay = 0;
    for (const g of gewinne) { if (z < g.c) { pay = g.pay; break; } z -= g.c; }
    summe += e - pay;
    if (i % 4 === 0) pts.push([i, summe]);
  }
  const ys = pts.map((q) => q[1]).concat(0);
  const lo = Math.min(...ys), hi = Math.max(...ys);
  const yStep = [5, 10, 20, 25, 50, 100, 200, 500].find((st) => (hi - lo) / st <= 10) ?? 1000;
  const yMin = Math.floor(lo / yStep) * yStep - yStep, yMax = Math.ceil(hi / yStep) * yStep + yStep;
  const bild: Content = { t: "coord", xMax: 200, yMin, yMax, xStep: 10, yStep, xLabelEvery: 50, yLabelEvery: yStep * 2, xLabel: "Spiele", yLabel: "€", lines: [{ points: pts, color: "accent" }] };
  return { bild, ende: summe };
}

function fairL1(rng: Rng): Draft {
  const { A, B, a, b } = retry(() => {
    const A = pick(rng, HAEUFIG), B = pick(rng, SELTEN);
    const a = pick(rng, [3, 4, 5, 6, 8, 9, 10, 12]);
    const fair = (a * A.c) / B.c;
    const b = pick(rng, [10, 12, 15, 20, 25, 30]);
    // k = so viele Würfelpaare braucht B zusätzlich, um A einzuholen
    const k = Math.ceil((a * A.c - b * B.c) / b);
    return Number.isInteger(fair) && b > a && b < fair && a * A.c - b * B.c >= 3 && k >= 3 && k <= 5 ? { A, B, a, b } : null;
  });
  const fair = (a * A.c) / B.c;
  const eA = a * A.c, eB = b * B.c;
  const intro = [tab([[""], ["Du bekommst"], ["wenn zwei Würfel zeigen"]], [[["Angebot A"], [`${a} €`], [A.name]], [["Angebot B"], [`${b} €`], [B.name]]])];
  const s0 = vermute("Welches Angebot bringt dir auf lange Sicht mehr Geld? Du darfst jede Runde eines wählen.", ["Angebot A", "Angebot B", "Beide bringen gleich viel."],
    "Ein großer Gewinn kommt selten. Überlege, wie selten.", intro);
  const s1 = S("Stell dir 36 Würfe vor, in denen jedes Würfelpaar genau einmal fällt. Wie viel Euro bringt jedes Angebot in diesen 36 Würfen?",
    [...intro,
      text("Angebot A ", N(eA, [mr(a, "Das ist die Auszahlung für einen Gewinn. Wie oft gewinnst du in 36 Würfen?", 0)], { width: 4, signed: false }), " €"),
      text("Angebot B ", N(eB, [mr(b, "Das ist die Auszahlung für einen Gewinn. Wie oft gewinnst du in 36 Würfen?", 1)].filter((m) => m.value !== eB), { width: 4, signed: false }), " €")],
    "Wie viele der 36 Würfe gehören zu jedem Ereignis? Schreibe die Paare auf.",
    "Zähle die passenden Paare (erster Würfel | zweiter Würfel). Jedes Mal bekommst du die Auszahlung.", [
      W("Angebot A", `Zu „${A.name}“ gehören ${A.c} der 36 Paare: ${A.pairs}.`, `${A.c}\\cdot ${a}=${eA}`),
      W("Angebot B", `Zu „${B.name}“ ${B.c === 1 ? "gehört 1 Paar" : `gehören ${B.c} Paare`}: ${B.pairs}.`, `${B.c}\\cdot ${b}=${eB}`),
      wl("Vergleich", `Der große Gewinn von ${b} € bringt auf lange Sicht weniger als die ${a} €.`),
    ]);
  const s2 = S("Wie hoch müsste die Auszahlung bei Angebot B sein, damit beide Angebote im Mittel gleich viel bringen?",
    [...intro, text("Angebot B ", N(fair, [mr(a, `Dann wäre das seltene Ereignis benachteiligt: ${B.name} fällt viel seltener als ${A.name}.`, 0), ...(b !== a * A.c ? [mr(a * A.c, `Prüfe, wie viele Paare zu „${B.name}“ gehören. Teile noch durch diese Zahl.`, 0)] : [])].filter((m) => m.value !== fair), { width: 4, signed: false }), " €")],
    "Wie oft fällt das Ereignis von B im Vergleich zum Ereignis von A?",
    "Vergleiche die Zahl der Paare. Wenn B viel seltener gewinnt, muss der Gewinn entsprechend größer sein.", [
      W("Gleichung", "In 36 Würfen sollen beide Angebote gleich viel bringen.", `${A.c}\\cdot ${a}=${B.c}\\cdot x`),
      W("Auflösen", "Durch die Zahl der Paare von B teilen.", `x=\\frac{${a}\\cdot ${A.c}}{${B.c}}=${fair}`),
    ]);
  const fehlt = eA - eB, k = Math.ceil(fehlt / b);
  const summe = Number(B.name.replace("Augensumme ", ""));
  const passend = Array.from({ length: 11 }, (_, i) => i + 2).filter((s) => s !== summe && 6 - Math.abs(s - 7) >= k);
  const s3 = S(`Die Auszahlung bei B bleibt ${b} €. Dafür darf B noch bei einer zweiten Augensumme zahlen. Nenne eine, mit der B auf lange Sicht mindestens so viel bringt wie A.`,
    [...intro, text("zweite Augensumme ", N(passend[0], [], { width: 2, signed: false, accept: passend.map((s) => `x = ${s}`).join(" or "), acceptMessage: `Damit bringt B in 36 Würfen noch weniger als A, oder es ist keine neue Augensumme. Wie viele Würfelpaare gehören zu deiner Summe?` }))],
    "Wie viel Geld fehlt B in 36 Würfen noch? Wie viele Gewinne sind das?",
    "Zähle für deine Augensumme die Würfelpaare. Jedes Paar bringt in 36 Würfen eine Auszahlung dazu.", [
      W("Es fehlt", "So viel bringt B in 36 Würfen weniger als A.", `${eA}-${eB}=${fehlt}`),
      W("Nötige Paare", `Jedes neue Würfelpaar bringt ${b} €. Es braucht also mindestens ${k} Paare.`, `${k}\\cdot ${b}=${k * b}\\ge ${fehlt}`),
      wl("Passende Summen", `Mindestens ${k} Paare haben die Augensummen ${passend.join(", ")}.`),
    ]);
  return { steps: [s0, s1, s2, s3] };
}

const FAIR_PAARE = [
  { h: "Augensumme 7", hc: 6, s: "Augensumme 2 oder 12", sc: 2 },
  { h: "Augensumme 7", hc: 6, s: "Augensumme 11", sc: 2 },
  { h: "Augensumme 6 oder 8", hc: 10, s: "Augensumme 2 oder 12", sc: 2 },
  { h: "Augensumme 7", hc: 6, s: "Augensumme 12", sc: 1 },
  { h: "Pasch", hc: 6, s: "Augensumme 3", sc: 2 },
] as const;

function fairL2(rng: Rng): Draft {
  const { e, m, k, P, x } = retry(() => {
    const e = pick(rng, [2, 3, 4, 5, 6]), m = pick(rng, [0, 0.5, 1, 1.5]), k = pick(rng, [3, 4, 5, 6]), P = pick(rng, FAIR_PAARE);
    const x = (36 * (e - m)) / (P.hc + P.sc * k);
    return m < e && Number.isInteger(x) && x >= 2 && x * k <= 100 ? { e, m, k, P, x } : null;
  });
  const ziel = m === 0 ? "Das Spiel soll fair sein." : `Der Veranstalter will im Mittel ${eur(m)} pro Spiel verdienen.`;
  const situation = text(`Ein Pausenspiel mit zwei Würfeln kostet ${eur(e)} Einsatz. Bei „${P.h}“ gibt es den kleinen Gewinn, bei „${P.s}“ den großen. Sonst gibt es nichts. Der große Gewinn soll genau ${k}-mal so groß sein wie der kleine. ${ziel}`);
  const feld = (v: number, wrong: number, msg: string) => N(v, wrong !== v ? [mr(wrong, msg, 2)] : [], { width: 4, signed: false });
  const s1 = S("Baue das Spiel: Wie groß müssen die beiden Gewinne sein?",
    [situation, text("kleiner Gewinn ", feld(x, (36 * (e - m)) / (P.hc + P.sc), "Dann wäre der große Gewinn genauso groß wie der kleine."), " €"), text("großer Gewinn ", feld(x * k, x, "Das ist der kleine Gewinn. Der große ist ein Vielfaches davon."), " €")],
    "Wie viel muss das Spiel im Mittel pro Runde auszahlen?",
    "Nenne den kleinen Gewinn x. Dann ist der große ein Vielfaches von x. Schreibe die mittlere Auszahlung mit beiden Wahrscheinlichkeiten auf.", [
      W("Mittlere Auszahlung", "Einsatz minus Gewinn des Veranstalters.", `${tn(e)}-${tn(m)}=${tn(e - m)}`),
      W("Gleichung", `Zu „${P.h}“ gehören ${P.hc} Würfe, zu „${P.s}“ ${P.sc === 1 ? "1 Wurf" : `${P.sc} Würfe`} von 36.`, `\\frac{${P.hc}}{36}\\cdot x+\\frac{${P.sc}}{36}\\cdot ${k}x=${tn(e - m)}`),
      W("Auflösen", "Mit 36 multiplizieren und zusammenfassen.", `${P.hc + P.sc * k}x=${tn(36 * (e - m))}\\ \\Rightarrow\\ x=${x},\\quad ${k}x=${x * k}`),
    ]);
  const { bild, ende } = kontoBild(rng, [{ c: P.hc, pay: x }, { c: P.sc, pay: x * k }], e);
  const erwartet = 200 * m;
  const s2 = S(`Das Bild zeigt 200 gespielte Runden deines Spiels. Am Ende hat der Veranstalter ${fmt(ende)} €, im Mittel erwartet man ${fmt(erwartet)} €. Wie passt das zusammen?`, [bild, poolChoice(rng, ["Der Erwartungswert ist ein Mittel auf lange Sicht. Einzelne Verläufe schwanken darum."], [
    { text: "Die Auszahlungen sind falsch berechnet, sonst käme genau der erwartete Betrag heraus.", message: "Auch bei richtigen Auszahlungen schwankt das Ergebnis. Jede Serie von Würfen ist anders." },
    { text: "Nach Gewinnen der Spieler folgen Verluste, bis genau der erwartete Betrag erreicht ist.", message: "Die Würfel haben kein Gedächtnis. Sie gleichen nichts aus." },
    { text: "Der Erwartungswert gilt erst ab der 36. Runde und dann in jeder Runde ganz genau.", message: "Er gilt nie für einzelne Runden. Er beschreibt den Durchschnitt über sehr viele Runden." },
    { text: "Der Veranstalter gewinnt in jeder Runde den erwarteten Betrag, das Bild täuscht.", message: "Schau auf die Kurve: Sie geht in manchen Runden hinunter." },
  ])], "Was beschreibt der Erwartungswert: eine einzelne Serie oder den Durchschnitt?", "Stell dir vor, du spielst die 200 Runden noch einmal. Sieht die Kurve dann gleich aus?", [
    wl("Schwankung", "Der Erwartungswert sagt, wohin der Durchschnitt auf lange Sicht geht. 200 Runden können deutlich darüber oder darunter liegen."),
  ]);
  return { steps: [s1, s2] };
}

function fairL3(rng: Rng): Draft {
  const { e, m, g7, total, P } = retry(() => {
    const e = pick(rng, [3, 4, 5, 6]), m = pick(rng, [0.5, 1, 1.5, 2]), g7 = randInt(rng, 1, 8);
    const P = pick(rng, [{ a: "Augensumme 6", b: "Augensumme 8", c: 5 }, { a: "Augensumme 5", b: "Augensumme 9", c: 4 }]);
    const num = 36 * (e - m) - 6 * g7;
    return num > 0 && num % P.c === 0 && num / P.c >= 12 && num / P.c <= 40 ? { e, m, g7, total: num / P.c, P } : null;
  });
  const grenze = total / 4;
  const sumCfg = { group: "veranstalter", total, message: "Zusammen passt das noch nicht: Der Veranstalter verdient im Mittel nicht den gewünschten Betrag. Prüfe den Erwartungswert der Auszahlung." };
  const klein = Math.floor(grenze);
  // Beispiel im ersten Schritt: nicht am Rand, sonst wäre der zweite Schritt schon verraten
  const bsp = Math.max(1, Math.floor(total / 8));
  const gk = N(bsp, [], { width: 3, signed: false, accept: `x > 0 and x <= ${grenze}`, sum: sumCfg, acceptMessage: "Mit dieser kleinen Auszahlung ist die große nicht mindestens dreimal so groß. Oder sie ist nicht größer als 0 €." });
  const gg = N(total - bsp, [], { width: 3, signed: false, accept: `x >= ${total - grenze} and x < ${total}`, sum: sumCfg, acceptMessage: "Diese Auszahlung ist nicht mindestens dreimal so groß wie die kleine, oder sie lässt für die kleine nichts übrig." });
  const table = tab([["Ereignis"], ["günstige Würfe von 36"], ["Auszahlung"]], [
    [["Augensumme 7"], ["6"], [`${g7} €`]], [[P.a], [String(P.c)], [gk, " €"]], [[P.b], [String(P.c)], [gg, " €"]], [["alle anderen Summen"], [String(36 - 6 - 2 * P.c)], ["0 €"]],
  ] as Inline[][][]);
  const s1 = S(`Du zahlst ${eur(e)} Einsatz und wirfst zwei Würfel. Der Veranstalter will im Mittel ${eur(m)} pro Spiel verdienen. Die Auszahlung für „${P.b}“ soll mindestens dreimal so groß sein wie die für „${P.a}“. Beide sind größer als 0 €.`, [table],
    "Wie groß muss die mittlere Auszahlung sein? Was folgt daraus für die beiden unbekannten Auszahlungen zusammen?",
    "Beide unbekannten Ereignisse sind gleich wahrscheinlich, also zählt nur ihre Summe. Rechne zuerst aus, wie groß die Summe sein muss, und teile sie dann auf.", [
      W("Mittlere Auszahlung", "Einsatz minus gewünschter Gewinn.", `E=${tn(e)}-${tn(m)}=${tn(e - m)}`),
      W("Summe", `Beide unbekannten Ereignisse haben die Wahrscheinlichkeit ${P.c}/36.`, `\\frac{6}{36}\\cdot ${g7}+\\frac{${P.c}}{36}\\cdot (a+b)=${tn(e - m)}\\ \\Rightarrow\\ a+b=${total}`),
      wl("Aufteilen", `Jede Aufteilung der ${total} € passt, bei der die eine Auszahlung mindestens dreimal so groß ist wie die andere. Ein Beispiel: ${bsp} € und ${total - bsp} €.`),
    ]);
  const s2 = S("Wie groß darf die kleine Auszahlung höchstens sein, wenn sie ein ganzer Euro-Betrag ist?",
    [text("höchstens ", N(klein, klein * 3 !== klein ? [mr(Math.floor(total / 3), "Dann ist die große nicht mehr dreimal so groß. Rechne nach.", 0), ...(klein !== Math.floor(total / 2) ? [mr(Math.floor(total / 2), "Dann wären beide etwa gleich groß.", 0)] : [])].filter((x) => x.value !== klein) : [], { width: 3, signed: false }), " €")],
    "Die kleine und drei kleine zusammen dürfen die Summe nicht übersteigen.",
    "Ist die kleine Auszahlung a, dann ist die große mindestens 3a. Zusammen sind das mindestens 4a.", [
      W("Ungleichung", "Zusammen dürfen beide nur die Summe ergeben.", `a+3a\\le ${total}\\ \\Rightarrow\\ a\\le ${tn(grenze)}`),
      wl("Ganze Euro", `Die größte ganze Zahl darunter ist ${klein}.`),
    ]);
  return { steps: [s1, s2] };
}

// ===========================================================================
// knobel-erwartung-gleich: Mitte gleich, Streuung verschieden

const pctTxt = (p: number) => `${fm(p, 1)} %`;
const saeulen = (title: string, labels: string[], values: number[]): Content => ({ t: "bars", orientation: "vertical", title, labels, values, axisStep: 10, max: 100, unit: "%" });

/** Werte und Wahrscheinlichkeiten als Tabelle, weil man sie an den Säulen nicht genau ablesen kann */
const wertTab = (name: string, vals: number[], zellen: Inline[][]): Content => tab([["x"], ...vals.map((v) => [String(v)] as Inline[])], [[[`P(${name} = x)`], ...zellen]]);
const pctTab = (name: string, vals: number[], ps: number[]): Content => wertTab(name, vals, ps.map((v) => [pctTxt(v)] as Inline[]));

/** Tabelle zum Ausfüllen: Antwort in Prozent, typische Fehlerwerte an den äußeren Feldern */
const bauTab = (name: string, vals: number[], answer: number[], wrongOuter: number[]): Content =>
  wertTab(name, vals, answer.map((v, i) => [N(v, i === 1 ? [] : wrongOuter.filter((w) => w !== v).map((w) => mr(w, "Die äußeren Wahrscheinlichkeiten stimmen noch nicht. Vergleiche die Varianzen.", 0)), { width: 3, signed: false }), " %"] as Inline[]));

function gleichL(level: 1 | 2) {
  return (rng: Rng): Draft => {
    const mu = pick(rng, [20, 30, 40, 50, 60]);
    const d = pick(rng, [5, 10]);
    // Stufe 1: doppelte σ bei denselben Werten. Stufe 2: gleiche σ bei doppelt so weit außen liegenden Werten.
    const p = level === 1 ? pick(rng, [2, 8]) : pick(rng, [8, 32]);
    const sigma = Math.round(Math.sqrt((2 * p) / 100) * d * 100) / 100;
    const vals = [mu - d, mu, mu + d];
    const xs = [p, 100 - 2 * p, p];
    const labels = vals.map(String);
    const bild = saeulen("X", labels, xs);
    const werte = pctTab("X", vals, xs);
    const sigmaGap = N(sigma, [mr(sigma * sigma, "Das ist die Varianz. Die Standardabweichung ist die Wurzel daraus.", 1)].filter((x) => x.value !== sigma), { width: 4, signed: false, decimal: true });
    const rechne = S("Wie groß ist die Standardabweichung von X?", [bild, werte, text(`X hat den Erwartungswert ${mu}. σ = `, sigmaGap)],
      "Welche Werte weichen vom Erwartungswert ab, wie weit und wie oft?",
      "Quadriere die Abstände zum Erwartungswert, gewichte sie mit ihren Wahrscheinlichkeiten und zieh die Wurzel.", [
        W("Varianz", "Nur die äußeren Werte weichen ab, beide um denselben Abstand.", `V=2\\cdot ${tn(p / 100)}\\cdot ${d}^{2}=${tn(sigma * sigma)}`),
        W("Standardabweichung", "Die Wurzel der Varianz.", `\\sigma=\\sqrt{${tn(sigma * sigma)}}=${tn(sigma)}`),
      ]);
    if (level === 1) {
      const frage = vermute(`Y hat dieselben drei Werte und denselben Erwartungswert wie X. Die Standardabweichung soll doppelt so groß sein. Wie ändert sich die Wahrscheinlichkeit der äußeren Werte?`,
        ["Sie wird doppelt so groß.", "Sie wird viermal so groß.", "Sie bleibt, nur die Mitte ändert sich."], "Denke an das Quadrat in der Varianz.", [bild, werte]);
      const q = 4 * p;
      const bauen = S("Baue Y. Trage die Wahrscheinlichkeiten so ein, dass Y denselben Erwartungswert und die doppelte Standardabweichung wie X hat.",
        [werte, bauTab("Y", vals, [q, 100 - 2 * q, q], [2 * p, p])],
        "Wie groß ist die Varianz von Y, wenn σ doppelt so groß ist?",
        "Bei doppelter Standardabweichung ist die Varianz viermal so groß. Beide äußeren Werte sind gleich wahrscheinlich, der mittlere bekommt den Rest.", [
          W("Varianz von Y", "Doppelte Standardabweichung heißt vierfache Varianz.", `V_Y=4\\cdot ${tn(sigma * sigma)}=${tn(4 * sigma * sigma)}`),
          W("Äußere Werte", "Die Abstände bleiben gleich, also wächst die Wahrscheinlichkeit auf das Vierfache.", `2\\cdot q\\cdot ${d}^{2}=${tn(4 * sigma * sigma)}\\ \\Rightarrow\\ q=${tn(q / 100)}`),
          wl("Mitte", `Die äußeren Werte haben je ${pctTxt(q)}, der mittlere bekommt den Rest, also ${pctTxt(100 - 2 * q)}.`),
        ]);
      return { steps: [frage, rechne, bauen] };
    }
    const q = p / 4;
    const zv = [mu - 2 * d, mu, mu + 2 * d];
    const frage = vermute(`Z hat die Werte ${zv.join(", ")} und dieselbe Standardabweichung wie X. Wie oft müssen die äußeren Werte bei Z vorkommen, verglichen mit X?`,
      ["halb so oft", "viermal so selten", "gleich oft"], "Wie geht der Abstand in die Varianz ein?", [bild, werte]);
    const bauen = S("Baue Z. Trage die Wahrscheinlichkeiten so ein, dass Z denselben Erwartungswert und dieselbe Standardabweichung wie X hat.",
      [werte, bauTab("Z", zv, [q, 100 - 2 * q, q], [p, p / 2])],
      "Die äußeren Werte von Z sind doppelt so weit weg. Was macht das mit dem Quadrat des Abstands?",
      "Die Varianz von Z soll gleich der von X sein. Die Abstände sind doppelt so groß, ihre Quadrate also viermal so groß.", [
        W("Gleiche Varianz", "Die Abstände sind jetzt doppelt so groß.", `2\\cdot q\\cdot ${2 * d}^{2}=${tn(sigma * sigma)}\\ \\Rightarrow\\ q=${tn(q / 100)}`),
        wl("Mitte", `Die äußeren Werte haben je ${pctTxt(q)}, der mittlere hat ${pctTxt(100 - 2 * q)}.`),
      ]);
    return { steps: [rechne, frage, bauen] };
  };
}

function gleichL3(rng: Rng): Draft {
  const mu = pick(rng, [20, 30, 40, 50, 60]);
  const d = pick(rng, [5, 10]);
  const p = pick(rng, [18, 32]);
  const sigma = Math.round(Math.sqrt((2 * p) / 100) * d * 100) / 100;
  const vals = [mu - d, mu, mu + d];
  const bild = saeulen("X", vals.map(String), [p, 100 - 2 * p, p]);
  const werte = pctTab("X", vals, [p, 100 - 2 * p, p]);
  const s1 = S("Y hat nur zwei Werte, beide gleich wahrscheinlich. Y soll denselben Erwartungswert und dieselbe Standardabweichung wie X haben. Welche Werte sind das?",
    [bild, werte, text(`X hat den Erwartungswert ${mu}. Werte von Y sind `, ...[mu - sigma, mu + sigma].map((v) => N(v, [], { width: 4, signed: false, decimal: true, accept: `x = ${mu - sigma} or x = ${mu + sigma}`, distinct: "y", acceptMessage: "Prüfe Erwartungswert und Standardabweichung. Bestimme zuerst die Standardabweichung von X." })).flatMap((g, i) => (i ? [" und ", g] : [g])))],
    "Wie groß ist die Standardabweichung von X? Wie weit liegen zwei gleich wahrscheinliche Werte dann vom Erwartungswert?",
    "Bei zwei gleich wahrscheinlichen Werten ist die Standardabweichung genau ihr Abstand zum Erwartungswert.", [
      W("Standardabweichung von X", "Nur die äußeren Werte weichen ab.", `\\sigma=\\sqrt{2\\cdot ${tn(p / 100)}\\cdot ${d}^{2}}=${tn(sigma)}`),
      W("Werte von Y", "Beide Werte liegen um die Standardabweichung vom Erwartungswert entfernt.", `${mu}-${tn(sigma)}=${tn(mu - sigma)},\\quad ${mu}+${tn(sigma)}=${tn(mu + sigma)}`),
    ]);
  const D = Math.round((sigma / 0.2) * 100) / 100;
  const s2 = S(`Z nimmt ${mu} mit 96 % an. Die beiden anderen Werte sind gleich wahrscheinlich, je 2 %. Wie weit müssen sie vom Erwartungswert ${mu} entfernt sein, damit Z dieselbe Standardabweichung wie X hat?`,
    [bild, werte, text("Abstand ", N(D, [mr(sigma, "Dann wäre die Varianz viel zu klein, denn die äußeren Werte kommen sehr selten vor.", 0)].filter((x) => x.value !== D), { width: 4, signed: false, decimal: true }))],
    "Die Varianz von Z ist die Summe aus Wahrscheinlichkeit mal Abstand im Quadrat.",
    "Nenne den Abstand a. Schreibe die Varianz von Z mit a auf und setze sie gleich der Varianz von X.", [
      W("Gleiche Varianz", "Zwei äußere Werte mit je 2 %.", `2\\cdot 0{,}02\\cdot a^{2}=${tn(sigma * sigma)}`),
      W("Auflösen", "Durch 0,04 teilen und die Wurzel ziehen.", `a=\\sqrt{\\frac{${tn(sigma * sigma)}}{0{,}04}}=${tn(D)}`),
    ]);
  const s3 = S("Selten, aber weit weg: Was zeigt Z über die Standardabweichung?", [poolChoice(rng, ["Wenige, sehr weit entfernte Werte können σ so groß machen wie häufige nahe Werte."], [
    { text: "Die Standardabweichung hängt nur von den häufigsten Werten ab, seltene Werte zählen kaum.", message: "Bei Z kommen die äußeren Werte selten vor und prägen die Streuung trotzdem. Der Abstand wird quadriert." },
    { text: "Zwei Zufallsgrößen mit gleicher Standardabweichung haben immer auch dieselbe Verteilung.", message: "Vergleiche X und Z: gleiche σ, aber ganz andere Werte." },
    { text: "Wer den Erwartungswert und σ kennt, kann alle Werte der Zufallsgröße angeben.", message: "Zwei Kennzahlen legen die Verteilung nicht fest. Du hast selbst verschiedene gebaut." },
    { text: "Die Standardabweichung ist der größte Abstand eines Wertes vom Erwartungswert.", message: "Bei Z ist der größte Abstand viel größer als σ." },
  ])], "Vergleiche die Abstände und die Wahrscheinlichkeiten von X und Z.", "Was passiert mit dem Abstand in der Varianz?", [
    wl("Quadrat", "Der Abstand geht im Quadrat ein. Deshalb wirkt ein weit entfernter Wert stark, auch wenn er selten ist."),
  ]);
  return { steps: [s1, s2, s3] };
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

/** Alle positiv Getesteten als Punktefeld: grün = krank, rot = gesund; ein Quadrat steht für g Personen */
function positivFeld(krank: number, gesund: number): Content {
  const g = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((x) => Math.round(krank / x) + Math.round(gesund / x) <= 120) ?? 1000;
  const k = Math.max(1, Math.round(krank / g)), n = k + Math.round(gesund / g);
  const COLS = 12, rows = Math.ceil(n / COLS);
  const items: Extract<Content, { t: "figure" }>["items"] = Array.from({ length: n }, (_, i) => {
    const x = i % COLS, y = Math.floor(i / COLS);
    return { k: "polygon", points: [[x + 0.1, y + 0.1], [x + 0.9, y + 0.1], [x + 0.9, y + 0.9], [x + 0.1, y + 0.9]], fill: i < k ? "accent" : "coral", color: i < k ? "accent" : "coral", ...(i < k ? {} : { hatch: "coral" as const }) };
  });
  items.push({ k: "text", at: [COLS / 2, rows + 0.8], text: `ein Kästchen = ${g === 1 ? "1 Person" : `${g} Personen`}, grün krank, rot gesund` });
  return { t: "figure", width: COLS, height: rows + 1.4, items };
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
    const s3 = S("Vergleiche mit deiner Vermutung. Warum ist die Wahrscheinlichkeit bei einem positiven Test so viel kleiner als die Trefferquote?", [poolChoice(rng, ["Es gibt viel mehr Gesunde als Kranke, deshalb kommen von ihnen viele falsche Alarme."], [
      { text: "Ein Teil der Kranken bekommt ein negatives Ergebnis, deshalb fehlen sie unter den Positiven.", message: "Das sind nur wenige Personen. Vergleiche im Bild, wie viele Positive gesund sind." },
      { text: "Die Trefferquote wird hier auf alle Personen bezogen, deshalb wird der Anteil so klein.", message: "Die Trefferquote gehört nur zu den Kranken. Schau, welche Gruppen unter den Positiven sind." },
      { text: "Der Test irrt sich bei Gesunden häufiger als bei Kranken, deshalb sind viele falsch.", message: "Vergleiche die Fehlerraten mit den Gruppengrößen. Nicht die Rate allein entscheidet." },
      { text: "Seltene Krankheiten erkennt ein Test schlechter, deshalb stimmt das Ergebnis oft nicht.", message: "Die Trefferquote bleibt gleich, egal wie selten die Krankheit ist. Schau auf die Zahlen der Gruppen." },
    ])], "Vergleiche im Bild die Punkte der Kranken mit denen der Gesunden.", "Wie viele falsche Alarme entstehen, wenn viele Gesunde getestet werden?", [
      wl("Viele Gesunde", "Es gibt viel mehr Gesunde als Kranke. Auch wenn nur ein kleiner Anteil der Gesunden fälschlich anschlägt, sind es mehr Personen als die erkannten Kranken."),
    ]);
    const guess = vermute("Jemand wird positiv getestet. Wie wahrscheinlich ist es, dass diese Person wirklich krank ist?", [`ungefähr ${sens} %`, "ungefähr die Hälfte", "höchstens ein Drittel"],
      "Bauchgefühl reicht. Gleich rechnest du nach.");
    const steps = [guess, s1, s2];
    steps.push({ ...s3, content: [positivFeld(tp, fpn), filled, ...s3.content] });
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

const zahlen = (n: number, f: (x: number) => boolean) => Array.from({ length: n }, (_, i) => i + 1).filter(f);
const teil = (d: number) => ({ name: `eine durch ${d} teilbare Zahl`, f: (x: number) => x % d === 0 });
/** Ereignisse je Würfelgröße n: teilbar, größer als, höchstens */
const EREIGNISSE = (n: number): { name: string; f: (x: number) => boolean }[] => [
  ...[2, 3, 4, 5, 6].filter((d) => n % d === 0 && d < n / 2 + 1).map(teil),
  ...[n / 2, n / 3, n / 4].filter((m) => Number.isInteger(m) && m >= 2).flatMap((m) => [
    { name: `eine Zahl größer als ${n - m}`, f: (x: number) => x > n - m },
    { name: `eine Zahl kleiner oder gleich ${m}`, f: (x: number) => x <= m },
  ]),
];
const ggt = (a: number, b: number): number => (b === 0 ? a : ggt(b, a % b));
const wuerfelText = (n: number, name: string) => text(`Ein fairer Würfel hat die Zahlen 1 bis ${n}. A bedeutet: Es fällt ${name}. B ist ein weiteres Ereignis.`);

/** Ein Ereignis B mit k Zahlen, davon ov aus A */
const bauB = (rng: Rng, n: number, A: number[], k: number, ov: number): number[] =>
  [...shuffle(rng, A).slice(0, ov), ...shuffle(rng, zahlen(n, (x) => !A.includes(x))).slice(0, k - ov)].sort((a, b) => a - b);
const menge = (l: number[]) => `B = {${l.join(", ")}}`;

/**
 * Sechs Ereignisse B zum Antippen, zwei oder drei davon unabhängig von A. Die Größen sind gemischt, damit weder die Größe
 * noch die Zahl der Treffer in A verraten, welche passen.
 */
function welcheB(rng: Rng, n: number, A: number[]): Extract<Content, { t: "choice" }> {
  const m = A.length, frei = n - m;
  const kmin = n / ggt(m, n);
  const passt: [number, number][] = [], daneben: [number, number][] = [];
  for (let k = 2; k <= Math.min(9, n - 1); k++) for (let ov = Math.max(0, k - frei); ov <= Math.min(k, m); ov++) {
    if (ov * n === m * k) passt.push([k, ov]);
    else if (Math.abs(ov - (m * k) / n) <= 1.01) daneben.push([k, ov]);
  }
  const anzahl = pick(rng, [2, 3]);
  const sizes = shuffle(rng, passt);
  const rights: string[] = [];
  for (let i = 0; rights.length < anzahl && i < 60; i++) {
    const [k, ov] = sizes[i % sizes.length];
    const t = menge(bauB(rng, n, A, k, ov));
    if (!rights.includes(t)) rights.push(t);
  }
  const wrongs: { text: string; message: string }[] = [];
  const cand = shuffle(rng, daneben);
  // zuerst Ereignisse mit derselben Größe wie ein passendes, sonst genügte ein Blick auf die Größe
  cand.sort((a, b) => Number(b[0] % kmin === 0) - Number(a[0] % kmin === 0));
  for (let i = 0; wrongs.length < 6 - rights.length && i < 200; i++) {
    const [k, ov] = i % 2 === 0 ? cand[(i / 2) % cand.length] : cand[cand.length - 1 - (((i - 1) / 2) % cand.length)];
    const t = menge(bauB(rng, n, A, k, ov));
    if (!rights.includes(t) && !wrongs.some((w) => w.text === t)) wrongs.push({ text: t, message: `Bei ${t} liegen ${ov} von ${k} Zahlen in A. Vergleiche diesen Anteil mit dem Anteil von A an allen ${n} Zahlen.` });
  }
  return mehrfach(rng, rights, wrongs, "Es gibt noch mehr Ereignisse, die passen. Prüfe auch die anderen Größen.");
}

const liste = (l: number[]) => l.join(", ");
const zuA = (n: number, A: number[], k: number) => W("Bedingung", "Unabhängig heißt, dass das Produkt stimmt.", `P(A\\cap B)=P(A)\\cdot P(B)=\\frac{${A.length}}{${n}}\\cdot \\frac{${k}}{${n}}`);

function unabGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    if (level === 1) {
      const n = pick(rng, [6, 8, 10]);
      // A ist immer die Hälfte aller Zahlen, so braucht B mit 3 Zahlen 1,5 Zahlen aus A
      const halb = [{ name: "eine gerade Zahl", f: (x: number) => x % 2 === 0 }, { name: "eine ungerade Zahl", f: (x: number) => x % 2 === 1 }, { name: `eine Zahl größer als ${n / 2}`, f: (x: number) => x > n / 2 }, { name: `eine Zahl kleiner oder gleich ${n / 2}`, f: (x: number) => x <= n / 2 }, ...(n === 6 ? [{ name: "eine Primzahl", f: (x: number) => x === 2 || x === 3 || x === 5 }] : [])];
      const ev = pick(rng, halb), A = zahlen(n, ev.f);
      const h = A.length;
      const s0 = vermute("Gibt es ein B mit genau 3 Augenzahlen, das von A unabhängig ist?", ["Ja, sicher gibt es so ein B.", "Nein, das geht nicht.", "Nur für bestimmte Ereignisse A."], "Prüfe an einem Beispiel.", [wuerfelText(n, ev.name)]);
      const s1 = S("Angenommen, B hat 3 Augenzahlen. Wie viele davon müssten zu A gehören, damit A und B unabhängig sind? Du darfst eine Kommazahl eingeben.",
        [wuerfelText(n, ev.name), text("Anzahl ", N(1.5, [mr(1, `Probiere: Mit 1 Zahl aus A ist P(A ∩ B) = 1/${n}. Vergleiche mit dem Produkt.`, 1), mr(3, "Dann gehören alle Zahlen von B zu A. Vergleiche mit dem Produkt.", 1)], { width: 4, signed: false, decimal: true }))],
        "Wie groß ist P(A ∩ B) bei Unabhängigkeit?",
        `Berechne P(A) · P(B). Das ist der Anteil von A ∩ B unter allen ${n} Zahlen.`, [
          W("Bedingung", "Unabhängig heißt, dass das Produkt stimmt.", `P(A\\cap B)=\\frac{${h}}{${n}}\\cdot \\frac{3}{${n}}=\\frac{3}{${2 * n}}`),
          W("Anzahl", `Mal ${n} Zahlen.`, `\\frac{3}{${2 * n}}\\cdot ${n}=1{,}5`),
          wl("Geht nicht", "1,5 Zahlen gibt es nicht. Mit 3 Augenzahlen gibt es also kein solches B."),
        ]);
      const s2 = S("Welche dieser Ereignisse B sind von A unabhängig? Tippe alle an.",
        [wuerfelText(n, ev.name), welcheB(rng, n, A)],
        "Schreibe die Zahlen von A auf. Wie viele davon liegen in jedem B?", "Unabhängig heißt: Der Anteil von A innerhalb von B ist so groß wie der Anteil von A an allen Zahlen.", [
          wl("Zahlen von A", `A = {${liste(A)}}.`),
          W("Anteil von A", "Diesen Anteil muss auch B haben.", `\\frac{${h}}{${n}}=\\frac{1}{2}`),
          wl("Prüfen", "Passend ist jedes B, bei dem genau die Hälfte der Zahlen in A liegt, egal wie groß B ist."),
        ]);
      return { steps: [s0, s1, s2] };
    }
    if (level === 2) {
      const { n, ev, A, k, ov } = retry(() => {
        const n = pick(rng, [12, 16, 18, 20]), ev = pick(rng, EREIGNISSE(n)), A = zahlen(n, ev.f), k = pick(rng, [3, 4, 5, 6, 8, 9]);
        const ov = (A.length * k) / n;
        return Number.isInteger(ov) && ov >= 1 && k - ov <= 6 && ov <= 3 ? { n, ev, A, k, ov } : null;
      });
      const s0 = vermute(`Beim Würfel mit ${n} Zahlen soll B genau ${k} Zahlen haben. Gibt es ein solches B, das von A unabhängig ist?`, ["Ja, es gibt eins.", "Nein, das geht nicht."], "Denke an das Produkt P(A) · P(B).", [wuerfelText(n, ev.name)]);
      const s1 = S(`Wie viele der ${k} Zahlen von B müssen zu A gehören?`, [wuerfelText(n, ev.name), text("Anzahl aus A ", N(ov, [mr(k / 2, "Die Hälfte aus A ist nur richtig, wenn A die Hälfte aller Zahlen enthält. Rechne mit P(A).", 1)].filter((m) => m.value !== ov), { width: 3, signed: false }))],
        "Welcher Anteil aller Zahlen ist A? Welchen Anteil von B muss A dann haben?",
        "Bei Unabhängigkeit ist der Anteil von A innerhalb von B genauso groß wie der Anteil von A an allen Zahlen.", [
          zuA(n, A, k),
          W("Anzahl aus A", `Mal ${n} gerechnet.`, `\\frac{${A.length}}{${n}}\\cdot ${k}=${ov}`),
        ]);
      const s2 = S("Welche dieser Ereignisse B sind von A unabhängig? Tippe alle an. Die Größe von B darf jetzt verschieden sein.", [wuerfelText(n, ev.name), welcheB(rng, n, A)],
        "Schreibe zuerst auf, welche Zahlen zu A gehören.", "Zähle bei jedem B, wie viele Zahlen in A liegen. Vergleiche den Anteil mit dem Anteil von A an allen Zahlen.", [
          wl("Zahlen von A", `A = {${liste(A)}}.`),
          W("Anteil von A", "Diesen Anteil muss auch B haben.", `\\frac{${A.length}}{${n}}`),
        ]);
      return { steps: [s0, s1, s2] };
    }
    // Die Größe von A teilt n nicht: erst der größte gemeinsame Teiler entscheidet
    const { n, ev, A, m } = retry(() => {
      const n = pick(rng, [12, 16, 18, 20]), m = randInt(rng, 3, n - 2), t = ggt(m, n);
      if (t <= 1 || t >= m || n / t > 6) return null;
      const ev = pick(rng, [{ name: `eine Zahl kleiner oder gleich ${m}`, f: (x: number) => x <= m }, { name: `eine Zahl größer als ${n - m}`, f: (x: number) => x > n - m }]);
      return { n, ev, A: zahlen(n, ev.f), m };
    });
    const g = ggt(m, n), kmin = n / g, anz = g - 1;
    const prim = pick(rng, [7, 11, 13]), am = randInt(rng, 2, prim - 2);
    const s1 = S(`Wie klein kann ein Ereignis B sein, das von A unabhängig ist? B soll mindestens eine Zahl enthalten, aber nicht alle ${n}. Gib die kleinste Größe von B an und wie viele verschiedene Größen möglich sind.`,
      [wuerfelText(n, ev.name), text("kleinste Größe ", N(kmin, [mr(1, "Eine einzelne Zahl gehört ganz zu A oder gar nicht. Prüfe das Produkt.", 0)].filter((x) => x.value !== kmin), { width: 3, signed: false })),
        text("Anzahl der möglichen Größen ", N(anz, anz !== n - 1 ? [mr(n - 1, "Nicht jede Größe geht. Die Zahl aus A in B muss ganz sein.", 1)] : [], { width: 3, signed: false }))],
      `A hat ${m} von ${n} Zahlen. Wann ist ${m} mal (Größe von B) durch ${n} teilbar?`,
      "In B müssen P(A) · |B| Zahlen aus A liegen. Das muss eine ganze Zahl sein. Schreibe die Größen 1, 2, 3, … nacheinander auf.", [
        W("Ganze Zahl", "Die Zahl der Zahlen aus A in B muss ganz sein.", `\\frac{${m}}{${n}}\\cdot |B|\\ \\text{ganz}`),
        wl("Größen", `Das ist der Fall, wenn die Größe von B ein Vielfaches von ${kmin} ist. Unter ${n} sind das ${anz} Größen.`),
      ]);
    const s2 = S("Welche dieser Ereignisse B sind von A unabhängig? Tippe alle an.", [wuerfelText(n, ev.name), welcheB(rng, n, A)],
      "Welcher Anteil aller Zahlen gehört zu A? Kürze den Bruch.", "Zähle bei jedem B, wie viele Zahlen in A liegen. Der Anteil muss derselbe sein wie bei allen Zahlen.", [
        wl("Zahlen von A", `A = {${liste(A)}}.`),
        W("Anteil von A", "Diesen Anteil muss auch B haben.", `\\frac{${m}}{${n}}=\\frac{${m / g}}{${kmin}}`),
      ]);
    const s3 = S(`Ein Glücksrad hat ${prim} gleich große Felder. A bedeutet: Es erscheint eines von ${am} bestimmten Feldern. B soll mindestens 1 und höchstens ${prim - 1} Felder haben. Für wie viele dieser Größen kann B von A unabhängig sein?`,
      [text("Anzahl ", N(0, [mr(1, "Prüfe für eine Größe k, ob der Anteil von A mal k ganz sein kann.", 0), mr(prim - 1, "Bei vielen Größen wäre die Zahl der Felder aus A keine ganze Zahl.", 0)], { width: 3, signed: false }))],
      `Wann ist ${am} mal k durch ${prim} teilbar?`,
      `${prim} ist eine Primzahl. Kann ${am} mal k durch ${prim} teilbar sein, wenn k kleiner als ${prim} ist?`, [
        W("Ganze Zahl", "Die Zahl der Felder aus A in B müsste ganz sein.", `\\frac{${am}}{${prim}}\\cdot k`),
        wl("Primzahl", `${prim} teilt weder ${am} noch eine Größe k unter ${prim}. Deshalb gibt es keine passende Größe: Nur das leere und das sichere Ereignis sind unabhängig.`),
      ]);
    return { steps: [s1, s2, s3] };
  };
}

// ===========================================================================
// knobel-geburtstag: Geburtstagsparadox

const pAllDiff = (d: number, n: number): number => { let p = 1; for (let i = 0; i < n; i++) p *= (d - i) / d; return p; };
/** kleinste Personenzahl, bei der P(mindestens zwei gleich) über der Schwelle liegt */
const minPeople = (d: number, thr: number): number => { let n = 1; while (1 - pAllDiff(d, n) <= thr) n++; return n; };

const perz = (v: number) => `${fm(v * 100, 1)} %`;
const paare = (n: number) => (n * (n - 1)) / 2;
const OPT = (xs: number[]) => [...new Set(xs)].sort((x, y) => x - y).map((x) => `${x} Personen`);

/** Kurve: Wahrscheinlichkeit für zwei gleiche Geburtstage je Gruppengröße (365 Tage) */
const kurve = (nMax: number): Content => ({
  t: "coord", xMax: nMax, yMax: 100, xStep: 5, yStep: 10, xLabelEvery: 10, yLabelEvery: 20, xLabel: "Personen", yLabel: "%",
  lines: [{ points: Array.from({ length: nMax }, (_, i) => [i + 1, Math.round((1 - pAllDiff(365, i + 1)) * 1000) / 10] as [number, number]), color: "accent" }],
  hlines: [{ y: 50, label: "50 %" }],
});

/** Paare-Frage als Auswahl (Begründung) */
const warumPaare = (rng: Rng, n: number): Content => poolChoice(rng, [`Verglichen werden Paare von Personen, und ${n} Personen bilden schon ${paare(n)} verschiedene Paare.`], [
  { text: "Geburtstage häufen sich in bestimmten Monaten, darum stimmen viele von ihnen überein.", message: "Hier ist jeder Tag gleich wahrscheinlich. Die Häufung entsteht nicht durch bevorzugte Tage." },
  { text: "Jede neue Person hat eine gleich große Chance, sodass die Wahrscheinlichkeit gleichmäßig wächst.", message: "Die Kurve wächst nicht gleichmäßig. Zähle, wie viele neue Vergleiche jede Person bringt." },
  { text: "Die Rechnung mit dem Gegenereignis rundet nach oben und überschätzt darum die Chance.", message: "Das Gegenereignis liefert den genauen Wert. Schau auf die Zahl der Vergleiche." },
  { text: "Eine Gruppe braucht nur halb so viele Personen wie das Jahr Tage hat, dann ist die Chance groß.", message: "Das Ergebnis liegt viel darunter. Zähle die Vergleiche statt der Personen." },
]);

function geburtstagGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    if (level === 1) {
      const d = pick(rng, [6, 7, 8, 9, 10, 11, 12, 14, 16]);
      const n = minPeople(d, 0.5);
      const place = pick(rng, ["Auf einem Planeten", "Auf einer Insel", "In einem Märchenreich"]);
      const intro = text(`${place} hat das Jahr nur ${d} Tage. Jede Person hat mit gleicher Wahrscheinlichkeit an jedem Tag Geburtstag.`);
      const s0 = vermute(`Wie viele Personen braucht es, damit es wahrscheinlicher ist als nicht, dass zwei am selben Tag Geburtstag haben?`, OPT([n, Math.max(n + 1, Math.ceil(d / 2) + 1), d]), "Bei wie vielen Personen stimmen sicher zwei überein?", [intro]);
      const prod = `\\frac{${d - 1}}{${d}}\\cdot \\frac{${d - 2}}{${d}}`;
      const s1 = S("Wie wahrscheinlich ist es, dass bei 3 Personen mindestens zwei am selben Tag Geburtstag haben? Runde auf eine Dezimale.",
        [intro, text("Wahrscheinlichkeit ", N((1 - pAllDiff(d, 3)) * 100, [mr(Math.round(pAllDiff(d, 3) * 1000) / 10, "Das ist die Wahrscheinlichkeit, dass alle verschieden sind. Gefragt ist das Gegenteil davon.", 1)], { width: 4, signed: false, decimal: true, round: 1 }), " %")],
        "Rechne mit dem Gegenereignis: alle haben an verschiedenen Tagen Geburtstag.",
        "Die erste Person hat keine Einschränkung. Wie viele Tage bleiben für die zweite und die dritte?", [
          W("Gegenereignis", "Alle drei haben an verschiedenen Tagen Geburtstag.", `P(\\text{alle verschieden})=${prod}`),
          W("Ergebnis", "Von 1 abziehen.", `P=1-${tn(Math.round(pAllDiff(d, 3) * 10000) / 10000)}\\approx ${tn(Math.round((1 - pAllDiff(d, 3)) * 1000) / 1000)}`),
        ]);
      const s2 = S("Wie viele Personen müssen mindestens in der Gruppe sein, damit mindestens zwei gleiche Geburtstage wahrscheinlicher sind als nicht?",
        [intro, text("kleinste Zahl ", N(n, [mr(n - 1, `Bei ${n - 1} Personen sind es erst ${perz(1 - pAllDiff(d, n - 1))}. Das ist noch nicht mehr als 50 %.`, 1), mr(n + 1, "Es geht auch mit weniger. Gesucht ist die kleinste Zahl.", 1)], { width: 3, signed: false }), " Personen")],
        "Nimm eine Person mehr. Wie ändert sich die Wahrscheinlichkeit, dass alle verschieden sind?",
        "Multipliziere mit dem nächsten Bruch, bis die Wahrscheinlichkeit für „alle verschieden“ unter 50 % fällt.", [
          W("Rechenweg", "Mit jeder Person kommt ein Faktor dazu.", `P(\\text{alle verschieden})=\\frac{${d}}{${d}}\\cdot \\frac{${d - 1}}{${d}}\\cdot \\ldots`),
          wl("Ergebnis", `Bei ${n - 1} Personen sind es ${perz(1 - pAllDiff(d, n - 1))}, bei ${n} Personen ${perz(1 - pAllDiff(d, n))}.`),
        ]);
      const s3 = S("Vergleiche mit deiner Vermutung. Warum reichen so wenige Personen?", [warumPaare(rng, n)],
        `Wie viele Paare kann man aus ${n} Personen bilden?`, "Jedes Paar könnte am selben Tag Geburtstag haben. Wie schnell wächst die Zahl der Paare?", [
          wl("Paare", `Bei ${n} Personen gibt es ${n} · ${n - 1} : 2 = ${paare(n)} Paare. Jedes Paar kann übereinstimmen.`),
        ]);
      return { steps: [s0, s1, s2, s3] };
    }
    const jahr = text("Ein Jahr hat 365 Tage. Jede Person hat mit gleicher Wahrscheinlichkeit an jedem Tag Geburtstag, Schaltjahre bleiben unberücksichtigt.");
    if (level === 2) {
      const thr = pick(rng, [0.25, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.99]);
      const n = minPeople(365, thr), n0 = n - randInt(rng, 2, 4);
      const s0 = vermute(`Wie viele Personen braucht es, damit zwei am selben Tag Geburtstag haben, mit einer Wahrscheinlichkeit von mehr als ${fm(thr * 100, 0)} %?`, OPT([n, 100, 183, Math.round(365 * thr)]), "Bedenke: 366 Personen wären ganz sicher.", [jahr]);
      const p0 = Math.round(pAllDiff(365, n0) * 10000) / 10000;
      const s1 = S(`Für ${n0} Personen ist schon bekannt, dass alle mit der Wahrscheinlichkeit ${fm(p0, 4)} verschieden sind. Rechne weiter: Ab wie vielen Personen ist die Wahrscheinlichkeit für zwei gleiche Geburtstage größer als ${fm(thr * 100, 0)} %?`,
        [jahr, text("kleinste Zahl ", N(n, [mr(n - 1, `Bei ${n - 1} Personen sind es erst ${perz(1 - pAllDiff(365, n - 1))}.`, 1), mr(n + 1, "Es geht auch mit weniger. Gesucht ist die kleinste Zahl.", 1)], { width: 3, signed: false }), " Personen")],
        "Welcher Faktor kommt mit der nächsten Person dazu?", `Die nächste Person hat noch 365 − ${n0} freie Tage. Multipliziere und vergleiche mit ${fm(1 - thr, 2)}.`, [
          W("Nächster Faktor", "Mit jeder Person wird die Zahl der freien Tage kleiner.", `P_{${n0 + 1}}=${tn(p0)}\\cdot \\frac{${365 - n0}}{365}`),
          wl("Ergebnis", `Bei ${n - 1} Personen sind es ${perz(1 - pAllDiff(365, n - 1))}, bei ${n} Personen ${perz(1 - pAllDiff(365, n))}.`),
        ]);
      const s2 = S(`Wie viele Paare von Personen gibt es bei ${n} Personen?`, [text("Anzahl Paare ", N(paare(n), [mr(n * n, "Ein Paar aus derselben Person zählt nicht, und A mit B ist dasselbe Paar wie B mit A.", 0), mr(n * (n - 1), "Jedes Paar hast du doppelt gezählt.", 0)], { width: 5, signed: false }))],
        "Jede Person kann mit jeder anderen ein Paar bilden.", "Zähle, wie viele Partner jede Person hat, und überlege, wie oft dabei jedes Paar vorkommt.", [
          W("Paare", "Jede Person hat n − 1 Partner, jedes Paar wird dabei zweimal gezählt.", `\\frac{${n}\\cdot ${n - 1}}{2}=${paare(n)}`),
        ]);
      const s3 = S("Vergleiche mit deiner Vermutung. Warum reichen so wenige Personen?", [kurve(60), warumPaare(rng, n)],
        `Wie viele Vergleiche gibt es bei ${n} Personen?`, "Jedes Paar könnte am selben Tag Geburtstag haben.", [
          wl("Paare", `Bei ${n} Personen gibt es ${paare(n)} Paare. Jedes Paar kann übereinstimmen, darum wächst die Wahrscheinlichkeit schnell.`),
        ]);
      return { steps: [s0, s1, s2, s3] };
    }
    const d = pick(rng, [365, 365, 365, 100, 150, 200, 250, 300, 500, 700, 1000]);
    const nAny = minPeople(d, 0.5);
    const nSelf = Math.ceil(Math.log(0.5) / Math.log(1 - 1 / d));
    const intro = text(d === 365 ? "Ein Jahr hat 365 Tage. Jeder Tag ist als Geburtstag gleich wahrscheinlich." : `Auf einem Planeten hat das Jahr ${d} Tage. Jeder Tag ist als Geburtstag gleich wahrscheinlich.`);
    const s0 = vermute(`Schon bei ${nAny} Personen haben mit mehr als 50 % Wahrscheinlichkeit zwei am selben Tag Geburtstag. Wie viele andere Personen braucht es, damit mit mehr als 50 % jemand am selben Tag wie du Geburtstag hat?`, OPT([nAny, Math.round(d / 2), nSelf, d]), "Jetzt ist ein bestimmter Tag festgelegt.", [intro]);
    const s1 = S("Berechne die kleinste Zahl anderer Personen, bei der das mit mehr als 50 % passiert.",
      [intro, text("kleinste Zahl ", N(nSelf, [mr(nAny, "Das gilt für irgendein Paar. Jetzt zählt nur dein eigener Geburtstag.", 0), mr(Math.round(d / 2), "Die Hälfte der Tage reicht nicht, weil manche Personen denselben Tag haben.", 0), mr(nSelf - 1, "Mit dieser Zahl sind es noch nicht mehr als 50 %.", 0)].filter((x) => x.value !== nSelf), { width: 4, signed: false }), " Personen")],
      "Wie wahrscheinlich ist es, dass eine andere Person nicht an deinem Tag Geburtstag hat?", "Löse (Wahrscheinlichkeit für „nicht an deinem Tag“) hoch n ist kleiner als 0,5 mit dem Logarithmus.", [
        W("Gegenereignis", "Keine der n anderen Personen hat an deinem Tag Geburtstag.", `\\left(\\frac{${d - 1}}{${d}}\\right)^{n}<0{,}5`),
        W("Logarithmus", "Der Logarithmus holt n aus dem Exponenten.", `n>\\frac{\\ln 0{,}5}{\\ln \\frac{${d - 1}}{${d}}}\\approx ${tn(Math.round((Math.log(0.5) / Math.log(1 - 1 / d)) * 10) / 10)}`),
        wl("Ergebnis", `Man braucht ${nSelf} andere Personen.`),
      ]);
    const s2 = S(`Wie viele Paare von Personen gibt es in einer Gruppe von ${nAny} Personen?`, [text("Anzahl Paare ", N(paare(nAny), [mr(nAny * (nAny - 1), "Jedes Paar hast du doppelt gezählt.", 0)], { width: 4, signed: false }))],
      "Jede Person bildet mit jeder anderen ein Paar.", "Zähle die Partner jeder Person. Wie oft kommt dabei jedes Paar vor?", [
        W("Paare", "Jedes Paar nur einmal.", `\\frac{${nAny}\\cdot ${nAny - 1}}{2}=${paare(nAny)}`),
      ]);
    const s3 = S(`Warum braucht man für deinen Tag ${nSelf} Personen, aber für irgendein Paar nur ${nAny}?`, [poolChoice(rng, ["Bei deinem Tag zählt nur jedes Paar mit dir, sonst zählen alle Paare der Gruppe."], [
      { text: "Bei deinem Tag ist jede Person weniger wahrscheinlich, weil du schon an einem Tag geboren bist.", message: "Jede Person hat für deinen Tag dieselbe Chance. Zähle, welche Paare zählen." },
      { text: "Bei irgendeinem Paar darf man einzelne Personen mehrfach zählen, bei dir nicht.", message: "Doppelt gezählt wird nicht. Vergleiche die Zahl der Paare, die überhaupt treffen können." },
      { text: "Bei deinem Tag muss der Treffer früher kommen, weil der Tag von Anfang an festliegt.", message: "Die Reihenfolge spielt keine Rolle. Vergleiche, wie viele Paare es jeweils gibt." },
      { text: "Bei irgendeinem Paar hilft die Häufung in manchen Monaten, bei dir aber nicht.", message: "Alle Tage sind gleich wahrscheinlich. Zähle stattdessen die Paare." },
    ])], "Welche Paare können bei deinem Tag zu einem Treffer führen?", "Mit dir bildet jede der anderen Personen genau ein Paar.", [
      wl("Paare", `Mit dir bildet jede der ${nSelf} Personen genau ein Paar, das sind ${nSelf} Vergleiche. In einer Gruppe von ${nAny} Personen gibt es schon ${paare(nAny)} Paare. Beide Zahlen sind ähnlich groß.`),
    ]);
    return { steps: [s0, s1, s2, s3] };
  };
}

export const knobelK12ZufallBlocks: BlockDef[] = [
  blk("knobel-fair-wuerfel", (l, r) => (l === 1 ? fairL1(r) : l === 2 ? fairL2(r) : fairL3(r))),
  blk("knobel-erwartung-gleich", (l, r) => (l === 1 ? gleichL(1)(r) : l === 2 ? gleichL(2)(r) : gleichL3(r))),
  blk("knobel-test-positiv", (l, r) => testGen(l as 1 | 2 | 3)(r)),
  blk("knobel-unabhaengig-tafel", (l, r) => unabGen(l as 1 | 2 | 3)(r)),
  blk("knobel-geburtstag", (l, r) => geburtstagGen(l as 1 | 2 | 3)(r)),
];
