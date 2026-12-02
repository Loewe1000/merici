// Jahrgang 12/13 · Kapitel 8.4 (Teil 3): bedingt-test-kenngroessen, bedingt-deuten.
// Tests: Zeilenereignis K (Merkmal liegt vor), Spaltenereignis + (positiv); Gegenereignisse \overline{K} bzw. − (negativ).

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { E0, E1, F0, F1, TESTCTX, cond, ffCell, ffContent, ffGrid, ffMarg, ffTotal, testProb, testTable, type Ev, type FF, type EvCtx } from "./util-k12-k8-tafel";
import { ALL, coin, decPlaces, fgq, fh, mcq, mq, ng, nText, pick, q, qadd, qdiv, qeq, qmul, qsub, qText, qTex, qv, randInt, retry, roundTo, sample, shuffle, step, text, wl, type Draft, type Opt, type Q } from "./util-k12-k8b";
import { mcqMulti } from "./util-k12-k2";

const PERSONS = TESTCTX.slice(0, 3);
const kTex = (neg: boolean): string => (neg ? "\\overline{K}" : "K");
const tTex = (neg: boolean): string => (neg ? "-" : "+");
/** P_given(target) für Tests: Zeilenereignis K, Spaltenereignis +/− */
const pC = (g: Ev, t: Ev): string => `P_{${g.side === "E" ? kTex(g.neg) : tTex(g.neg)}}(${t.side === "E" ? kTex(t.neg) : tTex(t.neg)})`;
const headRows: [string, string] = ["$K$", "$\\overline{K}$"];
const headCols: [string, string] = ["$+$", "$-$"];
const pctTex = (v: Q): string => `${qTex(qmul(v, q(100)), "dec")}\\,\\%`;
const legendT = (c: EvCtx): string => `$K$: ${c.one[0].toUpperCase()}${c.one.slice(1)} ${c.E.main}. $+$: ${c.one[0].toUpperCase()}${c.one.slice(1)} ${c.F.main}.`;
const upper1 = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

/** Tafel (Wahrscheinlichkeiten) aus Prävalenz, Sensitivität, Spezifität mit höchstens drei Nachkommastellen je Feld */
function probTable(rng: Rng): { prev: Q; sens: Q; spez: Q; f: FF } {
  return retry(() => {
    const prev = q(pick(rng, [2, 4, 5, 8, 10]), 100), sens = q(pick(rng, [80, 90, 95]), 100), spez = q(pick(rng, [80, 90, 95]), 100);
    const f = testProb(prev, sens, spez);
    if ([f.a, f.b, f.c, f.d].some((v) => decPlaces(v, 3) < 0)) return null;
    const ppv = cond(f, F1, E1);
    if (ppv[1] > 60 || ppv[1] === 1) return null;
    return { prev, sens, spez, f };
  });
}
const dec = (v: Q): string => qText(v, "dec");

// ===========================================================================
// bedingt-test-kenngroessen

