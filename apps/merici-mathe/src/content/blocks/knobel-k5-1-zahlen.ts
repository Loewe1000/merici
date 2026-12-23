// Klasse 5 · Kapitel 1 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu großen Zahlen, Runden, Maßstab und Größen.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Alle Aufgaben prüft die App selbst: feste Zahlen, bei mehreren richtigen Lösungen
// eine Bedingung (accept, distinct). Rückmeldungen nennen nie die Lösung, sondern geben einen Denkanstoß mit den Zahlen der Aufgabe.

import type { BlockDef, Level, Rng } from "../types";
import { ALL, block, choiceK, type Draft, fmt, mk, ng, pick, randInt, retry, sample, selK, shuffle, stp, table, text, wl } from "./util-knobel5";

// ===========================================================================
// knobel-zahl-ziffernkarten: Ziffernkarten

/** alle Zahlen, die man aus den Karten legen kann (jede Karte genau einmal, keine 0 vorn) */
function arrangements(digits: number[]): number[] {
  const out: number[] = [];
  const rec = (left: number[], acc: number) => {
    if (!left.length) { out.push(acc); return; }
    left.forEach((d, i) => {
      if (acc === 0 && d === 0 && digits.length > 1) return;
      rec([...left.slice(0, i), ...left.slice(i + 1)], acc * 10 + d);
    });
  };
  rec(digits, 0);
  return out;
}

const digitsOf = (n: number, len: number) => String(n).padStart(len, "0").split("").map(Number);

