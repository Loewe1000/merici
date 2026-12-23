// Klasse 6 · Kapitel 7 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Daten und Kennwerten.
// Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, sum). Begründungen sind eine
// Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Level, NumberGap, Rng } from "../types";
import { coin, type Draft, fmt, mk as mk0, pick, randInt, retry, shuffle, step, text } from "./util-f7-k3a";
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
      intro: [text(`Fünf Zahlen stehen der Größe nach geordnet in einer Reihe. Ihr Mittelwert ist ${fmt(mean)}. Zwei Zahlen fehlen.`)],
      steps: [
        { ...step("Setze zwei Zahlen so ein, dass die Reihe geordnet bleibt und der Mittelwert stimmt. Es gibt mehrere Lösungen.",
          [text(`${fmt(v[0])}, `, gapAt(1), `, ${fmt(v[2])}, `, gapAt(3), `, ${fmt(v[4])}`)],
          `Der Mittelwert ist ${fmt(mean)}. Wie groß ist dann die Summe aller fünf Zahlen?`,
          `Die Summe aller fünf Zahlen ist 5 · ${fmt(mean)} = ${fmt(5 * mean)}.; Die drei bekannten Zahlen ergeben ${fmt(v[0] + v[2] + v[4])}, für die beiden Lücken bleiben ${fmt(s)}.; Zum Beispiel ${fmt(v[1])} und ${fmt(v[3])}.`),
          hintRetry: `Die drei bekannten Zahlen ergeben zusammen ${fmt(v[0] + v[2] + v[4])}. Wie viel bleibt dann für die beiden Lücken zusammen?` },
        step(`Setze für die erste Lücke jetzt ${fmt(v[1] + 1)} ein. Der Mittelwert soll gleich bleiben. Wie groß ist dann die zweite Lücke?`,
          [text(`${fmt(v[0])}, ${fmt(v[1] + 1)}, ${fmt(v[2])}, `, num(v[3] - 1, { width: 3, mistakes: [mk(v[3] + 1, "Wenn die erste Lücke wächst, darf die zweite nicht auch wachsen. Die Summe aller Zahlen bleibt gleich.", "Rechne: Wie viel mehr ist die erste Lücke geworden? Um genau so viel muss die zweite kleiner werden."), mk(v[3], "Die zweite Lücke bleibt so nicht stehen. Die Summe würde dann um 1 größer.", "Vergleiche die neue Summe der beiden Lücken mit der alten.")] }), `, ${fmt(v[4])}`)],
          "Der Mittelwert bleibt gleich, wenn die Summe gleich bleibt. Was passiert mit der Summe, wenn nur die erste Lücke wächst?",
          `Die Summe der beiden Lücken war ${fmt(s)}.; Die erste Lücke ist jetzt ${fmt(v[1] + 1)}, also bleiben für die zweite ${fmt(s)} − ${fmt(v[1] + 1)} = ${fmt(v[3] - 1)}.`),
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
    const range = v[5] - v[0];
    return {
      intro: [text(`Sechs Zahlen stehen der Größe nach geordnet in einer Reihe. Ihr Mittelwert ist ${fmt(mean)}, ihr Median ist ${fmt(median)}. Zwei Zahlen fehlen.`)],
      steps: [
        { ...step("Finde die beiden fehlenden Zahlen.",
          [text(`${fmt(v[0])}, ${fmt(v[1])}, `, num(v[2], { width: 3, mistakes: [mk(median, "Der Median ist der Mittelwert der beiden mittleren Zahlen. Die gesuchte Zahl ist nicht selbst der Median.")] }),
            `, ${fmt(v[3])}, `, num(v[4], { width: 3, mistakes: [mk(mean, "Der Mittelwert gehört nicht in die Reihe. Rechne mit der Summe aller sechs Zahlen.")] }), `, ${fmt(v[5])}`)],
          "Der Median ist der Mittelwert der beiden mittleren Zahlen. Eine davon kennst du. Welche Zahl muss die andere sein?",
          `Der Median ${fmt(median)} liegt in der Mitte von ${fmt(v[2])} und ${fmt(v[3])}, also ist die dritte Zahl 2 · ${fmt(median)} − ${fmt(v[3])} = ${fmt(v[2])}.; Die Summe aller sechs Zahlen ist 6 · ${fmt(mean)} = ${fmt(6 * mean)}.; Die fünfte Zahl ist ${fmt(6 * mean)} − ${fmt(known + v[2])} = ${fmt(v[4])}.`),
          hintRetry: `Die vier bekannten Zahlen und die dritte Zahl ergeben zusammen ${fmt(known + v[2])}. Wie groß ist die Summe aller sechs Zahlen?` },
        step("Bestimme die Spannweite der Reihe.", [text("Die Spannweite ist ", num(range, { width: 3, mistakes: [mk(v[5] - v[1], "Die Spannweite ist der Abstand zwischen der kleinsten und der größten Zahl.")] }), ".")],
          "Welche Zahl ist die kleinste, welche die größte?",
          `Die Spannweite ist ${fmt(v[5])} − ${fmt(v[0])} = ${fmt(range)}.`),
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
    intro: [text(`Fünf Zahlen stehen der Größe nach geordnet in einer Reihe. Die kleinste Zahl ist ${fmt(a)}. Die Spannweite ist ${fmt(R)}, der Median ist ${fmt(med)} und der Mittelwert ist ${fmt(mean)}.`)],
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
    ],
  };
}

