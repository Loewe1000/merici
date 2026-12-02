// Jahrgang 12/13 · Kapitel 8.4 (Teil 1): bedingt-notation-lesen, bedingt-tafel-wahrscheinlichkeiten, bedingt-aus-tafel, bedingt-formel.
// Tafeln und Ereignisse aus util-k12-k8-tafel (Köpfe als $…$, Gegenereignis \overline{E}); alle Rechnungen exakt über Brüche.

import type { BlockDef, Content, Mistake, Rng, SelectGap } from "../types";
import {
  ALL_CONDS, EVCTX, SYM_PAIRS, TESTCTX, E0, E1, F0, F1, askCond, cond, ffCell, ffContent, ffGrid, ffHead, ffMarg, ffProb, ffRows, ffTotal, nicePair, opp, pctText, propOf, solveGrid, symOf, tAnd, tCond, tProb, evSentence,
  type Ev, type FF, type EvCtx, type Syms,
} from "./util-k12-k8-tafel";
import { ALL, coin, decPlaces, fgq, fh, mcq, mq, ng, nText, pick, q, qcmp, qdiv, qeq, qmul, qsub, qTex, qText, qv, randInt, retry, sample, shuffle, step, tex, text, wl, type Draft, type Opt, type Q } from "./util-k12-k8b";

const slotSel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });
const evTexOf = (s: Syms, ev: Ev): string => (ev.neg ? `\\overline{${symOf(s, ev)}}` : symOf(s, ev));
const upper = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
/** Legende: „$E$: Die Person fährt …“ */
const legend = (c: EvCtx, s: Syms): string => `$${s.e}$: ${evSentence(c, E1)} $${s.f}$: ${evSentence(c, F1)}`;
const pctTex = (v: Q): string => `${qTex(qmul(v, q(100)), "dec")}\\,\\%`;
const pAt = (k: number): string => `${k}`;
void pAt;

// ===========================================================================
// bedingt-notation-lesen

interface Exp { setup: string; E: string; F: string; Em: string; Fm: string }
const EXPS: Exp[] = [
  { setup: "Eine Münze wird dreimal geworfen.", E: "beim ersten Wurf Zahl fällt", F: "dreimal Zahl fällt", Em: "beim ersten Wurf fällt Zahl", Fm: "es fällt dreimal Zahl" },
  { setup: "Ein Würfel wird einmal geworfen.", E: "die Augenzahl gerade ist", F: "die Augenzahl größer als 3 ist", Em: "die Augenzahl ist gerade", Fm: "die Augenzahl ist größer als 3" },
  { setup: "Zwei Würfel werden gleichzeitig geworfen.", E: "die Augensumme größer als 8 ist", F: "mindestens eine 6 fällt", Em: "die Augensumme ist größer als 8", Fm: "mindestens eine 6 fällt" },
  { setup: "Aus einer Urne werden zwei Kugeln nacheinander gezogen.", E: "die erste Kugel rot ist", F: "beide Kugeln rot sind", Em: "die erste Kugel ist rot", Fm: "beide Kugeln sind rot" },
  { setup: "Aus einem Skatblatt wird eine Karte gezogen.", E: "die Karte rot ist", F: "die Karte eine Dame ist", Em: "die Karte ist rot", Fm: "die Karte ist eine Dame" },
];

function nlL1(rng: Rng): Draft {
  const ex = pick(rng, EXPS);
  const [e, f] = pick(rng, SYM_PAIRS);
  const lefts = [`$P_{${e}}(${f})$`, `$P_{${f}}(${e})$`, `$P(${e}\\cap ${f})$`, `$P(${f})$`];
  const rights = [
    `Wahrscheinlichkeit, dass ${ex.F}, wenn man weiß, dass ${ex.E}`,
    `Wahrscheinlichkeit, dass ${ex.E}, wenn man weiß, dass ${ex.F}`,
    `Wahrscheinlichkeit, dass ${ex.E} und ${ex.F}`,
    `Wahrscheinlichkeit, dass ${ex.F} (ohne Vorwissen)`,
  ];
  const lo = shuffle(rng, [0, 1, 2, 3]), ro = shuffle(rng, [0, 1, 2, 3]);
  const left = lo.map((i) => lefts[i]), right = ro.map((i) => rights[i]);
  const answer = lo.map((i) => ro.indexOf(i));
  const msg = (i: number, j: number): { m: string; why: string; next: string } => {
    if (i <= 1 && j <= 1) return { m: "Bedingung und gefragtes Ereignis sind vertauscht: Das tiefgestellte Ereignis nennt, was man schon weiß.", why: "Du hast Index und Klammer vertauscht.", next: "Das Ereignis im Index ist das, was man schon weiß." };
    if (i <= 1 && j === 2) return { m: "Der Index ist die Bedingung, nicht ein „und“.", why: "Du hast den Index als Schnitt gelesen.", next: "Der Index steht für eine Bedingung, nicht für „und“." };
    if (i <= 1 && j === 3) return { m: "Mit Index wird eine Bedingung gestellt: Man weiß schon etwas.", why: "Du hast die Bedingung übersehen.", next: "Prüfe, ob unten am P ein Index steht." };
    if (i === 2) return { m: "Ohne Index fragt man nach beiden Ereignissen zugleich, nicht nach einer Bedingung.", why: "Der Schnitt P(E ∩ F) hat keinen Index.", next: "P(E ∩ F) fragt nach beiden Ereignissen zugleich." };
    return j === 2 ? { m: "P(F) fragt nur nach F, ohne ein zweites Ereignis.", why: "P(F) hat keinen Index und keinen Schnitt.", next: "Ohne Index und ohne ∩ geht es nur um F." } : { m: "P(F) ohne Index fragt nach F ohne Vorwissen.", why: "P(F) hat keinen Index.", next: "Ohne Index gibt es keine Bedingung." };
  };
  const mistakes: { left: number; right: number; message: string; why: string; next: string }[] = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (lo[a] !== ro[b]) { const x = msg(lo[a], ro[b]); mistakes.push({ left: a, right: b, message: x.m, why: x.why, next: x.next }); }
  const s1 = step("Ordne jeder Schreibweise den passenden Satz zu.", [{ t: "match", left, right, answer, mistakes }],
    `Nimm $P_{${e}}(${f})$: Welches Ereignis steht im Index, welches in der Klammer?`, "Der Index nennt die Bedingung, die Klammer das gefragte Ereignis.",
    lefts.map((l, i) => wl(`Schreibweise ${i + 1}`, rights[i] + ".", l.replace(/\$/g, ""))));
  const kind = pick(rng, [0, 1, 2]);
  const asked = [`P_{${e}}(${f})`, `P_{${f}}(${e})`, `P_{\\overline{${e}}}(${f})`][kind];
  const answerOpt = [`$${e}$`, `$${f}$`, `$\\overline{${e}}$`][kind];
  const pool = [`$${e}$`, `$${f}$`, `$\\overline{${e}}$`, `$\\overline{${f}}$`, `$${e}\\cap ${f}$`].filter((x) => x !== answerOpt);
  const s2 = step("Welches Ereignis wird als bekannt vorausgesetzt?", [text(`$${asked}$`), mcq(rng, answerOpt, sample(rng, pool, 3), 4)],
    `Der Index von $${asked}$: Welches Ereignis ist dort unten am P?`, `Vorausgesetzt wird ${answerOpt}.`,
    [wl("Bedingung", "Das tiefgestellte Ereignis ist die Bedingung.", asked)]);
  return { context: `notation ${EXPS.indexOf(ex)}`, intro: [text(`${ex.setup} $${e}$: ${ex.Em}. $${f}$: ${ex.Fm}.`)], steps: [s1, s2] };
}

