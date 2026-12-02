// Jahrgang 12/13 · Kapitel 8.4 (Teil 2): bedingt-baum-tafel, bedingt-sachtext, bedingt-vertauschen.

import type { BlockDef, Content, Inline, Mistake, Rng, TreeBranch } from "../types";
import {
  ALL_CONDS, E0, E1, F0, F1, EVCTX, SYM_PAIRS, cond, evSentence, ffCell, ffContent, ffGrid, ffHead, ffMarg, ffProb, ffRows, ffCols, ffTotal, nicePair, symOf, tAnd, tCond,
  type Ev, type FF, type EvCtx, type Syms,
} from "./util-k12-k8-tafel";
import { PRODS, prodNumbers } from "./util-k12-k8b-bed1";
import { ALL, isDecQ, coin, fgq, fh, mcq, mq, ng, nText, pick, q, qadd, qdiv, qeq, qmul, qsub, qText, qTex, qv, randInt, retry, roundTo, sample, shuffle, step, tex, text, wl, type Draft, type Opt, type Q } from "./util-k12-k8b";
import { mcqMulti } from "./util-k12-k2";

const evTexOf = (s: Syms, ev: Ev): string => (ev.neg ? `\\overline{${symOf(s, ev)}}` : symOf(s, ev));
const lab = (s: Syms, ev: Ev): Inline[] => [`$${evTexOf(s, ev)}$`];
const legend = (c: EvCtx, s: Syms): string => `$${s.e}$: ${evSentence(c, E1)} $${s.f}$: ${evSentence(c, F1)}`;
const pName = (s: Syms, g: Ev, t: Ev): string => tCond(s, g, t);
const dec = (v: Q): Inline => qText(v, "dec");
const pctTex = (v: Q): string => `${qTex(qmul(v, q(100)), "dec")}\\,\\%`;

// ===========================================================================
// bedingt-baum-tafel

interface TreeOpt {
  first: "E" | "F";
  p1?: (ev: Ev) => Inline[] | undefined;
  p2?: (g: Ev, t: Ev) => Inline[] | undefined;
  end?: (a: Ev, b: Ev) => Inline[] | undefined;
}
/** Zweistufiger Baum: erste Stufe Merkmal `first`, zweite Stufe das andere Merkmal */
function treeOf(s: Syms, o: TreeOpt): Content {
  const other = o.first === "E" ? "F" : "E";
  const evs = (side: "E" | "F"): [Ev, Ev] => [{ side, neg: false }, { side, neg: true }];
  const children: TreeBranch[] = evs(o.first).map((g) => ({
    label: lab(s, g), ...(o.p1?.(g) ? { p: o.p1(g)! } : {}),
    children: evs(other).map((t): TreeBranch => ({ label: lab(s, t), ...(o.p2?.(g, t) ? { p: o.p2(g, t)! } : {}), ...(o.end?.(g, t) ? { end: o.end(g, t)! } : {}) })),
  }));
  return { t: "tree", children, ...(o.end ? { endHead: "P(Pfad)" } : {}) };
}
const andOf = (s: Syms, a: Ev, b: Ev): string => tAnd(s, a, b);

function btTable(f: FF, s: Syms): Content {
  return ffContent(f, { rows: [ffHead(s.e, false), ffHead(s.e, true)], cols: [ffHead(s.f, false), ffHead(s.f, true)], cell: (_i, _j, v) => [dec(v)] });
}

/** Tafel (Wahrscheinlichkeiten, Nenner ≤ 8 bei bedingten Werten) für Baum-Aufgaben */
function btFF(rng: Rng): FF {
  return ffProb(nicePair(rng, { n: [20, 25, 50, 100], maxDen: 10, min: 2, ok: (f) => ALL_CONDS.every(([g, t]) => isDecQ(cond(f, g, t), 3)) }));
}
/** Dezimalfeld an einem Ast (keine gestapelten Bruchfelder); hints: [Wert, Meldung, Warum?, Weiter?] */
const brGap = (r: Q, hints: [Q, string, string?, string?][]): Inline => ng(qv(r), { width: 5, mistakes: hints.filter(([a]) => !qeq(a, r)).map(([a, m, wy, nx]) => mq(a, m, wy ?? "Der falsche Ast gehört zu einer anderen Bezugsgruppe.", "baum.ast", { tag: "falscher Ast", rule: "Zweite Stufe: Feld der Tafel geteilt durch die Summe der Bedingung.", next: nx ?? "Frage zuerst: Welche Gruppe ist auf dieser Stufe die Bezugsgruppe?" })) });

function btL1(rng: Rng): Draft {
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const P = btFF(rng);
  const intro: Content[] = [text(`Die Tafel zeigt die Wahrscheinlichkeiten zweier Ereignisse $${e}$ und $${f}$. Zeichne daraus ein Baumdiagramm, bei dem zuerst $${e}$ betrachtet wird.`), btTable(P, s)];
  const p1 = (g: Ev): Inline[] => [dec(ffMarg(P, g))];
  const t1 = treeOf(s, {
    first: "E", p1, p2: (g, t) => {
      const r = cond(P, g, t), cellQ = ffCell(P, g, t), swap = cond(P, t, g);
      const hints: [Q, string, string?, string?][] = [];
      if (!qeq(cellQ, r)) hints.push([cellQ, "Die Äste der 2. Stufe zeigen den Anteil innerhalb der Gruppe, nicht den Anteil an allen.", "Du hast den Anteil an allen verwendet statt des Anteils innerhalb der Gruppe.", "Nimm das Feld der Tafel und teile durch die Zeilensumme."]);
      if (!qeq(swap, r) && !qeq(swap, cellQ)) hints.push([swap, "Das ist die Wahrscheinlichkeit in der Gegenrichtung: Der Ast gehört zur Bedingung der ersten Stufe.", "Du hast Zähler und Bedingung vertauscht.", "Die Bezugsgruppe ist das Ereignis der ersten Stufe."]);
      return [brGap(r, hints)];
    },
  });
  const grid = ffGrid(P);
  const s1 = { ...step("Trage die Wahrscheinlichkeiten an den Ästen der zweiten Stufe ein (als Dezimalzahl).", [t1],
    `In der Zeile $${evTexOf(s, E1)}$ steht die Summe ${qText(ffMarg(P, E1), "dec")}. Welches Feld gehört zum Ast $${evTexOf(s, E1)} → ${evTexOf(s, F1)}$?`, "Äste der 2. Stufe = bedingte Wahrscheinlichkeiten.",
    [E1, E0].flatMap((g) => [F1, F0].map((t) => wl(`Ast ${evTexOf(s, g)} → ${evTexOf(s, t)}`.replace(/\\overline\{(.)\}/g, "$1̄"), "Feld : Zeilensumme.", `${pName(s, g, t)}=\\frac{${qTex(ffCell(P, g, t), "dec")}}{${qTex(ffMarg(P, g), "dec")}}=${qTex(cond(P, g, t), "frac")}`)))),
    hintRetry: `Der Ast $${evTexOf(s, E1)} → ${evTexOf(s, F1)}$ ist das Feld ${qText(ffCell(P, E1, F1), "dec")} geteilt durch die Zeilensumme ${qText(ffMarg(P, E1), "dec")}.`,
  };
  const t2 = treeOf(s, {
    first: "E", p1, p2: (g, t) => [dec(cond(P, g, t))],
    end: (a, b) => [ng(qv(ffCell(P, a, b)), { width: 5, mistakes: [] })],
  });
  const s2 = { ...step("Berechne die Wahrscheinlichkeiten der vier Pfade (als Dezimalzahl) und vergleiche mit der Tafel.", [t2],
    `Der Pfad $${evTexOf(s, E1)} → ${evTexOf(s, F1)}$ beginnt mit ${qText(ffMarg(P, E1), "dec")}. Mit welcher Zahl multiplizierst du sie?`, "Jedes Pfadende stimmt mit dem Feld der Tafel überein.",
    [E1, E0].flatMap((g) => [F1, F0].map((t) => wl(`Pfad ${evTexOf(s, g)} → ${evTexOf(s, t)}`.replace(/\\overline\{(.)\}/g, "$1̄"), "Erster Ast mal zweiter Ast.", `${andOf(s, g, t)}=${qTex(ffMarg(P, g), "dec")}\\cdot ${qTex(cond(P, g, t), "frac")}=${qTex(ffCell(P, g, t), "dec")}`)))),
    hintRetry: `Multipliziere für den Pfad $${evTexOf(s, E1)} → ${evTexOf(s, F1)}$ die Äste ${qText(ffMarg(P, E1), "dec")} und ${qText(cond(P, E1, F1), "dec")}.`,
  };
  void grid;
  return { context: "baum-tafel1", intro, steps: [s1, s2] };
}

