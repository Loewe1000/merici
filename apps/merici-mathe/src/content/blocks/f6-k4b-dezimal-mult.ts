// Klasse 6 · Kapitel 4 (4.5–4.9): Kommaverschiebung, Dezimalzahlen multiplizieren und dividieren,
// Rechnen mit Brüchen und Dezimalzahlen, Ausmultiplizieren und Ausklammern.
// Siehe docs/AUFGABEN-LEITFADEN.md.
//
// Alles wird ganzzahlig gerechnet: Dezimalzahlen als Dec (ganze Zahl + Nachkommastellen), Termwerte als
// gekürzte Brüche (Q). bruchdez-rechenbaum: Baum als Zeichnung, Lücken darunter (über Buchstaben zugeordnet).

import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, NumberGap, Pt, Rng, SelectGap, Step, Task, WorkedLine } from "../types";
import { D, P10, cmpDec, digitOf, fd, fmt, fr, gcd, norm, val, type Dec } from "./util-k7b";
import { mulSchema } from "./util-k2b";
import { mulBuildV } from "./util-k2b-mul";
import { LATTICE_DIAG, LATTICE_INTRO, latticeSchema, latticeWorked } from "./util-k2b-lattice";
import { byMethod, useMethod } from "@schule/luecken/src/content/methods";
import { fracGap, notFullyReduced } from "./util-k7a";
import {
  addD, commaMistakes, dec, decDivBuild, divD, eqD, euro, joinParts, mk, mulD, ngap, pick, places, q, qAdd, qCmp, qD, qDec,
  qDiv, qEq, qGap, qIsInt, qMul, qSub, qText, randInt, rDec, shift, shuffle, subD, tD, tF, tN, tOp, tPar, tQ, text,
  type Op, type Q, type Tm,
} from "./util-f6-k4b";
import { completeF6Blocks } from "./util-f6-explain";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { rectangle } from "@schule/luecken/src/content/sketchkit";
import type { MapScene } from "../types";

type Draft = Omit<Task, "blockId" | "level" | "key">;

const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });
const block = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });
const sel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });
const chance = (rng: Rng, p: number) => rng() < p;
/** Auswahllücke, bei der jede falsche Wahl dieselbe gezielte Rückmeldung bekommt (die die richtige Wahl nicht nennt) */
const selMsg = (options: string[], answer: number, message: string): SelectGap => ({ ...sel(options, answer), mistakes: options.map((_, option) => option).filter((o) => o !== answer).map((option) => ({ option, message })) });

/** Einfachauswahl, gemischt */
function choice(rng: Rng, correct: string, wrong: string[]): Content {
  const unique = [...new Set(wrong)].filter((w) => w !== correct);
  const options = shuffle(rng, [correct, ...unique]);
  return { t: "choice", options, answer: [options.indexOf(correct)] };
}
/** Einfachauswahl mit fester Reihenfolge */
const fixedChoice = (options: string[], answer: number): Content => ({ t: "choice", options, answer: [answer] });
/** Mehrfachauswahl, gemischt (Anzahl der richtigen wird nicht verraten) */
function multi(rng: Rng, items: { s: string; ok: boolean }[]): Content {
  const options = shuffle(rng, items);
  return { t: "choice", options: options.map((o) => o.s), answer: options.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0), multiple: true };
}

const NAMES = ["Lea", "Tim", "Mia", "Ole", "Emma", "Finn", "Hanna", "Jonas", "Mila", "Paul", "Ida", "Noah", "Lina", "Ben", "Frieda", "Mats", "Aylin", "Luis", "Zoe", "Karl"];
const CMP = ["<", "=", ">"];
const cmpIdx = (c: number) => (c < 0 ? 0 : c === 0 ? 1 : 2);

/** Zehnerpotenz als Text: 10, 100, 1000, 10 000 */
const PT = (k: number) => fmt(P10(k));
const STELLEN = ["0 Stellen", "1 Stelle", "2 Stellen", "3 Stellen", "4 Stellen", "5 Stellen", "6 Stellen"];
const NULLEN = ["keine Null", "eine Null", "zwei Nullen", "drei Nullen", "vier Nullen", "fünf Nullen", "sechs Nullen"];

/** k verschiedene Werte über einen Generator (Abbruch nach 200 Versuchen) */
function distinct<T>(count: number, make: (i: number) => T, key: (t: T) => string): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < 400; tries++) {
    const item = make(out.length);
    const k = key(item);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
}

/** Skizze oben beschneiden (Koordinaten wachsen nach oben): weniger leerer Rand über einem Rechteck ohne Beschriftung oben */
const cropTop = <T extends { height: number }>(sk: T, by: number): T => ({ ...sk, height: sk.height - by });

// ===========================================================================
// 4.5 Kommaverschiebung bei Dezimalzahlen
// ===========================================================================

const PV_NAME: Record<number, string> = { 5: "HT", 4: "ZT", 3: "T", 2: "H", 1: "Z", 0: "E", [-1]: "z", [-2]: "h", [-3]: "t", [-4]: "zt", [-5]: "ht" };
const intLen = (x: Dec) => Math.max(1, String(Math.floor(val(x))).length);

/**
 * Stellenwerttafel mit zwei Zeilen: oben x (gezeigt), unten y – jede Spalte der unteren Zeile ist ein Feld
 * (links und rechts je eine Spalte mehr als nötig). Stellen vor der ersten Ziffer müssen leer bleiben (blank),
 * Stellen hinter der letzten Nachkommaziffer dürfen leer bleiben oder eine 0 bekommen (optional).
 * So verrät die Lage der Felder nicht, wohin die Ziffern rücken.
 */
function pvTwoRows(x: Dec, y: Dec): Content {
  const yn = norm(y);
  const hi = Math.min(5, Math.max(intLen(x), intLen(yn)));
  const lo = Math.max(-5, -Math.max(x.d, yn.d) - 1);
  const exps: number[] = [];
  for (let e = hi; e >= lo; e--) exps.push(e);
  const upper = exps.map((e) => (e > intLen(x) - 1 || e < -x.d ? null : String(digitOf(x, e))));
  const lower = exps.map((e): NumberGap => {
    if (e > intLen(yn) - 1) return { gap: "number", answer: 0, width: 1, blank: true };
    if (e < -yn.d) return { gap: "number", answer: 0, width: 1, optional: true };
    return { gap: "number", answer: digitOf(yn, e), width: 1 };
  });
  return { t: "placevalue", columns: exps.map((e) => PV_NAME[e]), rows: [upper, lower], commaAfter: exps.indexOf(0) };
}

function shiftMistakes(x: Dec, k: number, dir: 1 | -1): Mistake[] {
  const p = PT(k);
  const res = shift(x, dir * k);
  const out: Mistake[] = [
    mk(shift(x, -dir * k), dir > 0 ? `Beim Multiplizieren mit ${p} wird die Zahl größer: Das Komma wandert nach rechts.` : `Beim Dividieren durch ${p} wird die Zahl kleiner: Das Komma wandert nach links.`),
    mk(shift(res, -1), `${p} hat ${NULLEN[k]} – das Komma wandert um ${STELLEN[k]}.`),
    mk(shift(res, 1), `${p} hat ${NULLEN[k]} – das Komma wandert um ${STELLEN[k]}.`),
  ];
  if (x.d > 0) out.push(mk(x, "Nullen hinten anhängen ändert eine Kommazahl nicht. Verschiebe das Komma."));
  return out;
}

function zehnerpotenz(dir: 1 | -1) {
  const opS = dir > 0 ? "·" : ":";
  const way = dir > 0 ? "nach rechts" : "nach links";
  return (level: Level, rng: Rng): Draft => {
    const line = (x: Dec, k: number): Content => text(`${fd(x)} ${opS} ${PT(k)} = `, ngap(shift(x, dir * k), shiftMistakes(x, k, dir)));
    const expl = (x: Dec, k: number) => `${fd(x)} ${opS} ${PT(k)} = ${fd(shift(x, dir * k))} (Komma ${STELLEN[k]} ${way})`;
    if (level === 1) {
      const x = dir > 0 ? rDec(rng, pick(rng, [randInt(rng, 1, 9), randInt(rng, 10, 99)]), pick(rng, [3, 4])) : rDec(rng, randInt(rng, 1000, 9999), pick(rng, [0, 1, 1, 2]));
      const y = shift(x, dir);
      return {
        steps: [
          step(
            `Trage ${fd(x)} ${opS} 10 in die untere Zeile der Stellenwerttafel ein.`,
            [pvTwoRows(x, y)],
            dir > 0 ? `Wird ${fd(x)} bei · 10 größer oder kleiner? Wohin rückt dann jede Ziffer?` : `Wird ${fd(x)} bei : 10 größer oder kleiner? Wohin rückt dann jede Ziffer?`,
            `${fd(x)} ${opS} 10 = ${fd(y)}: Jede Ziffer rückt eine Stelle ${dir > 0 ? "nach links" : "nach rechts"}, das Komma also eine Stelle ${way}.`,
          ),
          { ...step("Rechne weiter.", [line(x, 1), line(x, 2), line(x, 3)], `Nimm ${fd(x)}: Wie viele Nullen haben 10, 100 und 1000? So weit wandert das Komma jeweils ${way}.`, [1, 2, 3].map((k) => expl(x, k)).join(" | ")),
            hintRetry: `Beginne mit ${fd(x)} ${opS} 10 und gehe dann zur nächsten Stufenzahl. Jede Zeile bringt eine Stelle mehr als die vorige.` },
        ],
      };
    }
    let items: { x: Dec; k: number }[];
    if (level === 2) {
      items = distinct(3, () => {
        if (dir > 0) {
          const d = pick(rng, [1, 1, 2]);
          return { x: rDec(rng, randInt(rng, 1, 99), d), k: randInt(rng, d + 1, 3) };
        }
        const x = rDec(rng, randInt(rng, 1, 99), pick(rng, [0, 1, 1, 2]));
        return { x, k: randInt(rng, intLen(x), 3) };
      }, (it) => fd(it.x) + "|" + it.k);
    } else {
      items = distinct(3, (i) => {
        const kind = i === 0 ? "big" : i === 1 ? "small" : pick(rng, ["big", "small"]);
        if (kind === "big") return { x: rDec(rng, randInt(rng, 0, 99) || 1, randInt(rng, 0, 2)), k: 4 };
        const x = rDec(rng, 0, randInt(rng, 2, dir > 0 ? 4 : 3));
        return { x, k: randInt(rng, 1, dir > 0 ? 3 : 2) };
      }, (it) => fd(it.x) + "|" + it.k);
      items = shuffle(rng, items);
    }
    return {
      steps: [{ ...step(
        "Rechne.",
        items.map((it) => line(it.x, it.k)),
        level === 3 ? `Wird ${fd(items[0].x)} bei ${opS} ${PT(items[0].k)} größer oder kleiner?` : `Zähle in jeder Zeile die Nullen der Stufenzahl, etwa bei ${fd(items[0].x)}. So weit wandert das Komma ${way}.`,
        items.map((it) => expl(it.x, it.k)).join(" | ") + (level === 3 ? " | Warum wird keine Null angehängt, sondern das Komma verschoben?" : ""),
      ), hintRetry: `Die erste Zeile ist ${fd(items[0].x)} ${opS} ${PT(items[0].k)}. ${PT(items[0].k)} hat ${NULLEN[items[0].k]}, also wandert das Komma ${STELLEN[items[0].k]} ${way}.` }],
    };
  };
}

// zehnerpotenz-luecke --------------------------------------------------------

function zehnerpotenzLuecke(level: Level, rng: Rng): Draft {
  const powMistakes = (k: number) => [1, 2, 3, 4].filter((j) => j !== k).map((j) => mk(P10(j), "Zähle, um wie viele Stellen das Komma gewandert ist – so viele Nullen hat die Stufenzahl."));
  const makeX = () => rDec(rng, pick(rng, [0, randInt(rng, 1, 9), randInt(rng, 10, 99)]), randInt(rng, 1, 3));
  if (level === 1) {
    const items = distinct(3, () => ({ x: makeX(), k: randInt(rng, 1, 3) }), (it) => fd(it.x) + it.k);
    return {
      steps: [step(
        "Mit welcher Stufenzahl wurde multipliziert?",
        items.map((it) => text(`${fd(it.x)} · `, ngap(P10(it.k), powMistakes(it.k)), ` = ${fd(shift(it.x, it.k))}`)),
        `Von ${fd(items[0].x)} zu ${fd(shift(items[0].x, items[0].k))}: Um wie viele Stellen ist das Komma gewandert?`,
        items.map((it) => `${fd(it.x)} · ${PT(it.k)} = ${fd(shift(it.x, it.k))}`).join(" | "),
      )],
    };
  }
  if (level === 2) {
    const dirs = shuffle(rng, [1, -1, pick(rng, [1, -1])]) as (1 | -1)[];
    const items = distinct(3, (i) => ({ x: makeX(), k: randInt(rng, 1, 3), dir: dirs[i] }), (it) => fd(it.x) + it.k + it.dir);
    return {
      steps: [step(
        "Wähle das Rechenzeichen und ergänze die Stufenzahl.",
        items.map((it) => text(`${fd(it.x)} `, selMsg(["·", ":"], it.dir > 0 ? 0 : 1, "Vergleiche die Zahl vorher mit dem Ergebnis: Wird sie größer, wird multipliziert; wird sie kleiner, wird dividiert."), " ", ngap(P10(it.k), powMistakes(it.k)), ` = ${fd(shift(it.x, it.dir * it.k))}`)),
        `Vergleiche ${fd(items[0].x)} mit ${fd(shift(items[0].x, items[0].dir * items[0].k))}. Wird die Zahl größer oder kleiner?`,
        items.map((it) => `${fd(it.x)} ${it.dir > 0 ? "·" : ":"} ${PT(it.k)} = ${fd(shift(it.x, it.dir * it.k))}`).join(" | "),
      )],
    };
  }
  const dirs = shuffle(rng, [1, -1, pick(rng, [1, -1])]) as (1 | -1)[];
  const items = distinct(3, (i) => ({ x: makeX(), k: dirs[i] > 0 ? (i === 0 ? pick(rng, [3, 4]) : randInt(rng, 1, 4)) : randInt(rng, 1, 3), dir: dirs[i] }), (it) => fd(it.x) + it.k + it.dir);
  return {
    steps: [step(
      "Ergänze die Ausgangszahl.",
      items.map((it) => {
        const y = shift(it.x, it.dir * it.k);
        const wrong = shift(y, it.dir * it.k);
        return text(ngap(it.x, [mk(wrong, `Rechne rückwärts: Die Umkehrung von ${it.dir > 0 ? "· " + PT(it.k) + " ist : " + PT(it.k) : ": " + PT(it.k) + " ist · " + PT(it.k)}.`)]), ` ${it.dir > 0 ? "·" : ":"} ${PT(it.k)} = ${fd(y)}`);
      }),
      `Die Umkehrung von ${items[0].dir > 0 ? "·" : ":"} ${PT(items[0].k)} ist ${items[0].dir > 0 ? ":" : "·"} ${PT(items[0].k)}. Was rechnest du mit ${fd(shift(items[0].x, items[0].dir * items[0].k))}?`,
      items.map((it) => `${fd(shift(it.x, it.dir * it.k))} ${it.dir > 0 ? ":" : "·"} ${PT(it.k)} = ${fd(it.x)}`).join(" | "),
    )],
  };
}

// zehnerpotenz-stellenwert ---------------------------------------------------

const PLACE_DAT: Record<number, string> = {
  4: "Zehntausendern", 3: "Tausendern", 2: "Hundertern", 1: "Zehnern", 0: "Einern",
  [-1]: "Zehnteln", [-2]: "Hundertsteln", [-3]: "Tausendsteln", [-4]: "Zehntausendsteln",
};
const PLACE_EXPS = [4, 3, 2, 1, 0, -1, -2, -3, -4];
const PLACE_NOM: Record<number, string> = {
  4: "Zehntausender", 3: "Tausender", 2: "Hunderter", 1: "Zehner", 0: "Einer",
  [-1]: "Zehntel", [-2]: "Hundertstel", [-3]: "Tausendstel", [-4]: "Zehntausendstel",
};
/** Stellenwert-Auswahl; move = Ausgangsstelle und Rechenschritt, damit falsche Wahlen gezielt kommentiert werden */
function placeSel(e: number, move?: { from: number; dir: 1 | -1; k: number }): SelectGap {
  const next = "Beim Multiplizieren mit 10, 100, 1000 … rückt die Ziffer um so viele Stellen nach links, wie die Zahl Nullen hat; beim Dividieren nach rechts.";
  const mistakes = PLACE_EXPS.map((w, option) => ({ w, option })).filter(({ w }) => w !== e).map(({ w, option }) => {
    let message = "Zähle die Stellen vom Komma aus noch einmal ab: links vom Komma die Ganzen, rechts vom Komma die Zehntel, Hundertstel usw.";
    if (move) {
      const op = `${move.dir > 0 ? "·" : ":"} ${PT(move.k)}`;
      if (w === move.from) message = `Die Ziffer bleibt nicht an ihrer Stelle: Bei ${op} rückt sie weiter.`;
      else if (Math.sign(w - move.from) !== move.dir) message = move.dir > 0
        ? "Beim Multiplizieren wird die Zahl größer: Die Ziffer rückt nach links zu einem höheren Stellenwert."
        : "Beim Dividieren wird die Zahl kleiner: Die Ziffer rückt nach rechts zu einem niedrigeren Stellenwert.";
      else message = `Die Richtung stimmt, aber nicht die Anzahl der Stellen. Wie viele Nullen hat ${PT(move.k)}?`;
    }
    return { option, message, next };
  });
  return { ...sel(PLACE_EXPS.map((x) => PLACE_DAT[x]), PLACE_EXPS.indexOf(e)), mistakes };
}

function zehnerpotenzStellenwert(level: Level, rng: Rng): Draft {
  for (;;) {
    // Zahl mit lauter verschiedenen Ziffern, 3–5 Ziffern
    const d = randInt(rng, 1, 3);
    const il = randInt(rng, 1, 2);
    const digits = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, il + d);
    const x = D(Number(digits.join("")), d);
    const pos = randInt(rng, 0, digits.length - 1);
    const digit = digits[pos];
    const e0 = il - 1 - pos;
    const ops: { dir: 1 | -1; k: number }[] = level === 1 ? [{ dir: pick(rng, [1, -1]), k: 1 }]
      : level === 2 ? [pick(rng, [{ dir: 1, k: 3 }, { dir: -1, k: 2 }, { dir: 1, k: 2 }, { dir: -1, k: 3 }])]
      : [{ dir: 1, k: pick(rng, [2, 3]) }, { dir: -1, k: pick(rng, [1, 2]) }].map((o) => o as { dir: 1 | -1; k: number });
    if (level === 3 && chance(rng, 0.5)) ops.reverse();
    let e = e0;
    const es: number[] = [];
    for (const o of ops) { e += o.dir * o.k; es.push(e); }
    if (es.some((v) => v > 4 || v < -4) || (level === 3 && es[1] === e0)) continue;
    const opText = (o: { dir: 1 | -1; k: number }) => `${o.dir > 0 ? "·" : ":"} ${PT(o.k)}`;
    const way = (o: { dir: 1 | -1; k: number }) => `${o.dir > 0 ? "·" : ":"} ${PT(o.k)} (${STELLEN[o.k]} ${o.dir > 0 ? "höher" : "niedriger"})`;
    if (level === 3) {
      return {
        steps: [{ ...step(
          `Rechne ${fd(x)} ${opText(ops[0])} und das Ergebnis dann ${opText(ops[1])}. Wo steht die Ziffer ${digit}?`,
          [
            text(`In ${fd(x)} steht die ${digit} bei den ${PLACE_DAT[e0]}.`),
            text(`Nach ${opText(ops[0])} steht sie bei den `, placeSel(es[0], { from: e0, ...ops[0] }), "."),
            text(`Nach ${opText(ops[1])} steht sie bei den `, placeSel(es[1], { from: es[0], ...ops[1] }), "."),
          ],
          `Starte bei der ${digit} in ${fd(x)}. Zähle die Stellen für ${opText(ops[0])} und dann für ${opText(ops[1])}.`,
          `${PLACE_NOM[e0]} → ${way(ops[0])} → ${PLACE_NOM[es[0]]} → ${way(ops[1])} → ${PLACE_NOM[es[1]]}`,
        ), hintRetry: `In ${fd(x)} steht die ${digit} bei den ${PLACE_DAT[e0]}. Nach ${opText(ops[0])} rückt sie ${STELLEN[ops[0].k]} ${ops[0].dir > 0 ? "nach links" : "nach rechts"}.` }],
      };
    }
    const o = ops[0];
    const content: Content[] = [];
    if (level === 1) content.push(text(`In ${fd(x)} steht die ${digit} bei den `, placeSel(e0), "."));
    else content.push(text(`In ${fd(x)} steht die ${digit} bei den ${PLACE_DAT[e0]}.`));
    content.push(text(`In ${fd(x)} ${opText(o)} steht die ${digit} bei den `, placeSel(es[0], { from: e0, ...o }), "."));
    return {
      steps: [step(
        `Welchen Stellenwert hat die Ziffer ${digit}?`,
        content,
        `Wo steht die ${digit} in ${fd(x)}? Zähle von dort ${STELLEN[o.k]} nach ${o.dir > 0 ? "links" : "rechts"}.`,
        `${fd(x)} ${opText(o)} = ${fd(shift(x, o.dir * o.k))}: Die ${digit} rückt ${STELLEN[o.k]} ${o.dir > 0 ? "höher" : "niedriger"}, von den ${PLACE_DAT[e0]} zu den ${PLACE_DAT[es[0]]}.`,
      )],
    };
  }
}

// zehnerpotenz-einheiten -----------------------------------------------------

interface UnitPair { big: string; small: string; k: number }
const U_SMALL_EASY: UnitPair[] = [
  { big: "cm", small: "mm", k: 1 }, { big: "m", small: "cm", k: 2 }, { big: "m", small: "dm", k: 1 }, { big: "dm", small: "cm", k: 1 }, { big: "€", small: "ct", k: 2 },
];
const U_BIG_MID: UnitPair[] = [
  { big: "km", small: "m", k: 3 }, { big: "m", small: "cm", k: 2 }, { big: "cm", small: "mm", k: 1 }, { big: "€", small: "ct", k: 2 }, { big: "kg", small: "g", k: 3 }, { big: "dm", small: "cm", k: 1 },
];
const U_1000: UnitPair[] = [
  { big: "g", small: "mg", k: 3 }, { big: "kg", small: "g", k: 3 }, { big: "t", small: "kg", k: 3 }, { big: "l", small: "ml", k: 3 },
];

const qtyText = (x: Dec, unit: string) => (unit === "€" ? euro(x) : `${fd(x)} ${unit}`);

function zehnerpotenzEinheiten(level: Level, rng: Rng): Draft {
  type Item = { from: Dec; fu: string; to: Dec; tu: string; k: number; down: boolean };
  const easy = shuffle(rng, U_SMALL_EASY);
  const mid = shuffle(rng, U_BIG_MID);
  const make = (i: number): Item => {
    if (level === 1) {
      const u = easy[i % easy.length];
      const x = rDec(rng, randInt(rng, u.big === "€" ? 1 : 1, u.big === "m" ? 3 : 19), randInt(rng, 1, u.k));
      return { from: x, fu: u.big, to: shift(x, u.k), tu: u.small, k: u.k, down: true };
    }
    if (level === 2) {
      const u = mid[i % mid.length];
      const n = u.k === 3 ? randInt(rng, 120, 4999) : u.k === 2 ? randInt(rng, 15, 999) : randInt(rng, 12, 199);
      const x = D(n % 10 === 0 ? n + randInt(rng, 1, 9) : n, 0);
      return { from: x, fu: u.small, to: shift(x, -u.k), tu: u.big, k: u.k, down: false };
    }
    const u = U_1000[(i + randInt(rng, 0, 3)) % 4];
    if (chance(rng, 0.5)) {
      // kleine Einheit → große, Ergebnis kleiner als 1
      const x = D(pick(rng, [randInt(rng, 2, 9), randInt(rng, 11, 99), randInt(rng, 101, 999)]), 0);
      return { from: x, fu: u.small, to: shift(x, -3), tu: u.big, k: 3, down: false };
    }
    const x = pick(rng, [rDec(rng, 0, randInt(rng, 1, 3)), rDec(rng, randInt(rng, 1, 9), randInt(rng, 1, 2))]);
    return { from: x, fu: u.big, to: shift(x, 3), tu: u.small, k: 3, down: true };
  };
  const items = distinct(3, make, (it) => it.fu + fd(it.from));
  const line = (it: Item) => {
    const p = P10(it.k);
    const wrongDir = shift(it.from, it.down ? -it.k : it.k);
    const mistakes = [
      mk(wrongDir, it.down ? `Die kleinere Einheit braucht die größere Maßzahl: mal ${fmt(p)}.` : `Die größere Einheit braucht die kleinere Maßzahl: durch ${fmt(p)}.`),
      ...[it.k - 1, it.k + 1].filter((j) => j >= 1).map((j) => mk(shift(it.from, it.down ? j : -j), `1 ${it.down ? it.fu : it.tu} = ${fmt(p)} ${it.down ? it.tu : it.fu}. Das Komma wandert um ${STELLEN[it.k]}.`)),
    ];
    return text(`${qtyText(it.from, it.fu)} = `, ngap(it.to, mistakes, { unit: it.tu }));
  };
  const facts = [...new Set(items.map((it) => `1 ${it.down ? it.fu : it.tu} = ${fmt(P10(it.k))} ${it.down ? it.tu : it.fu}`))].join(" | ");
  return {
    steps: [{ ...step(
      level === 1 ? "Rechne in die kleinere Einheit um." : level === 2 ? "Rechne in die größere Einheit um." : "Rechne um.",
      items.map(line),
      `Wie viele ${items[0].down ? items[0].tu : items[0].fu} sind 1 ${items[0].down ? items[0].fu : items[0].tu}? Rechne damit ${qtyText(items[0].from, items[0].fu)} um.`,
      `${facts}. ` + items.map((it) => `${qtyText(it.from, it.fu)} = ${qtyText(it.to, it.tu)}`).join(" | "),
    ), hintRetry: `In der ersten Zeile gilt 1 ${items[0].down ? items[0].fu : items[0].tu} = ${fmt(P10(items[0].k))} ${items[0].down ? items[0].tu : items[0].fu}. Rechne ${qtyText(items[0].from, items[0].fu)} mit dieser Zahl um.` }],
  };
}

// zehnerpotenz-fehler ---------------------------------------------------------

const KV_OPTIONS = [
  "Die Rechnung stimmt.",
  "Das Komma wurde in die falsche Richtung verschoben.",
  "Das Komma wurde um zu viele Stellen verschoben.",
  "Das Komma wurde um zu wenige Stellen verschoben.",
];

function zehnerpotenzFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const dir: 1 | -1 = pick(rng, [1, -1]);
  let x: Dec;
  let k: number;
  if (level === 3) {
    k = randInt(rng, 2, 4);
    x = dir > 0 ? rDec(rng, 0, randInt(rng, 1, 3)) : norm(D(randInt(rng, 2, 99), pick(rng, [0, 0, 1])));
  } else {
    k = randInt(rng, level === 2 ? 2 : 1, 3);
    x = rDec(rng, randInt(rng, 1, 99), randInt(rng, 1, 2));
  }
  const right = shift(x, dir * k);
  // Hauptfehler der Stufe (S1 Richtung, S2 Stellenzahl, S3 fehlende/überzählige Null), aber auch die anderen Fälle
  const r = rng();
  let kind = r < 0.4 ? 0 : r < 0.75 ? (level === 1 ? 1 : pick(rng, [2, 3])) : pick(rng, level === 1 ? [2, 3] : [1, 2, 3]);
  if (kind === 3 && k === 1) kind = 2; // „um 0 Stellen verschoben“ wäre kein sinnvoller Fehler
  const shown = kind === 0 ? right : kind === 1 ? shift(x, -dir * k) : shift(right, dir * (kind === 2 ? 1 : -1));
  const correct = kind === 0;
  const opS = dir > 0 ? "·" : ":";
  const intro = [text(`${name} hat gerechnet: ${fd(x)} ${opS} ${PT(k)} = ${fd(shown)}`)];
  const hint = `Vergleiche ${fd(x)} mit ${fd(shown)}: Um wie viele Stellen ist das Komma gewandert?`;
  const explain = `Richtig ist ${fd(x)} ${opS} ${PT(k)} = ${fd(right)}: Komma ${STELLEN[k]} nach ${dir > 0 ? "rechts" : "links"}.`;
  const count = `Zähle nach, um wie viele Stellen das Komma von ${fd(x)} zu ${fd(shown)} gewandert ist, und vergleiche mit der Zahl der Nullen von ${PT(k)}.`;
  const direction = `Achte zuerst auf die Richtung: Wird die Zahl beim ${dir > 0 ? "Multiplizieren" : "Dividieren"} größer oder kleiner?`;
  const kvMsgs = [
    `Mach die Probe: Bei ${opS} ${PT(k)} wandert das Komma um ${STELLEN[k]} nach ${dir > 0 ? "rechts" : "links"}. Passt ${fd(shown)} dazu?`,
    `Die Richtung stimmt: ${fd(shown)} ist ${dir > 0 ? "größer" : "kleiner"} als ${fd(x)}.`,
    kind === 1 ? direction : count,
    kind === 1 ? direction : count,
  ];
  const steps = [step("Stimmt die Rechnung? Wenn nicht: Was ist falsch?", [{ ...fixedChoice(KV_OPTIONS, kind), mistakes: kvMsgs.map((message, option) => ({ option, message })).filter((m) => m.option !== kind) } as Content], hint, correct ? explain : `${explain} ${name} hat ${fd(shown)} geschrieben.`)];
  // Korrektur-Schritt immer anlegen, aber nur nach „falsch“ zeigen – sonst verriete die Schrittzahl die Antwort
  steps.push({ ...step("Rechne richtig.", [text(`${fd(x)} ${opS} ${PT(k)} = `, ngap(right, [...(correct ? [] : [mk(shown, `So hat ${name} gerechnet – das stimmt nicht.`)]), ...shiftMistakes(x, k, dir)]))], hint, explain), hintRetry: `Bei ${fd(x)} ${opS} ${PT(k)} wandert das Komma um ${STELLEN[k]} nach ${dir > 0 ? "rechts" : "links"}. Prüfe damit ${name}s Ergebnis ${fd(shown)}.`, showIf: { step: 0, equals: [1, 2, 3] } });
  return { intro, steps };
}

// zehnerpotenz-sachaufgaben --------------------------------------------------

interface StackItem { ctx: string; one: string; many: (n: string) => string; unit: "mm" | "g"; values: Dec[]; what: "dick" | "schwer"; short: string }
const STACK_ITEMS: StackItem[] = [
  { ctx: "papier", one: "Ein Blatt Druckerpapier", short: "ein Blatt", many: (n) => `${n} Blatt Druckerpapier`, unit: "mm", what: "dick", values: ["0,08", "0,09", "0,1", "0,11", "0,12"].map(dec) },
  { ctx: "spielkarte", one: "Eine Spielkarte", short: "eine Karte", many: (n) => `${n} Spielkarten`, unit: "mm", what: "dick", values: ["0,28", "0,29", "0,3", "0,31", "0,32"].map(dec) },
  { ctx: "euro-dicke", one: "Eine 1-Euro-Münze", short: "eine Münze", many: (n) => `${n} Münzen zu 1 Euro`, unit: "mm", what: "dick", values: [dec("2,33")] },
  { ctx: "cent-dicke", one: "Eine 10-Cent-Münze", short: "eine Münze", many: (n) => `${n} Münzen zu 10 Cent`, unit: "mm", what: "dick", values: [dec("1,93")] },
  { ctx: "euro-masse", one: "Eine 2-Euro-Münze", short: "eine Münze", many: (n) => `${n} Münzen zu 2 Euro`, unit: "g", what: "schwer", values: [dec("8,5")] },
  { ctx: "cent-masse", one: "Eine 5-Cent-Münze", short: "eine Münze", many: (n) => `${n} Münzen zu 5 Cent`, unit: "g", what: "schwer", values: [dec("3,92")] },
  { ctx: "gummibaer", one: "Ein Gummibärchen", short: "ein Gummibärchen", many: (n) => `${n} Gummibärchen`, unit: "g", what: "schwer", values: ["2,1", "2,2", "2,3", "2,4", "2,5", "2,6"].map(dec) },
  { ctx: "bueroklammer", one: "Eine Büroklammer", short: "eine Büroklammer", many: (n) => `${n} Büroklammern`, unit: "g", what: "schwer", values: ["0,4", "0,45", "0,5", "0,55", "0,6"].map(dec) },
  { ctx: "reis", one: "Ein Reiskorn", short: "ein Reiskorn", many: (n) => `${n} Reiskörner`, unit: "g", what: "schwer", values: ["0,021", "0,023", "0,025", "0,027", "0,028"].map(dec) },
  { ctx: "erbse", one: "Eine getrocknete Erbse", short: "eine Erbse", many: (n) => `${n} getrocknete Erbsen`, unit: "g", what: "schwer", values: ["0,18", "0,2", "0,22", "0,24", "0,25"].map(dec) },
  { ctx: "untersetzer", one: "Ein Pappuntersetzer", short: "ein Untersetzer", many: (n) => `${n} Pappuntersetzern`, unit: "mm", what: "dick", values: ["1,4", "1,5", "1,6", "1,8"].map(dec) },
  { ctx: "sperrholz", one: "Eine Sperrholzplatte", short: "eine Platte", many: (n) => `${n} Sperrholzplatten`, unit: "mm", what: "dick", values: ["3,6", "4,5", "6,5", "8,5"].map(dec) },
];