function nlL2(rng: Rng): Draft {
  const c = pick(rng, TESTCTX);
  const [k, t] = c.syms!;
  const s: Syms = { e: k, f: t };
  const items: { g: Ev; t: Ev }[] = [{ g: F1, t: E1 }, { g: E0, t: F1 }, { g: E1, t: F0 }, { g: F0, t: E0 }];
  const used = sample(rng, items, 3);
  const lefts = used.map((u) => `$${tCond(s, u.g, u.t)}$`);
  const rights = used.map((u) => askCond(c, u.g, u.t));
  const ro = shuffle(rng, [0, 1, 2]);
  const right = ro.map((i) => rights[i]);
  const answer = [0, 1, 2].map((i) => ro.indexOf(i));
  const mistakes: { left: number; right: number; message: string }[] = [];
  used.forEach((u, i) => used.forEach((v, j) => {
    if (i !== j) mistakes.push({ left: i, right: ro.indexOf(j), message: u.g.side === v.g.side ? "Prüfe, ob das Gegenereignis gemeint ist: Der Überstrich im Index oder in der Klammer ändert die Frage." : "Das tiefgestellte Ereignis nennt, was man schon weiß; es steht nicht in der Klammer." });
  }));
  const s1 = step("Ordne jede Schreibweise der passenden Frage zu.", [{ t: "match", left: lefts, right, answer, mistakes }],
    "Lies zuerst den Index: Was ist schon bekannt? Dann die Klammer: Wonach wird gefragt?", "Index = Bedingung, Klammer = gefragtes Ereignis.",
    used.map((u, i) => wl(`Frage ${i + 1}`, rights[i], tCond(s, u.g, u.t))));
  const q2 = pick(rng, items);
  const adj = c.adj!;
  const grp = (ev: Ev): string => `alle ${ev.side === "E" ? (ev.neg ? adj.En : adj.E) : ev.neg ? adj.Fn : adj.F} ${c.pl}`;
  const rightOpt = grp(q2.g);
  const wrongPool = [grp(opp(q2.g)), grp({ side: q2.t.side, neg: false }), grp({ side: q2.t.side, neg: true }), `alle ${c.pl}`].filter((x, i, a) => x !== rightOpt && a.indexOf(x) === i);
  const s2 = step("Welche Gruppe ist die Bezugsgruppe (steht im Nenner)?", [text(`$${tCond(s, q2.g, q2.t)}$`), mcq(rng, { text: rightOpt }, wrongPool.map((w) => ({ text: w, message: "Der Index nennt die Gruppe, auf die sich die Wahrscheinlichkeit bezieht.", why: "Du hast eine andere Gruppe als den Index gewählt.", tag: "falsche Gruppe", next: "Lies den Index als Bedingung: Er legt die Gruppe im Nenner fest." })), 4)],
    `Nimm $${tCond(s, q2.g, q2.t)}$: Welches Ereignis steht im Index, und welche Gruppe ist das?`, `Bezugsgruppe: ${rightOpt}.`,
    [wl("Bezugsgruppe", "Die Bedingung im Index legt die Gruppe fest.", tCond(s, q2.g, q2.t))]);
  return { context: `test-notation ${c.id}`, intro: [text(`${c.pop(pick(rng, c.ns))}. $${k}$: ${evSentence(c, E1)} $${t}$: ${evSentence(c, F1)}`)], steps: [s1, s2] };
}

function nlL3(rng: Rng): Draft {
  const c = pick(rng, EVCTX);
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const g: Ev = pick(rng, [E1, E1, E0, F1, F1, F0]);
  const tg: Ev = { side: g.side === "E" ? "F" : "E", neg: coin(rng, 0.25) };
  const order = shuffle(rng, [E1, F1, E0, F0]);
  const opts = order.map((ev) => `$${evTexOf(s, ev)}$`);
  const gi = order.findIndex((ev) => ev.side === g.side && ev.neg === g.neg), ti = order.findIndex((ev) => ev.side === tg.side && ev.neg === tg.neg);
  const m: Content = { t: "math", tex: tex`P_{\slot{0}}(\slot{1})`, slots: [slotSel(opts, gi), slotSel(opts, ti)] };
  const intro: Content[] = [text(`${c.pop(pick(rng, c.ns))}: ${c.draw} ${legend(c, s)}`)];
  const s1 = step("Schreibe die Frage als bedingte Wahrscheinlichkeit.", [text(`**${askCond(c, g, tg)}**`), m],
    "Welcher Teil der Frage steht im „wenn“-Teil? Er gehört in den Index von $P$.", `Gesucht: $${tCond(s, g, tg)}$.`,
    [wl("Bedingung", `Bekannt ist: ${upper(c.one)} ${propOf(c, g).main}. Gefragt ist: ${upper(c.one)} ${propOf(c, tg).main}.`, tCond(s, g, tg))]);
  const rightQ = askCond(c, g, tg);
  const wrongs = [askCond(c, tg, g), askCond(c, opp(g), tg), askCond(c, g, opp(tg)), askCond(c, opp(tg), opp(g))].filter((x, i, a) => x !== rightQ && a.indexOf(x) === i);
  const s2 = step("Welche Frage gehört zu dieser Schreibweise?", [text(`$${tCond(s, g, tg)}$`), mcq(rng, { text: rightQ }, wrongs.map((w) => ({ text: w, message: w === askCond(c, tg, g) ? "Bedingung und gefragtes Ereignis sind vertauscht." : "Prüfe, ob der Überstrich bei Index und Klammer zur Frage passt.", why: w === askCond(c, tg, g) ? "Du hast Index und Klammer vertauscht." : "Du hast ein Gegenereignis verwechselt.", tag: w === askCond(c, tg, g) ? "vertauscht" : "Gegenereignis", next: w === askCond(c, tg, g) ? "Der Index ist die Bedingung: Was steht unten am P?" : "Achte auf die Überstriche bei Index und Klammer." })), 4)],
    `Schau unten am P von $${tCond(s, g, tg)}$: Welches Ereignis steht im Index?`, "Der Index steht im „wenn“-Teil.",
    [wl("Frage", rightQ, tCond(s, g, tg))]);
  void [pick]; void randInt;
  return { context: `notation-wort ${c.id}`, intro, steps: [s1, s2] };
}

// ===========================================================================
// Tafel-Hilfen für Prozent-Tafeln

