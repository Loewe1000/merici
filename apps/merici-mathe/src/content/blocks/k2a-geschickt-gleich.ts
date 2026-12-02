// Kapitel 2.1 Addieren und Subtrahieren: Summe und Differenz gleich halten (Klasse 5, nur natürliche Zahlen, im Kopf).
// Summe: Wird ein Summand größer, muss der andere um genau so viel kleiner werden (gegensinnig).
// Differenz: Beide Zahlen werden um dasselbe größer oder kleiner (gleichsinnig).
// Rechenzeichen wie im Buch: + −   (Minus als U+2212)

import type { BlockDef, Level, Mistake, Rng } from "../types";
import {
  chance, choice, FEMALE, fmt, guardReveals, calcSlips, mistake as baseMistake, NAMES, num, pick, randInt, step, text, line, selText, withChoiceMistakes,
  type Draft, type OptionMistake,
} from "./util-k2a";
import type { Kind } from "./k2-kinds";

/** Fehlerhinweise mit Begründung brauchen eine Fehlerart (Stichwort, nächster Handgriff, Zeile im Lösungsweg) */
const mistake = (value: number, message: string, why?: string, kind?: Kind): Mistake => baseMistake(value, message, why, kind ?? (why ? "kopf.gleich-veraendern" : undefined));

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate: (level: Level, rng: Rng) => guardReveals(generate(level, rng), id) });

const slips = (a: number, op: "+" | "−", b: number): Mistake[] => calcSlips(a, op, b, "Bei", true).map((s) => mistake(s.value, s.message.replace(/ – /g, ", "), s.why.replace(/ – /g, ", "), s.kind));
const moreLess = (d: number) => (d > 0 ? "mehr" : "weniger");
const biggerSmaller = (d: number) => (d > 0 ? "größer" : "kleiner");
const nearestTen = (n: number) => Math.round(n / 10) * 10;
/** Zahl, die nicht auf 0 oder 5 endet: Der Weg zur nächsten Zehnerzahl ist dann eindeutig (1 bis 4 Schritte). */
const roundable = (n: number) => n % 5 !== 0;

interface Pair { name: string; she: boolean }
const person = (rng: Rng): Pair => {
  const name = pick(rng, NAMES);
  return { name, she: FEMALE.has(name) };
};

// ---------------------------------------------------------------------------
// Stufe 1: Summe, eine Zahl wird rund, die andere gleicht aus
// Stufe 2: Differenz, beide Zahlen gleich verändert, dann das Ergebnis

/** Fehler beim Ergebnis der leichteren Aufgabe: Rechenfehler, falsche Rechenart, unnötiger Ausgleich am Ende. */
function resultMistakes(first: number, op: "+" | "−", second: number, value: number, d: number, task: { a: number; b: number; a2: number; b2: number }): Mistake[] {
  const dd = Math.abs(d);
  const done = `${task.a} wird zu ${task.a2} und ${task.b} zu ${task.b2}. Dabei wurde schon ausgeglichen, die Rechnung bleibt gleichwertig. Du musst am Ende nichts mehr verändern.`;
  const list: Mistake[] = [...slips(first, op, second)];
  list.push(op === "+"
    ? mistake(Math.abs(first - second), "Hier steht plus.", `Du hast die kleinere Zahl von der größeren abgezogen. In der leichteren Aufgabe steht aber ein Plus.`, "op.plus-minus")
    : mistake(first + second, "Hier steht minus.", `Du hast die beiden Zahlen addiert. In der leichteren Aufgabe steht aber ein Minus.`, "op.plus-minus"));
  list.push({ ...mistake(value + dd, "Das Ergebnis bleibt, wie es ist.", done), tag: "unnötig ausgeglichen" });
  list.push({ ...mistake(value - dd, "Das Ergebnis bleibt, wie es ist.", done), tag: "unnötig ausgeglichen" });
  return list;
}

