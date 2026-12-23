// Klasse 6 · Kapitel 7 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Daten und Kennwerten.
// Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, sum). Begründungen sind eine
// Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Level, NumberGap, Rng } from "../types";
import { type Draft, fmt, mk as mk0, pick, randInt, retry, sample, shuffle, step, text } from "./util-f7-k3a";
import { choiceM } from "./util-f7-k3b";
import { gq, num, Q } from "./util-f7-k3b";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];
/** Fehlerhinweis mit eigenem „So kommst du weiter“ (sonst setzt die App einen allgemeinen Satz) */
const mk = (value: number, message: string, next = "Lies die Aufgabe noch einmal und rechne Schritt für Schritt nach.") => ({ ...mk0(value, message), why: message, next });
const sumOf = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);

/** Zahlenlücke mit Kommataste, wenn die Lösung keine ganze Zahl ist */
const ngap = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => {
  const gap = num(answer, { width: 5, ...extra });
  if (!Number.isInteger(answer)) gap.decimal = true;
  return gap;
};

/** Auswahl im Text mit gemischten Optionen und Rückmeldung je falscher Option */
function pickSelect(rng: Rng, options: string[], right: number, message: (option: string) => string): Inline {
  const order = shuffle(rng, options.map((_, i) => i));
  const shown = order.map((i) => options[i]);
  const answer = order.indexOf(right);
  return {
    gap: "select", options: shown, answer,
    mistakes: shown.flatMap((option, index) => (index === answer ? [] : [{ option: index, message: message(option) }])),
  };
}

// ===========================================================================
// knobel-datensatz-vorgaben: Fehlende Zahlen mit Mittelwert, Median und Spannweite

/** Anzahl der Lösungen (a, b) mit a in [aLo, aHi], b in [bLo, bHi] und a + b = s */
function pairCount(aLo: number, aHi: number, bLo: number, bHi: number, s: number): number {
  let n = 0;
  for (let a = aLo; a <= aHi; a++) if (s - a >= bLo && s - a <= bHi) n++;
  return n;
}

