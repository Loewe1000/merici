// Kapitel 2.1 Addieren und Subtrahieren: Welche Rechnungen passen zur Aufgabe? (Klasse 5, nur natürliche Zahlen, im Kopf).
// Zu einer Summe oder Differenz stehen mehrere Rechnungen zur Wahl. Das Kind kreuzt an, welche denselben Wert haben
// wie die Aufgabe (eine oder mehrere), danach gibt es den Wert ein.
// Bewertet wird nur, was sich prüfen lässt: Hat die Rechnung denselben Wert oder nicht?
//   Richtige Rechnungen zeigen verschiedene Wege: Zerlegen, Einer zuerst, Zehnerteile und Einer einzeln,
//   über eine runde Zahl mit Ausgleich, beide Zahlen passend verschieben.
//   Falsche Rechnungen enthalten typische Fehler: Ausgleich in die falsche Richtung oder vergessen, Ziffer statt Stellenwert,
//   beide Zahlen gleich verschoben bei einer Summe (oder gegensinnig bei einer Differenz), Einer vergessen, Vorzeichen der Einer.
// Jeder Wert wird im Generator nachgerechnet: Richtige Rechnungen haben den Wert der Aufgabe, falsche nicht.
// Rechenzeichen wie im Buch: + −   (Minus als U+2212)

import type { BlockDef, Content, Level, Rng, WorkedLine } from "../types";
import type { Kind } from "./k2-kinds";
import {
  fmt, guardReveals, line, mentions, mistake, multiChoice, NAMES, num, pick, randInt, rowsIn, shuffle, step, text, withChoiceMistakes,
  type Draft, type OptionMistake,
} from "./util-k2a";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate: (level: Level, rng: Rng) => guardReveals(generate(level, rng), id) });

type Op = "+" | "−";

/** Eine Rechnung zur Auswahl: richtig (how erklärt den Weg) oder falsch (message, why, kind erklären den Fehler) */
interface Cand {
  expr: string;
  how?: string;
  message?: string;
  why?: string;
  kind?: Kind;
  /** typischer Fehler, der in jeder Aufgabe vorkommen soll (Ausgleichsrichtung, Stellenwert) */
  typical?: boolean;
}

/** Wert eines Ausdrucks ohne Klammern, von links nach rechts */
function ev(expr: string): number {
  const t = expr.split(" ");
  let v = Number(t[0]);
  for (let i = 1; i < t.length; i += 2) v = t[i] === "+" ? v + Number(t[i + 1]) : v - Number(t[i + 1]);
  return v;
}

/** Alle Zahlen im Ausdruck liegen im Bereich der natürlichen Zahlen unter 1000, auch die Zwischenwerte */
function inRange(expr: string): boolean {
  const t = expr.split(" ");
  let v = Number(t[0]);
  if (!Number.isInteger(v) || v < 0 || v > 999) return false;
  for (let i = 1; i < t.length; i += 2) {
    const n = Number(t[i + 1]);
    v = t[i] === "+" ? v + n : v - n;
    if (!Number.isInteger(n) || n < 0 || n > 999 || v < 0 || v > 999) return false;
  }
  return true;
}

/** Zahl, die für den Ausgleich aufgerundet wird: Einer 6 bis 9, der Ausgleich ist höchstens 4 */
const ausgleichbar = (n: number) => n % 10 >= 6;