function summeAusgleichen(rng: Rng): Draft {
  for (let i = 0; i < 500; i++) {
    const r = randInt(rng, 12, 88);          // diese Zahl wird rund
    if (r % 10 === 0 || !roundable(r)) continue;
    const R = nearestTen(r);
    const d = R - r;                         // 1 bis 4, mit Vorzeichen
    // Die ausgleichende Zahl wird ebenfalls rund, sonst wäre die neue Aufgabe kaum leichter (78 + 32 = 80 + 30)
    const o2 = randInt(rng, 1, 9) * 10;
    const o = o2 + d;
    if (o === r || o > 99) continue;
    const S = r + o;
    const second = chance(rng, 0.5);         // true: die zweite Zahl wird rund
    const left = second ? `${o} + ${r}` : `${r} + ${o}`;
    const rightParts = (gap: ReturnType<typeof num>) => second ? [gap, ` + ${R}`] : [`${R} + `, gap];
    const rightText = second ? `${o2} + ${R}` : `${R} + ${o2}`;
    const dd = Math.abs(d);
    const p = person(rng);
    const roundedWay = `${r} wird zu ${R}, das ist ${dd} ${moreLess(d)}.`;
    const wrongWay = d > 0 ? o + d : o - dd;
    const ten = nearestTen(o);
    const gapMistakes: Mistake[] = [
      mistake(wrongWay, `${r} wird ${biggerSmaller(d)}. Die andere Zahl muss ${biggerSmaller(-d)} werden.`,
        `${R} ist ${dd} ${moreLess(d)} als ${r}. Damit die Summe gleich bleibt, muss die andere Zahl um ${dd} ${biggerSmaller(-d)} werden. Du hast sie ${biggerSmaller(d)} gemacht. Bei einer Summe gleichen sich die Änderungen aus.`, "hilf.ausgleich-richtung"),
      mistake(o, `Die zweite Zahl muss sich auch ändern.`,
        `Du hast ${o} einfach übernommen. ${r} wurde aber zu ${R} verändert. Damit die Summe gleich bleibt, muss sich auch ${o} ändern.`, "hilf.ausgleich-fehlt"),
    ];
    if (ten !== o2 && ten !== o) {
      gapMistakes.push(mistake(ten, "Die Zahl wird nicht auch rund gemacht.",
        `${o} verändert sich um genau so viel wie ${r}, also um ${dd}. Es soll nicht noch eine runde Zahl entstehen.`, "hilf.ausgleich-menge"));
    }
    const eq = `${left} = ${rightText}`;
    return {
      intro: [text(`${p.name} rechnet ${left} im Kopf und macht aus ${r} eine runde Zahl. Die Summe soll sich dabei nicht ändern.`)],
      steps: [
        {
          ...step(
            "Ergänze die fehlende Zahl.",
            [text(`${left} = `, ...rightParts(num(o2, gapMistakes)))],
            `Vergleiche ${r} und ${R}. Was ist anders geworden?`,
            `${eq}. ${roundedWay} Bei ${o} ${d > 0 ? "nimmst du" : "gibst du"} ${dd} ${d > 0 ? "weg" : "dazu"}.`,
            [
              line(`${roundedWay}`),
              line(`Damit die Summe gleich bleibt, ${p.she ? "muss sie" : "muss er"} bei ${o} genau ${dd} ${d > 0 ? "wegnehmen" : "dazugeben"}. Eine Summe bleibt gleich, wenn eine Zahl so viel mehr wird, wie die andere weniger wird.`),
              line(`${o} ${d > 0 ? "−" : "+"} ${dd} = **${o2}**.`),
            ],
          ),
          hintRetry: `${r} wird zu ${R}, das ist ${dd} ${moreLess(d)}. Bei ${o} muss dann ${dd} ${d > 0 ? "weg" : "dazu"}, damit die Summe gleich bleibt.`,
        },
        {
          ...step(
            "Rechne jetzt die leichtere Aufgabe. Sie hat dasselbe Ergebnis wie die erste.",
            [text(`${eq} = `, num(S, resultMistakes(second ? o2 : R, "+", second ? R : o2, S, d, { a: r, b: o, a2: R, b2: o2 })))],
            "Welche der beiden Aufgaben ist leichter zu rechnen?",
            `${rightText} = ${fmt(S)}. Die Summe ist dieselbe wie bei ${left}.`,
            [
              line(`Rechne die leichtere Aufgabe ${rightText}. Die runde Zahl ${R} hilft dabei.`),
              line(`${rightText} = **${fmt(S)}**.`),
              line(`Zur Kontrolle. ${left} ergibt auch ${fmt(S)}. Die Summe ist gleich geblieben.`),
            ],
          ),
          hintRetry: `Rechne ${rightText}. Beide Zahlen sind jetzt runde Zehnerzahlen, du rechnest nur mit Zehnern.`,
        },
      ],
    };
  }
  return summeAusgleichen(rng);
}

