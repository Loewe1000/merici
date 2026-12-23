// Qualifikationsphase · Kapitel 3 · Knobeln und Spielen (fakultativ): Knobelaufgaben zur Integralrechnung.
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Nur vorhandene Formate: Zahlenlücken (auch mit Bedingung accept, distinct, sum),
// Auswahl im Satz und Tabelle, Koordinatensystem als Anzeige (Linienzug, Vielecke, Flächen unter Graphen).

import type { BlockDef, Content, Level, Rng } from "../types";
import {
  S, blk, fm, line, mr, mx, num, pick, pickOne, pt, randInt, retry, shuffle, text, tab, wl, N,
} from "./util-knobel-k12";
import { fitWin, windowForArea, areasFor, areaName } from "./util-k12-k3a";
import { rq } from "./util-k12-k2";

type Coord = Extract<Content, { t: "coord" }>;

// ===========================================================================
// knobel-qint-weg: Aus der Geschwindigkeit die Strecke

function weg(level: Level, rng: Rng): Draft0 {
  if (level === 1) return wegBremsen(rng);
  if (level === 2) return wegVorRueck(rng);
  return wegBeschleunigung(rng);
}
type Draft0 = ReturnType<typeof wegBremsen>;

function wegBremsen(rng: Rng) {
  const v = pick(rng, [4, 8, 12]);
  const { t1, tm, t3 } = retry(() => {
    const a = pick(rng, [2, 3, 4, 5]), b = pick(rng, [3, 4, 5, 6]), c = pick(rng, [2, 3, 4, 5]);
    return a !== c && a !== b && c !== b ? { t1: a, tm: b, t3: c } : null;
  });
  const T2 = t1 + tm, T3 = T2 + t3;
  const A1 = (v * t1) / 2, A2 = v * tm, A3 = (v * t3) / 2;
  const total = A1 + A2 + A3;
  const win = fitWin({ x0: 0, x1: T3, y0: 0, y1: v });
  const pic: Coord = {
    t: "coord", ...win, xLabel: "t in s", yLabel: "v in m/s",
    lines: [{ points: [[0, 0], [t1, v], [T2, v], [T3, 0]] }],
    polygons: [
      { points: [[0, 0], [t1, v], [t1, 0]], label: areaName(1) },
      { points: [[t1, 0], [t1, v], [T2, v], [T2, 0]], label: areaName(2) },
      { points: [[T2, 0], [T2, v], [T3, 0]], label: areaName(3) },
    ],
  };
  const tri = (a: number, base: number) => mr(a * base, "So groß wäre das Rechteck mit denselben Seiten. Das Dreieck ist nur halb so groß wie dieses Rechteck.", 0);
  const intro = [text("Ein Zug beschleunigt gleichmäßig, fährt dann mit gleichbleibender Geschwindigkeit und bremst gleichmäßig bis zum Stillstand. Das Bild zeigt die Geschwindigkeit. Die Fläche zwischen Graph und Zeitachse ist der zurückgelegte Weg."), pic];
  const s1 = S("Berechne die Wege in den drei Abschnitten.",
    [line(`${areaName(1)} (Beschleunigen): `, N(A1, [tri(v, t1)], { unit: "m", width: 4 })),
      line(`${areaName(2)} (gleichbleibend): `, N(A2, [mr(v + tm, "Die Fläche eines Rechtecks ist Länge mal Breite, nicht die Summe.", 1)], { unit: "m", width: 4 })),
      line(`${areaName(3)} (Bremsen): `, N(A3, [tri(v, t3)], { unit: "m", width: 4 }))],
    "Welche Form hat die Fläche in jedem Abschnitt? Was musst du dafür aus dem Bild ablesen, und wie groß ist die Fläche dieser Form?",
    "Welche zwei Größen aus dem Bild brauchst du für die Fläche eines Dreiecks, und wie verknüpfst du sie?",
    [
      wl("Fläche ist Weg", "Der Weg in einem Zeitabschnitt ist die Fläche zwischen dem Graphen und der Zeitachse."),
      wl("Dreiecke", "Beim Beschleunigen und Bremsen ist die Fläche ein Dreieck: Grundseite mal Höhe geteilt durch 2.", undefined, [`${areaName(1)} = ${t1} · ${v} : 2 = ${A1}`, `${areaName(3)} = ${t3} · ${v} : 2 = ${A3}`]),
      wl("Rechteck", `Bei gleichbleibender Geschwindigkeit ist die Fläche ein Rechteck: Dauer mal Geschwindigkeit.`, undefined, [`${areaName(2)} = ${tm} · ${v} = ${A2}`]),
    ]);
  const s2 = S("Wie lang ist der gesamte Weg?",
    [line("Weg: ", N(total, [mr(rq((A1 + A3) / 2 + A2), "Prüfe, ob du die Dreiecke vollständig dazugezählt hast.", 0), mr(A1 + A2, "Es fehlt noch ein Abschnitt.", 0)], { unit: "m", width: 4 }))],
    "Welche Wege müssen zusammen gerechnet werden?",
    `Die drei Abschnitte folgen aufeinander: Beschleunigen, gleichbleibend, Bremsen. Addiere ihre Wege.`,
    [wl("Gesamtweg", "Die Wege der drei Abschnitte werden addiert.", undefined, [`${A1} + ${A2} + ${A3} = ${total}`])]);
  const half = A3 / 2;
  const saved = A3 - half;
  const s3 = S(`Der Lokführer bremst jetzt doppelt so stark: Das Bremsen dauert nur ${fm(t3 / 2)} s statt ${t3} s. Um wie viel Meter wird der Weg dadurch kürzer?`,
    [line("Der Weg wird kürzer um ", N(saved, [mr(half, "Das ist der neue Bremsweg. Gefragt ist, um wie viel er kürzer wird.", 2), mr(A3, "Das ist der alte Bremsweg. Wie groß ist die Fläche bei der kürzeren Bremszeit?", 2)], { unit: "m", width: 4 }))],
    "Wie ändert sich die Fläche des Bremsdreiecks, wenn seine Grundseite halb so lang ist und die Höhe gleich bleibt?",
    "Welche Größen des Bremsdreiecks ändern sich, welche bleiben gleich? Wie wirkt das auf die Fläche?",
    [
      wl("Neuer Bremsweg", `Das Dreieck hat nur noch die halbe Grundseite, also auch die halbe Fläche.`, undefined, [`${fm(t3 / 2)} · ${v} : 2 = ${fm(half)}`]),
      wl("Unterschied", "Der Weg wird um den Unterschied der beiden Bremswege kürzer.", undefined, [`${A3} − ${fm(half)} = ${fm(saved)}`]),
    ]);
  return { intro, steps: [s1, s2, s3] };
}

