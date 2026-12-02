// Kapitel 2.1 Addieren und Subtrahieren: Rechenwege vergleichen.
// Zwei oder drei fiktive Kinder rechnen dieselbe Aufgabe auf verschiedenen Wegen (Ausgleich über eine runde Zahl,
// Zehner und Einer einzeln, Ergänzen). Gefragt wird nur, was sich prüfen lässt, nie, welcher Weg einem besser gefällt.
// Nur natürliche Zahlen, alles im Kopf rechenbar.
//   Stufe 1: Warum darf man am Ende ausgleichen (+ 3 oder − 3)? Danach der gemeinsame Wert beider richtiger Wege.
//   Stufe 2: Ein Weg ist falsch. Wer hat sich verrechnet, in welchem Schritt, und wie lautet das richtige Ergebnis?
//   Stufe 3: Drei Wege (Ausgleich, Zehner und Einer, Ergänzen). Welche haben denselben Wert wie die Aufgabe (Mehrfachwahl)?
//            Danach die Begründung, warum der erste falsche Weg nicht stimmt.

import type { BlockDef, Content, Level, Mistake, Rng } from "../types";
import type { Kind } from "./k2-kinds";
import {
  chance, choice, fmt, guardReveals, line, mentions, mistake, multiChoice, NAMES, num, pick, randInt, sample, shuffle, step, text, withChoiceMistakes,
  type Draft, type OptionMistake,
} from "./util-k2a";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate: (level: Level, rng: Rng) => guardReveals(generate(level, rng), id) });

const ones = (n: number) => n % 10;
const tensOf = (n: number) => n - (n % 10);