const cellTex = (s: Syms, i: number, j: number): string => {
  if (i < 2 && j < 2) return tAnd(s, i === 0 ? E1 : E0, j === 0 ? F1 : F0);
  if (i < 2) return tProb(s, i === 0 ? E1 : E0);
  if (j < 2) return tProb(s, j === 0 ? F1 : F0);
  return "1";
};
interface DerivL { i: number; j: number; how: "sum" | "diff"; from: [number, number][]; sum: [number, number] }
function derivTex(d: DerivL, g: Q[][], s: Syms, show: (v: Q) => string): string {
  const name = cellTex(s, d.i, d.j), val = show(g[d.i][d.j]);
  if (d.how === "sum") return `${name}=${d.from.map(([i, j]) => cellTex(s, i, j)).join("+")}=${d.from.map(([i, j]) => show(g[i][j])).join("+")}=${val}`;
  const sumCell = d.sum;
  const others = d.from.filter(([i, j]) => !(i === sumCell[0] && j === sumCell[1]));
  return `${name}=${cellTex(s, sumCell[0], sumCell[1])}-${others.map(([i, j]) => cellTex(s, i, j)).join("-")}=${show(g[sumCell[0]][sumCell[1]])}-${others.map(([i, j]) => show(g[i][j])).join("-")}=${val}`;
}

/** Tafel mit Prozentwerten; Lücken an gaps ("i,j"), mist = Fehlerwerte je Lücke */
function pctTable(f: FF, rows: [string, string], cols: [string, string], gaps: Set<string>, mist: (i: number, j: number) => Mistake[] = () => []): Content {
  return ffContent(f, {
    rows, cols, cell: (i, j, v) => (gaps.has(`${i},${j}`) ? [ng(qv(qmul(v, q(100))), { unit: "%", width: 4, ...(mist(i, j).length ? { mistakes: mist(i, j) } : {}) })] : [pctText(v)]),
  });
}

function pickGaps(rng: Rng): Set<string> {
  return retry(() => {
    const inner = [[0, 0], [0, 1], [1, 0], [1, 1]], margins = [[0, 2], [1, 2], [2, 0], [2, 1]];
    const a = pick(rng, inner), m = pick(rng, margins);
    const chosen = new Set<string>([`${a[0]},${a[1]}`, `${m[0]},${m[1]}`]);
    const known = [0, 1, 2].map((i) => [0, 1, 2].map((j) => !chosen.has(`${i},${j}`)));
    return solveGrid(known).ok ? chosen : null;
  });
}

// ===========================================================================
// bedingt-tafel-wahrscheinlichkeiten

function tpL1(rng: Rng): Draft {
  const c = pick(rng, EVCTX);
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const ff = nicePair(rng, { n: c.ns.filter((n) => 100 % n === 0 || n === 50), maxDen: 100, min: 2, ok: (x) => ffRows(x).every((r) => qcmp(qdiv(r, q(20)), q(1, 5)) >= 0) });
  const P = ffProb(ff), grid = ffGrid(P);
  const gaps = pickGaps(rng);
  const known = [0, 1, 2].map((i) => [0, 1, 2].map((j) => !gaps.has(`${i},${j}`)));
  const { steps: ds } = solveGrid(known);
  const mist = (i: number, j: number): Mistake[] => (i < 2 && j < 2 && !qeq(grid[i][2], grid[i][j])
    ? [mq(qmul(grid[i][2], q(100)), "Das Feld gehört zu beiden Merkmalen zugleich, nicht nur zu einem.", "Du hast den Randwert der Zeile statt des Feldes eingetragen.", "tafel.rand-statt-schnitt", { tag: "Randwert statt Feld" })]
    : []);
  const rows: [string, string] = [c.E.head, c.E.headNeg], cols: [string, string] = [c.F.head, c.F.headNeg];
  const intro: Content[] = [text(`${c.pop(qv(ffTotal(ff)))}: ${c.draw} ${legend(c, s)} Die Tafel zeigt Wahrscheinlichkeiten.`)];
  const s1 = { ...step("Ergänze die fehlenden Werte der Tafel.", [pctTable(P, rows, cols, gaps, mist)],
    "Es fehlen 2 Werte. Welche Zeile oder Spalte liefert den ersten?", "Jeder fehlende Wert folgt aus Summe oder Differenz.",
    ds.map((d, k) => wl(`Lücke ${k + 1}`, d.how === "sum" ? "Randwert = Summe der beiden Felder." : "Feld = Randwert − anderes Feld.", derivTex(d, grid, s, pctTex)))),
    hintRetry: ds[0].how === "sum"
      ? `Addiere für die erste Lücke ${ds[0].from.map(([i, j]) => pctText(grid[i][j])).join(" + ")}.`
      : `Ziehe für die erste Lücke ${ds[0].from.filter(([i, j]) => !(i === ds[0].sum[0] && j === ds[0].sum[1])).map(([i, j]) => pctText(grid[i][j])).join(" + ")} von ${pctText(grid[ds[0].sum[0]][ds[0].sum[1]])} ab.`,
  };
  const pairEv = pick(rng, [[E1, F1], [E1, F0], [E0, F1], [E0, F0]] as [Ev, Ev][]);
  const where = (re: Ev, ce: Ev) => `in Zeile „${re.neg ? rows[1] : rows[0]}“, Spalte „${ce.neg ? cols[1] : cols[0]}“`;
  const rightPos = where(pairEv[0], pairEv[1]);
  const wrong: Opt[] = [];
  for (const re of [E1, E0]) for (const ce of [F1, F0]) if (where(re, ce) !== rightPos) wrong.push({ text: where(re, ce), message: "Prüfe Zeile und Spalte: Das Ereignis vorn in der Klammer gehört zur Zeile, das hintere zur Spalte.", why: "Du hast Zeile oder Spalte mit dem Gegenereignis verwechselt.", tag: "Zeile oder Spalte" });
  const s2 = step("Wo steht diese Wahrscheinlichkeit in der Tafel?", [text(`$${tAnd(s, pairEv[0], pairEv[1])}$`), mcq(rng, { text: rightPos }, wrong, 4)],
    `Nimm $${tAnd(s, pairEv[0], pairEv[1])}$: Welches Ereignis gehört zur Zeile, welches zur Spalte?`, `Die Wahrscheinlichkeit steht ${rightPos}.`,
    [wl("Lage", "Zeile und Spalte der beiden Ereignisse treffen sich im Feld.", tAnd(s, pairEv[0], pairEv[1]))]);
  return { context: `tafel-prozent ${c.id}`, intro, steps: [s1, s2] };
}