function tkL1(rng: Rng): Draft {
  const c = pick(rng, PERSONS);
  const { prev, sens, f } = probTable(rng);
  const grid = ffGrid(f);
  const ppv = cond(f, F1, E1);
  const table = ffContent(f, { rows: headRows, cols: headCols, cell: (_i, _j, v) => [dec(v)] });
  const intro: Content[] = [text(`${c.pop(1000)}: ${c.draw} ${legendT(c)} Die Tafel zeigt die Wahrscheinlichkeiten.`), table];
  const s1 = { ...step("Berechne die Sensitivität des Tests (als Bruch, gekürzt).", [text(`$${pC(E1, F1)}=$`, fgq(sens, fh([ffCell(f, E1, F1), "Das ist das Feld der Tafel. Teile durch die Zeilensumme der Kranken: Sie ist die Bezugsgruppe."], [ppv, "Das ist die Wahrscheinlichkeit in der Gegenrichtung. Hier sind die Kranken die Bezugsgruppe."]), { reduce: "error" }))],
    `Im Zähler steht das Feld ${dec(grid[0][0])}. Welche Summe der Zeile K gehört in den Nenner?`, `${dec(sens)} = ${qText(sens, "frac")}.`,
    [wl("Sensitivität", "Anteil der positiven Tests unter den Fällen mit Merkmal K.", `${pC(E1, F1)}=\\frac{P(K\\cap +)}{P(K)}=\\frac{${qTex(grid[0][0], "dec")}}{${qTex(grid[0][2], "dec")}}=${qTex(sens, "frac")}`)]),
    hintRetry: `Im Nenner steht die Zeilensumme der Kranken, also ${dec(grid[0][2])}.` };
  const s2 = { ...step("Berechne, wie wahrscheinlich das Merkmal bei einem positiven Test vorliegt (als Bruch, gekürzt).", [text(`$${pC(F1, E1)}=$`, fgq(ppv, fh([sens, "Das ist die Sensitivität: der Anteil positiver Tests unter den Fällen mit Merkmal. Hier ist ein positiver Test die Bedingung."], [qdiv(ffCell(f, E1, F1), q(1)), "Teile durch die Summe der Spalte „positiv“, nicht durch 1."]), { reduce: "error" }))],
    `Im Zähler steht das Feld ${dec(grid[0][0])}. Welche Summe der Spalte + gehört in den Nenner?`, `${qText(ppv, "frac")}.`,
    [wl("Aussagekraft eines positiven Ergebnisses", "Anteil der Fälle mit Merkmal K unter allen positiv Getesteten.", `${pC(F1, E1)}=\\frac{P(K\\cap +)}{P(+)}=\\frac{${qTex(grid[0][0], "dec")}}{${qTex(grid[2][0], "dec")}}=${qTex(ppv, "frac")}`)]),
    hintRetry: `Im Nenner steht die Spaltensumme der positiv Getesteten, also ${dec(grid[2][0])}.` };
  const a = ppv[0], b = ppv[1];
  const R = `${a} von ${b}`;
  const wrongs: Opt[] = [
    { text: `${b - a} von ${b}`, message: "Das sind die Positiven ohne das Merkmal. Gefragt sind die positiv Getesteten, bei denen das Merkmal vorliegt.", why: "Du hast die falsche Gruppe gewählt.", tag: "Gegenteil" },
    { text: `${sens[0]} von ${sens[1]}`, message: "Das ist die Sensitivität: Anteil positiver Tests unter allen mit Merkmal.", why: "Du hast die Gegenrichtung gewählt.", tag: "Sensitivität" },
    { text: `${a} von ${a + b}`, message: "Im Nenner steht die Zahl der positiv Getesteten.", why: "Du hast die Nenner falsch gebildet.", tag: "falscher Nenner" },
  ].filter((o) => o.text !== R);
  const s3 = step(`Von allen ${c.adj!.F} ${c.pl} hat folgender Anteil das Merkmal K:`,
    [mcq(rng, { text: R }, wrongs, 4)], `Nimm den Bruch aus dem vorigen Schritt: Welche Zahl steht oben, welche unten?`, `${R}.`, [wl("Deutung", "Der Bruch aus dem vorigen Schritt als Zahl von Fällen.", qTex(ppv, "frac"))]);
  void prev;
  return { context: `test1 ${c.id}`, intro, steps: [s1, s2, s3] };
}

/** Zählung als Tafel (Anzahlen): vier Lücken (K, K̄, K∩+, K̄∩+), der Rest bleibt leer */
function countStep(f: FF, n: number, c: EvCtx, prevText: string, sensText: string, spezText: string): ReturnType<typeof step> {
  const grid = ffGrid(f);
  const content = ffContent(f, {
    rows: headRows, cols: headCols, total: n,
    cell: (i, j, v) => (i === 2 && j === 2 ? [nText(n)] : (i === 0 && j === 2) || (i === 1 && j === 2) || (i === 0 && j === 0) || (i === 1 && j === 0) ? [ng(qv(v), { width: 5 })] : [""]),
  });
  return step(`Trage in die Tafel ein, wie viele ${c.pl} es jeweils sind: alle mit Merkmal K, alle ohne, und davon jeweils die positiv Getesteten.`, [content],
    `Beginne mit der Zahl der ${c.pl} mit Merkmal K: ${prevText} von ${nText(n)}.`, "Anzahl = Anteil · Gesamtzahl; aus den Prozentwerten folgt jede Zahl.",
    [wl("Mit Merkmal K", `${prevText} von ${nText(n)}.`, `${prevText.replace("%", "\\,\\%")}\\text{ von }${nText(n).replace(/ /g, "\\,")}=${qTex(grid[0][2], "dec")}`),
      wl(`davon positiv`, `${sensText} der ${c.adj!.E} ${c.pl} werden positiv getestet.`, `${sensText.replace("%", "\\,\\%")}\\text{ von }${qTex(grid[0][2], "dec")}=${qTex(grid[0][0], "dec")}`),
      wl("Ohne Merkmal K", "Alle übrigen.", `${nText(n).replace(/ /g, "\\,")}-${qTex(grid[0][2], "dec")}=${qTex(grid[1][2], "dec")}`),
      wl("davon falscher Alarm", `${spezText} der ${c.adj!.En} ${c.pl} werden richtig negativ getestet; der Rest ist falscher Alarm.`, `\\left(100\\,\\%-${spezText.replace("%", "\\,\\%")}\\right)\\cdot ${qTex(grid[1][2], "dec")}=${qTex(grid[1][0], "dec")}`)]);
}

