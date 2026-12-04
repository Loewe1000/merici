// Klasse 11 · Kapitel 3 Ganzrationale Funktionen (3.1–3.3)
// Siehe docs/AUFGABEN-LEITFADEN.md, docs/KATALOG-KLASSE-11.md und scratchpad k11/DESIGN-KAP*.md.

import { m } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, Inline, Level, Mistake, Rng, Step, Task, WorkedLine } from "../types";
import { add, factoredTex, fromRoots, mul, polyTex, scale, shiftX, sub } from "./util-k11-poly";
import { texFixBlocks } from "./util-texfix";
import {
  at, call, callT, coin, fitWin, fmt, graphCard, graphs, LETTERS, lauInput, lauTex, lauText, mk, nf, par, pI, pick, polyFn, polyText,
  pT, r6, randInt, randPoly, retry, sample, sel, shuffle, step, termGap, text, trim, wl, distinctOnGrid, type Lau, type Poly,
} from "./util-k11-k3a";

type Draft = Omit<Task, "blockId" | "level" | "key">;
const ALL: Level[] = [1, 2, 3];
const block = (id: string, gen: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate: gen });
const tbl = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows, rowHeads: true });
const cellOf = (v: number | string): Inline[] => [typeof v === "number" ? fmt(v) : v];

// ===========================================================================
// 3.1 Summen und Differenzen von Funktionen

type Op = "add" | "gh" | "hg";
const opApply = (op: Op, g: number, h: number) => (op === "add" ? g + h : op === "gh" ? g - h : h - g);
const opPoly = (op: Op, g: Poly, h: Poly) => (op === "add" ? add(g, h) : op === "gh" ? sub(g, h) : sub(h, g));
const opText: Record<Op, string> = { add: "g(x) + h(x)", gh: "g(x) − h(x)", hg: "h(x) − g(x)" };
const opTexS: Record<Op, string> = { add: "g(x)+h(x)", gh: "g(x)-h(x)", hg: "h(x)-g(x)" };
const opVals = (op: Op, a: number) => ({ add: `g(${fmt(a)}) + h(${fmt(a)})`, gh: `g(${fmt(a)}) − h(${fmt(a)})`, hg: `h(${fmt(a)}) − g(${fmt(a)})` })[op];
const opValsTex = (op: Op, a: number) => ({ add: `${call("g", a)}+${call("h", a)}`, gh: `${call("g", a)}-${call("h", a)}`, hg: `${call("h", a)}-${call("g", a)}` })[op];
const otherOps = (op: Op): Op[] => (["add", "gh", "hg"] as Op[]).filter((o) => o !== op);

/** kurze Rückmeldung: gerechnet wurde `other`, gesucht ist `op` */
function opMsg(op: Op, other: Op): string {
  if (op === "add") return "Hier wird addiert: f = g + h.";
  if (op === "gh") return other === "add" ? "Bei g − h wird der Wert von h abgezogen." : "Die Reihenfolge ist g − h, nicht h − g.";
  return other === "gh" ? "Die Reihenfolge ist h − g, nicht g − h." : "Bei h − g wird der Wert von g abgezogen.";
}

/** Fehlerwerte für f(a), wenn die Verknüpfung verwechselt wurde */
function opMistakes(op: Op, gv: number, hv: number, a?: number): Mistake[] {
  const out: Mistake[] = [];
  const right = opApply(op, gv, hv);
  for (const other of otherOps(op)) {
    const v = opApply(other, gv, hv);
    if (v === right) continue;
    out.push(mk(v, opMsg(op, other), `Du hast ${a === undefined ? opText[other].replace(/\(x\)/g, "(a)") : opVals(other, a)} gerechnet. Gesucht ist ${a === undefined ? opText[op].replace(/\(x\)/g, "(a)") : opVals(op, a)}.`, `fs.${other}`, { row: 0, short: `Gesucht ist ${opText[op].replace(/\(x\)/g, "(a)")}.` }));
  }
  return out;
}

const windowOf = (fns: Poly[], x0 = -4, x1 = 4, extra: number[] = []) => fitWin(fns.map((p) => (x: number) => at(p, x)), x0, x1, { extraY: extra, maxSpan: 22 });
const gColor = (p: Poly, label: string, color: "accent" | "coral") => ({ fn: polyFn(p), label, color });

// fktsumme-wert-stelle -----------------------------------------------------------

function wertStelle(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const xs = [-2, -1, 0, 1, 2];
    const { g, h } = retry(() => {
      const g = randPoly(rng, pick(rng, [1, 2, 2, 3]), -3, 3);
      const h = randPoly(rng, pick(rng, [0, 1, 2]), -3, 3, 0.2);
      const f = add(g, h);
      const all = [...xs.map((x) => at(g, x)), ...xs.map((x) => at(h, x)), ...xs.map((x) => at(f, x))];
      return all.every((v) => Math.abs(v) <= 12) && new Set(xs.map((x) => at(f, x))).size > 2 && xs.some((x) => at(h, x) !== 0) && (xs.some((x) => at(f, x) < 0) || xs.some((x) => at(h, x) === 0)) ? { g, h } : null;
    });
    const f = add(g, h);
    const gap = (x: number) => nf(at(f, x), [mk(at(g, x) - at(h, x), "Hier ist f = g + h, nicht g − h.", `Du hast g(${fmt(x)}) − h(${fmt(x)}) gerechnet. Bei f = g + h werden die Werte addiert.`, "fs.diff", { row: xs.indexOf(x), short: "f(x) = g(x) + h(x): die Werte addieren." })]);
    return {
      intro: [text(`Gegeben: $g(x) = ${pT(g)}$ und $h(x) = ${pT(h)}$. Es gilt $f(x) = g(x) + h(x)$.`)],
      steps: [{
        ...step("Fülle die Zeile von f aus.", [tbl([["x"], ...xs.map((x) => cellOf(x))], [
          [["g(x)"], ...xs.map((x) => cellOf(at(g, x)))],
          [["h(x)"], ...xs.map((x) => cellOf(at(h, x)))],
          [["f(x)"], ...xs.map((x) => [gap(x)])],
        ])], `Schau in der Spalte x = ${fmt(xs[0])}: Wie hängen ${fmt(at(g, xs[0]))} und ${par(at(h, xs[0]))} mit f(${fmt(xs[0])}) zusammen?`, "In jeder Spalte gilt f(x) = g(x) + h(x): die Werte von g und h addieren.",
        xs.map((x) => wl(`x = ${fmt(x)}`, "Die beiden Werte derselben Spalte addieren.", undefined, [`${fmt(at(g, x))} + ${par(at(h, x))} = ${fmt(at(f, x))}`]))),
        hintRetry: `In der Spalte x = ${fmt(xs[0])} rechnest du ${fmt(at(g, xs[0]))} + ${par(at(h, xs[0]))}. Das Plus gilt in jeder Spalte.`,
      }],
    };
  }
  const L3 = level === 3;
  const gGraph = L3;
  const bothGraphs = L3 && coin(rng, 0.5);
  const d = retry(() => {
    const op: Op = L3 ? pick(rng, ["hg", "hg", "gh"] as Op[]) : pick(rng, ["gh", "gh", "add"] as Op[]);
    const a = L3 ? pick(rng, [-3, -2, -2, -1]) : pick(rng, [-2, -1, 1, 2, 3]);
    const g = randPoly(rng, L3 ? pick(rng, [2, 3, 3]) : pick(rng, [2, 3]), -3, 3);
    const h = randPoly(rng, pick(rng, [1, 2]), -3, 3, 0.2);
    const gv = at(g, a), hv = at(h, a);
    const win = windowOf(gGraph ? (bothGraphs ? [g, h] : [g]) : [h], -4, 4);
    if (win.yMax - win.yMin > 22 || win.yStep) return null;
    if (Math.abs(gv) > 14 || hv === 0 || gv === 0 || opApply(op, gv, hv) === 0) return null;
    if (opMistakes(op, gv, hv).length < 2) return null;
    return { op, a, g, h, gv, hv, win };
  });
  const { op, a, g, h, gv, hv, win } = d;
  const f = opApply(op, gv, hv);
  const vl = { vlines: [{ x: a, color: "muted" as const }] };
  const shown = gGraph ? (bothGraphs ? [gColor(g, "g", "accent"), gColor(h, "h", "coral")] : [gColor(g, "g", "accent")]) : [gColor(h, "h", "coral")];
  const termLine = gGraph ? (bothGraphs ? "" : `$h(x) = ${pT(h)}$`) : `$g(x) = ${pT(g)}$`;
  const intro: Content[] = [text(`${termLine ? termLine + ". " : ""}Es gilt $f(x) = ${opTexS[op]}$.`), graphs(win, shown, vl)];
  const tg = (name: string, p: Poly, val: number): Step => {
    const t = trim(p);
    const deg = t.length - 1;
    const hintRetry = deg === 1
      ? t[0] !== 0
        ? `In $${name}(x) = ${pT(p)}$: Setze x = ${fmt(a)} ein und rechne zuerst ${fmt(t[1])} · ${par(a)} = ${fmt(t[1] * a)}. Nimm dann ${fmt(t[0])} dazu.`
        : undefined
      : `In $${name}(x) = ${pT(p)}$: Setze x = ${fmt(a)} ein und rechne zuerst ${par(a)}${SUPS[deg]} aus.`;
    return {
      ...step(`Berechne ${callT(name, a)}.`, [m`${call(name, a)} = ${nf(val)}`], `Bei ${callT(name, a)}: Welche Potenz von ${fmt(a)} rechnest du zuerst aus?`, `${callT(name, a)}: ${fmt(a)} einsetzen.`,
        [wl("Einsetzen", `x = ${fmt(a)} in $${name}(x) = ${pT(p)}$ einsetzen.`, undefined, [`${callT(name, a)} = ${fmt(val)}`])]),
      ...(hintRetry ? { hintRetry } : {}),
    };
  };
  const rd = (name: string, val: number): Step =>
    step(`Lies ${callT(name, a)} am Graphen ab.`, [m`${call(name, a)} = ${nf(val)}`], `Wo schneidet die gestrichelte Linie x = ${fmt(a)} den Graphen von ${name}?`, `Der Graph von ${name} schneidet die Linie x = ${fmt(a)} bei y = ${fmt(val)}.`,
      [wl("Ablesen", `Bei x = ${fmt(a)} auf den Graphen von ${name} gehen und die y-Koordinate ablesen.`, undefined, [`${callT(name, a)} = ${fmt(val)}`])]);
  const s1 = gGraph ? rd("g", gv) : tg("g", g, gv);
  const s2 = gGraph && !bothGraphs ? tg("h", h, hv) : rd("h", hv);
  const s3: Step = {
    ...step(`Berechne ${callT("f", a)}.`, [m`f(${a < 0 ? "-" : ""}${Math.abs(a)}) = ${opValsTex(op, a)} = ${nf(f, opMistakes(op, gv, hv, a))}`],
      op === "hg" ? `Bei $${opValsTex(op, a)}$: Welcher Wert steht vorn, welcher wird abgezogen?` : op === "gh" ? `Bei $${opValsTex(op, a)}$: Welcher der beiden Werte wird abgezogen?` : `Addiere die Werte aus Schritt 1 und 2.`,
      `${opVals(op, a)} = ${op === "add" ? `${fmt(gv)} + ${par(hv)}` : op === "gh" ? `${fmt(gv)} − ${par(hv)}` : `${fmt(hv)} − ${par(gv)}`} = ${fmt(f)}`,
      [wl("Verknüpfen", `Die beiden Werte mit der Vorschrift ${opText[op].replace(/\(x\)/g, "(a)")} verknüpfen.`, undefined, [`${op === "add" ? `${fmt(gv)} + ${par(hv)}` : op === "gh" ? `${fmt(gv)} − ${par(hv)}` : `${fmt(hv)} − ${par(gv)}`} = ${fmt(f)}`])]),
    hintRetry: op === "add"
      ? `Der Wert von g ist ${fmt(gv)}, der Wert von h ist ${fmt(hv)}. Zähle beide Werte jetzt zusammen.`
      : op === "gh"
        ? `Der Wert von g ist ${fmt(gv)}. Ziehe davon den Wert von h aus Schritt 2 ab.`
        : `Der Wert von h ist ${fmt(hv)}. Ziehe davon den Wert von g aus Schritt 1 ab.`,
  };
  return { intro, steps: [s1, s2, s3] };
}

// fktsumme-term-bilden -----------------------------------------------------------

function termBilden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { g, h, a } = retry(() => {
      const g = randPoly(rng, 1, -4, 4, 0.4);
      const h = pick(rng, [[0, 0, 1], [0, 0, 2], [0, 0, -1], [0, 0, 0, 1], [0, 0, 0, -1], [0, 0, 3], [3], [-2], [0, 0, 0, 2]]);
      const a = pick(rng, [1, 2, -1]);
      return trim(g).length >= 2 && Math.abs(at(add(g, h), a)) <= 25 ? { g, h, a } : null;
    });
    const f = add(g, h);
    const ga = at(g, a), ha = at(h, a);
    const ft = trim(f);
    const top = ft.length - 1;
    return {
      intro: [text(`Gegeben: $g(x) = ${pT(g)}$ und $h(x) = ${pT(h)}$. Es gilt $f(x) = g(x) + h(x)$.`)],
      steps: [
        {
          ...step(`Berechne ${callT("f", a)}.`, [m`${call("f", a)} = ${nf(ga + ha, [mk(ga - ha, "Hier wird addiert: f = g + h.", "Du hast die beiden Werte voneinander abgezogen.", "fs.diff", { row: 1, short: "f = g + h: die Werte addieren." })])}`],
            `Setze x = ${fmt(a)} in $g(x) = ${pT(g)}$ und $h(x) = ${pT(h)}$ ein. Welche Werte kommen heraus?`, `${callT("g", a)} + ${callT("h", a)} = ${fmt(ga)} + ${par(ha)} = ${fmt(ga + ha)}`,
            [wl("Werte", "Beide Funktionen an der Stelle auswerten.", undefined, [`${callT("g", a)} = ${fmt(ga)}`, `${callT("h", a)} = ${fmt(ha)}`]), wl("Summe", "Die Werte addieren.", undefined, [`${fmt(ga)} + ${par(ha)} = ${fmt(ga + ha)}`])]),
          hintRetry: `Zuerst ${callT("g", a)} = ${fmt(ga)}. Setze dann x = ${fmt(a)} auch in h ein und zähle beide Werte zusammen.`,
        },
        {
          ...step("Gib den Term von f an.", [m`f(x) = g(x) + h(x) = ${termGap(pI(f), { powers: true, form: "combined", mistakes: [{ term: pI(sub(g, h)), message: "Hier wird addiert: f = g + h.", why: "Du hast g(x) − h(x) gebildet.", tag: "subtrahiert", row: 0, short: "g(x) − h(x) gebildet." }] })}`],
            `Schreibe die Summanden von $f(x) = (${pT(g)}) + (${pT(h)})$ nach fallenden Hochzahlen auf. Welcher kommt zuerst?`, `f(x) = ${polyText(g)} + (${polyText(h)}) = ${polyText(f)}`,
            [wl("Summe", "Beide Terme untereinander addieren.", `f(x)=(${pT(g)})+(${pT(h)})`), wl("Zusammenfassen", "Gleiche Potenzen von x zusammenfassen.", `f(x)=${pT(f)}`)]),
          hintRetry: `Der höchste Summand ist ${monoText(ft[top], top)}. Schreibe dann die Summanden mit kleinerer Hochzahl absteigend darunter.`,
        },
      ],
    };
  }
  if (level === 2) {
    const { g, h } = retry(() => {
      const g = randPoly(rng, pick(rng, [2, 3, 3]), -4, 4, 0.2);
      const h = randPoly(rng, 2, -4, 4, 0.1);
      const f = sub(g, h);
      return trim(g).filter((v) => v).length >= 2 && trim(h).filter((v) => v).length === 3 - (trim(h)[0] === 0 ? 1 : 0) && trim(h).filter((v) => v).length >= 2 && trim(f).filter((v) => v).length >= 2 ? { g, h } : null;
    });
    const f = sub(g, h);
    const hl = trim(h).length - 1;
    const lead: Poly = Array.from({ length: hl + 1 }, (_, i) => (i === hl ? h[hl] : 0));
    const ms = [
      { term: pI(sub(g, lead)) === pI(f) ? pI(add(g, h)) : pI(add(sub(g, lead), sub(h, lead))), message: "Die Klammer: Das Minus gilt für jeden Summanden von h.", why: "Nur der erste Summand von h wurde abgezogen, die anderen wurden addiert.", tag: "Klammer", row: 1, short: "Das Minus gilt für jeden Summanden von h." },
      { term: pI(add(g, h)), message: "Bei g − h wird h abgezogen, nicht addiert.", why: "Du hast g(x) + h(x) gebildet.", tag: "addiert", row: 0, short: "h wird abgezogen, nicht addiert." },
      { term: pI(sub(h, g)), message: "Die Reihenfolge ist g − h, nicht h − g.", why: "Du hast h(x) − g(x) gebildet.", tag: "vertauscht", row: 0, short: "Die Reihenfolge ist g − h." },
    ];
    return {
      intro: [text(`Gegeben: $g(x) = ${pT(g)}$ und $h(x) = ${pT(h)}$. Es gilt $f(x) = g(x) − h(x)$.`)],
      steps: [{
        ...step("Gib den Term von f an.", [m`f(x) = ${termGap(pI(f), { powers: true, form: "combined", mistakes: ms })}`],
          `Bei f(x) = g(x) − h(x) mit $h(x) = ${pT(h)}$: Welches Vorzeichen bekommt jeder Summand von h?`, `f(x) = (${polyText(g)}) − (${polyText(h)}) = ${polyText(f)}`,
          [wl("Klammer setzen", "h in Klammern schreiben und das Minus davorsetzen.", `f(x)=(${pT(g)})-(${pT(h)})`), wl("Klammer auflösen", "Jedes Vorzeichen in der Klammer umdrehen.", `f(x)=${pT(g)}+(${pT(scale(h, -1))})`), wl("Zusammenfassen", "Gleiche Potenzen zusammenfassen.", `f(x)=${pT(f)}`)]),
        hintRetry: `Drehe zuerst jedes Vorzeichen von $h$ um: $${pT(scale(h, -1))}$. Addiere das dann zu $${pT(g)}$.`,
      }],
    };
  }
  // Stufe 3: h − g mit Hyperbel
  const { g, h, op } = retry(() => {
    const g: Lau = { p: randPoly(rng, pick(rng, [2, 3]), -3, 3, 0.3, { constant: false }), c: pick(rng, [1, -1, 2, -2, 3]) };
    const h: Lau = { p: randPoly(rng, pick(rng, [2, 3]), -3, 3, 0.3, { constant: false }), c: pick(rng, [1, -1, 2, -2, 3]) };
    const op: "hg" | "gh" = coin(rng, 0.7) ? "hg" : "gh";
    const f = op === "hg" ? { p: sub(h.p, g.p), c: h.c - g.c } : { p: sub(g.p, h.p), c: g.c - h.c };
    return trim(f.p).some((v) => v) && f.c !== 0 && trim(g.p).some((v) => v) && trim(h.p).some((v) => v) ? { g, h, op } : null;
  });
  const f: Lau = op === "hg" ? { p: sub(h.p, g.p), c: h.c - g.c } : { p: sub(g.p, h.p), c: g.c - h.c };
  const [first, second] = op === "hg" ? [h, g] : [g, h];
  const ms = [
    { term: lauInput({ p: f.p, c: first.c + second.c }), message: "Die Klammer: Das Minus gilt auch für den Bruch.", why: "Den Summanden mit 1/x hast du addiert statt abgezogen.", tag: "Klammer", row: 0, short: "Das Minus gilt auch für den Bruch." },
    { term: lauInput({ p: f.p, c: first.c }), message: "Vergiss den Bruch der zweiten Funktion nicht.", why: "Der Summand mit x im Nenner der zweiten Funktion fehlt.", tag: "Summand fehlt", row: 1, short: "Der Bruch der zweiten Funktion fehlt." },
    { term: lauInput(op === "hg" ? { p: sub(g.p, h.p), c: g.c - h.c } : { p: sub(h.p, g.p), c: h.c - g.c }), message: op === "hg" ? "Die Reihenfolge ist h − g, nicht g − h." : "Die Reihenfolge ist g − h, nicht h − g.", why: "Du hast die Funktionen in der falschen Reihenfolge abgezogen.", tag: "vertauscht", row: 0, short: "Die Reihenfolge der Funktionen prüfen." },
  ];
  const termStep: Step = {
    ...step("Gib den Term von f an.", [m`f(x) = ${termGap(lauInput(f), { powers: true, fraction: true, mistakes: ms })}`],
      `In ${lauText(second)} steht ein Bruch. Was macht das Minus vor der Klammer mit ihm?`, `f(x) = (${lauText(first)}) − (${lauText(second)}) = ${lauText(f)}`,
      [wl("Klammern", "Die abgezogene Funktion in Klammern setzen.", `f(x)=(${lauTex(first)})-(${lauTex(second)})`), wl("Zusammenfassen", "Potenzen von x und die Brüche mit x im Nenner getrennt zusammenfassen.", `f(x)=${lauTex(f)}`)]),
    hintRetry: `Setze die zweite Funktion in Klammern: $f(x) = (${lauTex(first)}) − (${lauTex(second)})$. Beginne dann mit dem Summanden zur höchsten Hochzahl.`,
  };
  const signOpts = ["kehrt sich sein Vorzeichen um.", "bleibt er immer positiv.", "übernimmt er das Vorzeichen der höchsten Potenz."];
  const signOrder = shuffle(rng, [0, 1, 2]);
  const secondName = op === "hg" ? "g" : "h";
  const fracTxt = (c: number, plus = false) => `${c < 0 ? "−" : c > 0 && plus ? "+" : ""}${fmt(Math.abs(c))}/x`;
  const signStep: Step = {
    ...step("Warum hat der Bruch in f ein anderes Vorzeichen?", [text("Der Bruch gehört zur Funktion, die abgezogen wird. Deshalb ", sel(signOrder.map((i) => signOpts[i]), signOrder.indexOf(0), [
      { option: signOrder.indexOf(1), message: "Ein Bruch kann positiv oder negativ sein – sein Zähler entscheidet.", why: "Ob der Bruch positiv ist, hängt von seinem Zähler ab. Hier wird er zusätzlich abgezogen.", next: "Vergleiche den Bruch in f mit den Brüchen von g und h.", row: 0, short: "Brüche sind nicht immer positiv." },
      { option: signOrder.indexOf(2), message: "Das Vorzeichen der höchsten Potenz bestimmt nur das Verhalten für große x.", why: "Der Summand mit x im Nenner wird beim Subtrahieren ebenfalls umgedreht.", next: "Schau auf den Summanden mit x im Nenner.", row: 0, short: "Der Bruch wird beim Subtrahieren mit umgedreht." },
    ]), ".")],
      `Setze x = 1: Was ergibt ${fmt(second.c)}/x, und was ergibt derselbe Bruch nach dem Abziehen?`,
      `Der Bruch der abgezogenen Funktion wechselt das Vorzeichen: In f steht ${fmt(f.c)}/x.`,
      [wl("Bruch abziehen", "Das Minus vor der Klammer dreht auch das Vorzeichen des Bruchs um.")]),
    hintRetry: `Der Bruch in $${secondName}$ ist ${fracTxt(second.c)}. Beim Abziehen wird daraus ${fracTxt(-second.c, true)}.`,
  };
  return {
    intro: [text(`Gegeben: $g(x) = ${lauTex(g)}$ und $h(x) = ${lauTex(h)}$. Es gilt $f(x) = ${opTexS[op]}$.`)],
    steps: [termStep, signStep],
  };
}