function tpL2(rng: Rng): Draft {
  const [e, f] = pick(rng, SYM_PAIRS);
  const ff = nicePair(rng, { n: [20, 25, 50, 100], maxDen: 100, min: 2 });
  const P = ffProb(ff), grid = ffGrid(P);
  const pe = grid[0][2], pf = grid[2][0], pef = grid[0][0];
  const intro: Content[] = [text(`Von zwei Ereignissen $${e}$ und $${f}$ weiß man: $P(${e})=${pctTex(pe)}$, $P(${f})=${pctTex(pf)}$ und $P(${e}\\cap ${f})=${pctTex(pef)}$.`)];
  const rows: [string, string] = [ffHead(e, false), ffHead(e, true)], cols: [string, string] = [ffHead(f, false), ffHead(f, true)];
  const gapField = (v: Q, extra: Partial<Parameters<typeof ng>[1]> = {}) => [ng(qv(qmul(v, q(100))), { unit: "%", width: 4, ...extra })];
  const t1 = ffContent(P, {
    rows, cols, cell: (i, j, v) => {
      if ((i === 1 && j === 2) || (i === 2 && j === 1)) return gapField(v);
      return (i === 0 && j === 0) || (i === 0 && j === 2) || (i === 2 && j === 0) || (i === 2 && j === 2) ? [pctText(v)] : [""];
    },
  });
  const s1 = { ...step("Berechne die beiden fehlenden Randwerte.", [t1],
    `Die Zeile ${e} hat den Randwert ${pctText(pe)}. Welche Rechnung liefert daraus den Randwert der Zeile $\\overline{${e}}$?`, `P(${e}̄) = ${pctText(grid[1][2])}, P(${f}̄) = ${pctText(grid[2][1])}.`,
    [wl(`Gegenereignis von ${e}`, "Ein Ereignis und sein Gegenereignis ergeben zusammen 100 %.", `P(\\overline{${e}})=1-P(${e})=100\\,\\%-${pctTex(pe)}=${pctTex(grid[1][2])}`),
      wl(`Gegenereignis von ${f}`, "Ebenso für das zweite Ereignis.", `P(\\overline{${f}})=1-P(${f})=100\\,\\%-${pctTex(pf)}=${pctTex(grid[2][1])}`)]),
    hintRetry: `Der fehlende Randwert der Zeile $\\overline{${e}}$ ist 100 % − ${pctText(pe)}. Rechne ebenso für die Spalte $\\overline{${f}}$.`,
  };
  const wrongD = qsub(grid[1][2], grid[2][0]);
  const dMis: Mistake[] = qeq(wrongD, grid[1][1]) || wrongD[0] <= 0 ? [] : [mq(qmul(wrongD, q(100)), "Das Feld gehört zu beiden Gegenereignissen: erst das Feld daneben bestimmen, dann den Rest.", "Du hast zwei Randwerte voneinander abgezogen statt ein Feld und seinen Nachbarn.", "tafel.rand-minus-rand", { tag: "Randwerte statt Felder" })];
  const t2 = ffContent(P, {
    rows, cols, cell: (i, j, v) => ((i === 0 && j === 1) || (i === 1 && j === 0) ? gapField(v) : i === 1 && j === 1 ? gapField(v, dMis.length ? { mistakes: dMis } : {}) : [pctText(v)]),
  });
  const s2 = { ...step("Berechne die drei übrigen Felder.", [t2],
    `Im Feld $${e}\\cap ${f}$ stehen ${pctText(pef)}. Wie kommst du mit dem Randwert ${pctText(pe)} auf $${e}\\cap\\overline{${f}}$?`, `Die drei Felder: ${[grid[0][1], grid[1][0], grid[1][1]].map(pctText).join("; ")}.`,
    [wl("Feld E ∩ F̄", "Zeile von E: Randwert minus das Feld E ∩ F.", `P(${e}\\cap\\overline{${f}})=P(${e})-P(${e}\\cap ${f})=${pctTex(pe)}-${pctTex(pef)}=${pctTex(grid[0][1])}`),
      wl("Feld Ē ∩ F", "Spalte von F: Randwert minus das Feld E ∩ F.", `P(\\overline{${e}}\\cap ${f})=P(${f})-P(${e}\\cap ${f})=${pctTex(pf)}-${pctTex(pef)}=${pctTex(grid[1][0])}`),
      wl("Feld Ē ∩ F̄", "Zeile von Ē: Randwert minus das Feld Ē ∩ F.", `P(\\overline{${e}}\\cap\\overline{${f}})=P(\\overline{${e}})-P(\\overline{${e}}\\cap ${f})=${pctTex(grid[1][2])}-${pctTex(grid[1][0])}=${pctTex(grid[1][1])}`)]),
    hintRetry: `Im Feld $${e}\\cap ${f}$ stehen ${pctText(pef)}. Für $${e}\\cap\\overline{${f}}$ ziehst du das von ${pctText(pe)} ab.`,
  };
  return { context: "tafel-erg", intro, steps: [s1, s2] };
}

export interface Prod { rows: [string, string]; from: [string, string]; what: string; bad: string; good: string; intro: (n: string) => string; rate: (i: number, p: number) => string }
export const PRODS: Prod[] = [
  { rows: ["Frühschicht", "Spätschicht"], from: ["aus der Frühschicht", "aus der Spätschicht"], what: "Teile", bad: "Ausschuss", good: "in Ordnung", intro: (n) => `In einem Werk werden ${n} Teile in zwei Schichten gefertigt.`, rate: (i, p) => `In der ${["Frühschicht", "Spätschicht"][i]} sind ${p} % der Teile Ausschuss.` },
  { rows: ["Lieferant A", "Lieferant B"], from: ["von Lieferant A", "von Lieferant B"], what: "Äpfel", bad: "druckstellig", good: "einwandfrei", intro: (n) => `Ein Großhandel erhält ${n} Äpfel von zwei Lieferanten.`, rate: (i, p) => `Bei Lieferant ${["A", "B"][i]} sind ${p} % der Äpfel druckstellig.` },
  { rows: ["Linie 1", "Linie 2"], from: ["von Linie 1", "von Linie 2"], what: "Platinen", bad: "fehlerhaft", good: "fehlerfrei", intro: (n) => `Auf zwei Fertigungslinien entstehen ${n} Platinen.`, rate: (i, p) => `Auf Linie ${i + 1} sind ${p} % der Platinen fehlerhaft.` },
  { rows: ["Filiale Nord", "Filiale Süd"], from: ["aus der Filiale Nord", "aus der Filiale Süd"], what: "Bestellungen", bad: "retourniert", good: "behalten", intro: (n) => `Ein Versandhaus bearbeitet ${n} Bestellungen aus zwei Filialen.`, rate: (i, p) => `Aus der Filiale ${["Nord", "Süd"][i]} werden ${p} % der Bestellungen retourniert.` },
];

/** Zwei Gruppen mit Anteilen (Prozent): ganze Anzahlen, Gesamtzahl mit höchstens drei Nachkommastellen je Feld */
export function prodNumbers(rng: Rng): { n1: number; n2: number; p1: number; p2: number } {
  return retry(() => {
    const a = pick(rng, [50, 100, 150, 200, 250, 300, 400]), b = pick(rng, [50, 100, 150, 200, 250, 300]);
    const N = a + b;
    if (![200, 250, 400, 500, 1000].includes(N)) return null;
    const pa = pick(rng, [1, 2, 3, 4, 5, 6, 8]), pb = pick(rng, [1, 2, 3, 4, 5, 6, 8]);
    if (pa === pb) return null;
    const k1 = (pa * a) / 100, k2 = (pb * b) / 100;
    if (!Number.isInteger(k1) || !Number.isInteger(k2)) return null;
    if ([k1, a - k1, k2, b - k2].some((k) => decPlaces(q(k, N), 3) < 0)) return null;
    return { n1: a, n2: b, p1: pa, p2: pb };
  });
}

