// Kapitel 2.1–2.5: Kopfrechnen, Rechenausdrücke, Rechengesetze, Distributivgesetz.
// Siehe docs/AUFGABEN-LEITFADEN.md. Referenz für das Format: k1-runden.ts
// Rechenzeichen wie im Buch: + − · :  – alle Zahlen kopfrechenfreundlich, nur natürliche Zahlen.

import type { BlockDef, Content, EqChain, Inline, Level, Mistake, NumberGap, Rng, Step, WorkedLine } from "../types";
import {
  clean, degenerate, equalSubtraction, friendly, interleave, needsParens, OPS, parseTokens, prec, ruleSteps, wrongChain, withBracket,
  chance, choice, E, euro, evaluate, evalLeftToRight, evalNoBrackets, fmt, LETTERS, matchNode, mistake, multiChoice, NAMES, nodesOf, num,
  P, pick, Q, randInt, randNot, sample, selText, show, shuffle, step, text, tokens, treeFigure, calcSteps, chain,
  exprMistakes, exprWorked, fullTree, hopLine, line, numMin, withChoiceMistakes, withMatchMistakes, type OptionMistake,
  guardReveals, followOn, calcSlips, zeroWhy, apply, replaceNode, lt, gen, FEMALE, rowsIn, stepEnd,
  type Draft, type Expr, type Op, type CalcStep,
} from "./util-k2a";
import type { Kind } from "./k2-kinds";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { heightProfile } from "@schule/luecken/src/content/sketchkit";
import { plainToTex } from "@schule/luecken/src/content/math";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate: (level: Level, rng: Rng) => guardReveals(generate(level, rng), id) });

const tens = (n: number) => Math.floor(n / 10) * 10;
const ones = (n: number) => n % 10;
const RIGHT_WRONG = ["richtig", "falsch"];
/** Typische Rechenfehler eines Schritts a op b als Fehlerhinweise (Stelle für Stelle, siehe calcSlips) */
const slips = (a: number, op: Op, b: number, at = "Bei", named = true): Mistake[] => calcSlips(a, op, b, at, named).map((s) => mistake(s.value, s.message, s.why, s.kind));
const taskMistake = (value: number, message: string, why: string, detail: Pick<Mistake, "tag" | "rule" | "next" | "row" | "short">): Mistake => ({
  ...mistake(value, message, why), ...detail,
});

// ===========================================================================
// 2.1 Addieren und Subtrahieren

// kopf-add-zerlegen und kopf-sub-zerlegen ------------------------------------------
// Freie Eingabe: Das Kind schreibt seinen Rechenweg selbst auf, Zeile für Zeile (Termwert-Kette, evalchain.ts, ohne
// Variable). Jede Zeile muss denselben Wert haben wie die Aufgabe, ein vorgegebener Weg und Lücken gibt es nicht.
// Zwischenzeilen sind freiwillig (eval.minLines 0): Wer das Ergebnis schon weiß, darf es gleich hinschreiben.
// Zahlenwahl: Der bequeme Weg passt zu den Zahlen (er steht in Musterlösung und Lösungsweg, andere Wege gelten auch).
//   Stufe 1: Zehner und Einer nacheinander, ohne Zehnerübergang.
//   Stufe 2: je nach Zahlen. Plus: Einer ergänzen sich zu 10 (zum vollen Zehner auffüllen), eine Zahl fast rund
//   (über die runde Zahl mit Ausgleich) oder Zehner, dann Einer mit Übergang. Minus: eine Zahl fast rund oder Zehner,
//   dann Einer mit Übergang; der Abstand ist mindestens 21 (bei kleinem Abstand ist Ergänzen besser).
//   Stufe 3: dreistellig, eine Zahl nahe einer runden Hunderterzahl, Hilfsaufgabe mit Ausgleich.

/** Zeile des Lösungswegs: Erklärsatz, die Rechnung steht in der eigenen Spalte (nach einem Doppelpunkt steht nie eine Rechnung) */
const wl = (text: string, calc: string[], ...show: Content[]): WorkedLine => ({ text, calc, ...(show.length ? { show } : {}) });
const WAY_OK = "Auch andere Wege sind richtig, wenn jede Zeile denselben Wert hat wie die Aufgabe.";

interface FreePlan {
  a: number;
  op: "+" | "−";
  b: number;
  /** Musterlösung ohne die Aufgabe: der bequeme Weg, die letzte Zeile ist das Ergebnis */
  lines: string[];
  /** Tipp: fragt, was an den Zahlen auffällt */
  hint: string;
  /** Tipp nach einem Fehlversuch: ein möglicher erster Schritt mit Zahlen, nie das Ergebnis */
  retry: string;
  /** Lösungsweg ohne den Schlusssatz */
  worked: WorkedLine[];
}

interface FreeWay {
  /** Musterlösung ohne die Aufgabe: der bequeme Weg, die letzte Zeile ist das Ergebnis */
  lines: string[];
  hint: string;
  retry: string;
  worked: WorkedLine[];
}

const freeInstruction = (task: string, minLines: number) => {
  const tex = `$${plainToTex(task)}$`;
  return minLines
    ? `Rechne ${tex} im Kopf in kleinen Schritten. Zwischenschritte schreibst du jeweils in eine neue Zeile.`
    : `Rechne ${tex} im Kopf geschickt. Schreibe die Schritte, die du brauchst, jeweils in eine neue Zeile.`;
};

/** Schritt mit freier Kette für eine beliebige Aufgabe (instruction null = Standardtext), minLines Zwischenzeilen vor dem Ergebnis */
function freeTask(task: string, result: number, minLines: number, instruction: string | null, p: FreeWay, shown = String(result)): Step {
  const node: EqChain = { t: "eqchain", start: task, input: "line", eval: { vars: {}, solution: [task, ...p.lines], minLines } };
  const done = line(`Das Ergebnis ist **${shown}**. ${WAY_OK}`);
  return { ...step(instruction ?? freeInstruction(task, minLines), [node], p.hint, `${[task, ...p.lines].join(" = ")}`, [...p.worked, done]), hintRetry: p.retry };
}

/** Schritt mit freier Kette: „Rechne a ± b im Kopf …“, Stufe 1 und 2 mit mindestens einer Zwischenzeile */
function freeStep(_level: Level, p: FreePlan): Step {
  return freeTask(`${p.a} ${p.op} ${p.b}`, p.op === "+" ? p.a + p.b : p.a - p.b, 0, null, p);
}

function addZerlegen(level: Level, rng: Rng): Draft {
  if (level === 1) return addStufe1(rng);
  if (level === 2) {
    const way = pick(rng, ["auffuellen", "rund", "zehner"] as const);
    return way === "auffuellen" ? addAuffuellen(rng) : way === "rund" ? addRund(rng) : addZehnerEiner(rng);
  }
  return addStufe3(rng);
}

/** Stufe 1: Zehner dazu, dann Einer, ohne Zehnerübergang */
function addStufe1(rng: Rng): Draft {
  let a = 0, b = 0;
  do {
    a = randNot(rng, 12, 78, 10);
    b = randNot(rng, 12, 68, 10);
  } while (ones(a) + ones(b) >= 10 || a + b >= 100);
  const bt = tens(b), bo = ones(b);
  return {
    steps: [freeStep(1, {
      a, op: "+", b,
      lines: [`${a} + ${bt} + ${bo}`, `${a + bt} + ${bo}`, `${a + b}`],
      hint: `Was fällt dir an der ${b} auf? Aus welchen Teilen besteht sie?`,
      retry: `Du kannst zuerst die Zehner dazuzählen. Das ist die Rechnung ${a} + ${bt}.`,
      worked: [
        wl(`Zerlege ${b} in Zehner und Einer.`, [`${b} = ${bt} + ${bo}`]),
        wl("Zähle erst die Zehner dazu.", [`${a} + ${bt} = ${a + bt}`]),
        wl("Zähle dann die Einer dazu.", [`${a + bt} + ${bo} = ${a + b}`], hopLine(a, [bt, bo])),
      ],
    })],
  };
}

/** Stufe 2, Einer ergänzen sich zu genau 10 (78 + 32): erst zum vollen Zehner auffüllen */
function addAuffuellen(rng: Rng): Draft {
  let a = 0, b = 0;
  do {
    a = randNot(rng, 14, 89, 10);
    b = randInt(rng, 1, 7) * 10 + (10 - ones(a));
  } while (ones(a) === 1 || a + b >= 150);
  const bt = tens(b), bo = ones(b);
  return {
    steps: [freeStep(2, {
      a, op: "+", b,
      lines: [`${a} + ${bo} + ${bt}`, `${a + bo} + ${bt}`, `${a + b}`],
      hint: `Was fällt dir an den Einern von ${a} und ${b} auf?`,
      retry: `Du kannst zuerst bis zur nächsten vollen Zehnerzahl auffüllen. Das ist die Rechnung ${a} + ${bo}.`,
      worked: [
        wl(`Die Einer von ${a} und ${b} ergeben zusammen 10. Zerlege ${b} so, dass der erste Teil auffüllt.`, [`${b} = ${bo} + ${bt}`]),
        wl("Fülle zuerst bis zur vollen Zehnerzahl auf.", [`${a} + ${bo} = ${a + bo}`]),
        wl("Zähle den Rest dazu. Bei einer vollen Zehnerzahl ändern sich nur die Zehner.", [`${a + bo} + ${bt} = ${a + b}`], hopLine(a, [bo, bt])),
      ],
    })],
  };
}

/** Stufe 2, eine Zahl ist fast rund (19 + 34, 34 + 39): über die runde Zahl mit Ausgleich */
function addRund(rng: Rng): Draft {
  let x = 0, y = 0;
  do {
    x = randInt(rng, 1, 8) * 10 + pick(rng, [8, 9]);
    y = randNot(rng, 13, 78, 10);
  } while (ones(y) < 2 || ones(y) > 7 || ones(x) + ones(y) === 10 || x + y >= 150);
  const xFirst = chance(rng, 0.5);
  const r = tens(x) + 10, d = r - x;
  const helper = xFirst ? `${r} + ${y}` : `${y} + ${r}`;
  return {
    steps: [freeStep(2, {
      a: xFirst ? x : y, op: "+", b: xFirst ? y : x,
      lines: [`${helper} − ${d}`, `${r + y} − ${d}`, `${x + y}`],
      hint: `Was fällt dir an der ${x} auf? Welche volle Zehnerzahl liegt ganz in der Nähe?`,
      retry: `Du kannst zuerst mit der vollen Zehnerzahl rechnen. Das ist die Rechnung ${helper}.`,
      worked: [
        wl(`${x} liegt kurz unter ${r}. Rechne zuerst mit der vollen Zehnerzahl.`, [`${helper} = ${r + y}`]),
        wl("Dabei hast du zu viel dazugezählt. Nimm den Unterschied wieder weg.", [`${r + y} − ${d} = ${x + y}`], hopLine(y, [r, -d])),
      ],
    })],
  };
}

/** Stufe 2, sonst: erst die Zehner, dann die Einer mit Übergang über die volle Zehnerzahl */
function addZehnerEiner(rng: Rng): Draft {
  let a = 0, b = 0;
  do {
    a = randNot(rng, 14, 89, 10);
    b = randNot(rng, 13, 79, 10);
  } while (ones(a) < 4 || ones(a) > 7 || ones(b) < 4 || ones(b) > 7 || ones(a) + ones(b) < 11 || a + b >= 150);
  const bt = tens(b), bo = ones(b);
  const mid = a + bt, toTen = 10 - ones(mid), rest = bo - toTen;
  return {
    steps: [freeStep(2, {
      a, op: "+", b,
      lines: [`${a} + ${bt} + ${bo}`, `${mid} + ${bo}`, `${a + b}`],
      hint: `Was fällt dir an den Einern von ${a} und ${b} auf? Reichen sie bis zur nächsten vollen Zehnerzahl?`,
      retry: `Du kannst zuerst die Zehner dazuzählen. Das ist die Rechnung ${a} + ${bt}.`,
      worked: [
        wl(`Zerlege ${b} in Zehner und Einer. Zähle erst die Zehner dazu.`, [`${b} = ${bt} + ${bo}`, `${a} + ${bt} = ${mid}`]),
        wl(`Zerlege die ${bo} so, dass du zuerst eine volle Zehnerzahl erreichst.`, [`${bo} = ${toTen} + ${rest}`]),
        wl("Rechne in zwei Sprüngen.", [`${mid} + ${toTen} = ${mid + toTen}`, `${mid + toTen} + ${rest} = ${a + b}`], hopLine(a, [bt, toTen, rest])),
      ],
    })],
  };
}

/** Stufe 3: dreistellig, eine Zahl liegt nahe bei einer runden Hunderterzahl */
function addStufe3(rng: Rng): Draft {
  const h = randInt(rng, 2, 6) * 100;
  const d = randInt(rng, 1, 3);
  const near = chance(rng, 0.7) ? h - d : h + d;
  let other = 0;
  do other = randNot(rng, 123, 899 - h, 10); while (other % 100 < 10 || other % 100 > 90);
  const sum = other + near;
  const otherFirst = chance(rng, 0.75);
  const plus = near < h;
  const sign = plus ? "−" : "+";
  const helper = otherFirst ? `${other} + ${h}` : `${h} + ${other}`;
  return {
    steps: [freeStep(3, {
      a: otherFirst ? other : near, op: "+", b: otherFirst ? near : other,
      lines: [`${helper} ${sign} ${d}`, `${other + h} ${sign} ${d}`, `${sum}`],
      hint: `Was fällt dir an der ${near} auf? Welche volle Hunderterzahl liegt ganz in der Nähe?`,
      retry: `Du kannst zuerst mit der vollen Hunderterzahl rechnen. Das ist die Rechnung ${helper}.`,
      worked: [
        line(`${near} liegt ganz nah bei ${h}. Der Abstand ist ${d}.`),
        wl("Rechne zuerst die leichte Aufgabe mit der vollen Hunderterzahl.", [`${helper} = ${other + h}`]),
        wl(plus ? "Dabei hast du zu viel dazugezählt. Das muss wieder weg." : "Dabei hast du zu wenig dazugezählt. Der kleine Rest kommt noch dazu.", [`${other + h} ${sign} ${d} = ${sum}`], hopLine(other, [h, plus ? -d : d])),
      ],
    })],
  };
}

// kopf-sub-zerlegen ------------------------------------------------------------

function subZerlegen(level: Level, rng: Rng): Draft {
  if (level === 1) return subStufe1(rng);
  if (level === 2) return chance(rng, 0.45) ? subRund(rng) : subZehnerEiner(rng);
  return subStufe3(rng);
}

/** Stufe 1: Zehner abziehen, dann Einer, ohne Zehnerübergang */
function subStufe1(rng: Rng): Draft {
  let a = 0, b = 0;
  do {
    a = randNot(rng, 34, 99, 10);
    b = randNot(rng, 12, 88, 10);
  } while (ones(a) < ones(b) || tens(a) <= tens(b));
  const bt = tens(b), bo = ones(b), mid = a - bt;
  return {
    steps: [freeStep(1, {
      a, op: "−", b,
      lines: [`${a} − ${bt} − ${bo}`, `${mid} − ${bo}`, `${a - b}`],
      hint: `Was fällt dir an der ${b} auf? Aus welchen Teilen besteht sie?`,
      retry: `Du kannst zuerst die Zehner abziehen. Das ist die Rechnung ${a} − ${bt}.`,
      worked: [
        wl(`Zerlege ${b} in Zehner und Einer.`, [`${b} = ${bt} + ${bo}`]),
        wl("Ziehe erst die Zehner ab.", [`${a} − ${bt} = ${mid}`]),
        wl("Ziehe dann die Einer ab.", [`${mid} − ${bo} = ${a - b}`], hopLine(a, [-bt, -bo])),
      ],
    })],
  };
}

/** Stufe 2, zweite Zahl fast rund (83 − 38): erst die runde Zahl abziehen, dann ausgleichen */
function subRund(rng: Rng): Draft {
  let a = 0, b = 0;
  do {
    b = randInt(rng, 1, 7) * 10 + pick(rng, [8, 9]);
    a = randNot(rng, 41, 99, 10);
  } while (a - b < 21);
  const r = tens(b) + 10, d = r - b;
  return {
    steps: [freeStep(2, {
      a, op: "−", b,
      lines: [`${a} − ${r} + ${d}`, `${a - r} + ${d}`, `${a - b}`],
      hint: `Was fällt dir an der ${b} auf? Welche volle Zehnerzahl liegt ganz in der Nähe?`,
      retry: `Du kannst zuerst die volle Zehnerzahl abziehen. Das ist die Rechnung ${a} − ${r}.`,
      worked: [
        wl(`${b} liegt kurz unter ${r}. Ziehe zuerst die volle Zehnerzahl ab.`, [`${a} − ${r} = ${a - r}`]),
        wl("Dabei hast du zu viel abgezogen. Das kommt wieder dazu.", [`${a - r} + ${d} = ${a - b}`], hopLine(a, [-r, d])),
      ],
    })],
  };
}

/** Stufe 2, sonst: erst die Zehner, dann die Einer mit Übergang über die volle Zehnerzahl */
function subZehnerEiner(rng: Rng): Draft {
  let a = 0, b = 0;
  do {
    a = randNot(rng, 31, 99, 10);
    b = randNot(rng, 13, 79, 10);
  } while (ones(b) < 4 || ones(b) > 7 || ones(a) >= ones(b) || a - b < 21);
  const bt = tens(b), bo = ones(b), mid = a - bt, down = ones(mid);
  return {
    steps: [freeStep(2, {
      a, op: "−", b,
      lines: [`${a} − ${bt} − ${bo}`, `${mid} − ${bo}`, `${a - b}`],
      hint: `Was fällt dir an den Einern von ${a} und ${b} auf? Reichen die Einer von ${a} zum Abziehen?`,
      retry: `Du kannst zuerst die Zehner abziehen. Das ist die Rechnung ${a} − ${bt}.`,
      worked: [
        wl(`Zerlege ${b} in Zehner und Einer. Ziehe erst die Zehner ab.`, [`${b} = ${bt} + ${bo}`, `${a} − ${bt} = ${mid}`]),
        wl(`Die Einer von ${mid} reichen nicht. Zerlege die ${bo} so, dass du zuerst bis zur vollen Zehnerzahl abziehst.`, [`${bo} = ${down} + ${bo - down}`]),
        wl("Rechne in zwei Sprüngen.", [`${mid} − ${down} = ${mid - down}`, `${mid - down} − ${bo - down} = ${a - b}`], hopLine(a, [-bt, -down, -(bo - down)])),
      ],
    })],
  };
}

/** Stufe 3: dreistellig, die zweite Zahl liegt nahe bei einer runden Hunderterzahl */
function subStufe3(rng: Rng): Draft {
  const h = randInt(rng, 2, 6) * 100;
  const d = randInt(rng, 1, 3);
  const b = chance(rng, 0.7) ? h - d : h + d;
  let a = 0;
  do a = randNot(rng, h + 30, 989, 10); while (a % 100 < 10 || a % 100 > 90 || a - b < 20);
  const minus = b > h;
  const sign = minus ? "−" : "+";
  return {
    steps: [freeStep(3, {
      a, op: "−", b,
      lines: [`${a} − ${h} ${sign} ${d}`, `${a - h} ${sign} ${d}`, `${a - b}`],
      hint: `Was fällt dir an der ${b} auf? Welche volle Hunderterzahl liegt ganz in der Nähe?`,
      retry: `Du kannst zuerst die volle Hunderterzahl abziehen. Das ist die Rechnung ${a} − ${h}.`,
      worked: [
        line(`${b} liegt ganz nah bei ${h}. Der Abstand ist ${d}.`),
        wl("Rechne zuerst die leichte Aufgabe mit der vollen Hunderterzahl.", [`${a} − ${h} = ${a - h}`]),
        wl(minus ? "Dabei hast du zu wenig abgezogen. Der kleine Rest muss noch weg." : "Dabei hast du zu viel abgezogen. Das kommt wieder dazu.", [`${a - h} ${sign} ${d} = ${a - b}`], hopLine(a, [-h, minus ? -d : d])),
      ],
    })],
  };
}

// kopf-add-sub-kette ------------------------------------------------------------

/** Rechenweg für x + y bzw. x − y im Kopf in Etappen: erst Hunderter, dann Zehner, dann Einer. */
function stagedWay(x: number, op: "+" | "−", y: number): string {
  const parts = [Math.floor(y / 100) * 100, Math.floor((y % 100) / 10) * 10, y % 10].filter((p) => p > 0);
  if (parts.length <= 1) return `${fmt(x)} ${op} ${fmt(y)} = ${fmt(op === "+" ? x + y : x - y)}`;
  let cur = x;
  return parts.map((p, k) => {
    const next = op === "+" ? cur + p : cur - p;
    const out = k === 0 ? `${fmt(cur)} ${op} ${fmt(p)} = ${fmt(next)}` : `${op} ${fmt(p)} = ${fmt(next)}`;
    cur = next;
    return out;
  }).join(", dann ");
}
const addWay = (x: number, y: number) => stagedWay(x, "+", y);
const subWay = (x: number, y: number) => stagedWay(x, "−", y);
const opWay = (x: number, op: Op, y: number) => (op === "+" ? addWay(x, y) : subWay(x, y));

function addSubKette(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // Drei Summanden. Bei der Hälfte der Aufgaben ergeben zwei davon zusammen 100: Die Reihenfolge darf geschickt gewählt werden.
    const pair = chance(rng, 0.5);
    let nums: number[] = [];
    let pi = 0, pj = 1;
    if (pair) {
      const p = randNot(rng, 12, 88, 10), r = randNot(rng, 12, 89, 10);
      nums = shuffle(rng, [p, 100 - p]);
      const at = randInt(rng, 0, 2);
      nums.splice(at, 0, r);
      [pi, pj] = at === 0 ? [1, 2] : at === 1 ? [0, 2] : [0, 1];
    } else {
      do nums = [randNot(rng, 12, 88, 10), randNot(rng, 12, 79, 10), randNot(rng, 12, 89, 10)];
      while ([[0, 1], [0, 2], [1, 2]].some(([i, j]) => (ones(nums[i]) + ones(nums[j])) % 10 === 0));
    }
    const [a, b, c] = nums;
    const v = a + b + c;
    const task = `${a} + ${b} + ${c}`;
    if (!pair) {
      return {
        steps: [freeTask(task, v, 0, null, {
          lines: [`${a + b} + ${c}`, `${v}`],
          hint: `Was fällt dir an den Zahlen ${a}, ${b} und ${c} auf? Passen zwei von ihnen besonders gut zusammen?`,
          retry: `Du kannst mit den ersten beiden Zahlen beginnen. Das ist die Rechnung ${a} + ${b}.`,
          worked: [
            wl("Hier passt keine Reihenfolge besonders gut. Zähle die ersten beiden Zahlen zusammen.", [`${a} + ${b} = ${a + b}`]),
            wl("Zähle die dritte Zahl dazu.", [`${a + b} + ${c} = ${v}`], hopLine(a, [b, c])),
          ],
        })],
      };
    }
    const [x, y] = [nums[pi], nums[pj]], z = nums[3 - pi - pj];
    return {
      steps: [freeTask(task, v, 0, null, {
        lines: [...(pi === 0 && pj === 1 ? [] : [`${x} + ${y} + ${z}`]), `100 + ${z}`, `${v}`],
        hint: `Was fällt dir an den Zahlen ${a}, ${b} und ${c} auf? Passen zwei von ihnen besonders gut zusammen?`,
        retry: `Du kannst zuerst ${x} und ${y} zusammenzählen. Das ist die Rechnung ${x} + ${y}.`,
        worked: [
          wl(`${x} und ${y} ergeben zusammen 100. Bei einer Plusaufgabe darfst du die Reihenfolge ändern. Zähle diese beiden Zahlen zuerst zusammen.`, [`${x} + ${y} = 100`]),
          wl("Zähle die übrige Zahl dazu.", [`100 + ${z} = ${v}`], hopLine(x, [y, z])),
        ],
      })],
    };
  }
  if (level === 2) {
    for (let i = 0; i < 100; i++) {
      const pattern = pick(rng, ["+-", "--", "-+"] as const);
      const a = randInt(rng, 45, 190);
      const b = randNot(rng, 12, 98, 10);
      const c = randNot(rng, 11, 79, 10);
      if (b === c) continue;
      const op1: Op = pattern[0] === "+" ? "+" : "−", op2: Op = pattern[1] === "+" ? "+" : "−";
      const e: Expr = E(E(a, op1, b), op2, c);
      const v = evaluate(e);
      if (!Number.isFinite(v) || v < 5 || v > 250) continue;
      const first = evaluate((e as { a: Expr }).a);
      const sign = (n: number, op: Op) => (op === "+" ? n : -n);
      return {
        steps: [freeTask(`${a} ${op1} ${b} ${op2} ${c}`, v, 0, null, {
          lines: [`${first} ${op2} ${c}`, `${v}`],
          hint: "Was fällt dir an den Rechenzeichen und an den Zahlen auf? Mit welcher Rechnung kannst du beginnen?",
          retry: `Du kannst mit den ersten beiden Zahlen beginnen. Das ist die Rechnung ${a} ${op1} ${b}.`,
          worked: [
            wl("Rechne Schritt für Schritt. Beginne mit den ersten beiden Zahlen.", [`${a} ${op1} ${b} = ${first}`]),
            wl("Rechne mit dem Zwischenergebnis weiter.", [`${first} ${op2} ${c} = ${v}`], hopLine(a, [sign(b, op1), sign(c, op2)])),
            ...(pattern === "-+" ? [wl("Du kannst auch zuerst das Plus rechnen. Das Rechenzeichen bleibt bei seiner Zahl.", [`${a} + ${c} − ${b} = ${v}`])] : []),
          ],
        })],
      };
    }
  }
  // Stufe 3: dreistellige Zahlen, Null und sich aufhebende Zahlen
  const kind = pick(rng, ["cancel", "cancel", "zero", "long"] as const);
  if (kind === "cancel") {
    const a = randNot(rng, 123, 899, 10);
    const b = randNot(rng, 27, 399, 10);
    const c = randNot(rng, 11, 99, 10);
    const variants: { e: string; v: number; why: string; x: Expr; rest: string }[] = [
      { e: `${fmt(a)} + ${b} − ${b}`, v: a, why: `+ ${b} und − ${b} heben sich auf.`, x: E(E(a, "+", b), "−", b), rest: `Es bleibt nur ${fmt(a)}` },
      { e: `${fmt(a)} + ${b} − ${b} + ${c}`, v: a + c, why: `+ ${b} und − ${b} heben sich auf. Bleibt ${a} + ${c}.`, x: E(E(E(a, "+", b), "−", b), "+", c), rest: `Es bleibt ${fmt(a)} + ${c} = ${fmt(a + c)}` },
      { e: `${fmt(a)} − ${c} + ${b} − ${b}`, v: a - c, why: `+ ${b} und − ${b} heben sich auf. Bleibt ${a} − ${c}.`, x: E(E(E(a, "−", c), "+", b), "−", b), rest: `Es bleibt ${fmt(a)} − ${c} = ${fmt(a - c)}` },
      { e: `${fmt(a)} − ${b} + ${b}`, v: a, why: `− ${b} und + ${b} heben sich auf.`, x: E(E(a, "−", b), "+", b), rest: `Es bleibt nur ${fmt(a)}` },
      { e: `${b} + ${fmt(a)} − ${b}`, v: a, why: `+ ${b} und − ${b} heben sich auf.`, x: E(E(b, "+", a), "−", b), rest: `Es bleibt nur ${fmt(a)}` },
    ].filter((item) => item.v > 0 && !(item.e === `${fmt(a)} − ${b} + ${b}` && b > a)); // von links nach rechts nicht rechenbar, wenn b > a
    const item = pick(rng, variants);
    const startsWithRepeated = item.e.startsWith(`${b} + `) && item.e.endsWith(`− ${b}`);
    const plusFirst = item.e.indexOf(`+ ${b}`) >= 0 && item.e.indexOf(`+ ${b}`) < item.e.indexOf(`− ${b}`);
    return {
      steps: [step(
        "Berechne.",
        [text(`${item.e} = `, rowsIn(numMin(item.v, [
          mistake(item.v + 2 * b, `Achte auf das Minus vor der ${b}.`, `Die ${b} kommt einmal mit plus und einmal mit minus vor. Du hast sie beide Male addiert. Plus ${b} und minus ${b} heben sich aber auf.`, "term.zeichen"),
          mistake(item.v - 2 * b, `Achte auf das Plus vor der ${b}.`, `Die ${b} kommt einmal mit minus und einmal mit plus vor. Du hast sie beide Male abgezogen. Minus ${b} und plus ${b} heben sich aber auf.`, "term.zeichen"),
          mistake(0, "Nicht alles hebt sich auf.", `Nur die beiden ${b} heben sich gegenseitig auf. Die übrigen Zahlen bleiben stehen.`, "null.plus-minus"),
          ...exprMistakes(item.x),
        ]), 2, { "term.zeichen": 1, "null.plus-minus": 1 }))],
        `Welche Zahl steht zweimal in ${item.e}? Schau auf die Rechenzeichen vor den beiden Zahlen.`,
        item.why + ` Ergebnis: ${item.v}`,
        [
          line(`Schau genau hin, bevor du rechnest: In **${item.e}** kommt die ${b} zweimal vor – einmal als positive Zahl und einmal als abzuziehende Zahl.`),
          line(startsWithRepeated
            ? `Die Startzahl ist ${b}. Später ziehst du dieselbe Zahl wieder ab; dazwischen kommt ${a} dazu. So bleibt ${a} übrig.`
            : plusFirst ? `Erst kommen ${b} dazu, dann werden ${b} wieder weggenommen. Zusammen ändert das nichts: + ${b} und − ${b} heben sich auf.` : `Erst werden ${b} weggenommen, dann kommen ${b} wieder dazu. Zusammen ändert das nichts: − ${b} und + ${b} heben sich auf.`),
          line(`Du musst mit der ${b} also gar nicht rechnen. ${item.rest}.`),
          line(`Ergebnis: ${item.e} = **${fmt(item.v)}**.`),
        ],
      )],
    };
  }
  if (kind === "zero") {
    const a = randNot(rng, 105, 899, 10);
    const b = randNot(rng, 21, 99, 10);
    const minusOne = "Vergleiche die beiden gleich großen Zahlen, die voneinander abgezogen werden. Nutze die Umkehraufgabe, um deinen Eintrag zu prüfen.";
    const minusOneNoZero = "Minus null verändert die Zahl nicht. Prüfe den nächsten Schritt mit der gleich großen Zahl und kontrolliere deinen Eintrag anschließend mit der Umkehraufgabe.";
    const variants: { e: string; v: number; why: string; m?: Mistake; more: Mistake[]; ways: string[] }[] = [
      { e: `${a} − ${a} + ${b}`, v: b, why: `${a} − ${a} = 0, 0 + ${b} = ${b}`, more: [
        mistake(0, `Die ${b} kommt noch dazu.`, `${a} − ${a} ist nur der erste Schritt. Danach kommt noch eine Zahl dazu – rechne weiter.`, "term.zwischenergebnis"),
        mistake(1 + b, `${a} − ${a} ist nicht 1.`, minusOne, "null.gleiche-zahl"),
        mistake(a + b, `${a} − ${a} ist nicht ${a}.`, `Wenn du von ${a} alles wegnimmst, bleibt nichts übrig. Die ${a} fällt also ganz weg.`, "null.gleiche-zahl"),
        mistake(2 * a + b, "Achte auf das Minus.", `Vor der zweiten ${a} steht ein Minus. Du hast sie addiert. ${a} − ${a} heben sich aber auf.`, "term.zeichen"),
      ], ways: [`${a} − ${a} = 0: Wenn du alles wegnimmst, bleibt nichts.`, `0 + ${b} = ${b}: Plus 0 ändert nichts.`] },
      { e: `${a} + 0 − ${b}`, v: a - b, why: `Plus 0 ändert nichts: ${a} − ${b} = ${a - b}`, m: mistake(a, "Nur die 0 ändert nichts – die " + b + " musst du abziehen.", `Plus 0 ändert nichts – das stimmt. Aber danach steht noch − ${b}. Diese Rechnung fehlt bei dir.`, "null.plus-minus"), more: [
        mistake(0, "Plus 0 macht nicht alles zu 0.", `Mal 0 ergibt 0 – aber hier steht plus 0. Plus 0 ändert nichts, die ${a} bleibt stehen. Danach ziehst du noch ${b} ab.`, "null.plus-minus"),
        mistake(a + b, "Achte auf das Minus vor der " + b + ".", `Die ${b} wird abgezogen, nicht addiert.`, "term.zeichen"),
        ...exprMistakes(E(a, "−", b)).filter((m) => m.value !== a + b),
      ], ways: [`${a} + 0 = ${a}: Plus 0 ändert nichts.`, subWay(a, b) + "."] },
      { e: `0 + ${a} + ${b} − 0`, v: a + b, why: `Plus 0 und minus 0 ändern nichts: ${a} + ${b} = ${a + b}`, more: [
        mistake(0, "Plus 0 und minus 0 machen nicht alles zu 0.", `Nur mal 0 ergibt 0. Plus 0 und minus 0 ändern gar nichts – übrig bleibt ${a} + ${b}.`, "null.plus-minus"),
        mistake(a, `Die ${b} gehört noch dazu.`, `Du hast ${b} vergessen. Nur die Nullen fallen weg.`, "term.zwischenergebnis"),
        mistake(b, `Die ${a} gehört noch dazu.`, `Du hast ${a} vergessen. Nur die Nullen fallen weg.`, "term.zwischenergebnis"),
        ...exprMistakes(E(a, "+", b)),
      ], ways: [`Plus 0 und minus 0 ändern nichts. Du kannst die Nullen weglassen: Es bleibt ${a} + ${b}.`, addWay(a, b) + "."] },
      { e: `${a} − 0 − ${a}`, v: 0, why: `${a} − 0 = ${a}, ${a} − ${a} = 0`, more: [
        mistake(a, `Danach kommt noch − ${a}.`, `Minus 0 ändert nichts – das stimmt. Aber das ist erst der erste Schritt: Danach ziehst du noch ${a} ab.`, "term.zwischenergebnis"),
        mistake(1, "Prüfe den zweiten Rechenschritt.", minusOneNoZero, "term.zwischenergebnis"),
        mistake(2 * a, "Achte auf das Minus.", `Vor der zweiten ${a} steht ein Minus. Du hast sie addiert.`, "term.zeichen"),
        mistake(a % 100 >= 10 ? a % 100 : NaN, "Ziehe die ganze Zahl ab.", "Du hast bei der letzten Subtraktion nur einen Teil der Zahl berücksichtigt. Vergleiche Minuend und Subtrahend Stelle für Stelle.", "term.einer-fehlen"),
        mistake(a % 10 ? a - (a % 10) : NaN, "Ziehe die ganze Zahl ab.", "Du hast bei der letzten Subtraktion nur die Einer berücksichtigt. Beziehe auch die übrigen Stellen der Zahl ein.", "term.einer-fehlen"),
        ...exprMistakes(E(E(a, "−", 0), "−", a)),
      ], ways: [`${a} − 0 = ${a}: Minus 0 ändert nichts.`, `${a} − ${a}: Wenn du alles wegnimmst, bleibt nichts übrig.`] },
      { e: `${b} − ${b} + ${a} − 0`, v: a, why: `${b} − ${b} = 0, 0 + ${a} = ${a}, minus 0 ändert nichts.`, more: [
        mistake(1 + a, `${b} − ${b} ist nicht 1.`, minusOne, "null.gleiche-zahl"),
        mistake(0, "Nicht alles wird zu 0.", `${b} − ${b} ergibt 0, und minus 0 ändert nichts. Die andere Zahl bleibt aber stehen.`, "null.plus-minus"),
        mistake(2 * b + a, "Achte auf das Minus.", `Vor der zweiten ${b} steht ein Minus. Du hast sie addiert. ${b} − ${b} heben sich aber auf.`, "term.zeichen"),
        mistake(a + b, `${b} − ${b} ist nicht ${b}.`, `Wenn du von ${b} alles wegnimmst, bleibt nichts übrig. Die ${b} fällt ganz weg.`, "null.gleiche-zahl"),
      ], ways: [`${b} − ${b} = 0: Wenn du alles wegnimmst, bleibt nichts.`, `0 + ${a} = ${a}, und minus 0 ändert nichts.`] },
    ];
    const item = pick(rng, variants);
    const hasZeroTerm = /(?:^|[+−]\s*)0(?:\s|$)/.test(item.e);
    return {
      steps: [step(
        "Berechne.",
        [text(`${item.e} = `, rowsIn(numMin(item.v, [...(item.m ? [item.m] : []), ...item.more]), item.ways.length, { "null.plus-minus": 1 }))],
        hasZeroTerm ? `Plus 0 und minus 0 ändern nichts an ${a}. Rechne mit den übrigen Zahlen weiter.` : `Welche Zahl steht zweimal in ${item.e}? Schau auf die Rechenzeichen vor den beiden Zahlen.`,
        item.why,
        [
          line(hasZeroTerm
            ? "Plus 0 und minus 0 ändern eine Zahl nicht. Rechne danach mit den übrigen Zahlen weiter."
            : "Prüfe, ob gleich große Zahlen mit entgegengesetzten Vorzeichen vorkommen und sich aufheben."),
          ...item.ways.map((w) => line(w)),
          line(`Ergebnis: ${item.e} = **${fmt(item.v)}**.`),
        ],
      )],
    };
  }
  for (let i = 0; i < 200; i++) {
    const a = randNot(rng, 150, 600, 10);
    const b = randNot(rng, 31, 199, 10);
    const c = randNot(rng, 31, 199, 10);
    const d = randNot(rng, 21, 149, 10);
    const ops: Op[] = shuffle(rng, ["+", "−", pick(rng, ["+", "−"] as Op[])]);
    const e = E(E(E(a, ops[0], b), ops[1], c), ops[2], d);
    const v = evaluate(e);
    if (!Number.isFinite(v) || v < 20 || v > 999) continue;
    const s1 = evaluate(E(a, ops[0], b)), s2 = evaluate(E(E(a, ops[0], b), ops[1], c));
    return {
      steps: [{ ...step(
        "Berechne.",
        [text(`${show(e)} = `, rowsIn(numMin(v, [
          ...(s1 !== v ? [taskMistake(s1, "Das ist erst das erste Zwischenergebnis.", "Nach dem ersten Schritt folgt noch eine weitere Rechnung. Verwende das Zwischenergebnis dafür.", {
            tag: "Zwischenergebnis", rule: "Eine Rechenkette hat erst ein Ergebnis, wenn alle Rechenschritte gerechnet sind.",
            next: "Führe mit dem ersten Zwischenergebnis den nächsten Rechenschritt aus.", row: 1,
            short: "Mit dem ersten Zwischenergebnis geht die Rechnung weiter.",
          })] : []),
          ...(s2 !== v ? [taskMistake(s2, "Das ist erst das zweite Zwischenergebnis.", "Nach dem zweiten Schritt fehlt noch die letzte Rechnung der Kette.", {
            tag: "Zwischenergebnis", rule: "Das Ergebnis steht erst fest, wenn alle Rechenschritte ausgeführt sind.",
            next: "Nimm das zweite Zwischenergebnis und rechne damit den letzten Schritt.", row: 2,
            short: "Nach dem zweiten Zwischenergebnis fehlt noch der letzte Schritt.",
          })] : []),
          ...exprMistakes(e),
        ]), 4))],
        `Rechne in kleinen Schritten und nimm jedes Zwischenergebnis mit. Welche Rechnung kannst du zuerst ausführen?`,
        chain(e),
        [
          line(`In **${show(e)}** kommen nur plus und minus vor. Ein sicherer Weg ist Schritt für Schritt von links nach rechts. Nimm jedes Zwischenergebnis mit.`),
          line(`**1. Schritt:** ${opWay(a, ops[0], b)}.`),
          line(`**2. Schritt:** ${opWay(s1, ops[1], c)}.`),
          line(`**3. Schritt:** ${opWay(s2, ops[2], d)}.`),
          line(`Ergebnis: **${fmt(v)}**.`),
        ],
      ), hintRetry: `Rechne zuerst ${a} ${ops[0]} ${b}${s1 !== v ? ` = ${s1}` : ""}. Danach kommt ${ops[1]} ${c}.` }],
    };
  }
  return addSubKette(2, rng);
}

// kopf-fachbegriffe-add-sub ------------------------------------------------------

const ADD_SUB_TERMS = ["Summand", "Minuend", "Subtrahend", "Wert der Summe", "Wert der Differenz"];

/** Fehlerhinweise für die Fachbegriff-Auswahl (Addition/Subtraktion) je richtiger Rolle */
function addSubRoleMistakes(role: string, n: number): OptionMistake[] {
  const descriptions: Record<string, string> = {
    Summand: "eine Zahl, die bei einer Plusaufgabe mit einer anderen Zahl zusammengezählt wird",
    "Wert der Summe": "das Ergebnis, das nach dem Gleichheitszeichen bei einer Plusaufgabe steht",
    Minuend: "die Zahl vor dem Minuszeichen, von der etwas abgezogen wird",
    Subtrahend: "die Zahl nach dem Minuszeichen, die abgezogen wird",
    "Wert der Differenz": "das Ergebnis, das nach dem Gleichheitszeichen bei einer Minusaufgabe steht",
  };
  const isResult = (r: string) => r.startsWith("Wert der");
  const sumRole = (r: string) => r === "Summand" || r === "Wert der Summe";
  const isSum = sumRole(role);
  return ADD_SUB_TERMS.filter((term) => term !== role).map((term): OptionMistake => {
    let message: string;
    if (sumRole(term) !== isSum) message = isSum ? `Hier steht ein Plus – „${term}“ gehört zu einer Minusaufgabe.` : `Hier steht ein Minus – „${term}“ gehört zu einer Plusaufgabe.`;
    else if (isResult(role) && !isResult(term)) message = `${n} steht hinter dem Gleichheitszeichen – das ist das Ergebnis.`;
    else if (!isResult(role) && isResult(term)) message = `${n} steht vor dem Gleichheitszeichen – das ist nicht das Ergebnis.`;
    else if (role === "Minuend") message = `${n} steht vor dem Minuszeichen – vorne steht die Zahl, von der abgezogen wird.`;
    else message = `${n} steht hinter dem Minuszeichen – hinten steht die Zahl, die abgezogen wird.`;
    return [term, message, `„${term}“ bezeichnet ${descriptions[term]}. Achte auf das Rechenzeichen und darauf, wo die Zahl ${n} in der Rechnung steht.`, "fach.rolle"];
  });
}

function addSubChoiceDetails(
  gap: ReturnType<typeof selText>,
  row: number | undefined,
  tag = "Fachbegriff prüfen",
  rule = "Der Fachbegriff hängt davon ab, welches Rechenzeichen steht und welche Rolle die Zahl in der Rechnung hat.",
  next = "Prüfe zuerst das Rechenzeichen und dann die Position und Aufgabe der Zahl.",
  short = "Prüfe Rechenzeichen und Zahlenposition.",
): ReturnType<typeof selText> {
  // Mit gesetzter Fehlerart (kind) liefert diese Stichwort, Regel, Schritt und Kurzzeile; hier kommt nur die Zeile dazu.
  if (gap.mistakes) gap.mistakes = gap.mistakes.map((item) => ("kind" in item ? { ...item, ...(row === undefined ? {} : { row }) } : { ...item, tag, rule, next, ...(row === undefined ? {} : { row }), short }));
  return gap;
}

function fachbegriffeAddSub(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const isSum = chance(rng, 0.5);
    const a = randInt(rng, 12, 95), b = randInt(rng, 11, 89);
    const [x, y, z] = isSum ? [a, b, a + b] : [a + b, b, a];
    if (x === y || y === z || x === z) return fachbegriffeAddSub(1, rng);
    const roles = isSum ? ["Summand", "Summand", "Wert der Summe"] : ["Minuend", "Subtrahend", "Wert der Differenz"];
    const eq = isSum ? `${x} + ${y} = ${z}` : `${x} − ${y} = ${z}`;
    const order = shuffle(rng, [0, 1, 2]);
    const values = [x, y, z];
    return {
      intro: [text({ bold: eq })],
      steps: [step(
        "Wie heißen die Teile der Rechnung?",
        [
          text(`${isSum ? `${x} + ${y}` : `${x} − ${y}`} ist eine `, addSubChoiceDetails(selText(["Summe", "Differenz"], isSum ? "Summe" : "Differenz", isSum
            ? [["Differenz", "Eine Differenz ist eine Minusaufgabe.", "Schau auf das Rechenzeichen: Hier steht plus. Eine Plusaufgabe hat einen anderen Namen als eine Minusaufgabe.", "fach.wort-summe"]]
            : [["Summe", "Eine Summe ist eine Plusaufgabe.", "Schau auf das Rechenzeichen: Hier steht minus. Eine Minusaufgabe hat einen anderen Namen als eine Plusaufgabe.", "fach.wort-summe"]]), 0), "."),
          {
            t: "table", head: [["Zahl"], ["Fachbegriff"]],
            rows: order.map((i): Inline[][] => [
              [String(values[i])],
              [addSubChoiceDetails(
                selText(ADD_SUB_TERMS, roles[i], addSubRoleMistakes(roles[i], values[i]).map(([o, m, w]): OptionMistake => [o, m.startsWith(String(values[i])) ? m : `Bei ${values[i]}: ${m}`, w, "fach.rolle"])),
                undefined,
              )],
            ]),
          },
        ],
        isSum ? `Schau auf ${x} + ${y}. Welcher Fachbegriff gehört zu welcher Stelle?` : `Schau auf ${x} − ${y}. Welcher Fachbegriff gehört zu welcher Stelle?`,
        isSum ? `${x} und ${y} sind Summanden, ${z} ist der Wert der Summe.` : `${x} ist der Minuend, ${y} der Subtrahend, ${z} der Wert der Differenz.`,
        isSum
          ? [
            line(`Schau zuerst auf das Rechenzeichen: In **${eq}** steht **+**. Eine Plusaufgabe heißt **Summe**.`),
            line(`Die Zahlen, die addiert werden, heißen **Summanden**: ${x} und ${y} sind beide Summanden.`),
            line(`Das Ergebnis hinter dem Gleichheitszeichen heißt **Wert der Summe**: ${z}.`),
          ]
          : [
            line(`Schau zuerst auf das Rechenzeichen: In **${eq}** steht **−**. Eine Minusaufgabe heißt **Differenz**.`),
            line(`Die Zahl vorne, von der abgezogen wird, heißt **Minuend**: ${x}.`),
            line(`Die Zahl, die abgezogen wird, heißt **Subtrahend**: ${y}.`),
            line(`Das Ergebnis hinter dem Gleichheitszeichen heißt **Wert der Differenz**: ${z}.`),
          ],
      )],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 45, 190);
    const b = randNot(rng, 12, Math.min(a - 8, 95), 10);
    const templates: { say: string; plus: boolean; word: string; diff?: boolean }[] = [
      { say: `Vermehre ${a} um ${b}.`, plus: true, word: "„Vermehren um“ heißt: Es wird mehr – also **plus**." },
      { say: `Vermindere ${a} um ${b}.`, plus: false, word: "„Vermindern um“ heißt: Es wird weniger – also **minus**." },
      { say: `Füge zu ${a} die Zahl ${b} hinzu.`, plus: true, word: "„Hinzufügen“ heißt: Es kommt etwas dazu – also **plus**." },
      { say: `Ziehe von ${a} die Zahl ${b} ab.`, plus: false, word: "„Abziehen“ heißt **minus**." },
      { say: `Bilde die Summe aus ${a} und ${b}.`, plus: true, word: "Eine **Summe** ist eine Plusaufgabe." },
      { say: `Bilde die Differenz aus ${a} und ${b}.`, plus: false, word: "Eine **Differenz** ist eine Minusaufgabe. Die zuerst genannte Zahl steht vorne." },
      { say: `Subtrahiere ${b} von ${a}.`, plus: false, word: `„Subtrahieren“ heißt **minus**. Achtung: „${b} von ${a}“ – du ziehst ${b} ab, also steht ${a} vorne.` },
      { say: `Addiere ${b} zu ${a}.`, plus: true, word: "„Addieren“ heißt **plus**." },
      { say: `Um wie viel ist ${a} größer als ${b}?`, plus: false, word: "„Um wie viel größer“ fragt nach dem Unterschied – den berechnest du mit **minus**, große Zahl vorne.", diff: true },
    ];
    const t = pick(rng, templates);
    const options = [`${a} + ${b}`, `${a} − ${b}`];
    const v = t.plus ? a + b : a - b;
    const e = E(a, t.plus ? "+" : "−", b);
    return {
      steps: [step(
        "Schreibe als Rechnung und rechne aus.",
        [text({ bold: t.say }), text("Rechnung: ", addSubChoiceDetails(selText(options, t.plus ? options[0] : options[1], [
          t.diff
            ? [options[0], "Gefragt ist der Unterschied der beiden Zahlen.", `„Um wie viel größer“ fragt nach dem Abstand zwischen den beiden Zahlen – nicht nach ihrer Summe.`, "fach.vergleich-groesser"]
            : [options[0], "Hier bedeutet das Wort „minus“.", `Lies den Satz noch einmal: „${t.say}“ Wird die Zahl ${a} dabei größer oder kleiner?`, "op.plus-minus"],
          [options[1], "Hier bedeutet das Wort „plus“.", `Lies den Satz noch einmal: „${t.say}“ Wird die Zahl ${a} dabei größer oder kleiner?`, "op.plus-minus"],
        ]), 0, "Signalwort prüfen",
          t.plus
            ? "Wörter wie „hinzufügen“, „addieren“ und „vermehren“ bedeuten, dass etwas dazukommt. Dafür verwendest du plus."
            : "Wörter wie „abziehen“, „subtrahieren“ und „vermindern“ bedeuten minus. Bei „von“ steht die Zahl, von der abgezogen wird, vorne.",
          t.plus
            ? "Markiere das Wort, das zeigt, ob etwas dazukommt. Prüfe dann, ob die Rechnung mit plus aufgeschrieben ist."
            : "Markiere das Wort, das das Abziehen beschreibt. Bei „von“ prüfe, welche Zahl vorne steht.",
          "Prüfe Signalwort und Zahlenreihenfolge."), " = ", num(v, [
          taskMistake(t.plus ? a - b : a + b, t.plus ? "Dieses Wort bedeutet „plus“." : t.diff ? "Gefragt ist der Unterschied der beiden Zahlen." : "Dieses Wort bedeutet „minus“.", t.plus ? `„${t.say}“ – dabei wird ${a} größer. Du hast aber abgezogen.` : t.diff ? "„Um wie viel größer“ fragt nach dem Abstand der beiden Zahlen – den berechnest du mit minus, nicht mit plus." : `„${t.say}“ – dabei wird ${a} kleiner. Du hast aber addiert.`, {
            tag: "Rechenzeichen verwechselt",
            rule: t.plus ? "Wenn etwas zu einer Zahl dazukommt, verwendest du plus. Bei plus wird der Ausgangswert größer." : "Beim Abziehen verwendest du minus. Bei einer Frage nach dem Unterschied steht die größere Zahl vorne.",
            next: t.plus ? "Markiere das Wort für das Hinzufügen und prüfe, ob du die Zahl zur Ausgangszahl addierst." : "Markiere das Wort für das Abziehen oder den Unterschied und prüfe, ob die Ausgangszahl vorne steht.",
            row: 2,
            short: "Prüfe Rechenzeichen und Ausgangszahl.",
          }),
          ...exprMistakes(e).map((item) => ({ ...item, row: 2 })),
        ]))],
        `Lies „${t.say}“: Wird ${b} zu ${a} dazugezählt oder von ${a} abgezogen?`,
        `${t.say} → ${t.plus ? options[0] : options[1]} = ${v}`,
        [
          line(`Achte auf das Signalwort im Satz „${t.say}“: ${t.word}`),
          line(`Die Rechnung heißt also **${t.plus ? options[0] : options[1]}**.`),
          line(`Rechne im Kopf: ${opWay(a, t.plus ? "+" : "−", b)}.`),
          line(`Ergebnis: ${t.plus ? options[0] : options[1]} = **${v}**.`),
        ],
      )],
    };
  }
  // Stufe 3: Wirkung von Veränderungen
  const k = randInt(rng, 2, 9);
  const cases = [
    { sum: true, change: `ein Summand um ${k} vergrößert wird`, delta: k, reason: `Wenn ein Summand um ${k} größer wird, kommen ${k} mehr dazu – der Wert der Summe wächst um genau ${k}.` },
    { sum: true, change: `ein Summand um ${k} verkleinert wird`, delta: -k, reason: `Wenn ein Summand um ${k} kleiner wird, kommen ${k} weniger dazu – der Wert der Summe sinkt um genau ${k}.` },
    { sum: true, change: `beide Summanden um ${k} vergrößert werden`, delta: 2 * k, reason: `Jeder Summand bringt ${k} mehr mit – zusammen sind das zweimal ${k}.` },
    { sum: true, change: `ein Summand um ${k} vergrößert und der andere um ${k} verkleinert wird`, delta: 0, reason: `Was der eine Summand mehr hat, hat der andere weniger. Das gleicht sich genau aus.` },
    { sum: false, change: `der Minuend um ${k} vergrößert wird`, delta: k, reason: `Der Minuend ist die Zahl, von der du abziehst. Hast du ${k} mehr, bleiben nach dem Abziehen auch ${k} mehr übrig.` },
    { sum: false, change: `der Minuend um ${k} verkleinert wird`, delta: -k, reason: `Der Minuend ist die Zahl, von der du abziehst. Hast du ${k} weniger, bleiben nach dem Abziehen auch ${k} weniger übrig.` },
    { sum: false, change: `der Subtrahend um ${k} vergrößert wird`, delta: -k, reason: `Der Subtrahend ist die Zahl, die abgezogen wird. Ziehst du ${k} mehr ab, bleibt ${k} weniger übrig.` },
    { sum: false, change: `der Subtrahend um ${k} verkleinert wird`, delta: k, reason: `Der Subtrahend ist die Zahl, die abgezogen wird. Ziehst du ${k} weniger ab, bleibt ${k} mehr übrig.` },
    { sum: false, change: `Minuend und Subtrahend beide um ${k} vergrößert werden`, delta: 0, reason: `Du hast ${k} mehr, ziehst aber auch ${k} mehr ab. Der Unterschied zwischen den Zahlen bleibt gleich.` },
  ];
  const c = pick(rng, cases);
  let a = 0, b = 0, before = 0;
  do {
    a = randInt(rng, 25, 90);
    b = randInt(rng, 11, 24);
    before = c.sum ? a + b : a - b;
  } while (before < 0 || before + c.delta < 0);
  const expr = c.sum ? `${a} + ${b}` : `${a} − ${b}`;
  const name = c.sum ? "Summe" : "Differenz";
  const verdict = c.delta > 0 ? "wird größer" : c.delta < 0 ? "wird kleiner" : "bleibt gleich";
  const verdictMistakes: OptionMistake[] = [
    ["wird größer", "Vergleiche den Wert vorher und nachher.", "Berechne beide Werte mit der beschriebenen Änderung und vergleiche sie miteinander."],
    ["wird kleiner", "Vergleiche den Wert vorher und nachher.", "Berechne beide Werte mit der beschriebenen Änderung und vergleiche sie miteinander."],
    ["bleibt gleich", "Vergleiche den Wert vorher und nachher.", "Berechne beide Werte mit der beschriebenen Änderung und vergleiche sie miteinander."],
  ];
  const verdictGap = addSubChoiceDetails(
    selText(["wird größer", "wird kleiner", "bleibt gleich"], verdict, verdictMistakes),
    0,
    "Veränderung vergleichen",
    "Die Wirkung hängt davon ab, welche Zahl verändert wird und ob sie addiert oder abgezogen wird.",
    "Schreibe den veränderten Term auf. Berechne den alten und den neuen Wert und vergleiche sie.",
    "Vergleiche alten und neuen Wert.",
  );
  const parts: Inline[] = [`Der Wert der ${name} `, verdictGap];
  if (c.delta !== 0) parts.push(", und zwar um ", num(Math.abs(c.delta), [
    ...(c.delta === 2 * k ? [mistake(k, "Prüfe beide Änderungen einzeln.", "Jeder Summand ändert sich um denselben Betrag. Berücksichtige beide Veränderungen getrennt, bevor du den Gesamtunterschied einträgst.", "fach.veraenderung")] : []),
    ...(Math.abs(c.delta) === k ? [mistake(2 * k, "Nur eine Zahl ändert sich.", "Es ändert sich nur eine der beiden Zahlen. Dann ändert sich auch das Ergebnis nur einmal um diesen Betrag – nicht doppelt.", "fach.veraenderung")] : []),
    mistake(before + c.delta, "Gefragt ist, um wie viel sich der Wert ändert.", `Du hast einen möglichen Wert der ${name} eingetragen. Gesucht ist die Veränderung des Ergebnisses durch die beschriebene Änderung.`, "fach.veraenderung"),
    mistake(before, "Gefragt ist die Veränderung, nicht der alte Wert.", `Du hast den Ausgangswert statt seiner Veränderung eingetragen. Überlege, wie die veränderte Zahl die Rechnung beeinflusst.`, "fach.veraenderung"),
    mistake(before - c.delta, "Gefragt ist, um wie viel sich der Wert ändert.", `Du hast einen möglichen Wert der ${name} statt des Änderungsbetrags eingetragen. Prüfe, wie die beschriebene Änderung auf das Ergebnis wirkt.`, "fach.veraenderung"),
  ].map((item) => ({
    ...item,
    tag: "Veränderungsbetrag prüfen",
    rule: "Gefragt ist der Unterschied zwischen dem Wert vor der Änderung und dem Wert danach.",
    next: "Berechne den Wert vor und nach der Änderung und bilde den Abstand zwischen den beiden Ergebnissen.",
    short: "Vergleiche die Werte vor und nach der Änderung.",
  }))));
  parts.push(".");
  const example = (() => {
    const s = c.change;
    if (c.sum) {
      if (s.startsWith("beide")) return `${a + k} + ${b + k} = ${before + 2 * k}`;
      if (s.includes("anderen") || s.includes("andere")) return `${a + k} + ${b - k} = ${before}`;
      return c.delta > 0 ? `${a + k} + ${b} = ${before + k}` : `${a - k} + ${b} = ${before - k}`;
    }
    if (s.startsWith("Minuend und")) return `${a + k} − ${b + k} = ${before}`;
    if (s.startsWith("der Minuend")) return c.delta > 0 ? `${a + k} − ${b} = ${before + k}` : `${a - k} − ${b} = ${before - k}`;
    return c.delta < 0 ? `${a} − ${b + k} = ${before - k}` : `${a} − ${b - k} = ${before + k}`;
  })();
  return {
    intro: [text("Gegeben ist ", { bold: `${expr} = ${before}` }, ".")],
    steps: [step(
      `Wie ändert sich der Wert der ${name}, wenn ${c.change}?`,
      [text(...parts)],
      `Rechne ${expr} einmal mit und einmal ohne die Änderung um ${k}. Vergleiche beide Ergebnisse.`,
        `${expr} = ${before}, danach: ${example}`,
        [
        line("Berechne zuerst den Wert nach der Änderung. Vergleiche dann das Ergebnis mit dem Wert vorher."),
        line(`Probiere es mit den Zahlen aus. **Vorher:** ${expr} = ${before}.`),
        line(`**Nachher:** ${example}.`),
        line(`Überlege, warum: ${c.reason}`),
        line(c.delta === 0 ? `Also: Der Wert der ${name} **bleibt gleich**.` : `Also: Der Wert der ${name} **${verdict}**, und zwar um **${Math.abs(c.delta)}**.`),
      ],
    )],
  };
}

// kopf-sub-probe ------------------------------------------------------------------

/** Falsches Ergebnis einer Subtraktion mit typischem Fehler */
function wrongDifference(rng: Rng, a: number, b: number): number {
  const d = a - b;
  const swap = Math.abs(ones(a) - ones(b)) + (Math.floor(a / 10) - Math.floor(b / 10)) * 10;
  const options = [d + 10, d - 10, swap, d + 1, d - 1, d + 100].filter((v) => v > 0 && v !== d && (d >= 100 || v !== d + 100));
  return pick(rng, options);
}

/** Fehler bei der Additionsprobe shown + b (Minuend a soll herauskommen) */
function probeAddMistakes(shown: number, b: number, a: number) {
  const probe = shown + b;
  return [
    mistake(Math.abs(shown - b), "Bei der Probe wird addiert: Ergebnis plus Subtrahend.", `Die Umkehraufgabe von minus ist plus. Du hast ${fmt(shown)} und ${fmt(b)} voneinander abgezogen – bei der Probe zählst du sie zusammen.`, "probe.add-regel"),
    ...(probe !== a ? [mistake(a, "Rechne die Probe wirklich aus.", `Du hast den Minuenden ${fmt(a)} abgeschrieben. Die Probe soll ja erst zeigen, ob ${fmt(a)} herauskommt – dafür musst du ${fmt(shown)} + ${fmt(b)} selbst ausrechnen.`, "probe.nicht-gerechnet")] : []),
    mistake(shown, "Rechne die Probe aus.", `Du hast das Ergebnis der Aufgabe abgeschrieben. Bei der Probe zählst du noch den Subtrahenden ${fmt(b)} dazu.`, "probe.nicht-gerechnet"),
    mistake(b, "Rechne die Probe aus.", `Du hast den Subtrahenden abgeschrieben. Bei der Probe zählst du ${fmt(shown)} und ${fmt(b)} zusammen.`, "probe.nicht-gerechnet"),
    ...exprMistakes(E(shown, "+", b)),
  ].map((item) => ({
    ...item,
    tag: "Additionsprobe prüfen",
    rule: "Bei der Additionsprobe gilt: Ergebnis plus Subtrahend ergibt wieder den Minuenden.",
    next: "Addiere das angezeigte Ergebnis und den Subtrahenden. Vergleiche die Summe mit dem Minuenden.",
    row: 1,
    short: "Prüfe die Addition in der markierten Zeile.",
  }));
}

const verdictWhy = (a: number, what: string) => `Vergleiche das Ergebnis deiner Probe genau mit ${fmt(a)}. Nur wenn beide Zahlen gleich sind, ist ${what} richtig.`;

function subProbe(level: Level, rng: Rng): Draft {
  if (level < 3) {
    let a = 0, b = 0;
    if (level === 1) {
      do { a = randNot(rng, 41, 99, 10); b = randNot(rng, 12, 88, 10); } while (a - b < 8 || ones(a) === ones(b));
    } else {
      do { a = randInt(rng, 181, 999); b = randInt(rng, 102, 899); } while (a - b < 25 || ones(a) === ones(b));
    }
    const correct = chance(rng, 0.45);
    const shown = correct ? a - b : wrongDifference(rng, a, b);
    const probe = shown + b;
    const probeGap = num(probe, probeAddMistakes(shown, b, a));
    const verdictFor = (row: number) => {
      const gap = selText(RIGHT_WRONG, correct ? "richtig" : "falsch", [
        ["richtig", "Prüfe die Probe noch einmal.", "Berechne Ergebnis plus Subtrahend und vergleiche die Summe mit dem Minuenden.", "gen.probe"],
        ["falsch", "Prüfe die Probe noch einmal.", "Berechne Ergebnis plus Subtrahend und vergleiche die Summe mit dem Minuenden.", "gen.probe"],
      ]);
      if (gap.mistakes) gap.mistakes = gap.mistakes.map((item) => ({
        ...item,
        tag: "Probe nicht verglichen",
        rule: "Bei der Subtraktionsprobe muss Ergebnis plus Subtrahend den Minuenden ergeben.",
        next: "Berechne die Additionsprobe und vergleiche ihre Summe mit dem Minuenden, bevor du dein Urteil auswählst.",
        row,
        short: "Vergleiche die Probe mit dem Minuenden.",
      }));
      return gap;
    };
    const hint = `Rechne ${fmt(shown)} + ${fmt(b)}. Kommt ${fmt(a)} heraus?`;
    const expl = `${fmt(shown)} + ${fmt(b)} = ${fmt(probe)}${probe === a ? ` – das ist ${fmt(a)}, also richtig.` : ` – nicht ${fmt(a)}, also falsch (richtig: ${fmt(a - b)}).`}`;
    const probeLines = [
      line(`Die Umkehraufgabe von minus ist plus: Wenn ${fmt(a)} − ${fmt(b)} = ${fmt(shown)} stimmt, muss **${fmt(shown)} + ${fmt(b)}** wieder ${fmt(a)} ergeben.`),
      line(`Rechne die Probe: ${addWay(shown, b)}.`),
    ];
    const verdictLines = probe === a
      ? [line(`Vergleiche: Die Probe ergibt ${fmt(probe)} – genau der Minuend ${fmt(a)}. Die Probe geht auf.`), line(`Also ist die Aufgabe **richtig**.`)]
      : [line(`Vergleiche: Die Probe ergibt ${fmt(probe)}, der Minuend ist aber ${fmt(a)}. Die Probe geht nicht auf.`), line(`Also ist die Aufgabe **falsch**. Richtig wäre ${fmt(a)} − ${fmt(b)} = ${fmt(a - b)}.`)];
    if (level === 1) {
      return {
        intro: [text("Aufgabe: ", { bold: `${a} − ${b} = ${shown}` })],
        steps: [
          step("Mache die Probe mit der Umkehraufgabe.", [text(`Probe: ${shown} + ${b} = `, probeGap)], `Addiere zu ${fmt(shown)} die zweite Zahl ${fmt(b)}.`, `${shown} + ${b} = ${probe}`,
            [...probeLines, line(`Probe: ${shown} + ${b} = **${probe}**.`)]),
          step("Stimmt die Aufgabe?", [text(`${a} − ${b} = ${shown} ist `, verdictFor(2), ".")], `Vergleiche das Ergebnis der Probe mit ${a}.`, expl,
            [line(`Die Probe hat ${probe} ergeben. Der Minuend der Aufgabe ist ${a}.`), ...verdictLines]),
        ],
      };
    }
    return {
      intro: [text("Aufgabe: ", { bold: `${fmt(a)} − ${fmt(b)} = ${fmt(shown)}` })],
      steps: [step(
        "Prüfe mit der Additionsprobe.",
        [text(`Probe: ${fmt(shown)} + ${fmt(b)} = `, probeGap), text("Die Aufgabe ist ", verdictFor(3), ".")],
        hint,
        expl,
        [...probeLines, ...verdictLines],
      )],
    };
  }
  // Stufe 3: vier Rechnungen, 1 oder 2 falsch → finden und berichtigen
  const wrongCount = chance(rng, 0.5) ? 1 : 2;
  const items: { a: number; b: number; shown: number }[] = [];
  const used = new Set<number>();
  while (items.length < 4) {
    const a = randInt(rng, 203, 950), b = randInt(rng, 104, a - 30);
    if (used.has(a)) continue;
    used.add(a);
    const wrong = items.length < wrongCount;
    items.push({ a, b, shown: wrong ? wrongDifference(rng, a, b) : a - b });
  }
  const order = shuffle(rng, items);
  const lines = order.map((it) => `${fmt(it.a)} − ${fmt(it.b)} = ${fmt(it.shown)}`);
  const wrongItems = order.filter((it) => it.shown !== it.a - it.b);
  const pickNodeRaw = withChoiceMistakes(
    { t: "choice", options: lines, answer: wrongItems.map((it) => order.indexOf(it)), multiple: true },
    [
      ...order.filter((it) => it.shown === it.a - it.b).map((it): OptionMistake => [lines[order.indexOf(it)], `Prüfe „${lines[order.indexOf(it)]}“ noch einmal mit der Probe.`, `Rechne bei dieser Aufgabe ${fmt(it.shown)} + ${fmt(it.b)} und vergleiche mit ${fmt(it.a)}. Nur wenn die Probe nicht aufgeht, ist die Rechnung falsch.`, "gen.probe"]),
      // vergessen: eine falsche Rechnung nicht angekreuzt
      ...wrongItems.map((it): OptionMistake => [lines[order.indexOf(it)], `Mache auch bei „${lines[order.indexOf(it)]}“ die Probe.`, `Rechne ${fmt(it.shown)} + ${fmt(it.b)} und vergleiche genau mit ${fmt(it.a)}. Prüfe jede der vier Rechnungen.`, "gen.probe"]),
    ],
  );
  const pickNode = pickNodeRaw.t === "choice" && pickNodeRaw.mistakes
    ? {
      ...pickNodeRaw,
      mistakes: pickNodeRaw.mistakes.map((item) => ({
        ...item,
        tag: "Additionsprobe prüfen",
        rule: "Bei jeder Subtraktion muss Ergebnis plus Subtrahend den Minuenden ergeben.",
        next: "Berechne Ergebnis plus Subtrahend und vergleiche die Summe mit dem Minuenden.",
        row: item.option + 1,
        short: "Prüfe diese Rechnung mit der Additionsprobe.",
      })),
    }
    : pickNodeRaw;
  return {
    steps: [
      step(
        `Welche Rechnungen sind falsch? Prüfe mit der Additionsprobe. Wähle alle falschen aus.`,
        [pickNode],
        `Prüfe die 4 Rechnungen der Reihe nach mit der Probe. Ergibt Ergebnis plus Subtrahend jedes Mal den Minuenden?`,
        order.map((it) => `${fmt(it.shown)} + ${fmt(it.b)} = ${fmt(it.shown + it.b)}${it.shown + it.b === it.a ? " (stimmt)" : " (stimmt nicht)"}`).join("; "),
        [
          line("Mache bei jeder Rechnung die Probe: **Ergebnis + Subtrahend** muss den Minuenden ergeben."),
          ...order.map((it) => line(it.shown + it.b === it.a
            ? `${fmt(it.shown)} + ${fmt(it.b)} = ${fmt(it.a)} – die Probe geht auf, ${fmt(it.a)} − ${fmt(it.b)} = ${fmt(it.shown)} stimmt.`
            : `${fmt(it.shown)} + ${fmt(it.b)} = ${fmt(it.shown + it.b)} – nicht ${fmt(it.a)}. **${fmt(it.a)} − ${fmt(it.b)} = ${fmt(it.shown)} ist falsch.**`)),
        ],
      ),
      step(
        wrongItems.length > 1 ? "Berichtige die falschen Ergebnisse." : "Berichtige das falsche Ergebnis.",
        wrongItems.map((it, index) => {
          const peerAnswers = wrongItems.filter((_, otherIndex) => otherIndex !== index).map((other) => other.a - other.b);
          const feedback = [
            mistake(it.shown, "Das ist das falsche Ergebnis aus der Aufgabe.", `${fmt(it.shown)} stand schon in der Aufgabe – und die Probe ging nicht auf. Rechne ${fmt(it.a)} − ${fmt(it.b)} neu, zum Beispiel erst die Hunderter, dann die Zehner, dann die Einer.`, "sw.ergebnis-oben"),
            ...exprMistakes(E(it.a, "−", it.b), { hide: peerAnswers }),
          ].map((item) => ({
            ...item,
            tag: "Subtraktion prüfen",
            rule: "Bei einer Subtraktion wird der Subtrahend vom Minuenden abgezogen.",
            next: "Rechne diese Differenz neu und kontrolliere sie anschließend mit der Additionsprobe.",
            row: index + 1,
            short: "Prüfe diese Differenz in der markierten Zeile.",
          }));
          return text(`${fmt(it.a)} − ${fmt(it.b)} = `, numMin(it.a - it.b, feedback));
        }),
        `Nimm dir eine falsche Rechnung von den 4. Welchen Teil des Subtrahenden ziehst du zuerst ab?`,
        wrongItems.map((it) => `${fmt(it.a)} − ${fmt(it.b)} = ${fmt(it.a - it.b)}, denn ${fmt(it.a - it.b)} + ${fmt(it.b)} = ${fmt(it.a)}`).join("; "),
        [
          line("Rechne jede falsche Aufgabe neu – Schritt für Schritt: erst die Hunderter, dann die Zehner, dann die Einer abziehen."),
          ...wrongItems.map((it) => line(`${subWay3(it.a, it.b)}. Probe: ${fmt(it.a - it.b)} + ${fmt(it.b)} = ${fmt(it.a)} – stimmt. Also **${fmt(it.a)} − ${fmt(it.b)} = ${fmt(it.a - it.b)}**.`)),
        ],
      ),
    ],
  };
}

/** Dreistellig subtrahieren in Etappen: Hunderter, Zehner, Einer */
function subWay3(a: number, b: number): string {
  const h = Math.floor(b / 100) * 100, t = Math.floor((b % 100) / 10) * 10, o = b % 10;
  const parts: string[] = [];
  let cur = a;
  for (const part of [h, t, o]) {
    if (!part) continue;
    parts.push(`${fmt(cur)} − ${fmt(part)} = ${fmt(cur - part)}`);
    cur -= part;
  }
  return parts.join(", ");
}

// kopf-add-sub-platzhalter --------------------------------------------------------

const BOX = "□";

function addSubPlatzhalter(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 12, 68), x = randNot(rng, 11, 89 - a + 10, 10), s = a + x;
    const front = chance(rng, 0.5);
    const task = front ? `${BOX} + ${a} = ${s}` : `${a} + ${BOX} = ${s}`;
    const umkehr = numMin(x, [
      mistake(s + a, "Die Umkehraufgabe von „plus“ ist „minus“.", `In der Umkehraufgabe steht ${s} − ${a}. Du hast addiert – dabei muss die gesuchte Zahl kleiner als ${s} sein.`, "umk.plus-minus"),
      mistake(a % 10 === 0 ? s - a / 10 : NaN, `Du ziehst ${a} ab, nicht ${a / 10}.`, `Die ${a / 10} in ${a} steht an der Zehnerstelle und bedeutet ${a / 10} Zehner. Zähle in Zehnerschritten rückwärts.`, "zerl.stellenwert"),
      ...exprMistakes(E(s, "−", a)).filter((m) => m.value !== s + a),
    ]);
    const boxGap = followOn(num(x, [mistake(s, `${s} ist die Summe.`, `${s} steht schon hinter dem Gleichheitszeichen. In das Kästchen gehört die Zahl, die zusammen mit ${a} die Summe ${s} ergibt.`, "umk.zahl-abgeschrieben"), mistake(a, `${a} steht schon in der Aufgabe.`, `${a} ist der andere Summand. Gesucht ist die Zahl, die du zu ${a} addieren musst.`, "umk.zahl-abgeschrieben")]), umkehr, (w) => w, "aus der Umkehraufgabe", true);
    return {
      intro: [text("Welche Zahl gehört in das Kästchen? ", { bold: task })],
      steps: [step(
        "Finde die fehlende Zahl mit der Umkehraufgabe.",
        [
          text(`Umkehraufgabe: ${s} − ${a} = `, umkehr),
          text("Also: ", ...(front ? [boxGap, ` + ${a} = ${s}`] : [`${a} + `, boxGap, ` = ${s}`])),
        ],
        `Rechne von ${s} aus ${a} rückwärts. Welche Rechenart passt?`,
        `${s} − ${a} = ${x}, denn ${a} + ${x} = ${s}`,
        [
          line(`In **${task}** fehlt ein Summand. Gesucht ist die Zahl, die zusammen mit ${a} die Summe ${s} ergibt.`),
          line(`Die Umkehraufgabe von plus ist minus: Du rechnest **${s} − ${a}**.`),
          line(`Im Kopf: ${subWay(s, a)}.`),
          line(`Probe: ${front ? `${x} + ${a}` : `${a} + ${x}`} = ${s} – stimmt. In das Kästchen gehört **${x}**.`),
        ],
      )],
    };
  }
  const minuend = level === 3 ? chance(rng, 0.75) : chance(rng, 0.5);
  if (minuend) {
    const b = level === 3 ? randNot(rng, 104, 480, 10) : randNot(rng, 12, 69, 10);
    const d = level === 3 ? randInt(rng, 103, 999 - b - 10) : randInt(rng, 11, 79);
    const m = b + d;
    return {
      steps: [step(
        "Welche Zahl gehört in das Kästchen?",
        [text(numMin(m, [
          mistake(Math.abs(d - b), "Rechne die Umkehraufgabe: Aus „minus“ wird „plus“.", `Gesucht ist die Zahl, von der ${fmt(b)} abgezogen wird. Sie muss größer sein als ${fmt(d)} – denn es bleibt ja noch ${fmt(d)} übrig. Du hast aber subtrahiert.`, "umk.plus-minus"),
          mistake(d, `${fmt(d)} ist das Ergebnis.`, `${fmt(d)} steht schon hinter dem Gleichheitszeichen. Gesucht ist die Zahl ganz vorne, von der abgezogen wird.`, "umk.zahl-abgeschrieben"),
          mistake(b, `${fmt(b)} steht schon in der Aufgabe.`, `${fmt(b)} ist die Zahl, die abgezogen wird. Gesucht ist die Zahl ganz vorne, von der ${fmt(b)} abgezogen wird.`, "umk.zahl-abgeschrieben"),
          ...exprMistakes(E(d, "+", b)).filter((m2) => m2.value !== Math.abs(d - b)),
        ]), ` − ${fmt(b)} = ${fmt(d)}`)],
        `Welche Rechenart macht aus ${fmt(d)} und ${fmt(b)} wieder die Zahl vorne?`,
        `Umkehraufgabe: ${fmt(d)} + ${fmt(b)} = ${fmt(m)}, Probe: ${fmt(m)} − ${fmt(b)} = ${fmt(d)}`,
        [
          line(`Gesucht ist der **Minuend**: die Zahl, von der ${fmt(b)} abgezogen wird, sodass ${fmt(d)} übrig bleibt.`),
          line(`Die Umkehraufgabe von minus ist plus: Was übrig bleibt und was weggenommen wurde, ergibt zusammen den Minuenden. Du rechnest **${fmt(d)} + ${fmt(b)}**.`),
          line(`Im Kopf: ${addWay(d, b)}.`),
          line(`Probe: ${fmt(m)} − ${fmt(b)} = ${fmt(d)} – stimmt. In das Kästchen gehört **${fmt(m)}**.`),
        ],
      )],
    };
  }
  const a = level === 3 ? pick(rng, [randInt(rng, 400, 999), 1000]) : randInt(rng, 35, 99);
  const d = level === 3 ? randInt(rng, 101, a - 101) : randNot(rng, 11, a - 8, 10);
  const x = a - d;
  return {
    steps: [step(
      "Welche Zahl gehört in die Lücke?",
      [text(`${fmt(a)} − `, numMin(x, [
        mistake(a + d, `Die gesuchte Zahl muss kleiner als ${fmt(a)} sein – du ziehst sie ja ab.`, `Von ${fmt(a)} wird eine Zahl abgezogen, und es bleibt etwas übrig. Die gesuchte Zahl ist also ein Teil von ${fmt(a)} und muss kleiner sein. Du hast addiert.`, "umk.groesse"),
        mistake(d, `${fmt(d)} ist das Ergebnis.`, `${fmt(d)} bleibt übrig – das steht schon hinter dem Gleichheitszeichen. Gesucht ist die Zahl, die abgezogen wird.`, "umk.zahl-abgeschrieben"),
        mistake(a, `${fmt(a)} steht schon in der Aufgabe.`, `Von ${fmt(a)} wird abgezogen. Gesucht ist die Zahl, die du von ${fmt(a)} wegnimmst.`, "umk.zahl-abgeschrieben"),
        ...exprMistakes(E(a, "−", d)).filter((m2) => m2.value !== a + d),
      ]), ` = ${fmt(d)}`)],
      `Gesucht ist die Zahl, die zusammen mit ${fmt(d)} wieder ${fmt(a)} ergibt. Welche Rechenart hilft?`,
      `${fmt(a)} − ${fmt(d)} = ${fmt(x)}, Probe: ${fmt(a)} − ${fmt(x)} = ${fmt(d)}`,
      [
        line(`Gesucht ist der **Subtrahend**: die Zahl, die du von ${fmt(a)} abziehst, damit ${fmt(d)} übrig bleibt.`),
        line(`Überlege: Was abgezogen wird und was übrig bleibt, ergibt zusammen ${fmt(a)}. Also rechnest du **${fmt(a)} − ${fmt(d)}**.`),
        line(`Im Kopf: ${a >= 100 ? subWay3(a, d) : subWay(a, d)}.`),
        line(`Probe: ${fmt(a)} − ${fmt(x)} = ${fmt(d)} – stimmt. In die Lücke gehört **${fmt(x)}**.`),
      ],
    )],
  };
}

// kopf-sub-ergaenzen --------------------------------------------------------------

function subErgaenzen(level: Level, rng: Rng): Draft {
  let m: number, s: number;
  const waypoints: number[] = [];
  if (level === 1) {
    m = randInt(rng, 2, 9) * 100;
    do s = m - randNot(rng, 11, 89, 10); while (ones(s) === 0);
    waypoints.push(tens(s) + 10, m);
  } else if (level === 2) {
    do {
      m = randNot(rng, 310, 990, 10);
      s = randNot(rng, 111, m - 120, 10);
    } while (Math.floor(m / 100) - Math.floor(s / 100) < 1 || s % 100 === 0 || m % 100 === 0);
    const up = Math.ceil(s / 100) * 100;
    waypoints.push(up);
    if (Math.floor(m / 100) * 100 > up) waypoints.push(Math.floor(m / 100) * 100);
    waypoints.push(m);
  } else {
    const t = randInt(rng, 2, 9) * 1000;
    m = t + randNot(rng, 12, 390, 10);
    s = t - randNot(rng, 21, 380, 10);
    const up = Math.ceil(s / 100) * 100;
    waypoints.push(up);
    if (t > up) waypoints.push(t);
    waypoints.push(m);
  }
  const jumps: number[] = [];
  let from = s;
  for (const w of waypoints) { jumps.push(w - from); from = w; }
  const diff = m - s;
  const jumpSum = jumps.join(" + ");
  const round = level === 1 ? "Zehnerzahl" : "Hunderterzahl";
  const task = `${m} − ${s}`;
  const tex = `$${plainToTex(task)}$`;
  // Die Etappen wählt das Kind selbst: jede Zeile mit dem Wert der Aufgabe zählt (3 + 30 + 3 genauso wie 33 + 3),
  // die Musterlösung zeigt den Weg von runder Zahl zu runder Zahl. Auch Stufe 3 verlangt mindestens eine Zwischenzeile (die Etappen sind das Lernziel).
  return {
    steps: [freeTask(task, diff, 0, `Rechne ${tex} durch Ergänzen. Zähle von ${s} aus in Etappen aufwärts bis ${m}. Die Etappen kannst du als Summe in eine neue Zeile schreiben.`, {
      lines: [jumpSum, `${diff}`],
      hint: `Was fällt dir an der ${s} auf? Wie weit ist es bis zur nächsten vollen ${round}?`,
      retry: `Du kannst zuerst von ${s} bis zur runden Zahl ${waypoints[0]} zählen. Wie groß ist dieser Sprung?`,
      worked: [
        line(`Beim Ergänzen fragst du: **Wie viel fehlt von ${s} bis ${m}?** Du springst dazu in Etappen von runder Zahl zu runder Zahl.`),
        ...waypoints.map((w, k) => wl(`${k === 0 ? "Erster Sprung" : k === waypoints.length - 1 ? "Letzter Sprung" : "Nächster Sprung"} bis ${w}.`, [`${k === 0 ? s : waypoints[k - 1]} + ${jumps[k]} = ${w}`])),
        wl("Der Unterschied ist die Summe aller Sprünge.", [`${jumpSum} = ${diff}`], hopLine(s, jumps)),
      ],
    }, fmt(diff))],
  };
}

// kopf-add-sub-sachaufgaben ---------------------------------------------------------

interface Story { context: string; intro: string; question: string; a: number; b: number; plus: boolean; unit: string; reason?: string }

const MORE = "Es kommt etwas dazu – das Ergebnis wird größer. Also rechnest du **plus**.";
const LESS = "Es wird etwas weggenommen – es bleibt weniger übrig. Also rechnest du **minus**.";
const DIFF = "Gefragt ist ein Unterschied („wie viel mehr“, „wie viel höher“) – den berechnest du mit **minus**, die größere Zahl vorne.";

function oneStepStory(rng: Rng): Story {
  const name = pick(rng, NAMES);
  const stories: (() => Story)[] = [
    () => { const a = randInt(rng, 24, 38), b = randInt(rng, 17, a - 2); const total = chance(rng, 0.5); return { context: "handball", intro: `Das Handballspiel TSV Celle gegen MTV Peine endet ${a} zu ${b}.`, question: total ? "Wie viele Tore sind insgesamt gefallen?" : "Wie groß ist die Tordifferenz?", a, b, plus: total, unit: "Tore", reason: total ? "„Insgesamt“ heißt: Die Tore beider Mannschaften werden zusammengezählt – also **plus**." : "Die Tordifferenz ist der Unterschied zwischen den Toren der beiden Mannschaften – also **minus**." }; },
    () => { const a = randInt(rng, 12, 38), b = randInt(rng, 6, 19); return { context: "bus", intro: `Im Schulbus sitzen ${a} Kinder. An der nächsten Haltestelle steigen ${b} Kinder ein.`, question: "Wie viele Kinder sitzen jetzt im Bus?", a, b, plus: true, unit: "Kinder", reason: `Es steigen Kinder ein – es werden mehr. Also rechnest du **plus**.` }; },
    () => { const a = randInt(rng, 35, 95), b = randInt(rng, 12, Math.min(35, a - 10)); return { context: "sparschwein", intro: `${name} hat ${a} € gespart und kauft davon ein Buch für ${b} €.`, question: "Wie viel Geld bleibt übrig?", a, b, plus: false, unit: "€", reason: `Das Buch wird vom Ersparten bezahlt – es bleibt weniger übrig. Also rechnest du **minus**.` }; },
    () => { const a = randInt(rng, 110, 190), b = randInt(rng, 21, 69); return { context: "buecherei", intro: `Die Schulbücherei hat ${a} Jugendbücher. ${b} davon sind gerade ausgeliehen.`, question: "Wie viele stehen im Regal?", a, b, plus: false, unit: "Bücher", reason: `Die ausgeliehenen Bücher fehlen im Regal – es sind weniger. Also rechnest du **minus**.` }; },
    () => { const a = randInt(rng, 24, 45), b = randInt(rng, 18, 39); return { context: "radtour", intro: `Auf der Radtour durch die Lüneburger Heide fährt die 5a am ersten Tag ${a} km und am zweiten Tag ${b} km.`, question: "Wie viele Kilometer sind das zusammen?", a, b, plus: true, unit: "km", reason: `„Zusammen“ heißt: Die beiden Tagesstrecken werden zusammengezählt – also **plus**.` }; },
    () => { const a = randInt(rng, 60, 140), b = randInt(rng, 11, 35); return { context: "sammelkarten", intro: `${name} hat ${a} Sammelkarten. ${b} doppelte Karten verschenkt ${name} an die Freundin.`, question: "Wie viele Karten bleiben übrig?", a, b, plus: false, unit: "Karten", reason: LESS }; },
    () => { const a = randInt(rng, 250, 480), b = randInt(rng, 45, 190); return { context: "freibad", intro: `Um 15 Uhr sind ${a} Gäste im Freibad. Bis 17 Uhr gehen ${b} Gäste nach Hause, neue kommen nicht.`, question: "Wie viele Gäste sind um 17 Uhr noch da?", a, b, plus: false, unit: "Gäste", reason: `Gäste gehen nach Hause – es werden weniger. Also rechnest du **minus**.` }; },
    () => ({ context: "harz", intro: "Der Brocken im Harz ist 1141 m hoch, der Wurmberg 971 m.", question: "Wie viel Meter höher ist der Brocken?", a: 1141, b: 971, plus: false, unit: "m", reason: DIFF }),
    () => { const a = randInt(rng, 180, 390), b = randInt(rng, 45, 120); return { context: "klassenkasse", intro: `In der Klassenkasse der 5b sind ${a} €. Beim Kuchenverkauf kommen ${b} € dazu.`, question: "Wie viel Geld ist jetzt in der Klassenkasse?", a, b, plus: true, unit: "€", reason: MORE }; },
    () => { const a = randInt(rng, 12, 19) * 10 + randInt(rng, 1, 9), b = randInt(rng, 25, 70); return { context: "zoo", intro: `Im Zoo Hannover kamen am Montag ${a} Schulkinder, am Dienstag ${b} weniger.`, question: "Wie viele Schulkinder kamen am Dienstag?", a, b, plus: false, unit: "Kinder", reason: `Am Dienstag kamen „${b} weniger“ – also rechnest du **minus**.` }; },
  ];
  // Plus- und Minus-Geschichten etwa gleich oft
  const wantPlus = chance(rng, 0.5);
  let story = pick(rng, stories)();
  for (let i = 0; i < 30 && story.plus !== wantPlus; i++) story = pick(rng, stories)();
  return story;
}

function addSubSachaufgaben(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const s = oneStepStory(rng);
    const v = s.plus ? s.a + s.b : s.a - s.b;
    const opWhy = `Lies die Frage noch einmal: „${s.question}“ Wird es am Ende mehr als ${fmt(s.a)} oder weniger – oder ist ein Unterschied gefragt?`;
    const diffStory = /Unterschied|Differenz|differenz/.test(`${s.reason ?? ""} ${s.question}`);
    const minusMsg = diffStory ? "Gefragt ist ein Unterschied – also minus." : "Hier wird es weniger – also minus.";
    return {
      context: s.context,
      intro: [text(s.intro)],
      steps: [step(
        s.question,
        [text(`${fmt(s.a)} `, selText(["+", "−"], s.plus ? "+" : "−", [
          ["+", minusMsg, opWhy, "sw.sach-mehr-weniger-zeichen"],
          ["−", "Hier kommt etwas dazu – also plus.", opWhy, "sw.sach-mehr-weniger-zeichen"],
        ]), ` ${fmt(s.b)} = `, numMin(v, [
          mistake(s.plus ? s.a - s.b : s.a + s.b, s.plus ? "Hier kommt etwas dazu – also plus." : minusMsg, s.plus ? `Du hast ${fmt(s.b)} abgezogen. In der Geschichte kommt aber etwas dazu bzw. wird zusammengezählt.` : `Du hast ${fmt(s.b)} addiert. In der Geschichte wird aber etwas weniger bzw. es ist ein Unterschied gefragt.`, "sw.sach-mehr-weniger-zeichen"),
          ...exprMistakes(E(s.a, s.plus ? "+" : "−", s.b)),
          mistake(s.a, "Rechne die Aufgabe noch aus.", `${fmt(s.a)} ist die Zahl vom Anfang der Geschichte. Gefragt ist das Ergebnis der Rechnung – rechne sie aus.`, "gen.rechenfehler"),
        ]), ` ${s.unit}`)],
        `Kommt zu ${fmt(s.a)} etwas dazu oder geht etwas weg? Oder ist der Abstand zu ${fmt(s.b)} gefragt?`,
        `${fmt(s.a)} ${s.plus ? "+" : "−"} ${fmt(s.b)} = ${fmt(v)} ${s.unit}`,
        [
          line(`Überlege zuerst, welche Rechenart passt. ${s.reason ?? (s.plus ? MORE : LESS)}`),
          line(`Die Rechnung heißt: **${fmt(s.a)} ${s.plus ? "+" : "−"} ${fmt(s.b)}**.`),
          line(`Im Kopf: ${opWay(s.a, s.plus ? "+" : "−", s.b)}.`),
          line(`Antwort: **${fmt(v)} ${s.unit}**.`),
        ],
      )],
    };
  }
  if (level === 2) {
    const name = pick(rng, NAMES);
    const kind = randInt(rng, 0, 7);
    if (kind <= 1) {
      // Tabelle auswerten: Wachstum
      const plant = kind === 0;
      const labels = plant ? ["1. Woche", "2. Woche", "3. Woche", "4. Woche", "5. Woche"] : ["2021", "2022", "2023", "2024", "2025"];
      const start = plant ? randInt(rng, 12, 30) : randInt(rng, 108, 122);
      const gains = shuffle(rng, plant ? [randInt(rng, 8, 12), randInt(rng, 13, 17), randInt(rng, 18, 24), randInt(rng, 25, 31)] : [randInt(rng, 3, 4), 5, 6, randInt(rng, 7, 8)]);
      const ranges = labels.slice(1).map((l, idx) => (plant ? `${idx + 1}. bis ${idx + 2}. Woche` : `${labels[idx]} bis ${l}`));
      const values = [start];
      for (const g of gains) values.push(values[values.length - 1] + g);
      const maxIdx = gains.indexOf(Math.max(...gains)) + 1;
      const i = randInt(rng, 0, 2), j = randInt(rng, i + 2, 4);
      const who = plant ? `${gen(name)} Sonnenblume` : name;
      const from = plant ? `der ${labels[i]}` : labels[i], to = plant ? `der ${labels[j]}` : labels[j];
      const rangeMistakes: OptionMistake[] = ranges.map((r, idx): OptionMistake => [r,
        idx === ranges.length - 1 && idx !== maxIdx - 1 ? "Gefragt ist der größte Zuwachs, nicht die größte Größe." : "Vergleiche die Zuwächse aller Abschnitte.",
        idx === ranges.length - 1 && idx !== maxIdx - 1
          ? `Am Ende ist ${plant ? "die Sonnenblume" : name} natürlich am größten. Gefragt ist aber, in welchem Abschnitt am meisten dazugekommen ist. Berechne für jeden Abschnitt: spätere Größe minus frühere Größe.`
          : `In diesem Abschnitt sind ${gains[idx]} cm dazugekommen (${values[idx + 1]} − ${values[idx]}). Berechne den Zuwachs auch für die anderen Abschnitte und vergleiche.`, "sach.zuwachs"]);
      return {
        context: plant ? "tabelle: sonnenblume" : "tabelle: koerpergroesse",
        intro: [
          text(plant ? `${name} misst jede Woche die Höhe ${FEMALE.has(name) ? "ihrer" : "seiner"} Sonnenblume.` : `${gen(name)} Größe wird jedes Jahr am Türrahmen markiert.`),
          { t: "table", head: [[plant ? "Woche" : "Jahr"], ...labels.map((l): Inline[] => [l])], rows: [[["Größe"], ...values.map((v): Inline[] => [`${v} cm`])]] },
        ],
        steps: [
          step(
            plant ? `Um wie viel Zentimeter ist ${who} von der ${labels[i]} bis zur ${labels[j]} gewachsen?` : `Um wie viel Zentimeter ist ${who} von ${labels[i]} bis ${labels[j]} gewachsen?`,
            [text(`${values[j]} − ${values[i]} = `, num(values[j] - values[i], [
              mistake(values[j] + values[i], "Gesucht ist der Unterschied – rechne minus.", `Du hast die beiden Größen addiert. Wie viel gewachsen ist, ist der Unterschied zwischen später und früher – den berechnest du mit minus.`, "sw.sach-mehr-weniger-zeichen"),
              mistake(gains[j - 1], "Das ist nur der letzte Abschnitt.", `Du hast nur den Zuwachs direkt vor ${to} genommen. Gefragt ist die ganze Zeit von ${from} bis ${to}.`, "sw.sach-teilstrecke"),
              mistake(values[j] - values[i + 1], `Beginne bei ${from}.`, `Du hast den Wert direkt nach ${from} genommen. Rechne mit der Größe in der Spalte ${labels[i]}.`, "sw.sach-start"),
              ...exprMistakes(E(values[j], "−", values[i])).filter((m) => m.value !== values[j] + values[i]),
            ]), " cm")],
            `Lies die Werte für ${labels[i]} und ${labels[j]} aus der Tabelle. Welche Rechnung ergibt den Unterschied?`,
            `${values[j]} cm − ${values[i]} cm = ${values[j] - values[i]} cm`,
            [
              line(`Lies die beiden Werte aus der Tabelle ab: ${labels[i]}: ${values[i]} cm, ${labels[j]}: ${values[j]} cm.`),
              line(`„Um wie viel gewachsen?“ fragt nach dem Unterschied – also **minus**: ${values[j]} − ${values[i]}.`),
              line(values[j] - values[i] < 20 && values[j] > tens(values[j]) && tens(values[j]) > values[i]
                ? `Im Kopf ergänzen: Von ${values[i]} bis ${tens(values[j])} sind es ${tens(values[j]) - values[i]}, bis ${values[j]} noch ${values[j] - tens(values[j])} – zusammen ${values[j] - values[i]}.`
                : `Im Kopf: ${subWay(values[j], values[i])}.`),
              line(`${capital(who)} ist um **${values[j] - values[i]} cm** gewachsen.`),
            ],
          ),
          step(
            plant ? "Wann ist die Sonnenblume am meisten gewachsen?" : `Wann ist ${name} am meisten gewachsen?`,
            [text("Am meisten von ", selText(ranges, ranges[maxIdx - 1], rangeMistakes))],
            `Beginne mit ${values[1]} − ${values[0]}. Rechne so für jeden Abschnitt den Zuwachs.`,
            gains.map((g, idx) => `${ranges[idx]}: +${g} cm`).join("; "),
            [
              line("Berechne für jeden Abschnitt den Zuwachs: spätere Größe minus frühere Größe."),
              line(gains.map((g, idx) => `${ranges[idx]}: ${values[idx + 1]} − ${values[idx]} = ${g} cm`).join("; ") + "."),
              line(`Der größte Zuwachs ist ${gains[maxIdx - 1]} cm – also am meisten von **${ranges[maxIdx - 1]}**.`),
            ],
          ),
        ],
      };
    }
    type TwoStep = { context: string; intro: string; a: number; b: number; c: number; ops: ["+" | "−", "+" | "−"]; first: string; second: string; unit: string };
    const twoStep: (() => TwoStep)[] = [
      () => { const a = randInt(rng, 18, 35), b = randInt(rng, 5, 12), c = randInt(rng, 4, 14); return { context: "bus", intro: `Im Bus sitzen ${a} Fahrgäste. An der Haltestelle steigen ${b} aus und danach ${c} ein.`, a, b, c, ops: ["−", "+"], first: "nach dem Aussteigen:", second: "nach dem Einsteigen:", unit: "Fahrgäste" }; },
      () => { const a = randInt(rng, 720, 880), b = randInt(rng, 81, 99), c = randInt(rng, 81, 99); return { context: "schule", intro: `Die Schule am Mühlenteich hat ${a} Schülerinnen und Schüler. Im Sommer kommen ${b} neue dazu und ${c} verlassen die Schule.`, a, b, c, ops: ["+", "−"], first: "nach den Neuen:", second: "nach den Abgängen:", unit: "Kinder" }; },
      () => { const a = randInt(rng, 18, 45), b = randInt(rng, 10, 25), c = Math.min(randInt(rng, 12, 30), a + b) /* nicht mehr ausgeben, als da ist */; return { context: "taschengeld", intro: `${name} hat ${a} € im Portemonnaie. Zum Geburtstag bekommt ${name} ${b} € und kauft sich dann ein Spiel für ${c} €.`, a, b, c, ops: ["+", "−"], first: "nach dem Geburtstag:", second: "nach dem Einkauf:", unit: "€" }; },
      () => { const a = randInt(rng, 210, 390), b = randInt(rng, 55, 120), c = randInt(rng, 60, 140); return { context: "zug", intro: `Im Zug nach Hannover sitzen ${a} Fahrgäste. In Celle steigen ${b} aus und ${c} ein.`, a, b, c, ops: ["−", "+"], first: "nach dem Aussteigen:", second: "nach dem Einsteigen:", unit: "Fahrgäste" }; },
      () => { const a = randInt(rng, 420, 650), b = randInt(rng, 35, 90), c = randInt(rng, 25, 70); return { context: "buecherei", intro: `In der Stadtbücherei stehen ${a} Kinderbücher im Regal. Am Montag werden ${b} ausgeliehen und ${c} zurückgebracht.`, a, b, c, ops: ["−", "+"], first: "nach dem Ausleihen:", second: "nach dem Zurückbringen:", unit: "Bücher" }; },
      () => { const a = randInt(rng, 25, 60), b = randInt(rng, 14, 38), c = randInt(rng, 8, 20); return { context: "flohmarkt", intro: `${name} hat auf dem Flohmarkt schon ${a} € eingenommen. Dann verkauft ${name} ein altes Fahrrad für ${b} € und kauft sich ein Buch für ${c} €.`, a, b, c, ops: ["+", "−"], first: "nach dem Fahrradverkauf:", second: "nach dem Buchkauf:", unit: "€" }; },
      () => { const a = randInt(rng, 140, 260), b = randInt(rng, 35, 80), c = randInt(rng, 40, 95); return { context: "eisdiele", intro: `Die Eisdiele hat morgens ${a} Waffeln. Bis Mittag werden ${b} verkauft, dann backt der Eismann ${c} neue.`, a, b, c, ops: ["−", "+"], first: "nach dem Verkauf:", second: "nach dem Backen:", unit: "Waffeln" }; },
    ];
    const { context, intro, a, b, c, ops, first, second, unit } = pick(rng, twoStep)();
    const s = { ops };
    const mid = s.ops[0] === "+" ? a + b : a - b;
    const end = s.ops[1] === "+" ? mid + c : mid - c;
    const midGap = num(mid, [
      mistake(s.ops[0] === "+" ? a - b : a + b, "In der ersten Zeile: Wird es mehr oder weniger?", `Im ersten Teil der Geschichte ${s.ops[0] === "+" ? "kommt etwas dazu" : "geht etwas weg"}. Du hast aber ${s.ops[0] === "+" ? "abgezogen" : "addiert"}. Schau auf das Rechenzeichen in der Zeile.`, "sw.sach-mehr-weniger"),
      ...exprMistakes(E(a, s.ops[0], b)),
    ]);
    const moreLess = (op: "+" | "−") => (op === "+" ? "Es kommt etwas dazu – also **plus**" : "Es geht etwas weg – also **minus**");
    return {
      context,
      intro: [text(intro)],
      steps: [step(
        "Rechne in zwei Schritten.",
        [
          text(`${capital(first)} ${fmt(a)} ${s.ops[0]} ${fmt(b)} = `, midGap, ` ${unit}`),
          text(`${capital(second)} `, followOn(num(end, [
            mistake(s.ops[1] === "+" ? mid - c : mid + c, "In der zweiten Zeile: Wird es mehr oder weniger?", `Im zweiten Teil der Geschichte ${s.ops[1] === "+" ? "kommen " + fmt(c) + " dazu" : "gehen " + fmt(c) + " weg"}. Du hast aber ${s.ops[1] === "+" ? "abgezogen" : "addiert"}.`, "sw.sach-mehr-weniger"),
            mistake(s.ops[1] === "+" ? a + c : a - c, "Rechne mit dem Zwischenergebnis weiter.", `Du hast mit ${fmt(a)} gerechnet – das ist der Stand ganz am Anfang. Nach dem ersten Teil hat sich der Stand aber schon verändert. Rechne mit deinem Ergebnis aus der ersten Zeile weiter.`, "kette.start-weiter"),
            ...exprMistakes(E(mid, s.ops[1], c), { hide: [mid] }),
          ]), midGap, (w) => apply(s.ops[1], w, c), "in der ersten Zeile"), ` ${unit}`),
        ],
        `Beginne mit ${fmt(a)} ${s.ops[0]} ${fmt(b)}. Mit diesem Zwischenergebnis rechnest du weiter.`,
        `${fmt(a)} ${s.ops[0]} ${fmt(b)} = ${fmt(mid)}, ${fmt(mid)} ${s.ops[1]} ${fmt(c)} = ${fmt(end)} ${unit}`,
        [
          line(`Die Geschichte hat zwei Teile. Du rechnest sie nacheinander und nimmst das Zwischenergebnis mit.`),
          line(`**${capital(first)}** ${moreLess(s.ops[0])}. ${opWay(a, s.ops[0], b)}.`),
          line(`**${capital(second)}** ${moreLess(s.ops[1])}, und zwar vom Zwischenergebnis aus: ${opWay(mid, s.ops[1], c)}.`),
          line(`Antwort: Am Ende sind es **${fmt(end)} ${unit}**.`),
        ],
      )],
    };
  }
  // Stufe 3: rückwärts rechnen
  const name = pick(rng, NAMES);
  const kinds: (() => { context: string; intro: string; question: string; start: number; ops: [Op, number][]; unit: string })[] = [
    () => { const start = randInt(rng, 15, 45), minus = randInt(rng, 6, 14), plus = randInt(rng, 5, 20); return { context: "rueck: geld", intro: `${name} kauft Kinokarten für ${minus} € und bekommt danach von Oma ${plus} €. Jetzt hat ${name} ${start - minus + plus} €.`, question: `Wie viel Geld hatte ${name} vorher?`, start, ops: [["−", minus], ["+", plus]], unit: "€" }; },
    () => { const start = randInt(rng, 25, 48), minus = randInt(rng, 5, 15), plus = randInt(rng, 3, 12); return { context: "rueck: bus", intro: `An der Haltestelle steigen ${minus} Fahrgäste aus und ${plus} ein. Danach sitzen ${start - minus + plus} Fahrgäste im Bus.`, question: "Wie viele Fahrgäste saßen vorher im Bus?", start, ops: [["−", minus], ["+", plus]], unit: "Fahrgäste" }; },
    () => { const start = randInt(rng, 780, 890), plus = randInt(rng, 85, 99), minus = randInt(rng, 85, 99); return { context: "rueck: schule", intro: `Im Sommer kamen ${plus} neue Kinder an die Schule, ${minus} haben sie verlassen. Jetzt sind es ${start + plus - minus} Kinder.`, question: "Wie viele Kinder waren vorher an der Schule?", start, ops: [["+", plus], ["−", minus]], unit: "Kinder" }; },
    () => { const start = randInt(rng, 40, 90), minus = randInt(rng, 11, 25), plus = randInt(rng, 12, 30); return { context: "rueck: karten", intro: `Beim Tauschen gibt ${name} ${minus} Karten ab und bekommt ${plus} neue. Jetzt hat ${name} ${start - minus + plus} Karten.`, question: `Wie viele Karten hatte ${name} vor dem Tauschen?`, start, ops: [["−", minus], ["+", plus]], unit: "Karten" }; },
    () => { const start = randInt(rng, 35, 60) * 10, up = randInt(rng, 18, 35) * 10, down = randInt(rng, 5, 15) * 10; return { context: "rueck: harz", intro: `Eine Wandergruppe im Harz steigt ${up} m bergauf und danach ${down} m bergab. Jetzt ist sie auf ${start + up - down} m Höhe.`, question: "Auf welcher Höhe ist die Gruppe gestartet?", start, ops: [["+", up], ["−", down]], unit: "m" }; },
    () => { const start = randInt(rng, 20, 60), plus = randInt(rng, 70, 140), minus = randInt(rng, 12, 25); return { context: "rueck: kasse", intro: `Beim Kuchenverkauf nimmt die 5c ${plus} € ein. Für Pappteller gibt sie ${minus} € aus. Am Ende sind ${start + plus - minus} € in der Kasse.`, question: "Wie viel Wechselgeld war am Anfang in der Kasse?", start, ops: [["+", plus], ["−", minus]], unit: "€" }; },
    () => { const start = randInt(rng, 30, 99), minus = randInt(rng, 21, start - 5); return { context: "rueck: raetsel", intro: `${name} sagt: „Ich denke mir eine Zahl und subtrahiere ${minus}. Ich erhalte ${start - minus}.“`, question: `Welche Zahl hat sich ${name} gedacht?`, start, ops: [["−", minus]], unit: "" }; },
    () => { const start = randInt(rng, 20, 80), plus = randInt(rng, 25, 60), minus = randInt(rng, 11, 40); return { context: "rueck: raetsel2", intro: `${name} sagt: „Ich denke mir eine Zahl, addiere ${plus} und subtrahiere dann ${minus}. Ich erhalte ${start + plus - minus}.“`, question: `Welche Zahl hat sich ${name} gedacht?`, start, ops: [["+", plus], ["−", minus]], unit: "" }; },
  ];
  const s = pick(rng, kinds)();
  const end = s.ops.reduce((v, [op, n]) => (op === "+" ? v + n : v - n), s.start);
  const forward = s.ops.reduce((v, [op, n]) => (op === "+" ? v + n : v - n), end);
  const backSteps = [...s.ops].reverse().map(([op, n]) => `${op === "+" ? "−" : "+"} ${n}`);
  const inv = (op: Op): Op => (op === "+" ? "−" : "+");
  const unitText = s.unit ? ` ${s.unit}` : "";
  // Rückwärts-Rechnung als Ausdruck (für typische Rechenfehler)
  const back = [...s.ops].reverse().reduce<Expr>((acc, [op, n]) => E(acc, inv(op), n), end);
  const extra: Mistake[] = [
    mistake(end, "Das ist der Stand am Ende.", `${fmt(end)} ist der Stand nach allen Veränderungen. Gefragt ist, wie es am Anfang war – dafür musst du die Veränderungen rückgängig machen.`, "sw.sach-ende"),
  ];
  if (s.ops.length === 2) {
    const [[op1, n1], [op2, n2]] = s.ops;
    extra.push(mistake(evaluate(E(end, inv(op2), n2)), "Mache beide Veränderungen rückgängig.", `Du hast nur ${op2} ${n2} rückgängig gemacht. Auch ${op1} ${n1} musst du noch umkehren.`, "sw.sach-rueckwaerts"));
    extra.push(mistake(evaluate(E(end, inv(op1), n1)), "Mache beide Veränderungen rückgängig.", `Du hast nur ${op1} ${n1} rückgängig gemacht. Auch ${op2} ${n2} musst du noch umkehren.`, "sw.sach-rueckwaerts"));
    extra.push(mistake(evaluate(E(E(end, op2, n2), inv(op1), n1)), "Kehre jede Rechnung um.", `Beim Rückwärtsrechnen wird aus plus minus und aus minus plus – bei jeder Veränderung. Bei ${op2} ${n2} hast du das Rechenzeichen nicht umgedreht.`, "sw.sach-rueckwaerts"));
  }
  // Wanderung im Harz: Höhenprofil (maßstäblich in den Höhenunterschieden) mit Anstieg, Abstieg und Endhöhe – die Starthöhe
  // ist gesucht und steht nicht im Bild (nur „?“); der Lösungsweg zeigt das Profil mit allen Höhen.
  const profile = (solved: boolean): Content | null => {
    if (s.context !== "rueck: harz") return null;
    const [[, up], [, down]] = s.ops;
    const heights = [0.1, 0.9, 0.1 + (0.8 * (up - down)) / up];
    const sk = heightProfile({ heights, names: ["Start", solved ? "Gipfel" : undefined, "jetzt"],
      values: [solved ? `${fmt(s.start)} m` : "?", solved ? `${fmt(s.start + up)} m` : undefined, `${fmt(end)} m`],
      dims: [{ from: 0, to: 1, label: `${up} m` }, { from: 1, to: 2, label: `${down} m` }] });
    // „jetzt …“ rechts unter den Punkt, weg von der Pfeilspitze des Abstiegs (der endet am Punkt) und vom Maß „… m“ links daneben
    return { ...sk, items: sk.items.map((it) => (it.k === "mark" && it.label?.startsWith("jetzt") ? { ...it, place: "se" as const } : it)) };
  };
  const sketchTask = profile(false), sketchSolved = profile(true);
  return {
    context: s.context,
    intro: [text(s.intro)],
    steps: [step(
      s.question,
      [...(sketchTask ? [keyless(sketchTask)] : []), text("Am Anfang: ", numMin(s.start, [
        mistake(forward, "Rechne rückwärts und kehre jede Rechnung um.", `Du hast die Veränderungen noch einmal ausgeführt, statt sie rückgängig zu machen. Beim Rückwärtsrechnen fängst du beim Ende an und drehst jedes Rechenzeichen um.`, "sw.sach-rueckwaerts"),
        ...extra,
        ...exprMistakes(back).filter((m) => m.message !== "Das ist erst ein Zwischenergebnis."),
      ]), s.unit ? ` ${s.unit}` : "")],
      `Starte bei ${fmt(end)} und mache die letzte Veränderung rückgängig.`,
      `${fmt(end)} ${backSteps.join(" ")} = ${fmt(s.start)}${s.unit ? " " + s.unit : ""}`,
      (() => {
        const out = [line(`Rechne **rückwärts**: Fange beim Ende an (${fmt(end)}${unitText}) und mache die Veränderungen in umgekehrter Reihenfolge rückgängig. Aus plus wird minus, aus minus wird plus.`)];
        let cur = end;
        [...s.ops].reverse().forEach(([op, n], k) => {
          const next = op === "+" ? cur - n : cur + n;
          const said = s.ops.length === 1 ? `Es wurde ${op} ${n} gerechnet.` : k === 0 ? `Zuletzt kam ${op} ${n}.` : `Davor kam ${op} ${n}.`;
          out.push(line(`${said} Umkehren: ${opWay(cur, inv(op), n)}.`));
          cur = next;
        });
        out.push(line(`Probe vorwärts: ${fmt(s.start)} ${s.ops.map(([op, n]) => `${op} ${n}`).join(" ")} = ${fmt(end)} – stimmt. Am Anfang: **${fmt(s.start)}${unitText}**.`));
        if (sketchSolved) out[out.length - 1] = { ...out[out.length - 1], show: [sketchSolved] };
        return out;
      })(),
    )],
  };
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ===========================================================================
// 2.2 Multiplizieren und Dividieren

// kopf-mult-wiederholte-addition ----------------------------------------------------

/** Rechenweg für n · s im Kopf (zweistellig: Zehner und Einer getrennt) */
function multWay(n: number, s: number): string {
  if (s < 10 || s % 10 === 0) return `${n} · ${s} = ${fmt(n * s)}`;
  return `${n} · ${tens(s)} = ${n * tens(s)} und ${n} · ${ones(s)} = ${n * ones(s)}, zusammen ${fmt(n * s)}`;
}

function wiederholteAddition(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const s = level === 1 ? randInt(rng, 2, 12) : randNot(rng, 11, 39, 10);
    const n = level === 1 ? randInt(rng, 3, 12) : randInt(rng, 3, 9);
    const sumText = Array.from({ length: n }, () => String(s)).join(" + ");
    const countWhy = "Zähle die Summanden noch einmal – am besten mit dem Finger: Jede Zahl zwischen den Pluszeichen ist ein Summand.";
    return {
      steps: [step(
        "Schreibe die Summe als Produkt und berechne.",
        [text(`${sumText} = `, num(n, [
          mistake(n - 1, "Zähle die Summanden noch einmal genau.", countWhy + " Vielleicht hast du die Pluszeichen gezählt – es gibt immer ein Pluszeichen weniger als Summanden.", "zaehl.summanden"),
          mistake(n + 1, "Zähle die Summanden noch einmal genau.", countWhy + " Vielleicht hast du eine Zahl doppelt gezählt.", "zaehl.summanden"),
          mistake(s * n, "Hier ist gefragt, wie oft die Zahl addiert wird.", `In das erste Feld gehört die Anzahl der Summanden – wie oft die ${s} vorkommt. Das Ergebnis kommt erst ins letzte Feld.`, "wa.rollen"),
          mistake(s !== n ? s : NaN, "Vorne steht, wie oft die Zahl vorkommt.", `${s} ist der Summand selbst – er steht schon hinter dem Malzeichen. Vorne steht, wie oft du ihn addierst.`, "wa.rollen"),
        ]), ` · ${s} = `, num(n * s, [
          mistake((n - 1) * s, `Das sind ${n - 1}-mal ${s}. Wie viele Summanden sind es?`, `Du hast einmal ${s} zu wenig gerechnet. Zähle die Summanden noch einmal – jede ${s} zählt.`, "zaehl.summanden"),
          mistake((n + 1) * s, `Das sind ${n + 1}-mal ${s}. Wie viele Summanden sind es?`, `Du hast einmal ${s} zu viel gerechnet. Zähle die Summanden noch einmal – jede ${s} zählt nur einmal.`, "zaehl.summanden"),
          mistake(n + s, "Es heißt „mal“, nicht „plus“.", `Du hast ${n} + ${s} gerechnet. ${n} · ${s} bedeutet aber: ${n}-mal die ${s} zusammenzählen.`, "wa.plus-mal"),
        ]))],
        `In der Summe steht ${s} mehrfach. Zähle, wie oft sie zwischen den Pluszeichen vorkommt.`,
        `${n}-mal die ${s}: ${n} · ${s} = ${n * s}`,
        [
          line(`Zähle die Summanden: Die Zahl ${s} kommt **${n}-mal** vor.`),
          line(`${n}-mal die ${s} addieren schreibt man kurz als Produkt: **${n} · ${s}**.`),
          line(level === 1 ? `Einmaleins: ${n} · ${s} = ${n * s}. (Das ist schneller als ${sumText.split(" + ").slice(0, 3).join(" + ")} + … auszurechnen.)` : `Rechne im Kopf: ${multWay(n, s)}.`),
          line(`Ergebnis: ${sumText} = ${n} · ${s} = **${n * s}**.`),
        ],
      )],
    };
  }
  if (chance(rng, 0.5)) {
    // Anzahl der Summanden aus dem Wert bestimmen
    const s = pick(rng, [12, 15, 16, 20, 25, 30, 40, 50, 75, 125]);
    const n = randInt(rng, 4, s >= 75 ? 8 : 12);
    const v = s * n;
    const multiples = Array.from({ length: n }, (_, k) => fmt(s * (k + 1)));
    return {
      intro: [text("Eine Summe besteht nur aus gleichen Summanden: ", { bold: `${s} + ${s} + ${s} + … + ${s} = ${fmt(v)}` })],
      steps: [step(
        "Wie viele Summanden hat die Summe? Schreibe als Produkt.",
        [text(`${fmt(v)} = `, numMin(n, [
          mistake(n + 1, "Prüfe: Multipliziere deine Anzahl mit " + s + ".", `Rechne deine Zahl mal den Summanden – dann siehst du, dass du über ${fmt(v)} hinauskommst. Zähle in ${s === n ? "Summanden" : s + "er"}-Schritten genau bis ${fmt(v)}.`, "wa.probe"),
          mistake(n - 1, "Prüfe: Multipliziere deine Anzahl mit " + s + ".", `Rechne deine Zahl mal den Summanden – dann siehst du, dass du noch nicht bei ${fmt(v)} ankommst. Zähle in ${s === n ? "Summanden" : s + "er"}-Schritten genau bis ${fmt(v)}.`, "wa.probe"),
          mistake(s, "Gesucht ist die Anzahl der Summanden.", `${s} ist der Summand selbst – er steht schon hinter dem Malzeichen. Gesucht ist, wie oft er vorkommt.`, "wa.wert-summe"),
          mistake(v, "Das ist der Wert der Summe.", `${fmt(v)} steht schon vorne. In das Feld gehört, wie oft der Summand vorkommt.`, "wa.wert-summe"),
          mistake(n + 1 === s || n === s ? n + 2 : NaN, "Prüfe: Multipliziere deine Anzahl mit " + s + ".", `Rechne deine Zahl mal den Summanden – dann siehst du, dass du über ${fmt(v)} hinauskommst. Zähle in ${s === n ? "Summanden" : s + "er"}-Schritten genau bis ${fmt(v)}.`, "wa.probe"),
          mistake(s % 10 === 0 && s > 10 ? v / 10 : NaN, "Teile beide Zahlen durch 10.", `Wenn du bei ${fmt(v)} eine Null streichst, musst du sie auch bei ${s} streichen. Du hast nur bei ${fmt(v)} eine Null weggelassen.`, "wa.zehner"),
        ]), ` · ${s}`)],
        `Teile ${fmt(v)} durch ${s}. Zähle in ${s}er-Schritten zur Kontrolle.`,
        `${fmt(v)} : ${s} = ${n}, also ${n} Summanden.`,
        [
          line(`Jeder Summand ist ${s}. Gesucht ist, **wie oft ${s} vorkommt**, bis ${fmt(v)} erreicht ist – also ${fmt(v)} : ${s}.`),
          line(`Zähle in ${s}er-Schritten: ${multiples.join(", ")}.`),
          line(`Das sind ${n} Schritte. Also ${fmt(v)} = **${n}** · ${s}.`),
        ],
      )],
    };
  }
  const s = randNot(rng, 12, 48, 10);
  const n = pick(rng, [10, 10, 20]);
  const k = pick(rng, [-1, 1]);
  const known = n * s;
  const v = (n + k) * s;
  return {
    intro: [text("Du weißt: ", { bold: `${n} · ${s} = ${fmt(known)}` }, `, also ${n}-mal der Summand ${s}.`)],
    steps: [step(
      `Berechne ${n + k} · ${s} mit diesem Wissen.`,
      [text(`${n + k} · ${s} = ${fmt(known)} ${k > 0 ? "+" : "−"} `, num(s, [
        mistake(1, `Es kommt ein ganzer Summand ${k > 0 ? "dazu" : "weg"}, nicht 1.`, `Im Vergleich zum bekannten Produkt ist es ein Summand ${k > 0 ? "mehr" : "weniger"}. Jeder Summand ist so groß wie der zweite Faktor – nicht 1.`, "wa.veraenderung"),
        mistake(n + k, "Hier steht, wie viel dazukommt oder wegfällt.", `${n + k} ist die Anzahl der Summanden. In dieses Feld gehört der eine Summand, der ${k > 0 ? "dazukommt" : "wegfällt"}.`, "wa.veraenderung"),
        mistake(n, "Hier steht, wie viel dazukommt oder wegfällt.", `${n} ist die Anzahl der Summanden im bekannten Produkt. In dieses Feld gehört der eine Summand, der ${k > 0 ? "dazukommt" : "wegfällt"}.`, "wa.veraenderung"),
      ]), " = ", num(v, [
        mistake(known + k, `Es kommt ein ganzer Summand ${s} ${k > 0 ? "dazu" : "weg"}, nicht 1.`, `Du hast nur 1 ${k > 0 ? "addiert" : "abgezogen"}. Es ${k > 0 ? "kommt" : "fällt"} aber ein ganzer Summand ${k > 0 ? "dazu" : "weg"} – also die ${s}.`, "wa.veraenderung"),
        mistake(known - k * s, k > 0 ? "Ein Summand mehr – das Ergebnis wird größer." : "Ein Summand weniger – das Ergebnis wird kleiner.", k > 0 ? `${n + k}-mal ist mehr als ${n}-mal. Du hast den Summanden aber abgezogen – er muss dazu.` : `${n + k}-mal ist weniger als ${n}-mal. Du hast den Summanden aber addiert – er muss weg.`, "wa.veraenderung"),
        mistake(known, "Das ist noch das alte Produkt.", `${fmt(known)} ist ${n} · ${s}. Gefragt ist ${n + k} · ${s} – da ${k > 0 ? "kommt" : "fällt"} noch ein Summand ${k > 0 ? "dazu" : "weg"}.`, "wa.altes-produkt"),
        ...exprMistakes(E(known, k > 0 ? "+" : "−", s)).filter((m) => m.message !== "Schau genau auf das Rechenzeichen."),
      ]))],
      `${n + k} · ${s} hat einen Summanden ${k > 0 ? "mehr" : "weniger"} als ${n} · ${s}.`,
      `${n + k} · ${s} = ${fmt(known)} ${k > 0 ? "+" : "−"} ${s} = ${fmt((n + k) * s)}`,
      [
        line(`${n + k} · ${s} bedeutet: ${n + k}-mal die ${s}. Das ist **ein Summand ${k > 0 ? "mehr" : "weniger"}** als bei ${n} · ${s}.`),
        line(`Du weißt schon: ${n} · ${s} = ${fmt(known)}. Dazu ${k > 0 ? "kommt noch einmal" : "fällt einmal"} die ${s} ${k > 0 ? "" : "weg"}.`.replace("  ", " ").replace(" .", ".")),
        line(`${fmt(known)} ${k > 0 ? "+" : "−"} ${s}: ${k > 0 ? addWay(known, s) : subWay(known, s)}.`),
        line(`Also ${n + k} · ${s} = **${fmt(v)}**.`),
      ],
    )],
  };
}

// kopf-mult-zerlegen und kopf-div-zerlegen ------------------------------------------
// Freie Eingabe wie bei kopf-add-zerlegen (freeTask): Das Kind schreibt seinen Rechenweg Zeile für Zeile auf, jede Zeile muss
// denselben Wert haben wie die Aufgabe. Die Musterlösung zeigt den bequemen Weg (andere Wege gelten auch).
//   mult 1: Zehner und Einer getrennt malnehmen; 2: Faktor nahe an einer runden Zahl, mit Ausgleich; 3: Faktor um 1 neben einer
//   Zehnerzahl, mal zweistellig (Stufe 1 bis 3 mit mindestens einer Zwischenzeile).
//   div 1: Dividend in zwei gut teilbare Teile; 2: Dividend dreistellig, Summe oder Differenz; 3: zweistelliger Divisor
//   (mit Zehnerzahlen darf das Ergebnis gleich folgen, sonst mindestens eine Zwischenzeile).

/** a · Zehner-/Hunderterzahl: erst ohne Nullen, dann Nullen anhängen */
function roundMultWay(a: number, t: number): string {
  let z = 1;
  while (t % (z * 10) === 0) z *= 10;
  if (z === 1) return `${a} · ${fmt(t)} = ${fmt(a * t)}`;
  if (t === z) return `Mal ${fmt(t)} heißt: ${z === 10 ? "eine Null" : z === 100 ? "zwei Nullen" : "drei Nullen"} anhängen, also ${a} · ${fmt(t)} = ${fmt(a * t)}`;
  return `${a} · ${t / z} = ${a * t / z}, mit ${z === 10 ? "einer Null" : z === 100 ? "zwei Nullen" : "drei Nullen"} dahinter: ${a} · ${fmt(t)} = ${fmt(a * t)}`;
}

/** Rechnung x · t mit runder Zahl t: erst ohne Nullen, dann mit (in der Reihenfolge der Aufgabe) */
function roundMult(x: number, t: number, tFirst = false): string[] {
  let z = 1;
  while (t % (z * 10) === 0) z *= 10;
  const prod = (u: number) => (tFirst ? `${u} · ${x}` : `${x} · ${u}`);
  if (z === 1 || t === z) return [`${prod(t)} = ${x * t}`];
  return [`${prod(t / z)} = ${x * t / z}`, `${prod(t)} = ${x * t}`];
}

function multZerlegen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 3, 9);
    const b = randNot(rng, 12, a <= 5 ? 69 : 39, 10);
    const bt = tens(b), bo = ones(b);
    const left = chance(rng, 0.6);
    const prod = (x: number, y: number) => (left ? `${x} · ${y}` : `${y} · ${x}`);
    return {
      steps: [freeTask(prod(a, b), a * b, 0, null, {
        lines: [`${prod(a, bt)} + ${prod(a, bo)}`, `${a * bt} + ${a * bo}`, `${a * b}`],
        hint: `Was fällt dir an der ${b} auf? Aus welchen Teilen besteht sie?`,
        retry: `Du kannst zuerst die Zehner von ${b} mit ${a} malnehmen. Das ist die Rechnung ${prod(a, bt)}.`,
        worked: [
          wl(`Zerlege ${b} in Zehner und Einer.`, [`${b} = ${bt} + ${bo}`]),
          wl(`Multipliziere zuerst die Zehner mit ${a}. Rechne erst ohne die Null, dann mit der Null dahinter.`, roundMult(a, bt, !left)),
          wl(`Multipliziere dann die Einer mit ${a}.`, [`${prod(a, bo)} = ${a * bo}`]),
          wl("Zähle die Teilergebnisse zusammen.", [`${a * bt} + ${a * bo} = ${a * b}`]),
        ],
      })],
    };
  }
  if (level === 2) {
    const big = chance(rng, 0.3);
    const T = big ? pick(rng, [100, 200, 300]) : randInt(rng, 2, 9) * 10;
    const d = big ? randInt(rng, 1, 3) : randInt(rng, 1, 2);
    const f = T - d;
    const a = big ? randInt(rng, 2, 6) : randInt(rng, 3, 9);
    const fFirst = chance(rng, 0.5);
    const prod = (x: number, y: number) => (fFirst ? `${x} · ${y}` : `${y} · ${x}`);
    return {
      steps: [freeTask(prod(f, a), f * a, 0, null, {
        lines: [`${prod(T, a)} − ${prod(d, a)}`, `${T * a} − ${d * a}`, `${f * a}`],
        hint: `Was fällt dir an der ${f} auf? Welche volle ${big ? "Hunderterzahl" : "Zehnerzahl"} liegt ganz in der Nähe?`,
        retry: `Du kannst zuerst mit der vollen ${big ? "Hunderterzahl" : "Zehnerzahl"} rechnen. Das ist die Rechnung ${prod(T, a)}.`,
        worked: [
          line(`${f} liegt knapp unter ${T}. Mit der runden Zahl rechnet es sich leichter.`),
          wl("Rechne zuerst mit der runden Zahl.", roundMult(a, T, fFirst)),
          wl(`Dabei hast du ${d}-mal die ${a} zu viel genommen. Das ist das Zuviel.`, [`${prod(d, a)} = ${d * a}`]),
          wl("Ziehe das Zuviel ab.", [`${T * a} − ${d * a} = ${f * a}`]),
        ],
      })],
    };
  }
  // Stufe 3: Faktor um 1 neben einer Zehnerzahl, mal zweistellig
  const T = randInt(rng, 2, 9) * 10;
  const up = chance(rng, 0.6);
  const f = up ? T - 1 : T + 1;
  const o = randNot(rng, 11, 24, 10);
  const sign = up ? "−" : "+";
  const v = f * o;
  return {
    steps: [freeTask(`${f} · ${o}`, v, 0, null, {
      lines: [`${T} · ${o} ${sign} ${o}`, `${T * o} ${sign} ${o}`, `${v}`],
      hint: `Was fällt dir an der ${f} auf? Welche volle Zehnerzahl liegt ganz in der Nähe?`,
      retry: `Du kannst zuerst mit der vollen Zehnerzahl rechnen. Das ist die Rechnung ${T} · ${o}.`,
      worked: [
        line(`${f} liegt ganz nah bei ${T}. Der Unterschied ist 1.`),
        wl("Rechne zuerst mit der runden Zahl.", [`${T / 10} · ${o} = ${(T / 10) * o}`, `${T} · ${o} = ${T * o}`]),
        wl(up ? `Dabei hast du die ${o} einmal zu viel genommen. Sie muss wieder weg.` : `Dabei hast du die ${o} einmal zu wenig genommen. Sie kommt noch dazu.`, [`${T * o} ${sign} ${o} = ${v}`]),
      ],
    })],
  };
}

// kopf-div-zerlegen ------------------------------------------------------------

function divZerlegen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let d = 0, q = 0;
    do { d = randInt(rng, 2, 9); q = randNot(rng, 11, 79, 10); } while (d * q > 199 || d * q < 33);
    const qt = tens(q), qo = ones(q), n = d * q;
    return {
      steps: [freeTask(`${n} : ${d}`, q, 0, null, {
        lines: [`${d * qt} : ${d} + ${d * qo} : ${d}`, `${qt} + ${qo}`, `${q}`],
        hint: `Was fällt dir an der ${n} auf? Lässt sie sich in zwei Teile zerlegen, die du leicht durch ${d} teilst?`,
        retry: `Du kannst ${n} in ${d * qt} und ${d * qo} zerlegen. Dann teilst du beide Teile durch ${d}.`,
        worked: [
          wl(`Zerlege ${n} so, dass sich beide Teile leicht durch ${d} teilen lassen.`, [`${n} = ${d * qt} + ${d * qo}`]),
          wl("Teile den ersten Teil.", [`${d * qt} : ${d} = ${qt}`]),
          wl("Teile den zweiten Teil.", [`${d * qo} : ${d} = ${qo}`]),
          wl("Zähle die Teilergebnisse zusammen. Zur Probe rechnest du rückwärts.", [`${qt} + ${qo} = ${q}`, `${q} · ${d} = ${n}`]),
        ],
      })],
    };
  }
  if (level === 2) {
    let d = 0, q = 0;
    do { d = randInt(rng, 3, 9); q = randNot(rng, 12, 49, 10); } while (d * q < 100 || d * q > 400);
    const n = d * q;
    const diff = ones(q) >= 7;
    const p1 = diff ? d * (tens(q) + 10) : d * tens(q);
    const p2 = Math.abs(n - p1);
    const op = diff ? "−" : "+";
    return {
      steps: [freeTask(`${n} : ${d}`, q, 0, null, {
        lines: [`${p1} : ${d} ${op} ${p2} : ${d}`, `${p1 / d} ${op} ${p2 / d}`, `${q}`],
        hint: `Welche Zahl in der Nähe von ${n} lässt sich leicht durch ${d} teilen?`,
        retry: `Du kannst ${n} als ${p1} ${op} ${p2} schreiben. Dann teilst du beide Teile durch ${d}.`,
        worked: [
          wl(`Suche eine Zahl in der Nähe von ${n}, die sich leicht durch ${d} teilen lässt.`, [`${p1} = ${p1 / d} · ${d}`]),
          wl(diff ? `${n} liegt knapp unter ${p1}.` : `${n} liegt knapp über ${p1}.`, [`${n} = ${p1} ${op} ${p2}`]),
          wl(`Teile beide Teile durch ${d}.`, [`${p1} : ${d} = ${p1 / d}`, `${p2} : ${d} = ${p2 / d}`]),
          wl("Verbinde die Teilergebnisse. Zur Probe rechnest du rückwärts.", [`${p1 / d} ${op} ${p2 / d} = ${q}`, `${q} · ${d} = ${n}`]),
        ],
      })],
    };
  }
  // Stufe 3: zweistelliger Divisor
  if (chance(rng, 0.2)) {
    const d = randInt(rng, 2, 9) * 10, q = randInt(rng, 3, 9);
    const n = d * q;
    return {
      steps: [freeTask(`${n} : ${d}`, q, 0, null, {
        lines: [`${n / 10} : ${d / 10}`, `${q}`],
        hint: `Was fällt dir an den Endziffern von ${n} und ${d} auf?`,
        retry: `Du kannst bei beiden Zahlen eine Null streichen. Das ist die Aufgabe ${n / 10} : ${d / 10}.`,
        worked: [
          wl(`Beide Zahlen enden auf 0. ${n} sind ${n / 10} Zehner, ${d} sind ${d / 10} Zehner. Streiche bei beiden eine Null. Das Ergebnis bleibt gleich.`, [`${n} : ${d} = ${n / 10} : ${d / 10}`]),
          wl("Rechne mit dem Einmaleins.", [`${n / 10} : ${d / 10} = ${q}`, `${q} · ${d / 10} = ${n / 10}`]),
        ],
      })],
    };
  }
  let d = 0, q = 0;
  do { d = randNot(rng, 11, 25, 10); q = pick(rng, [11, 12, 13, 14, 15, 18, 19, 21, 22, 29]); } while (d * q > 480);
  const n = d * q;
  const diff = ones(q) === 9 || ones(q) === 8;
  const p1 = diff ? d * (tens(q) + 10) : d * tens(q);
  const p2 = Math.abs(n - p1);
  const op = diff ? "−" : "+";
  return {
    steps: [freeTask(`${n} : ${d}`, q, 0, null, {
      lines: [`${p1} : ${d} ${op} ${p2} : ${d}`, `${p1 / d} ${op} ${p2 / d}`, `${q}`],
      hint: `Welche Zahl in der Nähe von ${n} lässt sich leicht durch ${d} teilen?`,
      retry: `Du kannst ${n} als ${p1} ${op} ${p2} schreiben. Dann teilst du beide Teile durch ${d}.`,
      worked: [
        wl(`Suche eine Zahl in der Nähe von ${n}, die sich leicht durch ${d} teilen lässt.`, [`${p1} = ${p1 / d} · ${d}`]),
        wl(diff ? `${n} liegt knapp unter ${p1}. Auch ${p2} lässt sich durch ${d} teilen.` : `${n} liegt über ${p1}. Auch ${p2} lässt sich durch ${d} teilen.`, [`${n} = ${p1} ${op} ${p2}`, `${p2} = ${p2 / d} · ${d}`]),
        wl(`Teile beide Teile durch ${d}.`, [`${p1} : ${d} = ${p1 / d}`, `${p2} : ${d} = ${p2 / d}`, `${p1 / d} ${op} ${p2 / d} = ${q}`]),
        wl("Mache die Probe.", [`${q} · ${d} = ${n}`]),
      ],
    })],
  };
}

// kopf-fachbegriffe-mult-div ------------------------------------------------------

const MULT_DIV_TERMS = ["Faktor", "Dividend", "Divisor", "Wert des Produkts", "Wert des Quotienten"];

/** Fehlerhinweise für die Fachbegriff-Auswahl (Multiplikation/Division) je richtiger Rolle */
function multDivRoleMistakes(role: string, n: number): OptionMistake[] {
  const all: Record<string, OptionMistake[]> = {
    Faktor: [
      ["Wert des Produkts", "Das Ergebnis heißt Wert des Produkts.", `${n} wird multipliziert – es ist eine der Zahlen, die malgenommen werden. Nur das Ergebnis heißt Wert des Produkts.`],
      ["Dividend", "Dividend gibt es nur bei der Division.", "Dividend und Divisor sind Wörter für Geteiltaufgaben. In einer Malaufgabe heißen die Zahlen, die multipliziert werden, anders."],
      ["Divisor", "Divisor gibt es nur bei der Division.", "Dividend und Divisor sind Wörter für Geteiltaufgaben. In einer Malaufgabe heißen die Zahlen, die multipliziert werden, anders."],
    ],
    "Wert des Produkts": [
      ["Faktor", "Faktoren sind die Zahlen, die multipliziert werden.", `${n} steht hinter dem Gleichheitszeichen – es ist das Ergebnis der Multiplikation.`],
      ["Wert des Quotienten", "Quotient gehört zur Division.", "Hier wird multipliziert, nicht dividiert. Das Ergebnis einer Malaufgabe hat einen anderen Namen."],
    ],
    Dividend: [
      ["Divisor", "Der Divisor ist die Zahl, durch die geteilt wird.", `${n} steht vorne – diese Zahl wird geteilt. Der Divisor steht hinter dem Geteiltzeichen.`],
      ["Faktor", "Faktor gibt es nur bei der Multiplikation.", "Faktoren sind die Zahlen einer Malaufgabe. Hier wird dividiert – die Zahlen haben deshalb andere Namen."],
      ["Wert des Quotienten", "Das Ergebnis steht hinter dem Gleichheitszeichen.", `${n} steht ganz vorne in der Rechnung, nicht hinter dem Gleichheitszeichen.`],
    ],
    Divisor: [
      ["Dividend", "Der Dividend steht vorne.", `${n} steht hinter dem Geteiltzeichen – durch diese Zahl wird geteilt. Der Dividend ist die Zahl vorne, die geteilt wird.`],
      ["Faktor", "Faktor gibt es nur bei der Multiplikation.", "Faktoren sind die Zahlen einer Malaufgabe. Hier wird dividiert – die Zahlen haben deshalb andere Namen."],
      ["Wert des Quotienten", "Das Ergebnis steht hinter dem Gleichheitszeichen.", `${n} steht vor dem Gleichheitszeichen – durch diese Zahl wird geteilt.`],
    ],
    "Wert des Quotienten": [
      ["Divisor", "Der Divisor steht hinter dem Geteiltzeichen.", `${n} steht hinter dem Gleichheitszeichen – es ist das Ergebnis der Division.`],
      ["Wert des Produkts", "Produkt gehört zur Multiplikation.", "Hier wird dividiert, nicht multipliziert. Das Ergebnis einer Geteiltaufgabe hat einen anderen Namen."],
      ["Dividend", "Der Dividend steht vorne.", `${n} ist das Ergebnis und steht hinter dem Gleichheitszeichen. Der Dividend ist die Zahl ganz vorne.`],
    ],
  };
  return all[role] ?? [];
}

function fachbegriffeMultDiv(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const isProd = chance(rng, 0.5);
    const a = randInt(rng, 3, 12), b = randInt(rng, 4, 15);
    if (a === b || a * b === a || a * b === b) return fachbegriffeMultDiv(1, rng);
    const [x, y, z] = isProd ? [a, b, a * b] : [a * b, b, a];
    if (new Set([x, y, z]).size < 3) return fachbegriffeMultDiv(1, rng);
    const roles = isProd ? ["Faktor", "Faktor", "Wert des Produkts"] : ["Dividend", "Divisor", "Wert des Quotienten"];
    const eq = isProd ? `${x} · ${y} = ${z}` : `${x} : ${y} = ${z}`;
    const order = shuffle(rng, [0, 1, 2]);
    const values = [x, y, z];
    return {
      intro: [text({ bold: eq })],
      steps: [step(
        "Wie heißen die Teile der Rechnung?",
        [
          text(`${isProd ? `${x} · ${y}` : `${x} : ${y}`} ist ein `, selText(["Produkt", "Quotient"], isProd ? "Produkt" : "Quotient", isProd
            ? [["Quotient", "Ein Quotient ist eine Geteiltaufgabe.", "Schau auf das Rechenzeichen: Hier steht ein Malpunkt. Eine Malaufgabe hat einen anderen Namen als eine Geteiltaufgabe.", "fach.wort-produkt"]]
            : [["Produkt", "Ein Produkt ist eine Malaufgabe.", "Schau auf das Rechenzeichen: Hier steht ein Geteiltzeichen. Eine Geteiltaufgabe hat einen anderen Namen als eine Malaufgabe.", "fach.wort-produkt"]]), "."),
          { t: "table", head: [["Zahl"], ["Fachbegriff"]], rows: order.map((i): Inline[][] => [[String(values[i])], [selText(MULT_DIV_TERMS, roles[i], multDivRoleMistakes(roles[i], values[i]).map(([o, m, w]): OptionMistake => [o, m.startsWith(String(values[i])) ? m : `Bei ${values[i]}: ${m}`, w, "fach.rolle"]))]]) },
        ],
        isProd ? `Schau auf ${x} · ${y}. Welcher Fachbegriff gehört zu welcher Stelle?` : `Schau auf ${x} : ${y}. Welcher Fachbegriff gehört zu welcher Stelle?`,
        isProd ? `${x} und ${y} sind Faktoren, ${z} ist der Wert des Produkts.` : `${x} ist der Dividend, ${y} der Divisor, ${z} der Wert des Quotienten.`,
        isProd
          ? [
            line(`Schau zuerst auf das Rechenzeichen: In **${eq}** steht **·**. Eine Malaufgabe heißt **Produkt**.`),
            line(`Die Zahlen, die multipliziert werden, heißen **Faktoren**: ${x} und ${y} sind beide Faktoren.`),
            line(`Das Ergebnis hinter dem Gleichheitszeichen heißt **Wert des Produkts**: ${z}.`),
          ]
          : [
            line(`Schau zuerst auf das Rechenzeichen: In **${eq}** steht **:**. Eine Geteiltaufgabe heißt **Quotient**.`),
            line(`Die Zahl vorne, die geteilt wird, heißt **Dividend**: ${x}.`),
            line(`Die Zahl, durch die geteilt wird, heißt **Divisor**: ${y}.`),
            line(`Das Ergebnis hinter dem Gleichheitszeichen heißt **Wert des Quotienten**: ${z}.`),
          ],
      )],
    };
  }
  if (level === 2) {
    if (chance(rng, 0.65)) {
      const d = randInt(rng, 3, 15), q = randInt(rng, 3, 12), D = d * q;
      if (d === q) return fachbegriffeMultDiv(2, rng);
      const kind = randInt(rng, 0, 2);
      const say = [
        `Der Dividend ist ${D}, der Divisor ist ${d}.`,
        `Der Divisor ist ${d}, der Wert des Quotienten ist ${q}.`,
        `Der Dividend ist ${D}, der Wert des Quotienten ist ${q}.`,
      ][kind];
      const swapMsg = "Achte auf die Reihenfolge: Dividend : Divisor = Wert des Quotienten.";
      const swapWhy = (here: string) => `An diese Stelle gehört der ${here}. Die Reihenfolge ist immer: vorne der Dividend, hinter dem Geteiltzeichen der Divisor, hinter dem Gleichheitszeichen der Wert des Quotienten.`;
      const missing = ["Wert des Quotienten", "Dividend", "Divisor"][kind];
      return {
        intro: [text({ bold: say })],
        steps: [step(
          "Setze die Zahlen richtig in die Divisionsaufgabe ein.",
          [text(
            num(D, [mistake(d, swapMsg, swapWhy("Dividend"), "fach.vertauscht"), mistake(q, swapMsg, swapWhy("Dividend"), "fach.vertauscht"), ...(kind === 1 ? [mistake(d + q, "Der Dividend ist das Produkt.", `Den fehlenden Dividenden bekommst du mit der Umkehraufgabe: Wert des Quotienten mal Divisor. Du hast addiert.`, "fach.vertauscht")] : [])]),
            " : ",
            num(d, [mistake(D, swapMsg, swapWhy("Divisor"), "fach.vertauscht"), mistake(q, swapMsg, swapWhy("Divisor"), "fach.vertauscht"), ...(kind === 2 ? [mistake(D * q, "Teile, statt zu multiplizieren.", `Der Divisor ist die Zahl, durch die ${D} geteilt wird, sodass ${q} herauskommt. Er muss also kleiner sein als ${D}. Du hast multipliziert.`, "op.geteilt-mal")] : [])]),
            " = ",
            num(q, [mistake(D, swapMsg, swapWhy("Wert des Quotienten"), "fach.vertauscht"), mistake(d, swapMsg, swapWhy("Wert des Quotienten"), "fach.vertauscht"), ...(kind === 0 ? [mistake(D - d, "Hier wird geteilt, nicht subtrahiert.", `Gesucht ist ${D} : ${d}. Du hast ${D} − ${d} gerechnet.`, "op.geteilt-minus"), mistake(D * d, "Hier wird geteilt, nicht multipliziert.", `Gesucht ist ${D} : ${d}. Du hast malgenommen – dabei muss das Ergebnis kleiner werden.`, "op.geteilt-mal")] : [])]),
          )],
          `Lies: ${say} An welcher Stelle fehlt eine Zahl?`,
          `${D} : ${d} = ${q}`,
          [
            line("Bei einer Division gilt immer: **Dividend : Divisor = Wert des Quotienten**."),
            line(`Setze die bekannten Zahlen ein: ${say}`),
            line(kind === 0 ? `Der **${missing}** fehlt – rechne ihn aus: ${D} : ${d} = ${q}, denn ${q} · ${d} = ${D}.`
              : kind === 1 ? `Der **${missing}** fehlt – du bekommst ihn mit der Umkehraufgabe: ${q} · ${d} = ${D}.`
              : `Der **${missing}** fehlt – durch welche Zahl muss man ${D} teilen, damit ${q} herauskommt? ${D} : ${q} = ${d}, denn ${q} · ${d} = ${D}.`),
            line(`Also: **${D} : ${d} = ${q}**.`),
          ],
        )],
      };
    }
    const a = randInt(rng, 3, 9), b = randInt(rng, 6, 25), p = a * b;
    return {
      intro: [text({ bold: `Ein Faktor ist ${a}, der Wert des Produkts ist ${p}.` })],
      steps: [step(
        "Wie heißt der andere Faktor?",
        [text(`${a} · `, num(b, [
          mistake(p * a, `Das Produkt ist ${p}. Welche Zahl mal ${a} ergibt ${p}?`, `Du hast ${p} noch einmal malgenommen. Gesucht ist die Zahl, die mit dem ersten Faktor multipliziert ${p} ergibt – dafür teilst du.`, "fach.produkt-wert"),
          mistake(p - a, "Es ist ein Produkt, keine Summe.", `Du hast ${p} − ${a} gerechnet. Das wäre richtig, wenn ${p} eine Summe wäre. Beim Produkt ist die Umkehraufgabe die Division.`, "fach.produkt-summe"),
          mistake(p, `${p} ist der Wert des Produkts.`, `${p} steht schon hinter dem Gleichheitszeichen. Gesucht ist der zweite Faktor.`, "fach.produkt-wert"),
          mistake(b + 1, "Prüfe mit einer Multiplikation.", `Rechne ${a} mal deine Zahl – du kommst über ${p}.`, "umk.pruefen-mal"),
          mistake(b - 1, "Prüfe mit einer Multiplikation.", `Rechne ${a} mal deine Zahl – du kommst nicht bis ${p}.`, "umk.pruefen-mal"),
        ]), ` = ${p}`)],
        `Welche Zahl musst du mit ${a} multiplizieren, um ${p} zu erhalten? Rechne ${p} : ${a}.`,
        `${p} : ${a} = ${b}, also ${a} · ${b} = ${p}`,
        [
          line(`Gesucht ist der zweite Faktor: ${a} · □ = ${p}.`),
          line(`Die Umkehraufgabe von mal ist geteilt: Rechne ${p} : ${a}.`),
          line(b > 10 ? `${p} : ${a}: ${a * 10} : ${a} = 10, bleiben ${p - a * 10}, und ${p - a * 10} : ${a} = ${b - 10}. Zusammen ${b}.` : `Einmaleins: ${p} : ${a} = ${b}.`),
          line(`Probe: ${a} · ${b} = ${p} – stimmt. Der andere Faktor ist **${b}**.`),
        ],
      )],
    };
  }
  if (chance(rng, 0.6)) {
    let a = 0, b = 0, c = 0;
    do { a = randInt(rng, 2, 9); b = randInt(rng, 2, 9); c = randInt(rng, 3, 12); } while (a === b || a * b * c > 400 || a * b * c < 60);
    const p = a * b * c;
    return {
      intro: [text({ bold: `Das Produkt aus drei Faktoren hat den Wert ${p}. Zwei Faktoren sind ${a} und ${b}.` })],
      steps: [step(
        "Wie heißt der dritte Faktor?",
        [text(`${a} · ${b} · `, num(c, [
          mistake(p / a, `Du hast nur durch ${a} geteilt.`, "Du hast nur durch einen der beiden bekannten Faktoren geteilt. Teile durch beide – oder gleich durch ihr Produkt.", "fach.divisor-ganz"),
          mistake(p / b, `Du hast nur durch ${b} geteilt.`, "Du hast nur durch einen der beiden bekannten Faktoren geteilt. Teile durch beide – oder gleich durch ihr Produkt.", "fach.divisor-ganz"),
          mistake(Number.isInteger(p / (a + b)) ? p / (a + b) : NaN, `Teile durch das Produkt, nicht durch die Summe.`, "Du hast durch die Summe der beiden bekannten Faktoren geteilt. Sie werden aber multipliziert – teile deshalb durch ihr Produkt.", "fach.divisor-ganz"),
          mistake(p - a * b, "Es ist ein Produkt – die Umkehrung ist geteilt, nicht minus.", "Du hast subtrahiert. Der dritte Faktor wird mit dem Produkt der beiden anderen malgenommen – die Umkehraufgabe ist also geteilt.", "op.geteilt-minus"),
          mistake(c + 1, "Prüfe mit einer Multiplikation.", `Rechne alle drei Faktoren mal – mit deiner Zahl kommst du über ${p}.`, "umk.pruefen-mal"),
          mistake(c - 1, "Prüfe mit einer Multiplikation.", `Rechne alle drei Faktoren mal – mit deiner Zahl kommst du nicht bis ${p}.`, "umk.pruefen-mal"),
        ]), ` = ${p}`)],
        `Fasse ${a} · ${b} zusammen. Teile dann ${p} durch dieses Produkt.`,
        `${a} · ${b} = ${a * b}, ${p} : ${a * b} = ${c}`,
        [
          line(`Fasse die beiden bekannten Faktoren zusammen: ${a} · ${b} = ${a * b}.`),
          line(`Dann gilt: ${a * b} · □ = ${p}.`),
          line(`Umkehraufgabe: ${p} : ${a * b} = ${c}, denn ${c} · ${a * b} = ${p}.`),
          line(`Der dritte Faktor ist **${c}**.`),
        ],
      )],
    };
  }
  let x = 0, y = 0, q = 0;
  do { x = randInt(rng, 2, 5); y = randInt(rng, 2, 5); q = randInt(rng, 3, 12); } while (x * y * q > 300 || x === y);
  const D = x * y * q;
  const divisorGap = num(x * y, [
    mistake(x + y, "Im ersten Feld: Der Divisor ist ein Produkt, keine Summe.", `„Produkt aus ${x} und ${y}“ heißt ${x} · ${y}. Du hast addiert.`, "fach.divisor-ganz"),
    mistake(x, "Im ersten Feld: Der Divisor ist das ganze Produkt.", `Der Divisor ist das Produkt aus beiden Zahlen – nicht nur ${x}.`, "fach.divisor-ganz"),
    mistake(y, "Im ersten Feld: Der Divisor ist das ganze Produkt.", `Der Divisor ist das Produkt aus beiden Zahlen – nicht nur ${y}.`, "fach.divisor-ganz"),
  ]);
  return {
    intro: [text({ bold: `Der Dividend ist ${D}. Der Divisor ist das Produkt aus ${x} und ${y}.` })],
    steps: [step(
      "Berechne den Wert des Quotienten.",
      [text(`${D} : `, divisorGap, " = ", followOn(num(q, [
        mistake(D / x, "Im zweiten Feld: Teile durch das ganze Produkt.", "Du hast nur durch einen der beiden Faktoren geteilt. Der Divisor ist aber das ganze Produkt – teile durch den Wert aus dem ersten Feld.", "fach.divisor-ganz"),
        mistake(D / y, "Im zweiten Feld: Teile durch das ganze Produkt.", "Du hast nur durch einen der beiden Faktoren geteilt. Der Divisor ist aber das ganze Produkt – teile durch den Wert aus dem ersten Feld.", "fach.divisor-ganz"),
        mistake(Number.isInteger(D / (x + y)) ? D / (x + y) : NaN, "Teile durch das Produkt, nicht durch die Summe.", "Du hast durch die Summe der beiden Zahlen geteilt. Der Divisor ist aber ihr Produkt.", "fach.divisor-ganz"),
        mistake(D - x * y, "Im zweiten Feld wird geteilt.", "Du hast subtrahiert. Der Wert des Quotienten entsteht durch Teilen.", "op.geteilt-minus"),
        ...slips(D, ":", x * y, "Bei", false).filter((m) => m.message !== "Hier wird geteilt."),
      ]), divisorGap, (w) => (D % w === 0 ? D / w : NaN), "im ersten Feld"))],
      `Berechne zuerst ${x} · ${y} als Divisor. Teile dann ${D} dadurch.`,
      `${x} · ${y} = ${x * y}, ${D} : ${x * y} = ${q}`,
      [
        line(`Der Divisor ist das **Produkt** aus ${x} und ${y}: ${x} · ${y} = ${x * y}.`),
        line(`Jetzt teilst du den Dividenden durch diesen Divisor: ${D} : ${x * y}.`),
        line(`${D} : ${x * y} = **${q}**, denn ${q} · ${x * y} = ${D}.`),
      ],
    )],
  };
}

// kopf-div-probe ------------------------------------------------------------------

function wrongQuotient(rng: Rng, q: number): number {
  return pick(rng, [q + 1, q - 1, q + 10, q > 10 ? q - 10 : q + 2, q + 2].filter((v) => v > 0 && v !== q));
}

/** Fehler bei der Multiplikationsprobe shown · d (Dividend D soll herauskommen) */
function probeMultMistakes(shown: number, d: number, D: number): Mistake[] {
  const probe = shown * d;
  // Ist die Probe gleich dem Divisor (Ergebnis 1), dürfen die Texte den Divisor nicht als Zahl nennen
  const dd = probe === d ? "den Divisor" : String(d);
  const calc = probe === d ? "die Probe" : `${shown} · ${d}`;
  return [
    mistake(shown + d, "Bei der Probe wird multipliziert: Ergebnis mal Divisor.", `Die Umkehraufgabe von geteilt ist mal. Du hast das Ergebnis und ${dd} addiert – bei der Probe nimmst du sie mal.`, "probe.mult-regel"),
    ...(probe !== D ? [mistake(D, "Rechne die Probe wirklich aus.", `Du hast den Dividenden ${D} abgeschrieben. Die Probe soll ja erst zeigen, ob ${D} herauskommt – dafür musst du ${calc} selbst ausrechnen.`, "probe.nicht-gerechnet")] : []),
    mistake(shown, "Rechne die Probe aus.", `Du hast das Ergebnis der Aufgabe abgeschrieben. Bei der Probe nimmst du es noch mal ${dd}.`, "probe.nicht-gerechnet"),
    mistake(probe + d, shown <= 10 && d <= 10 ? "Prüfe das Einmaleins." : "Prüfe die Multiplikation.", probe === d ? "Du hast den Divisor einmal zu viel genommen." : `Du hast ${d} einmal zu viel genommen. ${shown} · ${d} heißt: ${shown}-mal die ${d}.`, "mul.einmaleins"),
    mistake(probe - d, shown <= 10 && d <= 10 ? "Prüfe das Einmaleins." : "Prüfe die Multiplikation.", `Du hast ${d} einmal zu wenig genommen. ${shown} · ${d} heißt: ${shown}-mal die ${d}.`, "mul.einmaleins"),
    ...(shown > 10 && shown % 10 !== 0 ? [
      mistake(tens(shown) * d, "Die Einer fehlen noch.", `Du hast nur ${tens(shown)} · ${d} gerechnet. Auch ${ones(shown)} · ${d} gehört dazu.`, "mul.teil-fehlt"),
      mistake((tens(shown) / 10) * d + ones(shown) * d, "Achte auf die Null bei den Zehnern.", `${tens(shown)} · ${d} ist eine Zehnerzahl. Du hast nur ${tens(shown) / 10} · ${d} gerechnet.`, "mul.nullen"),
    ] : []),
  ].map((hint) => ({ ...hint, row: 1 }));
}

function divProbe(level: Level, rng: Rng): Draft {
  if (level < 3) {
    let d = 0, q = 0;
    if (level === 1) { d = randInt(rng, 3, 9); q = randInt(rng, 3, 9); }
    else do { d = randInt(rng, 3, 15); q = randInt(rng, 11, 29); } while (d * q < 100 || d * q > 450 || d === 10);
    const D = d * q;
    const correct = chance(rng, 0.45);
    const shown = correct ? q : wrongQuotient(rng, q);
    const probe = shown * d;
    const probeGap = numMin(probe, probeMultMistakes(shown, d, D));
    const verdict = selText(RIGHT_WRONG, correct ? "richtig" : "falsch", [
      ["richtig", "Die Probe geht nicht auf.", verdictWhy(D, "die Aufgabe"), "gen.probe"],
      ["falsch", "Die Probe geht auf.", verdictWhy(D, "die Aufgabe"), "gen.probe"],
    ]);
    const expl = `${shown} · ${d} = ${probe}${probe === D ? ` – das ist ${D}, also richtig.` : ` – nicht ${D}, also falsch (richtig: ${q}).`}`;
    const probeLines = [
      line(`Die Umkehraufgabe von geteilt ist mal: Wenn ${D} : ${d} = ${shown} stimmt, muss **${shown} · ${d}** wieder ${D} ergeben.`),
      line(`Rechne die Probe: ${multWay(shown, d)}.`),
    ];
    const verdictLines = probe === D
      ? [line(`Vergleiche: Die Probe ergibt ${probe} – genau der Dividend ${D}. Die Probe geht auf.`), line("Also ist die Aufgabe **richtig**.")]
      : [line(`Vergleiche: Die Probe ergibt ${probe}, der Dividend ist aber ${D}. Die Probe geht nicht auf.`), line(`Also ist die Aufgabe **falsch**. Richtig wäre ${D} : ${d} = ${q}.`)];
    if (level === 1) {
      return {
        intro: [text("Aufgabe: ", { bold: `${D} : ${d} = ${shown}` })],
        steps: [
          step("Mache die Probe mit der Umkehraufgabe.", [text(`Probe: ${shown} · ${d} = `, probeGap)], `Bei der Probe rechnest du das Ergebnis mal den Divisor ${d}.`, `${shown} · ${d} = ${probe}`,
            [...probeLines, line(`Probe: ${shown} · ${d} = **${probe}**.`)]),
          step("Stimmt die Aufgabe?", [text(`${D} : ${d} = ${shown} ist `, verdict, ".")], `Vergleiche das Ergebnis der Probe mit dem Dividenden ${D}.`, expl,
            [line(`Die Probe hat ${probe} ergeben. Der Dividend der Aufgabe ist ${D}.`), ...verdictLines]),
        ],
      };
    }
    return {
      intro: [text("Aufgabe: ", { bold: `${D} : ${d} = ${shown}` })],
      steps: [step(
        "Prüfe mit der Multiplikationsprobe.",
        [text(`Probe: ${shown} · ${d} = `, probeGap), text("Die Aufgabe ist ", verdict, ".")],
        `Rechne ${shown} · ${d}. Kommt ${D} heraus?`,
        expl,
        [...probeLines, ...verdictLines],
      )],
    };
  }
  const wrongCount = chance(rng, 0.5) ? 1 : 2;
  const items: { D: number; d: number; shown: number; q: number }[] = [];
  const used = new Set<number>();
  while (items.length < 4) {
    const d = randInt(rng, 3, 15), q = randInt(rng, 11, 25);
    const D = d * q;
    if (used.has(D) || D > 400 || d === 10) continue;
    used.add(D);
    items.push({ D, d, q, shown: items.length < wrongCount ? wrongQuotient(rng, q) : q });
  }
  const order = shuffle(rng, items);
  const wrongItems = order.filter((it) => it.shown !== it.q);
  const labels = order.map((it) => `${it.D} : ${it.d} = ${it.shown}`);
  const pickNode = withChoiceMistakes(
    { t: "choice", options: labels, answer: wrongItems.map((it) => order.indexOf(it)), multiple: true },
    [
      ...order.filter((it) => it.shown === it.q).map((it): OptionMistake => [labels[order.indexOf(it)], `Prüfe „${labels[order.indexOf(it)]}“ noch einmal mit der Probe.`, `Rechne bei dieser Aufgabe ${it.shown} · ${it.d} und vergleiche mit ${it.D}. Nur wenn die Probe nicht aufgeht, ist die Rechnung falsch.`, "gen.probe"]),
      ...wrongItems.map((it): OptionMistake => [labels[order.indexOf(it)], `Mache auch bei „${labels[order.indexOf(it)]}“ die Probe.`, `Rechne ${it.shown} · ${it.d} und vergleiche genau mit ${it.D}. Prüfe jede der vier Rechnungen.`, "gen.probe"]),
    ],
  );
  return {
    steps: [
      step(
        "Welche Rechnungen sind falsch? Prüfe mit der Multiplikationsprobe. Wähle alle falschen aus.",
        [pickNode],
        `Prüfe ${labels[0]}: Ergibt Ergebnis mal Divisor den Dividenden?`,
        order.map((it) => `${it.shown} · ${it.d} = ${it.shown * it.d}${it.shown === it.q ? " (stimmt)" : " (stimmt nicht)"}`).join("; "),
        [
          line("Mache bei jeder Rechnung die Probe: **Ergebnis · Divisor** muss den Dividenden ergeben."),
          ...order.map((it) => line(it.shown === it.q
            ? `${it.shown} · ${it.d} = ${it.D} – die Probe geht auf, ${it.D} : ${it.d} = ${it.shown} stimmt.`
            : `${it.shown} · ${it.d} = ${it.shown * it.d} – nicht ${it.D}. **${it.D} : ${it.d} = ${it.shown} ist falsch.**`)),
        ],
      ),
      step(
        wrongItems.length > 1 ? "Berichtige die falschen Ergebnisse." : "Berichtige das falsche Ergebnis.",
        wrongItems.map((it) => text(`${it.D} : ${it.d} = `, numMin(it.q, [
          mistake(it.shown, "Das ist das falsche Ergebnis aus der Aufgabe.", `${it.shown} stand schon in der Aufgabe – und die Probe ging nicht auf. Schau, wie weit die Probe von ${it.D} entfernt war: um wie oft ${it.d === it.q ? "den Divisor" : `die ${it.d}`}?`, "sw.ergebnis-oben"),
          mistake(it.d, "Das ist der Divisor.", `Diese Zahl steht schon in der Aufgabe – durch sie wird geteilt. Gesucht ist, wie oft sie in ${it.D} passt.`, "null.divisor-ergebnis"),
          mistake(it.q + 1, "Prüfe mit der Probe.", `Rechne dein Ergebnis mal ${it.d === it.q ? "den Divisor" : it.d} – du landest über ${it.D}.`, "div.quotient"),
          mistake(it.q - 1, "Prüfe mit der Probe.", `Rechne dein Ergebnis mal ${it.d === it.q ? "den Divisor" : it.d} – du landest unter ${it.D}.`, "div.quotient"),
          ...slips(it.D, ":", it.d).filter((m) => m.message !== "Prüfe mit der Umkehraufgabe."),
        ]))),
        `Zähle vom Probergebnis in Schritten von ${wrongItems[0].d} bis ${wrongItems[0].D}. Wie viele Schritte sind es?`,
        wrongItems.map((it) => `${it.D} : ${it.d} = ${it.q}, denn ${it.q} · ${it.d} = ${it.D}`).join("; "),
        [
          line("Nutze die Probe von eben: Sie zeigt, um wie viele Divisoren das falsche Ergebnis danebenliegt."),
          ...wrongItems.map((it) => {
            const off = it.shown * it.d - it.D, k = Math.abs(off) / it.d;
            return line(`${it.D} : ${it.d}: Die Probe ergab ${it.shown * it.d}, das ist ${Math.abs(off)} ${off > 0 ? "zu viel" : "zu wenig"} – also ${k}-mal die ${it.d}. Richtig ist ${it.shown} ${off > 0 ? "−" : "+"} ${k} = **${it.q}**. Probe: ${it.q} · ${it.d} = ${it.D} – stimmt.`);
          }),
        ],
      ),
    ],
  };
}

// kopf-null-mult-div ----------------------------------------------------------------

/** Aussage, Bewertung, Begründung, Denkanstoß (verrät die Bewertung nicht) */
const ZERO_STATEMENTS: [string, "immer wahr" | "manchmal wahr" | "nie wahr", string, string][] = [
  ["Wenn ein Faktor 0 ist, ist das Produkt 0.", "immer wahr", "Mal 0 ergibt immer 0.", "Probiere verschiedene Zahlen aus: 7 · 0, 0 · 25, 3 · 0 · 9 …"],
  ["Das Produkt zweier Zahlen ist 0.", "manchmal wahr", "Nur wenn mindestens ein Faktor 0 ist, z. B. 5 · 0 = 0, aber 5 · 2 = 10.", "Probiere zwei Zahlen ohne 0 aus – und dann zwei Zahlen, von denen eine 0 ist."],
  ["Eine Zahl geteilt durch 0 ergibt 0.", "nie wahr", "Durch 0 kann man nicht teilen.", "Mache die Probe mit der Umkehraufgabe: 5 : 0 = 0 würde bedeuten, dass 0 · 0 = 5 ist. Stimmt das?"],
  ["0 geteilt durch eine Zahl, die nicht 0 ist, ergibt 0.", "immer wahr", "z. B. 0 : 7 = 0, denn 0 · 7 = 0.", "Mache die Probe mit der Umkehraufgabe, z. B. bei 0 : 7 = 0: Ist 0 · 7 = 0?"],
  ["Man kann eine Zahl durch 0 teilen.", "nie wahr", "Die Umkehraufgabe 0 · □ = 5 hat keine Lösung.", "Denke an die Umkehraufgabe: 5 : 0 = □ hieße □ · 0 = 5. Gibt es so eine Zahl?"],
  ["Der Wert eines Quotienten ist 0.", "manchmal wahr", "Nur wenn der Dividend 0 ist, z. B. 0 : 4 = 0.", "Probiere 12 : 4 – und dann 0 : 4."],
  ["Ein Produkt ist 0, obwohl kein Faktor 0 ist.", "nie wahr", "Ohne den Faktor 0 kommt nie 0 heraus.", "Probiere Faktoren ohne 0 aus, auch ganz kleine wie 1 · 1. Kommt je 0 heraus?"],
  ["Wenn das Produkt zweier Zahlen 0 ist, ist ein Faktor 0.", "immer wahr", "Nur mit dem Faktor 0 wird ein Produkt 0.", "Überlege umgekehrt: Kann ein Produkt ohne den Faktor 0 den Wert 0 haben?"],
  ["Der Divisor darf 0 sein.", "nie wahr", "Durch 0 kann man nicht teilen.", "Der Divisor ist die Zahl, durch die geteilt wird. Denke an 5 : 0 und die Umkehraufgabe."],
  ["Ein Produkt aus drei Faktoren ist 0.", "manchmal wahr", "Nur wenn einer der Faktoren 0 ist.", "Probiere 2 · 3 · 4 – und dann 2 · 0 · 4."],
  ["Der Dividend darf 0 sein, wenn der Divisor nicht 0 ist.", "immer wahr", "0 : 6 = 0 – 0 geteilt durch eine Zahl, die nicht 0 ist, ergibt immer 0.", "Der Dividend ist die Zahl, die geteilt wird. Probiere 0 : 6 mit der Umkehraufgabe."],
];

const VERDICTS = ["immer wahr", "manchmal wahr", "nie wahr"];

/** Fehlerhinweise zur Bewertung einer Aussage (immer/manchmal/nie wahr) */
function verdictMistakes(correct: string, tip: string): OptionMistake[] {
  const text: Record<string, string> = {
    "immer wahr": "„Immer wahr“ heißt: Es gibt kein einziges Gegenbeispiel.",
    "manchmal wahr": "„Manchmal wahr“ heißt: Es gibt Beispiele, bei denen es stimmt, und Beispiele, bei denen es nicht stimmt.",
    "nie wahr": "„Nie wahr“ heißt: Es gibt kein einziges Beispiel, bei dem es stimmt.",
  };
  return VERDICTS.filter((v) => v !== correct).map((v): OptionMistake => [v, "Probiere die Aussage mit Beispielen aus.", `${text[v]} Prüfe, ob das hier passt. ${tip}`, "null.aussage"]);
}

function nullMultDiv(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 3, 99), b = randInt(rng, 2, 19);
    const zeroWhy = `Ein Produkt mit dem Faktor 0 hat immer den Wert 0: ${a}-mal nichts ist nichts.`;
    const zero: [string, number, Mistake[], string][] = [
      [`${a} · 0`, 0, [mistake(a, "Mal 0 ergibt immer 0.", zeroWhy, "null.mal-null"), mistake(a * 10, "Mal 0 hängt keine Null an.", `Eine Null anhängen darfst du beim Malnehmen mit 10. Hier steht mal 0 – und ${a}-mal nichts ist nichts.`, "null.mal-null")], `${a} · 0: ${a}-mal nichts ist nichts. Mal 0 ergibt immer 0.`],
      [`0 · ${a}`, 0, [mistake(a, "Mal 0 ergibt immer 0.", `„0 mal ${a}“ heißt: nichts, ${a}-mal genommen – das bleibt nichts.`, "null.mal-null"), mistake(a * 10, "Mal 0 hängt keine Null an.", `Eine Null anhängen darfst du beim Malnehmen mit 10. Hier steht mal 0.`, "null.mal-null")], `0 · ${a}: nichts, ${a}-mal genommen, bleibt nichts.`],
      [`0 : ${b}`, 0, [mistake(b, "0 geteilt durch eine Zahl ergibt 0.", `Wenn du nichts auf ${b} Personen verteilst, bekommt jede nichts. Mache die Probe: Dein Ergebnis mal ${b} müsste 0 ergeben.`, "null.geteilt-null"), mistake(1, "0 geteilt durch eine Zahl ist nicht 1.", `1 kommt nur heraus, wenn du eine Zahl durch sich selbst teilst. Hier wird nichts verteilt.`, "null.geteilt-null")], `0 : ${b}: Wenn du nichts verteilst, bekommt jeder nichts. Probe: 0 · ${b} = 0.`],
      [`${a} · 0 · ${b}`, 0, [mistake(a * b, "Ein Faktor ist 0 – dann ist das ganze Produkt 0.", `Du hast den Faktor 0 übersehen. Sobald ein Faktor 0 ist, bleibt vom ganzen Produkt nichts übrig – egal, wie groß die anderen Faktoren sind.`, "null.mal-null"), mistake(b, "Rechne von links: Was ergibt " + a + " · 0?", `${a} mal 0 ist schon nichts. Und nichts, ${b}-mal genommen, bleibt nichts.`, "null.mal-null")], `${a} · 0 = 0, und 0 · ${b} = 0. Ein Faktor 0 macht das ganze Produkt 0.`],
      [`${b} · ${a} · 0`, 0, [mistake(a * b, "Ein Faktor ist 0 – dann ist das ganze Produkt 0.", `Du hast den Faktor 0 am Ende übersehen. Sobald ein Faktor 0 ist, bleibt vom ganzen Produkt nichts übrig.`, "null.mal-null"), mistake(a * b * 10, "Mal 0 hängt keine Null an.", `Eine Null anhängen darfst du beim Malnehmen mit 10. Hier steht mal 0 – dann bleibt nichts übrig.`, "null.mal-null")], `${b} · ${a} ist zwar ${a * b}, aber ${a * b} · 0 = 0. Ein Faktor 0 macht das ganze Produkt 0.`],
    ];
    const contrast: [string, number, Mistake[], string][] = [
      [`${a} + 0`, a, [mistake(0, "Plus 0 ändert nichts.", "Du hast wie bei „mal 0“ gerechnet. Beim Addieren von 0 kommt aber nichts dazu – die Zahl bleibt, wie sie ist.", "null.plus-minus")], `${a} + 0 = ${a}: Plus 0 ändert nichts – es kommt nichts dazu.`],
      [`${a} − 0`, a, [mistake(0, "Minus 0 ändert nichts.", `Du hast wie bei „mal 0“ gerechnet. Beim Subtrahieren von 0 wird aber nichts weggenommen.`, "null.plus-minus")], `${a} − 0 = ${a}: Minus 0 ändert nichts – es wird nichts weggenommen.`],
      [`${a} · 1`, a, [mistake(0, "Mal 1 ändert nichts.", "Mal 1 heißt: die Zahl genau einmal nehmen. Da bleibt sie, wie sie ist.", "null.mal-eins"), mistake(a + 1, "Mal 1 ist nicht plus 1.", "Mal 1 heißt: die Zahl genau einmal nehmen – da kommt nichts dazu.", "null.mal-eins")], `${a} · 1 = ${a}: einmal die ${a} – das ändert nichts.`],
      [`${a} : 1`, a, [mistake(1, "Durch 1 geteilt ändert nichts.", "Wenn du etwas auf eine einzige Person verteilst, bekommt sie alles.", "null.durch-eins"), mistake(a - 1, "Geteilt durch 1 ist nicht minus 1.", `Durch 1 teilen heißt: auf eine einzige Person verteilen. Da bleibt alles zusammen.`, "null.durch-eins")], `${a} : 1 = ${a}: Auf eine Person verteilt, bekommt sie alles.`],
    ];
    const rows = shuffle(rng, [...sample(rng, zero, 2), pick(rng, contrast)]);
    return {
      steps: [step(
        "Berechne.",
        rows.map(([e, v, m]) => text(`${e} = `, num(v, m.map((x) => ({ ...x, message: `${e} – ${x.message.charAt(0).toLowerCase()}${x.message.slice(1)}` }))))),
        `Schau bei ${rows[0][0]} auf die 0 oder die 1: Was bewirkt sie bei dieser Rechenart? Prüfe so jede Zeile.`,
        rows.map(([e, v]) => `${e} = ${v}`).join("; "),
        [
          line("Merke dir: **Ist ein Faktor 0, ist das Produkt 0.** **0 geteilt durch eine Zahl ist 0.** Plus 0, minus 0, mal 1 und geteilt durch 1 ändern nichts."),
          ...rows.map(([, , , way]) => line(way)),
        ],
      )],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 3, 60), b = randInt(rng, 3, 9), c = randInt(rng, 3, 9);
    type Row = { e: string; options: string[]; correct: string; why: string; wrong: OptionMistake[] };
    // Meldungen mit Ortsangabe (mehrere Zeilen können falsch sein): „0 : 7 – hier steht die 0 vorne.“
    const row = (e: string, x: number, correct: string, why: string, wrong: OptionMistake[]): Row => ({ e, options: ["0", String(x), "nicht lösbar"], correct, why, wrong: wrong.map(([o, m, w, kd]): OptionMistake => [o, `${e} – ${m.charAt(0).toLowerCase()}${m.slice(1)}`, w, kd]) });
    const pool: Row[] = [
      row(`${a} : 0`, a, "nicht lösbar", "Durch 0 kann man nicht teilen.", [
        ["0", "Durch 0 teilen ergibt nicht 0.", `Mache die Probe: ${a} : 0 = 0 würde heißen 0 · 0 = ${a}. Das stimmt nicht. Gibt es überhaupt eine Zahl, die mal 0 den Wert ${a} ergibt?`, "null.geteilt-null"],
        [String(a), "Durch 0 teilen ergibt nicht die Zahl selbst.", `Mache die Probe: ${a} : 0 = ${a} würde heißen ${a} · 0 = ${a}. Aber ${a} · 0 ist 0.`, "null.geteilt-null"],
      ]),
      row(`0 : ${a}`, a, "0", "0 geteilt durch eine Zahl ist 0.", [
        ["nicht lösbar", "Hier steht die 0 vorne.", `Nicht lösbar ist nur das Teilen durch 0. Hier wird die 0 geteilt – das geht. Probe mit der Umkehraufgabe: Welche Zahl mal ${a} ergibt 0?`, "null.geteilt-null"],
        [String(a), "0 geteilt durch eine Zahl ist nicht die Zahl.", `Wenn du nichts verteilst, bekommt niemand etwas. Probe: ${a} · ${a} ist nicht 0.`, "null.geteilt-null"],
      ]),
      row(`${a} · 0`, a, "0", "Mal 0 ergibt 0.", [
        [String(a), `Was ist ${a}-mal nichts?`, `${a} · 0 heißt: ${a}-mal nichts. Überlege, was dabei herauskommt.`, "null.mal-null"],
        ["nicht lösbar", "Malnehmen mit 0 geht immer.", "Nicht lösbar ist nur das Teilen durch 0. Malnehmen mit 0 kann man immer.", "null.mal-null"],
      ]),
      row(`0 · ${a}`, a, "0", "Mal 0 ergibt 0.", [
        [String(a), `Was ist nichts, ${a}-mal genommen?`, `0 · ${a} heißt: nichts, ${a}-mal genommen. Überlege, was dabei herauskommt.`, "null.mal-null"],
        ["nicht lösbar", "Malnehmen mit 0 geht immer.", "Nicht lösbar ist nur das Teilen durch 0. Malnehmen mit 0 kann man immer.", "null.mal-null"],
      ]),
      row(`${a} − 0`, a, String(a), "Minus 0 ändert nichts.", [
        ["0", "Minus 0 ist nicht mal 0.", `Beim Subtrahieren von 0 wird nichts weggenommen. Du hast wie bei „mal 0“ gerechnet.`, "null.plus-minus"],
        ["nicht lösbar", "Minus 0 geht immer.", "Nicht lösbar ist nur das Teilen durch 0. Subtrahieren von 0 kann man immer.", "null.plus-minus"],
      ]),
      row(`${a} : 1`, a, String(a), "Durch 1 geteilt ändert nichts.", [
        ["0", "Durch 1 geteilt ist nicht 0.", `Wenn du ${a} auf eine einzige Person verteilst, bekommt sie alles.`, "null.durch-eins"],
        ["nicht lösbar", "Durch 1 kann man teilen.", "Nicht lösbar ist nur das Teilen durch 0. Durch 1 kann man immer teilen.", "null.geteilt-null"],
      ]),
    ];
    const rows = shuffle(rng, [pool[0], ...sample(rng, pool.slice(1), 2)]);
    const normal = `${b * c} : ${b}`;
    return {
      steps: [step(
        "Berechne, wenn es geht. Sonst wähle „nicht lösbar“.",
        [
          { t: "table", head: [["Aufgabe"], ["Ergebnis"]], rows: [...rows.map((r): Inline[][] => [[r.e], [selText(r.options, r.correct, r.wrong)]]), [[normal], [num(c, [
            mistake(b, `${normal} – das ist der Divisor.`, `Gesucht ist ${normal}: Wie oft passt ${b} in ${b * c}? Du hast den Divisor abgeschrieben.`, "null.divisor-ergebnis"),
            mistake(c + 1, `${normal} – prüfe mit der Umkehraufgabe.`, `Rechne dein Ergebnis mal ${b === c ? "den Divisor" : b} – du kommst über ${b * c}.`, "div.quotient"),
            mistake(c - 1, `${normal} – prüfe mit der Umkehraufgabe.`, `Rechne dein Ergebnis mal ${b === c ? "den Divisor" : b} – du kommst nicht bis ${b * c}.`, "div.quotient"),
          ])]]] },
        ],
        `Bei ${a} : 0 müsste 0 · □ = ${a} sein. Gibt es so eine Zahl?`,
        [...rows.map((r) => (r.correct === "nicht lösbar" ? `${r.e} ist nicht lösbar (${r.why})` : `${r.e} = ${r.correct} (${r.why})`)), `${normal} = ${c}`].join("; "),
        [
          line("Prüfe jede Aufgabe mit der Umkehraufgabe. **Durch 0 kann man nicht teilen** – dafür gibt es keine passende Zahl."),
          ...rows.map((r) => line(r.correct === "nicht lösbar"
            ? `${r.e}: Gesucht wäre eine Zahl mit □ · 0 = ${a}. Aber alles mal 0 ist 0 – so eine Zahl gibt es nicht. **Nicht lösbar.**`
            : `${r.e} = **${r.correct}**: ${r.why}`)),
          line(`${normal} = **${c}**, denn ${c} · ${b} = ${b * c}.`),
        ],
      )],
    };
  }
  const chosen = sample(rng, ZERO_STATEMENTS, 3);
  return {
    steps: [step(
      "Ist die Aussage immer wahr, manchmal wahr oder nie wahr?",
      [{ t: "table", head: [["Aussage"], ["Bewertung"]], rows: chosen.map(([s, v, , tip]): Inline[][] => [[s], [selText(VERDICTS, v, verdictMistakes(v, tip))]]) }],
      `Nimm dir „${chosen[0][0]}“ und setze Zahlen ein, auch 0. Ein Gegenbeispiel genügt.`,
      chosen.map(([s, v, why]) => `${s} → ${v}: ${why}`).join("; "),
      [
        line("Probiere jede Aussage mit Beispielen aus. Ein einziges Gegenbeispiel reicht, damit eine Aussage nicht „immer wahr“ ist."),
        ...chosen.map(([s, v, why]) => line(`„${s}“ → **${v}**. ${why}`)),
      ],
    )],
  };
}

// kopf-mult-div-platzhalter ------------------------------------------------------------

/** Rechenweg für D : q im Kopf (Zerlegen in Zehner-Vielfaches + Rest) */
function divWay(D: number, q: number): string {
  const r = D / q;
  if (r <= 10 || r % 10 === 0) return `${fmt(D)} : ${q} = ${fmt(r)}`;
  const t = tens(r);
  return `${fmt(D)} = ${fmt(t * q)} + ${fmt(D - t * q)}, also ${fmt(t * q)} : ${q} = ${t} und ${fmt(D - t * q)} : ${q} = ${r - t}, zusammen ${r}`;
}

function multDivPlatzhalter(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 2, 9), x = randInt(rng, 3, 12), p = a * x;
    const front = chance(rng, 0.5);
    const task = front ? `${BOX} · ${a} = ${p}` : `${a} · ${BOX} = ${p}`;
    const copyMistakes = [
      mistake(p, `${p} ist das Ergebnis.`, `${p} steht schon hinter dem Gleichheitszeichen. In das Kästchen gehört der fehlende Faktor.`, "umk.zahl-abgeschrieben"),
      mistake(a, `${a} steht schon in der Aufgabe.`, `${a} ist der andere Faktor. Gesucht ist die Zahl, mit der du ${a} malnehmen musst.`, "umk.zahl-abgeschrieben"),
    ];
    const umkehr = num(x, [
      mistake(p * a, "Die Umkehraufgabe von „mal“ ist „geteilt durch“.", `In der Umkehraufgabe steht ${p} : ${a}. Du hast malgenommen – dabei muss die gesuchte Zahl kleiner als ${p} sein.`, "umk.mal-geteilt"),
      mistake(p - a, "Die Umkehraufgabe von „mal“ ist „geteilt durch“, nicht „minus“.", `Minus ist die Umkehrung von plus. Zu mal gehört als Umkehrung geteilt: Wie oft passt ${a} in ${p}?`, "umk.mal-geteilt"),
      mistake(x + 1, "Prüfe mit dem Einmaleins.", `Rechne deine Zahl mal ${a} – du kommst über ${p}. Gehe die Einmaleins-Reihe noch einmal genau durch.`, "umk.pruefen-mal"),
      mistake(x - 1, "Prüfe mit dem Einmaleins.", `Rechne deine Zahl mal ${a} – du kommst nicht bis ${p}. Gehe die Einmaleins-Reihe noch einmal genau durch.`, "umk.pruefen-mal"),
      mistake(a, `${a} steht schon in der Aufgabe.`, `Du hast den Divisor abgeschrieben. Gesucht ist, wie oft ${a} in ${p} passt.`, "umk.zahl-abgeschrieben"),
    ]);
    const boxGap = followOn(num(x, copyMistakes), umkehr, (w) => w, "aus der Umkehraufgabe", true);
    return {
      intro: [text("Welche Zahl gehört in das Kästchen? ", { bold: task })],
      steps: [step(
        "Finde die fehlende Zahl mit der Umkehraufgabe.",
        [
          text(`Umkehraufgabe: ${p} : ${a} = `, umkehr),
          text("Also: ", ...(front ? [boxGap, ` · ${a} = ${p}`] : [`${a} · `, boxGap, ` = ${p}`])),
        ],
        `Die Umkehraufgabe von mal ist geteilt. Teile ${p} durch ${a}.`,
        `${p} : ${a} = ${x}, denn ${a} · ${x} = ${p}`,
        [
          line(`In **${task}** fehlt ein Faktor. Gesucht ist die Zahl, die mit ${a} malgenommen ${p} ergibt.`),
          line(`Die Umkehraufgabe von mal ist geteilt: Du rechnest **${p} : ${a}**.`),
          line(`Einmaleins mit ${a}: ${Array.from({ length: x }, (_, k) => (k + 1) * a).join(", ")} – das sind ${x} Schritte. Also ${p} : ${a} = ${x}.`),
          line(`Probe: ${front ? `${x} · ${a}` : `${a} · ${x}`} = ${p} – stimmt. In das Kästchen gehört **${x}**.`),
        ],
      )],
    };
  }
  if (level === 2) {
    if (chance(rng, 0.5)) {
      const d = randInt(rng, 3, 9), q = randInt(rng, 11, 25), D = d * q;
      return {
        steps: [step(
          "Welche Zahl gehört in die Lücke?",
          [text(numMin(D, [
            mistake(q + d, "Die Umkehraufgabe von „geteilt durch“ ist „mal“.", `Gesucht ist die Zahl, die durch ${d} geteilt ${q} ergibt. Die Umkehrung von geteilt ist mal – du hast addiert.`, "umk.mal-geteilt"),
            mistake(q, `${q} ist das Ergebnis.`, `${q} steht schon hinter dem Gleichheitszeichen. Gesucht ist die Zahl vorne, die geteilt wird. Sie muss größer sein als ${q}.`, "umk.zahl-abgeschrieben"),
            mistake(q % d === 0 ? q / d : NaN, "Die Umkehraufgabe von „geteilt durch“ ist „mal“.", `Gesucht ist die Zahl, die durch ${d} geteilt ${q} ergibt. Sie muss größer sein als ${q}. Du hast noch einmal geteilt statt malgenommen.`, "umk.mal-geteilt"),
            mistake(D + d, "Prüfe mit einer Division.", `Teile deine Zahl durch ${d} – es kommt nicht genau ${q} heraus.`, "umk.pruefen-geteilt"),
            mistake(D - d, "Prüfe mit einer Division.", `Teile deine Zahl durch ${d} – es kommt nicht genau ${q} heraus.`, "umk.pruefen-geteilt"),
            mistake(tens(q) * d, "Die Einer fehlen noch.", `Bei ${q} · ${d} hast du nur ${tens(q)} · ${d} gerechnet. Auch ${ones(q)} · ${d} gehört dazu.`, "mul.teil-fehlt"),
            ...slips(q, "·", d),
          ]), ` : ${d} = ${q}`)],
          `Die Umkehraufgabe von geteilt ist mal. Multipliziere ${q} mit ${d}.`,
          `${q} · ${d} = ${D}, Probe: ${D} : ${d} = ${q}`,
          [
            line(`Gesucht ist der **Dividend**: die Zahl, die durch ${d} geteilt ${q} ergibt.`),
            line(`Die Umkehraufgabe von geteilt ist mal: Du rechnest **${q} · ${d}**.`),
            line(ones(q) ? `Im Kopf: ${tens(q)} · ${d} = ${tens(q) * d} und ${ones(q)} · ${d} = ${ones(q) * d}, zusammen ${D}.` : `Im Kopf: ${q} · ${d} = ${D}.`),
            line(`Probe: ${D} : ${d} = ${q} – stimmt. In die Lücke gehört **${D}**.`),
          ],
        )],
      };
    }
    const q = randInt(rng, 3, 9), d = randInt(rng, 11, 19), D = d * q;
    return {
      steps: [step(
        "Welche Zahl gehört in die Lücke?",
        [text(`${D} : `, numMin(d, [
          mistake(D * q, `Die gesuchte Zahl muss kleiner als ${D} sein.`, `Durch die gesuchte Zahl wird ${D} geteilt, und es kommt ${q} heraus. Sie muss also kleiner als ${D} sein. Du hast malgenommen.`, "umk.groesse"),
          mistake(D - q, "Hier wird geteilt, nicht subtrahiert.", `Gesucht ist die Zahl, durch die du ${D} teilst. Du hast ${D} − ${q} gerechnet.`, "op.geteilt-minus"),
          mistake(q, `${q} ist das Ergebnis.`, `${q} steht schon hinter dem Gleichheitszeichen. Gesucht ist der Divisor.`, "umk.zahl-abgeschrieben"),
          mistake(d + 1, "Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${q} – du kommst über ${D}.`, "umk.pruefen-mal"),
          mistake(d - 1, "Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${q} – du kommst nicht bis ${D}.`, "umk.pruefen-mal"),
        ]), ` = ${q}`)],
        `Die Lücke steht hinter dem Geteilt-Zeichen. Wie oft passt ${q} in ${D}?`,
        `${D} : ${q} = ${d}, Probe: ${D} : ${d} = ${q}`,
        [
          line(`Gesucht ist der **Divisor**: die Zahl, durch die du ${D} teilst, damit ${q} herauskommt.`),
          line(`Das heißt: ${q} · □ = ${D}. Also rechnest du **${D} : ${q}**.`),
          line(`Im Kopf: ${divWay(D, q)}.`),
          line(`Probe: ${D} : ${d} = ${q} – stimmt. In die Lücke gehört **${d}**.`),
        ],
      )],
    };
  }
  const kind = randInt(rng, 0, 4);
  if (kind === 0) {
    const a = randInt(rng, 2, 9) * 10, x = randInt(rng, 2, 9) * 10;
    const A = a === x ? "den anderen Faktor" : String(a), zuA = a === x ? "zum anderen Faktor" : `zu ${a}`;
    return {
      steps: [step("Welche Zahl gehört in die Lücke?", [text(numMin(x, [
        mistake(x / 10, "Achte auf die Nullen: Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${A}: Es kommt eine Null zu wenig heraus. Zähle die Nullen: Im Ergebnis stehen zwei Nullen – eine gehört ${zuA}, die andere zur gesuchten Zahl.`, "umk.nullen"),
        mistake(x * 10, "Achte auf die Nullen: Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${A}: Es kommt eine Null zu viel heraus. Im Ergebnis stehen zwei Nullen – eine davon gehört ${zuA}.`, "umk.nullen"),
        mistake(x + 10, "Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${A} – du kommst über ${fmt(a * x)}. Rechne zuerst ohne Nullen: ${a / 10} · □ = ${a * x / 100}.`, "umk.pruefen-mal"),
        mistake(x - 10, "Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${A} – du kommst nicht bis ${fmt(a * x)}. Rechne zuerst ohne Nullen: ${a / 10} · □ = ${a * x / 100}.`, "umk.pruefen-mal"),
      ]), ` · ${a} = ${fmt(a * x)}`)], `Streiche bei beiden Zahlen die Nullen. Rechne dann ${a * x / 100} : ${a / 10}.`, `${fmt(a * x)} : ${a} = ${x}`, [
        line(`Gesucht ist ein Faktor: □ · ${a} = ${fmt(a * x)}. Die Umkehraufgabe ist ${fmt(a * x)} : ${a}.`),
        line(`Denke zuerst ohne die Nullen: ${a / 10} · □ = ${a * x / 100}. Einmaleins: ${a * x / 100} : ${a / 10} = ${x / 10}.`),
        line(`${fmt(a * x)} hat zwei Nullen am Ende. Eine steckt in ${a}, die andere gehört zur gesuchten Zahl.`),
        line(`Also: **${x}** · ${a} = ${fmt(a * x)}.`),
      ])],
    };
  }
  if (kind === 1) {
    const d = randInt(rng, 2, 9) * 10, q = randInt(rng, 2, 9) * 10;
    return {
      steps: [step("Welche Zahl gehört in die Lücke?", [text(numMin(d * q, [
        mistake(q / (d / 10), "Die Umkehraufgabe von „geteilt durch“ ist „mal“.", `Gesucht ist die Zahl, die durch ${d} geteilt ${q} ergibt. Sie muss größer sein als ${q}. Du hast geteilt statt malgenommen.`, "umk.mal-geteilt"),
        mistake(d * q / 10, "Achte auf die Nullen.", `Bei ${q} · ${d} haben beide Zahlen eine Null am Ende. Im Ergebnis stehen deshalb zwei Nullen – du hast eine vergessen.`, "umk.nullen"),
        mistake(d * q * 10, "Achte auf die Nullen.", `Bei ${q} · ${d} hat jede Zahl eine Null am Ende. Im Ergebnis stehen deshalb genau zwei Nullen hinter dem Einmaleins-Ergebnis – du hast eine zu viel angehängt.`, "umk.nullen"),
        mistake(q + d, "Die Umkehraufgabe von „geteilt durch“ ist „mal“.", `Du hast ${q} + ${d} gerechnet. Die Umkehrung von geteilt ist mal.`, "umk.mal-geteilt"),
        mistake(q, `${q} ist das Ergebnis.`, `${q} steht schon hinter dem Gleichheitszeichen. Gesucht ist die Zahl vorne, die geteilt wird.`, "umk.zahl-abgeschrieben"),
      ]), ` : ${d} = ${q}`)], `Multipliziere ${q} · ${d} ohne Nullen und hänge zwei Nullen an.`, `${q} · ${d} = ${fmt(d * q)}`, [
        line(`Gesucht ist der **Dividend**: die Zahl, die durch ${d} geteilt ${q} ergibt.`),
        line(`Umkehraufgabe: ${q} · ${d}. Rechne ohne Nullen: ${q / 10} · ${d / 10} = ${q * d / 100}.`),
        line(`Beide Faktoren haben eine Null – also kommen zwei Nullen an: ${q} · ${d} = ${fmt(d * q)}.`),
        line(`Probe: ${fmt(d * q)} : ${d} = ${q} – stimmt. In die Lücke gehört **${fmt(d * q)}**.`),
      ])],
    };
  }
  if (kind === 2) {
    const q = randInt(rng, 2, 9) * 10, d = randInt(rng, 11, 15), D = d * q;
    return {
      steps: [{ ...step("Welche Zahl gehört in die Lücke?", [text(`${fmt(D)} : `, numMin(d, [
        mistake(d * 10, "Achte auf die Nullen.", `Rechne deine Zahl mal ${q}: Es kommt eine Null zu viel heraus. Die Null am Ende von ${fmt(D)} entsteht schon durch die Null von ${q}.`, "umk.nullen"),
        mistake(d + 1, "Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${q} – du kommst über ${fmt(D)}.`, "umk.pruefen-mal"),
        mistake(d - 1, "Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${q} – du kommst nicht bis ${fmt(D)}.`, "umk.pruefen-mal"),
        mistake(q, `${q} ist das Ergebnis.`, `${q} steht schon hinter dem Gleichheitszeichen. Gesucht ist der Divisor.`, "umk.zahl-abgeschrieben"),
      ]), ` = ${q}`)], `Die Lücke steht hinter dem Geteilt-Zeichen. Wie oft passt ${q} in ${fmt(D)}?`, `${fmt(D)} : ${q} = ${d}`, [
        line(`Gesucht ist der **Divisor**: ${q} · □ = ${fmt(D)}. Also rechnest du ${fmt(D)} : ${q}.`),
        line(`Streiche bei beiden Zahlen eine Null: ${fmt(D / 10)} : ${q / 10}.`),
        line(`${divWay(D / 10, q / 10)}.`),
        line(`Probe: ${fmt(D)} : ${d} = ${q} – stimmt. In die Lücke gehört **${d}**.`),
      ]), hintRetry: `Streiche bei beiden Zahlen eine Null. Dann heißt die Frage: Wie oft passt ${q / 10} in ${fmt(D / 10)}?` }],
    };
  }
  // Stolperfall: Reihenfolge bei der Division
  const q = randInt(rng, 2, 6), d = randInt(rng, 11, 19), D = d * q;
  if (kind === 3) {
    return {
      steps: [step(
        "Welche Zahl gehört in die Lücke? Vorsicht!",
        [text(`${D} : `, numMin(d, [
          mistake(D * q, `Die gesuchte Zahl muss kleiner sein als ${D}.`, `Du hast malgenommen. Wenn du ${D} durch eine größere Zahl teilst, kommt nie ${q} heraus. Die gesuchte Zahl ist der Divisor – sie ist kleiner als ${D}.`, "umk.groesse"),
          mistake(q, `${q} ist das Ergebnis.`, `${q} steht schon hinter dem Gleichheitszeichen. Gesucht ist die Zahl, durch die geteilt wird.`, "umk.zahl-abgeschrieben"),
          mistake(D - q, "Hier wird geteilt, nicht subtrahiert.", `Gesucht ist die Zahl, durch die du ${D} teilst. Du hast ${D} − ${q} gerechnet.`, "op.geteilt-minus"),
          mistake(d + 1, "Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${q} – du kommst über ${D}.`, "umk.pruefen-mal"),
          mistake(d - 1, "Prüfe mit einer Multiplikation.", `Rechne deine Zahl mal ${q} – du kommst nicht bis ${D}.`, "umk.pruefen-mal"),
        ]), ` = ${q}`)],
        `Die Lücke steht bei ${D} : □ = ${q}. Welche Rolle hat sie?`,
        `${D} : ${q} = ${d}, denn ${D} : ${d} = ${q}`,
        [
          line(`Vorsicht: Gesucht ist der **Divisor** – die Zahl, durch die ${D} geteilt wird. Sie muss kleiner als ${D} sein.`),
          line(`${D} : □ = ${q} heißt: □ · ${q} = ${D}. Also rechnest du ${D} : ${q}.`),
          line(`Im Kopf: ${divWay(D, q)}.`),
          line(`Probe: ${D} : ${d} = ${q} – stimmt. In die Lücke gehört **${d}**.`),
        ],
      )],
    };
  }
  return {
    steps: [step(
      "Welche Zahl gehört in die Lücke? Vorsicht!",
      [text(numMin(D, [
        mistake(d, `${d} ist das Ergebnis.`, `Du hast das Ergebnis abgeschrieben. Die gesuchte Zahl wird durch ${q} geteilt, und es kommt ${d} heraus – sie muss also größer sein als ${d}.`, "umk.zahl-abgeschrieben"),
        mistake(d + q, "Die Umkehraufgabe von „geteilt durch“ ist „mal“.", `Du hast ${d} + ${q} gerechnet. Die Umkehrung von geteilt ist mal.`, "umk.mal-geteilt"),
        mistake(D + q, "Prüfe mit einer Division.", `Teile deine Zahl durch ${q} – es kommt nicht genau ${d} heraus.`, "umk.pruefen-geteilt"),
        mistake(D - q, "Prüfe mit einer Division.", `Teile deine Zahl durch ${q} – es kommt nicht genau ${d} heraus.`, "umk.pruefen-geteilt"),
        ...slips(d, "·", q),
      ]), ` : ${q} = ${d}`)],
      `Die Lücke steht bei □ : ${q} = ${d}. Welche Rolle hat sie?`,
      `${d} · ${q} = ${D}, denn ${D} : ${q} = ${d}`,
      [
        line(`Vorsicht: Gesucht ist der **Dividend** – die Zahl, die durch ${q} geteilt wird. Sie muss größer sein als ${d}.`),
        line(`□ : ${q} = ${d} heißt: ${d} · ${q} = □. Also rechnest du ${d} · ${q}.`),
        line(`Im Kopf: ${multWay(q, d)}.`),
        line(`Probe: ${D} : ${q} = ${d} – stimmt. In die Lücke gehört **${D}**.`),
      ],
    )],
  };
}

// kopf-mult-div-veraenderung -----------------------------------------------------------

const CHANGE_OPTIONS = ["wird doppelt so groß", "wird dreimal so groß", "wird viermal so groß", "wird halb so groß", "wird ein Viertel so groß", "bleibt gleich"];
const CHANGE_FACTORS = [2, 3, 4, 0.5, 0.25, 1];

function changeWord(f: number): string {
  return f === 2 ? CHANGE_OPTIONS[0] : f === 3 ? CHANGE_OPTIONS[1] : f === 4 ? CHANGE_OPTIONS[2] : f === 0.5 ? CHANGE_OPTIONS[3] : f === 0.25 ? CHANGE_OPTIONS[4] : CHANGE_OPTIONS[5];
}
const factorWord = (f: number) => (f >= 2 ? `das ${f}-Fache` : f === 0.5 ? "die Hälfte" : "ein Viertel");
const factorNice = (f: number) => (f === 2 ? "das Doppelte" : f === 3 ? "das Dreifache" : f === 4 ? "das Vierfache" : f === 0.5 ? "die Hälfte" : "ein Viertel");
const verb = (f: number) => (f === 2 ? "verdoppelt" : f === 3 ? "verdreifacht" : f === 4 ? "vervierfacht" : "halbiert");
const scaleBy = (n: number, f: number) => n * f;

/**
 * Fehlerhinweise für die Auswahl „Wie ändert sich der Wert?“ – f = richtige Änderung, single = Änderungen der
 * einzelnen Zahlen (für „nur eine Zahl beachtet“), swapped = Wert bei „Divisor wie Faktor behandelt“.
 */
function changeMistakes(f: number, single: number[], what: string, swapped?: number): OptionMistake[] {
  return CHANGE_OPTIONS.map((option, k): OptionMistake | null => {
    const g = CHANGE_FACTORS[k];
    if (g === f) return null;
    if (swapped !== undefined && g === swapped) return [option, "Beim Divisor ist es andersherum.", `Wenn der Divisor größer wird, teilst du in mehr Teile – jedes Teil wird kleiner. Wenn der Divisor kleiner wird, werden die Teile größer. Du hast den Divisor wie einen Faktor behandelt.`, "ver.divisor"];
    if (single.length > 1 && single.includes(g)) return [option, "Beide Zahlen verändern sich.", `Du hast nur auf eine der beiden Veränderungen geachtet. Überlege für jede Zahl einzeln, was mit dem ${what} passiert – und setze dann beides zusammen.`, "ver.beide"];
    if (g === 1) return [option, `Der ${what} ändert sich.`, `Rechne mit den neuen Zahlen nach und vergleiche mit dem alten Wert. Die Veränderungen gleichen sich hier nicht aus.`, "ver.nachrechnen"];
    if (g * f === 1) return [option, "Andersherum.", `Du hast die Richtung verwechselt. Rechne mit den neuen Zahlen nach: Ist das Ergebnis größer oder kleiner als vorher?`, "ver.richtung"];
    return [option, "Rechne mit den neuen Zahlen nach.", `Rechne den neuen Wert aus und vergleiche ihn mit dem alten: Wie oft passt der alte Wert hinein – oder umgekehrt?`, "ver.nachrechnen"];
  }).filter((m): m is OptionMistake => m !== null);
}

/** Wirkung einer einzelnen Veränderung als Satz */
const effectText = (f: number, what: string) => (f === 1 ? `bleibt der ${what} gleich` : `${changeWord(f).replace("wird", "wird der " + what)}`);

function multDivVeraenderung(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const cases: [number, number][] = level === 1 ? [[2, 1], [3, 1], [0.5, 1], [1, 2]] : [[2, 2], [2, 0.5], [0.5, 2], [0.5, 0.5], [4, 0.5], [0.5, 4]];
    const [fa, fb] = pick(rng, cases);
    let a = randInt(rng, 2, 12) * (fa === 0.5 ? 2 : 1), b = randInt(rng, 2, 12) * (fb === 0.5 ? 2 : 1);
    if (a === b) a += fa === 0.5 ? 2 : 1;
    const p = a * b;
    const na = scaleBy(a, fa), nb = scaleBy(b, fb);
    const f = fa * fb;
    const change = level === 1
      ? (fa !== 1 ? `der Faktor ${a} ${verb(fa)} wird` : `der Faktor ${b} ${verb(fb)} wird`)
      : `der Faktor ${a} ${verb(fa)} und der Faktor ${b} ${verb(fb)} wird`;
    const decide = text("Der Wert des Produkts ", selText(CHANGE_OPTIONS, changeWord(f), changeMistakes(f, level === 2 ? [fa, fb] : [], "Wert des Produkts")), ".");
    const compute = text(`${na} · ${nb} = `, num(na * nb, [
      mistake(p, "Das ist noch das alte Produkt.", `${p} ist ${a} · ${b}. Rechne jetzt mit den neuen Zahlen ${na} und ${nb}.`, "wa.altes-produkt"),
      mistake(na + nb, "Hier wird multipliziert.", `Zwischen ${na} und ${nb} steht ein Malzeichen. Du hast addiert.`, "op.mal-plus"),
      mistake(na * nb + (fa !== 1 ? nb : na), "Prüfe das Einmaleins.", "Du hast einmal zu viel gerechnet. Gehe die Einmaleins-Reihe noch einmal genau durch.", "mul.einmaleins"),
    ]));
    const changed = fa !== 1 ? `${a} → ${na}` : `${b} → ${nb}`;
    return {
      intro: [text("Gegeben ist ", { bold: `${a} · ${b} = ${p}` }, ".")],
      steps: [step(
        `Wie ändert sich der Wert des Produkts, wenn ${change}?`,
        level === 1 ? [compute, decide] : [decide],
        level === 1 ? `Was macht es mit ${p}, wenn der Faktor ${fa !== 1 ? a : b} ${verb(fa !== 1 ? fa : fb)} wird?` : `Prüfe zuerst ${a}, dann ${b}: Was macht jede Änderung mit dem Produkt?`,
        `${na} · ${nb} = ${na * nb}${f === 1 ? " – gleich wie vorher" : `, das ist ${factorWord(f)} von ${p}`}.`,
        level === 1
          ? [
            line(`Vorher: ${a} · ${b} = ${p}. Ein Faktor wird ${verb(fa !== 1 ? fa : fb)}: ${changed}.`),
            line(`Nachher: ${na} · ${nb} = ${na * nb}.`),
            line(`Vergleiche: ${na * nb} ist ${factorNice(f)} von ${p}. Wird ein Faktor ${verb(fa !== 1 ? fa : fb)}, wird auch das Produkt ${verb(fa !== 1 ? fa : fb)}.`),
            line(`Also: Der Wert des Produkts **${changeWord(f)}**.`),
          ]
          : [
            line(`Überlege für jeden Faktor einzeln. Faktor ${a} wird ${verb(fa)}: Dadurch ${effectText(fa, "Wert")}.`),
            line(`Faktor ${b} wird ${verb(fb)}: Dadurch ${effectText(fb, "Wert")}.`),
            line(f === 1 ? `Beides zusammen gleicht sich aus. Prüfe mit den Zahlen: ${na} · ${nb} = ${na * nb} – genau wie vorher ${p}.` : `Beides zusammen – prüfe mit den Zahlen: ${na} · ${nb} = ${na * nb}, das ist ${factorNice(f)} von ${p}.`),
            line(`Also: Der Wert des Produkts **${changeWord(f)}**.`),
          ],
      )],
    };
  }
  const cases: [number, number, string][] = [
    [2, 1, "der Dividend verdoppelt wird"],
    [1, 2, "der Divisor verdoppelt wird"],
    [2, 2, "Dividend und Divisor verdoppelt werden"],
    [2, 0.5, "der Dividend verdoppelt und der Divisor halbiert wird"],
    [0.5, 1, "der Dividend halbiert wird"],
    [1, 0.5, "der Divisor halbiert wird"],
    [0.5, 2, "der Dividend halbiert und der Divisor verdoppelt wird"],
    [0.5, 0.5, "Dividend und Divisor halbiert werden"],
  ];
  const [fD, fd, change] = pick(rng, cases);
  const d = randInt(rng, 2, 8) * 2, q = randInt(rng, 2, 6) * 4, D = d * q;
  const f = fD / fd;
  const nD = D * fD, nd = d * fd;
  const singles = [fD, 1 / fd].filter((x) => x !== 1);
  const lines = [
    ...(fD !== 1 ? [line(`Der Dividend wird ${verb(fD)}: Es wird ${fD > 1 ? "doppelt so viel" : "nur halb so viel"} verteilt – dadurch ${effectText(fD, "Quotient")}.`)] : []),
    ...(fd !== 1 ? [line(`Der Divisor wird ${verb(fd)}: Es wird in ${fd > 1 ? "doppelt so viele" : "halb so viele"} Teile geteilt – jedes Teil wird ${fd > 1 ? "halb so groß" : "doppelt so groß"}.`)] : []),
  ];
  return {
    intro: [text("Gegeben ist ", { bold: `${D} : ${d} = ${q}` }, ".")],
    steps: [step(
      `Wie ändert sich der Wert des Quotienten, wenn ${change}?`,
      [text("Der Wert des Quotienten ", selText(CHANGE_OPTIONS, changeWord(f), changeMistakes(f, singles.length > 1 ? singles : [], "Wert des Quotienten", fd !== 1 ? fD * fd : undefined)), ".")],
      `Wird mehr verteilt oder in mehr Teile geteilt? Prüfe mit ${D} : ${d}.`,
      `${nD} : ${nd} = ${nD / nd}${f === 1 ? " – gleich wie vorher" : `, das ist ${factorWord(f)} von ${q}`}.`,
      [
        line(`Denke an Verteilen: Der Dividend ${D} ist die Menge, der Divisor ${d} die Anzahl der Teile, ${q} ist die Größe eines Teils.`),
        ...lines,
        line(`Prüfe mit den Zahlen: ${nD} : ${nd} = ${nD / nd}${f === 1 ? ` – genau wie vorher ${q}` : `, das ist ${factorNice(f)} von ${q}`}.`),
        line(`Also: Der Wert des Quotienten **${changeWord(f)}**.`),
      ],
    )],
  };
}

// kopf-mult-div-sachaufgaben --------------------------------------------------------------

interface MultStory { context: string; intro: string; question: string; a: number; b: number; op: "·" | ":"; unit: string; reason?: string }

const SAME_MANY = "Die gleiche Anzahl kommt mehrmals vor – dafür rechnest du **mal**.";
const SHARE = "Eine Menge wird gleichmäßig aufgeteilt – dafür rechnest du **geteilt durch**.";
const FITS = "Gefragt ist, wie oft eine Zahl in eine andere hineinpasst – dafür rechnest du **geteilt durch**.";

function multStory(rng: Rng): MultStory {
  const name = pick(rng, NAMES);
  const list: (() => MultStory)[] = [
    () => { const k = pick(rng, [6, 10, 12]), n = randInt(rng, 5, 12); return { context: "eier", intro: `Bauer Nolte aus der Heide sammelt ${n * k} Eier. Er packt sie in Kartons zu je ${k} Eiern.`, question: "Wie viele Kartons füllt er?", a: n * k, b: k, op: ":", unit: "Kartons", reason: `Gefragt ist, wie oft ${k} Eier in ${n * k} Eier hineinpassen – dafür rechnest du **geteilt durch**.` }; },
    () => { const r = randInt(rng, 3, 5), n = randInt(rng, 12, 40); return { context: "sponsorenlauf", intro: `Beim Sponsorenlauf spendet ${gen(name)} Onkel ${r} € pro gelaufene Runde. Er spendet insgesamt ${n * r} €.`, question: `Wie viele Runden ist ${name} gelaufen?`, a: n * r, b: r, op: ":", unit: "Runden", reason: `Für jede Runde gibt es ${r} €. Gefragt ist, wie oft ${r} € in ${n * r} € stecken – dafür rechnest du **geteilt durch**.` }; },
    () => { const n = randInt(rng, 12, 24); return { context: "schwimmen", intro: `${name} trainiert für die Stadtmeisterschaft. Eine Bahn ist 25 m lang. Heute schwimmt ${name} ${n} Bahnen.`, question: "Wie viele Meter sind das?", a: n, b: 25, op: "·", unit: "m", reason: `${n}-mal werden 25 m geschwommen. ${SAME_MANY}` }; },
    () => { const r = randInt(rng, 12, 19), p = pick(rng, [12, 15, 20]); return { context: "aula", intro: `In der Aula stehen ${r} Stuhlreihen mit je ${p} Stühlen.`, question: "Wie viele Stühle sind es insgesamt?", a: r, b: p, op: "·", unit: "Stühle", reason: `${r} Reihen mit je ${p} Stühlen: ${SAME_MANY}` }; },
    () => { const t = pick(rng, [4, 6, 8]), m = t * randInt(rng, 4, 9); return { context: "muffins", intro: `Für das Schulfest backt die 5a ${m} Muffins. Sie verteilt sie gleichmäßig auf ${t} Teller.`, question: "Wie viele Muffins liegen auf jedem Teller?", a: m, b: t, op: ":", unit: "Muffins", reason: SHARE }; },
    () => { const s = pick(rng, [6, 8, 9, 12]), p = randInt(rng, 12, 30); return { context: "stickeralbum", intro: `In ein Stickeralbum passen auf jede Seite ${s} Sticker. Das Album hat ${p} Seiten.`, question: "Wie viele Sticker passen hinein?", a: p, b: s, op: "·", unit: "Sticker", reason: `${p} Seiten mit je ${s} Stickern: ${SAME_MANY}` }; },
    () => { const c = randInt(rng, 3, 5), k = randInt(rng, 24, 29); return { context: "bus", intro: `${c} Klassen mit je ${k} Kindern fahren zum Tierpark.`, question: "Wie viele Kinder fahren mit?", a: c, b: k, op: "·", unit: "Kinder", reason: `${c} Klassen mit je ${k} Kindern: ${SAME_MANY}` }; },
    () => { const days = randInt(rng, 3, 5), km = randInt(rng, 3, 9) * 5; return { context: "radtour", intro: `Auf einer Radtour an der Nordsee fährt die Familie ${days} Tage lang jeden Tag ${km} km.`, question: "Wie viele Kilometer fährt sie insgesamt?", a: days, b: km, op: "·", unit: "km", reason: `${days} Tage mit je ${km} km: ${SAME_MANY}` }; },
    () => { const g = pick(rng, [4, 5, 6]), n = g * randInt(rng, 4, 8); return { context: "sportfest", intro: `Beim Sportfest werden ${n} Kinder in ${g} gleich große Staffeln eingeteilt.`, question: "Wie viele Kinder sind in jeder Staffel?", a: n, b: g, op: ":", unit: "Kinder", reason: SHARE }; },
    () => { const p = pick(rng, [3, 4, 5]), n = randInt(rng, 7, 15); return { context: "minigolf", intro: `Eine Runde Minigolf kostet ${p} €. ${n} Kinder aus der Klasse spielen je eine Runde.`, question: "Wie viel Euro kostet das zusammen?", a: n, b: p, op: "·", unit: "€", reason: `${n} Kinder zahlen je ${p} €: ${SAME_MANY}` }; },
  ];
  // Mal- und Geteilt-Geschichten etwa gleich oft, damit die Lösung nicht an der Rechenart zu erraten ist
  const wantMul = chance(rng, 0.5);
  let story = pick(rng, list)();
  for (let i = 0; i < 30 && (story.op === "·") !== wantMul; i++) story = pick(rng, list)();
  return story;
}

function multDivSachaufgaben(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const s = multStory(rng);
    const v = s.op === "·" ? s.a * s.b : s.a / s.b;
    const wrong = s.op === "·" ? s.a + s.b : s.a * s.b;
    const hint = `Was beschreiben ${fmt(s.a)} und ${fmt(s.b)}: gleiche Anzahl mehrmals oder Verteilen?`;
    const gapMistakes = [
      mistake(wrong, s.op === "·" ? "Plus passt hier nicht – die gleiche Zahl kommt mehrmals vor." : "Mal passt hier nicht – das Ergebnis muss kleiner werden.", s.op === "·" ? `Du hast ${fmt(s.a)} + ${s.b} gerechnet. In der Geschichte kommt die gleiche Anzahl aber mehrmals vor – das rechnest du mit mal.` : `Du hast ${fmt(s.a)} · ${s.b} gerechnet. Dabei wird die Zahl größer – beim Aufteilen muss sie aber kleiner werden.`, "sach.rechenart"),
      ...(s.op === "·"
        ? [
          mistake(v + s.b, s.a <= 10 && s.b <= 10 ? "Prüfe das Einmaleins." : "Prüfe die Multiplikation.", `Du hast die ${s.b} einmal zu oft genommen. ${s.a}-mal ${s.b} – zähle genau.`, "mul.einmaleins"),
          mistake(v - s.b, s.a <= 10 && s.b <= 10 ? "Prüfe das Einmaleins." : "Prüfe die Multiplikation.", `Du hast die ${s.b} einmal zu wenig genommen. ${s.a}-mal ${s.b} – zähle genau.`, "mul.einmaleins"),
          ...slips(s.a, "·", s.b).filter((m) => m.message !== "Hier wird malgenommen." && m.message !== "Prüfe das Einmaleins."),
          ...(s.a <= 12 && s.b <= 12 ? [
            mistake(v + s.a, "Prüfe das Einmaleins.", `Das ist eine Nachbaraufgabe aus dem Einmaleins. Rechne ${s.a} · ${s.b} noch einmal genau – zum Beispiel über eine Aufgabe, die du sicher weißt.`, "mul.einmaleins"),
            mistake(v - s.a, "Prüfe das Einmaleins.", `Das ist eine Nachbaraufgabe aus dem Einmaleins. Rechne ${s.a} · ${s.b} noch einmal genau – zum Beispiel über eine Aufgabe, die du sicher weißt.`, "mul.einmaleins"),
          ] : []),
          ...(s.b % 10 === 0 || s.a % 10 === 0 ? [mistake(v / 10, "Achte auf die Null.", "Rechne erst ohne die Null und hänge sie danach wieder an.", "mul.nullen")] : []),
          ...(s.b > 10 && s.b % 10 !== 0 ? [mistake(s.a * tens(s.b), "Die Einer fehlen noch.", `Du hast nur ${s.a} · ${tens(s.b)} gerechnet. Auch ${s.a} · ${ones(s.b)} gehört dazu.`, "mul.teil-fehlt")] : []),
          ...(s.a > 10 && s.a % 10 !== 0 ? [mistake(tens(s.a) * s.b, "Die Einer fehlen noch.", `Du hast nur ${tens(s.a)} · ${s.b} gerechnet. Auch ${ones(s.a)} · ${s.b} gehört dazu.`, "mul.teil-fehlt")] : []),
        ]
        : [
          mistake(s.a - s.b, "Hier wird geteilt, nicht subtrahiert.", `Du hast ${fmt(s.a)} − ${s.b} gerechnet. Hier wird aber nichts weggenommen, sondern ${s.reason === SHARE ? "gleichmäßig aufgeteilt" : "gefragt, wie oft die Zahl hineinpasst"}.`, "op.geteilt-minus"),
          mistake(v + 1, "Prüfe mit der Umkehraufgabe.", `Rechne dein Ergebnis mal ${v === s.b ? "den Divisor" : s.b} – du kommst über ${fmt(s.a)}.`, "div.quotient"),
          mistake(v - 1, "Prüfe mit der Umkehraufgabe.", `Rechne dein Ergebnis mal ${v === s.b ? "den Divisor" : s.b} – du kommst nicht bis ${fmt(s.a)}.`, "div.quotient"),
        ]),
    ];
    const opWhy = "Lies die Geschichte noch einmal: Kommt die gleiche Anzahl mehrmals vor? Oder wird eine Menge aufgeteilt bzw. gefragt, wie oft etwas hineinpasst?";
    const content: Content[] = level === 1
      ? [text(numMin(v, gapMistakes), ` ${s.unit}`)]
      : [text(`${fmt(s.a)} `, selText(["+", "−", "·", ":"], s.op, [
        ["+", "Plus passt hier nicht.", opWhy, "sach.rechenart"],
        ["−", "Minus passt hier nicht.", opWhy, "sach.rechenart"],
        [s.op === "·" ? ":" : "·", s.op === "·" ? "Geteilt passt hier nicht." : "Mal passt hier nicht.", opWhy, "sach.rechenart"],
      ]), ` ${s.b} = `, numMin(v, gapMistakes), ` ${s.unit}`)];
    return {
      context: s.context,
      intro: [text(s.intro)],
      steps: [step(s.question, content, hint, `${fmt(s.a)} ${s.op} ${s.b} = ${fmt(v)} ${s.unit}`, [
        line(`Welche Rechenart passt? ${s.reason ?? (s.op === "·" ? SAME_MANY : FITS)}`),
        line(`Die Rechnung heißt: **${fmt(s.a)} ${s.op} ${s.b}**.`),
        line(s.op === "·" ? `Im Kopf: ${s.b > 10 && s.b % 10 !== 0 && s.a < 10 ? multWay(s.a, s.b) : s.a > 10 && s.a % 10 !== 0 ? `${tens(s.a)} · ${s.b} = ${tens(s.a) * s.b} und ${ones(s.a)} · ${s.b} = ${ones(s.a) * s.b}, zusammen ${fmt(v)}` : `${s.a} · ${s.b} = ${fmt(v)}`}.` : `Im Kopf: ${divWay(s.a, s.b)}. Probe: ${v} · ${s.b} = ${fmt(s.a)} – stimmt.`),
        line(`Antwort: **${fmt(v)} ${s.unit}**.`),
      ])],
    };
  }
  const name = pick(rng, NAMES);
  type Multi = { context: string; intro: string; q1: string; v1: number; u1: string; calc1: string; q2: string; v2: number; u2: string; calc2: string; hint: string; unitMistake: number };
  const list: (() => Multi)[] = [
    () => { const n = pick(rng, [20, 24, 40]), s = pick(rng, [30, 45]); const t = n * s; return { context: "einheit: schwimmen", intro: `${name} schwimmt ${n} Bahnen. Für jede Bahn braucht ${name} etwa ${s} Sekunden.`, q1: "Wie viele Sekunden sind das?", v1: t, u1: "s", calc1: `${n} · ${s} s = ${fmt(t)} s`, q2: "Wie viele Minuten sind das?", v2: t / 60, u2: "min", calc2: `${fmt(t)} s : 60 = ${t / 60} min`, hint: "1 min = 60 s", unitMistake: t / 100 }; },
    () => { const m = pick(rng, [25, 50, 75]), c = pick(rng, [4, 8, 12]); const t = m * c; return { context: "einheit: telefon", intro: `${name} telefoniert mit dem Handy ins Ausland. Jede Minute kostet ${c} ct. Das Gespräch dauert ${m} Minuten.`, q1: "Wie viel Cent kostet das Gespräch?", v1: t, u1: "ct", calc1: `${m} · ${c} ct = ${t} ct`, q2: "Wie viel Euro sind das?", v2: t / 100, u2: "€", calc2: `${t} ct : 100 = ${t / 100} €`, hint: "1 € = 100 ct", unitMistake: t / 10 }; },
    () => { const n = pick(rng, [5, 10, 15]), m = 12; const t = n * m; return { context: "einheit: backen", intro: `Für den Kuchenbasar backt die Klasse ${n} Bleche Kekse nacheinander. Jedes Blech braucht ${m} Minuten im Ofen.`, q1: "Wie viele Minuten dauert das Backen?", v1: t, u1: "min", calc1: `${n} · ${m} min = ${t} min`, q2: "Wie viele Stunden sind das?", v2: t / 60, u2: "h", calc2: `${t} min : 60 = ${t / 60} h`, hint: "1 h = 60 min", unitMistake: t / 100 }; },
    () => { const n = pick(rng, [20, 40, 60]), c = pick(rng, [85, 95, 45, 65]); const t = n * c; return { context: "einheit: hefte", intro: `Die Schule kauft ${n} Hefte. Ein Heft kostet ${c} ct.`, q1: "Wie viel Cent kosten die Hefte?", v1: t, u1: "ct", calc1: `${n} · ${c} ct = ${fmt(t)} ct`, q2: "Wie viel Euro sind das?", v2: t / 100, u2: "€", calc2: `${fmt(t)} ct : 100 = ${t / 100} €`, hint: "1 € = 100 ct", unitMistake: t / 10 }; },
    () => { const n = pick(rng, [8, 16, 24]), l = 125; const t = n * l; return { context: "einheit: seil", intro: `Für die Kletter-AG werden ${n} Seilstücke gebraucht, jedes ${l} cm lang.`, q1: "Wie viele Zentimeter Seil sind das?", v1: t, u1: "cm", calc1: `${n} · ${l} cm = ${fmt(t)} cm`, q2: "Wie viele Meter sind das?", v2: t / 100, u2: "m", calc2: `${fmt(t)} cm : 100 = ${t / 100} m`, hint: "1 m = 100 cm", unitMistake: t / 10 }; },
    () => { const r = pick(rng, [5, 10, 15]), m = 400; const t = r * m; return { context: "einheit: laufen", intro: `Beim Lauftraining läuft ${name} ${r} Runden auf der 400-m-Bahn.`, q1: "Wie viele Meter sind das?", v1: t, u1: "m", calc1: `${r} · ${m} m = ${fmt(t)} m`, q2: "Wie viele Kilometer sind das?", v2: t / 1000, u2: "km", calc2: `${fmt(t)} m : 1000 = ${t / 1000} km`, hint: "1 km = 1000 m", unitMistake: t / 100 }; },
    () => { const n = pick(rng, [20, 40]), g = 150; const t = n * g; return { context: "einheit: aepfel", intro: `Für die Apfelschorle beim Schulfest werden ${n} Äpfel gekauft. Ein Apfel wiegt etwa ${g} g.`, q1: "Wie viel Gramm wiegen die Äpfel?", v1: t, u1: "g", calc1: `${n} · ${g} g = ${fmt(t)} g`, q2: "Wie viel Kilogramm sind das?", v2: t / 1000, u2: "kg", calc2: `${fmt(t)} g : 1000 = ${t / 1000} kg`, hint: "1 kg = 1000 g", unitMistake: t / 100 }; },
    () => { const n = pick(rng, [10, 20, 30]), s = pick(rng, [90, 120]); const t = n * s; return { context: "einheit: kletterpark", intro: `Im Kletterpark im Harz schafft die Gruppe ${n} Stationen. Für jede Station braucht sie etwa ${s} Sekunden.`, q1: "Wie viele Sekunden sind das?", v1: t, u1: "s", calc1: `${n} · ${s} s = ${t} s`, q2: "Wie viele Minuten sind das?", v2: t / 60, u2: "min", calc2: `${t} s : 60 = ${t / 60} min`, hint: "1 min = 60 s", unitMistake: t / 100 }; },
  ];
  const s = pick(rng, list)();
  const [n1, f1] = s.calc1.split(" = ")[0].split(" · ").map((part) => Number(part.replace(/[^\d]/g, "")));
  const factor = s.v1 / s.v2;
  return {
    context: s.context,
    intro: [text(s.intro)],
    steps: [
      step(s.q1, [text(num(s.v1, [
        mistake(n1 + f1, "Die gleiche Anzahl kommt mehrmals vor – das ist „mal“.", `Du hast ${n1} + ${f1} gerechnet. Es sind aber ${n1}-mal ${f1} ${s.u1} – das rechnest du mit mal.`, "op.mal-plus"),
        mistake(s.v1 + f1, "Prüfe die Multiplikation.", `Du hast einmal ${f1} ${s.u1} zu viel gerechnet. Es sind genau ${n1}-mal ${f1} ${s.u1}.`, "mul.pruefen"),
        mistake(s.v1 - f1, "Prüfe die Multiplikation.", `Du hast einmal ${f1} ${s.u1} zu wenig gerechnet. Es sind genau ${n1}-mal ${f1} ${s.u1}.`, "mul.pruefen"),
        mistake(n1 % 10 === 0 || f1 % 10 === 0 ? s.v1 / 10 : NaN, "Achte auf die Nullen.", `Rechne erst ohne Nullen und hänge sie dann alle wieder an – bei beiden Faktoren.`, "mul.nullen"),
      ]), ` ${s.u1}`)], `In der Geschichte kommen ${n1} und ${f1} vor. Welche Rechenart passt?`, s.calc1, [
        line(`${n1}-mal kommen ${f1} ${s.u1} vor. ${SAME_MANY}`),
        line(`Rechnung: ${n1} · ${f1} ${s.u1}.`),
        line(`Im Kopf: ${f1 > 10 && f1 % 10 !== 0 && n1 % 10 === 0 ? `${n1 / 10} · ${f1} = ${n1 / 10 * f1}, mit einer Null dahinter: ${fmt(s.v1)}` : n1 % 10 === 0 && f1 % 10 === 0 ? `${n1 / 10} · ${f1 / 10} = ${n1 * f1 / 100}, mit zwei Nullen dahinter: ${fmt(s.v1)}` : n1 % 10 === 0 ? `${n1 / 10} · ${f1} = ${n1 / 10 * f1}, mit einer Null dahinter: ${fmt(s.v1)}` : `${n1} · ${f1} = ${fmt(s.v1)}`}.`),
        line(`Antwort: **${fmt(s.v1)} ${s.u1}**.`),
      ]),
      step(s.q2, [text(num(s.v2, [
        mistake(s.unitMistake, `Achte auf die Umrechnungszahl: ${s.hint}.`, `Du hast mit der falschen Umrechnungszahl geteilt. Schau genau hin: ${s.hint}. Durch diese Zahl musst du teilen.`, "sw.sach-einheit"),
        mistake(s.v1, "Rechne noch in die neue Einheit um.", `${fmt(s.v1)} ist die Anzahl in ${s.u1}. Gefragt ist die Anzahl in ${s.u2} – dafür musst du umrechnen.`, "sw.sach-einheit"),
        mistake(s.v1 * factor, "Beim Umrechnen in eine größere Einheit wird die Zahl kleiner.", `${s.u2} ist die größere Einheit. Davon brauchst du weniger – also teilst du durch die Umrechnungszahl, statt malzunehmen.`, "sw.sach-einheit-richtung"),
        mistake(s.v2 + 1, "Prüfe mit der Umkehraufgabe.", `Rechne dein Ergebnis mal die Umrechnungszahl: Du kommst über ${fmt(s.v1)}.`, "div.quotient"),
        mistake(s.v2 > 1 ? s.v2 - 1 : NaN, "Prüfe mit der Umkehraufgabe.", `Rechne dein Ergebnis mal die Umrechnungszahl: Du kommst nicht bis ${fmt(s.v1)}.`, "div.quotient"),
      ]), ` ${s.u2}`)], `Rechne ${fmt(s.v1)} ${s.u1} in ${s.u2} um: ${s.hint}.`, s.calc2, [
        line(`Rechne um: **${s.hint}**. ${s.u2} ist die größere Einheit – du teilst also durch ${fmt(factor)}.`),
        line(`${fmt(s.v1)} ${s.u1} : ${fmt(factor)} – wie oft passen ${fmt(factor)} in ${fmt(s.v1)}?`),
        line(factor === 60 ? `Im Kopf: ${divWay(s.v1, 60)}. Probe: ${s.v2} · 60 = ${fmt(s.v1)} – stimmt.` : `Beim Teilen durch ${fmt(factor)} fallen ${factor === 100 ? "zwei Nullen" : "drei Nullen"} weg: ${fmt(s.v1)} : ${fmt(factor)} = ${fmt(s.v2)}.`),
        line(`Antwort: **${fmt(s.v2)} ${s.u2}**.`),
      ]),
    ],
  };
}

// ===========================================================================
// 2.3 Rechnen mit allen Grundrechenarten

/** Zufallsausdruck: erzeugt mit make, bis Wert und alle Zwischenwerte natürlich und ≤ max sind. */
function findExpr(_rng: Rng, make: () => Expr, max: number, min = 1): Expr {
  for (let i = 0; i < 2000; i++) {
    const e = make();
    const v = evaluate(e);
    if (Number.isFinite(v) && v >= min && friendly(e, max) && clean(e)) return e;
  }
  return E(E(12, "+", 8), "·", 3);
}

const strich = (rng: Rng): Op => pick(rng, ["+", "−"] as Op[]);
const punkt = (rng: Rng): Op => pick(rng, ["·", ":"] as Op[]);

/** Typische Fehlwerte: von links nach rechts / Klammern übersehen */
function orderMistakes(e: Expr): Mistake[] {
  const list = tokens(e);
  const out: Mistake[] = [];
  const nb = evalNoBrackets(list);
  const ltr = evalLeftToRight(list);
  const v = evaluate(e);
  if (Number.isFinite(nb) && nb !== v) out.push(mistake(nb, "Rechne zuerst, was in der Klammer steht.", undefined, "term.klammer"));
  if (Number.isFinite(ltr) && ltr !== v && ltr !== nb) out.push(mistake(ltr, "Punktrechnung geht vor Strichrechnung.", undefined, "term.punkt-strich"));
  return out;
}

// Freie Kette für Rechenausdrücke (klammern, punkt-vor-strich, eckige-klammern, sachaufgaben) --------------
// Das Kind schreibt seinen Weg selbst auf, Zeile für Zeile (Termwert-Kette, evalchain.ts, ohne Variable, eval.minLines 1).
// Jede Zeile muss denselben Wert haben wie der Ausdruck. Falsche Reihenfolge (Klammer nicht zuerst, Punkt vor Strich vergessen)
// ergibt einen anderen Wert und wird so erkannt. Die Kette kennt nur runde Klammern: Aus [ ] in der Aufgabe wird ( ) in der Kette.

const roundBr = (s: string) => s.replace(/\[/g, "(").replace(/\]/g, ")");
const brOf = (x: Expr): Expr => (typeof x === "number" ? x : { ...x, br: "()" });
const opsIn = (e: Expr): Op[] => tokens(e).filter((x): x is Op => typeof x !== "number");

/** Klammergruppen (erzwungene und nötige); top = nur die äußersten */
function groupsIn(e: Expr, top: boolean, parent?: { op: Op; right: boolean }): Exclude<Expr, number>[] {
  if (typeof e === "number") return [];
  const own = parent && (e.br !== undefined || needsParens(e, parent.op, parent.right));
  if (own && top) return [e];
  return [...(own ? [e] : []), ...groupsIn(e.a, top, { op: e.op, right: false }), ...groupsIn(e.b, top, { op: e.op, right: true })];
}

/** Begründung für den nächsten Rechenschritt */
function stepReason(cur: Exclude<Expr, number>, target: Exclude<Expr, number>, afterGroup: boolean): string {
  const ops = opsIn(cur), tops = groupsIn(cur, true), all = groupsIn(cur, false);
  if (!tops.length) {
    if (ops.length === 1) return "Zum Schluss bleibt eine Rechnung.";
    return prec(target.op) === 2 && ops.some((o) => prec(o) === 1) ? "Punktrechnung geht vor Strichrechnung." : "Sonst rechnest du von links nach rechts.";
  }
  if (all.includes(target)) {
    if (target.br === "[]") return "Jetzt kommt die eckige Klammer.";
    if (all.length > tops.length) return "Zuerst die innere Klammer.";
    return afterGroup ? "Dann die nächste Klammer." : "Zuerst die Klammer.";
  }
  return prec(target.op) === 2 && opsIn(tops[0]).some((o) => prec(o) === 1) ? "In der Klammer geht Punkt vor Strich." : "In der Klammer rechnest du von links nach rechts.";
}

function chainOverview(e: Expr): string {
  const s = show(e), ops = opsIn(e), tops = groupsIn(e, true);
  const mixed = ops.some((o) => prec(o) === 2) && ops.some((o) => prec(o) === 1);
  if (s.includes("[")) return `In **${s}** stecken zwei Klammern ineinander. Du rechnest von innen nach außen. Erst die runde Klammer, dann die eckige, dann der Rest.`;
  if (tops.length) return `In **${s}** ${tops.length === 1 ? "steht eine Klammer" : "stehen Klammern"}. Was in der Klammer steht, rechnest du zuerst. ${ops.some((o) => prec(o) === 2) ? "Danach gilt Punkt vor Strich." : "Danach rechnest du von links nach rechts."}`;
  if (mixed) return `In **${s}** kommen Punktrechnung (· oder :) und Strichrechnung (+ oder −) vor. Punktrechnung geht vor Strichrechnung.`;
  return `In **${s}** kommt nur ${ops.some((o) => prec(o) === 2) ? "Punkt" : "Strich"}rechnung vor. Dann rechnest du von links nach rechts.`;
}

/** Lösungsweg: Überblick, dann jeder Schritt mit Begründung (die Rechnung in eigener Spalte), am Ende der Rechenbaum */
function chainWorked(e: Expr, tree: boolean): WorkedLine[] {
  const out: WorkedLine[] = [line(chainOverview(e))];
  let cur: Expr = e, afterGroup = false;
  while (typeof cur !== "number") {
    const st = ruleSteps(cur)[0];
    const target = st.node as Exclude<Expr, number>;
    const reason = stepReason(cur as Exclude<Expr, number>, target, afterGroup);
    afterGroup = groupsIn(cur, false).includes(target);
    cur = replaceNode(cur, target, st.value);
    const last = typeof cur === "number";
    out.push(wl(last ? reason : `${reason} Es bleibt ${show(cur)}.`, [`${fmt(st.a)} ${st.op} ${fmt(st.b)} = ${fmt(st.value)}`], ...(last && tree ? [fullTree(e)] : [])));
  }
  return out;
}

/** erste Rechnung des Wegs, z. B. „45 + 20“ */
const firstCalc = (e: Expr) => { const s = ruleSteps(e)[0]; return `${fmt(s.a)} ${s.op} ${fmt(s.b)}`; };

/**
 * Schritt mit freier Kette zu einem Ausdruck. tail = Satz(e) nach „Berechne …“, shown = Ergebnis mit Einheit für den Lösungsweg.
 * Tipp fragt, zweiter Tipp nennt einen möglichen ersten Schritt.
 */
function exprChain(e: Expr, p: { tail: string; hint: string; retry: string; tree?: boolean; shown?: string }): Step {
  const v = evaluate(e);
  const lines = chain(e).split(" = ").slice(1).map(roundBr);
  return freeTask(roundBr(show(e)), v, 0, `Berechne $${plainToTex(show(e))}$. ${p.tail}`, {
    lines, hint: p.hint, retry: p.retry, worked: chainWorked(e, !!p.tree),
  }, p.shown ?? fmt(v));
}

const EACH_LINE = "Schreibe jeden Rechenschritt in eine neue Zeile.";

// rechenausdruck-klammern ------------------------------------------------------

/** Rechenfehler innerhalb eines Rechenschritts a op b (für Zwischenergebnis-Lücken) */
function stepMistakes(node: Exclude<Expr, number>, hide: number[] = []): Mistake[] {
  const a = evaluate(node.a), b = evaluate(node.b);
  return exprMistakes(E(a, node.op, b), { hide });
}

function klammern(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const e = findExpr(rng, () => {
      const inner = P(randInt(rng, 12, 80), strich(rng), randInt(rng, 5, 40));
      return chance(rng, 0.7) ? E(randInt(rng, 40, 150), strich(rng), inner) : E(inner, strich(rng), randInt(rng, 5, 40));
    }, 250);
    if (orderMistakes(e).length === 0) return klammern(1, rng);
    return {
      steps: [exprChain(e, {
        tail: `Rechne zuerst die Klammer, dann den Rest. ${EACH_LINE}`,
        hint: `Welcher Teil von ${show(e)} steht in der Klammer? Was rechnest du deshalb zuerst?`,
        retry: `Du kannst mit der Klammer beginnen. Das ist die Rechnung ${firstCalc(e)}.`,
        tree: true,
      })],
    };
  }
  const e = level === 2
    ? findExpr(rng, () => {
      return E(E(randInt(rng, 80, 200), "−", P(randInt(rng, 12, 60), strich(rng), randInt(rng, 3, 30))), "−", P(randInt(rng, 10, 50), strich(rng), randInt(rng, 3, 30)));
    }, 200)
    : findExpr(rng, () => pick(rng, [
      () => E(randInt(rng, 3, 9), "·", P(randInt(rng, 10, 40), strich(rng), randInt(rng, 2, 15))),
      () => E(P(randInt(rng, 20, 90), strich(rng), randInt(rng, 5, 40)), ":", randInt(rng, 2, 9)),
      () => E(P(randInt(rng, 3, 15), strich(rng), randInt(rng, 2, 9)), "·", P(randInt(rng, 3, 12), strich(rng), randInt(rng, 1, 8))),
      () => E(randInt(rng, 10, 90), strich(rng), E(randInt(rng, 2, 9), "·", P(randInt(rng, 3, 12), strich(rng), randInt(rng, 1, 8)))),
      () => E(E(P(randInt(rng, 3, 20), strich(rng), randInt(rng, 2, 12)), "·", randInt(rng, 2, 9)), strich(rng), randInt(rng, 5, 60)),
      () => E(randInt(rng, 50, 150), "−", E(P(randInt(rng, 10, 60), strich(rng), randInt(rng, 2, 30)), ":", randInt(rng, 2, 9))),
    ])(), 400);
  return {
    steps: [exprChain(e, {
      tail: `Achte auf die Vorrangregeln. ${EACH_LINE}`,
      hint: level === 2
        ? `Wie viele Klammern stehen in ${show(e)}? Mit welcher beginnst du?`
        : `Was steht in ${show(e)} in Klammern? Wo steht ein Mal- oder Geteiltzeichen?`,
      retry: level === 2
        ? `Du kannst mit der linken Klammer beginnen. Das ist die Rechnung ${firstCalc(e)}.`
        : `Du kannst mit der Klammer beginnen. Das ist die Rechnung ${firstCalc(e)}.`,
      tree: true,
    })],
  };
}

// rechenausdruck-punkt-vor-strich ------------------------------------------------------

/** Enthält der Ausdruck einen Trivialschritt x : x? */
const trivialDivision = (x: Expr) => calcSteps(x).some((s) => s.op === ":" && s.a === s.b);

function punktVorStrich(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const e = findExpr(rng, () => {
      const p = E(randInt(rng, 2, 12), punkt(rng), randInt(rng, 2, 12));
      return chance(rng, 0.5) ? E(randInt(rng, 5, 90), strich(rng), p) : E(p, strich(rng), randInt(rng, 3, 60));
    }, 200);
    const node = e as Exclude<Expr, number>;
    const pNode = (typeof node.a !== "number" ? node.a : node.b) as Exclude<Expr, number>;
    const ltr = evalLeftToRight(tokens(e));
    if (!Number.isFinite(ltr) || ltr === evaluate(e)) return punktVorStrich(1, rng);
    return {
      steps: [exprChain(e, {
        tail: `Rechne zuerst die Punktrechnung. ${EACH_LINE}`,
        hint: `Welche Rechenzeichen stehen in ${show(e)}? Welche Rechnung kommt zuerst dran?`,
        retry: `Du kannst mit ${show(pNode)} beginnen. Das ist die Punktrechnung.`,
      })],
    };
  }
  let e: Expr;
  if (level === 2) {
    // ohne Trivialschritte wie 9 : 9 (Aufgabe wäre sonst entartet)
    e = findExpr(rng, () => { const x = E(E(randInt(rng, 2, 12), punkt(rng), randInt(rng, 2, 12)), strich(rng), E(randInt(rng, 2, 12), punkt(rng), randInt(rng, 2, 12))); return trivialDivision(x) ? 0 : x; }, 200);
  } else {
    e = findExpr(rng, () => {
      const n = randInt(rng, 4, 5);
      const ops = shuffle(rng, ["+", "−", "·", ":", pick(rng, OPS)]).slice(0, n - 1) as Op[];
      if (!ops.some((o) => prec(o) === 2) || !ops.some((o) => prec(o) === 1) || prec(ops[0]) === 2 && ops.slice(1).every((o) => prec(o) === 1)) return 0;
      const nums = Array.from({ length: n }, () => randInt(rng, 2, 15));
      const x = parseTokens(interleave(nums, ops));
      // ohne Trivialschritte (15 : 15) und ohne Aufgaben, bei denen „stur von links“ zufällig auch richtig ist
      return trivialDivision(x) || evalLeftToRight(tokens(x)) === evaluate(x) ? 0 : x;
    }, 300);
  }
  return {
    steps: [exprChain(e, {
      tail: `Achte auf „Punkt vor Strich“. ${EACH_LINE}`,
      hint: `Welche Rechenzeichen stehen in ${show(e)}? Welche Rechnung geht vor?`,
      retry: `Du kannst mit der ersten Punktrechnung ${firstCalc(e)} beginnen.`,
      tree: level === 3,
    })],
  };
}

// rechenausdruck-vorrangregeln-vergleich ------------------------------------------------------

/** Kurzer Rechenweg nach den Vorrangregeln: „3 · 4 = 12, dann 5 + 12 = 17“ */
const ruleWay = (e: Expr) => ruleSteps(e).map((s) => `${fmt(s.a)} ${s.op} ${fmt(s.b)} = ${fmt(s.value)}`).join(", dann ");

function vorrangVergleich(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // „ja“ (Klammer ändert etwas) und „nein“ etwa gleich oft
    const wantSame = chance(rng, 0.45);
    for (let i = 0; i < 600; i++) {
      const nums = [randInt(rng, 10, 90), randInt(rng, 2, 40), randInt(rng, 2, 30)];
      const ops: Op[] = [pick(rng, OPS), pick(rng, OPS)];
      if (ops.every((o) => prec(o) === 2)) continue;
      const plain = withBracket(nums, ops);
      const alt = [withBracket(nums, ops, 0, 1), withBracket(nums, ops, 1, 2)];
      const other = alt.find((x) => show(x).replace(/[()]/g, "") === show(plain) && tokens(x).join() === tokens(plain).join() && evaluate(x) !== evaluate(plain)) ?? pick(rng, alt);
      const v1 = evaluate(plain), v2 = evaluate(other);
      if (!friendly(plain, 400) || !friendly(other, 400) || v1 < 1 || v2 < 1 || degenerate(plain) || degenerate(other)) continue;
      const same = v1 === v2;
      if (same !== wantSame) continue;
      const cmpWhy = "Vergleiche deine beiden Ergebnisse von oben genau. Nur wenn sie verschieden sind, ändert die Klammer etwas.";
      return {
        steps: [{ ...step(
          "Berechne beide Ausdrücke und vergleiche.",
          [
            text(`${show(plain)} = `, num(v1, [...(v2 !== v1 ? [mistake(v2, "Hier steht keine Klammer.", `Das ist das Ergebnis mit Klammer. Ohne Klammer gilt ${ops.some((o) => prec(o) === 2) ? "Punkt vor Strich" : "„von links nach rechts“"}.`, "term.vergleich")] : []), ...exprMistakes(plain)])),
            text(`${show(other)} = `, num(v2, [...(v2 !== v1 ? [mistake(v1, "Rechne zuerst, was in der Klammer steht.", `Das ist das Ergebnis ohne Klammer. Hier steht aber eine Klammer – was darin steht, rechnest du zuerst.`, "term.klammer")] : []), ...exprMistakes(other)])),
            text("Die Klammer ändert das Ergebnis: ", selText(["ja", "nein"], same ? "nein" : "ja", [["ja", "Vergleiche die beiden Ergebnisse.", cmpWhy, "term.vergleich"], ["nein", "Vergleiche die beiden Ergebnisse.", cmpWhy, "term.vergleich"]])),
          ],
          `Rechne ${show(plain)} ohne Klammer, ${show(other)} mit Klammer. Vergleiche.`,
          `${chain(plain)} und ${chain(other)}`,
          [
            line(`**Ohne Klammer:** In ${show(plain)} gilt ${ops.some((o) => prec(o) === 2) ? "Punkt vor Strich" : "„von links nach rechts“"}: ${ruleWay(plain)}.`),
            line(`**Mit Klammer:** In ${show(other)} kommt die Klammer zuerst: ${ruleWay(other)}.`),
            line(same ? `Beide Male kommt ${fmt(v1)} heraus – die Klammer ändert hier **nichts**.` : `${fmt(v1)} und ${fmt(v2)} sind verschieden – die Klammer ändert das Ergebnis: **ja**.`),
          ],
        ), hintRetry: `Beginne mit ${ruleSteps(plain)[0].a} ${ruleSteps(plain)[0].op} ${ruleSteps(plain)[0].b}${ruleSteps(plain)[0].value !== v1 && ruleSteps(plain)[0].value !== v2 ? ` = ${ruleSteps(plain)[0].value}` : ""}. Rechne dann den zweiten Ausdruck.` }],
      };
    }
  }
  if (level === 2) {
    for (let i = 0; i < 300; i++) {
      const items: { e: Expr; redundant: boolean }[] = [];
      for (let k = 0; k < 40 && items.length < 4; k++) {
        const nums = [randInt(rng, 5, 60), randInt(rng, 2, 30), randInt(rng, 2, 20)];
        const ops: Op[] = [pick(rng, OPS), pick(rng, OPS)];
        const at = pick(rng, [[0, 1], [1, 2]]);
        const e = withBracket(nums, ops, at[0], at[1]);
        const plain = withBracket(nums, ops);
        if (!friendly(e, 400) || !friendly(plain, 400) || degenerate(e) || degenerate(plain) || items.some((it) => show(it.e) === show(e))) continue;
        items.push({ e, redundant: evaluate(e) === evaluate(plain) });
      }
      const yes = items.filter((it) => it.redundant), no = items.filter((it) => !it.redundant);
      if (items.length < 4 || yes.length === 0 || no.length === 0) continue;
      const choiceNode = withChoiceMistakes(multiChoice(rng, yes.map((it) => show(it.e)), no.map((it) => show(it.e))), [...no, ...yes].map((it): OptionMistake => {
        const without = show(it.e).replace(/[()]/g, "");
        return it.redundant
          ? [show(it.e), `Prüfe auch „${show(it.e)}“ ohne Klammer.`, `Rechne ${show(it.e)} und ${without} beide aus und vergleiche. Ist das Ergebnis gleich, kannst du die Klammer weglassen.`, "term.ohne-klammer"]
          : [show(it.e), `Rechne „${without}“ ohne Klammer nach.`, `Ohne Klammer gilt Punkt vor Strich bzw. „von links nach rechts“. Rechne ${show(it.e)} und ${without} beide aus und vergleiche die Ergebnisse.`, "term.ohne-klammer"];
      }));
      return {
        steps: [step(
          "Bei welchen Ausdrücken kannst du die Klammer weglassen, ohne dass sich das Ergebnis ändert? Wähle alle aus.",
          [choiceNode],
          `Rechne ${show(items[0].e)} mit und ohne Klammer. Vergleiche die Ergebnisse.`,
          items.map((it) => `${show(it.e)}: ${it.redundant ? "Klammer überflüssig" : "Klammer nötig"}`).join("; "),
          [
            line("Rechne jeden Ausdruck einmal **mit** und einmal **ohne** Klammer. Ist das Ergebnis gleich, ist die Klammer überflüssig."),
            ...items.map((it) => {
              const plainE = parseTokens(tokens(it.e));
              return line(`${show(it.e)} = ${fmt(evaluate(it.e))}, ohne Klammer ${show(plainE)} = ${fmt(evaluate(plainE))} → ${it.redundant ? "**Klammer überflüssig**" : "Klammer nötig"}.`);
            }),
          ],
        )],
      };
    }
  }
  // Stufe 3: Fehler in fremden Rechnungen finden
  const names = sample(rng, NAMES, 4);
  for (let i = 0; i < 300; i++) {
    const make = () => findExpr(rng, () => pick(rng, [
      () => E(randInt(rng, 10, 60), strich(rng), E(randInt(rng, 2, 9), punkt(rng), randInt(rng, 2, 9))),
      () => E(randInt(rng, 2, 9), "·", P(randInt(rng, 2, 15), strich(rng), randInt(rng, 2, 9))),
      () => E(P(randInt(rng, 10, 50), strich(rng), randInt(rng, 2, 20)), ":", randInt(rng, 2, 6)),
      () => E(E(randInt(rng, 20, 60), "−", randInt(rng, 2, 19)), "−", randInt(rng, 2, 9)),
      () => E(randInt(rng, 40, 90), "−", P(randInt(rng, 10, 30), strich(rng), randInt(rng, 2, 9))),
    ])(), 300);
    const bad = make();
    const hasBr = show(bad).includes("(");
    const wrong = wrongChain(bad, hasBr ? "nobrackets" : "ltr");
    const wrongLtr = wrongChain(bad, "ltr");
    const w = Number.isFinite(wrong.value) && wrong.value !== evaluate(bad) ? wrong : wrongLtr;
    if (!Number.isFinite(w.value) || w.value === evaluate(bad) || w.value < 0) continue;
    const others = [make(), make(), make()];
    if (new Set([show(bad), ...others.map(show)]).size < 4) continue;
    const lines = shuffle(rng, [{ text: w.text, wrong: true, e: bad }, ...others.map((e) => ({ text: chain(e), wrong: false, e }))]);
    const labels = lines.map((l, k) => `${names[k]}: ${l.text}`);
    const idx = lines.findIndex((l) => l.wrong);
    const why = hasBr && w === wrong ? "Die Klammer wurde nicht zuerst gerechnet." : "Es wurde von links nach rechts gerechnet – aber Punkt geht vor Strich.";
    const choiceNode = withChoiceMistakes({ t: "choice", options: labels, answer: [idx] }, lines.map((l, k): OptionMistake | null => (l.wrong ? null : [labels[k], `Bei ${names[k]} stimmt die Reihenfolge.`, `${names[k]} hat zuerst ${ruleSteps(l.e)[0] ? `${fmt(ruleSteps(l.e)[0].a)} ${ruleSteps(l.e)[0].op} ${fmt(ruleSteps(l.e)[0].b)}` : "den richtigen Schritt"} gerechnet – das passt zu den Regeln (Klammer vor Punkt vor Strich, sonst von links nach rechts). Suche die Rechnung, bei der der erste Schritt nicht zu den Regeln passt.`, "term.ohne-klammer"])).filter((m): m is OptionMistake => m !== null));
    return {
      steps: [
        step(
          "Vier Kinder haben gerechnet. Wer hat einen Fehler gemacht?",
          [choiceNode],
          `Prüfe die 4 Rechnungen von links nach rechts: Welcher erste Schritt passt nicht zu den Vorrangregeln?`,
          `${names[idx]}: ${why}`,
          [
            line("Prüfe bei jeder Rechnung den **ersten Rechenschritt**: Kommt zuerst die Klammer, dann Punkt vor Strich, dann von links nach rechts?"),
            line(`${names[idx]} hat so gerechnet: ${w.text}.`),
            line(hasBr && w === wrong ? `Dabei wurde die Klammer nicht zuerst gerechnet. Richtig wäre: ${ruleWay(bad)}.` : `Dabei wurde von links nach rechts gerechnet, obwohl Punkt vor Strich gilt. Richtig wäre: ${ruleWay(bad)}.`),
            line(`Bei den anderen stimmt die Reihenfolge. Den Fehler hat **${names[idx]}** gemacht.`),
          ],
        ),
        { ...step(
          `Rechne ${gen(names[idx])} Aufgabe richtig.`,
          [text(`${show(bad)} = `, numMin(evaluate(bad), [mistake(w.value, `Das ist ${gen(names[idx])} falsches Ergebnis.`, `So hat ${names[idx]} gerechnet – mit der falschen Reihenfolge. ${why} Rechne die Schritte in der richtigen Reihenfolge.`, "gen.fremdfehler"), ...exprMistakes(bad)]))],
          `Rechne ${show(bad)} Schritt für Schritt in der richtigen Reihenfolge.`,
          chain(bad),
          exprWorked(bad),
        ), hintRetry: `Beginne mit ${ruleSteps(bad)[0].a} ${ruleSteps(bad)[0].op} ${ruleSteps(bad)[0].b}${ruleSteps(bad)[0].value !== evaluate(bad) ? ` = ${ruleSteps(bad)[0].value}` : ""}. Danach folgt der äußere Schritt.` },
      ],
    };
  }
  return vorrangVergleich(1, rng);
}

// rechenausdruck-rechenbaum-ausfuellen ------------------------------------------------------

/** Alle Klammerungen von vier Zahlen (Rechenbaum-Formen) */
function shapes4(n: number[], o: Op[]): Expr[] {
  const [a, b, c, d] = n, [x, y, z] = o;
  return [E(E(E(a, x, b), y, c), z, d), E(E(a, x, E(b, y, c)), z, d), E(a, x, E(E(b, y, c), z, d)), E(a, x, E(b, y, E(c, z, d))), E(E(a, x, b), y, E(c, z, d))];
}
function shapes3(n: number[], o: Op[]): Expr[] {
  const [a, b, c] = n, [x, y] = o;
  return [E(E(a, x, b), y, c), E(a, x, E(b, y, c))];
}

/** Erster Rechenschritt eines Ausdrucks nach den Vorrangregeln als Text */

/** Rückwärts im Rechenbaum: fehlende Zahl eines Knotens aus Ergebnis r und bekanntem Partner s (Seite des Unbekannten) */
function backStep(op: Op, unknownLeft: boolean, r: number, s: number): { value: number; calc: string; wrong: number } {
  if (op === "+") return { value: r - s, calc: `${fmt(r)} − ${fmt(s)}`, wrong: r + s };
  if (op === "·") return { value: r / s, calc: `${fmt(r)} : ${fmt(s)}`, wrong: r * s };
  if (op === "−") return unknownLeft ? { value: r + s, calc: `${fmt(r)} + ${fmt(s)}`, wrong: r - s } : { value: s - r, calc: `${fmt(s)} − ${fmt(r)}`, wrong: s + r };
  return unknownLeft ? { value: r * s, calc: `${fmt(r)} · ${fmt(s)}`, wrong: r / s } : { value: s / r, calc: `${fmt(s)} : ${fmt(r)}`, wrong: s * r };
}

/**
 * Typischer Fehler beim Rückwärtsrechnen im Knoten (L op P = R bzw. P op L = R, gesucht L): falsche Umkehrung.
 * r/s = Namen für Ergebnis und Partner (Zahl oder Buchstabe eines anderen Feldes).
 */
function backWrong(op: Op, unknownLeft: boolean, L: string, r: string, s: string): { message: string; why: string; kind?: Kind } {
  const eq = unknownLeft ? `${L} ${op} ${s} = ${r}` : `${s} ${op} ${L} = ${r}`;
  if (op === "+") return { kind: "gen.rueckwaerts", message: "Rückwärts wird aus plus minus.", why: `Im Knoten gilt ${eq}. ${L} ist zusammen mit ${s} gleich ${r} – ${L} muss also kleiner sein als ${r}. Du hast addiert.` };
  if (op === "·") return { kind: "gen.rueckwaerts", message: "Rückwärts wird aus mal geteilt.", why: `Im Knoten gilt ${eq}. ${L} mal ${s} ergibt ${r} – ${L} muss also kleiner sein als ${r}. Du hast malgenommen.` };
  if (op === "−" && unknownLeft) return { kind: "gen.rueckwaerts", message: "Rückwärts wird aus minus plus.", why: `Im Knoten gilt ${eq}. Von ${L} wird ${s} abgezogen, und es bleibt ${r}. ${L} muss also größer sein als ${r}. Du hast subtrahiert.` };
  if (op === "−") return { kind: "umk.groesse", message: `Die gesuchte Zahl wird abgezogen – sie ist kleiner als ${s}.`, why: `Im Knoten gilt ${eq}. Frage dich: Wie viel nehme ich von ${s} weg, damit ${r} bleibt? Plus hilft hier nicht.` };
  if (unknownLeft) return { kind: "gen.rueckwaerts", message: "Rückwärts wird aus geteilt mal.", why: `Im Knoten gilt ${eq}. ${L} wird durch ${s} geteilt, und es kommt ${r} heraus. ${L} muss also größer sein als ${r}. Du hast geteilt.` };
  return { kind: "umk.groesse", message: `Durch die gesuchte Zahl wird geteilt – sie ist kleiner als ${s}.`, why: `Im Knoten gilt ${eq}. Frage dich: Durch welche Zahl teile ich ${s}, damit ${r} herauskommt? Malnehmen hilft hier nicht.` };
}

/**
 * Rückwärts: Rechenfehler in der Umkehraufgabe selbst (z. B. Übergang), dazu bei P : L = R die vertauschte Division R : P.
 * named = false, wenn das Ergebnis im Knoten ein anderes Feld ist (dessen Wert nicht genannt werden darf).
 */
function backWrongOrder(op: Op, unknownLeft: boolean, value: number, s: number, r: number, named: boolean): Mistake[] {
  const out: Mistake[] = [];
  if (op === ":" && !unknownLeft && r % s === 0) out.push(mistake(r / s, "Achte auf die Reihenfolge beim Teilen.", "Durch die gesuchte Zahl wird geteilt. Du hast aber das Ergebnis durch die Zahl daneben geteilt.", "term.reihenfolge-teilen"));
  const [x, op2, y]: [number, Op, number] = op === "+" ? [r, "−", s] : op === "·" ? [r, ":", s] : op === "−" ? (unknownLeft ? [r, "+", s] : [s, "−", r]) : (unknownLeft ? [r, "·", s] : [s, ":", r]);
  for (const slip of calcSlips(x, op2, y, "Bei der Umkehraufgabe", named)) if (slip.value !== value) out.push(mistake(slip.value, slip.message, slip.why, slip.kind));
  return out.slice(0, 3);
}

/**
 * Lücken für die Knoten eines Rechenbaums (Reihenfolge wie calcSteps, Buchstaben A, B …): eigene Rechenfehler je Knoten
 * (ohne die Werte anderer Felder zu nennen) und Folgefehler, wenn ein falscher Wert aus einem Knoten darüber richtig
 * weiterverrechnet wurde.
 */
function treeNodeGaps(inner: Exclude<Expr, number>[]): NumberGap[] {
  const nodeGaps: NumberGap[] = [];
  inner.forEach((node, k) => {
    const hide = inner.filter((x) => x !== node).map((x) => evaluate(x));
    let gap = num(evaluate(node), [
      mistake(typeof node.a !== "number" ? evaluate(node.a) : typeof node.b !== "number" ? evaluate(node.b) : NaN, `In ${LETTERS[k]}: Rechne auch mit dem Rechenzeichen in diesem Knoten.`, `Du hast nur das Ergebnis aus dem Knoten darüber übernommen. In ${LETTERS[k]} wird es noch mit der anderen Zahl verrechnet.`, "term.baum-zeichen"),
      ...stepMistakes(node, hide).filter((m) => m.message !== "Das ist erst ein Zwischenergebnis.").map((m) => ({ ...m, message: `In ${LETTERS[k]}: ${m.message}` })),
    ]);
    for (const side of ["a", "b"] as const) {
      const j = inner.indexOf(node[side] as Exclude<Expr, number>);
      if (j < 0) continue;
      const other = evaluate(side === "a" ? node.b : node.a);
      gap = followOn(gap, nodeGaps[j], (w) => (side === "a" ? apply(node.op, w, other) : apply(node.op, other, w)), `in ${LETTERS[j]}`);
    }
    nodeGaps.push(gap);
  });
  return nodeGaps;
}

function rechenbaumAusfuellen(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 3 : level === 2 ? 4 : pick(rng, [3, 4]);
  for (let attempt = 0; attempt < 400; attempt++) {
    const nums = Array.from({ length: count }, () => randInt(rng, 2, count === 3 ? 30 : 20));
    if (new Set(nums).size < count) continue;
    const ops = Array.from({ length: count - 1 }, () => pick(rng, OPS));
    const shapes = count === 3 ? shapes3(nums, ops) : shapes4(nums, ops);
    const e = pick(rng, shapes);
    if (!friendly(e, 300) || evaluate(e) < 1 || !clean(e)) continue;
    const nodes = nodesOf(e);
    if (level < 3) {
      let letter = 0;
      const labels = nodes.map((node) => (typeof node === "number" ? fmt(node) : LETTERS[letter++]));
      const inner = nodes.filter((node) => typeof node !== "number") as Exclude<Expr, number>[];
      const nodeGaps = treeNodeGaps(inner);
      const gaps = inner.map((_node, k) => text(`${LETTERS[k]} = `, nodeGaps[k]));
      const exprOptions = [...new Set([show(e), ...shapes.filter((x) => evaluate(x) !== evaluate(e) && !equalSubtraction(x)).map(show)])];
      if (exprOptions.length < 2) continue;
      // Ablenker: gleiche Zahlen, andere Form; oder ein anderes Rechenzeichen
      const swapped = ops.map((op, k) => (k === 0 ? (op === "+" ? "−" : op === "−" ? "+" : op === "·" ? ":" : "·") : op)) as Op[];
      const swappedExpr = count === 3 ? shapes3(nums, swapped)[shapes.indexOf(e)] : shapes4(nums, swapped)[shapes.indexOf(e)];
      const distract = [...exprOptions.filter((s) => s !== show(e)), show(swappedExpr)];
      const firstCalc = calcSteps(e)[0];
      const firstText = `${fmt(firstCalc.a)} ${firstCalc.op} ${fmt(firstCalc.b)}`;
      const treeLines = [
        line("Im Rechenbaum rechnest du von oben nach unten: Die beiden Zahlen über einem Knoten werden mit dem Rechenzeichen im Knoten verrechnet."),
        ...calcSteps(e).map((s, k) => line(`**${LETTERS[k]}** = ${fmt(s.a)} ${s.op} ${fmt(s.b)} = ${fmt(s.value)}${k === inner.length - 1 ? " – das ist das Ergebnis ganz unten." : "."}`)),
      ];
      treeLines[treeLines.length - 1] = { ...treeLines[treeLines.length - 1], show: [fullTree(e)] };
      const steps = [step(
        "Trage die fehlenden Zahlen in den Rechenbaum ein.",
        [treeFigure(e, labels), ...gaps],
        `Beginne oben bei ${firstText}. Das Ergebnis kommt in den Knoten darunter.`,
        calcSteps(e).map((s, k) => `${LETTERS[k]}: ${s.a} ${s.op} ${s.b} = ${s.value}`).join("; "),
        treeLines,
      )];
      if (distract.length) {
        const optionMistakes: OptionMistake[] = distract.map((s): OptionMistake => s === show(swappedExpr)
          ? [s, "Schau auf die Rechenzeichen im Baum.", `Die Zahlen stimmen, aber ein Rechenzeichen passt nicht zum Baum. Vergleiche jedes Rechenzeichen im Ausdruck mit den Knoten im Baum.`, "term.baum-zeichen"]
          : [s, "Die Reihenfolge passt nicht zum Baum.", (() => {
            const x = shapes.find((sh) => show(sh) === s);
            const mine = x ? ruleSteps(x) : [], tree = ruleSteps(e);
            const i = mine.findIndex((st, k) => !tree[k] || st.a !== tree[k].a || st.op !== tree[k].op || st.b !== tree[k].b);
            if (i < 0) return `In ${s} ist die Reihenfolge der Rechenschritte eine andere als im Baum. Vergleiche Schritt für Schritt.`;
            const t = tree[i];
            return `In ${s} ist der ${i + 1}. Rechenschritt ${fmt(mine[i].a)} ${mine[i].op} ${fmt(mine[i].b)}. Im Baum ist der ${i + 1}. Schritt aber ${fmt(t.a)} ${t.op} ${fmt(t.b)}.`;
          })(), "term.baum-schritte"]);
        steps.push(step(
          "Welcher Rechenausdruck gehört zu diesem Rechenbaum?",
          [treeFigure(e, labels), withChoiceMistakes(choice(rng, show(e), distract, 3), optionMistakes)],
          `Im Baum wird zuerst ${firstText} gerechnet. Suche den Ausdruck, der damit beginnt.`,
          `${show(e)}`,
          [
            line(`Schau, was im Baum zuerst gerechnet wird: ${firstText} (Knoten A).`),
            line("Im Ausdruck muss genau dieser Teil zuerst drankommen – entweder durch eine Klammer oder weil Punkt vor Strich gilt. Die Rechenzeichen müssen auch zum Baum passen."),
            line(`Das passt nur bei **${show(e)}**: ${ruleWay(e)}.`),
          ],
        ));
      }
      return { steps };
    }
    // Stufe 3: rückwärts – eine Zahl oben fehlt, das Ergebnis ist bekannt
    const leaves = nodes.map((node, k) => ({ node, k })).filter((x) => typeof x.node === "number");
    const hidden = pick(rng, leaves);
    // Pfad von der Wurzel zum versteckten Blatt
    const path: Exclude<Expr, number>[] = [];
    const find = (node: Expr, targetIndex: number, counter: { i: number }): boolean => {
      if (typeof node === "number") return counter.i++ === targetIndex;
      if (find(node.a, targetIndex, counter) || find(node.b, targetIndex, counter)) {
        path.push(node);
        return true;
      }
      counter.i++;
      return false;
    };
    find(e, hidden.k, { i: 0 });
    // eindeutig rückwärts lösbar? (bei · und : darf der bekannte Partner nicht 0 sein – ist er nie)
    const unknownNodes = new Set<Expr>(path.slice(0, -1)); // innere Knoten auf dem Pfad, ohne Wurzel
    let letter = 0;
    const letterOf = new Map<number, string>();
    const labels = nodes.map((node, k) => {
      if (k === hidden.k || unknownNodes.has(node)) {
        const l = LETTERS[letter++];
        letterOf.set(k, l);
        return l;
      }
      return typeof node === "number" ? fmt(node) : typeof node === "object" && node === e ? fmt(evaluate(node)) : fmt(evaluate(node));
    });
    // Knoten abseits des Pfads zeigen wir als Zahl; die Wurzel ist bekannt.
    const order = [...path.slice(0, -1).reverse().map((node) => nodes.indexOf(node)), hidden.k];
    // Rückwärtsschritt je Lücke: Elternknoten (Ergebnis bekannt), bekannter Partner
    const backOf = (k: number) => {
      const child = nodes[k];
      const idx = k === hidden.k ? 0 : path.indexOf(child as Exclude<Expr, number>) + 1;
      const parent = path[idx];
      const left = typeof child === "number" ? typeof parent.a === "number" && parent.a === child : parent.a === child;
      const partner = evaluate(left ? parent.b : parent.a);
      return { parent, left, partner, ...backStep(parent.op, left, evaluate(parent), partner) };
    };
    // Name eines Knotens in Texten: Buchstabe, wenn er ein Feld ist (sein Wert darf nicht verraten werden), sonst die Zahl
    const nameOf = (node: Expr) => {
      const k = nodes.indexOf(node);
      return letterOf.get(k) ?? fmt(evaluate(node));
    };
    const backGaps: NumberGap[] = [];
    const gaps = order.map((k, idx) => {
      const value = typeof nodes[k] === "number" ? (nodes[k] as number) : evaluate(nodes[k]);
      const b = backOf(k);
      const L = letterOf.get(k)!;
      const bw = backWrong(b.parent.op, b.left, L, nameOf(b.parent), fmt(b.partner));
      const list = [
        mistake(b.wrong, `${L}: ${bw.message}`, bw.why, "term.baum-blatt"),
        mistake(evaluate(b.parent), `${L}: Das ist die Zahl im Knoten darunter.`, `Du hast die Zahl aus dem Knoten darunter übernommen. Gesucht ist die Zahl darüber – die ergibt erst zusammen mit ${fmt(b.partner)} diesen Wert.`, "term.baum-blatt"),
        mistake(b.partner, `${L}: Das ist die Zahl daneben.`, `${fmt(b.partner)} steht schon neben ${L}. Gesucht ist die Zahl, die zusammen mit ${fmt(b.partner)} und dem Rechenzeichen im Knoten den Wert darunter ergibt.`, "term.baum-blatt"),
        ...(backWrongOrder(b.parent.op, b.left, value, b.partner, evaluate(b.parent), !letterOf.has(nodes.indexOf(b.parent)))).map((m) => ({ ...m, message: `${L}: ${m.message}` })),
      ];
      // nur wenn sonst kaum Hinweise da sind: vorwärts prüfen (knapp daneben)
      const forward = [value + 1, value - 1].filter((x) => x > 0 && !list.some((m) => m.value === x)).map((x) => mistake(x, `${L}: Prüfe vorwärts.`, "Setze deine Zahl oben ein und rechne vorwärts nach – es kommt nicht die Zahl darunter heraus.", "term.baum-blatt"));
      let gap = num(value, [...list, ...(list.filter((m) => Number.isFinite(m.value) && m.value !== value).length < 4 ? forward : [])]);
      if (idx > 0) gap = followOn(gap, backGaps[idx - 1], (w) => backStep(b.parent.op, b.left, w, b.partner).value, `in ${letterOf.get(order[idx - 1])}`);
      backGaps.push(gap);
      return text(`${L} = `, gap);
    });
    if (letter < 2 && count === 3 && chance(rng, 0.5)) continue;
    const back = order.map((k) => `${letterOf.get(k)} = ${typeof nodes[k] === "number" ? nodes[k] : evaluate(nodes[k])}`).join(", ");
    const backLines = order.map((k) => {
      const b = backOf(k);
      const l = letterOf.get(k)!;
      const eq = b.left ? `${l} ${b.parent.op} ${fmt(b.partner)} = ${fmt(evaluate(b.parent))}` : `${fmt(b.partner)} ${b.parent.op} ${l} = ${fmt(evaluate(b.parent))}`;
      return line(`Im Knoten gilt ${eq}. Umkehraufgabe: ${l} = ${b.calc} = **${fmt(b.value)}**.`);
    });
    backLines[backLines.length - 1] = { ...backLines[backLines.length - 1], show: [fullTree(e)] };
    return {
      steps: [step(
        "Im Rechenbaum fehlen Zahlen. Rechne vom Ergebnis aus rückwärts.",
        [treeFigure(e, labels), ...gaps],
        `Beginne unten bei ${fmt(evaluate(e))}. Kehre den letzten Rechenschritt um.`,
        `${back} (Ausdruck: ${show(e)} = ${evaluate(e)})`,
        [line(`Beginne unten beim Ergebnis ${fmt(evaluate(e))} und arbeite dich nach oben. In jedem Knoten hilft die Umkehraufgabe.`), ...backLines],
      )],
    };
  }
  return rechenbaumAusfuellen(1, rng);
}

// rechenausdruck-rechenbaum-erstellen ------------------------------------------------------

function rechenbaumErstellen(level: Level, rng: Rng): Draft {
  const e = findExpr(rng, () => {
    if (level === 1) {
      // Malaufgabe oder aufgehende Geteiltaufgabe (Geteilt mit zufälligen Zahlen ginge fast nie auf)
      const dq = randInt(rng, 2, 9);
      const p = chance(rng, 0.5) ? E(randInt(rng, 2, 12), "·", randInt(rng, 2, 12)) : E(dq * randInt(rng, 2, 12), ":", dq);
      // Plus und Minus gleich oft: bei Minus die Zahlen so wählen, dass nichts Negatives entsteht
      const pv = evaluate(p);
      const so = strich(rng);
      if (chance(rng, 0.5)) return E(so === "−" ? pv + randInt(rng, 3, 50) : randInt(rng, 5, 60), so, p);
      return E(p, so, so === "−" ? randInt(rng, 2, Math.max(2, pv - 1)) : randInt(rng, 2, 40));
    }
    if (level === 2) {
      const brOp = strich(rng), brB = randInt(rng, 2, 20);
      const br = P(brOp === "−" ? brB + randInt(rng, 3, 25) : randInt(rng, 3, 30), brOp, brB);
      // Geteilt-Form mit aufgehender Klammer, damit „:“ nicht fast immer ausgesondert wird
      const divForm = () => { const n = randInt(rng, 2, 9), total = n * randInt(rng, 2, 9); const x = randInt(rng, 1, total - 1); return E(chance(rng, 0.5) ? P(x, "+", total - x) : P(total + x, "−", x), ":", n); };
      return pick(rng, [() => E(randInt(rng, 2, 9), "·", br), divForm, () => E(randInt(rng, 40, 99), "−", br), divForm])();
    }
    const nums = Array.from({ length: randInt(rng, 4, 5) }, () => randInt(rng, 2, 20));
    const ops = Array.from({ length: nums.length - 1 }, () => pick(rng, OPS));
    if (!ops.some((o) => prec(o) === 2) || !ops.some((o) => prec(o) === 1)) return 0;
    const i = randInt(rng, 0, nums.length - 2), j = randInt(rng, i + 1, Math.min(nums.length - 1, i + 2));
    return chance(rng, 0.6) && !(i === 0 && j === nums.length - 1) ? withBracket(nums, ops, i, j) : withBracket(nums, ops);
  }, 300);
  const steps = ruleSteps(e);
  const flat = tokens(e);
  const leftFirst = steps[0] && flat[0] === steps[0].a && flat[1] === steps[0].op && flat[2] === steps[0].b;
  const opWhy = "Schau im Ausdruck nach, welches Rechenzeichen zwischen diesen beiden Zahlen steht.";
  // Bei plus und mal ist die vertauschte Reihenfolge richtig gerechnet: nur ein Hinweis (kostet keinen Versuch)
  const swapHint = (s: CalcStep, first: boolean): Mistake => (s.op === "+" || s.op === "·")
    ? { value: first ? s.b : s.a, ...({ kind: "term.baum-reihenfolge" } as object), message: "Richtig gerechnet – schreib die Zahlen aber wie im Ausdruck.", why: `Bei ${s.op === "+" ? "plus" : "mal"} darfst du die Zahlen vertauschen, das Ergebnis bleibt gleich. Im Ausdruck und im Rechenbaum steht aber ${fmt(s.a)} links – schreib die Rechnung genauso.`, remark: true }
    : mistake(first ? s.b : s.a, "Schreibe die Zahlen in derselben Reihenfolge wie im Ausdruck.", `Bei ${s.op === "−" ? "minus" : "geteilt"} kommt es auf die Reihenfolge an. Schreib die Zahlen so hin, wie sie im Ausdruck stehen – die linke zuerst.`, "term.baum-reihenfolge");
  const worked = exprWorked(e, { tree: true });
  // Zeile des Lösungswegs, in der genau dieser Rechenschritt steht (mehrere Schritte können in einer Zeile stehen)
  const lineOfStep = (s: CalcStep, k: number): number => {
    const needle = `${fmt(s.a)} ${s.op} ${fmt(s.b)} = ${fmt(s.value)}`.replace(/[\s\u202f\u00a0]/g, "");
    const at = worked.findIndex((w) => `${w.text} ${(w.calc ?? []).join(" ")}`.replace(/[\s\u202f\u00a0]/g, "").includes(needle));
    return at >= 0 ? at : Math.min(k + 1, worked.length - 1);
  };
  const valueGaps: NumberGap[] = [];
  const oldRows: Inline[][][] = [];
  const rows: Inline[][][] = steps.map((s, k) => {
    // Stammt eine Zahl aus einer früheren Zeile, kann ein Fehler dort mitgewandert sein (Folgefehler)
    const fromRow = (x: number) => steps.findIndex((p, j) => j < k && p.value === x);
    const operand = (x: number, first: boolean) => {
      const gap = num(x, [
        swapHint(s, first),
        ...(first && k === 0 && !leftFirst && flat[0] !== s.a ? [mistake(flat[0] as number, "Beginne nicht einfach ganz links.", `Du hast mit der ersten Zahl ganz links angefangen. Nach den Vorrangregeln kommt aber zuerst ${show(e).includes("(") ? "die Klammer" : "die Punktrechnung"} dran.`, "term.baum-anfang")] : []),
      ]);
      const j = fromRow(x);
      return j >= 0 ? followOn(gap, valueGaps[j], (w) => w, `aus Zeile ${j + 1}`, true) : gap;
    };
    // Zeile k + 1 des Lösungswegs (Zeile 0 ist die Übersicht)
    const rowed = <T extends { mistakes?: { row?: number }[] }>(g: T): T => { if (g.mistakes) g.mistakes = g.mistakes.map((x) => ({ ...x, row: lineOfStep(s, k) })); return g; };
    const ga = rowed(operand(s.a, true)), gb = rowed(operand(s.b, false));
    const base = num(s.value, [
      ...exprMistakes(E(s.a, s.op, s.b), { hide: [s.a, s.b] }).map((m) => ({ ...m, message: `In Zeile ${k + 1}: ${m.message}` })),
    ]);
    const opSel = () => rowed(selText(["+", "−", "·", ":"], s.op, (["+", "−", "·", ":"] as Op[]).filter((o) => o !== s.op).map((o): OptionMistake => [o, `In Zeile ${k + 1}: anderes Rechenzeichen.`, opWhy, "term.baum-zeichen"])));
    // Früher standen die Zahlen des ersten Schritts schon da – das verriet, womit man anfängt. Jetzt ist auch Zeile 1 offen;
    // der Fingerabdruck bleibt der der früheren Tabelle (oldRows).
    const gv = followOn(followOn(base, ga, (w) => apply(s.op, w, s.b), "vorne in der Zeile"), gb, (w) => apply(s.op, s.a, w), "hinten in der Zeile");
    rowed(gv);
    valueGaps.push(gv);
    const old = k === 0 ? rowed(num(s.value, [...exprMistakes(E(s.a, s.op, s.b), { hide: [s.a, s.b] }).map((m) => ({ ...m, message: `In Zeile ${k + 1}: ${m.message}` }))])) : gv;
    oldRows.push([[`${k + 1}.`], [k === 0 ? String(s.a) : ga, " ", opSel(), " ", k === 0 ? String(s.b) : gb, " = ", old]]);
    return [
      [`${k + 1}.`],
      [ga, " ", opSel(), " ", gb, " = ", gv],
    ];
  });
  // Kopf „Nr.“ statt „Schritt“: schmalere erste Spalte, damit am Handy jede Rechnung samt „= ☐“ in eine Zeile passt
  // alle Zahlenfelder der Tabelle gleich breit (sonst wirken die Spalten je Zeile verschoben); width zählt nicht zum Fingerabdruck
  const widest = Math.max(...steps.flatMap((s) => [s.a, s.b, s.value]).map((v) => fmt(v).length));
  for (const row of rows) for (const cell of row) for (const part of cell) if (part && typeof part === "object" && (part as { gap?: string }).gap === "number") (part as NumberGap).width = widest;
  // Tipp: der Rechenbaum mit den Zahlen oben und leeren Feldern für die Ergebnisse. In der Aufgabe stünde er nicht – seine Form
  // (welche Zahlen zuerst verbunden werden) ist schon die gesuchte Reihenfolge.
  let letter = 0;
  const hintTree = treeFigure(e, nodesOf(e).map((n) => (typeof n === "number" ? fmt(n) : LETTERS[letter++])));
  return {
    intro: [text("Aufgabe: ", { bold: show(e) })],
    steps: [{ ...step(
      "Lege die Rechenschritte in der richtigen Reihenfolge fest – so, wie sie im Rechenbaum von oben nach unten stehen.",
      [keyLike({ t: "table", head: [["Nr."], ["Rechnung"]], rows }, { t: "table", head: [["Schritt"], ["Rechnung"]], rows: oldRows }), text("Wenn zwei Rechnungen gleichzeitig möglich sind, beginne mit der linken.")],
      `Welcher Schritt kommt in ${show(e)} zuerst? Beginne dort.`,
      steps.map((s, k) => `${k + 1}. ${s.a} ${s.op} ${s.b} = ${s.value}`).join("; "),
      worked,
    ), hintShow: [hintTree] }],
  };
}

// rechenausdruck-klammern-setzen ------------------------------------------------------

/** Alle Möglichkeiten, genau ein Klammerpaar zu setzen (plus „keine Klammer“), mit Wert. */
function placements(nums: number[], ops: Op[], max = 400): { e: Expr; v: number; s: string }[] {
  const out: { e: Expr; v: number; s: string }[] = [];
  for (let i = 0; i < nums.length - 1; i++)
    for (let j = i + 1; j < nums.length; j++) {
      if (i === 0 && j === nums.length - 1) continue;
      const e = withBracket(nums, ops, i, j);
      out.push({ e, v: evaluate(e), s: show(e) });
    }
  return out.filter((x) => Number.isFinite(x.v) && friendly(x.e, max) && !degenerate(x.e));
}

/** Fehlerhinweis zu einer falschen Klammer-Möglichkeit */
const placementWhy = (o: { e: Expr; v: number; s: string }, target: number) =>
  `Rechne ${o.s} aus: ${ruleWay(o.e)}. Es kommt ${fmt(o.v)} heraus, nicht ${fmt(target)}.`;

function klammernSetzen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let i = 0; i < 300; i++) {
      const nums = [randInt(rng, 2, 30), randInt(rng, 2, 20), randInt(rng, 2, 15)];
      const ops: Op[] = [pick(rng, OPS), pick(rng, OPS)];
      const opts = placements(nums, ops, 300);
      if (opts.length !== 2 || opts[0].v === opts[1].v) continue;
      const target = pick(rng, opts);
      const other = opts.find((o) => o !== target)!;
      // dritte Möglichkeit: gar keine Klammer – nur wenn das ein drittes, anderes Ergebnis liefert
      const plainV = evaluate(withBracket(nums, ops));
      if (!Number.isFinite(plainV) || plainV === target.v || plainV === other.v) continue;
      return {
        steps: [step(
          `Wo musst du die Klammer setzen, damit ${target.v} herauskommt?`,
          [text(`${show(withBracket(nums, ops)).replace(/[()]/g, "")}   → Ergebnis ${target.v}`), withChoiceMistakes(choice(rng, target.s, [other.s, "ohne Klammer"], 3), [
            [other.s, "Mit dieser Klammer kommt etwas anderes heraus.", placementWhy(other, target.v), "term.klammer-wert"],
            ["ohne Klammer", "Ohne Klammer kommt etwas anderes heraus.", `Ohne Klammer gilt Punkt vor Strich, sonst von links nach rechts: ${show(withBracket(nums, ops)).replace(/[()]/g, "")} = ${fmt(plainV)}. Das ist nicht ${target.v}.`, "term.klammer-wert"],
          ])],
          `Rechne beide Klammer-Möglichkeiten aus. Welche ergibt ${target.v}?`,
          opts.map((o) => `${o.s} = ${o.v}`).join("; "),
          [
            line("Es gibt zwei Möglichkeiten für die Klammer. Rechne beide aus – was in der Klammer steht, kommt zuerst."),
            ...opts.map((o) => line(`${o.s}: ${ruleWay(o.e)}.`)),
            line(`Das Ergebnis ${target.v} kommt nur bei **${target.s}** heraus.`),
          ],
        )],
      };
    }
  }
  if (level === 2) {
    for (let i = 0; i < 2000; i++) {
      const nums = [randInt(rng, 2, 30), randInt(rng, 2, 15), randInt(rng, 2, 12), randInt(rng, 2, 12)];
      const ops = Array.from({ length: 3 }, () => pick(rng, OPS));
      if (!ops.some((o) => prec(o) === 2) || !ops.some((o) => prec(o) === 1)) continue;
      const opts = placements(nums, ops);
      const byValue = new Map<number, typeof opts>();
      for (const o of opts) byValue.set(o.v, [...(byValue.get(o.v) ?? []), o]);
      const unique = [...byValue.values()].filter((list) => list.length === 1).map((list) => list[0]);
      if (unique.length < 3) continue;
      const chosen = sample(rng, unique, 4);
      const targets = chosen.slice(0, 3);
      const extra = chosen[3] ? [chosen[3].s] : [];
      const matchContent = matchNode(rng, targets.map((t): [string, string] => [`Ergebnis ${t.v}`, t.s]), extra);
      const wrongPairs: [string, string, string, string, Kind][] = [];
      for (const t of targets) for (const o of chosen) if (o !== t) wrongPairs.push([`Ergebnis ${t.v}`, o.s, "Mit dieser Klammer kommt etwas anderes heraus.", placementWhy(o, t.v), "term.klammer-wert"]);
      return {
        intro: [text("Aufgabe ohne Klammern: ", { bold: show(withBracket(nums, ops)).replace(/[()]/g, "") })],
        steps: [step(
          "Setze die Klammer so, dass das Ergebnis herauskommt. Ordne jedem Ergebnis die passende Klammer zu.",
          [withMatchMistakes(matchContent, wrongPairs)],
          `Rechne die Klammer-Möglichkeiten aus. Welche ergibt Ergebnis ${targets[0].v}?`,
          chosen.map((t) => `${t.s} = ${t.v}`).join("; "),
          [
            line("Rechne jede Klammer-Möglichkeit aus. Was in der Klammer steht, kommt zuerst – danach gilt Punkt vor Strich."),
            ...chosen.map((t) => line(`${t.s}: ${ruleWay(t.e)}.`)),
            line(`Ordne zu: ${targets.map((t) => `Ergebnis ${t.v} → **${t.s}**`).join(", ")}.`),
          ],
        )],
      };
    }
  }
  // Stufe 3: Rechenzeichen und Klammern
  if (chance(rng, 0.5)) {
    for (let i = 0; i < 400; i++) {
      const nums = [randInt(rng, 2, 12), randInt(rng, 2, 9), randInt(rng, 2, 12), randInt(rng, 1, 9)];
      const ops = Array.from({ length: 3 }, () => pick(rng, OPS));
      const shape = pick(rng, [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3]]);
      const e = withBracket(nums, ops, shape[0], shape[1]);
      const v = evaluate(e);
      if (!Number.isFinite(v) || !friendly(e, 400) || v < 2 || !clean(e)) continue;
      // eindeutig?
      let hits = 0;
      for (const o1 of OPS) for (const o2 of OPS) for (const o3 of OPS) if (evaluate(withBracket(nums, [o1, o2, o3], shape[0], shape[1])) === v) hits++;
      if (hits !== 1) continue;
      const opGap = (k: number) => selText(["+", "−", "·", ":"], ops[k], OPS.filter((o) => o !== ops[k]).map((o): OptionMistake => {
        const tryOps = [...ops];
        tryOps[k] = o;
        const x = evaluate(withBracket(nums, tryOps, shape[0], shape[1]));
        return [o, `Das ${["erste", "zweite", "dritte"][k]} Rechenzeichen passt nicht.`, Number.isFinite(x) ? `Rechne mit deinen Zeichen nach – es kommt nicht ${fmt(v)} heraus. Überlege von hinten: Welches Ergebnis muss die Klammer haben, damit am Ende ${fmt(v)} herauskommt?` : `Mit ${o} an dieser Stelle geht die Rechnung nicht auf – es entsteht keine natürliche Zahl.`, "term.zeichen-luecke"];
      }));
      const parts: Inline[] = [];
      nums.forEach((n, k) => {
        if (k === shape[0]) parts.push("(");
        parts.push(String(n));
        if (k === shape[1]) parts.push(")");
        if (k < 3) parts.push(" ", opGap(k), " ");
      });
      parts.push(` = ${v}`);
      return {
        steps: [step(
          "Setze die Rechenzeichen so ein, dass die Rechnung stimmt.",
          [text(...parts)],
          `Welches Ergebnis muss die Klammer haben, damit ${v} herauskommt? Probiere dann.`,
          `${show(e)} = ${v}`,
          [
            line(`Überlege von hinten: Welches Ergebnis muss die Klammer haben, damit am Ende ${v} herauskommt? Probiere dann die Rechenzeichen aus.`),
            ...exprWorked(e, { overview: `So passt es: **${show(e)}**. Prüfe mit den Vorrangregeln – die Klammer zuerst.` }),
          ],
        )],
      };
    }
  }
  for (let i = 0; i < 400; i++) {
    const nums = [randInt(rng, 2, 30), randInt(rng, 2, 15), randInt(rng, 2, 12), randInt(rng, 2, 12)];
    const ops = Array.from({ length: 3 }, () => pick(rng, OPS));
    const opts = placements(nums, ops);
    const plain = withBracket(nums, ops);
    const target = pick(rng, opts);
    if (opts.filter((o) => o.v === target.v).length !== 1 || evaluate(plain) === target.v) continue;
    // Ablenker mit verschiedenen Ergebnissen: zwei Klammerungen mit demselben Wert wären doppelt
    const seenValues = new Set<number>();
    const wrongOpts = shuffle(rng, opts.filter((o) => o.v !== target.v)).filter((o) => (seenValues.has(o.v) ? false : (seenValues.add(o.v), true)));
    const wrong = wrongOpts.map((o) => o.s);
    if (wrong.length < 3) continue;
    const choiceNode = choice(rng, target.s, wrong, 4);
    const withM = withChoiceMistakes(choiceNode, wrongOpts.map((o): OptionMistake => [o.s, "Mit dieser Klammer kommt etwas anderes heraus.", placementWhy(o, target.v), "term.klammer-wert"]));
    const shown = opts.filter((o) => choiceNode.t === "choice" && choiceNode.options.includes(o.s));
    return {
      steps: [step(
        `Setze eine Klammer so, dass ${target.v} herauskommt.`,
        [text(show(plain).replace(/[()]/g, "") + ` = ${target.v}`), withM],
        `Rechne die erste Möglichkeit aus und vergleiche das Ergebnis mit ${target.v}.`,
        `${target.s} = ${target.v}`,
        [
          line("Rechne jede Möglichkeit aus. Was in der Klammer steht, kommt zuerst – danach gilt Punkt vor Strich."),
          ...shown.map((o) => line(`${o.s}: ${ruleWay(o.e)}.`)),
          line(`${target.v} kommt nur bei **${target.s}** heraus.`),
        ],
      )],
    };
  }
  return klammernSetzen(1, rng);
}

// rechenausdruck-text-in-term ------------------------------------------------------

const TERM_NAME: Record<Op, string> = { "+": "Summe", "−": "Differenz", "·": "Produkt", ":": "Quotient" };
/** Fälle: Nominativ, Dativ, Akkusativ */
const TERM_NOM: Record<Op, string> = { "+": "die Summe", "−": "die Differenz", "·": "das Produkt", ":": "der Quotient" };
const TERM_DAT: Record<Op, string> = { "+": "der Summe", "−": "der Differenz", "·": "dem Produkt", ":": "dem Quotienten" };
const TERM_ACC: Record<Op, string> = { "+": "die Summe", "−": "die Differenz", "·": "das Produkt", ":": "den Quotienten" };

/** Kurzes Warum zu einem falschen Ausdruck: Was wird darin zuerst gerechnet – und was verlangt der Text zuerst? */
function termWhy(w: Expr, right: Expr): string {
  const sw = ruleSteps(w), sr = ruleSteps(right);
  const first = (s: CalcStep) => `${fmt(s.a)} ${s.op} ${fmt(s.b)}`;
  if (sw[0] && sr[0] && first(sw[0]) !== first(sr[0]))
    return `In ${show(w)} wird zuerst ${first(sw[0])} gerechnet. Im Text wird aber zuerst ${TERM_NOM[sr[0].op]} aus ${fmt(sr[0].a)} und ${fmt(sr[0].b)} gebildet.`;
  if (typeof w !== "number" && typeof right !== "number" && w.op !== right.op)
    return `In ${show(w)} wird zum Schluss ${w.op === "+" ? "addiert" : w.op === "−" ? "subtrahiert" : w.op === "·" ? "multipliziert" : "dividiert"}. Lies im Text genau, was mit dem ersten Ergebnis passiert.`;
  return `Lies den Text noch einmal Stück für Stück: Was wird zuerst gebildet, und was passiert danach damit? Achte auch auf die Reihenfolge der Zahlen.`;
}

function textInTerm(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const b = randInt(rng, 2, 9), q = randInt(rng, 2, 12), a = b * q;
    const pairs = OPS.map((op): [string, string] => [`${TERM_NAME[op]} aus ${a} und ${b}`, `${a} ${op} ${b}`]);
    const ask = pick(rng, OPS);
    const v = evaluate(E(a, ask, b));
    const meaning: Record<Op, string> = { "+": "eine Plusaufgabe – ihr Ergebnis heißt Summe", "−": "eine Minusaufgabe – ihr Ergebnis heißt Differenz", "·": "eine Malaufgabe – ihr Ergebnis heißt Produkt", ":": "eine Geteiltaufgabe – ihr Ergebnis heißt Quotient" };
    const confused: [Op, Op][] = [["+", "·"], ["·", "+"], ["−", ":"], [":", "−"], ["+", "−"], ["−", "+"], ["·", ":"], [":", "·"]];
    const matchContent = withMatchMistakes(matchNode(rng, pairs), confused.map(([l, r]): [string, string, string, string, Kind] => [
      `${TERM_NAME[l]} aus ${a} und ${b}`, `${a} ${r} ${b}`, `${a} ${r} ${b} passt nicht zu „${TERM_NAME[l]}“.`, `${a} ${r} ${b} ist ${meaning[r]}. Überlege, welches Rechenzeichen zu „${TERM_NAME[l]}“ gehört.`, "term.text-zuordnung",
    ]));
    const others = OPS.filter((op) => op !== ask).map((op) => ({ op, x: evaluate(E(a, op, b)) }));
    return {
      steps: [
        step("Ordne jedem Begriff den passenden Rechenausdruck zu.", [matchContent], `In den vier Begriffen stecken ${a} und ${b}. Welches Zeichen gehört zu welchem Begriff?`, pairs.map(([l, r]) => `${l}: ${r}`).join("; "), [
          line("Jeder Fachbegriff gehört zu einer Rechenart: **Summe** → plus, **Differenz** → minus, **Produkt** → mal, **Quotient** → geteilt durch."),
          line(`Die Zahlen stehen in derselben Reihenfolge wie im Text: erst ${a}, dann ${b}.`),
          line(pairs.map(([l, r]) => `${l} = **${r}**`).join("; ") + "."),
        ]),
        step(
          `Berechne ${TERM_ACC[ask]} aus ${a} und ${b}.`,
          [text(`${a} ${ask} ${b} = `, numMin(v, [
            ...others.map(({ op, x }) => mistake(x, `Das ist ${TERM_NOM[op]}.`, `Du hast ${a} ${op} ${b} gerechnet – das ist ${TERM_NOM[op]}. Gefragt ist ${TERM_NOM[ask]}.`, "term.text-zuordnung")),
            ...stepMistakes(E(a, ask, b) as Exclude<Expr, number>),
          ]))],
          `Ersetze „${TERM_NAME[ask]}“ in „${a} … ${b}“ durch das passende Zeichen.`,
          `${a} ${ask} ${b} = ${v}`,
          [
            line(`„${TERM_NAME[ask]}“ heißt: ${ask === "+" ? "plus" : ask === "−" ? "minus" : ask === "·" ? "mal" : "geteilt durch"}.`),
            line(`Rechne ${a} ${ask} ${b}${ask === ":" ? `: Wie oft passt ${b} in ${a}?` : "."}`),
            line(`${a} ${ask} ${b} = **${v}**.`),
          ],
        ),
      ],
    };
  }
  type T = { say: string; e: Expr; wrong: Expr[] };
  const templates: (() => T)[] = level === 2 ? [
    () => { const c = randInt(rng, 2, 9), s = c * randInt(rng, 3, 12), a = randInt(rng, 2, s - 2); return { say: `Dividiere die Summe aus ${a} und ${s - a} durch ${c}.`, e: E(P(a, "+", s - a), ":", c), wrong: [E(a, "+", E(s - a, ":", c)), E(c, ":", P(a, "+", s - a)), E(P(a, "+", s - a), "·", c)] }; },
    () => { const b = randInt(rng, 2, 9), q = randInt(rng, 2, 12), c = randInt(rng, q + 5, 60); return { say: `Subtrahiere den Quotienten aus ${b * q} und ${b} von ${c}.`, e: E(c, "−", E(b * q, ":", b)), wrong: [E(E(b * q, ":", b), "−", c), E(P(c, "−", b * q), ":", b), E(c, "−", E(b * q, "·", b))] }; },
    () => { const a = randInt(rng, 3, 50), b = randInt(rng, 2, 9), c = randInt(rng, 2, 12); return { say: `Addiere ${a} zum Produkt aus ${b} und ${c}.`, e: E(E(b, "·", c), "+", a), wrong: [E(P(a, "+", b), "·", c), E(E(b, "+", c), "·", a), E(E(b, "·", c), "·", a)] }; },
    () => { const a = randInt(rng, 12, 40), b = randInt(rng, 2, a - 2), c = randInt(rng, 2, 9); return { say: `Multipliziere die Differenz aus ${a} und ${b} mit ${c}.`, e: E(P(a, "−", b), "·", c), wrong: [E(a, "−", E(b, "·", c)), E(P(b, "−", a), "·", c), E(P(a, "+", b), "·", c)] }; },
    () => { const a = randInt(rng, 12, 60), b = randInt(rng, 5, 40), c = randInt(rng, 2, 10); return { say: `Subtrahiere ${c} von der Summe aus ${a} und ${b}.`, e: E(E(a, "+", b), "−", c), wrong: [E(c, "−", P(a, "+", b)), E(E(a, "+", b), "+", c), E(E(a, "−", b), "−", c)] }; },
    () => { const q = randInt(rng, 2, 9), c = randInt(rng, 2, 8), b = randInt(rng, 2, 20); return { say: `Dividiere ${q * c} durch die Differenz aus ${b + c} und ${b}.`, e: E(q * c, ":", P(b + c, "−", b)), wrong: [E(E(q * c, ":", b + c), "−", b), E(P(b + c, "−", b), ":", q * c), E(q * c, ":", P(b + c, "+", b))] }; },
    () => { const a = randInt(rng, 2, 9), b = randInt(rng, 2, 9), c = randInt(rng, 2, 9), d = randInt(rng, 2, 9); return { say: `Addiere das Produkt aus ${a} und ${b} zum Produkt aus ${c} und ${d}.`, e: E(E(a, "·", b), "+", E(c, "·", d)), wrong: [E(E(a, "+", b), "·", E(c, "+", d)), E(E(a, "·", b), "·", E(c, "+", d)), E(E(a, "·", P(b, "+", c)), "·", d)] }; },
  ] : [
    () => { const a = randInt(rng, 10, 25), b = randInt(rng, 2, a - 3); return { say: `Multipliziere die Differenz der Zahlen ${a} und ${b} mit ihrer Summe.`, e: E(P(a, "−", b), "·", P(a, "+", b)), wrong: [E(E(a, "−", E(b, "·", a)), "+", b), E(P(a, "+", b), "·", P(b, "−", a)), E(E(a, "−", b), "+", E(a, "·", b))] }; },
    () => { let a = 0, b = 0; do { a = randInt(rng, 12, 60); b = randInt(rng, 2, a - 2); } while ((a + b) % (a - b) !== 0); return { say: `Dividiere die Summe aus ${a} und ${b} durch ihre Differenz.`, e: E(P(a, "+", b), ":", P(a, "−", b)), wrong: [E(E(a, "+", E(b, ":", a)), "−", b), E(P(a, "−", b), ":", P(a, "+", b)), E(P(a, "+", b), "·", P(a, "−", b))] }; },
    () => { const a = randInt(rng, 3, 12), b = randInt(rng, 2, 9), c = randInt(rng, 8, 20), d = randInt(rng, 2, c - 2); return { say: `Multipliziere die Summe aus ${a} und ${b} mit der Differenz aus ${c} und ${d}.`, e: E(P(a, "+", b), "·", P(c, "−", d)), wrong: [E(E(a, "+", E(b, "·", c)), "−", d), E(P(a, "+", b), "·", P(d, "−", c)), E(P(a, "·", b), "+", P(c, "−", d))] }; },
    () => { const a = randInt(rng, 2, 12), b = randInt(rng, 2, 12) === a ? a + 1 : randInt(rng, 2, 12); return { say: `Addiere das Produkt von ${a} und ${b} zur Summe von ${a} und ${b}.`, e: E(E(a, "+", b), "+", E(a, "·", b)), wrong: [E(P(a, "+", b), "·", P(a, "·", b)), E(E(a, "·", b), "·", P(a, "+", b)), E(E(a, "+", b), "·", E(a, "+", b))] }; },
    () => { const c = randInt(rng, 2, 9), a = randInt(rng, 4, 15) * c, b = randInt(rng, 2, 8) * c; return { say: `Subtrahiere den Quotienten aus ${b} und ${c} vom Quotienten aus ${a} und ${c}.`, e: E(E(a, ":", c), "−", E(b, ":", c)), wrong: [E(E(b, ":", c), "−", E(a, ":", c)), E(E(a, "·", c), "−", E(b, "·", c)), E(a, ":", E(c, "−", E(b, ":", c)))] }; },
  ];
  let t: T;
  do t = pick(rng, templates)(); while (!friendly(t.e, 999) || evaluate(t.e) < 1 || degenerate(t.e));
  const v = evaluate(t.e);
  t.wrong = t.wrong.filter((w) => evaluate(w) !== v && !equalSubtraction(w));
  if (t.wrong.length < 2) return textInTerm(level, rng);
  const options = [show(t.e), ...t.wrong.map(show)];
  const optionMistakes = t.wrong.map((w): OptionMistake => [show(w), "Dieser Ausdruck passt nicht genau zum Text.", termWhy(w, t.e), "term.text-passt-nicht"]);
  const steps: Draft["steps"] = [{ ...step(
    "Welcher Rechenausdruck passt zum Text? Berechne ihn.",
    [text({ bold: t.say }), text(selText(shuffle(rng, [...new Set(options)]).filter(Boolean), show(t.e), optionMistakes), " = ", numMin(v, [
      ...t.wrong.filter((w) => Number.isFinite(evaluate(w)) && evaluate(w) !== v).map((w) => mistake(evaluate(w), "Richtig gerechnet – aber der Ausdruck passt nicht zum Text.", `Das ist der Wert von ${show(w)}. Dieser Ausdruck passt aber nicht genau zum Text – lies noch einmal, was zuerst gebildet wird.`, "term.text-passt-nicht")),
      ...exprMistakes(t.e),
    ]))],
    `Was wird in „${t.say}“ zuerst gebildet? Achte auf die Reihenfolge.`,
    `${show(t.e)} = ${v}`,
    [
      line(`Lies den Text Stück für Stück: „${t.say}“ Was zuerst gebildet wird, muss im Ausdruck zuerst drankommen – in einer Klammer oder durch Punkt vor Strich.`),
      line(`Der passende Ausdruck ist **${show(t.e)}**.`),
      ...exprWorked(t.e, { overview: false }),
    ],
  ), hintRetry: `Beginne mit ${ruleSteps(t.e)[0].a} ${ruleSteps(t.e)[0].op} ${ruleSteps(t.e)[0].b}${ruleSteps(t.e)[0].value !== v ? ` = ${ruleSteps(t.e)[0].value}` : ""}. Danach wird das Ergebnis weiterverrechnet.` }];
  if (level === 3) {
    const cs = calcSteps(t.e);
    let letter = 0;
    const labels = nodesOf(t.e).map((node) => (typeof node === "number" ? fmt(node) : LETTERS[letter++]));
    const inner = nodesOf(t.e).filter((node) => typeof node !== "number") as Exclude<Expr, number>[];
    const treeLines = [
      line("Rechne im Baum von oben nach unten: Die beiden Zahlen über einem Knoten werden mit dem Rechenzeichen im Knoten verrechnet."),
      ...cs.map((s, k) => line(`**${LETTERS[k]}** = ${fmt(s.a)} ${s.op} ${fmt(s.b)} = ${fmt(s.value)}.`)),
    ];
    treeLines[treeLines.length - 1] = { ...treeLines[treeLines.length - 1], show: [fullTree(t.e)] };
    steps.push(step(
      "Fülle den Rechenbaum zu diesem Ausdruck aus.",
      [treeFigure(t.e, labels), ...treeNodeGaps(inner).map((gap, k) => text(`${LETTERS[k]} = `, gap))],
      `Beginne oben mit ${cs[0].a} ${cs[0].op} ${cs[0].b}.`,
      cs.map((s, k) => `${LETTERS[k]} = ${s.a} ${s.op} ${s.b} = ${s.value}`).join("; "),
      treeLines,
    ));
  }
  // Selbstkontrolle der Auswahl-Optionen: alle verschieden
  const sg = (steps[0].content[1] as { t: "text"; parts: Inline[] }).parts[0] as { options: string[]; answer: number };
  if (new Set(sg.options).size !== sg.options.length) return textInTerm(level, rng);
  return { steps };
}

// rechenausdruck-eckige-klammern ------------------------------------------------------

function eckigeKlammern(level: Level, rng: Rng): Draft {
  const r = () => randInt(rng, 2, 9);
  const makers: (() => Expr)[] = level === 1 ? [
    () => E(r(), "·", Q(randInt(rng, 10, 30), "−", P(r(), "+", r()))),
    () => E(randInt(rng, 30, 90), "−", Q(randInt(rng, 10, 30), "−", P(r(), "+", r()))),
    () => E(Q(randInt(rng, 20, 60), "−", P(randInt(rng, 5, 15), strich(rng), r())), ":", r()),
    () => E(Q(randInt(rng, 25, 40), "−", P(randInt(rng, 10, 20), "−", r())), "·", r()),
  ] : level === 2 ? [
    () => E(Q(E(r(), "·", P(randInt(rng, 5, 15), strich(rng), r())), strich(rng), randInt(rng, 2, 30)), ":", r()),
    () => E(randInt(rng, 50, 150), "−", Q(E(r(), "·", P(r(), "+", r())), "+", randInt(rng, 2, 20))),
    () => E(r(), "·", Q(randInt(rng, 20, 60), "−", E(P(r(), "+", r()), "·", r()))),
    () => E(Q(E(P(randInt(rng, 10, 40), "−", r()), ":", r()), "+", r()), "·", r()),
  ] : [
    () => E(randInt(rng, 50, 200), "−", E(Q(E(P(r(), "+", r()), "·", r()), "−", randInt(rng, 2, 20)), ":", r())),
    () => E(randInt(rng, 5, 20), "·", Q(randInt(rng, 20, 40), "−", E(r(), "·", P(r(), "−", r())))),
    () => E(Q(E(r(), "·", P(randInt(rng, 15, 40), "−", randInt(rng, 2, 14))), "+", randInt(rng, 2, 30)), ":", r()),
    () => E(randInt(rng, 60, 150), "−", Q(E(randInt(rng, 20, 90), ":", P(r(), "+", r())), "+", E(r(), "·", P(randInt(rng, 5, 12), "−", r())))),
  ];
  const e = findExpr(rng, () => pick(rng, makers)(), level === 3 ? 500 : 300);
  return {
    steps: [exprChain(e, {
      tail: `Beginne mit der inneren Klammer. Schreibe in deinen Zeilen nur runde Klammern. ${EACH_LINE}`,
      hint: `Welche Klammern stecken in ${show(e)} ineinander? Welche liegt ganz innen?`,
      retry: `Du kannst ganz innen beginnen. Das ist die Rechnung ${firstCalc(e)}.`,
      tree: true,
    })],
  };
}

// rechenausdruck-sachaufgaben ------------------------------------------------------

/** Schritt 1 der Sachaufgaben: den passenden Rechenausdruck auswählen (Modellieren). Berechnet wird er im nächsten Schritt. */
function chooseExpr(rng: Rng, question: string, e: Expr, wrong: OptionMistake[], hint: string, retry: string, worked: string): Step {
  const correct = show(e);
  return {
    ...step(
      `${question} Wähle den passenden Rechenausdruck.`,
      [text(selText(shuffle(rng, [correct, ...wrong.map((w) => w[0])]), correct, wrong))],
      hint,
      correct,
      [line(worked), line("Die anderen Ausdrücke passen nicht zu dem, was in der Aufgabe passiert.")],
    ),
    hintRetry: retry,
  };
}

/** Fehlerhinweis zu einem falschen Ausdruck, der nicht zur Geschichte passt */
const misfit = (w: Expr): OptionMistake => [show(w), "Dieser Ausdruck passt nicht zur Geschichte.", `In ${show(w)} wird zuerst ${ruleWay(w).split(", dann ")[0].split(" = ")[0]} gerechnet. Überlege anhand der Geschichte: Was muss zuerst ausgerechnet werden, und womit wird das Ergebnis danach verrechnet?`, "term.text-passt-nicht"];

function sachausdruck(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  if (level === 1) {
    const shops: [string, string, [string, number, number][]][] = [
      ["kleidung", "im Kaufhaus", [["eine Hose", 25, 49], ["ein T-Shirt", 9, 19], ["eine Mütze", 7, 15], ["Socken", 4, 9]]],
      ["schreibwaren", "im Schreibwarenladen", [["einen Füller", 12, 24], ["einen Zirkel", 6, 14], ["ein Geodreieck", 2, 4], ["Buntstifte", 5, 12]]],
      ["sport", "im Sportgeschäft", [["einen Fußball", 15, 29], ["Schienbeinschoner", 8, 16], ["eine Trinkflasche", 6, 12], ["Stutzen", 5, 9]]],
      ["buch", "in der Buchhandlung", [["einen Comic", 7, 12], ["ein Rätselheft", 3, 6], ["einen Roman", 9, 16], ["ein Sachbuch", 11, 19]]],
      ["spielwaren", "im Spielwarenladen", [["ein Puzzle", 9, 18], ["ein Kartenspiel", 5, 9], ["Bausteine", 15, 35], ["einen Ball", 4, 8]]],
      ["tierhandlung", "in der Tierhandlung", [["Katzenfutter", 8, 16], ["ein Katzenspielzeug", 3, 7], ["Katzenstreu", 6, 12], ["einen Kratzbaum", 25, 45]]],
      ["garten", "im Gartencenter", [["Blumenerde", 4, 9], ["einen Blumentopf", 6, 12], ["Samentüten", 2, 5], ["eine Gießkanne", 7, 14]]],
      ["fahrrad", "im Fahrradladen", [["eine Klingel", 4, 9], ["ein Fahrradschloss", 12, 25], ["eine Lampe", 9, 19], ["einen Helm", 25, 39]]],
    ];
    const [ctx, where, items] = pick(rng, shops);
    const chosen = sample(rng, items, randInt(rng, 2, 3)).map(([what, lo, hi]) => ({ what, price: randInt(rng, lo, hi) }));
    const total = chosen.reduce((s, it) => s + it.price, 0);
    const pay = [20, 50, 100].find((p) => p > total + 2)!;
    const list = chosen.map((it) => `${it.what} für ${it.price} €`);
    const sumText = chosen.map((it) => it.price).join(" + ");
    const sum = chosen.slice(1).reduce<Expr>((acc, it) => E(acc, "+", it.price), chosen[0].price);
    const e = E(pay, "−", brOf(sum));
    const wrong: OptionMistake[] = [
      [`${pay} − ${sumText}`, "Ohne Klammer wird nur der erste Preis abgezogen.", `Ohne Klammer rechnest du von links nach rechts: ${pay} − ${chosen[0].price}, danach werden die anderen Preise dazugezählt. ${name} muss aber alle Preise bezahlen. Die gehören zusammen in eine Klammer.`, "sach.klammer"],
      [`(${sumText}) − ${pay}`, "Achte auf die Reihenfolge.", `Das Wechselgeld bekommst du, wenn du vom Geldschein etwas abziehst. Der Schein muss also vorne stehen.`, "sach.reihenfolge"],
      [`${pay} + (${sumText})`, "Beim Bezahlen wird das Geld weniger.", `Wechselgeld ist, was vom Schein übrig bleibt, nachdem die Preise bezahlt sind. Da wird abgezogen, nicht addiert.`, "sach.plus-minus"],
    ];
    return {
      context: "wechselgeld: " + ctx,
      intro: [text(`${name} kauft ${where} ${list.slice(0, -1).join(", ")} und ${list[list.length - 1]}. ${name} bezahlt mit einem ${pay}-€-Schein.`)],
      steps: [
        chooseExpr(rng, `Wie viel Wechselgeld bekommt ${name}?`, e, wrong,
          `Welche Preise muss ${name} bezahlen? Was passiert damit mit dem Schein?`,
          `Alle Preise werden vom Schein abgezogen. Überlege, wie du das mit einer Klammer aufschreibst.`,
          `Das Wechselgeld ist der Schein minus alle Preise. Damit alle Preise abgezogen werden, stehen sie in einer Klammer. Das passt zu **${show(e)}**.`),
        exprChain(e, {
          tail: EACH_LINE,
          hint: `Was steht in der Klammer? Was rechnest du deshalb zuerst?`,
          retry: `Du kannst mit der Klammer beginnen. Das ist die Rechnung ${firstCalc(e)}.`,
          shown: `${fmt(evaluate(e))} €`,
        }),
      ],
    };
  }
  if (level === 2) {
    type S = { ctx: string; intro: string; q: string; e: Expr; wrong: Expr[]; unit: string };
    const list: (() => S)[] = [
      () => { const et = randInt(rng, 2, 4), zz = randInt(rng, 4, 8), ez = randInt(rng, 2, 6); return { ctx: "pension", intro: `Die Jugendherberge in Goslar hat ${et} Etagen. Auf jeder Etage gibt es ${zz} Zweibettzimmer und ${ez} Einbettzimmer.`, q: "Wie viele Betten gibt es insgesamt?", e: E(et, "·", P(E(zz, "·", 2), "+", ez)), wrong: [E(E(et, "·", E(zz, "·", 2)), "+", ez), E(et, "·", P(zz, "+", ez)), E(E(et, "·", zz), "·", E(2, "+", ez))], unit: "Betten" }; },
      () => { const k = randInt(rng, 3, 6), pk = randInt(rng, 5, 8), e2 = randInt(rng, 2, 3), pe = randInt(rng, 9, 12); return { ctx: "kino", intro: `${k} Kinder und ${e2} Erwachsene gehen ins Kino. Eine Kinderkarte kostet ${pk} €, eine Erwachsenenkarte ${pe} €.`, q: "Wie viel Euro kosten die Karten zusammen?", e: E(E(k, "·", pk), "+", E(e2, "·", pe)), wrong: [E(E(P(k, "+", e2), "·", pk), "+", pe), E(E(k, "·", P(pk, "+", e2)), "·", pe), E(P(k, "+", e2), "·", P(pk, "+", pe))], unit: "€" }; },
      () => { const r = randInt(rng, 4, 6), t = randInt(rng, 3, 4), extra = randInt(rng, 1, 3); return { ctx: "klassenraum", intro: `Im Klassenraum stehen ${r} Reihen mit je ${t} Zweiertischen. Dazu ${extra === 1 ? "kommt 1 Einzeltisch" : `kommen ${extra} Einzeltische`}.`, q: "Wie viele Kinder haben einen Sitzplatz?", e: E(E(E(r, "·", t), "·", 2), "+", extra), wrong: [E(E(r, "·", t), "+", extra), E(E(r, "·", t), "·", P(2, "+", extra)), E(E(r, "+", t), "·", 2)], unit: "Kinder" }; },
      () => { const n = randInt(rng, 2, 4), p = randInt(rng, 6, 12), pay = 50; return { ctx: "zoo", intro: `${name} geht mit ${n - 1} Freunden in den Zoo Hannover. Jede Kinderkarte kostet ${p} €. ${name} bezahlt alle Karten mit einem 50-€-Schein.`, q: "Wie viel Euro bekommt " + name + " zurück?", e: E(pay, "−", E(n, "·", p)), wrong: [E(P(pay, "−", n), "·", p), E(E(n, "·", p), "−", pay), E(pay, "−", E(P(n, "−", 1), "·", p))], unit: "€" }; },
      () => { const b = randInt(rng, 2, 3), s = pick(rng, [45, 50, 52]), l = randInt(rng, 2, 4); return { ctx: "busfahrt", intro: `Für den Ausflug werden ${b} Busse mit je ${s} Sitzplätzen gemietet. ${l} Plätze bleiben frei.`, q: "Wie viele Personen fahren mit?", e: E(E(b, "·", s), "−", l), wrong: [E(b, "·", P(s, "−", l)), E(E(b, "+", s), "−", l), E(E(b, "·", s), "+", l)], unit: "Personen" }; },
      () => { const bl = randInt(rng, 3, 5), rows = randInt(rng, 3, 5), cols = randInt(rng, 4, 6), eaten = randInt(rng, 3, 9); return { ctx: "backen", intro: `Für das Schulfest backt die 5b ${bl} Bleche Muffins. Auf jedem Blech stehen ${rows} Reihen mit je ${cols} Muffins. ${eaten} Muffins werden schon beim Backen probiert.`, q: "Wie viele Muffins kommen zum Schulfest?", e: E(E(E(bl, "·", rows), "·", cols), "−", eaten), wrong: [E(E(bl, "·", rows), "·", P(cols, "−", eaten)), E(E(bl, "+", rows), "·", cols), E(E(E(bl, "·", rows), "+", cols), "−", eaten)], unit: "Muffins" }; },
      () => { const w = randInt(rng, 3, 6), weeks = randInt(rng, 6, 12), price = randInt(rng, 12, weeks * w - 3); return { ctx: "taschengeld", intro: `${name} bekommt jede Woche ${w} € Taschengeld und spart es ${weeks} Wochen lang. Dann kauft ${name} ein Spiel für ${price} €.`, q: "Wie viel Euro bleiben übrig?", e: E(E(weeks, "·", w), "−", price), wrong: [E(weeks, "·", P(w, "−", price)), E(E(weeks, "+", w), "−", price), E(E(weeks, "·", w), "+", price)], unit: "€" }; },
      () => { const g = randInt(rng, 3, 6), m = randInt(rng, 4, 6), tr = randInt(rng, 1, 3); return { ctx: "sportverein", intro: `Beim Hallenturnier spielen ${g} Mannschaften mit je ${m} Spielerinnen. Dazu kommen ${tr} Trainerinnen je Mannschaft.`, q: "Wie viele Personen sind es insgesamt?", e: E(g, "·", P(m, "+", tr)), wrong: [E(E(g, "·", m), "+", tr), E(E(g, "+", m), "·", tr), E(g, "+", E(m, "·", tr))], unit: "Personen" }; },
    ];
    let s: S;
    do s = pick(rng, list)(); while (!friendly(s.e, 999) || evaluate(s.e) < 1 || degenerate(s.e));
    const v = evaluate(s.e);
    s.wrong = s.wrong.filter((w) => !equalSubtraction(w) && !show(w).includes("· 1") && evaluate(w) !== v);
    if (s.wrong.length < 2) return sachausdruck(2, rng);
    const first = ruleSteps(s.e)[0];
    return {
      context: s.ctx,
      intro: [text(s.intro)],
      steps: [
        chooseExpr(rng, s.q, s.e, s.wrong.map(misfit),
          `Was muss in der Geschichte zuerst ausgerechnet werden? Womit wird das Ergebnis danach verrechnet?`,
          `Die Zahlen ${fmt(first.a)} und ${fmt(first.b)} gehören zusammen. Überlege, was damit zuerst gerechnet wird.`,
          `Überlege, was zuerst ausgerechnet werden muss und womit es danach verrechnet wird. Das passt zu **${show(s.e)}**.`),
        exprChain(s.e, {
          tail: EACH_LINE,
          hint: `Welche Rechenzeichen und Klammern stehen in ${show(s.e)}? Was rechnest du zuerst?`,
          retry: `Du kannst mit ${firstCalc(s.e)} beginnen.`,
          shown: `${fmt(v)} ${s.unit}`,
        }),
      ],
    };
  }
  // Stufe 3: Euro und Cent bzw. Klassenkasse, eine Frage, mehrere Rechenschritte
  type Buy = { ctx: string; intro: (list: string, pay: string) => string; items: [string, number][] };
  const buys: Buy[] = [
    { ctx: "cent: baecker", intro: (l, p) => `${name} kauft beim Bäcker für die Familie ${l}. ${name} bezahlt mit ${p}.`, items: [["Brötchen", 45], ["Brezeln", 85], ["Croissants", 120], ["Rosinenschnecken", 150]] },
    { ctx: "cent: kiosk", intro: (l, p) => `Am Schulkiosk kauft ${name} für die Gruppe ${l}. ${name} bezahlt mit ${p}.`, items: [["Kakao", 90], ["Äpfel", 40], ["Müsliriegel", 75], ["Wasserflaschen", 60]] },
    { ctx: "cent: freibad", intro: (l, p) => `Im Freibad kauft ${name} ${l}. ${name} bezahlt mit ${p}.`, items: [["Eintrittskarten", 250], ["Eis am Stiel", 120], ["Portionen Pommes", 280], ["Limonaden", 180]] },
    { ctx: "cent: markt", intro: (l, p) => `Auf dem Wochenmarkt kauft ${name} ${l}. ${name} bezahlt mit ${p}.`, items: [["Gurken", 80], ["Kohlrabi", 95], ["Salatköpfe", 130], ["Bund Radieschen", 110]] },
    { ctx: "cent: schreibwaren", intro: (l, p) => `Für den Schulanfang kauft ${name} ${l}. ${name} bezahlt mit ${p}.`, items: [["Hefte", 65], ["Bleistifte", 55], ["Radiergummis", 80], ["Schnellhefter", 45]] },
    { ctx: "cent: kino", intro: (l, p) => `Im Kino kauft ${name} für sich und die Freunde ${l}. ${name} bezahlt mit ${p}.`, items: [["Tüten Popcorn", 350], ["Getränke", 250], ["Nachos", 400], ["Schokoriegel", 150]] },
  ];
  if (chance(rng, 0.6)) {
    const b = pick(rng, buys);
    for (let i = 0; i < 100; i++) {
      const chosen = sample(rng, b.items, 2).map(([what, ct]) => ({ what, ct, n: randInt(rng, 2, 6) }));
      const [x, y] = chosen;
      const total = x.n * x.ct + y.n * y.ct;
      const pay = [500, 1000, 2000, 5000].find((p) => p > total + 50);
      if (!pay || total % 10 !== 0) continue;
      const px = E(x.n, "·", x.ct), py = E(y.n, "·", y.ct);
      const e = E(pay, "−", P(px, "+", py));
      const options: Expr[] = [
        E(E(pay, "−", px), "+", py),
        E(pay, "−", P(px, "+", y.ct)),
        E(pay, "−", E(P(x.n, "+", y.n), "·", P(x.ct, "+", y.ct))),
      ];
      const v = evaluate(e);
      if (options.some((w) => !Number.isFinite(evaluate(w)) || evaluate(w) === v)) continue;
      const messages: [string, string, Kind][] = [
        ["Ohne Klammer wird nur der erste Betrag abgezogen.", `Ohne Klammer rechnest du von links nach rechts. Der zweite Betrag wird dann dazugezählt. ${name} muss aber beide Beträge bezahlen. Die gehören zusammen in eine Klammer.`, "sach.klammer"],
        ["Bei einem Betrag fehlt die Anzahl.", `Bei ${y.what} fehlt hier die Anzahl ${y.n}. Jeder Preis wird mit seiner Anzahl malgenommen.`, "sach.anzahl"],
        ["Jeder Preis gehört zu seiner eigenen Anzahl.", `Hier werden erst alle Anzahlen und alle Preise zusammengezählt und dann malgenommen. Das passt nicht: ${x.n} ${x.what} und ${y.n} ${y.what} haben verschiedene Preise.`, "term.text-passt-nicht"],
      ];
      const wrong: OptionMistake[] = options.map((w, k) => [show(w), messages[k][0], messages[k][1], messages[k][2]]);
      const list = chosen.map((it) => `${it.n} ${it.what} zu je ${euro(it.ct)}`);
      return {
        context: b.ctx,
        intro: [text(b.intro(list.join(" und "), `einem ${pay / 100}-€-Schein`))],
        steps: [
          chooseExpr(rng, `Wie viel Wechselgeld bekommt ${name}? Rechne in Cent. 100 ct sind 1 €.`, e, wrong,
            `Was kostet jede Sorte zusammen? Was passiert mit dem Schein?`,
            `Für ${x.n} ${x.what} zahlt ${name} ${x.n} · ${x.ct} ct. Überlege, wie die beiden Beträge zusammenpassen.`,
            `Jede Sorte kostet Anzahl mal Preis in Cent. Beide Beträge zusammen stehen in einer Klammer, denn sie werden vom Schein abgezogen. Das passt zu **${show(e)}**.`),
          exprChain(e, {
            tail: EACH_LINE,
            hint: `Was steht in der Klammer? Welche Rechnung geht dort vor?`,
            retry: `Du kannst mit ${firstCalc(e)} beginnen. Das ist der Preis einer Sorte in Cent.`,
            tree: true,
            shown: `${fmt(v)} ct, das sind ${euro(v)}`,
          }),
        ],
      };
    }
  }
  // Klassenkasse: eingesammelt minus Kosten, geteilt durch die Zahl der Kinder
  const trips: [string, string, string[]][] = [
    ["klassenfahrt", "die Klassenfahrt an die Nordsee", ["Busfahrt", "Übernachtungen", "Eintritte"]],
    ["harz", "den Wandertag im Harz", ["Zugfahrt", "Baumwipfelpfad"]],
    ["theater", "den Theaterbesuch in Hannover", ["Karten", "Bahnfahrt"]],
    ["zoo", "den Ausflug in den Zoo", ["Eintritte", "Bus"]],
    ["museum", "den Besuch im Phaeno in Wolfsburg", ["Eintritte", "Bahnfahrt", "Workshop"]],
    ["schwimmbad", "den Ausflug ins Spaßbad", ["Eintritte", "Bus"]],
  ];
  const [ctx, what, labels] = pick(rng, trips);
  for (let i = 0; i < 400; i++) {
    const kids = randInt(rng, 24, 30);
    const per = pick(rng, ctx === "klassenfahrt" ? [80, 90, 100] : [15, 20, 25, 30]);
    const back = pick(rng, [1, 2, 3, 5]);
    const spend = kids * (per - back);
    const parts: number[] = [];
    let left = spend;
    for (let j = 0; j < labels.length - 1; j++) {
      const share = Math.round(left / (labels.length - j) * (0.7 + rng() * 0.6) / 5) * 5;
      parts.push(share);
      left -= share;
    }
    parts.push(left);
    if (parts.some((p) => p < 30)) continue;
    const collected = E(kids, "·", per);
    const costs = brOf(parts.slice(1).reduce<Expr>((acc, p) => E(acc, "+", p), parts[0]));
    const e = E(brOf(E(collected, "−", costs)), ":", kids);
    if (evaluate(e) !== back) continue;
    const loose = parts.slice(1).reduce<Expr>((acc, p) => E(acc, "+", p), E(collected, "−", parts[0]));
    const candidates: [Expr, OptionMistake[1], string, Kind][] = [
      [E(brOf(loose), ":", kids), "Alle Kosten gehören in eine Klammer.", "Ohne Klammer wird nur die erste Ausgabe abgezogen, die anderen werden dazugezählt. Alle Kosten müssen vom eingesammelten Geld abgezogen werden.", "sach.klammer"],
      [E(collected, "−", E(costs, ":", kids)), "Geteilt wird der Rest, nicht nur die Kosten.", "Hier werden nur die Kosten durch die Zahl der Kinder geteilt. Teilen musst du aber das Geld, das nach den Ausgaben übrig bleibt.", "sach.reihenfolge"],
      [E(collected, "−", costs), "Das ist der Rest für die ganze Klasse.", "Dieser Ausdruck gibt das übrige Geld der ganzen Klasse an. Jedes Kind bekommt nur seinen Anteil, also muss noch geteilt werden.", "sach.anteil"],
      [E(brOf(E(collected, "−", costs)), "·", kids), "Der Rest wird verteilt, also geteilt.", "Das übrige Geld wird gleichmäßig an die Kinder verteilt. Dafür wird durch die Zahl der Kinder geteilt, nicht malgenommen.", "term.text-passt-nicht"],
    ];
    const ok = candidates.filter(([w]) => Number.isFinite(evaluate(w)) && evaluate(w) !== back);
    if (ok.length < 3) continue;
    const wrong: OptionMistake[] = shuffle(rng, ok).slice(0, 3).map(([w, message, why, kind]) => [show(w), message, why, kind]);
    const costText = labels.map((label, k) => `${label} ${parts[k]} €`);
    return {
      context: "klassenkasse: " + ctx,
      intro: [text(`Für ${what} zahlt jedes der ${kids} Kinder ${per} € ein. Die Kosten: ${costText.join(", ")}. Was übrig bleibt, wird gleichmäßig an die Kinder zurückgezahlt.`)],
      steps: [
        chooseExpr(rng, "Wie viel Euro bekommt jedes Kind zurück?", e, wrong,
          `Wie viel Geld wurde eingesammelt? Was passiert mit den Kosten, und was mit dem Rest?`,
          `Eingesammelt wurde ${kids} · ${per} €. Überlege, was davon abgezogen wird und was danach mit dem Rest geschieht.`,
          `Eingesammelt wurde ${kids} · ${per} €. Davon werden alle Kosten abgezogen. Der Rest wird durch die Zahl der Kinder geteilt. Das passt zu **${show(e)}**.`),
        exprChain(e, {
          tail: EACH_LINE,
          hint: `Welche Klammer liegt ganz innen? Was steht darin?`,
          retry: `Du kannst mit der inneren Klammer beginnen. Das ist die Rechnung ${firstCalc(e)}.`,
          tree: true,
          shown: `${back} €`,
        }),
      ],
    };
  }
  return sachausdruck(2, rng);
}

// rechenausdruck-zahlenraetsel ------------------------------------------------------

function zahlenraetsel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const b = randInt(rng, 3, 9), x = randInt(rng, 4, 60);
    const m = x % 12 + 2;
    const copied = (n: number) => mistake(n, `${n} steht schon im Rätsel.`, "Diese Zahl ist im Rätsel schon genannt. Gesucht ist die Zahl, die dort „eine Zahl“ heißt.", "umk.zahl-abgeschrieben");
    const probeM = (val: number, check: string) => [
      mistake(val + 1, "Mache die Probe.", `Setze deine Zahl ins Rätsel ein: ${check} – es passt nicht genau.`, "gen.probe"),
      mistake(val - 1, "Mache die Probe.", `Setze deine Zahl ins Rätsel ein: ${check} – es passt nicht genau.`, "gen.probe"),
    ];
    // Rätsel, Lösung, Fehler, Aufgabe mit Kästchen, Umkehraufgabe
    const kinds: [string, number, Mistake[], string, string][] = [
      [`Die Summe aus ${b * 5} und einer Zahl ist ${b * 5 + x}.`, x, [
        mistake(b * 10 + x, "Die Summe ist schon das Ergebnis. Rechne rückwärts: minus.", `Du hast ${b * 5} zur Summe dazugezählt. Die Summe ist aber schon das Ergebnis – um die fehlende Zahl zu finden, rechnest du rückwärts, also minus.`, "gen.rueckwaerts-rolle"),
        copied(b * 5 + x), copied(b * 5), ...exprMistakes(E(b * 5 + x, "−", b * 5)).filter((mm) => mm.value !== b * 10 + x),
      ], `${b * 5} + □ = ${b * 5 + x}`, `${b * 5 + x} − ${b * 5}`],
      [`Die Differenz aus einer Zahl und ${b * 3} ist ${x}.`, x + b * 3, [
        mistake(Math.abs(x - b * 3), "Die gesuchte Zahl ist der Minuend. Rechne rückwärts: plus.", `Von der gesuchten Zahl wird ${b * 3} abgezogen, und es bleibt ${x}. Sie muss also größer sein als ${x} – rückwärts rechnest du plus.`, "gen.rueckwaerts-rolle"),
        copied(x), copied(b * 3), ...exprMistakes(E(x, "+", b * 3)).filter((mm) => mm.value !== Math.abs(x - b * 3)),
      ], `□ − ${b * 3} = ${x}`, `${x} + ${b * 3}`],
      [`Die Differenz aus ${x + 40} und einer Zahl ist ${x}.`, 40, [
        mistake(2 * x + 40, "Die gesuchte Zahl wird abgezogen – sie muss kleiner sein.", `Von ${x + 40} wird die gesuchte Zahl abgezogen, und es bleibt ${x}. Sie ist also ein Teil von ${x + 40} und muss kleiner sein. Du hast addiert.`, "gen.rueckwaerts-rolle"),
        copied(x), copied(x + 40), ...exprMistakes(E(x + 40, "−", x)).filter((mm) => mm.value !== 2 * x + 40),
      ], `${x + 40} − □ = ${x}`, `${x + 40} − ${x}`],
      [`Das Produkt aus einer Zahl und ${b} ist ${b * m}.`, m, [
        mistake(b * b * m, "Rechne rückwärts: geteilt durch.", `Du hast ${b * m} noch einmal mit ${b} malgenommen. Rückwärts rechnest du geteilt: Wie oft passt ${b} in ${b * m}?`, "gen.rueckwaerts-rolle"),
        mistake(b * m - b, "Rückwärts zu mal ist geteilt, nicht minus.", `Du hast ${b} abgezogen. Die Umkehrung von mal ist geteilt durch.`, "gen.rueckwaerts"),
        ...probeM(m, `Rechne deine Zahl mal ${b}`),
        copied(b * m),
        ...slips(b * m, ":", b).filter((s) => s.message !== "Prüfe mit der Umkehraufgabe."),
      ], `□ · ${b} = ${b * m}`, `${b * m} : ${b}`],
      [`Der Quotient aus einer Zahl und ${b} ist ${m}.`, b * m, [
        mistake(m + b, "Der Quotient ist das Ergebnis einer Division. Rechne rückwärts: mal.", `Du hast ${m} + ${b} gerechnet. Die gesuchte Zahl wird durch ${b} geteilt – rückwärts rechnest du also mal.`, "gen.rueckwaerts-rolle"),
        copied(m),
        mistake(b * m + b, "Mache die Probe.", `Teile deine Zahl durch ${b} – es kommt nicht genau ${m} heraus.`, "gen.probe"),
        mistake(b * m - b, "Mache die Probe.", `Teile deine Zahl durch ${b} – es kommt nicht genau ${m} heraus.`, "gen.probe"),
        ...probeM(b * m, `Teile deine Zahl durch ${b}`),
        ...slips(m, "·", b).filter((s) => s.message !== "Hier wird malgenommen."),
      ], `□ : ${b} = ${m}`, `${m} · ${b}`],
      [`Der Quotient aus ${b * m} und einer Zahl ist ${b}.`, m, [
        mistake(b * b * m, "Die gesuchte Zahl ist der Divisor. Durch welche Zahl teilst du?", `Durch die gesuchte Zahl wird ${b * m} geteilt, und es kommt ${b} heraus. Sie muss also kleiner als ${b * m} sein. Du hast malgenommen.`, "gen.rueckwaerts-rolle"),
        mistake(b * m - b, "Hier wird geteilt, nicht subtrahiert.", `Du hast ${b} abgezogen. Gesucht ist die Zahl, durch die du ${b * m} teilst.`, "op.geteilt-minus"),
        copied(b * m),
        ...probeM(m, `Teile ${b * m} durch deine Zahl`),
        ...slips(b * m, ":", b).filter((s) => s.message !== "Prüfe mit der Umkehraufgabe."),
      ], `${b * m} : □ = ${b}`, `${b * m} : ${b}`],
    ];
    const [say, v, mm, eq, inv] = pick(rng, kinds);
    return {
      steps: [step("Wie heißt die gesuchte Zahl?", [text({ bold: say }), text("Die Zahl heißt ", numMin(v, mm), ".")], `Schreibe „${say}“ als Aufgabe mit einem Kästchen. Rechne dann rückwärts.`, say.replace(/eine(r)? Zahl/, String(v)) + " – stimmt", [
        line(`Schreibe das Rätsel als Aufgabe mit einem Kästchen: **${eq}**.`),
        line(`Rechne rückwärts: ${inv} = ${v}.`),
        line(`Probe: ${eq.replace("□", String(v))} – stimmt. Die Zahl heißt **${v}**.`),
      ])],
    };
  }
  // Zahlterme
  type Term = { say: string; dat: string; acc: string; v: number; e: Expr };
  const term = (max: number): Term => {
    for (let i = 0; i < 100; i++) {
      const op = pick(rng, OPS);
      let a = randInt(rng, 10, 99), b = randInt(rng, 2, 60);
      if (op === "·") { a = randInt(rng, 2, 12); b = randInt(rng, 2, 12); }
      if (op === ":") { b = randInt(rng, 2, 9); a = b * randInt(rng, 3, 20); }
      if (op === "−" && b >= a) continue;
      const v = evaluate(E(a, op, b));
      if (v > max || v < 2) continue;
      return { say: `${TERM_NOM[op]} aus ${a} und ${b}`, dat: `${TERM_DAT[op]} aus ${a} und ${b}`, acc: `${TERM_ACC[op]} aus ${a} und ${b}`, v, e: E(a, op, b) };
    }
    return { say: "die Summe aus 20 und 5", dat: "der Summe aus 20 und 5", acc: "die Summe aus 20 und 5", v: 25, e: E(20, "+", 5) };
  };
  /** Fehler beim Berechnen eines Zahlterms: falsches Rechenzeichen, Rechenfehler */
  const termMistakes = (t: Term): Mistake[] => {
    const node = t.e as Exclude<Expr, number>;
    const a = node.a as number, b = node.b as number;
    return [
      ...OPS.filter((op) => op !== node.op).map((op) => mistake(evaluate(E(a, op, b)), `${TERM_NOM[op]} ist nicht gefragt.`.replace(/^./, (c) => c.toUpperCase()), `Du hast ${a} ${op} ${b} gerechnet – das ist ${TERM_NOM[op]}. Hier ist ${TERM_NOM[node.op]} gefragt.`, "term.text-passt-nicht")),
      ...stepMistakes(node),
    ];
  };
  if (level === 2) {
    for (let i = 0; i < 200; i++) {
      const t1 = term(150), t2 = term(150);
      const mode = pick(rng, ["add", "sub", "mul", "div"] as const);
      let x = NaN, say = "";
      const zu = t1.dat.replace(/^der /, "zur ").replace(/^dem /, "zum ");
      const von = t1.dat.replace(/^dem /, "vom ").replace(/^der /, "von der ");
      if (mode === "add" && t2.v > t1.v) { x = t2.v - t1.v; say = `Welche Zahl musst du ${zu} addieren, um ${t2.acc} zu erhalten?`; }
      if (mode === "sub" && t1.v > t2.v) { x = t1.v - t2.v; say = `Welche Zahl musst du ${von} subtrahieren, um ${t2.acc} zu erhalten?`; }
      if (mode === "mul" && t2.v % t1.v === 0 && t2.v > t1.v) { x = t2.v / t1.v; say = `Mit welcher Zahl musst du ${t1.acc} multiplizieren, um ${t2.acc} zu erhalten?`; }
      if (mode === "div" && t1.v % t2.v === 0 && t1.v > t2.v) { x = t1.v / t2.v; say = `Durch welche Zahl musst du ${t1.acc} dividieren, um ${t2.acc} zu erhalten?`; }
      if (!Number.isFinite(x) || x < 2) continue;
      const opSym = { add: "+", sub: "−", mul: "·", div: ":" }[mode] as Op;
      const inverse = mode === "add" ? `${t2.v} − ${t1.v}` : mode === "sub" ? `${t1.v} − ${t2.v}` : mode === "mul" ? `${t2.v} : ${t1.v}` : `${t1.v} : ${t2.v}`;
      const forward = evaluate(E(t1.v, opSym, t2.v));
      return {
        steps: [
          { ...step("Berechne zuerst die beiden Zahlen aus dem Rätsel.", [text({ bold: say }), text(`${capital(t1.say)}: `, num(t1.v, termMistakes(t1))), text(`${capital(t2.say)}: `, num(t2.v, termMistakes(t2)))], `Welches Rechenzeichen gehört zu ${t1.dat}? Rechne damit.`, `${t1.v} und ${t2.v}`, [
            line("Übersetze die Fachbegriffe: Summe = plus, Differenz = minus, Produkt = mal, Quotient = geteilt durch."),
            line(`${capital(t1.say)}: ${show(t1.e)} = **${t1.v}**.`),
            line(`${capital(t2.say)}: ${show(t2.e)} = **${t2.v}**.`),
          ]), hintRetry: `Rechne erst ${show(t1.e)}, danach ${show(t2.e)}.` },
          step("Wie heißt die gesuchte Zahl?", [text(`${t1.v} ${opSym} `, numMin(x, [
            mistake(forward, "Rechne rückwärts mit der Umkehraufgabe.", `Du hast ${t1.v} ${opSym} ${t2.v} gerechnet. Gesucht ist aber die Zahl im Kästchen: ${t1.v} ${opSym} □ = ${t2.v}. Dafür brauchst du die Umkehraufgabe.`, "gen.rueckwaerts-rolle"),
            mistake(t2.v, `${t2.v} ist das Ergebnis.`, `${t2.v} steht schon hinter dem Gleichheitszeichen. Gesucht ist die Zahl im Kästchen.`, "umk.zahl-abgeschrieben"),
            ...exprMistakes(mode === "add" ? E(t2.v, "−", t1.v) : mode === "sub" ? E(t1.v, "−", t2.v) : mode === "mul" ? E(t2.v, ":", t1.v) : E(t1.v, ":", t2.v)).filter((mm) => mm.message !== "Schau genau auf das Rechenzeichen."),
          ]), ` = ${t2.v}`)], `Die Lücke steht bei ${t1.v} ${opSym} □. Kehre die Rechenart um.`, `${t1.v} ${opSym} ${x} = ${t2.v}`, [
            line(`Schreibe das Rätsel als Aufgabe mit Kästchen: **${t1.v} ${opSym} □ = ${t2.v}**.`),
            line(`Umkehraufgabe: □ = ${inverse} = ${x}.`),
            line(`Probe: ${t1.v} ${opSym} ${x} = ${t2.v} – stimmt. Die gesuchte Zahl ist **${x}**.`),
          ]),
        ],
      };
    }
  }
  // Stufe 3: Hälfte/Doppelte, gesuchter Divisor oder Faktor
  for (let i = 0; i < 300; i++) {
    const x = randInt(rng, 3, 9);
    const half = chance(rng, 0.5);
    let target: number, targetSay: string, targetWay: string;
    if (half) {
      target = randInt(rng, 12, 40);
      const c = randInt(rng, 11, 2 * target - 5);
      targetSay = `die Hälfte der Summe aus ${c} und ${2 * target - c}`;
      targetWay = `${c} + ${2 * target - c} = ${2 * target}, die Hälfte davon ist ${target}`;
    } else {
      target = 2 * randInt(rng, 6, 30);
      const d = randInt(rng, 5, 40);
      targetSay = `das Doppelte der Differenz aus ${target / 2 + d} und ${d}`;
      targetWay = `${target / 2 + d} − ${d} = ${target / 2}, das Doppelte davon ist ${target}`;
    }
    const divide = chance(rng, 0.6);
    const base = divide ? target * x : target / x;
    if (!Number.isInteger(base) || base < 10 || base > 400) continue;
    const a = randInt(rng, Math.floor(base / 3), base - 5);
    const say = divide
      ? `Durch welche Zahl musst du die Summe aus ${a} und ${base - a} dividieren, um ${targetSay} zu erhalten?`
      : `Mit welcher Zahl musst du die Summe aus ${a} und ${base - a} multiplizieren, um ${targetSay} zu erhalten?`;
    const inner = half ? 2 * target : target / 2;
    const wrongTarget = divide ? base / inner : inner / base;
    return {
      steps: [{ ...step(
        "Löse das Zahlenrätsel.",
        [text({ bold: say }), text("Die gesuchte Zahl ist ", numMin(x, [
          mistake(divide ? base * target : target - base, divide ? "Rechne rückwärts: Wie oft passt das Ergebnis in die Summe?" : "Rechne rückwärts: Wie oft passt die Summe in das Ergebnis?", divide ? `Du hast die Summe mit dem Ergebnis malgenommen. Gesucht ist die Zahl, durch die du teilst: Summe : □ = Ergebnis.` : `Du hast subtrahiert. Gesucht ist die Zahl, mit der du malnimmst: Summe · □ = Ergebnis – dafür teilst du.`, "gen.rueckwaerts-rolle"),
          mistake(base, "Das ist erst die Summe. Welche Zahl suchst du?", `${base} ist die Summe aus ${a} und ${base - a}. Damit fängst du an – gesucht ist aber die Zahl, mit der du danach ${divide ? "teilst" : "malnimmst"}.`, "gen.rueckwaerts-rolle"),
          mistake(target, "Das ist erst das Ergebnis. Welche Zahl suchst du?", `${target} ist ${targetSay}. Das soll herauskommen – gesucht ist aber die Zahl, mit der du ${divide ? "teilst" : "malnimmst"}.${wrongTarget === target ? ` Oder hast du ${half ? "die Hälfte" : "das Doppelte"} vergessen? Lies das Rätsel noch einmal genau.` : ""}`, "gen.rueckwaerts-rolle"),
          mistake(Number.isInteger(wrongTarget) ? wrongTarget : NaN, half ? "Denke an die Hälfte." : "Denke an das Doppelte.", half ? "Du hast mit der ganzen Summe gerechnet. Im Rätsel steht aber: die Hälfte dieser Summe soll herauskommen." : "Du hast mit der Differenz gerechnet. Im Rätsel steht aber: das Doppelte dieser Differenz soll herauskommen.", "gen.rueckwaerts-rolle"),
          ...slips(divide ? base : target, ":", divide ? target : base).filter((s) => s.message !== "Hier wird geteilt."),
        ]), ".")],
        `Berechne zuerst die Summe aus ${a} und ${base - a}. Danach ${divide ? "teilst" : "malnimmst"} du.`,
        `${a} + ${base - a} = ${base}; ${half ? "Hälfte" : "Doppeltes"}: ${target}; ${base} ${divide ? ":" : "·"} ${x} = ${target}`,
        [
          line(`Berechne zuerst die Zahl, mit der du startest: die Summe aus ${a} und ${base - a} ist ${a} + ${base - a} = ${base}.`),
          line(`Dann das Ziel, ${targetSay}: ${targetWay}.`),
          line(divide ? `Aufgabe mit Kästchen: ${base} : □ = ${target}. Das heißt: ${target} · □ = ${base}. Also □ = ${base} : ${target} = ${x}.` : `Aufgabe mit Kästchen: ${base} · □ = ${target}. Umkehraufgabe: □ = ${target} : ${base} = ${x}.`),
          line(`Probe: ${base} ${divide ? ":" : "·"} ${x} = ${target} – stimmt. Die gesuchte Zahl ist **${x}**.`),
        ],
      ), hintRetry: `Rechne zuerst ${a} + ${base - a} = ${base}. Danach bestimmst du mit der Umkehraufgabe die gesuchte Zahl.` }],
    };
  }
  return zahlenraetsel(2, rng);
}

// ===========================================================================
// 2.4 Rechengesetze der Addition und Multiplikation

// rechengesetz-benennen ------------------------------------------------------

const LAW = {
  KA: "Kommutativgesetz der Addition",
  AA: "Assoziativgesetz der Addition",
  KM: "Kommutativgesetz der Multiplikation",
  AM: "Assoziativgesetz der Multiplikation",
};
const NO_LAW = "kein Rechengesetz (gilt nicht immer)";
/** Titel der Lösungswegzeile zu einem Gesetz */
const lawTitle = (law: string) => (law === NO_LAW ? "Minus und Geteilt" : law.startsWith("Kommutativ") ? "Zahlen vertauschen" : "Klammern versetzen");

/** Warum passt das gewählte Gesetz nicht zur Gleichung? (ohne das richtige zu nennen) */
function lawWhy(chosen: string, eq: string, correct: string): string {
  if (chosen === NO_LAW) return `Probiere die Gleichung mit Zahlen aus, zum Beispiel a = 8, b = 2 und c = 1. Sind beide Seiten gleich? Nur wenn eine Gleichung für alle Zahlen gilt, ist sie ein Rechengesetz.`;
  if (correct === NO_LAW) return `Setze Zahlen ein, zum Beispiel a = 8${eq.includes("c") ? ", b = 2 und c = 1" : " und b = 2"}. Kannst du beide Seiten ausrechnen und kommt dasselbe heraus? Ein Rechengesetz muss für alle Zahlen gelten.`;
  const chosenAdd = chosen.includes("Addition"), eqAdd = correct.includes("Addition");
  const kind = chosen.startsWith("Kommutativ") ? "Beim Kommutativgesetz (Vertauschungsgesetz) tauschen Zahlen ihre Plätze." : "Beim Assoziativgesetz (Verbindungsgesetz) werden Klammern versetzt.";
  const de = chosen.startsWith("Kommutativ") ? "Vertauschungsgesetz" : "Verbindungsgesetz";
  if (chosenAdd !== eqAdd) return `Das ${chosen} (${de}) gilt für ${chosenAdd ? "Plusaufgaben" : "Malaufgaben"}. Schau auf das Rechenzeichen in ${eq}.`;
  return `${kind} Schau genau hin: Passiert das in ${eq}?`;
}

/** Was passiert in der Gleichung? (für den Lösungsweg) */
const lawText = (law: string) => (law === NO_LAW ? "Minus bzw. Geteilt: Dafür gibt es kein Vertauschungs- oder Verbindungsgesetz" : `${law.startsWith("Kommutativ") ? "Zahlen werden vertauscht" : "Klammern werden versetzt"}, Rechenzeichen ${law.includes("Addition") ? "plus" : "mal"} → **${law}**`);

function gesetzBenennen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const r = () => randInt(rng, 2, 60);
    const [a, b, c] = [r(), r(), r()];
    const [d, e, f] = [randInt(rng, 2, 12), randInt(rng, 2, 12), randInt(rng, 2, 12)];
    const pairs: [string, string][] = [
      [`${a} + ${b} = ${b} + ${a}`, LAW.KA],
      [chance(rng, 0.5) ? `(${a} + ${b}) + ${c} = ${a} + (${b} + ${c})` : `${a} + (${b} + ${c}) = (${a} + ${b}) + ${c}`, LAW.AA],
      [`${d} · ${e} = ${e} · ${d}`, LAW.KM],
      [chance(rng, 0.5) ? `(${d} · ${e}) · ${f} = ${d} · (${e} · ${f})` : `${d} · (${e} · ${f}) = (${d} · ${e}) · ${f}`, LAW.AM],
    ];
    if (a === b || d === e) return gesetzBenennen(1, rng);
    const wrong: [string, string, string, string, Kind][] = [];
    for (const [eq, law] of pairs) for (const [, other] of pairs) if (other !== law) wrong.push([eq, other, "Dieses Gesetz passt nicht zu der Gleichung.", lawWhy(other, eq, law), "ges.benennen"]);
    return {
      steps: [step(
        "Welches Rechengesetz wurde angewendet? Ordne zu.",
        [withMatchMistakes(matchNode(rng, pairs), wrong)],
        `Prüfe ${pairs[0][0]}: Werden Zahlen vertauscht oder Klammern versetzt?`,
        pairs.map(([l, r2]) => `${l}: ${r2}`).join("; "),
        [
          line("Achte auf zwei Dinge: Werden **Zahlen vertauscht** (Kommutativgesetz) oder **Klammern versetzt** (Assoziativgesetz)? Und steht **plus** (Addition) oder **mal** (Multiplikation)?"),
          ...pairs.map(([eq, law]) => lt(lawTitle(law), `${eq}: ${lawText(law)}.`)),
        ],
      )],
    };
  }
  if (level === 2) return { steps: [numLawStep(rng)] };
  return { steps: [varLawStep(rng), chainLawStep(rng)] };
}

/** Karte für eine Zahlengleichung mit Minus oder Geteilt, die nicht stimmt (Stufe 2) */
const NUM_NO = "stimmt nicht (kein Rechengesetz)";

/**
 * Stufe 2: wie Stufe 1 mit Zahlen, aber nur drei der vier Gesetze kommen vor (eine Karte bleibt übrig) und eine Gleichung mit
 * Minus oder Geteilt, bei der die Klammern versetzt wurden und die deshalb nicht stimmt. Platzhalter a, b, c erst in Stufe 3
 * (Wunsch Lehrkraft 10.12.2026: Variablen sind für Stufe 2 zu schwer).
 */
function numLawStep(rng: Rng): Step {
  for (let i = 0; i < 100; i++) {
    const r = () => randInt(rng, 2, 60);
    const [a, b, c] = [r(), r(), r()];
    const [d, e, f] = [randInt(rng, 2, 12), randInt(rng, 2, 12), randInt(rng, 2, 12)];
    if (new Set([a, b, c]).size < 3 || new Set([d, e, f]).size < 3) continue;   // keine Zahl in zwei Rollen
    const flip = (x: string, y: string) => (chance(rng, 0.5) ? `${x} = ${y}` : `${y} = ${x}`);
    const valid: [string, string][] = [
      [`${a} + ${b} = ${b} + ${a}`, LAW.KA],
      [flip(`(${a} + ${b}) + ${c}`, `${a} + (${b} + ${c})`), LAW.AA],
      [`${d} · ${e} = ${e} · ${d}`, LAW.KM],
      [flip(`(${d} · ${e}) · ${f}`, `${d} · (${e} · ${f})`), LAW.AM],
    ];
    // Minus oder Geteilt mit versetzten Klammern: beide Seiten lassen sich ausrechnen (natürliche Zahlen), kommen aber verschieden heraus
    let invalid: string, left: number, right: number, minus: boolean;
    if (chance(rng, 0.5)) {
      const x = randInt(rng, 30, 90), y = randInt(rng, 6, 20), z = randInt(rng, 2, 5);
      if (y <= z || x - y - z < 1) continue;
      minus = true; left = x - y - z; right = x - (y - z);
      invalid = flip(`(${x} − ${y}) − ${z}`, `${x} − (${y} − ${z})`);
      if (invalid.startsWith(`${x} −`)) [left, right] = [right, left];
    } else {
      const z = pick(rng, [2, 3]), k = randInt(rng, 2, 5), m = z * randInt(rng, 1, 3);
      const y = z * k, x = y * m;
      if (x > 200) continue;
      minus = false; left = m / z; right = x / k;
      invalid = flip(`(${x} : ${y}) : ${z}`, `${x} : (${y} : ${z})`);
      if (invalid.startsWith(`${x} :`)) [left, right] = [right, left];
    }
    if (left === right) continue;
    const chosen = sample(rng, valid, 3);
    const unused = valid.filter((v) => !chosen.includes(v)).map((v) => v[1]);
    const all: [string, string][] = [...chosen, [invalid, NUM_NO]];
    const rights = [...new Set([...all.map((p) => p[1]), ...unused])];
    const wrong: [string, string, string, string, Kind][] = [];
    for (const [eq, law] of all) for (const other of rights) {
      if (other === law) continue;
      if (other === NUM_NO) wrong.push([eq, other, "Diese Gleichung stimmt.", `Rechne beide Seiten von ${eq} aus. Es kommt dasselbe heraus. Welches Gesetz wurde angewendet?`, "ges.benennen"]);
      else if (law === NUM_NO) wrong.push([eq, other, "Dieses Gesetz passt nicht zu der Gleichung.", `Rechne beide Seiten von ${eq} aus. Kommt dasselbe heraus? Bei Minus und Geteilt darfst du keine Klammern versetzen.`, "ges.benennen"]);
      else wrong.push([eq, other, "Dieses Gesetz passt nicht zu der Gleichung.", lawWhy(other, eq, law), "ges.benennen"]);
    }
    const sides = `Links kommt ${left} heraus, rechts ${right}.`;
    return step(
      "Ordne jeder Gleichung das passende Rechengesetz zu. Prüfe auch, ob die Gleichung überhaupt stimmt.",
      [withMatchMistakes(matchNode(rng, all, unused), wrong)],
      `Prüfe ${all[0][0]}: Werden Zahlen vertauscht oder Klammern versetzt? Steht plus, mal, minus oder geteilt?`,
      [...chosen.map(([l, r2]) => `${l}: ${r2}`), `${invalid}: stimmt nicht (${sides})`].join("; "),
      [
        line("Achte auf zwei Dinge: Werden **Zahlen vertauscht** oder **Klammern versetzt**? Und steht **plus**, **mal**, **minus** oder **geteilt**?"),
        ...chosen.map(([eq, law]) => lt(lawTitle(law), `${eq}: ${lawText(law)}.`)),
        lt("Minus und Geteilt", `${invalid}: Hier wurden bei ${minus ? "Minus" : "Geteilt"} die Klammern versetzt. ${sides} Die Gleichung stimmt nicht. → **${NUM_NO}**.`),
      ],
    );
  }
  return numLawStep(rng);
}

/** Stufe 3, Schritt 1: Gesetze mit Platzhaltern a, b, c (wie im Merkkasten); dazu eine Gleichung mit Minus oder Geteilt, die nicht immer gilt */
function varLawStep(rng: Rng): Step {
    const flip = (x: string, y: string) => (chance(rng, 0.5) ? `$${x} = ${y}$` : `$${y} = ${x}$`);
    const valid: [string, string][] = [
      [flip("a + b", "b + a"), LAW.KA],
      [flip("(a + b) + c", "a + (b + c)"), LAW.AA],
      [flip("a \\cdot b", "b \\cdot a"), LAW.KM],
      [flip("(a \\cdot b) \\cdot c", "a \\cdot (b \\cdot c)"), LAW.AM],
    ];
    const invalid = pick(rng, [flip("a - b", "b - a"), flip("a : b", "b : a"), flip("(a - b) - c", "a - (b - c)"), flip("(a : b) : c", "a : (b : c)")]);
    const chosen = sample(rng, valid, 3);
    const unused = valid.filter((v) => !chosen.includes(v)).map((v) => v[1]);
    const all: [string, string][] = [...chosen, [invalid, NO_LAW]];
    const rights = [...new Set([...all.map((p) => p[1]), ...unused])];
    const wrong: [string, string, string, string, Kind][] = [];
    for (const [eq, law] of all) for (const other of rights) if (other !== law) wrong.push([eq, other, other === NO_LAW ? "Diese Gleichung gilt immer." : "Dieses Gesetz passt nicht zu der Gleichung.", lawWhy(other, eq, law), "ges.benennen"]);
    return step(
        "Ordne jeder Gleichung das passende Rechengesetz zu. a, b und c stehen für beliebige Zahlen.",
        [withMatchMistakes(matchNode(rng, all, unused), wrong)],
        `Prüfe ${all[0][0]}: Werden Zahlen vertauscht oder Klammern versetzt?`,
        [...chosen.map(([l, r]) => `${l}: ${r}`), `${invalid}: gilt nicht immer (Minus und Geteilt haben diese Gesetze nicht)`].join("; "),
        [
          line("Achte auf zwei Dinge: Werden **Zahlen vertauscht** oder **Klammern versetzt**? Und steht **plus**, **mal**, **minus** oder **geteilt**?"),
          ...chosen.map(([eq, law]) => lt(lawTitle(law), `${eq}: ${lawText(law)}.`)),
          lt("Minus und Geteilt", `${invalid}: Bei Minus und Geteilt darf man nicht vertauschen und keine Klammern versetzen. Beispiel: ${invalid.includes(":") ? "8 : 2 = 4, aber 2 : 8 geht nicht; (8 : 2) : 2 = 2, aber 8 : (2 : 2) = 8" : "8 − 2 = 6, aber 2 − 8 geht nicht; (8 − 2) − 1 = 5, aber 8 − (2 − 1) = 7"}. → **${NO_LAW}**.`),
        ],
      );
}

/** Stufe 3, Schritt 2: Umformungskette analysieren (was passiert in jeder Zeile?) */
function chainLawStep(rng: Rng): Step {
  const OPT = ["Kommutativgesetz", "Assoziativgesetz", "ausgerechnet"];
  const add = chance(rng, 0.5);
  let lines: [string, string][];
  if (add) {
    const x = randNot(rng, 11, 49, 10), y = randInt(rng, 1, 9) * 10 - x % 10 + (x % 10 === 0 ? 0 : 0);
    const a = randNot(rng, 12, 89, 10);
    const b = 10 * randInt(rng, 2, 8) - (a % 10) + 0;
    const c = randNot(rng, 11, 79, 10);
    const pairSum = a + b;
    if (b <= 0 || b % 10 === 0 || pairSum % 10 !== 0 || x + y < 0) return chainLawStep(rng);
    // drei Muster mit verschiedener Abfolge der Schritte, damit die Antworten nicht immer gleich lauten
    const pattern = randInt(rng, 0, 6);
    lines = pattern === 0 ? [
      [`${a} + ${c} + ${b}`, ""],
      [`= ${a} + ${b} + ${c}`, "Kommutativgesetz"],
      [`= (${a} + ${b}) + ${c}`, "Assoziativgesetz"],
      [`= ${pairSum} + ${c}`, "ausgerechnet"],
      [`= ${pairSum + c}`, "ausgerechnet"],
    ] : pattern === 1 ? [
      [`${a} + ${b} + ${c}`, ""],
      [`= (${a} + ${b}) + ${c}`, "Assoziativgesetz"],
      [`= ${pairSum} + ${c}`, "ausgerechnet"],
      [`= ${pairSum + c}`, "ausgerechnet"],
    ] : pattern === 2 ? [
      [`(${a} + ${b}) + ${c}`, ""],
      [`= ${pairSum} + ${c}`, "ausgerechnet"],
      [`= ${c} + ${pairSum}`, "Kommutativgesetz"],
      [`= ${c + pairSum}`, "ausgerechnet"],
    ] : pattern === 3 ? [
      [`${a} + ${c} + ${b}`, ""],
      [`= ${a} + ${b} + ${c}`, "Kommutativgesetz"],
      [`= (${a} + ${b}) + ${c}`, "Assoziativgesetz"],
      [`= ${pairSum} + ${c}`, "ausgerechnet"],
      [`= ${c} + ${pairSum}`, "Kommutativgesetz"],
      [`= ${c + pairSum}`, "ausgerechnet"],
    ] : pattern === 4 ? [
      [`${a} + ${b} + ${c}`, ""],
      [`= (${a} + ${b}) + ${c}`, "Assoziativgesetz"],
      [`= ${pairSum} + ${c}`, "ausgerechnet"],
      [`= ${c} + ${pairSum}`, "Kommutativgesetz"],
      [`= ${c + pairSum}`, "ausgerechnet"],
    ] : pattern === 5 ? [
      [`${a} + ${c} + ${b}`, ""],
      [`= ${a} + ${b} + ${c}`, "Kommutativgesetz"],
      [`= (${a} + ${b}) + ${c}`, "Assoziativgesetz"],
      [`= ${c} + (${a} + ${b})`, "Kommutativgesetz"],
      [`= ${c} + ${pairSum}`, "ausgerechnet"],
      [`= ${c + pairSum}`, "ausgerechnet"],
    ] : [
      [`${a} + ${c} + ${b}`, ""],
      [`= ${c} + ${a} + ${b}`, "Kommutativgesetz"],
      [`= ${c} + ${b} + ${a}`, "Kommutativgesetz"],
      [`= ${c} + (${b} + ${a})`, "Assoziativgesetz"],
      [`= ${c} + ${pairSum}`, "ausgerechnet"],
      [`= ${c + pairSum}`, "ausgerechnet"],
    ];
  } else {
    const [p, q] = pick(rng, [[25, 4], [4, 25], [2, 50], [50, 2], [5, 20], [125, 8], [20, 5]]);
    const c = randInt(rng, 3, 19);
    const pattern = randInt(rng, 0, 7);
    if (pattern === 0) {
      lines = [
        [`${p} · ${c} · ${q}`, ""],
        [`= ${c} · ${p} · ${q}`, "Kommutativgesetz"],
        [`= ${c} · (${p} · ${q})`, "Assoziativgesetz"],
        [`= ${c} · ${p * q}`, "ausgerechnet"],
        [`= ${fmt(c * p * q)}`, "ausgerechnet"],
      ];
    } else if (pattern === 1) {
      lines = [
        [`(${p} · ${c}) · ${q}`, ""],
        [`= (${c} · ${p}) · ${q}`, "Kommutativgesetz"],
        [`= ${c} · (${p} · ${q})`, "Assoziativgesetz"],
        [`= ${c} · ${p * q}`, "ausgerechnet"],
        [`= ${fmt(c * p * q)}`, "ausgerechnet"],
      ];
    } else if (pattern === 2) {
      lines = [
        [`${p} · ${q} · ${c}`, ""],
        [`= (${p} · ${q}) · ${c}`, "Assoziativgesetz"],
        [`= ${p * q} · ${c}`, "ausgerechnet"],
        [`= ${fmt(c * p * q)}`, "ausgerechnet"],
      ];
    } else if (pattern === 3) {
      lines = [
        [`(${p} · ${q}) · ${c}`, ""],
        [`= ${p * q} · ${c}`, "ausgerechnet"],
        [`= ${c} · ${p * q}`, "Kommutativgesetz"],
        [`= ${fmt(c * p * q)}`, "ausgerechnet"],
      ];
    } else if (pattern === 4) {
      lines = [
        [`${p} · ${c} · ${q}`, ""],
        [`= ${c} · ${p} · ${q}`, "Kommutativgesetz"],
        [`= ${c} · (${p} · ${q})`, "Assoziativgesetz"],
        [`= ${c} · ${p * q}`, "ausgerechnet"],
        [`= ${p * q} · ${c}`, "Kommutativgesetz"],
        [`= ${fmt(c * p * q)}`, "ausgerechnet"],
      ];
    } else if (pattern === 5) {
      lines = [
        [`${p} · ${q} · ${c}`, ""],
        [`= (${p} · ${q}) · ${c}`, "Assoziativgesetz"],
        [`= ${p * q} · ${c}`, "ausgerechnet"],
        [`= ${c} · ${p * q}`, "Kommutativgesetz"],
        [`= ${fmt(c * p * q)}`, "ausgerechnet"],
      ];
    } else if (pattern === 6) {
      lines = [
        [`${p} · ${c} · ${q}`, ""],
        [`= ${c} · ${p} · ${q}`, "Kommutativgesetz"],
        [`= ${c} · ${q} · ${p}`, "Kommutativgesetz"],
        [`= ${c} · (${q} · ${p})`, "Assoziativgesetz"],
        [`= ${c} · ${p * q}`, "ausgerechnet"],
        [`= ${fmt(c * p * q)}`, "ausgerechnet"],
      ];
    } else {
      lines = [
        [`${p} · ${c} · ${q}`, ""],
        [`= ${c} · ${p} · ${q}`, "Kommutativgesetz"],
        [`= ${c} · (${p} · ${q})`, "Assoziativgesetz"],
        [`= (${p} · ${q}) · ${c}`, "Kommutativgesetz"],
        [`= ${p * q} · ${c}`, "ausgerechnet"],
        [`= ${fmt(c * p * q)}`, "ausgerechnet"],
      ];
    }
  }
  const optWhy: Record<string, string> = {
    Kommutativgesetz: "Beim Kommutativgesetz (Vertauschungsgesetz) tauschen Zahlen ihre Plätze. Vergleiche mit der Zeile davor: Hat sich die Reihenfolge der Zahlen geändert?",
    Assoziativgesetz: "Beim Assoziativgesetz (Verbindungsgesetz) werden Klammern gesetzt oder versetzt, die Reihenfolge der Zahlen bleibt. Vergleiche mit der Zeile davor: Hat sich an den Klammern etwas geändert?",
    ausgerechnet: "„Ausgerechnet“ heißt: Eine Rechnung wird durch ihr Ergebnis ersetzt. Vergleiche mit der Zeile davor: Stehen noch alle Zahlen da?",
  };
  const reason: Record<string, string> = {
    Kommutativgesetz: "Zahlen haben die Plätze getauscht → **Kommutativgesetz**",
    Assoziativgesetz: "Klammern wurden gesetzt, die Reihenfolge bleibt → **Assoziativgesetz**",
    ausgerechnet: "eine Rechnung wurde durch ihr Ergebnis ersetzt → **ausgerechnet**",
  };
  return step(
      "So hat jemand geschickt gerechnet. Was passiert in jeder Zeile? Wähle das Rechengesetz oder „ausgerechnet“.",
      [{ t: "table", rows: lines.map(([l, r]): Inline[][] => [[l], r ? [selText(OPT, r, OPT.filter((o) => o !== r).map((o): OptionMistake => [o, "Vergleiche genau mit der Zeile davor.", optWhy[o], "ges.umformung"]))] : [""]]) }],
      `Vergleiche ${lines[1][0]} mit der Zeile davor: Wurden Zahlen vertauscht, Klammern gesetzt oder etwas ausgerechnet?`,
      lines.slice(1).map(([l, r]) => `${l}: ${r}`).join("; "),
      [
        line("Vergleiche jede Zeile mit der Zeile davor: Wurden **Zahlen vertauscht**, **Klammern gesetzt** oder wurde etwas **ausgerechnet**?"),
        ...lines.slice(1).map(([l, r]) => lt(r === "Kommutativgesetz" ? "Zahlen vertauschen" : r === "Assoziativgesetz" ? "Klammern setzen" : "Ausrechnen", `${l}: ${reason[r]}.`)),
      ],
    );
}

// rechengesetz-add-vorteilhaft ------------------------------------------------------

/** Zwei Zahlen (nicht rund), die zusammen eine Zehnerzahl (bzw. Hunderterzahl) ergeben */
function roundPair(rng: Rng, unit: number, maxTotal: number, minTotal = 2 * unit): [number, number] {
  for (let i = 0; i < 100; i++) {
    const total = unit * randInt(rng, Math.ceil(minTotal / unit), Math.floor(maxTotal / unit));
    const a = randNot(rng, Math.max(3, Math.floor(total / 5)), total - Math.max(3, Math.floor(total / 5)), 10);
    const b = total - a;
    if (b > 2 && a % unit !== 0 && b % 10 !== 0) return [a, b];
  }
  return [17, 13];
}

/** Übertragsfehler beim Addieren eines Paares (z. B. 84 + 216 = 290 statt 300) – wirkt sich auf die Gesamtsumme aus */
function pairSlips(total: number, pairs: [number, number][]): Mistake[] {
  return pairs.flatMap(([x, y]) => calcSlips(x, "+", y, "Beim Paar").filter((s) => s.message === "Achte auf den Zehnerübergang.").map((s) => mistake(total - (x + y) + s.value, "Achte beim Paar auf den Zehnerübergang.", s.why, "ges.paar-uebertrag")));
}

function addVorteilhaft(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let i = 0; i < 100; i++) {
      const [a, c] = roundPair(rng, 10, 100);
      const b = randNot(rng, 11, 89, 10);
      const nums = shuffle(rng, [a, b, c]);
      const pairs: [number, number][] = [[nums[0], nums[1]], [nums[0], nums[2]], [nums[1], nums[2]]];
      const good = pairs.filter(([x, y]) => (x + y) % 10 === 0);
      if (good.length !== 1) continue;
      const [x, y] = good[0];
      const rest = nums.find((n) => n !== x && n !== y) ?? b;
      const pairGap = num(x + y, stepMistakes(E(x, "+", y) as Exclude<Expr, number>).map((m) => ({ ...m, message: `In der Klammer: ${m.message}` })));
      return {
        steps: [
          step(
            `Berechne ${nums.join(" + ")} geschickt. Welche zwei Summanden fasst du zuerst zusammen?`,
            [withChoiceMistakes(choice(rng, `${x} + ${y}`, pairs.filter((p) => p !== good[0]).map(([p, q]) => `${p} + ${q}`)), pairs.filter((p) => p !== good[0]).map(([p, q]): OptionMistake => [`${p} + ${q}`, "Das ergibt keine runde Zahl.", `${p} + ${q} = ${p + q} – das ist keine Zehnerzahl, damit rechnet es sich nicht leichter. Suche zwei Zahlen, deren Einer zusammen 10 ergeben.`, "ges.runde-zahl"]))],
            `Schau auf die Einer von ${nums.join(", ")}. Welche zwei ergeben zusammen 10?`,
            `${x} + ${y} = ${x + y} – eine runde Zahl.`,
            [
              line("Geschickt ist es, zuerst zwei Zahlen zusammenzufassen, die eine **runde Zahl** ergeben. Dafür müssen ihre Einer zusammen 10 ergeben."),
              line(`Schau auf die Einer: ${nums.map((n) => `${n} → ${ones(n)}`).join(", ")}. Nur ${ones(x)} + ${ones(y)} = 10.`),
              line(`Also fasst du **${x} + ${y}** zusammen: ${x} + ${y} = ${x + y}.`),
            ],
          ),
          step(
            "Rechne jetzt aus.",
            [text(`${nums.join(" + ")} = (${x} + ${y}) + ${rest} = `, pairGap, ` + ${rest} = `, followOn(num(x + y + rest, [
              mistake(x + y, `Die ${rest} fehlt noch.`, `Du hast nur die beiden Zahlen in der Klammer addiert. Die ${rest} gehört auch noch dazu.`, "ges.summand-fehlt"),
              ...exprMistakes(E(x + y, "+", rest), { hide: [x + y] }),
            ]), pairGap, (w) => w + rest, "für die Klammer"))],
            `Rechne zuerst ${x} + ${y} in der Klammer. Addiere dann ${rest}.`,
            `(${x} + ${y}) + ${rest} = ${x + y} + ${rest} = ${x + y + rest}`,
            [
              line("Beim Addieren darfst du Summanden vertauschen (Kommutativgesetz) und Klammern setzen (Assoziativgesetz)."),
              line(`Klammer zuerst: ${x} + ${y} = ${x + y}.`),
              line(`Dann: ${addWay(x + y, rest)}. Ergebnis: **${x + y + rest}**.`),
            ],
          ),
        ],
      };
    }
  }
  if (level === 2) {
    const [a, b] = roundPair(rng, 10, 90);
    const [c, d] = roundPair(rng, 10, 90);
    const e = randNot(rng, 11, 49, 10);
    const nums = shuffle(rng, [a, b, c, d, e]);
    if (new Set(nums).size < 5) return addVorteilhaft(2, rng);
    const total = a + b + c + d + e;
    return {
      steps: [{ ...step(
        "Berechne geschickt. Vertausche die Summanden und fasse passende Paare zusammen.",
        [text(`${nums.join(" + ")} = `, numMin(total, [
          mistake(total - e, `Die ${e} fehlt noch.`, "Du hast die beiden Paare addiert, aber die Zahl ohne Partner vergessen. Alle fünf Summanden gehören dazu.", "ges.summand-fehlt"),
          mistake(a + b + c + d, `Die ${e} fehlt noch.`, "Du hast die beiden Paare addiert, aber die Zahl ohne Partner vergessen. Alle fünf Summanden gehören dazu.", "ges.summand-fehlt"),
          mistake(a + b + e, "Ein Paar fehlt.", "Du hast ein Paar vergessen. Zähle nach: Es sind fünf Summanden – zwei Paare und eine einzelne Zahl.", "ges.paar-fehlt"),
          mistake(c + d + e, "Ein Paar fehlt.", "Du hast ein Paar vergessen. Zähle nach: Es sind fünf Summanden – zwei Paare und eine einzelne Zahl.", "ges.paar-fehlt"),
          ...pairSlips(total, [[a, b], [c, d]]),
          ...exprMistakes(E(E(a + b, "+", c + d), "+", e)),
        ]))],
        `Schau auf die Einer von ${nums.join(", ")}. Welche zwei ergeben zusammen 10?`,
        `(${a} + ${b}) + (${c} + ${d}) + ${e} = ${a + b} + ${c + d} + ${e} = ${total}`,
        [
          line("Vertausche die Summanden so, dass zwei Zahlen zusammen eine **runde Zahl** ergeben – ihre Einer ergeben zusammen 10."),
          line(`Paare: ${a} + ${b} = ${a + b} und ${c} + ${d} = ${c + d}. Übrig bleibt ${e}.`),
          line(`Jetzt ist es leicht: ${a + b} + ${c + d} = ${a + b + c + d}, dann ${addWay(a + b + c + d, e)}.`),
          line(`Ergebnis: **${total}**.`),
        ],
      ), hintRetry: `Fasse zuerst ${a} + ${b} = ${a + b} zusammen. Danach suchst du das zweite Paar.` }],
    };
  }
  const name = pick(rng, NAMES);
  const shops: [string, string, string[], number, number][] = [
    ["renovierung", `Familie ${pick(rng, ["Berger", "Yilmaz", "Schulz", "Nowak"])} renoviert das Haus und kauft`, ["eine Tür", "ein Fenster", "einen Teppich", "ein Regal", "eine Lampe"], 100, 1200],
    ["fahrrad", `${name} rüstet das Fahrrad auf und kauft`, ["einen Sattel", "Reifen", "eine Lampe", "ein Schloss", "Schutzbleche"], 10, 90],
    ["klassenfahrt", "Der 5. Jahrgang kauft für die Klassenfahrt", ["Proviant", "T-Shirts", "Spiele", "Bastelmaterial", "Erste-Hilfe-Taschen"], 100, 500],
    ["sportverein", "Der Sportverein kauft neue Ausrüstung:", ["Trikots", "Bälle", "Tore", "Hütchen", "Taschen"], 100, 800],
    ["schulfest", "Für das Schulfest bezahlt die Schule", ["die Hüpfburg", "die Musikanlage", "das Zelt", "die Getränke", "die Tombola-Preise"], 100, 600],
    ["zoo", "Der Zoo kauft Futter für einen Monat:", ["Heu", "Fisch", "Obst", "Fleisch", "Körner"], 100, 900],
    ["garten", "Die Garten-AG kauft", ["ein Hochbeet", "Erde", "Pflanzen", "Werkzeug", "eine Regentonne"], 10, 150],
    ["computer", "Die Schule kauft für den Computerraum", ["Bildschirme", "Tastaturen", "Kopfhörer", "einen Drucker", "Kabel"], 100, 1500],
  ];
  const [ctx, lead, items, unit, maxTotal] = pick(rng, shops);
  for (let i = 0; i < 100; i++) {
    const [a, b] = roundPair(rng, unit, maxTotal, unit === 10 ? 30 : 200);
    const [c, d] = roundPair(rng, unit, maxTotal, unit === 10 ? 30 : 200);
    const prices = [a, b, c, d];
    if (new Set(prices).size < 4 || prices.some((p) => p < 6)) continue;
    const chosen = sample(rng, items, 4);
    const order = shuffle(rng, [0, 1, 2, 3]);
    const list = order.map((k) => `${chosen[k]} für ${prices[k]} €`);
    const total = a + b + c + d;
    return {
      context: "preise: " + ctx,
      intro: [text(`${lead} ${list.slice(0, -1).join(", ")} und ${list[list.length - 1]}.`)],
      steps: [{ ...step(
        "Wie viel kostet alles zusammen? Rechne vorteilhaft.",
        [text(`${order.map((k) => prices[k]).join(" + ")} = `, numMin(total, [
          ...prices.map((p) => mistake(total - p, "Ein Preis fehlt.", `Du hast einen der vier Preise vergessen. Es sind vier Einkäufe – alle gehören zusammen.`, "ges.paar-fehlt")),
          mistake(a + b, "Ein Paar fehlt noch.", "Du hast nur ein Paar addiert. Das zweite Paar gehört auch dazu.", "ges.paar-fehlt"),
          mistake(c + d, "Ein Paar fehlt noch.", "Du hast nur ein Paar addiert. Das zweite Paar gehört auch dazu.", "ges.paar-fehlt"),
          ...pairSlips(total, [[a, b], [c, d]]),
          ...exprMistakes(E(a + b, "+", c + d)).filter((m) => m.message !== "Schau genau auf das Rechenzeichen."),
        ]), " €")],
        `Welche zwei der Preise ${prices.join(", ")} ergeben zusammen eine ${unit === 10 ? "Zehnerzahl" : "Hunderterzahl"}?`,
        `(${a} + ${b}) + (${c} + ${d}) = ${a + b} + ${c + d} = ${fmt(total)} €`,
        [
          line(`Vorteilhaft: Suche zwei Preise, die zusammen eine ${unit === 10 ? "Zehnerzahl" : "Hunderterzahl"} ergeben. Vertauschen ist beim Addieren erlaubt.`),
          line(`${a} + ${b} = ${a + b} und ${c} + ${d} = ${c + d}.`),
          line(`Jetzt ist es leicht: ${a + b} + ${c + d} = **${fmt(total)} €**.`),
        ],
      ), hintRetry: `Fasse zuerst ${a} + ${b} = ${a + b} zusammen. Danach kommt das zweite Paar.` }],
    };
  }
  return addVorteilhaft(2, rng);
}

// rechengesetz-mult-vorteilhaft ------------------------------------------------------

const NICE_PAIRS: [number, number][] = [[2, 5], [2, 50], [20, 5], [4, 25], [25, 4], [8, 125], [5, 20], [50, 2], [4, 5], [2, 500]];

function multVorteilhaft(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [p, q] = pick(rng, [[2, 5], [5, 2], [2, 50], [20, 5], [5, 20]] as [number, number][]);
    const x = randNot(rng, 3, 49, 10);
    const order = pick(rng, [[x, p, q], [p, x, q], [p, q, x]]);
    const exprText = order.join(" · ");
    const pqGap = rowsIn(num(p * q, [
      mistake(p + q, "Im ersten Feld wird multipliziert.", `Zwischen ${p} und ${q} steht ein Malpunkt. Du hast addiert.`, "op.mal-plus"),
      mistake(p % 10 === 0 || q % 10 === 0 ? p * q * 10 : NaN, "Im ersten Feld: Zähle die Nullen genau.", zeroWhy(p, q), "mul.nullen"),
      mistake(p % 10 === 0 || q % 10 === 0 ? p * q / 10 : NaN, "Im ersten Feld: Zähle die Nullen genau.", zeroWhy(p, q), "mul.nullen"),
      ...calcSlips(p, "·", q).filter((s) => s.message === "Prüfe das Einmaleins.").map((s) => mistake(s.value, `Im ersten Feld: ${s.message}`, s.why, "mul.einmaleins")),
    ]), 0);
    return {
      steps: [step(
        "Rechne geschickt: Fasse die passenden Faktoren zuerst zusammen.",
        [text(`${exprText} = ${x} · (${p} · ${q}) = ${x} · `, pqGap, " = ", rowsIn(followOn(numMin(x * p * q, [
          mistake(x + p * q, "Hier wird multipliziert.", `Zwischen ${x} und ${p * q} steht ein Malpunkt. Du hast addiert.`, "op.mal-plus"),
          mistake(x * p, `Der Faktor ${q} fehlt.`, `Du hast nur ${x} · ${p} gerechnet. Es sind drei Faktoren – auch ${q} gehört dazu.`, "ges.faktor-fehlt"),
          mistake(x * q, `Der Faktor ${p} fehlt.`, `Du hast nur ${x} · ${q} gerechnet. Es sind drei Faktoren – auch ${p} gehört dazu.`, "ges.faktor-fehlt"),
          mistake(x * p * q / 10, "Achte auf die Nullen.", `Mal ${p * q} heißt: alle Nullen von ${p * q} an ${x} hängen. Zähle sie genau.`, "mul.nullen"),
        ]), pqGap, (w) => x * w, "im ersten Feld"), 2))],
        `Welches Produkt aus zwei der Faktoren ${order.join(", ")} ergibt eine runde Zahl?`,
        `${p} · ${q} = ${p * q}, ${x} · ${p * q} = ${fmt(x * p * q)}`,
        [
          line(`Suche zwei Faktoren, deren Produkt eine **runde Zahl** ist: ${p} · ${q} = ${p * q}.`),
          line(`Beim Multiplizieren darfst du Faktoren vertauschen und Klammern setzen: ${exprText} = ${x} · (${p} · ${q}).`),
          line(`Jetzt ist es leicht: ${roundMultWay(x, p * q)}.`),
          line(`Ergebnis: **${fmt(x * p * q)}**.`),
        ],
      )],
    };
  }
  if (level === 2) {
    const [p, q] = pick(rng, [[4, 25], [25, 4], [8, 125], [125, 8], [4, 25]] as [number, number][]);
    const x = randNot(rng, 3, p * q === 1000 ? 19 : 49, 10);
    const order = shuffle(rng, [x, p, q]);
    if ((order[0] === p && order[1] === q) || (order[0] === q && order[1] === p)) return multVorteilhaft(2, rng);
    return {
      steps: [{ ...step(
        "Berechne geschickt.",
        [text(`${order.join(" · ")} = `, rowsIn(numMin(x * p * q, [
          mistake(x * p, `Der Faktor ${q} fehlt.`, `Es sind drei Faktoren. Du hast ${q} vergessen.`, "ges.faktor-fehlt"),
          mistake(x * q, `Der Faktor ${p} fehlt.`, `Es sind drei Faktoren. Du hast ${p} vergessen.`, "ges.faktor-fehlt"),
          mistake(x + p * q, "Hier wird multipliziert.", `Du hast ${p} · ${q} richtig zusammengefasst, dann aber ${x} addiert. Alle Faktoren werden multipliziert.`, "op.mal-plus"),
          mistake(x * p * q / 10, "Achte auf die Nullen.", `${p} · ${q} ergibt eine Stufenzahl – alle ihre Nullen müssen im Ergebnis stehen. Zähle sie genau.`, "mul.nullen"),
          mistake(x * p * q * 10, "Achte auf die Nullen.", `${p} · ${q} ergibt eine Stufenzahl – zähle ihre Nullen genau und hänge genau so viele an.`, "mul.nullen"),
        ]), 2))],
        `Vertausche ${order.join(", ")} so, dass zwei zusammen 100 oder 1000 ergeben.`,
        `${x} · (${p} · ${q}) = ${x} · ${p * q} = ${fmt(x * p * q)}`,
        [
          line(`Suche zwei Faktoren, deren Produkt eine **Stufenzahl** ist: ${p} · ${q} = ${fmt(p * q)}.`),
          line(`Vertausche und setze Klammern: ${order.join(" · ")} = ${x} · (${p} · ${q}) = ${x} · ${fmt(p * q)}.`),
          line(`Mal ${fmt(p * q)} heißt: ${p * q === 100 ? "zwei" : "drei"} Nullen anhängen. ${x} · ${fmt(p * q)} = **${fmt(x * p * q)}**.`),
        ],
      ), hintRetry: `Fasse zuerst ${p} · ${q} = ${fmt(p * q)} zusammen. Welcher Faktor bleibt dann noch übrig?` }],
    };
  }
  for (let i = 0; i < 100; i++) {
    const [p, q] = pick(rng, NICE_PAIRS);
    const twoPairs = chance(rng, 0.4);
    const [r, s] = twoPairs ? pick(rng, NICE_PAIRS) : [randNot(rng, 3, 19, 10), randInt(rng, 3, 9)];
    const nums = [p, q, r, s];
    const total = p * q * r * s;
    if (total > 100_000 || new Set(nums).size < 3) continue;
    const order = shuffle(rng, nums);
    if (order[0] * order[1] === p * q || order.join() === nums.join()) continue;
    return {
      steps: [{ ...step(
        "Berechne geschickt.",
        [text(`${order.join(" · ")} = `, rowsIn(numMin(total, [
          ...[...new Set(nums)].map((f) => mistake(total / f, `Der Faktor ${f} fehlt.`, `Es sind vier Faktoren. Du hast ${f} vergessen – multipliziere alle vier.`, "ges.faktor-fehlt")),
          mistake(p * q + r * s, "Hier wird multipliziert.", `Du hast die beiden Teilprodukte ${p * q} und ${r * s} addiert. Zwischen allen Faktoren steht aber mal.`, "op.mal-plus"),
          mistake(total / 10, "Achte auf die Nullen.", "Zähle die Nullen der Teilprodukte zusammen – im Ergebnis stehen sie alle.", "mul.nullen"),
          ...(twoPairs ? [] : calcSlips(r, "·", s).filter((x) => x.message !== "Hier wird malgenommen.").map((x) => mistake(p * q * x.value, x.message, `${x.why} Rechne ${r} · ${s} sorgfältig, bevor du die Nullen anhängst.`, x.kind))),
        ]), 2))],
        `Welche zwei der Faktoren ${order.join(", ")} ergeben zusammen 10, 100 oder 1000?`,
        twoPairs ? `(${p} · ${q}) · (${r} · ${s}) = ${p * q} · ${r * s} = ${fmt(total)}` : `(${p} · ${q}) · (${r} · ${s}) = ${p * q} · ${r * s} = ${fmt(total)}`,
        [
          line(`Suche Faktoren, die zusammen eine **Stufenzahl** (10, 100, 1000) ergeben: ${p} · ${q} = ${fmt(p * q)}.`),
          line(`Vertausche und fasse zusammen: ${order.join(" · ")} = (${p} · ${q}) · (${r} · ${s}) = ${fmt(p * q)} · ${fmt(r * s)}.`),
          line(`Rechne ohne Nullen und hänge sie dann an: ${fmt(p * q)} · ${fmt(r * s)} = **${fmt(total)}**.`),
        ],
      ), hintRetry: `Fasse zuerst ${p} · ${q} = ${p * q} zusammen. Danach nimmst du das zweite Paar dazu.` }],
    };
  }
  return multVorteilhaft(2, rng);
}

// rechengesetz-faktor-zerlegen ------------------------------------------------------

/** Aufgabentext mit vorgegebener erster Zeile (Stufe 1 der Rechengesetze: sonst käme das Gesetz in der Rechnung nicht vor, die Kette prüft nur den Wert) */
const lawInstruction = (task: string, firstLine: string) =>
  `Rechne $${plainToTex(task)}$ im Kopf. Schreibe als erste Zeile $${plainToTex(firstLine)}$ und rechne dann in kleinen Schritten weiter. Jeder Schritt kommt in eine neue Zeile.`;

function faktorZerlegen(level: Level, rng: Rng): Draft {
  let big: number, k: number, part: number, other: number;
  if (level === 1) {
    other = pick(rng, [5, 50, 50, 500]);
    part = 2;
    k = randNot(rng, 3, 39, 10);
    big = k * part;
  } else if (level === 2) {
    [other, part] = pick(rng, [[25, 4], [25, 4], [125, 8], [50, 2]] as [number, number][]);
    k = randNot(rng, 3, other === 125 ? 19 : 31, 10);
    big = k * part;
  } else {
    // großer Faktor ist Vielfaches von 25 oder 125, kleiner Faktor 4 oder 8
    [part, other] = pick(rng, [[25, 4], [125, 8], [25, 8], [250, 4], [125, 4]] as [number, number][]);
    k = part >= 125 ? pick(rng, [3, 5, 7, 9, 11, 13, 15]) : pick(rng, [3, 7, 9, 11, 13, 15, 17, 19, 21, 23, 27, 29, 31, 33, 37, 39, 41, 43, 47, 49]);
    big = k * part;
  }
  const pp = part * other;
  const v = k * pp;
  const first = chance(rng, 0.7);
  const task = first ? `${big} · ${other}` : `${other} · ${big}`;
  const mid = `${k} · ${part} · ${other}`;
  const worked = [
    wl(`Suche einen Partner für ${other}, mit dem eine runde Zahl herauskommt.`, [`${part} · ${other} = ${pp}`]),
    wl(`Zerlege ${big} so, dass dieser Partner als Faktor vorkommt.`, [`${big} = ${k} · ${part}`]),
    wl("Beim Malnehmen darfst du die Faktoren ordnen. Fasse die beiden zusammen, die eine runde Zahl ergeben.", [`${mid} = ${k} · (${part} · ${other}) = ${k} · ${pp}`]),
    wl("Rechne ohne die Nullen und hänge sie danach an.", roundMult(k, pp)),
  ];
  const way: FreeWay = level === 1
    ? {
      lines: [mid, `${k} · ${pp}`, `${v}`],
      hint: "Schau auf die erste Zeile. Welche beiden Zahlen darfst du zuerst malnehmen, damit eine runde Zahl herauskommt?",
      retry: `Rechne ${part} · ${other}. Das Ergebnis ist eine runde Zahl. Nimm danach ${k} mal diese Zahl.`,
      worked,
    }
    : {
      lines: [mid, `${k} · ${pp}`, `${v}`],
      hint: `Was fällt dir an ${big} und ${other} auf? Passt ein Teil von ${big} gut zu ${other}?`,
      retry: `Schreibe ${big} als ${k} · ${part}. Beim Malnehmen darfst du die Faktoren ordnen, wie es passt. Rechne zuerst ${part} · ${other}.`,
      worked,
    };
  return { steps: [freeTask(task, v, 0, level === 1 ? lawInstruction(task, mid) : null, way, fmt(v))] };
}

// rechengesetz-stufenzahlen-mult ------------------------------------------------------

/** Anzahl der Nullen einer Stufenzahl als Wort */
const zeros = (z: number) => ["keine", "eine", "zwei", "drei", "vier", "fünf", "sechs"][Math.round(Math.log10(z))] ?? String(Math.round(Math.log10(z)));

function stufenzahlenMult(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 2, 9), b = randInt(rng, 2, 9), z = pick(rng, [100, 100, 1000]);
    const task = chance(rng, 0.5) ? `${a} · ${fmt(b * z)}` : `${fmt(b * z)} · ${a}`;
    return {
      steps: [step(
        "Schreibe die Zahl mit den Nullen als Produkt mit einer Stufenzahl und rechne.",
        [text(`${task} = ${a} · `, num(b, [
          mistake(b * z / 10, "Streiche alle Nullen.", `${fmt(b * z)} = □ · ${fmt(z)}: Die Stufenzahl ${fmt(z)} enthält alle Nullen. Übrig bleibt nur die Ziffer vorne.`, "ges.nullen-streichen"),
          mistake(b * z, `${fmt(b * z)} steht schon in der Aufgabe.`, `Zerlege ${fmt(b * z)} in eine kleine Zahl mal die Stufenzahl ${fmt(z)}.`, "umk.zahl-abgeschrieben"),
        ]), ` · ${fmt(z)} = `, num(a * b, [
          mistake(a + b, "Hier wird multipliziert.", `Zwischen ${a} und ${b} steht ein Malpunkt. Du hast addiert.`, "op.mal-plus"),
          mistake(a * b + a, "Prüfe das Einmaleins.", `${a} · ${b} ist eine Einmaleins-Aufgabe. Du hast eine Nachbaraufgabe erwischt.`, "mul.einmaleins"),
          mistake(a * b - a, "Prüfe das Einmaleins.", `${a} · ${b} ist eine Einmaleins-Aufgabe. Du hast eine Nachbaraufgabe erwischt.`, "mul.einmaleins"),
        ]), ` · ${fmt(z)} = `, num(a * b * z, [
          mistake(a * b * z / 10, "Im letzten Feld: Zähle die Nullen genau.", `Mal ${fmt(z)} heißt: an das Ergebnis aus dem Feld davor ${z === 100 ? "zwei" : "drei"} Nullen anhängen${(a * b) % 10 === 0 ? " – auch wenn es selbst schon auf 0 endet" : ""}.`, "mul.nullen"),
          mistake(a * b * z * 10, "Im letzten Feld: Zähle die Nullen genau.", `Mal ${fmt(z)} heißt: an das Ergebnis aus dem Feld davor genau ${z === 100 ? "zwei" : "drei"} Nullen anhängen. Zähle noch einmal.`, "mul.nullen"),
          mistake(a * b + z, "Mal eine Stufenzahl heißt: Nullen anhängen.", `Du hast ${fmt(z)} addiert. Beim Malnehmen mit ${fmt(z)} hängst du die Nullen an.`, "ges.stufenzahl-mal"),
        ]))],
        `Zerlege ${fmt(b * z)} in eine Ziffer und die Stufenzahl ${fmt(z)}.`,
        `${a} · ${b} = ${a * b}, ${a * b} · ${fmt(z)} = ${fmt(a * b * z)}`,
        [
          line(`Schreibe ${fmt(b * z)} als Produkt mit einer Stufenzahl: ${fmt(b * z)} = ${b} · ${fmt(z)}.`),
          line(`Rechne zuerst ohne die Nullen: ${a} · ${b} = ${a * b}.`),
          line(`Mal ${fmt(z)} heißt: ${z === 100 ? "zwei" : "drei"} Nullen anhängen. ${a * b} · ${fmt(z)} = **${fmt(a * b * z)}**.`),
        ],
      )],
    };
  }
  let x: number, y: number;
  if (level === 2) {
    x = randInt(rng, 2, 9) * 10; y = randInt(rng, 2, 9) * 10;
    if (chance(rng, 0.3)) y = randInt(rng, 11, 19) * 10;
  } else {
    x = randInt(rng, 2, 9) * 100;
    y = chance(rng, 0.5) ? randInt(rng, 2, 9) * 100 : randInt(rng, 11, 19) * 10;
    if (chance(rng, 0.25)) { x = randInt(rng, 2, 9) * 1000; y = randInt(rng, 2, 9) * (chance(rng, 0.5) ? 10 : 1); }
  }
  const cut = (n: number) => { let z = 1; while (n % (z * 10) === 0) z *= 10; return [n / z, z]; };
  const [xa, xz] = cut(x), [ya, yz] = cut(y);
  return {
    steps: [{ ...stepEnd(
      "Berechne. Nutze die Stufenzahlen.",
      [text(`${fmt(x)} · ${fmt(y)} = `, numMin(x * y, [
        mistake(x * y / 10, "Zähle die Nullen genau.", zeroWhy(x, y), "ges.nullen-streichen"),
        mistake(x * y * 10, "Zähle die Nullen genau.", `${fmt(x)} und ${fmt(y)} haben zusammen ${zeros(xz * yz)} Nullen am Ende. ${(xa * ya) % 10 === 0 ? `Achtung: ${xa} · ${ya} hat selbst schon eine Null – zähle sie nicht doppelt.` : "Hänge genau so viele an."}`, "ges.nullen-streichen"),
        mistake(xa * ya * Math.max(xz, yz), "Du hast Nullen vergessen.", "Die Nullen beider Faktoren müssen ins Ergebnis. Du hast nur die Nullen von einem Faktor angehängt.", "ges.nullen-streichen"),
        mistake(x + y, "Hier wird multipliziert.", `Zwischen ${fmt(x)} und ${fmt(y)} steht ein Malpunkt. Du hast addiert.`, "op.mal-plus"),
        mistake((xa + ya) * xz * yz, "Ohne Nullen wird auch malgenommen.", `Du hast ${xa} + ${ya} gerechnet und dann die Nullen angehängt. Auch ohne die Nullen wird malgenommen.`, "ges.nullen-streichen"),
        ...calcSlips(xa, "·", ya).filter((s) => s.message !== "Hier wird malgenommen.").map((s) => mistake(s.value * xz * yz, s.message, `${s.why} Das ist der Teil ohne Nullen.`, s.kind)),
      ]))],
      `Rechne zuerst ${xa} · ${ya}, ohne die Nullen am Ende. Hänge danach alle Nullen an.`,
      `${fmt(x)} · ${fmt(y)} = ${xa} · ${ya} · ${fmt(xz)} · ${fmt(yz)} = ${xa * ya} · ${fmt(xz * yz)} = ${fmt(x * y)}`,
      [
        line(`Zerlege ${yz > 1 ? "beide Zahlen" : fmt(x)} in eine Zahl ohne Endnullen und eine Stufenzahl: ${fmt(x)} = ${xa} · ${fmt(xz)}${yz > 1 ? `, ${fmt(y)} = ${ya} · ${fmt(yz)}` : ""}.`),
        line(`Rechne ohne die Nullen: ${xa} · ${ya} = ${xa * ya}.${(xa * ya) % 10 === 0 ? ` Achtung: ${xa * ya} hat selbst schon eine Null – die gehört zum Ergebnis dazu.` : ""}`),
        line(`Zähle die Nullen: ${fmt(x)} hat ${zeros(xz)}${yz > 1 ? `, ${fmt(y)} hat ${zeros(yz)}` : ""} – zusammen ${zeros(xz * yz)} Nullen.`),
        line(`Hänge sie an: ${xa * ya} · ${fmt(xz * yz)} = **${fmt(x * y)}**.`),
      ],
    ), hintRetry: `Rechne zuerst ${xa} · ${ya} = ${xa * ya}. Prüfe dann, wie viele Nullen am Ende beide Zahlen zusammen haben.` }],
  };
}

// rechengesetz-gueltigkeit-pruefen ------------------------------------------------------

/** Aussage, gilt immer?, Beispiel zum Ausprobieren (verrät die Bewertung nicht), Begründung für den Lösungsweg */
const LAW_STATEMENTS: [string, boolean, string, string][] = [
  ["Beim Addieren darf man die Summanden vertauschen.", true, "Probiere es aus, z. B. 7 + 5 und 5 + 7 – und mit anderen Zahlen.", "Das ist das Kommutativgesetz der Addition, z. B. 7 + 5 = 5 + 7 = 12."],
  ["Beim Multiplizieren darf man Klammern beliebig setzen.", true, "Probiere es aus, z. B. (2 · 3) · 4 und 2 · (3 · 4).", "Das ist das Assoziativgesetz der Multiplikation, z. B. (2 · 3) · 4 = 2 · (3 · 4) = 24."],
  ["$a \\cdot b \\cdot c = c \\cdot b \\cdot a$", true, "Setze Zahlen ein, z. B. a = 2, b = 3, c = 5, und rechne beide Seiten aus.", "Beim Multiplizieren darf man die Faktoren beliebig vertauschen, z. B. 2 · 3 · 5 = 5 · 3 · 2 = 30."],
  ["$(a + b) + c = a + (b + c)$", true, "Setze Zahlen ein, z. B. a = 20, b = 8, c = 2, und rechne beide Seiten aus.", "Das ist das Assoziativgesetz der Addition, z. B. (20 + 8) + 2 = 20 + (8 + 2) = 30."],
  ["$a - b - c = a - (b + c)$", true, "Setze Zahlen ein, z. B. a = 20, b = 8, c = 2, und rechne beide Seiten aus.", "Zwei Zahlen nacheinander abziehen ist dasselbe wie ihre Summe abziehen, z. B. 20 − 8 − 2 = 10 und 20 − (8 + 2) = 10."],
  ["$a : b : c = a : (b \\cdot c)$", true, "Setze Zahlen ein, z. B. a = 24, b = 3, c = 2, und rechne beide Seiten aus.", "Nacheinander durch zwei Zahlen teilen ist dasselbe wie durch ihr Produkt teilen, z. B. 24 : 3 : 2 = 4 und 24 : (3 · 2) = 4."],
  ["Beim Subtrahieren darf man Minuend und Subtrahend vertauschen.", false, "Probiere es aus, z. B. 8 − 2 und 2 − 8.", "Gegenbeispiel: 8 − 2 = 6, aber 2 − 8 geht nicht."],
  ["Beim Dividieren darf man Klammern beliebig setzen.", false, "Probiere es aus, z. B. (16 : 4) : 2 und 16 : (4 : 2).", "Gegenbeispiel: (16 : 4) : 2 = 2, aber 16 : (4 : 2) = 8."],
  ["$a - (b - c) = a - b - c$", false, "Setze Zahlen ein, z. B. a = 20, b = 8, c = 2, und rechne beide Seiten aus.", "Gegenbeispiel: 20 − (8 − 2) = 14, aber 20 − 8 − 2 = 10."],
  ["$a : b = b : a$", false, "Setze Zahlen ein, z. B. a = 8 und b = 2, und rechne beide Seiten aus.", "Gegenbeispiel: 8 : 2 = 4, aber 2 : 8 geht nicht."],
  ["$(a - b) - c = a - (b - c)$", false, "Setze Zahlen ein, z. B. a = 20, b = 8, c = 2, und rechne beide Seiten aus.", "Gegenbeispiel: (20 − 8) − 2 = 10, aber 20 − (8 − 2) = 14."],
  ["Beim Subtrahieren darf man Klammern beliebig setzen.", false, "Probiere es aus, z. B. (20 − 8) − 2 und 20 − (8 − 2).", "Gegenbeispiel: (20 − 8) − 2 = 10, aber 20 − (8 − 2) = 14."],
];

function gueltigkeitPruefen(level: Level, rng: Rng): Draft {
  if (level < 3) {
    for (let i = 0; i < 100; i++) {
      let e1: Expr, e2: Expr;
      if (level === 1) {
        // etwa jede dritte Aufgabe ist ein Fall, in dem die Klammerung etwas ändert (Minus)
        const kind = chance(rng, 0.35) ? 4 : randInt(rng, 0, 3);
        const a = randInt(rng, 3, 60), b = randInt(rng, 3, 40), c = randInt(rng, 2, 30);
        const [x, y, z] = [randInt(rng, 2, 9), randInt(rng, 2, 9), randInt(rng, 2, 9)];
        const m = randInt(rng, 2, 9), n = m + randInt(rng, 2, 15), t = n + randInt(rng, 5, 40);
        [e1, e2] = [
          [E(P(a, "+", b), "+", c), E(a, "+", P(b, "+", c))],
          [E(P(x, "·", y), "·", z), E(x, "·", P(y, "·", z))],
          [E(a, "+", b), E(b, "+", a)],
          [E(x * 3, "·", y), E(y, "·", x * 3)],
          [E(P(t, "−", n), "−", m), E(t, "−", P(n, "−", m))],
        ][kind] as [Expr, Expr];
      } else {
        // etwa jede dritte Aufgabe ist ein Fall, in dem die Klammer versetzt werden darf (gemischte Rechenarten)
        const kind = chance(rng, 0.4) ? randInt(rng, 2, 3) : randInt(rng, 0, 1);
        if (kind === 2) {
          const c = randInt(rng, 2, 9), b = c + randInt(rng, 2, 20), a = randInt(rng, 5, 60);
          [e1, e2] = [E(P(a, "+", b), "−", c), E(a, "+", P(b, "−", c))];
        } else if (kind === 3) {
          const c = pick(rng, [2, 3, 4]), b = c * randInt(rng, 2, 6), a = randInt(rng, 2, 9);
          [e1, e2] = [E(P(a, "·", b), ":", c), E(a, "·", P(b, ":", c))];
        } else if (kind === 0) {
          const c = randInt(rng, 2, 9), b = c + randInt(rng, 2, 15), a = b + randInt(rng, 5, 40);
          [e1, e2] = [E(P(a, "−", b), "−", c), E(a, "−", P(b, "−", c))];
        } else {
          const c = pick(rng, [2, 3]), bq = pick(rng, [2, 4, 6]), b = bq * c, a = b * c * randInt(rng, 1, 4);
          [e1, e2] = [E(P(a, ":", b), ":", c), E(a, ":", P(b, ":", c))];
        }
      }
      // Klammern der Rechnungen immer zeigen
      const show2 = (e: Expr) => show(e);
      const v1 = evaluate(e1), v2 = evaluate(e2);
      if (!Number.isFinite(v1) || !Number.isFinite(v2) || v1 === 0) continue;
      const same = v1 === v2;
      const cmpWhy = "Vergleiche deine beiden Ergebnisse von oben genau. Nur wenn sie übereinstimmen, sind sie gleich.";
      const law = level === 2
        ? (same
          ? (show(e1).includes("·")
            ? "Hier stehen mal und geteilt: (a · b) : c = a · (b : c). Das gilt, weil b durch c teilbar ist – dann kommt beide Male a · b : c heraus. Anders als beim Assoziativgesetz darf man Klammern bei Geteilt aber nicht beliebig setzen: (16 : 4) : 2 ist nicht 16 : (4 : 2)."
            : "Hier steht nur plus und minus: a + b − c. Die Zahl hinter dem Minus gehört mit ihrem Minus zur Summe. Deshalb darfst du (a + b) − c auch als a + (b − c) rechnen. Das ist kein Klammer-Versetzen wie beim Assoziativgesetz – steht ein Minus vor der Klammer, gilt es nicht: (36 − 19) − 8 ist nicht 36 − (19 − 8).")
          : `Bei ${show(e1).includes("−") ? "minus" : "geteilt"} darf man Klammern also **nicht** einfach versetzen.`)
        : !same
          ? "Bei minus darf man Klammern also **nicht** einfach versetzen."
        : show(e1).includes("(")
          ? `Das zeigt das **Assoziativgesetz**: Beim ${show(e1).includes("+") ? "Addieren" : "Multiplizieren"} darf man Klammern versetzen.`
          : `Das zeigt das **Kommutativgesetz**: Beim ${show(e1).includes("+") ? "Addieren" : "Multiplizieren"} darf man vertauschen.`;
      const firstE1 = ruleSteps(e1)[0];
      // Tauschaufgaben (27 + 18 / 18 + 27): der erste Schritt ist schon die ganze Seite.
      // Dann wäre ein zweiter Tipp nur der erste Satz noch einmal, also lieber keiner.
      const retry = firstE1.value !== v1 && firstE1.value !== v2
        ? { hintRetry: `Beginne mit ${firstE1.a} ${firstE1.op} ${firstE1.b} = ${firstE1.value}. Rechne dann die andere Seite.` }
        : {};
      return {
        steps: [{ ...step(
          "Berechne beide Seiten und vergleiche.",
          [
            text(`${show2(e1)} = `, numMin(v1, [...(v2 !== v1 ? [mistake(v2, "Das ist das Ergebnis der anderen Seite.", "Hier steht die Klammer an einer anderen Stelle als in der zweiten Zeile. Rechne genau diese Zeile – Klammer zuerst.", "term.andere-seite")] : []), ...exprMistakes(e1), ...(typeof e1 !== "number" && e1.op === "·" && !show(e1).includes("(") ? stepMistakes(e1) : [])])),
            text(`${show2(e2)} = `, numMin(v2, [...(v2 !== v1 ? [mistake(v1, "Das ist das Ergebnis der anderen Seite.", "Hier steht die Klammer an einer anderen Stelle als in der ersten Zeile. Rechne genau diese Zeile – Klammer zuerst.", "term.andere-seite")] : []), ...exprMistakes(e2), ...(typeof e2 !== "number" && e2.op === "·" && !show(e2).includes("(") ? stepMistakes(e2) : [])])),
            text("Die Ergebnisse sind ", selText(["gleich", "verschieden"], same ? "gleich" : "verschieden", [["gleich", "Vergleiche die beiden Ergebnisse.", cmpWhy, "term.vergleich"], ["verschieden", "Vergleiche die beiden Ergebnisse.", cmpWhy, "term.vergleich"]]), "."),
          ],
          `Rechne ${show(e1)} und ${show(e2)} aus. ${show(e1).includes("(") || show(e2).includes("(") ? "Beginne mit der Klammer." : "Vergleiche die Ergebnisse."}`,
          `${chain(e1)} und ${chain(e2)}${same ? " – gleich." : " – verschieden: Das Gesetz gilt hier nicht."}`,
          [
            line(`**Erste Zeile:** ${show(e1)}: ${ruleWay(e1)}.`),
            line(`**Zweite Zeile:** ${show(e2)}: ${ruleWay(e2)}.`),
            line(same ? `Beide Male kommt ${fmt(v1)} heraus – die Ergebnisse sind **gleich**.` : `${fmt(v1)} und ${fmt(v2)} – die Ergebnisse sind **verschieden**.`),
            line(law),
          ],
        ), ...retry }],
      };
    }
  }
  for (let i = 0; i < 100; i++) {
    const chosen = sample(rng, LAW_STATEMENTS, 4);
    if (chosen.every((c) => c[1]) || chosen.every((c) => !c[1])) continue;
    return {
      steps: [step(
        "Gilt die Aussage immer? a, b und c stehen für beliebige Zahlen (bei Minus und Geteilt so, dass man rechnen kann).",
        [{ t: "table", head: [["Aussage"], ["Bewertung"]], rows: chosen.map(([s, ok, tip]): Inline[][] => [[s], [selText(["gilt immer", "gilt nicht immer"], ok ? "gilt immer" : "gilt nicht immer", ok
          ? [["gilt nicht immer", "Findest du wirklich ein Gegenbeispiel?", `${tip} Probiere mehrere Zahlen aus – „gilt nicht immer“ stimmt nur, wenn du ein Gegenbeispiel findest.`, "term.gegenbeispiel"]]
          : [["gilt immer", "Probiere es mit Zahlen aus.", `${tip} Ein einziges Gegenbeispiel reicht, damit eine Aussage nicht immer gilt.`, "term.gegenbeispiel"]])]]) }],
        `Setze in „${chosen[0][0]}“ Zahlen ein, etwa 5, 2 und 1. Ein Gegenbeispiel genügt.`,
        chosen.map(([s, ok]) => `${s} → ${ok ? "gilt immer" : "gilt nicht immer"}`).join("; ") + ". Ein einziges Gegenbeispiel reicht, um zu zeigen: gilt nicht immer.",
        [
          line("Probiere jede Aussage mit Zahlen aus. Ein einziges Gegenbeispiel reicht, um zu zeigen: **gilt nicht immer**."),
          ...chosen.map(([s, ok, , why]) => line(`„${s}“ → **${ok ? "gilt immer" : "gilt nicht immer"}**. ${why}`)),
        ],
      )],
    };
  }
  return gueltigkeitPruefen(2, rng);
}

// rechengesetz-gauss-summe ------------------------------------------------------

function gaussSumme(level: Level, rng: Rng): Draft {
  const count = level === 1 ? pick(rng, [6, 8, 10, 10, 12]) : level === 2 ? pick(rng, [14, 16, 18, 20, 20, 24, 30]) : pick(rng, [40, 50, 60, 80, 100, 120, 150, 200]);
  const start = level === 3 ? (chance(rng, 0.6) ? 1 : randInt(rng, 2, 50)) : chance(rng, 0.3) ? 1 : randInt(rng, 2, level === 1 ? 90 : 80);
  const end = start + count - 1;
  const pair = start + end;
  const pairs = count / 2;
  const total = pairs * pair;
  const listText = count <= 10
    ? Array.from({ length: count }, (_, k) => String(start + k)).join(" + ")
    : `${start} + ${start + 1} + ${start + 2} + … + ${end - 1} + ${end}`;
  const pairMistakes = [
    mistake(end - start, "Addiere die beiden Zahlen.", `Du hast ${end} − ${start} gerechnet. Für ein Paar werden die kleinste und die größte Zahl addiert.`, "gauss.paarwert"),
    ...stepMistakes(E(start, "+", end) as Exclude<Expr, number>),
  ];
  const fence = `Von ${start} bis ${end} sind es nicht ${end} − ${start} = ${end - start} Zahlen – die ${start} zählt mit.`;
  const pairsMistakes = [
    mistake(count, `Es sind ${count} Zahlen – aber immer zwei bilden ein Paar.`, `${count} ist die Anzahl der Zahlen. Jedes Paar besteht aus zwei Zahlen – es gibt also halb so viele Paare.`, "gauss.paare-anzahl"),
    mistake(pairs - 1, "Zähle die Zahlen genau – die erste zählt mit.", `${fence} Halbiere dann die Anzahl der Zahlen.`, "gauss.zaehlen"),
    mistake(end - start, "Die erste Zahl zählt mit.", `${fence} Und immer zwei Zahlen bilden ein Paar.`, "gauss.zaehlen"),
    mistake(count * 2, "Immer zwei Zahlen bilden ein Paar.", `Aus je zwei Zahlen wird ein Paar. Dann gibt es weniger Paare als Zahlen, nicht mehr.`, "gauss.paare-anzahl"),
  ];
  const totalMistakes = [
    mistake(count * pair, "Du hast doppelt so viele Paare gezählt.", `Du hast mit der Anzahl der Zahlen malgenommen. Es sind aber nur halb so viele Paare – jedes Paar enthält zwei Zahlen.`, "gauss.paare-doppelt"),
    mistake(pairs * (pair - 1), "Prüfe den Wert eines Paares: kleinste + größte Zahl.", `Prüfe den Wert eines Paares noch einmal: kleinste plus größte Zahl.`, "gauss.paarwert"),
    mistake(pairs + pair, "Hier wird multipliziert.", `Es sind ${pairs} Paare mit je demselben Wert – das rechnest du mit mal, nicht mit plus.`, "op.mal-plus"),
    mistake(total - pair, "Ein Paar fehlt.", `Du hast ein Paar zu wenig gerechnet. ${fence} Die Anzahl der Paare ist die Anzahl der Zahlen geteilt durch 2.`, "gauss.paar-fehlt"),
    mistake(total + pair, "Ein Paar zu viel.", `Du hast ein Paar zu viel gerechnet. Zähle die Paare noch einmal: Anzahl der Zahlen geteilt durch 2.`, "gauss.paar-fehlt"),
  ];
  const countLine = line(`Wie viele Zahlen sind es? Von ${start} bis ${end}: ${end} − ${start} + 1 = ${count} Zahlen. Immer zwei bilden ein Paar: ${count} : 2 = ${pairs} Paare.`);
  if (level === 1) {
    return {
      intro: [text("Berechne geschickt: ", { bold: listText })],
      steps: [
        step(
          "Bilde Paare: die kleinste mit der größten Zahl, die zweitkleinste mit der zweitgrößten …",
          [text(`${start} + ${end} = `, num(pair, pairMistakes)), text(`${start + 1} + ${end - 1} = `, num(pair, [mistake(pair + 1, "Prüfe noch einmal.", `Die erste Zahl ist um 1 größer als eben, die zweite um 1 kleiner. Was bedeutet das für die Summe?`, "gauss.paar-gleich"), mistake(pair - 1, "Prüfe noch einmal.", `Die erste Zahl ist um 1 größer als eben, die zweite um 1 kleiner. Was bedeutet das für die Summe?`, "gauss.paar-gleich")])), text(`${start + 2} + ${end - 2} = `, num(pair, [mistake(pair + 2, "Prüfe noch einmal.", "Eine Zahl wird größer, die andere genauso viel kleiner – das gleicht sich aus.", "gauss.paar-gleich"), mistake(pair - 2, "Prüfe noch einmal.", "Eine Zahl wird größer, die andere genauso viel kleiner – das gleicht sich aus.", "gauss.paar-gleich")]))],
          `Vergleiche ${start} + ${end} und ${start + 1} + ${end - 1}. Was fällt dir auf?`,
          `Jedes Paar ergibt ${pair}.`,
          [
            line(`Bilde Paare von außen nach innen: ${start} + ${end} = ${pair}.`),
            line(`Das nächste Paar: ${start + 1} ist um 1 größer, ${end - 1} um 1 kleiner – die Summe bleibt gleich: ${start + 1} + ${end - 1} = ${pair}.`),
            line(`Genauso ${start + 2} + ${end - 2} = ${pair}. **Jedes Paar ergibt ${pair}.**`),
          ],
        ),
        step(
          "Wie viele solche Paare gibt es? Berechne dann die Summe.",
          [text("Anzahl der Paare: ", num(pairs, pairsMistakes)), text(`Summe: ${pairs} · ${pair} = `, numMin(total, totalMistakes))],
          `${count} Zahlen ergeben wie viele Paare aus je zwei Zahlen?`,
          `${pairs} Paare mit je ${pair}: ${pairs} · ${pair} = ${total}`,
          [
            line(`Es sind ${count} Zahlen. Immer zwei bilden ein Paar: ${count} : 2 = ${pairs} Paare.`),
            line(`Jedes Paar ergibt ${pair}. Also: ${pairs} · ${pair} = **${total}**.`),
          ],
        ),
      ],
    };
  }
  if (level === 2) {
    return {
      intro: [text("Berechne geschickt die Summe aller Zahlen von ", { bold: String(start) }, " bis ", { bold: String(end) }, ": ", listText)],
      steps: [step(
        "Bilde Paare aus kleinster und größter Zahl und rechne.",
        [text("Wert eines Paares: ", num(pair, pairMistakes)), text("Anzahl der Paare: ", num(pairs, pairsMistakes)), text("Summe: ", numMin(total, totalMistakes))],
        `Wie viele Zahlen sind es von ${start} bis ${end}? Und wie viele Paare?`,
        `${start} + ${end} = ${pair}; ${count} Zahlen = ${pairs} Paare; ${pairs} · ${pair} = ${fmt(total)}`,
        [
          line(`Bilde Paare aus kleinster und größter Zahl: ${start} + ${end} = ${pair}, ${start + 1} + ${end - 1} = ${pair} … Jedes Paar ergibt ${pair}.`),
          countLine,
          line(`Summe: ${pairs} · ${pair} = **${fmt(total)}**.`),
        ],
      )],
    };
  }
  return {
    steps: [{ ...step(
      `Berechne geschickt die Summe aller Zahlen von ${start} bis ${end}.`,
      [text(`${listText} = `, numMin(total, totalMistakes))],
      `Wie viele Zahlen sind es von ${start} bis ${end}? Wie viele Paare ergeben sich daraus?`,
      `${start} + ${end} = ${pair}; ${count} Zahlen = ${pairs} Paare; ${pairs} · ${pair} = ${fmt(total)}`,
      [
        line(`Bilde Paare aus kleinster und größter Zahl: ${start} + ${end} = ${pair}. Auch ${start + 1} + ${end - 1} = ${pair} – jedes Paar ergibt ${pair}.`),
        countLine,
        line(`Summe: ${pairs} · ${pair} = **${fmt(total)}**.`),
      ],
    ), hintRetry: `Bilde zuerst ein Paar: ${start} + ${end} = ${pair}. Überlege dann, wie viele solche Paare es gibt.` }],
  };
}

// ===========================================================================
// 2.5 Distributivgesetz

// distributiv-ausmultiplizieren ------------------------------------------------------

function ausmultiplizieren(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 2, 9), b = pick(rng, [randInt(rng, 2, 9) * 10, randInt(rng, 1, 9) * 100]), c = randInt(rng, 1, 9);
    if (a === c) return ausmultiplizieren(1, rng);
    const task = `${a} · (${b} + ${c})`;
    const expanded = `${a} · ${b} + ${a} · ${c}`;
    const v = a * (b + c);
    return {
      steps: [freeTask(task, v, 0, lawInstruction(task, expanded), {
        lines: [expanded, `${a * b} + ${a * c}`, `${v}`],
        hint: "Schau auf die erste Zeile. Welche beiden Produkte kannst du leicht ausrechnen?",
        retry: `Rechne ${a} · ${b}. Rechne erst ohne die Nullen und hänge sie dann an.`,
        worked: [
          wl(`Der Faktor ${a} vor der Klammer gilt für **jeden** Summanden in der Klammer. Das ist das Distributivgesetz (Verteilungsgesetz).`, [`${task} = ${expanded}`]),
          wl("Rechne die beiden Produkte aus.", [...roundMult(a, b), `${a} · ${c} = ${a * c}`]),
          wl("Zähle die Teilergebnisse zusammen.", [`${a * b} + ${a * c} = ${v}`]),
        ],
      }, fmt(v))],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 2, 9), b = pick(rng, [randInt(rng, 3, 9) * 10, randInt(rng, 1, 9) * 100]), c = randInt(rng, 1, 9);
    if (a === c) return ausmultiplizieren(2, rng);
    const right = chance(rng, 0.7);
    const task = right ? `(${b} − ${c}) · ${a}` : `${a} · (${b} − ${c})`;
    const pb = right ? `${b} · ${a}` : `${a} · ${b}`;
    const pc = right ? `${c} · ${a}` : `${a} · ${c}`;
    const expanded = `${pb} − ${pc}`;
    const v = a * (b - c);
    return {
      steps: [freeTask(task, v, 0, null, {
        lines: [expanded, `${a * b} − ${a * c}`, `${v}`],
        hint: `Was fällt dir an den Zahlen in der Klammer auf? Welche davon lässt sich leicht mit ${a} malnehmen?`,
        retry: `Nach dem Distributivgesetz gilt der Faktor ${a} für beide Zahlen in der Klammer. Das Minus bleibt stehen. Rechne zuerst ${pb}.`,
        worked: [
          wl(`Der Faktor ${a} gilt für **beide** Zahlen in der Klammer. Das Minus bleibt stehen.`, [`${task} = ${expanded}`]),
          wl("Rechne die beiden Produkte aus.", [...roundMult(a, b, right), `${pc} = ${a * c}`]),
          wl("Ziehe die Teilergebnisse voneinander ab.", [`${a * b} − ${a * c} = ${v}`]),
        ],
      }, fmt(v))],
    };
  }
  const a = randInt(rng, 2, 9);
  const h = randInt(rng, 1, 9) * 100, t = randInt(rng, 1, 9) * 10, o = randInt(rng, 1, 9);
  const signs = pick(rng, [["+", "+"], ["+", "−"], ["−", "−"]]);
  const value = (x: number) => (signs[0] === "+" ? h * x + t * x : h * x - t * x) + (signs[1] === "+" ? o * x : -o * x);
  const right = chance(rng, 0.4);
  const f = right ? randInt(rng, 11, 15) : a;
  const task = right ? `(${h} ${signs[0]} ${t} ${signs[1]} ${o}) · ${f}` : `${f} · (${h} ${signs[0]} ${t} ${signs[1]} ${o})`;
  const fp = (n: number) => (right ? `${n} · ${f}` : `${f} · ${n}`);
  const expanded = `${fp(h)} ${signs[0]} ${fp(t)} ${signs[1]} ${fp(o)}`;
  const v = value(f);
  const first = signs[0] === "+" ? h * f + t * f : h * f - t * f;
  return {
    steps: [freeTask(task, v, 0, null, {
      lines: [expanded, `${h * f} ${signs[0]} ${t * f} ${signs[1]} ${o * f}`, `${first} ${signs[1]} ${o * f}`, `${v}`],
      hint: `Was fällt dir an den drei Zahlen in der Klammer auf? Welche davon lassen sich leicht mit ${f} malnehmen?`,
      retry: `Nach dem Distributivgesetz gilt der Faktor ${f} für alle drei Zahlen in der Klammer. Die Rechenzeichen bleiben stehen. Rechne zuerst ${fp(h)}.`,
      worked: [
        wl(`Der Faktor ${f} gilt für **alle drei** Zahlen in der Klammer. Die Rechenzeichen bleiben stehen.`, [`${task} = ${expanded}`]),
        wl("Rechne die drei Produkte aus.", [...roundMult(f, h, right), ...roundMult(f, t, right), `${fp(o)} = ${o * f}`]),
        wl("Rechne von links nach rechts.", [`${h * f} ${signs[0]} ${t * f} = ${first}`, `${first} ${signs[1]} ${o * f} = ${v}`]),
      ],
    }, fmt(v))],
  };
}

// distributiv-kopfrechnen ------------------------------------------------------

function distKopfrechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 3, 9), b = randNot(rng, 12, 89, 10);
    const bt = tens(b), bo = ones(b);
    const task = `${a} · ${b}`;
    const split = `${a} · (${bt} + ${bo})`;
    return {
      steps: [freeTask(task, a * b, 0, lawInstruction(task, split), {
        lines: [split, `${a} · ${bt} + ${a} · ${bo}`, `${a * bt} + ${a * bo}`, `${a * b}`],
        hint: "Schau auf die erste Zeile. Welche beiden Produkte entstehen, wenn du die Klammer auflöst?",
        retry: `Multipliziere zuerst die Zehner mit ${a}. Das ist die Rechnung ${a} · ${bt}.`,
        worked: [
          wl(`Zerlege ${b} in Zehner und Einer.`, [`${b} = ${bt} + ${bo}`]),
          wl(`Der Faktor ${a} gilt für beide Summanden in der Klammer. Das ist das Distributivgesetz.`, [`${split} = ${a} · ${bt} + ${a} · ${bo}`]),
          wl("Rechne die beiden Produkte aus.", [...roundMult(a, bt), `${a} · ${bo} = ${a * bo}`]),
          wl("Zähle die Teilergebnisse zusammen.", [`${a * bt} + ${a * bo} = ${a * b}`]),
        ],
      }, fmt(a * b))],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 3, 9), T = randInt(rng, 2, 9) * 10, d = pick(rng, [1, 1, 2]);
    const b = T - d;
    const left = chance(rng, 0.5);
    const task = left ? `${a} · ${b}` : `${b} · ${a}`;
    const split = left ? `${a} · (${T} − ${d})` : `(${T} − ${d}) · ${a}`;
    const pT = left ? `${a} · ${T}` : `${T} · ${a}`;
    const pd = left ? `${a} · ${d}` : `${d} · ${a}`;
    return {
      steps: [freeTask(task, a * b, 0, null, {
        lines: [split, `${pT} − ${pd}`, `${a * T} − ${a * d}`, `${a * b}`],
        hint: `Was fällt dir an der ${b} auf? Welche volle Zehnerzahl liegt ganz in der Nähe?`,
        retry: `Schreibe ${b} als ${T} − ${d}. Nach dem Distributivgesetz gilt der Faktor ${a} dann für beide Zahlen in der Klammer. Rechne zuerst ${pT}.`,
        worked: [
          wl(`${b} liegt knapp unter der Zehnerzahl ${T}. Schreibe sie als Differenz.`, [`${b} = ${T} − ${d}`]),
          wl("Der Faktor gilt für beide Zahlen in der Klammer. Das Minus bleibt stehen.", [`${split} = ${pT} − ${pd}`]),
          wl("Rechne die beiden Produkte aus.", [...roundMult(a, T, !left), `${pd} = ${a * d}`]),
          wl("Ziehe das Zuviel ab.", [`${a * T} − ${a * d} = ${a * b}`]),
        ],
      }, fmt(a * b))],
    };
  }
  if (chance(rng, 0.3)) {
    // Leons Trick für Zahlen zwischen 10 und 20
    const x = randInt(rng, 11, 19), y = randInt(rng, 11, 19);
    if (x === y) return distKopfrechnen(3, rng);
    const xo = x - 10, yo = y - 10;
    return {
      intro: [text(`Leon rechnet `, { bold: "12 · 17" }, ` so: 12 + 7 = 19, also 190, dazu 2 · 7 = 14. Ergebnis: 204.`)],
      steps: [
        step(
          `Rechne ${x} · ${y} auf Leons Weise.`,
          [text(`(${x} + `, num(yo, [
            mistake(y, `Nur die Einer von ${y}.`, `Leon addiert zur ersten Zahl nur die Einer der zweiten Zahl, nicht die ganze Zahl.`, "mul.teil-fehlt"),
            mistake(xo, "Die Einer der zweiten Zahl.", `Hier kommen die Einer der zweiten Zahl ${y} hin, nicht die der ersten.`, "mul.teil-fehlt"),
          ]), ") · 10 + ", num(xo, [
            mistake(x, `Nur die Einer von ${x}.`, `Am Ende multipliziert Leon nur die beiden Einer miteinander.`, "mul.teil-fehlt"),
          ]), " · ", num(yo, [
            mistake(y, `Nur die Einer von ${y}.`, `Am Ende multipliziert Leon nur die beiden Einer miteinander.`, "mul.teil-fehlt"),
          ]), " = ", numMin(x * y, [
            mistake((x + yo) * 10, "Das Produkt der Einer fehlt noch.", `${(x + yo) * 10} ist erst der erste Teil. Dazu kommt noch das Produkt der beiden Einer.`, "mul.teil-fehlt"),
            mistake((x + yo) * 10 + xo + yo, "Die Einer werden multipliziert.", `Am Ende werden die beiden Einer malgenommen, nicht addiert.`, "mul.teil-fehlt"),
            ...exprMistakes(E((x + yo) * 10, "+", xo * yo)).filter((m) => m.message !== "Schau genau auf das Rechenzeichen."),
          ]))],
          `Addiere zu ${x} die Einer von ${y}. Nimm das Ergebnis mal 10.`,
          `(${x} + ${yo}) · 10 + ${xo} · ${yo} = ${(x + yo) * 10} + ${xo * yo} = ${x * y}`,
          [
            line(`Leons Weg, Teil 1: erste Zahl plus die Einer der zweiten Zahl: ${x} + ${yo} = ${x + yo}, mal 10 = ${(x + yo) * 10}.`),
            line(`Teil 2: die beiden Einer multiplizieren: ${xo} · ${yo} = ${xo * yo}.`),
            line(`Zusammen: ${(x + yo) * 10} + ${xo * yo} = **${x * y}**.`),
          ],
        ),
        step(
          "Warum funktioniert Leons Trick? Welche Rechnung zeigt es?",
          [withChoiceMistakes(choice(rng, `${x} · ${y} = ${x} · (10 + ${yo}) = ${x} · 10 + 10 · ${yo} + ${xo} · ${yo}`, [
            `${x} · ${y} = ${x} · (10 + ${yo}) = ${x} · 10 + ${xo} · ${yo}`,
            `${x} · ${y} = ${x} · (10 + ${yo}) = ${x} · 10 + 10 · ${yo} − ${xo} · ${yo}`,
            `${x} · ${y} = ${x} · (10 + ${yo}) = ${x} · 10 + 10 · ${yo} + ${xo} + ${yo}`,
          ]), [
            [`${x} · ${y} = ${x} · (10 + ${yo}) = ${x} · 10 + ${xo} · ${yo}`, "Diese Rechnung stimmt nicht.", `Hier fehlt ein Teil: ${x} · ${yo} besteht aus zwei Produkten, weil auch ${x} zerlegt wird. Rechne beide Seiten mit den Zahlen aus und vergleiche.`, "dist.gleichwertig"],
            [`${x} · ${y} = ${x} · (10 + ${yo}) = ${x} · 10 + 10 · ${yo} − ${xo} · ${yo}`, "Diese Rechnung stimmt nicht.", `Beim Ausmultiplizieren mit einer Klammer voller Plus bleiben alle Rechenzeichen Plus. Schau auf das Zeichen vor dem letzten Produkt.`, "dist.zeichen"],
            [`${x} · ${y} = ${x} · (10 + ${yo}) = ${x} · 10 + 10 · ${yo} + ${xo} + ${yo}`, "Diese Rechnung stimmt nicht.", `Der letzte Teil ist ein Produkt aus den beiden Einern, keine Summe. Beim Ausmultiplizieren wird jeder Teil mit dem anderen Faktor malgenommen.`, "dist.gleichwertig"],
          ])],
          `Zerlege ${y} in 10 + ${yo} und ${x} in 10 + ${xo}. Multipliziere dann aus.`,
          `${x} · ${y} = ${x} · 10 + ${x} · ${yo} = ${x} · 10 + 10 · ${yo} + ${xo} · ${yo} = (${x} + ${yo}) · 10 + ${xo} · ${yo}`,
          [
            line(`Zerlege ${y} = 10 + ${yo} und multipliziere aus: ${x} · ${y} = ${x} · 10 + ${x} · ${yo}.`),
            line(`Zerlege auch ${x} = 10 + ${xo}: ${x} · ${yo} = 10 · ${yo} + ${xo} · ${yo}.`),
            line(`Zusammen: ${x} · 10 + 10 · ${yo} + ${xo} · ${yo}. Die ersten beiden Teile sind (${x} + ${yo}) · 10 – genau Leons Rechnung.`),
            line(`Die passende Rechnung ist also **${x} · ${y} = ${x} · (10 + ${yo}) = ${x} · 10 + 10 · ${yo} + ${xo} · ${yo}**.`),
          ],
        ),
      ],
    };
  }
  const H = randInt(rng, 1, 6) * 100, d = pick(rng, [1, 1, 2, 3]);
  const minus = chance(rng, 0.7);
  const b = minus ? H - d : H + d;
  const a = pick(rng, [randInt(rng, 3, 9), pick(rng, [11, 12, 15, 25])]);
  const task = chance(rng, 0.5) ? `${a} · ${b}` : `${b} · ${a}`;
  const v = a * b;
  return {
    steps: [{ ...step(
      "Rechne geschickt mit dem Distributivgesetz.",
      [text(`${task} = `, numMin(v, [
        mistake(minus ? a * H - d : a * H + d, `Nicht nur ${d}: Es ist ${a}-mal die ${d}.`, `Beim Ausmultiplizieren wird auch ${d} mit ${a} multipliziert. Du hast nur ${d} ${minus ? "abgezogen" : "addiert"}.`, "hilf.zuviel-menge"),
        mistake(minus ? a * H + a * d : a * H - a * d, minus ? "Du hast zu viel gerechnet – ziehe ab." : "Du hast zu wenig gerechnet – addiere.", minus ? `${b} ist kleiner als ${H}. Mit ${a} · ${H} hast du schon zu viel – das Zuviel musst du abziehen.` : `${b} ist größer als ${H}. Mit ${a} · ${H} hast du zu wenig – der Rest muss dazu.`, "hilf.ausgleich-richtung"),
        mistake(a * H, "Du musst noch ausgleichen.", `${fmt(a * H)} ist ${a} · ${H}. Aber ${b} ist nicht genau ${H} – gleiche noch aus.`, "hilf.ausgleich-fehlt"),
        mistake(a * H / 10, "Achte auf die Nullen.", zeroWhy(a, H), "mul.nullen"),
        ...slips(a, "·", b).filter((m) => m.message !== "Hier wird malgenommen."),
        ...exprMistakes(E(a * H, minus ? "−" : "+", a * d)).filter((m) => m.message !== "Schau genau auf das Rechenzeichen."),
      ]))],
      `Welche Hunderterzahl liegt nah bei ${b}? Zerlege ${b} mit ihr in ${minus ? "eine Differenz" : "eine Summe"}.`,
      `${task} = (${H} ${minus ? "−" : "+"} ${d}) · ${a} = ${fmt(a * H)} ${minus ? "−" : "+"} ${a * d} = ${fmt(v)}`,
      [
        line(`${b} liegt nah an der Hunderterzahl ${H}: ${b} = ${H} ${minus ? "−" : "+"} ${d}.`),
        line(`Distributivgesetz: (${H} ${minus ? "−" : "+"} ${d}) · ${a} = ${H} · ${a} ${minus ? "−" : "+"} ${d} · ${a}.`),
        line(`${roundMultWay(a, H)}; ${d} · ${a} = ${a * d}.`),
        line(`${fmt(a * H)} ${minus ? "−" : "+"} ${a * d} = **${fmt(v)}**.`),
      ],
    ), hintRetry: `Schreibe ${b} als ${H} ${minus ? "−" : "+"} ${d}. Rechne zuerst ${a} · ${H}.` }],
  };
}

// distributiv-ausklammern ------------------------------------------------------

function ausklammern(level: Level, rng: Rng): Draft {
  const pair = (unit: number): [number, number] => {
    for (let i = 0; i < 100; i++) {
      const s = unit * randInt(rng, 1, unit === 10 ? 9 : 3);
      const x = randNot(rng, 3, s - 3, 10);
      if (s - x > 2) return [x, s - x];
    }
    return [13, 7];
  };
  if (level === 1) {
    const f = randInt(rng, 2, 12);
    const minus = chance(rng, 0.3);
    let [x, y] = pair(10);
    if (minus) { const d = 10 * randInt(rng, 1, 5); y = randNot(rng, 3, 40, 10); x = y + d; }
    const op = minus ? "−" : "+";
    const inner = minus ? x - y : x + y;
    const task = `${f} · ${x} ${op} ${f} · ${y}`;
    const pat = `${f} · (${x} ${op} ${y})`;
    return {
      steps: [freeTask(task, f * inner, 0, lawInstruction(task, pat), {
        lines: [pat, `${f} · ${inner}`, `${f * inner}`],
        hint: `Schau auf die erste Zeile. Was kannst du in der Klammer zuerst ausrechnen?`,
        retry: `Rechne ${x} ${op} ${y}. Danach bleibt nur noch ein Produkt übrig.`,
        worked: [
          wl(`In beiden Produkten steckt der Faktor ${f}. Du darfst ihn ausklammern, also nur einmal vor die Klammer schreiben.`, [`${task} = ${pat}`]),
          wl("Rechne die Klammer aus.", [`${x} ${op} ${y} = ${inner}`]),
          wl("Multipliziere. Rechne ohne die Nullen und hänge sie danach an.", roundMult(f, inner)),
        ],
      }, fmt(f * inner))],
    };
  }
  if (level === 2) {
    const f = randInt(rng, 3, 25);
    const minus = chance(rng, 0.4);
    let [x, y] = pair(chance(rng, 0.7) ? 10 : 100);
    if (minus) { const d = 10 * randInt(rng, 1, 5); y = randNot(rng, 11, 60, 10); x = y + d; }
    const op = minus ? "−" : "+";
    const inner = minus ? x - y : x + y;
    const pattern = randInt(rng, 0, 3);
    const t1 = pattern === 0 || pattern === 2 ? `${x} · ${f}` : `${f} · ${x}`;
    const t2 = pattern === 0 || pattern === 3 ? `${y} · ${f}` : `${f} · ${y}`;
    const factorRight = pattern === 0;
    const task = `${t1} ${op} ${t2}`;
    const pat = factorRight ? `(${x} ${op} ${y}) · ${f}` : `${f} · (${x} ${op} ${y})`;
    const prod = factorRight ? `${inner} · ${f}` : `${f} · ${inner}`;
    return {
      steps: [freeTask(task, f * inner, 0, null, {
        lines: [pat, prod, `${f * inner}`],
        hint: "Was haben die beiden Produkte gemeinsam? Welche Zahl kommt in beiden vor?",
        retry: `Die Zahl ${f} steht in beiden Produkten. Nach dem Distributivgesetz darfst du sie ausklammern, also nur einmal schreiben. Rechne dann zuerst ${x} ${op} ${y}.`,
        worked: [
          wl(`In beiden Produkten steckt der Faktor ${f}. Ob er vorne oder hinten steht, ist egal, denn beim Multiplizieren darf man vertauschen.`, [`${task} = ${pat}`]),
          wl("Rechne die Klammer aus.", [`${x} ${op} ${y} = ${inner}`]),
          wl("Multipliziere. Rechne ohne die Nullen und hänge sie danach an.", roundMult(f, inner, factorRight)),
        ],
      }, fmt(f * inner))],
    };
  }
  if (chance(rng, 0.5)) {
    // Sachaufgabe: Stundenlohn und Ähnliches
    const name = pick(rng, NAMES);
    const jobs: [string, (a: number, b: number, f: number) => string, string][] = [
      ["babysitten", (a, b, f) => `${gen(name)} große Schwester hat im April ${a} Stunden und im Mai ${b} Stunden als Babysitterin gearbeitet. Sie bekommt ${f} € pro Stunde.`, "€"],
      ["nachhilfe", (a, b, f) => `${gen(name)} Bruder gibt Nachhilfe: im Herbst ${a} Stunden, im Winter ${b} Stunden, je Stunde ${f} €.`, "€"],
      ["zeitung", (a, b, f) => `${name} trägt Prospekte aus: am Montag ${a} Straßen, am Donnerstag ${b} Straßen. Für jede Straße gibt es ${f} €.`, "€"],
      ["rasenmaehen", (a, b, f) => `${name} mäht Rasen in der Nachbarschaft: im Juni ${a}-mal, im Juli ${b}-mal. Jedes Mal bekommt ${name} ${f} €.`, "€"],
      ["kino", (a, b, f) => `Das Kino verkauft am Samstag ${a} Karten und am Sonntag ${b} Karten, jede für ${f} €.`, "€"],
      ["bus", (a, b, f) => `Ein Bus fährt am Vormittag ${a}-mal und am Nachmittag ${b}-mal zum Steinhuder Meer. Jede Fahrt ist ${f} km lang.`, "km"],
      ["eier", (a, b, f) => `Ein Hofladen in der Heide verkauft am Freitag ${a} Kartons Eier und am Samstag ${b} Kartons. In jedem Karton sind ${f} Eier.`, "Eier"],
      ["schwimmen", (a, b, f) => `${name} schwimmt am Dienstag ${a} Bahnen und am Donnerstag ${b} Bahnen. Eine Bahn ist ${f} m lang.`, "m"],
    ];
    const [ctx, say, unit] = pick(rng, jobs);
    const range: Record<string, [number, number]> = { babysitten: [9, 13], nachhilfe: [11, 16], zeitung: [3, 6], rasenmaehen: [8, 12], kino: [7, 9], bus: [12, 19] };
    const f = ctx === "schwimmen" ? 25 : ctx === "eier" ? pick(rng, [6, 10, 12]) : randInt(rng, ...(range[ctx] ?? [6, 12]));
    const [a, b] = pair(10).map((n) => n + (n < 10 ? 10 : 0)) as [number, number];
    if ((a + b) % 10 !== 0) return ausklammern(3, rng);
    const task = `${a} · ${f} + ${b} · ${f}`;
    const pat = `(${a} + ${b}) · ${f}`;
    const v = (a + b) * f;
    return {
      context: "lohn: " + ctx,
      intro: [text(say(a, b, f))],
      steps: [freeTask(task, v, 0, `Wie viel ist das zusammen? Rechne $${plainToTex(task)}$ im Kopf in kleinen Schritten. Zwischenschritte schreibst du jeweils in eine neue Zeile.`, {
        lines: [pat, `${a + b} · ${f}`, `${v}`],
        hint: "Was haben die beiden Produkte gemeinsam? Welche Zahl kommt in beiden vor?",
        retry: `Die Zahl ${f} steht in beiden Produkten. Nach dem Distributivgesetz darfst du sie ausklammern. Rechne dann zuerst ${a} + ${b}.`,
        worked: [
          wl(`Beide Produkte haben den Faktor ${f}. Du darfst ihn ausklammern.`, [`${task} = ${pat}`]),
          wl("Rechne die Klammer aus.", [`${a} + ${b} = ${a + b}`]),
          wl("Multipliziere. Rechne ohne die Nullen und hänge sie danach an.", roundMult(f, a + b, true)),
        ],
      }, `${fmt(v)} ${unit}`)],
    };
  }
  const f = randNot(rng, 3, 19, 10);
  const s = 10 * randInt(rng, 3, 10);
  const x = randNot(rng, 5, s - 15, 10);
  const y = randNot(rng, 3, s - x - 3, 10);
  const z = s - x - y;
  if (z <= 0 || z % 10 === 0) return ausklammern(3, rng);
  const minus = chance(rng, 0.3);
  const big = minus ? s + y + z : 0;
  const terms = minus ? [big, y, z] : [x, y, z];
  const ops = minus ? ["−", "−"] : ["+", "+"];
  const inner = minus ? big - y - z : x + y + z;
  const first = shuffle(rng, [0, 1, 2]);
  const prods = terms.map((t, k) => (first[k] === 0 ? `${t} · ${f}` : `${f} · ${t}`));
  const task = `${prods[0]} ${ops[0]} ${prods[1]} ${ops[1]} ${prods[2]}`;
  const bracket = `${terms[0]} ${ops[0]} ${terms[1]} ${ops[1]} ${terms[2]}`;
  return {
    steps: [freeTask(task, f * inner, 0, null, {
      lines: [`${f} · (${bracket})`, `${f} · ${inner}`, `${f * inner}`],
      hint: "Was haben die drei Produkte gemeinsam? Welche Zahl kommt überall vor?",
      retry: `Die Zahl ${f} steht in allen drei Produkten. Nach dem Distributivgesetz darfst du sie ausklammern. Rechne dann zuerst die Klammer.`,
      worked: [
        wl(`Der Faktor ${f} steckt in **allen drei** Produkten, egal ob vorne oder hinten. Klammere ihn aus.`, [`${task} = ${f} · (${bracket})`]),
        wl("Rechne die Klammer aus.", [`${bracket} = ${inner}`]),
        wl("Multipliziere. Rechne ohne die Nullen und hänge sie danach an.", roundMult(f, inner)),
      ],
    }, fmt(f * inner))],
  };
}

// distributiv-stufenzahl-ausklammern ------------------------------------------------------

/** Fehler in der Klammerrechnung gehören zur Zeile „Klammer zuerst“ (Zeile 3), Nullenfehler zur Zeile „Mal …“ */
const ENDROW = { "add.uebertrag": 2, "sub.uebergang": 2, "sub.kleinere-groessere": 2, "sub.null-minus": 2, "dist.zeichen": 2 };

function stufenzahlAusklammern(level: Level, rng: Rng): Draft {
  const zeroWord = (z: number) => (z === 10 ? "eine Null" : z === 100 ? "zwei Nullen" : "drei Nullen");
  /** Fehler für eine Zahl in der Klammer (n · z steht in der Aufgabe) */
  const inBracket = (n: number, z: number) => [
    mistake(n * z, "Klammere die Stufenzahl aus.", `${fmt(n * z)} steht schon in der Aufgabe. In die Klammer gehört die Zahl, die übrig bleibt, wenn du ${fmt(z)} herausziehst – also ohne ${zeroWord(z)}.`, "dist.stufenzahl"),
    ...(z >= 100 ? [mistake(n * 10, "Streiche alle gemeinsamen Nullen.", `Wenn du ${fmt(z)} ausklammerst, fallen in der Klammer ${zeroWord(z)} weg. Du hast zu wenige gestrichen.`, "dist.stufenzahl")] : []),
    ...(n % 10 === 0 ? [mistake(n / 10, "Streiche nur die Nullen der Stufenzahl.", `Du hast eine Null zu viel gestrichen. Es fallen nur ${zeroWord(z)} weg – genau so viele, wie die Stufenzahl hat.`, "dist.stufenzahl")] : []),
  ];
  /** Fehler beim Ergebnis (s · z) */
  const endM = (s0: number, z: number, other: number) => [
    mistake(s0, `Multipliziere noch mit ${fmt(z)}.`, `Das ist erst der Wert der Klammer. Mal ${fmt(z)} heißt: ${zeroWord(z)} anhängen.`, "dist.faktor-nicht-verteilt"),
    mistake(s0 * z / 10, "Zähle die Nullen genau.", `Mal ${fmt(z)} heißt: an den Wert der Klammer ${zeroWord(z)} anhängen${s0 % 10 === 0 ? " – auch wenn er selbst schon auf 0 endet" : ""}. Zähle sie genau.`, "ges.nullen-anhaengen"),
    mistake(s0 * z * 10, "Zähle die Nullen genau.", `Mal ${fmt(z)} heißt: an den Wert der Klammer genau ${zeroWord(z)} anhängen. Zähle sie genau.`, "ges.nullen-anhaengen"),
    mistake(other * z, "Prüfe das Rechenzeichen in der Klammer.", "In der Klammer steht dasselbe Rechenzeichen wie zwischen den beiden Zahlen. Rechne die Klammer damit aus.", "dist.zeichen"),
  ];
  if (level === 1) {
    const a = randInt(rng, 11, 89), b = randInt(rng, 11, 89);
    const ga = rowsIn(num(a, inBracket(a, 1000)), 1), gb = rowsIn(num(b, inBracket(b, 1000)), 1);
    return {
      steps: [step(
        "Klammere 1000 aus und rechne.",
        [text(`${fmt(a * 1000)} + ${fmt(b * 1000)} = (`, ga, " + ", gb, ") · 1000 = ", rowsIn(followOn(followOn(numMin((a + b) * 1000, [
          ...endM(a + b, 1000, Math.abs(a - b)),
          ...slips(a, "+", b, "In der Klammer", false).filter((m) => m.message === "Achte auf den Zehnerübergang.").map((m) => ({ ...m, value: m.value * 1000 })),
        ]), ga, (w) => (w + b) * 1000, "vorne in der Klammer"), gb, (w) => (a + w) * 1000, "hinten in der Klammer"), 3, ENDROW))],
        `Ziehe aus ${fmt(a * 1000)} und ${fmt(b * 1000)} die Stufenzahl 1000 heraus. Rechne dann mit den Zahlen in der Klammer.`,
        `(${a} + ${b}) · 1000 = ${a + b} · 1000 = ${fmt((a + b) * 1000)}`,
        [
          line(`Beide Zahlen enden auf 000: ${fmt(a * 1000)} = ${a} · 1000 und ${fmt(b * 1000)} = ${b} · 1000.`),
          line(`Klammere 1000 aus: (${a} + ${b}) · 1000.`),
          line(`Rechne mit den kleinen Zahlen: ${addWay(a, b)}.`),
          line(`Mal 1000 heißt: drei Nullen anhängen. ${a + b} · 1000 = **${fmt((a + b) * 1000)}**.`),
        ],
      )],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 25, 99), b = randInt(rng, 11, a - 5);
    const ga = rowsIn(num(a, inBracket(a, 100)), 1), gb = rowsIn(num(b, inBracket(b, 100)), 1);
    return {
      steps: [step(
        "Klammere 100 aus und rechne.",
        [text(`${fmt(a * 100)} − ${fmt(b * 100)} = (`, ga, " − ", gb, ") · 100 = ", rowsIn(followOn(followOn(numMin((a - b) * 100, [
          ...endM(a - b, 100, a + b),
          ...slips(a, "−", b, "In der Klammer", false).filter((m) => m.message === "Achte auf den Übergang." || m.message.startsWith("Nicht die kleinere")).map((m) => ({ ...m, value: m.value * 100 })),
        ]), ga, (w) => (w - b) * 100, "vorne in der Klammer"), gb, (w) => (a - w) * 100, "hinten in der Klammer"), 3, ENDROW))],
        `Ziehe aus ${fmt(a * 100)} und ${fmt(b * 100)} die Stufenzahl 100 heraus. Rechne dann mit den Zahlen in der Klammer.`,
        `(${a} − ${b}) · 100 = ${a - b} · 100 = ${fmt((a - b) * 100)}`,
        [
          line(`Beide Zahlen enden auf 00: ${fmt(a * 100)} = ${a} · 100 und ${fmt(b * 100)} = ${b} · 100.`),
          line(`Klammere 100 aus: (${a} − ${b}) · 100.`),
          line(`Rechne mit den kleinen Zahlen: ${subWay(a, b)}.`),
          line(`Mal 100 heißt: zwei Nullen anhängen. ${a - b} · 100 = **${fmt((a - b) * 100)}**.`),
        ],
      )],
    };
  }
  for (let i = 0; i < 100; i++) {
    const z = pick(rng, [10, 100, 100, 1000]);
    // eine Zahl hat mehr Endnullen als die andere
    const small = randNot(rng, 11, 99, 10);
    const bigZeros = pick(rng, [10, 100]);
    const big = randNot(rng, 2, 99, 10) * bigZeros;
    const minus = chance(rng, 0.5);
    const [p, q] = minus ? [Math.max(big, small), Math.min(big, small)] : shuffle(rng, [big, small]);
    if (p === q) continue;
    const res = minus ? (p - q) * z : (p + q) * z;
    if (res >= 1_000_000 || (minus && p - q < 5)) continue;
    const op = minus ? "−" : "+";
    return {
      steps: [step(
        "Klammere die größtmögliche Stufenzahl aus und rechne.",
        [text(`${fmt(p * z)} ${op} ${fmt(q * z)} = (`, rowsIn(num(p, inBracket(p, z)), 1), ` ${op} `, rowsIn(num(q, inBracket(q, z)), 1), ") · ", rowsIn(selText(["10", "100", "1000"], String(z), ["10", "100", "1000"].map((o): OptionMistake => [o, Number(o) < z ? "Es geht eine größere Stufenzahl." : "So viele Nullen haben nicht beide Zahlen.", Number(o) < z ? `Zähle die Nullen am Ende beider Zahlen. Beide haben mehr gemeinsame Nullen – klammere die größtmögliche Stufenzahl aus.` : `Eine Stufenzahl kannst du nur ausklammern, wenn beide Zahlen mindestens so viele Nullen am Ende haben. Zähle bei beiden nach.`, "dist.stufenzahl"])), 0), " = ", rowsIn(numMin(res, endM(minus ? p - q : p + q, z, minus ? p + q : Math.abs(p - q))), 3, ENDROW))],
        `Wie viele Nullen am Ende haben ${fmt(p * z)} und ${fmt(q * z)} gemeinsam?`,
        `${fmt(p * z)} ${op} ${fmt(q * z)} = (${p} ${op} ${q}) · ${fmt(z)} = ${fmt(minus ? p - q : p + q)} · ${fmt(z)} = ${fmt(res)}`,
        [
          line(`Zähle die Nullen am Ende: ${fmt(p * z)} und ${fmt(q * z)} haben beide mindestens ${zeroWord(z)} am Ende – mehr haben sie nicht gemeinsam.`),
          line(`Klammere ${fmt(z)} aus: ${fmt(p * z)} ${op} ${fmt(q * z)} = (${p} ${op} ${q}) · ${fmt(z)}.`),
          line(`Klammer zuerst: ${p} ${op} ${q} = ${fmt(minus ? p - q : p + q)}.`),
          line(`Mal ${fmt(z)} heißt: ${zeroWord(z)} anhängen. Ergebnis: **${fmt(res)}**.`),
        ],
      )],
    };
  }
  return stufenzahlAusklammern(2, rng);
}

// distributiv-vorteilhaft-entscheiden ------------------------------------------------------

interface Way {
  task: string; good: string; bad: string; value: number; kind: "ausmultiplizieren" | "ausklammern" | "direkt"; hint: string;
  /** typische falsche Ergebnisse und Lösungsweg (für Rückmeldungen) */
  mistakes: Mistake[]; way: string[];
}

function wayCase(rng: Rng, kind?: Way["kind"]): Way {
  const k = kind ?? pick(rng, ["ausmultiplizieren", "ausklammern", "direkt", "direkt"] as const);
  const a = randInt(rng, 3, 9);
  if (k === "ausmultiplizieren") {
    const H = randInt(rng, 1, 5) * 100, d = randInt(rng, 1, 8);
    const minus = chance(rng, 0.6);
    const inner = minus ? H - d : H + d;
    const sign = minus ? "−" : "+";
    return {
      task: `${a} · (${H} ${sign} ${d})`, good: `${a} · ${H} ${sign} ${a} · ${d}`, bad: `${a} · ${inner}`, value: a * inner, kind: k, hint: `${a} · ${H} kannst du sofort rechnen.`,
      mistakes: [
        mistake(minus ? a * H - d : a * H + d, `Auch ${d} wird mit ${a} multipliziert.`, `Beim Ausmultiplizieren gilt der Faktor ${a} für beide Zahlen in der Klammer. Du hast nur ${d} ${minus ? "abgezogen" : "addiert"}.`, "dist.faktor-nicht-verteilt"),
        mistake(minus ? a * H + a * d : a * H - a * d, `In der Klammer steht ${minus ? "minus" : "plus"}.`, `Das Rechenzeichen aus der Klammer bleibt beim Ausmultiplizieren stehen.`, "dist.zeichen"),
        mistake(a * H, "Der zweite Teil fehlt noch.", `${fmt(a * H)} ist erst ${a} · ${H}. Das Produkt ${a} · ${d} muss noch ${minus ? "abgezogen" : "addiert"} werden.`, "div.teil-fehlt"),
        mistake(a + inner, "Hier wird multipliziert.", `Vor der Klammer steht ein Malpunkt. Du hast addiert.`, "op.mal-plus"),
      ],
      way: [`Ausmultiplizieren: ${a} · (${H} ${sign} ${d}) = ${a} · ${H} ${sign} ${a} · ${d}.`, `${a} · ${H} = ${fmt(a * H)} und ${a} · ${d} = ${a * d}.`, `${fmt(a * H)} ${sign} ${a * d} = **${fmt(a * inner)}**.`],
    };
  }
  if (k === "ausklammern") {
    const s = 10 * randInt(rng, 2, 10);
    const x = randNot(rng, 11, s - 11, 10), y = s - x;
    const f = randInt(rng, 6, 19);
    if (x === y) return wayCase(rng, "ausklammern");
    return {
      task: `${f} · ${x} + ${f} · ${y}`, good: `${f} · (${x} + ${y})`, bad: `${f * x} + ${f * y}`, value: f * s, kind: k, hint: `${x} + ${y} ergibt eine runde Zahl.`,
      mistakes: [
        mistake(s, `Multipliziere noch mit ${f}.`, `${s} ist erst der Wert der Klammer. Der ausgeklammerte Faktor ${f} muss noch mit der Klammer multipliziert werden.`, "dist.faktor-nicht-verteilt"),
        mistake(f + s, "Hier wird multipliziert.", `Zwischen ${f} und der Klammer steht ein Malpunkt. Du hast addiert.`, "op.mal-plus"),
        mistake(f * x + y, `Auch ${y} wird mit ${f} multipliziert.`, `Du hast nur ${x} mit ${f} multipliziert und ${y} addiert. Beide Produkte enthalten den Faktor ${f}.`, "dist.faktor-nicht-verteilt"),
        mistake(f * s / 10, "Achte auf die Null.", zeroWhy(f, s), "mul.nullen"),
        ...calcSlips(f, "·", s / 10).filter((m) => m.message !== "Hier wird malgenommen.").map((m) => mistake(m.value * 10, m.message, `${m.why} Danach hängst du die Null an.`, m.kind)),
      ],
      way: [`Beide Produkte haben den Faktor ${f}. Klammere ihn aus: ${f} · (${x} + ${y}).`, `Klammer zuerst: ${x} + ${y} = ${s} – eine runde Zahl.`, `${roundMultWay(f, s)}. Ergebnis: **${fmt(f * s)}**.`],
    };
  }
  const s = 10 * randInt(rng, 2, 9);
  const x = randNot(rng, 21, s + 40, 10), minus = chance(rng, 0.5);
  const y = minus ? x - s : s - x;
  if (y <= 0) return wayCase(rng, "direkt");
  const sign = minus ? "−" : "+";
  return {
    task: `${a} · (${x} ${sign} ${y})`, good: `${a} · ${s}`, bad: `${a} · ${x} ${sign} ${a} · ${y}`, value: a * s, kind: k, hint: `Die Klammer ergibt schon eine runde Zahl.`,
    mistakes: [
      mistake(a * x + (minus ? -y : y), `Auch ${y} wird mit ${a} multipliziert.`, `Wenn du ausmultiplizierst, gilt ${a} für beide Zahlen. Einfacher: Rechne erst die Klammer aus.`, "dist.faktor-nicht-verteilt"),
      mistake(s, `Multipliziere noch mit ${a}.`, `${s} ist erst der Wert der Klammer. Jetzt kommt noch mal ${a}.`, "dist.faktor-nicht-verteilt"),
      mistake(a + s, "Hier wird multipliziert.", `Vor der Klammer steht ein Malpunkt. Du hast addiert.`, "op.mal-plus"),
      mistake(a * (minus ? x + y : x - y), "Prüfe das Rechenzeichen in der Klammer.", `In der Klammer steht ${sign}. Rechne die Klammer mit diesem Zeichen aus.`, "dist.zeichen"),
    ],
    way: [`Rechne zuerst die Klammer: ${x} ${sign} ${y} = ${s} – schon eine runde Zahl.`, `Dann: ${roundMultWay(a, s)}.`, `Ergebnis: **${fmt(a * s)}**. (Ausmultiplizieren wäre hier ein Umweg.)`],
  };
}

const kindWhy: Record<Way["kind"], string> = {
  ausmultiplizieren: "In der Klammer kommt keine runde Zahl heraus – damit müsstest du umständlich rechnen.",
  ausklammern: "Die beiden Produkte einzeln auszurechnen ist mühsam.",
  direkt: "Ausmultiplizieren macht hier aus einer leichten Rechnung zwei schwerere.",
};

function vorteilhaftEntscheiden(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const w = wayCase(rng);
    return {
      intro: [text("Aufgabe: ", { bold: w.task })],
      steps: [
        step("Welcher Rechenweg ist vorteilhafter?", [withChoiceMistakes(choice(rng, `${w.task} = ${w.good}`, [`${w.task} = ${w.bad}`]), [[`${w.task} = ${w.bad}`, "Dieser Weg ist umständlicher.", `Schau dir die Zahlen an, mit denen du bei diesem Weg rechnen müsstest: ${w.bad}. ${kindWhy[w.kind]} Suche den Weg mit runden Zahlen.`, "dist.weg-wahl"]])], `Bei welchem Weg entstehen für ${w.task} runde Zahlen?`, `${w.task} = ${w.good} ist leichter. ${w.hint}`, [
          line(`Vergleiche die beiden Wege: Bei ${w.bad} rechnest du mit unhandlichen Zahlen.`),
          line(`Bei ${w.good} entstehen runde Zahlen: ${w.hint}`),
          line(`Vorteilhafter ist also **${w.task} = ${w.good}**.`),
        ]),
        step("Berechne.", [text(`${w.task} = `, numMin(w.value, w.mistakes))], w.hint, `${w.task} = ${w.good} = ${fmt(w.value)}`, w.way.map((t) => line(t))),
      ],
    };
  }
  if (level === 2) {
    // „ausmultiplizieren“ öfter ziehen, damit die richtige Option gleich oft vorn und hinten steht
    const w = wayCase(rng, pick(rng, ["ausklammern", "direkt", "ausmultiplizieren", "ausmultiplizieren"] as const));
    const options = w.kind === "ausklammern" ? ["ausklammern", "Produkte einzeln ausrechnen"] : ["Klammer zuerst ausrechnen", "ausmultiplizieren"];
    const correct = w.kind === "ausklammern" ? "ausklammern" : w.kind === "direkt" ? "Klammer zuerst ausrechnen" : "ausmultiplizieren";
    const wrongOpt = options.find((o) => o !== correct)!;
    return {
      intro: [text("Aufgabe: ", { bold: w.task })],
      steps: [step(
        "Entscheide, wie du am geschicktesten rechnest, und berechne.",
        [text("Geschickt: ", selText(options, correct, [[wrongOpt, "Dieser Weg ist umständlicher.", `${kindWhy[w.kind]} Überlege, bei welchem Weg runde Zahlen entstehen.`, "dist.weg-wahl"]])), text(`${w.task} = `, numMin(w.value, w.mistakes))],
        `Bei welchem Weg entstehen für ${w.task} runde Zahlen?`,
        `${correct}: ${w.task} = ${w.good} = ${fmt(w.value)}`,
        [line(`Suche den Weg mit runden Zahlen: ${w.hint} Also: **${correct}**.`), ...w.way.map((t) => line(t))],
      )],
    };
  }
  for (let i = 0; i < 100; i++) {
    const ways = [wayCase(rng, "ausmultiplizieren"), wayCase(rng, "ausklammern"), wayCase(rng, "direkt"), wayCase(rng)];
    const tasks = ways.map((w) => w.task);
    if (new Set(tasks).size < 4) continue;
    const helps = ways.filter((w) => w.kind !== "direkt");
    const target = pick(rng, helps);
    const pickNode = withChoiceMistakes(
      multiChoice(rng, helps.map((w) => w.task), ways.filter((w) => w.kind === "direkt").map((w) => w.task)),
      [
        ...ways.filter((w) => w.kind === "direkt").map((w): OptionMistake => [w.task, "Hier hilft das Distributivgesetz nicht.", `Rechne die Klammer in ${w.task} einmal aus. Wenn dabei schon eine runde Zahl herauskommt, ist Ausmultiplizieren nur ein Umweg.`, "dist.weg-wahl"]),
        ...helps.map((w): OptionMistake => [w.task, `Schau dir auch „${w.task}“ genau an.`, w.kind === "ausklammern" ? `In ${w.task} kommt derselbe Faktor zweimal vor. Was passiert, wenn du ihn ausklammerst – entsteht eine runde Zahl?` : `Rechne die Klammer in ${w.task} aus: Entsteht eine runde Zahl? Wenn nicht – was passiert, wenn du ausmultiplizierst?`, "dist.weg-wahl"]),
      ],
    );
    return {
      steps: [
        step(
          "Bei welchen Aufgaben hilft das Distributivgesetz (Ausmultiplizieren oder Ausklammern)? Wähle alle aus.",
          [pickNode],
          `Prüfe ${tasks[0]} zuerst: Ergibt die Klammer schon eine runde Zahl?`,
          ways.map((w) => `${w.task}: ${w.kind === "direkt" ? "Klammer zuerst rechnen" : w.kind}`).join("; "),
          [
            line("Das Distributivgesetz hilft, wenn dadurch **runde Zahlen** entstehen. Ergibt die Klammer schon eine runde Zahl, rechnest du sie einfach zuerst aus."),
            ...ways.map((w) => line(`${w.task}: ${w.kind === "direkt" ? `Die Klammer ergibt schon eine runde Zahl – Klammer zuerst, das Gesetz hilft nicht.` : w.kind === "ausklammern" ? `Ausklammern hilft: ${w.good}. ${w.hint}` : `Ausmultiplizieren hilft: ${w.good}. ${w.hint}`}`)),
          ],
        ),
        step(`Berechne ${target.task} geschickt.`, [text(`${target.task} = `, numMin(target.value, target.mistakes))], target.hint, `${target.task} = ${target.good} = ${fmt(target.value)}`, target.way.map((t) => line(t))),
      ],
    };
  }
  return vorteilhaftEntscheiden(2, rng);
}

// distributiv-gleichwertige-terme ------------------------------------------------------

/** Wert eines Terms (auch negativ), mit + − · : und runden Klammern – zur Prüfung der Auswahl-Optionen */
function valueOf(s: string): number {
  const tokensList = s.replace(/\s+/g, "").match(/\d+|[+−·:()]/g) ?? [];
  let pos = 0;
  const peek = () => tokensList[pos];
  const factor = (): number => {
    const t = tokensList[pos++];
    if (t === "(") {
      const v = sum();
      pos++; // ")"
      return v;
    }
    return Number(t);
  };
  const product = (): number => {
    let v = factor();
    while (peek() === "·" || peek() === ":") v = tokensList[pos++] === "·" ? v * factor() : v / factor();
    return v;
  };
  const sum = (): number => {
    let v = product();
    while (peek() === "+" || peek() === "−") v = tokensList[pos++] === "+" ? v + product() : v - product();
    return v;
  };
  return sum();
}

function gleichwertig(level: Level, rng: Rng): Draft {
  const a = randInt(rng, 3, 19), b = pick(rng, [randInt(rng, 2, 9) * 10, randInt(rng, 11, 60)]), c = randInt(rng, 2, 9);
  const minus = chance(rng, level === 1 ? 0.3 : 0.5);
  if ((minus && b <= c) || a === c || a === b || b === c) return gleichwertig(level, rng);
  const op = minus ? "−" : "+";
  const right = chance(rng, 0.4);
  const task = right ? `(${b} ${op} ${c}) · ${a}` : `${a} · (${b} ${op} ${c})`;
  const target = valueOf(task);
  const correctPool = minus
    ? [`${a} · ${b} − ${a} · ${c}`, `${b} · ${a} − ${c} · ${a}`, `${a} · ${b} − ${c} · ${a}`, `${b} · ${a} − ${a} · ${c}`, right ? `${a} · (${b} − ${c})` : `(${b} − ${c}) · ${a}`]
    : [`${a} · ${b} + ${a} · ${c}`, `${b} · ${a} + ${c} · ${a}`, `${a} · ${c} + ${a} · ${b}`, `${c} · ${a} + ${b} · ${a}`, right ? `${a} · (${c} + ${b})` : `(${c} + ${b}) · ${a}`];
  const wrongEasy = minus
    ? [`${a} · ${b} − ${c}`, `${a} · ${b} + ${a} · ${c}`, `${b} − ${a} · ${c}`]
    : [`${a} · ${b} + ${c}`, `${a} + ${b} · ${c}`, `${a} · ${b} · ${c}`];
  const wrongHard = minus
    ? [`${a} · ${c} − ${a} · ${b}`, `${a} · ${b} − ${c} · ${b}`, `(${a} · ${b} − ${c}) · ${a}`, `${b} · ${a} − ${c}`]
    : [`${b} · ${a} + ${c}`, `${a} · ${b} + ${a} + ${c}`, `(${a} · ${b} + ${c}) · ${a}`, `${a} · ${b} + ${c} · ${b}`];
  const ok = (s: string) => Math.abs(valueOf(s) - target) < 1e-9;
  const whyWrong: Record<string, string> = minus ? {
    [`${a} · ${b} − ${c}`]: `Hier wurde nur ${b} mit ${a} multipliziert, ${c} aber nicht. Beim Ausmultiplizieren gilt ${a} für beide Zahlen in der Klammer.`,
    [`${a} · ${b} + ${a} · ${c}`]: `Hier steht plus zwischen den Produkten. In der Klammer steht aber minus – das Rechenzeichen bleibt beim Ausmultiplizieren erhalten.`,
    [`${b} − ${a} · ${c}`]: `Hier wurde nur ${c} mit ${a} multipliziert, ${b} aber nicht. ${a} gilt für beide Zahlen in der Klammer.`,
    [`${a} · ${c} − ${a} · ${b}`]: `Hier ist die Reihenfolge vertauscht: Das Produkt mit ${c} steht vorne. Bei minus darf man nicht vertauschen.`,
    [`${a} · ${b} − ${c} · ${b}`]: `Hier wurde ${c} mit ${b} multipliziert statt mit dem Faktor ${a} vor der Klammer.`,
    [`(${a} · ${b} − ${c}) · ${a}`]: `Hier wird am Ende noch einmal mit ${a} malgenommen – dann ist ${b} zweimal mit ${a} multipliziert.`,
    [`${b} · ${a} − ${c}`]: `Hier wurde nur ${b} mit ${a} multipliziert, ${c} aber nicht.`,
  } : {
    [`${a} · ${b} + ${c}`]: `Hier wurde nur ${b} mit ${a} multipliziert, ${c} aber nicht. Beim Ausmultiplizieren gilt ${a} für beide Zahlen in der Klammer.`,
    [`${a} + ${b} · ${c}`]: `Hier wird ${b} mit ${c} multipliziert – in der Aufgabe werden ${b} und ${c} aber addiert und die Summe mit ${a} malgenommen.`,
    [`${a} · ${b} · ${c}`]: `Hier werden alle drei Zahlen multipliziert. In der Klammer steht aber plus.`,
    [`${b} · ${a} + ${c}`]: `Hier wurde nur ${b} mit ${a} multipliziert, ${c} aber nicht.`,
    [`${a} · ${b} + ${a} + ${c}`]: `Hier wird ${a} addiert statt mit ${c} multipliziert.`,
    [`(${a} · ${b} + ${c}) · ${a}`]: `Hier wird am Ende noch einmal mit ${a} malgenommen – dann ist ${b} zweimal mit ${a} multipliziert.`,
    [`${a} · ${b} + ${c} · ${b}`]: `Hier wurde ${c} mit ${b} multipliziert statt mit dem Faktor ${a} vor der Klammer.`,
  };
  const why = (x: string) => whyWrong[x] ?? `Multipliziere ${task} im Kopf aus und vergleiche mit ${x}.`;
  const expandedText = minus ? `${a} · ${b} − ${a} · ${c}` : `${a} · ${b} + ${a} · ${c}`;
  const good = [...new Set(correctPool)].filter(ok);
  const bad = [...new Set([...wrongEasy, ...wrongHard])].filter((s) => !ok(s));
  if (level === 1) {
    // richtige Form nicht immer dieselbe; Ablenker mindestens so lang wie die richtige Option
    const correct = pick(rng, good);
    const longEnough = bad.filter((s) => s.length >= correct.length - 2);
    const pool = longEnough.length >= 2 ? longEnough : bad;
    const wrongs = sample(rng, pool, 2);
    return {
      intro: [text("Gegeben: ", { bold: task })],
      steps: [{ ...step(
        "Welcher Ausdruck hat denselben Wert? Entscheide ohne zu rechnen.",
        [withChoiceMistakes(choice(rng, correct, wrongs, 3), wrongs.map((w): OptionMistake => [w, "Dieser Ausdruck hat einen anderen Wert.", why(w), "dist.gleichwertig"]))],
        `Schau bei jeder Option: Wo steht ${a}? Gehört es zu ${b} und zu ${c}, oder nur zu einer der beiden Zahlen?`,
        `${task} = ${correct}`,
        [
          line(`Multipliziere aus: Der Faktor ${a} gilt für **jede** Zahl in der Klammer: ${task} = ${expandedText}.`),
          line(`Beim Multiplizieren darfst du die Faktoren vertauschen${minus ? ". Bei minus bleibt die Reihenfolge." : ", beim Addieren die Summanden."}`),
          line(`Deshalb hat **${correct}** denselben Wert.`),
        ],
      ), hintRetry: `Beim Plus und beim Mal darfst du vertauschen${minus ? ", beim Minus nicht" : ""}. Welche Option ist nur so umgestellt oder ausmultipliziert?` }],
    };
  }
  const nCorrect = randInt(rng, 2, 3);
  const correct = sample(rng, good, nCorrect);
  const wrong = level === 2 ? sample(rng, wrongEasy.filter((s) => !ok(s)), 5 - nCorrect) : sample(rng, [...sample(rng, wrongHard.filter((s) => !ok(s)), 2), ...sample(rng, bad, 2)], 5 - nCorrect);
  const uniqueWrong = [...new Set(wrong)].filter((s) => !correct.includes(s));
  if (uniqueWrong.length < 2) return gleichwertig(level, rng);
  return {
    intro: [text("Gegeben: ", { bold: task })],
    steps: [step(
      "Welche Ausdrücke haben denselben Wert? Entscheide ohne zu rechnen. Wähle alle aus.",
      [withChoiceMistakes(multiChoice(rng, correct, uniqueWrong), [
        ...uniqueWrong.map((x): OptionMistake => [x, "Dieser Ausdruck hat einen anderen Wert.", why(x), "dist.gleichwertig"]),
        ...correct.map((x): OptionMistake => [x, `Prüfe auch „${x}“.`, `Multipliziere ${task} aus und vergleiche mit ${x}: Werden dieselben Produkte addiert bzw. subtrahiert – nur in anderer Reihenfolge der Faktoren?`, "dist.gleichwertig"]),
      ])],
      level === 3 ? `Achte genau darauf: Wird wirklich jede Zahl der Klammer mit ${a} multipliziert? Und bleibt bei Minus die Reihenfolge richtig?` : `Jede Zahl in der Klammer muss mit ${a} multipliziert werden, die Faktoren darfst du vertauschen.`,
      `Gleichwertig: ${correct.join("; ")}. Nicht gleichwertig: ${uniqueWrong.join("; ")}.`,
      [
        line(`Multipliziere aus: ${task} = ${expandedText}. Faktoren darfst du vertauschen${minus ? ", aber bei minus bleibt die Reihenfolge" : ", Summanden auch"}.`),
        line(`Gleichwertig: **${correct.join("**, **")}**.`),
        ...uniqueWrong.map((x) => line(`Nicht gleichwertig: ${x}. ${why(x)}`)),
      ],
    )],
  };
}

// distributiv-division ------------------------------------------------------

function distDivision(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const d = randInt(rng, 2, 9), q1 = randInt(rng, 1, 9) * 10, q2 = randInt(rng, 1, 9);
    const [a, b] = [q1 * d, q2 * d];
    const task = `(${a} + ${b}) : ${d}`;
    const pat = `${a} : ${d} + ${b} : ${d}`;
    return {
      steps: [freeTask(task, q1 + q2, 0, lawInstruction(task, pat), {
        lines: [pat, `${q1} + ${q2}`, `${q1 + q2}`],
        hint: "Schau auf die erste Zeile. Welche beiden Divisionen kannst du mit dem Einmaleins lösen?",
        retry: `Rechne zuerst ${a} : ${d}. Dazu hilft dir die Malaufgabe mit ${d}.`,
        worked: [
          wl(`Bei einer Summe durch eine Zahl darfst du **jeden Summanden einzeln** durch ${d} teilen. Das ist das Distributivgesetz bei der Division.`, [`${task} = ${pat}`]),
          wl("Teile den ersten Summanden.", [`${a} : ${d} = ${q1}`]),
          wl("Teile den zweiten Summanden.", [`${b} : ${d} = ${q2}`]),
          wl("Zähle die Teilergebnisse zusammen.", [`${q1} + ${q2} = ${q1 + q2}`]),
        ],
      }, fmt(q1 + q2))],
    };
  }
  if (level === 2) {
    const d = randInt(rng, 3, 15);
    const s = randInt(rng, 2, 9) * (d <= 9 ? 10 : 5);
    const minus = chance(rng, 0.35);
    let q1: number, q2: number;
    if (!minus) { q1 = randNot(rng, 2, s - 2, 10); q2 = s - q1; } else { q2 = randNot(rng, 2, 30, 10); q1 = q2 + s; }
    if (q2 <= 0) return distDivision(2, rng);
    const [a, b] = [q1 * d, q2 * d];
    const op = minus ? "−" : "+";
    const sum = minus ? a - b : a + b;
    const task = `${a} : ${d} ${op} ${b} : ${d}`;
    const pat = `(${a} ${op} ${b}) : ${d}`;
    return {
      steps: [freeTask(task, sum / d, 0, null, {
        lines: [pat, `${sum} : ${d}`, `${sum / d}`],
        hint: "Was fällt dir an den beiden Divisionen auf? Was haben sie gemeinsam?",
        retry: `Beide Divisionen haben den Divisor ${d}. Nach dem Distributivgesetz darfst du erst ${a} ${op} ${b} rechnen und dann einmal durch ${d} teilen.`,
        worked: [
          wl(`Beide Divisionen haben denselben Divisor ${d}. Dann darfst du zusammenfassen.`, [`${task} = ${pat}`]),
          wl("Rechne die Klammer aus.", [`${a} ${op} ${b} = ${sum}`]),
          wl("Teile durch den Divisor.", [`${sum} : ${d} = ${sum / d}`]),
        ],
      }, fmt(sum / d))],
    };
  }
  if (chance(rng, 0.45)) {
    // Stolperfalle: Zahl : (Summe) darf man NICHT aufteilen – (Summe) : Zahl schon
    const trap = chance(rng, 0.65);
    if (trap) {
      const x = pick(rng, [2, 3, 4, 5, 6]), y = pick(rng, [2, 3, 4, 5, 6, 10]);
      const n = (x + y) * x * y * randInt(rng, 1, 3);
      if (n > 400 || x === y) return distDivision(3, rng);
      const v1 = n / (x + y), v2 = n / x + n / y;
      return {
        steps: [step(
          "Berechne beide Ausdrücke. Darf man hier aufteilen?",
          [text(`${n} : (${x} + ${y}) = `, numMin(v1, [
            mistake(v2, "Die Klammer wird zuerst gerechnet.", `Du hast ${n} durch jeden Summanden einzeln geteilt. Hier steht aber eine Klammer: Rechne zuerst ${x} + ${y} und teile ${n} dann durch dieses Ergebnis.`, "dist.klammer-dividend"),
            mistake(n / x, "Teile durch die ganze Klammer.", `Du hast nur durch ${x} geteilt. Geteilt wird durch den Wert der ganzen Klammer.`, "dist.klammer-dividend"),
            mistake(n / y, "Teile durch die ganze Klammer.", `Du hast nur durch ${y} geteilt. Geteilt wird durch den Wert der ganzen Klammer.`, "dist.klammer-dividend"),
          ])), text(`${n} : ${x} + ${n} : ${y} = `, numMin(v2, [
            mistake(v1, "Hier steht keine Klammer.", `Hier steht ${n} : ${x} + ${n} : ${y} – zwei Quotienten, die addiert werden. Rechne beide aus und addiere sie.`, "dist.klammer-dividend"),
            mistake(n / x, "Der zweite Quotient fehlt.", `Du hast nur ${n} : ${x} gerechnet. Das Ergebnis von ${n} : ${y} kommt noch dazu.`, "div.teil-fehlt"),
          ])), text("Man darf ", `${n} : (${x} + ${y})`, " so aufteilen: ", selText(["ja", "nein"], "nein", [["ja", "Vergleiche deine beiden Ergebnisse.", "Aufteilen darf man nur, wenn beide Rechnungen dasselbe ergeben. Vergleiche deine Ergebnisse aus den beiden Zeilen.", "gen.vergleichen"]]))],
          `Rechne ${n} : (${x} + ${y}) und ${n} : ${x} + ${n} : ${y} aus. Vergleiche.`,
          `${n} : ${x + y} = ${v1}, aber ${n / x} + ${n / y} = ${v2}. Bei „Zahl durch Summe“ gilt das Distributivgesetz nicht.`,
          [
            line(`Erste Zeile – Klammer zuerst: ${x} + ${y} = ${x + y}, dann ${n} : ${x + y} = ${v1}.`),
            line(`Zweite Zeile: ${n} : ${x} = ${n / x} und ${n} : ${y} = ${n / y}, zusammen ${v2}.`),
            line(`${v1} und ${v2} sind verschieden – man darf **nicht** aufteilen.`),
            line("Merke: Eine **Summe durch eine Zahl** darf man aufteilen, eine **Zahl durch eine Summe** nicht."),
          ],
        )],
      };
    }
    const d = randInt(rng, 2, 9), q1 = randInt(rng, 2, 15), q2 = randInt(rng, 2, 15);
    const [a, b] = [q1 * d, q2 * d];
    return {
      steps: [step(
        "Berechne beide Ausdrücke. Darf man hier aufteilen?",
        [text(`(${a} + ${b}) : ${d} = `, numMin(q1 + q2, [
          mistake(a + b, `Teile noch durch ${d}.`, `${a + b} ist erst der Wert der Klammer. Jetzt wird noch durch ${d} geteilt.`, "div.teil-fehlt"),
          mistake(q1 + q2 + 1, "Prüfe mit der Umkehraufgabe.", `Rechne dein Ergebnis mal ${d} – du kommst über ${a + b}.`, "div.quotient"),
          mistake(q1 + q2 - 1, "Prüfe mit der Umkehraufgabe.", `Rechne dein Ergebnis mal ${d} – du kommst nicht bis ${a + b}.`, "div.quotient"),
        ])), text(`${a} : ${d} + ${b} : ${d} = `, numMin(q1 + q2, [
          mistake(q1, "Der zweite Quotient fehlt.", `Du hast nur ${a} : ${d} gerechnet. Das Ergebnis von ${b} : ${d} kommt noch dazu.`, "div.teil-fehlt"),
          mistake(q2, "Der erste Quotient fehlt.", `Du hast nur ${b} : ${d} gerechnet. Das Ergebnis von ${a} : ${d} kommt noch dazu.`, "div.teil-fehlt"),
          mistake(q1 + b, `Teile auch ${b} durch ${d}.`, `Beide Quotienten werden ausgerechnet. Du hast ${b} ungeteilt addiert.`, "div.teil-fehlt"),
        ])), text("Man darf ", `(${a} + ${b}) : ${d}`, " so aufteilen: ", selText(["ja", "nein"], "ja", [["nein", "Vergleiche deine beiden Ergebnisse.", "Aufteilen darf man, wenn beide Rechnungen dasselbe ergeben. Vergleiche deine Ergebnisse aus den beiden Zeilen.", "gen.vergleichen"]]))],
        `Rechne ${a} : ${d} + ${b} : ${d} aus und vergleiche mit (${a} + ${b}) : ${d}.`,
        `${a + b} : ${d} = ${q1 + q2} und ${q1} + ${q2} = ${q1 + q2}. Bei „Summe durch Zahl“ gilt das Distributivgesetz.`,
        [
          line(`Erste Zeile – Klammer zuerst: ${a} + ${b} = ${a + b}, dann ${a + b} : ${d} = ${q1 + q2}.`),
          line(`Zweite Zeile: ${a} : ${d} = ${q1} und ${b} : ${d} = ${q2}, zusammen ${q1 + q2}.`),
          line(`Beide Male ${q1 + q2} – man **darf** aufteilen.`),
          line("Merke: Eine **Summe durch eine Zahl** darf man aufteilen, eine **Zahl durch eine Summe** nicht."),
        ],
      )],
    };
  }
  // Sachaufgabe: zwei Mengen mit gleichem Divisor zusammenfassen
  type D = { ctx: string; say: (a: number, b: number, d: number) => string; d: () => number; unit: string; q: string };
  const list: D[] = [
    { ctx: "bretter", say: (a, b, d) => `Frau Schöller verkleidet zwei Wände mit Holzbrettern. Die eine Wand ist ${a} cm lang, die andere ${b} cm. Jedes Brett ist ${d} cm breit.`, d: () => pick(rng, [16, 20, 25]), unit: "Bretter", q: "Wie viele Bretter braucht sie insgesamt?" },
    { ctx: "fliesen", say: (a, b, d) => `Im Bad wird eine Reihe Fliesen an zwei Wänden verlegt: ${a} cm und ${b} cm lang. Eine Fliese ist ${d} cm breit.`, d: () => pick(rng, [15, 20, 25]), unit: "Fliesen", q: "Wie viele Fliesen braucht man für die Reihe?" },
    { ctx: "band", say: (a, b, d) => `Für die Bastel-AG werden zwei Bänder (${a} cm und ${b} cm) in Stücke von je ${d} cm geschnitten.`, d: () => pick(rng, [12, 15, 25]), unit: "Stücke", q: "Wie viele Stücke entstehen insgesamt?" },
    { ctx: "fotos", say: (a, b, d) => `${pick(rng, NAMES)} klebt ${a} Urlaubsfotos und ${b} Geburtstagsfotos in ein Album. Auf jede Seite passen ${d} Fotos.`, d: () => pick(rng, [4, 6, 8]), unit: "Seiten", q: "Wie viele Seiten werden voll?" },
    { ctx: "eier", say: (a, b, d) => `Auf einem Hof legen die Hühner am Montag ${a} Eier und am Dienstag ${b} Eier. Die Eier kommen in Kartons zu je ${d} Stück.`, d: () => pick(rng, [6, 10, 12]), unit: "Kartons", q: "Wie viele Kartons werden voll?" },
    { ctx: "muffins", say: (a, b, d) => `Die 5a backt ${a} Schoko-Muffins und ${b} Blaubeer-Muffins. Sie werden in Schachteln zu je ${d} Stück verpackt.`, d: () => pick(rng, [4, 6]), unit: "Schachteln", q: "Wie viele Schachteln werden voll?" },
    { ctx: "zaun", say: (a, b, d) => `Ein Zaun hat zwei Seiten: ${a} cm und ${b} cm lang. Alle ${d} cm steht ein Pfosten, am Anfang keiner.`, d: () => pick(rng, [50, 80, 100]), unit: "Pfosten", q: "Wie viele Pfosten stehen an beiden Seiten zusammen?" },
  ];
  const s = pick(rng, list);
  const d = s.d();
  const q1 = randInt(rng, 6, 30), q2 = randInt(rng, 5, 25);
  const [a, b] = [q1 * d, q2 * d];
  if ((q1 + q2) % 5 !== 0 && chance(rng, 0.5)) return distDivision(3, rng);
  const task = `${a} : ${d} + ${b} : ${d}`;
  const pat = `(${a} + ${b}) : ${d}`;
  return {
    context: "division: " + s.ctx,
    intro: [text(s.say(a, b, d))],
    steps: [freeTask(task, q1 + q2, 0, `${s.q} Rechne $${plainToTex(task)}$ im Kopf in kleinen Schritten. Zwischenschritte schreibst du jeweils in eine neue Zeile.`, {
      lines: [pat, `${a + b} : ${d}`, `${q1 + q2}`],
      hint: "Was fällt dir an den beiden Divisionen auf? Was haben sie gemeinsam?",
      retry: `Beide Divisionen haben den Divisor ${d}. Nach dem Distributivgesetz darfst du erst ${a} + ${b} rechnen und dann einmal durch ${d} teilen.`,
      worked: [
        wl(`Beide Teile werden durch ${d} geteilt. Dann darfst du zuerst addieren und nur einmal teilen.`, [`${task} = ${pat}`]),
        wl("Rechne die Klammer aus.", [`${a} + ${b} = ${a + b}`]),
        wl("Teile durch den Divisor.", [`${a + b} : ${d} = ${q1 + q2}`]),
      ],
    }, `${fmt(q1 + q2)} ${s.unit}`)],
  };
}

// ===========================================================================
// BLOCKLISTE

export const rechnenBlocks: BlockDef[] = [
  block("kopf-add-zerlegen", [1, 2, 3], addZerlegen),
  block("kopf-sub-zerlegen", [1, 2, 3], subZerlegen),
  block("kopf-add-sub-kette", [1, 2, 3], addSubKette),
  block("kopf-fachbegriffe-add-sub", [1, 2, 3], fachbegriffeAddSub),
  block("kopf-sub-probe", [1, 2, 3], subProbe),
  block("kopf-add-sub-platzhalter", [1, 2, 3], addSubPlatzhalter),
  block("kopf-sub-ergaenzen", [1, 2, 3], subErgaenzen),
  block("kopf-add-sub-sachaufgaben", [1, 2, 3], addSubSachaufgaben),
  block("kopf-mult-wiederholte-addition", [1, 2, 3], wiederholteAddition),
  block("kopf-mult-zerlegen", [1, 2, 3], multZerlegen),
  block("kopf-div-zerlegen", [1, 2, 3], divZerlegen),
  block("kopf-fachbegriffe-mult-div", [1, 2, 3], fachbegriffeMultDiv),
  block("kopf-div-probe", [1, 2, 3], divProbe),
  block("kopf-null-mult-div", [1, 2, 3], nullMultDiv),
  block("kopf-mult-div-platzhalter", [1, 2, 3], multDivPlatzhalter),
  block("kopf-mult-div-veraenderung", [1, 2, 3], multDivVeraenderung),
  block("kopf-mult-div-sachaufgaben", [1, 2, 3], multDivSachaufgaben),
  block("rechenausdruck-klammern", [1, 2, 3], klammern),
  block("rechenausdruck-punkt-vor-strich", [1, 2, 3], punktVorStrich),
  block("rechenausdruck-vorrangregeln-vergleich", [1, 2, 3], vorrangVergleich),
  block("rechenausdruck-rechenbaum-ausfuellen", [1, 2, 3], rechenbaumAusfuellen),
  block("rechenausdruck-rechenbaum-erstellen", [1, 2, 3], rechenbaumErstellen),
  block("rechenausdruck-klammern-setzen", [1, 2, 3], klammernSetzen),
  block("rechenausdruck-text-in-term", [1, 2, 3], textInTerm),
  block("rechenausdruck-eckige-klammern", [1, 2, 3], eckigeKlammern),
  block("rechenausdruck-sachaufgaben", [1, 2, 3], sachausdruck),
  block("rechenausdruck-zahlenraetsel", [1, 2, 3], zahlenraetsel),
  block("rechengesetz-benennen", [1, 2, 3], gesetzBenennen),
  block("rechengesetz-add-vorteilhaft", [1, 2, 3], addVorteilhaft),
  block("rechengesetz-mult-vorteilhaft", [1, 2, 3], multVorteilhaft),
  block("rechengesetz-faktor-zerlegen", [1, 2, 3], faktorZerlegen),
  block("rechengesetz-stufenzahlen-mult", [1, 2, 3], stufenzahlenMult),
  block("rechengesetz-gueltigkeit-pruefen", [1, 2, 3], gueltigkeitPruefen),
  block("rechengesetz-gauss-summe", [1, 2, 3], gaussSumme),
  block("distributiv-ausmultiplizieren", [1, 2, 3], ausmultiplizieren),
  block("distributiv-kopfrechnen", [1, 2, 3], distKopfrechnen),
  block("distributiv-ausklammern", [1, 2, 3], ausklammern),
  block("distributiv-stufenzahl-ausklammern", [1, 2, 3], stufenzahlAusklammern),
  block("distributiv-vorteilhaft-entscheiden", [1, 2, 3], vorteilhaftEntscheiden),
  block("distributiv-gleichwertige-terme", [1, 2, 3], gleichwertig),
  block("distributiv-division", [1, 2, 3], distDivision),
];