function candidates(level: Level, op: Op, a: number, b: number): { right: Cand[]; wrong: Cand[] } {
  const oa = a % 10, ob = b % 10, ta = a - oa, tb = b - ob;
  const hb = Math.floor(b / 100), restB = b % 100;
  const dB = 10 - ob, dA = 10 - oa;
  const right: Cand[] = [];
  const wrong: Cand[] = [];
  const stell: Cand = level === 3
    ? {
      expr: `${a} ${op} ${hb} ${op} ${restB}`,
      message: "Die Ziffer steht für Hunderter.",
      why: `In ${b} steht die ${hb} für ${hb * 100} und nicht für ${hb}. Mit ${hb} fehlt ein großer Teil von ${b}.`,
      kind: "zerl.stellenwert", typical: true,
    }
    : {
      expr: `${a} ${op} ${tb / 10} ${op} ${ob}`,
      message: "Die Ziffer steht für Zehner.",
      why: `In ${b} steht die ${tb / 10} für ${tb} und nicht für ${tb / 10}. Mit ${tb / 10} fehlt ein großer Teil von ${b}.`,
      kind: "zerl.stellenwert", typical: true,
    };
  if (op === "+") {
    right.push(
      { expr: `${a} + ${tb} + ${ob}`, how: `${b} wird in ${tb} und ${ob} zerlegt. Beide Teile werden nacheinander dazugerechnet.` },
      { expr: `${a} + ${ob} + ${tb}`, how: `Zuerst kommen die ${ob} Einer von ${b} dazu, danach ${tb}.` },
      { expr: `${ta} + ${tb} + ${oa} + ${ob}`, how: `Von beiden Zahlen werden erst die Teile ${ta} und ${tb} gerechnet, danach die Einer ${oa} und ${ob}.` },
    );
    if (b - dA > 0) right.push({ expr: `${a + dA} + ${b - dA}`, how: `${a} wird um ${dA} größer und ${b} wird um ${dA} kleiner. Die Summe bleibt gleich.` });
    if (ausgleichbar(b)) right.push({ expr: `${a} + ${b + dB} − ${dB}`, how: `Mit ${b + dB} statt ${b} wird ${dB} zu viel dazugerechnet. Am Ende werden ${dB} wieder abgezogen.` });
    if (ausgleichbar(a)) right.push({ expr: `${a + dA} + ${b} − ${dA}`, how: `Mit ${a + dA} statt ${a} wird ${dA} zu viel dazugerechnet. Am Ende werden ${dA} wieder abgezogen.` });
    if (ausgleichbar(b)) {
      wrong.push(
        { expr: `${a} + ${b + dB} + ${dB}`, message: "Der Ausgleich geht in die andere Richtung.", why: `${b + dB} ist ${dB} größer als ${b}. Dieses Zuviel muss am Ende wieder abgezogen werden, nicht noch einmal dazugerechnet.`, kind: "hilf.ausgleich-richtung", typical: true },
        { expr: `${a} + ${b + dB}`, message: "Der Ausgleich fehlt.", why: `${b + dB} ist ${dB} größer als ${b}. Dieses Zuviel muss am Ende noch abgezogen werden.`, kind: "hilf.ausgleich-fehlt" },
      );
    } else if (ausgleichbar(a)) {
      wrong.push(
        { expr: `${a + dA} + ${b} + ${dA}`, message: "Der Ausgleich geht in die andere Richtung.", why: `${a + dA} ist ${dA} größer als ${a}. Dieses Zuviel muss am Ende wieder abgezogen werden, nicht noch einmal dazugerechnet.`, kind: "hilf.ausgleich-richtung", typical: true },
        { expr: `${a + dA} + ${b}`, message: "Der Ausgleich fehlt.", why: `${a + dA} ist ${dA} größer als ${a}. Dieses Zuviel muss am Ende noch abgezogen werden.`, kind: "hilf.ausgleich-fehlt" },
      );
    }
    wrong.push(
      stell,
      { expr: `${a + dA} + ${b + dA}`, message: "Beide Zahlen werden größer.", why: `${a} wird um ${dA} größer und ${b} wird auch um ${dA} größer. Dann ist die Summe um ${2 * dA} zu groß. Wird eine Zahl größer, muss die andere kleiner werden.`, kind: "kopf.gleich-veraendern" },
      { expr: `${a} + ${tb}`, message: "Die Einer fehlen.", why: `Zu ${b} gehören auch ${ob} Einer. Sie fehlen in dieser Rechnung.`, kind: "zerl.teil-fehlt" },
      { expr: `${a} + ${tb} − ${ob}`, message: "Die Einer werden abgezogen.", why: `Die ${ob} Einer von ${b} gehören zu dem, was dazukommt. Sie werden dazugerechnet und nicht abgezogen.`, kind: "op.plus-minus" },
    );
  } else {
    right.push(
      { expr: `${a} − ${tb} − ${ob}`, how: `${b} wird in ${tb} und ${ob} zerlegt. Beide Teile werden nacheinander abgezogen.` },
      { expr: `${a} − ${ob} − ${tb}`, how: `Zuerst werden die ${ob} Einer von ${b} abgezogen, danach ${tb}.` },
      { expr: `${a + dB} − ${b + dB}`, how: `Beide Zahlen werden um ${dB} größer. Der Unterschied zwischen ihnen bleibt gleich.` },
      { expr: `${a - ob} − ${tb}`, how: `Beide Zahlen werden um ${ob} kleiner. Der Unterschied zwischen ihnen bleibt gleich.` },
    );
    if (ausgleichbar(b)) {
      right.push({ expr: `${a} − ${b + dB} + ${dB}`, how: `Mit ${b + dB} statt ${b} wird ${dB} zu viel abgezogen. Am Ende kommen ${dB} wieder dazu.` });
      wrong.push(
        { expr: `${a} − ${b + dB} − ${dB}`, message: "Der Ausgleich geht in die andere Richtung.", why: `${b + dB} ist ${dB} größer als ${b}. Es wird zu viel abgezogen. Dieses Zuviel muss am Ende wieder dazukommen, nicht noch einmal abgezogen werden.`, kind: "hilf.ausgleich-richtung", typical: true },
        { expr: `${a} − ${b + dB}`, message: "Der Ausgleich fehlt.", why: `${b + dB} ist ${dB} größer als ${b}. Es wird zu viel abgezogen. Dieses Zuviel muss am Ende noch dazukommen.`, kind: "hilf.ausgleich-fehlt" },
      );
    }
    wrong.push(
      stell,
      { expr: `${a - dB} − ${b + dB}`, message: "Die Zahlen ändern sich verschieden.", why: `${a} wird um ${dB} kleiner und ${b} wird um ${dB} größer. Bei einer Differenz müssen beide Zahlen um gleich viel größer oder beide um gleich viel kleiner werden.`, kind: "kopf.gleich-veraendern" },
      { expr: `${a} − ${tb}`, message: "Die Einer fehlen.", why: `Zu ${b} gehören auch ${ob} Einer. Sie fehlen in dieser Rechnung.`, kind: "zerl.teil-fehlt" },
      { expr: `${a} − ${tb} + ${ob}`, message: "Die Einer werden dazugezählt.", why: `Die ${ob} Einer von ${b} gehören zu dem, was abgezogen wird. Sie werden abgezogen und nicht dazugezählt.`, kind: "op.plus-minus" },
    );
  }
  return { right, wrong };
}

