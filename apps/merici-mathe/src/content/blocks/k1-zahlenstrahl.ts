// Kapitel 1.4 Zahlenstrahl (Format v2: Punkt setzen, Zahl am Strich eintragen, Zuordnen …).
import type { BlockDef, Content, Level, Mistake, NumberLineSpec, Rng, Task, WorkedLine } from "../types";
import { fmt, LETTERS, multiChoice, pick, randInt, shuffle, text } from "./util-k1a";
import { fill, L, mk, numW, pointW, safe, schritte, selW, stepW, withChoice, withMatch, type Hint } from "./erkl-k1a";

type Draft = Omit<Task, "blockId" | "level" | "key">;

interface Scale {
  step: number;
  /** Beschriftung an jedem k-ten Strich */
  k: number;
}

const SCALES: Record<Level, Scale[]> = {
  1: [{ step: 1, k: 5 }, { step: 1, k: 10 }, { step: 2, k: 5 }, { step: 2, k: 10 }, { step: 5, k: 2 }, { step: 5, k: 4 }, { step: 4, k: 5 }, { step: 5, k: 5 }],
  2: [{ step: 10, k: 5 }, { step: 10, k: 10 }, { step: 20, k: 5 }, { step: 25, k: 4 }, { step: 50, k: 2 }, { step: 50, k: 4 }, { step: 20, k: 10 }, { step: 25, k: 2 }, { step: 100, k: 2 }, { step: 50, k: 5 }],
  3: [{ step: 5, k: 4 }, { step: 10, k: 5 }, { step: 25, k: 4 }, { step: 50, k: 10 }, { step: 250, k: 4 }, { step: 500, k: 4 }],
};

/**
 * Zahlenstrahl: Stufe 1/2 ab 0 (optional ab einer beschrifteten Zahl), Stufe 3 als Ausschnitt.
 * `twoLabels`: nur Anfang und Ende beschriftet (Ausschnitt auf Stufe 3).
 */
function makeLine(rng: Rng, level: Level, opts: { twoLabels?: boolean; offset?: boolean; offsetMax?: number; scales?: Scale[] } = {}): NumberLineSpec {
  const scale = pick(rng, opts.scales ?? SCALES[level]);
  if (opts.twoLabels) {
    const ticks = pick(rng, [10, 20]);
    const span = scale.step * ticks;
    const start = span * randInt(rng, 2, 30);
    return { start, end: start + span, step: scale.step, labelEvery: span };
  }
  const ticks = pick(rng, [10, 12, 15, 16, 20].filter((t) => t % scale.k === 0 && t / scale.k >= 2 && t / scale.k <= 10));
  const labelEvery = scale.step * scale.k;
  const start = level === 3 ? labelEvery * randInt(rng, 3, 40) : opts.offset && rng() < 0.5 ? labelEvery * randInt(rng, 1, opts.offsetMax ?? 4) : 0;
  return { start, end: start + scale.step * ticks, step: scale.step, labelEvery };
}

const ticksOf = (line: NumberLineSpec) => Math.round((line.end - line.start) / line.step);
const isLabeled = (line: NumberLineSpec, v: number) => (v - line.start) % line.labelEvery === 0 || v === line.end;

/** unbeschriftete Striche, paarweise mindestens `gap` Striche auseinander, aufsteigend */
function unlabeledValues(rng: Rng, line: NumberLineSpec, count: number, gap = 2): number[] {
  const candidates = shuffle(rng, Array.from({ length: ticksOf(line) - 1 }, (_, i) => line.start + (i + 1) * line.step).filter((v) => !isLabeled(line, v)));
  const chosen: number[] = [];
  for (const v of candidates) {
    if (chosen.every((c) => Math.abs(c - v) >= gap * line.step)) chosen.push(v);
    if (chosen.length === count) break;
  }
  return chosen.sort((a, b) => a - b);
}

/** nächste beschriftete Zahl */
function nearestLabel(line: NumberLineSpec, v: number): number {
  const near = line.start + Math.round((v - line.start) / line.labelEvery) * line.labelEvery;
  return Math.min(line.end, Math.max(line.start, near));
}

/** nächste beschriftete Zahl und Anzahl Schritte davon */
function countFrom(line: NumberLineSpec, v: number): string {
  const near = nearestLabel(line, v);
  const exact = Math.abs(v - near) / line.step;
  const whole = Math.floor(exact);
  const half = Math.abs(exact - whole - 0.5) < 1e-9;
  if (exact === 0) return `${fmt(v)} steht schon am beschrifteten Strich ${fmt(near)}.`;
  const distance = half ? `${whole} ganze Schritte und einen halben Schritt` : `${whole} ${whole === 1 ? "Schritt" : "Schritte"}`;
  return `Ein Schritt ist ${fmt(line.step)}. Von ${fmt(near)} aus ${distance} ${v >= near ? "weiter" : "zurück"} → ${fmt(v)}`;
}

// ---------------------------------------------------------------------------
// Erklär-Bausteine (ohne Zufall)

/** beschriftete Zahlen links und rechts von v */
function labelsAround(line: NumberLineSpec, v: number): { lo: number; hi: number } {
  const lo = line.start + Math.floor((v - line.start) / line.labelEvery) * line.labelEvery;
  return { lo, hi: Math.min(line.end, lo + line.labelEvery) };
}

/** Zeile „Schrittweite“ (immer die erste Zeile im Lösungsweg) */
function stepLine(line: NumberLineSpec): WorkedLine {
  const k = Math.round(line.labelEvery / line.step);
  const a = line.start;
  const b = line.start + line.labelEvery;
  return L("Schrittweite", `Von ${fmt(a)} bis ${fmt(b)} sind es ${fmt(line.labelEvery)}. Dazwischen liegen ${k} Schritte (Lücken von Strich zu Strich).`,
    [`${fmt(b)} − ${fmt(a)} = ${fmt(line.labelEvery)}`, `${fmt(line.labelEvery)} : ${k} = ${fmt(line.step)}`]);
}

/** Zeile „Von 40 aus 3 Schritte weiter“ mit Rechnung */
function countLine(title: string, line: NumberLineSpec, v: number, ...show: Content[]): WorkedLine {
  const near = nearestLabel(line, v);
  const exact = Math.abs(v - near) / line.step;
  const whole = Math.floor(exact);
  const half = Math.abs(exact - whole - 0.5) < 1e-9;
  if (exact === 0) return L(title, `${fmt(v)} steht genau am beschrifteten Strich ${fmt(near)}.`, null, ...show);
  const distance = half ? `${schritte(whole)} ganze Schritte und einen halben Schritt` : schritte(whole);
  const arithmetic = half ? `${fmt(near)} ${v > near ? "+" : "−"} (${whole} + 0,5) · ${fmt(line.step)} = ${fmt(v)}` : `${fmt(near)} ${v > near ? "+" : "−"} ${whole} · ${fmt(line.step)} = ${fmt(v)}`;
  return L(title, `Von ${fmt(near)} aus ${distance} ${v > near ? "weiter" : "zurück"}.`, arithmetic, ...show);
}

const COUNT_WHY = "Der beschriftete Strich ist der Start – erst der nächste Strich ist Schritt 1. Zeige beim Zählen auf jeden Strich.";
const COUNT_RULE = "Der beschriftete Strich ist der Start – erst der nächste Strich ist Schritt 1.";
const STEP_RULE = "Ein Schritt = Abstand zweier beschrifteter Zahlen : Anzahl der Schritte dazwischen.";
const DIR_RULE = "Am Zahlenstrahl werden die Zahlen nach rechts größer, nach links kleiner.";


/** typische falsche Schrittweiten: 1, 10, 100, „immer zehn Schritte“, doppelt, halb */
function wrongSteps(line: NumberLineSpec): number[] {
  const s = line.step;
  return [...new Set([1, 10, 100, line.labelEvery / 10, 2 * s, s / 2])].filter((x) => x > 0 && Number.isInteger(x) && x !== s);
}

/** Zahlenstrahl mit Bogen zwischen den ersten beiden beschrifteten Zahlen: „? Schritte“ (Bild zu „So kommst du weiter“) */
function stepPicture(line: NumberLineSpec): Content {
  return { t: "numberline", line, arrows: [{ from: line.start, to: line.start + line.labelEvery, label: "? Schritte" }] };
}