// fktsumme-graph-zuordnen --------------------------------------------------------

function graphZuordnen(level: Level, rng: Rng): Draft {
  type Kind = Op | "g" | "h";
  const d = retry(() => {
    let g: Poly, h: Poly, target: Op, kinds: Kind[], a = 1, xr: [number, number];
    if (level === 1) {
      g = [pick(rng, [0, 0, 1, -1, 2]), pick(rng, [1, 2, -1, -2])];
      h = [pick(rng, [1, 2, -1, -2, 3])];
      target = "add"; kinds = ["add", "gh", "hg"]; a = pick(rng, [1, 2, -1]); xr = [-3, 3];
    } else if (level === 2) {
      g = randPoly(rng, 2, -2, 2, 0.3); h = randPoly(rng, 1, -2, 2, 0.3);
      target = pick(rng, ["gh", "hg", "gh", "add"] as Op[]); kinds = ["add", "gh", "hg"]; a = pick(rng, [-2, -1, 1, 2, 3]); xr = [-3, 3];
    } else {
      g = pick(rng, [[0, 0, 0, 0, 1], [0, 0, 0, 0, -1], [0, 0, 0, 0, 0.5]]); h = pick(rng, [[0, 0, -2], [0, 0, 2], [0, 0, -1], [0, 0, 3], [0, 0, 1]]);
      target = pick(rng, ["add", "gh", "hg"] as Op[]);
      kinds = coin(rng, 0.5) ? ["add", "gh", "hg"] : [target, ...shuffle(rng, [...otherOps(target), "g"] as Kind[]).slice(0, 2)];
      a = 0; xr = [-2, 2];
    }
    if (trim(g).length < 2 || trim(h).length < 1) return null;
    const polyOf = (k: Kind): Poly => (k === "g" ? g : k === "h" ? h : opPoly(k, g, h));
    const cands = kinds.map(polyOf);
    const win = windowOf([g, h, ...cands], xr[0], xr[1]);
    if (win.yMax - win.yMin > (level === 3 ? 44 : 28)) return null;
    const xs = level === 3 ? [-2, -1, 1, 2] : [-3, -2, -1, 0, 1, 2, 3];
    if (!distinctOnGrid(cands.map((p) => (x: number) => at(p, x)), xs, win.yMin, win.yMax)) return null;
    if (level < 3) {
      const vals = cands.map((p) => at(p, a));
      if (new Set(vals).size < 3 || at(g, a) === 0 || at(h, a) === 0) return null;
    }
    return { g, h, target, kinds: kinds as Kind[], a, win, polyOf };
  });
  const { g, h, target, kinds, a, win, polyOf } = d;
  const order = shuffle(rng, kinds);
  const answer = order.indexOf(target);
  const gv = at(g, a), hv = at(h, a);
  const shown = graphs(win, [gColor(g, "g", "accent"), gColor(h, "h", "coral")], level < 3 ? { vlines: [{ x: a, color: "muted" as const }] } : {});
  const ms = order.map((k, i) => {
    if (k === target) return null;
    let msg: string;
    if (k === "g") msg = "Dieser Graph gehört zu g allein. h wurde nicht berücksichtigt.";
    else if (k === "h") msg = "Dieser Graph gehört zu h allein. g wurde nicht berücksichtigt.";
    else if (k === "add") msg = target === "gh" ? "Dieser Graph gehört zu g + h. Gesucht ist g − h: h wird abgezogen." : "Dieser Graph gehört zu g + h. Gesucht ist h − g: g wird abgezogen.";
    else if (k === "gh") msg = target === "hg" ? "Dieser Graph gehört zu g − h. Gesucht ist h − g: Die Reihenfolge ist umgekehrt." : "Dieser Graph gehört zu g − h. Hier wird h addiert.";
    else msg = target === "gh" ? "Dieser Graph gehört zu h − g. Gesucht ist g − h: Die Reihenfolge ist umgekehrt." : "Dieser Graph gehört zu h − g. Hier wird g addiert.";
    return { option: i, message: msg, why: "Der gewählte Graph gehört zu einer anderen Verknüpfung von g und h.", next: "Berechne an einer Stelle den Wert der gesuchten Funktion und vergleiche mit dem Punkt auf dem Kärtchen.", tag: "andere Verknüpfung", row: 0, short: k === "g" ? "g allein berücksichtigt h nicht." : k === "h" ? "h allein berücksichtigt g nicht." : k === "add" ? "Der Graph gehört zu g + h." : k === "gh" ? "Der Graph gehört zu g − h." : "Der Graph gehört zu h − g." };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  const cardsC = order.map((k) => graphCard(polyFn(polyOf(k)), win));
  const pick3: Content = { t: "choice", options: LETTERS.slice(0, 3), answer: [answer], cards: cardsC, mistakes: ms };
  const what = `f(x) = ${opText[target]}`;
  const intro: Content[] = [shown];
  const choiceStep = step(`Welcher Graph gehört zu ${what}?`, [pick3], level === 3
    ? `Berechne zuerst ${opText[target].replace(/\(x\)/g, "(1)")}. Vergleiche dann die Kärtchen mit gleichem Rand.`
    : `Welches Kärtchen hat bei x = ${fmt(a)} denselben y-Wert wie f?`,
    level < 3 ? `Der Graph von f geht durch den Punkt (${fmt(a)} | ${fmt(opApply(target, gv, hv))}).` : `Der Graph von f geht durch (1 | ${fmt(at(polyOf(target), 1))}) und (−1 | ${fmt(at(polyOf(target), -1))}); am Rand entscheidet der Term mit der höchsten Potenz.`,
    (() => {
      const x0 = level < 3 ? a : 1;
      const fT = polyOf(target);
      const lc = trim(fT);
      const top = lc.length - 1;
      const leadP: Poly = Array.from({ length: top + 1 }, (_, i) => (i === top ? lc[top] : 0));
      const cardVals = order.map((k) => at(polyOf(k), x0));
      return [
        ...(level === 3 ? [wl("Verhalten am Rand", `Für große |x| bestimmt der Term mit der höchsten Potenz den Verlauf. In f steht ${polyText(leadP)}: Eine gerade Potenz mit ${lc[top] > 0 ? "positivem" : "negativem"} Vorzeichen, die Enden zeigen beide nach ${lc[top] > 0 ? "oben" : "unten"}.`, undefined, [`höchster Term von f: ${polyText(leadP)}`])] : []),
        wl("Wert von f", level < 3 ? `Den Wert von ${opText[target].replace(/\(x\)/g, "(" + fmt(a) + ")")} kennst du schon aus dem vorigen Schritt.` : "Berechne f(1) aus den Werten von g und h an der Stelle x = 1.", undefined,
          [`${callT("f", x0)} = ${target === "add" ? `${fmt(at(g, x0))} + ${par(at(h, x0))}` : target === "gh" ? `${fmt(at(g, x0))} − ${par(at(h, x0))}` : `${fmt(at(h, x0))} − ${par(at(g, x0))}`} = ${fmt(at(fT, x0))}`]),
        wl("Kärtchen prüfen", `Lies bei jedem Kärtchen den Wert bei x = ${fmt(x0)} ab und vergleiche ihn mit f(${fmt(x0)}) = ${fmt(at(fT, x0))}.`, undefined, order.map((_, i) => `Kärtchen ${LETTERS[i]}: ${fmt(cardVals[i])}${cardVals[i] === at(fT, x0) ? ` – passt${level === 3 ? ", und die Enden zeigen in die richtige Richtung" : ""}` : " – passt nicht"}`)),
        wl("Ergebnis", `Der Graph von f ist Kärtchen ${LETTERS[answer]}.`),
      ];
    })());
  if (level === 1) {
    const f = opApply("add", gv, hv);
    return { intro, steps: [
      {
        ...step(`Berechne die Werte an der Stelle x = ${fmt(a)}.`, [m`\begin{aligned} ${call("g", a)} &= ${nf(gv)}\\ ${call("h", a)} &= ${nf(hv)}\\ ${call("f", a)} &= ${call("g", a)}+${call("h", a)} = ${nf(f, [mk(gv - hv, "Hier wird addiert: f = g + h.", undefined, "fs.diff")])} \end{aligned}`],
          `Bei x = ${fmt(a)}: Welche y-Werte haben die Graphen von g und h?`, `${fmt(gv)} + ${par(hv)} = ${fmt(f)}`, [
            wl("g ablesen", `Gehe an der gestrichelten Linie x = ${fmt(a)} zum Graphen von g und lies die y-Koordinate ab.`, undefined, [`${callT("g", a)} = ${fmt(gv)}`]),
            wl("h ablesen", `Gehe an derselben Linie zum Graphen von h.`, undefined, [`${callT("h", a)} = ${fmt(hv)}`]),
            wl("Addieren", "Bei f = g + h werden die beiden Werte addiert.", undefined, [`${callT("f", a)} = ${fmt(gv)} + ${par(hv)} = ${fmt(f)}`]),
          ]),
        hintRetry: `Gehe an der gestrichelten Linie x = ${fmt(a)} zuerst zum Graphen von g und dann zu h. Addiere die beiden y-Werte.`,
      },
      choiceStep,
    ] };
  }
  if (level === 2) {
    const f = opApply(target, gv, hv);
    return { intro, steps: [
      {
        ...step(`Berechne ${opText[target].replace(/\(x\)/g, "(" + fmt(a) + ")")}.`, [m`${call("f", a)} = ${opValsTex(target, a)} = ${nf(f, opMistakes(target, gv, hv, a))}`],
          `Bei x = ${fmt(a)}: Welche y-Werte haben die Graphen von g und h?`, `${opVals(target, a)} = ${fmt(f)}`, [
            wl("g und h ablesen", `Gehe an der gestrichelten Linie x = ${fmt(a)} zu den Graphen von g und h und lies die y-Koordinaten ab.`, undefined, [`${callT("g", a)} = ${fmt(gv)}`, `${callT("h", a)} = ${fmt(hv)}`]),
            wl("Verknüpfen", `Setze die Werte in ${opText[target].replace(/\(x\)/g, "(" + fmt(a) + ")")} ein. ${target === "add" ? "Die Werte werden addiert." : target === "gh" ? "Von g wird der Wert von h abgezogen." : "Von h wird der Wert von g abgezogen, die Reihenfolge ist wichtig."}`, undefined, [`${callT("f", a)} = ${target === "add" ? `${fmt(gv)} + ${par(hv)}` : target === "gh" ? `${fmt(gv)} − ${par(hv)}` : `${fmt(hv)} − ${par(gv)}`} = ${fmt(f)}`]),
          ]),
        hintRetry: `Gehe bei x = ${fmt(a)} zuerst zum Graphen von g, dann zu h. ${target === "add" ? "Addiere die beiden Werte." : target === "gh" ? "Ziehe den h-Wert vom g-Wert ab." : "Ziehe den g-Wert vom h-Wert ab."}`,
      },
      choiceStep,
    ] };
  }
  return { intro, steps: [choiceStep] };
}

// fktsumme-graph-punkte ----------------------------------------------------------

function graphPunkte(level: Level, rng: Rng): Draft {
  const d = retry(() => {
    let g: Poly | null = null, h: Poly | null = null, op: Op = "add", xs = [-2, -1, 0, 1, 2], gf = "", hf = "", c = 0, dd = 0, e = 0;
    let gV: (x: number) => number, hV: (x: number) => number;
    if (level === 1) {
      g = [pick(rng, [0, 0, 1, -1, 2, -2]), pick(rng, [1, -1, 2, -2])];
      h = [pick(rng, [1, 2, 3, -1, -2, -3])];
      op = pick(rng, ["add", "add", "gh"] as Op[]);
    } else if (level === 2) {
      g = randPoly(rng, 2, -2, 2, 0.3); h = randPoly(rng, pick(rng, [1, 1, 2]), -2, 2, 0.3);
      op = pick(rng, ["add", "gh", "hg"] as Op[]);
    } else {
      xs = [0, 1, 4, 9, 16];
      c = pick(rng, [1, 2, 3, 4]); dd = pick(rng, [0.5, -0.5, 1, -1, 0.5, -0.5]); e = pick(rng, [0, 0, 1, -1, 2, -2, 3, -3]);
      op = pick(rng, ["add", "add", "gh"] as Op[]);
    }
    if (level < 3) {
      if (!g || !h || trim(g).length < 2) return null;
      gV = (x) => at(g!, x); hV = (x) => at(h!, x);
      gf = polyFn(g); hf = polyFn(h);
    } else {
      gV = (x) => c * Math.sqrt(x); hV = (x) => dd * x + e;
      gf = `${c}*sqrt(x)`; hf = `${dd}*x+(${e})`;
    }
    const f = (x: number) => r6(opApply(op, gV(x), hV(x)));
    const wrong = (x: number) => { const o = otherOps(op)[0]; return r6(opApply(o, gV(x), hV(x))); };
    const ys = xs.map(f);
    if (level < 3 && ys.some((y) => Math.abs(y) > 11)) return null;
    if (level < 3 && fitWin([gV, hV, f], -3, 3, { extraY: ys.concat(xs.map(wrong)), maxSpan: 30 }).yStep) return null;
    if (level === 3) {
      const all = xs.flatMap((x) => [gV(x), hV(x), f(x)]);
      const span = Math.ceil(Math.max(0, ...all)) - Math.floor(Math.min(0, ...all)) + 2;
      const whole = all.concat(xs.map(wrong)).every((v) => Number.isInteger(v));
      if (span > (whole ? 36 : 20) || ys.every((y) => y === ys[0])) return null;
    }
    if (new Set(ys).size < 4) return null;
    if (xs.filter((x) => wrong(x) !== f(x)).length < 3) return null;
    return { g, h, op, xs, gf, hf, f, gV, hV, wrong };
  });
  const { op, xs, gf, hf, f, wrong } = d;
  const l3 = level === 3;
  const fnsV = [d.gV, d.hV, f];
  const win = l3
    ? (() => {
      const all = xs.flatMap((x) => [d.gV(x), d.hV(x), f(x)]);
      const lo = Math.floor(Math.min(0, ...all)) - 1, hi = Math.ceil(Math.max(0, ...all)) + 1;
      const whole = all.concat(xs.map(wrong)).every((v) => Number.isInteger(v));
      return { xMin: -1, xMax: 18, yMin: lo, yMax: hi, ...(whole ? {} : { yStep: 0.5 }), yLabelEvery: whole ? 2 : 2 };
    })()
    : fitWin(fnsV, -3, 3, { extraY: xs.map(f).concat(xs.map(wrong)), maxSpan: 30 });
  const labels = xs.map((_, i) => `P${"₁₂₃₄₅"[i]}`);
  const hintX = xs[Math.abs(Math.round(l3 ? d.hV(xs[0]) : d.gV(xs[0]))) % xs.length];
  const place = xs.map((x, i) => {
    const wrongPts = new Map<string, { at: [number, number]; message: string; why: string; tag: string; row: number; short: string }>();
    for (const o of otherOps(op)) {
      const v = r6(opApply(o, d.gV(x), d.hV(x)));
      const at: [number, number] = [x, v];
      if (v === f(x) || v < win.yMin || v > win.yMax) continue;
      const key = at.join("|");
      if (wrongPts.has(key)) {
        const m = wrongPts.get(key)!;
        m.message = "Du hast die Funktionen anders verknüpft als gefordert (g + h, g − h oder h − g).";
        m.why = `An dieser Stelle liefern mehrere andere Verknüpfungen denselben Wert. Gesucht ist ${opText[op].replace(/\(x\)/g, "")}.`;
        m.short = "Verknüpfung prüfen: g + h, g − h oder h − g.";
      } else {
        wrongPts.set(key, { at, message: opMsg(op, o), why: `Du hast ${opText[o].replace(/\(x\)/g, "")} gerechnet. Gesucht ist ${opText[op].replace(/\(x\)/g, "")}.`, tag: "andere Verknüpfung", row: i, short: "Die Werte von g und h mit der gesuchten Verknüpfung verbinden." });
      }
    }
    return { gap: "gridpoint" as const, label: labels[i], answer: [x, f(x)] as [number, number], mistakes: [...wrongPts.values()] };
  });
  const fig = { t: "coord" as const, ...win, graphs: [{ fn: gf, label: "g", color: "accent" as const }, { fn: hf, label: "h", color: "coral" as const }], vlines: xs.map((x) => ({ x, color: "muted" as const })), place, connect: "open" as const, ...(l3 ? { xLabelEvery: 2 } : {}) } as Content;
  return {
    intro: [text(`Es gilt $f(x) = ${opTexS[op]}$.${l3 ? " Beachte den Definitionsbereich von g." : ""}`)],
    steps: [{
      ...step(`Setze die Punkte ${labels[0]} bis ${labels[4]} des Graphen von f bei x = ${xs.map(fmt).join("; ")}.`, [fig],
        `Bei x = ${fmt(hintX)}: Lies die y-Werte von g und h ab.`, xs.map((x, i) => `${labels[i]}(${fmt(x)} | ${fmt(f(x))})`).join(", "),
        xs.map((x, i) => wl(`${labels[i]} bei x = ${fmt(x)}`, `Werte von g und h ablesen und verknüpfen.`, undefined, [`${opVals(op, x)} = ${par(r6(d.gV(x)))} ${op === "add" ? "+" : "−"} ${par(r6(d.hV(x)))} = ${fmt(f(x))}`.replace(/g\(x\)/g, "")]))),
      hintRetry: `Fange bei x = ${fmt(xs[0])} an: Lies dort g und h ab. ${op === "add" ? "Addiere die beiden Werte." : op === "gh" ? "Ziehe den h-Wert vom g-Wert ab." : "Ziehe den g-Wert vom h-Wert ab."}`,
    }],
  };
}

// fktsumme-sachkontext -----------------------------------------------------------

interface Ctx { key: string; who: string; intro: (F: number, r: number) => string; unit: string; units: string; fix: string; eur: string }
const CTXS: Ctx[] = [
  { key: "fahrradwerkstatt", who: "Die Schülerwerkstatt", intro: (F, r) => `Die Schülerwerkstatt inspiziert Fahrräder. Die Raummiete beträgt ${fmt(F)} € im Monat, dazu kommen ${fmt(r)} € Material je Inspektion.`, unit: "Inspektion", units: "Inspektionen", fix: "Raummiete", eur: "€" },
  { key: "schulfest-kuchen", who: "Der Kuchenstand beim Schulfest", intro: (F, r) => `Beim Schulfest wird Kuchen verkauft. Die Standmiete beträgt ${fmt(F)} €, dazu kommen ${fmt(r)} € Zutaten je Kuchen.`, unit: "Kuchen", units: "Kuchen", fix: "Standmiete", eur: "€" },
  { key: "theater-ag", who: "Die Theater-AG", intro: (F, r) => `Die Theater-AG führt ein Stück auf. Die Saalmiete beträgt ${fmt(F)} €, dazu kommen ${fmt(r)} € je Kostüm.`, unit: "Kostüm", units: "Kostüme", fix: "Saalmiete", eur: "€" },
  { key: "foto-service", who: "Der Foto-Service", intro: (F, r) => `Der Foto-Service der Schule druckt Fotobücher. Die Gerätemiete beträgt ${fmt(F)} €, dazu kommen ${fmt(r)} € Druckkosten je Buch.`, unit: "Buch", units: "Bücher", fix: "Gerätemiete", eur: "€" },
  { key: "kantine-saft", who: "Die Saftbar der Kantine", intro: (F, r) => `Die Kantine presst Saft. Die Mixer-Miete beträgt ${fmt(F)} €, dazu kommen ${fmt(r)} € Obstkosten je Kiste.`, unit: "Kiste", units: "Kisten", fix: "Mixer-Miete", eur: "€" },
  { key: "schuelerfirma", who: "Die Schülerfirma", intro: (F, r) => `Eine Schülerfirma verkauft Armbänder. Der Marktstand kostet ${fmt(F)} €, dazu kommen ${fmt(r)} € Material je Armband.`, unit: "Armband", units: "Armbänder", fix: "Standgebühr", eur: "€" },
];

function sachkontext(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, CTXS);
  if (level === 1) {
    const { F, r, x } = retry(() => { const F = pick(rng, [40, 60, 80, 100, 120, 150, 200]); const r = pick(rng, [3, 4, 5, 6, 8, 10, 12, 15]); const x = randInt(rng, 4, 12); return F + r * x <= 400 ? { F, r, x } : null; });
    return {
      context: ctx.key,
      intro: [text(`${ctx.intro(F, r)} Für $x$ ${ctx.units} gilt: $K(x) = ${fmt(F)} + ${fmt(r)}x$.`)],
      steps: [
        step(`Berechne die variablen Kosten für ${x} ${ctx.units}.`, [m`\text{variable Kosten} = ${nf(r * x, [mk(F + r * x, "Die Fixkosten kommen erst in der Summe dazu.", "Die variablen Kosten hängen nur von der Menge ab: Fixkosten gehören nicht dazu.", "ks.fix", { next: `Multipliziere nur die Kosten je ${ctx.unit} mit der Anzahl.`, row: 0, short: "Fixkosten gehören nicht zu den variablen Kosten." }), mk(F * x, "Die Fixkosten fallen nur einmal an und hängen nicht von der Menge ab.", "Die Fixkosten werden nicht mit der Anzahl multipliziert.", "ks.fix-mal", { next: `Multipliziere nur den Preis je ${ctx.unit} mit der Anzahl.`, row: 0, short: "Fixkosten nicht mit der Anzahl multiplizieren." })], { unit: ctx.eur })}`],
          `${x} ${ctx.units}: Wie oft fällt der Betrag von ${fmt(r)} € an?`, `${fmt(r)} € · ${x} = ${fmt(r * x)} €`,
          [wl("Variable Kosten", `${fmt(r)} € je ${ctx.unit} bei ${x} ${ctx.units}:`, undefined, [`${fmt(r)} · ${x} = ${fmt(r * x)}`])]),
        {
          ...step("Berechne die Gesamtkosten.", [m`K(${x}) = ${nf(F + r * x, [mk(r * x, `Die ${ctx.fix} fehlt noch.`, "Zu den variablen Kosten kommen die Fixkosten einmal dazu.", "ks.nur-var", { next: "Addiere die Fixkosten zu den variablen Kosten.", row: 0, short: "Fixkosten addieren." }), mk(F * x + r * x, "Die Fixkosten werden nur einmal gezahlt.", "Die Fixkosten hängen nicht von der Menge ab und werden nicht mit der Anzahl multipliziert.", "ks.fix-mal", { next: "Addiere die Fixkosten nur einmal.", row: 2, short: "Fixkosten nur einmal addieren." })], { unit: ctx.eur })}`],
            `Die ${ctx.fix} beträgt ${fmt(F)} €. Was kommt zu diesem Betrag noch dazu?`, `${fmt(F)} € + ${fmt(r * x)} € = ${fmt(F + r * x)} €`,
            [wl("Fixkosten", `${fmt(F)} €`), wl("Variable Kosten", `${fmt(r)} € · ${x} = ${fmt(r * x)} €`), wl("Gesamtkosten", `${fmt(F)} € + ${fmt(r * x)} € = ${fmt(F + r * x)} €`)]),
          hintRetry: `Nimm die ${ctx.fix} von ${fmt(F)} € und dazu die variablen Kosten von ${fmt(r * x)} €. Zähle beide Beträge zusammen.`,
        },
      ],
    };
  }
  if (level === 2) {
    const { u, v } = retry(() => { const u = randInt(rng, 1, 5); const v = randInt(rng, u + 1, 7); return v - u >= 2 || u === 1 ? { u, v } : null; });
    const p = u + v, c = u * v;
    const U = [0, p], K = [c, 0, 1], G = sub(U, K);
    const xr = v + 2;
    const win = windowOf([U, K, G], 0, xr);
    const win2 = { ...win, xMin: -1 };
    const order = shuffle(rng, [0, 1, 2]);
    const cardsL = [U, K, G];
    const right = LETTERS.slice(0, 3);
    const answer = [0, 1, 2].map((i) => order.indexOf(i));
    const ms = [{ left: 2, right: order.indexOf(0), message: "Bei x = 0 ist der Umsatz 0, der Gewinn dort aber negativ (die Fixkosten)." },
      { left: 2, right: order.indexOf(1), message: "Die Kosten sind immer positiv, der Gewinn wird für kleine x negativ." },
      { left: 1, right: order.indexOf(2), message: "Die Kosten sind nie negativ." }].filter((x) => x.right !== answer[x.left]);
    return {
      context: ctx.key,
      intro: [text(`${ctx.who} hat den Umsatz $U(x) = ${pT(U)}$ und die Kosten $K(x) = ${pT(K)}$ ($x$: Anzahl der ${ctx.units} in Zehnern, Beträge in 10 €). Der Gewinn ist Umsatz minus Kosten.`)],
      steps: [step("Ordne jede Größe ihrem Graphen zu.", [{ t: "match", left: ["Umsatz U(x)", "Kosten K(x)", "Gewinn G(x)"], right, answer, rightCards: order.map((i) => graphCard(polyFn(cardsL[i]), win2)), mistakes: ms }],
        `Bei x = 0 sind die Einnahmen 0, die Kosten betragen ${fmt(c)}. Was heißt das für den Gewinn bei x = 0?`, `G(x) = U(x) − K(x) = ${polyText(G)}.`,
        [wl("Umsatz", "U(x) ist eine Gerade durch den Ursprung.", undefined, [`U(x) = ${pT(U)}`]), wl("Kosten", `K(x) ist eine nach oben geöffnete Parabel, die bei x = 0 bei ${fmt(c)} beginnt.`, undefined, [`K(0) = ${fmt(c)}`]), wl("Gewinn", "G(x) = U(x) − K(x) ist nach unten geöffnet und beginnt im Negativen.", undefined, [`G(0) = −${fmt(c)}`])])],
    };
  }
  const { u, v, b } = retry(() => { const u = randInt(rng, 1, 7); const v = randInt(rng, 1, 7); const b = pick(rng, [1, 2, 3]); return u !== v || coin(rng, 0.2) ? { u, v, b } : null; });
  const p = u + v + b, c = u * v;
  const E = [0, p], K = [c, b, 1];
  const Gp = sub(E, K);
  const a = randInt(rng, 1, 8);
  const ga = at(Gp, a);
  const ms = [
    { term: pI(add(sub(E, [0, 0, 1]), add([c], [0, b]))), message: "Die Klammer: Das Minus gilt für alle Summanden von K.", why: "Die Kosten wurden nur teilweise abgezogen.", tag: "Klammer", row: 0, short: "Das Minus gilt für alle Summanden von K." },
    { term: pI(sub(K, E)), message: "Gewinn = Einnahmen − Kosten, nicht umgekehrt.", why: "Du hast Kosten minus Einnahmen gebildet.", tag: "vertauscht", row: 1, short: "Gewinn = Einnahmen − Kosten." },
  ];
  return {
    context: ctx.key,
    intro: [text(`${ctx.who}: Einnahmen $E(x) = ${pT(E)}$, Kosten $K(x) = ${pT(K)}$ ($x$: Anzahl der ${ctx.units} in Zehnern, Beträge in 10 €).`)],
    steps: [
      {
        ...step("Gib den Gewinn G(x) als Term an.", [m`G(x) = E(x) - K(x) = ${termGap(pI(Gp), { powers: true, form: "combined", mistakes: ms })}`],
          `$K(x) = ${pT(K)}$. Welches Vorzeichen bekommt jeder Summand, wenn du K von E abziehst?`, `G(x) = ${polyText(E)} − (${polyText(K)}) = ${polyText(Gp)}`,
          [wl("Klammer", "K(x) in Klammern abziehen.", `G(x)=${pT(E)}-(${pT(K)})`), wl("Zusammenfassen", "Gleiche Potenzen zusammenfassen.", `G(x)=${pT(Gp)}`)]),
        hintRetry: `Ziehe K in Klammern ab: Aus $${pT(K)}$ wird $${pT(scale(K, -1))}$. Addiere dann die Summanden von E dazu.`,
      },
      {
        ...step(`Berechne G(${a}).`, [m`G(${a}) = ${nf(ga, [mk(-ga, "Der Gewinn ist Einnahmen minus Kosten, nicht umgekehrt.", undefined, "ks.vorzeichen"), mk(at(K, a), "Das sind nur die Kosten. Setze in G(x) ein.", undefined, "ks.nur-kosten")].filter((x) => x.value !== ga))}`],
          `Im Term aus Schritt 1: Setze x = ${a} in alle drei Summanden ein. Welche Werte entstehen?`, `G(${a}) = ${fmt(ga)}`, [wl("Einsetzen", `x = ${a} in G(x) einsetzen.`, undefined, [`G(${a}) = ${fmt(ga)}`])]),
        hintRetry: `Der Summand mit x ergibt bei x = ${a} den Wert ${fmt((u + v) * a)}. Rechne dann die beiden anderen Summanden aus und zähle zusammen.`,
      },
    ],
  };
}

// ===========================================================================
// 3.2 Ganzrationale Funktionen und ihr Verhalten für x → ±∞

const INF = ["+∞", "−∞"];
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** Text mit Unicode-Hochzahlen/Minus/Dezimalkomma → TeX (für Formeln) */
const uniToTex = (t: string) => t.replace(/−/g, "-").replace(/(\d),(\d)/g, "$1{,}$2").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (ch) => "^{" + [...ch].map((c) => SUPS.indexOf(c)).join("") + "}");
/** Verhalten der Ränder: [x → +∞, x → −∞] als +1/−1 (Grad n, Leitkoeffizient a) */
const rim = (n: number, a: number): [number, number] => [Math.sign(a), n % 2 === 0 ? Math.sign(a) : -Math.sign(a)];
const infIdx = (s: number) => (s > 0 ? 0 : 1);