const WALK_PLACES = ["Eine Wanderstrecke im Harz", "Eine Etappe auf dem Heidschnuckenweg", "Eine Runde im Solling", "Eine Wanderstrecke im Teutoburger Wald", "Eine Strecke durch die Lüneburger Heide"];
const BIKE_PLACES = ["Eine Radstrecke an der Ems", "Eine Radstrecke an der Hase", "Eine Radstrecke an der Weser", "Eine Radtour am Dümmer"];
/** Münzen seltener als die übrigen Dinge */
const STACK_POOL = STACK_ITEMS.flatMap((it) => (it.ctx.includes("euro") || it.ctx.includes("cent") ? [it] : [it, it, it]));

function zehnerpotenzSach(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const it = pick(rng, STACK_POOL);
    const one = pick(rng, it.values);
    const k = pick(rng, [2, 3]);
    const n = PT(k);
    const total = shift(one, k);
    if (level === 1) {
      const mm = it.unit === "mm";
      return {
        context: it.ctx,
        intro: [text(`${it.one} ist ${fd(one)} ${it.unit} ${it.what}.`)],
        steps: [{ ...step(mm ? `Wie hoch ist ein Stapel aus ${it.many(n)}?` : `Wie schwer sind ${it.many(n)} zusammen?`,
          [text(mm ? "Der Stapel ist " : "Zusammen wiegen sie ", ngap(total, shiftMistakes(one, k, 1), { unit: it.unit }), mm ? " hoch." : ".")],
          `Es sind ${n} gleiche Stücke. Mit welcher Stufenzahl rechnest du also, und wohin wandert das Komma?`,
          `${fd(one)} ${it.unit} · ${n} = ${fd(total)} ${it.unit}`), hintRetry: `Ein Stück ist ${fd(one)} ${it.unit} ${it.what}. Bei ${n} Stücken verschiebst du das Komma um ${k} Stellen nach rechts.` }],
      };
    }
    return {
      context: it.ctx,
      intro: [text(it.unit === "mm" ? `Ein Stapel aus ${it.many(n)} ist ${fd(total)} mm hoch.` : `${it.many(n)} wiegen zusammen ${fd(total)} g.`)],
      steps: [{ ...step(`Wie ${it.what} ist ${it.short}?`, [text(`${it.short.charAt(0).toUpperCase() + it.short.slice(1)}: `, ngap(one, shiftMistakes(total, k, -1), { unit: it.unit }))],
        `Wie rechnest du von ${fd(total)} ${it.unit} auf ein einziges Stück zurück?`,
        `${fd(total)} ${it.unit} : ${n} = ${fd(one)} ${it.unit}`), hintRetry: `Die ${n} Stücke ergeben ${fd(total)} ${it.unit}. Für ein Stück teilst du durch ${n}, das Komma wandert ${k} Stellen nach links.` }],
    };
  }
  // Maßstab: erst „1 cm auf der Karte ≙ …“, dann die Strecke – so bleiben die Zahlen handlich
  const scale = pick(rng, [
    { k: 5, label: "1 : 100 000", unit: "km", per: D(1, 0), card: "der Wanderkarte", places: WALK_PLACES },
    { k: 5, label: "1 : 100 000", unit: "km", per: D(1, 0), card: "der Radkarte", places: BIKE_PLACES },
    { k: 4, label: "1 : 10 000", unit: "m", per: D(100, 0), card: "dem Stadtplan", places: ["Bremen", "Hannover", "Braunschweig", "Oldenburg", "Göttingen", "Lüneburg"].map((c) => `Eine Strecke durch die Innenstadt von ${c}`) },
    { k: 6, label: "1 : 1 000 000", unit: "km", per: D(10, 0), card: "der Straßenkarte", places: ["Die Strecke von Bremen nach Hannover", "Die Strecke von Braunschweig nach Göttingen", "Die Strecke von Oldenburg nach Cuxhaven", "Die Strecke von Lüneburg nach Celle"] },
  ]);
  const place = pick(rng, scale.places);
  // Karte mit der Strecke und dem Maßstab: zeigt die Kartenlänge (Schild) – in der Aufgabe nur, wenn diese gegeben ist,
  // sonst im Lösungsweg. Die Karte ist eine Skizze (nicht zum Nachmessen).
  const ends = /von (.+) nach (.+)$/.exec(place);
  const mapOf = (lengthCm: Dec): Content => ({ t: "map", scaleLabel: scale.label, lengthCm: val(lengthCm), from: ends?.[1] ?? "Start", to: ends?.[2] ?? "Ziel",
    scene: (scale.k === 4 ? "stadt" : scale.card === "der Wanderkarte" ? "berg" : "land") as MapScene });
  const mapCm = scale.k === 4 ? rDec(rng, randInt(rng, 2, 24), randInt(rng, 1, 2)) : scale.k === 5 ? rDec(rng, randInt(rng, 2, 14), randInt(rng, 1, 2))
    : D(place.includes("Hannover") ? randInt(rng, 120, 135) : randInt(rng, 60, 110), 1);
  const real = mulD(mapCm, scale.per);
  const perLine = text(`1 cm auf der Karte sind in Wirklichkeit `, ngap(scale.per, commaMistakes(scale.per, `Maßstab ${scale.label}: 1 cm auf der Karte sind ${PT(scale.k)} cm in Wirklichkeit. Rechne diese cm in ${scale.unit} um.`), { unit: scale.unit }), ".");
  const perText = `1 cm ≙ ${PT(scale.k)} cm = ${fd(scale.per)} ${scale.unit}`;
  if (chance(rng, 0.5)) {
    return {
      context: place,
      intro: [text(`${place} ist auf ${scale.card} (Maßstab ${scale.label}) ${fd(mapCm)} cm lang.`), keyless(mapOf(mapCm))],
      steps: [{ ...step(
        "Wie lang ist sie in Wirklichkeit?",
        [perLine, text(`${fd(mapCm)} cm auf der Karte sind in Wirklichkeit `, ngap(real, mulMistakes(mapCm, scale.per), { unit: scale.unit }), ".")],
        `Was bedeutet ${scale.label} für 1 cm auf der Karte? Rechne zuerst in ${scale.unit} um.`,
        `${perText}; ${fd(mapCm)} · ${fd(scale.per)} ${scale.unit} = ${fd(real)} ${scale.unit}`,
      ), hintRetry: `Auf der Karte sind es ${fd(mapCm)} cm, also so viele Stücke von je 1 cm. Multipliziere die wirkliche Länge von 1 cm mit ${fd(mapCm)}.` }],
    };
  }
  return {
    context: place,
    intro: [text(`${place} ist in Wirklichkeit ${fd(real)} ${scale.unit} lang.`)],
    steps: [withSolved({ ...step(
      `Wie lang ist sie auf ${scale.card} (Maßstab ${scale.label})?`,
      [perLine, text(`Auf der Karte ist die Strecke `, ngap(mapCm, commaMistakes(mapCm, `Wie oft passt ${fd(scale.per)} ${scale.unit} in ${fd(real)} ${scale.unit}?`), { unit: "cm" }), " lang.")],
      `Was bedeutet der Maßstab ${scale.label} für 1 cm auf der Karte? Wie viele solche Zentimeter braucht die Strecke?`,
      `${perText}; ${fd(real)} ${scale.unit} : ${fd(scale.per)} ${scale.unit} = ${fd(mapCm)}, also ${fd(mapCm)} cm`,
    ), hintRetry: `Rechne ${fd(real)} ${scale.unit} zuerst in cm um. Dann teilst du durch ${PT(scale.k)} und erhältst die Länge auf der Karte.` }, [mapOf(mapCm)])],
  };
}

// Bilder nur für den Lösungsweg: am Schritt abgelegt, nach completeF6Blocks an die letzte Lösungswegzeile gehängt
const SOLVED_SHOW = "__solvedShow";
type WithSolved = Step & { [SOLVED_SHOW]?: Content[] };
const withSolved = (source: Step, show: Content[]): Step => ({ ...source, [SOLVED_SHOW]: show } as WithSolved);
function solvedShows<T extends { steps: Step[] }>(task: T): T {
  if (!task.steps.some((item) => (item as WithSolved)[SOLVED_SHOW])) return task;
  return { ...task, steps: task.steps.map((item) => {
    const { [SOLVED_SHOW]: show, ...rest } = item as WithSolved;
    if (!show || !rest.worked?.length) return rest;
    return { ...rest, worked: rest.worked.map((line, i, all) => (i === all.length - 1 ? { ...line, show: [...(line.show ?? []), ...show] } : line)) };
  }) };
}

const blocks45: BlockDef[] = [
  block("zehnerpotenz-mal", zehnerpotenz(1)),
  block("zehnerpotenz-durch", zehnerpotenz(-1)),
  block("zehnerpotenz-luecke", zehnerpotenzLuecke),
  block("zehnerpotenz-stellenwert", zehnerpotenzStellenwert),
  block("zehnerpotenz-einheiten", zehnerpotenzEinheiten),
  block("zehnerpotenz-fehler", zehnerpotenzFehler),
  block("zehnerpotenz-sachaufgaben", zehnerpotenzSach),
];

// ===========================================================================
// 4.6 Dezimalzahlen multiplizieren
// ===========================================================================

const stellenWort = (d: number) => (d === 1 ? "1 Nachkommastelle" : `${d} Nachkommastellen`);

/** Fehler beim Multiplizieren: Nachkommastellen nicht addiert (wie beim Addieren), Komma vergessen */
function mulMistakes(a0: Dec, b0: Dec): Mistake[] {
  const a = norm(a0), b = norm(b0);
  const raw = a.n * b.n;
  const out: Mistake[] = [];
  const maxD = Math.max(a.d, b.d);
  if (maxD < a.d + b.d) out.push(mk(D(raw, maxD), `Zähle die Nachkommastellen beider Faktoren zusammen: ${stellenWort(a.d)} + ${stellenWort(b.d)} = ${stellenWort(a.d + b.d)}.`));
  if (a.d + b.d > 0) out.push(mk(raw, "Das Ergebnis ohne Komma stimmt schon – jetzt fehlt noch das Komma."));
  return out;
}
/** Produkt mit allen Nachkommastellen, Endnullen danach gestrichen: „0,030 = 0,03“ */
function productText(a: Dec, b: Dec): string {
  const full = D(a.n * b.n, a.d + b.d);
  const short = mulD(a, b);
  return full.d > norm(full).d && full.d > 0 ? `${fd(full, true)} = ${fd(short)}` : fd(short);
}
function mulExplain(a0: Dec, b0: Dec): string {
  const a = norm(a0), b = norm(b0);
  return `${fmt(a.n)} · ${fmt(b.n)} = ${fmt(a.n * b.n)}; ${stellenWort(a.d)} + ${stellenWort(b.d)} → ${fd(a)} · ${fd(b)} = ${productText(a, b)}`;
}

// dezimal-mult-kopf ----------------------------------------------------------

function multKopf(level: Level, rng: Rng): Draft {
  type It = { a: Dec; b: Dec };
  const make = (): It => {
    if (level === 1) {
      const a = pick(rng, [D(randInt(rng, 2, 9), 1), D(randInt(rng, 11, 29), 1), D(randInt(rng, 2, 9), 2)]);
      return { a, b: D(randInt(rng, 2, 9), 0) };
    }
    if (level === 2) {
      const a = pick(rng, [D(randInt(rng, 2, 9), 1), D(randInt(rng, 11, 19), 1), D(randInt(rng, 11, 25), 2), D(randInt(rng, 2, 9), 2)]);
      const b = pick(rng, [D(randInt(rng, 2, 9), 1), D(randInt(rng, 11, 15), 1)]);
      return chance(rng, 0.5) ? { a, b } : { a: b, b: a };
    }
    const s = randInt(rng, 1, 9);
    const t = randInt(rng, 2, 9);
    if (chance(rng, 0.5)) return { a: D(s * P10(randInt(rng, 1, 3)), 0), b: D(t, randInt(rng, 1, 3)) };
    return { a: D(s, randInt(rng, 1, 2)), b: D(t, randInt(rng, 1, 2)) };
  };
  const makeNorm = (): It => {
    for (;;) {
      const it = make();
      const a = norm(it.a), b = norm(it.b);
      if (level < 3 && a.d + b.d === 0) continue; // 2,0 · 4 wäre keine Dezimalaufgabe
      return { a, b };
    }
  };
  const items = distinct(3, makeNorm, (it) => [fd(it.a), fd(it.b)].sort().join("·"));
  if (level === 1) {
    return {
      steps: [{ ...step(
        "Rechne erst ohne Komma, dann mit Komma.",
        items.map((it) => text(`${it.a.n} · ${it.b.n} = `, ngap(it.a.n * it.b.n), `, also ${fd(it.a)} · ${fd(it.b)} = `, ngap(mulD(it.a, it.b), mulMistakes(it.a, it.b)))),
        `Wie viele Nachkommastellen hat ${fd(items[0].a)}? Wie viele braucht dann das Ergebnis von ${fd(items[0].a)} · ${fd(items[0].b)}?`,
        items.map((it) => `${fd(it.a)} · ${fd(it.b)} = ${fd(mulD(it.a, it.b))}`).join(" | ") + " | Warum hat das Ergebnis so viele Nachkommastellen wie die Dezimalzahl?",
      ), hintRetry: `Beginne bei der ersten Zeile ohne Komma: ${items[0].a.n} · ${items[0].b.n}. Danach setzt du das Komma mit ${items[0].a.d + items[0].b.d === 1 ? "einer Nachkommastelle" : `${items[0].a.d + items[0].b.d} Nachkommastellen`}.` }],
    };
  }
  return {
    steps: [{ ...step(
      "Rechne im Kopf.",
      items.map((it) => text(`${fd(it.a)} · ${fd(it.b)} = `, ngap(mulD(it.a, it.b), mulMistakes(it.a, it.b)))),
      `Rechne zuerst ohne Komma. Wie viele Nachkommastellen haben ${fd(items[0].a)} und ${fd(items[0].b)} zusammen?`,
      items.map((it) => mulExplain(it.a, it.b)).join(" | ") + " | Warum hat das Ergebnis so viele Nachkommastellen wie beide Faktoren zusammen?",
    ), hintRetry: `Rechne die erste Zeile ohne Komma: ${items[0].a.n} · ${items[0].b.n}. Für das Komma zählst du ${stellenWort(items[0].a.d + items[0].b.d)}.` }],
  };
}

// dezimal-mult-komma-setzen --------------------------------------------------

const noTrailZero = (n: number) => n % 10 !== 0;

function multKommaSetzen(level: Level, rng: Rng): Draft {
  type It = { a: Dec; b: Dec };
  const baseLine = (it: It) => `${fmt(it.a.n)} · ${fmt(it.b.n)} = ${fmt(it.a.n * it.b.n)}`;
  if (level < 3) {
    const make = (): It | null => {
      const A = randInt(rng, 11, level === 1 ? 99 : 499);
      const B = randInt(rng, level === 1 ? 2 : 1, level === 1 ? 49 : 29);
      if (!noTrailZero(A) || !noTrailZero(B) || !noTrailZero(A * B)) return null;
      if (level === 1) {
        const da = pick(rng, [0, 1, 1, 2]);
        const db = 2 - da;
        if (da > 0 && String(A).length < da) return null;
        return { a: D(A, da), b: D(B, db) };
      }
      const lenP = String(A * B).length;
      const total = Math.min(5, lenP + pick(rng, [0, 1, 1, 2]));
      if (total < lenP) return null;
      const da = randInt(rng, 1, String(A).length + 1);
      const db = total - da;
      if (db < 1 || db > String(B).length + 1) return null;
      return { a: D(A, da), b: D(B, db) };
    };
    const items: It[] = [];
    const seen = new Set<string>();
    while (items.length < 3) {
      const it = make();
      if (!it || seen.has(String(it.a.n))) continue;
      seen.add(String(it.a.n));
      items.push(it);
    }
    const lines = items.map((it) => text(`${baseLine(it)}, also ${fd(it.a)} · ${fd(it.b)} = `, ngap(mulD(it.a, it.b), mulMistakes(it.a, it.b))));
    const main = { ...step(
      "Setze das Komma. Nutze die Rechnung ohne Komma.",
      lines,
      `Zähle bei ${fd(items[0].a)} und ${fd(items[0].b)} die Ziffern hinter dem Komma. Wie viele Stellen hat das Ergebnis?`,
      items.map((it) => `${fd(it.a)} · ${fd(it.b)}: ${stellenWort(it.a.d + it.b.d)} → ${fd(mulD(it.a, it.b))}`).join(" | ") + " | Warum darfst du das Komma nicht einfach weglassen?",
    ), hintRetry: `In der ersten Zeile steht ${baseLine(items[0])}. ${fd(items[0].a)} und ${fd(items[0].b)} haben zusammen ${items[0].a.d + items[0].b.d} Nachkommastellen.` };
    if (level === 2) return { steps: [main] };
    const f = items[0];
    return {
      steps: [
        step(
          `Wie viele Nachkommastellen hat ${fd(f.a)} · ${fd(f.b)}?`,
          [text(`${fd(f.a)} hat `, ngap(f.a.d), `, ${fd(f.b)} hat `, ngap(f.b.d), ", das Ergebnis hat ", ngap(f.a.d + f.b.d, [mk(Math.max(f.a.d, f.b.d), "Beim Multiplizieren werden die Nachkommastellen addiert.")]), " Nachkommastellen.")],
          `Wie viele Ziffern stehen bei ${fd(f.a)} und ${fd(f.b)} hinter dem Komma?`,
          `${f.a.d} + ${f.b.d} = ${f.a.d + f.b.d}`,
        ),
        main,
      ],
    };
  }
  // Serie aus einer Grundaufgabe
  let A: number, B: number;
  do { A = randInt(rng, 101, 499); B = randInt(rng, 12, 49); } while (!noTrailZero(A) || !noTrailZero(B) || !noTrailZero(A * B));
  const P = A * B;
  const combos = shuffle(rng, [[2, 2], [0, 3], [1, 1], [3, 0], [1, 2], [3, 1], [2, 0], [0, 2], [3, 2]]).slice(0, 3);
  const items = combos.map(([da, db]) => ({ a: D(A, da), b: D(B, db) }));
  const missCombo = shuffle(rng, [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3], [0, 1], [3, 3]]).find(([da, db]) => !combos.some(([x, y]) => x + y === da + db))!;
  const miss = { a: D(A, missCombo[0]), b: D(B, missCombo[1]) };
  const missP = mulD(miss.a, miss.b);
  return {
    intro: [text(`Es gilt ${fmt(A)} · ${fmt(B)} = ${fmt(P)}.`)],
    steps: [{
      ...step(
        "Nutze die Rechnung oben und ergänze.",
        [
          ...items.map((it) => text(`${fd(it.a)} · ${fd(it.b)} = `, ngap(mulD(it.a, it.b), mulMistakes(it.a, it.b)))),
          text(ngap(norm(miss.a), commaMistakes(norm(miss.a), "Prüfe: Wie viele Nachkommastellen braucht der Faktor, damit das Ergebnis stimmt?")), ` · ${fd(miss.b)} = ${fd(missP)}`),
        ],
        `In der letzten Zeile: ${fd(miss.b)} hat ${miss.b.d} Nachkommastellen, ${fd(missP)} hat ${places(missP)}. Wie viele bleiben für den gesuchten Faktor?`,
        [...items, miss].map((it) => `${fd(it.a)} · ${fd(it.b)} = ${fd(mulD(it.a, it.b))} (${stellenWort(it.a.d + it.b.d)})`).join(" | "),
      ),
      hintRetry: `In der letzten Zeile hat ${fd(missP)} ${stellenWort(places(missP))}, ${fd(miss.b)} hat ${stellenWort(miss.b.d)}. Die Differenz ${places(missP)} − ${places(miss.b)} = ${places(missP) - places(miss.b)} nennt die Nachkommastellen des gesuchten Faktors.`,
    }],
  };
}

// dezimal-mult-schriftlich ---------------------------------------------------

/** Lösungsweg der schriftlichen Multiplikation: je Ziffer des zweiten Faktors ein Teilprodukt mit Überträgen */
function mulWorked(n: number, m: number): WorkedLine[] {
  const lines: WorkedLine[] = [];
  const digits = String(m).split("").map(Number);
  digits.forEach((digit) => {
    if (digit === 0) return;
    let carry = 0;
    const notes: string[] = [];
    String(n).split("").map(Number).reverse().forEach((nd) => {
      const prod = nd * digit + carry;
      const out = prod % 10;
      const nextCarry = Math.floor(prod / 10);
      notes.push(`${nd} · ${digit}${carry ? ` + ${carry}` : ""} = ${prod}: ${out} notieren${nextCarry ? `, ${nextCarry} Übertrag` : ""}`);
      carry = nextCarry;
    });
    lines.push({ title: `Ziffer ${digit}`, text: `${digit} mal jede Ziffer von rechts nach links.`, calc: [`${digit} · ${fmt(n)} = ${fmt(n * digit)}`] });
    lines.push({ title: "Überträge", text: notes.join("; ") });
  });
  if (digits.filter((d) => d > 0).length > 1) {
    const partials = digits.map((digit, idx) => digit * n * P10(digits.length - 1 - idx)).filter((p) => p > 0);
    lines.push({ title: "Teilprodukte addieren", text: "Die Teilprodukte stellenweise addieren.", calc: [`${partials.join(" + ")} = ${fmt(n * m)}`] });
  }
  return lines;
}

function multSchriftlich(level: Level, rng: Rng): Draft {
  let a: Dec, b: Dec;
  if (level === 1) {
    let n: number;
    do n = randInt(rng, 102, 999); while (!noTrailZero(n));
    a = D(n, pick(rng, [1, 2, 2]));
    b = D(randInt(rng, 3, 9), 0);
  } else if (level === 2) {
    let x: number, y: number;
    do { x = randInt(rng, 12, 99); y = randInt(rng, 12, 99); } while (!noTrailZero(x) || !noTrailZero(y));
    a = D(x, 1);
    b = D(y, 1);
  } else {
    let x: number, y: number;
    do {
      x = randInt(rng, 102, 999);
      y = chance(rng, 0.35) ? randInt(rng, 1, 9) * 100 + randInt(rng, 1, 9) : randInt(rng, 102, 999);
    } while (!noTrailZero(x) || !noTrailZero(y) || String(y).slice(1, 2) === "0" && String(y).slice(2) === "0");
    a = D(x, pick(rng, [1, 2, 2]));
    b = D(y, 2);
  }
  const P = mulD(a, b);
  // Verfahrenswahl mul (methods.ts): Gittermethode für die Ziffernrechnung ohne Komma, danach wie immer die Kommasetzung (zweiter Schritt,
  // ein eigenes Feld – im Gitter gibt es kein Komma). Aufbau-Gitter wie bei den natürlichen Zahlen (PLAN-SCHRIFTLICH-DYNAMISCH P5):
  // Stufe 1 geführt (Kästchen bzw. Teilprodukte geprüft), ab Stufe 2 nur das Ergebnis; Merkzahlen und Überträge sind Notizen.
  const gitter = useMethod("mul") === "gitter";
  let old: Content;
  if (gitter) old = latticeSchema(a.n, b.n, { cells: "gap", result: "gap" });
  else if (level === 1) {
    // bisher: freiwillige Übertragszeile aus Notizfeldern in allen Spalten des Ergebnisses
    const base = mulSchema(a.n, b.n, { parts: "none", result: "gap", carry: "none" });
    if (base.t !== "column") throw new Error("Schema");
    const w = base.rows[0].cells.length;
    const lenP = String(a.n * b.n).length;
    const carryCells = base.rows[0].cells.map((_, i): NumberGap | null => (i >= w - lenP ? { gap: "number", answer: 0, width: 1, free: true } : null));
    old = { t: "column", rows: [base.rows[0], { cells: carryCells, carry: true }, ...base.rows.slice(1)], rules: [1] };
  } else old = mulSchema(a.n, b.n, { parts: "gap", result: "gap" });
  const schema = keyLike(mulBuildV(a.n, b.n, { guided: level === 1 }, { parts: level === 1 ? "none" : "gap", result: "gap" }), old);
  const lastDigitB = b.n % 10;
  const lastProduct = (a.n % 10) * lastDigitB;
  const lastCarry = Math.floor(lastProduct / 10);
  // einstelliger zweiter Faktor: dann gibt es keine „nächste Ziffer“, der erste Schritt ist die letzte Ziffer von a
  const singleB = b.d === 0 && b.n < 10;
  const lastDigitA = a.n % 10;
  const firstProduct = lastDigitA * b.n;
  const firstCarry = Math.floor(firstProduct / 10);
  return {
    steps: [
      { ...step(
        `Rechne ${fd(a)} · ${fd(b)} zuerst ohne Komma.`,
        [schema],
        gitter ? `${LATTICE_INTRO} ${LATTICE_DIAG}${level === 1 ? "" : " Kästchen und Überträge sind Notizen – geprüft werden die Ziffern am Rand."}`
          : level === 1 ? `Multipliziere ${fd(a)} · ${fd(b)} Ziffer für Ziffer von rechts. Überträge notierst du in der kleinen Zeile.`
            : `Rechne ohne Komma ${fmt(a.n)} · ${fmt(b.n)}. Beginne mit der letzten Ziffer ${lastDigitB} von ${fmt(b.n)}: Was ist ${fmt(a.n)} · ${lastDigitB}?`,
        `${fmt(a.n)} · ${fmt(b.n)} = ${fmt(a.n * b.n)}`,
      ), hintRetry: gitter ? `Trage ${fmt(a.n)} oben und ${fmt(b.n)} rechts am Gitter ein. Multipliziere Zelle für Zelle und addiere dann die Diagonalen.` : singleB
        ? `Beginne rechts mit der letzten Ziffer von ${fd(a)}: ${lastDigitA} · ${b.n} = ${firstProduct}. ${firstCarry > 0 ? `Die ${firstProduct % 10} schreibst du hin, die ${firstCarry} merkst du dir.` : `Die ${firstProduct} schreibst du hin, einen Übertrag gibt es nicht.`}`
        : `Beginne rechts: ${lastDigitA} · ${lastDigitB} = ${lastProduct}${lastCarry > 0 ? `, die ${lastProduct % 10} schreibst du hin und die ${lastCarry} merkst du dir.` : `, die ${lastProduct} schreibst du hin, einen Übertrag gibt es nicht.`} Rechne so mit jeder Ziffer von ${fmt(a.n)} weiter.`, worked: gitter ? latticeWorked(a.n, b.n, { intro: `Rechne zuerst ohne Komma: ${fmt(a.n)} · ${fmt(b.n)}. Schreibe ${fmt(a.n)} über das Gitter und ${fmt(b.n)} rechts daneben. ${LATTICE_INTRO}` }) : mulWorked(a.n, b.n) },
      { ...step(
        "Setze jetzt das Komma.",
        [text(`${fd(a)} · ${fd(b)} = `, ngap(P, mulMistakes(a, b)))],
        byMethod<"mul", string>("mul", { standard: `Wie viele Nachkommastellen haben ${fd(a)} und ${fd(b)} zusammen?`,
          gitter: `Wie viele Nachkommastellen haben ${fd(a)} und ${fd(b)} zusammen? Die Ziffern liest du am Rand des Gitters ab.` }),
        `${stellenWort(a.d)} + ${stellenWort(b.d)} = ${stellenWort(a.d + b.d)} → ${fd(a)} · ${fd(b)} = ${productText(a, b)}. Warum zählt man die Nachkommastellen erst am Ende?`,
      ), hintRetry: `Die Faktoren ${fd(a)} und ${fd(b)} haben zusammen ${nkStellen(a.d + b.d)}. Zähle im Ergebnis von rechts so viele Stellen ab; dort setzt du das Komma.` },
    ],
  };
}

// dezimal-mult-ueberschlag ---------------------------------------------------

/** höchste Stelle runden (für Überschläge) */
function roundLeadDec(x: Dec): Dec {
  const v = norm(x);
  const lenInt = String(Math.floor(val(v))).length;
  const exp = val(v) >= 1 ? lenInt - 1 : -(String(v.n).padStart(v.d, "0").search(/[1-9]/) + 1);
  // auf die Stelle 10^exp runden
  const unitShift = v.d + exp; // so viele Stellen der ganzen Zahl n fallen weg
  if (unitShift <= 0) return v;
  const p = P10(unitShift);
  const r = Math.round(v.n / p) * p;
  return norm(D(r, v.d));
}

function commaOptions(p: Dec): string[] {
  return [-2, -1, 0, 1].map((k) => fd(shift(p, k)));
}

function multUeberschlag(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const mk1 = () => { let t: number; do t = randInt(rng, 11, 94); while (t % 10 === 5 || t % 10 === 0); return D(t, 1); };
    let a: Dec, b: Dec;
    do { a = mk1(); b = mk1(); } while (eqD(a, b));
    const ra = Math.round(val(a)), rb = Math.round(val(b));
    const p = mulD(a, b);
    const floorMsg = "Runde: Ab 5 Zehnteln wird aufgerundet.";
    return {
      steps: [
        { ...step(
          "Runde beide Faktoren auf Ganze und überschlage.",
          [text(`${fd(a)} · ${fd(b)} ≈ `, ngap(ra, [mk(Math.floor(val(a)), floorMsg), mk(Math.ceil(val(a)), floorMsg)]), " · ", ngap(rb, [mk(Math.floor(val(b)), floorMsg), mk(Math.ceil(val(b)), floorMsg)]), " = ", ngap(ra * rb))],
          `Schau bei ${fd(a)} und ${fd(b)} auf die Zehntel: ab 5 rundest du auf, bis 4 ab.`,
          `${fd(a)} · ${fd(b)} ≈ ${ra} · ${rb} = ${ra * rb}`,
        ), hintRetry: `Runde zuerst ${fd(a)} auf Ganze. Danach runde ${fd(b)} und multipliziere die beiden gerundeten Zahlen.` },
        step(
          `Welches Ergebnis von ${fd(a)} · ${fd(b)} ist richtig?`,
          [choice(rng, fd(p), commaOptions(p))],
          `Vergleiche die Angebote mit deinem Überschlag zu ${fd(a)} · ${fd(b)}. Welches liegt am nächsten?`,
          `${fd(a)} · ${fd(b)} = ${fd(p)}, das passt zum Überschlag ${ra * rb}.`,
        ),
      ],
    };
  }
  if (level === 2) {
    let a: number, b: number;
    do { a = randInt(rng, 11, 94); } while (a % 10 === 5 || a % 10 === 0);
    do { b = randInt(rng, 1005, 9494); } while (Math.floor(b / 100) % 10 === 5 || b % 10 === 0);
    const A = D(a, 2), B = D(b, 1);
    const ra = D(Math.round(a / 10), 1);
    const rb = Math.round(b / 1000) * 100;
    const est = mulD(ra, D(rb, 0));
    const p = mulD(A, B);
    return {
      steps: [
        { ...step(
          `Runde ${fd(A)} auf Zehntel und ${fd(B)} auf Hunderter. Überschlage.`,
          [text(`${fd(A)} · ${fd(B)} ≈ `, ngap(ra, commaMistakes(ra, "Auf Zehntel runden heißt: eine Stelle nach dem Komma bleibt.")), " · ", ngap(rb, commaMistakes(D(rb, 0), "Auf Hunderter runden: Die Zahl endet auf 00.")), " = ", ngap(est, mulMistakes(ra, D(rb, 0))))],
          `Welche Ziffer entscheidet beim Runden von ${fd(A)} auf Zehntel? Und bei ${fd(B)} auf Hunderter?`,
          `${fd(A)} · ${fd(B)} ≈ ${fd(ra)} · ${rb} = ${fd(est)}`,
        ), hintRetry: `Bei ${fd(A)} entscheidet die Hundertstelziffer ${digitOf(A, -2)}, bei ${fd(B)} die Zehnerziffer ${digitOf(B, 1)}. Ab 5 rundest du auf, sonst ab.` },
        step(
          `Welches Ergebnis von ${fd(A)} · ${fd(B)} ist richtig?`,
          [choice(rng, fd(p), commaOptions(p))],
          `Vergleiche die Angebote mit deinem Überschlag zu ${fd(A)} · ${fd(B)}. Welches liegt am nächsten?`,
          `${fd(A)} · ${fd(B)} = ${fd(p)} – das passt zum Überschlag ${fd(est)}.`,
        ),
      ],
    };
  }
  let A: Dec, B: Dec;
  do {
    A = rDec(rng, randInt(rng, 1, 99), randInt(rng, 1, 2));
    B = pick(rng, [rDec(rng, 0, 2), rDec(rng, randInt(rng, 1, 9), randInt(rng, 1, 2))]);
  } while (val(B) < 0.12);
  const p = mulD(A, B);
  const ra = roundLeadDec(A), rb = roundLeadDec(B);
  return {
    steps: [step(
      `Welches Ergebnis von ${fd(A)} · ${fd(B)} ist richtig? Überschlage.`,
      [choice(rng, fd(p), commaOptions(p))],
      `Runde ${fd(A)} und ${fd(B)} je auf ihre höchste Stelle. Womit rechnest du dann?`,
      `Überschlag: ${fd(ra)} · ${fd(rb)} = ${fd(mulD(ra, rb))}, also ${fd(A)} · ${fd(B)} = ${fd(p)}`,
    )],
  };
}