/** Fehler „falsche Schrittweite sx angenommen“ (answer: nichts davon in next) */
function stepMistake(value: number, sx: number, line: NumberLineSpec, answer: number): Mistake {
  const a = line.start;
  const b = line.start + line.labelEvery;
  const safe = a !== answer && b !== answer;
  return mk(value, `Ein Schritt ist hier nicht ${fmt(sx)}.`,
    `Vielleicht hast du so gezählt, als wäre jeder Schritt ${fmt(sx)}. Von ${fmt(a)} bis ${fmt(b)} sind es aber ${Math.round(line.labelEvery / line.step)} Schritte – mit ${fmt(sx)}er-Schritten kämst du dort nicht an.`,
    "Vielleicht hast du mit einer falschen Schrittweite gezählt.",
    { tag: "falsche Schrittweite", rule: STEP_RULE,
      next: safe ? `Zähle die Schritte von ${fmt(a)} bis ${fmt(b)} und teile den Abstand dadurch.` : "Zähle die Schritte zwischen zwei beschrifteten Zahlen und teile ihren Abstand dadurch.", nextShow: [stepPicture(line)],
      row: 0, short: `Ein Schritt ist ${fmt(line.step)}, nicht ${fmt(sx)}.` });
}

/** typische Ablesefehler für die Zahl v an einem Strich – falsche Schrittweite zuerst. row = Zeile, in der v abgelesen wird. */
function readMistakes(line: NumberLineSpec, v: number, row: number): Mistake[] {
  const s = line.step;
  const near = nearestLabel(line, v);
  const k = Math.round((v - near) / s);
  const { lo, hi } = labelsAround(line, v);
  const labeled = v === lo;
  const miss = `${COUNT_WHY} Zähle von ${fmt(near)} aus – das ist die beschriftete Zahl, die am nächsten liegt.`;
  const missNext = near !== v ? `Zähle noch einmal von ${fmt(near)} aus und zeige dabei auf jeden Strich.` : "Zähle noch einmal von der nächsten beschrifteten Zahl aus und zeige auf jeden Strich.";
  const miscount = (value: number) => mk(value, "Knapp daneben – zähle die Schritte noch einmal.", miss, `${COUNT_WHY} Zähle von der beschrifteten Zahl aus, die am nächsten liegt.`,
    { tag: "verzählt", rule: COUNT_RULE, next: missNext, row, short: `Das ist der Strich ${value > v ? "rechts" : "links"} daneben.` });
  const list: (Mistake | false)[] = [
    miscount(v + s),
    miscount(v - s),
    ...wrongSteps(line).map((sx) => near + k * sx).map((value, i) => value > 0 && value >= line.start && value <= line.end && stepMistake(value, wrongSteps(line)[i], line, v)),
    hi > lo && !labeled && mk(lo + hi - v, "Du hast von der falschen beschrifteten Zahl aus gezählt.",
      `Du hast die Schritte von ${fmt(hi)} aus gezählt, aber zu ${fmt(lo)} dazugerechnet.`,
      "Du hast die Schritte von der einen beschrifteten Zahl aus gezählt, aber zur anderen dazugerechnet.",
      { tag: "vom falschen Ende", rule: DIR_RULE, next: `Zähle von ${fmt(lo)} aus nach rechts – oder von ${fmt(hi)} aus zurück.`, row,
        short: `Von ${fmt(lo)} aus nach rechts zählen – oder von ${fmt(hi)} zurück.` }),
    k !== 0 && near > 0 && mk(Math.abs(k), "Das ist nur die Anzahl der Schritte, nicht die Zahl am Strich.",
      `Die Schritte ab ${fmt(near)} zu zählen ist ein guter Zwischenschritt. Gesucht ist aber die Zahl, die dort steht.`,
      "Die Schritte zu zählen ist ein guter Zwischenschritt. Gesucht ist aber die Zahl, die dort steht.",
      { tag: "nur Schritte gezählt", rule: "Zahl am Strich = beschriftete Zahl ± Schritte · Schrittweite.", next: `Rechne von ${fmt(near)} aus mit der Schrittweite weiter.`, row,
        short: `${schritte(Math.abs(k))} ab ${fmt(near)} – das ist noch nicht die Zahl.` }),
  ];
  return list.filter((item): item is Mistake => !!item);
}

/** typische falsche Lagen beim Punkt-Setzen (Werte auf Strichen) – falsche Schrittweite zuerst. row = Zeile „Schritte zählen“. */
function placeMistakes(line: NumberLineSpec, v: number, row: number): Mistake[] {
  const s = line.step;
  const { lo, hi } = labelsAround(line, v);
  const labeled = v === lo;
  const near = nearestLabel(line, v);
  const onLine = (x: number) => x >= line.start && x <= line.end && x !== v;
  const miss = near !== v ? `${COUNT_WHY}${s > 1 ? ` Ein Schritt ist hier ${fmt(s)}.` : ""} Zähle von ${fmt(near)} aus, der beschrifteten Zahl, die am nächsten liegt.`
    : "Die Zahl steht schon an einem beschrifteten Strich – dort gehört der Punkt genau hin.";
  const missNext = near !== v ? `Starte bei ${fmt(near)} und zähle die Striche mit dem Finger.` : "Such die Zahl unter den beschrifteten Strichen.";
  const miscount = (x: number, message: string) => mk(x, message, miss, `${COUNT_WHY} Zähle von der beschrifteten Zahl aus, die am nächsten liegt.`,
    { tag: "verzählt", rule: COUNT_RULE, next: missNext, row, short: `Du bist ${Math.abs(x - v) / s === 1 ? "einen Strich" : `${Math.abs(x - v) / s} Striche`} zu weit ${x > v ? "rechts" : "links"}.` });
  const list: (Mistake | false)[] = [
    miscount(v + s, "Knapp daneben – zähle die Schritte noch einmal."),
    miscount(v - s, "Knapp daneben – zähle die Schritte noch einmal."),
    // falsche Schrittweite sx: so viele Striche, als wäre jeder Strich sx wert
    ...wrongSteps(line).map((sx) => {
      const strokes = (v - near) / sx;
      return Number.isInteger(strokes) && strokes !== 0 && stepMistake(near + strokes * s, sx, line, v);
    }),
    near !== v && mk(2 * near - v, "Du hast in die falsche Richtung gezählt.",
      `Die Zahl ist ${v > near ? "größer" : "kleiner"} als ${fmt(near)}, liegt am Zahlenstrahl also ${v > near ? "rechts" : "links"} davon. Du bist von ${fmt(near)} aus in die andere Richtung gegangen.`,
      { tag: "falsche Richtung", rule: DIR_RULE, next: `Ist die Zahl größer oder kleiner als ${fmt(near)}? Danach richtet sich die Richtung.`, row,
        short: `Die Zahl ist ${v > near ? "größer" : "kleiner"} als ${fmt(near)} – also ${v > near ? "rechts" : "links"} davon.` }),
    hi > lo && !labeled && mk(lo + hi - v, "Du hast vom falschen Ende aus gezählt.",
      `Du hast die Schritte von ${fmt(hi)} aus nach links gezählt, obwohl du von ${fmt(lo)} aus nach rechts zählen wolltest.`,
      { tag: "vom falschen Ende", rule: DIR_RULE, next: "Entscheide zuerst, von welcher beschrifteten Zahl aus du zählst – und in welche Richtung.", row,
        short: `Von ${fmt(lo)} aus nach rechts zählen – nicht von ${fmt(hi)} aus.` }),
  ];
  const out = list.filter((item, i): item is Mistake => !!item && onLine(item.value) && list.findIndex((o) => !!o && o.value === item.value) === i);
  // falls es wenige sind (beschriftete Zahl, Rand des Strahls): zwei Striche daneben
  return fill(v, out, [2, -2, 3, -3].map((off) => v + off * s).filter(onLine).map((x) => miscount(x, "Daneben – zähle die Schritte noch einmal.")));
}

/** „A = 40 + 2 · 5 = 50“ bzw. „A = 40“ (beschriftet) */
function whereCalc(line: NumberLineSpec, v: number, name: string): string {
  const near = nearestLabel(line, v);
  const exact = Math.abs(v - near) / line.step;
  const whole = Math.floor(exact);
  const half = Math.abs(exact - whole - 0.5) < 1e-9;
  if (exact === 0) return `${name} = ${fmt(v)} (beschrifteter Strich)`;
  const distance = half ? `(${whole} + 0,5)` : String(whole);
  return `${name} = ${fmt(near)} ${v > near ? "+" : "−"} ${distance} · ${fmt(line.step)} = ${fmt(v)}`;
}