/** vorwärts und rückwärts: Bilanz und Gesamtweg */
function wegVorRueck(rng: Rng) {
  const b1 = pick(rng, [4, 6, 8]);
  const b2 = pick(rng, [2, 4, 6]);
  const vv = pick(rng, [2, 3, 4, 5, 6]);
  const ww = retry(() => { const w = pick(rng, [2, 3, 4, 5, 6]); return w * b2 !== vv * b1 ? w : null; });
  const A1 = (vv * b1) / 2, A2 = (ww * b2) / 2;
  if (!Number.isInteger(A1) || !Number.isInteger(A2)) throw new Error("nicht ganzzahlig");
  const T1 = b1, T2 = b1 + b2;
  const win = fitWin({ x0: 0, x1: T2, y0: -ww, y1: vv });
  const pic: Coord = {
    t: "coord", ...win, xLabel: "t in s", yLabel: "v in m/s",
    lines: [{ points: [[0, 0], [T1 / 2, vv], [T1, 0], [T1 + b2 / 2, -ww], [T2, 0]] }],
    polygons: [
      { points: [[0, 0], [T1 / 2, vv], [T1, 0]], label: areaName(1) },
      { points: [[T1, 0], [T1 + b2 / 2, -ww], [T2, 0]], label: areaName(2), fill: "coral", hatch: "coral", color: "coral" },
    ],
  };
  const net = A1 - A2;
  const total = A1 + A2;
  const intro = [text("Ein ferngesteuerter Wagen fährt auf einer geraden Schiene erst vorwärts und dann rückwärts. Das Bild zeigt seine Geschwindigkeit. Unterhalb der Zeitachse fährt er rückwärts."), pic];
  const s1 = S("Berechne die beiden Dreiecksflächen als Beträge.",
    [line(`${areaName(1)} (vorwärts): `, N(A1, [mr(vv * b1, "So groß wäre das Rechteck mit denselben Seiten. Das Dreieck ist halb so groß.", 0)], { unit: "m", width: 4 })),
      line(`${areaName(2)} (rückwärts): `, N(A2, [mr(ww * b2, "So groß wäre das Rechteck mit denselben Seiten. Das Dreieck ist halb so groß.", 0), mr(-A2, "Eine Fläche ist als Betrag positiv. Gefragt ist hier der Betrag.", 0)].filter((m) => m.value !== A2), { unit: "m", width: 4 }))],
    "Beide Flächen sind Dreiecke. Lies Grundseite und Höhe aus dem Bild ab.",
    "Welche zwei Größen aus dem Bild brauchst du für die Fläche eines Dreiecks, und wie verknüpfst du sie?",
    [
      wl("Beträge der Flächen", "Auch unterhalb der Zeitachse ist die Fläche ein Weg, den der Wagen zurücklegt. Als Fläche zählt zunächst der Betrag."),
      wl("Dreiecke", "Grundseite mal Höhe geteilt durch 2.", undefined, [`${areaName(1)} = ${b1} · ${vv} : 2 = ${A1}`, `${areaName(2)} = ${b2} · ${ww} : 2 = ${A2}`]),
    ]);
  const s2 = S("Wo ist der Wagen am Ende, vom Startpunkt aus gesehen? Vorwärts zählt positiv, rückwärts negativ.",
    [line("Position: ", N(net, [mr(total, "Das wäre die Summe der Wege. Rückwärts fahren bringt den Wagen aber zurück zum Start.", 1), mr(-net, "Prüfe das Vorzeichen: War der Weg vorwärts größer oder der Weg rückwärts?", 1)].filter((m) => m.value !== net), { unit: "m", width: 4 }))],
    "Rückwärts fahren verringert die Entfernung vom Start. Was musst du mit den beiden Flächen rechnen?",
    `Der Wagen fährt zuerst ${A1} m vorwärts. Was passiert danach mit seiner Position?`,
    [wl("Bilanz", "Die Position ergibt sich aus Vorwärtsweg minus Rückwärtsweg. Das ist das Integral der Geschwindigkeit, bei dem die Fläche unter der Zeitachse negativ zählt.", undefined, [`${A1} − ${A2} = ${fm(net)}`])]);
  const s3 = S("Wie viele Meter ist der Wagen insgesamt gefahren?",
    [line("Gefahrene Strecke: ", N(total, [mr(net, "Das ist die Position am Ende. Die gefahrene Strecke zählt beide Fahrtrichtungen.", 2)].filter((m) => m.value !== total), { unit: "m", width: 4 }))],
    "Die Strecke zählt jeden Meter, den der Wagen gefahren ist, egal in welche Richtung.",
    "Addiere die Beträge der beiden Flächen.",
    [wl("Strecke", "Hier zählt jede Fläche mit ihrem Betrag.", undefined, [`${A1} + ${A2} = ${total}`])]);
  const s4 = S("Warum sind Position und gefahrene Strecke verschieden?",
    [pickOne(rng, "Bei der Position zählt rückwärts negativ, bei der Strecke zählt jeder Weg positiv.", [["Die gefahrene Strecke ist kleiner als die Position, weil beim Rückwärtsfahren Strecke wegfällt.", "Die gefahrene Strecke ist hier größer als die Position. Rechne beide Zahlen noch einmal an."],
      ["Position und Strecke sind verschieden, weil der Wagen rückwärts langsamer ist.", "Die Geschwindigkeit ändert nichts an der Zählweise. Es geht um das Vorzeichen der Flächen."]], 2)],
    "Was zählt bei der Position, wenn der Wagen rückwärts fährt?",
    "Vergleiche, wie du die zweite Fläche in Schritt 2 und in Schritt 3 gerechnet hast.",
    [wl("Unterschied", "Die Position ist das Integral: Flächen unterhalb der Zeitachse zählen negativ. Die gefahrene Strecke addiert die Beträge aller Flächen.")]);
  return { intro, steps: [s1, s2, s3, s4] };
}