function testParams(rng: Rng, level: 2 | 3): { c: EvCtx; prev: Q; sens: Q; spez: Q; n: number; f: FF } {
  return retry(() => {
    const c = pick(rng, PERSONS);
    const prev = q(level === 2 ? pick(rng, [1, 2, 5]) : pick(rng, [5, 10, 20]), level === 2 ? 100 : 1000);
    const sens = q(level === 2 ? pick(rng, [90, 95, 98]) : pick(rng, [95, 98, 99]), 100);
    const spez = q(level === 2 ? pick(rng, [90, 95, 99]) : pick(rng, [95, 97, 98, 99]), 100);
    const n = pick(rng, level === 2 ? [10000, 20000] : [20000, 40000, 100000]);
    const f = testTable(prev, sens, spez, n);
    if (!f) return null;
    return { c, prev, sens, spez, n, f };
  });
}
const pctShow = (v: Q): string => `${qText(qmul(v, q(100)), "dec")} %`;

function tkL2(rng: Rng): Draft {
  const { c, prev, sens, spez, n, f } = testParams(rng, 2);
  const grid = ffGrid(f);
  const ppv = cond(f, F1, E1);
  const intro: Content[] = [text(`${c.pop(n)}: ${c.draw} ${legendT(c)} Bei ${pctShow(prev)} der ${c.pl} liegt das Merkmal K vor. ${upper1(c.test!.art)} ${c.test!.name} erkennt ${pctShow(sens)} der ${c.adj!.E} ${c.pl} (Sensitivität) und ${pctShow(spez)} der ${c.adj!.En} ${c.pl} (Spezifität).`)];
  const s1 = { ...countStep(f, n, c, pctShow(prev), pctShow(sens), pctShow(spez)), hintRetry: `Bei den Fällen mit Merkmal K sind ${pctShow(sens)} positiv. Rechne diesen Anteil von der Zahl mit K.` };
  const full = ffContent(f, { rows: headRows, cols: headCols, total: n, cell: (_i, _j, v) => [nText(qv(v))] });
  const ans = qmul(ppv, q(100));
  const s2 = { ...step("Wie wahrscheinlich liegt das Merkmal K bei einem positiven Test vor? Gib das Ergebnis in Prozent an (auf Zehntel gerundet).",
    [full, text(`$${pC(F1, E1)}\\approx$`, ng(qv(ans), { unit: "%", round: 1, width: 5, mistakes: [mq(qmul(sens, q(100)), "Das ist die Sensitivität: Anteil positiver Tests unter den Fällen mit Merkmal. Gefragt ist der Anteil mit Merkmal unter den positiv Getesteten.", "Du hast die Bedingung vertauscht.", "test.sens-statt-ppv", { tag: "Sensitivität statt Aussagekraft" })] }))],
    `Im Zähler steht das Feld ${dec(grid[0][0])}. Welche Summe der Spalte + gehört in den Nenner?`, `${qText(q(Math.round(qv(ans) * 10), 10), "dec")} %.`,
    [wl("Aussagekraft", "Fälle mit Merkmal unter allen positiv Getesteten.", `${pC(F1, E1)}=\\frac{${qTex(grid[0][0], "dec")}}{${qTex(grid[2][0], "dec")}}\\approx ${qTex(q(Math.round(qv(ans) * 10), 10), "dec")}\\,\\%`)]),
    hintRetry: `Im Nenner steht die Spaltensumme der positiv Getesteten, also ${dec(grid[2][0])}.` };
  return { context: `test2 ${c.id}`, intro, steps: [s1, s2] };
}