function differenzGleichsinnig(rng: Rng): Draft {
  for (let i = 0; i < 500; i++) {
    const b = randInt(rng, 12, 89);          // Zahl, die abgezogen wird, wird rund
    if (b % 10 === 0 || !roundable(b)) continue;
    const R = nearestTen(b);
    const d = R - b;                         // 1 bis 4, mit Vorzeichen
    const a = randInt(rng, 21, 99);
    if (a % 10 === 0) continue;
    const diff = a - b;
    if (diff < 8 || diff > 70) continue;
    const a2 = a + d;
    if (a2 > 100) continue;
    const dd = Math.abs(d);
    const p = person(rng);
    const eq = `${a} − ${b} = ${a2} − ${R}`;
    const dirWay = `${a} wird zu ${a2}, das ist ${dd} ${moreLess(d)}.`;
    const gapMistakes: Mistake[] = [
      mistake(d > 0 ? b - dd : b + dd, `Beide Zahlen werden gleich verändert.`,
        `${a2} ist ${dd} ${moreLess(d)} als ${a}. Bei einer Differenz muss auch ${b} um ${dd} ${biggerSmaller(d)} werden. Du hast ${b} in die andere Richtung verändert. Das gilt nur bei einer Summe.`, "hilf.ausgleich-richtung"),
      mistake(b, `Die zweite Zahl muss sich auch ändern.`,
        `Du hast ${b} einfach übernommen. ${a} wurde aber zu ${a2} verändert. Dann ändert sich auch die Differenz, wenn ${b} gleich bleibt.`, "hilf.ausgleich-fehlt"),
    ];
    return {
      intro: [text(`${p.name} rechnet ${a} − ${b} im Kopf und macht aus ${b} eine runde Zahl. Die Differenz soll sich dabei nicht ändern.`)],
      steps: [
        {
          ...step(
            "Ergänze die fehlende Zahl.",
            [text(`${a} − ${b} = ${a2} − `, num(R, gapMistakes))],
            `Vergleiche ${a} und ${a2}. Was ist anders geworden?`,
            `${eq}. ${dirWay} Bei ${b} geht es genauso, ${dd} ${moreLess(d)}.`,
            [
              line(dirWay),
              line(`Damit die Differenz gleich bleibt, ${p.she ? "macht sie" : "macht er"} auch ${b} um ${dd} ${biggerSmaller(d)}. Eine Differenz bleibt gleich, wenn beide Zahlen um dasselbe größer oder kleiner werden.`),
              line(`${b} ${d > 0 ? "+" : "−"} ${dd} = **${R}**.`),
            ],
          ),
          hintRetry: `${a} wird zu ${a2}, das ist ${dd} ${moreLess(d)}. Bei ${b} musst du genauso viel ${d > 0 ? "dazugeben" : "wegnehmen"}, nicht andersherum.`,
        },
        {
          ...step(
            "Rechne jetzt die leichtere Aufgabe. Sie hat dasselbe Ergebnis wie die erste.",
            [text(`${eq} = `, num(diff, resultMistakes(a2, "−", R, diff, d, { a, b, a2, b2: R })))],
            "Welche der beiden Aufgaben ist leichter zu rechnen?",
            `${a2} − ${R} = ${diff}. Die Differenz ist dieselbe wie bei ${a} − ${b}.`,
            [
              line(`Rechne die leichtere Aufgabe ${a2} − ${R}. Die runde Zahl ${R} hilft dabei.`),
              line(`${a2} − ${R} = **${diff}**.`),
              line(`Zur Kontrolle. ${a} − ${b} ergibt auch ${diff}. Die Differenz ist gleich geblieben.`),
            ],
          ),
          hintRetry: `Rechne ${a2} − ${R}. Ziehe nur die Zehner ab, die Einer von ${a2} bleiben.`,
        },
      ],
    };
  }
  return differenzGleichsinnig(rng);
}