function ziffernkarten(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 4 : 5;
  const withZero = level === 1 ? false : level === 2 ? true : rng() < 0.5;
  const pool = withZero ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const digits = retry(() => {
    const d = sample(rng, pool, count);
    if (withZero && !d.includes(0)) return null;
    if (level === 2) {
      // die größte Zahl endet auf der kleinsten Ziffer (0, gerade): Es gibt eine größte ungerade Zahl, die kleiner ist
      if (!d.some((x) => x % 2 === 1)) return null;
    }
    return d;
  });
  const all = arrangements(digits);
  const biggest = Math.max(...all);
  const smallest = Math.min(...all);
  const listed = shuffle(rng, digits);
  const cards = table(null, [listed.map((d) => String(d))]);
  const sortedDown = [...digits].sort((a, b) => b - a);
  const sortedUp = [...digits].sort((a, b) => a - b);
  const num = (ds: number[]) => ds.reduce((a, d) => a * 10 + d, 0);
  const swapFirst = (n: number) => { const ds = digitsOf(n, count); [ds[0], ds[1]] = [ds[1], ds[0]]; return num(ds); };
  const swapLast = (n: number) => { const ds = digitsOf(n, count); [ds[count - 2], ds[count - 1]] = [ds[count - 1], ds[count - 2]]; return num(ds); };
  const rule = "Je weiter links eine Ziffer steht, desto mehr zählt sie.";

  const bigGap = ng(biggest, { mistakes: [
    mk(smallest, { message: "Das ist die kleinste Zahl, nicht die größte.", why: "Du hast die Karten von der kleinsten zur größten Ziffer gelegt. Dann steht die kleinste Ziffer an der höchsten Stelle.", next: "Welche Karte muss ganz vorn stehen, damit die Zahl möglichst groß wird?", short: "Die größte Ziffer gehört nach vorn.", tag: "umgekehrt", rule }),
    mk(swapFirst(biggest), { message: "Zwei Karten stehen vertauscht.", why: "Die ersten beiden Ziffern stehen in der falschen Reihenfolge. Die vorderste Stelle hat den größten Stellenwert.", next: "Vergleiche die ersten zwei Karten noch einmal. Welche ist größer?", short: "Die ersten zwei Karten stehen vertauscht.", tag: "vertauscht", rule }),
    mk(swapLast(biggest), { message: "Die letzten beiden Karten stehen vertauscht.", why: "Auch bei den hinteren Stellen entscheidet die Größe der Ziffer. Bei dir steht an der vorletzten Stelle die kleinere Ziffer.", next: "Vergleiche die letzten zwei Karten noch einmal.", short: "Die letzten zwei Karten stehen vertauscht.", tag: "vertauscht", rule }),
  ] });
  const zeroFirst = withZero ? num([...sortedUp]) : -1;
  const smallGap = ng(smallest, { mistakes: [
    mk(biggest, { message: "Das ist die größte Zahl, nicht die kleinste.", why: "Du hast die Karten von der größten zur kleinsten Ziffer gelegt. Dann steht die größte Ziffer an der höchsten Stelle.", next: "Welche Karte muss ganz vorn stehen, damit die Zahl möglichst klein wird?", short: "Die kleinste Ziffer gehört nach vorn.", tag: "umgekehrt", rule }),
    ...(withZero ? [mk(zeroFirst, { message: "Eine Zahl beginnt nicht mit der Ziffer 0.", why: "Wenn die 0 vorn steht, ist sie keine Stelle der Zahl mehr. Dann hätte die Zahl nur noch " + (count - 1) + " Stellen und du hättest eine Karte nicht benutzt.", next: "Welche Ziffer ist die kleinste, die du vorn nehmen darfst? Wohin kommt dann die 0?", short: "Die 0 darf nicht vorn stehen, sonst hat die Zahl weniger Stellen.", tag: "0 vorn", rule: "Alle Karten müssen benutzt werden, und eine Zahl beginnt nie mit 0." })] : []),
    mk(swapLast(smallest), { message: "Die letzten beiden Karten stehen vertauscht.", why: "Auch bei den hinteren Stellen entscheidet die Größe der Ziffer. Bei dir steht an der vorletzten Stelle die größere Ziffer.", next: "Vergleiche die letzten zwei Karten noch einmal.", short: "Die letzten zwei Karten stehen vertauscht.", tag: "vertauscht", rule }),
  ] });

  const listText = listed.join(", ");
  const baseWorked = [
    wl("Karten ordnen", `Ordne die Karten der Größe nach. Die Zahl wird über ihre Stellen bestimmt: Vorn steht die höchste Stelle.`, `Die Karten von groß nach klein sind ${sortedDown.join(", ")}.`),
    wl("Größte Zahl", "Bei der größten Zahl steht die größte Ziffer vorn. Danach folgt die nächstgrößere.", `${sortedDown.join(" ")} = ${fmt(biggest)}`),
    wl("Kleinste Zahl", withZero ? "Vorn steht die kleinste Ziffer, die keine 0 ist. Danach folgt die 0, dann der Rest von klein nach groß." : "Bei der kleinsten Zahl steht die kleinste Ziffer vorn. Danach folgt die nächstgrößere.", `${digitsOf(smallest, count).join(" ")} = ${fmt(smallest)}`),
  ];
  const hintFirst = (what: string) => `Du hast die Karten ${listText}. Welche Karte muss ganz vorn stehen, damit die Zahl ${what} wird?`;
  const retryFirst = () => withZero ? "Lege die Karten der Größe nach nebeneinander. Wo steht die größte Karte bei der größten Zahl, wo bei der kleinsten? Achte auf die 0." : "Lege die Karten der Größe nach nebeneinander. Wo steht die größte Karte bei der größten Zahl, wo bei der kleinsten?";

  const steps = [] as Draft["steps"];
  const gapsContent = [
    text("Die größte Zahl ist ", bigGap, "."),
    text("Die kleinste Zahl ist ", smallGap, "."),
  ];
  const instr = `Lege mit allen ${count} Karten Zahlen. Jede Karte wird genau einmal benutzt.`;
  if (level === 2) {
    const odds = all.filter((n) => n % 2 === 1);
    const bestOdd = Math.max(...odds);
    const smallestOddDigit = Math.min(...digits.filter((d) => d % 2 === 1));
    const restOdd = [...digits];
    restOdd.splice(restOdd.indexOf(smallestOddDigit), 1);
    const largestOddDigit = Math.max(...digits.filter((d) => d % 2 === 1));
    const restBig = [...digits];
    restBig.splice(restBig.indexOf(largestOddDigit), 1);
    const wrongOdd = num([...restBig.sort((a, b) => b - a), largestOddDigit]);
    gapsContent.push(text("Die größte ungerade Zahl ist ", ng(bestOdd, { mistakes: [
      mk(biggest, { message: "Diese Zahl ist nicht ungerade.", why: "Eine Zahl ist ungerade, wenn ihre letzte Ziffer ungerade ist (1, 3, 5, 7, 9). Die Einerstelle deiner Zahl ist gerade.", next: "Welche Karte mit ungerader Ziffer legst du ganz nach hinten?", short: "Die Endziffer muss ungerade sein.", tag: "nicht ungerade", row: 3, rule: "Ungerade Zahlen enden auf 1, 3, 5, 7 oder 9." }),
      mk(wrongOdd, { message: "Diese Zahl ist ungerade, aber es geht noch größer.", why: "Du hast als Endziffer die größte ungerade Ziffer genommen. Dann bleiben für die vorderen Stellen kleinere Karten übrig. Die vorderen Stellen zählen mehr.", next: "Probiere eine kleinere ungerade Karte als Endziffer. Was passiert dann vorn?", short: "Die kleinste ungerade Karte gehört nach hinten, damit vorn die großen Karten stehen.", tag: "Endziffer zu groß", row: 3, rule: "Die Endziffer zählt am wenigsten, also gehört dorthin die kleinste passende Karte." }),
    ] }), "."));
    baseWorked.push(wl("Größte ungerade Zahl", "Die Zahl muss mit einer ungeraden Ziffer enden. Dort steht die kleinste ungerade Karte, vorn stehen die großen Karten.", `${digitsOf(bestOdd, count).join(" ")} = ${fmt(bestOdd)}`));
    steps.push(stp(instr, [cards, ...gapsContent],
      hintFirst("möglichst groß"), "Welche Karten sind ungerade? Eine davon muss ganz nach hinten. Welche nimmst du, damit vorn die großen Karten stehen?",
      `Größte Zahl ${fmt(biggest)}, kleinste Zahl ${fmt(smallest)}, größte ungerade Zahl ${fmt(bestOdd)}.`, baseWorked));
    void smallestOddDigit; void restOdd;
    return { intro: [text("Du hast fünf Ziffernkarten.")], steps };
  }
  steps.push(stp(instr, [cards, ...gapsContent],
    hintFirst("möglichst groß"), retryFirst(),
    `Größte Zahl ${fmt(biggest)}, kleinste Zahl ${fmt(smallest)}.`, baseWorked.slice(0, 3)));

  if (level === 3) {
    // Zahl, die dem Ziel am nächsten kommt (eindeutig)
    const found = retry(() => {
      const target = randInt(rng, 2, 8) * 10000;
      const ranked = all.map((n) => ({ n, d: Math.abs(n - target) })).sort((a, b) => a.d - b.d);
      if (ranked[0].d === ranked[1].d) return null;
      if (ranked[0].d > 9000) return null;
      if (ranked[0].n === biggest || ranked[0].n === smallest) return null;
      return { target, best: ranked[0].n, second: ranked[1].n, ranked };
    });
    const { target, best, ranked } = found;
    const otherSide = ranked.find((r) => (r.n - target) * (best - target) < 0 || r.n === target)?.n;
    const targetText = fmt(target);
    const dist = (n: number) => fmt(Math.abs(n - target));
    const mistakes = [
      mk(found.second, { message: "Es gibt eine Zahl, die noch näher an " + targetText + " liegt.", why: "Deine Zahl ist weiter von " + targetText + " entfernt als eine andere Zahl aus den Karten.", next: "Rechne für zwei Zahlen aus, wie weit sie von " + targetText + " entfernt sind, und vergleiche.", short: `Der Abstand zu ${targetText} ist noch nicht der kleinste.`, tag: "nicht am nächsten", row: 1, rule: "Gesucht ist der kleinste Abstand, egal ob die Zahl kleiner oder größer ist." }),
      ...(otherSide !== undefined && otherSide !== best ? [mk(otherSide, { message: "Prüfe die andere Seite von " + targetText + ".", why: "Deine Zahl liegt auf der anderen Seite von " + targetText + ". Dort gibt es eine Zahl, die näher dran ist.", next: "Suche die kleinste Zahl über " + targetText + " und die größte Zahl darunter. Vergleiche die Abstände.", short: "Es zählt der Abstand zu " + targetText + ", von beiden Seiten.", tag: "andere Seite", row: 1, rule: "Der Abstand wird immer von der Zielzahl aus gemessen." })] : []),
      mk(biggest, { message: "Das ist die größte Zahl, nicht die nächste.", why: "Die größte Zahl aus den Karten ist nicht automatisch die, die " + targetText + " am nächsten kommt.", next: "Wie weit ist die größte Zahl von " + targetText + " entfernt? Geht es näher?", short: "Gesucht ist die Zahl mit dem kleinsten Abstand.", tag: "größte statt nächste", row: 1 }),
    ];
    steps.push(stp(`Welche Zahl aus allen ${count} Karten kommt ${targetText} am nächsten?`, [cards, text("Die Zahl ist ", ng(best, { mistakes }), ".")],
      `Die Zahl soll nahe bei ${targetText} liegen. Mit welcher Ziffer fängt sie an?`,
      `Nimm eine Zahl knapp unter ${targetText} und eine knapp darüber. Welche ist weiter entfernt?`,
      `Die nächste Zahl ist ${fmt(best)}, ihr Abstand zu ${targetText} ist ${dist(best)}.`,
      [
        wl("Anfang bestimmen", `Die Zahl soll nahe bei ${targetText} liegen. Sie beginnt mit derselben Ziffer oder der davor.`),
        wl("Abstände vergleichen", "Lege die zwei besten Zahlen und berechne ihren Abstand zu " + targetText + ".", `Der Abstand von ${fmt(best)} zu ${targetText} ist ${dist(best)}.`, `Der Abstand von ${fmt(found.second)} zu ${targetText} ist ${dist(found.second)}.`),
        wl("Entscheiden", "Die Zahl mit dem kleineren Abstand kommt " + targetText + " am nächsten.", `${fmt(best)}`),
      ]));
  }
  return { intro: [text(`Du hast ${count === 4 ? "vier" : "fünf"} Ziffernkarten.`)], steps };
}