/** Beschleunigung gegeben, Geschwindigkeit gesucht */
function wegBeschleunigung(rng: Rng) {
  const g = retry(() => {
    const d1 = pick(rng, [2, 3, 4]);
    const d2 = pick(rng, [2, 3, 4]);
    const d3 = pick(rng, [2, 3, 4]);
    const a1 = pick(rng, [2, 3, 4, 5]);
    const a2 = pick(rng, [1, 2]);
    const a3 = -pick(rng, [2, 3, 4]);
    const v0 = pick(rng, [0, 2, 4]);
    const vv = [v0, v0 + a1 * d1, v0 + a1 * d1 + a2 * d2, v0 + a1 * d1 + a2 * d2 + a3 * d3];
    if (vv[3] < 0 || vv[3] > vv[2]) return null;
    return { d1, d2, d3, a1, a2, a3, v0, vv };
  });
  const { d1, d2, d3, a1, a2, a3, v0, vv } = g;
  const T1 = d1, T2 = d1 + d2, T3 = d1 + d2 + d3;
  const win = fitWin({ x0: 0, x1: T3, y0: Math.min(a3, 0), y1: a1 });
  const pts: [number, number][] = [[0, a1], [T1, a1], [T1, a2], [T2, a2], [T2, a3], [T3, a3]];
  const pic: Coord = {
    t: "coord", ...win, xLabel: "t in s", yLabel: "a in m/s²",
    lines: [{ points: pts }],
    polygons: [
      { points: [[0, 0], [0, a1], [T1, a1], [T1, 0]], label: areaName(1) },
      { points: [[T1, 0], [T1, a2], [T2, a2], [T2, 0]], label: areaName(2) },
      { points: [[T2, 0], [T2, a3], [T3, a3], [T3, 0]], label: areaName(3), fill: "coral", hatch: "coral", color: "coral" },
    ],
  };
  const intro = [text(`Ein Auto startet mit der Geschwindigkeit ${fm(v0)} m/s. Das Bild zeigt seine Beschleunigung a. Wenn a positiv ist, wird das Auto schneller, wenn a negativ ist, wird es langsamer. Die Fläche zwischen Graph und Zeitachse ist die Änderung der Geschwindigkeit.`), pic];
  const mkGap = (val: number, others: number[], row: number) => N(val, others.filter((o) => o !== val).map((o) => mr(o, "Diese Geschwindigkeit gehört zu einer anderen Zeit. Die Geschwindigkeit ändert sich um die Fläche des jeweiligen Abschnitts.", row)), { unit: "m/s", width: 4 });
  const s1 = S("Wie schnell ist das Auto nach jedem Abschnitt?",
    [line(`v nach ${T1} s: `, mkGap(vv[1], [vv[0], vv[2], vv[3]], 1)), line(`v nach ${T2} s: `, mkGap(vv[2], [vv[1], vv[3]], 1)), line(`v nach ${T3} s: `, mkGap(vv[3], [vv[2]], 1))],
    "Wie ändert sich die Geschwindigkeit in einem Abschnitt? Welche Fläche gehört dazu, und wie rechnest du sie aus?",
    "Wie ändert sich die Geschwindigkeit in einem Abschnitt mit gleichbleibendem a? Mit welcher Geschwindigkeit beginnt der nächste Abschnitt?",
    [
      wl("Fläche ist Änderung", "Die Fläche unter dem a-t-Graphen ist die Änderung der Geschwindigkeit. Unter der Zeitachse ist sie negativ."),
      wl("Abschnitt für Abschnitt", "Zur Geschwindigkeit am Anfang des Abschnitts kommt Beschleunigung mal Dauer dazu.", undefined, [
        `v(${T1}) = ${fm(v0)} + ${d1} · ${fm(a1)} = ${fm(vv[1])}`,
        `v(${T2}) = ${fm(vv[1])} + ${d2} · ${fm(a2)} = ${fm(vv[2])}`,
        `v(${T3}) = ${fm(vv[2])} + ${d3} · ${pt(a3)} = ${fm(vv[3])}`,
      ]),
    ]);
  const s2 = S("Zu welchem Zeitpunkt (in s) ist das Auto am schnellsten?",
    [line("t = ", N(T2, [
      mr(T1, "Danach ist a immer noch positiv, das Auto wird also noch schneller.", 1),
      mr(T3, "Zum Schluss ist das Auto langsamer als zuvor, weil a negativ war.", 1),
    ], { unit: "s", width: 3 }))],
    "Wann hört das Schnellerwerden auf, und wann beginnt das Langsamerwerden?",
    "Schau auf das Vorzeichen von a. Wann wechselt es von positiv zu negativ?",
    [wl("Maximum der Geschwindigkeit", "Solange a positiv ist, wird das Auto schneller. Sobald a negativ ist, nimmt die Geschwindigkeit ab. Das Maximum liegt beim Wechsel.", undefined, [`t = ${T2} s`])]);
  const s3 = S("Warum liegt die größte Geschwindigkeit dort?",
    [pickOne(rng, "Davor ist a positiv und v steigt, danach ist a negativ und v sinkt.", [["Dort hat a seinen größten Wert, deshalb ist dort auch die Geschwindigkeit am größten.", "Der Wert von a sagt, wie stark sich v ändert, nicht wie groß v ist."],
      ["Dort ist a gleich 0, also ist auch v gleich 0.", "Wenn a gleich 0 ist, ändert sich v nicht. Es heißt nicht, dass v gleich 0 ist."]], 0)],
    "Was sagt das Vorzeichen von a über die Geschwindigkeit?",
    "Vergleiche die Geschwindigkeiten aus Schritt 1 vor und nach dem Wechsel von a.",
    [wl("Vorzeichen von a", "Positives a heißt: v steigt. Negatives a heißt: v sinkt. Beim Wechsel von positiv zu negativ liegt das Maximum.")]);
  return { intro, steps: [s1, s2, s3] };
}

// ===========================================================================
// knobel-qint-gleich: Gleiches Integral, ganz anderer Graph

function gleich(level: Level, rng: Rng) {
  const n = level === 1 ? 2 : level === 2 ? 3 : pick(rng, [4, 5]);
  const w = level === 1 ? pick(rng, [1, 2, 3]) : level === 2 ? pick(rng, [1, 2]) : pick(rng, [1, 2]);
  const m = level === 3 ? 0 : level === 1 ? pick(rng, [2, 3, 4, 5]) : pick(rng, [2, 3, 4]);
  const given = level === 3 ? pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]) : 0;
  const width = n * w;
  const I = m * width;
  const total = level === 3 ? -given : m * n;
  const gapsCount = level === 3 ? n - 1 : n;
  const accept = level === 3 ? `x != 0 and x != ${given} and x > -10 and x < 10` : "x > -10 and x < 10";
  const examples = retry(() => {
    // gapsCount verschiedene Zahlen mit Summe total (bei Stufe 3 alle ungleich 0 und ungleich given)
    const hs: number[] = [];
    let rest = total;
    for (let i = 0; i < gapsCount - 1; i++) { const v = randInt(rng, -6, 6); hs.push(v); rest -= v; }
    hs.push(rest);
    if (new Set(hs).size !== hs.length) return null;
    if (level === 3 && hs.some((h) => h === 0 || h === given)) return null;
    if (level < 3 && hs.every((h) => h === m)) return null;
    if (hs.some((h) => Math.abs(h) > 9)) return null;
    return hs;
  });
  const heights = level === 3 ? [given, ...examples] : examples;
  const win = fitWin({ x0: 0, x1: width, y0: Math.min(0, m), y1: Math.max(m, 1) });
  const pic: Coord | null = level === 3 ? null : {
    t: "coord", ...win, xLabel: "x", yLabel: "y",
    lines: [{ points: [[0, m], [width, m]] }],
    polygons: [{ points: [[0, 0], [0, m], [width, m], [width, 0]], label: fm(I) }],
  };
  const pieceText = Array.from({ length: n }, (_, i) => `von ${fm(i * w)} bis ${fm((i + 1) * w)}`).join(", ");
  const intro = level === 3
    ? [text(`Gesucht ist eine Treppenfunktion f auf dem Intervall von 0 bis ${fm(width)}. Sie besteht aus ${n} Stufen der Breite ${fm(w)}. Die erste Stufe hat die Höhe ${fm(given)}. Das Integral von f über das ganze Intervall soll 0 sein, und f soll nirgends 0 sein.`)]
    : [text(`Die konstante Funktion f(x) = ${fm(m)} hat auf dem Intervall von 0 bis ${fm(width)} das Integral ${fm(I)}. Gesucht ist eine andere Funktion mit demselben Integral: eine Treppenfunktion mit ${n} gleich breiten Stufen (${pieceText}), deren Höhen alle verschieden sind. Negative Höhen sind erlaubt.`), pic!];
  const sumInfo = { group: "h", total, message: `So passt das Integral nicht. Es ist die Summe aus Stufenbreite mal Höhe. Rechne mit deinen Höhen nach.` };
  const mkGap = (ex: number) => num(ex, [], { accept, distinct: "h", sum: sumInfo, width: 3, acceptMessage: level === 3 ? "Diese Höhe geht nicht: Sie darf nicht 0 sein und nicht gleich der Höhe der ersten Stufe. Wähle außerdem eine Zahl zwischen −9 und 9." : "Wähle eine Höhe zwischen −9 und 9." } as never);
  const gaps = examples.map((e, i) => [`${level === 3 ? i + 2 : i + 1}. Stufe: `, mkGap(e)] as const);
  const s1 = S(level === 3 ? `Wähle die Höhen der übrigen ${n - 1} Stufen zwischen −9 und 9. Alle Höhen sollen verschieden sein.` : `Wähle die Höhen der ${n} Stufen zwischen −9 und 9. Alle Höhen sollen verschieden sein.`,
    gaps.map(([lab, g]) => line(lab, g, " ")),
    `Das Integral ist die Summe der Flächen aller Stufen. Eine Stufe hat die Fläche Breite mal Höhe. Was muss deshalb für die Summe der Höhen gelten?`,
    level === 3 ? `Alle Stufen sind gleich breit. Wie groß muss die Summe aller ${n} Höhen sein, damit das Integral 0 ist? Wie viel bleibt für die übrigen Stufen?` : `Alle Stufen sind gleich breit. Wie groß muss die Summe der Höhen sein, damit alle Flächen zusammen ${fm(I)} ergeben?`,
    [
      wl("Integral als Summe", `Das Integral ist die Summe der Flächen: Stufenbreite ${fm(w)} mal Höhe, für jede Stufe.`),
      wl("Summe der Höhen", level === 3 ? `Alle Stufen sind gleich breit, die Breite ${fm(w)} lässt sich ausklammern. Für ein Integral von 0 muss die Summe der Höhen 0 sein.` : `Alle Stufen sind gleich breit. Die Summe der Höhen muss deshalb ${fm(I)} geteilt durch ${fm(w)} sein.`, undefined, [level === 3 ? `${fm(w)} · (${heights.map((h) => pt(h)).join(" + ")}) = 0` : `${fm(w)} · (${n === 2 ? "h₁ + h₂" : "h₁ + h₂ + h₃"}) = ${fm(I)}`]),
      wl("Beispiel", `Zum Beispiel passen die Höhen ${heights.map(fm).join(", ")}.`),
    ]);
  const s3 = S("Warum gibt es so viele verschiedene Funktionen mit demselben Integral?",
    [pickOne(rng, "Das Integral zählt nur die Summe der Flächenstücke mit Vorzeichen, nicht ihre Verteilung auf die Stufen.", [
      ["Das Integral hängt allein von den Grenzen des Intervalls ab, die Funktion spielt dabei keine Rolle.", "Die Funktion spielt eine Rolle: Ihre Flächenstücke bestimmen das Integral. Nur die Verteilung der Flächenstücke ist egal."],
      [level === 3 ? "Die Höhen müssen alle gleich sein, sonst kann das Integral nicht 0 sein." : "Die Höhen müssen alle gleich sein, sonst kann das Integral nicht denselben Wert wie bei der Konstanten haben.", "Du hast selbst Höhen gewählt, die verschieden waren, und das Integral stimmte."],
      level === 3
        ? ["Das Integral ist immer 0, wenn die Höhen alle verschieden sind.", "Das gilt nur, wenn die Summe der Flächen gleich ist. Du musstest die Summe der Höhen genau treffen."]
        : ["Nur die höchste Stufe bestimmt das Integral, die anderen Höhen sind egal.", "Jede Stufe liefert ein Flächenstück. Änderst du nur eine Höhe, ändert sich auch das Integral."],
    ], 1)],
    "Woraus setzt sich das Integral einer Treppenfunktion zusammen? Was passiert, wenn eine Höhe größer wird und eine andere kleiner?",
    "Vergleiche zwei verschiedene Lösungen: Was haben sie gemeinsam?",
    [wl("Verteilung egal", "Das Integral ist die Summe der (vorzeichenbehafteten) Flächen. Mehrere Verteilungen derselben Summe sind möglich.")]);
  return { intro, steps: [s1, s3] };
}