/** Rand-Lücken: x → +∞ und x → −∞ mit gezielten Hinweisen */
function rimMath(n: number, a: number, name = "f"): Content {
  const [p, q] = rim(n, a);
  const g1 = sel(INF, infIdx(p), [{ option: 1 - infIdx(p), message: `Prüfe das Vorzeichen des Leitkoeffizienten (hier ${a < 0 ? "negativ" : "positiv"}): Es bestimmt x → +∞.`, why: "Für x → +∞ entscheidet der Summand mit der höchsten Potenz: Sein Vorzeichen ist das Vorzeichen des Leitkoeffizienten.", tag: "Vorzeichen", row: 1, short: "Bei x → +∞ entscheidet der Leitkoeffizient." }]);
  const g2 = sel(INF, infIdx(q), [{ option: 1 - infIdx(q), message: n % 2 === 0 ? "Bei geradem Grad haben beide Ränder dasselbe Vorzeichen." : "Bei ungeradem Grad haben die Ränder verschiedene Vorzeichen.", why: `Der Grad ist ${n}, also ${n % 2 === 0 ? "gerade" : "ungerade"}. Für negative x ${n % 2 === 0 ? "wird" : "bleibt"} ${xp(n)} ${n % 2 === 0 ? "positiv" : "negativ"}.`, tag: "Grad gerade/ungerade", row: 2, short: "Bei x → −∞ entscheidet der Grad." }]);
  return m`\begin{aligned} x\to+\infty &:\ ${name}(x)\to ${g1}\\ x\to-\infty &:\ ${name}(x)\to ${g2} \end{aligned}`;
}
const rimWorked = (n: number, a: number): WorkedLine[] => {
  const [p, q] = rim(n, a);
  return [
    wl("Führender Summand", `Für große |x| bestimmt die höchste Potenz den Verlauf: Grad ${n}, Leitkoeffizient ${fmt(a)}.`),
    wl("x → +∞", `Positive x: das Vorzeichen des Leitkoeffizienten (${a > 0 ? "positiv" : "negativ"}) entscheidet.`, undefined, [`f(x) → ${INF[infIdx(p)]}`]),
    wl("x → −∞", `${n % 2 === 0 ? "Gerader" : "Ungerader"} Grad: ${n % 2 === 0 ? "gleiches" : "umgekehrtes"} Vorzeichen wie bei x → +∞.`, undefined, [`f(x) → ${INF[infIdx(q)]}`]),
  ];
};

// ganzrat-erkennen ---------------------------------------------------------------

interface TermItem { text: string; ok: boolean; reason?: number; msg?: string }
const REASONS = ["x steht im Nenner (Bruch)", "x steht unter der Wurzel", "x steht im Exponenten (wie bei $2^{x}$)", "x hat eine gebrochene Hochzahl (wie $x^{1{,}5}$)"];

function ganzratPools(rng: Rng, level: Level): { yes: TermItem[]; no: TermItem[] } {
  const poly = (deg: number, lo = -5, hi = 5): TermItem => ({ text: polyText(randPoly(rng, deg, lo, hi, 0.3)), ok: true });
  const c = () => pick(rng, [2, 3, 4, 5]);
  if (level === 1) {
    return {
      yes: [poly(4), poly(3), poly(2), poly(1), poly(3, -6, 6), { text: `${pick(rng, [2, 3, 5])}x`, ok: true }, poly(5), { text: `x² − ${c()}`, ok: true }],
      no: [
        { text: "√x", ok: false, reason: 1 }, { text: `${c()}√x − 1`, ok: false, reason: 1 }, { text: "1/x", ok: false, reason: 0 }, { text: `x + 1/x`, ok: false, reason: 0 },
        { text: `${c()}/x − 2`, ok: false, reason: 0 }, { text: `x² + √x`, ok: false, reason: 1 }, { text: `x³ + ${c()}/x`, ok: false, reason: 0 },
      ],
    };
  }
  if (level === 2) {
    const r = pick(rng, [-3, -2, 2, 3, 4]);
    const a = pick(rng, [1, 2, 3]), b = pick(rng, [-3, -2, 2, 3, 1]);
    const k = pick(rng, [2, 3, 5, 6, 7]);
    return {
      yes: [
        { text: `x²(x ${r < 0 ? "+" : "−"} ${Math.abs(r)})`, ok: true }, { text: `(x ${b < 0 ? "−" : "+"} ${Math.abs(b)})²`, ok: true }, { text: `√${k} · x`, ok: true },
        { text: `x³ − ${c() + 2}`, ok: true }, { text: `(x − ${a + 1})(x + ${c()})`, ok: true }, { text: `x(x² − ${c()})`, ok: true }, poly(3),
      ],
      no: [
        { text: "x · √x", ok: false }, { text: `${c()}/x²`, ok: false }, { text: "$x^{0{,}5}+1$", ok: false }, { text: `√(x + ${c()})`, ok: false, reason: 1 },
        { text: `x + ${c()}/x`, ok: false, reason: 0 }, { text: `${pick(rng, [2, 3])}ˣ`, ok: false, reason: 2 }, { text: `$x^{1{,}5}-${c()}$`, ok: false, reason: 3 },
      ],
    };
  }
  const k = pick(rng, [2, 3, 4, 5]);
  return {
    yes: [
      { text: `x³/${k}`, ok: true, msg: `Der Nenner ${k} ist nur eine Zahl: x³/${k} = ${fmt(r6(1 / k))} · x³.` }, { text: `(x² + 1)(x − ${pick(rng, [2, 3])})`, ok: true },
      { text: `${fmt(pick(rng, [0.5, 1.5, 0.25]))}x⁵`, ok: true }, { text: `x²/${pick(rng, [2, 4, 5])} − ${c()}`, ok: true, msg: "Teilen durch eine Zahl ist Malnehmen mit einem Bruch: Das x bleibt im Zähler." },
      { text: `${c()}x⁴ − x/${pick(rng, [2, 3])}`, ok: true, msg: "Ein Nenner, der nur eine Zahl ist, ändert nichts an der Potenz von x." }, { text: `√${pick(rng, [2, 3, 5])} · x² + 1`, ok: true, msg: "√2 ist nur eine Zahl (Koeffizient)." },
    ],
    no: [
      { text: "x/(x + 1)", ok: false, reason: 0 }, { text: `${pick(rng, [2, 3])}ˣ`, ok: false, reason: 2 }, { text: `x⁻${pick(rng, ["²", "¹", "³"])}`, ok: false }, { text: "(x² + 1)/x", ok: false, reason: 0 },
      { text: `$x^{${pick(rng, ["5/2", "3/2", "2/3"])}}$`, ok: false, reason: 3 }, { text: `${c()}/(x² + 1)`, ok: false, reason: 0 }, { text: `x + 3ˣ`, ok: false, reason: 2 },
    ],
  };
}

function ganzratErkennen(level: Level, rng: Rng): Draft {
  const d = retry(() => {
    const { yes, no } = ganzratPools(rng, level);
    const nYes = level === 1 ? randInt(rng, 2, 3) : randInt(rng, 1, 3);
    const y = sample(rng, yes, nYes), n = sample(rng, no, 5 - nYes);
    const all = [...y, ...n];
    if (new Set(all.map((t) => t.text)).size < 5) return null;
    if (level > 1 && !n.some((t) => t.reason !== undefined)) return null;
    return { y, n };
  });
  const order = shuffle(rng, [...d.y, ...d.n]);
  const answer = order.map((t, i) => (t.ok ? i : -1)).filter((i) => i >= 0);
  const ms = order.map((t, i) => {
    if (t.ok && t.msg) return { option: i, message: t.msg, why: "Dieser Term ist ganzrational – er hätte mit angekreuzt werden müssen.", tag: "übersehen", row: i, short: "Dieser Term ist ganzrational und gehört angekreuzt." };
    if (!t.ok && t.reason !== undefined) return { option: i, message: [`Hier steht x im Nenner.`, `Hier steht x unter der Wurzel.`, `Hier steht x im Exponenten.`, `Die Hochzahl ist keine natürliche Zahl (0, 1, 2, …).`][t.reason], why: "Ganzrational sind nur Summen von Vielfachen von x, x², x³, … (und Zahlen).", tag: "nicht ganzrational", row: i, short: REASONS[t.reason] };
    return null;
  }).filter((x): x is NonNullable<typeof x> => !!x);
  const steps: Step[] = [
    step("Wähle alle ganzrationalen Funktionen.", [{ t: "choice", options: order.map((t) => t.text), answer, multiple: true, mistakes: ms }],
      `Prüfe bei jedem der 5 Terme, wo x steht: Nenner, Wurzel oder Exponent?`,
      `Ganzrational sind: ${d.y.map((t) => t.text).join("; ")}.`,
      order.map((t) => wl(t.text, t.ok ? "Summe von Vielfachen von natürlichen Potenzen von x: ganzrational." : `Nicht ganzrational: ${t.reason !== undefined ? REASONS[t.reason] : "x steht nicht nur in natürlichen Potenzen"}.`))),
  ];
  if (level > 1) {
    const target = pick(rng, d.n.filter((t) => t.reason !== undefined));
    const opts = shuffle(rng, REASONS.map((r, i) => ({ r, i })));
    steps.push(step(`Warum ist „${target.text}“ nicht ganzrational?`, [{ t: "choice", options: opts.map((o) => o.r), answer: [opts.findIndex((o) => o.i === target.reason)] }],
      `In „${target.text}“: Suche den Teil, in dem x nicht als Potenz wie x² steht. Wo steht x dort?`, `${target.text}: ${REASONS[target.reason!]}.`, [
        wl("Was ganzrational heißt", "Ganzrational ist ein Term, der nur aus Zahlen und Vielfachen von x, x², x³, … besteht, verbunden durch Plus und Minus. Die Hochzahlen von x sind 0, 1, 2, 3, …"),
        wl("Wo steht x?", [
          `In „${target.text}“ steht x im Nenner eines Bruchs. Ein Bruch mit x im Nenner ist keine Summe von Potenzen mit Hochzahlen 0, 1, 2, … (1/x wäre x⁻¹, und −1 ist keine natürliche Hochzahl).`,
          `In „${target.text}“ steht x unter einer Wurzel. √x ist x hoch ½, und ½ ist keine natürliche Hochzahl.`,
          `In „${target.text}“ steht x im Exponenten. Bei ganzrationalen Funktionen steht x in der Basis und der Exponent ist eine feste natürliche Zahl.`,
          `In „${target.text}“ hat x eine gebrochene Hochzahl. Erlaubt sind nur die Hochzahlen 0, 1, 2, 3, …`,
        ][target.reason!]),
        wl("Ergebnis", `„${target.text}“ ist nicht ganzrational: ${REASONS[target.reason!]}.`),
      ]));
  }
  return { steps };
}

// ganzrat-grad-koeffizienten -----------------------------------------------------

/** Summanden in zufälliger Reihenfolge als Text */
function shuffledTerms(rng: Rng, p: Poly): string {
  const t = trim(p);
  const parts = t.map((c, i) => ({ c, i })).filter((q) => q.c !== 0).map((q) => ({ neg: q.c < 0, s: (q.i > 0 && Math.abs(q.c) === 1 ? "" : fmt(Math.abs(q.c))) + (q.i === 0 ? "" : q.i === 1 ? "x" : "x" + "⁰¹²³⁴⁵⁶⁷⁸⁹"[q.i]) }));
  const order = shuffle(rng, parts);
  return order.map((q, k) => (k === 0 ? (q.neg ? "−" : "") : q.neg ? " − " : " + ") + q.s).join("");
}
const SUB = "₀₁₂₃₄₅₆₇₈₉";
const xp = (i: number) => (i === 0 ? "x⁰" : i === 1 ? "x" : "x" + "⁰¹²³⁴⁵⁶⁷⁸⁹"[i]);