/** Braucht x − y mindestens einmal einen Übergang (eine Ziffer von y ist größer als die Ziffer von x an derselben Stelle)? */
function hasBorrow(x: number, y: number): boolean {
  while (y > 0) {
    if (y % 10 > x % 10) return true;
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Aufgaben

type Op = "+" | "−";
/** Zahlenform der Aufgabe: A = eine Zahl knapp unter einer runden Zahl (Ausgleich nahe), Z = Zehner und Einer ohne Übergang, E = Zahlen dicht beieinander (Ergänzen nahe) */
type Win = "A" | "Z" | "E";

interface Cs {
  op: Op;
  x: number;
  y: number;
  /** Welche Zahl wird für den Ausgleich auf R aufgerundet (beim Subtrahieren immer y) */
  rIdx: "x" | "y";
  /** runde Zahl über der aufgerundeten Zahl, d = Abstand */
  R: number;
  d: number;
  win: Win;
}

const val = (c: Cs) => (c.op === "+" ? c.x + c.y : c.x - c.y);
const rounded = (c: Cs) => c[c.rIdx];
const other = (c: Cs) => (c.rIdx === "x" ? c.y : c.x);

const ROUND_ADD = [30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500];
const ROUND_SUB = [40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700];

function genAdd(rng: Rng, win: "A" | "Z"): Cs {
  for (let i = 0; i < 300; i++) {
    if (win === "A") {
      const R = pick(rng, ROUND_ADD), d = randInt(rng, 1, 3), n = R - d, m = randInt(rng, 11, 79);
      // Zerlegen von y führt hier über eine Zehnerzahl: Einer zusammen mindestens 10
      if (m % 10 === 0 || m === n || ones(n) + ones(m) < 10) continue;
      const nearFirst = chance(rng, 0.5);
      return { op: "+", x: nearFirst ? n : m, y: nearFirst ? m : n, rIdx: nearFirst ? "x" : "y", R, d, win };
    }
    // keine Zahl knapp unter einer runden Zahl: Einer 4 bis 6 und 1 bis 3, also kein Übergang beim Zerlegen
    const t = randInt(rng, 14, 96), u = randInt(rng, 11, 53);
    if (ones(t) < 4 || ones(t) > 6 || ones(u) < 1 || ones(u) > 3) continue;
    const d = 10 - ones(t), tFirst = chance(rng, 0.5);
    return { op: "+", x: tFirst ? t : u, y: tFirst ? u : t, rIdx: tFirst ? "x" : "y", R: t + d, d, win };
  }
  return { op: "+", x: 98, y: 47, rIdx: "x", R: 100, d: 2, win };
}

function genSub(rng: Rng, win: Win, minDiff: number, bigX = false): Cs {
  for (let i = 0; i < 400; i++) {
    if (win === "A") {
      const R = pick(rng, ROUND_SUB), d = randInt(rng, 1, 3), y = R - d, diff = randInt(rng, minDiff, 300), x = y + diff;
      // beim Zerlegen führt der zweite Schritt über eine Zehnerzahl: Einer von x kleiner als Einer von y
      if (x > 999 || ones(x) >= ones(y)) continue;
      return { op: "−", x, y, rIdx: "y", R, d, win };
    }
    if (win === "E") {
      // d = 14 bis 16: y endet auf 6 bis 4, liegt also weder knapp unter einer Hunderter- noch unter einer Zehnerzahl
      const R = pick(rng, [200, 300, 400, 500, 600, 700, 800, 900]), d = randInt(rng, 14, 16), y = R - d, x = y + randInt(rng, d + 1, d + 20);
      if (!hasBorrow(x, y) || ones(x) > 6) continue;
      return { op: "−", x, y, rIdx: "y", R, d, win };
    }
    // Z: zweistelliges y mit Einerziffer 4 bis 6, kein Übergang beim Abziehen
    const y = randInt(rng, 14, 76);
    if (ones(y) < 4 || ones(y) > 6) continue;
    const x = bigX ? y + randInt(rng, 100, 500) : randInt(rng, y + 15, 99);
    // auch x liegt nicht knapp unter einer Zehnerzahl
    if (x > 999 || hasBorrow(x, y) || ones(x) > 6) continue;
    const d = 10 - ones(y);
    return { op: "−", x, y, rIdx: "y", R: y + d, d, win };
  }
  return { op: "−", x: 453, y: 297, rIdx: "y", R: 300, d: 3, win: "A" };
}

// ---------------------------------------------------------------------------
// Rechenwege als Text (jede gezeigte Gleichung stimmt, die Fehlerwege zeigen nur Ausdrücke ohne Ergebnis)

const ausExpr = (c: Cs, wrong = false) =>
  c.op === "+"
    ? `${c.rIdx === "x" ? `${fmt(c.R)} + ${fmt(c.y)}` : `${fmt(c.x)} + ${fmt(c.R)}`} ${wrong ? "+" : "−"} ${c.d}`
    : `${fmt(c.x)} − ${fmt(c.R)} ${wrong ? "−" : "+"} ${c.d}`;
const ausFull = (c: Cs) => `${ausExpr(c)} = ${fmt(val(c))}`;
const ausWrongValue = (c: Cs) => (c.op === "+" ? c.R + other(c) + c.d : c.x - c.R - c.d);
/** Ausgleich vergessen */
const ausMissingValue = (c: Cs) => (c.op === "+" ? c.R + other(c) : c.x - c.R);

const y1Of = (c: Cs) => tensOf(c.y);
const oOf = (c: Cs) => ones(c.y);
const s1Of = (c: Cs) => (c.op === "+" ? c.x + y1Of(c) : c.x - y1Of(c));
const zerFull = (c: Cs) => `${fmt(c.x)} ${c.op} ${fmt(y1Of(c))} = ${fmt(s1Of(c))} und ${fmt(s1Of(c))} ${c.op} ${oOf(c)} = ${fmt(val(c))}`;
const zerSentence = (c: Cs, wrong = false) => {
  const first = wrong ? y1Of(c) / 10 : y1Of(c);
  return c.op === "+"
    ? `rechnet zuerst ${fmt(c.x)} + ${fmt(first)} und addiert dann ${oOf(c)}.`
    : `rechnet zuerst ${fmt(c.x)} − ${fmt(first)} und zieht dann ${oOf(c)} ab.`;
};
const zerWrongValue = (c: Cs) => (c.op === "+" ? c.x + y1Of(c) / 10 + oOf(c) : c.x - y1Of(c) / 10 - oOf(c));
/** Einer vergessen */
const zerMissingValue = (c: Cs) => s1Of(c);

const ergFull = (c: Cs) => {
  const j2 = c.x - c.R;
  return `${fmt(c.y)} + ${c.d} = ${fmt(c.R)}, ${fmt(c.R)} + ${fmt(j2)} = ${fmt(c.x)} und ${c.d} + ${fmt(j2)} = ${fmt(val(c))}`;
};

const task = (c: Cs) => `${fmt(c.x)} ${c.op} ${fmt(c.y)}`;

// ---------------------------------------------------------------------------
// gemeinsame Bausteine

/** Die Rechnung mit der Zahl n an der Stelle der aufgerundeten Zahl, ohne Ausgleich: „100 + 47“ oder „453 − 300“ */
const baseWith = (c: Cs, n: number) =>
  c.op === "+" ? (c.rIdx === "x" ? `${fmt(n)} + ${fmt(c.y)}` : `${fmt(c.x)} + ${fmt(n)}`) : `${fmt(c.x)} − ${fmt(n)}`;

/** Weg über die runde Zahl als Satz mit zwei Schritten; wrong = der Ausgleich geht in die falsche Richtung */
const ausSentence = (c: Cs, wrong = false) => {
  const addSecond = (c.op === "+") === wrong;
  return `rechnet zuerst ${baseWith(c, c.R)} und ${addSecond ? "addiert" : "zieht"} dann ${c.d}${addSecond ? "" : " ab"}.`;
};

function opt(option: string, message: string, why: string, kind: Kind = "kopf.weg-fehler"): OptionMistake {
  return [option, message, why, kind];
}

type Reason = [option: string, message: string, why: string, kind?: Kind];

/** Begründungen, die in jedem Fall falsch sind (eigene Rückmeldung je Option) */
const SAME_STEPS: Reason = ["Dieser Weg hat mehr Rechenschritte.", "Die Zahl der Schritte sagt nichts über den Wert.", "Ein Weg mit vielen Schritten kann stimmen, ein Weg mit wenigen kann falsch sein. Entscheidend ist, ob derselbe Wert wie bei der Aufgabe herauskommt."];
const BIG_NUMBERS: Reason = ["Der Weg rechnet mit zu großen Zahlen.", "Wie groß die Zahlen sind, sagt nichts über den Wert.", "Mit großen Zahlen kann man richtig rechnen. Entscheidend ist, ob derselbe Wert wie bei der Aufgabe herauskommt."];

/** Auswahl mit einer richtigen und mehreren falschen Optionen, jede falsche mit Begründung */
function reasonChoice(rng: Rng, correct: string, wrong: Reason[]): Content {
  const options = wrong.slice(0, 3);
  const node = choice(rng, correct, options.map((w) => w[0]));
  return withChoiceMistakes(node, options.map((w) => opt(w[0], w[1], w[2], w[3] ?? "kopf.begruendung")));
}

// ---------------------------------------------------------------------------
// Stufe 1: zwei richtige Wege, warum der Ausgleich stimmt

function stufe1(rng: Rng): Draft {
  const c = chance(rng, 0.5) ? genAdd(rng, "A") : genSub(rng, "A", 20);
  const [nAus, nZer] = sample(rng, NAMES, 2);
  const plus = c.op === "+";
  const t = rounded(c), v = val(c), y1 = y1Of(c), o = oOf(c), oth = other(c);
  const kids = shuffle(rng, [
    { name: nAus, way: ausSentence(c) },
    { name: nZer, way: zerSentence(c) },
  ]);
  const intro: Content[] = [
    text("Aufgabe ", { bold: task(c) }),
    text("Zwei Kinder rechnen dieselbe Aufgabe. Beide rechnen richtig."),
    ...kids.map((k) => text({ bold: k.name }, ` ${k.way}`)),
  ];
  const zuviel = plus ? "dazugerechnet" : "abgezogen";
  const correct = `Mit ${fmt(c.R)} statt ${fmt(t)} wird ${c.d} zu viel ${zuviel}. Dieses Zuviel muss am Ende ${plus ? "wieder abgezogen" : "wieder dazugegeben"} werden.`;
  const richtung: Reason = [
    `Mit ${fmt(c.R)} statt ${fmt(t)} wird ${c.d} zu wenig ${zuviel}. Das fehlt am Ende noch.`,
    `${fmt(c.R)} ist größer als ${fmt(t)}.`,
    `${fmt(c.R)} ist ${c.d} größer als ${fmt(t)}. Es wird also zu viel ${zuviel} und nicht zu wenig.`,
    "hilf.ausgleich-richtung",
  ];
  const jede: Reason = ["Bei jedem Rechenweg muss man am Ende etwas ausgleichen.", "Nicht jeder Weg hat einen Ausgleich.", `${nZer} rechnet ohne Ausgleich und kommt auf denselben Wert. Ein Ausgleich gehört nur zu einem Weg über eine runde Zahl.`];
  const andere: Reason = [`Damit ${fmt(oth)} rund wird.`, `${fmt(oth)} bleibt, wie es ist.`, `Im Weg von ${nAus} bleibt ${fmt(oth)} unverändert. Der Ausgleich gehört zu ${fmt(t)}.`];
  const rund: Reason = ["Damit das Ergebnis rund wird.", "Das Ergebnis muss nicht rund werden.", "Der Ausgleich sorgt dafür, dass der Wert stimmt. Ob das Ergebnis rund ist, spielt keine Rolle."];
  const wrongs = [richtung, ...shuffle(rng, [jede, andere, rund]).slice(0, 2)];

  const first = baseWith(c, c.R), firstT = baseWith(c, t);
  const step1 = {
    ...step(
      `Warum darf ${nAus} am Ende ${plus ? "−" : "+"} ${c.d} rechnen?`,
      [reasonChoice(rng, correct, wrongs)],
      `Was fällt dir an ${fmt(t)} und ${fmt(c.R)} auf?`,
      `Mit ${fmt(c.R)} wird ${c.d} zu viel ${zuviel}. Darum ${plus ? `zieht ${nAus} am Ende ${c.d} ab` : `gibt ${nAus} am Ende ${c.d} dazu`}.`,
      [
        line(`${nAus} rechnet zuerst ${first}. Dabei wird mit ${fmt(c.R)} statt mit ${fmt(t)} gerechnet. ${fmt(c.R)} ist ${c.d} größer als ${fmt(t)}.`),
        line(plus
          ? `In ${first} stecken ${c.d} zu viel. Am Ende werden ${c.d} wieder abgezogen, dann stimmt der Wert.`
          : `In ${first} wurden ${c.d} zu viel abgezogen. Am Ende kommen ${c.d} wieder dazu, dann stimmt der Wert.`),
        line(`${nZer} braucht keinen Ausgleich. ${nZer} zerlegt ${fmt(c.y)} in ${fmt(y1)} und ${o}. Beide Wege haben denselben Wert.`),
      ],
    ),
    hintRetry: `Vergleiche ${first} mit ${firstT}. Welche Rechnung hat den ${plus ? "größeren" : "kleineren"} Wert, und um wie viel?`,
  };

  const s1 = s1Of(c);
  const mistakes: Mistake[] = [
    mistake(ausMissingValue(c), "Der Ausgleich fehlt noch.", `Mit ${fmt(c.R)} wird ${c.d} zu viel ${zuviel}. Das muss am Ende noch ausgeglichen werden.`, "hilf.ausgleich-fehlt"),
    mistake(ausWrongValue(c), "Der Ausgleich geht in die andere Richtung.",
      plus ? `${fmt(c.R)} ist ${c.d} größer als ${fmt(t)}. Das Zuviel muss wieder weg und nicht noch einmal dazu.` : `Mit ${fmt(c.R)} wurde ${c.d} zu viel abgezogen. Das Zuviel muss wieder dazu und nicht noch einmal weg.`, "hilf.ausgleich-richtung"),
    mistake(zerMissingValue(c), `Die ${o} Einer fehlen noch.`, `Du hast nur die Zehner ${plus ? "addiert" : "abgezogen"}. Die ${o} Einer gehören auch zur Rechnung.`, "zerl.teil-fehlt"),
    ...(c.y < 100 ? [mistake(zerWrongValue(c), "Die Zehnerziffer steht für Zehner.", `In ${fmt(c.y)} steht die ${y1 / 10} für ${fmt(y1)} und nicht für ${y1 / 10}.`, "zerl.stellenwert")] : []),
  ];
  const step2 = {
    ...step(
      `Beide Kinder rechnen richtig und kommen auf denselben Wert. Berechne ${task(c)}.`,
      [text(`${task(c)} = `, num(v, mistakes))],
      `Was fällt dir an den Zahlen ${fmt(c.x)} und ${fmt(c.y)} auf?`,
      `${task(c)} = ${fmt(v)}`,
      [
        line(`Du kannst so rechnen wie ${nZer}. Zuerst ${fmt(c.x)} ${c.op} ${fmt(y1)} = ${fmt(s1)}.`),
        line(`Danach ${fmt(s1)} ${c.op} ${o} = ${fmt(v)}.`),
        line(`Über die runde Zahl rechnest du ${ausFull(c)}. Auch das ergibt ${fmt(v)}.`),
        line(`Beide Wege haben denselben Wert **${fmt(v)}**.`),
      ],
    ),
    hintRetry: `Rechne zuerst ${fmt(c.x)} ${c.op} ${fmt(y1)}. Danach ${plus ? "kommen noch" : "gehen noch"} ${o} ${plus ? "dazu" : "weg"}.`,
  };
  return { intro, steps: [step1, step2] };
}

// ---------------------------------------------------------------------------
// Stufe 2: ein Weg ist falsch, wer, in welchem Schritt, richtiges Ergebnis

function stufe2(rng: Rng): Draft {
  const kind = pick(rng, ["AA", "AS", "ZA", "ZS"] as const);
  const c: Cs = kind === "AA" ? genAdd(rng, "A") : kind === "ZA" ? genAdd(rng, "Z") : genSub(rng, kind === "AS" ? "A" : "Z", 20);
  // Der Stellenwertfehler (Zehnerziffer als Einer) passt nur zu einer zweistelligen zweiten Zahl
  const flaw = c.y < 100 && chance(rng, 0.5) ? "zehner" : "richtung";
  const plus = c.op === "+";
  const [nAus, nZer] = sample(rng, NAMES, 2);
  const bad = flaw === "richtung" ? nAus : nZer, good = flaw === "richtung" ? nZer : nAus;
  const t = rounded(c), v = val(c), y1 = y1Of(c), o = oOf(c);
  const kids = shuffle(rng, [
    { name: nAus, way: ausSentence(c, flaw === "richtung") },
    { name: nZer, way: zerSentence(c, flaw === "zehner") },
  ]);
  const intro: Content[] = [
    text("Aufgabe ", { bold: task(c) }),
    text("Zwei Kinder rechnen dieselbe Aufgabe. Ein Kind hat sich verrechnet."),
    ...kids.map((k) => text({ bold: k.name }, ` ${k.way}`)),
  ];
  const goodWhy = flaw === "richtung"
    ? `${good} zerlegt ${fmt(c.y)} in ${fmt(y1)} und ${o}. Beide Teile ergeben zusammen wieder ${fmt(c.y)}, und die Zehner stehen richtig im Weg.`
    : `${good} rechnet mit ${fmt(c.R)} statt mit ${fmt(t)} und gleicht um ${c.d} in die richtige Richtung aus.`;
  const step1 = {
    ...step(
      "Wer hat sich verrechnet?",
      [withChoiceMistakes(choice(rng, bad, [good]), [opt(good, "Dieser Weg stimmt.", goodWhy)])],
      "Vergleiche die Zahlen in jedem Rechenweg mit den Zahlen der Aufgabe. Was fällt auf?",
      flaw === "richtung"
        ? `${bad} rundet auf ${fmt(c.R)} auf, gleicht aber in die falsche Richtung aus.`
        : `${bad} rechnet mit ${fmt(y1 / 10)} statt mit ${fmt(y1)}. Die Zehnerziffer steht für Zehner.`,
      [
        line("Prüfe jeden Weg einzeln."),
        line(flaw === "richtung"
          ? `${bad} rechnet mit ${fmt(c.R)}. Das sind ${c.d} mehr als ${fmt(t)}. Der Ausgleich muss also das Zuviel ${plus ? "wieder abziehen" : "wieder dazugeben"}.`
          : `${bad} ${plus ? "addiert" : "zieht ab"} die Zehnerziffer, als wären es Einer. Die Zehnerziffer von ${fmt(c.y)} steht für ${fmt(y1)}.`),
        line(`Der Fehler steckt im Weg von **${bad}**.`),
      ],
    ),
    hintRetry: flaw === "richtung"
      ? `Ein Kind rechnet mit ${fmt(c.R)} statt mit ${fmt(t)}. Muss man danach etwas dazugeben oder abziehen?`
      : `Ein Kind zerlegt ${fmt(c.y)}. Welchen Wert hat die Zehnerziffer wirklich?`,
  };

  const sign = plus ? "+" : "−";
  const lab1 = flaw === "richtung" ? `Im ersten Schritt (${baseWith(c, c.R)})` : `Im ersten Schritt (${fmt(c.x)} ${c.op} ${y1 / 10})`;
  const lab2 = flaw === "richtung" ? `Im zweiten Schritt (${sign} ${c.d})` : `Im zweiten Schritt (${c.op} ${o})`;
  const [rightLab, otherLab] = flaw === "richtung" ? [lab2, lab1] : [lab1, lab2];
  const stepWhy = flaw === "richtung"
    ? `Mit ${fmt(c.R)} statt ${fmt(t)} zu rechnen ist erlaubt. Der Fehler liegt erst im Ausgleich am Ende.`
    : `Das ${plus ? "Addieren" : "Abziehen"} der ${o} Einer stimmt. Der Fehler liegt schon im ersten Schritt.`;
  const step2 = {
    ...step(
      `In welchem Schritt hat sich ${bad} verrechnet?`,
      [withChoiceMistakes(choice(rng, rightLab, [otherLab], 2), [opt(otherLab, "Dieser Schritt stimmt.", stepWhy)])],
      `Rechne die Schritte von ${bad} einzeln nach. Passt jeder Schritt zur Aufgabe?`,
      flaw === "richtung"
        ? `Im zweiten Schritt. Das Zuviel von ${c.d} muss ${plus ? "wieder abgezogen" : "wieder dazugegeben"} werden.`
        : `Im ersten Schritt. Die Zehnerziffer von ${fmt(c.y)} steht für ${fmt(y1)}, nicht für ${y1 / 10}.`,
      flaw === "richtung"
        ? [
          line(`${bad} rechnet zuerst ${baseWith(c, c.R)}. Das ist erlaubt, ${fmt(c.R)} ist nur ${c.d} größer als ${fmt(t)}.`),
          line(`Im zweiten Schritt muss das Zuviel von ${c.d} ${plus ? "wieder abgezogen" : "wieder dazugegeben"} werden. Dort steckt der Fehler.`),
        ]
        : [
          line(`${bad} rechnet zuerst ${fmt(c.x)} ${c.op} ${y1 / 10}. Aber die ${y1 / 10} in ${fmt(c.y)} steht für ${fmt(y1)}.`),
          line("Der zweite Schritt stimmt für sich. Der Fehler aus dem ersten Schritt bleibt aber im Ergebnis."),
        ],
    ),
    hintRetry: `Rechne nur den ersten Schritt von ${bad} nach. Passt er zu ${task(c)}?`,
  };

  const wrongFlawValue = flaw === "richtung" ? ausWrongValue(c) : zerWrongValue(c);
  const otherFlawValue = flaw === "richtung" ? zerWrongValue(c) : ausWrongValue(c);
  const dirMsg = (value: number): Mistake => mistake(value, "Beim Ausgleichen geht es in die andere Richtung.",
    plus
      ? `${fmt(t)} ist ${c.d} kleiner als ${fmt(c.R)}. Wer mit ${fmt(c.R)} rechnet, hat ${c.d} zu viel und muss sie wieder abziehen.`
      : `Du hast ${fmt(c.R)} abgezogen. Das sind ${c.d} mehr als ${fmt(t)}. Dieses Zuviel muss wieder dazu.`, "hilf.ausgleich-richtung");
  const zehnerMsg = (value: number): Mistake => mistake(value, "Die Zehnerziffer steht für Zehner.", `In ${fmt(c.y)} steht die ${y1 / 10} für ${y1 / 10} Zehner. Du musst mit ${fmt(y1)} rechnen, nicht mit ${fmt(y1 / 10)}.`, "zerl.stellenwert");
  const mistakes: Mistake[] = [
    mistake(wrongFlawValue, "Das ist das Ergebnis aus dem Weg mit dem Fehler.", `Der Weg von ${bad} enthält den Fehler. Rechne die Aufgabe noch einmal mit einem Weg, der stimmt.`, "gen.fremdfehler"),
    otherFlawValue === wrongFlawValue || (flaw === "richtung" && c.y >= 100) ? mistake(-1, "", "") : (flaw === "richtung" ? zehnerMsg(otherFlawValue) : dirMsg(otherFlawValue)),
    mistake(ausMissingValue(c), "Der Ausgleich fehlt noch.", `Mit ${fmt(c.R)} hast du ${c.d} ${plus ? "zu viel addiert" : "zu viel abgezogen"}. Das muss noch ausgeglichen werden.`, "hilf.ausgleich-fehlt"),
    mistake(zerMissingValue(c), `Die ${o} Einer fehlen noch.`, `Du hast nur die Zehner ${plus ? "addiert" : "abgezogen"}. Die ${o} Einer gehören auch zur Rechnung.`, "zerl.teil-fehlt"),
  ].filter((m) => m.message !== "");
  const step3 = {
    ...step(
      `Berechne ${task(c)} richtig.`,
      [text(`${task(c)} = `, num(v, mistakes))],
      `Was fällt dir an den Zahlen ${fmt(c.x)} und ${fmt(c.y)} auf?`,
      `${good} hat richtig gerechnet. Das Ergebnis ist ${fmt(v)}.`,
      [
        line(`Rechne mit dem Weg von ${good}, denn dort stimmt jeder Schritt.`),
        line(flaw === "richtung"
          ? `Mit Zehnern und Einern rechnest du ${fmt(c.x)} ${c.op} ${fmt(y1)} = ${fmt(s1Of(c))} und dann ${fmt(s1Of(c))} ${c.op} ${o} = ${fmt(v)}.`
          : `Über die runde Zahl ${fmt(c.R)} rechnest du ${ausExpr(c)} = ${fmt(v)}.`),
        line(`Das Ergebnis ist **${fmt(v)}**.`),
        line(flaw === "richtung"
          ? `Bei ${bad} geht der Ausgleich in die falsche Richtung. Das Zuviel muss ${plus ? "wieder abgezogen" : "wieder dazugegeben"} werden.`
          : `Bei ${bad} fehlt eine Null. ${fmt(y1)} sind ${y1 / 10} Zehner, nicht ${y1 / 10}.`),
      ],
    ),
    hintRetry: flaw === "richtung"
      ? `Rechne so wie das andere Kind. Erst ${fmt(c.x)} ${c.op} ${fmt(y1)}, dann ${c.op} ${o}.`
      : `Rechne so wie das andere Kind. Es rechnet ${ausExpr(c)}.`,
  };
  return { intro, steps: [step1, step2, step3] };
}

// ---------------------------------------------------------------------------
// Stufe 3: drei Wege einschließlich Ergänzen, welche stimmen, warum nicht

type Flaw = "A" | "Z" | "E";

function stufe3(rng: Rng): Draft {
  for (let tries = 0; tries < 200; tries++) {
    const win = pick(rng, ["A", "E", "Z"] as const);
    const c = genSub(rng, win, 80, true);
    const y1 = y1Of(c), o = oOf(c), v = val(c), j2 = c.x - c.R;
    const avail: Flaw[] = c.y < 100 ? ["A", "Z", "E"] : ["A", "E"];
    const wrongFlaws = sample(rng, avail, randInt(rng, 1, 2));
    const wrongValue: Record<Flaw, number> = { A: ausWrongValue(c), Z: zerWrongValue(c), E: j2 };
    const shown = wrongFlaws.map((f) => wrongValue[f]);
    if (shown.some((x) => x < 1 || x === v) || new Set(shown).size !== shown.length) continue;

    const [n1, n2, n3] = sample(rng, NAMES, 3);
    const names: Record<Flaw, string> = { A: n1, Z: n2, E: n3 };
    const isWrong = (f: Flaw) => wrongFlaws.includes(f);
    const zw = c.x - y1 / 10;
    const full: Record<Flaw, string> = {
      A: isWrong("A") ? `${ausExpr(c, true)} = ${fmt(wrongValue.A)}` : ausFull(c),
      Z: isWrong("Z") ? `${fmt(c.x)} − ${y1 / 10} = ${fmt(zw)} und ${fmt(zw)} − ${o} = ${fmt(wrongValue.Z)}` : zerFull(c),
      E: isWrong("E") ? `${fmt(c.y)} + ${c.d} = ${fmt(c.R)}, ${fmt(c.R)} + ${fmt(j2)} = ${fmt(c.x)} und ${fmt(j2)} ist das Ergebnis` : ergFull(c),
    };
    const kids = shuffle(rng, (["A", "Z", "E"] as Flaw[]).map((f) => ({ name: names[f], full: full[f] })));
    const intro: Content[] = [
      text("Aufgabe ", { bold: task(c) }),
      text("Drei Kinder rechnen dieselbe Aufgabe. Nicht alle rechnen richtig."),
      ...kids.map((k) => text({ bold: k.name }, ` rechnet ${k.full}.`)),
    ];

    const how: Record<Flaw, string> = {
      A: `${names.A} rechnet über ${fmt(c.R)} und gleicht ${c.d} aus.`,
      Z: `${names.Z} zerlegt ${fmt(c.y)} in ${fmt(y1)} und ${o}.`,
      E: `${names.E} ergänzt von ${fmt(c.y)} bis ${fmt(c.x)}.`,
    };
    const flawWhy: Record<Flaw, string> = {
      A: `${names.A} hat ${fmt(c.R)} statt ${fmt(c.y)} abgezogen. Das sind ${c.d} zu viel. Dieses Zuviel muss am Ende wieder dazukommen. ${names.A} zieht es noch einmal ab.`,
      Z: `${names.Z} zieht ${y1 / 10} statt ${fmt(y1)} ab. Die Zehnerziffer von ${fmt(c.y)} steht für ${fmt(y1)}.`,
      E: `${names.E} nennt nur das Stück von ${fmt(c.R)} bis ${fmt(c.x)}. Das erste Stück von ${fmt(c.y)} bis ${fmt(c.R)} gehört auch zum Abstand.`,
    };
    const flawKind: Record<Flaw, Kind> = { A: "hilf.ausgleich-richtung", Z: "zerl.stellenwert", E: "kopf.weg-fehler" };

    const correctNames = (["A", "Z", "E"] as Flaw[]).filter((f) => !isWrong(f)).map((f) => names[f]);
    const wrongNames = wrongFlaws.map((f) => names[f]);
    const node = multiChoice(rng, correctNames, wrongNames);
    if (node.t !== "choice") continue;
    const flawOf = (name: string) => (["A", "Z", "E"] as Flaw[]).find((f) => names[f] === name) as Flaw;
    const optionMistakes: OptionMistake[] = node.options.map((n): OptionMistake => isWrong(flawOf(n))
      ? [n, "Dieser Weg stimmt nicht.", flawWhy[flawOf(n)], flawKind[flawOf(n)]]
      : [n, "Dieser Weg stimmt.", how[flawOf(n)], "kopf.weg-fehler"]);
    const withMistakes = withChoiceMistakes(node, optionMistakes);
    // Zeile 0 nennt den Wert der Aufgabe, danach folgt je Kind eine Zeile in der Reihenfolge der Optionen
    const choiceNode: Content = withMistakes.t === "choice" && withMistakes.mistakes
      ? { ...withMistakes, mistakes: withMistakes.mistakes.map((m) => ({ ...m, row: m.option + 1 })) }
      : withMistakes;
    const worked1 = [
      line(`Ein Weg stimmt, wenn er auf denselben Wert kommt wie ${task(c)}. Der Wert der Aufgabe ist ${fmt(v)}.`),
      ...node.options.map((n) => {
        const f = flawOf(n);
        return line(isWrong(f) ? `${n} rechnet falsch. ${flawWhy[f]}` : `${n} rechnet richtig. ${how[f]}`);
      }),
    ];
    const step1 = {
      ...step(
        `Welche Wege haben denselben Wert wie ${task(c)}? Es können einer oder mehrere sein.`,
        [choiceNode],
        `Was machen die Kinder mit den Zahlen ${fmt(c.x)} und ${fmt(c.y)}? Bleibt der Wert dabei gleich?`,
        correctNames.length === 1 ? `Nur der Weg von ${correctNames[0]} stimmt.` : `Die Wege von ${correctNames.join(" und ")} stimmen.`,
        worked1,
      ),
      hintRetry: `Prüfe zuerst den Weg von ${names.A}. Rechne jede Zeile selbst nach.`,
    };

    // Begründung zum ersten falschen Weg
    const bad = wrongFlaws[0];
    const badName = names[bad];
    const reasonText: Record<Flaw, string> = {
      A: `Das Zuviel von ${c.d} muss am Ende wieder dazukommen und darf nicht noch einmal abgezogen werden.`,
      Z: `Die ${y1 / 10} in ${fmt(c.y)} steht für ${fmt(y1)} und nicht für ${y1 / 10}.`,
      E: `Zum Abstand gehören beide Stücke, auch das erste von ${fmt(c.y)} bis ${fmt(c.R)}.`,
    };
    const notThis: Reason[] = avail.filter((f) => f !== bad && !isWrong(f)).map((f): Reason => [
      reasonText[f], "Das ist nicht der Fehler in diesem Weg.", `Lies den Weg von ${badName} noch einmal Zeile für Zeile. Dieser Gedanke kommt dort nicht vor.`,
    ]);
    const zwischen: Reason = ["Eine Zwischenrechnung ist falsch gerechnet.", "Jede Zeile ist für sich richtig gerechnet.", `Rechne die Zeilen von ${badName} nach. Jede Zeile stimmt für sich. Der Fehler liegt im Gedanken hinter dem Weg.`];
    const wrongs = shuffle(rng, [...notThis, zwischen, SAME_STEPS, BIG_NUMBERS]).slice(0, 3);
    const step2 = {
      ...step(
        `Warum stimmt der Weg von ${badName} nicht?`,
        [reasonChoice(rng, reasonText[bad], wrongs)],
        `Rechne den Weg von ${badName} Zeile für Zeile nach. Stimmt jede Zeile für sich?`,
        flawWhy[bad],
        [
          line(`Rechne den Weg von ${badName} Zeile für Zeile nach. Jede Zeile stimmt für sich.`),
          line(flawWhy[bad]),
          line(`Darum kommt ${fmt(wrongValue[bad])} heraus und nicht ${fmt(v)}.`),
        ],
      ),
      hintRetry: `Schau, welche Zahl ${badName} in der ersten Zeile verwendet. Passt sie zu ${task(c)}?`,
    };
    return { intro, steps: [step1, step2] };
  }
  throw new Error("geschickt-vergleich: keine Aufgabe für Stufe 3 gefunden");
}

// ---------------------------------------------------------------------------

/** Nennt ein Tipp zufällig die gesuchte Zahl (z. B. als runde Zahl im Ausgleich)? */
function tipLeaks(d: Draft): boolean {
  const hints = d.steps.flatMap((st) => [st.hint, st.hintRetry ?? ""]).join(" | ");
  const answers: number[] = [];
  const walk = (n: unknown): void => {
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (!n || typeof n !== "object") return;
    const o = n as Record<string, unknown>;
    if (o.gap === "number" && typeof o.answer === "number") answers.push(o.answer);
    for (const [k, v] of Object.entries(o)) if (k !== "mistakes") walk(v);
  };
  d.steps.forEach((st) => walk(st.content));
  return answers.some((a) => mentions(hints, a));
}

/** Erzeugt, bis das Sicherheitsnetz (guardReveals) keinen Fehlerhinweis entfernt und kein Tipp die Lösung nennt */
function stable(build: (rng: Rng) => Draft, rng: Rng): Draft {
  const count = (d: Draft) => JSON.stringify(d).split('"why"').length;
  let last = build(rng);
  for (let i = 0; i < 80; i++) {
    const draft = build(rng);
    const probe = guardReveals(structuredClone(draft));
    last = draft;
    if (count(probe) === count(draft) && !tipLeaks(draft)) return draft;
  }
  return last;
}

function wegeVergleichen(level: Level, rng: Rng): Draft {
  return stable(level === 1 ? stufe1 : level === 2 ? stufe2 : stufe3, rng);
}

export const geschicktVergleichBlocks: BlockDef[] = [
  block("kopf-wege-vergleichen", [1, 2, 3], wegeVergleichen),
];
