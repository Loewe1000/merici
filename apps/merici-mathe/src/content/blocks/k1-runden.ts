// Kapitel 1.3 Runden – Referenz-Block für das Format v2 (eingebettete Lücken, Zwischenschritt auf Stufe 1,
// gezielte Hinweise zu typischen Fehlern, ausführlicher Lösungsweg).

import { formatNumber } from "../check";
import type { BlockDef, Content, Inline, Level, Mistake, NumberGap, Rng, Task, WorkedLine } from "../types";
import {
  choice, digitAt, fitting, fmt, multiChoice, NAMES, pick as pickOne, PLACE_NAME, randInt as randomInt, roundTo, sample, shuffle,
  text,
} from "./util-k1a";
import { fill, L, markTable, mk, type Detail, numW, nullen, placeTable, schritte, selW, stepW, withChoice, type Hint } from "./erkl-k1a";

const PLACE_NAMES = ["Einer", "Zehner", "Hunderter", "Tausender", "Zehntausender", "Hunderttausender", "Millionen"];

const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

// ---------------------------------------------------------------------------
// Erklär-Bausteine (ohne Zufall)

interface RoundCase {
  n: number;
  exp: number;
  unit: number;
  down: number;
  up: number;
  rounded: number;
  isUp: boolean;
  /** Ziffer rechts neben der Rundungsstelle (entscheidet) */
  d: number;
  /** Ziffer an der Rundungsstelle */
  r: number;
  /** Aufrunden über eine 9 → Übertrag */
  carry: boolean;
}

function roundCase(n: number, exp: number): RoundCase {
  const unit = 10 ** exp;
  const down = Math.floor(n / unit) * unit;
  const up = down + unit;
  const isUp = n - down >= unit / 2;
  const r = digitAt(n, exp);
  return { n, exp, unit, down, up, rounded: isUp ? up : down, isUp, d: digitAt(n, exp - 1), r, carry: isUp && r === 9 };
}

const dirWord = (up: boolean) => (up ? "aufrunden" : "abrunden");

/** Stellenwerttafel: oben die Zahl, unten die gerundete Zahl */
const roundTable = (c: RoundCase) => placeTable([c.n, c.rounded]);

/** Tafel mit Pfeil unter der Rundungsstelle (und optional unter der Ziffer rechts daneben) */
const placeArrow = (c: RoundCase, decisive = false) => markTable(c.n, decisive ? { [c.exp - 1]: "↑" } : { [c.exp]: "↑" });

/** Bild „So geht es weiter“: Rundungsstelle mit „?“, rechts davon Nullen (verrät die Lösung nicht) */
const roundPattern = (c: RoundCase) => {
  const marks: Record<number, string> = { [c.exp]: "?" };
  for (let e = 0; e < c.exp; e++) marks[e] = "0";
  return markTable(c.n, marks);
};

/** Ausschnitt des Zahlenstrahls zwischen den beiden Nachbarn, Mitte gestrichelt, Zahl markiert */
function neighborLine(c: RoundCase): Content {
  return { t: "numberline", line: { start: c.down, end: c.up, step: c.unit / 10, labelEvery: c.unit }, dashed: [c.down + c.unit / 2], marks: [{ value: c.n, label: fmt(c.n) }] };
}

/** Anzahl der 9en ab der Rundungsstelle (Übertragskette) */
function nineRun(n: number, exp: number): number {
  let k = 0;
  while (digitAt(n, exp + k) === 9 && 10 ** (exp + k) <= n) k++;
  return k;
}

const RULE_DIR = "0 bis 4 → abrunden, 5 bis 9 → aufrunden.";
const RULE_ZERO = "Beim Runden werden alle Stellen rechts von der Rundungsstelle zu 0.";

/** Zeilen-Indizes im Lösungsweg von roundLines (off = Zeilen davor) */
function roundRows(c: RoundCase, off = 0) {
  return { place: off, digit: off + 1, dir: off + 2, carry: off + (c.carry ? 3 : 2), rest: off + (c.carry ? 4 : 3) };
}

/** Lösungsweg: eine Zahl auf eine Stelle runden */
function roundLines(c: RoundCase): WorkedLine[] {
  const place = PLACE_NAME[c.exp];
  const right = PLACE_NAME[c.exp - 1];
  const lines: WorkedLine[] = [
    L("Rundungsstelle finden", `Gerundet wird auf **${place}**. An der ${place}stelle steht eine ${c.r}.`, null, placeArrow(c)),
    L("Ziffer rechts daneben", `Sie entscheidet: An der ${right}stelle steht eine **${c.d}**.`, null, placeArrow(c, true)),
    c.isUp
      ? L("Auf oder ab?", `${c.d} ist 5 oder größer – also **aufrunden**. Die ${place}ziffer wird um 1 größer.`,
        [`${c.d} ≥ 5 → aufrunden`, c.carry ? `${c.r} + 1 = 10` : `${c.r} + 1 = ${c.r + 1}`])
      : L("Auf oder ab?", `${c.d} ist kleiner als 5 – also **abrunden**. Die ${place}ziffer bleibt.`, [`${c.d} < 5 → abrunden`, `${c.r} bleibt ${c.r}`]),
  ];
  if (c.carry) {
    const k = nineRun(c.n, c.exp);
    const head = Math.floor(c.n / c.unit);
    const chain = k > 1 ? " Links daneben steht wieder eine 9 – die 1 wandert weiter." : "";
    lines.push(L("Übertrag", `In eine Stelle passt nur eine Ziffer: 0 schreiben, 1 an die Stelle links weitergeben.${chain}`,
      ["9 + 1 = 10 → 0 schreiben, 1 weiter", `vorne: ${fmt(head)} + 1 = ${fmt(head + 1)}`]));
  }
  lines.push(L("Rest wird 0", `Alle Stellen rechts von der ${place}stelle werden 0.`, null, roundTable(c)));
  return lines;
}

/**
 * typische Rundungsfehler mit Erklärung. Reihenfolge = Vorrang bei gleichen Werten: zuerst die begrifflichen Fehler.
 * Die Erklärungen nennen weder die entscheidende Ziffer noch die Richtung – nur den Weg. off = Zeilen vor roundLines.
 */