function btL2(rng: Rng): Draft {
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const P = btFF(rng);
  const intro: Content[] = [text(`Die Tafel zeigt die Wahrscheinlichkeiten zweier Ereignisse $${e}$ und $${f}$. Jetzt wird das Baumdiagramm mit umgekehrter Reihenfolge gezeichnet: zuerst $${f}$, dann $${e}$.`), btTable(P, s)];
  const t1 = treeOf(s, { first: "F", p1: (g) => [ng(qv(ffMarg(P, g)), { width: 5 })] });
  const s1 = { ...step(`Trage die Wahrscheinlichkeiten der ersten Stufe ein (als Dezimalzahl).`, [t1],
    `Die erste Stufe hat 2 Äste. Welche Spalte der Tafel addierst du für den Ast $${evTexOf(s, F1)}$?`, "Erste Stufe = Spaltensummen der Tafel.",
    [F1, F0].map((g) => wl(`Spalte ${evTexOf(s, g)}`.replace(/\\overline\{(.)\}/g, "$1̄"), "Beide Felder der Spalte addieren.", `${tTexP(s, g)}=${qTex(ffCell(P, E1, g), "dec")}+${qTex(ffCell(P, E0, g), "dec")}=${qTex(ffMarg(P, g), "dec")}`))),
    hintRetry: `Addiere für den Ast $${evTexOf(s, F1)}$ die Felder ${qText(ffCell(P, E1, F1), "dec")} und ${qText(ffCell(P, E0, F1), "dec")}.`,
  };
  const t2 = treeOf(s, {
    first: "F", p1: (g) => [dec(ffMarg(P, g))], p2: (g, t) => {
      const r = cond(P, g, t);
      const same = cond(P, t, g);
      const hints: [Q, string, string?, string?][] = qeq(same, r) ? [] : [[same, "Die Reihenfolge der Verzweigung hat sich geändert: Bezugsgruppe ist jetzt das Ereignis der ersten Stufe in diesem Baum.", "Du hast die neue Verzweigungsreihenfolge nicht beachtet.", "Die Bezugsgruppe ist das Ereignis der ersten Stufe im umgekehrten Baum."]];
      return [brGap(r, hints)];
    },
  });
  const s2 = { ...step("Trage die Wahrscheinlichkeiten der zweiten Stufe ein (als Dezimalzahl).", [t2],
    `Jetzt ist $${evTexOf(s, F1)}$ die erste Stufe. Welche Summe steht unter dieser Spalte, und welches Feld teilst du dadurch?`, "Zweite Stufe = Feld : Spaltensumme.",
    [F1, F0].flatMap((g) => [E1, E0].map((t) => wl(`Ast ${evTexOf(s, g)} → ${evTexOf(s, t)}`.replace(/\\overline\{(.)\}/g, "$1̄"), "Feld : Spaltensumme.", `${pName(s, g, t)}=\\frac{${qTex(ffCell(P, g, t), "dec")}}{${qTex(ffMarg(P, g), "dec")}}=${qTex(cond(P, g, t), "frac")}`)))),
    hintRetry: `Der Ast $${evTexOf(s, F1)} → ${evTexOf(s, E1)}$ ist das Feld ${qText(ffCell(P, F1, E1), "dec")} geteilt durch die Spaltensumme ${qText(ffMarg(P, F1), "dec")}.`,
  };
  return { context: "baum-tafel2", intro, steps: [s1, s2] };
}
const tTexP = (s: Syms, g: Ev): string => `P(${evTexOf(s, g)})`;

function btL3(rng: Rng): Draft {
  const c = pick(rng, EVCTX);
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const P = btFF(rng);
  const tree = treeOf(s, { first: "E", p1: (g) => [dec(ffMarg(P, g))], p2: (g, t) => [dec(cond(P, g, t))] });
  const intro: Content[] = [text(`${c.pop(pick(rng, c.ns))}: ${c.draw} ${legend(c, s)} Das Baumdiagramm zeigt zuerst $${e}$, dann $${f}$.`), tree];
  const t1 = ffContent(P, {
    rows: [ffHead(e, false), ffHead(e, true)], cols: [ffHead(f, false), ffHead(f, true)],
    cell: (i, j, v) => (i < 2 && j < 2 ? [ng(qv(v), { width: 5, mistakes: [] })] : [""]),
  });
  const s1 = { ...step("Trage die vier Felder der Vierfeldertafel ein (als Dezimalzahl).", [t1],
    `Der Pfad $${evTexOf(s, E1)} → ${evTexOf(s, F1)}$ hat die Äste ${qText(ffMarg(P, E1), "dec")} und ${qText(cond(P, E1, F1), "dec")}. Welches Feld der Tafel gehört dazu?`, "Feld = Pfadwahrscheinlichkeit.",
    [E1, E0].flatMap((g) => [F1, F0].map((t) => wl(`Feld ${evTexOf(s, g)} ∩ ${evTexOf(s, t)}`.replace(/\\overline\{(.)\}/g, "$1̄"), "Erster Ast mal zweiter Ast.", `${andOf(s, g, t)}=${qTex(ffMarg(P, g), "dec")}\\cdot ${qTex(cond(P, g, t), "frac")}=${qTex(ffCell(P, g, t), "dec")}`)))),
    hintRetry: `Der Pfad $${evTexOf(s, E1)} → ${evTexOf(s, F1)}$ hat die Äste ${qText(ffMarg(P, E1), "dec")} und ${qText(cond(P, E1, F1), "dec")}. Multipliziere sie.`,
  };
  const full = btTable(P, s);
  const t2 = treeOf(s, {
    first: "F", p1: (g) => [ng(qv(ffMarg(P, g)), { width: 5 })], p2: (g, t) => {
      const r = cond(P, g, t);
      const swap = cond(P, t, g);
      return [brGap(r, qeq(swap, r) ? [] : [[swap, "Das ist die Wahrscheinlichkeit der Gegenrichtung: Im umgekehrten Baum ist die Bezugsgruppe das Ereignis der ersten Stufe.", "Du hast die Bezugsgruppe des umgekehrten Baums nicht beachtet.", "Teile das Feld durch die Spaltensumme des Ereignisses der ersten Stufe."]])];
    },
  });
  const s2 = { ...step(`Zeichne den umgekehrten Baum: zuerst $${f}$, dann $${e}$. Trage alle Wahrscheinlichkeiten ein.`.replace(/\$/g, ""), [full, t2],
    `Die erste Stufe hat die Äste $${evTexOf(s, F1)}$ und $${evTexOf(s, F0)}$. Welche Spaltensummen der Tafel sind das?`, "Erste Stufe = Spaltensummen, zweite Stufe = Feld : Spaltensumme.",
    [wl("Erste Stufe", "Spaltensummen der Tafel.", `${[F1, F0].map((g) => `${tTexP(s, g)}=${qTex(ffMarg(P, g), "dec")}`).join(",\\qquad ")}`),
      ...[F1, F0].flatMap((g) => [E1, E0].map((t) => wl(`Ast ${evTexOf(s, g)} → ${evTexOf(s, t)}`.replace(/\\overline\{(.)\}/g, "$1̄"), "Feld : Spaltensumme.", `${pName(s, g, t)}=\\frac{${qTex(ffCell(P, g, t), "dec")}}{${qTex(ffMarg(P, g), "dec")}}=${qTex(cond(P, g, t), "frac")}`)))]),
    hintRetry: `Die erste Stufe sind die Spaltensummen. Beginne mit $${evTexOf(s, F1)}$: Addiere die beiden Felder dieser Spalte.`,
  };
  return { context: `baum-tafel3 ${c.id}`, intro, steps: [s1, s2] };
}
const btBlock = (level: number, rng: Rng): Draft => (level === 1 ? btL1(rng) : level === 2 ? btL2(rng) : btL3(rng));