// ===========================================================================
// knobel-zwei-wuerfel: Wie viele der 36 Würfelpaare?

type EvKind = "sum" | "diff" | "prod";
interface Ev { kind: EvKind; value: number }

const pairHit = (ev: Ev, a: number, b: number) =>
  ev.kind === "sum" ? a + b === ev.value : ev.kind === "diff" ? Math.abs(a - b) === ev.value : a * b === ev.value;

function countEv(ev: Ev): number {
  let n = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (pairHit(ev, a, b)) n++;
  return n;
}
/** Paare ohne Rücksicht auf die Reihenfolge (2 und 5 gleich 5 und 2) */
function countUnordered(ev: Ev): number {
  let n = 0;
  for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) if (pairHit(ev, a, b)) n++;
  return n;
}
const evText = (ev: Ev) =>
  ev.kind === "sum" ? `Die Augensumme ist ${ev.value}.` : ev.kind === "diff" ? `Der Unterschied der beiden Augenzahlen ist ${ev.value}.` : `Das Produkt der beiden Augenzahlen ist ${ev.value}.`;
const evShort = (ev: Ev) =>
  ev.kind === "sum" ? `Augensumme ${ev.value}` : ev.kind === "diff" ? `Unterschied ${ev.value}` : `Produkt ${ev.value}`;

const DIE_GRID: Content = {
  t: "chance",
  devices: [{ k: "outcomes", rows: ["1", "2", "3", "4", "5", "6"], cols: ["1", "2", "3", "4", "5", "6"], rowName: "roter Würfel", colName: "blauer Würfel", cells: "none" }],
};

function randEv(rng: Rng, kinds: EvKind[]): Ev {
  return retry(() => {
    const kind = pick(rng, kinds);
    const value = kind === "sum" ? randInt(rng, 3, 11) : kind === "diff" ? randInt(rng, 0, 4) : pick(rng, [4, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30]);
    const ev = { kind, value };
    const c = countEv(ev);
    return c >= 2 && c <= 8 ? ev : null;
  });
}

function countGap(ev: Ev, extra: Partial<NumberGap> = {}): NumberGap {
  const total = countEv(ev);
  const unordered = countUnordered(ev);
  const mistakes = [];
  if (unordered !== total) mistakes.push(mk(unordered, "Der rote und der blaue Würfel sind verschieden. Das Paar rot 2 und blau 5 ist ein anderes Paar als rot 5 und blau 2. Zähle beide.", "Zähle jedes Paar einzeln, auch wenn dieselben Augenzahlen vertauscht vorkommen."));
  return num(total, { width: 2, mistakes, ...extra });
}