function pair(rng: Rng, level: Level, op: Op): { a: number; b: number } {
  for (let i = 0; i < 500; i++) {
    if (op === "+") {
      const [lo, hi] = level === 3 ? [101, 899] : [12, 89];
      const a = randInt(rng, lo, hi), b = randInt(rng, lo, hi);
      if (a % 10 === 0 || b % 10 === 0 || a === b) continue;
      if (level === 3 && a + b > 990) continue;
      return { a, b };
    }
    const a = level === 3 ? randInt(rng, 301, 999) : randInt(rng, 31, 99);
    const b = level === 3 ? randInt(rng, 111, a - 100) : randInt(rng, 12, a - 12);
    if (b % 10 === 0 || a % 10 === 0 || a === b) continue;
    return { a, b };
  }
  return op === "+" ? { a: 78, b: 32 } : { a: 83, b: 47 };
}

const list = (items: string[]) => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(", ")} und ${items[items.length - 1]}`);

function build(rng: Rng, level: Level): Draft | null {
  const op: Op = level === 1 ? "+" : pick(rng, ["+", "−"] as const);
  const { a, b } = pair(rng, level, op);
  const v = op === "+" ? a + b : a - b;
  const task = `${fmt(a)} ${op} ${fmt(b)}`;
  const total = level === 1 ? 4 : 5;
  const nRight = level === 1 ? randInt(rng, 1, 2) : randInt(rng, 1, 3);

  const pool = candidates(level, op, a, b);
  const sane = (c: Cand) => inRange(c.expr) && !mentions(c.expr, v) && c.expr !== `${a} ${op} ${b}`;
  const right = shuffle(rng, pool.right.filter(sane));
  for (const r of right) if (ev(r.expr) !== v) throw new Error(`geschickt-weg: Rechnung „${r.expr}“ hat nicht den Wert von ${task}`);
  const wrongAll = pool.wrong.filter((c) => sane(c) && ev(c.expr) !== v);
  const typical = shuffle(rng, wrongAll.filter((c) => c.typical));
  const rest = shuffle(rng, wrongAll.filter((c) => !c.typical));
  const wrongOrdered = [...typical.slice(0, 1), ...shuffle(rng, [...typical.slice(1), ...rest])];
  if (right.length < nRight || wrongOrdered.length < total - nRight) return null;
  const pickedRight = right.slice(0, nRight);
  const pickedWrong = wrongOrdered.slice(0, total - nRight);
  const exprs = [...pickedRight, ...pickedWrong].map((c) => c.expr);
  if (new Set(exprs).size !== exprs.length) return null;

  const node = multiChoice(rng, pickedRight.map((c) => c.expr), pickedWrong.map((c) => c.expr));
  if (node.t !== "choice") return null;
  const byExpr = new Map([...pickedRight, ...pickedWrong].map((c) => [c.expr, c]));
  const ordered = node.options.map((o) => byExpr.get(o) as Cand);
  const optionMistakes: OptionMistake[] = ordered.map((c): OptionMistake => c.how
    ? [c.expr, "Diese Rechnung stimmt.", c.how, "kopf.weg-fehler"]
    : [c.expr, c.message as string, c.why as string, c.kind]);
  const withMistakes = withChoiceMistakes(node, optionMistakes);
  // jede Rückmeldung zeigt auf die Zeile ihrer Rechnung im Lösungsweg (Zeile 0 ist die Prüfregel)
  const choiceNode: Content = withMistakes.t === "choice" && withMistakes.mistakes
    ? { ...withMistakes, mistakes: withMistakes.mistakes.map((m) => ({ ...m, row: m.option + 1 })) }
    : withMistakes;

  const worked1: WorkedLine[] = [
    line("Prüfe jede Rechnung einzeln. Sie passt zur Aufgabe, wenn die Zahlen so verändert werden, dass der Wert gleich bleibt."),
    ...ordered.map((c) => line(c.how ? `Die Rechnung ${c.expr} stimmt. ${c.how}` : `Die Rechnung ${c.expr} stimmt nicht. ${c.why}`)),
  ];
  const step1 = step(
    `Welche Rechnungen haben denselben Wert wie ${task}? Es können eine oder mehrere sein.`,
    [choiceNode],
    `Was fällt dir an den Zahlen ${fmt(a)} und ${fmt(b)} auf? Wie kann man sie verändern, ohne dass sich der Wert ändert?`,
    pickedRight.length === 1
      ? `Nur ${pickedRight[0].expr} hat denselben Wert wie ${task}.`
      : `${list(pickedRight.map((c) => c.expr))} haben denselben Wert wie ${task}.`,
    worked1,
  );
  step1.hintRetry = `Nimm dir die Rechnung ${ordered[0].expr} vor. Was ist an ${fmt(a)} und ${fmt(b)} verändert worden, und wird das ausgeglichen?`;

  // Beispiel für den Lösungsweg: möglichst eine Rechnung mit mehreren Schritten (eine mit nur zwei Zahlen wäre schon das Ergebnis)
  const first = [...pickedRight].sort((p, q) => q.expr.split(" ").length - p.expr.split(" ").length)[0];
  const valueMistakes = pickedWrong.map((c) => mistake(ev(c.expr), `Das ist der Wert von ${c.expr}.`, `Die Rechnung ${c.expr} passt nicht zur Aufgabe. ${c.why}`, c.kind));
  const worked2: WorkedLine[] = [
    line(`Wähle eine richtige Rechnung, zum Beispiel ${first.expr}. Rechne sie von links nach rechts.`),
    line(`Das Ergebnis ist **${fmt(v)}**. Jede richtige Rechnung hat denselben Wert.`),
  ];
  const step2 = step(
    `Alle richtigen Rechnungen haben denselben Wert. Berechne ${task}.`,
    rowsIn([text(`${task} = `, num(v, valueMistakes))], worked2.length - 1),
    "Nimm eine der richtigen Rechnungen. Welche Teilrechnungen darin sind leicht?",
    `${task} = ${fmt(v)}`,
    worked2,
  );
  const [x1, x2, x3] = first.expr.split(" ");
  step2.hintRetry = first.expr.split(" ").length > 3
    ? `Rechne zuerst ${x1} ${x2} ${x3}, so wie es in einer richtigen Rechnung steht.`
    : "Die Zahlen in einer richtigen Rechnung sind leichter als die Zahlen der Aufgabe. Rechne sie im Kopf.";

  const name = pick(rng, NAMES);
  return {
    intro: [
      text("Aufgabe ", { bold: task }),
      text(`${name} hat sich Rechnungen ausgedacht. Manche haben denselben Wert wie die Aufgabe, manche nicht.`),
    ],
    steps: [step1, step2],
  };
}

/** Erzeugt, bis das Sicherheitsnetz (guardReveals) keinen Fehlerhinweis entfernt */
function weg(level: Level, rng: Rng): Draft {
  const count = (d: Draft) => JSON.stringify(d).split('"why"').length;
  for (let i = 0; i < 200; i++) {
    const d = build(rng, level);
    if (!d) continue;
    if (count(guardReveals(structuredClone(d))) === count(d)) return d;
  }
  throw new Error("geschickt-weg: keine passende Aufgabe gefunden");
}

export const geschicktWegBlocks: BlockDef[] = [
  block("kopf-weg-waehlen", [1, 2, 3], weg),
];