// dezimal-mult-vergleich -----------------------------------------------------

/** <, =, > mit derselben gezielten Rückmeldung für beide falschen Zeichen (nennt das richtige nicht) */
const cmpSel = (answer: number, message: string): SelectGap => ({ ...sel(CMP, answer), mistakes: [0, 1, 2].filter((o) => o !== answer).map((option) => ({ option, message })) });

function multVergleich(level: Level, rng: Rng): Draft {
  type Line = { parts: Inline[]; why: string };
  const lines: Line[] = [];
  const seen = new Set<string>();
  let firstHint = "";
  let firstRetry: string | undefined;
  const add = (l: Line, key: string, hint: string, retry?: string) => { if (!seen.has(key)) { if (!lines.length) { firstHint = hint; firstRetry = retry; } seen.add(key); lines.push(l); } };
  let guard = 0;
  while (lines.length < 3 && guard++ < 200) {
    if (level === 1) {
      const a = rDec(rng, randInt(rng, 1, 30), randInt(rng, 1, 2));
      const b = pick(rng, ["0,5", "0,8", "0,9", "0,3", "0,75", "0,99", "1,2", "1,5", "2,5", "1,1", "1,01", "3,5"].map(dec));
      const c = cmpDecs(mulD(a, b), a);
      const flip = chance(rng, 0.3);
      const why = `${fd(b)} ist ${val(b) < 1 ? "kleiner" : "größer"} als 1, also wird ${fd(a)} ${val(b) < 1 ? "kleiner" : "größer"}.`;
      const msg = `${fd(b)} ist ${val(b) < 1 ? "kleiner" : "größer"} als 1. Wird das Produkt ${fd(a)} · ${fd(b)} dadurch größer oder kleiner als ${fd(a)}?`;
      add({ parts: flip ? [`${fd(a)} `, cmpSel(cmpIdx(-c), msg), ` ${fd(a)} · ${fd(b)}`] : [`${fd(a)} · ${fd(b)} `, cmpSel(cmpIdx(c), msg), ` ${fd(a)}`], why }, fd(a) + fd(b), `Ist ${fd(b)} größer oder kleiner als 1?`);
    } else if (level === 2) {
      const pairs: [string, string][] = [["0,2", "5"], ["0,25", "4"], ["0,4", "2,5"], ["0,5", "2"], ["0,8", "1,25"], ["0,125", "8"]];
      const [x, y] = pick(rng, pairs);
      let a = dec(x), b = dec(y);
      const kind = randInt(rng, 0, 4);
      if (kind === 1) b = addD(b, dec(pick(rng, ["0,1", "0,05", "0,5"])));
      if (kind === 2) b = subD(b, dec(pick(rng, ["0,1", "0,05"])));
      if (kind === 3) { a = D(randInt(rng, 1, 9), 1); b = D(randInt(rng, 1, 9), 1); }
      if (kind === 4) { a = D(randInt(rng, 11, 19), 1); b = D(randInt(rng, 101, 150), 2); }
      const swapped = chance(rng, 0.5);
      if (swapped) [a, b] = [b, a];
      const [changed, other] = swapped ? [a, b] : [b, a];
      const p = mulD(a, b);
      const c = cmpDecs(p, D(1, 0));
      const why = kind === 3 ? "Beide Faktoren sind kleiner als 1, also ist das Produkt kleiner als 1." : kind === 4 ? "Beide Faktoren sind größer als 1, also ist das Produkt größer als 1." : `${fd(a)} · ${fd(b)} = ${fd(p)}`;
      const msg = kind === 3 ? "Beide Faktoren sind kleiner als 1. Kann das Produkt dann 1 erreichen?"
        : kind === 4 ? "Beide Faktoren sind größer als 1. Kann das Produkt dann 1 oder weniger sein?"
        : `Denk an das bekannte Produkt ${x} · ${y} = 1 und vergleiche die Faktoren damit.`;
      const known = kind <= 2;
      add({ parts: [`${fd(a)} · ${fd(b)} `, cmpSel(cmpIdx(c), msg), " 1"], why }, fd(a) + fd(b),
        known ? `Du kennst ${x} · ${y} = 1. Wie passen die Faktoren ${fd(a)} und ${fd(b)} in der ersten Zeile dazu?` : `Sind ${fd(a)} und ${fd(b)} größer oder kleiner als 1?`,
        known ? (kind === 0 ? `Setze ${fd(a)} · ${fd(b)} neben ${x} · ${y} = 1. Sind die Faktoren gleich geblieben?`
            : `Hier steht ${fd(changed)} statt ${y}, der andere Faktor ${fd(other)} bleibt. Ist ${fd(changed)} größer oder kleiner als ${y}?`)
          : `${fd(a)} · 1 wäre ${fd(a)}. Wird ${fd(a)} · ${fd(b)} größer oder kleiner als dieser Wert?`);
    } else {
      const a = rDec(rng, randInt(rng, 1, 20), 1);
      const b = rDec(rng, randInt(rng, 1, 9), 1);
      const i = randInt(rng, -1, 1) || 1;
      const j = pick(rng, [-i, -i, -i + 1, -i - 1]);
      const c2 = shift(a, i), d2 = shift(b, j);
      const c = cmpDecs(mulD(a, b), mulD(c2, d2));
      const net = i + j;
      const sizeWord = ["", "Zehntel", "Hundertstel", "Tausendstel"][-net] ?? `${fmt(P10(-net))}-tel`;
      const why = `Bei ${fd(a)} · ${fd(b)} und ${fd(c2)} · ${fd(d2)}: ` + (net === 0
        ? "Die Verschiebungen heben sich auf – die Produkte sind gleich."
        : `Das Komma wandert insgesamt ${Math.abs(net)} Stelle${Math.abs(net) === 1 ? "" : "n"} ${net > 0 ? "nach rechts" : "nach links"} – das rechte Produkt ist ${net > 0 ? `${fmt(P10(net))}-mal so groß` : `nur ein ${sizeWord} so groß`}.`);
      const msg = `Vergleiche Faktor für Faktor: Um wie viele Stellen und in welche Richtung ist das Komma von ${fd(a)} zu ${fd(c2)} und von ${fd(b)} zu ${fd(d2)} gewandert? Heben sich die Verschiebungen auf?`;
      add({ parts: [`${fd(a)} · ${fd(b)} `, cmpSel(cmpIdx(c), msg), ` ${fd(c2)} · ${fd(d2)}`], why }, fd(a) + fd(b) + fd(c2), `Um wie viele Stellen ist das Komma von ${fd(a)} zu ${fd(c2)} gewandert?`);
    }
  }
  return {
    steps: [{ ...step(
      "Setze <, = oder > ein, ohne auszurechnen.",
      lines.map((l) => text(l.parts)),
      firstHint,
      lines.map((l) => l.why).join(" | "),
    ), ...(firstRetry ? { hintRetry: firstRetry } : {})}],
  };
}

const cmpDecs = (a: Dec, b: Dec) => { const x = qD(a), y = qD(b); return qCmp(x, y); };

// dezimal-mult-fehler ---------------------------------------------------------

const TF_STATEMENTS: { s: string; ok: boolean; why: string }[] = [
  { s: "Das Produkt zweier Zahlen ist immer größer als jeder der beiden Faktoren.", ok: false, why: "Gegenbeispiel: 4 · 0,5 = 2, und 2 ist kleiner als 4." },
  { s: "Multipliziert man eine Zahl mit einer Zahl kleiner als 1, wird das Ergebnis kleiner als die Zahl.", ok: true, why: "Man nimmt nur einen Teil der Zahl, z. B. 6 · 0,5 = 3." },
  { s: "Das Produkt zweier Zahlen, die kleiner als 1 sind, ist wieder kleiner als 1.", ok: true, why: "Ein Teil von etwas Kleinerem als 1 bleibt kleiner als 1, z. B. 0,9 · 0,9 = 0,81." },
  { s: "Das Produkt zweier Zahlen, die größer als 1 sind, ist größer als 1.", ok: true, why: "Z. B. 1,1 · 1,2 = 1,32." },
  { s: "Das Produkt hat immer genau so viele Nachkommastellen wie beide Faktoren zusammen.", ok: false, why: "Gegenbeispiel: 0,5 · 0,2 = 0,10 = 0,1 – die Endnull fällt weg." },
  { s: "Das Produkt aus einer Dezimalzahl und einer natürlichen Zahl hat immer Nachkommastellen.", ok: false, why: "Gegenbeispiel: 0,5 · 2 = 1." },
  { s: "Beim Multiplizieren von Dezimalzahlen schreibt man Komma unter Komma.", ok: false, why: "Man rechnet ohne Komma und zählt dann die Nachkommastellen zusammen." },
  { s: "Verschiebt man in einem Faktor das Komma eine Stelle nach rechts und im anderen eine Stelle nach links, bleibt das Produkt gleich.", ok: true, why: "Ein Faktor wird 10-mal so groß, der andere ein Zehntel so groß, z. B. 2,5 · 4 = 25 · 0,4." },
  { s: "Verdoppelt man einen Faktor, verdoppelt sich auch das Produkt.", ok: true, why: "Z. B. 3 · 0,5 = 1,5 und 6 · 0,5 = 3." },
  { s: "Das Produkt zweier Zahlen zwischen 0 und 1 kann größer als 1 sein.", ok: false, why: "Man nimmt einen Teil von einer Zahl kleiner als 1 – das bleibt kleiner als 1, z. B. 0,9 · 0,8 = 0,72." },
  { s: "Mal 0,5 rechnen ist dasselbe wie durch 2 teilen.", ok: true, why: "0,5 ist die Hälfte, z. B. 8 · 0,5 = 4 = 8 : 2." },
  { s: "Mal 0,1 rechnen ist dasselbe wie durch 100 teilen.", ok: false, why: "Gegenbeispiel: 5 · 0,1 = 0,5, aber 5 : 100 = 0,05. Mal 0,1 ist dasselbe wie durch 10 teilen." },
  { s: "Ist ein Faktor größer als 1, ist das Produkt größer als der andere Faktor.", ok: true, why: "Z. B. 1,5 · 4 = 6, und 6 ist größer als 4." },
  { s: "Mal 0,25 rechnen ist dasselbe wie durch 4 teilen.", ok: true, why: "0,25 ist ein Viertel, z. B. 8 · 0,25 = 2 = 8 : 4." },
];

function multFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    let a: Dec, b: Dec;
    do {
      a = rDec(rng, randInt(rng, 1, 9), 1);
      b = pick(rng, [rDec(rng, randInt(rng, 1, 9), 1), rDec(rng, randInt(rng, 1, 3), 2)]);
    } while (!noTrailZero(a.n * b.n));
    const p = mulD(a, b);
    const kind = pick(rng, [0, 0, 1, 1, 2]);
    const shown = kind === 0 ? p : kind === 1 ? D(a.n * b.n, Math.max(a.d, b.d)) : D(a.n * b.n + pick(rng, [-10, 10, -1, 1]) * (chance(rng, 0.5) ? 1 : 10), p.d);
    const options = ["Die Rechnung stimmt.", "Das Komma steht an der falschen Stelle.", "Die Ziffern sind falsch."];
    const optMsgs = [
      "Rechne ohne Komma nach und zähle die Nachkommastellen beider Faktoren zusammen. Kommt dasselbe heraus?",
      `Zähle die Nachkommastellen: ${fd(a)} hat ${a.d}, ${fd(b)} hat ${b.d}. Wie viele hat das Ergebnis von ${name}?`,
      `Rechne ohne Komma nach: ${fmt(a.n)} · ${fmt(b.n)}. Stehen dieselben Ziffern im Ergebnis von ${name}?`,
    ];
    const steps = [step("Stimmt die Rechnung? Wenn nicht: Was ist falsch?", [{ ...fixedChoice(options, kind), mistakes: optMsgs.map((message, option) => ({ option, message })).filter((m) => m.option !== kind) } as Content],
      `Rechne ${fd(a)} · ${fd(b)} ohne Komma nach. Wie viele Nachkommastellen haben ${fd(a)} und ${fd(b)} zusammen?`,
      kind === 0 ? `${mulExplain(a, b)}. Die Rechnung stimmt.` : kind === 1 ? `${name} hat das Komma wie beim Addieren gesetzt. ${mulExplain(a, b)}` : `${fmt(a.n)} · ${fmt(b.n)} = ${fmt(a.n * b.n)} – ${name} hat sich verrechnet.`)];
    steps.push({ ...step("Rechne richtig.", [text(`${fd(a)} · ${fd(b)} = `, ngap(p, [...(kind > 0 ? [mk(shown, `So hat ${name} gerechnet.`)] : []), ...mulMistakes(a, b)]))], `Wie viele Nachkommastellen haben ${fd(a)} und ${fd(b)} zusammen?`, mulExplain(a, b)), hintRetry: `Rechne zuerst ohne Komma: ${a.n} · ${b.n}. Danach setzt du das Komma nach ${stellenWort(a.d + b.d)}.`, showIf: { step: 0, equals: [1, 2] } });
    return { intro: [text(`${name} hat gerechnet: ${fd(a)} · ${fd(b)} = ${fd(shown)}`)], steps };
  }
  if (level === 2) {
    // Produkte mit Endnull: das Ergebnis hat scheinbar zu wenige Nachkommastellen
    const pool: [string, string][] = [
      ["0,25", "0,4"], ["1,5", "0,4"], ["0,5", "0,6"], ["2,5", "0,8"], ["0,75", "0,4"], ["1,25", "0,8"], ["0,2", "0,5"], ["3,5", "0,2"],
      ["0,15", "0,6"], ["4,5", "0,2"], ["0,35", "0,2"], ["2,4", "0,5"], ["1,2", "0,5"], ["0,45", "0,2"], ["0,125", "0,8"], ["6,5", "0,4"],
    ];
    const chosen = shuffle(rng, pool).slice(0, 4).map(([x, y]) => (chance(rng, 0.5) ? [dec(x), dec(y)] : [dec(y), dec(x)]));
    let oks = chosen.map(() => chance(rng, 0.5));
    if (oks.every(Boolean)) oks[0] = false;
    if (!oks.some(Boolean)) oks[1] = true;
    oks = oks.slice();
    const items = chosen.map(([a, b], i) => {
      const p = mulD(a, b);
      const shown = oks[i] ? p : shift(p, pick(rng, [-1, 1]));
      return { s: `${fd(a)} · ${fd(b)} = ${fd(shown)}`, ok: oks[i], expl: `${fd(a)} · ${fd(b)} = ${fd(D(a.n * b.n, a.d + b.d), true)} = ${fd(p)}`,
        msg: `Rechne ${fmt(a.n)} · ${fmt(b.n)} ohne Komma und setze das Komma nach ${a.d + b.d} Nachkommastellen – erst danach fallen Endnullen weg.` };
    });
    const mc = multi(rng, items.map((it) => ({ s: it.s, ok: it.ok }))) as Extract<Content, { t: "choice" }>;
    return {
      steps: [step(
        "Welche Rechnungen stimmen?",
        [{ ...mc, mistakes: items.filter((it) => !it.ok).map((it) => ({ option: mc.options.indexOf(it.s), message: it.msg })) }],
        `Rechne ${fd(chosen[0][0])} · ${fd(chosen[0][1])} ohne Komma. Setze das Komma vor dem Streichen der Endnullen.`,
        items.map((it) => it.expl).join(" | "),
      )],
    };
  }
  let chosen: typeof TF_STATEMENTS;
  do chosen = shuffle(rng, TF_STATEMENTS).slice(0, 4); while (chosen.every((c) => c.ok) || chosen.every((c) => !c.ok));
  const examplePair = chosen.map((c) => [...new Set(c.s.match(/\d+(?:,\d+)?/g) ?? [])]).find((ns) => ns.length >= 2) ?? ["1", "2"];
  return {
    intro: [text("Alle Zahlen in den Aussagen sind größer als 0.")],
    steps: [step(
      "Welche Aussagen sind richtig?",
      [{ t: "choice", options: chosen.map((c) => c.s), answer: chosen.map((c, i) => (c.ok ? i : -1)).filter((i) => i >= 0), multiple: true,
        mistakes: chosen.map((c, option) => ({ option, message: c.why, ok: c.ok })).filter((m) => !m.ok).map(({ option, message }) => ({ option, message })) }],
      `Prüfe jede Aussage mit zwei passenden Zahlen, etwa ${examplePair[0]} und ${examplePair[1]}. Rechne damit nach.`,
      chosen.map((c) => `${c.ok ? "Richtig" : "Falsch"}: ${c.why}`).join(" | "),
    )],
  };
}

// dezimal-mult-faktoren-finden -----------------------------------------------

function multFaktoren(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const P = dec(pick(rng, ["1,2", "0,6", "2,4", "3,6", "1,8", "4,8", "0,8", "2,8", "1,5", "0,24", "0,36", "5,6", "6,4", "0,48", "7,2", "2,1", "3,2", "0,9"]));
    const cands = ["2", "3", "4", "5", "6", "8", "9", "0,2", "0,3", "0,4", "0,5", "0,6", "0,8", "0,9", "1,2", "0,03", "0,04", "0,06", "0,08", "12", "16"].map(dec)
      .map((a) => ({ a, c: divD(P, a) }))
      .filter((x): x is { a: Dec; c: Dec } => !!x.c && places(x.c) <= 2 && !eqD(x.a, x.c) && val(x.c) >= 0.01 && !eqD(x.c, P) && val(x.c) < 100 && norm(x.c).n <= 24);
    // kein Paar doppelt (2 · 0,4 und 0,4 · 2 sind dieselbe Gleichung)
    const items: { a: Dec; c: Dec }[] = [];
    for (const x of shuffle(rng, cands)) {
      if (items.length < 3 && !items.some((y) => eqD(y.a, x.c) && eqD(y.c, x.a))) items.push(x);
    }
    if (items.length < 3) return multFaktoren(level, rng);
    return {
      steps: [{ ...step(
        `Ergänze den fehlenden Faktor. Das Produkt ist immer ${fd(P)}.`,
        items.map((it, i) => (i % 2 === 0
          ? text(`${fd(it.a)} · `, ngap(it.c, commaMistakes(it.c, "Prüfe die Nachkommastellen: Zusammen müssen es so viele sein wie beim Produkt.")), ` = ${fd(P)}`)
          : text(ngap(it.c, commaMistakes(it.c, "Prüfe die Nachkommastellen: Zusammen müssen es so viele sein wie beim Produkt.")), ` · ${fd(it.a)} = ${fd(P)}`))),
        `Welche Zahl mal ${fd(items[0].a)} ergibt ohne Komma die Ziffern von ${fd(P)}? Setze danach das Komma.`,
        items.map((it) => `${fd(it.a)} · ${fd(it.c)} = ${fd(P)}`).join(" | "),
      ), hintRetry: `In der ersten Zeile rechnest du ${fmt(P.n)} : ${fmt(items[0].a.n)} ohne Komma. Danach setzt du das Komma so, dass ${fd(P)} herauskommt.` }],
    };
  }
  if (level === 2) {
    const [x, y] = pick(rng, [[5, 4], [5, 8], [2, 5], [4, 25], [25, 8], [5, 6], [15, 4], [12, 5], [8, 125], [5, 14], [2, 35], [6, 5]]);
    const pd = randInt(rng, 0, 3);
    const P = norm(D(x * y, pd));
    const das = shuffle(rng, [-1, 0, 1, 2, 3]).slice(0, 3);
    const firstA = shift(D(x, 0), -das[0]);
    const lines = das.map((da) => {
      const a = shift(D(x, 0), -da);
      const b = divD(P, a)!;
      const bj = Math.round(Math.log10(val(b) / y));
      const start = Math.max(bj - 3, Math.min(bj, bj - randInt(rng, 0, 3)));
      const opts = [0, 1, 2, 3].map((t) => fd(shift(D(y, 0), start + t)));
      return { parts: [`${fd(a)} · `, sel(opts, bj - start), ` = ${fd(P)}`] as Inline[], expl: `${fd(a)} · ${fd(b)} = ${fd(P)}` };
    });
    return {
      steps: [step(
        "Wähle den zweiten Faktor so, dass das Produkt stimmt.",
        lines.map((l) => text(l.parts)),
        `Probiere die Angebote der ersten Zeile aus. Welches ergibt mit ${fd(firstA)} das Produkt ${fd(P)}?`,
        lines.map((l) => l.expl).join(" | "),
      )],
    };
  }
  for (;;) {
    const ds = shuffle(rng, [2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
    const big = chance(rng, 0.6);
    const arr = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(([i, j, k]) => ({ a: D(ds[i] * 10 + ds[j], 1), b: ds[k] }));
    const vals = arr.map((x) => x.a.n * x.b);
    const best = big ? Math.max(...vals) : Math.min(...vals);
    if (vals.filter((v) => v === best).length > 1) continue;
    const win = arr[vals.indexOf(best)];
    const opts = arr.map((x) => `${fd(x.a)} · ${x.b}`);
    const p = mulD(win.a, D(win.b, 0));
    return {
      steps: [
        { ...step(
          `Setze die Ziffern ${ds.join(", ")} so in ▢,▢ · ▢ ein, dass das Produkt möglichst ${big ? "groß" : "klein"} wird.`,
          [choice(rng, `${fd(win.a)} · ${win.b}`, opts)],
          `Die ${big ? "größte" : "kleinste"} der Ziffern ${ds.join(", ")} gehört in den Faktor ohne Komma. Welche der anderen beiden kommt vor das Komma, welche dahinter?`,
          arr.map((x) => `${fd(x.a)} · ${x.b} = ${fd(mulD(x.a, D(x.b, 0)))}`).join(" | "),
        ), hintRetry: `Vergleiche nur die beiden übrigen Ziffern. Die ${big ? "größere" : "kleinere"} kommt vor das Komma, die andere dahinter.` },
        { ...step(
          `Berechne das ${big ? "größte" : "kleinste"} Produkt.`,
          [text(`${fd(win.a)} · ${win.b} = `, ngap(p, mulMistakes(win.a, D(win.b, 0))))],
          `Rechne zuerst ohne Komma. Setze dann das Komma für ${fd(win.a)}.`,
          mulExplain(win.a, D(win.b, 0)),
        ), hintRetry: `Rechne zuerst ${win.a.n} · ${win.b} ohne Komma. ${fd(win.a)} hat ${stellenWort(win.a.d)}, so viele Stellen bekommt das Komma.` },
      ],
    };
  }
}

// dezimal-mult-sachaufgaben --------------------------------------------------

interface Buy { ctx: string; item: string; pl: boolean; unit: "kg" | "m" | "l"; lo: number; hi: number; qty: string[] }
const BUYS: Buy[] = [
  { ctx: "aepfel", item: "Äpfel", pl: true, unit: "kg", lo: 18, hi: 35, qty: ["1,5", "2,5", "0,8", "1,2", "3,5"] },
  { ctx: "kaese", item: "Käse", pl: false, unit: "kg", lo: 99, hi: 189, qty: ["0,2", "0,3", "0,4", "0,25", "0,15"] },
  { ctx: "kartoffeln", item: "Kartoffeln", pl: true, unit: "kg", lo: 9, hi: 18, qty: ["2,5", "1,5", "4,5", "3,5"] },
  { ctx: "trauben", item: "Weintrauben", pl: true, unit: "kg", lo: 29, hi: 49, qty: ["0,5", "0,8", "1,2", "0,6", "0,75"] },
  { ctx: "stoff", item: "Stoff", pl: false, unit: "m", lo: 59, hi: 129, qty: ["1,2", "0,8", "2,5", "1,5", "0,6"] },
  { ctx: "band", item: "Geschenkband", pl: false, unit: "m", lo: 4, hi: 12, qty: ["2,5", "3,5", "1,5", "4,5", "1,2"] },
  { ctx: "kirschen", item: "Kirschen", pl: true, unit: "kg", lo: 49, hi: 89, qty: ["0,5", "0,4", "0,8", "1,5", "0,25"] },
  { ctx: "saft", item: "Frisch gepresster Orangensaft", pl: false, unit: "l", lo: 29, hi: 45, qty: ["1,5", "0,5", "2,5", "0,75"] },
];

function multSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const kind = randInt(rng, 0, 9);
    if (kind === 8) {
      const bug = pick(rng, [["Ein Marienkäfer", "0,6", "0,7", "0,8"], ["Eine Ameise", "0,4", "0,5", "0,6"], ["Ein Floh", "0,2", "0,3"], ["Eine Biene", "1,2", "1,4", "1,5"]]);
      const len = dec(pick(rng, bug.slice(1)));
      const f = dec(pick(rng, ["2,5", "3,5", "4", "5", "1,5", "6", "7,5"]));
      const r = mulD(len, f);
      return {
        context: "lupe",
        intro: [text(`${bug[0]} ist ${fd(len)} cm lang. Ida betrachtet das Tier mit einer Lupe, die ${fd(f)}-fach vergrößert.`)],
        steps: [{ ...step("Wie lang erscheint das Tier unter der Lupe?", [text("Unter der Lupe: ", ngap(r, mulMistakes(len, f), { unit: "cm" }))],
          "Was bedeutet „fach vergrößert“? Welche Rechnung passt dazu?", mulExplain(len, f) + " cm"), hintRetry: `Die Lupe vergrößert ${fd(f)}-fach. Du rechnest also ${fd(len)} · ${fd(f)}.` }],
      };
    }
    if (kind === 9) {
      const sm = dec(pick(rng, ["2", "3", "4", "5", "6", "2,5", "3,5", "1,5", "4,5"]));
      const km = mulD(sm, dec("1,852"));
      return {
        context: "seemeilen",
        intro: [text(`Auf dem Meer misst man Wege in Seemeilen: 1 Seemeile = 1,852 km. Eine Fähre im Wattenmeer fährt ${fd(sm)} Seemeilen.`)],
        steps: [{ ...step("Wie viele Kilometer sind das?", [text(`${fd(sm)} Seemeilen sind `, ngap(km, mulMistakes(sm, dec("1,852")), { unit: "km" }), ".")],
          "Wie viele km ist eine Seemeile lang? Und wie viele Seemeilen fährt die Fähre?", mulExplain(sm, dec("1,852")) + " km"), hintRetry: `Eine Seemeile ist 1,852 km lang. Multipliziere ${fd(sm)} mit 1,852.` }],
      };
    }
    const b = pick(rng, BUYS);
    const price = D(randInt(rng, b.lo, b.hi), 1);
    const qty = dec(pick(rng, b.qty));
    const cost = mulD(price, qty);
    if (places(cost) > 2 || price.n % 10 === 0) return multSach(level, rng);
    return {
      context: b.ctx,
      intro: [text(`${b.item} ${b.pl ? "kosten" : "kostet"} ${euro(price)} pro ${b.unit === "kg" ? "Kilogramm" : b.unit === "m" ? "Meter" : "Liter"}. ${pick(rng, NAMES)} kauft ${fd(qty)} ${b.unit}.`)],
      steps: [{ ...step("Wie viel muss bezahlt werden?", [text("Preis: ", ngap(cost, mulMistakes(price, qty), { unit: "€" }))],
        `Der Preis gilt für 1 ${b.unit}. Wie rechnest du von 1 ${b.unit} auf ${fd(qty)} ${b.unit}?`, `${euro(price)} · ${fd(qty)} = ${euro(cost)}`), hintRetry: `Rechne ${euro(price)} · ${fd(qty)} ${b.unit}: Preis mal Menge. Das ergibt den Gesamtpreis.` }],
    };
  }
  if (level === 2) {
    const buys = shuffle(rng, BUYS.filter((b) => b.unit === "kg")).slice(0, 2);
    let rows: { b: Buy; price: Dec; qty: Dec; exact: Dec; ct: number }[];
    for (;;) {
      rows = buys.map((b) => {
        const price = D(randInt(rng, b.lo * 10, b.hi * 10 + 9), 2);
        const qty = dec(pick(rng, [...b.qty, "0,35", "0,45", "1,25", "0,65"]));
        const exact = mulD(price, qty);
        // Cent-Betrag gerundet (exakt ganzzahlig)
        const scaled = exact.d <= 2 ? exact.n * P10(2 - exact.d) : Math.floor((exact.n * 2 + P10(exact.d - 2)) / (2 * P10(exact.d - 2)));
        return { b, price, qty, exact, ct: scaled };
      });
      // keine genauen Hälften (x,xx5) – die Rundung soll eindeutig sein; mindestens ein Posten muss gerundet werden
      const half = rows.some((r) => r.exact.d > 2 && r.exact.n % P10(r.exact.d - 2) === 5 * P10(r.exact.d - 3));
      if (!half && rows.some((r) => r.exact.d > 2)) break;
    }
    const total = rows.reduce((s, r) => s + r.ct, 0);
    return {
      context: "markt-" + rows.map((r) => r.b.ctx).sort().join("-"),
      intro: [text(`${pick(rng, NAMES)} kauft auf dem Wochenmarkt ein.`)],
      steps: [{ ...step(
        "Berechne die Preise, runde auf ganze Cent und addiere.",
        [{
          t: "table",
          head: [["Ware"], ["Preis pro kg"], ["Menge"], ["Preis"]],
          rows: [
            ...rows.map((r): Inline[][] => [[r.b.item], [euro(r.price)], [`${fd(r.qty)} kg`], [ngap(D(r.ct, 2), [mk(r.exact, "Runde auf ganze Cent – also auf 2 Nachkommastellen."), mk(D(Math.floor(r.exact.n / P10(Math.max(0, r.exact.d - 2))), 2), "Schau auf die dritte Nachkommastelle: ab 5 wird aufgerundet.")], { unit: "€" })]]),
            [[{ bold: "Summe" }], [""], [""], [ngap(D(total, 2), [], { unit: "€" })]],
          ],
        }],
        `Rechne ${euro(rows[0].price)} · ${fd(rows[0].qty)} kg. Hat das Ergebnis mehr als 2 Nachkommastellen?`,
        rows.map((r) => `${euro(r.price)} · ${fd(r.qty)} = ${r.exact.d > 2 ? `${fd(r.exact)} € ≈ ` : ""}${euro(D(r.ct, 2))}`).join(" | ") + ` | Summe ${euro(D(total, 2))}`,
      ), hintRetry: `Beginne mit der ersten Zeile: ${euro(rows[0].price)} · ${fd(rows[0].qty)} kg. Runde auf zwei Nachkommastellen und addiere dann alle Zeilen.` }],
    };
  }
  const things = [
    { ctx: "tisch", what: "Eine Tischplatte", a: [110, 180], b: [60, 90] },
    { ctx: "beet", what: "Ein Gemüsebeet", a: [150, 400], b: [80, 150] },
    { ctx: "poster", what: "Ein Poster", a: [60, 120], b: [40, 90] },
    { ctx: "teppich", what: "Ein Teppich", a: [140, 300], b: [70, 200] },
    { ctx: "pinnwand", what: "Eine Pinnwand", a: [80, 150], b: [45, 100] },
    { ctx: "fenster", what: "Eine Fensterscheibe", a: [90, 160], b: [45, 120] },
    { ctx: "tafel", what: "Eine Schultafel", a: [200, 400], b: [90, 120] },
  ];
  const th = pick(rng, things);
  // Längen in cm, die Seite a in m, die Seite b in dm angegeben
  let aCm: number, bCm: number;
  do { aCm = randInt(rng, th.a[0] / 5, th.a[1] / 5) * 5; bCm = randInt(rng, th.b[0], th.b[1]); } while (aCm % 100 === 0 || bCm % 10 === 0);
  const aM = D(aCm, 2), bDm = D(bCm, 1);
  const aDm = shift(aM, 1);
  const area = mulD(aDm, bDm);
  return {
    context: th.ctx,
    // Rechteck mit den Maßen in m und dm, wie sie in der Aufgabe stehen (die Umrechnung steht nicht im Bild); Seitenverhältnis wie in
    // Wirklichkeit (nur sehr flache Rechtecke etwas höher)
    intro: [text(`${th.what} ist ${fd(aM)} m lang und ${fd(bDm)} dm breit.`), keyless(cropTop(rectangle({ w: bCm > aCm ? (6 * aCm) / bCm : 6, h: bCm > aCm ? 6 : Math.max(1.6, (6 * bCm) / aCm), wLabel: `${fd(aM)} m`, hLabel: `${fd(bDm)} dm` }), 1.1))],
    steps: [{ ...step(
      "Berechne den Flächeninhalt in dm².",
      [text(`${fd(aM)} m = `, ngap(aDm, commaMistakes(aDm, "1 m = 10 dm."), { unit: "dm" })), text("A = ", ngap(area, [...mulMistakes(aDm, bDm), mk(mulD(aM, bDm), "Rechne zuerst beide Seiten in dm um.")], { unit: "dm²" }))],
      `Rechne ${fd(aM)} m in dm um. Wie viele dm sind das?`,
      `${fd(aM)} m = ${fd(aDm)} dm; A = ${fd(aDm)} dm · ${fd(bDm)} dm = ${fd(area)} dm²`,
    ), hintRetry: `Rechne ${fd(aM)} m in dm um: Bei · 10 rückt das Komma eine Stelle nach rechts. Multipliziere dann die Länge in dm mit ${fd(bDm)} dm.` }],
  };
}