// ===========================================================================
// bedingt-sachtext

interface Grp { pl: [string, string]; head: [string, string]; verbF: string; restF: string; subF: string; headF: string; headFn: string; intro: (n1: number, n2: number) => string; share: (k1: number, n1: number, k2: number, n2: number, share1: string) => string }
const SHARES: [number, number, string][] = [[1, 2, "die Hälfte"], [1, 3, "ein Drittel"], [2, 3, "zwei Drittel"], [1, 4, "ein Viertel"], [3, 4, "drei Viertel"], [1, 5, "ein Fünftel"], [2, 5, "zwei Fünftel"], [3, 5, "drei Fünftel"]];
const GRPS: Grp[] = [
  { pl: ["Schülerinnen", "Schüler"], head: ["Schülerin", "Schüler"], verbF: "singen", restF: "im Chor", subF: "im Chor singen", headF: "Chor", headFn: "kein Chor", intro: (a, b) => `In einem Kurs sind ${a} Schülerinnen und ${b} Schüler.`, share: (_k1, _n1, k2, _n2, sh) => `${sh[0].toUpperCase() + sh.slice(1)} der Schülerinnen und ${k2} der Schüler singen im Chor.` },
  { pl: ["Frauen", "Männer"], head: ["Frau", "Mann"], verbF: "fahren", restF: "mit dem Rad zur Arbeit", subF: "mit dem Rad zur Arbeit fahren", headF: "Rad", headFn: "kein Rad", intro: (a, b) => `In einer Firma arbeiten ${a} Frauen und ${b} Männer.`, share: (_k1, _n1, k2, _n2, sh) => `${sh[0].toUpperCase() + sh.slice(1)} der Frauen und ${k2} der Männer fahren mit dem Rad zur Arbeit.` },
  { pl: ["Erwachsene", "Jugendliche"], head: ["Erwachsener", "Jugendlicher"], verbF: "nehmen", restF: "am Turnier teil", subF: "am Turnier teilnehmen", headF: "Turnier", headFn: "kein Turnier", intro: (a, b) => `In einem Verein sind ${a} Erwachsene und ${b} Jugendliche.`, share: (_k1, _n1, k2, _n2, sh) => `${sh[0].toUpperCase() + sh.slice(1)} der Erwachsenen und ${k2} der Jugendlichen nehmen am Turnier teil.` },
];

function sachL1(rng: Rng): Draft {
  const g = pick(rng, GRPS);
  const { n1, n2, k1, k2, sh } = retry(() => {
    const [a, b, w] = pick(rng, SHARES);
    const nn1 = pick(rng, [10, 12, 15, 20, 24, 30]);
    if ((nn1 * a) % b !== 0) return null;
    const nn2 = pick(rng, [8, 10, 12, 15, 20, 25]);
    const kk2 = randInt(rng, 1, nn2 - 2);
    const kk1 = (nn1 * a) / b;
    const ff: FF = { a: q(kk1), b: q(nn1 - kk1), c: q(kk2), d: q(nn2 - kk2) };
    const r = cond(ff, F1, E1);
    if (r[1] > 12 || r[1] === 1 || qeq(r, qdiv(q(kk1), q(nn1)))) return null;
    return { n1: nn1, n2: nn2, k1: kk1, k2: kk2, sh: w };
  });
  const ff: FF = { a: q(k1), b: q(n1 - k1), c: q(k2), d: q(n2 - k2) };
  const intro: Content[] = [text(`${g.intro(n1, n2)} ${g.share(k1, n1, k2, n2, sh)}`)];
  const t1 = ffContent(ff, {
    rows: [...g.head], cols: [g.headF, g.headFn], cell: (i, j, v) => (i === 2 && j < 2 ? [ng(qv(v), { width: 3 })] : i < 2 && j < 2 ? [ng(qv(v), { width: 3 })] : [nText(qv(v))]),
  });
  const grid = ffGrid(ff);
  const s1 = { ...step("Trage die Anzahlen in die Tafel ein.", [t1],
    `Von den ${n1} ${g.pl[0]}: Welcher Anteil steht in der Angabe?`, "Aus den Angaben folgt jede Anzahl; der Rest der Zeile ist die Differenz.",
    [wl(g.head[0], `${sh} von ${n1}.`, `${qTex(q(k1, n1), "frac")}\\cdot ${n1}=${k1},\\qquad ${n1}-${k1}=${n1 - k1}`), wl(g.head[1], `${k2} von ${n2}, der Rest nicht.`, `${n2}-${k2}=${n2 - k2}`),
      wl("Spaltensummen", "Beide Felder je Spalte addieren.", `${k1}+${k2}=${k1 + k2},\\qquad ${n1 - k1}+${n2 - k2}=${n1 + n2 - k1 - k2}`)]),
    hintRetry: `Der Anteil aus der Angabe ist ${sh}. Rechne ihn als Bruch mal ${n1}.`,
  };
  const r = cond(ff, F1, E1);
  const wrong = qdiv(q(k1), q(n1));
  const lblA = `\\text{${g.headF}}`, lblB = `\\text{${g.head[0]}}`;
  const full = ffContent(ff, { rows: [...g.head], cols: [g.headF, g.headFn], cell: (_i, _j, v) => [nText(qv(v))] });
  const s2 = { ...step(`Wie groß ist der Anteil der ${g.pl[0]} unter denen, die ${g.subF}? Gib ihn als Bruch an.`,
    [full, { t: "text", parts: [`$P_{${lblA}}(${lblB})=$`, fgq(r, fh([wrong, `Das ist der Anteil derer unter den ${g.pl[0]}, die ${g.subF}. Gefragt ist umgekehrt der Anteil der ${g.pl[0]} unter denen, die ${g.subF}.`]))] }],
    `Der Index nennt die Bezugsgruppe. Welche Spalte ist das, welcher Wert steht unten, und welcher Wert bei den ${g.pl[0]}?`, `Anteil: ${qText(r, "frac")}.`,
    [wl("Bezugsgruppe", "Die Spalte der Bedingung ist die Gesamtheit, auf die sich der Anteil bezieht.", `P_{${lblA}}(${lblB})=\\frac{${k1}}{${grid[2][0][0]}}=${qTex(r, "frac")}`)]),
    hintRetry: `Der Zähler ist das Feld ${k1}. Im Nenner steht die Spaltensumme ${k1 + k2}.`,
  };
  return { context: `sachtext1 ${g.pl[0]}`, intro, steps: [s1, s2] };
}