/** Zahlenstrahl ohne Lücken mit markierten Werten */
function markedLine(line: NumberLineSpec, marks: { value: number; label: string }[], extra: Partial<Extract<Content, { t: "numberline" }>> = {}): Content {
  return { t: "numberline", line, marks, ...extra };
}

/** nächster Denkschritt: Anzahl der Lücken zwischen zwei beschrifteten Zahlen */
const stepHint = (line: NumberLineSpec) =>
  `Zwischen zwei beschrifteten Zahlen liegen ${line.labelEvery}. Wie viele Lücken sind das?`;

// ---------------------------------------------------------------------------
// zstrahl-ablesen

function ablesen(level: Level, rng: Rng): Draft {
  const line = level === 3 ? makeLine(rng, 3, { twoLabels: true }) : makeLine(rng, level);
  const values = unlabeledValues(rng, line, level === 1 ? 2 : 3);
  return {
    steps: [{
      ...stepW(
        "Welche Zahlen gehören zu den Buchstaben? Trage sie unter dem Zahlenstrahl ein.",
        [{ t: "numberline", line, labelGaps: values.map((v, i) => ({ value: v, label: LETTERS[i], gap: numW(v, readMistakes(line, v, 1 + i), {}, values.filter((u) => u !== v)) })) }],
        stepHint(line),
        values.map((v, i) => `${LETTERS[i]}: ${countFrom(line, v)}`).join(" · "),
        [
          stepLine(line),
          ...values.map((v, i) => countLine(`${LETTERS[i]} ablesen`, line, v)),
          L("Kontrolle", "Alle Zahlen am Strahl: Sie werden nach rechts größer.", null, markedLine(line, values.map((v, i) => ({ value: v, label: `${LETTERS[i]} = ${fmt(v)}` })))),
        ],
      ),
      hintRetry: `Von ${fmt(line.start)} bis ${fmt(line.start + line.labelEvery)} sind es ${fmt(line.labelEvery)}, dazwischen liegen ${Math.round(line.labelEvery / line.step)} Lücken. Teile ${fmt(line.labelEvery)} durch ${Math.round(line.labelEvery / line.step)}.`,
    }],
  };
}

// ---------------------------------------------------------------------------
// zstrahl-eintragen

/** Stufe 3: Die Zahl liegt genau zwischen zwei Strichen – die Nachbarstriche sind die typische falsche Lage. */
function halfMistakes(line: NumberLineSpec, v: number): Mistake[] {
  const half = line.step / 2;
  return [v - half, v + half].map((x) => mk(x, "Die Zahl liegt genau zwischen zwei Strichen – nicht auf einem Strich.",
    `Die gesuchte Zahl ist einen halben Schritt (${fmt(half)}) von deinem Strich ${fmt(x)} entfernt. Der Punkt gehört genau in die Mitte zwischen zwei Striche.`,
    { tag: "halber Schritt", rule: `Ein halber Schritt ist ${fmt(half)}: Der Punkt kann auch zwischen zwei Strichen sitzen.`,
      next: "Rechne aus, wie viele halbe Schritte die Zahl von der beschrifteten Zahl entfernt ist.", row: 2,
      short: `Der Strich ${fmt(x)} ist einen halben Schritt zu weit ${x < v ? "links" : "rechts"}.` }));
}

function eintragen(level: Level, rng: Rng): Draft {
  const line = level === 3
    ? makeLine(rng, 3, { twoLabels: true, scales: SCALES[3].filter((scale) => scale.step % 2 === 0) })
    : makeLine(rng, level, { offset: true, offsetMax: 6 });
  let value: number;
  if (level === 1) {
    value = line.start + line.step * randInt(rng, 1, ticksOf(line) - 1);
  } else if (level === 3) {
    value = line.start + line.step * (randInt(rng, 0, ticksOf(line) - 1) + 0.5);
  } else {
    [value] = unlabeledValues(rng, line, 1);
  }
  const { lo, hi } = labelsAround(line, value);
  const labeled = isLabeled(line, value);
  const near = nearestLabel(line, value);
  const raw = Math.abs(value - near) / line.step;
  const midStep = Math.abs(raw - Math.round(raw)) > 1e-9;
  const gaps = Math.round(line.labelEvery / line.step);
  const retry = labeled
    ? undefined
    : midStep
      ? `Von ${fmt(line.start)} bis ${fmt(line.end)} liegen ${gaps} Lücken: ${fmt(line.labelEvery)} : ${gaps} = ${fmt(line.step)}. Wie viele Schritte sind es dann bis zu deiner Zahl?`
      : `Am nächsten liegt ${fmt(near)}. Zähle von dort in Schritten von ${fmt(line.step)} ${value < near ? "rückwärts " : ""}bis ${fmt(value)}.`;
  return {
    steps: [{
      ...stepW(
        `Markiere die Zahl ${fmt(value)} am Zahlenstrahl.`,
        [{ t: "numberline", line, point: { ...pointW(value, line, [...placeMistakes(line, value, isLabeled(line, value) ? 1 : 2), ...(level === 3 ? halfMistakes(line, value) : [])]), ...(level === 3 ? { snap: line.step / 2 } : {}) } }],
        `Suche die beschriftete Zahl, die ${fmt(value)} am nächsten liegt, und zähle dann in Schritten weiter.`,
        countFrom(line, value),
        [
          stepLine(line),
          ...(isLabeled(line, value)
            ? [L("Beschriftet", `${fmt(value)} steht schon am Strahl: Markiere genau diesen beschrifteten Strich.`, null, markedLine(line, [{ value, label: fmt(value) }]))]
            : [
              L("Startzahl wählen", `${fmt(value)} liegt zwischen den beschrifteten Zahlen ${fmt(lo)} und ${fmt(hi)}. ${value - lo === hi - value ? `Beide sind gleich weit weg – hier zählen wir von ${fmt(nearestLabel(line, value))} aus.` : `Am nächsten liegt ${fmt(nearestLabel(line, value))}.`}`,
                `${fmt(lo)} < ${fmt(value)} < ${fmt(hi)}`),
              countLine("Schritte zählen", line, value, markedLine(line, [{ value, label: fmt(value) }])),
            ]),
        ],
      ),
      ...(retry ? { hintRetry: retry } : {}),
    }],
  };
}

// ---------------------------------------------------------------------------
// zstrahl-einteilung-erkennen

const ERKENNEN_SCALES: Record<Level, Scale[]> = {
  1: [{ step: 1, k: 5 }, { step: 1, k: 10 }, { step: 2, k: 5 }, { step: 2, k: 10 }, { step: 1, k: 4 }, { step: 2, k: 4 }, { step: 4, k: 5 }, { step: 5, k: 4 }, { step: 5, k: 2 }, { step: 4, k: 4 }],
  2: [{ step: 5, k: 4 }, { step: 5, k: 10 }, { step: 10, k: 5 }, { step: 10, k: 10 }, { step: 25, k: 4 }, { step: 25, k: 2 }, { step: 20, k: 5 }, { step: 20, k: 10 }, { step: 50, k: 2 }, { step: 50, k: 4 }, { step: 4, k: 5 }],
  3: [{ step: 50, k: 4 }, { step: 50, k: 10 }, { step: 250, k: 4 }, { step: 250, k: 2 }, { step: 25, k: 4 }, { step: 500, k: 5 }, { step: 100, k: 5 }, { step: 100, k: 10 }, { step: 200, k: 5 }, { step: 500, k: 2 }, { step: 1000, k: 4 }, { step: 250, k: 10 }],
};