function gradKoeff(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const deg = level === 1 ? 3 : 4;
    const p = retry(() => {
      const c = Array.from({ length: deg + 1 }, (_, i) => (i === deg ? (level === 1 ? randInt(rng, 1, 5) * (coin(rng, 0.25) ? -1 : 1) : pick(rng, [0.5, 1.5, -0.5, -2, 2, 3, -3, 4, -1, 1, 0.25])) : i === 0 ? randInt(rng, -9, 9) : rng() < 0.3 ? 0 : (level === 1 ? randInt(rng, -6, 6) : pick(rng, [-4, -3, -1, 1, 2, 5, 0.5, -1.5, 1.5, -0.5]))));
      const t = trim(c);
      const inner = t.slice(1, deg).filter((v) => v === 0).length;
      return t.length === deg + 1 && inner >= 1 && inner <= 2 && t.slice(0, deg).some((v) => v !== 0) ? t : null;
    });
    const termText = level === 1 ? polyText(p) : shuffledTerms(rng, p);
    const first = level === 1 ? deg : (() => { const m = /[⁰¹²³⁴⁵⁶⁷⁸⁹]/.exec(termText); return m ? "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(m[0]) : 1; })();
    const count = p.filter((v) => v !== 0).length;
    const gradGap = nf(deg, [
      ...(count !== deg ? [mk(count, "Der Grad ist die höchste Hochzahl, nicht die Anzahl der Summanden.", `Du hast die Summanden gezählt (${count}). Gesucht ist die größte Hochzahl von x.`, "gk.anzahl")] : []),
      ...(level === 2 && first !== deg ? [mk(first, "Der Grad ist die größte Hochzahl – nicht die des ersten Summanden.", "Die Summanden stehen nicht der Größe nach.", "gk.reihenfolge")] : []),
    ]);
    const idx = Array.from({ length: deg + 1 }, (_, k) => deg - k);
    const lowIdx = p.findIndex((c) => c !== 0);
    const missing = idx.filter((i) => (p[i] ?? 0) === 0);
    const missingNames = missing.map(xp);
    const missingList = missingNames.length <= 1 ? missingNames.join("") : missingNames.slice(0, -1).join(", ") + " und " + missingNames[missingNames.length - 1];
    const cells: Inline[][] = idx.map((i) => {
      const c = p[i] ?? 0;
      const row = idx.indexOf(i);
      const ms: Mistake[] = [];
      if (c !== 0) ms.push(mk(-c, "Das Vorzeichen gehört zum Koeffizienten.", `Der Koeffizient von ${xp(i)} ist ${fmt(c)} – mit Vorzeichen.`, "gk.vorzeichen", { row, short: `Das Vorzeichen gehört zu ${xp(i)}.` }));
      if (Math.abs(c) === 1 && i > 0) ms.push(mk(0, `Vor ${xp(i)} steht keine Zahl: Das bedeutet ${c < 0 ? "−1" : "1"} mal ${xp(i)}.`, undefined, "gk.eins", { row, short: `Ohne Zahl vor ${xp(i)} steht 1 bzw. −1.` }));
      for (const j of [i - 1, i + 1]) if (j >= 0 && j <= deg && (p[j] ?? 0) !== c && (p[j] ?? 0) !== 0) ms.push(mk(p[j] ?? 0, `Achte auf die Hochzahl: a${SUB[i]} gehört zu ${xp(i)}.`, "Die Koeffizienten stehen nicht an der Stelle, an der du sie eingetragen hast.", "gk.verschoben", { row, short: `a${SUB[i]} gehört zu ${xp(i)}.` }));
      return [nf(c, ms.filter((x, k, arr) => arr.findIndex((y) => y.value === x.value) === k), { decimal: true })];
    });
    return { intro: [text(`$f(x) = ${uniToTex(termText)}$`)], steps: [
      {
        ...step("Gib den Grad von f an.", [text("Der Grad von f ist ", gradGap, ".")],
          `Welche Hochzahlen stehen in f(x) = ${termText} an den Summanden?`, `Die höchste Potenz ist ${xp(deg)}: Grad ${deg}.`, [
            wl("Hochzahlen suchen", "Sieh dir bei jedem Summanden die Hochzahl von x an. Ein Summand ohne x hat die Hochzahl 0, x allein hat die Hochzahl 1.", undefined, idx.filter((i) => p[i]).map((i) => `${monoText(p[i], i)}: Hochzahl ${i}`)),
            wl("Größte wählen", `Der Grad ist die größte vorkommende Hochzahl${level === 2 ? ", egal an welcher Stelle der Summand im Term steht" : ""}. Die Anzahl der Summanden ist nicht der Grad.`, undefined, [`Grad = ${deg}`]),
          ]),
        hintRetry: lowIdx === 0
          ? `In f(x) = ${termText} hat der Summand ${monoText(p[0], 0)} die Hochzahl 0. Vergleiche dann die Hochzahlen der anderen Summanden.`
          : `In f(x) = ${termText} hat der niedrigste Summand ${monoText(p[lowIdx], lowIdx)} die Hochzahl ${lowIdx}. Vergleiche dann die Hochzahlen der übrigen Summanden.`,
      },
      {
        ...step("Trage die Koeffizienten ein.", [{ t: "table", head: idx.map((i) => [`a${SUB[i]}`]), rows: [cells] }],
          `Der Term hat ${count} Summanden. Beginne beim Summanden mit der höchsten Hochzahl und gehe bis x⁰: Welche Potenzen fehlen?`, `Koeffizienten: ${idx.map((i) => `a${SUB[i]} = ${fmt(p[i] ?? 0)}`).join(", ")}.`,
          idx.map((i) => wl(`a${SUB[i]}`, `Koeffizient von ${i === 0 ? "x⁰ (Zahl ohne x)" : xp(i)}: ${p[i] ? fmt(p[i]) : "die Potenz fehlt, also 0"}.`))),
        hintRetry: `In f(x) = ${termText} ${missing.length === 1 ? "fehlt" : "fehlen"} ${missingList}; dort gehört null hin. Die übrigen stehen direkt vor ihrer Potenz.`,
      },
    ] };
  }
  // Stufe 3: Produktform
  const d = retry(() => {
    const t = pick(rng, [1, 1, 2]);
    const roots = t === 1 ? [pick(rng, [-3, -2, -1, 1, 2, 3]), pick(rng, [-3, -2, -1, 1, 2, 3]), 0] : [pick(rng, [-3, -2, -1, 1, 2, 3]), pick(rng, [-3, -2, -1, 1, 2, 3]), pick(rng, [-2, -1, 1, 2])];
    const a = t === 1 ? 1 : pick(rng, [1, 1, 2, -1]);
    const p = fromRoots(roots, a);
    return roots[0] !== roots[1] && roots.filter((r) => r === 0).length <= 1 && Math.max(...p.map(Math.abs)) <= 20 ? { roots, a, p } : null;
  });
  const k = pick(rng, [2, 1, 0]);
  const ans = d.p[k] ?? 0;
  const shown = factoredTex(d.roots.slice().sort((x, y) => x - y), d.a);
  const ms = [{ term: pI(mul([-d.roots[0], 1], [-d.roots[1], 1])), message: "Es fehlt noch der dritte Faktor.", why: "Du hast nur zwei der drei Faktoren multipliziert.", tag: "Faktor vergessen", row: 1, short: "Alle drei Faktoren multiplizieren." }];
  const grOpts = ["Nein: Der Faktor ändert nur die Koeffizienten, der Grad bleibt.", "Ja: Der Grad wird mit dem Faktor multipliziert.", "Ja: Der Grad erhöht sich um 1."];
  const grOrder = shuffle(rng, [0, 1, 2]);
  const gradItem = step("Verändert der Faktor vor den Klammern den Grad?", [text(`In $f(x) = ${shown}$ steht der Faktor ${fmt(d.a)} vor den Klammern. Verändert ein solcher Faktor den Grad von f? `, sel(grOrder.map((i) => grOpts[i]), grOrder.indexOf(0), [
    { option: grOrder.indexOf(1), message: "Multipliziere eine Funktion mit einer Zahl: Wird dabei eine Potenz höher?", why: "Ein konstanter Faktor skaliert nur die Koeffizienten, die Hochzahlen bleiben.", next: "Schau auf die höchste Hochzahl von x.", row: 0, short: "Ein Faktor ändert den Grad nicht." },
    { option: grOrder.indexOf(2), message: "Der Faktor steht nicht als Potenz von x in den Klammern.", why: "Nur ein weiterer Faktor mit x würde den Grad erhöhen.", next: "Vergleiche die höchste Hochzahl mit und ohne Faktor.", row: 0, short: "Konstante Faktoren ändern den Grad nicht." },
  ]), ".")],
    `In ${shown}: Wie viele Faktoren mit x stehen da? Zählt der Zahlfaktor ${fmt(d.a)} mit?`,
    `Der Grad bleibt 3: Der Faktor ${fmt(d.a)} ändert nur die Koeffizienten.`,
    [wl("Faktor und Grad", "Ein konstanter Faktor verschiebt keine Hochzahl: Der Grad bleibt.")]);
  return { intro: [text(`$f(x) = ${shown}$`)], steps: [
    {
      ...step("Multipliziere aus und fasse zusammen.", [m`f(x) = ${termGap(pI(d.p), { powers: true, form: "combined", mistakes: ms })}`],
        `f(x) = ${shown}: Welche zwei Klammern multiplizierst du zuerst?`, `f(x) = ${polyText(d.p)}`,
        [wl("Zwei Faktoren", "Zuerst zwei Faktoren ausmultiplizieren.", `${factoredTex([d.roots[0], d.roots[1]])}=${pT(fromRoots([d.roots[0], d.roots[1]]))}`), wl("Dritter Faktor", "Das Ergebnis mit dem dritten Faktor multiplizieren und zusammenfassen.", `f(x)=${pT(d.p)}`)]),
      hintRetry: `Die höchste Potenz entsteht aus ${d.a === 1 ? "x · x · x" : `${fmt(d.a)} · x · x · x`} = ${monoText(d.a, 3)}. Multipliziere dann zwei Klammern aus und fasse zusammen.`,
    },
    step(`Gib den Grad und den Koeffizienten a${SUB[k]} an.`, [m`\text{Grad: } ${nf(3)}\qquad a_{${k}} = ${nf(ans, [mk(-ans, "Das Vorzeichen gehört zum Koeffizienten.", undefined, "gk.vorzeichen"), ...(d.p[k + 1] !== undefined && d.p[k + 1] !== ans && d.p[k + 1] !== 0 ? [mk(d.p[k + 1], `Achte auf die Hochzahl: a${SUB[k]} gehört zu ${xp(k)}.`, undefined, "gk.verschoben")] : [])].filter((x) => x.value !== ans), { decimal: true })}`],
      `Im ersten Schritt: Suche die höchste Hochzahl und die Zahl vor dem Summanden mit Hochzahl ${k}.`, `Grad 3; a${SUB[k]} = ${fmt(ans)}.`, [
        wl("Grad", "In jedem der drei Faktoren steht x hoch 1. Beim Ausmultiplizieren entsteht als höchste Potenz x · x · x = x³. Der Zahlfaktor vor den Klammern ändert den Grad nicht.", undefined, ["Grad = 3"]),
        wl(`Koeffizient a${SUB[k]}`, `Lies im ausmultiplizierten Term f(x) = ${polyText(d.p)} die Zahl ab, die vor ${xp(k)} steht${k === 0 ? " (die Zahl ohne x)" : ""}. Das Vorzeichen gehört dazu.${d.p[k] ? "" : " Fehlt die Potenz, ist der Koeffizient 0."}`, undefined, [`a${SUB[k]} = ${fmt(ans)}`]),
      ]),
    gradItem,
  ] };
}

// globverh-bestimmen -------------------------------------------------------------

/** Summand als Text aus Koeffizient und Potenz */
const monoText = (c: number, i: number) => (c < 0 ? "−" : "") + (i > 0 && Math.abs(c) === 1 ? "" : fmt(Math.abs(c))) + (i === 0 ? "" : i === 1 ? "x" : "x" + "⁰¹²³⁴⁵⁶⁷⁸⁹"[i]);

function productText(a: number, factors: string[]): string {
  const pre = a === 1 ? "" : a === -1 ? "−" : fmt(a);
  return pre + factors.join("");
}

function globBestimmen(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const { p, n, a } = retry(() => {
      const n = level === 1 ? pick(rng, [2, 3, 3, 4, 5]) : pick(rng, [3, 4, 4, 5, 6]);
      const a = level === 1 ? randInt(rng, 1, 4) * (coin(rng, 0.28) ? -1 : 1) : pick(rng, [-0.2, -2, -1, 0.5, -3, 5, -0.5, 2]);
      const c = new Array(n + 1).fill(0);
      c[n] = a;
      const lowers = sample(rng, Array.from({ length: n }, (_, i) => i), randInt(rng, 1, 2));
      for (const i of lowers) c[i] = level === 1 ? randInt(rng, -5, 5) : pick(rng, [-4, -3, -1, 1, 2, 3, 5, -2, 0.5]);
      const p = trim(c);
      return p.filter((v) => v !== 0).length >= 2 && lowers.every((i) => c[i] !== 0) ? { p, n, a } : null;
    });
    const termText = level === 1 ? polyText(p) : shuffledTerms(rng, p);
    const monos = p.map((c, i) => ({ c, i })).filter((q) => q.c !== 0);
    const leadTex = (name: string) => `$${name}(x) = ${level === 1 ? pT(p) : uniToTex(termText)}$`;
    const steps: Step[] = [];
    if (level === 1) {
      const order = shuffle(rng, monos);
      const opts = order.map((q) => monoText(q.c, q.i));
      steps.push(step("Wähle den Summanden mit der höchsten Potenz.", [text("Der Summand mit der höchsten Potenz ist ", sel(opts, order.findIndex((q) => q.i === n), order.filter((q) => q.i !== n).map((q) => ({ option: order.indexOf(q), message: q.i === 0 ? "Die Zahl ohne x hat die Potenz x⁰ – die kleinste." : "Vergleiche die Hochzahlen: Die größte entscheidet.", tag: "falscher Summand" }))))],
        `Vergleiche die Hochzahlen der Summanden in $f(x) = ${pT(p)}$.`, `Der führende Summand ist ${monoText(a, n)}.`, [
          wl("Hochzahlen vergleichen", "Sieh dir bei jedem Summanden die Hochzahl von x an. Eine Zahl ohne x hat die Hochzahl 0.", undefined, monos.slice().reverse().map((q) => `${monoText(q.c, q.i)}: Hochzahl ${q.i}`)),
          wl("Höchste wählen", `Der Summand mit der größten Hochzahl bestimmt, was für große |x| passiert. Das ist ${monoText(a, n)}.`, undefined, [`führender Summand: ${monoText(a, n)}`]),
        ]));
    }
    steps.push({
      ...step("Gib das Verhalten an den Rändern an.", [rimMath(n, a)], `Der führende Summand hat die Hochzahl ${n}. Welches Vorzeichen hat er für positive, welches für negative x?`,
        `Grad ${n}, Leitkoeffizient ${fmt(a)}: x → +∞: ${INF[infIdx(rim(n, a)[0])]}, x → −∞: ${INF[infIdx(rim(n, a)[1])]}.`, rimWorked(n, a)),
      hintRetry: `Bei x → +∞ zählt der Leitkoeffizient ${fmt(a)}. Prüfe dann x → −∞ mit dem Grad ${n}.`,
    });
    return { intro: [text(leadTex("f"))], steps };
  }
  // Stufe 3: Produktform ohne Ausmultiplizieren
  const d = retry(() => {
    if (coin(rng, 0.5)) {
      const a = pick(rng, [-1, 1, -2, 0.5, -0.5, 2]); const k = pick(rng, [1, 2, 3]); const mm = pick(rng, [2, 3, 4]); const j = pick(rng, [1, 2].filter((x) => x < mm)); const cc = pick(rng, [-2, -1, 1, 2, 3]);
      const inner: Poly = Array.from({ length: mm + 1 }, (_, i) => (i === mm ? 1 : i === j ? cc : 0));
      const t = productText(a, [k === 1 ? "x" : "x" + "⁰¹²³⁴⁵⁶⁷⁸⁹"[k], `(${polyText(inner)})`]);
      return { text: t, n: k + mm, a, nMistakes: [{ v: k * mm, w: "Die Hochzahlen werden addiert, nicht multipliziert." }, { v: k + j, w: "Nimm in der Klammer den Summanden mit der höchsten Potenz." }, { v: mm, w: "Der Faktor vor der Klammer zählt mit." }] };
    }
    const r = sample(rng, [-3, -2, -1, 1, 2, 3], randInt(rng, 2, 3));
    const a = pick(rng, [0.5, 1, -1, 2, -0.5, -2, 3]);
    const lin = (q: number) => `(x ${q < 0 ? "+" : "−"} ${Math.abs(q)})`;
    const k = pick(rng, [0, 1, 1, 2]);
    const fs = shuffle(rng, [...r.map(lin), ...(k ? [k === 1 ? "x" : "x²"] : [])]);
    const n = r.length + k;
    return n >= 3 && n <= 5 ? { text: productText(a, fs), n, a, nMistakes: [{ v: r.length, w: "Der Faktor x (bzw. x²) zählt mit." }] } : null;
  });
  const [p, q] = rim(d.n, d.a);
  return { intro: [text(`$f(x) = ${uniToTex(d.text)}$`)], steps: [
    step("Bestimme den Grad und den Leitkoeffizienten.", [m`\text{Grad: } ${nf(d.n, d.nMistakes.filter((x) => x.v !== d.n).map((x) => mk(x.v, x.w, undefined, "gv.grad")))}\qquad \text{Leitkoeffizient: } ${nf(d.a, [mk(-d.a, "Das Vorzeichen des Leitkoeffizienten ist das Produkt der Vorzeichen aller Faktoren.", undefined, "gv.vorzeichen")], { decimal: true })}`],
      `Wie oft kommt x im Produkt ${d.text} vor? Der Leitkoeffizient ist das Produkt der Zahlen vor diesen x.`, `Grad ${d.n}, Leitkoeffizient ${fmt(d.a)}.`,
      [wl("Höchste Potenzen", "Aus jedem Faktor die höchste Potenz nehmen und multiplizieren.", undefined, [`Grad ${d.n}`, `Leitkoeffizient ${fmt(d.a)}`])]),
    {
      ...step("Gib das Verhalten an den Rändern an.", [rimMath(d.n, d.a)], `Im Term $f(x) = ${uniToTex(d.text)}$: Grad aus den Hochzahlen, Leitkoeffizient aus den Faktoren. Wohin zeigen die Ränder?`, `x → +∞: ${INF[infIdx(p)]}, x → −∞: ${INF[infIdx(q)]}.`, rimWorked(d.n, d.a)),
      hintRetry: `Bei x → +∞ zählt der Leitkoeffizient ${fmt(d.a)}. Prüfe dann x → −∞ mit dem Grad ${d.n}.`,
    },
  ] };
}

// globverh-summanden-vergleichen --------------------------------------------------

function powMistakes(c: number, x: number, e: number): Mistake[] {
  const right = r6(c * x ** e);
  const out: Mistake[] = [];
  const w1 = r6(c * x * e), w2 = r6(c * x ** (e + 1)), w3 = r6(c * x ** (e - 1));
  const base = par(x), sup = "⁰¹²³⁴⁵⁶⁷⁸⁹"[e];
  const nullen = Math.abs(x) > 1 ? "Zähle die Nullen noch einmal nach." : "Bei jedem Malnehmen mit 0,1 rutscht die Ziffer eine Stelle weiter.";
  if (w1 !== right) out.push(mk(w1, `${base}${sup} heißt ${Array(e).fill(base).join(" · ")}, nicht ${base} · ${e}.`, undefined, "sv.potenz-mal"));
  if (w2 !== right) out.push(mk(w2, nullen, undefined, "sv.nullen"));
  if (w3 !== right && e > 1) out.push(mk(w3, nullen, undefined, "sv.nullen"));
  return out;
}