function tkL3(rng: Rng): Draft {
  const { c, prev, sens, spez, n, f } = testParams(rng, 3);
  const grid = ffGrid(f);
  const ppv = cond(f, F1, E1);
  const intro: Content[] = [text(`${c.pop(n)}: ${c.draw} ${legendT(c)} Bei ${pctShow(prev)} der ${c.pl} liegt das Merkmal K vor. ${upper1(c.test!.art)} ${c.test!.name} erkennt ${pctShow(sens)} der ${c.adj!.E} ${c.pl} und ${pctShow(spez)} der ${c.adj!.En} ${c.pl}. Ein zweiter, gleichwertiger Test wird unabhängig vom ersten durchgeführt.`)];
  const s1 = { ...countStep(f, n, c, pctShow(prev), pctShow(sens), pctShow(spez)), hintRetry: `Bei den Fällen mit Merkmal K sind ${pctShow(sens)} positiv. Rechne diesen Anteil von der Zahl mit K.` };
  const full = ffContent(f, { rows: headRows, cols: headCols, total: n, cell: (_i, _j, v) => [nText(qv(v))] });
  const ans1 = qmul(ppv, q(100));
  const s2 = { ...step("Wie wahrscheinlich liegt das Merkmal K bei einem positiven Test vor? Gib das Ergebnis in Prozent an (auf Zehntel gerundet).",
    [full, text(`$${pC(F1, E1)}\\approx$`, ng(qv(ans1), { unit: "%", round: 1, width: 5, mistakes: [mq(qmul(sens, q(100)), "Das ist die Sensitivität: Anteil positiver Tests unter den Fällen mit Merkmal.", "Du hast die Bedingung vertauscht.", "test.sens-statt-ppv", { tag: "Sensitivität statt Aussagekraft" })] }))],
    `Im Zähler steht das Feld ${dec(grid[0][0])}. Welche Summe der Spalte + gehört in den Nenner?`, `${qText(q(Math.round(qv(ans1) * 10), 10), "dec")} %.`,
    [wl("Aussagekraft", "Fälle mit Merkmal unter allen positiv Getesteten.", `${pC(F1, E1)}=\\frac{${qTex(grid[0][0], "dec")}}{${qTex(grid[2][0], "dec")}}\\approx ${qTex(q(Math.round(qv(ans1) * 10), 10), "dec")}\\,\\%`)]),
    hintRetry: `Im Nenner steht die Spaltensumme der positiv Getesteten, also ${dec(grid[2][0])}.` };
  // zweimal positiv
  const two = qdiv(qmul(prev, qmul(sens, sens)), qadd(qmul(prev, qmul(sens, sens)), qmul(qsub(q(1), prev), qmul(qsub(q(1), spez), qsub(q(1), spez)))));
  const ans2 = qmul(two, q(100));
  const fa = qsub(q(1), spez);
  const s3 = { ...step("Beide Tests sind positiv. Wie wahrscheinlich liegt das Merkmal K nun vor? Gib das Ergebnis in Prozent an (auf Zehntel gerundet).",
    [text(`$${"P_{++}(K)"}\\approx$`, ng(qv(ans2), { unit: "%", round: 1, width: 5, mistakes: [mq(qmul(sens, q(100)), "Das ist die Sensitivität eines einzelnen Tests.", "Du hast die Sensitivität statt der Aussagekraft eingetragen.", "test.sens-statt-ppv", { tag: "Sensitivität" }), mq(qmul(ppv, q(100)), "Das ist die Aussagekraft nach nur einem positiven Test. Rechne mit zwei positiven Tests.", "Du hast den zweiten Test nicht berücksichtigt.", "test.nur-einer", { tag: "nur ein Test" })] }))],
    `Beide Tests sind unabhängig. Welche Wahrscheinlichkeit haben zwei positive Tests bei K (${pctShow(sens)}) und ohne K (${pctShow(fa)})?`, `${qText(q(Math.round(qv(ans2) * 10), 10), "dec")} %.`,
    [wl("Zweimal positiv", "Beide Tests sind unabhängig: Die Wahrscheinlichkeiten werden multipliziert.", `P(K\\cap ++)=${pctTex(prev)}\\cdot ${qTex(sens, "dec")}^{2}=${pctTex(qmul(prev, qmul(sens, sens)))},\\qquad P(\\overline{K}\\cap ++)=${pctTex(qsub(q(1), prev))}\\cdot ${qTex(fa, "dec")}^{2}=${pctTex(qmul(qsub(q(1), prev), qmul(fa, fa)))}`),
      wl("Quotient", "Fälle mit Merkmal unter allen Fällen mit zwei positiven Tests.", `P_{++}(K)=\\frac{${pctTex(qmul(prev, qmul(sens, sens)))}}{${pctTex(qmul(prev, qmul(sens, sens)))}+${pctTex(qmul(qsub(q(1), prev), qmul(fa, fa)))}}\\approx ${qTex(q(Math.round(qv(ans2) * 10), 10), "dec")}\\,\\%`)]),
    hintRetry: `Bei K rechnest du ${pctShow(sens)} · ${pctShow(sens)}, ohne K ${pctShow(fa)} · ${pctShow(fa)}.` };
  return { context: `test3 ${c.id}`, intro, steps: [s1, s2, s3] };
}
const tkBlock = (level: number, rng: Rng): Draft => (level === 1 ? tkL1(rng) : level === 2 ? tkL2(rng) : tkL3(rng));