// ===========================================================================
// knobel-qint-bilanz: Flächenbilanz und Betrag

function bilanz(level: Level, rng: Rng) {
  // f(x) = c · x^n bzw. c · (x³ − a² x), punktsymmetrisch zum Ursprung; Intervall von −a bis a (sym) oder von 0 bis a
  const sym = rng() < 0.5;
  const cAbs = pick(rng, [1, 2, 3, 4]);
  const cs = sym ? pick(rng, [1, -1]) : level === 3 ? 1 : -1; // ohne Symmetrie: Integral von 0 bis a ist negativ
  const c = cs * cAbs;
  const cTex = c === 1 ? "" : c === -1 ? "-" : String(c);
  let fn: string, fTex: string, a: number;
  let intHalf: number; // Integral von 0 bis a (orientiert)
  if (level === 1) { a = pick(rng, [2, 3, 4, 5, 6]); fn = `${c}*x`; fTex = `${cTex}x`; intHalf = (c * a * a) / 2; }
  else if (level === 2) { a = pick(rng, [1, 2, 3, 4]); fn = `${c}*x^3`; fTex = `${cTex}x^{3}`; intHalf = (c * a ** 4) / 4; }
  else { a = pick(rng, [2, 3, 4]); fn = `${c}*(x^3-${a * a}*x)`; fTex = c === 1 ? `x^{3}-${a * a}x` : `${cTex}\\left(x^{3}-${a * a}x\\right)`; intHalf = c * (a ** 4 / 4 - (a * a * a * a) / 2); }
  const aH = Math.abs(intHalf);
  const lo = sym ? -a : 0;
  const total = sym ? 2 * aH : aH;
  const integral = sym ? 0 : intHalf;
  const f = (x: number) => (level === 1 ? c * x : level === 2 ? c * x ** 3 : c * (x ** 3 - a * a * x));
  const win = windowForArea({ fns: [f], from: -a, to: a, roots: level === 3 ? [-a, 0, a] : [0], cap: 40 });
  const pic: Coord = {
    t: "coord", ...win,
    graphs: [{ fn, label: "f" }],
    areas: sym ? [areasFor(fn, undefined, -a, 0), areasFor(fn, undefined, 0, a)] : level === 3 ? [areasFor(fn, undefined, 0, a)] : [areasFor(fn, undefined, 0, a)],
  };
  const introText = (tex: string) => text(`Gegeben ist die Funktion $f(x) = ${tex}$. Betrachtet wird das Intervall von ${fm(lo)} bis ${fm(a)}.`);
  // bei c = 1 ohne überflüssige Klammer; keyAs: Fingerabdruck wie mit Klammer
  const intro = [level === 3 && c === 1 ? { ...introText(fTex), keyAs: [introText(`\\left(${fTex}\\right)`)] } : introText(fTex), pic];
  const steps = [];
  const stamm = level === 1 ? "Die Stammfunktion von x ist x²/2." : level === 2 ? "Die Stammfunktion von x³ ist x⁴/4." : "Die Stammfunktion von x³ ist x⁴/4, die von x ist x²/2.";
  if (level === 3 && sym) {
    steps.push(S(`Berechne das Integral von f von 0 bis ${fm(a)}.`,
      [line(`Das Integral von 0 bis ${fm(a)} ist `, N(intHalf, [mr(-intHalf, `Prüfe das Vorzeichen. Wo liegt der Graph zwischen 0 und ${fm(a)}, oberhalb oder unterhalb der x-Achse?`, 0), mr(aH * 2, `Das ist der Betrag der ganzen Fläche. Hier ist nur das halbe Intervall von 0 bis ${fm(a)} gefragt.`, 0)].filter((m) => m.value !== intHalf), { width: 4 }), ".")],
      "Bestimme eine Stammfunktion von f und setze die Grenzen ein.",
      `${stamm} Setze ${fm(a)} und 0 ein.`,
      [wl("Stammfunktion", "Jede Potenz wird einzeln integriert.", undefined, [`F(x) = ${c === 1 ? `x⁴/4 − ${fm(a * a / 2)}x²` : `${c === -1 ? "−" : `${fm(c)} · `}(x⁴/4 − ${fm(a * a / 2)}x²)`}`]), wl("Grenzen einsetzen", `F(${fm(a)}) − F(0)`, undefined, [`${fm(intHalf)}`])]));
  }
  const first = `von ${fm(lo)} bis ${fm(a)}`;
  const intWrong = [
    ...(sym ? [mr(2 * aH, "Das wäre die Summe der Beträge der beiden Flächen. Das Integral zählt Flächen unter der x-Achse negativ.", 1), mr(aH, "Das ist die Fläche einer Seite. Wie verhält sich die andere Seite?", 1)] : [mr(aH, "Prüfe das Vorzeichen. Der Graph liegt zwischen 0 und " + fm(a) + " unterhalb der x-Achse.", 1)]),
  ];
  steps.push(S(`Berechne das Integral von f ${first}.`,
    [line("Das Integral ist ", N(integral, intWrong, { width: 4 }), ".")],
    sym ? "Schau auf das Bild: Welche Flächen liegen oberhalb, welche unterhalb der x-Achse? Wie verhalten sie sich zueinander?" : "Bestimme eine Stammfunktion von f und setze die Grenzen ein. Wo liegt der Graph, oberhalb oder unterhalb der x-Achse?",
    sym ? "Das Integral zählt Flächen oberhalb der x-Achse positiv und unterhalb negativ. Wie liegen die Flächen links und rechts von 0?" : `${stamm} Setze ${fm(a)} und 0 ein.`,
    sym
      ? [wl("Positiv und negativ", "Das Integral zählt Flächen oberhalb der x-Achse positiv und unterhalb negativ."), wl("Symmetrie", "Der Graph ist punktsymmetrisch zum Ursprung. Die Fläche links ist deshalb genauso groß wie rechts, aber mit entgegengesetztem Vorzeichen.", undefined, ["Integral = 0"])]
      : [wl("Stammfunktion und Grenzen", "Bilde eine Stammfunktion und setze die Grenzen ein.", undefined, [`Integral = ${fm(intHalf)}`]), wl("Vorzeichen", "Der Graph liegt zwischen 0 und " + fm(a) + " unterhalb der x-Achse, deshalb ist das Integral negativ.")]));
  steps.push(S(`Wie groß ist der Flächeninhalt zwischen dem Graphen und der x-Achse ${first}?`,
    [line("Der Flächeninhalt ist ", N(total, [mr(sym ? 0 : intHalf, sym ? "Das ist das Integral. Der Flächeninhalt zählt beide Flächen mit ihrem Betrag." : "Das ist das Integral mit Vorzeichen. Der Flächeninhalt zählt die Fläche mit ihrem Betrag.", 2), ...(sym ? [mr(aH, "Das ist nur eine der beiden Flächen. Es gibt noch eine zweite.", 2)] : [])].filter((m) => m.value !== total), { width: 4 }), ".")],
    "Der Flächeninhalt zählt jede Fläche mit ihrem Betrag. Welche Flächen gibt es?",
    sym ? `Rechne die eine Seite mit dem Integral von 0 bis ${fm(a)} (Betrag). Wie viele gleich große Flächen gibt es?` : "Der Flächeninhalt ist der Betrag des Integrals, wenn der Graph nur auf einer Seite der Achse liegt.",
    sym
      ? [wl("Eine Seite", `Das Integral von 0 bis ${fm(a)} ist ${fm(intHalf)}. Als Fläche zählt der Betrag.`, undefined, [`|${fm(intHalf)}| = ${fm(aH)}`]), wl("Beide Seiten", "Wegen der Symmetrie ist die andere Seite genauso groß.", undefined, [`2 · ${fm(aH)} = ${fm(2 * aH)}`])]
      : [wl("Betrag", "Der Graph liegt nur unterhalb der x-Achse. Der Flächeninhalt ist der Betrag des Integrals.", undefined, [`|${fm(intHalf)}| = ${fm(aH)}`])]));
  steps.push(S(sym ? "Warum ist das Integral 0, aber der Flächeninhalt nicht?" : "Warum ist das Integral negativ, der Flächeninhalt aber positiv?",
    [pickOne(rng, "Das Integral zählt Fläche unter der x-Achse negativ, der Flächeninhalt zählt sie immer positiv.", [
      ["Beim Integral wird die Fläche noch durch die Länge des Intervalls geteilt, beim Flächeninhalt nicht.", "Geteilt durch die Länge wird nur beim Mittelwert. Das Integral selbst ist eine Fläche mit Vorzeichen."],
      ["Der Flächeninhalt ist immer genau doppelt so groß wie das Integral, weil man beide Seiten zählt.", "Das stimmt nicht allgemein. Vergleiche deine beiden Ergebnisse."],
      ["Das Integral zählt nur die Fläche oberhalb der x-Achse, der Flächeninhalt zählt jede Fläche zweimal.", "Das Integral zählt auch Flächen unterhalb der x-Achse, nur mit negativem Vorzeichen."],
    ], steps.length)],
    "Vergleiche, wie die Flächen unter der x-Achse in beiden Rechnungen behandelt wurden.",
    "Welche beiden Zahlen hast du für Integral und Flächeninhalt bekommen? Was unterscheidet die Rechnungen?",
    [wl("Vorzeichen", "Das Integral addiert Flächen mit Vorzeichen: unter der x-Achse negativ. Der Flächeninhalt addiert die Beträge.")]));
  return { intro, steps };
}