// ---------------------------------------------------------------------------
// Stufe 3: Stimmt die Gleichung? Mit Begründung per Auswahl

/** Vier Fälle: Summe gegensinnig (richtig), Summe gleichsinnig (falsch), Differenz gleichsinnig (richtig), Differenz gegensinnig (falsch) */
const CASES = [
  { op: "+", same: false }, { op: "+", same: true }, { op: "−", same: true }, { op: "−", same: false },
] as const;

function gleichungPruefen(rng: Rng): Draft {
  for (let i = 0; i < 500; i++) {
    const c = pick(rng, CASES);
    const { op, same } = c;
    const r = randInt(rng, 12, 88);
    if (r % 10 === 0 || !roundable(r)) continue;
    const R = nearestTen(r);
    const d = R - r;
    const dd = Math.abs(d);
    const o = randInt(rng, 21, 99);
    if (o % 10 === 0) continue;
    let x: number, y: number, x2: number, y2: number;
    if (op === "+") {
      const second = chance(rng, 0.5);
      const o2 = same ? o + d : o - d;
      if (o2 < 10 || o2 > 100) continue;
      [x, y, x2, y2] = second ? [o, r, o2, R] : [r, o, R, o2];
    } else {
      // Differenz: die Zahl, die abgezogen wird, wird rund
      const diff = o - r;
      if (diff < 10 || diff > 70) continue;
      const a2 = same ? o + d : o - d;
      if (a2 > 100) continue;
      [x, y, x2, y2] = [o, r, a2, R];
    }
    const dx = x2 - x, dy = y2 - y;
    const value = (p: number, q: number) => (op === "+" ? p + q : p - q);
    const v1 = value(x, y), v2 = value(x2, y2);
    const ok = v1 === v2;
    // Kriterium im Generator: richtig genau dann, wenn bei der Summe gegensinnig, bei der Differenz gleichsinnig verändert wird
    if (ok !== (op === "+" ? !same : same)) continue;
    if (v1 < 1 || v2 < 1) continue;
    const word = op === "+" ? "Summe" : "Differenz";
    const stmt = `${x} ${op} ${y} = ${x2} ${op} ${y2}`;
    const p = person(rng);

    // Beschreibung der Änderungen (stimmt) und eine falsche Beschreibung (andere Richtung der zweiten Zahl)
    const descTrue = same
      ? `${x} und ${y} werden beide um ${dd} ${biggerSmaller(dx)}.`
      : `${x} wird um ${dd} ${biggerSmaller(dx)}, ${y} um ${dd} ${biggerSmaller(dy)}.`;
    const descFalse = same
      ? `${x} wird um ${dd} ${biggerSmaller(dx)}, ${y} um ${dd} ${biggerSmaller(-dx)}.`
      : `${x} und ${y} werden beide um ${dd} ${biggerSmaller(dx)}.`;
    const lookFalse = same
      ? `Vergleiche die Zahlen genau. ${y} wird zu ${y2}. Das ist ${biggerSmaller(dy)}. Es werden beide Zahlen ${biggerSmaller(dx)}.`
      : `Vergleiche die Zahlen genau. ${y} wird zu ${y2}. Das ist ${biggerSmaller(dy)}, ${y} wird also nicht in dieselbe Richtung verändert wie ${x}.`;

    // Folgerungen
    const outcome = {
      "+same": `Die Summe wird um ${2 * dd} ${biggerSmaller(dx)}.`,
      "+opp": "Was die eine Zahl mehr hat, hat die andere weniger. Die Summe bleibt gleich.",
      "−same": "Der Abstand der beiden Zahlen bleibt gleich. Die Differenz bleibt gleich.",
      "−opp": `Die Differenz wird um ${2 * dd} ${biggerSmaller(dx)}.`,
    } as const;
    const key = `${op}${same ? "same" : "opp"}` as keyof typeof outcome;
    const correct = `${descTrue} ${outcome[key]}`;

    const wrong: { opt: string; message: string; why: string; kind?: Kind; tag?: string }[] = [];
    if (op === "+" && same) {
      wrong.push(
        { opt: `${descTrue} Die Summe bleibt gleich.`, message: "Bei einer Summe ist es anders.", why: `Bei einer Summe bleibt nichts gleich, wenn beide Zahlen in dieselbe Richtung gehen. Das gilt für eine Differenz, nicht für eine Summe. Hier kommt zweimal ${dd} dazu oder weg.`, kind: "hilf.ausgleich-richtung" },
        { opt: `${descTrue} Die Summe wird nur um ${dd} ${biggerSmaller(dx)}.`, message: "Es sind zwei Änderungen.", why: `Beide Zahlen ändern sich um ${dd}. Die Summe ändert sich dann zweimal um ${dd}, nicht nur einmal.`, kind: "hilf.zuviel-menge" },
        { opt: `${descFalse} ${outcome["+opp"]}`, message: "Lies die Zahlen noch einmal genau.", why: lookFalse, tag: "Zahlen nicht verglichen" },
      );
    } else if (op === "+") {
      wrong.push(
        { opt: `${descTrue} Die Summe wird um ${dd} ${biggerSmaller(dx)}.`, message: "Auch die andere Zahl ändert sich.", why: `Du hast nur ${x} beachtet. ${y} ändert sich auch, und zwar in die andere Richtung. Beide Änderungen zusammen heben sich auf.`, kind: "hilf.ausgleich-fehlt" },
        { opt: `${descTrue} Beide Zahlen müssten gleich verändert werden. Darum ist die Gleichung falsch.`, message: "Bei einer Summe ist es andersherum.", why: `Gleich verändert werden beide Zahlen nur bei einer Differenz. Bei einer Summe sollen sich die Änderungen ausgleichen. Was die eine Zahl mehr hat, hat die andere weniger.`, kind: "hilf.ausgleich-richtung" },
        { opt: `${descFalse} Die Summe wird um ${2 * dd} ${biggerSmaller(dx)}.`, message: "Lies die Zahlen noch einmal genau.", why: lookFalse, tag: "Zahlen nicht verglichen" },
      );
    } else if (same) {
      wrong.push(
        { opt: `${descTrue} Die Differenz wird um ${2 * dd} ${biggerSmaller(dx)}.`, message: "Bei einer Differenz ist es anders.", why: `Bei einer Summe zählen beide Änderungen zusammen. Bei einer Differenz gleichen sie sich aus, weil beide Zahlen gleich weit gehen. Der Abstand der beiden Zahlen bleibt gleich.`, kind: "hilf.ausgleich-richtung" },
        { opt: `${descTrue} Die Differenz wird um ${dd} ${biggerSmaller(dx)}.`, message: "Auch die zweite Zahl ändert sich.", why: `Du hast nur ${x} beachtet. ${y} ändert sich auch, und zwar um genau so viel. Darum bleibt der Abstand der beiden Zahlen gleich.`, kind: "hilf.ausgleich-fehlt" },
        { opt: `${descFalse} Die Differenz wird um ${2 * dd} ${biggerSmaller(dx)}.`, message: "Lies die Zahlen noch einmal genau.", why: lookFalse, tag: "Zahlen nicht verglichen" },
      );
    } else {
      wrong.push(
        { opt: `${descTrue} Das gleicht sich aus. Die Differenz bleibt gleich.`, message: "Ausgleichen gilt bei einer Summe.", why: `Ausgleichen gilt für eine Summe. Bei einer Differenz wirken die beiden Änderungen in dieselbe Richtung. Der Abstand der beiden Zahlen ändert sich.`, kind: "hilf.ausgleich-richtung" },
        { opt: `${descTrue} Die Differenz wird nur um ${dd} ${biggerSmaller(dx)}.`, message: "Es sind zwei Änderungen.", why: `Beide Zahlen ändern sich um ${dd}, und beide verändern die Differenz in dieselbe Richtung. Das macht zusammen mehr als ${dd}.`, kind: "hilf.zuviel-menge" },
        { opt: `${descFalse} ${outcome["−same"]}`, message: "Lies die Zahlen noch einmal genau.", why: lookFalse, tag: "Zahlen nicht verglichen" },
      );
    }

    const optionMistakes: OptionMistake[] = wrong.map((w) => [w.opt, w.message, w.why, w.kind ?? "kopf.begruendung"]);
    const picker = withChoiceMistakes(choice(rng, correct, wrong.map((w) => w.opt)), optionMistakes);
    // Fehlerhinweise ohne Fehlerart bekommen ihr Stichwort hier
    if (picker.t === "choice" && picker.mistakes) {
      for (const m of picker.mistakes) {
        const own = wrong.find((w) => picker.options[m.option] === w.opt);
        if (own?.tag) (m as { tag?: string }).tag = own.tag;
      }
    }

    const verdictRight = "richtig", verdictWrong = "falsch";
    const sidesWhy = `Rechne beide Seiten aus. ${x} ${op} ${y} = ${v1} und ${x2} ${op} ${y2} = ${v2}. ${ok ? "Die Ergebnisse sind gleich." : "Die Ergebnisse sind nicht gleich."}`;
    const verdictMistakes: OptionMistake[] = [[ok ? verdictWrong : verdictRight, "Rechne beide Seiten aus und vergleiche.", sidesWhy, "gen.vergleichen"]];

    return {
      intro: [text(`${p.name} rechnet im Kopf und ändert dazu die Zahlen. Die ${word} soll gleich bleiben.`)],
      steps: [
        {
          ...step(
            `Stimmt das, was ${p.name} aufgeschrieben hat? Entscheide.`,
            [text({ bold: stmt }), text("Die Gleichung ist ", selText([verdictRight, verdictWrong], ok ? verdictRight : verdictWrong, verdictMistakes), ".")],
            "Schau auf die Zahlen links und rechts. Wie haben sie sich verändert?",
            `${stmt} ist ${ok ? verdictRight : verdictWrong}. ${x} ${op} ${y} = ${v1} und ${x2} ${op} ${y2} = ${v2}.`,
            [
              line(`Vergleiche die Zahlen. ${descTrue}`),
              line(`Rechne zur Kontrolle beide Seiten. ${x} ${op} ${y} = ${v1}. ${x2} ${op} ${y2} = ${v2}.`),
              line(`Die Ergebnisse sind ${ok ? "gleich" : "nicht gleich"}. Die Gleichung ist also **${ok ? verdictRight : verdictWrong}**.`),
            ],
          ),
          hintRetry: `Rechne beide Seiten aus, ${x} ${op} ${y} und ${x2} ${op} ${y2}. Sind die Ergebnisse gleich?`,
        },
        {
          ...step(
            "Wähle die passende Begründung.",
            [text({ bold: stmt }), picker],
            `Wie verändern sich ${x} und ${y}? Gehen beide Zahlen in dieselbe Richtung?`,
            `${stmt} ist ${ok ? verdictRight : verdictWrong}. ${correct}`,
            [
              line(descTrue),
              line(op === "+"
                ? (same ? "Bei einer Summe zählen beide Änderungen zusammen." : "Bei einer Summe gleichen sich Änderungen in verschiedene Richtungen aus.")
                : (same ? "Bei einer Differenz bleibt der Abstand der beiden Zahlen gleich, wenn beide gleich weit gehen." : "Bei einer Differenz verstärken sich Änderungen in verschiedene Richtungen.")),
              line(`${outcome[key]} Die Gleichung ist **${ok ? verdictRight : verdictWrong}**.`),
            ],
          ),
          hintRetry: `Bei einer ${word} kommt es auf die Richtung der Änderungen an. Überlege, was es bedeutet, wenn ${same ? "beide Zahlen in dieselbe" : "die Zahlen in verschiedene"} Richtung gehen.`,
        },
      ],
    };
  }
  return gleichungPruefen(rng);
}

// ---------------------------------------------------------------------------

export const geschicktGleichBlocks: BlockDef[] = [
  block("kopf-gleich-halten", [1, 2, 3], (level, rng) => (level === 1 ? summeAusgleichen(rng) : level === 2 ? differenzGleichsinnig(rng) : gleichungPruefen(rng))),
];