function summandenVergleichen(level: Level, rng: Rng): Draft {
  const fmtV = (v: number) => fmt(r6(v));
  if (level === 1) {
    const d = retry(() => {
      const n = pick(rng, [3, 4]), k = pick(rng, [1, 2]);
      const a = randInt(rng, 1, 3), b = randInt(rng, 2, 5) * pick(rng, [1, -1]);
      return { n, k, a, b };
    });
    const x = 10;
    const hi = monoText(d.a, d.n), lo = monoText(d.b, d.k);
    const opts = shuffle(rng, [hi, lo]);
    const powE = d.a === 1 ? d.k : d.n, powCoef = d.a === 1 ? d.b : d.a;
    const pp: Poly = Array.from({ length: d.n + 1 }, (_, i) => (i === d.n ? d.a : i === d.k ? d.b : 0));
    return { intro: [text(`$f(x) = ${pT(pp)}$ an der Stelle $x = 10$.`)], steps: [
      {
        ...step("Berechne den Wert jedes Summanden bei x = 10.", [m`${uniToTex(hi)} \to ${nf(d.a * x ** d.n, powMistakes(d.a, x, d.n))}\qquad ${uniToTex(lo)} \to ${nf(d.b * x ** d.k, powMistakes(d.b, x, d.k))}`],
          `Bei x = 10: Zerlege die Potenzen mit den Hochzahlen ${d.n} und ${d.k} in gleiche Faktoren. Wie viele Nullen entstehen?`, `${hi}: ${fmtV(d.a * x ** d.n)}; ${lo}: ${fmtV(d.b * x ** d.k)}.`,
          [wl("Erster Summand", "x = 10 einsetzen.", undefined, [`${hi} = ${fmtV(d.a * x ** d.n)}`]), wl("Zweiter Summand", "x = 10 einsetzen.", undefined, [`${lo} = ${fmtV(d.b * x ** d.k)}`])]),
        hintRetry: `Bei x = 10 ist $10^{${powE}} = ${fmt(10 ** powE)}$. Multipliziere dann mit ${fmt(powCoef)} und verfahre mit der anderen Potenz ebenso.`,
      },
      step("Welcher Summand bestimmt den Verlauf für große x?", [text("Für große x bestimmt ", sel(opts, opts.indexOf(hi), [{ option: opts.indexOf(lo), message: "Vergleiche die Beträge der Werte: Der größere Betrag gewinnt.", tag: "kleinerer Wert" }]), " den Verlauf.")],
        `Vergleiche die Beträge der Werte von ${hi} und ${lo}.`, `${hi} hat den größeren Betrag.`, [
          wl("Beträge vergleichen", "Vergleiche die Werte ohne Vorzeichen. Das Vorzeichen ist egal, nur die Größe zählt.", undefined, [`|${hi}| = ${fmtV(Math.abs(d.a * x ** d.n))}`, `|${lo}| = ${fmtV(Math.abs(d.b * x ** d.k))}`]),
          wl("Entscheiden", `${fmtV(Math.abs(d.a * x ** d.n))} ist viel größer als ${fmtV(Math.abs(d.b * x ** d.k))}. Für große x bestimmt der Summand mit der höheren Potenz, hier ${hi}, den Verlauf.`),
        ]),
    ] };
  }
  if (level === 2) {
    const d = retry(() => {
      const x = pick(rng, [100, -10, -10, 100]);
      const n = x === 100 ? 3 : pick(rng, [3, 4]);
      const a = pick(rng, [1, -1, 2, -2]);
      const b = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]), c = pick(rng, [-20, -10, -5, 5, 10, 20]);
      const k = n - 1;
      const pp: Poly = Array.from({ length: n + 1 }, (_, i) => (i === n ? a : i === k ? b : i === 1 ? c : 0));
      return { x, n, a, b, c, k, pp };
    });
    const { x, n, a, b, c, k, pp } = d;
    const monos = [{ c: a, i: n }, { c: b, i: k }, { c, i: 1 }];
    const vals = monos.map((q) => q.c * x ** q.i);
    const fsum = vals.reduce((s, v) => s + v, 0);
    const order = shuffle(rng, monos.map((q, i) => ({ q, v: vals[i] })));
    const opts = order.map((o) => monoText(o.q.c, o.q.i));
    const lead = order.findIndex((o) => o.q.i === n);
    const gapsC = order.map((o) => nf(o.v, [...powMistakes(o.q.c, x, o.q.i), ...(x < 0 && o.v !== 0 ? [mk(-o.v, "Achte auf das Vorzeichen: Eine negative Zahl hoch ungerade bleibt negativ, hoch gerade wird positiv.", undefined, "sv.vorzeichen")] : [])].filter((mm) => mm.value !== o.v)));
    const row = order.map((_, i) => [uniToTex(opts[i]), gapsC[i]] as const);
    const powPick = [2, 3, 4].map((e) => ({ e, v: r6(x ** e) })).find((c) => !vals.includes(c.v)) ?? { e: 2, v: r6(x * x) };
    return { intro: [text(`$f(x) = ${pT(pp)}$ an der Stelle $x = ${x}$.`)], steps: [
      {
        ...step(`Berechne den Wert jedes Summanden bei x = ${fmt(x)}.`, [m`${row[0][0]} \to ${row[0][1]}\qquad ${row[1][0]} \to ${row[1][1]}\qquad ${row[2][0]} \to ${row[2][1]}`],
          x < 0 ? `Bei x = ${fmt(x)}: Multipliziere ${par(x)} so oft mit sich selbst, wie die Hochzahl angibt. Welches Vorzeichen haben die Ergebnisse?` : `Bei x = ${fmt(x)}: Rechne zuerst ${par(x)} · ${par(x)}. Wie viele Nullen hat das Ergebnis?`, order.map((o, i) => `${opts[i]}: ${fmtV(o.v)}`).join("; ") + ".",
          order.map((o, i) => wl(opts[i], `x = ${fmt(x)} einsetzen.`, undefined, [`${opts[i]} = ${fmtV(o.v)}`]))),
        hintRetry: `Rechne zuerst $${par(x)}${SUPS[powPick.e]} = ${fmtV(powPick.v)}$. Multipliziere dann mit den Koeffizienten und den weiteren Potenzen.`,
      },
      step("Welcher Summand bestimmt den Wert von f?", [text("Den Wert von f bestimmt ", sel(opts, lead, opts.map((_, i) => ({ option: i, message: "Vergleiche die Beträge der drei Werte.", tag: "kleinerer Wert" })).filter((_, i) => i !== lead)), ".")],
        `Vergleiche die Beträge der drei Werte von ${opts.join(", ")}.`, `${opts[lead]} hat den größten Betrag.`, [
          wl("Beträge vergleichen", "Vergleiche die drei Werte ohne Vorzeichen.", undefined, order.map((o, i) => `|${opts[i]}| = ${fmtV(Math.abs(o.v))}`)),
          wl("Größten wählen", `Der größte Betrag gehört zu ${opts[lead]}, dem Summanden mit der höchsten Potenz. Er bestimmt den Wert von f.`),
        ]),
      step(`Ist f(${fmt(x)}) positiv oder negativ?`, [text(`f(${fmt(x)}) ist `, sel(["positiv", "negativ"], fsum > 0 ? 0 : 1, [{ option: fsum > 0 ? 1 : 0, message: "Das Vorzeichen des größten Werts entscheidet.", tag: "Vorzeichen" }]), ".")],
        `Schau auf das Vorzeichen des größten Werts von ${opts.join(", ")}.`, `Die Summe ist ${fmtV(fsum)}, also ${fsum > 0 ? "positiv" : "negativ"}.`, [
          wl("Werte addieren", `Addiere die drei Werte der Summanden.`, undefined, [`f(${fmt(x)}) = ${vals.map((v, i) => (i === 0 ? par(v) : `+ ${par(v)}`)).join(" ")} = ${fmtV(fsum)}`]),
          wl("Vorzeichen", `Der größte Wert ${fmtV(order[lead].v)} hat das Vorzeichen ${order[lead].v > 0 ? "plus" : "minus"}. Die kleineren Werte können es nicht mehr umdrehen: f(${fmt(x)}) ist ${fsum > 0 ? "positiv" : "negativ"}.`),
        ]),
    ] };
  }
  const d = retry(() => {
    const n = pick(rng, [3, 4]), k = 2;
    const a = randInt(rng, 1, 4), b = randInt(rng, 1, 5), c = randInt(rng, 1, 5);
    const arr = new Array(n + 1).fill(0);
    arr[1] = c; arr[k] = b; arr[n] = a;
    return { n, a, b, c, pp: arr as Poly };
  });
  const { n, a, b, c, pp } = d;
  const monos = [{ c: a, i: n }, { c: b, i: 2 }, { c, i: 1 }];
  const order = shuffle(rng, monos);
  const opts = order.map((q) => monoText(q.c, q.i));
  const at01 = (q: { c: number; i: number }) => r6(q.c * 0.1 ** q.i);
  const ms = (q: { c: number; i: number }) => {
    const right = at01(q);
    const out = [mk(r6(q.c * 0.1 * q.i), `0,1${q.i === 2 ? "²" : "^" + q.i} heißt ${Array(q.i).fill("0,1").join(" · ")}, nicht 0,1 · ${q.i}.`, undefined, "sv.potenz-mal"), mk(r6(q.c * 0.1 ** (q.i - 1)), "Bei 0,1 · 0,1 rutscht die Ziffer eine Stelle weiter.", undefined, "sv.kommaschritt")];
    return out.filter((mm) => mm.value !== right);
  };
  const near = order.findIndex((q) => q.i === 1), far = order.findIndex((q) => q.i === n);
  const nearOpts = opts.map((_, i) => ({ option: i, message: "Bei x = 0,1 ist die höhere Potenz viel kleiner: Vergleiche die drei Werte.", tag: "falscher Summand" }));
  const farOpts = opts.map((_, i) => ({ option: i, message: "Für große |x| wächst die höchste Potenz am schnellsten.", tag: "falscher Summand" }));
  const row = order.map((q, i) => [uniToTex(opts[i]), nf(at01(q), ms(q), { decimal: true, width: 6 })] as const);
  const powPick = [2, 3, 4].map((e) => ({ e, v: r6(0.1 ** e) })).find((q) => !order.some((m) => Math.abs(at01(m) - q.v) < 1e-12)) ?? { e: 2, v: r6(0.01) };
  return { intro: [text(`$f(x) = ${pT(pp)}$ an der Stelle $x = 0{,}1$.`)], steps: [
    {
      ...step("Berechne den Wert jedes Summanden bei x = 0,1.", [m`${row[0][0]} \to ${row[0][1]}\qquad ${row[1][0]} \to ${row[1][1]}\qquad ${row[2][0]} \to ${row[2][1]}`],
        `Bei x = 0,1: Zerlege die Potenz mit der Hochzahl ${n} in gleiche Faktoren. Was ergibt das?`, order.map((q, i) => `${opts[i]}: ${fmtV(at01(q))}`).join("; ") + ".",
        order.map((q, i) => wl(opts[i], "x = 0,1 einsetzen.", undefined, [`${opts[i]} = ${fmtV(at01(q))}`]))),
      hintRetry: `Rechne zuerst $0{,}1^{${powPick.e}} = ${fmtV(powPick.v)}$. Multipliziere dann mit den Koeffizienten und den weiteren Potenzen.`,
    },
    step("Welcher Summand bestimmt den Wert von f nahe 0?", [text("Nahe 0 bestimmt ", sel(opts, near, nearOpts.filter((_, i) => i !== near)), " den Verlauf.")], `Vergleiche bei x = 0,1 die Werte der drei Summanden ${opts.join(", ")}.`, `${opts[near]} hat den größten Wert.`, [
      wl("Werte vergleichen", "Vergleiche die drei Werte bei x = 0,1.", undefined, order.map((q, i) => `${opts[i]} = ${fmtV(at01(q))}`)),
      wl("Entscheiden", `Nahe 0 ist ${opts[near]} am größten: Jede höhere Potenz von 0,1 ist viel kleiner. Nahe 0 bestimmt also der Summand mit der niedrigsten Potenz den Verlauf.`),
    ]),
    step("Welcher Summand bestimmt den Wert von f für große |x|?", [text("Für große |x| bestimmt ", sel(opts, far, farOpts.filter((_, i) => i !== far)), " den Verlauf.")], `Vergleiche bei x = 10 die drei Summanden von $f(x) = ${pT(pp)}$.`, `${opts[far]} wächst am schnellsten.`, [
      wl("Zum Vergleich x = 10", "Setze zum Beispiel x = 10 ein und vergleiche die drei Werte.", undefined, order.map((q, i) => `${opts[i]} = ${fmtV(q.c * 10 ** q.i)}`)),
      wl("Entscheiden", `Für große |x| ist ${opts[far]} am größten: Höhere Potenzen wachsen schneller. Dort bestimmt der Summand mit der höchsten Potenz den Verlauf.`),
    ]),
  ] };
}

// globverh-graph-zuordnen --------------------------------------------------------

type FamKey = "E+" | "E-" | "O+" | "O-";
const FAMS: Record<FamKey, Poly[]> = {
  "E+": [[0, 0, -2, 0, 1], [0, 0, -3, 0, 1], [0, 0, -1, 0, 1], [0, 0, -1, 0, 0.5], [0, 0, -4, 0, 1], [0, 0, -2, 0, 0.5]],
  "E-": [[0, 0, 2, 0, -1], [0, 0, 3, 0, -1], [0, 0, 1, 0, -1], [0, 0, 1, 0, -0.5], [0, 0, 4, 0, -1], [0, 0, 2, 0, -0.5]],
  "O+": [[0, -2, 0, 1], [0, -3, 0, 1], [0, -1, 0, 1], [0, -1, 0, 0.5], [0, -4, 0, 1], [0, 1, 0, 0.5]],
  "O-": [[0, 2, 0, -1], [0, 3, 0, -1], [0, 1, 0, -1], [0, 1, 0, -0.5], [0, 4, 0, -1], [0, -1, 0, -0.5]],
};
const famEven = (k: FamKey) => k[0] === "E";
const famPos = (k: FamKey) => k[1] === "+";
const famWords = (k: FamKey) => `${famEven(k) ? "gerader" : "ungerader"} Grad, ${famPos(k) ? "positiver" : "negativer"} Leitkoeffizient`;
const GWIN = { xMin: -3, xMax: 3, yMin: -6, yMax: 6 };

function globZuordnen(level: Level, rng: Rng): Draft {
  type Item = { fam: FamKey; p: Poly };
  const d = retry(() => {
    let items: Item[];
    if (level === 1) {
      const evenK: FamKey = pick(rng, ["E+", "E-"]), oddK: FamKey = pick(rng, ["O+", "O-"]);
      items = [{ fam: evenK, p: pick(rng, FAMS[evenK]) }, { fam: oddK, p: pick(rng, FAMS[oddK]) }];
    } else if (level === 2) {
      items = (["E+", "E-", "O+", "O-"] as FamKey[]).map((fam) => ({ fam, p: pick(rng, FAMS[fam]) }));
    } else {
      const sgn = coin(rng) ? 1 : -1;
      const a1: Poly = pick(rng, [[4, 0, -5, 0, 1], [0, 0, -4, 0, 1], [0, 0, -1, 0, 1], [-4, 0, 5, 0, -1]].filter((q) => sgn > 0 ? q[4] > 0 : q[4] < 0));
      const a2: Poly = pick(rng, sgn > 0 ? [[0, 0, 1, 0, 1], [0, 0, 2, 0, 1], [1, 0, 0, 0, 1], [0, 0, 1, 0, 0.5]] : [[0, 0, -1, 0, -1], [0, 0, -2, 0, -1], [-1, 0, 0, 0, -1], [0, 0, -1, 0, -0.5]]);
      const o: Poly = pick(rng, [[0, -1, 0, 1], [0, -4, 0, 1], [0, -2, 0, 1]]);
      items = [{ fam: sgn > 0 ? "E+" : "E-", p: a1 }, { fam: sgn > 0 ? "E+" : "E-", p: a2 }, { fam: "O+", p: o }, { fam: "O-", p: scale(o, -1) }];
    }
    const polys = items.map((i) => i.p);
    if (new Set(items.map((i) => polyText(i.p))).size < items.length) return null;
    if (!distinctOnGrid(polys.map((p) => (x: number) => at(p, x)), [-2, -1, 1, 2], GWIN.yMin, GWIN.yMax)) return null;
    return items;
  });
  const items = d;
  const order = shuffle(rng, items.map((_, i) => i));
  const leftOrder = shuffle(rng, items.map((_, i) => i));
  const left = leftOrder.map((i) => `f(x) = ${polyText(items[i].p)}`);
  const cardIdx = order; // Karte j zeigt items[order[j]]
  const answer = leftOrder.map((i) => cardIdx.indexOf(i));
  const ms: { left: number; right: number; message: string; why?: string; tag?: string; row?: number; short?: string }[] = [];
  leftOrder.forEach((i, li) => cardIdx.forEach((it, rj) => {
    if (it === i) return;
    const a = items[i].fam, b = items[it].fam;
    let message: string;
    if (famEven(a) !== famEven(b)) message = famEven(a) ? "Bei geradem Grad haben beide Ränder dasselbe Vorzeichen – dieser Graph hat verschiedene." : "Bei ungeradem Grad sind die Ränder verschieden – dieser Graph hat gleiche.";
    else if (famPos(a) !== famPos(b)) message = famPos(a) ? "Der Leitkoeffizient ist positiv: Der rechte Rand geht nach oben." : "Der Leitkoeffizient ist negativ: Der rechte Rand geht nach unten.";
    else message = "Beide Graphen haben denselben Rand. Prüfe die Nullstellen bzw. den Wert bei x = 0.";
    ms.push({ left: li, right: rj, message, why: `Der Term hat ${famEven(a) ? "geraden" : "ungeraden"} Grad und einen ${famPos(a) ? "positiven" : "negativen"} Leitkoeffizienten.`, tag: "Rand", row: li, short: famEven(a) !== famEven(b) ? "Geraden und ungeraden Grad an den Rändern unterscheiden." : famPos(a) !== famPos(b) ? "Der rechte Rand verrät das Vorzeichen des Leitkoeffizienten." : "Gleicher Rand: Nullstellen und y-Achsenabschnitt prüfen." });
  }));
  const cardsC = cardIdx.map((i) => graphCard(polyFn(items[i].p), GWIN));
  const steps: Step[] = [step("Ordne jedem Term seinen Graphen zu.", [{ t: "match", left, right: LETTERS.slice(0, items.length), answer, rightCards: cardsC, mistakes: ms }],
    level === 3 ? `Wohin gehen die Ränder von ${left[0]}: links und rechts nach oben oder unten? Zwei der Graphen haben denselben Rand, dort hilft ein Blick auf die Nullstellen.` : `Beginne mit ${left[0]}: Welche Hochzahl hat der höchste Summand, welches Vorzeichen steht davor?`,
    left.map((t, i) => `${t}: ${LETTERS[answer[i]]}`).join("; ") + ".",
    leftOrder.map((i) => wl(`f(x) = ${polyText(items[i].p)}`, `${famWords(items[i].fam)}: ${famEven(items[i].fam) ? "beide Ränder " + (famPos(items[i].fam) ? "oben" : "unten") : famPos(items[i].fam) ? "links unten, rechts oben" : "links oben, rechts unten"}.`)))];
  if (level === 3) {
    const pp0 = trim(items[leftOrder[0]].p), top0 = pp0.length - 1;
    steps[0] = { ...steps[0], hintRetry: `Der höchste Summand von ${left[0]} ist ${monoText(pp0[top0], top0)}. Ist die Hochzahl ${top0} gerade oder ungerade, und welches Vorzeichen steht davor?` };
  }
  if (level === 1) {
    const first = leftOrder[0];
    const fam = items[first].fam;
    const opts = shuffle(rng, ["gerader Grad, positiver Leitkoeffizient", "gerader Grad, negativer Leitkoeffizient", "ungerader Grad, positiver Leitkoeffizient", "ungerader Grad, negativer Leitkoeffizient"]);
    const right = opts.indexOf(famWords(fam));
    steps.push(step("Begründe die Zuordnung des ersten Terms.", [text(`Der Term $${polyTex0(items[first].p)}$ hat `, sel(opts, right, opts.map((_, i) => ({ option: i, message: "Schau auf die höchste Potenz: Hochzahl und Vorzeichen davor.", tag: "Begründung" })).filter((_, i) => i !== right)), ".")],
      `In $${polyTex0(items[first].p)}$: Welche Hochzahl hat der höchste Summand, welches Vorzeichen steht davor?`, `${famWords(fam)}.`, (() => {
        const pp = trim(items[first].p), top = pp.length - 1;
        return [
          wl("Höchste Potenz", `In $${polyTex0(items[first].p)}$ ist ${monoText(pp[top], top)} der Summand mit der höchsten Potenz.`, undefined, [`höchste Potenz: ${monoText(pp[top], top)}`]),
          wl("Grad", `Die Hochzahl ${top} ist ${top % 2 === 0 ? "gerade" : "ungerade"}: ${top % 2 === 0 ? "beide Ränder zeigen in dieselbe Richtung" : "die Ränder zeigen in verschiedene Richtungen"}.`, undefined, [`Grad ${top}: ${top % 2 === 0 ? "gerade" : "ungerade"}`]),
          wl("Leitkoeffizient", `Die Zahl vor der höchsten Potenz ist ${fmt(pp[top])}, also ${pp[top] > 0 ? "positiv" : "negativ"}.`, undefined, [`Leitkoeffizient ${fmt(pp[top])}`]),
          wl("Ergebnis", `Der Term hat ${famEven(fam) ? "geraden" : "ungeraden"} Grad und einen ${famPos(fam) ? "positiven" : "negativen"} Leitkoeffizienten.`),
        ];
      })()));
  }
  return { intro: level === 3 ? [text("Hinweis: Zwei Graphen haben denselben Rand.")] : undefined, steps };
}
const polyTex0 = (p: Poly) => pT(p);

// globverh-rueckschluss ----------------------------------------------------------

const EDGE_WORDS = (p: number, q: number, name: string): string[] => [
  `Für x → +∞ gilt ${name}(x) → ${INF[infIdx(p)]}, für x → −∞ gilt ${name}(x) → ${INF[infIdx(q)]}.`,
  `Der Graph von ${name} verläuft von links ${q > 0 ? "oben" : "unten"} nach rechts ${p > 0 ? "oben" : "unten"}.`,
  `Sehr weit rechts ist ${name}(x) ${p > 0 ? "positiv" : "negativ"}, sehr weit links ${q > 0 ? "positiv" : "negativ"}.`,
];