const blocks46: BlockDef[] = [
  block("dezimal-mult-kopf", multKopf),
  block("dezimal-mult-komma-setzen", multKommaSetzen),
  block("dezimal-mult-schriftlich", multSchriftlich),
  block("dezimal-mult-ueberschlag", multUeberschlag),
  block("dezimal-mult-vergleich", multVergleich),
  block("dezimal-mult-fehler", multFehler),
  block("dezimal-mult-faktoren-finden", multFaktoren),
  block("dezimal-mult-sachaufgaben", multSach),
];

// ===========================================================================
// 4.7 Dezimalzahlen dividieren
// ===========================================================================

/** Dividieren: Komma im Ergebnis vergessen / verrutscht */
function divMistakes(q0: Dec, rawMsg = "Denk an das Komma im Ergebnis: Es kommt, sobald du beim Teilen das Komma im Dividenden überschreitest."): Mistake[] {
  const qn = norm(q0);
  return [mk(qn.n, rawMsg), ...commaMistakes(qn, "Überschlage: Wie groß muss das Ergebnis ungefähr sein? Prüfe dann das Komma.")];
}

// dezimal-div-nat-kopf -------------------------------------------------------

function divNatKopf(level: Level, rng: Rng): Draft {
  type It = { x: Dec; v: number; q: Dec };
  const make = (): It | null => {
    let q: Dec, v: number;
    if (level === 1) { q = D(randInt(rng, 2, 39), 1); v = randInt(rng, 2, 9); }
    else if (level === 2) {
      if (chance(rng, 0.6)) { q = D(randInt(rng, 1, 19), 2); v = randInt(rng, 2, 9); }
      else { q = D(randInt(rng, 1, 9), 1); v = pick(rng, [11, 12, 15]); }
    } else {
      v = pick(rng, [2, 4, 5, 20, 25, 30, 40, 50]);
      q = pick(rng, [D(randInt(rng, 1, 9), randInt(rng, 2, 3)), D(randInt(rng, 11, 49), 2)]);
    }
    q = norm(q);
    const x = mulD(q, D(v, 0));
    if (q.n % 10 === 0 || places(x) > 3 || places(q) === 0) return null;
    if (level === 3 && !(val(q) < 0.1 || v >= 20)) return null;
    return { x, v, q };
  };
  const items: It[] = [];
  const seen = new Set<string>();
  while (items.length < 3) {
    const it = make();
    if (!it || seen.has(fd(it.x) + it.v)) continue;
    seen.add(fd(it.x) + it.v);
    items.push(it);
  }
  const lead = items[0];
  const wholePart = Math.floor(val(lead.x));
  const headQuot = Math.floor(val(lead.x) / lead.v);
  const headRest = wholePart - headQuot * lead.v;
  return {
    steps: [{
      ...step(
        "Rechne im Kopf.",
        items.map((it) => text(`${fd(it.x)} : ${it.v} = `, ngap(it.q, divMistakes(it.q)))),
        level === 3 ? `Wie oft passt ${items[0].v} in ${fd(items[0].x)}? Eine angehängte Null ändert den Wert nicht.` : `Wie oft passt ${items[0].v} in ${fd(items[0].x)}? Achte auf die Stelle hinter dem Komma.`,
        items.map((it) => `${fd(it.x)} : ${it.v} = ${fd(it.q)}, denn ${fd(it.q)} · ${it.v} = ${fd(it.x)}`).join(" | ") + " | Woran erkennst du, wo im Ergebnis das Komma steht?",
      ),
      hintRetry: headQuot > 0
        ? `Beginne mit dem ganzen Teil: ${wholePart} : ${lead.v} = ${headQuot}, Rest ${headRest}. Hole dann die nächste Stelle herunter und teile weiter.`
        : `${fd(lead.x)} sind ${fmt(lead.q.n * lead.v)} ${PLACE_NOM[-lead.q.d]}. Rechne ${fmt(lead.q.n * lead.v)} : ${lead.v} und schreibe das Ergebnis als Dezimalzahl.`,
    }],
  };
}

// dezimal-div-nat-schriftlich ------------------------------------------------

/** Text je Divisionsverfahren (methods.ts): Langform (Schlüssel-Fassung) oder Kurzform */
const byDiv = (lang: string, kurz: string): string => byMethod<"div", string>("div", { lang, kurz });
const KURZ_HINT = "In der Kurzform rechnest du „Ziffer mal Divisor“ im Kopf und schreibst nur auf, was übrig bleibt, mit der heruntergeholten Ziffer daneben.";

function divNatSchriftlich(level: Level, rng: Rng): Draft {
  let x: Dec, v: number, q: Dec;
  for (;;) {
    if (level === 1) {
      v = randInt(rng, 2, 9);
      q = D(randInt(rng, 101, 999), 2);
    } else if (level === 2) {
      v = pick(rng, [2, 4, 5, 6, 8, 8]);
      q = D(randInt(rng, 11, 999), 3);
    } else {
      v = pick(rng, [12, 15, 16, 24, 25, 32, 40, 48, 64, 75, 80]);
      q = D(randInt(rng, 11, 199), randInt(rng, 3, 5));
    }
    if (q.n % 10 === 0) continue;
    x = mulD(q, D(v, 0));
    if (level === 1 && x.d !== q.d) continue;
    if (level > 1 && (x.d >= q.d || x.d < 1 || q.d - x.d > 3)) continue;
    if (level === 3 && (x.d > 3 || val(x) >= 10)) continue;
    break;
  }
  const probe = {
    ...step(
      "Mache die Probe: Multipliziere das Ergebnis mit dem Divisor.",
      [text(`${fd(q)} · ${v} = `, ngap(x, mulMistakes(q, D(v, 0))))],
      `Multipliziere ${fd(q)} Ziffer für Ziffer mit ${v}. Wie viele Nachkommastellen hat das Ergebnis?`,
      `${fd(q)} · ${v} = ${fd(x)} – die Probe stimmt.`,
    ),
    hintRetry: `Beginne rechts: Rechne die letzte Ziffer von ${fd(q)} mal ${v}. Die Einerziffer schreibst du ins Ergebnis, den Übertrag behältst du im Kopf.`,
  };
  if (level === 1) {
    // Gerüst: Das Komma im Ergebnis ist schon eingetragen
    return {
      steps: [
        {
          ...step(
            byDiv(`Dividiere schriftlich: ${fd(x)} : ${v}. Zu jeder Ergebnisziffer erscheinen darunter die Zeilen für Produkt und Rest – fülle sie aus.`, `Dividiere schriftlich: ${fd(x)} : ${v}. Zu jeder Ergebnisziffer erscheint darunter eine Zeile für den Rest und die heruntergeholte Ziffer – fülle sie aus.`),
            [decDivBuild(x, v, q.d, { guided: true }, { quotient: "gap", lines: "gap" })],
            `Teile ${fd(x)} : ${v} Stelle für Stelle. Wo im Dividenden steht das Komma?${byDiv("", ` ${KURZ_HINT}`)}`,
            `${fd(x)} : ${v} = ${fd(q)}`,
          ),
          hintRetry: `Nimm von links so viele Ziffern von ${fd(x)}, bis ${v} hineinpasst. Zu jeder Ergebnisziffer schreibst du Produkt und Rest in die Zeile darunter.`,
          keyInstruction: `Dividiere schriftlich: ${fd(x)} : ${v}.`,
        },
        probe,
      ],
    };
  }
  // Ab Stufe 2: Endnullen selbst anhängen (freie Felder hinter dem Dividenden), Ergebnis mit Komma selbst aufschreiben
  const zeros = q.d - x.d;
  return {
    steps: [
      {
        ...step(
          byDiv(`Dividiere schriftlich: ${fd(x)} : ${v}. Schreibe das Ergebnis mit Komma auf. Die Zeilen unter der Aufgabe und die Kästchen hinter dem Dividenden (zum Anhängen von Nullen) sind für deine Notizen – geprüft wird das Ergebnis.`, `Dividiere schriftlich: ${fd(x)} : ${v}. Schreibe das Ergebnis mit Komma auf. Die Zeilen unter der Aufgabe und die Kästchen hinter dem Dividenden (zum Anhängen von Nullen) sind für deine Notizen – geprüft wird das Ergebnis.`),
          [
            decDivBuild(x, v, q.d, { guided: false, freeZeros: 3 }, { quotient: "none", lines: "gap", freeZeros: 3 }),
            text(`${fd(x)} : ${v} = `, ngap(q, divMistakes(q))),
          ],
          (level === 3
            ? `Wie oft passt ${v} in ${Math.floor(val(x))} hinein? Schreibe 0 vor das Komma und hänge eine Null an.`
            : `Teile ${fd(x)} : ${v}. Setze das Komma im Ergebnis, sobald du das Komma im Dividenden überschreitest.`) + byDiv("", ` ${KURZ_HINT}`) + ``,
          `${fd(x)} = ${fd(D(x.n * P10(zeros), q.d), true)} (${zeros === 1 ? "eine Null" : NULLEN[zeros]} angehängt); ${fd(x)} : ${v} = ${fd(q)}. Woran erkennst du, wo im Ergebnis das Komma steht?`,
        ),
        hintRetry: `Nimm von links so viele Ziffern von ${fd(x)}, bis ${v} hineinpasst. Schreibe die Ergebnisziffer oben mit, das Komma setzt du passend.`,
        keyInstruction: `Dividiere schriftlich: ${fd(x)} : ${v}. Schreibe das Ergebnis mit Komma auf.`,
      },
      probe,
    ],
  };
}

// dezimal-div-rest-dezimal ---------------------------------------------------

function divRestDezimal(level: Level, rng: Rng): Draft {
  type It = { a: number; v: number };
  const make = (): It | null => {
    if (level === 1) { const v = pick(rng, [2, 4, 5]); const a = randInt(rng, 11, 99); return a % v ? { a, v } : null; }
    if (level === 2) { const a = randInt(rng, 9, 99); return a % 8 ? { a, v: 8 } : null; }
    const v = pick(rng, [8, 12, 16, 20, 25, 40, 50, 15, 24]);
    const a = randInt(rng, 1, v - 1);
    return divD(D(a, 0), D(v, 0)) ? { a, v } : null;
  };
  const items: It[] = [];
  while (items.length < 2) {
    const it = make();
    if (it && !items.some((o) => o.a === it.a && o.v === it.v)) items.push(it);
  }
  const lines = items.flatMap((it) => {
    const qInt = Math.floor(it.a / it.v);
    const r = it.a % it.v;
    const d = divD(D(it.a, 0), D(it.v, 0))!;
    const wrong = D(qInt * P10(String(r).length) + r, String(r).length);
    // Nebenrechnung: schriftlich dividieren, Komma und Nullen anhängen und den Rest weiterteilen (nur Platz, nichts davon wird geprüft)
    return [
      decDivBuild(D(it.a, 0), it.v, d.d, { guided: false, freeZeros: Math.max(3, d.d + 1), showComma: true }, null),
      text(`${it.a} : ${it.v} = `, ngap(qInt), " Rest ", ngap(r, [mk(it.v - r, "Der Rest ist das, was übrig bleibt: Dividend minus Ergebnis mal Divisor.")])),
      text(`${it.a} : ${it.v} = `, ngap(d, [mk(wrong, "Der Rest ist nicht die Nachkommazahl. Teile den Rest weiter: Hänge an den Dividenden Nullen an."), ...commaMistakes(d, "Prüfe das Komma: Wie oft passt der Divisor ganz hinein?")])),
    ];
  });
  return {
    steps: [{
      ...step(
        "Gib das Ergebnis mit Rest und als Dezimalzahl an.",
        lines,
        level === 3
          ? `Passt ${items[0].v} in ${items[0].a}? Was schreibst du dann vor das Komma?`
          : `Teile ${items[0].a} : ${items[0].v} mit Rest. Hänge dann Nullen an und teile den Rest weiter.`,
        items.map((it) => `${it.a} : ${it.v} = ${Math.floor(it.a / it.v)} Rest ${it.a % it.v}, als Dezimalzahl ${fd(divD(D(it.a, 0), D(it.v, 0))!)}`).join(" | "),
      ),
      hintRetry: `Prüfe zuerst, wie oft ${items[0].v} ganz in ${items[0].a} passt. Der Rest ist kleiner als ${items[0].v}; an ihn hängst du eine Null.`,
    }],
  };
}

// dezimal-div-komma-verschieben ----------------------------------------------

/** a : b → a' : B mit natürlichem Divisor */
function toNatDivisor(a: Dec, b: Dec): { a2: Dec; B: number; k: number } {
  const k = norm(b).d;
  return { a2: shift(a, k), B: val(shift(b, k)), k };
}

/** „eine Nachkommastelle“ oder „2 Nachkommastellen“ */
const nkStellen = (k: number): string => (k === 1 ? "eine Nachkommastelle" : `${k} Nachkommastellen`);

function shiftGaps(a: Dec, b: Dec): Inline[] {
  const { a2, B, k } = toNatDivisor(a, b);
  return [
    ngap(a2, [
      mk(a, "Das Komma muss auch im Dividenden wandern – genauso weit wie im Divisor."),
      { ...mk(shift(a, k + 1), `Stimmt – aber es reicht, das Komma ${STELLEN[k]} weit zu verschieben.`), remark: true },
    ]),
    " : ",
    ngap(B, [mk(b, "Der Divisor soll eine natürliche Zahl werden."), { ...mk(val(shift(b, k + 1)), `Stimmt – aber es reicht, das Komma ${STELLEN[k]} weit zu verschieben.`), remark: true }]),
  ];
}

/** wenige, klar unterscheidbare Kommafehler im Ergebnis – statt vieler gleichartiger Karten */
function qShiftMistakes(result: Dec): Mistake[] {
  return [
    mk(norm(result).n, "Denk an das Komma im Ergebnis: Es kommt, sobald du beim Teilen das Komma im Dividenden überschreitest."),
    mk(shift(result, 1), "Das Ergebnis ist um eine Stelle verrutscht. Prüfe mit dem Überschlag."),
    mk(shift(result, -1), "Das Ergebnis ist um eine Stelle verrutscht. Prüfe mit dem Überschlag."),
  ];
}

function divKommaVerschieben(level: Level, rng: Rng): Draft {
  type It = { a: Dec; b: Dec; q: Dec };
  const make = (): It | null => {
    if (level === 1) {
      const b = pick(rng, [D(randInt(rng, 2, 9), 1), D(randInt(rng, 11, 15), 1)]);
      const q = pick(rng, [D(randInt(rng, 2, 9), 0), D(randInt(rng, 11, 39), 1)]);
      const a = mulD(b, q);
      return places(a) <= 2 ? { a, b, q: norm(q) } : null;
    }
    if (level === 2) {
      const b = dec(pick(rng, ["0,25", "0,05", "0,15", "0,12", "0,75", "1,25", "0,04", "0,02", "0,35", "2,25"]));
      const a = pick(rng, [D(randInt(rng, 11, 99), 1), D(randInt(rng, 2, 30), 0)]);
      const q = divD(a, b);
      return q ? { a, b, q } : null;
    }
    if (chance(rng, 0.5)) {
      const b = D(randInt(rng, 1, 9), 3);
      const a = D(randInt(rng, 2, 99), 0);
      const q = divD(a, b);
      return q ? { a, b, q } : null;
    }
    const b = D(randInt(rng, 11, 45), 3);
    const a = D(randInt(rng, 1, 9), pick(rng, [1, 2]));
    const q = divD(a, b);
    return q ? { a, b, q } : null;
  };
  const count = level === 1 ? 3 : 2;
  const items: It[] = [];
  while (items.length < count) {
    const it = make();
    if (it && !items.some((o) => eqD(o.a, it.a) && eqD(o.b, it.b))) items.push(it);
  }
  const lines = items.map((it) => {
    const { a2, B } = toNatDivisor(it.a, it.b);
    const parts: Inline[] = [`${fd(it.a)} : ${fd(it.b)} = `, ...shiftGaps(it.a, it.b)];
    if (level === 1) parts.push(" = ", ngap(it.q, qShiftMistakes(it.q)));
    return { parts, expl: `${fd(it.a)} : ${fd(it.b)} = ${fd(a2)} : ${fmt(B)}${level === 1 ? ` = ${fd(it.q)}` : ""}` };
  });
  const shiftK = toNatDivisor(items[0].a, items[0].b).k;
  return {
    steps: [{
      ...step(
        level === 1 ? "Verschiebe das Komma nur so weit wie nötig, bis der Divisor eine natürliche Zahl ist. Rechne dann." : "Verschiebe das Komma nur so weit wie nötig, bis der Divisor eine natürliche Zahl ist.",
        lines.map((l) => text(l.parts)),
        `Wie viele Nachkommastellen hat ${fd(items[0].b)}? So weit verschiebst du das Komma auch in ${fd(items[0].a)}.`,
        lines.map((l) => l.expl).join(" | "),
      ),
      hintRetry: `${fd(items[0].b)} hat ${nkStellen(shiftK)}. Um so viele Stellen rückt das Komma in beiden Zahlen nach rechts.`,
    }],
  };
}

// dezimal-div ------------------------------------------------------------------

function divDezimal(level: Level, rng: Rng): Draft {
  if (level === 1) {
    type It = { a: Dec; b: Dec; q: Dec };
    const items: It[] = [];
    while (items.length < 3) {
      const b = pick(rng, [D(randInt(rng, 2, 9), 1), D(pick(rng, [5, 2, 4, 25]), 2)]);
      const q = pick(rng, [D(randInt(rng, 2, 12), 0), D(pick(rng, [20, 30, 40, 50]), 0)]);
      const a = mulD(b, q);
      if (places(a) > 2 || items.some((o) => eqD(o.a, a) && eqD(o.b, b))) continue;
      items.push({ a, b, q });
    }
    const k1 = toNatDivisor(items[0].a, items[0].b).k;
    return {
      steps: [{
        ...step(
          "Rechne im Kopf.",
          items.map((it) => text(`${fd(it.a)} : ${fd(it.b)} = `, ngap(it.q, divMistakes(it.q, "Prüfe das Komma: Wie oft passt der Divisor hinein?")))),
          `Wie oft passt ${fd(items[0].b)} in ${fd(items[0].a)}? Verschiebe dazu das Komma in beiden Zahlen gleich weit.`,
          items.map((it) => { const t = toNatDivisor(it.a, it.b); return `${fd(it.a)} : ${fd(it.b)} = ${fd(t.a2)} : ${t.B} = ${fd(it.q)}`; }).join(" | ") + " | Wird das Ergebnis größer oder kleiner, wenn der Divisor kleiner als 1 ist?",
        ),
        hintRetry: `${fd(items[0].b)} hat ${nkStellen(k1)}. Um so viele Stellen rückt das Komma in ${fd(items[0].a)} nach rechts, dann teilst du durch eine ganze Zahl.`,
      }],
    };
  }
  if (level === 2) {
    for (;;) {
      const b = dec(pick(rng, ["0,2", "0,4", "0,5", "0,8", "1,1", "1,2", "0,3", "0,6", "0,12", "0,25", "2,5", "0,7", "1,5"]));
      const q = D(randInt(rng, 101, 999), pick(rng, [1, 2]));
      if (q.n % 10 === 0) continue;
      const a = mulD(b, q);
      const { a2, B } = toNatDivisor(a, b);
      if (places(a) > 3 || a2.d > q.d || a2.d < 1) continue;
      const w = String(a2.n * P10(q.d - a2.d)).length;
      if (w > 6) continue;
      return {
        steps: [
          {
            ...step(
              "Verschiebe das Komma nur so weit wie nötig, bis der Divisor eine natürliche Zahl ist.",
              [text(`${fd(a)} : ${fd(b)} = `, ...shiftGaps(a, b))],
              `Wie viele Nachkommastellen hat ${fd(b)}? So weit wandert das Komma in ${fd(a)} und ${fd(b)}.`,
              `${fd(a)} : ${fd(b)} = ${fd(a2)} : ${B}`,
            ),
            hintRetry: `${fd(b)} hat ${nkStellen(norm(b).d)}. Um so viele Stellen rückt das Komma in ${fd(a)} nach rechts.`,
          },
          {
            ...step(
              `Dividiere schriftlich: ${fd(a2)} : ${B}. Schreibe das Ergebnis mit Komma auf.`,
              [decDivBuild(a2, B, q.d, { guided: false, freeZeros: 3 }, { quotient: "none", lines: "gap", freeZeros: 3 }), text(`${fd(a2)} : ${B} = `, ngap(q, divMistakes(q)))],
              `Wo im Ergebnis steht das Komma bei ${fd(a2)} : ${B}? Hänge bei Bedarf Nullen an.`,
              `${fd(a2)} : ${B} = ${fd(q)}, also auch ${fd(a)} : ${fd(b)} = ${fd(q)}`,
            ),
            hintRetry: `Nimm von links so viele Ziffern von ${fd(a2)}, bis ${B} hineinpasst. Hänge beim Weiterteilen Nullen an, bis kein Rest mehr bleibt.`,
          },
        ],
      };
    }
  }
  for (;;) {
    const b = pick(rng, [D(1, 3), D(1, 2), D(randInt(rng, 2, 9), 2), D(randInt(rng, 2, 8), 3)]);
    const q = D(randInt(rng, 2, 99) * pick(rng, [10, 10, 100]), 0);
    const a = mulD(b, q);
    if (places(a) > 3 || val(q) > 5000) continue;
    const t = toNatDivisor(a, b);
    return {
      steps: [
        {
          ...step(
            "Berechne.",
            [text(`${fd(a)} : ${fd(b)} = `, ngap(q, divMistakes(q, "Denke an die angehängten Nullen im Dividenden.")))],
            `Wie viele Nachkommastellen hat ${fd(b)}? So weit verschiebst du das Komma in ${fd(a)}.`,
            `${fd(a)} : ${fd(b)} = ${fd(t.a2)} : ${t.B} = ${fd(q)}`,
          ),
          hintRetry: `${fd(b)} hat ${nkStellen(t.k)}. Um so viele Stellen rückt das Komma in ${fd(a)} nach rechts.`,
        },
        {
          ...step(
            "Mache die Probe.",
            [text(`${fd(q)} · ${fd(b)} = `, ngap(a, mulMistakes(q, b)))],
            `Rechne ${fd(q)} · ${fd(b)} Ziffer für Ziffer. Stimmt das Ergebnis?`,
            `${fd(q)} · ${fd(b)} = ${fd(a)}`,
          ),
          hintRetry: `${fd(b)} hat ${nkStellen(norm(b).d)}: Rechne ${fd(q)} · ${fmt(b.n)} ohne Komma. Danach setzt du das Komma im Ergebnis ${norm(b).d === 1 ? "eine Stelle" : `${norm(b).d} Stellen`} von rechts.`,
        },
      ],
    };
  }
}

// dezimal-div-ueberschlag ----------------------------------------------------

function divUeberschlag(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (;;) {
      const S = dec(pick(rng, ["2", "3", "4", "5", "0,2", "0,4", "0,5", "20", "0,3", "6", "8"]));
      const T = D(randInt(rng, 2, 9) * pick(rng, [1, 10]), 0);
      const R = mulD(S, T);
      if (String(norm(R).n).replace(/0+$/, "").length > 1) continue; // Überschlag mit einer geltenden Ziffer
      const noise = (x: Dec) => {
        const d = places(x) + 1;
        const base = val(shift(x, d));
        const n = base + (chance(rng, 0.5) ? 1 : -1) * randInt(rng, 1, Math.max(1, Math.floor(base * 0.06)));
        return norm(D(n, d));
      };
      const a = noise(R);
      const b = noise(S);
      if (!eqD(roundLeadDec(a), R) || !eqD(roundLeadDec(b), S) || eqD(a, R) || eqD(b, S)) continue;
      const opt = (r: Dec, s: Dec) => { const t = divD(r, s); return t ? `${fd(r)} : ${fd(s)} = ${fd(t)}` : null; };
      const correct = opt(R, S)!;
      const wrong = [opt(shift(R, -1), S), opt(R, shift(S, -1)), opt(shift(R, 1), S), opt(R, shift(S, 1))].filter((w): w is string => !!w);
      return {
        steps: [step(
          `Welcher Überschlag passt zu ${fd(a)} : ${fd(b)}?`,
          [choice(rng, correct, shuffle(rng, wrong).slice(0, 3))],
          `Runde ${fd(a)} und ${fd(b)} je auf ihre höchste Stelle. Achte dabei auf das Komma.`,
          `${fd(a)} ≈ ${fd(R)} und ${fd(b)} ≈ ${fd(S)}, also ${correct}.`,
        )],
      };
    }
  }
  if (level === 2) {
    const items: { a: Dec; b: Dec; q: Dec }[] = [];
    while (items.length < 2) {
      const b = dec(pick(rng, ["0,5", "0,2", "0,4", "2,5", "1,5", "0,25", "3", "4", "0,8", "1,2"]));
      const q = D(randInt(rng, 101, 999), randInt(rng, 1, 3));
      const a = mulD(b, q);
      if (q.n % 10 === 0 || places(a) > 3 || items.some((o) => eqD(o.a, a))) continue;
      items.push({ a, b, q });
    }
    // Größenordnung exakt über den Vergleich mit b, 10·b und 100·b (Runden der Faktoren kann an einer Zehnerstufe vorbeigehen)
    const lead2 = items[0];
    const below = (k: number) => cmpDec(lead2.a, shift(lead2.b, k)) < 0;
    const magnitude = below(0)
      ? `${fd(lead2.a)} ist kleiner als ${fd(lead2.b)}, also liegt das Ergebnis zwischen 0 und 1`
      : below(1)
        ? `${fd(lead2.a)} liegt zwischen ${fd(lead2.b)} und ${fd(shift(lead2.b, 1))}, also liegt das Ergebnis zwischen 1 und 10`
        : below(2)
          ? `${fd(lead2.a)} liegt zwischen ${fd(shift(lead2.b, 1))} und ${fd(shift(lead2.b, 2))}, also liegt das Ergebnis zwischen 10 und 100`
          : `${fd(lead2.a)} ist größer als ${fd(shift(lead2.b, 2))}, also liegt das Ergebnis über 100`;
    return {
      steps: [{
        ...step(
          "Im Ergebnis fehlt das Komma. Schreibe das Ergebnis richtig auf.",
          items.map((it) => text(`${fd(it.a)} : ${fd(it.b)} = ${fmt(it.q.n)}, richtig: `, ngap(it.q, commaMistakes(it.q, "Überschlage: Wie oft passt der Divisor ungefähr hinein?")))),
          `Wie oft passt ${fd(items[0].b)} ungefähr in ${fd(items[0].a)}?`,
          items.map((it) => `${fd(it.a)} : ${fd(it.b)} ist ungefähr ${fd(roundLeadDec(it.q))}, also ${fd(it.q)}`).join(" | "),
        ),
        hintRetry: `Vergleiche ${fd(lead2.a)} mit ${fd(lead2.b)}: ${magnitude}. Setze das Komma in ${fmt(lead2.q.n)} entsprechend.`,
      }],
    };
  }
  for (;;) {
    const a = rDec(rng, randInt(rng, 11, 99), 1);
    const b = rDec(rng, 0, 2);
    if (val(b) < 0.15) continue;
    const exact = val(a) / val(b);
    const aOpts = [D(Math.round(val(a)), 0), roundLeadDec(a), norm(D(Math.round(val(a) / 5) * 5, 0))];
    const bOpts = [norm(D(Math.round(val(b) * 10), 1)), norm(D(Math.round(val(b) * 20) * 5, 2)), roundLeadDec(b)];
    const combos: { r: Dec; s: Dec; t: Dec; err: number }[] = [];
    for (const r of aOpts) for (const s of bOpts) {
      if (val(s) === 0) continue;
      const t = divD(r, s);
      if (!t || places(t) > 2 || combos.some((c) => eqD(c.r, r) && eqD(c.s, s))) continue;
      combos.push({ r, s, t, err: Math.abs(val(t) - exact) });
    }
    if (combos.length < 3) continue;
    const pickC = shuffle(rng, combos).slice(0, 4).sort((x, y) => x.err - y.err);
    if (pickC[1].err - pickC[0].err < 0.08 * exact) continue;
    const str = (c: { r: Dec; s: Dec; t: Dec }) => `${fd(c.r)} : ${fd(c.s)} = ${fd(c.t)}`;
    return {
      steps: [step(
        `Welcher Überschlag liegt am nächsten am genauen Ergebnis von ${fd(a)} : ${fd(b)}?`,
        [choice(rng, str(pickC[0]), pickC.slice(1).map(str))],
        `Rechne ${fd(a)} : ${fd(b)} mit gerundeten Zahlen. Welches Angebot passt dann am besten?`,
        `${fd(a)} : ${fd(b)} ≈ ${fmt(Math.round(exact * 10) / 10)}. Am nächsten liegt ${str(pickC[0])}.`,
      )],
    };
  }
}

// dezimal-div-runden ---------------------------------------------------------

function divRunden(level: Level, rng: Rng): Draft {
  for (;;) {
    let a: Dec, b: Dec;
    if (level === 1) { a = D(randInt(rng, 1, 99), randInt(rng, 0, 1)); b = D(pick(rng, [3, 6]), 0); }
    else if (level === 2) { a = D(randInt(rng, 1, 99), randInt(rng, 0, 1)); b = D(pick(rng, [7, 9]), 0); }
    else {
      a = D(randInt(rng, 1, 99), randInt(rng, 1, 2));
      b = dec(pick(rng, ["0,03", "0,06", "0,07", "0,09", "0,3", "0,6", "0,7", "0,9", "1,1", "0,11", "1,2", "0,12"]));
    }
    a = norm(a);
    if (divD(a, b)) continue;
    const { a2, B } = toNatDivisor(a, b);
    if (a2.d > 1 || val(a2) / B > 99) continue;
    // exakt: a2 / B, abgeschnitten auf 3 Stellen, gerundet auf 2
    const num = a2.n * P10(3 - a2.d);
    const t3 = D(Math.floor(num / B), 3);
    const n3 = Math.floor(num / B);
    const r2 = D(Math.floor(n3 / 10) + (n3 % 10 >= 5 ? 1 : 0), 2);
    const t2 = D(Math.floor(n3 / 10), 2);
    const n4 = Math.floor((num * 10) / B);
    const r3 = D(Math.floor(n4 / 10) + (n4 % 10 >= 5 ? 1 : 0), 3);
    const r1 = D(Math.floor(n3 / 100) + (n3 % 100 >= 50 ? 1 : 0), 1);
    const roundStep = {
      ...step(
        "Runde das Ergebnis auf Hundertstel.",
        [text(`${fd(a)} : ${fd(b)} ≈ `, ngap(r2, [
          ...(eqD(t2, r2) ? [] : [mk(t2, "Nicht einfach abschneiden: Schau auf die dritte Nachkommastelle – ab 5 wird aufgerundet.")]),
          ...(eqD(t3, r2) ? [] : [mk(t3, "Das ist noch nicht gerundet. Auf Hundertstel runden heißt: Am Ende stehen zwei Nachkommastellen.")]),
          ...(eqD(r1, r2) || eqD(r1, t2) ? [] : [mk(r1, "Du hast auf Zehntel gerundet. Gesucht sind Hundertstel – also zwei Nachkommastellen.")]),
          ...commaMistakes(r2, "Prüfe das Komma mit einem Überschlag."),
        ]))],
        `Schau auf die dritte Nachkommastelle von ${fd(a)} : ${fd(b)}. Ab 5 wird aufgerundet.`,
        `${fd(a)} : ${fd(b)} = ${fd(t3, true)}… ≈ ${fd(r2, true)}. Warum schreibst du hier ein Rundungszeichen?`,
      ),
      hintRetry: eqD(t3, r2)
        ? `Rechne ${fd(a)} : ${fd(b)} bis zur dritten Nachkommastelle. Dann schaust du, ob die dritte Stelle 5 oder größer ist.`
        : `${fd(a)} : ${fd(b)} ergibt ${fd(t3, true)}… Auf Hundertstel entscheidet die dritte Nachkommastelle.`,
    };
    const wholeA = Math.floor(val(a) / val(b));
    const first = level === 3
      ? {
        ...step(
          "Verschiebe das Komma nur so weit wie nötig, bis der Divisor eine natürliche Zahl ist.",
          [text(`${fd(a)} : ${fd(b)} = `, ...shiftGaps(a, b))],
          `Wie viele Nachkommastellen hat ${fd(b)}? So weit verschiebst du das Komma in ${fd(a)}.`,
          `${fd(a)} : ${fd(b)} = ${fd(a2)} : ${B}`,
        ),
        hintRetry: `${fd(b)} hat ${nkStellen(norm(b).d)}. Um so viele Stellen rückt das Komma in ${fd(a)} nach rechts.`,
      }
      : {
        ...step(
          "Dividiere und schreibe das Ergebnis mit drei Nachkommastellen auf (noch nicht runden).",
          [text(`${fd(a)} : ${fd(b)} = `, ngap(t3, [mk(r3, "Hier noch nicht runden – schreibe die ersten drei Nachkommastellen genau ab."), ...commaMistakes(t3, "Prüfe das Komma mit einem Überschlag.")]), " …")],
          `${fd(a)} : ${fd(b)} geht nicht auf. Hänge an ${fd(a)} eine Null an: Was steht an der zweiten Nachkommastelle?`,
          `${fd(a)} : ${fd(b)} = ${fd(t3, true)}… (die Division geht nicht auf)`,
        ),
        hintRetry: `Der ganze Teil von ${fd(a)} : ${fd(b)} ist ${wholeA}. Hänge an den Rest Nullen an und schreibe Nachkommastellen auf, bis du drei hast.`,
      };
    return { steps: [first, roundStep] };
  }
}