function roundMistakes(c: RoundCase, off = 0): Mistake[] {
  const { n, exp, unit, down, up, isUp } = c;
  const place = PLACE_NAME[exp];
  const right = PLACE_NAME[exp - 1];
  const left = PLACE_NAME[exp + 1];
  const R = roundRows(c, off);
  let chain = n;
  for (let e = 1; e <= exp; e++) chain = roundTo(chain, 10 ** e);
  const k = nineRun(n, exp);
  const findPlace = { rule: "Die Rundungsstelle ist die Stelle, auf die gerundet wird. Nur rechts von ihr werden Nullen.",
    next: `Zähle in der Tafel von rechts ab: Einer, Zehner, … bis zur ${place}stelle. Das ist die Rundungsstelle.`, nextShow: [placeArrow(c)], row: R.place };
  const digits = { rule: "Beim Runden fallen keine Stellen weg und es kommen keine dazu – rechts werden sie zu 0.",
    next: `Deine Zahl muss so viele Stellen haben wie ${fmt(n)}.`, nextShow: [roundPattern(c)], row: R.rest };
  const list: (Mistake | false)[] = [
    mk(n, "Das ist noch die Ausgangszahl – sie ist nicht gerundet.",
      `Du hast die Zahl abgeschrieben – rechts von der ${place}stelle stehen noch die alten Ziffern.`,
      { tag: "nicht gerundet", rule: RULE_ZERO, next: `Entscheide zuerst: auf- oder abrunden? Danach werden alle Stellen rechts der ${place}stelle 0.`,
        nextShow: [roundPattern(c)], row: R.rest, short: `Erst entscheiden (${c.d} ${isUp ? "≥" : "<"} 5 → ${dirWord(isUp)}), dann rechts alles 0.` }),
    exp >= 2 && mk(chain, "Runde direkt von der Ausgangszahl aus – nicht schrittweise.",
      `Du hast erst auf ${PLACE_NAME[1]} gerundet und dann dieses Ergebnis weiter. Dabei kann eine Ziffer durch das erste Aufrunden größer werden und dann falsch entscheiden.`,
      { tag: "schrittweise gerundet", rule: "Es zählt nur die Ziffer, die in der Ausgangszahl rechts neben der Rundungsstelle steht.",
        next: `Schau in ${fmt(n)} selbst auf die Ziffer rechts neben der ${place}stelle.`, nextShow: [placeArrow(c, true)], row: R.digit,
        short: `Es zählt die ${c.d} aus ${fmt(n)} – kein Zwischenergebnis.` }),
    mk(isUp ? down : up, `Schau noch einmal auf die Ziffer rechts neben der ${place}stelle.`,
      exp === 1
        ? `Ob auf- oder abgerundet wird, entscheidet nur die Ziffer direkt rechts neben der ${place}stelle – nicht die ${place}ziffer selbst.`
        : `Ob auf- oder abgerundet wird, entscheidet nur die Ziffer direkt rechts neben der ${place}stelle – nicht die ${place}ziffer und nicht die letzte Ziffer.`,
      { tag: isUp ? "abgerundet" : "aufgerundet", rule: RULE_DIR, next: `Such diese Ziffer in ${fmt(n)} und prüfe noch einmal.`,
        nextShow: [placeArrow(c, true)], row: R.digit,
        short: c.d === c.r ? `Hier entscheidet die ${c.d} an der ${right}stelle.` : `Hier entscheidet die ${c.d} – nicht die ${c.r}.` }),
    c.carry && mk(Math.floor(n / (unit * 10)) * unit * 10, "Übertrag vergessen: Aus 9 + 1 wird 10.",
      `An der ${place}stelle steht eine 9. Wird sie um 1 größer, ergibt das 10: Dort steht dann 0, und die 1 wandert als Übertrag an die Stelle links – genau wie beim schriftlichen Addieren.`,
      { tag: "Übertrag vergessen", rule: "9 + 1 = 10: 0 schreiben, 1 an die Stelle links weitergeben.",
        next: "Gib die 1 an die Stelle links neben der Rundungsstelle weiter.", row: R.carry, short: "Aus der 9 wird 10 – die 1 wandert nach links." }),
    c.carry && k > 1 && mk(Math.floor(n / (unit * 100)) * unit * 100, "Der Übertrag muss weiterwandern.",
      "Links neben der 9 steht noch eine 9. Bekommt sie den Übertrag, wird auch sie zu 10: wieder 0 schreiben und die 1 noch eine Stelle weiter nach links geben.",
      { tag: "Übertrag bleibt stehen", rule: "9 + 1 = 10: 0 schreiben, 1 an die Stelle links weitergeben.",
        next: "Prüfe die Stelle, die den Übertrag bekommt: Steht dort wieder eine 9, wandert die 1 weiter.", row: R.carry,
        short: "Auch die nächste 9 wird zu 10 – die 1 wandert weiter." }),
    c.carry && mk(Number(`${Math.floor(n / (unit * 10))}10${"0".repeat(exp)}`), "In eine Stelle passt nur eine Ziffer.",
      `Aus 9 + 1 wird 10 – aber du kannst nicht „10“ in die ${place}stelle schreiben.`,
      { tag: "10 eingetragen", rule: "In jede Stelle passt nur eine Ziffer: 0 schreiben, 1 an die Stelle links weitergeben.",
        next: `Schreib an die ${place}stelle nur die 0. Wohin gehört die 1?`, row: R.carry, short: "Nur die 0 bleibt stehen, die 1 wandert nach links." }),
    isUp
      ? mk(n + unit, `Die Stellen rechts von der ${place}stelle werden beim Runden zu 0.`,
        `Du hast die ${place}ziffer verändert, aber die Ziffern dahinter stehen lassen. Gerundete Zahlen enden auf Nullen.`,
        { tag: "Rest nicht 0", rule: RULE_ZERO, next: `Die ${place}ziffer hast du schon bedacht. Jetzt noch: Was passiert mit den Stellen rechts davon?`,
          nextShow: [roundPattern(c)], row: R.rest, short: "Die Stellen rechts davon werden 0." })
      : mk(down - unit, `Abrunden heißt nicht, die ${place}ziffer kleiner zu machen.`,
        `Beim Abrunden bleibt die ${place}ziffer so, wie sie ist – nur die Stellen rechts davon werden 0. Du hast die ${place}ziffer zusätzlich verkleinert und landest damit zu weit weg von ${fmt(n)}.`,
        { tag: "zu weit abgerundet", rule: "Beim Abrunden bleibt die Ziffer an der Rundungsstelle stehen.",
          next: `Lass die ${place}ziffer, wie sie ist, und mach nur die Stellen rechts davon zu 0.`, row: R.dir, short: `Beim Abrunden bleibt die ${c.r} stehen.` }),
    exp >= 2 && mk(roundTo(n, unit / 10), `Das ist auf ${right} gerundet – gesucht ist auf ${place}.`,
      `Du hast die ${right}stelle als Rundungsstelle genommen – eine Stelle zu weit rechts.`,
      { tag: `auf ${right} gerundet`, ...findPlace, short: `Das ist auf ${right} gerundet.` }),
    mk(roundTo(n, unit * 10), `Das ist auf ${left} gerundet – gesucht ist auf ${place}.`,
      `Du hast an der ${left}stelle gerundet, eine Stelle zu weit links. Die ${place}ziffer bleibt beim Runden stehen oder wird um 1 größer – nur die Stellen rechts von ihr werden 0.`,
      { tag: `auf ${left} gerundet`, ...findPlace, short: `Das ist auf ${left} gerundet.` }),
    mk(Math.round(n / unit), "Die Nullen am Ende gehören dazu.",
      `Beim Runden bleibt die Zahl ungefähr gleich groß. Die Stellen rechts von der ${place}stelle fallen nicht weg – sie werden zu Nullen.`,
      { tag: "Nullen fehlen", ...digits, short: "Die Nullen am Ende fehlen." }),
    mk(c.rounded / 10, "Da fehlen Nullen am Ende.",
      `Zähle die Stellen: Deine Zahl ist kürzer als ${fmt(n)}. Beim Runden auf ${place} werden alle Stellen rechts von der ${place}stelle zu 0 – keine fällt weg.`,
      { tag: "Null fehlt", ...digits, short: "Da fehlt eine Stelle." }),
    mk(c.rounded * 10, "Da sind zu viele Nullen am Ende.",
      `Zähle die Stellen: Deine Zahl hat mehr Stellen als ${fmt(n)}. Beim Runden auf ${place} werden nur die Stellen rechts von der ${place}stelle zu 0 – es kommt keine Stelle dazu.`,
      { tag: "Null zu viel", ...digits, short: "Da ist eine Null zu viel." }),
  ];
  return list.filter((item): item is Mistake => !!item);
}

/** Nachbarn (kleiner/größer) auf der Rundungsstelle: typische Fehler – begriffliche zuerst. Zeilen wie neighborLines (+ off). */
function neighborMistakes(c: RoundCase, off = 0): { down: Mistake[]; up: Mistake[] } {
  const { n, exp, unit, down, up } = c;
  const place = PLACE_NAME[exp];
  const smaller = PLACE_NAME[exp - 1];
  const bigger = PLACE_NAME[exp + 1];
  const big = unit * 10;
  const digitOnly = down % big;
  const R = { what: off, down: off + 1, up: off + 2 };
  const onlyDigitWhy = `Du hast nur die ${place}ziffer von ${fmt(n)} genommen. Die Nachbar-${place} von ${fmt(n)} liegen aber ganz nah bei ${fmt(n)}: Alle Ziffern bis zur ${place}stelle bleiben stehen, nur rechts davon kommen Nullen.`;
  const keep = `Die Ziffern bis zur ${place}stelle bleiben stehen, rechts davon kommen Nullen.`;
  const tooFine = (value: number, row: number) => exp >= 2 && mk(value, `Das ist ein ${smaller}. ${place} enden auf ${nullen(exp)}.`,
    `Du hast nur bis zur ${smaller}stelle Nullen gesetzt. ${place} erkennst du daran, dass sie auf ${nullen(exp)} enden.`,
    { tag: `${smaller} statt ${place}`, rule: `${place} enden auf ${nullen(exp)}.`,
      next: `Schau in der Tafel auf die ${place}stelle. Die Stellen rechts davon müssen alle 0 sein.`, nextShow: [placeArrow(c)], row,
      short: `Das ist ein ${smaller}, kein ${place}.` });
  const tooRough = (value: number, row: number) => mk(value, `Das ist ein ${bigger}. Gesucht ist ein ${place}.`,
    `Du hast schon an der ${bigger}stelle abgeschnitten, also eine Stelle zu weit links. Die ${place}-Nachbarn liegen viel näher an ${fmt(n)}: Die Ziffern bis zur ${place}stelle bleiben stehen.`,
    { tag: `${bigger} statt ${place}`, rule: keep, next: `Schau in der Tafel auf die ${place}stelle – bis dorthin bleiben die Ziffern von ${fmt(n)} stehen.`,
      nextShow: [placeArrow(c)], row, short: `Das ist ein ${bigger} – zu weit weg.` });
  const onlyDigit = (value: number, row: number) => mk(value, `Die Ziffern links von der ${place}stelle gehören auch dazu.`, onlyDigitWhy,
    { tag: "vorne abgeschnitten", rule: keep, next: `Lies ${fmt(n)} von links bis zur ${place}stelle ab – alle diese Ziffern bleiben.`,
      nextShow: [placeArrow(c)], row, short: "Die Ziffern davor gehören auch dazu." });
  return {
    down: [
      mk(up, "Andersherum: Links vom Zeichen < steht die kleinere Zahl.",
        `Das Zeichen < bedeutet „ist kleiner als“. Links gehört also der ${place} hin, der kleiner ist als ${fmt(n)}, rechts der größere.`,
        { tag: "vertauscht", rule: "Die Spitze des Zeichens < zeigt zur kleineren Zahl.", next: `Welcher ${place} liegt direkt **unter** ${fmt(n)}? Der gehört nach links.`,
          row: R.down, short: `Links gehört der kleinere ${place} hin.` }),
      tooRough(Math.floor(n / big) * big, R.down),
      tooFine(Math.floor(n / (unit / 10)) * (unit / 10), R.what),
      onlyDigit(digitOnly, R.down),
      mk(down - unit, `Zu klein – gesucht ist der ${place} direkt vor ${fmt(n)}.`,
        `Zwischen deiner Zahl und ${fmt(n)} liegt noch ein weiterer ${place}. Gesucht ist der nächste ${place} unterhalb von ${fmt(n)}.`,
        { tag: "zu klein", rule: keep, next: `Zähle in ${fmt(unit)}er-Schritten bis kurz vor ${fmt(n)}. Der letzte ${place} davor ist gesucht.`,
          row: R.down, short: `Dazwischen liegt noch ein ${place}.` }),
    ].filter((item): item is Mistake => !!item),
    up: [
      mk(down, "Andersherum: Rechts vom Zeichen < steht die größere Zahl.",
        `Das Zeichen < bedeutet „ist kleiner als“. Rechts gehört also der ${place} hin, der größer ist als ${fmt(n)}.`,
        { tag: "vertauscht", rule: "Die Spitze des Zeichens < zeigt zur kleineren Zahl.", next: `Welcher ${place} liegt direkt **über** ${fmt(n)}? Der gehört nach rechts.`,
          row: R.up, short: `Rechts gehört der größere ${place} hin.` }),
      tooRough((Math.floor(n / big) + 1) * big, R.up),
      tooFine((Math.floor(n / (unit / 10)) + 1) * (unit / 10), R.what),
      onlyDigit(digitOnly + unit, R.up),
      mk(up + unit, `Zu groß – gesucht ist der ${place} direkt nach ${fmt(n)}.`,
        `Zwischen ${fmt(n)} und deiner Zahl liegt noch ein weiterer ${place}. Gesucht ist der nächste ${place} oberhalb von ${fmt(n)}.`,
        { tag: "zu groß", rule: `Die Nachbar-${place} liegen genau ${fmt(unit)} auseinander.`, next: `Geh vom ${place} links genau **einen** ${fmt(unit)}er-Schritt weiter.`,
          row: R.up, short: `Dazwischen liegt noch ein ${place}.` }),
    ].filter((item): item is Mistake => !!item),
  };
}