function datensatz(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // fünf Zahlen, zwei fehlen (2. und 4. Zahl), nur der Mittelwert ist gegeben
    const v = retry(() => {
      const v0 = randInt(rng, 2, 12);
      const w = [v0, v0 + randInt(rng, 1, 5)];
      w.push(w[1] + randInt(rng, 2, 6));
      w.push(w[2] + randInt(rng, 1, 6));
      w.push(w[3] + randInt(rng, 2, 8));
      if (sumOf(w) % 5 !== 0) return null;
      if (pairCount(w[0], w[2], w[2], w[4], w[1] + w[3]) < 3) return null;
      // die kleinste mögliche erste Lücke soll nicht einfach die erste Zahl sein
      if (w[1] + w[3] - w[4] <= w[0]) return null;
      return w;
    });
    const mean = sumOf(v) / 5;
    const s = v[1] + v[3];
    const wrongSum = "Mit diesen beiden Zahlen stimmt der Mittelwert nicht. Rechne die Summe aller fünf Zahlen aus und teile sie durch 5.";
    const gapAt = (i: number): NumberGap => ({
      gap: "number", answer: v[i], width: 3,
      accept: `x >= ${i === 1 ? v[0] : v[2]} and x <= ${i === 1 ? v[2] : v[4]}`,
      acceptMessage: i === 1 ? `Diese Zahl passt nicht in die Reihe. Sie darf nicht kleiner als ${fmt(v[0])} und nicht größer als ${fmt(v[2])} sein.` : `Diese Zahl passt nicht in die Reihe. Sie darf nicht kleiner als ${fmt(v[2])} und nicht größer als ${fmt(v[4])} sein.`,
      sum: { group: "d", total: s, message: wrongSum },
    });
    return {
      intro: [text(`Fünf Kinder haben Muscheln gesammelt. Die Anzahlen stehen der Größe nach geordnet, ihr Mittelwert ist ${fmt(mean)}. Zwei Zettel sind nass geworden und unlesbar.`)],
      steps: [
        { ...step("Setze zwei Zahlen so ein, dass die Reihe geordnet bleibt und der Mittelwert stimmt. Es gibt mehrere Lösungen.",
          [text(`${fmt(v[0])}, `, gapAt(1), `, ${fmt(v[2])}, `, gapAt(3), `, ${fmt(v[4])}`)],
          `Der Mittelwert ist ${fmt(mean)}. Wie groß ist dann die Summe aller fünf Zahlen?`,
          `Die Summe aller fünf Zahlen ist 5 · ${fmt(mean)} = ${fmt(5 * mean)}.; Die drei bekannten Zahlen ergeben ${fmt(v[0] + v[2] + v[4])}, für die beiden Lücken bleiben ${fmt(s)}.; Zum Beispiel ${fmt(v[1])} und ${fmt(v[3])}.`),
          hintRetry: `Die drei bekannten Zahlen ergeben zusammen ${fmt(v[0] + v[2] + v[4])}. Wie viel bleibt dann für die beiden Lücken zusammen?` },
        step("Wie klein kann die Zahl in der ersten Lücke höchstens werden? Gesucht ist die kleinste, die noch passt.",
          [text("Die kleinste passende Zahl ist ", num(s - v[4], { width: 3, mistakes: [mk(v[0], `Rechne mit ${fmt(v[0])} die zweite Lücke aus. Passt sie dann noch in die Reihe?`, "Die beiden Lücken haben eine feste Summe. Wie groß darf die zweite höchstens sein?")] }), ".")],
          "Wird die erste Lücke kleiner, muss die zweite größer werden. Wie groß darf die höchstens sein?",
          `Die beiden Lücken ergeben zusammen ${fmt(s)}.; Die zweite Lücke ist höchstens ${fmt(v[4])}.; Für die erste bleiben mindestens ${fmt(s)} − ${fmt(v[4])} = ${fmt(s - v[4])}.`),
      ],
    };
  }
  if (level === 2) {
    // sechs Zahlen, die 3. und 5. fehlen: Median und Mittelwert legen beide eindeutig fest
    const v = retry(() => {
      const v0 = randInt(rng, 2, 10);
      const w = [v0, v0 + randInt(rng, 1, 4)];
      w.push(w[1] + randInt(rng, 1, 5));
      w.push(w[2] + randInt(rng, 1, 5));
      w.push(w[3] + randInt(rng, 2, 6));
      w.push(w[4] + randInt(rng, 1, 6));
      if (sumOf(w) % 6 !== 0 || (w[2] + w[3]) % 2 !== 0 || sumOf(w) / 6 === (w[2] + w[3]) / 2) return null;
      if (new Set(w).size < 6) return null;
      return w;
    });
    const mean = sumOf(v) / 6;
    const median = (v[2] + v[3]) / 2;
    const known = v[0] + v[1] + v[3] + v[5];
    const top = v[4] + v[5];
    const half = Math.ceil(top / 2);
    return {
      intro: [text(`Detektivfall: Sechs Kinder haben Sammelkarten gezählt. Die Anzahlen stehen der Größe nach geordnet, ihr Mittelwert ist ${fmt(mean)}, ihr Median ${fmt(median)}. Zwei Zahlen hat jemand weggewischt.`)],
      steps: [
        { ...step("Finde die beiden fehlenden Zahlen.",
          [text(`${fmt(v[0])}, ${fmt(v[1])}, `, num(v[2], { width: 3, mistakes: [mk(median, "Der Median ist der Mittelwert der beiden mittleren Zahlen. Die gesuchte Zahl ist nicht selbst der Median.")] }),
            `, ${fmt(v[3])}, `, num(v[4], { width: 3, mistakes: [mk(mean, "Der Mittelwert gehört nicht in die Reihe. Rechne mit der Summe aller sechs Zahlen.")] }), `, ${fmt(v[5])}`)],
          "Der Median ist der Mittelwert der beiden mittleren Zahlen. Eine davon kennst du. Welche Zahl muss die andere sein?",
          `Der Median ${fmt(median)} liegt in der Mitte von ${fmt(v[2])} und ${fmt(v[3])}, also ist die dritte Zahl 2 · ${fmt(median)} − ${fmt(v[3])} = ${fmt(v[2])}.; Die Summe aller sechs Zahlen ist 6 · ${fmt(mean)} = ${fmt(6 * mean)}.; Die fünfte Zahl ist ${fmt(6 * mean)} − ${fmt(known + v[2])} = ${fmt(v[4])}.`),
          hintRetry: `Die vier bekannten Zahlen und die dritte Zahl ergeben zusammen ${fmt(known + v[2])}. Wie groß ist die Summe aller sechs Zahlen?` },
        step("Jetzt wird auch die größte Zahl weggewischt. Median, Mittelwert und die anderen Zahlen bleiben. Wie groß kann die größte Zahl höchstens und mindestens sein?",
          [text(`${fmt(v[0])}, ${fmt(v[1])}, ${fmt(v[2])}, ${fmt(v[3])}, ?, ?`),
            text("Höchstens ", num(top - v[3], { width: 3, mistakes: [mk(top, "Dann bliebe für die fünfte Zahl nichts übrig. Wie klein darf sie höchstens sein?", "Die fünfte Zahl steht rechts von der vierten. Sie darf nicht kleiner sein.")] }), "."),
            text("Mindestens ", num(half, { width: 3, mistakes: [mk(v[3], "Rechne die fünfte Zahl dazu aus. Ist sie dann noch kleiner als die größte?", "Die beiden letzten Zahlen haben eine feste Summe.")] }), ".")],
          "Wie viel ergeben die beiden letzten Zahlen zusammen? Wie dürfen sie sich diese Summe teilen?",
          `Die beiden letzten Zahlen ergeben zusammen ${fmt(top)}.; Die fünfte ist mindestens ${fmt(v[3])}, also ist die größte höchstens ${fmt(top)} − ${fmt(v[3])} = ${fmt(top - v[3])}.; Die größte ist nie kleiner als die fünfte, also mindestens ${fmt(half)}.`),
      ],
    };
  }
  // Stufe 3: Spannweite, Median und Mittelwert, die kleinste Zahl ist bekannt
  const { a, med, max, v1, v3 } = retry(() => {
    const a0 = randInt(rng, 2, 10);
    const m0 = a0 + randInt(rng, 3, 8);
    const mx = m0 + randInt(rng, 4, 9);
    const x1 = randInt(rng, a0, m0 - 1);
    const x3 = randInt(rng, m0 + 1, mx);
    if (sumOf([a0, x1, m0, x3, mx]) % 5 !== 0) return null;
    if (pairCount(a0, m0, m0, mx, x1 + x3) < 3) return null;
    return { a: a0, med: m0, max: mx, v1: x1, v3: x3 };
  });
  const total = a + v1 + med + v3 + max;
  const mean = total / 5;
  const R = max - a;
  const wrongSum = "Mit diesen Zahlen stimmt der Mittelwert nicht. Rechne die Summe aller fünf Zahlen aus und teile sie durch 5.";
  const g = (answer: number, accept: string, msg: string): NumberGap => ({
    gap: "number", answer, width: 3, accept, acceptMessage: msg,
    sum: { group: "d", total: total - a, message: wrongSum },
  });
  return {
    intro: [text(`Fünf Kinder haben Steine übers Wasser springen lassen und die Sprünge gezählt, der Größe nach geordnet. Die kleinste Zahl ist ${fmt(a)}. Die Spannweite ist ${fmt(R)}, der Median ist ${fmt(med)} und der Mittelwert ist ${fmt(mean)}.`)],
    steps: [
      { ...step("Finde die vier übrigen Zahlen. Es gibt mehrere Lösungen.",
        [text(`${fmt(a)}, `,
          g(v1, `x >= ${a} and x <= ${med}`, `Die zweite Zahl liegt zwischen der kleinsten Zahl ${fmt(a)} und dem Median ${fmt(med)}.`), ", ",
          g(med, `x = ${med}`, "In einer geordneten Reihe aus fünf Zahlen steht der Median in der Mitte."), ", ",
          g(v3, `x >= ${med} and x <= ${max}`, `Die vierte Zahl liegt zwischen dem Median ${fmt(med)} und der größten Zahl.`), ", ",
          g(max, `x = ${max}`, "Die größte Zahl ergibt sich aus der kleinsten Zahl und der Spannweite."))],
        "Welche Zahl steht in der Mitte der geordneten Reihe? Welche Zahl steht ganz rechts?",
        `Der Median ${fmt(med)} steht in der Mitte. Die größte Zahl ist ${fmt(a)} + ${fmt(R)} = ${fmt(max)}.; Alle fünf Zahlen ergeben 5 · ${fmt(mean)} = ${fmt(total)}, also bleiben für die zweite und die vierte Zahl zusammen ${fmt(v1 + v3)}.; Zum Beispiel ${fmt(v1)} und ${fmt(v3)}.`),
        hintRetry: `Die kleinste Zahl ${fmt(a)} kennst du. Median und größte Zahl liegen fest. Wie viel bleibt von der Summe ${fmt(total)}, wenn du diese drei Zahlen abziehst?` },
      step(`Setze für die zweite Zahl jetzt ${fmt(v1 + 1)} ein. Mittelwert, Median und Spannweite sollen gleich bleiben. Wie groß ist dann die vierte Zahl?`,
        [text(`${fmt(a)}, ${fmt(v1 + 1)}, ${fmt(med)}, `, num(v3 - 1, { width: 3, mistakes: [mk(v3 + 1, "Wenn die zweite Zahl wächst, darf die vierte nicht auch wachsen. Die Summe aller Zahlen bleibt gleich.", "Um wie viel ist die zweite Zahl größer geworden? Um genau so viel muss die vierte kleiner werden."), mk(v3, "Die vierte Zahl bleibt so nicht stehen. Die Summe würde dann um 1 größer.", "Vergleiche die neue Summe der beiden Zahlen mit der alten.")] }), `, ${fmt(max)}`)],
        "Median und größte Zahl sind festgelegt. Was bleibt gleich, wenn der Mittelwert gleich bleibt?",
        `Die zweite und die vierte Zahl ergaben zusammen ${fmt(v1 + v3)}.; Die zweite ist jetzt ${fmt(v1 + 1)}, also ist die vierte ${fmt(v1 + v3)} − ${fmt(v1 + 1)} = ${fmt(v3 - 1)}.`),
      step("Kleinste Zahl, Median und Spannweite bleiben. Wie groß kann der Mittelwert höchstens werden?",
        [text("Höchstens ", ngap((a + 2 * med + 2 * max) / 5, { mistakes: [mk(max, "Nicht alle Zahlen dürfen so groß sein: Die kleinste Zahl und der Median liegen fest.", "Schreibe die fünf Plätze auf und setze in jeden die größte Zahl, die dort erlaubt ist.")] }), ".")],
        "Wie groß darf die zweite Zahl höchstens sein, wie groß die vierte?",
        `Am größten wird die Summe mit ${fmt(a)}, ${fmt(med)}, ${fmt(med)}, ${fmt(max)}, ${fmt(max)}.; Der Mittelwert ist dann ${fmt(a + 2 * med + 2 * max)} : 5 = ${fmt((a + 2 * med + 2 * max) / 5)}.`),
    ],
  };
}