// dezimal-div-serien ---------------------------------------------------------

function divSerien(level: Level, rng: Rng): Draft {
  let A: number, v: number, q: Dec;
  for (;;) {
    v = level === 2 ? pick(rng, [2, 4, 5, 8]) : randInt(rng, 2, 9);
    const qq = level === 3 ? randInt(rng, 101, 2999) : level === 2 ? randInt(rng, 2, 99) : randInt(rng, 3, 40);
    if (level !== 2) { A = qq * v; q = D(qq, 0); }
    else { A = randInt(rng, 11, 99); const t = divD(D(A, 0), D(v, 0)); if (!t || A % v === 0 || places(t) > 2) continue; q = t; }
    if (A % 10 === 0) continue;
    break;
  }
  const shifts: [number, number][] = level === 1 ? shuffle(rng, [[-1, 0], [-2, 0], [1, 0], [-3, 0], [2, 0]] as [number, number][]).slice(0, 4)
    : level === 2 ? shuffle(rng, [[0, -1], [0, -2], [0, 1], [0, -3]] as [number, number][]).slice(0, 3)
    : shuffle(rng, [[-1, 1], [-2, 0], [-3, -1], [-3, 0], [-1, -1], [-2, 1], [0, 1]] as [number, number][]).slice(0, 4);
  const rows = shifts.map(([i, j]) => {
    const a = shift(D(A, 0), i), b = shift(D(v, 0), j);
    const r = shift(q, i - j);
    return { a, b, r };
  });
  const r0 = rows[0], [i0, j0] = shifts[0];
  const moveText = (k: number) => `${Math.abs(k)} Stelle${Math.abs(k) === 1 ? "" : "n"} nach ${k > 0 ? "rechts" : "links"}`;
  const serienRetry = level === 1
    ? `Im Dividenden wandert das Komma von ${fmt(A)} zu ${fd(r0.a)} um ${moveText(i0)}. Wandere im Ergebnis ${fd(q)} genauso.`
    : level === 2
      ? `Der Divisor ${v} wird zu ${fd(r0.b)}, also ${j0 < 0 ? `${fmt(P10(-j0))}-mal so klein` : `${fmt(P10(j0))}-mal so groß`}. Was passiert dann mit dem Ergebnis ${fd(q)}?`
      : j0 === 0
        ? `Im Dividenden wandert das Komma von ${fmt(A)} zu ${fd(r0.a)} um ${moveText(i0)}, der Divisor ${v} bleibt. Wandere im Ergebnis ${fd(q)} genauso.`
        : `Im Dividenden wandert das Komma von ${fmt(A)} zu ${fd(r0.a)} um ${moveText(i0)}, im Divisor von ${v} zu ${fd(r0.b)} um ${moveText(j0)}. Verschiebe im Ergebnis ${fd(q)} zuerst wie beim Dividenden, danach in die andere Richtung wie beim Divisor.`;
  const content: Content[] = [{
    t: "table",
    head: [["Aufgabe"], ["Ergebnis"]],
    rows: rows.map((r): Inline[][] => [[`${fd(r.a)} : ${fd(r.b)}`], [ngap(r.r, commaMistakes(r.r, "Vergleiche mit der Grundaufgabe: Wie hat sich der Dividend, wie der Divisor verändert?"))]]),
  }];
  if (level === 2) {
    const smaller = chance(rng, 0.5);
    content.push(text(`Wird der Divisor 10-mal ${smaller ? "kleiner" : "größer"}, ist der Quotient `, { ...sel(["10-mal so groß", "ein Zehntel so groß", "gleich groß"], smaller ? 0 : 1), mistakes: [
      { option: smaller ? 1 : 0, message: smaller ? "Ein kleinerer Divisor passt öfter hinein – der Quotient wird größer, nicht kleiner." : "Ein größerer Divisor passt seltener hinein – der Quotient wird kleiner, nicht größer." },
      { option: 2, message: "Der Dividend bleibt gleich, aber der Divisor ändert sich – dann ändert sich auch der Quotient." },
    ] }, "."));
  }
  return {
    intro: [text(`Es gilt ${fmt(A)} : ${v} = ${fd(q)}.`)],
    steps: [{
      ...step(
        "Nutze die Aufgabe oben und ergänze die Ergebnisse.",
        content,
        level === 1 ? `Vergleiche ${fd(rows[0].a)} mit ${fmt(A)}. Um welchen Faktor wird der Dividend ${i0 < 0 ? "kleiner" : "größer"}, und was heißt das für das Ergebnis?` : level === 2 ? `Vergleiche ${fd(rows[0].b)} mit ${v}. Wird der Divisor ${j0 < 0 ? "kleiner, passt er öfter" : "größer, passt er seltener"} hinein.` : `Prüfe bei ${fd(rows[0].a)} : ${fd(rows[0].b)}, wie sich Dividend und Divisor gegenüber ${fmt(A)} : ${v} geändert haben.`,
        rows.map((r) => `${fd(r.a)} : ${fd(r.b)} = ${fd(r.r)}`).join(" | "),
      ),
      hintRetry: serienRetry,
    }],
  };
}

// dezimal-div-fehler ---------------------------------------------------------

const DIV_ERR_OPTIONS = [
  "Die Rechnung stimmt.",
  "Das Komma wurde nur beim Divisor verschoben.",
  "Im Ergebnis fehlt das Komma oder es steht falsch.",
  "Das Komma wurde in beiden Zahlen verschoben, aber verschieden weit.",
];

function divFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  for (;;) {
    const b = level === 3 ? dec(pick(rng, ["0,06", "0,04", "0,05", "0,08", "0,12", "0,25", "0,03", "0,15"])) : dec(pick(rng, ["0,4", "0,3", "0,6", "0,8", "0,2", "0,5", "1,2", "0,7"]));
    const q = pick(rng, [D(randInt(rng, 2, 12), 0), D(randInt(rng, 11, 49), 1)]);
    const a = mulD(b, q);
    if (places(a) > 3) continue;
    const { a2, B } = toNatDivisor(a, b);
    const r = rng();
    const kind = r < 0.4 ? 0 : r < 0.8 ? level : pick(rng, [1, 2, 3].filter((k) => k !== level));
    let shownA = a2, shownQ: Dec = norm(q);
    if (kind === 1) { shownA = a; shownQ = divD(a, D(B, 0))!; }
    if (kind === 2) shownQ = shift(norm(q), pick(rng, [-1, 1]));
    if (kind === 3) { shownA = shift(a, pick(rng, [norm(b).d - 1, norm(b).d + 1])); shownQ = divD(shownA, D(B, 0))!; }
    if (!shownQ || eqD(shownA, a) && kind === 3) continue;
    if (kind === 2 && (shownQ.n === 0)) continue;
    const intro = [text(`${name} hat gerechnet: ${fd(a)} : ${fd(b)} = ${fd(shownA)} : ${B} = ${fd(shownQ)}`)];
    const expl = `${fd(a)} : ${fd(b)} = ${fd(a2)} : ${B} = ${fd(q)}`;
    const steps = [step(
      "Stimmt die Rechnung? Wenn nicht: Was ist falsch?",
      [{ ...fixedChoice(DIV_ERR_OPTIONS, kind), mistakes: [
        "Mach einen Überschlag und prüfe jeden Schritt: Wurde das Komma in beiden Zahlen gleich weit verschoben?",
        `Im Dividenden wurde das Komma auch verschoben: Aus ${fd(a)} wurde ${fd(shownA)}.`,
        `Prüfe das Ergebnis mit der Umkehraufgabe: Ergibt ${fd(shownQ)} · ${B} wieder ${fd(shownA)}?`,
        kind === 1 ? "Zähle nach: Um wie viele Stellen wandert das Komma in jeder der beiden Zahlen?" : `Zähle nach: Um wie viele Stellen wandert das Komma von ${fd(b)} zu ${B} – und von ${fd(a)} zu ${fd(shownA)}?`,
      ].map((message, option) => ({ option, message })).filter((m) => m.option !== kind) } as Content],
      `Prüfe erst die Kommaverschiebung in ${fd(a)} und ${fd(b)}, dann das Ergebnis.`,
      kind === 0 ? `${expl} – die Rechnung stimmt.` : `Richtig ist ${expl}.`,
    )];
    steps.push({ ...step("Rechne richtig.", [text(`${fd(a)} : ${fd(b)} = `, ngap(q, [...(kind > 0 ? [mk(shownQ, `Das hat ${name} herausbekommen.`)] : []), ...divMistakes(q)]))], `Verschiebe das Komma in ${fd(a)} und ${fd(b)} gleich weit.`, expl), hintRetry: `${fd(b)} hat ${nkStellen(norm(b).d)}. Um so viele Stellen rückt das Komma in ${fd(a)} nach rechts.`, showIf: { step: 0, equals: [1, 2, 3] } });
    return { intro, steps };
  }
}

// dezimal-div-sachaufgaben ---------------------------------------------------

function divSach(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const b = pick(rng, BUYS);
    const price = D(randInt(rng, b.lo, b.hi), 1);
    const qty = dec(pick(rng, [...b.qty, "2", "3"]));
    const cost = mulD(price, qty);
    if (places(cost) > 2 || price.n % 10 === 0) return divSach(level, rng);
    const unitName = b.unit === "kg" ? "Kilogramm" : b.unit === "m" ? "Meter" : "Liter";
    return {
      context: b.ctx,
      intro: [text(`${name} bezahlt für ${fd(qty)} ${b.unit} ${b.item.replace(/^Frisch gepresster /, "frisch gepressten ")} ${euro(cost)}.`)],
      steps: [{
        ...step(`Wie viel kostet 1 ${unitName}?`, [text(`1 ${b.unit} kostet `, ngap(price, divMistakes(price), { unit: "€" }), ".")],
          `Du kennst den Preis für ${fd(qty)} ${b.unit}. Wie rechnest du auf 1 ${b.unit} zurück?`,
          `${euro(cost)} : ${fd(qty)} = ${euro(price)}`),
        hintRetry: qty.d > 0
          ? `Für ${fd(qty)} ${b.unit} zahlst du ${euro(cost)}. Teile ${euro(cost)} durch ${qty.n} und verschiebe das Komma im Ergebnis um ${qty.d === 1 ? "eine Stelle" : `${qty.d} Stellen`} nach rechts.`
          : `Für ${fd(qty)} ${b.unit} zahlst du ${euro(cost)}. Teile ${euro(cost)} durch ${qty.n}, dann steht der Preis für 1 ${b.unit} da.`,
      }],
    };
  }
  if (level === 2) {
    const ctxs = [
      () => { const part = dec(pick(rng, ["3,5", "4,5", "2,5", "7,5"])); const n = randInt(rng, 6, 24); return { ctx: "lkw", intro: `Ein Lastwagen fährt Kies. Er lädt pro Fahrt ${fd(part)} t. Insgesamt sollen ${fd(mulD(part, D(n, 0)))} t Kies gefahren werden.`, ask: "Wie viele Fahrten sind nötig?", part, total: mulD(part, D(n, 0)), unit: "t", n, what: "Fahrten" }; },
      () => { const part = dec(pick(rng, ["0,25", "0,2", "0,3", "0,15"])); const n = randInt(rng, 4, 12); return { ctx: "glaeser", intro: `Für das Klassenfest gibt es ${fd(mulD(part, D(n, 0)))} l Apfelschorle. Ein Becher fasst ${fd(part)} l.`, ask: "Wie viele Becher kann man füllen?", part, total: mulD(part, D(n, 0)), unit: "l", n, what: "Becher" }; },
      () => { const part = dec(pick(rng, ["0,3", "0,4", "0,25", "0,6", "0,75"])); const n = randInt(rng, 4, 16); return { ctx: "band", intro: `${name} hat ${fd(mulD(part, D(n, 0)))} m Geschenkband. Für ein Päckchen braucht man ${fd(part)} m.`, ask: "Für wie viele Päckchen reicht das Band?", part, total: mulD(part, D(n, 0)), unit: "m", n, what: "Päckchen" }; },
      () => { const part = dec(pick(rng, ["0,125", "0,25", "0,2", "0,15"])); const n = randInt(rng, 4, 20); return { ctx: "mehl", intro: `In der Schulküche sind ${fd(mulD(part, D(n, 0)))} kg Mehl. Für ein Blech Waffeln braucht man ${fd(part)} kg.`, ask: "Für wie viele Bleche reicht das Mehl?", part, total: mulD(part, D(n, 0)), unit: "kg", n, what: "Bleche" }; },
      () => { const part = dec(pick(rng, ["0,4", "0,6", "0,8", "1,2"])); const n = randInt(rng, 3, 8); return { ctx: "regal", intro: `${name} sägt ein ${fd(mulD(part, D(n, 0)))} m langes Brett in gleich lange Regalbretter von ${fd(part)} m.`, ask: "Wie viele Regalbretter entstehen?", part, total: mulD(part, D(n, 0)), unit: "m", n, what: "Regalbretter" }; },
      () => { const part = dec(pick(rng, ["1,5", "2,5", "0,5", "1,25"])); const n = randInt(rng, 4, 16); return { ctx: "kanister", intro: `Ein Aquarium soll ${fd(mulD(part, D(n, 0)))} l Wasser bekommen. ${name} füllt mit einer Kanne, die ${fd(part)} l fasst.`, ask: "Wie oft muss die Kanne gefüllt werden?", part, total: mulD(part, D(n, 0)), unit: "l", n, what: "Füllungen" }; },
    ];
    const c = pick(rng, ctxs)();
    return {
      context: c.ctx,
      intro: [text(c.intro)],
      steps: [{
        ...step(c.ask, [text("Antwort: ", ngap(c.n, commaMistakes(D(c.n, 0), "Verschiebe das Komma in beiden Zahlen gleich weit."), { unit: c.what }))],
          `Wie oft passt ${fd(c.part)} ${c.unit} in ${fd(c.total)} ${c.unit}?`,
          `${fd(c.total)} : ${fd(c.part)} = ${c.n} ${c.what}`),
        hintRetry: `Teile ${fd(c.total)} ${c.unit} durch ${fd(c.part)} ${c.unit}. Verschiebe das Komma vorher in beiden Zahlen gleich weit nach rechts.`,
      }],
    };
  }
  // Ergebnis sinnvoll runden
  const ctxs = [
    () => { const part = dec(pick(rng, ["0,28", "0,3", "0,32", "0,26"])); const total = dec(pick(rng, ["1,5", "1,8", "2,4", "1,2", "2,2"])); return { ctx: "schuhe", intro: `Ein Schuhregal ist ${fd(total)} m breit. Ein Paar Schuhe braucht ${fd(part)} m Platz.`, ask: "Wie viele Paare passen nebeneinander?", total, part, unit: "m", up: false, what: "Paare" }; },
    () => { const part = dec(pick(rng, ["2,5", "1,5", "0,75"])); const total = D(randInt(rng, 8, 30), 0); return { ctx: "kanister", intro: `Für ein Planschbecken braucht man ${fd(total)} l Wasser. ${name} holt es mit einer Gießkanne, die ${fd(part)} l fasst.`, ask: "Wie oft muss die Kanne mindestens gefüllt werden?", total, part, unit: "l", up: true, what: "Füllungen" }; },
    () => { const part = dec(pick(rng, ["0,8", "0,6", "1,2", "0,75"])); const total = dec(pick(rng, ["5", "7,5", "9", "6,5", "11"])); return { ctx: "straeucher", intro: `Entlang eines ${fd(total)} m langen Beetes sollen Sträucher gepflanzt werden. Jeder Strauch braucht ${fd(part)} m Platz.`, ask: "Wie viele Sträucher passen höchstens hinein?", total, part, unit: "m", up: false, what: "Sträucher" }; },
    () => { const part = dec(pick(rng, ["1,5", "2,5", "0,5"])); const total = dec(pick(rng, ["8", "12,5", "17", "9,5", "21"])); return { ctx: "tueten", intro: `${name} hat ${fd(total)} kg Äpfel geerntet und füllt sie in Tüten, in die höchstens ${fd(part)} kg passen.`, ask: "Wie viele Tüten braucht man mindestens?", total, part, unit: "kg", up: true, what: "Tüten" }; },
    () => { const part = dec(pick(rng, ["0,33", "0,75", "0,7"])); const total = dec(pick(rng, ["5", "4,5", "6", "3,5", "8"])); return { ctx: "flaschen", intro: `Für ein Fest werden ${fd(total)} l Limonade in Flaschen zu je ${fd(part)} l abgefüllt.`, ask: "Wie viele Flaschen braucht man mindestens?", total, part, unit: "l", up: true, what: "Flaschen" }; },
    () => { const part = dec(pick(rng, ["0,35", "0,45", "0,3", "0,4"])); const total = dec(pick(rng, ["2", "2,5", "3", "1,8"])); return { ctx: "kuchen", intro: `Für einen Kuchen braucht man ${fd(part)} kg Mehl. Im Schrank stehen noch ${fd(total)} kg Mehl.`, ask: "Wie viele Kuchen kann man damit höchstens backen?", total, part, unit: "kg", up: false, what: "Kuchen" }; },
  ];
  const c = pick(rng, ctxs)();
  const qv = val(c.total) / val(c.part);
  if (Number.isInteger(Math.round(qv * 1e6) / 1e6)) return divSach(level, rng);
  const ans = c.up ? Math.ceil(qv) : Math.floor(qv);
  const other = c.up ? Math.floor(qv) : Math.ceil(qv);
  const exact = divD(c.total, c.part);
  return {
    context: c.ctx,
    intro: [text(c.intro)],
    steps: [{
      ...step(c.ask, [text(`Antwort: `, ngap(ans, [mk(other, c.up ? "Das reicht nicht ganz – es bleibt noch etwas übrig. Runde hier auf." : "So viele passen nicht ganz hinein. Runde hier ab."), ...(exact ? [mk(exact, "Das ist das genaue Ergebnis der Division. Die Antwort muss aber eine ganze Anzahl sein – auf- oder abrunden?")] : [])], { unit: c.what }))],
        `Wie oft passt ${fd(c.part)} ${c.unit} in ${fd(c.total)} ${c.unit}? Danach entscheidest du über Auf- oder Abrunden.`,
        `${fd(c.total)} : ${fd(c.part)} = ${exact ? fd(exact) : fmt(Math.floor(qv * 100) / 100) + "…"} → ${c.up ? "aufrunden" : "abrunden"}: ${ans} ${c.what}`),
      hintRetry: `Teile ${fd(c.total)} ${c.unit} durch ${fd(c.part)} ${c.unit}. Das genaue Ergebnis liegt zwischen zwei ganzen Zahlen; daran entscheidest du über Auf- oder Abrunden.`,
    }],
  };
}

const blocks47: BlockDef[] = [
  block("dezimal-div-nat-kopf", divNatKopf),
  block("dezimal-div-nat-schriftlich", divNatSchriftlich),
  block("dezimal-div-rest-dezimal", divRestDezimal),
  block("dezimal-div-komma-verschieben", divKommaVerschieben),
  block("dezimal-div", divDezimal),
  block("dezimal-div-ueberschlag", divUeberschlag),
  block("dezimal-div-runden", divRunden),
  block("dezimal-div-serien", divSerien),
  block("dezimal-div-fehler", divFehler),
  block("dezimal-div-sachaufgaben", divSach),
];

// ===========================================================================
// 4.8 Rechnen mit Brüchen und Dezimalzahlen
// ===========================================================================

const DEN_TERM = [2, 4, 5, 8, 10, 20, 25];
/** Bruch mit abbrechender Dezimaldarstellung, Zähler < Nenner, gekürzt */
function niceFrac(rng: Rng, dens = DEN_TERM): Q {
  for (;;) {
    const d = pick(rng, dens);
    const n = randInt(rng, 1, d - 1);
    const f = q(n, d);
    if (f.den === d) return f;
  }
}
/** echter Bruch, gekürzt, Nenner aus dens */
function properFrac(rng: Rng, dens: number[]): Q {
  for (;;) {
    const d = pick(rng, dens);
    const n = randInt(rng, 1, d - 1);
    const f = q(n, d);
    if (f.den === d) return f;
  }
}
/** Zwischenergebnis als Term: Dezimalzahl, wenn möglich, sonst Bruch */
const tV = (v: Q): Tm => { const d = qDec(v); return d ? tD(d) : tQ(v); };
const qStr = (v: Q) => { const d = qDec(v); return d ? fd(d) : qText(v); };
const isNice = (v: Q, maxPlaces = 3) => { const d = qDec(v); return !!d && places(d) <= maxPlaces; };
/** Lücke zu einem Termwert in der gewünschten Form */
const vGap = (v: Q, form: "dec" | "frac", mistakes: Mistake[] = []) => qGap(v, form, mistakes);

// bruchdez-vorrangregeln -----------------------------------------------------

function vorrangregeln(level: Level, rng: Rng): Draft {
  for (;;) {
    if (level === 1) {
      if (chance(rng, 0.5)) {
        const a = D(randInt(rng, 30, 150), 1), b = D(randInt(rng, 5, 29), 1), c = D(randInt(rng, 2, 40), 1);
        const op1: Op = pick(rng, ["−", "+"]), op2: Op = op1 === "−" ? "+" : "−";
        const t1 = tOp(tD(a), op1, tD(b));
        const whole = tOp(t1, op2, tD(c));
        const wrong = op1 === "−" ? qSub(qD(a), qAdd(qD(b), qD(c))) : qAdd(qD(a), qSub(qD(b), qD(c)));
        if (qCmp(whole.v, q(0)) <= 0 || qCmp(t1.v, q(0)) <= 0 || wrong.num < 0) continue;
        return {
          steps: [{
            ...step(
              "Rechne von links nach rechts.",
              [text(whole.parts, " = ", vGap(t1.v, "dec"), ` ${op2} ${fd(c)} = `, vGap(whole.v, "dec", [mk(qDec(wrong) ?? D(0, 0), "Ohne Klammern rechnest du von links nach rechts – nicht zuerst hinten.")]))],
              `Beginne mit ${fd(a)} ${op1} ${fd(b)}. Rechne dann mit ${fd(c)} weiter.`,
              `${t1.s} = ${qStr(t1.v)}; ${qStr(t1.v)} ${op2} ${fd(c)} = ${qStr(whole.v)}`,
            ),
            hintRetry: `Beide Rechenzeichen gehören zur selben Stufe, keines geht vor. Rechne deshalb der Reihe nach und setze das Zwischenergebnis in die nächste Zeile.`,
          }],
        };
      }
      const b = dec(pick(rng, ["0,2", "0,4", "0,5", "2", "4", "5", "0,25", "1,5"]));
      const qq = D(randInt(rng, 2, 12), 0);
      const a = mulD(b, qq);
      const c = pick(rng, [D(randInt(rng, 2, 9), 1), D(randInt(rng, 2, 9), 0), D(randInt(rng, 11, 25), 1)]);
      const t1 = tOp(tD(a), ":", tD(b));
      const whole = tOp(t1, "·", tD(c));
      const wrong = qDiv(qD(a), qMul(qD(b), qD(c)));
      if (!isNice(whole.v) || places(a) > 2) continue;
      return {
        steps: [{
          ...step(
            "Rechne von links nach rechts.",
            [text(whole.parts, " = ", vGap(t1.v, "dec"), ` · ${fd(c)} = `, vGap(whole.v, "dec", qDec(wrong) ? [mk(qDec(wrong)!, "Ohne Klammern rechnest du von links nach rechts.")] : []))],
            `Beginne mit ${fd(a)} : ${fd(b)}. Rechne dann mit ${fd(c)} weiter.`,
            `${t1.s} = ${qStr(t1.v)}; ${qStr(t1.v)} · ${fd(c)} = ${qStr(whole.v)}`,
          ),
          hintRetry: `Teilen und Malnehmen stehen auf derselben Stufe, keines geht vor. Arbeite deshalb von links nach rechts und setze das Zwischenergebnis in die nächste Zeile.`,
        }],
      };
    }
    if (level === 2) {
      const fracs = chance(rng, 0.5);
      let x: Tm, y: Tm, z: Tm;
      if (fracs) {
        const fx = properFrac(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12]);
        const fy = properFrac(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
        const fz = pick(rng, [properFrac(rng, [2, 3, 4, 5, 6, 8, 9]), q(randInt(rng, 2, 6))]);
        x = tQ(fx); y = tQ(fy); z = tQ(fz);
      } else {
        x = tD(rDec(rng, randInt(rng, 1, 20), 1));
        y = tD(pick(rng, [rDec(rng, randInt(rng, 0, 3), 1), D(randInt(rng, 2, 9), 0)]));
        z = tD(pick(rng, [D(randInt(rng, 2, 9), 0), D(randInt(rng, 2, 9), 1)]));
      }
      const pattern = randInt(rng, 0, 2);
      const prod = tOp(y, "·", z);
      let whole: Tm, rest: (g: Inline) => Inline[], wrong: Q;
      if (pattern === 0) { whole = tOp(x, "+", prod); rest = (g) => joinParts(x.parts, " + ", g); wrong = qMul(qAdd(x.v, y.v), z.v); }
      else if (pattern === 1) { whole = tOp(x, "−", prod); rest = (g) => joinParts(x.parts, " − ", g); wrong = qMul(qSub(x.v, y.v), z.v); }
      else { whole = tOp(prod, "+", x); rest = (g) => joinParts(g, " + ", x.parts); wrong = qMul(y.v, qAdd(z.v, x.v)); }
      if (qCmp(whole.v, q(0)) <= 0) continue;
      const form = fracs ? "frac" : "dec";
      if (fracs && (whole.v.den > 24 || prod.v.den > 24 || (!qIsInt(whole.v) && qCmp(whole.v, q(1)) > 0) || (!qIsInt(prod.v) && qCmp(prod.v, q(1)) > 0))) continue;
      if (!fracs && (!isNice(whole.v, 2) || !isNice(prod.v, 2))) continue;
      const wm = form === "dec" && qDec(wrong) && wrong.num > 0 ? [mk(qDec(wrong)!, "Punkt vor Strich: Rechne zuerst das Produkt.")] : [];
      return {
        steps: [{
          ...step(
            fracs ? "Berechne. Gib Brüche vollständig gekürzt an." : "Berechne.",
            [text(whole.parts, " = ", rest(vGap(prod.v, form)), " = ", vGap(whole.v, form, wm))],
            `Welcher Teil von ${whole.s} ist die Punktrechnung? Rechne ihn zuerst.`,
            fracs ? `${prod.s} = ${qText(prod.v)}; ${whole.s} = ${qText(whole.v)}` : `${prod.s} = ${qStr(prod.v)}; ${whole.s} = ${qStr(whole.v)}`,
          ),
          hintRetry: `Die Punktrechnung steht in ${prod.s}: Sie wird zuerst ausgerechnet. Erst danach kommt die Strichrechnung dran.`,
        }],
      };
    }
    // Klammern, Brüche und Dezimalzahlen gemischt – mit Dezimalzahlen rechnen
    const f = tQ(niceFrac(rng, [2, 4, 5, 8, 10, 20]));
    const a = tD(rDec(rng, randInt(rng, 0, 9), 1));
    const n = tD(pick(rng, [D(randInt(rng, 2, 9), 0), D(randInt(rng, 2, 8), 1), D(pick(rng, [4, 8, 20, 40]), 0)]));
    const pattern = randInt(rng, 0, 3);
    let br: Tm, whole: Tm, restParts: (g: Inline) => Inline[], wrong: Q;
    if (pattern === 0) { br = tOp(a, "+", f); whole = tOp(tPar(br), "·", n); restParts = (g) => joinParts(g, ` · ${n.s}`); wrong = qAdd(a.v, qMul(f.v, n.v)); }
    else if (pattern === 1) { br = tOp(a, "+", f); whole = tOp(n, "·", tPar(br)); restParts = (g) => joinParts(`${n.s} · `, g); wrong = qAdd(qMul(n.v, a.v), f.v); }
    else if (pattern === 2) { br = tOp(a, "−", f); whole = tOp(tPar(br), "·", n); restParts = (g) => joinParts(g, ` · ${n.s}`); wrong = qSub(a.v, qMul(f.v, n.v)); }
    else { br = tOp(f, "+", a); whole = tOp(tPar(br), ":", n); restParts = (g) => joinParts(g, ` : ${n.s}`); wrong = qAdd(f.v, qDiv(a.v, n.v)); }
    if (qCmp(br.v, q(0)) <= 0 || !isNice(whole.v, 3) || !isNice(br.v, 3)) continue;
    const wm = qDec(wrong) && wrong.num > 0 ? [mk(qDec(wrong)!, "Die Klammer wird zuerst berechnet.")] : [];
    return {
      steps: [{
        ...step(
          "Berechne. Rechne mit Dezimalzahlen.",
          [text(whole.parts, " = ", restParts(vGap(br.v, "dec")), " = ", vGap(whole.v, "dec", wm))],
          `In welcher Form lässt sich ${f.s} hier geschickt schreiben?`,
          `${f.s} = ${qStr(f.v)}; ${br.s} = ${qStr(br.v)}; ${whole.s} = ${qStr(whole.v)}. Warum wird die Klammer zuerst berechnet?`,
        ),
        hintRetry: `Schreibe ${f.s} als ${qStr(f.v)}. Danach rechnest du zuerst die Klammer aus.`,
      }],
    };
  }
}

// bruchdez-vorteilhaft -------------------------------------------------------