function einteilungErkennen(level: Level, rng: Rng): Draft {
  const line = makeLine(rng, level, { offset: true, offsetMax: 8, scales: ERKENNEN_SCALES[level] });
  const k = line.labelEvery / line.step;
  const perStroke = line.labelEvery / (k + 1);
  const a = line.start;
  const b = line.start + line.labelEvery;
  const divide = safe(line.step, `Teile den Abstand ${fmt(line.labelEvery)} durch die Anzahl der Schritte.`, "Teile den Abstand zweier beschrifteter Zahlen durch die Anzahl der Schritte dazwischen.");
  const LUECKEN = "Es gibt immer einen Strich mehr als Lücken – gezählt werden die Lücken.";
  const pic = [stepPicture(line)];
  const d = (tag: string, rule: string, next: string, row: number, short: string) => ({ tag, rule, next, nextShow: pic, row, short });
  const countNext = safe(line.step, `Zähle die Lücken von ${fmt(a)} bis ${fmt(b)} und teile dann.`, "Zähle die Lücken zwischen zwei beschrifteten Zahlen und teile dann.");
  return {
    steps: [{
      ...stepW(
      "Wie groß ist der Abstand von einem Strich zum nächsten?",
      [{ t: "numberline", line }, text("Ein Schritt = ", numW(line.step, fill(line.step, [
        mk(k, "Das ist die Anzahl der Schritte – gesucht ist, wie groß ein Schritt ist.",
          `Du hast richtig gezählt, wie viele Schritte zwischen ${fmt(a)} und ${fmt(b)} liegen. Gesucht ist aber der Wert eines Schrittes.`,
          "Du hast richtig gezählt, wie viele Schritte zwischen zwei beschrifteten Zahlen liegen. Gesucht ist aber der Wert eines Schrittes.",
          d("nicht geteilt", STEP_RULE, divide, 2, `${k} ist die Anzahl der Schritte – jetzt noch ${fmt(line.labelEvery)} : ${k}.`)),
        mk(line.labelEvery, "Das ist der Abstand zweier beschrifteter Zahlen. Wie viele Schritte liegen dazwischen?",
          `Von ${fmt(a)} bis ${fmt(b)} sind es ${fmt(line.labelEvery)} – das ist der Abstand zwischen zwei beschrifteten Zahlen, nicht zwischen zwei Strichen. Dazwischen liegen mehrere kleine Schritte.`,
          "Das ist der Abstand zwischen zwei beschrifteten Zahlen, nicht zwischen zwei Strichen. Dazwischen liegen mehrere kleine Schritte.",
          d("großer Abstand", STEP_RULE, divide, 1, `Das ist der Abstand bis zur nächsten beschrifteten Zahl – dazwischen liegen ${k} Schritte.`)),
        Number.isInteger(perStroke) && mk(perStroke, "Zähle die Abstände zwischen den Strichen, nicht die Striche selbst.",
          `Du hast die Striche von ${fmt(a)} bis ${fmt(b)} gezählt – beide Randstriche mit.`,
          "Du hast die Striche gezählt – beide Randstriche mit.",
          d("Striche gezählt", LUECKEN, countNext, 1, `Es sind ${k + 1} Striche, aber nur ${k} Lücken.`)),
        k > 1 && Number.isInteger(line.labelEvery / (k - 1)) && mk(line.labelEvery / (k - 1), "Zähle die Schritte, nicht nur die Striche dazwischen.",
          `Du hast nur die Striche zwischen ${fmt(a)} und ${fmt(b)} gezählt. Die Lücken sind einer mehr als diese Striche.`,
          "Du hast nur die unbeschrifteten Striche gezählt. Die Lücken sind einer mehr als diese Striche.",
          d("Striche dazwischen", LUECKEN, countNext, 1, `Dazwischen sind ${k - 1} Striche, aber ${k} Lücken.`)),
        k !== 10 && Number.isInteger(line.labelEvery / 10) && mk(line.labelEvery / 10, "Hier liegen nicht zehn Schritte zwischen den beschrifteten Zahlen.",
          `Du hast ${fmt(line.labelEvery)} durch zehn geteilt, als lägen zwischen ${fmt(a)} und ${fmt(b)} immer zehn Schritte.`,
          "Du hast durch zehn geteilt, als lägen zwischen zwei beschrifteten Zahlen immer zehn Schritte.",
          d("immer zehn", STEP_RULE, "Zähle die Schritte auf diesem Zahlenstrahl genau nach.", 1, `Hier sind es ${k} Schritte, nicht 10.`)),
        mk(k + 1, "Das ist die Anzahl der Striche – gesucht ist, wie groß ein Schritt ist.",
          `Du hast die Striche von ${fmt(a)} bis ${fmt(b)} gezählt. Gesucht ist aber der Wert, um den es von einem Strich zum nächsten weitergeht.`,
          "Du hast die Striche gezählt. Gesucht ist aber der Wert, um den es von einem Strich zum nächsten weitergeht.",
          d("Anzahl statt Wert", STEP_RULE, divide, 2, "Das ist eine Anzahl – gesucht ist der Wert eines Schritts.")),
        k > 2 && mk(k - 1, "Das ist die Anzahl der Striche dazwischen – gesucht ist, wie groß ein Schritt ist.",
          `Du hast die unbeschrifteten Striche zwischen ${fmt(a)} und ${fmt(b)} gezählt. Gesucht ist aber der Wert, um den es von einem Strich zum nächsten weitergeht.`,
          "Du hast die unbeschrifteten Striche gezählt. Gesucht ist aber der Wert, um den es von einem Strich zum nächsten weitergeht.",
          d("Anzahl statt Wert", STEP_RULE, divide, 2, "Das ist eine Anzahl – gesucht ist der Wert eines Schritts.")),
        a !== 0 && Number.isInteger(b / k) && mk(b / k, "Teile den Abstand, nicht die beschriftete Zahl.",
          `Du hast ${fmt(b)} durch die Anzahl der Schritte geteilt. Die Schritte verteilen aber nur den Weg von ${fmt(a)} bis ${fmt(b)}.`,
          "Du hast die beschriftete Zahl selbst durch die Anzahl der Schritte geteilt. Die Schritte verteilen aber nur den Weg zwischen zwei beschrifteten Zahlen.",
          d("Zahl geteilt", STEP_RULE, safe(line.step, `Rechne zuerst ${fmt(b)} − ${fmt(a)} und teile dann.`, "Rechne zuerst den Unterschied der beiden beschrifteten Zahlen aus und teile dann."), 0, `Erst ${fmt(b)} − ${fmt(a)} rechnen, dann teilen.`)),
        mk(1, "Nicht jeder Zahlenstrahl geht in Einerschritten. Schau auf die beschrifteten Zahlen.",
          `Zähle von ${fmt(a)} aus in Einerschritten: Kommst du nach so vielen Schritten wirklich bei ${fmt(b)} an? Wenn nicht, ist ein Schritt größer als 1.`,
          "Zähle in Einerschritten von einer beschrifteten Zahl zur nächsten: Kommst du dort wirklich an? Wenn nicht, ist ein Schritt größer als 1.",
          d("Einerschritte", STEP_RULE, divide, 0, `Mit Einerschritten kommst du nicht von ${fmt(a)} bis ${fmt(b)}.`)),
      ], [
        mk(2 * line.step, "Du bist immer zwei Striche auf einmal gegangen.",
          "Zähle wirklich jeden Strich: Zu jeder Lücke zwischen zwei Strichen gehört ein Schritt.",
          "Zähle wirklich jeden Strich – zu jeder Lücke gehört ein Schritt.",
          d("Striche übersprungen", LUECKEN, countNext, 1, `Es sind ${k} Lücken – jede einzeln zählen.`)),
      ])))],
      `Wie viele Schritte liegen zwischen ${fmt(line.start)} und ${fmt(line.start + line.labelEvery)}?`,
      `Von ${fmt(line.start)} bis ${fmt(line.start + line.labelEvery)} sind es ${k} Schritte: ${fmt(line.labelEvery)} : ${k} = ${fmt(line.step)}`,
      [
        L("Abstand", `Nimm zwei benachbarte beschriftete Zahlen: ${fmt(a)} und ${fmt(b)}.`, `${fmt(b)} − ${fmt(a)} = ${fmt(line.labelEvery)}`),
        L("Schritte zählen", `Zähle die Lücken von Strich zu Strich von ${fmt(a)} bis ${fmt(b)}: Es sind ${k}.`, null, { t: "numberline", line, arrows: [{ from: a, to: b, label: `${k} Schritte` }] }),
        L("Teilen", "Der Abstand verteilt sich gleichmäßig auf die Schritte.", `${fmt(line.labelEvery)} : ${k} = ${fmt(line.step)}`),
        L("Probe", `Von ${fmt(a)} aus ${k}-mal ${fmt(line.step)} weiter ergibt ${fmt(b)}.`, `${fmt(a)} + ${k} · ${fmt(line.step)} = ${fmt(b)}`),
      ],
      ),
      hintRetry: `Von ${fmt(a)} bis ${fmt(b)} liegen ${k} Lücken. Rechne ${fmt(line.labelEvery)} : ${k}.`,
    }],
  };
}