// ===========================================================================
// bedingt-deuten

interface Meaning { g: Ev; t: Ev; good: boolean; text: (c: EvCtx) => string; bad: string }
const MEANINGS: Meaning[] = [
  { g: E1, t: F1, good: true, text: (c) => `Anteil der ${c.adj!.E} ${c.pl}, die positiv getestet werden (Sensitivität)`, bad: "" },
  { g: E0, t: F0, good: true, text: (c) => `Anteil der ${c.adj!.En} ${c.pl}, die negativ getestet werden (Spezifität)`, bad: "" },
  { g: E0, t: F1, good: false, text: (c) => `Anteil der ${c.adj!.En} ${c.pl}, die trotzdem positiv getestet werden (falscher Alarm)`, bad: "Ein falscher Alarm soll selten sein, also klein." },
  { g: E1, t: F0, good: false, text: (c) => `Anteil der ${c.adj!.E} ${c.pl}, die negativ getestet werden (übersehene Fälle)`, bad: "Übersehene Fälle sollen selten sein, also klein." },
  { g: F1, t: E1, good: true, text: (c) => `Anteil der ${c.adj!.E} unter allen ${c.adj!.F} ${c.pl} (Aussagekraft eines positiven Ergebnisses)`, bad: "" },
  { g: F0, t: E0, good: true, text: (c) => `Anteil der ${c.adj!.En} unter allen ${c.adj!.Fn} ${c.pl} (Aussagekraft eines negativen Ergebnisses)`, bad: "" },
];