function rueckschluss(level: Level, rng: Rng): Draft {
  const name = pick(rng, ["f", "g", "h", "k", "p"]);
  if (level === 1) {
    const d = retry(() => {
      const n = pick(rng, [2, 3, 3, 4, 5]);
      const a = pick(rng, [1, -1, 2, -2, 0.5, -0.5]);
      const c = new Array(n + 1).fill(0);
      c[n] = a;
      for (const i of sample(rng, Array.from({ length: n }, (_, k) => k), randInt(rng, 1, 2))) c[i] = pick(rng, [-3, -2, -1, 1, 2]);
      const p = trim(c);
      const [rp, rq] = rim(n, a);
      return Math.sign(at(p, 4)) === rp && Math.sign(at(p, -4)) === rq && Math.abs(at(p, 4)) > 8 && Math.abs(at(p, -4)) > 8 && Math.abs(at(p, 0)) <= 5 ? { n, a, p } : null;
    });
    const { n, a, p } = d;
    const gOpts = ["gerade", "ungerade"], aOpts = ["positiv", "negativ"];
    const [rp0, rq0] = rim(n, a);
    return { steps: [{
      ...step("Was verrät der Graph über den Term?", [
        { t: "coord", xMin: -4, xMax: 4, yMin: -8, yMax: 8, yLabelEvery: 2, graphs: [{ fn: polyFn(p), label: name }] } as Content,
        text("Der Grad ist ", sel(gOpts, n % 2 === 0 ? 0 : 1, [{ option: n % 2 === 0 ? 1 : 0, message: n % 2 === 0 ? "Beide Ränder zeigen in dieselbe Richtung: Das passt zu geradem Grad." : "Die Ränder zeigen in verschiedene Richtungen: Das passt zu ungeradem Grad.", tag: "Grad" }]), ", der Leitkoeffizient ist ", sel(aOpts, a > 0 ? 0 : 1, [{ option: a > 0 ? 1 : 0, message: "Schau auf den rechten Rand: nach oben bedeutet positiv, nach unten negativ.", tag: "Vorzeichen" }]), "."),
      ], `Vergleiche bei ${name} die Ränder bei x = −4 und x = 4. Wohin zeigt der rechte Rand?`, `${n % 2 === 0 ? "Beide Ränder gleich" : "Ränder verschieden"}: ${gOpts[n % 2 === 0 ? 0 : 1]}; rechts ${a > 0 ? "oben" : "unten"}: ${aOpts[a > 0 ? 0 : 1]}.`, (() => {
        const [rp, rq] = rim(n, a);
        return [
          wl("Ränder ablesen", `Schau auf beide Enden des Graphen: Der rechte Rand zeigt nach ${rp > 0 ? "oben" : "unten"}, der linke Rand nach ${rq > 0 ? "oben" : "unten"}.`, undefined, [`rechts: ${rp > 0 ? "oben" : "unten"}`, `links: ${rq > 0 ? "oben" : "unten"}`]),
          wl("Grad bestimmen", rp === rq ? "Beide Ränder zeigen in dieselbe Richtung. Das passiert bei geradem Grad (wie bei x²)." : "Die Ränder zeigen in verschiedene Richtungen. Das passiert bei ungeradem Grad (wie bei x³).", undefined, [`Grad: ${gOpts[n % 2 === 0 ? 0 : 1]}`]),
          wl("Leitkoeffizient bestimmen", `Der rechte Rand zeigt nach ${rp > 0 ? "oben" : "unten"}. Für große positive x entscheidet das Vorzeichen des Leitkoeffizienten: ${rp > 0 ? "oben heißt positiv" : "unten heißt negativ"}.`, undefined, [`Leitkoeffizient: ${aOpts[a > 0 ? 0 : 1]}`]),
        ];
      })()),
      hintRetry: `Der rechte Rand zeigt nach ${rp0 > 0 ? "oben" : "unten"}, der linke nach ${rq0 > 0 ? "oben" : "unten"}. Was heißt das für den Grad?`,
    }] };
  }
  if (level === 2) {
    const [ev, pos] = [coin(rng), coin(rng)];
    const n = ev ? pick(rng, [2, 4, 6]) : pick(rng, [3, 5]);
    const a = pos ? 1 : -1;
    const [p, q] = rim(n, a);
    const variant = randInt(rng, 0, 2);
    const statement = EDGE_WORDS(p, q, name)[variant];
    const combos: [boolean, boolean][] = [[true, true], [true, false], [false, true], [false, false]];
    const mkTerm = (e: boolean, ps: boolean): Poly => {
      const nn = e ? pick(rng, [2, 4, 6]) : pick(rng, [3, 5]);
      const c = new Array(nn + 1).fill(0);
      c[nn] = (ps ? 1 : -1) * pick(rng, [1, 2, 3, 0.5]);
      c[pick(rng, Array.from({ length: nn }, (_, i) => i))] = pick(rng, [-4, -3, -2, 2, 3, 5]);
      return trim(c);
    };
    const terms = combos.map(([e, ps]) => ({ e, ps, p: mkTerm(e, ps) }));
    const order = shuffle(rng, terms);
    const optsT = order.map((t) => `${name}(x) = ${polyText(t.p)}`);
    const rightT = order.findIndex((t) => t.e === ev && t.ps === pos);
    const gOpts = ["gerade", "ungerade"], aOpts = ["positiv", "negativ"];
    return { intro: [text(statement)], steps: [
      {
        ...step("Was folgt für den Term?", [text("Der Grad ist ", sel(gOpts, ev ? 0 : 1, [{ option: ev ? 1 : 0, message: ev ? "Beide Ränder gleich: gerader Grad." : "Verschiedene Ränder: ungerader Grad.", tag: "Grad" }]), ", der Leitkoeffizient ist ", sel(aOpts, pos ? 0 : 1, [{ option: pos ? 1 : 0, message: "Der rechte Rand entscheidet über das Vorzeichen.", tag: "Vorzeichen" }]), ".")],
          `Lies die Aussage zu ${name}: Welcher Teil beschreibt den rechten Rand, welcher den linken?`, `${ev ? "gerade" : "ungerade"}, ${pos ? "positiv" : "negativ"}.`, [
            wl("Aussage lesen", `Die Aussage beschreibt beide Ränder: x → +∞ gibt den rechten Rand an, x → −∞ den linken.`, undefined, [`rechts: ${p > 0 ? "+∞" : "−∞"}`, `links: ${q > 0 ? "+∞" : "−∞"}`]),
            wl("Grad", p === q ? "Beide Ränder haben dasselbe Vorzeichen, dazu passt ein gerader Grad." : "Die Ränder haben verschiedene Vorzeichen, dazu passt ein ungerader Grad.", undefined, [`Grad: ${ev ? "gerade" : "ungerade"}`]),
            wl("Leitkoeffizient", `Für x → +∞ gilt ${name}(x) → ${p > 0 ? "+∞" : "−∞"}. Das Vorzeichen des Leitkoeffizienten entscheidet über den rechten Rand: ${pos ? "positiv" : "negativ"}.`, undefined, [`Leitkoeffizient: ${pos ? "positiv" : "negativ"}`]),
          ]),
        hintRetry: `Lies beide Ränder: ${ev ? "gleiche Richtung heißt gerader Grad" : "verschiedene Richtungen heißen ungerader Grad"}. Der rechte Rand entscheidet über das Vorzeichen des Leitkoeffizienten.`,
      },
      step("Welcher Term passt?", [{ t: "choice", options: optsT, answer: [rightT], mistakes: order.map((t, i) => ({ option: i, message: t.e !== ev ? (ev ? "Dieser Term hat ungeraden Grad: Die Ränder wären verschieden." : "Dieser Term hat geraden Grad: Die Ränder wären gleich.") : "Dieser Term hat das falsche Vorzeichen des Leitkoeffizienten.", tag: "Term passt nicht" })).filter((_, i) => i !== rightT) }],
        `Prüfe bei jedem Term den höchsten Summanden: Hochzahl und Vorzeichen davor.`, `Passend ist ${optsT[rightT]}.`, [
          wl("Anforderung", `Gesucht ist ein Term mit ${ev ? "geradem" : "ungeradem"} Grad und ${pos ? "positivem" : "negativem"} Leitkoeffizienten.`),
          wl("Terme prüfen", "Sieh dir bei jedem Term den Summanden mit der höchsten Potenz an: Hochzahl und Vorzeichen davor.", undefined, order.map((t, i) => { const tp = trim(t.p), top = tp.length - 1; return `${optsT[i]}: Grad ${top} (${top % 2 === 0 ? "gerade" : "ungerade"}), Leitkoeffizient ${fmt(tp[top])} (${tp[top] > 0 ? "positiv" : "negativ"}) – ${t.e === ev && t.ps === pos ? "passt" : "passt nicht"}`; })),
          wl("Ergebnis", `Passend ist ${optsT[rightT]}.`),
        ]),
    ] };
  }
  // Stufe 3
  const d = retry(() => {
    const k = pick(rng, [2, 3, 4]);
    const c = pick(rng, [3, 4, 5, 8, -3, -4, -5, -8]);
    const cEdge: [number, number] = rim(k, c);
    const edges: [number, number][] = [[1, 1], [-1, -1], [1, -1], [-1, 1]];
    const edge = pick(rng, edges.filter((e) => e[0] !== cEdge[0] || e[1] !== cEdge[1]));
    const ev = edge[0] === edge[1];
    const a = edge[0] * randInt(rng, 1, Math.min(6, Math.abs(c) - 1));
    const valid = Array.from({ length: 8 }, (_, i) => i + 2).filter((n) => n > k && (n % 2 === 0) === ev);
    const y = a + c;
    return valid.length >= 2 && y !== 0 && rim(valid[0], a)[0] === edge[0] && rim(valid[0], a)[1] === edge[1] ? { k, c, edge, a, valid, y, ev } : null;
  });
  const { k, c, edge, a, valid, y, ev } = d;
  const cTex = `${c < 0 ? "-" : "+"}${Math.abs(c)}x^{${k}}`;
  const statement = `\\begin{aligned} x\\to+\\infty &:\\ ${name}(x)\\to ${edge[0] > 0 ? "+" : "-"}\\infty\\\\ x\\to-\\infty &:\\ ${name}(x)\\to ${edge[1] > 0 ? "+" : "-"}\\infty\\\\ ${name}(1) &= ${texN(y)} \\end{aligned}`;
  const nMs: Mistake[] = [];
  for (let n = 2; n <= 9; n++) {
    if (valid.includes(n)) continue;
    if (n < k) nMs.push(mk(n, `Dann bestimmt ${fmt(c)}x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[k]} den Rand, nicht a · x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[n]}.`, `Bei n = ${n} ist der Summand ${fmt(c)}x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[k]} der mit der höheren Potenz.`, "rs.n-klein", { row: 1, short: `n muss größer als ${k} sein.` }));
    else if (n === k) nMs.push(mk(n, `Bei n = ${n} werden beide Summanden zu einem: (a ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))})x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[k]}. Das passt nicht zum verlangten Rand.`, undefined, "rs.n-gleich", { row: 1, short: "n muss größer als die Hochzahl des anderen Summanden sein." }));
    else nMs.push(mk(n, n % 2 === 0 ? "Bei geradem n haben beide Ränder dasselbe Vorzeichen – hier sind sie verschieden." : "Bei ungeradem n haben die Ränder verschiedene Vorzeichen – hier sind sie gleich.", undefined, "rs.parität", { row: 1, short: ev ? "n muss gerade sein." : "n muss ungerade sein." }));
  }
  const accept = valid.map((v) => `x = ${v}`).join(" or ");
  return { intro: [m`${name}(x) = a\cdot x^{n} ${cTex.replace(/^\+/, "+")} \qquad (a \text{ und } n \text{ gesucht, } n \text{ ist eine natürliche Zahl, } 2\le n\le 9)`, { t: "math", tex: statement } as Content], steps: [
    { ...step("Bestimme a mithilfe des Punkts.", [m`a = ${nf(a,[mk(y, `Zu ${name}(1) gehört auch der Summand ${fmt(c)}x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[k]}, hier ${fmt(c)}. Ziehe ihn ab.`, undefined, "rs.c-vergessen", { row: 0, short: `Der Summand ${fmt(c)}x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[k]} gehört auch zu ${name}(1).` }), mk(y + c, `Beim Umstellen ist das Vorzeichen von ${fmt(c)} falsch.`, undefined, "rs.vorzeichen", { row: 1, short: "Vorzeichen beim Umstellen prüfen." })].filter((x) => x.value !== a))}`],
      `Bei ${name}(1) = ${fmt(y)}: Welchen Wert hat der Summand ${fmt(c)}x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[k]} für x = 1?`, `${name}(1) = a ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(y)}, also a = ${fmt(a)}.`,
      [wl("x = 1 einsetzen", "1 hoch n ist immer 1.", undefined, [`a ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))} = ${fmt(y)}`]), wl("a bestimmen", "Nach a umstellen.", undefined, [`a = ${fmt(y)} − (${fmt(c)}) = ${fmt(a)}`])]),
      hintRetry: `Der Summand ${fmt(c)}x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[k]} wird bei x = 1 zu ${fmt(c)}. Ziehe diesen Wert von ${fmt(y)} ab.`,
    },
    step("Gib ein passendes n an.", [m`n = ${nf(valid[0], nMs, { accept, decimal: false, signed: false, width: 2 })}`],
      `Für den Rand zählt a · xⁿ, nicht ${fmt(c)}x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[k]}. Wie groß muss n gegenüber ${k} sein, und gerade oder ungerade?`, `n muss größer als ${k} und ${ev ? "gerade" : "ungerade"} sein, z. B. n = ${valid[0]}.`,
      [wl("Rand beachten", `Damit a · xⁿ den Rand bestimmt, muss n größer als ${k} sein.`), wl("Gerade/ungerade", ev ? "Beide Ränder gleich: n gerade." : "Ränder verschieden: n ungerade.", undefined, [`z. B. n = ${valid[0]}`])]),
  ] };
}
const texN = (v: number) => String(v).replace(".", "{,}").replace("-", "-");

// ===========================================================================
// 3.3 Symmetrie von Graphen

const SYM_OPTS = ["achsensymmetrisch zur $y$-Achse", "punktsymmetrisch zum Ursprung", "weder noch"];
type Sym = "achse" | "ursprung" | "keine";
const symIdx = (s: Sym) => (s === "achse" ? 0 : s === "ursprung" ? 1 : 2);
/** p(−x) */
const negX = (p: Poly): Poly => trim(p.map((c, i) => (i % 2 === 1 ? -c : c)));
const symOf = (p: Poly): Sym => {
  const t = trim(p);
  if (t.every((c, i) => i % 2 === 0 || c === 0)) return "achse";
  if (t.every((c, i) => i % 2 === 1 || c === 0)) return "ursprung";
  return "keine";
};
/** Rückmeldung, wenn die Symmetrie falsch gewählt wurde (true = wahre Symmetrie, pick = gewählte Option) */
function symMsg(truth: Sym, pick: number, hasConst = false): string {
  if (truth === "achse") return pick === 1 ? "Punktsymmetrie verlangt nur ungerade Hochzahlen. Hier sind alle gerade (auch die 0 bei einer Zahl)." : "Es gibt gerade Hochzahlen: Prüfe, ob alle Hochzahlen gerade sind.";
  if (truth === "ursprung") return pick === 0 ? "Achsensymmetrie verlangt nur gerade Hochzahlen. Hier sind alle ungerade." : "Es gibt nur ungerade Hochzahlen: Was bedeutet das?";
  return pick === 0 ? "Achsensymmetrie braucht lauter gerade Hochzahlen – hier ist mindestens eine ungerade." : hasConst ? "Die Zahl ohne x ist x⁰ und 0 ist gerade: Sie passt nicht zur Punktsymmetrie." : "Punktsymmetrie braucht lauter ungerade Hochzahlen – hier ist mindestens eine gerade.";
}

/** zufälliges Polynom mit gewünschter Symmetrie (Grad deg, mindestens zwei Summanden) */
function symPoly(rng: Rng, sym: Sym, deg: number, opts: { lead?: number[]; lo?: number; hi?: number } = {}): Poly {
  const leads = opts.lead ?? [1, -1, 0.5, -0.5, 2, -2];
  const lo = opts.lo ?? -3, hi = opts.hi ?? 3;
  return retry(() => {
    const c = new Array(deg + 1).fill(0);
    c[deg] = pick(rng, leads);
    for (let i = 0; i < deg; i++) {
      const fits = sym === "achse" ? i % 2 === 0 : sym === "ursprung" ? i % 2 === 1 : true;
      if (fits && rng() < 0.75) c[i] = randInt(rng, lo, hi);
    }
    const p = trim(c);
    if (symOf(p) !== sym) return null;
    return p.filter((v) => v !== 0).length >= (sym === "ursprung" && deg === 1 ? 1 : 2) ? p : null;
  });
}

// symm-graph-erkennen ------------------------------------------------------------

function symmGraph(level: Level, rng: Rng): Draft {
  const d = retry(() => {
    let truth: Sym;
    let shiftC = 0;
    let baseSym: Sym | null = null;
    let p: Poly;
    if (level === 1) {
      truth = pick(rng, ["achse", "ursprung", "keine"] as Sym[]);
      if (truth === "achse") p = coin(rng, 0.7) ? symPoly(rng, "achse", 2, { lo: -3, hi: 3 }) : symPoly(rng, "achse", 4, { lead: [0.25, -0.25, 0.5, -0.5], lo: -2, hi: 2 });
      else if (truth === "ursprung") p = coin(rng, 0.6) ? [0, pick(rng, [0.5, 1, -0.5, -1, 1.5, -1.5, 2, -2])] : symPoly(rng, "ursprung", 3, { lead: [0.25, -0.25, 0.5, -0.5], lo: -2, hi: 2 });
      else p = coin(rng, 0.6) ? shiftX([0, 0, pick(rng, [1, -1, 0.5, -0.5])], pick(rng, [-3, -2, -1, 1, 2, 3])).map((v, i) => (i === 0 ? v + randInt(rng, -2, 2) : v)) : retry(() => { const q = symPoly(rng, "keine", 2, { lead: [1, -1, 0.5, -0.5] }); return q.length === 3 ? q : null; });
    } else if (level === 2) {
      truth = pick(rng, ["achse", "ursprung"] as Sym[]);
      p = truth === "achse" ? symPoly(rng, "achse", 4, { lead: [1, -1, 0.5, -0.5], lo: -3, hi: 3 }) : symPoly(rng, "ursprung", 3, { lead: [1, -1, 0.5, -0.5], lo: -4, hi: 4 });
    } else {
      truth = pick(rng, ["keine", "keine", "keine", "achse", "ursprung"] as Sym[]);
      if (truth === "keine") {
        shiftC = pick(rng, [-2, -1, 1, 2]);
        const base = coin(rng) ? symPoly(rng, "achse", 4, { lead: [1, -1, 0.5], lo: -3, hi: 0 }) : symPoly(rng, "ursprung", 3, { lead: [1, -1, 0.5, -0.5], lo: -3, hi: 3 });
        baseSym = symOf(base);
        p = shiftX(base, shiftC);
      } else {
        p = truth === "achse" ? symPoly(rng, "achse", 4, { lead: [1, -1, 0.5, -0.5], lo: -4, hi: 3 }) : symPoly(rng, "ursprung", 5, { lead: [0.25, -0.25, 0.5, 0.125], lo: -3, hi: 3 });
      }
    }
    let win = fitWin([(x) => at(p, x)], -4, 4, { maxSpan: 24 });
    if (level === 1 && (win.yMax - win.yMin) / (win.yStep ?? 1) > 24) return null;
    if (level > 1 && (win.yStep || win.yMax - win.yMin > 24)) win = { xMin: -4, xMax: 4, yMin: -12, yMax: 12, yLabelEvery: 2 };
    const aOk = [1, 2, 3].filter((a) => Number.isInteger(at(p, a)) && at(p, a) !== 0 && Math.abs(at(p, a)) <= 10);
    if (level === 2 && !aOk.length) return null;
    return { truth, p, win, shiftC, baseSym, aOk };
  });
  const { truth, p, win, shiftC, baseSym, aOk } = d;
  const figure = graphs(win, [{ fn: polyFn(p), label: "f" }]);
  const msgFor = (i: number): string => {
    if (level === 3 && truth === "keine" && baseSym === "achse" && i === 0) return `Die Symmetrieachse ist x = ${fmt(shiftC)}, nicht die y-Achse.`;
    if (level === 3 && truth === "keine" && baseSym === "ursprung" && i === 1) return `Der Symmetriepunkt ist (${fmt(shiftC)} | 0), nicht der Ursprung.`;
    if (truth === "keine") return i === 0 ? "Gehört zu jedem Punkt (x | y) auch (−x | y)? Prüfe einen Punkt." : "Gehört zu jedem Punkt (x | y) auch (−x | −y)? Prüfe einen Punkt.";
    if (truth === "achse") return i === 1 ? "Bei Punktsymmetrie müsste der Graph bei einer Drehung um den Ursprung in sich übergehen. Probiere es mit einem Punkt." : "Die Hälften links und rechts der y-Achse sind hier Spiegelbilder. Prüfe einen Punkt.";
    return i === 0 ? "Bei Achsensymmetrie müsste der Graph beim Spiegeln an der y-Achse in sich übergehen. Probiere es mit einem Punkt." : "Bei einer Drehung um den Ursprung geht dieser Graph in sich über. Prüfe einen Punkt.";
  };
  const ms = SYM_OPTS.map((_, i) => (i === symIdx(truth) ? null : { option: i, message: msgFor(i), why: "Es zählen nur die y-Achse und der Ursprung.", tag: "Symmetrie", row: 0, short: "Symmetrie an einem Punkt und seinem Gegenstück prüfen." })).filter((x): x is NonNullable<typeof x> => !!x);
  const worked: WorkedLine[] = [wl("Prüfen", truth === "achse" ? "Die beiden Hälften links und rechts der y-Achse sind Spiegelbilder." : truth === "ursprung" ? "Der Graph geht bei Drehung um 180° um den Ursprung in sich über." : "Weder Spiegeln an der y-Achse noch Drehen um den Ursprung bildet den Graphen auf sich selbst ab.")];
  const choiceC: Content = { t: "choice", options: SYM_OPTS, answer: [symIdx(truth)], mistakes: ms };
  const wig = Math.abs(Math.round(win.yMin)) + Math.abs(Math.round(win.yMax)) + Math.abs(Math.round(at(p, 2)));
  const probe = aOk.length ? aOk[wig % aOk.length] : (wig % 3) + 1;
  const hint = level === 3
    ? `Vergleiche den Punkt bei x = ${fmt(probe)} mit seinem Gegenstück links. Passt das zur y-Achse, zum Ursprung oder zu keinem von beiden?`
    : `Gehört zum Punkt bei x = ${fmt(probe)} ein passender Punkt bei x = ${fmt(-probe)}?`;
  if (level === 1) return { steps: [step("Welche Symmetrie hat der Graph?", [figure, choiceC], hint, `${SYM_OPTS[symIdx(truth)]}.`, worked)] };
  if (level === 3) return { intro: [text("Hinweis: Es zählen nur die y-Achse und der Ursprung.")], steps: [step("Welche Symmetrie hat der Graph?", [figure, choiceC], hint, `${SYM_OPTS[symIdx(truth)]}.`, worked)] };
  // Stufe 2: Gegenpunkt
  const a = pick(rng, aOk);
  const fa = at(p, a);
  const answer = truth === "achse" ? fa : -fa;
  const fig2 = graphs(win, [{ fn: polyFn(p), label: "f" }], { points: [{ at: [a, fa], label: "P" }] });
  return { steps: [
    step("Welche Symmetrie hat der Graph?", [fig2, choiceC], hint, `${SYM_OPTS[symIdx(truth)]}.`, worked),
    step("Gib den Gegenpunkt an.", [m`P(${a} \mid ${fa}) \ \Rightarrow\ Q(${-a} \mid ${nf(answer, [mk(-answer, truth === "achse" ? "Bei Achsensymmetrie bleibt der y-Wert gleich." : "Bei Punktsymmetrie wechselt auch der y-Wert das Vorzeichen.", undefined, "sg.vorzeichen")])})`],
      `P liegt bei x = ${fmt(a)}. Welches Vorzeichen wechselt bei dieser Symmetrie, x, y oder beide?`, `Q(${fmt(-a)} | ${fmt(answer)}).`,
      [wl("Gegenpunkt", truth === "achse" ? "Spiegeln an der y-Achse: x wechselt das Vorzeichen, y bleibt." : "Drehen um den Ursprung: x und y wechseln das Vorzeichen.", undefined, [`Q(${fmt(-a)} | ${fmt(answer)})`])]),
  ] };
}