// ===========================================================================
// knobel-qint-stamm: Extrempunkte einer Stammfunktion ablesen

type Kind = "hoch" | "tief" | "wende" | "terrasse" | "kein";
const NAME: Record<Kind, string> = { hoch: "einen Hochpunkt", tief: "einen Tiefpunkt", wende: "einen Wendepunkt", terrasse: "einen Terrassenpunkt", kein: "keinen besonderen Punkt" };

/** Art der Stelle x für F mit F′ = f: aus dem Verhalten von f (Nullstelle mit/ohne Vorzeichenwechsel, Extremum von f) */
function classify(f: (x: number) => number, x: number): Kind {
  const h = 1e-3;
  const fl = f(x - h), fr = f(x + h), f0 = f(x);
  if (Math.abs(f0) < 1e-6) {
    if (fl > 0 && fr < 0) return "hoch";
    if (fl < 0 && fr > 0) return "tief";
    return "terrasse";
  }
  const d = (f(x + h) - f(x - h)) / (2 * h);
  return Math.abs(d) < 1e-4 ? "wende" : "kein";
}

function stamm(level: Level, rng: Rng) {
  const sign = pick(rng, [1, -1]);
  let fn: string, f: (x: number) => number;
  let points: number[];
  const sc = (v: number) => `${sign === 1 ? "" : "-"}${v}`;
  let withTerrasse = false;
  if (level === 1) {
    const r = randInt(rng, -4, 1);
    const s = r + pick(rng, [2, 4]);
    const k = pick(rng, [0.5, 1]);
    fn = `${sc(k)}*(x-(${r}))*(x-(${s}))`;
    f = (x) => sign * k * (x - r) * (x - s);
    points = [r, s, (r + s) / 2, pick(rng, [r - 1, s + 1])];
  } else if (level === 2) {
    const r1 = randInt(rng, -4, -2), r2 = r1 + pick(rng, [2, 3]), r3 = r2 + pick(rng, [2, 3]);
    fn = `${sc(0.1)}*(x-(${r1}))*(x-(${r2}))*(x-(${r3}))`;
    f = (x) => sign * 0.1 * (x - r1) * (x - r2) * (x - r3);
    points = [r1, r2, r3, pick(rng, [r1 - 1, r3 + 1])];
  } else {
    withTerrasse = true;
    const r = randInt(rng, -4, -1);
    const s = r + pick(rng, [2, 3, 4]);
    if (coinI(rng)) {
      fn = `${sc(0.2)}*(x-(${r}))^2*(x-(${s}))`;
      f = (x) => sign * 0.2 * (x - r) ** 2 * (x - s);
      points = [r, s, s + 1];
    } else {
      const u = s + pick(rng, [2, 3]);
      fn = `${sc(0.05)}*(x-(${r}))^2*(x-(${s}))*(x-(${u}))`;
      f = (x) => sign * 0.05 * (x - r) ** 2 * (x - s) * (x - u);
      points = [r, s, u, u + 1];
    }
  }
  const rows = shuffle(rng, points).map((x) => ({ x, type: classify(f, x) }));
  const roots = points;
  const lo = Math.min(...roots) - 1.5, hi = Math.max(...roots) + 1.5;
  const win = windowForArea({ fns: [f], from: Math.floor(lo), to: Math.ceil(hi), roots, cap: 12 });
  const pic: Coord = { t: "coord", ...win, graphs: [{ fn, label: "f" }] };
  const optKinds: Kind[] = withTerrasse ? ["hoch", "tief", "terrasse", "kein"] : ["hoch", "tief", "wende", "kein"];
  const opts = optKinds.map((k) => NAME[k]);
  const note = (kind: Kind, chosen: Kind): string => {
    if (kind === "wende") {
      if (chosen === "hoch" || chosen === "tief") return "F hat Extrempunkte dort, wo f null ist. An dieser Stelle ist f aber nicht null. Was hat f hier, wenn du auf den Graphen schaust?";
      return "Hat f an dieser Stelle ein Extremum? Dann ändert F dort seine Krümmung, und das ist ein besonderer Punkt von F.";
    }
    if (kind === "terrasse") {
      if (chosen === "hoch" || chosen === "tief") return "Prüfe, ob f an dieser Stelle das Vorzeichen wechselt. Ohne Vorzeichenwechsel von F′ = f gibt es keinen Extrempunkt von F.";
      return "An einer Nullstelle von f ist F′ = 0, also hat F dort eine waagerechte Tangente. Das ist etwas Besonderes. Schau, ob f dort das Vorzeichen wechselt.";
    }
    if (kind === "kein") return "Prüfe, ob f an dieser Stelle null ist oder ein Extremum hat. Nur dann ist an der Stelle etwas Besonderes mit F los.";
    if (chosen === "hoch" || chosen === "tief") return "Schau, in welche Richtung f an dieser Stelle das Vorzeichen wechselt. F′ = f: Wo f positiv ist, steigt F, wo f negativ ist, fällt F.";
    if (chosen === "wende" || chosen === "terrasse") return "An einem Wendepunkt von F hat f einen Extrempunkt, keine Nullstelle mit Vorzeichenwechsel. Schau auf f.";
    return "An einer Nullstelle von f mit Vorzeichenwechsel ist F′ = 0 und wechselt das Vorzeichen. Das ist ein besonderer Punkt von F.";
  };
  const selOf = (row: { x: number; type: Kind }, ri: number) => {
    const ans = optKinds.indexOf(row.type === "wende" && withTerrasse ? "kein" : row.type);
    return { gap: "select" as const, options: opts, answer: ans, mistakes: optKinds.map((_k, i) => i).filter((i) => i !== ans).map((i) => ({ option: i, message: note(row.type, optKinds[i]), row: ri })) };
  };
  const table = tab(["Stelle", "F hat dort …"], rows.map((r, i) => [[`x = ${fm(r.x)}`], [selOf(r, i)]]));
  const descr = (r: { x: number; type: Kind }) => `x = ${fm(r.x)}: ` + (r.type === "hoch" ? "f wechselt von + nach −, F steigt erst und fällt dann." : r.type === "tief" ? "f wechselt von − nach +, F fällt erst und steigt dann." : r.type === "wende" ? "f hat hier ein Extremum, F ändert die Krümmung (Wendepunkt)." : r.type === "terrasse" ? "f hat hier eine Nullstelle ohne Vorzeichenwechsel, F hat eine waagerechte Tangente ohne Extrempunkt (Terrassenpunkt)." : "f ist hier weder null noch extremal, F hat keinen besonderen Punkt.");
  const steps = [S(withTerrasse ? "Gib für jede Stelle an, was F dort hat. Ein Terrassenpunkt ist ein Wendepunkt mit waagerechter Tangente." : "Gib für jede Stelle an, was F dort hat.",
    [table],
    "F′ = f. Wo f positiv ist, steigt F, wo f negativ ist, fällt F. Schau bei jeder Stelle, was f links und rechts davon macht.",
    "Prüfe bei jeder Stelle, ob f dort null ist und ob f das Vorzeichen wechselt. Prüfe sonst, ob f dort ein Extremum hat.",
    rows.map((r) => wl(`x = ${fm(r.x)}`, descr(r).replace(/^x = [^:]*: /, "")))) ];
  if (withTerrasse) {
    const nExt = rows.filter((r) => r.type === "hoch" || r.type === "tief").length;
    steps.push(S("Wie viele Extrempunkte hat F an den Stellen aus der Tabelle?",
      [line("Es sind ", num(nExt, [mr(rows.length, "Zählt der Terrassenpunkt oder der Punkt ohne Besonderheit mit? Ein Extrempunkt braucht einen Vorzeichenwechsel von f.", 0)].filter((m) => m.value !== nExt), { width: 2 }), ".")],
      "Zähle nur die Stellen, an denen f null ist und das Vorzeichen wechselt.",
      "Die doppelte Nullstelle von f ist ein Terrassenpunkt von F, kein Extrempunkt.",
      [wl("Extrempunkte", "F hat nur dort einen Extrempunkt, wo f das Vorzeichen wechselt. Die doppelte Nullstelle zählt nicht.", undefined, [`Anzahl = ${nExt}`])]));
  }
  return { intro: [text("Von einer Funktion f ist der Graph gegeben. Die Funktion F ist eine Stammfunktion von f, es gilt also F′(x) = f(x). Der Graph von F ist nicht gegeben."), pic], steps };
}
const coinI = (rng: Rng) => rng() < 0.5;