function vorteilhaft(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (;;) {
      const target = randInt(rng, 1, 4);
      const p = D(randInt(rng, 11, target * 100 - 11), 2);
      if (p.n % 10 === 0) continue;
      const pc = subD(D(target, 0), p);
      const o = D(randInt(rng, 101, 999), 2);
      if (o.n % 10 === 0) continue;
      // das Paar steht nie vorne nebeneinander – sonst gäbe es nichts umzuordnen
      const shown = pick(rng, [[p, o, pc], [pc, o, p], [o, p, pc], [o, pc, p]]);
      return {
        steps: [{
          ...step(
            "Rechne geschickt: Fasse zuerst die Summanden zusammen, die eine ganze Zahl ergeben.",
            [text(`${shown.map((x) => fd(x)).join(" + ")} = (${fd(p)} + ${fd(pc)}) + ${fd(o)} = `, ngap(D(target, 0), [mk(addD(p, o), "Suche die beiden Summanden, deren Hundertstel zusammen eine ganze Zahl ergeben.")]), ` + ${fd(o)} = `, ngap(addD(D(target, 0), o)))],
            `Welche zwei von ${fd(shown[0])}, ${fd(shown[1])} und ${fd(shown[2])} ergeben zusammen eine ganze Zahl?`,
            `${fd(p)} + ${fd(pc)} = ${target}; ${target} + ${fd(o)} = ${fd(addD(D(target, 0), o))}`,
          ),
          hintRetry: `Nimm ${fd(p)} und ${fd(pc)}: Ihre Hundertstel ergänzen sich zu einer ganzen Zahl. Mit dieser Summe rechnest du dann weiter.`,
        }],
      };
    }
  }
  // Ab Stufe 2 wählt das Kind das geschickte Paar selbst, erst dann wird gerechnet.
  const PAIR_OPTS = ["1. und 2. Faktor", "1. und 3. Faktor", "2. und 3. Faktor"];
  /** Index in PAIR_OPTS für die Positionen i < j */
  const pairIdx = (i: number, j: number) => (i === 0 && j === 1 ? 0 : i === 0 && j === 2 ? 1 : 2);
  const round = (x: Q) => [1, 10, 100, 1000].some((r) => qEq(x, q(r)));
  if (level === 2) {
    const pairs: [string, string][] = [["0,2", "5"], ["0,2", "50"], ["0,25", "4"], ["2,5", "4"], ["0,5", "20"], ["0,125", "8"], ["1,25", "8"], ["0,4", "25"], ["2,5", "40"], ["0,05", "20"], ["0,25", "40"], ["0,5", "2"], ["0,02", "50"]];
    for (;;) {
      const [x, y] = pick(rng, pairs);
      const u = dec(x), w = dec(y);
      const other = pick(rng, [D(randInt(rng, 3, 19), 0), D(randInt(rng, 11, 99), 1)]);
      if (eqD(other, u) || eqD(other, w)) continue;
      if (round(qD(mulD(u, other))) || round(qD(mulD(w, other)))) continue;
      const pair = mulD(u, w);
      const res = mulD(pair, other);
      const pos = randInt(rng, 0, 2); // Stelle des dritten Faktors
      const order = shuffle(rng, [u, w]);
      order.splice(pos, 0, other);
      const [i, j] = [0, 1, 2].filter((k) => k !== pos);
      const term = order.map((z) => fd(z)).join(" · ");
      return {
        steps: [
          step("Welche zwei Faktoren fasst du zuerst zusammen, damit es leicht wird?", [text(term), fixedChoice(PAIR_OPTS, pairIdx(i, j))],
            `Beim Malnehmen darfst du vertauschen. Welche zwei von ${order.map((z) => fd(z)).join(", ")} ergeben 1, 10 oder 100?`,
            `${fd(u)} · ${fd(w)} = ${fd(pair)} – eine glatte Zahl.`),
          {
            ...step("Rechne jetzt.", [text(`${term} = `, ngap(pair, [mk(mulD(order[0], order[1]), "Fasse die beiden Faktoren zusammen, die eine glatte Zahl ergeben.")]), ` · ${fd(other)} = `, ngap(res, mulMistakes(pair, other)))],
              `Rechne zuerst dein gewähltes Paar. Multipliziere das Ergebnis dann mit ${fd(other)}.`,
              `${fd(u)} · ${fd(w)} = ${fd(pair)}; ${fd(pair)} · ${fd(other)} = ${fd(res)}`),
            hintRetry: `Beginne mit ${fd(u)} · ${fd(w)}: Das ergibt eine glatte Zahl, mit der du leicht weiterrechnest.`,
          },
        ],
      };
    }
  }
  for (;;) {
    let items: Tm[], good: [Tm, Tm], rest: Tm, pairVal: Q;
    if (chance(rng, 0.5)) {
      // a/b · c/d · b/a
      const f = properFrac(rng, [3, 4, 5, 7, 8, 9]);
      const inv = q(f.den, f.num);
      const g = properFrac(rng, [3, 5, 7, 9, 11]);
      if (qEq(g, f)) continue;
      good = [tQ(f), tQ(inv)];
      rest = tQ(g);
      pairVal = q(1);
    } else {
      // n · a/b · c/d mit n · c/d natürlich, n · a/b nicht
      const b = pick(rng, [3, 4, 5, 6, 8, 9]);
      const a = randInt(rng, 1, b - 1);
      if (q(a, b).den !== b) continue;
      const m = randInt(rng, 1, 4);
      const P = b * m;
      const d = pick(rng, [3, 5, 7, 9, 11]);
      const cs = Array.from({ length: d - 1 }, (_, i) => i + 1).filter((c) => P % c === 0 && q(c, d).den === d);
      if (!cs.length) continue;
      const c = pick(rng, cs);
      const n = (P / c) * d;
      if (n > 60 || n === d || qIsInt(q(n * a, b))) continue;
      good = [tN(n), tF(c, d)];
      rest = tF(a, b);
      pairVal = q(P);
    }
    if (qIsInt(qMul(good[0].v, rest.v)) || qIsInt(qMul(good[1].v, rest.v))) continue;
    const pos = randInt(rng, 0, 2);
    items = shuffle(rng, good);
    items.splice(pos, 0, rest);
    const [i, j] = [0, 1, 2].filter((k) => k !== pos);
    const t = tOp(tOp(items[0], "·", items[1]), "·", items[2]);
    const res = qMul(pairVal, rest.v);
    return {
      steps: [
        step("Welche zwei Faktoren fasst du zuerst zusammen, damit es leicht wird?", [text(t.parts), fixedChoice(PAIR_OPTS, pairIdx(i, j))],
          `Bei welchen zwei von ${items.map((z) => z.s).join(", ")} kannst du vollständig kürzen?`,
          `${good[0].s} · ${good[1].s} = ${qText(pairVal)}`),
        {
          ...step("Rechne jetzt. Gib Brüche vollständig gekürzt an.", [text(t.parts, " = ", ngap(pairVal.num), " · ", ...rest.parts, " = ", qGap(res, "frac"))],
            `Rechne zuerst dein gewähltes Paar. Multipliziere das Ergebnis dann mit ${rest.s}.`,
            `${good[0].s} · ${good[1].s} = ${qText(pairVal)}; ${qText(pairVal)} · ${rest.s} = ${qText(res)}`),
          hintRetry: `Beginne mit ${good[0].s} · ${good[1].s}: Dabei kürzt sich alles weg. Mit dem gekürzten Ergebnis rechnest du dann weiter.`,
        },
      ],
    };
  }
}

// bruchdez-gesetz-erkennen ---------------------------------------------------

const LAW = ["Kommutativgesetz", "Assoziativgesetz", "gilt nicht"];

function randAtom(rng: Rng, allowFrac = true): Tm {
  if (allowFrac && chance(rng, 0.4)) return tQ(properFrac(rng, [2, 3, 4, 5, 6, 8]));
  return tD(pick(rng, [rDec(rng, randInt(rng, 0, 9), 1), D(randInt(rng, 2, 12), 0), rDec(rng, 0, 2)]));
}

/** gezielte Rückmeldungen je Zeile (nennen das richtige Gesetz nicht) */
function lawMistakes(l: { parts: Inline[]; ans: number }, count: number): { option: number; message: string }[] {
  const shown = l.parts.filter((p) => typeof p === "string").join("");
  const opWord = shown.includes("−") ? "der Subtraktion" : "der Division";
  const msgs = l.ans === 0
    ? ["", "Hier werden keine Klammern versetzt: Die beiden Zahlen haben ihre Plätze getauscht.", "Bei Plus und Mal darf man die Zahlen vertauschen – der Wert bleibt derselbe."]
    : l.ans === 1
      ? ["Die Reihenfolge der Zahlen ist dieselbe geblieben – nur die Klammern stehen an einer anderen Stelle.", "", "Bei Plus und Mal darf man die Klammern versetzen – der Wert bleibt derselbe."]
      : [`Bei ${opWord} darf man weder vertauschen noch Klammern versetzen. Rechne beide Terme aus und vergleiche.`, `Bei ${opWord} darf man weder vertauschen noch Klammern versetzen. Rechne beide Terme aus und vergleiche.`, ""];
  return msgs.slice(0, count).map((message, option) => ({ option, message })).filter((m) => m.message);
}

function gesetzErkennen(level: Level, rng: Rng): Draft {
  type Line = { parts: Inline[]; ans: number; why: string };
  const lines: Line[] = [];
  const seen = new Set<string>();
  // jede Stufe mischt: S1 vor allem Vertauschen, S2 vor allem Klammern versetzen, S3 auch „gilt nicht“
  const kinds = level === 1 ? shuffle(rng, [0, 0, 1]) : level === 2 ? shuffle(rng, [1, 1, 0]) : shuffle(rng, [2, pick(rng, [0, 1]), pick(rng, [0, 1, 2])]);
  let guard = 0;
  while (lines.length < 3 && guard++ < 300) {
    const kind = kinds[lines.length];
    const op: Op = pick(rng, ["+", "·"]);
    const a = randAtom(rng), b = randAtom(rng), c = randAtom(rng);
    let l: Line;
    if (kind === 0) {
      if (a.s === b.s) continue;
      l = { parts: joinParts(tOp(a, op, b).parts, "   und   ", tOp(b, op, a).parts), ans: 0, why: `Vertauschen bei ${op === "+" ? "der Addition" : "der Multiplikation"}: Kommutativgesetz` };
    } else if (kind === 1) {
      l = { parts: joinParts(tOp(tPar(tOp(a, op, b)), op, c).parts, "   und   ", tOp(a, op, tPar(tOp(b, op, c))).parts), ans: 1, why: `Klammern versetzen bei ${op === "+" ? "der Addition" : "der Multiplikation"}: Assoziativgesetz` };
    } else {
      const sub = chance(rng, 0.5);
      if (sub) {
        // (a − b) − c und a − (b − c), alles positiv
        const A = tD(D(randInt(rng, 60, 200), 1)), B = tD(D(randInt(rng, 20, 50), 1)), C = tD(D(randInt(rng, 2, 19), 1));
        const t1 = tOp(tPar(tOp(A, "−", B)), "−", C), t2 = tOp(A, "−", tPar(tOp(B, "−", C)));
        if (qEq(t1.v, t2.v)) continue;
        l = { parts: joinParts(t1.parts, "   und   ", t2.parts), ans: 2, why: `Bei der Subtraktion darf man die Klammern nicht versetzen: ${qStr(t1.v)} ≠ ${qStr(t2.v)}` };
      } else if (chance(rng, 0.5)) {
        const A = tD(D(randInt(rng, 2, 9) * 12, 0)), B = tD(dec(pick(rng, ["4", "6", "2", "3"]))), C = tD(dec(pick(rng, ["2", "0,5", "3"])));
        if (B.s === C.s) continue;
        const t1 = tOp(tPar(tOp(A, ":", B)), ":", C), t2 = tOp(A, ":", tPar(tOp(B, ":", C)));
        if (qEq(t1.v, t2.v)) continue;
        l = { parts: joinParts(t1.parts, "   und   ", t2.parts), ans: 2, why: `Bei der Division darf man die Klammern nicht versetzen: ${qStr(t1.v)} ≠ ${qStr(t2.v)}` };
      } else {
        const A = randAtom(rng), B = randAtom(rng);
        if (qEq(A.v, B.v)) continue;
        const t1 = tOp(A, ":", B), t2 = tOp(B, ":", A);
        l = { parts: joinParts(t1.parts, "   und   ", t2.parts), ans: 2, why: `Bei der Division darf man nicht vertauschen: ${qText(t1.v)} ≠ ${qText(t2.v)}` };
      }
    }
    const key = JSON.stringify(l.parts);
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(l);
  }
  const opts = level === 3 ? LAW : LAW.slice(0, 2);
  return {
    steps: [step(
      level === 3 ? "Welches Gesetz zeigt, dass beide Terme denselben Wert haben? Oder gilt keines?" : "Welches Gesetz zeigt, dass beide Terme denselben Wert haben?",
      lines.map((l) => text(l.parts, ":  ", { ...sel(opts, l.ans), mistakes: lawMistakes(l, opts.length) })),
      "Prüfe alle 3 Zeilen: Sind nur die Zahlen getauscht oder sitzen die Klammern anders?",
      lines.map((l) => l.why).join(" | "),
    )],
  };
}

// bruchdez-text-in-term ------------------------------------------------------

const OPNAME: { name: string; op: Op }[] = [
  { name: "Die Summe", op: "+" }, { name: "Die Differenz", op: "−" }, { name: "Das Produkt", op: "·" }, { name: "Der Quotient", op: ":" },
];
const OPS: Op[] = ["+", "−", "·", ":"];

interface TT { desc: (a: string, b: string, c: string) => string; make: (a: Tm, b: Tm, c: Tm) => Tm; wrong: ((a: Tm, b: Tm, c: Tm) => Tm)[] }
const TEXT_TEMPLATES: TT[] = [
  { desc: (a, b, c) => `Multipliziere ${a} mit der Summe von ${b} und ${c}.`, make: (a, b, c) => tOp(a, "·", tPar(tOp(b, "+", c))), wrong: [(a, b, c) => tOp(tOp(a, "·", b), "+", c), (a, b, c) => tOp(a, "+", tOp(b, "·", c)), (a, b, c) => tOp(tPar(tOp(a, "+", b)), "·", c)] },
  { desc: (a, b, c) => `Dividiere die Differenz von ${a} und ${b} durch ${c}.`, make: (a, b, c) => tOp(tPar(tOp(a, "−", b)), ":", c), wrong: [(a, b, c) => tOp(a, "−", tOp(b, ":", c)), (a, b, c) => tOp(tPar(tOp(a, "−", b)), "·", c), (a, b, c) => tOp(c, ":", tPar(tOp(a, "−", b)))] },
  { desc: (a, b, c) => `Addiere zum Produkt von ${a} und ${b} die Zahl ${c}.`, make: (a, b, c) => tOp(tOp(a, "·", b), "+", c), wrong: [(a, b, c) => tOp(a, "·", tPar(tOp(b, "+", c))), (a, b, c) => tOp(a, "+", tOp(b, "·", c)), (a, b, c) => tOp(tPar(tOp(a, "+", b)), "·", c)] },
  { desc: (a, b, c) => `Subtrahiere ${c} vom Quotienten aus ${a} und ${b}.`, make: (a, b, c) => tOp(tOp(a, ":", b), "−", c), wrong: [(a, b, c) => tOp(a, ":", tPar(tOp(b, "−", c))), (a, b, c) => tOp(tPar(tOp(a, "−", c)), ":", b), (a, b, c) => tOp(c, "−", tOp(a, ":", b))] },
  { desc: (a, b, c) => `Dividiere ${a} durch die Summe von ${b} und ${c}.`, make: (a, b, c) => tOp(a, ":", tPar(tOp(b, "+", c))), wrong: [(a, b, c) => tOp(tOp(a, ":", b), "+", c), (a, b, c) => tOp(tPar(tOp(b, "+", c)), ":", a), (a, b, c) => tOp(tOp(a, ":", b), "+", tOp(a, ":", c))] },
  { desc: (a, b, c) => `Multipliziere die Differenz von ${a} und ${b} mit ${c}.`, make: (a, b, c) => tOp(tPar(tOp(a, "−", b)), "·", c), wrong: [(a, b, c) => tOp(a, "−", tOp(b, "·", c)), (a, b, c) => tOp(tOp(a, "·", c), "−", b), (a, b, c) => tOp(tPar(tOp(a, "−", b)), ":", c)] },
];

function textInTerm(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const items: { a: Tm; b: Tm; o: typeof OPNAME[number]; v: Q }[] = [];
    let guard = 0;
    while (items.length < 2 && guard++ < 300) {
      const o = pick(rng, OPNAME);
      if (items.some((it) => it.o.op === o.op)) continue;
      const a = tD(pick(rng, [rDec(rng, randInt(rng, 1, 9), 1), D(randInt(rng, 2, 12), 0)]));
      const b = tQ(niceFrac(rng, [2, 4, 5, 10]));
      const t = tOp(a, o.op, b);
      if (qCmp(t.v, q(0)) <= 0 || !isNice(t.v, 3)) continue;
      items.push({ a, b, o, v: t.v });
    }
    const b0 = qDec(items[0].b.v);
    const bAsDec = b0 ? fd(b0) : items[0].b.s;
    const bIsAnswer = qEq(items[0].b.v, items[0].v);
    return {
      steps: [{
        ...step(
          "Wähle das Rechenzeichen und berechne. Gib das Ergebnis als Zahl an.",
          items.flatMap((it) => [
            text(`${it.o.name} aus ${it.a.s} und `, ...it.b.parts, ":"),
            text(it.a.parts, " ", selMsg(OPS, OPS.indexOf(it.o.op), "Lies die Beschreibung genau: Summe → +, Differenz → −, Produkt → ·, Quotient → :."), " ", ...it.b.parts, " = ", vGap(it.v, "dec")),
          ]),
          `${items[0].o.name}: Welches Rechenzeichen? Schreibe den Bruch ${items[0].b.s} als Dezimalzahl.`,
          items.map((it) => `${it.a.s} ${it.o.op} ${it.b.s} = ${qStr(it.v)}`).join(" | "),
        ),
        hintRetry: bIsAnswer
          ? `Das Zeichen steht im Rechenwort am Zeilenanfang. Rechne ${items[0].b.s} als Dezimalzahl aus, dann beide Zeilen.`
          : `Schreibe ${items[0].b.s} als Dezimalzahl: ${items[0].b.s} = ${bAsDec}. Dann setzt du in jeder Zeile das Zeichen ein, das zum Rechenwort am Zeilenanfang gehört.`,
      }],
    };
  }
  const nums = () => {
    for (;;) {
      const a = tD(pick(rng, [D(randInt(rng, 2, 12), 0), rDec(rng, randInt(rng, 1, 9), 1)]));
      const b = tD(pick(rng, [D(randInt(rng, 2, 9), 0), rDec(rng, randInt(rng, 0, 4), 1)]));
      const c = tD(pick(rng, [D(randInt(rng, 2, 6), 0), dec(pick(rng, ["0,5", "0,2", "1,5", "2,5", "0,4"]))]));
      if (new Set([a.s, b.s, c.s]).size < 3) continue;
      return [a, b, c] as const;
    }
  };
  if (level === 2) {
    for (;;) {
      const tt = pick(rng, TEXT_TEMPLATES);
      const [a, b, c] = nums();
      const t = tt.make(a, b, c);
      if (qCmp(t.v, q(0)) <= 0 || !isNice(t.v, 2)) continue;
      const wrongTms = tt.wrong.map((w) => w(a, b, c));
      if (t.neg || wrongTms.some((w) => w.neg)) continue; // keine negativen Zahlen in Klasse 6, auch nicht in Ablenkern
      const wrongs = wrongTms.map((w) => w.s).filter((s) => s !== t.s);
      if (new Set(wrongs).size < 3) continue;
      const ti = TEXT_TEMPLATES.indexOf(tt);
      const firstTm = ti === 0 || ti === 4 ? tOp(b, "+", c) : ti === 1 || ti === 5 ? tOp(a, "−", b) : ti === 2 ? tOp(a, "·", b) : tOp(a, ":", b);
      return {
        intro: [text(tt.desc(a.s, b.s, c.s))],
        steps: [
          step("Welcher Term passt zur Anweisung?", [choice(rng, t.s, wrongs)], `Was wird bei ${a.s} und ${b.s} zuerst gebildet? Das kommt in eine Klammer, wenn danach mal oder geteilt wird.`, `Passend: ${t.s}`),
          {
            ...step("Berechne den Term.", [text(t.parts, " = ", vGap(t.v, "dec"))], `Rechne zuerst die Klammer in ${t.s}. Dann Punkt vor Strich.`, `${t.s} = ${qStr(t.v)}`),
            hintRetry: qEq(firstTm.v, t.v)
              ? `Rechne zuerst ${firstTm.s}. Mit dem Zwischenergebnis setzt du den Term dann zusammen.`
              : `Rechne zuerst ${firstTm.s} = ${qStr(firstTm.v)}. Mit dem Zwischenergebnis setzt du den Term dann zusammen.`,
          },
        ],
      };
    }
  }
  const [a, b, c] = nums();
  const tts = shuffle(rng, TEXT_TEMPLATES).slice(0, 3);
  if (tts.some((tt) => tt.make(a, b, c).neg || tt.make(a, b, c).v.num <= 0)) return textInTerm(level, rng);
  const pairs = tts.map((tt) => ({ left: tt.desc(a.s, b.s, c.s), right: tt.make(a, b, c).s }));
  const extra = shuffle(rng, tts.flatMap((tt) => tt.wrong.map((w) => w(a, b, c)))).filter((w) => !w.neg).map((w) => w.s).find((s) => !pairs.some((p) => p.right === s));
  const right = shuffle(rng, [...pairs.map((p) => p.right), ...(extra ? [extra] : [])]);
  if (new Set(right).size !== right.length) return textInTerm(level, rng);
  return {
    steps: [step(
      "Ordne jeder Anweisung den passenden Term zu.",
      [{ t: "match", left: pairs.map((p) => p.left), right, answer: pairs.map((p) => right.indexOf(p.right)) }],
      `Nimm eine Anweisung nach der anderen. Welche zwei der Zahlen ${a.s}, ${b.s} und ${c.s} werden zuerst verknüpft?`,
      pairs.map((p) => `${p.left} → ${p.right}`).join(" | "),
    )],
  };
}

// bruchdez-zahlart-waehlen ---------------------------------------------------

function zahlartWaehlen(level: Level, rng: Rng): Draft {
  for (;;) {
    if (level === 1) {
      const f = niceFrac(rng, [2, 4, 5, 8, 20, 25]);
      const fd0 = qDec(f)!;
      const d = pick(rng, [rDec(rng, 0, 2), rDec(rng, randInt(rng, 1, 3), 1), rDec(rng, 0, 1)]);
      const op: Op = pick(rng, ["+", "−"]);
      const t = op === "+" ? tOp(tQ(f), "+", tD(d)) : chance(rng, 0.5) ? tOp(tD(d), "−", tQ(f)) : tOp(tQ(f), "−", tD(d));
      if (qCmp(t.v, q(0)) <= 0 || !isNice(t.v, 3)) continue;
      return {
        steps: [
          step(`Schreibe ${qText(f)} als Dezimalzahl.`, [text(fr(f.num, f.den), " = ", ngap(fd0, [mk(D(f.num, 1), "Teile den Zähler durch den Nenner – oder erweitere auf 10, 100 oder 1000.")]))], `Erweitere ${qText(f)} auf den Nenner 10, 100 oder 1000.`, `${qText(f)} = ${fd(fd0)}`),
          {
            ...step("Berechne mit Dezimalzahlen.", [text(t.parts, " = ", vGap(t.v, "dec"))], `Schreibe ${qText(f)} als Dezimalzahl. Rechne dann mit den Stellenwerten.`, `${t.s.replace(qText(f), fd(fd0))} = ${qStr(t.v)}`),
            hintRetry: qCmp(t.v, f) === 0
              ? `Schreibe ${qText(f)} zuerst als Dezimalzahl. Mit dieser Dezimalzahl rechnest du dann weiter.`
              : `Schreibe ${qText(f)} zuerst als ${fd(fd0)}. Mit dieser Dezimalzahl rechnest du dann weiter.`,
          },
        ],
      };
    }
    if (level === 2) {
      const f = properFrac(rng, [3, 6, 7, 9, 11, 12]);
      const d = pick(rng, [D(randInt(rng, 1, 9), 1), D(randInt(rng, 11, 99), 2), D(pick(rng, [12, 15, 18, 35, 45, 75]), 2)]);
      const df = qD(d);
      const t = tOp(tD(d), "·", tQ(f));
      if (df.den === 1 || t.v.den > 150) continue;
      const crossA = gcd(df.den, f.num) > 1;
      const crossB = gcd(df.num, f.den) > 1;
      return {
        steps: [
          step(`Schreibe ${fd(d)} als Bruch (vollständig gekürzt).`, [text(`${fd(d)} = `, fracGap(df.num, df.den, notFullyReduced(df.num, df.den)))], `Wie viele Stellen hat ${fd(d)} nach dem Komma? Kürze den Bruch dann.`, (d.n === df.num ? `${fd(d)} = ${qText(df)}` : `${fd(d)} = ${d.n}/${P10(d.d)} = ${qText(df)}`)),
          {
            ...step("Berechne mit Brüchen. Gib das Ergebnis vollständig gekürzt an.", [text(fr(df.num, df.den), " · ", ...tQ(f).parts, " = ", qGap(t.v, "frac"))], `Zähler mal Zähler, Nenner mal Nenner: ${df.num} · ${f.num}, ${df.den} · ${f.den}. Kürze erst das Ergebnis.`, `${qText(df)} · ${qText(f)} = ${qText(t.v)}`),
            hintRetry: crossA
              ? `Kürze vor dem Malnehmen ${df.den} gegen ${f.num}. Danach sind die Zahlen kleiner.`
              : crossB
                ? `Kürze vor dem Malnehmen ${df.num} gegen ${f.den}. Danach sind die Zahlen kleiner.`
                : `Hier gibt es vor dem Malnehmen nichts zu kürzen. Schreibe das Produkt hin und kürze erst ganz am Ende.`,
          },
        ],
      };
    }
    const onlyFrac = chance(rng, 0.55);
    const f = onlyFrac ? properFrac(rng, [3, 6, 7, 9, 12]) : niceFrac(rng, [2, 4, 5, 8, 20]);
    const d = pick(rng, [D(randInt(rng, 1, 9), 1), dec(pick(rng, ["0,25", "0,75", "0,125", "0,05", "0,45"]))]);
    const op: Op = pick(rng, ["+", "·", "−"]);
    const t = op === "−" ? (qCmp(qD(d), f) > 0 ? tOp(tD(d), "−", tQ(f)) : tOp(tQ(f), "−", tD(d))) : tOp(tQ(f), op, tD(d));
    if (qCmp(t.v, q(0)) <= 0 || qCmp(t.v, q(3)) > 0 || t.v.den > 60) continue;
    // „nur mit Brüchen“ nur dann, wenn auch das Ergebnis nicht abbricht (sonst ginge es z. B. als 0,9 : 3 doch)
    if (onlyFrac ? !!qDec(t.v) || !!qDec(f) : !(isNice(t.v, 4) && !!qDec(f))) continue;
    const conv3 = qD(d);
    const fDec3 = onlyFrac ? null : qDec(f)!;
    return {
      steps: [
        step(`Womit kannst du ${t.s} genau berechnen?`, [fixedChoice(["Nur mit Brüchen", "Mit Brüchen und mit Dezimalzahlen"], onlyFrac ? 0 : 1)],
          `Geht die Division ${f.num} : ${f.den} auf? Und geht die ganze Rechnung mit Dezimalzahlen auf?`,
          onlyFrac ? `${qText(f)} und das Ergebnis ${qText(t.v)} sind als Dezimalzahl periodisch – genau geht es nur mit Brüchen.` : `${qText(f)} = ${fd(qDec(f)!)} bricht ab – beides geht.`),
        {
          ...step(onlyFrac ? "Berechne mit Brüchen. Gib das Ergebnis vollständig gekürzt an." : "Berechne. Gib das Ergebnis als Dezimalzahl an.",
            [text(t.parts, " = ", qGap(t.v, onlyFrac ? "frac" : "dec"))],
            onlyFrac ? `Schreibe ${fd(d)} als Bruch und rechne mit Brüchen weiter.` : `Schreibe ${qText(f)} als Dezimalzahl.`,
            `${t.s} = ${onlyFrac ? qText(t.v) : qStr(t.v)}`),
          hintRetry: onlyFrac
            ? `Schreibe ${fd(d)} zuerst als ${qText(conv3)}. ${op === "·" ? "Multipliziere dann Zähler mal Zähler und Nenner mal Nenner." : "Bringe dann beide Brüche auf denselben Nenner."}`
            : `Schreibe ${qText(f)} zuerst als ${fd(fDec3!)}. Rechne dann mit dieser Dezimalzahl weiter.`,
        },
      ],
    };
  }
}

// bruchdez-fehler --------------------------------------------------------------

const BD_ERR = [
  "Die Rechnung stimmt.",
  "Es wurde Strich- vor Punktrechnung gerechnet.",
  "Die Klammer wurde nicht beachtet.",
  "Es wurde nicht von links nach rechts gerechnet.",
];

function bruchdezFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  for (;;) {
    const correct = chance(rng, 0.4);
    let term: Tm, mid: Tm, wrongMid: Tm, wrongVal: Q, firstTm: Tm;
    if (level === 1) {
      const a = randAtom(rng, true), b = tD(rDec(rng, randInt(rng, 0, 4), 1)), c = tD(D(randInt(rng, 2, 9), 0));
      term = tOp(a, pick(rng, ["+", "−"]) as Op, tOp(b, "·", c));
      const isPlus = term.s.includes(" + ");
      firstTm = tOp(b, "·", c);
      mid = tOp(a, isPlus ? "+" : "−", tV(qMul(b.v, c.v)));
      wrongMid = tOp(tV(isPlus ? qAdd(a.v, b.v) : qSub(a.v, b.v)), "·", c);
      wrongVal = wrongMid.v;
    } else if (level === 2) {
      const a = randAtom(rng, true), b = tD(rDec(rng, randInt(rng, 0, 4), 1)), c = tD(pick(rng, [D(randInt(rng, 2, 9), 0), dec(pick(rng, ["0,5", "2,5", "1,5"]))]));
      const inner = tOp(a, "+", b);
      term = tOp(tPar(inner), "·", c);
      firstTm = inner;
      mid = tOp(tV(inner.v), "·", c);
      wrongMid = tOp(a, "+", tV(qMul(b.v, c.v)));
      wrongVal = wrongMid.v;
    } else {
      const div = chance(rng, 0.6);
      if (div) {
        const b = tD(dec(pick(rng, ["2", "4", "5", "0,5", "0,2", "2,5"])));
        const c = tD(dec(pick(rng, ["0,2", "0,5", "2", "0,1", "4"])));
        const a = tD(D(randInt(rng, 2, 20) * 5, pick(rng, [0, 1])));
        term = tOp(tOp(a, ":", b), ":", c);
        firstTm = tOp(a, ":", b);
        mid = tOp(tV(qDiv(a.v, b.v)), ":", c);
        wrongMid = tOp(a, ":", tV(qDiv(b.v, c.v)));
      } else {
        const a = tD(D(randInt(rng, 100, 300), 1)), b = tD(D(randInt(rng, 20, 60), 1)), c = tD(D(randInt(rng, 2, 15), 1));
        term = tOp(tOp(a, "−", b), "−", c);
        firstTm = tOp(a, "−", b);
        mid = tOp(tV(qSub(a.v, b.v)), "−", c);
        wrongMid = tOp(a, "−", tV(qSub(b.v, c.v)));
      }
      wrongVal = wrongMid.v;
    }
    if (qCmp(term.v, q(0)) <= 0 || qCmp(wrongVal, q(0)) <= 0 || qEq(term.v, wrongVal)) continue;
    if (!isNice(term.v, 3) || !isNice(wrongVal, 3)) continue;
    const kind = correct ? 0 : level;
    const shownMid = correct ? mid : wrongMid;
    const shownVal = correct ? term.v : wrongVal;
    const intro = [text(`${name} hat gerechnet: `, term.parts, " = ", shownMid.parts, ` = ${qStr(shownVal)}`)];
    const expl = `Richtig: ${term.s} = ${mid.s} = ${qStr(term.v)}`;
    const ruleHint = term.s.includes("(") ? "Klammer zuerst"
      : term.s.includes("·") || term.s.includes(":")
        ? (term.s.includes("+") || term.s.includes("−") ? "Punkt vor Strich" : "von links nach rechts")
        : "von links nach rechts";
    const ruleQuestion = ruleHint === "Klammer zuerst" ? "Wird zuerst die Klammer gerechnet?"
      : ruleHint === "Punkt vor Strich" ? "Wird zuerst die Punktrechnung gerechnet?" : "Wird von links nach rechts gerechnet?";
    const steps = [step(
      "Stimmt die Rechnung? Wenn nicht: Was ist falsch?",
      [{ ...fixedChoice(BD_ERR, kind), mistakes: (() => {
        const first = `Schau dir den ersten Schritt an: Aus ${term.s} wurde ${shownMid.s}. Welcher Teil wurde zuerst gerechnet – und ist das nach den Vorrangregeln richtig?`;
        const onlyOne = term.s.includes(":") ? "In diesem Term wird nur dividiert – Punkt vor Strich spielt hier keine Rolle." : "In diesem Term wird nur subtrahiert – Punkt vor Strich spielt hier keine Rolle.";
        return [
          `Rechne selbst nach – Klammer zuerst, dann Punkt vor Strich, sonst von links nach rechts – und vergleiche mit dem Ergebnis von ${name}.`,
          level === 3 ? onlyOne : first,
          term.s.includes("(") ? first : "In diesem Term steht keine Klammer.",
          first,
        ].map((message, option) => ({ option, message })).filter((m) => m.option !== kind);
      })() } as Content],
      `Vergleiche ${term.s} mit ${name}s Rechnung. ${ruleQuestion}`,
      kind === 0 ? `${expl} – die Rechnung stimmt.` : expl,
    )];
    steps.push({
      ...step("Rechne richtig.", [text(term.parts, " = ", vGap(term.v, "dec", kind > 0 ? [mk(qDec(wrongVal)!, `Das hat ${name} herausbekommen.`)] : []))], `Rechne ${term.s} selbst: ${ruleHint}.`, expl),
      hintRetry: qEq(firstTm.v, term.v)
        ? `Rechne zuerst ${firstTm.s}. Mit diesem Zwischenergebnis rechnest du weiter.`
        : `Rechne zuerst ${firstTm.s} = ${qStr(firstTm.v)}. Mit diesem Zwischenergebnis rechnest du weiter.`,
      showIf: { step: 0, equals: [1, 2, 3] },
    });
    return { intro, steps };
  }
}

// bruchdez-sachaufgaben --------------------------------------------------------

interface SachT {
  ctx: string;
  /** Atome (Zahlen) der Aufgabe; frac = als Bruch zeigen (nur Stufe 1/3) */
  atoms: (rng: Rng) => { v: Q; unit?: string; frac?: boolean }[] | null;
  intro: (a: string[], name: string) => string;
  ask: string;
  unit: string;
  build: (t: Tm[]) => Tm;
  wrong: ((t: Tm[]) => Tm)[];
  /** Indizes der Atome, die auf Stufe 3 als Lücke erscheinen */
  gaps: number[];
}

const atomTm = (v: Q, asFrac: boolean, money = false): Tm => (asFrac && !qIsInt(v) ? tQ(v) : tD(qDec(v)!, money));
const atomText = (v: Q, asFrac: boolean, money = false) => (asFrac && !qIsInt(v) ? qText(v) : money ? euro(qDec(v)!) : fd(qDec(v)!));