// ===========================================================================
// knobel-zahl-runden-raetsel: Runden-Rätsel

const rnd = (n: number, unit: number) => Math.round(n / unit) * unit;
const UNIT_NAME: Record<number, string> = { 10: "Zehner", 100: "Hunderter", 1000: "Tausender" };
const UNIT_DIGIT: Record<number, string> = { 10: "Einerziffer", 100: "Zehnerziffer", 1000: "Hunderterziffer" };

function rundenRaetsel(level: Level, rng: Rng): Draft {
  const wrongReason = (v: number, conds: { unit: number; value: number }[]): string => {
    for (const c of conds) {
      if (rnd(v, c.unit) !== c.value) return `Diese Zahl wird auf ${UNIT_NAME[c.unit]} zu ${fmt(rnd(v, c.unit))} gerundet, nicht zu ${fmt(c.value)}.`;
    }
    return "Diese Zahl erfüllt die Bedingung nicht.";
  };
  let conds: { unit: number; value: number }[];
  let lo: number;
  let hi: number;
  let story: string;
  if (level < 3) {
    const unit = level === 1 ? pick(rng, [10, 100]) : pick(rng, [10, 100, 1000]);
    const z = unit * (unit === 10 ? randInt(rng, 11, 99) : unit === 100 ? randInt(rng, 11, 99) : randInt(rng, 3, 99));
    conds = [{ unit, value: z }];
    lo = z - unit / 2;
    hi = z + unit / 2 - 1;
    story = `Eine Zahl wird auf ${UNIT_NAME[unit]} gerundet und ergibt ${fmt(z)}.`;
  } else {
    const t = randInt(rng, 3, 19) * 1000;
    if (coin()) {
      conds = [{ unit: 100, value: t - 500 }, { unit: 1000, value: t }];
      lo = t - 500; hi = t - 451;
    } else {
      conds = [{ unit: 100, value: t + 500 }, { unit: 1000, value: t }];
      lo = t + 450; hi = t + 499;
    }
    story = `Eine Zahl wird auf Hunderter gerundet und ergibt ${fmt(conds[0].value)}. Auf Tausender gerundet ergibt sie ${fmt(t)}.`;
  }
  function coin() { return rng() < 0.5; }
  const main = conds[0];
  const unitName = UNIT_NAME[main.unit];
  const unit = main.unit;
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) =>
    mk(v, { message, why, next, short, tag, row, rule: `Beim Runden auf ${unitName} entscheidet die ${UNIT_DIGIT[unit]}: 0 bis 4 rundet ab, 5 bis 9 rundet auf.` });
  const ruleR = level < 3 ? `Beim Runden auf ${unitName} entscheidet die ${UNIT_DIGIT[unit]}: 0 bis 4 rundet ab, 5 bis 9 rundet auf.` : "Beide Rundungen müssen gleichzeitig stimmen: Prüfe jede Zahl mit Hunderter und mit Tausender.";
  const miR = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule: ruleR });
  const notSmallest = miR(lo + 1, "Geht es noch kleiner?", "Deine Zahl passt, aber es gibt eine kleinere Zahl, die auch passt.", "Probiere die Zahl direkt unter deiner. Passt sie auch noch?", "Es gibt eine kleinere passende Zahl.", "nicht die kleinste", 0);
  const notLargest = miR(hi - 1, "Geht es noch größer?", "Deine Zahl passt, aber es gibt eine größere Zahl, die auch passt.", "Probiere die Zahl direkt über deiner. Passt sie auch noch?", "Es gibt eine größere passende Zahl.", "nicht die größte", 1);
  const lowerGap = ng(lo, { mistakes: [
    notSmallest,
    miR(lo - 1, "Diese Zahl passt nicht mehr.", wrongReason(lo - 1, conds), "Runde deine Zahl selbst und vergleiche mit der Aufgabe. Wo ist die Grenze?", "Diese Zahl rundet schon anders.", "zu klein", 0),
  ] });
  const upperGap = ng(hi, { mistakes: [
    miR(hi + 1, "Diese Zahl passt nicht mehr.", wrongReason(hi + 1, conds), "Runde deine Zahl selbst und vergleiche mit der Aufgabe. Wo ist die Grenze?", "Diese Zahl rundet schon anders.", "zu groß", 1),
    notLargest,
  ] });

  const accept = `x >= ${lo} and x <= ${hi}`;
  const examples = sample(rng, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), 3).sort((a, b) => a - b);
  const exampleGap = (v: number) => ng(v, {
    width: 6, accept, distinct: "z",
    acceptMessage: level < 3 ? `Diese Zahl passt nicht. Runde sie selbst auf ${unitName} und vergleiche mit ${fmt(main.value)}.` : "Diese Zahl passt nicht. Runde sie selbst auf Hunderter und auf Tausender. Passt beides?",
    mistakes: [
      mi(lo - 1, "Diese Zahl passt nicht.", wrongReason(lo - 1, conds), `Runde deine Zahl selbst auf ${unitName}. Passt das Ergebnis?`, "Diese Zahl rundet anders.", "falsch gerundet", 1),
      mi(hi + 1, "Diese Zahl passt nicht.", wrongReason(hi + 1, conds), `Runde deine Zahl selbst auf ${unitName}. Passt das Ergebnis?`, "Diese Zahl rundet anders.", "falsch gerundet", 1),
    ],
  });
  const askBelow = rng() < 0.5;
  const above = askBelow ? main.value - lo : hi - main.value;
  const countGap = ng(above, { mistakes: [
    mi(above + 1, "Das sind zu viele.", `Du hast ${fmt(main.value)} selbst mitgezählt oder eine Zahl zu viel. Gefragt sind nur Zahlen, die ${askBelow ? "kleiner" : "größer"} sind.`, "Schreibe die Zahl auf, bei der es gerade noch passt, und zähle von dort bis zur gerundeten Zahl.", "Die Zahl selbst zählt nicht mit.", "zu viel gezählt", 1),
    mi(above - 1, "Es fehlt eine Zahl.", "Du hast die Zahl am Rand des Bereichs nicht mitgezählt.", "Zähle von der gerundeten Zahl bis zur Zahl am Rand des Bereichs, die Randzahl gehört dazu.", "Die Randzahl gehört mit dazu.", "eine vergessen", 1),
  ] });

  const wMin = wl("Kleinste Zahl", level < 3
    ? `${fmt(lo)} rundet noch auf ${fmt(main.value)}. ${fmt(lo - 1)} rundet schon auf ${fmt(main.value - unit)} ab.`
    : `Auf Hunderter ${fmt(conds[0].value)} runden die Zahlen ${fmt(conds[0].value - 50)} bis ${fmt(conds[0].value + 49)}. Auf Tausender ${fmt(conds[1].value)} runden die Zahlen ${fmt(conds[1].value - 500)} bis ${fmt(conds[1].value + 499)}.`, level < 3 ? `kleinste Zahl ${fmt(lo)}` : `In beiden Bereichen liegen ${fmt(lo)} bis ${fmt(hi)}.`);
  const wMax = wl("Größte Zahl", level < 3
    ? `${fmt(hi)} rundet noch auf ${fmt(main.value)}. ${fmt(hi + 1)} rundet schon auf ${fmt(main.value + unit)} auf.`
    : `Die kleinste Zahl ist ${fmt(lo)}. Die größte ist ${fmt(hi)}.`, `größte Zahl ${fmt(hi)}`);
  const hint1 = level < 3
    ? `Beim Runden auf ${unitName} entscheidet die ${UNIT_DIGIT[unit]}. Welche Ziffern machen noch ${fmt(main.value)} daraus, welche schon eine andere Zahl?`
    : `Auf Hunderter gerundet ergibt die Zahl ${fmt(conds[0].value)}, auf Tausender ${fmt(conds[1].value)}. Prüfe erst eine Rundung, dann die andere.`;
  const retry1 = level < 3
    ? `Gehe von ${fmt(main.value)} aus nach unten. Bis wohin wird noch auf ${fmt(main.value)} gerundet? Und nach oben?`
    : `Zuerst alle Zahlen, die auf Hunderter zu ${fmt(main.value)} runden. Welche davon runden auf Tausender zu ${fmt(conds[1].value)}?`;

  const steps = [stp(`${story} Wie heißt die kleinste, wie die größte solche Zahl?`,
    [text("Die kleinste Zahl ist ", lowerGap, "."), text("Die größte Zahl ist ", upperGap, ".")],
    hint1, retry1, `Kleinste Zahl ${fmt(lo)}, größte Zahl ${fmt(hi)}.`, [wMin, wMax])];
  if (level === 2) steps.push(stp(`Wie viele Zahlen sind ${askBelow ? "kleiner" : "größer"} als ${fmt(main.value)}? Sie runden trotzdem auf ${fmt(main.value)}.`,
    [text("Es gibt ", countGap, " solche Zahlen.")],
    `Die ${askBelow ? "kleinste" : "größte"} Zahl kennst du aus Schritt 1. Wie viele Zahlen liegen zwischen ${fmt(main.value)} und ihr?`,
    "Zähle die Zahlen von der Randzahl bis zur gerundeten Zahl. Die gerundete Zahl zählt nicht mit.",
    `${askBelow ? `${fmt(main.value)} − ${fmt(lo)}` : `${fmt(hi)} − ${fmt(main.value)}`} = ${fmt(above)} Zahlen.`,
    [wl("Randzahl", `Die ${askBelow ? "kleinste" : "größte"} Zahl, die noch auf ${fmt(main.value)} rundet, ist ${fmt(askBelow ? lo : hi)}.`), wl("Zahlen zählen", askBelow ? `Zähle die Zahlen von ${fmt(lo)} bis ${fmt(main.value - 1)}.` : `Zähle die Zahlen von ${fmt(main.value + 1)} bis ${fmt(hi)}.`, askBelow ? `${fmt(main.value)} − ${fmt(lo)} = ${fmt(above)}` : `${fmt(hi)} − ${fmt(main.value)} = ${fmt(above)}`)]));
  steps.push(stp("Nenne drei verschiedene Zahlen, die zur Aufgabe passen.",
    [text("Die erste Zahl ist ", exampleGap(examples[0]), "."), text("Die zweite Zahl ist ", exampleGap(examples[1]), "."), text("Die dritte Zahl ist ", exampleGap(examples[2]), ".")],
    `Jede Zahl von ${fmt(lo)} bis ${fmt(hi)} passt. Wähle drei davon, die alle verschieden sind.`,
    `Runde deine Zahl ${level < 3 ? `auf ${unitName}` : "auf Hunderter und auf Tausender"}. Das Ergebnis muss zur Aufgabe passen.`,
    `Zum Beispiel ${examples.map(fmt).join(", ")}.`,
    [wl("Bereich nutzen", `Jede Zahl von ${fmt(lo)} bis ${fmt(hi)} passt.`), wl("Beispiele", "Du darfst drei beliebige, verschiedene Zahlen aus diesem Bereich nehmen.", `z. B. ${examples.map(fmt).join("; ")}`)]));
  return { steps };
}