function sachL2(rng: Rng): Draft {
  const c = pick(rng, PRODS);
  const { n1, n2, p1, p2 } = prodNumbers(rng);
  const k1 = (p1 * n1) / 100, k2 = (p2 * n2) / 100, N = n1 + n2;
  const ff: FF = { a: q(k1), b: q(n1 - k1), c: q(k2), d: q(n2 - k2) };
  const intro: Content[] = [text(`${c.intro(String(N))} ${c.rate(0, p1)} ${c.rate(1, p2)} Untersucht wurden ${n1} ${c.what} ${c.from[0]} und ${n2} ${c.from[1]}.`)];
  const rights: Opt[] = [{ text: "Vierfeldertafel mit Anzahlen" }, { text: "Eine Hilfsmenge wählen und mit Anzahlen rechnen" }, { text: `Baumdiagramm: erst ${c.rows[0].split(" ")[0] === "Linie" ? "die Linie" : "die Herkunft"}, dann ${c.bad}` }];
  const wrongs: Opt[] = [
    { text: "Die beiden Prozentwerte addieren", message: "Die Prozentwerte beziehen sich auf verschieden große Gruppen: Sie lassen sich nicht einfach addieren.", why: "Die Gruppen sind verschieden groß.", tag: "addiert" },
    { text: "Nur den größeren Prozentwert verwenden", message: "Beide Gruppen tragen zum Ergebnis bei; die Gruppengrößen müssen berücksichtigt werden.", why: "Du hast eine Gruppe ignoriert.", tag: "Gruppe ignoriert" },
  ];
  const multi = retry(() => mcqMulti(rng, rights, wrongs, 4, 1, 3));
  const s1 = step("Welche Darstellungen helfen, die Aufgabe zu lösen? Wähle alle passenden aus.", [multi],
    `Die Gruppen haben ${n1} und ${n2} ${c.what}. Prüfe je Darstellung, ob sie beide Größen zusammenführt.`, "Tafel und Baum führen beide Gruppen zusammen.",
    [wl("Darstellungen", "Mit Tafel oder Baum werden Gruppengrößen und Anteile verknüpft.")]);
  const t1 = ffContent(ff, { rows: [...c.rows], cols: [c.bad, c.good], cell: (i, j, v) => (i < 2 && j < 2 ? [ng(qv(v), { width: 4 })] : i === 2 && j < 2 ? [ng(qv(v), { width: 4 })] : [nText(qv(v))]) });
  const s2 = { ...step("Trage die Anzahlen in die Tafel ein.", [t1], `Bezieht sich der Anteil ${p1} % auf alle ${N} ${c.what} oder nur auf die ${n1} der ersten Zeile?`, "Anzahl = Prozentsatz · Zeilensumme.",
    [wl(c.rows[0], `${p1} % von ${n1}.`, `${p1}\\,\\%\\text{ von }${n1}=${qTex(q(p1, 100), "dec")}\\cdot ${n1}=${k1}`), wl(c.rows[1], `${p2} % von ${n2}.`, `${p2}\\,\\%\\text{ von }${n2}=${qTex(q(p2, 100), "dec")}\\cdot ${n2}=${k2}`)]),
    hintRetry: `${p1} % von ${n1} rechnest du als $${qTex(q(p1, 100), "dec")}\\cdot ${n1}$.`,
  };
  const r = qdiv(q(k1), q(k1 + k2));
  const full = ffContent(ff, { rows: [...c.rows], cols: [c.bad, c.good], cell: (_i, _j, v) => [nText(qv(v))] });
  const lblA = `\\text{${c.bad}}`, lblB = `\\text{${c.rows[0]}}`;
  const wrong = q(p1, 100);
  const s3 = { ...step(`Wie groß ist der Anteil von ${c.rows[0]} unter allen Fällen mit „${c.bad}“? Gib ihn als Bruch an.`, [full, { t: "text", parts: [`$P_{${lblA}}(${lblB})=$`, fgq(r, fh([wrong, `Das ist der Anteil „${c.bad}“ innerhalb von ${c.rows[0]}, nicht umgekehrt.`], [qdiv(q(k1), q(n1)), `Das ist der Anteil „${c.bad}“ innerhalb von ${c.rows[0]}, nicht umgekehrt.`]))] }],
    `Unter allen Fällen mit „${c.bad}“: Wie viele stammen von ${c.rows[0]}?`, `Anteil: ${qText(r, "frac")}.`,
    [wl("Bezugsgruppe", `Bezugsgruppe sind alle Fälle mit „${c.bad}“ (Spaltensumme ${k1 + k2}).`, `P_{${lblA}}(${lblB})=\\frac{${k1}}{${k1}+${k2}}=\\frac{${k1}}{${k1 + k2}}=${qTex(r, "frac")}`)]),
    hintRetry: `Der Zähler ist ${k1}, im Nenner steht die Spaltensumme ${k1 + k2}.`,
  };
  return { context: `sachtext2 ${c.what}`, intro, steps: [s1, s2, s3] };
}

interface Plural { who: string; E: { verb: string; rest: string; head: string; sub: string }; F: { verb: string; rest: string; head: string; sub: string } }
const PLUR: Plural[] = [
  { who: "Befragten", E: { verb: "fahren", rest: "mit dem Rad zur Schule", head: "Rad", sub: "mit dem Rad zur Schule fahren" }, F: { verb: "singen", rest: "im Chor", head: "Chor", sub: "im Chor singen" } },
  { who: "Kunden", E: { verb: "bestellen", rest: "online", head: "online", sub: "online bestellen" }, F: { verb: "lösen", rest: "einen Gutschein ein", head: "Gutschein", sub: "einen Gutschein einlösen" } },
  { who: "Mitgliedern", E: { verb: "trainieren", rest: "mehr als einmal pro Woche", head: "oft", sub: "mehr als einmal pro Woche trainieren" }, F: { verb: "nehmen", rest: "an Wettkämpfen teil", head: "Wettkampf", sub: "an Wettkämpfen teilnehmen" } },
  { who: "Jugendlichen", E: { verb: "besitzen", rest: "ein Smartphone", head: "Smartphone", sub: "ein Smartphone besitzen" }, F: { verb: "nutzen", rest: "eine Lern-App", head: "Lern-App", sub: "eine Lern-App nutzen" } },
];