const SACH_T: SachT[] = [
  {
    ctx: "serie", unit: "h", ask: "Wie viele Stunden sind das insgesamt?",
    atoms: (rng) => [{ v: q(randInt(rng, 2, 6)) }, { v: pick(rng, [q(1, 2), q(3, 4), q(1, 4)]), frac: true }, { v: qD(dec(pick(rng, ["1,5", "2", "1,75", "2,25"]))) }],
    intro: (a, n) => `${n} schaut ${a[0]} Folgen einer Serie. Jede Folge dauert ${a[1]} h. Danach schaut ${n} noch einen Film von ${a[2]} h.`,
    build: (t) => tOp(tOp(t[0], "·", t[1]), "+", t[2]),
    wrong: [(t) => tOp(t[0], "·", tPar(tOp(t[1], "+", t[2]))), (t) => tOp(tOp(t[0], "+", t[1]), "+", t[2]), (t) => tOp(tOp(t[0], "·", t[1]), "·", t[2])],
    gaps: [0, 2],
  },
  {
    ctx: "wechselgeld", unit: "€", ask: "Wie viel Wechselgeld gibt es zurück?",
    atoms: (rng) => [{ v: q(pick(rng, [10, 20])) }, { v: q(randInt(rng, 2, 5)) }, { v: qD(D(pick(rng, [99, 129, 149, 189, 79, 119]), 2)), unit: "€" }, { v: qD(D(pick(rng, [150, 250, 199, 99, 120]), 2)), unit: "€" }],
    intro: (a, n) => `${n} kauft ${a[1]} Hefte zu je ${a[2]} und einen Füller zu ${a[3]}. ${n} bezahlt mit einem ${a[0]}-€-Schein.`,
    build: (t) => tOp(t[0], "−", tPar(tOp(tOp(t[1], "·", t[2]), "+", t[3]))),
    wrong: [(t) => tOp(tOp(t[0], "−", tOp(t[1], "·", t[2])), "+", t[3]), (t) => tOp(t[0], "−", tOp(t[1], "·", tPar(tOp(t[2], "+", t[3])))), (t) => tOp(tOp(t[1], "·", t[2]), "+", t[3])],
    gaps: [1, 3],
  },
  {
    ctx: "getraenke", unit: "Gläser", ask: "Wie viele Gläser kann man füllen?",
    atoms: (rng) => {
      const x = pick(rng, [q(2, 5), q(1, 2), q(3, 4), q(1, 4), q(3, 5)]);
      const z = pick(rng, [q(1, 5), q(1, 4), q(1, 10)]);
      const yv = qD(D(randInt(rng, 3, 15), 1));
      const s = qAdd(x, yv);
      if (!qIsInt(qDiv(s, z))) return null;
      return [{ v: x, frac: true }, { v: yv }, { v: z }];
    },
    intro: (a) => `Für das Klassenfest werden ${a[0]} l Apfelsaft und ${a[1]} l Sprudel zu Saftschorle gemischt. Dann wird alles in Gläser zu je ${a[2]} l gefüllt.`,
    build: (t) => tOp(tPar(tOp(t[0], "+", t[1])), ":", t[2]),
    wrong: [(t) => tOp(t[0], "+", tOp(t[1], ":", t[2])), (t) => tOp(tPar(tOp(t[0], "+", t[1])), "·", t[2]), (t) => tOp(t[2], ":", tPar(tOp(t[0], "+", t[1])))],
    gaps: [1, 2],
  },
  {
    ctx: "wanderung", unit: "km", ask: "Wie weit wandert die Klasse insgesamt?",
    atoms: (rng) => [{ v: q(randInt(rng, 2, 4)) }, { v: qD(D(randInt(rng, 15, 45), 1)) }, { v: pick(rng, [q(1, 2), q(3, 4), q(1, 4), q(2, 5)]), frac: true }],
    intro: (a) => `Eine Klasse wandert im Harz ${a[0]} Etappen von je ${a[1]} km. Zum Schluss geht es noch ${a[2]} km bis zur Jugendherberge.`,
    build: (t) => tOp(tOp(t[0], "·", t[1]), "+", t[2]),
    wrong: [(t) => tOp(t[0], "·", tPar(tOp(t[1], "+", t[2]))), (t) => tOp(tOp(t[0], "+", t[1]), "+", t[2]), (t) => tOp(tOp(t[0], "·", t[1]), "−", t[2])],
    gaps: [0, 1],
  },
  {
    ctx: "backen", unit: "kg", ask: "Wie viel Mehl braucht man insgesamt?",
    atoms: (rng) => [{ v: q(randInt(rng, 2, 5)) }, { v: pick(rng, [q(1, 4), q(3, 8), q(1, 2), q(3, 4)]), frac: true }, { v: qD(dec(pick(rng, ["0,3", "0,2", "0,15", "0,45"]))) }],
    intro: (a) => `Für den Schulbasar backt die 6b ${a[0]} Kuchen mit je ${a[1]} kg Mehl und Plätzchen mit ${a[2]} kg Mehl.`,
    build: (t) => tOp(tOp(t[0], "·", t[1]), "+", t[2]),
    wrong: [(t) => tOp(t[0], "·", tPar(tOp(t[1], "+", t[2]))), (t) => tOp(tOp(t[0], "+", t[1]), "+", t[2]), (t) => tOp(t[1], "+", t[2])],
    gaps: [0, 2],
  },
  {
    ctx: "eis", unit: "€", ask: "Wie viel Geld ist danach noch übrig?",
    atoms: (rng) => [{ v: qD(D(randInt(rng, 8, 15), 0)) }, { v: q(randInt(rng, 2, 4)) }, { v: qD(D(pick(rng, [120, 130, 150, 140]), 2)), unit: "€" }, { v: qD(D(pick(rng, [50, 60, 80, 70]), 2)), unit: "€" }],
    intro: (a, n) => `${n} hat ${a[0]} €. In der Eisdiele kauft ${n} ${a[1]} Kugeln zu je ${a[2]} und eine Waffel für ${a[3]}.`,
    build: (t) => tOp(t[0], "−", tPar(tOp(tOp(t[1], "·", t[2]), "+", t[3]))),
    wrong: [(t) => tOp(tOp(t[0], "−", tOp(t[1], "·", t[2])), "+", t[3]), (t) => tOp(t[0], "−", tOp(t[1], "·", tPar(tOp(t[2], "+", t[3])))), (t) => tOp(tOp(t[0], "−", t[1]), "·", t[2])],
    gaps: [1, 2],
  },
  {
    ctx: "radtour", unit: "km", ask: "Wie viele Kilometer sind das insgesamt?",
    atoms: (rng) => [{ v: q(2) }, { v: qD(D(randInt(rng, 35, 95), 1)) }, { v: pick(rng, [q(1, 2), q(3, 4), q(1, 4)]), frac: true }],
    intro: (a, n) => `${n} fährt mit dem Rad den ${a[1]} km langen Weg zum See hin und zurück. Am See fährt ${n} noch ${a[2]} km um den Badestrand herum.`,
    build: (t) => tOp(tOp(t[0], "·", t[1]), "+", t[2]),
    wrong: [(t) => tOp(t[1], "+", t[2]), (t) => tOp(t[0], "·", tPar(tOp(t[1], "+", t[2]))), (t) => tOp(tOp(t[0], "+", t[1]), "+", t[2])],
    gaps: [0, 1],
  },
];

function bruchdezSach(level: Level, rng: Rng): Draft {
  for (;;) {
    const T = pick(rng, SACH_T);
    const atoms = T.atoms(rng);
    if (!atoms) continue;
    const useFrac = level !== 2;
    const money = T.unit === "€";
    const tms = atoms.map((a) => atomTm(a.v, useFrac && !!a.frac, !!a.unit));
    const strs = atoms.map((a) => atomText(a.v, useFrac && !!a.frac, !!a.unit));
    const name = pick(rng, NAMES);
    const t = T.build(tms);
    if (qCmp(t.v, q(0)) <= 0 || !isNice(t.v, 3)) continue;
    const firstStep = (() => {
      if (T.ctx === "getraenke") return tOp(tms[0], "+", tms[1]);
      if (T.ctx === "wechselgeld" || T.ctx === "eis") return tOp(tms[1], "·", tms[2]);
      return tOp(tms[0], "·", tms[1]);
    })();
    const retrySach = qEq(firstStep.v, t.v)
      ? `Rechne zuerst ${firstStep.s}. Mit diesem Zwischenergebnis rechnest du weiter.`
      : `Rechne zuerst ${firstStep.s} = ${qStr(firstStep.v)}. Mit diesem Zwischenergebnis rechnest du weiter.`;
    const res = qDec(t.v)!;
    const resGap = ngap(res, [], { unit: T.unit });
    const resText = money ? euro(res) : `${fd(res)} ${T.unit}`;
    const intro = [text(T.intro(strs, name))];
    if (level === 1) {
      return {
        context: T.ctx, intro,
        steps: [{
          ...step(`${T.ask} Berechne den Term. Gib das Ergebnis als Dezimalzahl an.`, [text(t.parts, " = ", resGap)], `${t.s.includes("(") ? "Rechne zuerst die Klammer" : "Rechne zuerst die Punktrechnung"} in ${t.s}.`, `${t.s} = ${resText}`),
          hintRetry: retrySach,
        }],
      };
    }
    if (level === 2) {
      const wrongs = T.wrong.map((w) => w(tms).s).filter((s) => s !== t.s);
      if (new Set(wrongs).size < 3) continue;
      return {
        context: T.ctx, intro,
        steps: [
          step("Welcher Term passt?", [choice(rng, t.s, wrongs)], T.ctx === "wechselgeld" || T.ctx === "eis" ? `Was kosten ${strs[1]} mal ${strs[2]} und ${strs[3]} zusammen? Wovon wird das abgezogen?` : T.ctx === "getraenke" ? `Was passiert zuerst mit ${strs[0]} und ${strs[1]}, bevor in Gläser zu ${strs[2]} gefüllt wird?` : `Was kommt mehrfach vor und was nur einmal dazu? Vergleiche ${strs[0]}, ${strs[1]} und ${strs[2]} mit dem Text.`, `Passend: ${t.s}`),
          {
            ...step(T.ask, [text(t.parts, " = ", resGap)], `${t.s.includes("(") ? "Rechne zuerst die Klammer" : "Rechne zuerst die Punktrechnung"} in ${t.s}.`, `${t.s} = ${resText}`),
            hintRetry: retrySach,
          },
        ],
      };
    }
    // Stufe 3: Rechenzeichen selbst wählen und eine Zahl aus dem Text einsetzen – der Term entsteht selbst
    const gi = pick(rng, T.gaps);
    if (!qDec(atoms[gi].v)) continue;
    const gapTms = tms.map((tm, i) => (i === gi ? { ...tm, parts: [ngap(qDec(atoms[gi].v)!)] as Inline[] } : tm));
    const skeleton = opsToSelects(T.build(gapTms).parts);
    if (!opsUnique(t.parts)) continue;
    return {
      context: T.ctx, intro,
      steps: [{
        ...step(`Vervollständige den Term: Wähle die Rechenzeichen und setze die fehlende Zahl ein. ${T.ask}`, [text(skeleton, " = ", resGap)],
          `Was passiert zuerst mit ${strs[0]} und ${strs[1]}? Welches Rechenzeichen passt?`, `${t.s} = ${resText}`),
        hintRetry: `Die fehlende Zahl steht im Text oben. Suche sie und setze sie ein, danach wählst du die Rechenzeichen von innen nach außen.`,
      }],
    };
  }
}

const OP_SIGNS = ["+", "−", "·", ":"];
/** Rechenzeichen in Textteilen durch Auswahllücken ersetzen */
function opsToSelects(parts: Inline[]): Inline[] {
  const out: Inline[] = [];
  for (const p of parts) {
    if (typeof p !== "string") { out.push(p); continue; }
    for (const piece of p.split(/( [+−·:] )/)) {
      if (!piece) continue;
      const m = piece.match(/^ ([+−·:]) $/);
      if (m) out.push(" ", sel(OP_SIGNS, OP_SIGNS.indexOf(m[1])), " ");
      else out.push(piece);
    }
  }
  return joinParts(out);
}

type Tok = { k: "n"; v: Q } | { k: "op"; op: string } | { k: "(" } | { k: ")" };
function tokens(parts: Inline[]): Tok[] {
  const out: Tok[] = [];
  for (const p of parts) {
    if (typeof p === "object" && p !== null && "frac" in p) {
      const f = p.frac;
      if (typeof f.num === "number" && typeof f.den === "number") out.push({ k: "n", v: q(f.num + (typeof f.whole === "number" ? f.whole * f.den : 0), f.den) });
      continue;
    }
    if (typeof p !== "string") continue;
    for (const m of p.matchAll(/\d[\d  ]*(?:,\d+)?|[+−·:()]/g)) {
      const t = m[0];
      if (t === "(" || t === ")") out.push({ k: t });
      else if (OP_SIGNS.includes(t)) out.push({ k: "op", op: t });
      else out.push({ k: "n", v: qD(dec(t.replace(/[  ]/g, ""))) });
    }
  }
  return out;
}
/** Wert einer Tokenliste (Klammer vor Punkt vor Strich, sonst von links); null bei Division durch 0 */
function evalTokens(toks: Tok[]): Q | null {
  let i = 0;
  const atom = (): Q | null => {
    const t = toks[i++];
    if (t.k === "(") { const v = sum(); i++; return v; }
    return t.k === "n" ? t.v : null;
  };
  const prod = (): Q | null => {
    let v = atom();
    while (v && i < toks.length && toks[i].k === "op" && ["·", ":"].includes((toks[i] as { op: string }).op)) {
      const op = (toks[i++] as { op: string }).op;
      const w = atom();
      if (!w || (op === ":" && w.num === 0)) return null;
      v = op === "·" ? qMul(v, w) : qDiv(v, w);
    }
    return v;
  };
  const sum = (): Q | null => {
    let v = prod();
    while (v && i < toks.length && toks[i].k === "op" && ["+", "−"].includes((toks[i] as { op: string }).op)) {
      const op = (toks[i++] as { op: string }).op;
      const w = prod();
      if (!w) return null;
      v = op === "+" ? qAdd(v, w) : qSub(v, w);
    }
    return v;
  };
  return sum();
}
/** true, wenn nur die gezeigten Rechenzeichen den Termwert ergeben (keine andere Wahl führt zufällig auf dasselbe) */
function opsUnique(parts: Inline[]): boolean {
  const toks = tokens(parts);
  const opIdx = toks.map((t, i) => (t.k === "op" ? i : -1)).filter((i) => i >= 0);
  const target = evalTokens(toks);
  if (!target) return false;
  const total = 4 ** opIdx.length;
  for (let c = 0; c < total; c++) {
    const trial = toks.map((t) => ({ ...t })) as Tok[];
    let x = c, same = true;
    for (const i of opIdx) {
      const op = OP_SIGNS[x % 4];
      x = Math.floor(x / 4);
      if ((toks[i] as { op: string }).op !== op) same = false;
      (trial[i] as { op: string }).op = op;
    }
    if (same) continue;
    const v = evalTokens(trial);
    if (v && qEq(v, target)) return false;
  }
  return true;
}

// bruchdez-rechenbaum ----------------------------------------------------------
// Rechenbaum als Zeichnung (figure): oben die Zahlen, darunter die Rechenzeichen in Kreisen, unten das Ergebnis.
// Die Lücken stehen unter der Zeichnung und sind über Buchstaben an den Knoten zugeordnet.
// Im Baum stehen nur Dezimalzahlen und natürliche Zahlen (Brüche könnte die Zeichnung nur als Text „3/4“ zeigen).

type BNode = { leaf: Tm } | { op: Op; l: BNode; r: BNode };
const PREC: Record<Op, number> = { "+": 1, "−": 1, "·": 2, ":": 2 };

/** Term zum Baum mit so wenigen Klammern wie möglich (rechts gleichrangig → Klammer, damit der Baum eindeutig bleibt) */
function treeTerm(n: BNode, parent?: Op, side?: "L" | "R"): Tm {
  if ("leaf" in n) return n.leaf;
  const t = tOp(treeTerm(n.l, n.op, "L"), n.op, treeTerm(n.r, n.op, "R"));
  const need = parent !== undefined && (PREC[n.op] < PREC[parent] || (side === "R" && PREC[n.op] === PREC[parent]));
  return need ? tPar(t) : t;
}

/** alle Rechenknoten in Rechenreihenfolge (erst die Kinder) */
function opNodes(n: BNode): BNode[] {
  return "leaf" in n ? [] : [...opNodes(n.l), ...opNodes(n.r), n];
}

function treeFigure(root: BNode, labelOf: (n: BNode) => { inCircle: string; letter?: string }): Content {
  const items: FigureItem[] = [];
  let leafIx = 0;
  const pos = new Map<BNode, Pt>();
  const place = (n: BNode): Pt => {
    if ("leaf" in n) { const p: Pt = [2 + 4 * leafIx++, 1]; pos.set(n, p); return p; }
    const a = place(n.l), b = place(n.r);
    const p: Pt = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 3];
    pos.set(n, p);
    return p;
  };
  const rootPos = place(root);
  const R = 0.9;
  const edge = (from: Pt, to: Pt, fromLeaf: boolean) => {
    const start: Pt = fromLeaf ? [from[0], from[1] + 0.7] : [from[0], from[1] + R];
    const dx = to[0] - start[0], dy = to[1] - start[1];
    const len = Math.hypot(dx, dy);
    items.push({ k: "segment", from: start, to: [to[0] - (dx / len) * R, to[1] - (dy / len) * R] });
  };
  const draw = (n: BNode) => {
    const p = pos.get(n)!;
    if ("leaf" in n) { items.push({ k: "text", at: p, text: n.leaf.s }); return; }
    draw(n.l); draw(n.r);
    edge(pos.get(n.l)!, p, "leaf" in n.l);
    edge(pos.get(n.r)!, p, "leaf" in n.r);
    const lab = labelOf(n);
    items.push({ k: "circle", center: p, r: R, fill: true, ...(lab.letter ? { label: lab.letter } : {}) });
    items.push({ k: "text", at: p, text: lab.inCircle });
  };
  draw(root);
  return { t: "figure", width: 4 * leafIx, height: rootPos[1] + 2, items };
}

/** Zufallsbaum mit gegebener Form; alle Zwischenwerte positiv und mit höchstens 2 Nachkommastellen */
function randomTree(rng: Rng, shape: string, ops: Op[]): BNode | null {
  const leafNum = (): BNode => ({ leaf: tD(pick(rng, [D(randInt(rng, 2, 12), 0), D(randInt(rng, 2, 9), 1), D(randInt(rng, 11, 49), 1), dec(pick(rng, ["0,5", "0,25", "2,5", "1,5"]))])) });
  let k = 0;
  const build = (sh: string): BNode => {
    if (sh === "x") return leafNum();
    // Form als verschachtelte Klammern, z. B. "((xx)x)"
    const inner = sh.slice(1, -1);
    let depth = 0, cut = -1;
    for (let i = 0; i < inner.length; i++) {
      if (inner[i] === "(") depth++;
      if (inner[i] === ")") depth--;
      if (depth === 0) { cut = i + 1; break; }
    }
    const l = build(inner.slice(0, cut));
    const op = ops[k++];
    const r = build(inner.slice(cut));
    return { op, l, r };
  };
  const t = build(shape);
  for (const n of opNodes(t)) {
    const v = treeTerm(n).v;
    if (v.num <= 0 || !isNice(v, 2) || qCmp(v, q(500)) > 0) return null;
  }
  return t;
}

const SHAPES2 = ["((xx)x)", "(x(xx))"];
const SHAPES3 = ["(((xx)x)x)", "((xx)(xx))", "((x(xx))x)", "(x((xx)x))", "(x(x(xx)))"];
const LETTERS3 = ["A", "B", "C"];

function rechenbaum(level: Level, rng: Rng): Draft {
  for (;;) {
    if (level === 1) {
      const ops = [pick(rng, OPS), pick(rng, OPS)];
      const tree = randomTree(rng, pick(rng, SHAPES2), ops);
      if (!tree) continue;
      const nodes = opNodes(tree);
      const letters = new Map(nodes.map((n, i) => [n, LETTERS3[i]]));
      const fig = treeFigure(tree, (n) => ({ inCircle: (n as { op: Op }).op, letter: letters.get(n) }));
      const vals = nodes.map((n) => treeTerm(n).v);
      return {
        steps: [{
          ...step(
            "Fülle den Rechenbaum aus: Welche Zahl gehört an jeden Knoten?",
            [fig, ...nodes.map((_, i) => text(`${LETTERS3[i]} = `, qGap(vals[i], "dec")))],
            `Rechne von oben nach unten. Beginne bei ${treeTerm(nodes[0]).s}.`,
            nodes.map((n, i) => `${LETTERS3[i]}: ${treeTerm(n).s} = ${qStr(vals[i])}`).join(" | "),
          ),
          hintRetry: `Beginne oben mit ${treeTerm(nodes[0]).s}. Das Ergebnis schreibst du in den Kreis ${letters.get(nodes[0])} und rechnest damit nach unten weiter.`,
        }],
      };
    }
    if (level === 2) {
      const [o1, o2] = shuffle(rng, OPS).slice(0, 2);
      const shape = pick(rng, SHAPES2);
      const tree = randomTree(rng, shape, [o1, o2]);
      if (!tree) continue;
      const leaves: Tm[] = [];
      const collect = (n: BNode) => { if ("leaf" in n) leaves.push(n.leaf); else { collect(n.l); collect(n.r); } };
      collect(tree);
      const mkTree = (sh: string, a: Op, b: Op): BNode => {
        const L = leaves.map((leaf) => ({ leaf }));
        return sh === SHAPES2[0] ? { op: b, l: { op: a, l: L[0], r: L[1] }, r: L[2] } : { op: a, l: L[0], r: { op: b, l: L[1], r: L[2] } };
      };
      const variants = [mkTree(SHAPES2[0], o1, o2), mkTree(SHAPES2[1], o1, o2), mkTree(SHAPES2[0], o2, o1), mkTree(SHAPES2[1], o2, o1)].map((t) => treeTerm(t).s);
      const correct = treeTerm(tree).s;
      if (new Set(variants).size < 4 || !variants.includes(correct)) continue;
      const fig = treeFigure(tree, (n) => ({ inCircle: (n as { op: Op }).op }));
      const n0 = opNodes(tree)[0];
      return {
        steps: [
          step("Welcher Term gehört zu dem Rechenbaum?", [fig, choice(rng, correct, variants.filter((v) => v !== correct))],
            `Was wird zuerst berechnet? ${treeTerm(opNodes(tree)[0]).s} muss im Term zuerst drankommen.`,
            `Der Baum rechnet zuerst ${treeTerm(opNodes(tree)[0]).s}, also ${correct}.`),
          {
            ...step("Berechne den Term.", [text(treeTerm(tree).parts, " = ", qGap(treeTerm(tree).v, "dec"))], `Rechne zuerst ${treeTerm(opNodes(tree)[0]).s}. Dann Punkt vor Strich.`, `${correct} = ${qStr(treeTerm(tree).v)}`),
            hintRetry: qEq(treeTerm(n0).v, treeTerm(tree).v)
              ? `Rechne zuerst ${treeTerm(n0).s}. Mit dem Zwischenergebnis rechnest du dann weiter.`
              : `Rechne zuerst ${treeTerm(n0).s} = ${qStr(treeTerm(n0).v)}. Mit dem Zwischenergebnis rechnest du dann weiter.`,
          },
        ],
      };
    }
    const ops = [pick(rng, OPS), pick(rng, OPS), pick(rng, OPS)];
    if (new Set(ops).size < 2) continue;
    const tree = randomTree(rng, pick(rng, SHAPES3), ops);
    if (!tree) continue;
    const nodes = opNodes(tree);
    const letters = new Map(nodes.map((n, i) => [n, LETTERS3[i]]));
    const fig = treeFigure(tree, (n) => ({ inCircle: letters.get(n)! }));
    const term = treeTerm(tree);
    return {
      intro: [text("Term: ", term.parts)],
      steps: [
        {
          ...step("Vervollständige den Rechenbaum zum Term: Welches Rechenzeichen gehört in jeden Kreis?",
            [fig, ...nodes.map((n, i) => text(`${LETTERS3[i]}: `, selMsg(OPS, OPS.indexOf((n as { op: Op }).op), "Suche im Term die Teilrechnung, die an diesem Knoten zusammengefasst wird. Welches Rechenzeichen verbindet ihre beiden Teile?")))],
            `Was wird in ${term.s} zuerst berechnet? Das steht im Baum ganz oben.`,
            nodes.map((n, i) => `${LETTERS3[i]}: ${treeTerm(n).s}`).join(" | "),
          ),
          hintRetry: `Beginne beim Kreis ${letters.get(nodes[0])}, der zum innersten Teil des Terms gehört. Von dort arbeitest du dich nach unten zu den anderen Kreisen.`,
        },
        {
          ...step("Berechne den Term mit Hilfe des Rechenbaums.", [text(term.parts, " = ", qGap(term.v, "dec"))],
            `Rechne im Baum von oben nach unten, beginnend mit ${treeTerm(nodes[0]).s}.`,
            nodes.map((n) => `${treeTerm(n).s} = ${qStr(treeTerm(n).v)}`).join(" | "),
          ),
          hintRetry: qEq(treeTerm(nodes[0]).v, term.v)
            ? `Rechne zuerst ${treeTerm(nodes[0]).s}. Mit dem Zwischenergebnis rechnest du dann weiter.`
            : `Rechne zuerst ${treeTerm(nodes[0]).s} = ${qStr(treeTerm(nodes[0]).v)}. Mit dem Zwischenergebnis rechnest du dann weiter.`,
        },
      ],
    };
  }
}

const blocks48: BlockDef[] = [
  block("bruchdez-vorrangregeln", vorrangregeln),
  block("bruchdez-rechenbaum", rechenbaum),
  block("bruchdez-vorteilhaft", vorteilhaft),
  block("bruchdez-gesetz-erkennen", gesetzErkennen),
  block("bruchdez-text-in-term", textInTerm),
  block("bruchdez-zahlart-waehlen", zahlartWaehlen),
  block("bruchdez-fehler", bruchdezFehler),
  block("bruchdez-sachaufgaben", bruchdezSach),
];

// ===========================================================================
// 4.9 Ausmultiplizieren und Ausklammern
// ===========================================================================

// bruchdez-ausmultiplizieren -------------------------------------------------

function ausmultiplizieren(level: Level, rng: Rng): Draft {
  for (;;) {
    if (level === 1) {
      const [a, b] = shuffle(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 2);
      const l = (a * b) / gcd(a, b);
      const n = l * randInt(rng, 1, Math.max(1, Math.floor(60 / l)));
      if (n > 72 || n === l && l < 10) continue;
      const p = pick(rng, [1, 1, randInt(rng, 1, a - 1)]), r = pick(rng, [1, 1, randInt(rng, 1, b - 1)]);
      if (q(p, a).den !== a || q(r, b).den !== b) continue;
      const x = (n * p) / a, y = (n * r) / b;
      const t = tOp(tN(n), "·", tPar(tOp(tF(p, a), "+", tF(r, b))));
      const share = n / a;
      const shareSafe = p !== 1 && share !== y && share !== x + y && share !== n;
      return {
        steps: [{
          ...step(
            "Multipliziere aus und berechne.",
            [
              text(t.parts, " = ", ngap(n, [mk(1, `Die Zahl vor der Klammer ist ${n}.`)]), " · ", fr(p, a), " + ", ngap(n, [mk(1, `Auch der zweite Summand wird mit ${n} multipliziert.`)]), " · ", fr(r, b)),
              text("= ", ngap(x), " + ", ngap(y), " = ", ngap(x + y, [mk(x + r, `Multipliziere auch ${qText(q(r, b))} mit ${n}.`), mk(p + y, `Multipliziere auch ${qText(q(p, a))} mit ${n}.`)])),
            ],
            `Jeder Summand in der Klammer wird mit ${n} multipliziert. ${n} · ${p}/${a}: erst durch ${a}, dann mal ${p}.`,
            `${n} · ${p}/${a} = ${x}; ${n} · ${r}/${b} = ${y}; ${x} + ${y} = ${x + y}`,
          ),
          hintRetry: p === 1
            ? `Teile zuerst ${n} durch ${a}. Das Ergebnis ist schon der erste Summand, denn Malnehmen mit ${p} ändert nichts.`
            : shareSafe
              ? `Beginne mit ${n} : ${a} = ${share}. Diesen Wert nimmst du dann mal ${p}.`
              : `Beginne mit ${n} : ${a}. Danach nimmst du das Ergebnis mal ${p}.`,
        }],
      };
    }
    if (level === 2) {
      const a = dec(pick(rng, ["0,2", "0,5", "0,3", "0,4", "1,5", "2,5", "0,25", "0,6", "1,2"]));
      const B = D(pick(rng, [randInt(rng, 1, 9) * 100, randInt(rng, 2, 9) * 10]), 0);
      const c = pick(rng, [D(randInt(rng, 1, 9), 0), D(randInt(rng, 1, 9), 1)]);
      const x = mulD(a, B), y = mulD(a, c);
      const res = addD(x, y);
      const t = tOp(tD(a), "·", tPar(tOp(tD(B), "+", tD(c))));
      return {
        steps: [{
          ...step(
            "Multipliziere aus und berechne.",
            [text(t.parts, " = ", ngap(x, mulMistakes(a, B)), " + ", ngap(y, mulMistakes(a, c)), " = ", ngap(res, [mk(addD(x, c), `Multipliziere auch ${fd(c)} mit ${fd(a)}.`)]))],
            `Rechne ${fd(a)} · ${fd(B)} und ${fd(a)} · ${fd(c)} und addiere dann.`,
            `${fd(a)} · ${fd(B)} = ${fd(x)}; ${fd(a)} · ${fd(c)} = ${fd(y)}; ${fd(x)} + ${fd(y)} = ${fd(res)}`,
          ),
          hintRetry: `Multipliziere zuerst ${fmt(a.n)} · ${fmt(B.n)} ohne Komma. Das Komma setzt du danach passend zur Aufgabe.`,
        }],
      };
    }
    // Differenzen und Faktor hinter der Klammer, auch mit Brüchen
    if (chance(rng, 0.35)) {
      const d = pick(rng, [2, 3, 4, 5, 6, 8]);
      const p = randInt(rng, 1, d - 1);
      if (q(p, d).den !== d) continue;
      const W = randInt(rng, 2, 12);
      const n = d * randInt(rng, 1, 4);
      const x = W * n, y = (p * n) / d;
      const op: Op = pick(rng, ["+", "−"]);
      const t = tOp(tPar(tOp(tN(W), op, tF(p, d))), "·", tN(n));
      const res = op === "+" ? x + y : x - y;
      return {
        steps: [{
          ...step(
            "Multipliziere aus und berechne.",
            [text(t.parts, " = ", ngap(x), ` ${op} `, ngap(y), " = ", ngap(res, [mk(op === "+" ? x + p : x - p, `Multipliziere auch den Bruch mit ${n}.`)]))],
            `Jedes Glied in der Klammer wird mit ${n} multipliziert, auch der Bruch.`,
            `${W} · ${n} = ${x}; ${p}/${d} · ${n} = ${y}; ${x} ${op} ${y} = ${res}`,
          ),
          hintRetry: `Teile für ${p}/${d} · ${n} zuerst ${n} durch ${d}. Das Ergebnis nimmst du dann mal ${p}.`,
        }],
      };
    }
    const W = D(pick(rng, [randInt(rng, 2, 20), 10 * randInt(rng, 1, 9), 100]), 0);
    const c = D(randInt(rng, 1, 9), pick(rng, [1, 1, 2]));
    const a = pick(rng, [D(randInt(rng, 2, 9), 1), D(pick(rng, [5, 25, 4, 2]), pick(rng, [1, 2]))]);
    const op: Op = pick(rng, ["+", "−"]);
    const x = mulD(W, a), y = mulD(c, a);
    const res = op === "+" ? addD(x, y) : subD(x, y);
    if (val(res) <= 0) continue;
    const t = tOp(tPar(tOp(tD(W), op, tD(c))), "·", tD(a));
    return {
      steps: [{
        ...step(
          "Multipliziere aus und berechne.",
          [text(t.parts, " = ", ngap(x, mulMistakes(W, a)), ` ${op} `, ngap(y, mulMistakes(c, a)), " = ", ngap(res, [mk(op === "+" ? addD(x, c) : subD(x, c), `Multipliziere auch ${fd(c)} mit ${fd(a)}.`)]))],
          `Der Faktor ${fd(a)} steht hinter der Klammer. Er wird trotzdem mit jedem Glied multipliziert.`,
          `${fd(W)} · ${fd(a)} = ${fd(x)}; ${fd(c)} · ${fd(a)} = ${fd(y)}; ${fd(x)} ${op} ${fd(y)} = ${fd(res)}. Wann ist Ausmultiplizieren geschickter als zuerst die Klammer zu berechnen?`,
        ),
        hintRetry: `Rechne zuerst ${fd(a)} · ${fd(W)} und danach ${fd(a)} · ${fd(c)}. Zum Schluss ${op === "+" ? "addierst" : "subtrahierst"} du die beiden Ergebnisse.`,
      }],
    };
  }
}

// bruchdez-ausklammern -------------------------------------------------------