// ===========================================================================
// knobel-zahl-massstab-detektiv: Maßstab-Detektiv

/** Länge in cm als Text mit passender Einheit */
function lenText(cm: number): string {
  if (cm % 100000 === 0) return `${fmt(cm / 100000)} km`;
  if (cm % 100 === 0) return `${fmt(cm / 100)} m`;
  return `${fmt(cm)} cm`;
}

function massstabDetektiv(level: Level, rng: Rng): Draft {
  const rule = "Der Maßstab vergleicht eine Länge auf dem Bild mit der Länge in Wirklichkeit, beide in derselben Einheit.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  if (level === 1) {
    const scale = pick(rng, [1000, 2000, 5000, 10000, 20000, 25000, 50000, 100000, 200000]);
    const cm = retry(() => { const c = randInt(rng, 2, 12); return (c * scale) % 100 === 0 ? c : null; });
    const real = cm * scale;
    const where = pick(rng, ["Auf einer Karte", "Auf einem Stadtplan", "Auf einer Wanderkarte"]);
    const what = pick(rng, ["der Weg zum See", "die Strecke zur Burg", "die Straße zum Bahnhof", "der Radweg zum Dorf"]);
    const mapped = `${where} ist ${what} ${fmt(cm)} cm lang. In Wirklichkeit sind es ${lenText(real)}.`;
    const realUnit = real % 100000 === 0 ? real / 100000 : real / 100;
    return {
      intro: [text(mapped)],
      steps: [stp("Wie lautet der Maßstab der Karte?", [text("Der Maßstab ist 1 : ", ng(scale, { width: 7, mistakes: [
        mi(scale / 10, "Da fehlt eine Null.", "Beim Umrechnen in Zentimeter ist eine Null verloren gegangen.", `Rechne ${lenText(real)} zuerst in cm um. Wie viele cm sind das?`, "Eine Null fehlt.", "Null vergessen", 0),
        mi(scale * 10, "Da ist eine Null zu viel.", "Beim Umrechnen in Zentimeter ist eine Null zu viel entstanden.", `Rechne ${lenText(real)} noch einmal in cm um.`, "Eine Null zu viel.", "Null zu viel", 0),
        mi(Math.round(realUnit / cm), "Die Einheiten müssen gleich sein.", "Du hast die wirkliche Länge in " + (real % 100000 === 0 ? "km" : "m") + " durch die Länge in cm geteilt. Dann stimmen die Einheiten nicht überein.", "Rechne die wirkliche Länge in cm um, bevor du teilst.", "Einheiten nicht umgerechnet.", "Einheit vergessen", 0),
      ] }), "."),],
      `Rechne ${lenText(real)} in cm um. Wie oft passen ${fmt(cm)} cm hinein?`,
      `Wie viele cm sind ${lenText(real)}?`,
      `${lenText(real)} = ${fmt(real)} cm; ${fmt(real)} : ${fmt(cm)} = ${fmt(scale)}. Der Maßstab ist 1 : ${fmt(scale)}.`,
      [
        wl("In cm umrechnen", "Bild und Wirklichkeit müssen in derselben Einheit stehen. Rechne darum alles in cm.", `${lenText(real)} = ${fmt(real)} cm`),
        wl("Teilen", "Teile die wirkliche Länge durch die Länge auf der Karte. So viele cm in Wirklichkeit gehören zu 1 cm auf der Karte.", `${fmt(real)} : ${fmt(cm)} = ${fmt(scale)}`),
        wl("Maßstab aufschreiben", "1 cm auf der Karte entspricht " + fmt(scale) + " cm in Wirklichkeit.", `1 : ${fmt(scale)}`),
      ])],
    };
  }
  if (level === 2 && rng() < 0.45) {
    // Verkleinerung: Gebäude auf dem Plan
    const s = pick(rng, [100, 200, 250, 400, 500, 1000]);
    const realM = retry(() => { const v = pick(rng, [20, 25, 30, 40, 50, 60, 80, 100]); const p = (v * 100) / s; return Number.isInteger(p) && p >= 2 && p <= 30 ? v : null; });
    const planCm = (realM * 100) / s;
    const flip0 = rng() < 0.5;
    const building = pick(rng, ["Eine Turnhalle", "Ein Schulgebäude", "Ein Spielplatz", "Ein Freibad"]);
    return {
      intro: [text(`${building} ist in Wirklichkeit ${fmt(realM)} m lang. Auf dem Plan sind es ${fmt(planCm)} cm.`)],
      steps: [
        stp("Ist der Plan eine Vergrößerung oder eine Verkleinerung?",
          [text("Der Plan ist eine ", selK(flip0 ? ["Verkleinerung", "Vergrößerung"] : ["Vergrößerung", "Verkleinerung"], flip0 ? 0 : 1, () => ({ message: "Der Plan zeigt weniger als in Wirklichkeit.", why: `Auf dem Plan sind es ${fmt(planCm)} cm, in Wirklichkeit ${fmt(realM)} m. Das Bild ist kleiner als die Wirklichkeit.`, next: "Vergleiche die Länge auf dem Plan mit der wirklichen Länge. Was ist größer?", short: "Das Bild ist kleiner als die Wirklichkeit.", tag: "Richtung", row: 0, rule: "Ist das Bild kleiner als die Wirklichkeit, ist es eine Verkleinerung." })), ".")],
          "Was ist länger: das Gebäude auf dem Plan oder in Wirklichkeit?", "Ist das Bild kleiner als das Gebäude selbst, nennt man das Verkleinerung.",
          "Das Bild ist kleiner als die Wirklichkeit, also eine Verkleinerung.",
          [wl("Vergleichen", `Auf dem Plan sind es ${fmt(planCm)} cm, in Wirklichkeit ${fmt(realM)} m. Das Bild ist kleiner.`), wl("Benennen", "Ein kleineres Bild heißt Verkleinerung. Dann steht die große Zahl im Maßstab hinten.")]),
        stp("Welcher Maßstab gehört zum Plan?", [text("Der Maßstab ist 1 : ", ng(s, { width: 5, mistakes: [
          mi(s / 10, "Da fehlt eine Null.", "Beim Umrechnen von Metern in Zentimeter ist eine Null verloren gegangen.", `Rechne ${fmt(realM)} m noch einmal in cm um.`, "Eine Null fehlt.", "Null vergessen", 0),
          mi(s * 10, "Da ist eine Null zu viel.", "Beim Umrechnen von Metern in Zentimeter ist eine Null zu viel entstanden.", `Rechne ${fmt(realM)} m noch einmal in cm um.`, "Eine Null zu viel.", "Null zu viel", 0),
          mi(Math.round(realM / planCm), "Die Einheiten müssen gleich sein.", "Du hast Meter durch Zentimeter geteilt. Dann stimmen die Einheiten nicht überein.", "Schreibe beide Längen in cm und teile dann.", "Einheiten nicht umgerechnet.", "Einheit vergessen", 0),
        ] }), ".")],
          `Schreibe die wirkliche Länge in cm. Wie oft passen ${fmt(planCm)} cm hinein?`,
          `Wie viele cm sind ${fmt(realM)} m? Was teilst du durch was?`,
          `${fmt(realM * 100)} cm : ${fmt(planCm)} cm = ${fmt(s)}. Der Maßstab ist 1 : ${fmt(s)}.`,
          [wl("In cm umrechnen", "Beide Längen müssen in derselben Einheit stehen.", `${fmt(realM)} m = ${fmt(realM * 100)} cm`), wl("Teilen", "Teile die Länge in Wirklichkeit durch die Länge auf dem Plan.", `${fmt(realM * 100)} : ${fmt(planCm)} = ${fmt(s)}`), wl("Maßstab aufschreiben", "Bei einer Verkleinerung steht die große Zahl hinten.", `1 : ${fmt(s)}`)]),
      ],
    };
  }
  if (level === 2) {
    const factors = [5, 10, 20, 25, 50, 100];
    const drawn = pick(rng, factors);
    const [thing, mmChoices, pron] = pick(rng, [["Eine Ameise", [3, 4, 5, 6, 8, 10], "sie"], ["Eine Biene", [12, 15], "sie"], ["Eine Fliege", [6, 8], "sie"], ["Ein Floh", [2, 3], "er"], ["Eine Zecke", [3, 4], "sie"], ["Ein Sandkorn", [1, 2], "es"]] as [string, number[], string][]);
    // manche Tiere sind für große Faktoren zu lang: dann einen passenden Faktor ziehen
    const fits = (f: number) => Math.min(...mmChoices) * f <= 300;
    const factor = fits(drawn) ? drawn : pick(rng, factors.filter(fits));
    const mm = retry(() => { const r = pick(rng, mmChoices); return r * factor <= 300 ? r : null; });
    const flip = rng() < 0.5;
    const pic = mm * factor;
    const picText = pic % 10 === 0 ? `${fmt(pic / 10)} cm` : `${fmt(pic)} mm`;
    const mapped = `${thing} ist auf einem Foto ${picText} lang. In Wirklichkeit ist ${pron} nur ${fmt(mm)} mm lang.`;
    return {
      intro: [text(mapped)],
      steps: [
        stp("Ist das Foto eine Vergrößerung oder eine Verkleinerung?",
          [text("Das Foto ist eine ", selK(flip ? ["Verkleinerung", "Vergrößerung"] : ["Vergrößerung", "Verkleinerung"], flip ? 1 : 0, () => ({ message: "Das Foto zeigt mehr als in Wirklichkeit.", why: "Auf dem Foto ist der Gegenstand länger als in Wirklichkeit. Dann ist das Bild größer als die Wirklichkeit.", next: "Vergleiche die Länge auf dem Foto mit der wirklichen Länge. Was ist größer?", short: "Das Bild ist größer als die Wirklichkeit.", tag: "Richtung", rule: "Ist das Bild größer als die Wirklichkeit, ist es eine Vergrößerung." })), ".")],
          "Was ist länger: der Gegenstand auf dem Foto oder in Wirklichkeit?", "Ist das Bild größer als der Gegenstand selbst, nennt man das Vergrößerung.",
          "Das Bild ist größer als die Wirklichkeit, also eine Vergrößerung.",
          [wl("Vergleichen", `Auf dem Foto sind es ${picText}, in Wirklichkeit ${fmt(mm)} mm. Das Bild ist größer.`), wl("Benennen", "Ein größeres Bild heißt Vergrößerung. Dann steht die große Zahl im Maßstab vorn.")]),
        stp("Welcher Maßstab gehört zum Foto?", [text("Der Maßstab ist ", ng(factor, { width: 4, mistakes: [
          mi(Math.round(mm / (pic / 10)), "Die Einheiten müssen gleich sein.", "Du hast cm und mm gemischt. Eine Länge steht in cm, die andere in mm.", "Schreibe beide Längen in mm und teile dann.", "Einheiten nicht umgerechnet.", "Einheit vergessen", 0),
          mi(pic % 10 === 0 ? pic / 10 / mm : factor * 10, "Rechne beide Längen in dieselbe Einheit um.", "Eine Länge steht in cm, die andere in mm. Nur wenn beide gleich sind, ist das Verhältnis richtig.", "Schreibe beide Längen in mm und teile dann.", "Einheiten nicht umgerechnet.", "Einheit vergessen", 0),
          mi(factor * 10, "Da ist eine Null zu viel.", "Beim Umrechnen von cm in mm ist eine Null zu viel entstanden.", "Rechne die Länge auf dem Foto noch einmal in mm um.", "Eine Null zu viel.", "Null zu viel", 0),
          mi(Math.max(1, factor / 10), "Da fehlt eine Null.", "Beim Umrechnen von cm in mm ist eine Null verloren gegangen.", "Rechne die Länge auf dem Foto noch einmal in mm um.", "Eine Null fehlt.", "Null vergessen", 0),
        ] }), " : 1.")],
          `Schreibe die Länge auf dem Foto in mm. Wie oft passen ${fmt(mm)} mm hinein?`,
          `Beide Längen stehen in mm. Was teilst du durch was?`,
          `${fmt(pic)} mm : ${fmt(mm)} mm = ${fmt(factor)}. Der Maßstab ist ${fmt(factor)} : 1.`,
          [wl("In mm umrechnen", "Beide Längen müssen in derselben Einheit stehen.", `Das Foto ist ${fmt(pic)} mm lang.`, `In Wirklichkeit sind es ${fmt(mm)} mm.`), wl("Teilen", "Teile die Länge auf dem Foto durch die Länge in Wirklichkeit.", `${fmt(pic)} : ${fmt(mm)} = ${fmt(factor)}`), wl("Maßstab aufschreiben", "Bei einer Vergrößerung steht die große Zahl vorn.", `${fmt(factor)} : 1`)]),
      ],
    };
  }
  // Stufe 3: zwei Karten
  const scaleA = pick(rng, [5000, 10000, 20000, 25000, 50000, 100000, 200000]);
  const [a, b] = pick(rng, [[8, 2], [10, 2], [6, 3], [8, 4], [10, 5], [12, 3], [9, 3], [6, 2], [12, 4], [12, 6], [15, 3], [14, 7], [16, 4], [16, 2], [18, 6], [20, 4]]);
  const k = a / b;
  const scaleB = scaleA * k;
  const realCm = a * scaleA;
  const realText = lenText(realCm);
  return {
    intro: [text(`Ein Wanderweg ist auf Karte A ${fmt(a)} cm lang. Karte A hat den Maßstab 1 : ${fmt(scaleA)}. Auf Karte B ist derselbe Weg nur ${fmt(b)} cm lang.`)],
    steps: [
      stp("Wie lang ist der Weg in Wirklichkeit?", [text("Der Weg ist ", ng(realCm % 100000 === 0 ? realCm / 100000 : realCm / 100, { width: 6, unit: realCm % 100000 === 0 ? "km" : "m", mistakes: [
        mi(realCm % 100000 === 0 ? realCm / 1000 : realCm / 10, "Da stimmt die Einheit nicht.", "Das Ergebnis passt nicht zur Einheit hinter dem Feld. Beim Umrechnen von cm ist ein Schritt falsch.", "Rechne erst die Länge auf Karte A mal die Maßstabszahl, das Ergebnis ist in cm. Wandle dann in die gewünschte Einheit um.", "Einheit falsch umgerechnet.", "Einheit", 1),
        mi(a + scaleA, "Hier wird multipliziert, nicht addiert.", "Der Maßstab bedeutet: Alles ist so viel mal größer. Das heißt malnehmen, nicht dazuzählen.", "Wie viele cm sind 1 cm auf der Karte in Wirklichkeit? Wie oft kommt das vor?", "Maßstabszahl wird malgenommen.", "addiert", 0),
      ] }), " lang.")],
        `1 cm auf Karte A sind ${fmt(scaleA)} cm in Wirklichkeit. Wie viele cm sind ${fmt(a)} cm?`,
        `Wie viele cm in Wirklichkeit sind ${fmt(a)} Kartenzentimeter? Wandle dann in ${realCm % 100000 === 0 ? "km" : "m"} um.`,
        `${fmt(a)} · ${fmt(scaleA)} cm = ${fmt(realCm)} cm = ${realText}.`,
        [wl("Karte A auswerten", "Der Weg ist die Länge auf der Karte mal die Maßstabszahl.", `${fmt(a)} · ${fmt(scaleA)} = ${fmt(realCm)}`), wl("Einheit wählen", "Die Zahl ist in cm. Rechne in die passende Einheit um.", `${fmt(realCm)} cm = ${realText}`)]),
      stp("Welchen Maßstab hat Karte B?", [text("Der Maßstab ist 1 : ", ng(scaleB, { width: 7, mistakes: [
        mi(Math.round(scaleA / k), "Die kleinere Karte hat die größere Maßstabszahl.", "Karte B zeigt denselben Weg kürzer. Dann ist die Maßstabszahl größer als bei Karte A, nicht kleiner.", "Ist Karte B größer oder kleiner gezeichnet als Karte A?", "Die Maßstabszahl muss größer werden.", "Richtung vertauscht", 1),
        mi(scaleA + (a - b), "Hier wird malgenommen, nicht addiert.", "Der Weg ist auf Karte B ein Vielfaches kürzer, nicht um ein Stück kürzer. Darum musst du mit einem Faktor rechnen.", "Wie oft passt die Länge auf Karte B in die Länge auf Karte A?", "Es geht um einen Faktor, nicht um einen Unterschied.", "Unterschied statt Faktor", 1),
        mi(Math.round(realCm / a), "Du hast wieder Karte A ausgerechnet.", "Das ist der Maßstab von Karte A. Karte B zeigt denselben Weg, aber kürzer.", "Teile die wirkliche Länge in cm durch die Länge auf Karte B.", "Das ist der Maßstab von Karte A.", "falsche Karte", 1),
      ] }), "."),],
      `Der Weg ist in Wirklichkeit ${realText} lang. Wie viele cm sind das?`,
      `Karte B zeigt denselben Weg nur ${fmt(b)} cm lang. Wie viele cm in Wirklichkeit gehören zu 1 cm auf Karte B?`,
      `${fmt(realCm)} cm : ${fmt(b)} = ${fmt(scaleB)}. Der Maßstab von Karte B ist 1 : ${fmt(scaleB)}.`,
      [wl("Karte B auswerten", "Dieselbe wirkliche Länge, aber nur " + fmt(b) + " cm auf der Karte.", `${fmt(realCm)} cm : ${fmt(b)} cm`), wl("Teilen", "So viele cm in Wirklichkeit gehören zu 1 cm auf Karte B.", `${fmt(realCm)} : ${fmt(b)} = ${fmt(scaleB)}`), wl("Probe", `Karte B zeigt den Weg ${fmt(k)}-mal kürzer als Karte A. Darum ist die Maßstabszahl ${fmt(k)}-mal so groß.`, `${fmt(scaleA)} · ${fmt(k)} = ${fmt(scaleB)}`)]),
    ],
  };
}