function sachL3(rng: Rng): Draft {
  const c = pick(rng, PLUR);
  const same = coin(rng, 0.25);
  const { pE, p1, p2 } = retry(() => {
    const pe = pick(rng, [20, 25, 30, 40, 50, 60]);
    const a = pick(rng, [10, 15, 20, 25, 30, 40, 50]);
    const b = same ? a : pick(rng, [5, 10, 15, 20, 25, 30, 40]);
    if (!same && a === b) return null;
    const ff: FF = { a: q(pe * a), b: q(pe * (100 - a)), c: q((100 - pe) * b), d: q((100 - pe) * (100 - b)) };
    if (!ffGrid(ff).flat().every((v) => qv(qmul(v, q(1, 10))) >= 0 && Number.isInteger(qv(qdiv(v, q(10)))))) return null;
    const r = cond(ff, F1, E1);
    if (r[1] > 16) return null;
    return { pE: pe, p1: a, p2: b };
  });
  const H = 1000;
  const cnt = (x: number, y: number) => (H * x * y) / 10000;
  const ff: FF = { a: q(cnt(pE, p1)), b: q(cnt(pE, 100 - p1)), c: q(cnt(100 - pE, p2)), d: q(cnt(100 - pE, 100 - p2)) };
  const r = cond(ff, F1, E1);
  const intro: Content[] = [text(`Von den ${c.who} ${c.E.verb} ${pE} % ${c.E.rest}. Davon ${c.F.verb} ${p1} % ${c.F.rest}, von den übrigen ${c.who} ${c.F.verb} ${same ? "ebenfalls" : "nur"} ${p2} % ${c.F.rest}.`)];
  const t1 = ffContent(ff, { rows: [c.E.head, `nicht ${c.E.head}`], cols: [c.F.head, `nicht ${c.F.head}`], cell: (i, j, v) => (i < 2 && j < 2 ? [ng(qv(v), { width: 4 })] : i === 2 && j < 2 ? [""] : [nText(qv(v))]) });
  const s1 = { ...step(`Tu so, als wären es genau ${H} Personen. Trage die Anzahlen der vier Gruppen in die Tafel ein.`, [t1],
    `Beginne mit den ${pE} % von ${H}. Wie viele Personen ${c.E.verb} ${c.E.rest}?`, "Hilfsmenge: Prozentangaben werden zu Anzahlen.",
    [wl("Erste Gruppe", `${pE} % von ${H}, davon ${p1} %.`, `${qTex(q(pE, 100), "dec")}\\cdot ${H}=${H * pE / 100},\\qquad ${qTex(q(p1, 100), "dec")}\\cdot ${H * pE / 100}=${cnt(pE, p1)}`),
      wl("Übrige Gruppe", `${100 - pE} % von ${H}, davon ${p2} %.`, `${qTex(q(100 - pE, 100), "dec")}\\cdot ${H}=${H * (100 - pE) / 100},\\qquad ${qTex(q(p2, 100), "dec")}\\cdot ${H * (100 - pE) / 100}=${cnt(100 - pE, p2)}`)]),
    hintRetry: `Beginne mit ${pE} % von ${H}, das sind ${H * pE / 100}. Davon ${p1} % für das erste Feld.`,
  };
  const full = ffContent(ff, { rows: [c.E.head, `nicht ${c.E.head}`], cols: [c.F.head, `nicht ${c.F.head}`], cell: (_i, _j, v) => [nText(qv(v))] });
  const lblA = `\\text{${c.F.head}}`, lblB = `\\text{${c.E.head}}`;
  const s2 = { ...step(`Wie groß ist der Anteil derer, die ${c.E.sub}, unter denen, die ${c.F.sub}? Gib ihn als Bruch an.`,
    [full, { t: "text", parts: [`$P_{${lblA}}(${lblB})=$`, fgq(r, fh([q(p1, 100), `Das ist der Anteil in der anderen Richtung ($P_{${lblB}}(${lblA})$), nicht der gesuchte.`]))] }],
    `Gefragt ist der Anteil unter denen, die ${c.F.sub}. Welche der 2 Spalten der Tafel ist dann die Bezugsgruppe?`, `Anteil: ${qText(r, "frac")}.`,
    [wl("Bezugsgruppe", "Alle, die zum zweiten Merkmal gehören.", `P_{${lblA}}(${lblB})=\\frac{${ffCell(ff, E1, F1)[0]}}{${ffCell(ff, E1, F1)[0]}+${ffCell(ff, E0, F1)[0]}}=${qTex(r, "frac")}`)]),
    hintRetry: `Der Zähler ist das Feld ${ffCell(ff, E1, F1)[0]}, im Nenner steht die Spaltensumme ${ffCell(ff, E1, F1)[0] + ffCell(ff, E0, F1)[0]}.`,
  };
  const pEq = q(pE, 100);
  const bigger = qcmpQ(r, pEq);
  const right = bigger > 0 ? "größer als" : bigger < 0 ? "kleiner als" : "genauso groß wie";
  const s3 = step(`Vergleiche mit dem Anteil unter allen ${c.who}: Der gesuchte Anteil ist …`, [mcq(rng, { text: right }, ["größer als", "kleiner als", "genauso groß wie"].filter((x) => x !== right).map((x) => ({ text: x, message: `Vergleiche ${qText(r, "frac")} mit ${qText(pEq, "frac")}.` })), 3)],
    `Der Anteil unter allen ${c.who} beträgt ${pE} %. Vergleiche damit den Bruch aus dem vorigen Schritt.`, `${qText(r, "frac")} ${bigger > 0 ? ">" : bigger < 0 ? "<" : "="} ${qText(pEq, "frac")}.`,
    [wl("Vergleich", `Anteil unter den Gruppenmitgliedern gegen Anteil unter allen ${c.who}.`, `${qTex(r, "frac")}${bigger > 0 ? ">" : bigger < 0 ? "<" : "="}${qTex(pEq, "frac")}`)]);
  void [ffRows, ffCols, ffTotal, coin, qadd, qsub];
  return { context: `sachtext3 ${c.who}`, intro, steps: [s1, s2, s3] };
}
const qcmpQ = (a: Q, b: Q): number => a[0] * b[1] - b[0] * a[1];
const sachBlock = (level: number, rng: Rng): Draft => (level === 1 ? sachL1(rng) : level === 2 ? sachL2(rng) : sachL3(rng));

// ===========================================================================
// bedingt-vertauschen