function bdL1(rng: Rng): Draft {
  const c = pick(rng, PERSONS);
  const items = sample(rng, MEANINGS, 4);
  const lo = shuffle(rng, [0, 1, 2, 3]), ro = shuffle(rng, [0, 1, 2, 3]);
  const left = lo.map((i) => `$${pC(items[i].g, items[i].t)}$`), right = ro.map((i) => items[i].text(c));
  const answer = lo.map((i) => ro.indexOf(i));
  const mistakes: { left: number; right: number; message: string; why?: string; next?: string }[] = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (lo[a] !== ro[b]) mistakes.push({ left: a, right: b, message: "Prüfe Index und Klammer: Der Index nennt die Gruppe, auf die sich der Anteil bezieht; in der Klammer steht, was gemessen wird.", why: "Index und Klammer beschreiben zwei verschiedene Dinge.", next: "Lies zuerst den Index (Bezugsgruppe), dann die Klammer (gemessenes Merkmal)." });
  const intro: Content[] = [text(`${c.pop(1000)}. ${legendT(c)}`)];
  const s1 = step("Ordne jede Wahrscheinlichkeit ihrer Bedeutung zu.", [{ t: "match", left, right, answer, mistakes }],
    `Bei den 4 Paaren nennt der Index die Bezugsgruppe. Welche Gruppe ist das bei $${pC(items[0].g, items[0].t)}$?`, "Index = Gruppe, Klammer = Merkmal.",
    items.map((m, i) => wl(`Zuordnung ${i + 1}`, m.text(c) + ".", pC(m.g, m.t))));
  const rights: Opt[] = MEANINGS.filter((m) => m.good).map((m) => ({ text: `$${pC(m.g, m.t)}$` }));
  const wrongs: Opt[] = MEANINGS.filter((m) => !m.good).map((m) => ({ text: `$${pC(m.g, m.t)}$`, message: m.bad, why: "Diese Wahrscheinlichkeit beschreibt einen Fehler des Tests.", tag: "Fehlerquote", next: "Groß sein sollen die Wahrscheinlichkeiten richtiger Ergebnisse." }));
  const multi = retry(() => mcqMulti(rng, rights, wrongs, 4, 1, 3));
  const s2 = step("Welche dieser Wahrscheinlichkeiten sollen bei einem guten Test groß sein? Wähle alle aus.", [multi],
    `Prüfe die 4 Wahrscheinlichkeiten: Beschreibt jede ein richtiges Ergebnis oder einen Fehler des Tests?`, "Groß sein sollen die richtigen Ergebnisse und ihre Aussagekraft; klein sollen die Fehler sein.",
    multi.options.map((o) => wl("Beurteilung", `${o}: ${rights.some((r) => r.text === o) ? "soll groß sein." : "ist ein Fehler und soll klein sein."}`)));
  return { context: `deuten1 ${c.id}`, intro, steps: [s1, s2] };
}

function bdL2(rng: Rng): Draft {
  const c = pick(rng, PERSONS);
  const indep = coin(rng, 0.25);
  const { f, prev } = retry(() => {
    const prev = q(pick(rng, [2, 4, 5, 8, 10]), 100);
    const sens = q(pick(rng, indep ? [30, 40, 50, 60, 70] : [80, 90, 95]), 100);
    const spez = indep ? qsub(q(1), sens) : q(pick(rng, [80, 90, 95]), 100);
    const f = testProb(prev, sens, spez);
    if ([f.a, f.b, f.c, f.d].some((v) => decPlaces(v, 3) < 0)) return null;
    const npv = cond(f, F0, E1);
    if (npv[1] > 99) return null;
    return { f, prev };
  });
  const grid = ffGrid(f);
  const table = ffContent(f, { rows: headRows, cols: headCols, cell: (_i, _j, v) => [dec(v)] });
  const intro: Content[] = [text(`${c.pop(1000)}: ${c.draw} ${legendT(c)} Die Tafel zeigt die Wahrscheinlichkeiten.`), table];
  const miss = cond(f, F0, E1);
  const s1 = { ...step("Berechne die Wahrscheinlichkeit, dass das Merkmal K vorliegt, obwohl der Test negativ ist (als Bruch, gekürzt).",
    [text(`$${pC(F0, E1)}=$`, fgq(miss, fh([qdiv(ffCell(f, E1, F0), q(1)), "Teile durch die Summe der Spalte „negativ“."], [cond(f, E1, F0), "Das ist die Gegenrichtung: Hier ist ein negativer Test die Bedingung."]), { reduce: "error" }))],
    `Im Zähler steht das Feld ${dec(grid[0][1])}. Welche Summe der Spalte − gehört in den Nenner?`, `${qText(miss, "frac")}.`,
    [wl("Negativ getestet", "Anteil mit Merkmal K unter allen negativ Getesteten.", `${pC(F0, E1)}=\\frac{P(K\\cap -)}{P(-)}=\\frac{${qTex(grid[0][1], "dec")}}{${qTex(grid[2][1], "dec")}}=${qTex(miss, "frac")}`)]),
    hintRetry: `Im Nenner steht die Spaltensumme der negativ Getesteten, also ${dec(grid[2][1])}.` };
  const ppv = cond(f, F1, E1);
  const right = qeq(ppv, prev) ? "ändert die Wahrscheinlichkeit von K nicht" : "macht K wahrscheinlicher als vor dem Test";
  const wrongs = ["macht K wahrscheinlicher als vor dem Test", "macht K unwahrscheinlicher als vor dem Test", "ändert die Wahrscheinlichkeit von K nicht"].filter((x) => x !== right);
  const s2 = step(`Vor dem Test beträgt die Wahrscheinlichkeit von K ${qText(grid[0][2], "dec")}. Was bewirkt ein positives Testergebnis?`,
    [mcq(rng, { text: `Ein positives Ergebnis ${right}` }, wrongs.map((w) => ({ text: `Ein positives Ergebnis ${w}`, message: `Vergleiche $${pC(F1, E1)}$ mit $P(K)$.`, why: "Du hast das Ergebnis des Vergleichs falsch gedeutet.", tag: "falsche Deutung", next: "Vergleiche $P_{+}(K)$ mit $P(K)$." })), 3)],
    `Vor dem Test ist $P(K)$ = ${dec(grid[0][2])}. Berechne $${pC(F1, E1)}$ aus der Tafel und vergleiche beide Werte.`, `$P_{+}(K)$ = ${qText(ppv, "frac")}, $P(K)$ = ${qText(grid[0][2], "dec")}.`,
    [wl("Vergleich", `Aussagekraft ${qText(ppv, "frac")} gegen Anteil ${qText(grid[0][2], "dec")}.`, `${pC(F1, E1)}=${qTex(ppv, "frac")}${qeq(ppv, grid[0][2]) ? "=" : ">"}${qTex(grid[0][2], "dec")}=P(K)`)]);
  void prev;
  return { context: `deuten2 ${c.id} ${indep ? "unabh" : "abh"}`, intro, steps: [s1, s2] };
}