// symm-exponenten ----------------------------------------------------------------

const COEFS = ["2", "3", "5", "7", "−2", "−3", "−5", "0,5", "1,5", "−4", "½", "−½", "2,5", "−1,5"];
interface SymTerm { text: string; p: Poly; constant: boolean }
/** Term aus Exponenten (absteigend) mit ausgewählten Koeffizienten */
function termFromExps(rng: Rng, exps: number[], opts: { fancy?: boolean } = {}): SymTerm {
  const es = [...exps].sort((a, b) => b - a);
  const coefs = es.map(() => pick(rng, opts.fancy ? COEFS : ["1", "2", "3", "−1", "−2", "−3", "4", "5", "−4", "0,5"]));
  const pieces = es.map((e, i) => {
    const c = coefs[i];
    const neg = c.startsWith("−");
    const abs = c.replace("−", "");
    const body = e === 0 ? abs : (abs === "1" ? "" : abs) + xp(e);
    return { neg, s: body };
  });
  const text = pieces.map((q, k) => (k === 0 ? (q.neg ? "−" : "") : q.neg ? " − " : " + ") + q.s).join("");
  const p: Poly = new Array(Math.max(...es) + 1).fill(0);
  es.forEach((e, i) => { const c = coefs[i]; p[e] = (c.startsWith("−") ? -1 : 1) * (c.replace("−", "") === "√2" ? 1.4142 : c.replace("−", "") === "√3" ? 1.7320 : c.replace("−", "") === "½" ? 0.5 : Number(c.replace("−", "").replace(",", ".")) ); });
  return { text, p: trim(p), constant: es.includes(0) };
}

interface ProdTpl { text: string; p: Poly }
function productTerm(rng: Rng, want: Sym): ProdTpl {
  const c = pick(rng, [1, 2, 3, 4, 5]);
  const k = pick(rng, [1, 2, 3]);
  const opts: Record<Sym, (() => ProdTpl)[]> = {
    ursprung: [
      () => ({ text: `x(x² + ${c})`, p: mul([0, 1], [c, 0, 1]) }),
      () => ({ text: `(x + ${k})(x − ${k})x`, p: mul(mul([k, 1], [-k, 1]), [0, 1]) }),
      () => ({ text: `${pick(rng, ["−", "2", "3"])}x`.replace(/^([−23])x$/, (_m, q: string) => `${q}x`), p: [0, 1] }),
      () => ({ text: `x³(x² − ${c})`, p: mul([0, 0, 0, 1], [-c, 0, 1]) }),
    ],
    achse: [
      () => ({ text: `(x + ${k})(x − ${k})`, p: mul([k, 1], [-k, 1]) }),
      () => ({ text: `x²(x² − ${c})`, p: mul([0, 0, 1], [-c, 0, 1]) }),
      () => ({ text: `(x²)² − x²`, p: [0, 0, -1, 0, 1] }),
      () => ({ text: `(x² + ${c})(x² − ${c + 1})`, p: mul([c, 0, 1], [-(c + 1), 0, 1]) }),
    ],
    keine: [
      () => ({ text: `x²(x + ${c})`, p: mul([0, 0, 1], [c, 1]) }),
      () => ({ text: `(x + ${k})²`, p: mul([k, 1], [k, 1]) }),
      () => ({ text: `x(x − ${c})`, p: mul([0, 1], [-c, 1]) }),
      () => ({ text: `(x − ${k})(x + ${k + 1})`, p: mul([-k, 1], [k + 1, 1]) }),
    ],
  };
  return pick(rng, opts[want])();
}

function symmExponenten(level: Level, rng: Rng): Draft {
  const wants = retry(() => { const w = [0, 1, 2].map(() => pick(rng, ["achse", "ursprung", "keine"] as Sym[])); return new Set(w).size >= 2 ? w : null; });
  if (level === 3) {
    // Randfälle als feste Terme, daneben Produktformen
    const special = (want: Sym): SymTerm => {
      const r = rng();
      if (want === "achse" && r < 0.3) { const c = pick(rng, [7, 3, 5, -2]); return { text: fmt(c), p: [c], constant: true }; }
      if (want === "ursprung" && r < 0.3) { const c = pick(rng, [-1, 2, -3, 1]); return { text: `${c === 1 ? "" : c === -1 ? "−" : fmt(c)}x`, p: [0, c], constant: false }; }
      const t = productTerm(rng, want);
      return { text: t.text, p: t.p, constant: false };
    };
    const items = wants.map(special);
    return symTable(level, items);
  }
  const make = (want: Sym): SymTerm => {
    const fancy = level === 2;
    const evens = [0, 2, 4, 6], odds = [1, 3, 5];
    const sz = (pool: number[], n: number) => sample(rng, pool, n);
    if (want === "achse") return termFromExps(rng, [...sz(evens.filter((e) => level === 1 || e >= 0), randInt(rng, 2, 3))], { fancy });
    if (want === "ursprung") {
      const t = termFromExps(rng, sz(odds, level === 1 ? randInt(rng, 1, 3) : randInt(rng, 2, 3)), { fancy });
      return t;
    }
    // keine: gemischt
    if (level === 2 && coin(rng, 0.6)) return termFromExps(rng, [...sz(odds, randInt(rng, 1, 2)), 0], { fancy });
    return termFromExps(rng, [...sz(odds, 1), ...sz(evens.filter((e) => e > 0), 1), ...(coin(rng, 0.3) ? [0] : [])], { fancy });
  };
  const items = retry(() => { const t = wants.map(make); return new Set(t.map((x) => x.text)).size === 3 && t.every((x, i) => symOf(x.p) === wants[i]) ? t : null; });
  return symTable(level, items);
}

function symTable(level: Level, items: SymTerm[]): Draft {
  const exOpts = ["nur gerade", "nur ungerade", "gerade und ungerade"];
  const exIdx = (p: Poly) => { const t = trim(p); const ev = t.some((c, i) => c !== 0 && i % 2 === 0), od = t.some((c, i) => c !== 0 && i % 2 === 1); return ev && od ? 2 : od ? 1 : 0; };
  const symSel = (t: SymTerm) => {
    const truth = symOf(t.p);
    const ms = SYM_OPTS.map((_, i) => (i === symIdx(truth) ? null : { option: i, message: symMsg(truth, i, t.constant && truth === "keine"), tag: "Symmetrie" })).filter((x): x is NonNullable<typeof x> => !!x);
    return sel(SYM_OPTS, symIdx(truth), ms);
  };
  const termCell = (t: SymTerm): Inline[] => [level === 3 ? `f(x) = ${t.text}` : `f(x) = ${t.text}`];
  const table2 = (cells: (t: SymTerm) => Inline[]): Content => ({ t: "table", head: [["Term"], ["Symmetrie"]], rows: items.map((t) => [termCell(t), cells(t)]) });
  const solText = items.map((t) => `${t.text}: ${SYM_OPTS[symIdx(symOf(t.p))]}`).join("; ");
  const wk = items.map((t) => wl(`f(x) = ${t.text}`, symOf(t.p) === "achse" ? "Nur gerade Hochzahlen (die Zahl ohne x zählt als x⁰): achsensymmetrisch." : symOf(t.p) === "ursprung" ? "Nur ungerade Hochzahlen: punktsymmetrisch." : "Gerade und ungerade Hochzahlen gemischt: weder noch."));
  const top0 = trim(items[0].p).length - 1;
  if (level === 1) {
    const s1 = step("Welche Hochzahlen kommen vor?", [{ t: "table", head: [["Term"], ["Hochzahlen"]], rows: items.map((t) => [termCell(t), [sel(exOpts, exIdx(t.p), exOpts.map((_, i) => ({ option: i, message: i === 1 ? "Schau auf alle Summanden. Die Zahl ohne x ist x⁰ – 0 ist gerade." : "Prüfe jeden Summanden einzeln.", tag: "Hochzahlen" })).filter((_, i) => i !== exIdx(t.p)))]]) }],
      `In f(x) = ${items[0].text}: Notiere zu jedem Summanden die Hochzahl. Die höchste ist ${top0}, die Zahl ohne x zählt als 0.`, items.map((t) => `${t.text}: ${exOpts[exIdx(t.p)]}`).join("; ") + ".", wk);
    const s2 = step("Welche Symmetrie folgt daraus?", [table2((t) => [symSel(t)])], `Nutze die Hochzahlen aus Schritt 1 für f(x) = ${items[0].text}: gerade Hochzahlen bedeuten Achse, ungerade Ursprung.`, solText + ".", wk);
    return { steps: [s1, s2] };
  }
  return { steps: [step("Welche Symmetrie hat der Graph von f?", [table2((t) => [symSel(t)])],
    level === 3
      ? `Schreibe f(x) = ${items[0].text} als Summe von Potenzen von x bis zur Hochzahl 0. Welche Hochzahlen haben die Summanden?`
      : `In f(x) = ${items[0].text}: Zähle die Hochzahlen der Summanden, die Zahl ohne x zählt als 0.`, solText + ".", wk)] };
}

// symm-nachweis-rechnerisch ------------------------------------------------------

interface NachTask { fTex: string; fText: string; fmx: string; truth: Sym; fmxTex: string; simplify?: string; fmxText?: string; fExp?: string }

function nachweisTask(level: Level, rng: Rng): NachTask {
  const asTask = (p: Poly, shown?: string): NachTask => {
    const truth = symOf(p);
    return { fTex: shown ?? pT(p), fText: polyText(p), fExp: polyText(p), fmx: pI(negX(p)), truth, fmxTex: pT(negX(p)), fmxText: polyText(negX(p)) };
  };
  if (level === 1) {
    const kind = pick(rng, ["achse", "achse", "ursprung"]);
    const ok = (p: Poly) => p.filter((v) => v !== 0).length >= 2;
    if (kind === "achse") return asTask(retry(() => { const p = randPoly(rng, pick(rng, [2, 4, 4]), -4, 4, 0.2, { leadPositive: coin(rng, 0.7) }).map((c, i) => (i % 2 === 0 ? c : 0)); return ok(p) ? p : null; }));
    return asTask(retry(() => { const p = randPoly(rng, 3, -4, 4, 0.2, { constant: false }).map((c, i) => (i % 2 === 1 ? c : 0)); return ok(p) ? p : null; }));
  }
  if (level === 2) {
    const kind = pick(rng, ["ursprung", "keine", "keine", "achse"]);
    if (kind === "ursprung") return asTask(randPoly(rng, pick(rng, [3, 3, 5]), -4, 4, 0.2, { constant: false }).map((c, i) => (i % 2 === 1 ? c : 0)));
    if (kind === "achse") return asTask(randPoly(rng, 4, -4, 4, 0.2).map((c, i) => (i % 2 === 0 ? c : 0)));
    return asTask(retry(() => { const p = randPoly(rng, pick(rng, [3, 3, 4]), -4, 4, 0.1); return symOf(p) === "keine" && p.filter((v) => v).length >= 2 ? p : null; }));
  }
  // Stufe 3 nur ganzrational (Rückmeldung 04.12.2026: Brüche gehören nicht ins Kapitel „Ganzrationale Funktionen“):
  // Produktform, hohe Hochzahlen und Fallen (ungerade Hochzahlen mit Absolutglied)
  const a = randInt(rng, 1, 5);
  const r = randInt(rng, 0, 6);
  const sg = (v: number) => (v < 0 ? `+ ${-v}` : `− ${v}`);
  const sgT = (v: number) => (v < 0 ? `+${-v}` : `-${v}`);
  if (r === 0) { const p = mul([0, 1], [-a, 0, 1]); return { ...asTask(p), fTex: `x\\cdot (x^{2}${sgT(a)})`, fText: `x · (x² ${sg(a)})`, simplify: `(−x)² = x², der Faktor (−x) behält sein Minus: ${"−"}x · (x² ${sg(a)}). Ausmultipliziert: ${polyText(negX(p))}.` }; }
  if (r === 1) { const p = mul([0, 0, 1], [-a, 0, 1]); return { ...asTask(p), fTex: `x^{2}\\cdot (x^{2}${sgT(a)})`, fText: `x² · (x² ${sg(a)})`, simplify: `(−x)² = x² in beiden Faktoren: Der Term bleibt x² · (x² ${sg(a)}). Ausmultipliziert: ${polyText(p)}.` }; }
  if (r === 2) { const p = mul([0, 1], [-a, 1]); return { ...asTask(p), fTex: `x\\cdot (x${sgT(a)})`, fText: `x · (x ${sg(a)})`, simplify: `(−x) · ((−x) ${sg(a)}) = −x · (−x ${sg(a)}). Ausmultipliziert: ${polyText(negX(p))}.` }; }
  if (r === 3) { const p = mul([0, 0, 1], [a, 1]); return { ...asTask(p), fTex: `x^{2}\\cdot (x+${a})`, fText: `x² · (x + ${a})`, simplify: `(−x)² = x², aus (−x) + ${a} wird ${a} − x: x² · (${a} − x). Ausmultipliziert: ${polyText(negX(p))}.` }; }
  if (r === 4) return asTask(pick(rng, [[0, 1, 0, -3, 0, 1], [0, 2, 0, -1, 0, 1], [0, -1, 0, 4, 0, 1], [1, 0, -2, 0, 0, 0, 1]] as Poly[]));
  if (r === 5) { const p: Poly = [pick(rng, [-3, -2, -1, 1, 2, 3]), pick(rng, [-3, -2, 1, 2, 4]), 0, pick(rng, [1, 1, -1, 2])]; return { ...asTask(p), simplify: `Nur ungerade Hochzahlen wechseln das Vorzeichen, die Zahl ohne x bleibt: ${polyText(negX(p))}.` }; }
  const p = mul([-a, 0, 1], [-a, 0, 1]);
  return { ...asTask(p), fTex: `(x^{2}${sgT(a)})^{2}`, fText: `(x² ${sg(a)})²`, simplify: `(−x)² = x²: Die Klammer bleibt gleich, also auch ihr Quadrat. Ausmultipliziert: ${polyText(p)}.` };
}

function symmNachweis(level: Level, rng: Rng): Draft {
  const t = nachweisTask(level, rng);
  const name = pick(rng, ["f", "g", "h"]);
  const fmxGap = termGap(t.fmx, { powers: true, ...(level === 3 ? { fraction: true } : {}), vars: ["x"], mistakes: nachMistakes(t) });
  const cmpOpts = [`${name}(−x) = ${name}(x)`, `${name}(−x) = −${name}(x)`, "keins von beiden"];
  const cmpIdx = t.truth === "achse" ? 0 : t.truth === "ursprung" ? 1 : 2;
  const cmpMs = cmpOpts.map((_, i) => (i === cmpIdx ? null : { option: i, message: i === 2 ? `Vergleiche noch einmal: Stimmt dein Term mit ${name}(x) oder mit −${name}(x) überein?` : i === 0 ? `Vergleiche die Vorzeichen: Ist dein Term wirklich gleich ${name}(x)?` : `Vergleiche die Vorzeichen: Ist dein Term wirklich gleich −${name}(x)?`, tag: "Vergleich" })).filter((x): x is NonNullable<typeof x> => !!x);
  const finalMs = SYM_OPTS.map((_, i) => (i === cmpIdx ? null : { option: i, message: t.truth === "keine" ? `Hier gilt weder ${name}(−x) = ${name}(x) noch ${name}(−x) = −${name}(x).` : cmpIdx === 0 ? `${name}(−x) = ${name}(x) bedeutet Achsensymmetrie.` : `${name}(−x) = −${name}(x) bedeutet Punktsymmetrie.`, tag: "Folgerung" })).filter((x): x is NonNullable<typeof x> => !!x);
  const polyOnly = !t.fText.includes("/") && !t.fText.includes("·");
  const topExp = Math.max(0, ...(t.fText.match(/x[⁰¹²³⁴⁵⁶⁷⁸⁹]*/g) ?? []).map((s) => (s === "x" ? 1 : [..."⁰¹²³⁴⁵⁶⁷⁸⁹"].findIndex((ch) => s.includes(ch)))));
  const topSup = topExp === 1 ? "" : SUPS[topExp];
  return { intro: [text(`$${name}(x) = ${t.fTex}$`)], steps: [
    {
      ...step(`Bilde ${name}(−x).`, [m`${name}(-x) = ${fmxGap}`], `In ${name}(x) = ${t.fText}: Ersetze jedes x durch die Klammer (−x). Welche Vorzeichen ändern sich?`, `${name}(−x) = ${t.fmx.replace(/-/g, "−")}.`,
        [wl("Einsetzen", "Jedes x durch (−x) ersetzen.", `${name}(-x)=${t.fTex.replace(/x/g, "(-x)")}`), wl("Vereinfachen", t.simplify ?? "Gerade Potenzen von (−x) verlieren das Minus, ungerade behalten es.", `${name}(-x)=${t.fmxTex}`)]),
      ...(polyOnly && topExp > 0 ? { hintRetry: `Die Hochzahl ${topExp} ist ${topExp % 2 === 0 ? "gerade" : "ungerade"}: Aus (−x)${topSup} wird ${topExp % 2 === 0 ? "x" : "−x"}${topSup}. Ersetze die übrigen x genauso in Klammern.` } : {}),
    },
    step(`Vergleiche ${name}(−x) mit ${name}(x).`, [text(`Es gilt `, sel(cmpOpts, cmpIdx, cmpMs), ".")], `Vergleiche dein Ergebnis aus Schritt 1 mit ${name}(x) = ${t.fText}. Sind die Terme gleich oder ist jeder Summand umgekehrt?`, `${cmpOpts[cmpIdx]}.`, [
      wl("Beide Terme nebeneinander", `Schreibe ${name}(−x) aus dem ersten Schritt und ${name}(x) untereinander und vergleiche Summand für Summand.`, undefined, [`${name}(−x) = ${t.fmxText ?? t.fmx.replace(/-/g, "−")}`, `${name}(x) = ${t.fText}${t.fExp && t.fExp !== t.fText ? ` = ${t.fExp}` : ""}`]),
      wl("Prüfen", t.truth === "achse"
        ? `Die beiden Terme sind gleich: Jedes Vorzeichen stimmt überein. Also gilt ${name}(−x) = ${name}(x).`
        : t.truth === "ursprung"
          ? `Die Terme sind nicht gleich, aber jedes Vorzeichen ist umgedreht: ${name}(−x) ist das Negative von ${name}(x). Also gilt ${name}(−x) = −${name}(x).`
          : `Die Terme sind nicht gleich, und sie sind auch nicht überall umgekehrt: Bei einem Teil ändert sich das Vorzeichen, bei einem anderen nicht. Es gilt keine der beiden Gleichungen.`),
      wl("Ergebnis", `${cmpOpts[cmpIdx]}.`),
    ]),
    step("Was folgt daraus?", [text("Der Graph ist ", sel(SYM_OPTS, cmpIdx, finalMs), ".")], `Welche Gleichung aus Schritt 2 gilt: ${name}(−x) = ${name}(x) oder ${name}(−x) = −${name}(x)?`, `${SYM_OPTS[cmpIdx]}.`, [
      wl("Merkregel", `Gilt ${name}(−x) = ${name}(x), ist der Graph achsensymmetrisch zur y-Achse. Gilt ${name}(−x) = −${name}(x), ist er punktsymmetrisch zum Ursprung. Gilt keins von beiden, ist er weder noch.`),
      wl("Anwenden", t.truth === "achse" ? `Bei dir gilt ${name}(−x) = ${name}(x).` : t.truth === "ursprung" ? `Bei dir gilt ${name}(−x) = −${name}(x).` : "Bei dir gilt keine der beiden Gleichungen.", undefined, [`Der Graph ist ${SYM_OPTS[cmpIdx]}.`]),
    ]),
  ] };
}