// ---------------------------------------------------------------------------
// zstrahl-einteilung-waehlen

function einteilungWaehlen(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 200; attempt++) {
    const krumm = level === 3 && rng() < 0.5;
    const ausschnitt = level === 3 && !krumm;
    // Remove scales that cannot be optimal in this level's number range.
    // For L1, 10 can never beat 5 when at least three distinct values lie ≤20.
    const options = level === 1 ? [1, 2, 5] : ausschnitt ? [1, 2, 5, 10] : krumm ? [5, 10, 25, 50] : [5, 10, 20, 25, 50];
    const boxes = pick(rng, level === 1 ? [3, 4, 5, 6, 8, 10, 12, 15, 20] : level === 2 ? [4, 5, 6, 8, 10, 12, 15, 20] : [10, 12, 15, 20]);
    const unit = pick(rng, options);
    const start = ausschnitt ? 100 * randInt(rng, 2, 99) : 0;
    const count = randInt(rng, 3, 4);
    const largestAllowed = level === 1 ? 20 : level === 2 ? 200 : Number.POSITIVE_INFINITY;
    const maxOffset = Math.min(unit * boxes, largestAllowed - start);
    if (maxOffset < unit) continue;
    const values = new Set<number>();
    for (let i = 0; i < 30 && values.size < count; i++) {
      const offset = unit * randInt(rng, 1, Math.floor(maxOffset / unit));
      if (krumm && offset % 50 === 0) continue;
      values.add(start + offset);
    }
    const list = [...values].sort((a, b) => a - b);
    if (list.length < count) continue;
    const offsets = list.map((v) => v - start);
    const fits = options.filter((s) => offsets.every((o) => o % s === 0) && Math.max(...offsets) <= s * boxes);
    if (!fits.length || fits[0] !== unit) continue;
    // mindestens eine kleinere Einteilung scheitert am Platz (sonst wäre die Aufgabe zu leicht)
    const smaller = options.filter((s) => s < unit);
    const reason = smaller.map((s) => (offsets.every((o) => o % s === 0) ? `mit ${s} bräuchtest du ${Math.max(...offsets) / s} Kästchen` : `mit ${s} fallen nicht alle Zahlen auf einen Strich`)).pop();
    const lead = ausschnitt
      ? `Diese Zahlen sollen auf einen Zahlenstrahl, der bei ${fmt(start)} beginnt: ${list.map(fmt).join(", ")}. Du hast ${boxes} Kästchen Platz.`
      : `Diese Zahlen sollen auf einen Zahlenstrahl ab 0: ${list.map(fmt).join(", ")}. Du hast ${boxes} Kästchen Platz.`;
    const maxOff = Math.max(...offsets);
    const maxVal = start + maxOff;
    const status = (s: number) => {
      const bad = list.find((v) => (v - start) % s !== 0);
      if (bad !== undefined) return { kind: "strich" as const, bad };
      const need = maxOff / s;
      return need > boxes ? { kind: "lang" as const, need } : { kind: "passt" as const, need };
    };
    const hints = options.map((s, o) => {
      if (s === unit) return null;
      const st = status(s);
      if (st.kind === "strich") {
        return {
          option: o,
          message: `Mit ${s} pro Kästchen liegt ${fmt(st.bad)} nicht genau auf einem Strich.`,
          why: `Bei ${s} pro Kästchen haben die Striche die Werte ${fmt(start)}, ${fmt(start + s)}, ${fmt(start + 2 * s)} und so weiter – immer ${s} mehr. ${fmt(st.bad)} liegt zwischen zwei Strichen, weil ${fmt(st.bad - start)} nicht in ${s}er-Schritten erreicht wird.`,
          tag: "nicht auf Strich", rule: "Alle Zahlen müssen genau auf einem Strich liegen.",
          next: "Wähle eine Einteilung, bei der alle Zahlen genau auf einem Strich landen.", row: 1,
          short: `Mit ${s} liegt ${fmt(st.bad)} zwischen zwei Strichen.`,
        };
      }
      if (st.kind === "lang") {
        return {
          option: o,
          message: `Mit ${s} pro Kästchen bräuchtest du ${st.need} Kästchen – du hast nur ${boxes}.`,
          why: `Die größte Zahl ${fmt(maxVal)} liegt ${fmt(maxOff)} vom Anfang ${fmt(start)} entfernt. Bei ${s} pro Kästchen sind das ${fmt(maxOff)} : ${s} = ${st.need} Kästchen – mehr Platz, als du hast.`,
          tag: "zu wenig Platz", rule: "Die größte Zahl muss noch auf das Papier passen.",
          next: "Probiere eine größere Einteilung.", row: 1, short: `Mit ${s} bräuchtest du ${st.need} Kästchen – zu viele.`,
        };
      }
      return {
        option: o,
        message: "Das passt, aber der Platz wird nicht gut genutzt.",
        why: `Mit ${s} pro Kästchen braucht die größte Zahl nur ${st.need} von ${boxes} Kästchen – der Zahlenstrahl wird kurz und die Zahlen liegen eng beieinander.`,
        tag: "Platz verschenkt", rule: "Nimm die kleinste Einteilung, bei der alles passt.",
        next: "Gibt es eine kleinere Einteilung, bei der trotzdem alles passt?", row: 2, short: `Mit ${s} bleiben viele Kästchen leer.`,
      };
    });
    const table: Content = {
      t: "table",
      head: [["1 Kästchen ="], ["alle auf einem Strich?"], ["Kästchen bis zur größten Zahl"]],
      rows: options.map((s) => {
        const st = status(s);
        return [[String(s)], [st.kind === "strich" ? `nein (${fmt(st.bad)})` : "ja"], [st.kind === "strich" ? "–" : `${st.need}${st.kind === "lang" ? " – zu viele" : ""}`]];
      }),
    };
    return {
      intro: [text(lead)],
      steps: [{
        ...stepW(
          "Wähle die Einteilung: Alle Zahlen sollen genau auf einem Kästchenstrich liegen, und der Platz soll möglichst gut genutzt werden.",
          [text("1 Kästchen = ", selW(options.map(String), options.indexOf(unit), hints), " Einheiten")],
          `Beginne mit der kleinsten Einteilung. Liegen ${list.map(fmt).join(", ")} auf Strichen und passen aufs Papier?`,
          `Mit ${unit} pro Kästchen braucht die größte Zahl ${Math.max(...offsets) / unit} Kästchen – das passt.${reason ? " " + reason.charAt(0).toUpperCase() + reason.slice(1) + "." : ""}`,
          [
            L("Größte Zahl", `Die größte Zahl ist ${fmt(maxVal)}. Sie muss auf ${boxes} Kästchen passen.`, start ? `${fmt(maxVal)} − ${fmt(start)} = ${fmt(maxOff)}` : null),
            L("Einteilungen prüfen", "Liegen alle Zahlen genau auf einem Strich? Wie viele Kästchen braucht die größte Zahl?", null, table),
            L("Auswählen", `Die kleinste Einteilung, bei der alles passt, ist **${unit}** – so wird der Platz am besten genutzt.`, `${fmt(maxOff)} : ${unit} = ${maxOff / unit} von ${boxes} Kästchen`),
          ],
        ),
        hintRetry: `Die größte Zahl ${fmt(maxVal)} liegt ${fmt(maxOff)} vom Anfang entfernt und muss in ${boxes} Kästchen passen. Prüfe, ob alle Zahlen auf Strichen liegen.`,
      }],
    };
  }
  return einteilungWaehlen(1, rng);
}

// ---------------------------------------------------------------------------
// zstrahl-buchstabe-zuordnen