// ===========================================================================
// knobel-zwei-wuerfel: Ist das Würfelspiel fair?

const DIE_GRID: Content = {
  t: "chance",
  devices: [{ k: "outcomes", rows: ["1", "2", "3", "4", "5", "6"], cols: ["1", "2", "3", "4", "5", "6"], rowName: "roter Würfel", colName: "blauer Würfel", cells: "none" }],
};

const guess = (question: string, options: string[], answer: number) =>
  step(`Vermute zuerst: ${question}`, [{ t: "choice", options, answer: [answer], free: true } as Content],
    "Hier zählt deine Vermutung. Du prüfst sie gleich.", "Im nächsten Schritt siehst du, was stimmt.");

const PAIRS: [number, number][] = [];
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) PAIRS.push([a, b]);
const sumWays = (s: number) => PAIRS.filter(([a, b]) => a + b === s).length;

interface Game { rule: string; anna: (a: number, b: number) => boolean }
const listSums = (v: number[]) => `${v.slice(0, -1).join(", ")} oder ${v[v.length - 1]}`;
const sumGame = (sums: number[]): Game => ({ rule: `Anna gewinnt bei der Augensumme ${listSums(sums)}. Ben gewinnt bei allen anderen Summen.`, anna: (a, b) => sums.includes(a + b) });
const GAMES1: Game[] = [[5, 6, 7, 8], [6, 7, 8], [4, 6, 7, 8], [5, 7, 9], [6, 7, 8, 9], [2, 3, 4, 10, 11, 12]].map(sumGame);
const GAMES2: Game[] = [
  { rule: "Anna gewinnt, wenn das Produkt der Augenzahlen gerade ist. Ben gewinnt, wenn es ungerade ist.", anna: (a, b) => (a * b) % 2 === 0 },
  { rule: "Anna gewinnt, wenn die Augensumme gerade ist. Ben gewinnt, wenn sie ungerade ist.", anna: (a, b) => (a + b) % 2 === 0 },
  { rule: "Anna gewinnt, wenn sich die Augenzahlen um 0, 1 oder 2 unterscheiden. Ben gewinnt bei 3, 4 oder 5.", anna: (a, b) => Math.abs(a - b) <= 2 },
  { rule: "Anna gewinnt, wenn die Augensumme durch 3 teilbar ist. Ben gewinnt sonst.", anna: (a, b) => (a + b) % 3 === 0 },
  { rule: "Anna gewinnt, wenn mindestens ein Würfel eine 5 oder 6 zeigt. Ben gewinnt sonst.", anna: (a, b) => a >= 5 || b >= 5 },
];