function wuerfel(level: Level, rng: Rng): Draft {
  const starts = ["Zwei Würfel werden geworfen, ein roter und ein blauer.", "Lea wirft einen roten und einen blauen Würfel.", "Bei einem Brettspiel werden ein roter und ein blauer Würfel geworfen."];
  const intro = [text(`${pick(rng, starts)} Jedes der 36 Felder im Raster ist ein Paar, zum Beispiel rot 2 und blau 5.`), DIE_GRID];
  if (level === 1 && coin(rng, 0.5)) {
    const ev = retry(() => {
      const kind: EvKind = coin(rng) ? "diff" : "prod";
      const value = kind === "diff" ? randInt(rng, 0, 4) : pick(rng, [4, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30]);
      return { kind, value } as Ev;
    });
    const c = countEv(ev);
    return {
      intro,
      steps: [
        { ...step(`${evText(ev)} Wie viele der 36 Paare gehören dazu?`, [text("Es gibt ", countGap(ev), " solche Paare.")],
          "Welche Augenzahl muss der blaue Würfel zeigen, wenn der rote eine 1 zeigt? Probiere dann die anderen roten Augenzahlen.",
          c === 1 ? `Es passt nur das Paar ${shufflePairs(ev)[0]}.; Das ist 1 Paar.` : `Die Paare sind ${shufflePairs(ev).join(", ")}.; Das sind ${c} Paare.`),
          hintRetry: "Gehe die Augenzahlen des roten Würfels von 1 bis 6 durch. Passt zu jeder eine blaue Augenzahl?" },
        step("Wie viele der 36 Paare gehören nicht dazu?", [text("Es gibt ", num(36 - c, { width: 2, mistakes: [mk(c, "Das sind die Paare, die dazugehören. Gefragt sind die anderen.")] }), " andere Paare.")],
          "Alle Paare zusammen sind 36. Wie viele hast du in Schritt 1 gefunden?",
          `36 − ${c} = ${36 - c}.; Diese Paare gehören nicht zum Ereignis.`),
        step("Wie groß ist der Anteil der Paare, die dazugehören? Gib ihn als gekürzten Bruch an.", [text("Der Anteil ist ", gq(Q(c, 36), "frac"), ".")],
          "Der Anteil ist die Zahl der Paare durch 36. Wie viele Paare hast du in Schritt 1 gefunden?",
          `Der Anteil ist ${c}/36${Q(c, 36).d !== 36 ? `, gekürzt ${Q(c, 36).n}/${Q(c, 36).d}` : ""}.`),
      ],
    };
  }
  if (level === 1) {
    const s = pick(rng, [2, 3, 4, 5, 6, 8, 9, 10, 11, 12]);
    const ev: Ev = { kind: "sum", value: s };
    const partner = 14 - s;
    return {
      intro,
      steps: [
        { ...step(`Wie viele der 36 Paare haben die Augensumme ${s}?`, [text("Es gibt ", countGap(ev), " solche Paare.")],
          `Welche Augenzahl muss der blaue Würfel zeigen, wenn der rote eine 1 zeigt? Probiere dann die anderen roten Augenzahlen.`,
          countEv(ev) === 1 ? `Nur das Paar ${shufflePairs(ev)[0]} hat die Augensumme ${s}.; Das ist 1 Paar.` : `Die Paare mit Augensumme ${s} sind ${shufflePairs(ev).join(", ")}.; Das sind ${countEv(ev)} Paare.`),
          hintRetry: `Gehe die Augenzahlen des roten Würfels von 1 bis 6 durch. Passt zu jeder eine blaue Augenzahl?` },
        step(`Die Augensumme ${s} hat genau so viele Paare wie eine andere Augensumme. Welche?`,
          [text("Die Augensumme ist ", num(partner, { width: 2, mistakes: [mk(s, "Gesucht ist eine andere Augensumme."), mk(partner + 1, "Zähle die Paare dieser Augensumme noch einmal. Hat sie wirklich genauso viele?"), mk(partner - 1, "Zähle die Paare dieser Augensumme noch einmal. Hat sie wirklich genauso viele?")] }), ".")],
          `Zähle die Paare einiger anderer Augensummen. Welche hat ebenfalls ${countEv(ev)} ${countEv(ev) === 1 ? "Paar" : "Paare"}?`,
          `Ersetzt man in jedem Paar jede Augenzahl x durch 7 − x, entsteht ein Paar mit der Summe 14 − ${s} = ${partner}.; Beide Summen haben ${countEv(ev)} ${countEv(ev) === 1 ? "Paar" : "Paare"}.`),
        step(`Die Augensumme 7 kommt am häufigsten vor. Wie viele Paare mehr als die Augensumme ${s} hat sie?`,
          [text("Die Augensumme 7 hat ", num(6 - countEv(ev), { width: 2, mistakes: [mk(6, "Das ist die Zahl der Paare der Augensumme 7. Gefragt ist der Unterschied zu den Paaren der Augensumme " + s + ".", `Ziehe die Zahl deiner Paare für die Augensumme ${s} von der Zahl der Paare für die Augensumme 7 ab.`)] }), 6 - countEv(ev) === 1 ? ` Paar mehr als die Augensumme ${s}.` : ` Paare mehr als die Augensumme ${s}.`)],
          `Zähle die Paare der Augensumme 7 und ziehe die Paare der Augensumme ${s} ab.`,
          `Die Augensumme 7 hat 6 Paare, die Augensumme ${s} hat ${countEv(ev)} ${countEv(ev) === 1 ? "Paar" : "Paare"}.; Der Unterschied ist 6 − ${countEv(ev)} = ${6 - countEv(ev)}.`),
      ],
    };
  }
  if (level === 2) {
    const ev = randEv(rng, ["sum", "diff", "prod"]);
    const total = countEv(ev);
    const frac = Q(total, 36);
    return {
      intro,
      steps: [
        { ...step(`${evText(ev)} Wie viele der 36 Paare gehören dazu?`, [text("Es gibt ", countGap(ev), " solche Paare.")],
          ev.kind === "diff" ? "Der Unterschied ist die größere minus die kleinere Augenzahl. Welche Augenzahl muss der blaue Würfel zeigen, wenn der rote eine 1 zeigt?"
            : ev.kind === "prod" ? "Welche Augenzahlen ergeben mit der 1 des roten Würfels dieses Produkt? Probiere alle Augenzahlen für den roten Würfel durch."
              : "Welche Augenzahl muss der blaue Würfel zeigen, wenn der rote eine 1 zeigt? Probiere alle Augenzahlen für den roten Würfel durch.",
          `Die Paare sind ${shufflePairs(ev).join(", ")}.; Das sind ${total} Paare.`),
          hintRetry: "Gehe die roten Augenzahlen von 1 bis 6 durch. Suche zu jeder die passenden blauen." },
        step("Wie groß ist der Anteil dieser Paare an allen 36 Paaren? Gib ihn als gekürzten Bruch an.", [text("Der Anteil ist ", gq(frac, "frac"), ".")],
          `Der Anteil ist die Zahl der Paare durch 36. Wie viele Paare hast du in Schritt 1 gefunden?`,
          `Der Anteil ist ${total}/36${frac.d !== 36 ? `, gekürzt ${frac.n}/${frac.d}` : ""}.`),
      ],
    };
  }
  // Stufe 3: zwei Ereignisse vergleichen
  const { a, b } = retry(() => {
    const e1 = randEv(rng, ["sum", "diff", "prod"]);
    const e2 = randEv(rng, ["sum", "diff", "prod"]);
    if (e1.kind === e2.kind) return null;
    if (countEv(e1) === countEv(e2) && rng() < 0.2) return null;
    return { a: e1, b: e2 };
  });
  const ca = countEv(a);
  const cb = countEv(b);
  const labels = [evShort(a), evShort(b)];
  const options = ["Das erste Ereignis kommt öfter vor", "Das zweite Ereignis kommt öfter vor", "Beide kommen gleich oft vor"];
  const verdictAt = ca > cb ? 0 : ca < cb ? 1 : 2;
  const diffGap = Math.abs(ca - cb);
  return {
    intro: [...intro, text(`${evText(a)} Das ist das erste Ereignis. ${evText(b)} Das ist das zweite Ereignis.`)],
    steps: [
      { ...step("Wie viele der 36 Paare gehören zu jedem Ereignis?", [text("Zum ersten Ereignis gehören ", countGap(a), " Paare."), text("Zum zweiten Ereignis gehören ", countGap(b), " Paare.")],
        "Suche die Paare getrennt für jedes Ereignis. Gehe die Augenzahlen des roten Würfels von 1 bis 6 durch.",
        `Zu „${labels[0]}“ gehören ${ca} Paare, zu „${labels[1]}“ gehören ${cb} Paare.`),
        hintRetry: "Schreibe erst alle Paare des ersten Ereignisses auf, dann die des zweiten. Rot 2 und blau 5 ist ein anderes Paar als rot 5 und blau 2." },
      step("Welches Ereignis kommt öfter vor?", [text(pickSelect(rng, options, verdictAt, () => "Vergleiche die beiden Anzahlen aus Schritt 1 noch einmal. Ist eine größer?"))],
        "Vergleiche die beiden Anzahlen aus Schritt 1.", `${labels[0]} hat ${ca} Paare, ${labels[1]} hat ${cb} Paare.`),
      step("Um wie viele Paare unterscheiden sich die beiden Ereignisse?", [text("Der Unterschied beträgt ", num(diffGap, { width: 2, mistakes: [mk(ca + cb, "Gefragt ist der Unterschied, nicht die Summe.")] }), " Paare.")],
        "Ziehe die kleinere Anzahl von der größeren ab.", `Der Unterschied ist ${Math.max(ca, cb)} − ${Math.min(ca, cb)} = ${diffGap}.`),
    ],
  };
}