function buchstabeZuordnen(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 3 : level === 2 ? 5 : 4;
  let line = makeLine(rng, level);
  let values = unlabeledValues(rng, line, count, level === 3 ? 1 : 2);
  for (let i = 0; i < 20 && values.length < count; i++) {
    line = makeLine(rng, level);
    values = unlabeledValues(rng, line, count, level === 3 ? 1 : 2);
  }
  const letters = LETTERS.slice(0, values.length);
  const left = shuffle(rng, values);
  const node: Content = { t: "match", left: left.map(fmt), right: letters, answer: left.map((v) => values.indexOf(v)) };
  // typische Fehler: falsche Schrittweite (dann liest man bei einem Buchstaben eine andere der Zahlen), Nachbarbuchstabe
  const stepPairs = values.flatMap((u, j) => {
    const near = nearestLabel(line, u);
    const k = Math.round((u - near) / line.step);
    return wrongSteps(line).map((sx) => {
      const x = near + k * sx;
      const i = left.indexOf(x);
      return i >= 0 && x !== u ? {
        left: i, right: j,
        message: `Ein Schritt ist hier nicht ${fmt(sx)}.`,
        why: `Vielleicht hast du mit ${fmt(sx)}er-Schritten gezählt – die Schrittweite ist hier eine andere.`,
        tag: "falsche Schrittweite", rule: STEP_RULE, next: "Zähle die Schritte zwischen zwei beschrifteten Zahlen und teile ihren Abstand dadurch.", nextShow: [stepPicture(line)],
        row: 0, short: `Ein Schritt ist ${fmt(line.step)}, nicht ${fmt(sx)}.`,
      } : null;
    }).filter((p): p is NonNullable<typeof p> => !!p);
  });
  const pairs = [...stepPairs, ...left.flatMap((v, i) => {
    const j = values.indexOf(v);
    return [j - 1, j + 1].filter((n) => n >= 0 && n < values.length).map((n) => ({
      left: i,
      right: n,
      message: `${fmt(v)} liegt nicht bei ${letters[n]}.`,
      why: `Bei ${letters[n]} steht eine andere Zahl.`,
      tag: "Nachbarbuchstabe", rule: COUNT_RULE,
      next: `Zähle die Schritte von der nächsten beschrifteten Zahl bis ${letters[n]} und rechne mit der Schrittweite nach.`,
      row: 1 + n, short: `Bei ${letters[n]} steht ${fmt(values[n])}.`,
    }));
  })];
  return {
    steps: [{
      ...stepW(
        "Welcher Buchstabe markiert welche Zahl? Ordne zu.",
        [
          { t: "numberline", line, marks: values.map((v, i) => ({ value: v, label: letters[i] })) },
          withMatch(node, pairs),
        ],
        stepHint(line),
        values.map((v, i) => `${letters[i]} = ${fmt(v)}`).join(" · "),
        [
          stepLine(line),
          ...values.map((v, i) => countLine(`${letters[i]} ablesen`, line, v)),
          L("Am Strahl", "Alle Buchstaben mit ihren Zahlen.", null, markedLine(line, values.map((v, i) => ({ value: v, label: `${letters[i]} = ${fmt(v)}` })))),
        ],
      ),
      hintRetry: `Von ${fmt(line.start)} bis ${fmt(line.start + line.labelEvery)} sind es ${fmt(line.labelEvery)}, dazwischen liegen ${Math.round(line.labelEvery / line.step)} Lücken. Teile ${fmt(line.labelEvery)} durch ${Math.round(line.labelEvery / line.step)}, dann ordnest du ${letters[0]} der passenden Zahl zu.`,
    }],
  };
}

// ---------------------------------------------------------------------------
// zstrahl-abstand

function abstand(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const line = makeLine(rng, 3);
    const ticks = ticksOf(line);
    const mIndex = randInt(rng, 4, ticks - 4);
    const m = line.start + mIndex * line.step;
    const d = line.step * randInt(rng, 2, Math.min(mIndex, ticks - mIndex));
    const strokesWhy = `Der Abstand ${fmt(d)} ist ein Unterschied in Zahlen, nicht in Strichen.`;
    const RULE_ABST = "Der Abstand ist ein Unterschied in Zahlen, nicht in Strichen.";
    const side = (left: boolean) => ({
      strokes: { tag: "Striche statt Zahlen", rule: RULE_ABST, next: `Rechne vom Wert von M aus mit ${fmt(d)}.`, row: left ? 2 : 3,
        short: `Rechne ${fmt(m)} ${left ? "−" : "+"} ${fmt(d)}.` },
      dir: { tag: "falsche Richtung", rule: DIR_RULE, next: `Ist die Zahl ${left ? "links" : "rechts"} von M größer oder kleiner als M?`, row: left ? 2 : 3,
        short: `${left ? "Links von M wird abgezogen" : "Rechts von M wird addiert"}.` },
      only: { tag: "nur der Abstand", rule: "Gesucht ist die Zahl, nicht der Abstand.", next: `Gehe von M aus um ${fmt(d)} nach ${left ? "links" : "rechts"}.`, row: left ? 2 : 3,
        short: `${fmt(d)} ist nur der Abstand zu M.` },
    });
    return {
      steps: [{
        ...stepW(
        `Welche beiden Zahlen haben von M den Abstand ${fmt(d)}?`,
        [
          { t: "numberline", line, marks: [{ value: m, label: "M" }] },
          text("M = ", numW(m, readMistakes(line, m, 1))),
          text(
            "links von M: ",
            numW(m - d, [
              mk(m - d / line.step, "Der Abstand ist in Zahlen gemeint, nicht in Strichen.",
                `Du hast nur ${fmt(d / line.step)} abgezogen – so viele Striche sind es bis zur gesuchten Zahl. ${strokesWhy}`, side(true).strokes),
              m - d * line.step >= line.start && mk(m - d * line.step, "Du bist so viele Striche gegangen, wie der Abstand groß ist.",
                `Du bist ${fmt(d)} Striche nach links gegangen. Ein Strich ist aber ${fmt(line.step)}. ${strokesWhy}`, side(true).strokes),
              mk(m + d, "Links von M liegen die kleineren Zahlen.",
                "Am Zahlenstrahl werden die Zahlen nach rechts größer. Du hast addiert statt abgezogen.", side(true).dir),
              mk(d, "Das ist nur der Abstand – gesucht ist die Zahl.",
                `${fmt(d)} ist der Abstand, also wie weit die Zahl von M weg ist. Gesucht ist die Zahl selbst.`, side(true).only),
            ], {}, [m]),
            "   rechts von M: ",
            numW(m + d, [
              mk(m + d / line.step, "Der Abstand ist in Zahlen gemeint, nicht in Strichen.",
                `Du hast nur ${fmt(d / line.step)} addiert – so viele Striche sind es bis zur gesuchten Zahl. ${strokesWhy}`, side(false).strokes),
              m + d * line.step <= line.end && mk(m + d * line.step, "Du bist so viele Striche gegangen, wie der Abstand groß ist.",
                `Du bist ${fmt(d)} Striche nach rechts gegangen. Ein Strich ist aber ${fmt(line.step)}. ${strokesWhy}`, side(false).strokes),
              mk(m - d, "Rechts von M liegen die größeren Zahlen.",
                "Am Zahlenstrahl werden die Zahlen nach rechts größer. Du hast abgezogen statt addiert.", side(false).dir),
              mk(d, "Das ist nur der Abstand – gesucht ist die Zahl.",
                `${fmt(d)} ist der Abstand, also wie weit die Zahl von M weg ist. Gesucht ist die Zahl selbst.`, side(false).only),
            ], {}, [m]),
          ),
        ],
        `Lies M ab. Wie viel ist ${fmt(d)} weniger als M?`,
        `M = ${fmt(m)}: ${fmt(m)} − ${fmt(d)} = ${fmt(m - d)} und ${fmt(m)} + ${fmt(d)} = ${fmt(m + d)}`,
        [
          stepLine(line),
          countLine("M ablesen", line, m),
          L("Links von M", "Links liegt die kleinere Zahl: abziehen.", `${fmt(m)} − ${fmt(d)} = ${fmt(m - d)}`),
          L("Rechts von M", "Rechts liegt die größere Zahl: addieren.", `${fmt(m)} + ${fmt(d)} = ${fmt(m + d)}`,
            markedLine(line, [{ value: m - d, label: fmt(m - d) }, { value: m, label: "M" }, { value: m + d, label: fmt(m + d) }], { arrows: [{ from: m, to: m - d, label: `−${fmt(d)}` }, { from: m, to: m + d, label: `+${fmt(d)}` }] })),
        ],
      ),
      hintRetry: `Ein Schritt am Zahlenstrahl ist ${fmt(line.step)} groß. Zähle dann von der nächsten beschrifteten Zahl bis M.`,
      }],
    };
  }
  const line = makeLine(rng, level, { scales: level === 1 ? [{ step: 1, k: 5 }, { step: 1, k: 10 }] : [{ step: 10, k: 5 }, { step: 10, k: 10 }, { step: 20, k: 5 }], offset: true });
  const [a, b] = unlabeledValues(rng, line, 2, 3);
  const diff = b - a;
  const strokes = diff / line.step;
  const diffWhy = "Der Abstand zweier Zahlen ist, wie weit sie auseinanderliegen: die größere minus die kleinere Zahl.";
  return {
    steps: [{
      ...stepW(
      "Wie groß ist der Abstand zwischen A und B?",
      [
        { t: "numberline", line, marks: [{ value: a, label: "A" }, { value: b, label: "B" }] },
        text("Abstand von A bis B: ", numW(diff, fill(diff, [
          mk(diff + line.step, "Du hast die Striche gezählt statt der Schritte.",
            "Zwischen A und B zählst du die Schritte, also die Lücken von Strich zu Strich. Der Strich bei A ist der Start und zählt nicht mit.",
            { tag: "Striche gezählt", rule: "Es gibt immer einen Strich mehr als Lücken – gezählt werden die Lücken.",
              next: "Zähle die Lücken von A bis B – oder lies A und B ab und rechne B − A.", row: 3, short: "Der Strich bei A zählt nicht mit." }),
          line.step > 1 && mk(strokes, `Das ist die Anzahl der Schritte. Jeder Schritt ist ${fmt(line.step)} groß.`,
            `Du hast richtig gezählt, wie viele Schritte von A bis B gehen. Ein Schritt ist hier aber nicht 1, sondern ${fmt(line.step)}.`,
            { tag: "nur Schritte gezählt", rule: "Abstand = Anzahl der Schritte · Schrittweite.", next: `Rechne: Anzahl der Schritte mal ${fmt(line.step)}.`,
              row: 3, short: `${schritte(strokes)} zu je ${fmt(line.step)}.` }),
          mk(a + b, "Das ist die Summe. Gesucht ist der Unterschied.", `${diffWhy} Du hast die beiden Zahlen addiert.`,
            { tag: "addiert", rule: "Abstand = größere Zahl − kleinere Zahl.", next: "Zieh die kleinere von der größeren Zahl ab.", row: 2, short: "Rechne B − A, nicht A + B." }),
          mk(b, "Das ist die Zahl bei B, nicht der Abstand.", `Du hast nur B abgelesen. ${diffWhy}`,
            { tag: "nur B abgelesen", rule: "Abstand = größere Zahl − kleinere Zahl.", next: "Lies auch A ab und rechne B − A.", row: 1, short: "Das ist nur die Zahl bei B." }),
          mk(a, "Das ist die Zahl bei A, nicht der Abstand.", `Du hast nur A abgelesen. ${diffWhy}`,
            { tag: "nur A abgelesen", rule: "Abstand = größere Zahl − kleinere Zahl.", next: "Lies auch B ab und rechne B − A.", row: 1, short: "Das ist nur die Zahl bei A." }),
        ], [
          mk(diff - line.step, "Zähle die Schritte von A bis B noch einmal.",
            "Du hast einen Schritt zu wenig gezählt.",
            { tag: "verzählt", rule: "Der erste Schritt geht vom Strich bei A zum nächsten Strich, der letzte endet genau bei B.",
              next: "Zähle die Lücken noch einmal – oder lies A und B ab und rechne B − A.", row: 3, short: "Da fehlt ein Schritt." }),
        ]))),
      ],
      `Lies A ab: Wie viele Schritte liegt A von ${line.end} entfernt?`,
      `A = ${fmt(a)}, B = ${fmt(b)}: ${fmt(b)} − ${fmt(a)} = ${fmt(diff)}`,
      [
        stepLine(line),
        L("A und B ablesen", "Zähle von der nächsten beschrifteten Zahl aus.", [whereCalc(line, a, "A"), whereCalc(line, b, "B")]),
        L("Abstand", "Der Abstand ist die größere minus die kleinere Zahl.", `${fmt(b)} − ${fmt(a)} = ${fmt(diff)}`),
        L("Probe", `Von A bis B sind es ${schritte(strokes)} zu je ${fmt(line.step)}.`, `${strokes} · ${fmt(line.step)} = ${fmt(diff)}`),
      ],
      ),
      hintRetry: `Ein Schritt am Zahlenstrahl ist ${fmt(line.step)} groß. Zähle dann die Schritte von A bis B.`,
    }],
  };
}