function neighborLines(c: RoundCase): WorkedLine[] {
  const place = PLACE_NAME[c.exp];
  return [
    L(`${place} erkennen`, `${place} sind Zahlen, die auf ${nullen(c.exp)} enden.`, `${fmt(c.unit)}, ${fmt(2 * c.unit)}, ${fmt(3 * c.unit)}, …`),
    L(`${place} davor`, `In ${fmt(c.n)} bleiben die Ziffern bis zur ${place}stelle stehen, der Rest wird 0.`, null, placeTable([c.n, c.down])),
    L(`${place} danach`, `Der nächste ${place} ist um ${fmt(c.unit)} größer.`, `${fmt(c.down)} + ${fmt(c.unit)} = ${fmt(c.up)}`),
    L("Am Zahlenstrahl", `${fmt(c.n)} liegt zwischen den beiden Nachbarn.`, `${fmt(c.down)} < ${fmt(c.n)} < ${fmt(c.up)}`, neighborLine(c)),
  ];
}

/** Zeile „Mitte finden“ (vor roundLines) */
function midLine(c: RoundCase): WorkedLine {
  const mid = c.down + c.unit / 2;
  const rel = c.n > mid ? `${fmt(c.n)} > ${fmt(mid)}` : c.n < mid ? `${fmt(c.n)} < ${fmt(mid)}` : `${fmt(c.n)} = ${fmt(mid)}`;
  return L("Mitte finden", c.n === mid
    ? `Die Mitte zwischen ${fmt(c.down)} und ${fmt(c.up)} ist ${fmt(mid)}. ${fmt(c.n)} liegt genau darauf – dann entscheidet die Regel.`
    : `Die Mitte zwischen ${fmt(c.down)} und ${fmt(c.up)} ist ${fmt(mid)}. ${fmt(c.n)} liegt ${c.n > mid ? "rechts" : "links"} davon.`,
  [rel, c.n === mid ? "genau in der Mitte" : `→ näher an ${fmt(c.rounded)}`]);
}

// ---------------------------------------------------------------------------

/** Zahl und Rundungsstelle passend zur Stufe (Stufe 3: Übertrag über 9en oder Millionen). */
function roundingCase(rng: Rng, level: Level): { n: number; exp: number } {
  if (level === 1) {
    const exp = pick(rng, [1, 1, 2]);
    return { n: randInt(rng, 101, 9999), exp };
  }
  if (level === 2) {
    const exp = pick(rng, [3, 3, 4]);
    return { n: randInt(rng, 10 ** (exp + 1) / 10 + 1, 10 ** (exp + 2) - 1), exp };
  }
  const exp = pick(rng, [2, 3, 4, 6]);
  if (rng() < 0.5) {
    // Übertrag: … 9 9 5x … wird zur nächsten runden Zahl
    const unit = 10 ** exp;
    const base = randInt(rng, 1, 9) * unit * 100 + 99 * unit;
    return { n: base + Math.floor(unit / 2) + randInt(rng, 0, Math.floor(unit / 2) - 1), exp };
  }
  return { n: randInt(rng, 10 ** (exp + 1), 10 ** (exp + 2) - 1), exp };
}