function vertL1(rng: Rng): Draft {
  const c = pick(rng, EVCTX);
  const [e, f] = pick(rng, SYM_PAIRS);
  const s: Syms = { e, f };
  const equal = coin(rng, 0.25);
  const ff = retry(() => {
    const n = pick(rng, c.ns);
    const r1 = randInt(rng, 4, Math.floor(n * 0.6));
    const c1 = equal ? r1 : randInt(rng, 4, Math.floor(n * 0.6));
    if (!equal && c1 === r1) return null;
    const x = randInt(rng, 2, Math.min(r1, c1) - 1);
    const d = n - r1 - c1 + x;
    if (d < 2) return null;
    const ff: FF = { a: q(x), b: q(r1 - x), c: q(c1 - x), d: q(d) };
    if (cond(ff, E1, F1)[1] > 12 || cond(ff, F1, E1)[1] > 12) return null;
    return ff;
  });
  const N = qv(ffTotal(ff));
  const grid = ffGrid(ff);
  const pEF = cond(ff, E1, F1), pFE = cond(ff, F1, E1);
  const intro: Content[] = [text(`${c.pop(N)}: ${c.draw} ${legend(c, s)}`), ffContent(ff, { rows: [c.E.head, c.E.headNeg], cols: [c.F.head, c.F.headNeg], total: N, cell: (_i, _j, v) => [nText(qv(v))] })];
  const s1 = { ...step("Berechne die bedingte Wahrscheinlichkeit (als Bruch, gekürzt).", [{ t: "text", parts: [`$${pName(s, E1, F1)}=$`, fgq(pEF, fh(...(qeq(pEF, pFE) ? [] : [[pFE, "Das ist die Wahrscheinlichkeit in der Gegenrichtung. Hier ist die Zeile des ersten Ereignisses die Bezugsgruppe."] as [Q, string]]), [qdiv(ffCell(ff, E1, F1), q(N)), "Teile nicht durch die Gesamtzahl, sondern durch die Bezugsgruppe."]), { reduce: "error" })] }],
    `Der Index ist $${evTexOf(s, E1)}$. Ist das die Zeile oder die Spalte, und wie groß ist deren Summe?`, `${qText(pEF, "frac")}.`,
    [wl("Bezugsgruppe Zeile", "Index = Bedingung: Zeilensumme.", `${pName(s, E1, F1)}=\\frac{${qTex(grid[0][0])}}{${qTex(grid[0][2])}}=${qTex(pEF, "frac")}`)]),
    hintRetry: `Der Index $${evTexOf(s, E1)}$ ist die Zeile. Im Nenner steht die Zeilensumme ${qText(grid[0][2])}.`,
  };
  const s2 = { ...step("Berechne die bedingte Wahrscheinlichkeit in der Gegenrichtung (als Bruch, gekürzt).", [{ t: "text", parts: [`$${pName(s, F1, E1)}=$`, fgq(pFE, fh(...(qeq(pEF, pFE) ? [] : [[pEF, "Das war die andere Richtung. Hier ist die Spalte des ersten Ereignisses die Bezugsgruppe."] as [Q, string]]), [qdiv(ffCell(ff, F1, E1), q(N)), "Teile nicht durch die Gesamtzahl, sondern durch die Bezugsgruppe."]), { reduce: "error" })] }],
    `Jetzt ist eine der 2 Spalten die Bezugsgruppe. Welche Zahl steht unten in der Spalte $${evTexOf(s, F1)}$?`, `${qText(pFE, "frac")}.`,
    [wl("Bezugsgruppe Spalte", "Index = Bedingung: Spaltensumme.", `${pName(s, F1, E1)}=\\frac{${qTex(grid[0][0])}}{${qTex(grid[2][0])}}=${qTex(pFE, "frac")}`)]),
    hintRetry: `Jetzt ist $${evTexOf(s, F1)}$ die Spalte. Im Nenner steht die Spaltensumme ${qText(grid[2][0])}.`,
  };
  const same = qeq(pEF, pFE);
  const O = (t: string, ok: boolean): Opt => ({ text: t, ...(ok ? {} : { message: same ? "Die beiden Gruppen sind gleich groß: Dann sind die Anteile gleich." : "Die beiden Gruppen sind verschieden groß: Dann sind die Anteile verschieden.", why: "Vergleiche die Größen der Bezugsgruppen (die Nenner).", tag: "Gruppengröße" }) });
  const rightT = same ? "Ja, weil beide Gruppen gleich groß sind" : "Nein, weil die beiden Gruppen verschieden groß sind";
  const wrongTs = same ? ["Nein, weil die Reihenfolge der Ereignisse vertauscht ist", "Nein, weil das Gegenereignis fehlt", "Nein, man muss durch die Gesamtzahl teilen"] : ["Ja, weil beide Gruppen gleich groß sind", "Ja, weil in beiden der Schnitt im Zähler steht", "Ja, weil beide Wahrscheinlichkeiten dieselben Ereignisse verwenden"];
  const s3 = step("Sind die beiden Wahrscheinlichkeiten gleich?", [mcq(rng, O(rightT, true), wrongTs.map((w) => O(w, false)), 4)],
    `Die Nenner der beiden Brüche sind die Randsummen ${qText(grid[0][2])} und ${qText(grid[2][0])}. Welcher gehört zu welchem Bruch?`, same ? "Beide Nenner sind gleich." : "Die Nenner sind verschieden.",
    [wl("Vergleich", `Der Zähler ist gleich; die Nenner sind ${grid[0][2][0]} und ${grid[2][0][0]}.`, `${qTex(pEF, "frac")}${same ? "=" : "\\ne"}${qTex(pFE, "frac")}`)]);
  return { context: `vertauschen1 ${same ? "gleich" : "ungleich"}`, intro, steps: [s1, s2, s3] };
}

interface VCtx { pop: (n: number) => string; a: string; b: string; aGen: string; bGen: string; aDat: string; bDat: string; text: string; unit: string; q: string; aName: string; bName: string; aSen: string; bSen: string }
const VCTX: VCtx[] = [
  { pop: (n) => `Ein Kurs hat ${n} Personen.`, a: "Chormitglieder", b: "Radfahrende", aGen: "Chormitglieder", bGen: "Radfahrenden", aDat: "Chormitgliedern", bDat: "Radfahrenden", text: "Die meisten Chormitglieder fahren Rad, aber die meisten Radfahrenden singen nicht im Chor.", unit: "Personen", q: "Wie viele Personen fahren Rad und singen im Chor?", aName: "singt im Chor", bName: "fährt Rad", aSen: "singt im Chor", bSen: "fährt Rad" },
  { pop: (n) => `In einer Jahrgangsstufe sind ${n} Personen.`, a: "Orchestermitglieder", b: "Busfahrende", aGen: "Orchestermitglieder", bGen: "Busfahrenden", aDat: "Orchestermitgliedern", bDat: "Busfahrenden", text: "Die meisten Orchestermitglieder kommen mit dem Bus zur Probe, aber die meisten Busfahrenden spielen nicht im Orchester.", unit: "Personen", q: "Wie viele Personen kommen mit dem Bus und spielen im Orchester?", aName: "spielt im Orchester", bName: "kommt mit dem Bus", aSen: "spielt im Orchester", bSen: "kommt mit dem Bus" },
  { pop: (n) => `Ein Sportverein hat ${n} Mitglieder.`, a: "Wettkampfteilnehmende", b: "oft Trainierende", aGen: "Wettkampfteilnehmenden", bGen: "oft Trainierenden", aDat: "Wettkampfteilnehmenden", bDat: "oft Trainierenden", text: "Die meisten Wettkampfteilnehmenden trainieren oft, aber die meisten oft Trainierenden nehmen nicht an Wettkämpfen teil.", unit: "Mitglieder", q: "Wie viele Mitglieder trainieren oft und nehmen an Wettkämpfen teil?", aName: "nimmt an Wettkämpfen teil", bName: "trainiert oft", aSen: "nimmt an Wettkämpfen teil", bSen: "trainiert oft" },
  { pop: (n) => `Ein Buchladen hatte ${n} Kunden.`, a: "Gutscheinnutzende", b: "Online-Bestellende", aGen: "Gutscheinnutzenden", bGen: "Online-Bestellenden", aDat: "Gutscheinnutzenden", bDat: "Online-Bestellenden", text: "Die meisten Gutscheinnutzenden bestellen online, aber die meisten Online-Bestellenden lösen keinen Gutschein ein.", unit: "Kunden", q: "Wie viele Kunden bestellen online und lösen einen Gutschein ein?", aName: "löst einen Gutschein ein", bName: "bestellt online", aSen: "löst einen Gutschein ein", bSen: "bestellt online" },
];