function shufflePairs(ev: Ev): string[] {
  const out: string[] = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (pairHit(ev, a, b)) out.push(`${a} und ${b}`);
  return out;
}

// ===========================================================================
// knobel-ausreisser: Mittelwert oder Median?

interface Ctx { unit: string; lo: number; hi: number; unitStep: number; outLo: number; outHi: number; intro: (v: number[]) => string; typical: string }
const CTXS: Ctx[] = [
  { unit: "€", lo: 1800, hi: 2400, unitStep: 100, outLo: 30, outHi: 60, intro: (v) => `In einem kleinen Betrieb arbeiten ${v.length} Personen. Ihre Monatsgehälter in Euro: ${v.map(fmt).join(", ")}.`, typical: "das typische Gehalt" },
  { unit: "€", lo: 10, hi: 25, unitStep: 1, outLo: 25, outHi: 60, intro: (v) => `In einer Klasse wurden ${v.length} Kinder nach ihrem Taschengeld pro Monat gefragt. Die Antworten in Euro: ${v.map(fmt).join(", ")}.`, typical: "das typische Taschengeld" },
  { unit: "min", lo: 8, hi: 20, unitStep: 1, outLo: 25, outHi: 45, intro: (v) => `${v.length} Kinder haben ihre Schulwegzeit in Minuten aufgeschrieben: ${v.map(fmt).join(", ")}.`, typical: "die typische Schulwegzeit" },
  { unit: "€", lo: 40, hi: 90, unitStep: 5, outLo: 20, outHi: 30, intro: (v) => `Eine Eisdiele hatte an ${v.length} Tagen diese Tageseinnahmen in Euro: ${v.map(fmt).join(", ")}.`, typical: "die typische Tageseinnahme" },
];