function bdL3(rng: Rng): Draft {
  const c = pick(rng, PERSONS);
  const { prev, sens, spez, f } = retry(() => {
    const prev = q(pick(rng, [2, 5, 8, 10]), 100), sens = q(pick(rng, [80, 90, 95]), 100), spez = q(pick(rng, [80, 90, 95]), 100);
    const f = testProb(prev, sens, spez);
    if ([f.a, f.b, f.c, f.d].some((v) => decPlaces(v, 3) < 0)) return null;
    return { prev, sens, spez, f };
  });
  const grid = ffGrid(f);
  const ppv = cond(f, F1, E1), npv = cond(f, F0, E0);
  const pPlus = grid[2][0];
  const k1000 = qmul(prev, q(1000)), plus1000 = qmul(pPlus, q(1000));
  const fp = qsub(q(1), spez);
  const total = ffTotal(f);
  void total;
  const claim = (t: string, ok: boolean, msg: string): { t: string; ok: boolean; msg: string } => ({ t, ok, msg });
  const pool = [
    claim(`Die meisten ${c.adj!.F} ${c.pl} haben das Merkmal K.`, qv(ppv) > 0.5, `Von den positiv Getesteten haben ${qText(ppv, "frac")} das Merkmal.`),
    claim(`Der Test erkennt ${pctShow(sens)} der ${c.adj!.E} ${c.pl}.`, true, "Das ist die Sensitivität."),
    claim(`Der Test erkennt ${pctShow(spez)} der ${c.adj!.E} ${c.pl}.`, qeq(sens, spez), "Diese Zahl ist die Spezifität, nicht die Sensitivität."),
    claim(`Von 1000 Getesteten sind etwa ${nText(qv(plus1000))} positiv.`, true, `Positiv sind ${qText(qmul(pPlus, q(100)), "dec")} % aller Getesteten.`),
    claim(`Von 1000 Getesteten sind etwa ${nText(qv(qmul(sens, q(1000))))} positiv.`, qeq(plus1000, qmul(sens, q(1000))), `Das ist die Sensitivität (${pctShow(sens)}), angewandt auf alle 1000 Getesteten. Richtig sind ${pctShow(sens)} von den ${nText(qv(k1000))} Personen mit Merkmal, also ${nText(qv(qmul(prev, qmul(sens, q(1000)))))}.`),
    claim(`Von 1000 Getesteten haben etwa ${nText(qv(k1000))} das Merkmal.`, true, "Das ist die Prävalenz mal 1000."),
    claim(`Von 1000 Getesteten haben etwa ${nText(qv(qmul(k1000, q(5))))} das Merkmal.`, false, "Die Prävalenz mal 1000 ist kleiner."),
    claim(`Wer negativ getestet wird, hat das Merkmal mit Sicherheit nicht.`, false, `Es bleibt ein kleiner Rest: ${qText(cond(f, F0, E1), "frac")} der negativ Getesteten haben das Merkmal.`),
    claim(`Ein positives Ergebnis macht das Merkmal wahrscheinlicher als vor dem Test.`, qv(ppv) > qv(prev), "Vergleiche die Aussagekraft mit der Prävalenz."),
    claim(`Etwa ${pctShow(fp)} der ${c.adj!.En} ${c.pl} werden fälschlich positiv getestet.`, true, "Das ist der falsche Alarm: 100 % minus Spezifität."),
    claim(`Unter den ${c.adj!.F} ${c.pl} sind mehr ohne als mit dem Merkmal K.`, qv(ppv) < 0.5, `Von den positiv Getesteten haben ${qText(ppv, "frac")} das Merkmal.`),
    claim(`Nach einem negativen Ergebnis ist das Merkmal unwahrscheinlicher als vor dem Test.`, qv(cond(f, F0, E1)) < qv(prev), "Vergleiche den Anteil nach negativem Ergebnis mit der Prävalenz."),
  ];
  const uniq = pool.filter((x, i, arr) => arr.findIndex((y) => y.t === x.t) === i);
  const rights = uniq.filter((x) => x.ok).map((x): Opt => ({ text: x.t })), wrongsP = uniq.filter((x) => !x.ok).map((x): Opt => ({ text: x.t, message: `Das stimmt nicht: ${x.msg}`, why: x.msg, tag: "falsche Aussage", next: "Rechne die Aussage an der Tafel mit 1000 Personen nach." }));
  const multi = retry(() => mcqMulti(rng, rights, wrongsP, 4, 1, 3));
  const intro: Content[] = [text(`${c.pop(1000)}: ${c.draw} ${legendT(c)} Die Tafel zeigt die Wahrscheinlichkeiten.`), ffContent(f, { rows: headRows, cols: headCols, cell: (_i, _j, v) => [dec(v)] })];
  const s1 = step("Welche Aussagen zu dieser Reihenuntersuchung stimmen? Wähle alle richtigen aus.", [multi],
    "Prüfe jede Aussage an einer Tafel mit 1000 Personen.", "Jede Aussage lässt sich an der Tafel nachrechnen.",
    multi.options.map((o) => { const x = pool.find((p) => p.t === o)!; return wl(x.ok ? "stimmt" : "stimmt nicht", `${x.t} ${x.msg}`); }));
  const s2 = { ...step("Wie viele von 1000 Getesteten sind etwa positiv?", [text("Etwa ", ng(qv(plus1000), { unit: c.pl === "Personen" ? "Personen" : c.pl, width: 4, mistakes: [mq(qmul(sens, q(1000)), "Das sind die positiven Tests unter den Fällen mit Merkmal. Gefragt sind die positiven Tests unter allen Getesteten.", "Du hast nur die Fälle mit Merkmal betrachtet.", "test.nur-kranke", { tag: "nur mit Merkmal" })] }))],
    `Die positiven Tests kommen aus 2 Zeilen der Tafel. Welche zwei Felder addierst du?`, `${nText(qv(plus1000))}.`,
    [wl("Positive Tests", "Zeile K: Sensitivität; Zeile K̄: falscher Alarm.", `1000\\cdot\\left(${qTex(grid[0][0], "dec")}+${qTex(grid[1][0], "dec")}\\right)=1000\\cdot ${qTex(pPlus, "dec")}=${nText(qv(plus1000))}`)]),
    hintRetry: `Die positiven Felder beider Zeilen sind ${dec(grid[0][0])} und ${dec(grid[1][0])}. Addiere sie und multipliziere mit 1000.` };
  void [npv, roundTo, randInt, qadd, qsub];
  return { context: `deuten3 ${c.id}`, intro, steps: [s1, s2] };
}
const bdBlock = (level: number, rng: Rng): Draft => (level === 1 ? bdL1(rng) : level === 2 ? bdL2(rng) : bdL3(rng));

export const k8bBed3: BlockDef[] = [
  { id: "bedingt-test-kenngroessen", levels: ALL, generate: tkBlock },
  { id: "bedingt-deuten", levels: ALL, generate: bdBlock },
];
void [E0, F0, ffMarg];
export type { Mistake };