function tpL3(rng: Rng): Draft {
  const c = pick(rng, PRODS);
  const { n1, n2, p1, p2 } = prodNumbers(rng);
  const k1 = (p1 * n1) / 100, k2 = (p2 * n2) / 100, N = n1 + n2;
  const cnt: FF = { a: q(k1), b: q(n1 - k1), c: q(k2), d: q(n2 - k2) };
  const prob = ffProb(cnt);
  const intro: Content[] = [text(`${c.intro(String(N))} ${c.rate(0, p1)} ${c.rate(1, p2)} Untersucht wurden ${n1} ${c.what} ${c.from[0]} und ${n2} ${c.from[1]}.`)];
  const gapCell = (i: number, j: number) => i < 2 || j < 2;
  const gapInner = (i: number, j: number) => (i < 2 && j < 2) || (i === 2 && j < 2);
  void gapCell;
  const t1 = ffContent(cnt, { rows: [...c.rows], cols: [c.bad, c.good], cell: (i, j, v) => (gapInner(i, j) ? [ng(qv(v), { width: 4 })] : [nText(qv(v))]) });
  const s1 = { ...step(`Trage die Anzahlen in die Tafel ein.`, [t1],
    `Wie viele der ${n1} ${c.what} der ersten Zeile sind betroffen (${p1} %)?`, "Anzahl = Prozentsatz · Zeilensumme.",
    [wl(c.rows[0], `${p1} % von ${n1}.`, `${p1}\\,\\%\\text{ von }${n1}=${qTex(q(p1, 100), "dec")}\\cdot ${n1}=${k1}`),
      wl(c.rows[1], `${p2} % von ${n2}.`, `${p2}\\,\\%\\text{ von }${n2}=${qTex(q(p2, 100), "dec")}\\cdot ${n2}=${k2}`),
      wl("Rest und Summen", "Der Rest jeder Zeile ist nicht betroffen; die Spalten werden addiert.", `${n1}-${k1}=${n1 - k1},\\qquad ${n2}-${k2}=${n2 - k2},\\qquad ${k1}+${k2}=${k1 + k2}`)]),
    hintRetry: `Rechne ${p1} % als ${qText(q(p1, 100), "dec")} und multipliziere mit ${n1}.`,
  };
  const t2 = ffContent(prob, { rows: [...c.rows], cols: [c.bad, c.good], cell: (i, j, v) => (gapInner(i, j) ? [ng(qv(v), { width: 5 })] : [qText(v, "dec")]) });
  const s2 = { ...step(`Teile jede Anzahl durch ${N}: Trage die Wahrscheinlichkeiten ein (als Dezimalzahl).`, [t2],
    `Nimm das Feld ${c.bad} der ersten Zeile: Welche Anzahl teilst du durch ${N}?`, "Wahrscheinlichkeit = Anzahl : Gesamtzahl.",
    [[k1, prob.a], [n1 - k1, prob.b], [k2, prob.c], [n2 - k2, prob.d]].map(([k, v], i) => wl(`Feld ${i + 1}`, `${k as number} von ${N}.`, `\\frac{${k as number}}{${N}}=${qTex(v as Q, "dec")}`))),
    hintRetry: `Teile die Zahl im Feld „${c.bad}“ der ersten Zeile, also ${k1}, durch ${N}.`,
  };
  return { context: `tafel-text ${c.what}`, intro, steps: [s1, s2] };
}

const tpBlock = (level: number, rng: Rng): Draft => (level === 1 ? tpL1(rng) : level === 2 ? tpL2(rng) : tpL3(rng));

// ===========================================================================
// bedingt-aus-tafel

const pName = (s: Syms, g: Ev, t: Ev): string => tCond(s, g, t);
/** Rechnung P_g(t) = Feld : Summe */
function condWorked(f: FF, s: Syms, g: Ev, t: Ev, sty: "dec" | "frac" = "dec"): string {
  const cellV = ffCell(f, g, t), marg = ffMarg(f, g), r = cond(f, g, t);
  const num = tAnd(s, ...(g.side === "E" ? [g, t] : [t, g]) as [Ev, Ev]), den = tProb(s, g);
  const frac = `\\frac{${qTex(cellV, sty)}}{${qTex(marg, sty)}}`;
  const res = qTex(r, "frac");
  return `${pName(s, g, t)}=\\frac{${num}}{${den}}=${frac}${frac === res ? "" : `=${res}`}`;
}
const GAP_CONDS: [Ev, Ev][] = [[E1, F1], [F1, E1], [E1, F0], [F1, E0]];

function atL1(rng: Rng): Draft {
  const c = pick(rng, EVCTX);
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const [g, t] = pick(rng, GAP_CONDS);
  const ff = nicePair(rng, { n: c.ns, maxDen: 8, min: 2, ok: (x) => !qeq(cond(x, g, t), qdiv(ffCell(x, g, t), ffTotal(x))) });
  const N = qv(ffTotal(ff));
  const grid = ffGrid(ff);
  const rows: [string, string] = [c.E.head, c.E.headNeg], cols: [string, string] = [c.F.head, c.F.headNeg];
  const intro: Content[] = [text(`${c.pop(N)}: ${c.draw} ${legend(c, s)}`)];
  const sumGaps = new Set(["0,2", "2,0"]);
  const t1 = ffContent(ff, { rows, cols, total: N, cell: (i, j, v) => (sumGaps.has(`${i},${j}`) ? [ng(qv(v), { width: 3 })] : [qText(v)]) });
  const s1 = { ...step(`Bestimme die Zeilensumme von ${e} und die Spaltensumme von ${f}.`, [t1],
    `Die Zeile von ${e} hat zwei Felder (${qText(grid[0][0])} und ${qText(grid[0][1])}). Was tust du mit ihnen für den Randwert?`, `Zeilensumme ${qText(grid[0][2])}, Spaltensumme ${qText(grid[2][0])}.`,
    [wl(`Zeile von ${e}`, "Beide Felder der Zeile addieren.", `${qTex(grid[0][0])}+${qTex(grid[0][1])}=${qTex(grid[0][2])}`), wl(`Spalte von ${f}`, "Beide Felder der Spalte addieren.", `${qTex(grid[0][0])}+${qTex(grid[1][0])}=${qTex(grid[2][0])}`)]),
    hintRetry: `Addiere für die Zeile von ${e} die beiden Felder ${qText(grid[0][0])} und ${qText(grid[0][1])}.`,
  };
  const naive = qdiv(ffCell(ff, g, t), q(N));
  const swap = cond(ff, t, g);
  const t2 = ffContent(ff, { rows, cols, total: N, cell: (_i, _j, v) => [qText(v)] });
  const s2 = { ...step(`Berechne ${"die bedingte Wahrscheinlichkeit"} und kürze vollständig.`, [t2, { t: "text", parts: [`$${pName(s, g, t)}=$`, fgq(cond(ff, g, t), fh([naive, "Du hast durch die Gesamtzahl geteilt. Das bedingende Ereignis legt die Bezugsgruppe fest: Teile durch ihre Summe."], [swap, "Das ist die Wahrscheinlichkeit in der Gegenrichtung. Der Index nennt die Bezugsgruppe."]), { reduce: "error" })] }],
    `Im Zähler von $${pName(s, g, t)}$ steht das Feld ${qText(ffCell(ff, g, t))}. Welche Summe gehört in den Nenner?`, `$${pName(s, g, t)}$ = ${qText(cond(ff, g, t), "frac")}.`,
    [wl("Bezugsgruppe", "Das Ereignis im Index legt die Gruppe fest, durch die geteilt wird.", condWorked(ff, s, g, t))]),
    hintRetry: `Im Nenner steht die Summe der ${g.side === "E" ? "Zeile" : "Spalte"} von $${symOf(s, g)}$, also ${qText(ffMarg(ff, g))}.`,
  };
  return { context: `aus-tafel ${c.id}`, intro, steps: [s1, s2] };
}