// ---------------------------------------------------------------------------
// zstrahl-zwischen

const RAND_RULE = "Die Randzahlen selbst zählen nicht mit.";
const betweenRule = (a: number, b: number) => `Zwischen ${fmt(a)} und ${fmt(b)} heißt: größer als ${fmt(a)} und kleiner als ${fmt(b)} – die Grenzen selbst nicht.`;

function zwischen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const x = randInt(rng, 12, 88);
    const right = shuffle(rng, [x + 1, x + randInt(rng, 2, 6), x + randInt(rng, 7, 11), x + 10]);
    const left = shuffle(rng, [x - 1, x - randInt(rng, 2, 6), x - 10, x]);
    const correct = [...new Set(right)].slice(0, 3);
    const wrong = [...new Set(left)].filter((v) => !correct.includes(v)).slice(0, 3);
    const node = withChoice(multiChoice(rng, correct.map(String), wrong.map(String)), (option): Hint => {
      const v = Number(option);
      return v === x
        ? { message: `${x} selbst liegt nicht rechts von ${x}.`, why: `${x} ist genau die Stelle, von der aus du schaust. Die Zahl selbst gehört deshalb nicht dazu.`,
          tag: "die Zahl selbst", rule: `„Rechts von ${x}“ heißt: größer als ${x}.`, next: `Prüfe bei jeder Zahl: Ist sie wirklich größer als ${x}?`, row: 1,
          short: `${x} ist nicht größer als ${x}.` }
        : { message: `${v} ist kleiner als ${x} – es liegt links davon.`, why: `${v} ist kleiner als ${x}, liegt also links von ${x}.`,
          tag: "links davon", rule: DIR_RULE, next: `Vergleiche jede Zahl mit ${x}: Gesucht sind nur die größeren.`, row: 2,
          short: `${v} < ${x} – liegt links.` };
    }, () => ({
      message: "Prüfe noch einmal alle Zahlen, die du nicht ausgewählt hast.",
      why: `Gesucht sind alle Zahlen, die größer als ${x} sind. Vergleiche jede Möglichkeit mit ${x}.`,
      tag: "Auswahl unvollständig", rule: `Rechts von ${x} liegen die Zahlen, die größer als ${x} sind.`,
      next: `Vergleiche jede noch nicht ausgewählte Zahl mit ${x}: Ist sie größer, liegt sie rechts.`, row: 2,
      short: "Rechts von der Zahl liegen nur größere Zahlen.",
    }));
    return {
      steps: [stepW(
        `Wähle alle Zahlen aus, die am Zahlenstrahl rechts von ${x} liegen.`,
        [node],
        `Sortiere die Zahlen: Welche sind kleiner als ${x}, welche größer als ${x}?`,
        `Rechts von ${x}: ${[...correct].sort((p, q) => p - q).join(", ")}`,
        [
          L("Richtung", `Am Zahlenstrahl werden die Zahlen nach rechts größer. Rechts von ${x} liegen alle Zahlen, die größer sind als ${x}.`),
          L("Die Zahl selbst", `${x} selbst liegt nicht rechts von sich – es gehört nicht dazu.`),
          L("Jede Zahl prüfen", `Größer als ${x}?`, [...correct, ...wrong].sort((p, q) => p - q).map((v) => `${v} ${v > x ? ">" : v < x ? "<" : "="} ${x} → ${v > x ? "ja" : "nein"}`)),
        ],
      )],
    };
  }
  if (level === 2) {
    const pairs = [0, 1].map(() => {
      const a = randInt(rng, 10, 900);
      const b = a + randInt(rng, 3, 60);
      return [a, b];
    });
    const [a0, b0] = pairs[0];
    return {
      steps: [{
        ...stepW(
        "Wie viele natürliche Zahlen liegen zwischen den beiden Zahlen? (Die Zahlen selbst zählen nicht mit.)",
        pairs.map(([a, b], p) => text(`zwischen ${fmt(a)} und ${fmt(b)}: `, numW(b - a - 1, [
          mk(b - a, "Denk an die Randzahlen – sie gehören nicht dazu.",
            `${fmt(b)} − ${fmt(a)} zählt die Schritte von ${fmt(a)} bis ${fmt(b)}. Dabei ist die Randzahl ${fmt(b)} schon mitgezählt, die ${fmt(a)} aber nicht.`,
            "Der Unterschied zählt die Schritte von der linken bis zur rechten Randzahl. Dabei ist die rechte Randzahl schon mitgezählt, die linke aber nicht.",
            { tag: "Randzahl mitgezählt", rule: RAND_RULE, next: "Überlege, welche Zahl dann noch zu viel dabei ist.", row: 1 + p, short: `In ${fmt(b)} − ${fmt(a)} ist ${fmt(b)} schon mitgezählt.` }),
          mk(b - a + 1, "Die Randzahlen gehören nicht dazu.",
            `Du hast alle Zahlen von ${fmt(a)} bis ${fmt(b)} gezählt – mit beiden Randzahlen.`, "Du hast alle Zahlen gezählt – mit beiden Randzahlen.",
            { tag: "beide Ränder gezählt", rule: RAND_RULE, next: "Gesucht sind nur die Zahlen dazwischen – lass beide Randzahlen weg.", row: 1 + p, short: "Beide Randzahlen sind zu viel." }),
          mk(b - a - 2, "Du hast zu viel abgezogen.",
            `In ${fmt(b)} − ${fmt(a)} steckt nur eine der beiden Randzahlen, nämlich ${fmt(b)} – du zählst ja von ${fmt(a + 1)} bis ${fmt(b)}.`,
            "Im Unterschied steckt nur eine der beiden Randzahlen, nämlich die rechte.",
            { tag: "zu viel abgezogen", rule: RAND_RULE, next: safe(b - a - 1, `Die ${fmt(a)} musst du gar nicht mehr abziehen – sie steckt nicht im Unterschied.`, "Die linke Randzahl musst du gar nicht mehr abziehen – sie steckt nicht im Unterschied."), row: 1 + p, short: `Nur ${fmt(b)} ist zu viel, nicht auch ${fmt(a)}.` }),
        ]), " Zahlen")),
        `Zählt die ${fmt(b0)} dazu? Und die ${fmt(a0)}?`,
        pairs.map(([a, b]) => `${fmt(b)} − ${fmt(a)} = ${b - a}; ohne Ränder: ${b - a - 1}`).join(" · "),
        [
          L("Kleines Beispiel", "Zwischen 10 und 14 liegen 11, 12, 13. Der Unterschied ist eins mehr, weil darin die 14 schon mitgezählt ist.", ["11, 12, 13 → 3 Zahlen", "14 − 10 = 4"]),
          ...pairs.map(([a, b]) => L(`${fmt(a)} bis ${fmt(b)}`, `Der Unterschied zählt die Zahlen von ${fmt(a + 1)} bis ${fmt(b)}. Ohne ${fmt(b)} bleibt eine weniger.`,
            [`${fmt(b)} − ${fmt(a)} = ${b - a}`, `${b - a} − 1 = ${b - a - 1}`])),
          ...(b0 - a0 <= 20 ? [L("Am Zahlenstrahl", `Für ${fmt(a0)} und ${fmt(b0)}: Gezählt werden nur die Striche zwischen den beiden beschrifteten Zahlen.`, null, { t: "numberline", line: { start: a0, end: b0, step: 1, labelEvery: b0 - a0 } })] : []),
        ],
        ),
        hintRetry: `Rechne ${fmt(b0)} − ${fmt(a0)} = ${b0 - a0}. Darin ist ${fmt(b0)} schon mitgezählt.`,
      }],
    };
  }
  const line = makeLine(rng, 3);
  const ticks = ticksOf(line);
  const ia = randInt(rng, 2, ticks - 8);
  const ib = randInt(rng, ia + 4, ticks - 2);
  const a = line.start + ia * line.step;
  const b = line.start + ib * line.step;
  const rule3 = betweenRule(a, b);
  const inside = shuffle(rng, Array.from({ length: ib - ia - 1 }, (_, i) => a + (i + 1) * line.step)).slice(0, pick(rng, [2, 3]));
  const outside = shuffle(rng, [a, b, a - line.step, b + line.step, line.start, line.end]).slice(0, 6 - inside.length);
  const node = withChoice(multiChoice(rng, inside.map(fmt), outside.map(fmt)), (option): Hint | null => {
    const v = outside.find((u) => fmt(u) === option);
    if (v === undefined) return null;
    if (v === a || v === b) {
      return { message: `${option} selbst gehört nicht dazu.`, why: `${option} ist eine der beiden Grenzen – und die Grenzzahlen selbst sind nicht dabei.`,
        tag: "Grenze gewählt", rule: rule3, next: `Prüfe: Ist ${option} echt größer als ${fmt(a)} und echt kleiner als ${fmt(b)}?`, row: 0,
        short: `${option} ist eine Grenze – gehört nicht dazu.` };
    }
    const d3 = { rule: rule3, next: `Prüfe bei jeder Zahl: Liegt sie rechts von ${fmt(a)} und links von ${fmt(b)}?`, row: 1 };
    return v < a
      ? { message: `${option} ist kleiner als ${fmt(a)}.`, why: `${option} liegt am Zahlenstrahl links von ${fmt(a)}, ist also kleiner.`, tag: "zu klein", ...d3, short: `${option} < ${fmt(a)}` }
      : { message: `${option} ist größer als ${fmt(b)}.`, why: `${option} liegt am Zahlenstrahl rechts von ${fmt(b)}, ist also größer.`, tag: "zu groß", ...d3, short: `${option} > ${fmt(b)}` };
  }, () => ({
    message: "Prüfe noch einmal alle nicht ausgewählten Zahlen.",
    why: `Gesucht sind alle Zahlen echt zwischen ${fmt(a)} und ${fmt(b)}; die Grenzen selbst zählen nicht.`,
    tag: "Auswahl unvollständig", rule: rule3, next: `Prüfe für jede noch nicht ausgewählte Zahl beide Grenzen: Sie muss größer als ${fmt(a)} und kleiner als ${fmt(b)} sein.`, row: 1,
    short: `Nur Zahlen mit ${fmt(a)} < Zahl < ${fmt(b)} gehören dazu.`,
  }));
  const sortedInside = [...inside].sort((p, q) => p - q);
  return {
    steps: [stepW(
      `Wähle alle Zahlen aus, die größer als ${fmt(a)} und kleiner als ${fmt(b)} sind.`,
      [{ t: "numberline", line }, node],
      `Die Zahlen müssen am Zahlenstrahl zwischen ${fmt(a)} und ${fmt(b)} liegen. ${fmt(a)} und ${fmt(b)} selbst gehören nicht dazu.`,
      `Passend: ${sortedInside.map(fmt).join(", ")}`,
      [
        L("Grenzen", `Gesucht: rechts von ${fmt(a)} und links von ${fmt(b)}. Die Grenzen selbst gehören nicht dazu.`, `${fmt(a)} < ? < ${fmt(b)}`),
        L("Jede Zahl prüfen", "Liegt die Zahl echt zwischen den Grenzen?",
          [...inside, ...outside].sort((p, q) => p - q).map((v) => `${fmt(v)} → ${v > a && v < b ? "ja" : v === a || v === b ? "nein (Grenze)" : "nein"}`)),
        L("Am Zahlenstrahl", "Die passenden Zahlen liegen zwischen den gestrichelten Grenzen.", null, markedLine(line, sortedInside.map((v) => ({ value: v, label: fmt(v) })), { dashed: [a, b] })),
      ],
    )],
  };
}

// ---------------------------------------------------------------------------

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

export const zahlenstrahlBlocks: BlockDef[] = [
  block("zstrahl-ablesen", [1, 2, 3], ablesen),
  block("zstrahl-eintragen", [1, 2, 3], eintragen),
  block("zstrahl-einteilung-erkennen", [1, 2, 3], einteilungErkennen),
  block("zstrahl-einteilung-waehlen", [1, 2, 3], einteilungWaehlen),
  block("zstrahl-buchstabe-zuordnen", [1, 2, 3], buchstabeZuordnen),
  block("zstrahl-abstand", [1, 2, 3], abstand),
  block("zstrahl-zwischen", [1, 2, 3], zwischen),
];