function nachMistakes(t: NachTask) {
  const frac = t.fText.includes("/");
  const out: { term: string; message: string; why?: string; next?: string; tag?: string; row?: number; short?: string }[] = [
    { term: t.fText.replace(/\s/g, ""), message: "Ersetze jedes x durch (−x).", why: frac ? "Du hast x nicht durch (−x) ersetzt: Zähler und Nenner müssen neu berechnet werden." : "Du hast x nicht durch (−x) ersetzt: Nur ungerade Hochzahlen wechseln danach das Vorzeichen.", next: "Setze jedes x in Klammern: (−x), und vereinfache.", tag: "nicht ersetzt", row: 0, short: "Jedes x durch (−x) ersetzen." },
    { term: `−(${t.fText.replace(/\s/g, "")})`, message: "Das Minus gilt nur für die ungeraden Potenzen: (−x)² = x², aber (−x)³ = −x³.", why: frac ? "Du hast den ganzen Bruch negiert. Ersetze stattdessen jedes x durch (−x)." : "Du hast alle Vorzeichen umgedreht. (−x)² bleibt positiv: Nur ungerade Hochzahlen wechseln.", next: frac ? "Vergleiche den ursprünglichen Term mit dem ersetzten: Jedes x wird durch (−x) ersetzt." : "Prüfe Summand für Summand: gerade Hochzahl → Vorzeichen bleibt, ungerade → Vorzeichen wechselt.", tag: "ganzer Term negiert", row: 1, short: frac ? "Nur die Hochzahlen entscheiden über die Vorzeichen." : "Gerade Hochzahl: Vorzeichen bleibt; ungerade: wechselt." },
  ];
  return out;
}

// symm-nutzen --------------------------------------------------------------------

function symmNutzen(level: Level, rng: Rng): Draft {
  const kind: Sym = level === 1 ? "achse" : coin(rng) ? "achse" : "ursprung";
  const kindWord = kind === "achse" ? "achsensymmetrisch zur y-Achse" : "punktsymmetrisch zum Ursprung";
  if (level === 1) {
    const xs = [-3, -2, -1, 0, 1, 2, 3];
    const side = coin(rng) ? 1 : -1; // bekannte Seite
    const pos = [0, 1, 2, 3].map((k) => (k === 0 && kind === "ursprung" ? 0 : (() => { let v = 0; while (v === 0) v = randInt(rng, -7, 7); return v; })()));
    // bekannte Seite: side = 1 → x ≥ 0 bekannt (Werte pos), sonst x ≤ 0 bekannt
    const known = (x: number) => (x === 0 ? pos[0] : side > 0 ? (x > 0 ? pos[x] : null) : (x < 0 ? (kind === "achse" ? pos[-x] : -pos[-x]) : null));
    const full = (x: number) => { const k = known(x); if (k !== null) return k; const q = known(-x)!; return kind === "achse" ? q : -q; };
    const cells = xs.map((x) => {
      const kv = known(x);
      if (kv !== null) return [fmt(kv)] as Inline[];
      const right = full(x), partner = known(-x)!;
      return [nf(right, [mk(-right, kind === "achse" ? "Bei Achsensymmetrie bleibt der Funktionswert gleich." : "Bei Punktsymmetrie wechselt der Funktionswert das Vorzeichen.", undefined, "sn.vorzeichen")].filter((q) => q.value !== right && partner !== 0))] as Inline[];
    });
    if (xs.every((x) => known(x) !== null || full(x) === 0)) return symmNutzen(level, rng);
    const miss = xs.find((x) => known(x) === null) ?? xs[0];
    return { intro: [text(`Der Graph von $g$ ist ${kindWord}.`)], steps: [
      step("Ergänze die fehlenden Werte.", [{ t: "table", head: [["x"], ...xs.map((x) => [fmt(x)])], rows: [[["g(x)"], ...cells]], rowHeads: true }],
        `Bei x = ${fmt(-miss)} steht der Wert ${fmt(known(-miss)!)}. Wie überträgst du ihn auf x = ${fmt(miss)}?`, xs.filter((x) => known(x) === null).map((x) => `g(${fmt(x)}) = ${fmt(full(x))}`).join(", ") + ".",
        xs.filter((x) => known(x) === null).map((x) => wl(`g(${fmt(x)})`, kind === "achse" ? `Symmetrisch zu ${fmt(-x)}: derselbe Wert.` : `Punktsymmetrisch zu ${fmt(-x)}: der entgegengesetzte Wert.`, undefined, [`g(${fmt(x)}) = ${fmt(full(x))}`]))),
    ] };
  }
  if (level === 2) {
    const pts = retry(() => {
      const ys = [0, 0, 0].map(() => pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4]));
      return ys;
    });
    const xsP = shuffle(rng, [1, 2, 3]);
    const base: [number, number][] = xsP.map((x, i) => [x, pts[i]]);
    const names = ["A", "B", "C"];
    const refl = (q: [number, number]): [number, number] => (kind === "achse" ? [-q[0], q[1]] : [-q[0], -q[1]]);
    const place = base.map((q, i) => ({
      gap: "gridpoint" as const, label: `${names[i]}′`, answer: refl(q),
      mistakes: (kind === "achse"
        ? [{ at: [-q[0], -q[1]] as [number, number], message: "Bei Achsensymmetrie bleibt y gleich – nur x wechselt das Vorzeichen.", short: "An der y-Achse spiegeln: x wechselt, y bleibt." }, { at: [q[0], -q[1]] as [number, number], message: "Gespiegelt wird an der y-Achse, nicht an der x-Achse.", short: "An der y-Achse spiegeln, nicht an der x-Achse." }]
        : [{ at: [-q[0], q[1]] as [number, number], message: "Bei Punktsymmetrie wechseln x und y das Vorzeichen.", short: "Bei Punktsymmetrie wechseln x und y das Vorzeichen." }, { at: [q[0], -q[1]] as [number, number], message: "Bei Punktsymmetrie wechseln x und y das Vorzeichen.", short: "Bei Punktsymmetrie wechseln x und y das Vorzeichen." }]).map((mm) => ({ ...mm, why: "Du hast den Punkt nicht so abgebildet, wie es die Symmetrie verlangt.", tag: "Spiegelung", row: i })),
    }));
    return { intro: [text(`Der Graph von $g$ ist ${kindWord}. Die Punkte A, B, C liegen auf dem Graphen.`)], steps: [
      step("Setze die Bildpunkte A′, B′, C′.", [{ t: "coord", xMin: -4, xMax: 4, yMin: -4, yMax: 4, points: base.map((q, i) => ({ at: q, label: names[i] })), place } as Content],
        kind === "achse" ? `Starte bei A(${fmt(base[0][0])} | ${fmt(base[0][1])}). Welches Vorzeichen ändert sich beim Spiegeln an der y-Achse?` : `Starte bei A(${fmt(base[0][0])} | ${fmt(base[0][1])}). Welches Vorzeichen ändert sich beim Drehen um den Ursprung?`, base.map((q, i) => `${names[i]}′(${fmt(refl(q)[0])} | ${fmt(refl(q)[1])})`).join(", ") + ".",
        base.map((q, i) => wl(`${names[i]}(${fmt(q[0])} | ${fmt(q[1])})`, kind === "achse" ? "x wechselt das Vorzeichen, y bleibt." : "x und y wechseln das Vorzeichen.", undefined, [`${names[i]}′(${fmt(refl(q)[0])} | ${fmt(refl(q)[1])})`]))),
    ] };
  }
  // Stufe 3
  const { p, a } = retry(() => {
    const q = kind === "achse" ? symPoly(rng, "achse", 4, { lead: [1, -1, 0.5, 2], lo: -4, hi: 4 }) : symPoly(rng, "ursprung", pick(rng, [3, 3, 5]), { lead: [1, -1, 0.5, 2], lo: -4, hi: 4 });
    const a = pick(rng, [2, 3, 1]);
    return Math.abs(at(q, 3)) <= 60 && Number.isInteger(at(q, a)) && at(q, a) !== 0 ? { p: q, a } : null;
  });
  const fa = at(p, a);
  const answer = kind === "achse" ? fa : -fa;
  return { intro: [text(`$f(x) = ${pT(p)}$`)], steps: [
    step("Welche Symmetrie hat der Graph?", [{ t: "choice", options: SYM_OPTS, answer: [kind === "achse" ? 0 : 1], mistakes: SYM_OPTS.map((_, i) => ({ option: i, message: symMsg(kind, i), tag: "Symmetrie" })).filter((_, i) => i !== (kind === "achse" ? 0 : 1)) }],
      `In f(x) = ${polyText(p)}: Welche Hochzahlen haben die Summanden?`, `${SYM_OPTS[kind === "achse" ? 0 : 1]}.`, [
        wl("Hochzahlen ansehen", "Sieh dir bei jedem Summanden die Hochzahl von x an. Eine Zahl ohne x hat die Hochzahl 0 (gerade).", undefined, p.map((c, i) => ({ c, i })).filter((q) => q.c !== 0).reverse().map((q) => `${monoText(q.c, q.i)}: Hochzahl ${q.i} (${q.i % 2 === 0 ? "gerade" : "ungerade"})`)),
        wl("Entscheiden", kind === "achse" ? "Alle Hochzahlen sind gerade. Dann ändert sich beim Ersetzen von x durch −x nichts: f(−x) = f(x). Der Graph ist achsensymmetrisch zur y-Achse." : "Alle Hochzahlen sind ungerade. Dann wechselt beim Ersetzen von x durch −x jeder Summand das Vorzeichen: f(−x) = −f(x). Der Graph ist punktsymmetrisch zum Ursprung.", undefined, [`Symmetrie: ${SYM_OPTS[kind === "achse" ? 0 : 1]}`]),
      ]),
    {
      ...step(`Berechne f(${a}).`, [m`${call("f", a)} = ${nf(fa)}`], `Setze x = ${fmt(a)} in $f(x) = ${pT(p)}$ ein. Welche Potenzen von ${fmt(a)} brauchst du dafür?`, `f(${a}) = ${fmt(fa)}.`, [wl("Einsetzen", `x = ${a} einsetzen.`, undefined, [`f(${a}) = ${fmt(fa)}`])]),
      ...(() => {
        const parts = p.map((c, i) => ({ c, i })).filter((q) => q.c !== 0 && q.i > 0 && Math.abs(r6(q.c * a ** q.i) - fa) > 1e-9);
        const part = parts.length ? parts[parts.length - 1] : undefined;
        return part ? { hintRetry: `Der Summand ${monoText(part.c, part.i)} ergibt bei x = ${a} den Wert ${fmt(r6(part.c * a ** part.i))}. Setze die übrigen Summanden dann ebenso ein.` } : {};
      })(),
    },
    step(`Gib ${callT("f", -a)} an.`, [m`${call("f", -a)} = ${nf(answer, [mk(-answer, kind === "achse" ? "Bei Achsensymmetrie bleibt der Funktionswert gleich." : "Bei Punktsymmetrie wechselt der Funktionswert das Vorzeichen.", undefined, "sn.vorzeichen")].filter((q) => q.value !== answer))}`],
      `Nutze die Symmetrie aus Schritt 1: Welches Vorzeichen hat f(${fmt(-a)}) gegenüber f(${fmt(a)})?`, `f(${fmt(-a)}) = ${fmt(answer)}.`, [wl("Symmetrie nutzen", kind === "achse" ? `f(−x) = f(x): f(${fmt(-a)}) = f(${a}).` : `f(−x) = −f(x): f(${fmt(-a)}) = −f(${a}).`, undefined, [`f(${fmt(-a)}) = ${fmt(answer)}`])]),
  ] };
}

// symm-parameter -----------------------------------------------------------------

const tPoly = (p: Poly) => polyTex(p, { v: "t", frac: false });
function symmParameter(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const axis = coin(rng, 0.65);
    const accept = axis ? [2, 4, 6] : [1, 3, 5];
    const p = pick(rng, [1, 2, 3, -1, -2]), q = pick(rng, [1, 2, 3, -1, -2, -3]);
    const c = axis ? pick(rng, [-4, -2, 1, 3, 5, 7]) : 0;
    const coefTex = (k: number, v: string, first: boolean) => `${k < 0 ? "-" : first ? "" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}x^{${v}}`;
    const tex = `f(x) = ${coefTex(p, "a", true)} ${coefTex(q, "b", false)}${c ? (c < 0 ? `-${-c}` : `+${c}`) : ""}`;
    const exs = sample(rng, accept, 2);
    const wrongs = [1, 2, 3, 4, 5, 6].filter((v) => !accept.includes(v));
    const ms = wrongs.map((v) => mk(v, axis ? "Bei Achsensymmetrie sind alle Hochzahlen gerade." : "Bei Punktsymmetrie sind alle Hochzahlen ungerade.", undefined, "sp.parität"));
    const ga = (ans: number) => nf(ans, ms, { accept: accept.map((v) => `x = ${v}`).join(" or "), distinct: "e", decimal: false, signed: false, width: 2 });
    return { intro: [text(`Der Graph von $f$ ist ${axis ? "achsensymmetrisch zur y-Achse" : "punktsymmetrisch zum Ursprung"}. $a$ und $b$ sind verschiedene natürliche Zahlen von 1 bis 6.`), { t: "math", tex } as Content],
      steps: [step("Bestimme passende Werte für a und b.", [m`a = ${ga(exs[0])}\qquad b = ${ga(exs[1])}`],
        `Welche Hochzahlen sind bei ${axis ? "Achsensymmetrie" : "Punktsymmetrie"} erlaubt? Prüfe die Zahlen 1 bis 6 darauf.`, `${axis ? "Nur gerade" : "Nur ungerade"} Hochzahlen: z. B. a = ${exs[0]}, b = ${exs[1]}.`,
        [wl("Regel", axis ? "Achsensymmetrie: alle Hochzahlen gerade." : "Punktsymmetrie: alle Hochzahlen ungerade.", undefined, [`erlaubt: ${accept.join(", ")}`])])] };
  }
  if (level === 2) {
    const axis = coin(rng, 0.65);
    const n = axis ? pick(rng, [4, 6]) : pick(rng, [3, 5]);
    const bOk = Array.from({ length: n - 1 }, (_, i) => i + 1).filter((b) => (b % 2 === 0) === axis);
    const pos = coin(rng);
    const c = pick(rng, [2, 3, 4, 5, -2, -3]);
    const behav = axis ? `f(x) → ${pos ? "+" : "−"}∞ für x → +∞ und für x → −∞` : `f(x) → ${pos ? "+" : "−"}∞ für x → +∞`;
    const aAns = (pos ? 1 : -1) * pick(rng, [1, 2, 3, 0.5]);
    const tex = `f(x) = a\\cdot x^{${n}} ${c < 0 ? "-" : "+"} ${Math.abs(c)}x^{b}`;
    const aMs = [1, 2, 3].map((v) => mk(pos ? -v : v, `Für ${pos ? "+" : "−"}∞ braucht der Summand a · x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[n]} ein ${pos ? "positives" : "negatives"} a.`, undefined, "sp.vorzeichen"));
    const bMs = Array.from({ length: n - 1 }, (_, i) => i + 1).filter((b) => !bOk.includes(b)).map((b) => mk(b, axis ? "Ungerade Hochzahlen zerstören die Achsensymmetrie." : "Gerade Hochzahlen zerstören die Punktsymmetrie.", undefined, "sp.parität"));
    return { intro: [text(`Der Graph von $f$ ist ${axis ? "achsensymmetrisch zur y-Achse" : "punktsymmetrisch zum Ursprung"} und es gilt ${behav.replace(/([+−])∞/g, "$1∞")}. $b$ ist eine natürliche Zahl mit $1 \\le b < ${n}$.`), { t: "math", tex } as Content],
      steps: [{ ...step("Bestimme passende Werte für a und b.", [m`a = ${nf(aAns, aMs, { accept: pos ? "x > 0" : "x < 0", decimal: true })}\qquad b = ${nf(bOk[0], bMs, { accept: bOk.map((v) => `x = ${v}`).join(" or "), decimal: false, signed: false, width: 2 })}`],
        `Für x → +∞ geht f gegen ${pos ? "+" : "−"}∞. Welches Vorzeichen braucht a, und welche b von 1 bis ${n - 1} passen zur Symmetrie?`, `a ${pos ? "positiv" : "negativ"}, b ${axis ? "gerade" : "ungerade"}: z. B. a = ${fmt(aAns)}, b = ${bOk[0]}.`,
        [wl("Rand", `Der Summand a · x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[n]} bestimmt den Rand: ${pos ? "a positiv" : "a negativ"}.`), wl("Symmetrie", axis ? "Achsensymmetrie: b gerade." : "Punktsymmetrie: b ungerade.", undefined, [`b ∈ {${bOk.join(", ")}}`])]),
        hintRetry: `Der Rand ist ${pos ? "+" : "−"}∞. Prüfe am Summanden a · x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[n]} das Vorzeichen von a und schau für b nach Hochzahlen, die zur Symmetrie passen.`,
      }] };
  }
  // Stufe 3: Parameter t
  const axis = coin(rng);
  const d = retry(() => {
    const mode = coin(rng, 0.5) ? "sq" : "prod";
    if (mode === "sq") { const k = randInt(rng, 2, 6); return { coef: [-(k * k), 0, 1] as Poly, sol: [-k, k] }; }
    const p = randInt(rng, -5, 5), q = randInt(rng, -5, 5);
    return p !== q && p !== 0 && q !== 0 ? { coef: fromRoots([p, q]), sol: [p, q].sort((x, y) => x - y) } : null;
  });
  const n = axis ? pick(rng, [4, 6]) : pick(rng, [3, 5]);
  const bad = axis ? pick(rng, [1, 3].filter((b) => b < n)) : pick(rng, [2, 4].filter((b) => b < n));
  const goodExp = axis ? [2, 0] : [1];
  const lastK = pick(rng, [2, 3]);
  const tex = `f(x) = x^{${n}} + (${tPoly(d.coef)})${bad === 1 ? "x" : `x^{${bad}}`} + ${axis ? `${lastK}x^{2}` : `${lastK}x`}`;
  const texU = `f(x) = x${SUPS[n]} + (${polyText(d.coef, "t")})${bad === 1 ? "x" : `x${SUPS[bad]}`} + ${axis ? `${lastK}x²` : `${lastK}x`}`;
  void goodExp;
  const sq = d.sol[0] === -d.sol[1];
  const ms = [
    { value: sq ? d.sol[1] * d.sol[1] : d.sol[0] + d.sol[1], message: sq ? "Das ist t², gesucht ist t." : "Das ist die Summe der Lösungen, nicht eine einzelne Lösung.", why: sq ? "Aus t² = c folgt t = √c oder t = −√c: Ziehe die Wurzel." : "Die Gleichung hat zwei einzelne Lösungen. Trage sie einzeln ein.", next: "Löse die Gleichung für t Schritt für Schritt.", row: 1, short: sq ? "Aus t² = c folgt t = ±√c." : "Lösungen einzeln eintragen." },
    { value: d.sol[0] * d.sol[1], message: "Das ist der konstante Teil der Gleichung, nicht eine Lösung.", why: "Der Koeffizient muss 0 werden – suche die t-Werte, für die die Gleichung 0 wird.", next: "Löse die Gleichung nach t auf.", row: 1, short: "Erst die Gleichung lösen." },
  ].filter((mm) => !d.sol.includes(mm.value));
  return { intro: [text(`Der Graph von $f$ ist ${axis ? "achsensymmetrisch zur y-Achse" : "punktsymmetrisch zum Ursprung"}.`), { t: "math", tex } as Content], steps: [
    step("Bestimme alle passenden Werte von t.", [{ t: "solset", answer: d.sol, fields: 2, signed: true, noEmpty: true, allLabel: false, lead: "L =", mistakes: ms }],
      `Welcher Summand in ${texU} passt nicht zur Symmetrie? Sein Koeffizient muss 0 werden.`, `Der Koeffizient von x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[bad]} muss 0 sein: ${polyText(d.coef, "t")} = 0, also t = ${d.sol.map(fmt).join(" oder t = ")}.`,
      [wl("Störende Potenz", `x${"⁰¹²³⁴⁵⁶⁷⁸⁹"[bad]} hat eine ${axis ? "ungerade" : "gerade"} Hochzahl.`), wl("Koeffizient gleich 0", "Gleichung für t lösen.", `${tPoly(d.coef)}=0`, [`t = ${d.sol.map(fmt).join(" oder t = ")}`])]),
  ] };
}

export const k11GanzratBlocks: BlockDef[] = texFixBlocks([
  block("fktsumme-wert-stelle", wertStelle),
  block("fktsumme-term-bilden", termBilden),
  block("fktsumme-graph-zuordnen", graphZuordnen),
  block("fktsumme-graph-punkte", graphPunkte),
  block("fktsumme-sachkontext", sachkontext),
  block("ganzrat-erkennen", ganzratErkennen),
  block("ganzrat-grad-koeffizienten", gradKoeff),
  block("globverh-bestimmen", globBestimmen),
  block("globverh-summanden-vergleichen", summandenVergleichen),
  block("globverh-graph-zuordnen", globZuordnen),
  block("globverh-rueckschluss", rueckschluss),
  block("symm-graph-erkennen", symmGraph),
  block("symm-exponenten", symmExponenten),
  block("symm-nachweis-rechnerisch", symmNachweis),
  block("symm-nutzen", symmNutzen),
  block("symm-parameter", symmParameter),
]);