const removeOne = (v: number[], x: number) => { const i = v.indexOf(x); return [...v.slice(0, i), ...v.slice(i + 1)]; };
const median = (v: number[]) => {
  const s = [...v].sort((p, q) => p - q);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

type OutKind = "high" | "low" | "none";

function ausreisser(level: Level, rng: Rng): Draft {
  const ctx = pick(rng, CTXS);
  const kind: OutKind = pick(rng, ["high", "high", "low", "none"] as OutKind[]);
  const base = randInt(rng, 0, Math.floor((ctx.hi - ctx.lo) / ctx.unitStep)) * ctx.unitStep + ctx.lo;
  const make = (needEven4: boolean) => retry(() => {
    const small = [0, 1, 2, 3].map(() => base + ctx.unitStep * randInt(rng, 0, 4));
    const out = kind === "high" ? base + ctx.unitStep * randInt(rng, ctx.outLo, ctx.outHi)
      : kind === "low" ? Math.max(ctx.unitStep, Math.round(base / pick(rng, [3, 4, 5]) / ctx.unitStep) * ctx.unitStep)
        : base + ctx.unitStep * randInt(rng, 0, 4);
    const all = shuffle(rng, [...small, out]);
    if (sumOf(all) % 5 !== 0 || new Set(small).size < 3) return null;
    if (kind === "low" && out >= Math.min(...small)) return null;
    if (needEven4 && (sumOf(small) % 4 !== 0 || (([...small].sort((p, q) => p - q)[1] + [...small].sort((p, q) => p - q)[2]) % 2 !== 0))) return null;
    if (level === 3 && (5 * median(all) - sumOf(small) < ctx.unitStep || 5 * median(all) - sumOf(small) === out)) return null;
    return { all, small, out };
  });
  const dropMid = level === 2 && coin(rng);
  const wantSel = pick(rng, [0, 1, 1, 2]);
  const verdictOf = (all5: number[], drop: number) => {
    const rest = removeOne(all5, drop);
    const dm = Math.abs(sumOf(all5) / 5 - sumOf(rest) / 4);
    const dd = Math.abs(median(all5) - median(rest));
    return { rest, dm, dd, v: dm > dd + 1e-9 ? 0 : dm < dd - 1e-9 ? 1 : 2 };
  };
  const makeL2 = () => {
    for (let i = 0; i < 400; i++) {
      const r = make(false);
      const drop = dropMid ? median(r.all) : r.out;
      if (dropMid && !r.all.includes(drop)) continue;
      const rest = removeOne(r.all, drop);
      if (sumOf(rest) % 4 !== 0 || (2 * median(rest)) % 2 !== 0) continue;
      if (i < 300 && verdictOf(r.all, drop).v !== wantSel) continue;
      return { ...r, drop };
    }
    const r = make(true);
    return { ...r, drop: r.out };
  };
  const L2 = level === 2 ? makeL2() : null;
  const { all, small, out } = L2 ?? make(false);
  const mean5 = sumOf(all) / 5;
  const med5 = median(all);
  const where = ctx.unit === "€" ? "€" : "min";
  const base1: Content = text(ctx.intro(all));
  if (level === 1) {
    const dir = kind === "high" ? "nach oben" : "nach unten";
    // nur fragen, wenn der Median die Summe wirklich nicht liefert
    const total = coin(rng, 0.3) && mean5 !== med5;
    const right = total
      ? `Der Mittelwert. Mal 5 genommen ergibt er genau die Summe ${fmt(sumOf(all))}, der Median nicht.`
      : kind === "none"
        ? "Beide passen gleich gut. Die Werte liegen eng beieinander, es gibt keinen Ausreißer."
        : `Der Median. Der Wert ${fmt(out)} zieht den Mittelwert ${dir}, der Median bleibt bei den anderen.`;
    const wrong = total ? [
      `Der Median. Er liegt in der Mitte der Werte und passt deshalb besser für Summen.`,
      `Beide passen gleich gut, denn beide liegen nah an den Werten der Reihe.`,
      "Keiner von beiden. Dafür braucht man die Spannweite, weil sie alle Werte erfasst.",
    ] : [
      kind === "none" ? `Der Median. Der Wert ${fmt(out)} zieht den Mittelwert ${dir}, der Median bleibt dort.` : `Der Mittelwert. Er benutzt alle Werte, und ${fmt(out)} gehört genauso dazu wie jeder andere.`,
      kind === "none" ? "Nur der Mittelwert passt, denn er benutzt alle Werte der Reihe sehr genau." : `Beide passen gleich gut. Die Werte ${fmt(Math.min(...small))} bis ${fmt(Math.max(...small))} liegen eng zusammen.`,
      "Keiner von beiden. Dafür braucht man die Spannweite, weil sie zeigt, was normal ist.",
    ];
    return {
      intro: [base1],
      steps: [
        { ...step("Berechne den Mittelwert aller Werte.", [text("Der Mittelwert ist ", ngap(mean5, { unit: where, mistakes: [mk(Math.round(sumOf(all) / 4 * 100) / 100, "Du hast durch 4 geteilt. Wie viele Werte sind es insgesamt?", "Zähle die Werte der Aufgabe und teile die Summe durch diese Zahl."), mk(sumOf(all), "Das ist die Summe. Teile sie durch die Zahl der Werte.", "Teile die Summe durch die Zahl der Werte.")] }))],
          "Addiere alle Werte. Durch welche Zahl musst du die Summe teilen?",
          `Die Summe aller Werte ist ${fmt(sumOf(all))}.; Der Mittelwert ist ${fmt(sumOf(all))} : 5 = ${fmt(mean5)}.`),
          hintRetry: "Zähle, wie viele Werte in der Aufgabe stehen. Durch diese Zahl teilst du die Summe." },
        step("Bestimme den Median.", [text("Der Median ist ", ngap(med5, { unit: where, mistakes: [mk(mean5, "Das ist der Mittelwert. Ordne die Werte der Größe nach und nimm den mittleren.", "Schreibe die Werte der Größe nach auf und suche den mittleren."), mk(Math.max(...all), "Das ist der größte Wert. Der Median steht in der Mitte der geordneten Werte.", "Streiche von beiden Enden der geordneten Reihe immer einen Wert, bis einer übrig bleibt.")] }))],
          "Ordne die Werte der Größe nach. Welcher Wert steht in der Mitte?",
          `Geordnet: ${[...all].sort((p, q) => p - q).map(fmt).join(", ")}.; Der Median ist der mittlere Wert ${fmt(med5)}.`),
        step(total ? `Man will die Summe aller ${all.length} Werte aus einem Wert berechnen. Welcher Wert hilft dabei besser?` : `Welcher Wert beschreibt ${ctx.typical} besser?`, [choiceM(rng, right, wrong,
          (o) => total ? `Prüfe: Mittelwert mal ${all.length} und Median mal ${all.length}. Welcher Wert ergibt die Summe ${fmt(sumOf(all))}?` : o.startsWith("Der Mittelwert") ? `Vergleiche den Mittelwert ${fmt(mean5)} mit den Werten der Reihe. Liegt er in der Nähe der meisten?`
            : o.startsWith("Beide") ? `Vergleiche Mittelwert ${fmt(mean5)} und Median ${fmt(med5)}. Wie weit liegen sie auseinander?`
              : o.startsWith("Nur der Mittelwert") ? `Vergleiche Mittelwert ${fmt(mean5)} und Median ${fmt(med5)}. Gibt es einen Grund, nur einen zu nehmen?`
                : o.startsWith("Der Median") ? `Vergleiche Mittelwert ${fmt(mean5)} und Median ${fmt(med5)}. Fällt ein Wert aus der Reihe?`
                  : "Die Spannweite sagt nur, wie weit die Werte auseinanderliegen. Sie beschreibt nicht, was typisch ist.", 4)],
          total ? "Wie rechnest du den Mittelwert aus? Was ergibt dein Mittelwert mal die Zahl der Werte?" : "Vergleiche Mittelwert und Median mit den meisten Werten. Welche Zahl liegt dort? Fällt ein Wert aus der Reihe?",
          total ? `Der Mittelwert ist die Summe geteilt durch die Zahl der Werte.; Mittelwert mal Zahl der Werte gibt die Summe ${fmt(sumOf(all))} zurück.` : kind === "none" ? "Kein Wert fällt aus der Reihe.; Mittelwert und Median liegen dicht beieinander, beide passen." : `Der Wert ${fmt(out)} ist ein Ausreißer.; Er zieht den Mittelwert ${dir}, der Median bleibt bei den meisten Werten.`),
      ],
    };
  }
  if (level === 2) {
    const drop = (L2 as { drop: number }).drop;
    const rest = removeOne(all, drop);
    const mean4 = sumOf(rest) / 4;
    const med4 = median(rest);
    const dm = Math.abs(mean5 - mean4);
    const dd = Math.abs(med5 - med4);
    return {
      intro: [base1],
      steps: [
        { ...step("Berechne Mittelwert und Median aller fünf Werte.", [text("Der Mittelwert ist ", ngap(mean5, { unit: where })), text("Der Median ist ", ngap(med5, { unit: where, mistakes: [mk(mean5, "Das ist der Mittelwert. Ordne die Werte der Größe nach und nimm den mittleren.", "Schreibe die Werte der Größe nach auf und suche den mittleren.")] }))],
          "Addiere alle Werte und teile durch 5. Ordne sie auch der Größe nach.",
          `Mittelwert ${fmt(sumOf(all))} : 5 = ${fmt(mean5)}.; Der Median ist der mittlere der geordneten Werte, ${fmt(med5)}.`),
          hintRetry: "Für den Mittelwert addierst du alle Werte. Für den Median ordnest du sie der Größe nach." },
        step(`Der Wert ${fmt(drop)} wird weggelassen. Berechne Mittelwert und Median der übrigen vier Werte.`, [text("Der Mittelwert ist ", ngap(mean4, { unit: where, mistakes: [mk(mean5, "Das ist der Mittelwert mit allen fünf Werten. Jetzt gibt es nur noch vier Werte.", "Addiere nur die vier übrigen Werte und teile durch 4.")] })), text("Der Median ist ", ngap(med4, { unit: where, mistakes: [mk(med5, "Das ist der Median von vorhin. Bei vier Werten liegt er zwischen den beiden mittleren Werten.", "Ordne die vier Werte und nimm den Mittelwert der beiden mittleren.")] }))],
          "Mit vier Werten teilst du durch 4. Der Median liegt zwischen den beiden mittleren geordneten Werten.",
          `Mittelwert ${fmt(sumOf(rest))} : 4 = ${fmt(mean4)}.; Der Median ist die Mitte der beiden mittleren Werte, ${fmt(med4)}.`),
        step("Was verändert sich durch das Weglassen stärker?", [text("Stärker verändert hat sich ", pickSelect(rng, ["der Mittelwert", "der Median", "beide gleich stark"], dm > dd ? 0 : dm < dd ? 1 : 2, () => "Berechne bei beiden die Änderung und vergleiche sie."), ".")],
          "Wie stark hat sich jeder der beiden Werte durch das Weglassen verändert?",
          `Der Mittelwert ändert sich um ${fmt(dm)}, der Median um ${fmt(dd)}.`),
      ],
    };
  }
  // Stufe 3: Welchen Wert müsste der Ausreißer haben, damit der Mittelwert dem Median gleicht?
  const need = 5 * med5 - sumOf(small);
  const fixedAll = [...small, need];
  const med2 = median(fixedAll);
  return {
    intro: [base1, text(`Der Wert ${fmt(out)} soll durch einen anderen Wert ersetzt werden. Danach soll der Mittelwert so groß sein wie der Median der ursprünglichen fünf Werte.`)],
    steps: [
      { ...step("Berechne zuerst den Median der ursprünglichen Werte.", [text("Der Median ist ", ngap(med5, { unit: where, mistakes: [mk(mean5, "Das ist der Mittelwert. Ordne die Werte der Größe nach und nimm den mittleren.", "Schreibe die Werte der Größe nach auf und suche den mittleren.")] }))],
        "Ordne die fünf Werte der Größe nach. Welcher steht in der Mitte?",
        `Geordnet: ${[...all].sort((p, q) => p - q).map(fmt).join(", ")}.; Der Median ist ${fmt(med5)}.`) },
      { ...step(`Welchen Wert muss der neue fünfte Wert haben, wenn der Mittelwert ${fmt(med5)} sein soll?`, [text("Der neue Wert ist ", ngap(need, { unit: where, mistakes: [mk(med5, "Das ist der gewünschte Mittelwert, nicht der neue Wert. Der Mittelwert wird aus allen fünf Werten gebildet.", "Wie groß muss die Summe aller fünf Werte sein? Davon ziehst du die vier bleibenden Werte ab."), mk(4 * med5 - sumOf(small), "Es sind fünf Werte, nicht vier. Rechne mit 5 · Mittelwert.", "Multipliziere den gewünschten Mittelwert mit 5, nicht mit 4.")] }))],
        `Wie groß muss die Summe aller fünf Werte sein, wenn der Mittelwert ${fmt(med5)} ist?`,
        `Die Summe aller fünf Werte muss 5 · ${fmt(med5)} = ${fmt(5 * med5)} sein.; Die vier bleibenden Werte ergeben ${fmt(sumOf(small))}, also fehlen ${fmt(need)}.`),
        hintRetry: `Die vier bleibenden Werte haben zusammen ${fmt(sumOf(small))}. Wie viel muss zur Summe ${fmt(5 * med5)} noch dazukommen?` },
      step("Wie groß ist dann der Median der fünf neuen Werte?", [text("Der Median ist ", ngap(med2, { unit: where, mistakes: [mk(med5, "Das ist der Median der ursprünglichen Werte. Ordne die neuen fünf Werte noch einmal.", "Setze den neuen Wert in die Reihe ein und ordne alle fünf der Größe nach.")] }))],
        "Setze den neuen Wert in die Reihe ein und ordne die fünf Werte der Größe nach.",
        `Geordnet: ${[...fixedAll].sort((p, q) => p - q).map(fmt).join(", ")}.; Der Median ist ${fmt(med2)}.`),
    ],
  };
}

// ===========================================================================

export const k6Knobel7Blocks: BlockDef[] = [
  block("knobel-datensatz-vorgaben", ALL, datensatz),
  block("knobel-zwei-wuerfel", ALL, wuerfel),
  block("knobel-ausreisser", ALL, ausreisser),
];