function ausklammern(level: Level, rng: Rng): Draft {
  for (;;) {
    if (level === 1) {
      const a = pick(rng, [D(randInt(rng, 2, 9), 1), D(randInt(rng, 11, 99), 2), D(randInt(rng, 11, 49), 1)]);
      if (a.n % 10 === 0) continue;
      const S = pick(rng, [1, 1, 2, 10, 3]);
      const b = D(randInt(rng, 1, S * 10 - 1), 1);
      if (b.n % 10 === 0) continue;
      const c = subD(D(S, 0), b);
      const res = mulD(a, D(S, 0));
      const bracket = addD(b, c);
      const t = tOp(tOp(tD(a), "·", tD(b)), "+", tOp(tD(a), "·", tD(c)));
      return {
        steps: [{
          ...step(
            "Klammere den gemeinsamen Faktor aus und berechne.",
            [text(t.parts, " = ", ngap(a, [mk(b, "Welcher Faktor kommt in beiden Produkten vor?"), mk(c, "Welcher Faktor kommt in beiden Produkten vor?")]), ` · (${fd(b)} + ${fd(c)}) = `, ngap(res, mulMistakes(a, D(S, 0))))],
            `Welche Zahl steht in ${t.s} in beiden Produkten? Sie kommt vor die Klammer.`,
            `${fd(a)} · (${fd(b)} + ${fd(c)}) = ${fd(a)} · ${S} = ${fd(res)}`,
          ),
          hintRetry: `Addiere zuerst ${fd(b)} + ${fd(c)} = ${fd(bracket)}. Dann multiplizierst du diese Summe mit dem gemeinsamen Faktor.`,
        }],
      };
    }
    if (level === 2) {
      const f = properFrac(rng, [3, 4, 5, 6, 7, 8, 9, 11, 12]);
      const k = pick(rng, [1, 1, 2]);
      const S = f.den * k;
      const m = randInt(rng, 1, S - 1), n = S - m;
      if (m === n) continue;
      const res = f.num * k;
      const t = tOp(tOp(tF(f.num, f.den), "·", tN(m)), "+", tOp(tF(f.num, f.den), "·", tN(n)));
      return {
        steps: [{
          ...step(
            "Klammere den gemeinsamen Faktor aus und berechne.",
            [text(t.parts, " = ", fracGap(f.num, f.den), ` · (${m} + ${n}) = `, ngap(res))],
            `Der Bruch kommt in beiden Produkten vor. ${m} + ${n} ergibt eine schöne Zahl.`,
            `${qText(f)} · (${m} + ${n}) = ${qText(f)} · ${S} = ${res}`,
          ),
          hintRetry: `Addiere zuerst ${m} + ${n} = ${S}. Dann multiplizierst du den Bruch mit dieser Summe.`,
        }],
      };
    }
    // Differenzen, gemeinsamer Faktor hinten (oder vorne)
    const a = pick(rng, [D(randInt(rng, 2, 9), 1), D(randInt(rng, 11, 99), 2), D(pick(rng, [12, 15, 25, 35, 45]), 1)]);
    if (a.n % 10 === 0) continue;
    const Dd = pick(rng, [dec("1"), dec("2"), dec("5"), dec("10"), dec("0,5"), dec("3")]);
    const c = D(randInt(rng, 11, 99), 1);
    if (c.n % 10 === 0) continue;
    const b = addD(c, Dd);
    const res = mulD(a, Dd);
    const behind = chance(rng, 0.7);
    const t = behind ? tOp(tOp(tD(b), "·", tD(a)), "−", tOp(tD(c), "·", tD(a))) : tOp(tOp(tD(a), "·", tD(b)), "−", tOp(tD(a), "·", tD(c)));
    const wrongMsg = "In die Klammer kommen die beiden anderen Faktoren – in der richtigen Reihenfolge.";
    const inner: Inline[] = ["(", ngap(b, [mk(a, wrongMsg), mk(c, "Erst die größere Zahl, dann minus die kleinere – wie im Term.")]), " − ", ngap(c, [mk(a, wrongMsg), mk(b, "Erst die größere Zahl, dann minus die kleinere – wie im Term.")]), ")"];
    return {
      steps: [{
        ...step(
          "Klammere den gemeinsamen Faktor aus und berechne.",
          [text(t.parts, " = ", ...(behind ? [...inner, ` · ${fd(a)}`] : [`${fd(a)} · `, ...inner]), " = ", ngap(res, mulMistakes(a, Dd)))],
          `${fd(a)} steht in beiden Produkten. Was bleibt in der Klammer übrig?`,
          `${behind ? `(${fd(b)} − ${fd(c)}) · ${fd(a)}` : `${fd(a)} · (${fd(b)} − ${fd(c)})`} = ${fd(Dd)} · ${fd(a)} = ${fd(res)}. Woran erkennst du, dass Ausklammern hier geschickter ist?`,
        ),
        hintRetry: `Ziehe zuerst ${fd(b)} − ${fd(c)} = ${fd(Dd)}. Dann multiplizierst du das Ergebnis mit ${fd(a)}.`,
      }],
    };
  }
}

// bruchdez-distributiv-entscheiden -------------------------------------------

type DistKind = "ausklammern" | "klammer" | "ausmult" | "keins";
interface DistTerm { kind: DistKind; t: Tm; why: string }

function distTerm(rng: Rng, kind: DistKind): DistTerm | null {
  if (kind === "ausklammern") {
    const a = D(randInt(rng, 11, 99), pick(rng, [1, 2]));
    if (a.n % 10 === 0) return null;
    const S = pick(rng, [1, 10, 10, 100]);
    const b = D(randInt(rng, 1, S * 10 - 1), 1);
    if (b.n % 10 === 0) return null;
    const c = subD(D(S, 0), b);
    const t = tOp(tOp(tD(a), "·", tD(b)), "+", tOp(tD(a), "·", tD(c)));
    return { kind, t, why: `Ausklammern: ${fd(a)} · (${fd(b)} + ${fd(c)}) = ${fd(a)} · ${S} = ${fd(mulD(a, D(S, 0)))}` };
  }
  if (kind === "klammer") {
    const a = D(randInt(rng, 11, 99), pick(rng, [1, 2]));
    if (a.n % 10 === 0) return null;
    const S = pick(rng, [1, 10, 2]);
    const b = D(randInt(rng, 1, S * 100 - 1), 2);
    if (b.n % 10 === 0) return null;
    const c = subD(D(S, 0), b);
    const t = tOp(tD(a), "·", tPar(tOp(tD(b), "+", tD(c))));
    return { kind, t, why: `Klammer zuerst: ${fd(b)} + ${fd(c)} = ${S}, also ${fd(a)} · ${S} = ${fd(mulD(a, D(S, 0)))}` };
  }
  if (kind === "ausmult") {
    // n · (Dezimalzahl + Bruch mit periodischer Dezimaldarstellung): Klammer zuerst wäre mühsam, ausmultipliziert geht es im Kopf
    const d = dec(pick(rng, ["0,25", "0,5", "0,75", "0,2", "0,4", "0,6", "0,8", "1,5"]));
    const b = pick(rng, [3, 6, 7, 9]);
    const p = randInt(rng, 1, b - 1);
    if (q(p, b).den !== b) return null;
    const dd = qD(d).den;
    const base = (b * dd) / gcd(b, dd);
    const n = base * randInt(rng, 1, Math.max(1, Math.floor(60 / base)));
    if (n > 60) return null;
    const t = tOp(tN(n), "·", tPar(tOp(tD(d), "+", tF(p, b))));
    const x = mulD(D(n, 0), d), y = (n * p) / b;
    return { kind, t, why: `Ausmultiplizieren: ${n} · ${fd(d)} + ${n} · ${p}/${b} = ${fd(x)} + ${y} = ${fd(addD(x, D(y, 0)))} (die Klammer zuerst wäre mühsam: ${p}/${b} ist als Dezimalzahl periodisch)` };
  }
  const a = dec(pick(rng, ["0,5", "0,25", "1,5", "2,5", "0,2"]));
  const b = D(pick(rng, [4, 8, 2, 6, 10, 12]), 0);
  const c = dec(pick(rng, ["0,4", "0,3", "1,2", "0,6"]));
  const d2 = D(pick(rng, [5, 3, 2, 10, 4]), 0);
  if (eqD(a, c) || eqD(b, d2)) return null;
  const t = tOp(tOp(tD(a), "·", tD(b)), "+", tOp(tD(c), "·", tD(d2)));
  return { kind, t, why: `Kein gemeinsamer Faktor: ${fd(mulD(a, b))} + ${fd(mulD(c, d2))} = ${qStr(t.v)}` };
}

function distributivEntscheiden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (;;) {
      const n = D(randInt(rng, 2, 12), 0);
      const b = pick(rng, [D(randInt(rng, 1, 9), 1), D(randInt(rng, 2, 9) * 5, 2)]);
      const c = pick(rng, [D(randInt(rng, 1, 9), 0), D(randInt(rng, 11, 29), 1)]);
      if (eqD(b, c)) continue;
      const s = addD(c, b), x = mulD(n, c), y = mulD(n, b), res = mulD(n, s);
      const t = tOp(tD(n), "·", tPar(tOp(tD(c), "+", tD(b))));
      return {
        steps: [
          {
            ...step("Rechne auf zwei Wegen. Weg 1: Klammer zuerst.", [text(t.parts, " = ", `${fd(n)} · `, ngap(s), " = ", ngap(res, mulMistakes(n, s)))], `Was machst du mit der ${fd(n)} vor der Klammer?`, `${fd(c)} + ${fd(b)} = ${fd(s)}; ${fd(n)} · ${fd(s)} = ${fd(res)}`),
            hintRetry: `Addiere zuerst ${fd(c)} + ${fd(b)}. Erst dann nimmst du das Ergebnis mal ${fd(n)}.`,
          },
          {
            ...step("Weg 2: Multipliziere aus.", [text(t.parts, " = ", ngap(x), " + ", ngap(y), " = ", ngap(res))], `Multipliziere jeden Summanden mit ${fd(n)}.`, `${fd(n)} · ${fd(c)} + ${fd(n)} · ${fd(b)} = ${fd(x)} + ${fd(y)} = ${fd(res)} – beide Wege führen zum selben Ergebnis.`),
            hintRetry: `Beginne mit ${fd(n)} · ${fd(c)}. Danach nimmst du ${fd(n)} · ${fd(b)} und addierst beide Teilprodukte.`,
          },
        ],
      };
    }
  }
  const kinds: DistKind[] = level === 2 ? ["ausklammern", "klammer", "ausmult", "keins"] : ["ausklammern", "klammer", "ausmult"];
  const kind = pick(rng, kinds);
  let dt: DistTerm | null = null;
  while (!dt) dt = distTerm(rng, kind);
  const v = dt.t.v;
  const valueStep = {
    ...step("Berechne den Term.", [text(dt.t.parts, " = ", qGap(v, "dec"))], `Rechne ${dt.t.s} auf dem geschicktesten Weg.`, dt.why),
    hintRetry: kind === "ausklammern"
      ? `Ziehe in ${dt.t.s} den gemeinsamen Faktor vor die Klammer. Die Klammer wird dann glatt.`
      : kind === "klammer"
        ? `Rechne in ${dt.t.s} zuerst die Klammer aus. Die beiden Zahlen in der Klammer ergänzen sich zu einer glatten Zahl.`
        : kind === "ausmult"
          ? `Multipliziere in ${dt.t.s} die ganze Zahl zuerst mit der Dezimalzahl und dann mit dem Bruch.`
          : `Hier hilft kein Distributivgesetz: Rechne in ${dt.t.s} beide Produkte einzeln und addiere sie dann.`,
  };
  if (level === 2) {
    const helps = kind === "ausklammern" || kind === "ausmult";
    return {
      steps: [
        step("Macht das Distributivgesetz (Ausmultiplizieren oder Ausklammern) die Rechnung hier leichter?", [text(dt.t.parts), fixedChoice(["Ja", "Nein"], helps ? 0 : 1)],
          `Prüfe an ${dt.t.s}: Gibt es einen gemeinsamen Faktor oder eine glatte Klammer?`,
          dt.why),
        valueStep,
      ],
    };
  }
  const options = ["Ausklammern", "Ausmultiplizieren", "Klammer zuerst ausrechnen"];
  const ans = kind === "ausklammern" ? 0 : kind === "ausmult" ? 1 : 2;
  return {
    steps: [
      step("Welcher Rechenweg geht hier am leichtesten im Kopf?", [text(dt.t.parts), fixedChoice(options, ans)],
        `Schau auf ${dt.t.s}: Gibt es einen gemeinsamen Faktor oder eine glatte Klammer?`,
        dt.why),
      valueStep,
    ],
  };
}

// bruchdez-distributiv-division ----------------------------------------------

function distributivDivision(level: Level, rng: Rng): Draft {
  // Stufe 3: „stimmt“ / „stimmt nicht“ vorab festlegen, damit das Verwerfen die Quote nicht verschiebt (50 : 50)
  const valid3 = level === 3 && chance(rng, 0.5);
  for (;;) {
    if (level === 1) {
      if (chance(rng, 0.5)) {
        const v = randInt(rng, 2, 12);
        const x = D(v * pick(rng, [10, 20, 30, 50, 100]), 0);
        const yq = D(randInt(rng, 1, 9), pick(rng, [1, 2]));
        const y = mulD(yq, D(v, 0));
        const op: Op = pick(rng, ["+", "−"]);
        const xq = mulD(x, D(1, 0));
        const a = divD(xq, D(v, 0))!;
        const res = op === "+" ? addD(a, yq) : subD(a, yq);
        if (val(res) <= 0) continue;
        const t = tOp(tPar(tOp(tD(x), op, tD(y))), ":", tN(v));
        return {
          steps: [{
            ...step("Teile jedes Glied durch den Divisor und berechne.", [text(t.parts, " = ", ngap(a), ` ${op} `, ngap(yq, divMistakes(yq)), " = ", ngap(res))],
              `Rechne ${fd(x)} : ${v} und ${fd(y)} : ${v} einzeln.`, `${fd(x)} : ${v} = ${fd(a)}; ${fd(y)} : ${v} = ${fd(yq)}; ${fd(a)} ${op} ${fd(yq)} = ${fd(res)}`),
            hintRetry: `Teile zuerst ${fd(x)} durch ${v}. Danach teilst du ${fd(y)} durch ${v} und ${op === "+" ? "addierst" : "subtrahierst"} beide Ergebnisse.`,
          }],
        };
      }
      const f1 = properFrac(rng, [2, 3, 4, 5, 6, 8]), f2 = properFrac(rng, [2, 3, 4, 5, 6, 8]);
      if (qEq(f1, f2)) continue;
      const v = randInt(rng, 2, 6);
      const a = qDiv(f1, q(v)), b = qDiv(f2, q(v));
      const res = qAdd(a, b);
      if (res.den > 60) continue;
      const t = tOp(tPar(tOp(tQ(f1), "+", tQ(f2))), ":", tN(v));
      return {
        steps: [{
          ...step("Teile jeden Summanden durch den Divisor und berechne. Gib Brüche vollständig gekürzt an.",
            [text(t.parts, " = ", qGap(a, "frac"), " + ", qGap(b, "frac"), " = ", qGap(res, "frac"))],
            `Einen Bruch durch ${v} teilen: Nenner mal ${v}. Addiere danach.`, `${qText(f1)} : ${v} = ${qText(a)}; ${qText(f2)} : ${v} = ${qText(b)}; Summe ${qText(res)}`),
          hintRetry: `Teile zuerst ${qText(f1)} durch ${v}, indem du den Nenner mal ${v} nimmst. Danach teilst du ${qText(f2)} genauso und addierst beide Brüche.`,
        }],
      };
    }
    if (level === 2) {
      const dv = dec(pick(rng, ["0,2", "0,4", "0,5", "0,8", "0,25", "1,5", "2,5", "0,3", "1,2"]));
      const k = randInt(rng, 2, 30);
      const e = mulD(dv, D(k, 0));
      const first = chance(rng, 0.5);
      const t = first ? tOp(tPar(tOp(tD(dv), "+", tD(e))), ":", tD(dv)) : tOp(tPar(tOp(tD(e), "+", tD(dv))), ":", tD(dv));
      const parts: Inline[] = first ? [ngap(1, [mk(0, `${fd(dv)} passt genau einmal in ${fd(dv)}.`)]), " + ", ngap(k, divMistakes(D(k, 0)))] : [ngap(k, divMistakes(D(k, 0))), " + ", ngap(1, [mk(0, `${fd(dv)} passt genau einmal in ${fd(dv)}.`)])];
      return {
        steps: [{
          ...step("Teile jeden Summanden durch den Divisor und berechne.", [text(t.parts, " = ", ...parts, " = ", ngap(k + 1, [mk(k, `Vergiss nicht: ${fd(dv)} : ${fd(dv)} = 1.`)]))],
            `Eine Zahl durch sich selbst ergibt 1. Für ${fd(e)} : ${fd(dv)} verschiebst du das Komma.`, `${fd(dv)} : ${fd(dv)} = 1; ${fd(e)} : ${fd(dv)} = ${k}; zusammen ${k + 1}`),
          hintRetry: `Beginne mit ${fd(dv)} : ${fd(dv)}. Danach teilst du ${fd(e)} durch ${fd(dv)} und zählst beide Ergebnisse zusammen.`,
        }],
      };
    }
    const valid = valid3;
    const a = D(randInt(rng, 2, 30), 0);
    const b = dec(pick(rng, ["0,5", "0,2", "2", "4", "0,25", "1,5", "2,5"]));
    const c = dec(pick(rng, ["2", "0,5", "5", "4", "0,2"]));
    if (eqD(b, c)) continue;
    let left: Tm, right: Tm;
    if (valid) {
      left = tOp(tPar(tOp(tD(a), "+", tD(b))), ":", tD(c));
      right = tOp(tOp(tD(a), ":", tD(c)), "+", tOp(tD(b), ":", tD(c)));
    } else {
      left = tOp(tD(a), ":", tPar(tOp(tD(b), "+", tD(c))));
      right = tOp(tOp(tD(a), ":", tD(b)), "+", tOp(tD(a), ":", tD(c)));
    }
    if (!isNice(left.v, 2) || !isNice(right.v, 2)) continue;
    return {
      steps: [
        step("Stimmt die Gleichung?", [text(left.parts, " = ", ...right.parts), { ...fixedChoice(["Stimmt", "Stimmt nicht"], valid ? 0 : 1), mistakes: [{ option: valid ? 1 : 0, message: `Rechne beide Seiten aus und vergleiche: Steht die Summe vor dem „:“ oder dahinter?` }] } as Content],
          `Rechne die linke Seite von ${left.s} und die rechte Seite einzeln aus.`,
          `Links: ${qStr(left.v)}, rechts: ${qStr(right.v)}.` + (valid
            ? " Eine Summe darf man gliedweise durch eine Zahl teilen: $(a+b):c = a:c + b:c$. Eine Zahl darf man aber nicht gliedweise durch eine Summe teilen."
            : " Eine Zahl darf man nicht gliedweise durch eine Summe teilen.")),
        {
          ...step("Berechne die linke Seite.", [text(left.parts, " = ", qGap(left.v, "dec", !valid && qDec(right.v) ? [mk(qDec(right.v)!, "Das ist der Wert der rechten Seite – rechne links die Klammer zuerst aus.")] : []))],
            `Rechne in ${left.s} zuerst die Klammer.`, `${left.s} = ${qStr(left.v)}`),
          hintRetry: valid
            ? `Rechne in ${left.s} zuerst ${fd(a)} + ${fd(b)}. Danach teilst du durch ${fd(c)}.`
            : `Rechne in ${left.s} zuerst ${fd(b)} + ${fd(c)}. Danach teilst du ${fd(a)} durch dieses Ergebnis.`,
        },
      ],
    };
  }
}

// bruchdez-gleichwertige-terme -----------------------------------------------

function gleichwertig(level: Level, rng: Rng): Draft {
  for (;;) {
    let base: Tm;
    let cands: Tm[];
    let introText: string | null = null;
    let ctxTip = "";
    let ctxName = "";
    if (level === 1) {
      const [a, b, c] = [tD(rDec(rng, randInt(rng, 1, 9), 1)), tD(D(randInt(rng, 2, 12), 0)), tD(rDec(rng, 0, 2))];
      if (new Set([a.s, b.s, c.s]).size < 3) continue;
      base = tOp(tOp(a, "·", b), "·", c);
      cands = [tOp(tOp(b, "·", a), "·", c), tOp(tOp(c, "·", a), "·", b), tOp(tOp(b, "·", c), "·", a), tOp(tOp(a, "+", b), "+", c), tOp(tOp(a, "·", b), "+", c), tOp(tPar(tOp(a, "+", b)), "·", c), tOp(a, "·", tPar(tOp(b, "+", c)))];
    } else if (level === 2) {
      const a = tD(D(randInt(rng, 2, 12), 0));
      const b = tD(D(randInt(rng, 2, 9), 0));
      const c = tD(rDec(rng, 0, pick(rng, [1, 2])));
      base = tOp(a, "·", tPar(tOp(b, "+", c)));
      cands = [tOp(tOp(a, "·", b), "+", tOp(a, "·", c)), tOp(tPar(tOp(b, "+", c)), "·", a), tOp(a, "·", tD(qDec(qAdd(b.v, c.v))!)), tOp(tOp(b, "·", a), "+", tOp(c, "·", a)),
        tOp(tOp(a, "·", b), "+", c), tOp(tOp(a, "+", b), "+", c), tOp(tOp(a, "·", b), "·", c), tOp(tPar(tOp(a, "+", b)), "·", tPar(tOp(a, "+", c)))];
    } else {
      const ctx = pick(rng, [
        { txt: (x: string, y: string) => `Ole bekommt jeden Monat ${x} € Taschengeld von seinen Eltern und ${y} € von seiner Oma. Welche Terme geben an, wie viel Geld er in einem Jahr bekommt?`, n: 12, money: true, xs: ["10", "15", "12,5", "17,5", "20"], ys: ["2", "2,5", "4", "5", "7,5"], tip: "Man kann erst die beiden Beträge eines Monats addieren oder jeden Betrag einzeln für 12 Monate ausrechnen." },
        { txt: (x: string, y: string) => `Ein Handyvertrag kostet jeden Monat ${x} € und dazu ${y} € für ein Datenpaket. Welche Terme geben die Kosten für ein Jahr an?`, n: 12, money: true, xs: ["7,5", "9,5", "8", "10,5", "14"], ys: ["2", "2,5", "3", "4,5", "5"], tip: "Man kann erst die Kosten eines Monats addieren oder jeden Betrag einzeln für 12 Monate ausrechnen." },
        { txt: (x: string, y: string) => `Mila trainiert jede Woche ${x} h Schwimmen und ${y} h Laufen. Welche Terme geben an, wie viele Stunden sie in 10 Wochen trainiert?`, n: 10, money: false, xs: ["1,5", "2", "2,5", "3", "1,75"], ys: ["0,5", "0,75", "1", "1,25"], tip: "Man kann erst die Stunden einer Woche addieren oder jede Sportart einzeln für 10 Wochen ausrechnen." },
        { txt: (x: string, y: string) => `Ein Kinobesuch kostet pro Person ${x} € Eintritt und ${y} € für Popcorn. Welche Terme geben die Kosten für 6 Personen an?`, n: 6, money: true, xs: ["6,5", "7,5", "8", "9,5", "7"], ys: ["2,5", "3,5", "4", "4,5"], tip: "Man kann erst die Kosten für eine Person addieren oder Eintritt und Popcorn einzeln für 6 Personen ausrechnen." },
        { txt: (x: string, y: string) => `Ein Hund frisst jeden Tag ${x} kg Trockenfutter und ${y} kg Nassfutter. Welche Terme geben an, wie viel er in einer Woche frisst?`, n: 7, money: false, xs: ["0,2", "0,25", "0,3", "0,15"], ys: ["0,4", "0,2", "0,1", "0,35"], tip: "Man kann erst das Futter eines Tages addieren oder jede Futtersorte einzeln für 7 Tage ausrechnen." },
      ]);
      const x = tD(dec(pick(rng, ctx.xs)), ctx.money);
      const y = tD(dec(pick(rng, ctx.ys)), ctx.money);
      const n = tN(ctx.n);
      if (x.s === y.s) continue;
      introText = ctx.txt(x.s, y.s);
      ctxTip = ctx.tip;
      ctxName = ctx.txt("", "").slice(0, 30);
      base = tOp(n, "·", tPar(tOp(x, "+", y)));
      cands = [tOp(tOp(n, "·", x), "+", tOp(n, "·", y)), tOp(n, "·", tPar(tOp(x, "+", y))), tOp(tPar(tOp(x, "+", y)), "·", n), tOp(n, "·", tD(qDec(qAdd(x.v, y.v))!, ctx.money)),
        tOp(tOp(n, "·", x), "+", y), tOp(x, "+", tOp(y, "·", n)), tOp(tOp(n, "+", x), "+", y), tOp(tOp(n, "·", x), "·", y)];
    }
    const uniq = cands.filter((c, i) => cands.findIndex((d) => d.s === c.s) === i && c.s !== base.s);
    const good = shuffle(rng, uniq.filter((c) => qEq(c.v, base.v)));
    const bad = shuffle(rng, uniq.filter((c) => !qEq(c.v, base.v)));
    if (good.length < 2 || bad.length < 2) continue;
    const nGood = randInt(rng, 2, Math.min(3, good.length));
    const chosen = [...good.slice(0, nGood).map((c) => ({ s: c.s, ok: true })), ...bad.slice(0, 5 - nGood).map((c) => ({ s: c.s, ok: false }))];
    return {
      context: ctxName || undefined,
      intro: [text(introText ?? "Gegeben ist der Term ", ...(introText ? [] : [...base.parts, "."]))],
      steps: [step(
        introText ? "Wähle alle passenden Terme aus." : "Welche Terme haben denselben Wert? Entscheide ohne zu rechnen.",
        [multi(rng, chosen)],
        level === 1 ? `Beim Malnehmen darfst du die Faktoren in ${base.s} vertauschen.` : level === 2 ? `Beim Ausmultiplizieren wird die Zahl vor der Klammer in ${base.s} mit jedem Summanden multipliziert.` : ctxTip,
        "Gleichwertig: " + chosen.filter((c) => c.ok).map((c) => c.s).join(" | "),
      )],
    };
  }
}

// bruchdez-faktor-zerlegen ---------------------------------------------------

function faktorZerlegen(level: Level, rng: Rng): Draft {
  for (;;) {
    if (level === 1) {
      const n = D(randInt(rng, 11, 49), 0);
      if (n.n % 10 === 0) continue;
      const W = randInt(rng, 2, 9), z = randInt(rng, 1, 3);
      const f = D(W * 10 + z, 1);
      const x = mulD(n, D(W, 0)), y = mulD(n, D(z, 1)), res = mulD(n, f);
      return {
        steps: [{
          ...step("Rechne mit der Zerlegung.", [text(`${fd(n)} · ${fd(f)} = ${fd(n)} · ${W} + ${fd(n)} · 0,${z} = `, ngap(x), " + ", ngap(y, mulMistakes(n, D(z, 1))), " = ", ngap(res, [mk(addD(x, D(z, 1)), `Multipliziere auch 0,${z} mit ${fd(n)}.`)]))],
            `${fd(n)} · 0,${z}: erst ${fd(n)} · ${z}, dann das Komma setzen.`, `${fd(n)} · ${W} = ${fd(x)}; ${fd(n)} · 0,${z} = ${fd(y)}; ${fd(x)} + ${fd(y)} = ${fd(res)}`),
          hintRetry: `Beginne mit dem ganzen Teil: ${fd(n)} · ${W}. Danach multiplizierst du ${fd(n)} mit 0,${z}.`,
        }],
      };
    }
    if (level === 2) {
      // Das Kind wählt die geschickte Zerlegung: knapp über einer ganzen Zahl → Summe, knapp darunter → Differenz
      const n = D(randInt(rng, 11, 49), 0);
      if (n.n % 10 === 0) continue;
      const W = randInt(rng, 2, 9);
      const z = pick(rng, [1, 2, 8, 9]);
      const f = D(W * 10 + z, 1);
      const sumOpt = `${W} + 0,${z}`, diffOpt = `${W + 1} − 0,${10 - z}`, wrongOpt = `${W} − 0,${z}`;
      const useSum = z <= 2;
      const [p1, p2] = useSum ? [D(W, 0), D(z, 1)] : [D(W + 1, 0), D(10 - z, 1)];
      const x = mulD(n, p1), y = mulD(n, p2), res = mulD(n, f);
      const op = useSum ? "+" : "−";
      return {
        steps: [
          step(`Welche Zerlegung von ${fd(f)} macht ${fd(n)} · ${fd(f)} im Kopf am leichtesten?`, [choice(rng, useSum ? sumOpt : diffOpt, [useSum ? diffOpt : sumOpt, wrongOpt])],
            `Liegt ${fd(f)} knapp über oder knapp unter einer ganzen Zahl?`,
            `${fd(f)} = ${useSum ? sumOpt : diffOpt} – ${useSum ? "0," + z : "0," + (10 - z)} ist klein und leicht zu multiplizieren. ${wrongOpt} ist nicht ${fd(f)}.`),
          {
            ...step("Rechne mit dieser Zerlegung.", [text(`${fd(n)} · ${fd(f)} = ${fd(n)} · (${useSum ? sumOpt : diffOpt}) = `, ngap(x), ` ${op} `, ngap(y, mulMistakes(n, p2)), " = ", ngap(res, [mk(useSum ? addD(x, p2) : subD(x, p2), `Multipliziere auch ${fd(p2)} mit ${fd(n)}.`)]))],
            `Multipliziere jeden Teil mit ${fd(n)}.`, `${fd(n)} · ${fd(p1)} = ${fd(x)}; ${fd(n)} · ${fd(p2)} = ${fd(y)}; ${fd(x)} ${op} ${fd(y)} = ${fd(res)}`),
            hintRetry: `Multipliziere zuerst ${fd(n)} mit ${fd(p1)}. Danach nimmst du ${fd(n)} · ${fd(p2)}.`,
          },
        ],
      };
    }
    if (chance(rng, 0.6)) {
      // Differenz nutzen: 29 · 2,5 = 30 · 2,5 − 2,5
      const R = pick(rng, [20, 30, 40, 50, 60, 100]);
      const d = pick(rng, [1, 1, 2]);
      const n = R - d;
      const a = pick(rng, [D(randInt(rng, 11, 49), 1), dec(pick(rng, ["2,5", "1,5", "0,5", "0,25", "1,25", "0,75"]))]);
      if (a.n % 10 === 0) continue;
      const x = mulD(D(R, 0), a), y = mulD(D(d, 0), a), res = subD(x, y);
      return {
        steps: [{
          ...step("Rechne geschickt mit einer Differenz.", [text(`${n} · ${fd(a)} = (${R} − ${d}) · ${fd(a)} = `, ngap(x, mulMistakes(D(R, 0), a)), " − ", ngap(y), " = ", ngap(res, [mk(subD(x, D(d, 0)), `Du musst ${d} · ${fd(a)} abziehen, nicht nur ${d}.`)]))],
            `${R} · ${fd(a)} ist leicht. Davon ziehst du ${d} · ${fd(a)} wieder ab.`, `${R} · ${fd(a)} = ${fd(x)}; ${d} · ${fd(a)} = ${fd(y)}; ${fd(x)} − ${fd(y)} = ${fd(res)}`),
          hintRetry: `Beginne mit ${R} · ${fd(a)}: ${R} ist eine glatte Zahl. Danach ziehst du ${d} · ${fd(a)} ab.`,
        }],
      };
    }
    // zwei Dezimalzahlen: 0,27 · 2,1 = 0,27 · 2 + 0,27 · 0,1
    const a = D(randInt(rng, 11, 99), 2);
    if (a.n % 10 === 0) continue;
    const W = randInt(rng, 2, 4), z = randInt(rng, 1, 3);
    const f = D(W * 10 + z, 1);
    const x = mulD(a, D(W, 0)), y = mulD(a, D(z, 1)), res = mulD(a, f);
    return {
      steps: [{
        ...step(`Zerlege ${fd(f)} in Ganze und Zehntel und rechne.`, [text(`${fd(a)} · ${fd(f)} = ${fd(a)} · (`, ngap(W), " + ", ngap(D(z, 1)), ") = ", ngap(x, mulMistakes(a, D(W, 0))), " + ", ngap(y, mulMistakes(a, D(z, 1))), " = ", ngap(res))],
          `Multipliziere ${fd(a)} mit den beiden Teilen der Klammer. Achte auf die Nachkommastellen.`, `${fd(a)} · ${W} = ${fd(x)}; ${fd(a)} · 0,${z} = ${fd(y)}; ${fd(x)} + ${fd(y)} = ${fd(res)}. Warum bleibt der Wert durch das Zerlegen gleich?`),
        hintRetry: `Zerlege ${fd(f)}: Rechne zuerst ${fd(a)} mit dem ganzen Teil, danach ${fd(a)} mit dem Zehntel-Teil.`,
      }],
    };
  }
}

const blocks49: BlockDef[] = [
  block("bruchdez-ausmultiplizieren", ausmultiplizieren),
  block("bruchdez-ausklammern", ausklammern),
  block("bruchdez-distributiv-entscheiden", distributivEntscheiden),
  block("bruchdez-distributiv-division", distributivDivision),
  block("bruchdez-gleichwertige-terme", gleichwertig),
  block("bruchdez-faktor-zerlegen", faktorZerlegen),
];

export const f6DezimalMultBlocks: BlockDef[] = completeF6Blocks([...blocks45, ...blocks46, ...blocks47, ...blocks48, ...blocks49])
  .map((def) => ({ ...def, generate: (level, rng) => solvedShows(def.generate(level, rng)) }));