function vertL2(rng: Rng): Draft {
  const c = pick(rng, VCTX);
  const [e, f] = pick(rng, SYM_PAIRS);
  const { n, a, b, lo, hi } = retry(() => {
    const aa = randInt(rng, 6, 10), bb = randInt(rng, 2 * aa + 2, 34);
    const nn = randInt(rng, 36, 60);
    if (nn < aa + bb) return null;
    const lo2 = Math.floor(aa / 2), hi2 = Math.min(aa, Math.ceil(bb / 2) - 1);
    if (hi2 - lo2 < 2 || hi2 - lo2 > 5) return null;
    return { n: nn, a: aa, b: bb, lo: lo2, hi: hi2 };
  });
  const example = Math.floor((lo + 1 + hi) / 2);
  const intro: Content[] = [text(`${c.pop(n)} ${a} sind ${c.a}, ${b} sind ${c.b}. ${c.text} $${e}$: Die Person ${c.aSen}. $${f}$: Die Person ${c.bSen}.`)];
  const cond1 = `x > ${a % 2 === 0 ? a / 2 : a / 2} and x < ${b % 2 === 0 ? b / 2 : b / 2} and x <= ${a}`;
  const mistakes: Mistake[] = [
    mq(q(Math.floor(a / 2)), `Dann wäre es nicht mehr als die Hälfte der ${c.aGen}.`, "Mehr als die Hälfte von " + a + " ist mindestens " + (Math.floor(a / 2) + 1) + ".", "vertauschen.zu-wenig", { tag: "zu wenig" }),
    mq(q(a + 1), `So viele können es nicht sein: Es gibt nur ${a} ${c.a}.`, undefined, "vertauschen.zu-viel", { tag: "mehr als die Gruppe" }),
    ...(b % 2 === 0 ? [mq(q(b / 2), `Dann wäre es nicht weniger als die Hälfte der ${c.bGen}.`, undefined, "vertauschen.zu-viel-b", { tag: "Hälfte erreicht" })] : []),
  ].filter((m) => m.value <= a + 1 && !(m.value > lo && m.value <= hi));
  const s1 = step(c.q + " Wähle eine Zahl, bei der beide Aussagen stimmen.", [{ t: "text", parts: ["Anzahl: ", ng(example, { unit: c.unit, accept: cond1, width: 3, mistakes })] }],
    `Mehr als die Hälfte der ${a} ${c.aGen}, aber weniger als die Hälfte der ${b} ${c.bGen}.`, `Zum Beispiel ${example}.`,
    [wl("Bedingungen", `„Die meisten ${c.a} …“: mehr als ${nText(a / 2)}. „… die meisten ${c.bGen} nicht“: weniger als ${nText(b / 2)}.`, `\\frac{${a}}{2}<x<\\frac{${b}}{2},\\qquad x\\le ${a}\\;\\Rightarrow\\;x\\in\\{${Array.from({ length: hi - lo }, (_, i) => lo + 1 + i).join(",")}\\}`)]);
  const s2 = step(`Welche Aussage gilt dann für $P_{${e}}(${f})$ und $P_{${f}}(${e})$?`.replace(/\$/g, "").replace(/P_\{(.)\}\((.)\)/g, "P_$1($2)"), [text(`Ereignisse: $${e}$ „${c.a}“, $${f}$ „${c.b}“.`), mcq(rng, { text: `$P_{${e}}(${f})>\\frac{1}{2}$ und $P_{${f}}(${e})<\\frac{1}{2}$` }, [
    { text: `$P_{${e}}(${f})<\\frac{1}{2}$ und $P_{${f}}(${e})>\\frac{1}{2}$`, message: `„Die meisten ${c.a} …“ heißt: der Anteil unter den ${c.aDat} ist größer als 1/2.`, why: "Du hast die Richtung vertauscht.", tag: "vertauscht" },
    { text: `$P_{${e}}(${f})>\\frac{1}{2}$ und $P_{${f}}(${e})>\\frac{1}{2}$`, message: `Bei den ${c.bDat} sind die meisten nicht ${c.a}: Der Anteil ist kleiner als 1/2.`, why: "Du hast die zweite Aussage falsch gelesen.", tag: "beide groß" },
    { text: `$P_{${e}}(${f})<\\frac{1}{2}$ und $P_{${f}}(${e})<\\frac{1}{2}$`, message: `Bei den ${c.aDat} sind die meisten auch ${c.b}: Der Anteil ist größer als 1/2.`, why: "Du hast die erste Aussage falsch gelesen.", tag: "beide klein" },
  ], 4)],
    `Wer ist bei $${e}$ die Bezugsgruppe, wer bei $${f}$?`, `Bezugsgruppe ${c.a}: mehr als die Hälfte; Bezugsgruppe ${c.b}: weniger als die Hälfte.`,
    [wl("Deutung", "Der Index nennt die Bezugsgruppe.", `P_{${e}}(${f})=\\frac{x}{${a}}>\\frac{1}{2},\\qquad P_{${f}}(${e})=\\frac{x}{${b}}<\\frac{1}{2}`)]);
  return { context: `vertauschen2 ${c.unit}`, intro, steps: [s1, s2] };
}

interface Fall { r1: string; r2: string; h1: string; h2: string; ev: string; evHead: string; evHeadNeg: string; unit: string; head: string; intro: (n1: number, n2: number) => string }
const FAELLE: Fall[] = [
  { r1: "trockenen Tagen", r2: "nassen Tagen", h1: "trocken", h2: "nass", ev: "ein Unfall", evHead: "Unfall", evHeadNeg: "kein Unfall", unit: "Tage", head: "Die meisten Fahrradunfälle ereignen sich bei Trockenheit – Trockenheit ist also gefährlich.", intro: (a, b) => `In einer Stadt wurden ${a} trockene und ${b} nasse Tage ausgewertet.` },
  { r1: "Heimspielen", r2: "Auswärtsspielen", h1: "Heimspiel", h2: "Auswärtsspiel", ev: "eine Rote Karte", evHead: "Rote Karte", evHeadNeg: "keine Rote Karte", unit: "Spiele", head: "Die meisten Roten Karten gibt es bei Heimspielen – Heimspiele sind also besonders hart.", intro: (a, b) => `In einer Liga wurden ${a} Heim- und ${b} Auswärtsspiele ausgewertet.` },
  { r1: "Schülerinnen und Schülern mit Handy", r2: "Schülerinnen und Schülern ohne Handy", h1: "mit Handy", h2: "ohne Handy", ev: "eine Fehlzeit", evHead: "Fehlzeit", evHeadNeg: "keine Fehlzeit", unit: "Personen", head: "Die meisten Fehlzeiten haben Schülerinnen und Schüler mit Handy – ein Handy macht also unzuverlässig.", intro: (a, b) => `An einer Schule wurden ${a} Schülerinnen und Schüler mit Handy und ${b} ohne Handy erfasst.` },
  { r1: "Teilen aus der Frühschicht", r2: "Teilen aus der Spätschicht", h1: "Frühschicht", h2: "Spätschicht", ev: "ein fehlerhaftes Teil", evHead: "fehlerhaft", evHeadNeg: "in Ordnung", unit: "Teile", head: "Die meisten fehlerhaften Teile kommen aus der Frühschicht – die Frühschicht arbeitet also schlechter.", intro: (a, b) => `Ein Werk hat ${a} Teile aus der Frühschicht und ${b} aus der Spätschicht geprüft.` },
];