export const rundenStelle: BlockDef = {
  id: "runden-stelle",
  levels: [1, 2, 3],
  generate(level, rng) {
    let { n, exp } = roundingCase(rng, level);
    const unit = 10 ** exp;
    if (n % unit === 0) n += randInt(rng, 1, unit - 1); // nicht schon gerundet
    const c = roundCase(n, exp);
    const { down, up, rounded } = c;
    const place = PLACE_NAMES[exp];
    const decisive = c.d;

    const roundStep = {
      instruction: `Runde auf ${place}.`,
      content: [{ t: "text" as const, parts: [formatNumber(n) + " ≈ ", numW(rounded, roundMistakes(c))] }],
      hint: level === 3
        ? `Welche Ziffer steht in ${formatNumber(n)} direkt rechts neben der ${place}stelle? Wird daraus auf- oder abgerundet?`
        : `Welche Ziffer steht in ${formatNumber(n)} direkt rechts neben der ${place}stelle?`,
      hintRetry: c.carry
        ? `Rechts neben der ${place}stelle steht die ${decisive}, also aufrunden. Die ${place}ziffer ist eine 9: 9 + 1 = 10, wohin gehört die 1?`
        : `Rechts neben der ${place}stelle steht die ${decisive}, also ${decisive >= 5 ? "aufrunden" : "abrunden"}. Wird die ${place}ziffer dadurch größer oder bleibt sie?`,
      explanation: `Die Ziffer hinter der ${place}stelle ist ${decisive} → ${decisive >= 5 ? "aufrunden" : "abrunden"}: ${formatNumber(n)} ≈ ${formatNumber(rounded)}`,
      worked: roundLines(c),
    };

    if (level > 1) return { steps: [roundStep] };

    // Stufe 1: zuerst die beiden runden Nachbarn (Bild vom Zahlenstrahl), dann runden.
    const nm = neighborMistakes(c);
    return {
      steps: [
        {
          instruction: `Zwischen welchen ${place}n liegt ${formatNumber(n)}?`,
          content: [{ t: "text", parts: [numW(down, nm.down), " < " + formatNumber(n) + " < ", numW(up, nm.up)] }],
          hint: `Bis zu welcher Stelle von ${formatNumber(n)} bleiben die Ziffern stehen?`,
          hintRetry: `An der ${place}stelle steht die ${c.r}. Zähle in ${formatNumber(unit)}er-Schritten bis kurz unter und kurz über ${formatNumber(n)}.`,
          explanation: `${formatNumber(down)} < ${formatNumber(n)} < ${formatNumber(up)}`,
          worked: neighborLines(c),
        },
        {
          ...roundStep,
          instruction: `Zu welchem Nachbarn liegt ${formatNumber(n)} näher? Runde auf ${place}.`,
          content: [{ t: "text" as const, parts: [formatNumber(n) + " ≈ ", numW(rounded, roundMistakes(c, 1))] }],
          worked: [midLine(c), ...roundLines(c)],
        },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// Weitere Blöcke 1.3 (gleicher Stil: eingebettete Lücken, gezielte Fehlerhinweise)

type Draft = Omit<Task, "blockId" | "level" | "key">;

/** Rundungsstellen im Satz „auf … runden“ */
const ROUND_PLACE = ["Einer", "Zehner", "Hunderter", "Tausender", "Zehntausender", "Hunderttausender", "Millionen"];

// runden-zahlenstrahl ---------------------------------------------------------

function rundenZahlenstrahl(level: Level, rng: Rng): Draft {
  const exp = level === 1 ? pickOne(rng, [1, 1, 2]) : level === 2 ? pickOne(rng, [1, 2, 2]) : pickOne(rng, [2, 3]);
  const unit = 10 ** exp;
  const tick = unit / 10;
  const lower = unit * randomInt(rng, level === 1 ? 2 : 11, level === 3 ? 999 : 99);
  const upper = lower + unit;
  const mid = lower + unit / 2;
  // auf einem Strich, nicht auf den Nachbarn; Stufe 3 oft genau die Mitte
  let n = lower + tick * randomInt(rng, 1, 9);
  if (level === 3 && rng() < 0.25) n = mid;
  else if (n === mid) n += tick * pickOne(rng, [-1, 1]);
  const rounded = n >= mid ? upper : lower;
  const place = ROUND_PLACE[exp];
  const right = PLACE_NAME[exp - 1];
  const k = (n - lower) / tick;
  const spec = { start: lower, end: upper, step: tick, labelEvery: unit };
  // Stufe 3: die gestrichelte Mitte verrät die Lage von n (oft genau die Mitte) – sie erscheint erst im Rundungsschritt
  const midShow = level === 3 ? {} : { dashed: [mid] };
  const marked: Content = { t: "numberline", line: spec, ...midShow, marks: [{ value: n, label: fmt(n) }] };
  const markedMid: Content = { t: "numberline", line: spec, dashed: [mid], marks: [{ value: n, label: fmt(n) }] };
  const countWhy = `Der Strich bei ${fmt(lower)} ist der Start – erst der nächste Strich ist Schritt 1.${tick > 1 ? ` Ein Schritt ist hier ${fmt(tick)}.` : ""} Überlege, um wie viel die Zahl größer ist als ${fmt(lower)}${tick > 1 ? `, und teile das durch ${fmt(tick)}` : ""} – so viele Schritte gehst du nach rechts.`;
  const onLine = (v: number) => v >= lower && v <= upper && v !== n;
  const startLine: Content = { t: "numberline", line: spec, ...midShow, marks: [{ value: lower, label: "Start" }] };
  const strich = (m: number) => `${m === 1 ? "einen" : m} ${m === 1 ? "Strich" : "Striche"}`;
  const miscount = (off: number, message: string) => mk(n + off * tick, message, countWhy, {
    tag: "verzählt", rule: "Der Startstrich zählt nicht mit – erst der nächste Strich ist Schritt 1.",
    next: `Starte bei ${fmt(lower)} und zähle die Striche nach rechts mit${tick > 1 ? ` – jeder Strich ist ${fmt(tick)}` : ""}.`, nextShow: [startLine], row: 2,
    short: `Du bist ${strich(Math.abs(off))} zu weit ${off > 0 ? "rechts" : "links"}.`,
  });
  const point = {
    gap: "point" as const, answer: n, tolerance: 0,
    mistakes: fill(n, [
      miscount(1, "Knapp daneben – zähle die Schritte noch einmal."),
      miscount(-1, "Knapp daneben – zähle die Schritte noch einmal."),
      mk(lower + upper - n, "Du hast vom falschen Ende aus gezählt.",
        `Die Zahlen werden am Zahlenstrahl nach rechts größer. Du bist von ${fmt(upper)} aus nach links gegangen. Starte links bei ${fmt(lower)} und gehe nach rechts.`,
        { tag: "vom falschen Ende", rule: "Am Zahlenstrahl werden die Zahlen nach rechts größer.", next: `Starte links bei ${fmt(lower)} und zähle nach rechts.`,
          nextShow: [startLine], row: 2, short: `Von ${fmt(lower)} aus nach rechts zählen – nicht von ${fmt(upper)} nach links.` }),
    ].filter((item) => onLine(item.value)), [
      digitAt(n, exp) !== digitAt(n, exp - 1) && mk(lower + digitAt(n, exp) * tick, "Du hast mit der falschen Ziffer gezählt.",
        `Die ${place}ziffer steckt schon in ${fmt(lower)}. Wie viele Schritte du von ${fmt(lower)} aus gehst, sagt dir die Ziffer rechts daneben, die ${right}ziffer.`,
        { tag: "falsche Ziffer", rule: `Von ${fmt(lower)} aus zählt die ${right}ziffer die Schritte.`, next: `Schau in der Zahl auf die ${right}ziffer.`,
          row: 2, short: `Die Schritte zählt die ${digitAt(n, exp - 1)}, nicht die ${digitAt(n, exp)}.` }),
      ...[2, -2].map((off) => miscount(off, "Daneben – zähle die Schritte noch einmal.")),
    ].filter((item): item is Mistake => !!item && onLine(item.value)), 3),
  };
  const line: Content = { t: "numberline", line: spec, ...midShow, point };
  const pointStep = stepW(
    `Markiere ${fmt(n)} am Zahlenstrahl.`,
    [line],
    `Ein Strich bedeutet ${fmt(tick)}. Wie viele Schritte gehst du von ${fmt(lower)} bis ${fmt(n)} nach rechts?`,
    `${fmt(n)} liegt ${k} ${k === 1 ? "Strich" : "Striche"} rechts von ${fmt(lower)}.`,
    [
      L("Anfang und Ende", `Der Ausschnitt geht von ${fmt(lower)} bis ${fmt(upper)}. Dazwischen liegen 10 Schritte.`, `${fmt(upper)} − ${fmt(lower)} = ${fmt(unit)}`),
      L("Schrittweite", "Ein Schritt ist ein Zehntel davon.", `${fmt(unit)} : 10 = ${fmt(tick)}`),
      L("Schritte zählen", `${fmt(n)} ist um ${fmt(n - lower)} größer als ${fmt(lower)}.`,
        tick === 1 ? `${fmt(n)} − ${fmt(lower)} = ${k} → ${schritte(k)}` : [`${fmt(n)} − ${fmt(lower)} = ${fmt(n - lower)}`, `${fmt(n - lower)} : ${fmt(tick)} = ${k} → ${schritte(k)}`]),
      L("Punkt setzen", `Von ${fmt(lower)} aus **${k} ${k === 1 ? "Strich" : "Striche"}** nach rechts.`, null, marked),
    ],
  );
  if (tick > 1) pointStep.hintRetry = `${fmt(n)} − ${fmt(lower)} = ${fmt(n - lower)}. Wie viele Striche zu je ${fmt(tick)} sind das?`;
  const d = digitAt(n, exp - 1);
  const rel = n > mid ? `${fmt(n)} > ${fmt(mid)}` : n < mid ? `${fmt(n)} < ${fmt(mid)}` : `${fmt(n)} = ${fmt(mid)}`;
  const decideStep = stepW(
    `Runde ${fmt(n)} auf ${place}: Zu welchem Nachbarn rundest du?${level === 3 ? " Die gestrichelte Linie ist die Mitte." : ""}`,
    [...(level === 3 ? [markedMid] : []), text(`${fmt(n)} ≈ `, selW([fmt(lower), fmt(upper)], rounded === lower ? 0 : 1, [{
      option: rounded === lower ? 1 : 0,
      message: n === mid ? "Genau in der Mitte entscheidet die Rundungsregel." : "Schau, auf welcher Seite der gestrichelten Mitte die Zahl liegt.",
      ...(n === mid
        ? { why: `${fmt(n)} liegt genau auf der gestrichelten Mitte, ist also von beiden Nachbarn gleich weit weg. Für diesen Fall gibt es eine feste Regel.`,
          tag: "Mitte", rule: RULE_DIR, next: `Welche Ziffer steht in ${fmt(n)} rechts neben der ${place}stelle?`, row: 2, short: "Genau in der Mitte: Bei einer 5 wird aufgerundet." }
        : { why: `Die gestrichelte Linie ist die Mitte zwischen den beiden Nachbarn. Zahlen links davon liegen näher am linken Nachbarn, Zahlen rechts davon näher am rechten. Prüfe genau, auf welcher Seite ${fmt(n)} liegt.`,
          tag: "falsche Seite", rule: "Links von der Mitte → abrunden, rechts davon → aufrunden.", next: "Schau, auf welcher Seite der gestrichelten Linie deine Zahl liegt.",
          row: 1, short: `${fmt(n)} liegt ${rounded === upper ? "rechts" : "links"} von der Mitte.` }),
    }]))],
    n === mid ? "Die Zahl liegt genau auf der gestrichelten Mitte. Was sagt die Rundungsregel für die Ziffer 5?" : `Liegt ${fmt(n)} links oder rechts von der gestrichelten Mitte?`,
    n === mid
      ? `${fmt(n)} liegt genau in der Mitte. Bei der Ziffer 5 wird aufgerundet: ${fmt(n)} ≈ ${fmt(upper)}.`
      : `${fmt(n)} liegt ${rounded === upper ? "rechts" : "links"} von der Mitte ${fmt(mid)}, also näher an ${fmt(rounded)}.`,
    [
      L("Nachbarn und Mitte", `Die Nachbar-${place} sind ${fmt(lower)} und ${fmt(upper)}. Die gestrichelte Linie ist die Mitte.`, `(${fmt(lower)} + ${fmt(upper)}) : 2 = ${fmt(mid)}`),
      L("Lage prüfen", n === mid ? `${fmt(n)} liegt genau auf der Mitte – beide Nachbarn sind gleich weit weg.`
        : `${fmt(n)} liegt ${rounded === upper ? "rechts" : "links"} von der Mitte, also näher an ${fmt(rounded)}.`, rel, markedMid),
      L("Regel prüfen", n === mid ? `Rechts neben der ${place}stelle steht eine 5 – bei 5 wird **aufgerundet**.`
        : `Die Regel sagt dasselbe: Rechts neben der ${place}stelle steht eine ${d}.`, `${d} ${d >= 5 ? "≥" : "<"} 5 → ${dirWord(rounded === upper)}`),
    ],
  );
  if (level === 2) {
    const c = roundCase(n, exp);
    const nm = neighborMistakes(c);
    const neighborStep = stepW(
      `Zwischen welchen ${place}n liegt ${fmt(n)}?`,
      [text(numW(lower, nm.down), ` < ${fmt(n)} < `, numW(upper, nm.up))],
      `Zahlen mit ${exp} ${exp === 1 ? "Null" : "Nullen"} am Ende sind ${place}. Lies in ${fmt(n)} die Ziffern bis zur ${place}stelle.`,
      `${fmt(lower)} < ${fmt(n)} < ${fmt(upper)}`,
      neighborLines(c),
    );
    neighborStep.hintRetry = `An der ${place}stelle steht die ${digitAt(n, exp)}. Zähle in ${fmt(unit)}er-Schritten bis kurz unter und kurz über ${fmt(n)}.`;
    return {
      steps: [
        neighborStep,
        pointStep,
        decideStep,
      ],
    };
  }
  return { intro: [text(`${fmt(n)} liegt zwischen den ${place}n ${fmt(lower)} und ${fmt(upper)}.${level === 3 ? "" : " Die gestrichelte Linie ist die Mitte."}`)], steps: [pointStep, decideStep] };
}

// runden-mehrere-stellen ---------------------------------------------------------

function mehrereStellen(level: Level, rng: Rng): Draft {
  const exps = level === 1 ? [1, 2] : level === 2 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5];
  const rows = level === 1 ? 2 : 1;
  const numbers: number[] = [];
  for (let r = 0; r < rows; r++) {
    let n: number;
    if (level === 3) {
      // sechsstellig mit 9en, damit Überträge entstehen
      const s = [randomInt(rng, 1, 8), 9, 9, randomInt(rng, 5, 9), randomInt(rng, 0, 9), randomInt(rng, 1, 9)];
      const shift = randomInt(rng, 0, 1);
      if (shift) [s[1], s[2], s[3]] = [randomInt(rng, 0, 8), 9, 9];
      n = Number(s.join(""));
    } else {
      n = randomInt(rng, level === 1 ? 1001 : 10_001, level === 1 ? 9999 : 99_999);
      if (n % 10 === 0) n += 3;
    }
    numbers.push(n);
  }
  const gap = (n: number, exp: number): NumberGap => {
    const unit = 10 ** exp;
    const correct = roundTo(n, unit);
    const c = roundCase(n, exp);
    const row = 1 + numbers.indexOf(n) * exps.length + exps.indexOf(exp);
    // schrittweise gerundet (vom vorigen Ergebnis aus)
    let chain = n;
    for (let e = 1; e <= exp; e++) chain = roundTo(chain, 10 ** e);
    return numW(correct, [
      mk(chain, "Runde immer von der Ausgangszahl aus – nicht vom Ergebnis davor.",
        `Du hast schrittweise gerundet: erst auf Zehner, dann dieses Ergebnis weiter. Dabei kann durch das Aufrunden davor aus einer 4 eine 5 werden – und dann rundest du plötzlich auf.`,
        { tag: "schrittweise gerundet", rule: "Es zählt nur die Ziffer, die in der Ausgangszahl rechts neben der Rundungsstelle steht.",
          next: `Runde direkt von ${fmt(n)} aus: Schau dort auf die Ziffer rechts neben der ${ROUND_PLACE[exp]}stelle.`, nextShow: [placeArrow(c, true)],
          short: `Es zählt die ${c.d} aus ${fmt(n)} – nicht das Ergebnis davor.` }),
      ...roundMistakes(c),
    ].map((item) => ({ ...item, row })));
  };
  const lines: WorkedLine[] = [
    L("Von der Zahl aus", "Du rundest jedes Mal die Zahl aus der Tabelle, nicht dein Ergebnis davor. Es entscheidet die Ziffer rechts neben der Rundungsstelle.", null, placeTable(numbers)),
  ];
  for (const n of numbers) {
    for (const e of exps) {
      const c = roundCase(n, e);
      lines.push(L(numbers.length > 1 ? `${fmt(n)} auf ${ROUND_PLACE[e]}` : `Auf ${ROUND_PLACE[e]}`,
        `Rechts neben der ${ROUND_PLACE[e]}stelle steht eine ${c.d}.${c.carry ? ` Die ${ROUND_PLACE[e]}ziffer 9 wird zu 10 – Übertrag nach links.` : ""}`,
        [`${c.d} ${c.isUp ? "≥" : "<"} 5 → ${dirWord(c.isUp)}`, `${fmt(n)} ≈ ${fmt(c.rounded)}`]));
    }
  }
  const firstCase = roundCase(numbers[0], exps[0]);
  const tableStep = stepW(
    "Runde die Zahl auf die angegebenen Stellen.",
    [{
      t: "table",
      head: [["Zahl"], ...exps.map((e): Inline[] => [`auf ${ROUND_PLACE[e]}`])],
      rows: numbers.map((n): Inline[][] => [[fmt(n)], ...exps.map((e): Inline[] => [gap(n, e)])]),
    }],
    `Beginne mit ${fmt(numbers[0])}: Welche Ziffer steht rechts neben der ${ROUND_PLACE[exps[0]]}stelle? Von welcher Zahl gehst du in der nächsten Spalte aus?`,
    numbers.map((n) => `${fmt(n)}: ` + exps.map((e) => `${ROUND_PLACE[e]} ${fmt(roundTo(n, 10 ** e))}`).join(", ")).join(" · "),
    lines,
  );
  tableStep.hintRetry = `Beginne mit ${fmt(numbers[0])} auf ${ROUND_PLACE[exps[0]]}: Rechts daneben steht die ${firstCase.d}, also ${dirWord(firstCase.isUp)}. ${firstCase.carry
    ? `Aus 9 + 1 wird 10, wohin gehört die 1?`
    : `Welche ${ROUND_PLACE[exps[0]]}zahl kommt heraus?`}`;
  return { steps: [tableStep] };
}

// runden-rueckwaerts ---------------------------------------------------------

const ROUGH_CONTEXTS: { text: (r: string, place: string) => string; min: number; max: number }[] = [
  { text: (r, p) => `Beim Fußballspiel waren etwa ${r} Zuschauer (auf ${p} gerundet).`, min: 1000, max: 80_000 },
  { text: (r, p) => `Der Stadtlauf hatte etwa ${r} Teilnehmer (auf ${p} gerundet).`, min: 500, max: 20_000 },
  { text: (r, p) => `Ins Freibad kamen im Juli etwa ${r} Besucher (auf ${p} gerundet).`, min: 1000, max: 60_000 },
  { text: (r, p) => `Ein Dorf hat etwa ${r} Einwohner (auf ${p} gerundet).`, min: 500, max: 9000 },
  { text: (r, p) => `Beim Schulfest wurden etwa ${r} Lose verkauft (auf ${p} gerundet).`, min: 300, max: 5000 },
  { text: (r, p) => `Die Stadtbücherei hat etwa ${r} Bücher (auf ${p} gerundet).`, min: 5000, max: 90_000 },
  { text: (r, p) => `Der Bus der Linie 7 hatte im Monat etwa ${r} Fahrgäste (auf ${p} gerundet).`, min: 1000, max: 50_000 },
  { text: (r, p) => `Beim Konzert im Stadtpark waren etwa ${r} Gäste (auf ${p} gerundet).`, min: 500, max: 30_000 },
];

const RULE_LO = "Bei 5 rechts neben der Rundungsstelle wird aufgerundet – die Mitte gehört schon zum größeren Nachbarn.";
const RULE_HI = "Die Mitte wird schon aufgerundet – die größte Zahl liegt direkt davor.";

/** Zahlenstrahl von target − unit bis target + unit; die Grenzen (Mitten) gestrichelt */
function rangeLine(target: number, unit: number, marks: { value: number; label: string }[] = []): Content {
  return { t: "numberline", line: { start: target - unit, end: target + unit, step: unit / 10, labelEvery: unit }, dashed: [target - unit / 2, target + unit / 2], marks };
}

function rueckwaerts(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const exp = pickOne(rng, [1, 1, 2]);
    const unit = 10 ** exp;
    const target = randomInt(rng, 2, 9) * unit;
    const lo = target - unit / 2;
    const hi = target + unit / 2 - 1;
    const correct = pickOne(rng, [lo, hi, randomInt(rng, lo, hi)]);
    // Ablenker unten und oben gemischt – die richtige Zahl ist mal die kleinste, mal die größte, mal eine mittlere Option
    const below = shuffle(rng, [lo - 1, lo - unit / 10, target - unit, lo - 2]).filter((v) => v > 0 && v < lo);
    const above = shuffle(rng, [hi + 1, hi + 2, target + unit / 2 + unit / 10, target + unit]).filter((v) => v > hi);
    const nBelow = Math.min(below.length, randomInt(rng, 0, 3));
    const wrong = shuffle(rng, [...below.slice(0, nBelow), ...above.slice(0, 3 - nBelow)]);
    const place = ROUND_PLACE[exp];
    const valueOf = new Map([correct, ...wrong].map((v) => [fmt(v), v]));
    const node = withChoice(choice(rng, fmt(correct), wrong.map(fmt)), (option): Hint | null => {
      const v = valueOf.get(option);
      if (v === undefined) return null;
      const r = roundTo(v, unit);
      const dd = digitAt(v, exp - 1);
      return {
        message: `${option} wird zu ${fmt(r)} gerundet, nicht zu ${fmt(target)}.`,
        why: `Runde ${option} auf ${place}: Rechts neben der ${place}stelle steht eine ${dd}, also wird ${dd >= 5 ? "aufgerundet" : "abgerundet"} – das ergibt ${fmt(r)}.`,
        tag: v < target ? "zu klein" : "zu groß",
        rule: `Zu ${fmt(target)} gehören die Zahlen, die näher an ${fmt(target)} liegen als an ${fmt(target - unit)} und an ${fmt(target + unit)}.`,
        next: "Runde jede Antwort selbst: Welche Ziffer steht rechts neben der Rundungsstelle?", nextShow: [rangeLine(target, unit)],
        row: 2, short: `${option} → ${fmt(r)}, nicht ${fmt(target)}.`,
      };
    });
    const options = node.t === "choice" ? node.options : [];
    return {
      steps: [stepW(
        `Welche Zahl ergibt auf ${ROUND_PLACE[exp]} gerundet ${fmt(target)}?`,
        [node],
        `Vergleiche jede Antwort mit ${fmt(target)}. Liegt sie näher an ${fmt(target)} als an den Nachbarn ${fmt(target - unit)} und ${fmt(target + unit)}?`,
        `Zu ${fmt(target)} werden alle Zahlen von ${fmt(lo)} bis ${fmt(hi)} gerundet – also ${fmt(correct)}.`,
        [
          L("Nachbarn", `Zu ${fmt(target)} wird jede Zahl gerundet, die näher an ${fmt(target)} liegt als an den Nachbar-${place}n.`, `${fmt(target - unit)} | ${fmt(target)} | ${fmt(target + unit)}`),
          L("Grenzen", `Die Grenzen sind die gestrichelten Mitten. Die untere Mitte wird schon zu ${fmt(target)} aufgerundet, die obere schon zum nächsten ${place}.`,
            [`${fmt(lo)} → ${fmt(target)}`, `${fmt(hi + 1)} → ${fmt(target + unit)}`, `passend: ${fmt(lo)} bis ${fmt(hi)}`], rangeLine(target, unit)),
          L("Probe", "Prüfe jede Antwort durch Runden.", options.map((o) => `${o} → ${fmt(roundTo(valueOf.get(o) ?? 0, unit))}`)),
        ],
      )],
    };
  }
  const exp = level === 2 ? pickOne(rng, [1, 1, 2]) : pickOne(rng, [2, 3]);
  const unit = 10 ** exp;
  const target = level === 2 ? randomInt(rng, 2, 99) * unit : randomInt(rng, level === 3 && exp === 3 ? 2 : 6, 80) * unit;
  const lo = target - unit / 2;
  const hi = target + unit / 2 - 1;
  const place = ROUND_PLACE[exp];
  const ctxOptions = level === 3 ? fitting(ROUGH_CONTEXTS, target) : [];
  const ctx = ctxOptions.length ? pickOne(rng, ctxOptions) : null;
  const prev = target - unit;
  const next = target + unit;
  const gaps: Content = text(
    level === 3 && ctx ? "mindestens " : "kleinste Zahl: ",
    numW(lo, [
      mk(prev, `${fmt(prev)} wird zu ${fmt(prev)} gerundet, nicht zu ${fmt(target)}.`,
        `${fmt(prev)} ist selbst schon rund und bleibt beim Runden, wie es ist.`,
        { tag: `Nachbar-${place}`, rule: RULE_LO, next: `Such die Mitte zwischen ${fmt(prev)} und ${fmt(target)} und prüfe, ob sie schon aufgerundet wird.`, nextShow: [rangeLine(target, unit)],
          row: 1, short: `Das ist der Nachbar-${place} selbst.` }),
      mk(lo - 1, `${fmt(lo - 1)} wird noch nicht zu ${fmt(target)} gerundet.`,
        `Prüfe mit der Rundungsregel: Welche Ziffer steht in ${fmt(lo - 1)} rechts neben der ${place}stelle? Gesucht ist die erste Zahl, die schon aufgerundet wird.`,
        { tag: "eins zu klein", rule: RULE_LO, next: "Prüfe die Zahl direkt nach deiner mit der Rundungsregel.", row: 1, short: "Die Zahl wird noch abgerundet." }),
      mk(lo + 1, "Es gibt noch eine kleinere Zahl, die aufgerundet wird.",
        "Deine Zahl wird zwar aufgerundet – aber die Zahl direkt davor auch schon. Die Mitte selbst gehört nämlich dazu.",
        { tag: "Mitte vergessen", rule: RULE_LO, next: "Prüfe die Zahl direkt vor deiner mit der Rundungsregel.", row: 1, short: `Auch ${fmt(lo)} wird schon aufgerundet.` }),
      mk(target, "Es gibt noch kleinere Zahlen, die aufgerundet werden.",
        `${fmt(target)} ergibt gerundet natürlich ${fmt(target)}. Aber auch etwas kleinere Zahlen werden zu ${fmt(target)} aufgerundet.`,
        { tag: "zu groß", rule: RULE_LO, next: `Geh am Zahlenstrahl von ${fmt(target)} nach links bis zur gestrichelten Linie.`, nextShow: [rangeLine(target, unit)],
          row: 1, short: "Auch kleinere Zahlen werden aufgerundet." }),
      mk(prev + 1, `Nicht alle Zahlen über ${fmt(prev)} werden zu ${fmt(target)} gerundet.`,
        `${fmt(prev + 1)} liegt ganz nah an ${fmt(prev)} und wird deshalb zu ${fmt(prev)} abgerundet.`,
        { tag: "zu klein", rule: RULE_LO, next: `Such die Mitte zwischen ${fmt(prev)} und ${fmt(target)}.`, nextShow: [rangeLine(target, unit)],
          row: 1, short: `Sie wird zu ${fmt(prev)} abgerundet.` }),
    ]),
    level === 3 && ctx ? "   höchstens " : "   größte Zahl: ",
    numW(hi, [
      mk(hi + 1, `${fmt(hi + 1)} wird schon zu ${fmt(next)} gerundet.`,
        `Bei ${fmt(hi + 1)} steht rechts neben der ${place}stelle eine 5 – bei 5 wird aufgerundet.`,
        { tag: "Mitte mitgezählt", rule: RULE_HI, next: "Gesucht ist die größte Zahl, die noch abgerundet wird. Prüfe die Zahl direkt vor deiner.",
          row: 2, short: "Die Mitte wird schon aufgerundet." }),
      mk(next - 1, `${fmt(next - 1)} wird zu ${fmt(next)} gerundet.`,
        `${fmt(next - 1)} liegt ganz nah an ${fmt(next)} und wird deshalb aufgerundet.`,
        { tag: "zu groß", rule: RULE_HI, next: `Such die Mitte zwischen ${fmt(target)} und ${fmt(next)}.`, nextShow: [rangeLine(target, unit)],
          row: 2, short: `Sie wird zu ${fmt(next)} aufgerundet.` }),
      mk(target, "Es gibt noch größere Zahlen, die abgerundet werden.",
        `${fmt(target)} ergibt gerundet ${fmt(target)}. Aber auch etwas größere Zahlen werden zu ${fmt(target)} abgerundet.`,
        { tag: "zu klein", rule: RULE_HI, next: `Geh am Zahlenstrahl von ${fmt(target)} nach rechts bis kurz vor die gestrichelte Linie.`, nextShow: [rangeLine(target, unit)],
          row: 2, short: "Auch größere Zahlen werden abgerundet." }),
      mk(next, `${fmt(next)} ist schon der nächste ${place}.`,
        `${fmt(next)} ist selbst rund und bleibt beim Runden ${fmt(next)}.`,
        { tag: `Nachbar-${place}`, rule: RULE_HI, next: `Such die Mitte zwischen ${fmt(target)} und ${fmt(next)} – gehört sie noch dazu?`, nextShow: [rangeLine(target, unit)],
          row: 2, short: `Das ist schon der nächste ${place}.` }),
      exp >= 2 && mk(hi + 1 - unit / 10, "Auch Zahlen zwischen den Strichen gehören dazu.",
        "Dein Wert liegt auf einem Strich, aber zwischen ihm und der nächsten Mitte liegen noch ganze Zahlen.",
        { tag: "nur Striche", rule: RULE_HI, next: "Gesucht ist die allerletzte ganze Zahl vor der Mitte – nicht nur ein Strich.",
          row: 2, short: "Die Zahl muss nicht auf einem Strich liegen." }),
    ]),
  );
  return {
    context: ctx ? "etwa: " + ROUGH_CONTEXTS.indexOf(ctx) : undefined,
    intro: ctx ? [text(ctx.text(fmt(target), place))] : undefined,
    steps: [{
      ...stepW(
      ctx ? "Wie viele können es genau gewesen sein? Gib die kleinste und die größte mögliche Zahl an." : `Welche Zahlen ergeben auf ${place} gerundet ${fmt(target)}? Gib die kleinste und die größte an.`,
      [gaps],
      `Rechne die Mitte zwischen ${fmt(prev)} und ${fmt(target)} aus. Wird diese Mitte schon aufgerundet oder noch abgerundet?`,
      `Zu ${fmt(target)} werden die Zahlen von ${fmt(lo)} bis ${fmt(hi)} gerundet.`,
      [
        L("Nachbarn", `Zu ${fmt(target)} wird alles gerundet, was näher an ${fmt(target)} liegt als an den Nachbar-${place}n.`, `${fmt(prev)} | ${fmt(target)} | ${fmt(next)}`),
        L("Untere Grenze", `Die Mitte zwischen ${fmt(prev)} und ${fmt(target)}. Dort steht rechts neben der ${place}stelle eine 5 → aufrunden. Die Mitte gehört also dazu.`,
          [`(${fmt(prev)} + ${fmt(target)}) : 2 = ${fmt(lo)}`, `${fmt(lo)} → ${fmt(target)}`]),
        L("Obere Grenze", `Die Mitte zwischen ${fmt(target)} und ${fmt(next)} wird schon aufgerundet. Die Zahl direkt davor wird noch abgerundet.`,
          [`(${fmt(target)} + ${fmt(next)}) : 2 = ${fmt(hi + 1)}`, `${fmt(hi + 1)} → ${fmt(next)}`, `${fmt(hi + 1)} − 1 = ${fmt(hi)}`]),
        L("Am Zahlenstrahl", "Alle Zahlen zwischen den gestrichelten Linien ergeben gerundet dieselbe Zahl.", `${fmt(lo)} bis ${fmt(hi)} → ${fmt(target)}`,
          rangeLine(target, unit, [{ value: lo, label: fmt(lo) }, { value: hi, label: fmt(hi) }])),
      ],
      ),
      hintRetry: `Die Mitte zwischen ${fmt(target)} und ${fmt(next)} ist ${fmt(hi + 1)}. Wird ${fmt(hi + 1)} noch zu ${fmt(target)} abgerundet oder schon zu ${fmt(next)} aufgerundet?`,
    }],
  };
}

// runden-stelle-erkennen ---------------------------------------------------------

function stelleErkennen(level: Level, rng: Rng): Draft {
  const exps = level === 1 ? [1, 2, 3] : [1, 2, 3, 4, 5];
  const options = exps.map((e) => ROUND_PLACE[e]);
  const name = pickOne(rng, NAMES);
  // erst die Rundungsstelle (gleichmäßig), dann eine dazu passende Zahl – sonst sind die kleinen Stellen viel häufiger richtig
  const exp = pickOne(rng, exps);
  for (let attempt = 0; attempt < 300; attempt++) {
    const digits = randomInt(rng, Math.max(level === 1 ? 3 : 5, exp + 1), level === 1 ? Math.max(4, exp + 1) : Math.max(6, exp + 1));
    const n = randomInt(rng, 10 ** (digits - 1), 10 ** digits - 1);
    const r = roundTo(n, 10 ** exp);
    if (r === n || r === 0) continue;
    const matching = exps.filter((e) => roundTo(n, 10 ** e) === r);
    // Probe-Tabelle und Hinweise je falscher Stelle
    const table: Content = {
      t: "table",
      head: [["gerundet auf"], ["Ergebnis"]],
      rows: exps.map((e) => [[ROUND_PLACE[e]], [fmt(roundTo(n, 10 ** e))]]),
    };
    const zerosAll = [...String(r)].filter((ch) => ch === "0").length;
    const trailing = String(r).length - String(r).replace(/0+$/, "").length;
    const hintFor = (e: number): Hint => {
      if (level === 2 && e === zerosAll && zerosAll !== trailing) {
        const extraZeros = zerosAll - trailing;
        const preexistingZeros = extraZeros === 1
          ? `Die Null weiter vorn stand schon in ${fmt(n)}; sie ist nicht durchs Runden entstanden.`
          : `Die Nullen weiter vorn standen schon in ${fmt(n)}; sie sind nicht durchs Runden entstanden.`;
        return {
          message: "Nur die Nullen am Ende zeigen die Rundungsstelle.",
          why: `${fmt(r)} enthält ${zerosAll} Nullen. ${preexistingZeros}`,
          tag: "alle Nullen gezählt", rule: "Nur die Nullen am Ende entstehen beim Runden.",
          next: "Zähle nur die Nullen am Ende und prüfe dann durch probeweises Runden.", row: 0,
          short: `Nur die ${nullen(trailing)} am Ende zählen.`,
        };
      }
      const x = roundTo(n, 10 ** e);
      const dd = digitAt(n, e - 1);
      return {
        message: `${fmt(n)} auf ${ROUND_PLACE[e]} gerundet ist ${fmt(x)}, nicht ${fmt(r)}.`,
        why: `Runde ${fmt(n)} probeweise auf ${ROUND_PLACE[e]}: Rechts neben der ${ROUND_PLACE[e]}stelle steht eine ${dd} → ${dirWord(dd >= 5)} → ${fmt(x)}. Das ist nicht ${fmt(r)}.`,
        tag: "falsche Stelle", rule: "Probe: Runde die Zahl auf die Stelle und vergleiche mit dem Ergebnis.",
        next: `Probiere die anderen Stellen genauso aus – bei welcher kommt ${fmt(r)} heraus?`, row: level === 3 ? 0 : 1,
        short: `Auf ${ROUND_PLACE[e]} kommt ${fmt(x)} heraus.`,
      };
    };
    if (level < 3) {
      if (matching.length !== 1) continue;
      // Stufe 2: Rundungszahl hat Nullen auch weiter vorn (z. B. 40 700)
      if (level === 2 && exp <= 3 && !String(r).slice(0, String(r).length - exp).includes("0")) continue;
      return {
        steps: [stepW(
          `${name} hat ${fmt(n)} gerundet und ${fmt(r)} erhalten. Auf welche Stelle wurde gerundet?`,
          [text(`${fmt(n)} ≈ ${fmt(r)}: gerundet auf `, selW(options, exps.indexOf(exp), exps.map((e, o) => (e === exp ? null : { option: o, ...hintFor(e) }))))],
          `Probiere ${fmt(n)} auf allen Stellen in der Auswahl. Bei welcher kommt ${fmt(r)} heraus?`,
          exps.filter((e) => e < digits + 1).map((e) => `${ROUND_PLACE[e]}: ${fmt(roundTo(n, 10 ** e))}`).join(" · "),
          [
            L("Nullen am Ende", `Ein erster Hinweis: ${fmt(r)} endet auf ${nullen(trailing)}. Nur diese Nullen können durchs Runden entstanden sein.`,
              `${ROUND_PLACE[exp]}: ${exp === 1 ? "1 Stelle wird" : `${exp} Stellen werden`} 0`),
            L("Probe", `Runde ${fmt(n)} probeweise auf jede Stelle.`, null, table),
            L("Vergleichen", `Nur beim Runden auf **${ROUND_PLACE[exp]}** kommt ${fmt(r)} heraus.`, `${fmt(n)} ≈ ${fmt(r)}`),
          ],
        )],
      };
    }
    if (matching.length < 2) continue;
    const node = withChoice(multiChoice(rng, matching.map((e) => ROUND_PLACE[e]), options), (option) => hintFor(exps[options.indexOf(option)]), (option) => ({
      message: "Es passt noch eine weitere Stelle.",
      why: "Du hast nicht alle Stellen probiert – manchmal ergibt das Runden auf verschiedene Stellen dieselbe Zahl.",
      tag: "Stelle vergessen", rule: "Runden auf verschiedene Stellen kann dieselbe Zahl ergeben.",
      next: `Runde ${fmt(n)} probeweise auf jede Stelle und vergleiche jedes Mal mit ${fmt(r)}.`,
      row: matching.indexOf(exps[options.indexOf(option)]) > 0 ? 1 + matching.indexOf(exps[options.indexOf(option)]) : 1,
      short: `Auch auf ${option} kommt ${fmt(r)} heraus.`,
    }));
    const list = matching.map((e) => ROUND_PLACE[e]).join(", ");
    return {
      steps: [stepW(
        `${name} hat ${fmt(n)} gerundet und ${fmt(r)} erhalten. Auf welche Stellen kann ${name} gerundet haben? Wähle alle aus.`,
        [node],
        `Runde ${fmt(n)} auf jede Stelle und vergleiche mit ${fmt(r)}. Bei welchen Stellen passt es?`,
        exps.map((e) => `${ROUND_PLACE[e]}: ${fmt(roundTo(n, 10 ** e))}`).join(" · ") + ` → ${list}`,
        [
          L("Probe", `Runde ${fmt(n)} probeweise auf jede Stelle und vergleiche mit ${fmt(r)}.`, null, table),
          L("Vergleichen", `Bei **${list}** kommt jedes Mal ${fmt(r)} heraus – alle diese Stellen sind richtig.`),
          ...matching.slice(1).map((e) => L(`Auch auf ${ROUND_PLACE[e]}`, `Rechts neben der ${ROUND_PLACE[e]}stelle steht in ${fmt(n)} eine ${digitAt(n, e - 1)}.`,
            [`${digitAt(n, e - 1)} ${digitAt(n, e - 1) >= 5 ? "≥" : "<"} 5 → ${dirWord(digitAt(n, e - 1) >= 5)}`, `wieder ${fmt(r)}`])),
        ],
      )],
    };
  }
  return stelleErkennen(1, rng);
}

// runden-fehler-finden ---------------------------------------------------------

interface Statement { n: number; exp: number; shown: number; correct: number }

function correctStatement(rng: Rng, digits: number, exps: number[]): Statement {
  const exp = pickOne(rng, exps.filter((e) => e < digits));
  let n = randomInt(rng, 10 ** (digits - 1), 10 ** digits - 1);
  if (n % 10 ** exp === 0) n += 10 ** (exp - 1) * 3;
  const r = roundTo(n, 10 ** exp);
  return { n, exp, shown: r, correct: r };
}

type ErrorKind = "falsche Richtung" | "schrittweise gerundet" | "Übertrag vergessen" | "falsche Ziffer" | "falsche Stelle" | "10 eingetragen";

function fehlerFinden(level: Level, rng: Rng): Draft {
  const exps = level === 1 ? [1, 2] : level === 2 ? [2, 3] : [2, 3, 4];
  const digits = level === 1 ? 3 : level === 2 ? 4 : 5;
  // Fehlerarten mischen (sonst merkt man sich das Muster je Stufe); Stufe 2/3 behalten ihre Kernfehler als häufigsten
  const kinds: ErrorKind[] = level === 1 ? ["falsche Richtung"]
    : level === 2 ? ["schrittweise gerundet", "schrittweise gerundet", "falsche Richtung", "falsche Ziffer", "falsche Stelle"]
      : ["Übertrag vergessen", "Übertrag vergessen", "falsche Richtung", "falsche Stelle", "10 eingetragen"];
  let wrong: Statement | null = null;
  let why: ErrorKind = kinds[0];
  for (let attempt = 0; attempt < 300 && !wrong; attempt++) {
    const exp = pickOne(rng, exps);
    const unit = 10 ** exp;
    const kind = pickOne(rng, kinds);
    let n = randomInt(rng, 10 ** (digits - 1), 10 ** digits - 1);
    if (kind === "schrittweise gerundet") {
      // Ziffer hinter der Rundungsstelle 4, danach ≥ 5 → schrittweises Runden ergibt Falsches
      const q = unit / 10;
      n = Math.floor(n / unit) * unit + 4 * q + randomInt(rng, Math.max(1, q / 2), q - 1);
    }
    if (level === 3) {
      // 9 an der Rundungsstelle, Ziffer dahinter ≥ 5 → Übertrag
      const q = unit / 10;
      n = Math.floor(n / (unit * 10)) * unit * 10 + 9 * unit + randomInt(rng, 5, 9) * q + randomInt(rng, 0, q - 1);
      if (digitAt(n, exp + 1) === 9) continue;
    }
    const correct = roundTo(n, unit);
    const down = Math.floor(n / unit) * unit;
    let shown: number;
    if (kind === "falsche Richtung") shown = down === correct ? correct + unit : correct - unit;
    else if (kind === "schrittweise gerundet") { shown = n; for (let e = 1; e <= exp; e++) shown = roundTo(shown, 10 ** e); }
    else if (kind === "Übertrag vergessen") shown = Math.floor(n / (unit * 10)) * unit * 10;
    else if (kind === "falsche Ziffer") shown = digitAt(n, exp) >= 5 ? down + unit : down;
    else if (kind === "falsche Stelle") shown = roundTo(n, unit / 10);
    else shown = Number(`${Math.floor(n / (unit * 10))}10${"0".repeat(exp)}`);
    if (kind === "falsche Ziffer" && (digitAt(n, exp) >= 5) === (digitAt(n, exp - 1) >= 5)) continue;
    if (kind === "falsche Stelle" && n % 10 === 0) continue;
    if (kind === "Übertrag vergessen" && level !== 3) continue;
    if (kind === "10 eingetragen" && level !== 3) continue;
    if (shown === correct || shown <= 0 || n % 10 === 0) continue;
    why = kind;
    wrong = { n, exp, shown, correct };
  }
  const w = wrong ?? { n: 347, exp: 1, shown: 340, correct: 350 };
  const others: Statement[] = [];
  while (others.length < 3) {
    const candidate = correctStatement(rng, digits, exps);
    if (candidate.n !== w.n && !others.some((o) => o.n === candidate.n)) others.push(candidate);
  }
  const statements = shuffle(rng, [w, ...others]);
  const names = sample(rng, NAMES, 4);
  const lines = statements.map((st, i) => `${names[i]}: ${fmt(st.n)} ≈ ${fmt(st.shown)} (auf ${ROUND_PLACE[st.exp]})`);
  const wrongLine = lines[statements.indexOf(w)];
  const wrongName = wrongLine.split(":")[0];
  const wPlace = ROUND_PLACE[w.exp];
  const explain = {
    "falsche Richtung": `Die Ziffer hinter der ${wPlace}stelle ist ${digitAt(w.n, w.exp - 1)} → ${digitAt(w.n, w.exp - 1) >= 5 ? "aufrunden" : "abrunden"}.`,
    "schrittweise gerundet": `Es wurde schrittweise gerundet. Entscheidend ist nur die Ziffer direkt hinter der ${wPlace}stelle: ${digitAt(w.n, w.exp - 1)} → abrunden.`,
    "Übertrag vergessen": `Aus der 9 wird beim Aufrunden 10 – die 1 wandert als Übertrag zur nächsten Stelle.`,
    "falsche Ziffer": `Entscheidend ist die Ziffer direkt hinter der ${wPlace}stelle: ${digitAt(w.n, w.exp - 1)} → ${digitAt(w.n, w.exp - 1) >= 5 ? "aufrunden" : "abrunden"}.`,
    "falsche Stelle": `Gefragt war das Runden auf ${wPlace} – das Ergebnis ist aber auf ${ROUND_PLACE[w.exp - 1]} gerundet.`,
    "10 eingetragen": "In eine Stelle passt nur eine Ziffer: aus 9 + 1 wird 0, und die 1 wandert als Übertrag zur nächsten Stelle.",
  }[why] ?? "";
  const wc = roundCase(w.n, w.exp);
  const WR = roundRows(wc);
  const shownDetail: Record<string, { why: string } & Detail> = {
    "falsche Richtung": { why: `${wrongName} hat in die falsche Richtung gerundet. Entscheidend ist nur die Ziffer direkt rechts neben der ${wPlace}stelle.`,
      tag: "falsche Richtung", rule: RULE_DIR, next: `Such diese Ziffer in ${fmt(w.n)}.`, nextShow: [placeArrow(wc, true)], row: WR.digit,
      short: `Hier entscheidet die ${wc.d}.` },
    "schrittweise gerundet": { why: `${wrongName} hat schrittweise gerundet: erst auf Zehner, dann das Ergebnis weiter. Dabei kann eine Ziffer durch das erste Aufrunden größer werden.`,
      tag: "schrittweise gerundet", rule: "Es zählt nur die Ziffer, die in der Ausgangszahl rechts neben der Rundungsstelle steht.",
      next: `Runde direkt von ${fmt(w.n)} aus – nur die Ziffer, die dort rechts neben der ${wPlace}stelle steht, zählt.`, nextShow: [placeArrow(wc, true)], row: WR.digit,
      short: `Es zählt die ${wc.d} aus ${fmt(w.n)}.` },
    "Übertrag vergessen": { why: `${wrongName} hat den Übertrag vergessen. An der ${wPlace}stelle steht eine 9; beim Aufrunden wird daraus 10.`,
      tag: "Übertrag vergessen", rule: "9 + 1 = 10: 0 schreiben, 1 an die Stelle links weitergeben.",
      next: "Schreib an die Rundungsstelle 0 und gib die 1 an die Stelle links daneben weiter.", row: WR.carry,
      short: "Aus der 9 wird 10 – die 1 wandert nach links." },
  };
  shownDetail["falsche Ziffer"] = { why: `${wrongName} hat auf die ${wPlace}ziffer ${wc.r} geschaut statt auf die Ziffer dahinter.`,
    tag: "falsche Ziffer", rule: RULE_DIR, next: `Such die Ziffer rechts neben der ${wPlace}stelle in ${fmt(w.n)}.`, nextShow: [placeArrow(wc, true)], row: WR.digit,
    short: `Hier entscheidet die ${wc.d} – nicht die ${wc.r}.` };
  shownDetail["falsche Stelle"] = { why: `${wrongName} hat auf ${ROUND_PLACE[w.exp - 1]} gerundet – gefragt war ${wPlace}.`,
    tag: `auf ${ROUND_PLACE[w.exp - 1]} gerundet`, rule: "Die Rundungsstelle ist die Stelle, auf die gerundet wird. Nur rechts von ihr werden Nullen.",
    next: `Zähle in der Tafel von rechts ab bis zur ${wPlace}stelle.`, nextShow: [placeArrow(wc)], row: WR.place,
    short: `Das ist auf ${ROUND_PLACE[w.exp - 1]} gerundet.` };
  shownDetail["10 eingetragen"] = { why: `${wrongName} hat in die ${wPlace}stelle „10“ geschrieben. In eine Stelle passt aber nur eine Ziffer.`,
    tag: "10 eingetragen", rule: "In jede Stelle passt nur eine Ziffer: 0 schreiben, 1 an die Stelle links weitergeben.",
    next: `Schreib an die ${wPlace}stelle nur die 0. Wohin gehört die 1?`, row: WR.carry, short: "Nur die 0 bleibt stehen, die 1 wandert nach links." };
  const { why: shownWhy, ...shownRest } = shownDetail[why] ?? shownDetail["falsche Richtung"];
  const shown = { why: shownWhy };
  const choiceNode: Content = withChoice({ t: "choice", options: lines, answer: [lines.indexOf(wrongLine)] }, (_option, index): Hint | null => {
    const st = statements[index];
    if (st === w) return null;
    const c = roundCase(st.n, st.exp);
    return {
      message: `${names[index]} hat richtig gerundet.`,
      why: `Runde selbst: ${fmt(st.n)} auf ${ROUND_PLACE[st.exp]} – rechts neben der ${ROUND_PLACE[st.exp]}stelle steht eine ${c.d}, also ${dirWord(c.isUp)}. Das ergibt genau das Ergebnis von ${names[index]}.`,
      tag: "richtig gerundet", rule: RULE_DIR, next: "Prüfe die anderen Kinder genauso: selbst runden und vergleichen.", row: index,
      short: `${names[index]} hat richtig gerundet.`,
    };
  });
  const firstStatement = statements[0];
  const firstRound = roundCase(firstStatement.n, firstStatement.exp);
  const firstStep = stepW(
    "Vier Kinder haben gerundet. Wer hat einen Fehler gemacht?",
    [choiceNode],
    `Prüfe die Kinder nacheinander. Beginne mit ${names[0]}: ${fmt(firstStatement.n)} auf ${ROUND_PLACE[firstStatement.exp]} runden.`,
    `${wrongName} hat falsch gerundet. ${explain}`,
    [
      ...statements.map((st, i) => {
        const c = roundCase(st.n, st.exp);
        return L(names[i], `${fmt(st.n)} auf ${ROUND_PLACE[st.exp]}: Rechts daneben steht eine ${c.d}.${st === w ? ` ${names[i]} hat aber ${fmt(st.shown)} – **falsch**.` : " Stimmt."}`,
          [`${c.d} ${c.isUp ? "≥" : "<"} 5 → ${dirWord(c.isUp)}`, st === w ? `${fmt(st.shown)} passt nicht` : `${fmt(st.n)} ≈ ${fmt(st.correct)}`]);
      }),
      L("Fehler gefunden", `**${wrongName}** hat einen Fehler gemacht. ${explain}`),
    ],
  );
  firstStep.hintRetry = `Beginne mit ${names[0]}: ${fmt(firstStatement.n)} auf ${ROUND_PLACE[firstStatement.exp]}: Rechts daneben steht die ${firstRound.d}, also ${dirWord(firstRound.isUp)}. Vergleiche das mit dem Ergebnis von ${names[0]}.`;
  const secondStep = stepW(
    "Wie lautet das richtige Ergebnis?",
    [text(`${fmt(w.n)} ≈ `, numW(w.correct, [mk(w.shown, "Das ist das falsche Ergebnis des Kindes.", shown.why, shownRest), ...roundMistakes(wc)]), ` (auf ${ROUND_PLACE[w.exp]})`)],
    `Schau auf die Ziffer, die in ${fmt(w.n)} selbst rechts neben der ${wPlace}stelle steht.`,
    `${fmt(w.n)} ≈ ${fmt(w.correct)}`,
    roundLines(wc),
  );
  secondStep.hintRetry = `Rechts neben der ${wPlace}stelle steht die ${wc.d}, also ${dirWord(wc.isUp)}. ${wc.carry
    ? "Aus der 9 an der Rundungsstelle wird 10, die 1 wandert nach links."
    : `Wird die ${wPlace}ziffer dadurch größer oder bleibt sie?`}`;
  return { steps: [firstStep, secondStep] };
}

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

export const rundenBlocks: BlockDef[] = [
  rundenStelle,
  block("runden-zahlenstrahl", [1, 2, 3], rundenZahlenstrahl),
  block("runden-mehrere-stellen", [1, 2, 3], mehrereStellen),
  block("runden-rueckwaerts", [1, 2, 3], rueckwaerts),
  block("runden-stelle-erkennen", [1, 2, 3], stelleErkennen),
  block("runden-fehler-finden", [1, 2, 3], fehlerFinden),
];