const WHO = ["Anna gewinnt öfter", "Ben gewinnt öfter", "Das Spiel ist fair"];
const verdictOf = (anna: number) => (anna > 18 ? 0 : anna < 18 ? 1 : 2);
const pairList = (game: Game) => PAIRS.filter(([a, b]) => game.anna(a, b)).map(([a, b]) => `${a}|${b}`).join(", ");

function wuerfel(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const game = pick(rng, level === 1 ? GAMES1 : GAMES2);
    const anna = PAIRS.filter(([a, b]) => game.anna(a, b)).length;
    const v = verdictOf(anna);
    const verdict = step("Ist das Spiel fair?", [text(pickSelect(rng, WHO, v, () => "Vergleiche, wie viele der 36 Paare zu Anna und wie viele zu Ben gehören."))],
      "Wie viele der 36 Paare bleiben für Ben?", `Anna hat ${anna} Paare, Ben hat ${36 - anna}.; ${WHO[v]}.`);
    const count = step("Färbe in Gedanken Annas Felder im Raster. Wie viele sind es?",
      [text("Anna gewinnt bei ", num(anna, { width: 2, mistakes: [mk(36 - anna, "Das sind die Felder von Ben.")] }), " Paaren.")],
      "Gehe das Raster Zeile für Zeile durch. Rot 2 und blau 5 ist ein anderes Paar als rot 5 und blau 2.",
      `Annas Paare sind ${pairList(game)}.; Das sind ${anna} Paare.`);
    const steps = [guess("Wer gewinnt öfter?", WHO, v), count, verdict];
    if (level === 2) {
      const f = Q(anna, 36);
      steps.push(step("Welcher Anteil aller Würfe gewinnt für Anna? Kürze den Bruch.", [text("Der Anteil ist ", gq(f, "frac"), ".")],
        "Teile die Zahl von Annas Paaren durch alle Paare.", `${anna}/36${f.d !== 36 ? ` = ${f.n}/${f.d}` : ""}.`));
    }
    return { intro: [text(`Anna und Ben werfen einen roten und einen blauen Würfel. ${game.rule}`), DIE_GRID], steps };
  }
  // Stufe 3: das Spiel fair machen
  const { extra, pairs } = retry(() => {
    const extra = pick(rng, [4, 5, 6, 8, 9, 10]);
    const missing = 18 - sumWays(7) - sumWays(extra);
    const pairs: [number, number][] = [];
    for (let x = 2; x <= 12; x++) for (let y = x + 1; y <= 12; y++) if (![7, extra].includes(x) && ![7, extra].includes(y) && sumWays(x) + sumWays(y) === missing) pairs.push([x, y]);
    return pairs.length >= 2 ? { extra, pairs } : null;
  });
  const missing = 18 - sumWays(7) - sumWays(extra);
  const chosen = sample(rng, pairs, 2);
  const set: Content = {
    t: "solset", pairs: true, fields: 2, noEmpty: true, allLabel: false, signed: false, lead: "Zwei Möglichkeiten:",
    answer: chosen, accept: pairs.map(([x, y]) => `x = ${x} and y = ${y}`).join(" or "),
  } as Content;
  return {
    intro: [text(`Anna und Ben werfen zwei Würfel und bilden die Augensumme. Anna bekommt schon die 7 und die ${extra}. Sie darf noch genau zwei weitere Summen wählen. Ben bekommt alle übrigen.`), DIE_GRID],
    steps: [
      guess("Kann man das Spiel damit fair machen?", ["Ja, das geht", "Nein, das geht nicht"], 0),
      step("Wie viele Paare braucht Anna noch, damit das Spiel fair ist?",
        [text("Ihr fehlen ", num(missing, { width: 2, mistakes: [mk(36 - sumWays(7) - sumWays(extra), "Fair heißt nicht, dass Anna alle 36 Paare bekommt.")].filter((m) => m.value !== missing) }), " Paare.")],
        "Bei einem fairen Spiel bekommen beide gleich viele der 36 Paare.",
        `Fair heißt 18 Paare für jeden.; Mit der 7 und der ${extra} hat Anna ${sumWays(7) + sumWays(extra)} Paare, es fehlen ${missing}.`),
      { ...step("Welche zwei Summen kann Anna dazunehmen? Finde zwei Möglichkeiten, die kleinere Summe zuerst.", [set],
        "Wie viele Paare hat jede Augensumme? Zähle die Diagonalen im Raster.",
        chosen.map(([x, y]) => `Die Summen ${x} und ${y} haben ${sumWays(x)} und ${sumWays(y)} Paare`).join(".; ") + "."),
        hintRetry: "Die 2 und die 12 haben nur ein Paar, die 7 hat sechs. Schreibe eine Liste für alle Summen." },
    ],
  };
}