function atL2(rng: Rng): Draft {
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const ff = nicePair(rng, { n: [20, 20, 40, 50], maxDen: 8, min: 2 });
  const P = ffProb(ff), grid = ffGrid(P);
  const conds = sample(rng, ALL_CONDS, 3);
  const rows: [string, string] = [ffHead(e, false), ffHead(e, true)], cols: [string, string] = [ffHead(f, false), ffHead(f, true)];
  const gapSet = new Set(["0,2", "2,0", "1,2"]);
  const t1 = ffContent(P, { rows, cols, cell: (i, j, v) => (gapSet.has(`${i},${j}`) ? [ng(qv(v), { width: 4 })] : [qText(v, "dec")]) });
  const intro: Content[] = [text(`Die Tafel zeigt die Wahrscheinlichkeiten zweier Ereignisse $${e}$ und $${f}$.`)];
  const s1 = { ...step(`Bestimme $P(${e})$, $P(${f})$ und $P(\\overline{${e}})$ aus der Tafel.`, [t1],
    `Die Zeile von ${e} enthält ${qText(grid[0][0], "dec")} und ${qText(grid[0][1], "dec")}. Was tust du mit ihnen für $P(${e})$?`, `P(${e}) = ${qText(grid[0][2], "dec")}, P(${f}) = ${qText(grid[2][0], "dec")}, P(${e}̄) = ${qText(grid[1][2], "dec")}.`,
    [wl("P(E)", "Zeile von E addieren.", `P(${e})=${qTex(grid[0][0], "dec")}+${qTex(grid[0][1], "dec")}=${qTex(grid[0][2], "dec")}`), wl("P(F)", "Spalte von F addieren.", `P(${f})=${qTex(grid[0][0], "dec")}+${qTex(grid[1][0], "dec")}=${qTex(grid[2][0], "dec")}`), wl("P(Ē)", "Zeile von Ē addieren.", `P(\\overline{${e}})=${qTex(grid[1][0], "dec")}+${qTex(grid[1][1], "dec")}=${qTex(grid[1][2], "dec")}`)]),
    hintRetry: `Addiere für $P(${e})$ die beiden Felder ${qText(grid[0][0], "dec")} und ${qText(grid[0][1], "dec")}.`,
  };
  const full = ffContent(P, { rows, cols, cell: (_i, _j, v) => [qText(v, "dec")] });
  const condStep = ([g, t]: [Ev, Ev]) => {
    const r = cond(P, g, t), swap = cond(P, t, g);
    const wrongM: [Q, string][] = [[swap, `Das ist $${pName(s, t, g)}$. Der Index nennt die Bezugsgruppe: Teile durch die Summe der ${g.side === "E" ? "Zeile" : "Spalte"} des bedingenden Ereignisses.`]];
    const sameCell = qdiv(ffCell(P, g, t), ffMarg(P, t));
    if (!qeq(sameCell, r) && !qeq(sameCell, swap)) wrongM.push([sameCell, "Teile durch die Summe der Zeile bzw. Spalte des bedingenden Ereignisses, nicht des gefragten."]);
    return { ...step(`Berechne $${pName(s, g, t)}$.`, [full, { t: "text", parts: [`$${pName(s, g, t)}=$`, fgq(r, fh(...wrongM))] }],
      `Im Zähler von $${pName(s, g, t)}$ steht das Feld $${tAnd(s, g, t)}$ = ${qText(ffCell(P, g, t), "dec")}. Durch welche Randsumme teilst du?`, `$${pName(s, g, t)}$ = ${qText(r, "frac")}.`,
      [wl("Formel", "Feld : Randwert des bedingenden Ereignisses.", condWorked(P, s, g, t))]),
      hintRetry: `Teile das Feld ${qText(ffCell(P, g, t), "dec")} durch die Summe der ${g.side === "E" ? "Zeile" : "Spalte"} von $${symOf(s, g)}$.`,
    };
  };
  void [mq, tex];
  return { context: "aus-tafel-prob", intro, steps: [s1, ...conds.map(condStep)] };
}

function atL3(rng: Rng): Draft {
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const c = pick(rng, EVCTX);
  const ff = nicePair(rng, { n: [20, 20, 40, 50], maxDen: 8, min: 2 });
  const P = ffProb(ff);
  const [g, t] = pick(rng, [[F0, E1], [E1, F0], [E0, F0], [F0, E0], [E0, F1], [F1, E0]] as [Ev, Ev][]);
  const intro: Content[] = [text(`${c.pop(pick(rng, c.ns))}: ${c.draw} ${legend(c, s)}`), ffContent(P, { rows: [ffHead(e, false), ffHead(e, true)], cols: [ffHead(f, false), ffHead(f, true)], cell: (_i, _j, v) => [qText(v, "dec")] })];
  const r = cond(P, g, t);
  const cellV = ffCell(P, g, t), marg = ffMarg(P, g);
  const eq = (num: Q, den: Q) => `$${pName(s, g, t)}=\\frac{${qTex(num, "dec")}}{${qTex(den, "dec")}}$`;
  const cands: [Q, Q, string][] = [
    [cellV, ffMarg(P, t), "Im Nenner steht die Wahrscheinlichkeit des bedingenden Ereignisses, nicht des gefragten."],
    [cellV, q(1), "Im Nenner steht nicht die Gesamtwahrscheinlichkeit 1, sondern die Summe der Bezugsgruppe."],
    [ffCell(P, opp(g), t), ffMarg(P, opp(g)), "Das ist die Gegenrichtung: Das bedingende Ereignis steht nicht im Index."],
    [ffCell(P, g, opp(t)), marg, "Im Zähler muss das Feld stehen, in dem beide Ereignisse eintreten, nicht das Gegenereignis des gefragten."],
  ];
  const wrongs = cands.filter(([a, b]) => !qeq(qdiv(a, b), r)).map(([a, b, m]): Opt => ({ text: eq(a, b), message: m, why: "Die Zahlen für Zähler und Nenner passen nicht zur Bedingung im Index.", tag: "falsche Gleichung" }));
  const dedup = wrongs.filter((w, i, a) => a.findIndex((x) => x.text === w.text) === i);
  const s1 = step("Welche Gleichung berechnet die gesuchte Wahrscheinlichkeit?", [text(`**${askCond(c, g, t)}**`), mcq(rng, { text: eq(cellV, marg) }, dedup, 4)],
    `Prüfe bei jeder Gleichung den Nenner: Welche hat die Gruppe aus dem Index von $${pName(s, g, t)}$ im Nenner?`, `Richtig: $${pName(s, g, t)}$ = ${qText(cellV, "dec")} : ${qText(marg, "dec")}.`,
    [wl("Gleichung", "Zähler: Feld der beiden Ereignisse; Nenner: Summe des bedingenden Ereignisses.", condWorked(P, s, g, t))]);
  const s2 = step("Berechne die Wahrscheinlichkeit und kürze vollständig.", [text(`$${pName(s, g, t)}=$`, fgq(r, fh(...dedup.length ? cands.filter(([a, b]) => !qeq(qdiv(a, b), r)).slice(0, 3).map(([a, b, m]) => [qdiv(a, b), m] as [Q, string]) : [])))],
    `Nimm die Gleichung aus dem vorigen Schritt: Welcher gemeinsame Teiler steckt in Zähler und Nenner?`, `$${pName(s, g, t)}$ = ${qText(r, "frac")}.`,
    [wl("Ergebnis", "Zahlen einsetzen und kürzen.", condWorked(P, s, g, t))]);
  return { context: `aus-tafel-gl ${c.id}`, intro, steps: [s1, s2] };
}
const atBlock = (level: number, rng: Rng): Draft => (level === 1 ? atL1(rng) : level === 2 ? atL2(rng) : atL3(rng));