function vertL3(rng: Rng): Draft {
  const c = pick(rng, FAELLE);
  const fallacy = coin(rng, 0.7);
  const { n1, n2, x1, x2 } = retry(() => {
    const a = pick(rng, [200, 250, 300, 400, 500]), b = pick(rng, [40, 50, 60, 65, 80, 100]);
    if (b * 3 > a) return null;
    const ra = randInt(rng, 4, 16), rb = randInt(rng, 6, 30);
    const ka = (ra * a) / 100, kb = (rb * b) / 100;
    if (!Number.isInteger(ka) || !Number.isInteger(kb)) return null;
    if (ka <= kb) return null; // Schlagzeile: in Gruppe 1 passieren die meisten Ereignisse
    if (fallacy ? !(ra < rb) : !(ra > rb)) return null;
    return { n1: a, n2: b, x1: ka, x2: kb };
  });
  const ff: FF = { a: q(x1), b: q(n1 - x1), c: q(x2), d: q(n2 - x2) };
  const grid = ffGrid(ff);
  const intro: Content[] = [text(`Schlagzeile: „${c.head}“ ${c.intro(n1, n2)}`),
    ffContent(ff, { rows: [c.h1, c.h2], cols: [c.evHead, c.evHeadNeg], cell: (_i, _j, v) => [nText(qv(v))] })];
  const sh = qdiv(q(x1), q(x1 + x2));
  const pct1 = Math.round(qv(sh) * 100);
  const s1 = { ...step("Welcher Anteil aller Fälle fällt auf die erste Gruppe? Gib ihn in Prozent an (auf ganze Prozent gerundet).", [text(`Anteil der ersten Gruppe unter allen Fällen: `, ng(qv(qmul(sh, q(100))), { unit: "%", round: 0, width: 3 }))],
    `Bezugsgruppe sind alle Fälle: ${x1} + ${x2}.`, `${pct1} %.`, [wl("Anteil unter den Fällen", "Fälle der ersten Gruppe durch alle Fälle.", `\\frac{${x1}}{${x1}+${x2}}=\\frac{${x1}}{${x1 + x2}}\\approx ${pct1}\\,\\%`)]),
    hintRetry: `Addiere die Fälle beider Gruppen: ${x1} + ${x2}. Teile dann ${x1} durch diese Summe.`,
  };
  const rA = qdiv(q(x1), q(n1)), rB = qdiv(q(x2), q(n2));
  const s2 = { ...step("Wie groß ist der Anteil der Fälle innerhalb jeder Gruppe? Gib beide in Prozent an.", [text("Erste Gruppe: ", ng(qv(qmul(rA, q(100))), { unit: "%", width: 3 }), " Zweite Gruppe: ", ng(qv(qmul(rB, q(100))), { unit: "%", width: 3 }))],
    `Für die erste Gruppe: ${x1} Fälle bei ${n1} insgesamt. Welche Zahl kommt in den Nenner?`, `${qText(qmul(rA, q(100)), "dec")} % und ${qText(qmul(rB, q(100)), "dec")} %.`,
    [wl("Erste Gruppe", "Fälle durch Gruppengröße.", `\\frac{${x1}}{${n1}}=${pctTex(rA)}`), wl("Zweite Gruppe", "Fälle durch Gruppengröße.", `\\frac{${x2}}{${n2}}=${pctTex(rB)}`)]),
    hintRetry: `Erste Gruppe: ${x1} Fälle bei ${n1} insgesamt. Rechne ${x1} : ${n1}.`,
  };
  const higher = qcmpQ(rB, rA) > 0 ? 2 : 1;
  const hiName = higher === 1 ? c.r1 : c.r2, loName = higher === 1 ? c.r2 : c.r1;
  const rightT = `Bei ${hiName} ist ${c.ev} wahrscheinlicher als bei ${loName}`;
  const wrongs: Opt[] = [
    { text: `Bei ${loName} ist ${c.ev} wahrscheinlicher als bei ${hiName}`, message: "Vergleiche die Anteile innerhalb der Gruppen, nicht die Zahlen der Fälle insgesamt.", why: "Du hast die Fälle statt der Anteile verglichen.", tag: "Fälle statt Anteile" },
    fallacy
      ? { text: `Weil bei ${c.r1} mehr Fälle auftreten, ist ${c.ev} dort wahrscheinlicher`, message: "Mehr Fälle heißt nicht höhere Wahrscheinlichkeit: Die Gruppen sind verschieden groß. Vergleiche die Anteile.", why: "Du hast die Zahl der Fälle mit der Wahrscheinlichkeit verwechselt.", tag: "Fälle statt Anteile" }
      : { text: `Fälle gibt es nur bei ${c.r1}`, message: "Auch in der zweiten Gruppe gibt es Fälle (siehe Tafel).", why: "Die Tafel zeigt Fälle in beiden Gruppen.", tag: "nur eine Gruppe" },
    { text: `Bei ${c.r1} und bei ${c.r2} ist ${c.ev} gleich wahrscheinlich`, message: "Die beiden Anteile aus dem vorigen Schritt sind verschieden.", why: "Vergleiche die beiden Prozentwerte.", tag: "gleich" },
    { text: `Aus der Tafel lässt sich nicht ableiten, wo ${c.ev} wahrscheinlicher ist`, message: "Die Anteile in den Gruppen sind berechenbar und vergleichbar.", why: "Die Tafel enthält alle nötigen Zahlen.", tag: "keine Aussage" },
  ];
  const s3 = step("Welche Folgerung ist erlaubt?", [mcq(rng, { text: rightT }, wrongs, 4)],
    `Vergleiche die 2 Anteile aus dem vorigen Schritt. Welcher ist größer?`, `Der Anteil ist bei ${hiName} höher.`,
    [wl("Folgerung", `Verglichen werden die Anteile innerhalb der Gruppen: ${qText(qmul(rA, q(100)), "dec")} % gegen ${qText(qmul(rB, q(100)), "dec")} %.`)]);
  void [grid, pct1, qadd, qsub];
  return { context: `vertauschen3 ${c.unit} ${fallacy ? "f" : "ok"}`, intro, steps: [s1, s2, s3] };
}
const vertBlock = (level: number, rng: Rng): Draft => (level === 1 ? vertL1(rng) : level === 2 ? vertL2(rng) : vertL3(rng));

export const k8bBed2: BlockDef[] = [
  { id: "bedingt-baum-tafel", levels: ALL, generate: btBlock },
  { id: "bedingt-sachtext", levels: ALL, generate: sachBlock },
  { id: "bedingt-vertauschen", levels: ALL, generate: vertBlock },
];
void [F0, retry, roundTo, sample, shuffle, tex, randInt, text];