// ===========================================================================
// knobel-ausreisser: Der Durchschnittslohn-Trick

function ausreisser(level: Level, rng: Rng): Draft {
  const firm = pick(rng, ["Die Bäckerei Krume", "Die Firma Blitzblank", "Die Werkstatt Zahnrad", "Die Gärtnerei Grünspross"]);
  const M = pick(rng, [2800, 3000, 3200, 3400]);
  const boss = "Chefin";
  const euro = (x: number) => `${fmt(x)} €`;
  const low = 1000;
  const lowMsg = `Löhne unter ${fmt(low)} € gibt es hier nicht.`;
  const lohn = (answer: number, accept: string, acceptMessage: string, total: number): NumberGap => ({
    gap: "number", answer, width: 5, unit: "€", accept, acceptMessage,
    sum: { group: "lohn", total, message: "Mit diesen Löhnen stimmt der Durchschnitt nicht. Rechne die Summe aller fünf Löhne nach." },
  });
  if (level === 1) {
    const { C, each } = retry(() => {
      const C = M + 100 * randInt(rng, 20, 60);
      const T = 5 * M - C;
      return T % 4 === 0 && T / 4 >= low + 500 ? { C, each: T / 4 } : null;
    });
    const total = 5 * M - C;
    const gap = () => lohn(each, `x >= ${low} and x < ${M}`, `Jeder der vier soll weniger als ${fmt(M)} € verdienen, aber mindestens ${fmt(low)} €.`, total);
    return {
      intro: [text(`${firm} wirbt: „Bei uns verdient man im Durchschnitt ${euro(M)} im Monat!“ Dort arbeiten eine ${boss} und vier Angestellte. Die ${boss} verdient ${euro(C)}. Kein Lohn liegt unter ${euro(low)}.`)],
      steps: [
        guess("Können alle vier Angestellten weniger verdienen als der Durchschnitt?", ["Ja, das geht", "Nein, unmöglich"], 0),
        { ...step("Erfinde vier Löhne, für die die Werbung stimmt. Jeder soll kleiner als der Durchschnitt sein.",
          [text(gap(), ", ", gap(), ", ", gap(), ", ", gap())],
          "Wie viel Geld verdienen alle fünf zusammen? Wie viel davon bleibt für die vier?",
          `Alle fünf verdienen zusammen 5 · ${euro(M)} = ${euro(5 * M)}.; Ohne die ${boss} bleiben ${euro(total)}.; Zum Beispiel viermal ${euro(each)}.`),
          hintRetry: `Alle fünf zusammen haben 5 · ${euro(M)}. Ziehe den Lohn der ${boss} ab.` },
        step("Welcher Wert zeigt besser, was ein Angestellter hier verdient?", [choiceM(rng, "Der Median, denn der hohe Lohn verschiebt ihn kaum.",
          ["Der Durchschnitt, denn er benutzt wirklich alle Löhne.", "Der größte Wert, denn so viel kann man dort verdienen.", "Die Spannweite, denn sie zeigt die Unterschiede der Löhne."],
          () => "Vergleiche den Wert mit deinen vier Löhnen. Passt er zu dem, was die meisten verdienen?", 4)],
          "Ordne alle fünf Löhne. Welcher steht in der Mitte?",
          "Der Median steht in der Mitte der geordneten Löhne.; Ein einzelner sehr hoher Lohn verschiebt ihn kaum."),
      ],
    };
  }
  if (level === 2) {
    const v = retry(() => {
      const med = M - 100 * randInt(rng, 5, 10);
      const w1 = med - 100 * randInt(rng, 3, 7);
      const w2 = med - 100 * randInt(rng, 0, 3);
      const w4 = med + 100 * randInt(rng, 0, 8);
      const C = 5 * M - med - w1 - w2 - w4;
      return C >= M + 1500 && C > w4 && w1 >= low ? { med, w1, w2, w4, C } : null;
    });
    const total = 5 * M - v.C - v.med;
    const below = () => `x >= ${low} and x <= ${v.med}`;
    const belowMsg = `Dieser Lohn darf höchstens so groß wie der Median sein. ${lowMsg}`;
    return {
      intro: [text(`${firm} wirbt mit einem Durchschnittslohn von ${euro(M)}. Dort arbeiten fünf Leute. Die ${boss} verdient ${euro(v.C)}. Der Median aller fünf Löhne ist aber nur ${euro(v.med)}, und eine Person verdient genau so viel. Kein Lohn liegt unter ${euro(low)}.`)],
      steps: [
        { ...step("Erfinde die drei Löhne, die noch fehlen.",
          [text("Zwei Löhne, höchstens so groß wie der Median: ", lohn(v.w1, below(), belowMsg, total), ", ", lohn(v.w2, below(), belowMsg, total)),
            text(`Ein Lohn zwischen dem Median und dem Lohn der ${boss}: `, lohn(v.w4, `x >= ${v.med} and x <= ${v.C}`, `Dieser Lohn liegt zwischen dem Median und dem Lohn der ${boss}.`, total))],
          "Wie viel verdienen alle fünf zusammen? Wie viel bleibt für die drei fehlenden Löhne?",
          `Alle fünf zusammen: 5 · ${euro(M)} = ${euro(5 * M)}.; Für die drei Lücken bleiben ${euro(total)}.; Zum Beispiel ${euro(v.w1)}, ${euro(v.w2)} und ${euro(v.w4)}.`),
          hintRetry: `Ziehe ${euro(v.C)} und ${euro(v.med)} von der Summe aller Löhne ab.` },
        step("Um wie viel liegt der Durchschnitt über dem Median?",
          [text("Um ", num(M - v.med, { width: 4, unit: "€", mistakes: [mk(v.C - v.med, `Gefragt ist der Abstand zwischen Durchschnitt und Median, nicht der Lohn der ${boss}.`)].filter((m) => m.value !== M - v.med) }), ".")],
          "Vergleiche die beiden Zahlen aus der Aufgabe.",
          `${euro(M)} − ${euro(v.med)} = ${euro(M - v.med)}.; Der hohe Lohn zieht nur den Durchschnitt nach oben.`),
      ],
    };
  }
  const L = M - 100 * randInt(rng, 4, 10);
  const C = 5 * M - 4 * L;
  return {
    intro: [text(`${firm} wirbt mit einem Durchschnittslohn von ${euro(M)}. Dort arbeiten eine ${boss} und vier Angestellte. Kein Angestellter verdient mehr als ${euro(L)}.`)],
    steps: [
      step(`Wie viel verdient die ${boss} mindestens?`,
        [text("Mindestens ", num(C, { width: 5, unit: "€", mistakes: [mk(5 * M - 5 * L, `Fünf Löhne sind es, aber die ${boss} ist nicht durch die Grenze gebunden.`), mk(M, "Dann wäre der Durchschnitt zu klein. Die vier anderen liegen alle darunter.")].filter((m) => m.value !== C) }), ".")],
        `Die ${boss} verdient am wenigsten, wenn die vier anderen möglichst viel bekommen. Wie viel ist das zusammen?`,
        `Alle fünf zusammen: 5 · ${euro(M)} = ${euro(5 * M)}.; Die vier anderen haben höchstens 4 · ${euro(L)} = ${euro(4 * L)}.; Für die ${boss} bleiben mindestens ${euro(C)}.`),
      step(`Die ${boss} bekommt 1 000 € mehr. Wie ändern sich Durchschnitt und Median?`,
        [text("Der Durchschnitt steigt um ", num(200, { width: 4, unit: "€", mistakes: [mk(1000, "Die 1 000 € verteilen sich beim Durchschnitt auf alle fünf.")] }), "."),
          text("Der Median steigt um ", num(0, { width: 4, unit: "€", mistakes: [mk(200, "Der Median ist der mittlere Lohn. Ändert sich der?")] }), ".")],
        "Welcher der fünf Löhne steht geordnet in der Mitte? Ändert sich daran etwas?",
        `1 000 € : 5 = 200 €.; Der mittlere Lohn bleibt gleich, also bleibt der Median gleich.`),
    ],
  };
}

// ===========================================================================

export const k6Knobel7Blocks: BlockDef[] = [
  block("knobel-datensatz-vorgaben", ALL, datensatz),
  block("knobel-zwei-wuerfel", ALL, wuerfel),
  block("knobel-ausreisser", ALL, ausreisser),
];