// ===========================================================================
// bedingt-formel

const dec2 = (x: number): Q => q(Math.round(x * 1000), 1000);

function bfL1(rng: Rng): Draft {
  const [x, y] = pick(rng, SYM_PAIRS);
  const { pg, pi } = retry(() => {
    const pgg = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8]);
    const pii = Math.round(randInt(rng, 1, 15) * 5) / 100;
    if (pii >= pgg - 1e-9) return null;
    const r = qdiv(dec2(pii), dec2(pgg));
    if (r[1] > 12 || r[1] === 1) return null;
    return { pg: dec2(pgg), pi: dec2(pii) };
  });
  const forward = coin(rng);
  const [a, b] = forward ? [x, y] : [y, x];
  const r = qdiv(pi, pg);
  const intro: Content[] = [text(`Von den Ereignissen $${x}$ und $${y}$ ist bekannt: $P(${a})=${qTex(pg, "dec")}$ und $P(${x}\\cap ${y})=${qTex(pi, "dec")}$. Gesucht ist $P_{${a}}(${b})$.`)];
  const rightF = `$P_{${a}}(${b})=\\frac{P(${x}\\cap ${y})}{P(${a})}$`;
  const wrongs: Opt[] = [
    { text: `$P_{${a}}(${b})=\\frac{P(${x}\\cap ${y})}{P(${b})}$`, message: `Im Nenner steht das bedingende Ereignis ${a} aus dem Index, nicht das gefragte ${b}.`, why: "Du hast durch die falsche Wahrscheinlichkeit geteilt.", tag: "falscher Nenner" },
    { text: `$P_{${a}}(${b})=P(${a})\\cdot P(${b})$`, message: `Das Produkt P(${a})·P(${b}) ist keine bedingte Wahrscheinlichkeit: Sie ist ein Anteil, also ein Quotient.`, why: "Du hast multipliziert statt geteilt.", tag: "Produkt" },
    { text: `$P_{${a}}(${b})=P(${a})-P(${b})$`, message: "Bedingte Wahrscheinlichkeiten entstehen durch Teilen, nicht durch Subtrahieren.", why: "Du hast subtrahiert.", tag: "Differenz" },
  ];
  const s1 = step("Welche Formel berechnet die gesuchte Wahrscheinlichkeit?", [mcq(rng, { text: rightF }, wrongs, 4)],
    `Prüfe bei jeder Formel, ob im Nenner die Wahrscheinlichkeit des Ereignisses aus dem Index steht. Welche passt?`, "Zähler: beide Ereignisse; Nenner: das bedingende Ereignis.",
    [wl("Formel", "Der Anteil der gemeinsamen Fälle an den Fällen des bedingenden Ereignisses.", `P_{${a}}(${b})=\\frac{P(${x}\\cap ${y})}{P(${a})}`)]);
  const num = ng(qv(pi), { width: 4, mistakes: [mq(pg, `Im Zähler steht die Wahrscheinlichkeit von beiden Ereignissen zusammen, P(${x} ∩ ${y}).`, "Du hast P des bedingenden Ereignisses in den Zähler geschrieben.", "formel.zaehler", { tag: "falscher Zähler" })] });
  const den = ng(qv(pg), { width: 4, mistakes: [mq(pi, `Im Nenner steht die Wahrscheinlichkeit des bedingenden Ereignisses ${a}.`, "Du hast zweimal dieselbe Zahl benutzt.", "formel.nenner", { tag: "falscher Nenner" })] });
  const rn = { gap: "number" as const, answer: r[0], width: 3, signed: true, decimal: true }, rd = { gap: "number" as const, answer: r[1], width: 3, signed: true, decimal: true };
  const m: Content = { t: "math", tex: tex`P_{${a}}(${b})=\frac{\slot{0}}{\slot{1}}=\frac{\slot{2}}{\slot{3}}`, slots: [num, den, rn, rd], groups: [{ kind: "frac", num: 2, den: 3, value: [r[0], r[1]], reduce: "remark", unsigned: true }] };
  const s2 = { ...step("Setze die Werte ein und kürze das Ergebnis vollständig.", [m],
    `Von den 2 Wahrscheinlichkeiten im Zähler und Nenner gehört eine zum bedingenden Ereignis ${a}. Welche steht im Nenner?`, `P_${a}(${b}) = ${qText(r, "frac")}.`,
    [wl("Einsetzen", "Werte aus der Aufgabe einsetzen, dann kürzen.", `P_{${a}}(${b})=\\frac{${qTex(pi, "dec")}}{${qTex(pg, "dec")}}=${qTex(r, "frac")}`)]),
    hintRetry: `Über dem Bruchstrich steht $P(${x}\\cap ${y})$, darunter $P(${a})$. Setze die beiden Angaben aus der Aufgabe ein.`,
  };
  return { context: "formel-quotient", intro, steps: [s1, s2] };
}

function bfL2(rng: Rng): Draft {
  const [x, y] = pick(rng, SYM_PAIRS);
  const { pa, pc } = retry(() => {
    const a = pick(rng, [0.2, 0.25, 0.4, 0.5, 0.6, 0.8]), cc = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75]);
    const prod = a * cc;
    if (Math.abs(prod * 1000 - Math.round(prod * 1000)) > 1e-9 || prod >= 0.5 || a === cc) return null;
    return { pa: dec2(a), pc: dec2(cc) };
  });
  const forward = coin(rng);
  const [a, b] = forward ? [x, y] : [y, x];
  const prod = qmul(pa, pc);
  const intro: Content[] = [text(`Von den Ereignissen $${x}$ und $${y}$ ist bekannt: $P(${a})=${qTex(pa, "dec")}$ und $P_{${a}}(${b})=${qTex(pc, "dec")}$.`)];
  const opts = [`$${x}$`, `$${y}$`];
  const ia = opts.indexOf(`$${a}$`), ib = opts.indexOf(`$${b}$`);
  const m: Content = { t: "math", tex: tex`P(${x}\cap ${y})=P(\slot{0})\cdot P_{\slot{1}}(\slot{2})`, slots: [slotSel(opts, ia), slotSel(opts, ia), slotSel(opts, ib)] };
  const s1 = step("Ergänze den Multiplikationssatz.", [m],
    `Von den 2 gegebenen Wahrscheinlichkeiten ist eine ohne Bedingung. Welches Ereignis gehört in die erste Lücke?`, `P(${x}∩${y}) = P(${a}) · P_${a}(${b}).`,
    [wl("Multiplikationssatz", "Pfadregel: Wahrscheinlichkeit des ersten Ereignisses mal bedingte Wahrscheinlichkeit des zweiten.", `P(${x}\\cap ${y})=P(${a})\\cdot P_{${a}}(${b})`)]);
  const s2 = { ...step(`Berechne $P(${x}\\cap ${y})$.`, [text(`$P(${x}\\cap ${y})=$`, ng(qv(prod), { width: 5, mistakes: [mq(qadd2(pa, pc), `Die Wahrscheinlichkeit für „erst ${a}, dann ${b}“ ist ein Produkt, keine Summe.`, "Du hast addiert statt multipliziert.", "formel.summe", { tag: "Summe" })] }))],
    `Die Formel aus dem vorigen Schritt hat 2 Faktoren. Welche Zahlen setzt du ein?`, `P(${x}∩${y}) = ${qText(prod, "dec")}.`,
    [wl("Einsetzen", "Beide Werte multiplizieren.", `P(${x}\\cap ${y})=${qTex(pa, "dec")}\\cdot ${qTex(pc, "dec")}=${qTex(prod, "dec")}`)]),
    hintRetry: `Multipliziere ${qText(pa, "dec")} mit ${qText(pc, "dec")}.`,
  };
  return { context: "formel-multi", intro, steps: [s1, s2] };
}
const qadd2 = (a: Q, b: Q): Q => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);