// ===========================================================================
// knobel-qint-kegel [eA]: Rotation und Kegel

const MQ: [number, number][] = [[1, 1], [2, 1], [3, 1], [1, 2], [3, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5]];
const finite = (v: number) => Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-6;

function kegel(level: Level, rng: Rng) {
  // Geradensteigung m = p / q; Stufe 1: Kegel von 0 bis h, Stufe 2: Kegelstumpf von a bis b, Stufe 3: y = m x + c von 0 bis h
  const g = retry(() => {
    const [p, q] = pick(rng, MQ);
    const m = p / q;
    const b = pick(rng, [3, 6, 9, 12]);
    let a = 0;
    if (level === 2) { const as = Array.from({ length: b }, (_, i) => i).filter((v) => v >= 1 && (b - v) % 3 === 0); if (!as.length) return null; a = pick(rng, as); }
    const c = level === 3 ? pick(rng, [1, 2]) : 0;
    const sq = m * m;
    const coef = level === 3 ? (sq * b ** 3) / 3 + (2 * m * c * b ** 2) / 2 + c * c * b : (sq * (b ** 3 - a ** 3)) / 3;
    if (!finite(coef) || coef > 900 || coef < 1) return null;
    return { p, q, m, b, a, c, coef: rq(coef) };
  });
  const { p, q, m, b, a, c, coef } = g;
  const mTxt = q === 1 ? (p === 1 ? "x" : `${p}x`) : p === 1 ? `x/${q}` : `${p}x/${q}`;
  const mTex = q === 1 ? (p === 1 ? "x" : `${p}x`) : `\\frac{${p === 1 ? "" : p}x}{${q}}`;
  const sq = rq(m * m);
  const R = rq(m * b + c), r0 = rq(m * a + c);
  if (level === 1) {
    const win = fitWin({ x0: 0, x1: b, y0: 0, y1: R });
    const pic: Coord = { t: "coord", ...win, lines: [{ points: [[0, 0], [b, R]], label: "y" }], polygons: [{ points: [[0, 0], [b, R], [b, 0]], fill: false, color: "muted" }] };
    const intro = [text(`Die Gerade $y = ${mTex}$ rotiert zwischen x = 0 und x = ${b} um die x-Achse. Dabei entsteht ein Kegel. Alle Längen sind in Längeneinheiten (LE). Das Volumen eines Rotationskörpers ist V = π · ∫ (f(x))² dx.`), pic];
    const s1 = S("Berechne das Volumen mit dem Integral. Gib den Faktor vor π an.",
      [line("V = ", N(coef, [
        mr(rq(sq * b ** 3), "Die Stammfunktion von x² ist x³ geteilt durch 3. Dabei fehlt das Teilen durch 3.", 1),
        mr(rq((m * b * b) / 2), "Beim Rotieren wird der Funktionswert quadriert. Hier fehlt das Quadrat.", 0),
      ].filter((x) => Math.abs(x.value - coef) > 1e-9), { width: 5 }), " · π")],
      `In der Klammer steht f(x) = ${mTxt}. Was ist (${mTxt})²? Bestimme dann eine Stammfunktion.`,
      "Quadriere zuerst die Funktionsvorschrift. Wie lautet die Stammfunktion von x²?",
      [
        wl("Quadrat", "Beim Rotieren entsteht an jeder Stelle ein Kreis mit dem Radius f(x). Seine Fläche ist π · f(x)².", undefined, [`(${mTxt})² = ${fm(sq)} · x²`]),
        wl("Stammfunktion", "Die Stammfunktion von x² ist x³/3.", undefined, [`F(x) = ${fm(sq)} · x³/3`]),
        wl("Grenzen einsetzen", `Setze ${b} ein. Bei 0 kommt 0 heraus.`, undefined, [`V = π · ${fm(sq)} · ${b}³/3 = ${fm(coef)} · π`]),
      ]);
    const s2 = S("Berechne dasselbe Volumen mit der Kegelformel V = ⅓ · π · r² · h. Gib erst den Radius r der Grundfläche an, dann den Faktor vor π.",
      [line("r = ", N(R, [mr(b, "Das ist die Höhe des Kegels. Der Radius ist die Höhe des Graphen am rechten Ende, also f(h).", 0)].filter((x) => Math.abs(x.value - R) > 1e-9), { width: 4 })),
        line("V = ", N(coef, [mr(rq(R * R * b), "Dabei fehlt das Teilen durch 3.", 1)].filter((x) => Math.abs(x.value - coef) > 1e-9), { width: 5 }), " · π")],
      "Der Radius der Grundfläche ist der größte Funktionswert. Setze ihn und die Höhe in die Kegelformel ein.",
      `Die Höhe ist ${b}. Wie groß ist der Radius am rechten Ende? Rechne dann ⅓ · r² · ${b}.`,
      [wl("Radius", `Am rechten Ende ist der Radius gleich dem Funktionswert f(${b}).`, undefined, [`r = ${fm(R)}`]), wl("Kegelformel", "Setze r und h in die Formel ein.", undefined, [`V = 1/3 · π · ${fm(R)}² · ${b} = ${fm(coef)} · π`])]);
    const sc = pick(rng, [
      { t: "Der Radius wird verdoppelt, die Höhe bleibt gleich.", f: 4, hint: "Der Radius geht quadratisch in die Formel ein." },
      { t: "Die Höhe wird verdreifacht, der Radius bleibt gleich.", f: 3, hint: "Die Höhe geht einfach in die Formel ein." },
      { t: "Der Radius wird verdreifacht, die Höhe bleibt gleich.", f: 9, hint: "Der Radius geht quadratisch in die Formel ein." },
      { t: "Radius und Höhe werden beide verdoppelt.", f: 8, hint: "Der Radius geht quadratisch, die Höhe einfach ein." },
      { t: "Der Radius wird halbiert, die Höhe bleibt gleich.", f: 0.25, hint: "Der Radius geht quadratisch in die Formel ein." },
    ]);
    const s3 = S(`Ein Kegel hat den Radius r und die Höhe h. ${sc.t} Wie viel mal so groß ist das neue Volumen?`,
      [line("Das Volumen wird ", N(sc.f, [mr(sc.f === 4 ? 2 : sc.f === 9 ? 3 : sc.f === 8 ? 4 : sc.f === 0.25 ? 0.5 : 9, "Prüfe, welcher Faktor in der Formel V = ⅓ · π · r² · h mit dem Quadrat eingeht.", 0)], { width: 3 }), "-mal so groß.")],
      "In der Formel für das Volumen stehen Radius und Höhe. Wie oft kommt jeder Faktor vor?",
      "Setze die veränderten Größen in V = ⅓ · π · r² · h ein und vergleiche mit dem alten Volumen.",
      [wl("Faktoren", sc.hint, undefined, [`Faktor = ${fm(sc.f)}`])]);
    return { intro, steps: [s1, s2, s3] };
  }
  if (level === 2) {
    const full = rq((sq * b ** 3) / 3);
    const cut = rq((sq * a ** 3) / 3);
    const H = b - a;
    const win = fitWin({ x0: 0, x1: b, y0: 0, y1: R });
    const pic: Coord = { t: "coord", ...win, lines: [{ points: [[0, 0], [b, R]] }], polygons: [{ points: [[a, 0], [a, r0], [b, R], [b, 0]], fill: "accent", color: "accent", label: "Kegelstumpf" }] };
    const intro = [text(`Die Gerade $y = ${mTex}$ rotiert zwischen x = ${a} und x = ${b} um die x-Achse. Dabei entsteht ein Kegelstumpf. Alle Längen sind in Längeneinheiten (LE). Das Volumen eines Rotationskörpers ist V = π · ∫ (f(x))² dx.`), pic];
    const s1 = S("Berechne das Volumen mit dem Integral. Gib den Faktor vor π an.",
      [line("V = ", N(coef, [mr(full, `Das ist das Volumen des ganzen Kegels von 0 bis ${b}. Es fehlt das Abziehen des Teils von 0 bis ${a}.`, 2), mr(rq(sq * (b ** 3 - a ** 3)), "Bei der Stammfunktion von x² fehlt das Teilen durch 3.", 1)].filter((x) => Math.abs(x.value - coef) > 1e-9), { width: 5 }), " · π")],
      `Setze in V = π · ∫ von ${a} bis ${b} von (${mTxt})² dx eine Stammfunktion ein. Die untere Grenze ist hier nicht 0.`,
      `Die Stammfunktion von (${mTxt})² ist ${fm(sq)} · x³/3. Setze zuerst ${b}, dann ${a} ein und ziehe ab.`,
      [
        wl("Stammfunktion", `Das Quadrat ist ${fm(sq)} · x², die Stammfunktion hat x³/3.`, undefined, [`F(x) = ${fm(sq)} · x³/3`]),
        wl("Grenzen", `Obere Grenze minus untere Grenze: ${b} und ${a}.`, undefined, [`V = π · ${fm(sq)} · (${b}³ − ${a}³)/3 = ${fm(coef)} · π`]),
      ]);
    const kl = rq(R * R + R * r0 + r0 * r0);
    const s2 = S("Berechne dasselbe Volumen mit der Formel für den Kegelstumpf V = π · H/3 · (R² + R · r + r²). Gib den Faktor vor π an.",
      [text(`Hier ist H = ${H}, r = ${fm(r0)} der Radius links und R = ${fm(R)} der Radius rechts.`), line("V = ", N(coef, [mr(rq(H * kl), "Dabei fehlt das Teilen durch 3.", 0)].filter((x) => Math.abs(x.value - coef) > 1e-9), { width: 5 }), " · π")],
      "Setze die drei Werte in die Formel ein. Rechne zuerst die Klammer aus.",
      `Rechne R², R · r und r² einzeln: ${fm(R)}², ${fm(R)} · ${fm(r0)} und ${fm(r0)}².`,
      [wl("Klammer", "Die drei Produkte werden addiert.", undefined, [`R² + R · r + r² = ${fm(kl)}`]), wl("Volumen", "Mit H/3 multiplizieren.", undefined, [`V = ${H}/3 · ${fm(kl)} · π = ${fm(coef)} · π`])]);
    const s3 = S(`Von dem ganzen Kegel von x = 0 bis x = ${b} wird ein kleiner Kegel von x = 0 bis x = ${a} abgeschnitten. Wie groß ist sein Volumen? Gib den Faktor vor π an.`,
      [line("V = ", N(cut, [mr(full, `Das ist das Volumen des ganzen Kegels. Hier ist der kleine Kegel bis zur Stelle ${a} gefragt.`, 0)].filter((x) => Math.abs(x.value - cut) > 1e-9), { width: 5 }), " · π")],
      `Der kleine Kegel reicht von 0 bis ${a}. Rechne wie bei einem Kegel von 0 bis h.`,
      "Welche zwei Volumen kennst du schon? Wie hängen sie mit dem kleinen Kegel zusammen?",
      [wl("Kleiner Kegel", `Ganzer Kegel minus Kegelstumpf, oder direkt das Integral von 0 bis ${a}.`, undefined, [`${fm(full)} − ${fm(coef)} = ${fm(cut)}`])]);
    return { intro, steps: [s1, s2, s3] };
  }
  // Stufe 3: y = m x + c, Rotation von 0 bis b
  const A = sq, B = rq(2 * m * c), C = c * c;
  const fnTxt = `${mTxt} + ${c}`;
  const tex = `${mTex}+${c}`;
  const win = fitWin({ x0: 0, x1: b, y0: 0, y1: R });
  const pic: Coord = { t: "coord", ...win, lines: [{ points: [[0, c], [b, R]] }], polygons: [{ points: [[0, 0], [0, c], [b, R], [b, 0]], fill: "accent", color: "accent" }] };
  const intro = [text(`Die Gerade $y = ${tex}$ rotiert zwischen x = 0 und x = ${b} um die x-Achse. Dabei entsteht ein Kegelstumpf. Alle Längen sind in Längeneinheiten (LE). Das Volumen eines Rotationskörpers ist V = π · ∫ (f(x))² dx.`), pic];
  const s1 = S("Quadriere die Funktionsvorschrift. Du brauchst (f(x))² als Summe aus drei Gliedern.",
    [mx().t(`\\left(${tex}\\right)^{2}=`).gap(N(A, [], { width: 5 })).t("x^{2}+").gap(N(B, [], { width: 5 })).t("x+").gap(N(C, [], { width: 3 })).done("left")],
    "Wende die binomische Formel (a + b)² = a² + 2ab + b² an. Welche Terme sind a und b?",
    "Welche Terme sind a und b? Rechne das Quadrat von a, das doppelte Produkt und das Quadrat von b einzeln aus.",
    [wl("Binomische Formel", "(a + b)² = a² + 2ab + b²", undefined, [`a = ${mTxt}`, `b = ${c}`]), wl("Die drei Glieder", "Jetzt a², 2ab und b² ausrechnen.", undefined, [`(${fnTxt})² = ${fm(A)}x² + ${fm(B)}x + ${fm(C)}`])]);
  const s2 = S("Berechne das Volumen mit dem Integral. Gib den Faktor vor π an.",
    [line("V = ", N(coef, [mr(rq(A * b ** 3 + B * b ** 2 + C * b), "Beim Integrieren fehlen die Nenner: x² wird zu x³/3 und x zu x²/2.", 0)].filter((x) => Math.abs(x.value - coef) > 1e-9), { width: 5 }), " · π")],
    `Integriere jedes der drei Glieder einzeln von 0 bis ${b}.`,
    "Die Stammfunktion von x² ist x³/3, von x ist x²/2 und von einer Zahl ist die Zahl mal x.",
    [wl("Stammfunktion", "Jedes Glied wird einzeln integriert.", undefined, [`F(x) = ${fm(A)} · x³/3 + ${fm(B)} · x²/2 + ${fm(C)} · x`]), wl("Grenzen", `Setze ${b} ein. Bei 0 ist F gleich 0.`, undefined, [`V = ${fm(coef)} · π`])]);
  const kl = rq(R * R + R * c + c * c);
  const s3 = S("Berechne dasselbe Volumen mit der Formel für den Kegelstumpf V = π · H/3 · (R² + R · r + r²). Gib den Faktor vor π an.",
    [text(`Hier ist H = ${b}, r = ${fm(c)} der Radius links und R = ${fm(R)} der Radius rechts.`), line("V = ", N(coef, [mr(rq(b * kl), "Dabei fehlt das Teilen durch 3.", 0)].filter((x) => Math.abs(x.value - coef) > 1e-9), { width: 5 }), " · π")],
    "Setze H, r und R in die Formel ein. Rechne zuerst die Klammer aus.",
    `Rechne ${fm(R)}², ${fm(R)} · ${fm(c)} und ${fm(c)}² und addiere. Multipliziere dann mit ${b}/3.`,
    [wl("Klammer", "Drei Produkte addieren.", undefined, [`R² + R · r + r² = ${fm(kl)}`]), wl("Volumen", "Mit H/3 multiplizieren. Das Ergebnis stimmt mit dem Integral überein.", undefined, [`V = ${b}/3 · ${fm(kl)} · π = ${fm(coef)} · π`])]);
  return { intro, steps: [s1, s2, s3] };
}

export const knobelK12IntegralBlocks: BlockDef[] = [
  blk("knobel-qint-weg", weg as never),
  blk("knobel-qint-gleich", gleich as never),
  blk("knobel-qint-bilanz", bilanz as never),
  blk("knobel-qint-stamm", stamm as never),
  blk("knobel-qint-kegel", kegel as never),
];