// ===========================================================================
// knobel-zahl-kaprekar: Die Zahl, die immer herauskommt (Kaprekar)

/** Ziffern einer Zahl mit len Stellen (führende Nullen bleiben) */
const digitsLen = (n: number, len: number) => String(n).padStart(len, "0").split("").map(Number);
const toNum = (d: number[]) => d.reduce((a, x) => a * 10 + x, 0);
function kapStep(n: number, len: number) {
  const d = digitsLen(n, len);
  const big = toNum([...d].sort((a, b) => b - a));
  const small = toNum([...d].sort((a, b) => a - b));
  return { big, small, diff: big - small };
}
/** Kette bis zur Konstanten; null, wenn irgendwo eine führende Null oder ein Stillstand bei 0 entsteht */
function kapChain(start: number, len: number): number[] | null {
  const target = len === 3 ? 495 : 6174;
  const chain = [start];
  for (let i = 0; i < 10; i++) {
    const { diff } = kapStep(chain[chain.length - 1], len);
    if (diff < 10 ** (len - 1)) return null;
    chain.push(diff);
    if (diff === target) return chain;
  }
  return null;
}

function kaprekar(level: Level, rng: Rng): Draft {
  const rule = "Größte Zahl aus den Ziffern minus kleinste Zahl aus den Ziffern. Mit dem Ergebnis geht es genauso weiter.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const len = level === 3 ? 4 : 3;
  const target = len === 3 ? 495 : 6174;
  const pickStart = (minRounds: number, maxRounds: number) => retry(() => {
    const n = randInt(rng, 10 ** (len - 1), 10 ** len - 1);
    const d = digitsLen(n, len);
    if (new Set(d).size < 3 || d.includes(0)) return null;
    const c = kapChain(n, len);
    if (!c) return null;
    const rounds = c.length - 1;
    return rounds >= minRounds && rounds <= maxRounds ? c : null;
  });
  // mindestens 4 Runden: nach den drei Runden steht die Endzahl noch nicht da, sie bleibt für den nächsten Schritt offen
  const chain = pickStart(4, len === 3 ? 5 : 7);
  const rows = 3;
  const gapDiff = (x: number, row: number) => {
    const st = kapStep(x, len);
    return ng(st.diff, { width: len + 1, mistakes: [
      mi(st.big + st.small, "Hier wird abgezogen, nicht addiert.", "Gesucht ist der Unterschied zwischen der größten und der kleinsten Zahl.", "Ziehe die kleinere Zahl von der größeren ab.", "Abziehen.", "addiert", row),
      mi(st.diff + 10, "Beim Abziehen ist ein Übertrag verloren gegangen.", "Beim schriftlichen Abziehen musst du manchmal von der nächsten Stelle borgen. Dabei ist etwas schiefgegangen.", "Rechne die Aufgabe noch einmal schriftlich Stelle für Stelle.", "Übertrag beachten.", "Übertrag", row),
      mi(st.diff - 10, "Beim Abziehen ist ein Übertrag verloren gegangen.", "Beim schriftlichen Abziehen musst du manchmal von der nächsten Stelle borgen. Dabei ist etwas schiefgegangen.", "Rechne die Aufgabe noch einmal schriftlich Stelle für Stelle.", "Übertrag beachten.", "Übertrag", row),
      mi(st.diff + 100, "Eine Stelle ist falsch.", "Du hast an der Hunderterstelle falsch abgezogen.", "Rechne Stelle für Stelle, von rechts nach links.", "Stelle für Stelle abziehen.", "Stelle falsch", row),
    ] });
  };
  const gapBig = (x: number) => { const st = kapStep(x, len); return ng(st.big, { width: len + 1, mistakes: [mi(st.small, "Das ist die kleinste Zahl.", "Für die größte Zahl kommt die größte Ziffer nach vorn.", "Welche Ziffer steht bei der größten Zahl ganz vorn?", "Größte Ziffer nach vorn.", "umgekehrt", 0)] }); };
  const gapSmall = (x: number) => { const st = kapStep(x, len); return ng(st.small, { width: len + 1, mistakes: [mi(st.big, "Das ist die größte Zahl.", "Für die kleinste Zahl kommt die kleinste Ziffer nach vorn.", "Welche Ziffer steht bei der kleinsten Zahl ganz vorn?", "Kleinste Ziffer nach vorn.", "umgekehrt", 0)] }); };
  // jede Runde ist ein eigener Schritt: so steht die nächste Zahl erst da, wenn der Unterschied davor gerechnet ist
  const roundSteps = Array.from({ length: rows }, (_, r) => {
    const x = chain[r];
    const st = kapStep(x, len);
    const big = level === 3 ? gapBig(x) : String(fmt(st.big));
    const small = level === 1 ? String(fmt(st.small)) : gapSmall(x);
    const task = r === 0
      ? `Rechne drei Runden: Immer größte Zahl minus kleinste Zahl aus den Ziffern. Mit dem Ergebnis geht es weiter. Start ist ${fmt(x)}.`
      : `Runde ${r + 1}: Rechne mit dem Ergebnis der letzten Runde weiter.`;
    return stp(`${task}${len === 4 ? " Steht bei der kleinsten Zahl vorn eine 0, lässt du sie weg." : ""}`,
      [{ t: "table", head: [["Runde"], ["Zahl"], ["größte Zahl"], ["kleinste Zahl"], ["Unterschied"]], rows: [[[String(r + 1)], [fmt(x)], [big], [small], [gapDiff(x, 0)]]] }],
      "Lege die Ziffern der Zahl neu. Welche Zahl wird die größte, welche die kleinste?",
      "Ziehe die kleinste von der größten Zahl ab. Die neue Zahl steht in der nächsten Runde.",
      `${fmt(st.diff)} ist das Ergebnis der Runde.`,
      [wl("Ziffern ordnen", "Bei der größten Zahl steht die größte Ziffer vorn, bei der kleinsten die kleinste."), wl("Abziehen", "Rechne größte minus kleinste Zahl.", `Aus ${fmt(x)} wird ${fmt(st.big)} − ${fmt(st.small)} = ${fmt(st.diff)}.`)]);
  });
  // zweite Startzahl: wie viele Runden?
  const other = pickStart(2, len === 3 ? 6 : 7);
  const roundsOf = other.length - 1;
  const resultGap = ng(target, { width: len + 1, mistakes: [
    mi(other[other.length - 2], "Eine Runde fehlt noch.", "Das ist das Ergebnis eine Runde vorher.", "Zähle deine Runden noch einmal und rechne die letzte Runde.", "Eine Runde fehlt.", "zu wenig gerechnet", 1),
    mi(other[1], "Das ist erst das Ergebnis der ersten Runde.", "Du hast nur eine Runde gerechnet.", "Rechne mit deinem Ergebnis weiter, bis alle Runden fertig sind.", "Weiterrechnen.", "nur eine Runde", 1),
  ] });
  const step2 = stp(`Probiere eine andere Startzahl: ${fmt(other[0])}. Rechne damit ${roundsOf} Runden. Welche Zahl kommt am Ende heraus?`,
    [text(`Nach ${roundsOf} Runden kommt `, resultGap, " heraus.")],
    "Rechne Runde für Runde und schreibe jede Zahl auf.",
    "Mit dem Ergebnis einer Runde fängt die nächste Runde an. Zähle deine Runden mit.",
    `${other.map(fmt).join(" → ")}`,
    [wl("Runde für Runde", "Rechne jedes Mal größte minus kleinste Zahl.", ...other.slice(0, -1).map((x, i) => `Aus ${fmt(x)} wird ${fmt(other[i + 1])}.`)), wl("Ergebnis", `Nach ${roundsOf} Runden kommt ${fmt(target)} heraus.`)]);
  const right = rng() < 0.5 ? `Immer ${fmt(target)}. Bei dieser Zahl ändert sich nichts mehr, die Rechnung bleibt dort stehen.` : `Immer ${fmt(target)}, sie ändert sich bei der nächsten Runde nicht mehr.`;
  const w3 = (text: string, message: string, why: string) => ({ text, fb: { message, why, next: "Probiere es mit der Zahl aus deinen Rechnungen weiter.", short: message, row: 1, tag: "Muster falsch", rule } });
  const question3 = "Die Startzahl hat mindestens zwei verschiedene Ziffern. Was passiert, wenn du die Runden weiter rechnest?";
  const step3 = stp(`${question3} Hat ein Unterschied zu wenige Stellen, zählt vorn eine 0 als Ziffer mit. Aus ${"9".repeat(len - 1)} wird so 0${"9".repeat(len - 1)}.`, [choiceK(rng, right, [
    w3("Die Zahlen werden immer kleiner, bis zum Schluss nur noch null übrig ist.", "Es kommt keine Null heraus.", `Die Rechnung endet bei ${fmt(target)}.`),
    w3("Es kommen immer neue Zahlen heraus, die Reihe hört nie auf und wiederholt sich nie.", "Die Zahlen hören auf, sich zu ändern.", `Bei ${fmt(target)} kommt wieder ${fmt(target)} heraus.`),
    w3("Je nach Startzahl kommt eine andere Zahl heraus, wenn man lange genug rechnet.", "Das stimmt nicht: Startzahlen mit verschiedenen Ziffern führen zu derselben Zahl.", `Alle Startzahlen mit verschiedenen Ziffern führen zu ${fmt(target)}.`),
  ])],
    `Rechne mit ${fmt(target)} selbst eine Runde. Was kommt heraus?`,
    "Vergleiche das Ende deiner beiden Rechnungen.",
    right,
    [wl("Eine Runde mit der Endzahl", `Aus ${fmt(target)} wird ${fmt(kapStep(target, len).big)} − ${fmt(kapStep(target, len).small)} = ${fmt(target)}.`), wl("Folgerung", "Die Zahl ändert sich nicht mehr. Jede Startzahl mit verschiedenen Ziffern führt dorthin.")]);
  return { intro: [text(len === 3 ? "Mit drei Ziffern gibt es ein Rechenspiel mit einem Geheimnis." : "Mit vier Ziffern gibt es ein Rechenspiel mit einem Geheimnis.")], steps: [...roundSteps, step2, { ...step3, keyInstruction: question3 }] };
}

export const knobelK5Kap1Blocks: BlockDef[] = [
  block("knobel-zahl-ziffernkarten", ALL, ziffernkarten),
  block("knobel-zahl-runden-raetsel", ALL, rundenRaetsel),
  block("knobel-zahl-massstab-detektiv", ALL, massstabDetektiv),
  block("knobel-zahl-kaprekar", ALL, kaprekar),
];