function bfL3(rng: Rng): Draft {
  const [x, y] = pick(rng, SYM_PAIRS);
  const { pE, r, pf } = retry(() => {
    const pe = pick(rng, [0.2, 0.25, 0.4, 0.5, 0.6, 0.8]), rr = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5, 0.6]);
    const pi = pe * rr;
    if (Math.abs(pi * 1000 - Math.round(pi * 1000)) > 1e-9) return null;
    const pff = Math.round(randInt(rng, 2, 18) * 5) / 100;
    if (pff <= pi + 1e-9 || pff - pi >= 1 - pe - 1e-9) return null;
    const res = qdiv(dec2(pff - pi), dec2(1 - pe));
    if (res[1] > 12 || res[1] === 1) return null;
    return { pE: dec2(pe), r: dec2(rr), pf: dec2(pff) };
  });
  const pi = qmul(pE, r);
  const intro: Content[] = [text(`Von den Ereignissen $${x}$ und $${y}$ ist bekannt: $P(${x}\\cap ${y})=${qTex(pi, "dec")}$ und $P_{${x}}(${y})=${qTex(r, "dec")}$.`)];
  const m1: Content = { t: "math", tex: tex`P(${x})=\frac{\slot{0}}{\slot{1}}=\slot{2}`, slots: [
    ng(qv(pi), { width: 4 }),
    ng(qv(r), { width: 4, mistakes: [mq(pi, `Im Nenner steht die bedingte Wahrscheinlichkeit $P_{${x}}(${y})$, nicht P(${x} ∩ ${y}).`, "Du hast zweimal dieselbe Zahl benutzt.", "formel.nenner", { tag: "falscher Nenner" })] }),
    ng(qv(pE), { width: 4, mistakes: [mq(qmul(pi, r), `Aus $P(${x}\\cap ${y})=P(${x})\\cdot P_{${x}}(${y})$ folgt P(${x}) durch Teilen, nicht durch Multiplizieren.`, "Du hast die Formel nicht umgestellt.", "formel.umstellen", { tag: "nicht umgestellt" })] }),
  ] };
  const s1 = { ...step(`Stelle $P(${x}\\cap ${y})=P(${x})\\cdot P_{${x}}(${y})$ nach $P(${x})$ um und berechne.`, [m1],
    `Der Multiplikationssatz hat 2 Faktoren. Welchen bringst du durch Teilen auf die andere Seite?`, `P(${x}) = ${qText(pE, "dec")}.`,
    [wl("Umstellen", `Beide Seiten durch $P_{${x}}(${y})$ teilen.`, `P(${x})=\\frac{P(${x}\\cap ${y})}{P_{${x}}(${y})}=\\frac{${qTex(pi, "dec")}}{${qTex(r, "dec")}}=${qTex(pE, "dec")}`)]),
    hintRetry: `Dividiere die Wahrscheinlichkeit von $${x}\\cap ${y}$ durch $P_{${x}}(${y})$. Die beiden Angaben stehen in der Aufgabe.`,
  };
  const pEbar = qsub(q(1), pE), top = qsub(pf, pi), res = qdiv(top, pEbar);
  const fnum = { gap: "number" as const, answer: res[0], width: 3, signed: true, decimal: true }, fden = { gap: "number" as const, answer: res[1], width: 3, signed: true, decimal: true };
  const m2: Content = { t: "math", tex: tex`P_{\overline{${x}}}(${y})=\frac{\slot{0}}{\slot{1}}=\frac{\slot{2}}{\slot{3}}`, slots: [
    ng(qv(top), { width: 4, mistakes: [mq(pf, `Im Zähler steht nur der Teil von ${y}, der außerhalb von ${x} liegt: P(${y}) − P(${x} ∩ ${y}).`, `Du hast die ganze Wahrscheinlichkeit von ${y} in den Zähler geschrieben.`, "formel.zaehler", { tag: "ganzes P(F)" })] }),
    ng(qv(pEbar), { width: 4, mistakes: [mq(pE, `Im Nenner steht P(${x}̄) = 1 − P(${x}).`, `Du hast P(${x}) statt P(${x}̄) benutzt.`, "formel.nenner", { tag: "P(E) statt P(Ē)" })] }),
    fnum, fden,
  ], groups: [{ kind: "frac", num: 2, den: 3, value: [res[0], res[1]], reduce: "remark", unsigned: true }] };
  const s2 = { ...step(`Gegeben ist außerdem $P(${y})=${qTex(pf, "dec")}$. Berechne $P_{\\overline{${x}}}(${y})=\\dfrac{P(${y})-P(${x}\\cap ${y})}{1-P(${x})}$.`, [m2],
    `Die Wahrscheinlichkeit von ${y} verteilt sich auf ${x} und ${x}̄: Was bleibt für ${x}̄?`, `P_${x}̄(${y}) = ${qText(res, "frac")}.`,
    [wl("Zähler und Nenner", `Zähler: der Teil von ${y} außerhalb von ${x}; Nenner: 1 − P(${x}).`, `P(\\overline{${x}}\\cap ${y})=P(${y})-P(${x}\\cap ${y})=${qTex(pf, "dec")}-${qTex(pi, "dec")}=${qTex(top, "dec")},\\qquad P(\\overline{${x}})=1-${qTex(pE, "dec")}=${qTex(pEbar, "dec")}`),
      wl("Quotient", "Zähler durch Nenner, vollständig gekürzt.", `P_{\\overline{${x}}}(${y})=\\frac{${qTex(top, "dec")}}{${qTex(pEbar, "dec")}}=${qTex(res, "frac")}`)]),
    hintRetry: `Bilde zuerst die Differenz der beiden Wahrscheinlichkeiten von ${y}. Teile dann durch $1-P(${x})$.`,
  };
  void qcmp;
  return { context: "formel-umstellen", intro, steps: [s1, s2] };
}
const bfBlock = (level: number, rng: Rng): Draft => (level === 1 ? bfL1(rng) : level === 2 ? bfL2(rng) : bfL3(rng));

export const k8bBed1: BlockDef[] = [
  { id: "bedingt-notation-lesen", levels: ALL, generate: (level, rng) => (level === 1 ? nlL1(rng) : level === 2 ? nlL2(rng) : nlL3(rng)) },
  { id: "bedingt-tafel-wahrscheinlichkeiten", levels: ALL, generate: tpBlock },
  { id: "bedingt-aus-tafel", levels: ALL, generate: atBlock },
  { id: "bedingt-formel", levels: ALL, generate: bfBlock },
];
