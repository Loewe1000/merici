// Klasse 11 · Kapitel 2.5 Parametervariation (Blöcke paramvar-*): a · f(x − b) + c für Potenz-, Wurzel-, Hyperbel-, Exponential-
// und Sinusfunktionen. Alle Zahlen kopfrechenfreundlich, kein Taschenrechner. Graphen als coord.graphs, Kärtchen, Punkte setzen
// (Ersatz für das Kurvenziehen, siehe Design), Regler ohne Zahlanzeige. Kurvenverlauf zwischen den Punkten wird nicht geprüft.

import { texNum } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, GridPointGap, Level, Mistake, Pt, Rng, SelectGap, SliderGap, WorkedLine } from "../types";
import {
  $, card, CARD, choice, CLS, coin, coord, DIRS, eqTex, FN, fnStr, ineq, mathC, mathOf, mk, num, pairMistakes, pick, randInt, retry, sample, sel,
  shuffle, step, termTex, text, val, wl, t, type Cls, type ClsId, type Draft, type Win,
} from "./util-k11-k2b";

const ALL: Level[] = [1, 2, 3];
const blk = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: ALL, generate });
export const W6: Win = { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
export const nz = (rng: Rng, lo: number, hi: number): number => retry(() => { const v = randInt(rng, lo, hi); return v === 0 ? null : v; });
export const REF = (cls: Cls) => ({ fn: fnStr(cls), dashed: true, color: "muted" as const });
/** Tex des Ausgangsterms f(x) = … */
export const fTex = (name: string, cls: Cls) => `${name}(x) = ${cls.core("x")}`;

export type Tm = { a: number; b: number; c: number };
export const dirIdx = (dx: number, dy: number) => (dy > 0 ? 0 : dy < 0 ? 1 : dx < 0 ? 2 : 3);

/** „um ☐ Einheiten nach ☐“ (Länge als Zahl, Richtung aus vier Wörtern – nie nur zwei, damit die Achse nichts verrät) */
export function shiftLine(prefix: string, len: number, dir: number, kind: "x" | "y", suffix = ".", rows?: { same: number; axis: number }): Content {
  const opp = kind === "x" ? (dir === 2 ? 3 : 2) : dir === 0 ? 1 : 0;
  const mistakes: NonNullable<SelectGap["mistakes"]> = [];
  for (let o = 0; o < 4; o++) {
    if (o === dir) continue;
    const sameAxis = o === opp;
    mistakes.push({
      option: o,
      message: kind === "x"
        ? sameAxis ? "Mach die Probe: Bei welchem x steht in der Klammer 0? Dort liegt jetzt der Punkt, der vorher bei x = 0 lag." : "Die Zahl steht in der Klammer beim x: Das verschiebt nach links oder rechts."
        : sameAxis ? "Wird zu jedem Funktionswert etwas addiert, werden die Werte größer: Der Graph wandert nach oben (Minus: nach unten)." : "Die Zahl steht außerhalb der Klammer: Die Funktionswerte ändern sich, der Graph wandert nach oben oder unten.",
      why: sameAxis ? "Die Richtung ist umgekehrt." : "Die Achsenrichtung stimmt nicht.",
      code: kind === "x" ? (sameAxis ? "verschiebung.x-vorzeichen" : "verschiebung.achse") : (sameAxis ? "verschiebung.y-vorzeichen" : "verschiebung.achse"),
      ...(rows ? { row: sameAxis ? rows.same : rows.axis, short: kind === "x" ? sameAxis ? "Mach die Probe: Der Klammerinhalt wird an der neuen Stelle 0." : "Die Zahl steht beim x in der Klammer." : sameAxis ? "Zum Funktionswert wird addiert: positives c hebt nach oben." : "Die Zahl steht außerhalb und verschiebt nach oben oder unten." } : {}),
    });
  }
  return text(prefix, num(len, { signed: true, mistakes: [mk(-len, "Die Richtung sagst du mit dem Wort, die Zahl ist nur die Länge der Verschiebung.", undefined, "verschiebung.minus")] }), " Einheiten nach ", sel(DIRS, dir, mistakes), suffix);
}

/** Zuordnen Gleichung ↔ Graph-Kärtchen (Ausgangsgraph gestrichelt) */
function eqMatch(rng: Rng, cls: Cls, list: Tm[], msg: (i: number) => string, cardWin: Win = W6): { content: Content; names: string[]; pos: number[]; cards: Content[] } {
  const names = shuffle(rng, FN).slice(0, list.length);
  const left = list.map((T, i) => $(eqTex(names[i], cls, T.a, T.b, T.c)));
  const pos = shuffle(rng, list.map((_, i) => i));
  const cards: Content[] = [];
  list.forEach((T, i) => { cards[pos[i]] = card([REF(cls), { fn: fnStr(cls, T.a, T.b, T.c) }], {}, cardWin); });
  return { content: { t: "match", left, right: list.map((_, i) => CARD[i]), answer: pos, rightCards: cards, mistakes: pairMistakes(pos, msg) }, names, pos, cards };
}

/** Verschiebung in Worten: „um 2 nach rechts und um 3 nach unten“ */
const shiftWords = (b: number, c: number) => [b !== 0 ? `um ${Math.abs(b)} nach ${b > 0 ? "rechts" : "links"}` : "", c !== 0 ? `um ${Math.abs(c)} nach ${c > 0 ? "oben" : "unten"}` : ""].filter(Boolean).join(" und ");

/** Lösungsweg zum Zuordnen: je Gleichung eine Zeile mit Begründung und dem passenden Kärtchen */
function workedMatch(cls: Cls, m: { names: string[]; pos: number[]; cards: Content[] }, list: Tm[], reason: (T: Tm) => string): WorkedLine[] {
  return [
    wl("Ausgangsgraph", "Der gestrichelte Graph auf jedem Kärtchen gehört zur Grundfunktion. Ich vergleiche den gesuchten Graphen damit.", `y = ${cls.core("x")}`),
    ...list.map((T, i) => ({
      ...wl(`Gleichung ${m.names[i]}`, `${reason(T)} Das passt zu Kärtchen ${CARD[m.pos[i]]}.`, eqTex(m.names[i], cls, T.a, T.b, T.c)),
      show: [m.cards[m.pos[i]]],
    })),
  ];
}

// ===========================================================================
// paramvar-verschiebung

const CLS_A: ClsId[] = ["x2", "x3", "x4", "sqrt", "h1", "h2"];
const CLS_B: ClsId[] = ["x2", "x3", "sqrt", "h1", "h2", "exp", "sin"];

function verschiebung(level: Level, rng: Rng): Draft {
  const cls = CLS[pick(rng, level === 3 ? CLS_B : CLS_A)];
  const [nf, ng] = sample(rng, FN, 2);
  if (level === 1) {
    const c = nz(rng, -4, 4);
    const others = sample(rng, [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((v) => v !== c), 2);
    const list = [c, ...others].map((cc) => ({ a: 1, b: 0, c: cc }));
    const m = eqMatch(rng, cls, list, () => "Vergleiche mit dem gestrichelten Ausgangsgraphen: Liegt der Graph höher oder tiefer, und um wie viele Kästchen?");
    return {
      steps: [
        step("Beschreibe die Verschiebung.", [
          mathC(fTex(nf, cls)), mathC(eqTex(ng, cls, 1, 0, c)),
          shiftLine(`Der Graph von ${ng} entsteht aus dem Graphen von ${nf} durch Verschiebung um `, Math.abs(c), dirIdx(0, c), "y", ".", { same: 0, axis: 0 }),
        ], `Außerhalb steht ${c > 0 ? "+" : "−"}${Math.abs(c)}. Wird das zu jedem Funktionswert addiert oder abgezogen?`,
        `${ng}(x) = ${nf}(x) ${c > 0 ? "+" : "−"} ${Math.abs(c)}: um ${Math.abs(c)} nach ${c > 0 ? "oben" : "unten"}`, [
          wl("Term", `Die Zahl ${c > 0 ? "+" : "−"}${Math.abs(c)} steht außerhalb, sie wird zu jedem Funktionswert ${c > 0 ? "addiert" : "subtrahiert"}.`),
          wl("Verschiebung", `Der Graph wird um ${Math.abs(c)} nach ${c > 0 ? "oben" : "unten"} verschoben.`),
        ]),
        step("Ordne jeder Gleichung ihren Graphen zu (gestrichelt: Ausgangsgraph).", [m.content],
          "Bei x = 0 liegt der gestrichelte Graph auf der y-Achse. Wo liegt der gesuchte Graph dort?", list.map((_, i) => `${m.names[i]} → ${CARD[m.pos[i]]}`).join(", "),
          workedMatch(cls, m, list, (T) => T.c === 0 ? "Außerhalb steht keine Zahl: Der Graph wird nicht verschoben und liegt auf dem gestrichelten Graphen." : `Die Zahl ${T.c > 0 ? "+" : "−"}${Math.abs(T.c)} steht außerhalb und wird zu jedem Funktionswert ${T.c > 0 ? "addiert" : "subtrahiert"}. Der Graph liegt um ${Math.abs(T.c)} ${T.c > 0 ? "höher" : "tiefer"} als der gestrichelte.`)),
      ],
    };
  }
  if (level === 2) {
    const b = nz(rng, -4, 4);
    const others = sample(rng, [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((v) => v !== b), 2);
    const list = [b, ...others].map((bb) => ({ a: 1, b: bb, c: 0 }));
    const m = eqMatch(rng, cls, list, () => "Setze den Klammerinhalt gleich 0: Dort liegt der Punkt, der beim gestrichelten Graphen bei x = 0 liegt.");
    return {
      steps: [
        step("Beschreibe die Verschiebung.", [
          mathC(fTex(nf, cls)), mathC(eqTex(ng, cls, 1, b, 0)),
          shiftLine(`Der Graph von ${ng} entsteht aus dem Graphen von ${nf} durch Verschiebung um `, Math.abs(b), dirIdx(b, 0), "x", ".", { same: 0, axis: 1 }),
        ], `In der Klammer steht x ${b > 0 ? "−" : "+"} ${Math.abs(b)}. Bei welchem x wird sie 0?`,
        `${ng}(x) = ${nf}(x ${b > 0 ? "−" : "+"} ${Math.abs(b)}): um ${Math.abs(b)} nach ${b > 0 ? "rechts" : "links"}`, [
          wl("Probe", `x ${b > 0 ? "−" : "+"} ${Math.abs(b)} = 0 gilt bei x = ${t(b)}.`),
          wl("Verschiebung", `Was ${nf} bei x = 0 tut, tut ${ng} bei x = ${t(b)}: um ${Math.abs(b)} nach ${b > 0 ? "rechts" : "links"}.`),
        ]),
        step("Ordne jeder Gleichung ihren Graphen zu (gestrichelt: Ausgangsgraph).", [m.content],
          `Die Klammer x ${b > 0 ? "−" : "+"} ${Math.abs(b)} wird bei einem x 0. Welches Kästchen hat dort seinen Startpunkt?`, list.map((_, i) => `${m.names[i]} → ${CARD[m.pos[i]]}`).join(", "),
          workedMatch(cls, m, list, (T) => T.b === 0 ? "In der Klammer steht nur x: Der Graph wird nicht verschoben und liegt auf dem gestrichelten Graphen." : `Der Klammerinhalt x ${T.b > 0 ? "−" : "+"} ${Math.abs(T.b)} ist 0 bei x = ${t(T.b)}. Was beim gestrichelten Graphen bei x = 0 passiert (Start, Scheitel bzw. Pol), passiert hier bei x = ${t(T.b)}: Der Graph ist um ${Math.abs(T.b)} nach ${T.b > 0 ? "rechts" : "links"} verschoben.`)),
      ],
    };
  }
  // Stufe 3: beide Richtungen
  const lim = cls.kind === "sin" ? 2 : cls.kind === "exp" ? 3 : 4;
  const b = nz(rng, -lim, lim), c = nz(rng, -4, 4);
  const list: Tm[] = [{ a: 1, b, c }, { a: 1, b: -b, c }, { a: 1, b, c: -c }];
  const m = eqMatch(rng, cls, list, (i) => (i === 0 ? "Prüfe Richtung in x und in y einzeln." : "Prüfe beide Richtungen einzeln: Klammerinhalt gleich 0 (x-Richtung), Zahl außerhalb (y-Richtung)."));
  return {
    steps: [
      step("Wie wird der Graph in x-Richtung verschoben?", [
        mathC(fTex(nf, cls)), mathC(eqTex(ng, cls, 1, b, c)),
        shiftLine(`${ng} entsteht aus ${nf} durch Verschiebung in x-Richtung um `, Math.abs(b), dirIdx(b, 0), "x"),
      ], `In der Klammer steht x ${b > 0 ? "−" : "+"} ${Math.abs(b)}. Bei welchem x wird sie 0?`, `x ${b > 0 ? "−" : "+"} ${Math.abs(b)}: um ${Math.abs(b)} nach ${b > 0 ? "rechts" : "links"}`, [
        wl("Klammer ansehen", `In der Klammer steht x ${b > 0 ? "−" : "+"} ${Math.abs(b)}. Sie beschreibt die Verschiebung in x-Richtung.`, eqTex(ng, cls, 1, b, c)),
        wl("Probe", `Der Klammerinhalt ist 0 bei x = ${t(b)}. Was ${nf} bei x = 0 tut, tut ${ng} bei x = ${t(b)}.`, `x ${b > 0 ? "-" : "+"} ${Math.abs(b)} = 0 \\;\\Rightarrow\\; x = ${texNum(b)}`),
        wl("Verschiebung", `Der Graph wandert um ${Math.abs(b)} nach ${b > 0 ? "rechts" : "links"}.`),
      ]),
      step("Wie wird der Graph in y-Richtung verschoben?", [
        mathC(eqTex(ng, cls, 1, b, c)),
        shiftLine(`${ng} entsteht aus ${nf} durch Verschiebung in y-Richtung um `, Math.abs(c), dirIdx(0, c), "y"),
      ], `Außerhalb der Klammer steht ${c > 0 ? "+" : "−"}${Math.abs(c)}. Wohin verschiebt das den Graphen?`, `${c > 0 ? "+" : "−"}${Math.abs(c)}: um ${Math.abs(c)} nach ${c > 0 ? "oben" : "unten"}`, [
        wl("Zahl außerhalb", `Außerhalb der Klammer steht ${c > 0 ? "+" : "−"}${Math.abs(c)}. Sie wird zu jedem Funktionswert ${c > 0 ? "addiert" : "subtrahiert"}.`, eqTex(ng, cls, 1, b, c)),
        wl("Wirkung", `Alle Funktionswerte werden um ${Math.abs(c)} ${c > 0 ? "größer" : "kleiner"}. Der Graph wandert um ${Math.abs(c)} nach ${c > 0 ? "oben" : "unten"}.`),
      ]),
      step("Ordne jeder Gleichung ihren Graphen zu (gestrichelt: Ausgangsgraph).", [m.content],
        `Klammer und Zahl außerhalb: ${Math.abs(b)} in x-Richtung, ${Math.abs(c)} in y-Richtung. Welches Kästchen passt?`, list.map((_, i) => `${m.names[i]} → ${CARD[m.pos[i]]}`).join(", "),
        workedMatch(cls, m, list, (T) => `Klammer: x ${T.b > 0 ? "−" : "+"} ${Math.abs(T.b)} gibt die Verschiebung ${T.b > 0 ? "nach rechts" : "nach links"} um ${Math.abs(T.b)}; die Zahl ${T.c > 0 ? "+" : "−"}${Math.abs(T.c)} außerhalb gibt die Verschiebung ${T.c > 0 ? "nach oben" : "nach unten"} um ${Math.abs(T.c)}. Zusammen: ${shiftWords(T.b, T.c)}.`)),
    ],
  };
}

// ===========================================================================
// paramvar-streckung-spiegelung

const AKLASSEN: ClsId[] = ["x2", "x3", "sqrt", "h1"];
const STRECK = ["in $y$-Richtung gestreckt", "in $y$-Richtung gestaucht", "an der $x$-Achse gespiegelt", "nach oben verschoben"];

function streckung(level: Level, rng: Rng): Draft {
  const [nf, ng] = sample(rng, FN, 2);
  if (level === 1) {
    const cls = CLS[pick(rng, AKLASSEN)];
    const a = pick(rng, [2, 3, 4, 0.5, 0.25]);
    const right = a > 1 ? 0 : 1;
    // zwei Kärtchen: eine Streckung und eine Stauchung (bei 150 px sicher unterscheidbar)
    const other = a > 1 ? pick(rng, [0.5, 0.25]) : pick(rng, [2, 3, 4]);
    const list = [a, other].map((aa) => ({ a: aa, b: 0, c: 0 }));
    const m = eqMatch(rng, cls, list, () => "Vergleiche bei x = 1: Der gestrichelte Graph hat dort den Wert f(1). Wie hoch liegt der gesuchte Graph?", { xMin: -4, xMax: 4, yMin: -4, yMax: 4 });
    const wrongMsgs = [
      "Denk an den Faktor: Er ist kleiner als 1 (Stauchung) oder größer als 1 (Streckung).",
      "Ein positiver Faktor spiegelt nicht.",
      "Der Faktor steht vor dem Funktionsterm, nichts wird addiert.",
    ];
    return {
      steps: [
        step("Beschreibe die Wirkung des Faktors.", [
          mathC(fTex(nf, cls)), mathC(eqTex(ng, cls, a, 0, 0)),
          text(`Der Graph von ${ng} entsteht aus dem Graphen von ${nf}: `, sel(STRECK, right, STRECK.map((_, o) => o).filter((o) => o !== right).map((o) => ({ option: o, message: o === (right === 0 ? 1 : 0) ? `Ist der Faktor ${t(a)} größer oder kleiner als 1?` : wrongMsgs[o === 2 ? 1 : 2] })))),
        ], `Der Faktor ist ${t(a)}. Wird jeder Funktionswert größer oder kleiner?`, `Faktor ${t(a)} ${a > 1 ? "> 1: gestreckt" : "< 1: gestaucht"}`, [
          wl("Faktor", `a = ${t(a)} ${a > 1 ? "> 1" : "< 1"}`),
          wl("Wirkung", a > 1 ? "Jeder Funktionswert wird größer: Der Graph wird in y-Richtung gestreckt." : "Jeder Funktionswert wird kleiner: Der Graph wird in y-Richtung gestaucht."),
        ]),
        step("Ordne jeder Gleichung ihren Graphen zu (gestrichelt: Ausgangsgraph).", [m.content],
          "Wie hoch liegt der Graph bei x = 1 im Vergleich zum gestrichelten?", list.map((_, i) => `${m.names[i]} → ${CARD[m.pos[i]]}`).join(", "),
          workedMatch(cls, m, list, (T) => `Bei x = 1 hat der gestrichelte Graph den Wert 1. Hier ist der Wert ${t(T.a)} · 1 = ${t(T.a)}. Das ist ${T.a > 1 ? `${t(T.a)}-mal so hoch (Streckung)` : `nur ${t(T.a)}-mal so hoch (Stauchung)`} wie beim gestrichelten Graphen.`)),
      ],
    };
  }
  if (level === 2) {
    const cls = CLS[pick(rng, ["x2", "x3", "sqrt", "h1", "h2"] as ClsId[])];
    const pool = [-3, -2, -1, -0.5, 0.5, 2, 3, -0.25, 0.25];
    const a = pick(rng, [-3, -2, -1, -0.5, -0.25, 0.25, 0.5, 2, 3]);
    const list = retry(() => {
      const o = sample(rng, pool.filter((v) => v !== a), 2);
      const all = [a, ...o];
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        const same = all[i] * all[j] > 0;
        if (same ? Math.max(Math.abs(all[i]), Math.abs(all[j])) / Math.min(Math.abs(all[i]), Math.abs(all[j])) < 2.5 : Math.abs(all[i] - all[j]) < 1.5) return null;
      }
      return all.map((aa) => ({ a: aa, b: 0, c: 0 }));
    });
    const m = eqMatch(rng, cls, list, () => "Liegt der Graph oberhalb oder unterhalb der x-Achse? Und höher oder tiefer als der gestrichelte?", { xMin: -4, xMax: 4, yMin: -4, yMax: 4 });
    const mirrored = a < 0;
    const fac = Math.abs(a);
    const s1 = mirrored ? 0 : 1;
    const s2 = fac > 1 ? 0 : fac < 1 ? 1 : 2;
    return {
      steps: [
        step("Beschreibe die Wirkung von a.", [
          mathC(fTex(nf, cls)), mathC(eqTex(ng, cls, a, 0, 0)),
          text(`Der Graph von ${ng} entsteht aus dem Graphen von ${nf}. Er wird an der x-Achse `,
            sel(["gespiegelt", "nicht gespiegelt"], s1, [{ option: s1 === 0 ? 1 : 0, message: mirrored ? "Ein negatives a spiegelt an der x-Achse." : "Ein positives a spiegelt nicht.", code: "a.spiegel" }]),
            " und in y-Richtung ",
            sel(["gestreckt", "gestaucht", "nicht verändert"], s2, [0, 1, 2].filter((o) => o !== s2).map((o) => ({ option: o, message: o === 2 ? `Der Betrag von a ist ${t(fac)}, nicht 1.` : fac === 1 ? "Der Betrag von a ist 1: Nur die Spiegelung verändert den Graphen." : `Ist der Betrag von a (${t(fac)}) größer oder kleiner als 1?`, code: "a.streckung" }))), "."),
        ], `a = ${t(a)}: Was sagt das Vorzeichen über die Spiegelung, was der Betrag über Streckung oder Stauchung?`,
        `a = ${t(a)}: ${mirrored ? "gespiegelt" : "nicht gespiegelt"}, ${fac > 1 ? "gestreckt" : fac < 1 ? "gestaucht" : "nicht verändert"}`, [
          wl("Vorzeichen", `a ${mirrored ? "< 0: Spiegelung an der x-Achse" : "> 0: keine Spiegelung"}`),
          wl("Betrag", `|a| = ${t(fac)}${fac > 1 ? " > 1: Streckung" : fac < 1 ? " < 1: Stauchung" : ": keine Streckung"}`),
        ]),
        step("Ordne jeder Gleichung ihren Graphen zu (gestrichelt: Ausgangsgraph).", [m.content],
          "Vergleiche bei x = 1: Liegt der Graph oberhalb oder unterhalb der x-Achse? Wie weit entfernt vom gestrichelten?", list.map((_, i) => `${m.names[i]} → ${CARD[m.pos[i]]}`).join(", "),
          workedMatch(cls, m, list, (T) => `Bei x = 1 hat der gestrichelte Graph den Wert 1, hier ist der Wert ${t(T.a)}. ${T.a < 0 ? "Das Vorzeichen ist negativ: Der Graph ist an der x-Achse gespiegelt und liegt dort unten, wo der gestrichelte oben liegt. " : "Das Vorzeichen ist positiv: keine Spiegelung. "}${Math.abs(T.a) > 1 ? `Der Betrag ${t(Math.abs(T.a))} ist größer als 1: gestreckt.` : Math.abs(T.a) < 1 ? `Der Betrag ${t(Math.abs(T.a))} ist kleiner als 1: gestaucht.` : "Der Betrag ist 1: keine Streckung."}`)),
      ],
    };
  }
  // Stufe 3: Wirkung auf Nullstellen, Asymptoten, Punkte
  const cid = pick(rng, ["x2", "x3", "sqrt", "h1", "h2", "exp"] as ClsId[]);
  const cls = CLS[cid];
  const hasZero = cls.kind === "pow" || cls.kind === "root" || cls.kind === "sin";
  const a = pick(rng, [-3, -2, -1.5, -0.5, -0.25, 0.25, 0.5, 1.5, 2, 3]);
  const u0 = pick(rng, cid === "sqrt" ? [1, 4, 9] : cls.kind === "exp" ? [1, 2, 3] : cls.kind === "hyper" ? [1, 2, -1, -2] : cls.kind === "sin" ? [0] : [1, 2, -1, -2]);
  const f0 = cls.ev(u0);
  const gu = a * f0;
  const win: Win = cls.kind === "sin" ? { xMin: -6, xMax: 6, yMin: -4, yMax: 4 } : { xMin: -4, xMax: 4, yMin: -4, yMax: 4 };
  const figure = coord(win, { graphs: [{ fn: fnStr(cls), dashed: true, color: "muted", label: nf }, { fn: fnStr(cls, a, 0, 0), label: ng }] });
  const statements: { text: string; ok: boolean }[] = [
    { text: "Die x-Koordinaten der Punkte bleiben gleich.", ok: true },
    { text: "Die y-Koordinaten der Punkte bleiben gleich.", ok: false },
    { text: "Der ganze Graph wird nach oben verschoben.", ok: false },
    { text: "Der Graph wird an der x-Achse gespiegelt.", ok: a < 0 },
    { text: "Der Graph wird an der y-Achse gespiegelt.", ok: false },
    { text: "Der Graph wird in y-Richtung gestreckt.", ok: Math.abs(a) > 1 },
    ...(hasZero ? [{ text: "Die Nullstellen bleiben erhalten.", ok: true }, { text: "Die Nullstellen wandern nach links oder rechts.", ok: false }] : [{ text: "Die Asymptoten bleiben erhalten.", ok: true }, { text: "Die Asymptoten wandern nach oben oder unten.", ok: false }]),
  ];
  const picked = retry(() => {
    const ss = sample(rng, statements, 5);
    const k = ss.filter((x) => x.ok).length;
    return k >= 1 && k <= 3 ? ss : null;
  });
  const answer = picked.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0);
  const whyFalse: Record<string, string> = {
    "Die y-Koordinaten der Punkte bleiben gleich.": "Jeder Funktionswert wird mit a multipliziert – die y-Koordinaten ändern sich.",
    "Der ganze Graph wird nach oben verschoben.": "Verschoben wird nur durch Addieren einer Zahl. Hier wird multipliziert.",
    "Der Graph wird an der y-Achse gespiegelt.": "Eine Spiegelung an der y-Achse würde x durch −x ersetzen. Hier steht der Faktor vor der Funktion.",
    "Die Nullstellen wandern nach links oder rechts.": "Wo f(x) = 0 ist, ist auch a · f(x) = 0: Die Nullstellen bleiben.",
    "Die Asymptoten wandern nach oben oder unten.": "Die Asymptote y = 0 wird mit a multipliziert und bleibt y = 0, die senkrechte Asymptote bleibt ebenfalls.",
  };
  const multi: Extract<Content, { t: "choice" }> = {
    t: "choice", options: picked.map((x) => x.text), answer, multiple: true,
    mistakes: picked.map((x, i) => (x.ok ? { option: i, message: x.text === "Die x-Koordinaten der Punkte bleiben gleich." ? "Die x-Stellen ändern sich nicht: Nur die Funktionswerte werden mit a multipliziert." : "Stimmt: Diese Aussage solltest du mitwählen." } : { option: i, message: whyFalse[x.text] ?? (a < 0 ? "Achte auf das Vorzeichen von a." : "Achte auf den Betrag von a.") })),
  };
  const truths = picked.filter((x) => x.ok).map((x) => x.text);
  return {
    steps: [
      step(`Berechne ${ng}(${t(u0)}).`, [
        mathC(`${nf}(x) = ${cls.core("x")} \\qquad ${ng}(x) = ${termTex(cls, a, 0, 0)}`),
        text(`${nf}(${t(u0)}) = ${t(f0)}, also ${ng}(${t(u0)}) = `, num(gu, { mistakes: [mk(f0, "Den Faktor a nicht vergessen: Jeder Funktionswert wird mit a multipliziert.", "Du hast den Faktor a nicht mitgenommen.", "a.vergessen"), mk(f0 + a, "a wird multipliziert, nicht addiert.", "Du hast a addiert.", "a.addiert")] })),
      ], `Der Faktor a steht vor ${nf}(x). Was wird aus dem Funktionswert ${nf}(${t(u0)}) = ${t(f0)}?`, `${ng}(${t(u0)}) = ${t(a)} · ${f0 < 0 ? `(${t(f0)})` : t(f0)} = ${t(gu)}`, [
        wl("Funktionswert von f", `Zuerst berechne ich den Wert der Ausgangsfunktion an der Stelle ${t(u0)}.`, `${nf}(${texNum(u0)}) = ${texNum(f0)}`),
        wl("Mit a multiplizieren", `Der Funktionswert von ${ng} ist der Wert von ${nf} mal a = ${t(a)}. Die Stelle ${t(u0)} bleibt dieselbe, nur der y-Wert ändert sich.`, `${ng}(${texNum(u0)}) = ${texNum(a)} \\cdot ${f0 < 0 ? `(${texNum(f0)})` : texNum(f0)}`),
        wl("Ergebnis", `${ng}(${t(u0)}) = ${t(gu)}`, `${texNum(a)} \\cdot ${f0 < 0 ? `(${texNum(f0)})` : texNum(f0)} = ${texNum(gu)}`),
      ]),
      step("Wähle alle richtigen Aussagen.", [figure, multi], `Setze x = ${t(u0)} in ${nf}(x) und in ${ng}(x) ein: Welche Koordinate bleibt gleich, welche ändert sich?`, truths.join(" · "), [
        wl("Wirkung von a", "Jeder Funktionswert wird mit a multipliziert; die x-Stellen bleiben."),
        ...truths.map((x) => wl("Richtig", x)),
      ]),
    ],
  };
}

// ===========================================================================
// paramvar-term-aus-beschreibung

const DESC_CLS: ClsId[] = ["x2", "x3", "x4", "sqrt", "h1", "exp", "sin"];
const STEP2_W: Partial<Record<ClsId, number[]>> = { x2: [1, 2, 3, -1, -2, -3], x3: [1, 2, -1, -2], x4: [1, 2, -1, -2], sqrt: [1, 4, 9], h1: [1, 2, -1, -2, 4], exp: [0, 1, 2, 3, -1] };

function beschreibung(level: Level, rng: Rng): Draft {
  const cls = CLS[pick(rng, level === 1 ? ["x2", "x3", "x4", "sqrt", "h1"] as ClsId[] : DESC_CLS)];
  const [nf, ng] = sample(rng, FN, 2);
  const limB = cls.kind === "sin" ? 3 : 4;
  let T: Tm;
  if (level === 1) {
    const which = pick(rng, ["a", "b", "c"] as const);
    T = which === "a" ? { a: pick(rng, [2, 3, 4, 0.5, -1]), b: 0, c: 0 } : which === "b" ? { a: 1, b: nz(rng, -limB, limB), c: 0 } : { a: 1, b: 0, c: nz(rng, -4, 4) };
  } else if (level === 2) {
    const pairs: string[] = pick(rng, [["a", "b"], ["a", "c"], ["b", "c"]]);
    T = { a: 1, b: 0, c: 0 };
    if (pairs.includes("a")) T.a = pick(rng, [2, 3, 0.5, -1, -2]);
    if (pairs.includes("b")) T.b = nz(rng, -limB, limB);
    if (pairs.includes("c")) T.c = nz(rng, -4, 4);
  } else {
    T = { a: pick(rng, [-1, -2, -0.5, -3, 0.5, 2, 3]), b: nz(rng, -limB, limB), c: nz(rng, -4, 4) };
  }
  const phrases: string[] = [];
  if (T.a !== 1) {
    const f = Math.abs(T.a);
    const mirror = T.a < 0;
    const stretch = f === 1 ? "" : f > 1 ? `mit dem Faktor ${t(f)} gestreckt` : `mit dem Faktor ${t(f)} gestaucht`;
    phrases.push(mirror ? (stretch ? `an der x-Achse gespiegelt und ${stretch}` : "an der x-Achse gespiegelt") : stretch);
  }
  if (T.b !== 0) phrases.push(`um ${Math.abs(T.b)} nach ${T.b > 0 ? "rechts" : "links"} verschoben`);
  if (T.c !== 0) phrases.push(`um ${Math.abs(T.c)} nach ${T.c > 0 ? "oben" : "unten"} verschoben`);
  const sentence = `Der Graph von ${ng} entsteht aus dem Graphen von ${nf}: ${phrases.length === 1 ? phrases[0] : `${phrases.slice(0, -1).join(", ")} und ${phrases[phrases.length - 1]}`}.`;
  const aM: Mistake[] = [];
  if (T.a !== 1) {
    aM.push(mk(-T.a, T.a < 0 ? "Gespiegelt an der x-Achse heißt: Der Faktor ist negativ." : "Ein Faktor größer als 0 spiegelt nicht.", undefined, "a.vorzeichen"));
    if (Math.abs(T.a) !== 1 && Math.abs(1 / T.a * 100 - Math.round(1 / T.a * 100)) < 1e-9) aM.push(mk(1 / T.a, Math.abs(T.a) > 1 ? "Strecken heißt: Der Faktor ist größer als 1." : "Stauchen heißt: Der Faktor liegt zwischen 0 und 1.", undefined, "a.kehrwert"));
  }
  const bM: Mistake[] = T.b !== 0 ? [mk(-T.b, T.b > 0 ? "In x − b bedeutet eine Verschiebung nach rechts ein positives b." : `In x − b bedeutet eine Verschiebung nach links ein negatives b: x + ${Math.abs(T.b)} ist dasselbe wie x − (${t(T.b)}).`, undefined, "b.vorzeichen")] : [];
  const cM: Mistake[] = T.c !== 0 ? [mk(-T.c, "Nach oben ist positiv, nach unten negativ.", undefined, "c.vorzeichen")] : [];
  if (T.b !== 0 && T.c !== 0) { bM.push(mk(T.c, "Das ist die Verschiebung in y-Richtung. Die Klammer beschreibt die x-Richtung.", undefined, "bc.vertauscht")); cM.push(mk(T.b, "Das ist die Verschiebung in x-Richtung. Die Zahl außerhalb beschreibt die y-Richtung.", undefined, "bc.vertauscht")); }
  const fb = mathOf([`${ng}(x) = `, num(T.a, { mistakes: aM }), `\\cdot ${nf}(x - `, num(T.b, { mistakes: bM }), ") + ", num(T.c, { mistakes: cM })]);
  const steps = [
    step("Bilde den Funktionsterm.", [mathC(fTex(nf, cls)), text(sentence), fb],
      `Die Lücken in ${ng}(x) = ☐ · ${nf}(x − ☐) + ☐ heißen Faktor, Klammer, Ende. Zu welcher Lücke passt „${phrases[0]}“?`,
      `$${eqTex(ng, cls, T.a, T.b, T.c)}$: a = ${t(T.a)}, b = ${t(T.b)}, c = ${t(T.c)}`, [
        wl("Faktor a", T.a === 1 ? "Keine Streckung, keine Spiegelung: a = 1." : `a = ${t(T.a)}`),
        wl("Verschiebung b", T.b === 0 ? "Keine Verschiebung in x-Richtung: b = 0." : `${T.b > 0 ? "Nach rechts" : "Nach links"} um ${Math.abs(T.b)}: x − (${t(T.b)}), also b = ${t(T.b)}.`),
        wl("Verschiebung c", T.c === 0 ? "Keine Verschiebung in y-Richtung: c = 0." : `${T.c > 0 ? "Nach oben" : "Nach unten"} um ${Math.abs(T.c)}: c = ${t(T.c)}.`),
      ]),
  ];
  const ws = STEP2_W[cls.id];
  if (level >= 2 && cls.kind === "sin") {
    const mx = Math.abs(T.a) + T.c;
    steps.push({ ...step("Bestimme den größten Funktionswert von g.", [mathC(eqTex(ng, cls, T.a, T.b, T.c)), text("Größter Funktionswert: ", num(mx, { mistakes: [mk(T.c, "Der Sinus selbst wird noch mit a multipliziert – und dann kommt c dazu.", undefined, "max.nur-c"), mk(T.a + T.c, T.a < 0 ? "Bei negativem a ist der größte Wert nicht a + c: Der Sinus hat auch negative Werte." : "Der Sinus hat höchstens den Wert 1.", undefined, "max.vorzeichen")].filter((m) => m.value !== mx) }))],
      "Der Sinus liegt zwischen −1 und 1. Welcher Wert ergibt nach a · sin(…) + c den größten Wert?", `Größter Wert: |a| + c = ${t(Math.abs(T.a))} ${T.c < 0 ? "−" : "+"} ${t(Math.abs(T.c))} = ${t(mx)}`, [
      wl("Wertebereich des Sinus", "Der Sinus liegt immer zwischen −1 und 1. Die Verschiebung in x-Richtung (b) ändert die Werte nicht."),
      wl("Wirkung von a", T.a > 0 ? `a = ${t(T.a)} ist positiv: Der größte Wert von a · sin(…) ist a · 1 = ${t(T.a)}.` : `a = ${t(T.a)} ist negativ: Der größte Wert von a · sin(…) entsteht bei sin = −1 und ist ${t(T.a)} · (−1) = ${t(-T.a)}.`, T.a > 0 ? `${texNum(T.a)} \\cdot 1 = ${texNum(T.a)}` : `${texNum(T.a)} \\cdot (-1) = ${texNum(-T.a)}`),
      wl("Verschiebung c", `Jetzt wird noch c = ${t(T.c)} addiert.`, `${texNum(Math.abs(T.a))} ${T.c < 0 ? "-" : "+"} ${texNum(Math.abs(T.c))} = ${texNum(mx)}`),
      wl("Ergebnis", `Der größte Funktionswert von ${ng} ist ${t(mx)}.`),
    ]), ...(T.c !== 0 ? { hintRetry: T.a > 0 ? `Bei positivem a ist der größte Wert von a · sin(…) gleich a = ${t(T.a)}. Welcher Wert kommt mit c = ${t(T.c)} heraus?` : `Bei negativem a ist der größte Wert von a · sin(…) gleich |a| = ${t(Math.abs(T.a))}. Welcher Wert kommt mit c = ${t(T.c)} heraus?` } : {}) });
  }
  if (level >= 2 && ws) {
    const w = pick(rng, ws);
    const u0 = T.b + w;
    const y = T.a * cls.ev(w) + T.c;
    steps.push({ ...step(`Berechne ${ng}(${t(u0)}).`, [mathC(eqTex(ng, cls, T.a, T.b, T.c)), text(`${ng}(${t(u0)}) = `, num(y, { mistakes: [
      mk(T.a * cls.ev(u0) + T.c, "Erst den Klammerinhalt x − b ausrechnen, dann die Funktion anwenden.", "Du hast x statt x − b in die Funktion eingesetzt.", "einsetzen.klammer"),
      mk(cls.ev(w), "Der Faktor a und die Zahl c gehören auch zum Ergebnis.", "Du hast nur f ausgewertet.", "einsetzen.nur-f"),
    ] }))], `Wie groß ist der Klammerinhalt ${t(u0)} ${T.b > 0 ? "−" : "+"} ${Math.abs(T.b)}?`, `${ng}(${t(u0)}) = ${t(T.a)} · ${nf}(${t(w)}) ${T.c < 0 ? "−" : "+"} ${Math.abs(T.c)} = ${t(y)}`, [
      wl("Klammerinhalt", `Zuerst setze ich ${t(u0)} in die Klammer x ${T.b > 0 ? "−" : "+"} ${Math.abs(T.b)} ein.`, `${texNum(u0)} ${T.b > 0 ? "-" : "+"} ${Math.abs(T.b)} = ${texNum(w)}`),
      wl("Funktion anwenden", `Mit dem Klammerinhalt ${t(w)} berechne ich den Wert der Grundfunktion: ${nf}(${t(w)}) = ${t(cls.ev(w))}.`, `${nf}(${texNum(w)}) = ${texNum(cls.ev(w))}`),
      wl("Mit a multiplizieren", `Dieser Wert wird mit a = ${t(T.a)} multipliziert.`, `${texNum(T.a)} \\cdot ${cls.ev(w) < 0 ? `(${texNum(cls.ev(w))})` : texNum(cls.ev(w))} = ${texNum(T.a * cls.ev(w))}`),
      wl("c addieren", `Am Ende wird c = ${t(T.c)} addiert.`, `${texNum(T.a * cls.ev(w))} ${T.c < 0 ? "-" : "+"} ${texNum(Math.abs(T.c))} = ${texNum(y)}`),
      wl("Ergebnis", `${ng}(${t(u0)}) = ${t(y)}`),
    ]), ...(T.b !== 0 && t(w) !== t(y) ? { hintRetry: `Setze ${t(u0)} zuerst in die Klammer ein: ${t(u0)} ${T.b > 0 ? "−" : "+"} ${Math.abs(T.b)} = ${t(w)}. Mit dieser Zahl gehst du dann in ${nf}.` } : {}) });
  }
  return { steps };
}

export const paramBlocksA: BlockDef[] = [
  blk("paramvar-verschiebung", verschiebung),
  blk("paramvar-streckung-spiegelung", streckung),
  blk("paramvar-term-aus-beschreibung", beschreibung),
];
void coin; void ineq; void choice; void val; void pick; void shuffle; void coord; void sel; void mathOf; void mathC; void sample; void card; void CARD; void pairMistakes; void wl;
export type { GridPointGap, Pt, SliderGap };
