// Klasse 6 · Kapitel 4 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zum Multiplizieren und Dividieren
// von Brüchen und Dezimalzahlen. Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Fragen werden als Zahlen- oder Bruchlücke
// geprüft, Regeln und Begründungen als Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Level, NumberGap, Rng } from "../types";
import {
  ALL, block, fmt, mk as mk0, pick, randInt, retry, sample, step, text,
} from "./util-f7-knobel";
import type { Draft } from "./util-f7-knobel";
import { choiceM, gq, mul, Q, qm, qs, sub, add, cmp, num, isInt, val } from "./util-f7-k3b";
import type { Q as QT } from "./util-f7-k3b";

/** Fehlerhinweis mit eigenem „So kommst du weiter“ */
const mk = (value: number, message: string, next?: string) => ({ ...mk0(value, message), ...(next ? { next } : {}) });

/** Bruch als Inline: ganze Zahl als Text, sonst gestapelter Bruch */
const fi = (q: QT): Inline => (isInt(q) ? String(q.n) : { frac: { num: q.n, den: q.d } });
const NAME_K: Record<number, string> = { 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 7: "Siebtel", 8: "Achtel", 9: "Neuntel", 10: "Zehntel", 12: "Zwölftel", 15: "Fünfzehntel", 18: "Achtzehntel", 24: "Vierundzwanzigstel" };
const intGap = (answer: number, mistakes: { v: number; m: string }[] = [], width = 4) => num(answer, {
  width,
  decimal: !Number.isInteger(answer),
  mistakes: mistakes.filter((x) => Number.isFinite(x.v) && x.v >= 0 && (Number.isInteger(answer) ? Number.isInteger(x.v) : true)).map((x) => mk(x.v, x.m)),
});

// ===========================================================================
// knobel-groesser-kleiner: Zahlenkarten so legen, dass das Ergebnis möglichst groß oder klein wird

/** Auswahl ohne Wertung: erst vermuten, dann prüfen */
const guess = (question: string, options: string[], answer: number): ReturnType<typeof step> =>
  step(`Vermute zuerst: ${question}`, [{ t: "choice", options, answer: [answer], free: true }],
    "Hier zählt deine Vermutung. Du prüfst sie gleich.", "Im nächsten Schritt siehst du, was stimmt.");

/** Feld für eine Zahlenkarte: jede der Karten in `allowed` ist richtig, im Schritt darf keine doppelt liegen */
const card = (allowed: number[], example: number, group: string): NumberGap => ({
  gap: "number", answer: example, width: 1, distinct: group,
  accept: allowed.map((v) => `x = ${v}`).join(" or "),
  acceptMessage: "Diese Karte passt hier noch nicht. Macht eine große Zahl an dieser Stelle das Ergebnis größer oder kleiner?",
});

function groesserKleiner(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { n, cards } = retry(() => {
      const c = sample(rng, [2, 3, 4, 5, 6, 7], 3).sort((a, b) => a - b);
      const n = pick(rng, [12, 18, 20, 24, 30, 36, 60]);
      return (n * c[2]) % c[0] === 0 && (n * c[0]) % c[2] === 0 ? { n, cards: c } : null;
    });
    const [lo, , hi] = cards;
    const row = (top: number, bottom: number, group: string): Content =>
      text(`${n} : `, { frac: { num: card([top], top, group), den: card([bottom], bottom, group) } });
    return {
      intro: [text(`Du hast die drei Zahlenkarten ${cards.join(", ")}. Lege zwei davon in die Kästchen von ${n} : ☐/☐. Jede Karte darf nur einmal liegen.`)],
      steps: [
        guess(`Kann beim Teilen etwas Größeres als ${n} herauskommen?`, ["Ja, das geht", "Nein, Teilen macht immer kleiner", "Nur bei manchen Zahlen"], 0),
        step("Lege die Karten so, dass das Ergebnis möglichst groß wird.", [row(lo, hi, "g")],
          `Wann ist ${n} : (ein Bruch) groß: wenn der Bruch groß oder wenn er klein ist?`,
          `Geteilt wird am besten durch einen möglichst kleinen Bruch.; Kleiner Zähler, großer Nenner: ${lo}/${hi}.`),
        step("Und so, dass das Ergebnis möglichst klein wird.", [row(hi, lo, "k")],
          "Was muss für den Bruch gelten, damit er möglichst oft nicht hineinpasst?",
          `Geteilt wird durch einen möglichst großen Bruch.; Großer Zähler, kleiner Nenner: ${hi}/${lo}.`),
        step("Wie groß ist das größte Ergebnis?", [text(`${n} : `, fi(Q(lo, hi)), " = ", num((n * hi) / lo, { width: 4, mistakes: [mk((n * lo) / hi, "Das ist das Ergebnis mit vertauschten Karten. Teile durch den kleinsten Bruch.")] }))],
          "Durch einen Bruch teilst du, indem du mit seinem Kehrwert malnimmst.",
          `${n} : ${lo}/${hi} = ${n} · ${hi}/${lo} = ${fmt((n * hi) / lo)}.; Das ist mehr als ${n}: Teilen kann vergrößern.`),
      ],
    };
  }
  const six = level === 3;
  const { n, cards } = retry(() => {
    const c = sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], six ? 6 : 4).sort((a, b) => a - b);
    const n = pick(rng, [6, 8, 10, 12, 18, 20, 24, 30, 36, 60]);
    const top = c[c.length - 1] * c[c.length - 2];
    const bot = c[0] * c[1];
    if ((n * top) % bot !== 0) return null;
    if (Q(n * bot, top).d > 60 || (n * top) / bot > 500) return null;
    return { n, cards: c };
  });
  const small = cards.slice(0, 2);
  const big = cards.slice(-2);
  const row = (top: number[], bottom: number[], group: string): Content => text(
    `${n} · `, { frac: { num: card(top, top[0], group), den: card(bottom, bottom[0], group) } },
    " : ", { frac: { num: card(bottom, bottom[1], group), den: card(top, top[1], group) } });
  const max = (n * big[0] * big[1]) / (small[0] * small[1]);
  const min = Q(n * small[0] * small[1], big[0] * big[1]);
  const maxText = `${n} · ${big[0]}/${small[0]} : ${small[1]}/${big[1]}`;
  const steps = [
    guess(`Wie groß kann ${n} · ☐/☐ : ☐/☐ höchstens werden?`, [`Höchstens ${n}`, `Weniger als dreimal so viel wie ${n}`, `Mindestens dreimal so viel wie ${n}`], max >= 3 * n ? 2 : 1),
    step("Lege die Karten so, dass das Ergebnis möglichst groß wird.", [row(big, small, "g")],
      "Schreibe das Teilen als Malnehmen. Welche zwei Kästchen stehen dann oben im Bruch?",
      `Geteilt durch ☐/☐ heißt mal Kehrwert.; Oben stehen die erste Karte oben und die letzte Karte unten, dorthin gehören ${big.join(" und ")}.; Zum Beispiel ${maxText}.`),
    step("Und so, dass das Ergebnis möglichst klein wird.", [row(small, big, "k")],
      "Welche Kästchen machen das Ergebnis größer? Dort gehören jetzt die kleinen Zahlen hin.",
      `Alles wird vertauscht: ${small.join(" und ")} an die Stellen, die das Ergebnis vergrößern, ${big.join(" und ")} an die anderen.`),
  ];
  const gmax = text("Größtes Ergebnis: ", num(max, { width: 4 }));
  if (level === 2) {
    steps.push(step("Wie groß ist das größte Ergebnis?", [gmax],
      "Rechne erst alle Karten, die oben stehen, und alle, die unten stehen.",
      `${n} · ${big[0]} · ${big[1]} : (${small[0]} · ${small[1]}) = ${fmt(max)}.`));
  } else {
    steps.push(step("Rechne das größte und das kleinste Ergebnis aus.", [gmax, text("Kleinstes Ergebnis: ", gq(min, "frac", []))],
      "Beim kleinsten Ergebnis tauschen die großen und die kleinen Karten die Plätze.",
      `Größtes Ergebnis: ${fmt(max)}.; Kleinstes Ergebnis: ${qs(min, "frac")}.`));
    steps.push(step("Multipliziere das größte mit dem kleinsten Ergebnis. Was fällt auf?", [text("Das Produkt ist ", num(n * n, { width: 4, mistakes: [mk(n, `Rechne noch einmal nach. Die Brüche heben sich auf, aber die ${n} steht zweimal da.`)] }), ".")],
      "Schreibe beide Ergebnisse als Brüche und kürze beim Malnehmen über Kreuz.",
      `${fmt(max)} · ${qs(min, "frac")} = ${fmt(n * n)} = ${n} · ${n}.; Das kleinste Ergebnis entsteht aus dem größten, wenn alle Brüche kippen. Die Brüche heben sich auf.`));
  }
  return { intro: [text(`Du hast die ${six ? "sechs" : "vier"} Zahlenkarten ${cards.join(", ")}. Lege ${six ? "vier davon" : "alle vier"} in die Kästchen von ${n} · ☐/☐ : ☐/☐. Jede Karte darf nur einmal liegen.`)], steps };
}

// ===========================================================================
// knobel-kommaverschiebung: Ein Klecks hat die Kommas gelöscht

function kommaverschiebung(level: Level, rng: Rng): Draft {
  const nonTen = (lo: number, hi: number) => retry(() => { const v = randInt(rng, lo, hi); return v % 10 === 0 ? null : v; });
  const division = level === 3;
  const { a, b } = retry(() => {
    if (!division) {
      const a = nonTen(12, level === 1 ? 48 : 69);
      const b = nonTen(12, level === 1 ? 29 : 49);
      // endet a · b auf 0, hätte das gezeigte Ergebnis eine Nachkommastelle zu wenig
      return a === b || (a * b) % 10 === 0 ? null : { a, b };
    }
    const b = nonTen(12, 24);
    const a = b * randInt(rng, 2, 6);
    return a % 10 === 0 || a > 99 ? null : { a, b };
  });
  const total = level;
  const shifted = (v: number, k: number) => Number((v / 10 ** k).toFixed(k));
  // Malnehmen: Stellen zusammen = total. Teilen: der Divisor hat eine Stelle mehr hinter dem Komma als der Dividend.
  const shifts: [number, number][] = division ? [[0, 1], [1, 2], [2, 3]] : Array.from({ length: total + 1 }, (_, i) => [total - i, i] as [number, number]).filter(([x, y]) => x <= 2 && y <= 2);
  const pairs = shifts.map(([i, j]) => [shifted(a, i), shifted(b, j)] as [number, number]);
  const result = division ? (a / b) * 10 : shifted(a * b, total);
  const op = division ? ":" : "·";
  const COUNT = ["", "", "zwei", "drei", "vier"];
  const count = pairs.length;
  const solset: Content = {
    t: "solset", pairs: true, fields: count, noEmpty: true, allLabel: false, signed: false, decimal: true, lead: "Paare:",
    answer: pairs,
    accept: pairs.map(([x, y]) => `x = ${x} and y = ${y}`).join(" or "),
  } as Content;
  return {
    intro: [text(`Ein Klecks hat die Kommas gelöscht. Übrig ist ${a} ${op} ${b} = ${fmt(result)}. Die Ziffern der beiden Zahlen stimmen, aber irgendwo fehlt das Komma. Du darfst auch Nullen davor setzen, zum Beispiel 0,${String(b).padStart(2, "0")}.${division ? " Keine Zahl hat mehr als drei Stellen hinter dem Komma." : ""}`)],
    steps: [
      guess("Wie viele verschiedene Möglichkeiten gibt es, die Kommas zu setzen?", ["Nur eine", "Zwei", "Drei", "Sehr viele"], count === 2 ? 1 : 2),
      { ...step(`Finde alle ${COUNT[count]} Möglichkeiten. Schreibe jede so: (erste Zahl | zweite Zahl).`, [solset],
        division ? `Rechne zuerst ${a} : ${b}. Wie viel größer ist ${fmt(result)}?` : `Rechne zuerst ${a} · ${b}. Vergleiche die Ziffern mit ${fmt(result)}.`,
        pairs.map(([x, y]) => `${fmt(x)} ${op} ${fmt(y)} = ${fmt(result)}`).join(".; ") + "."),
        hintRetry: division ? "Wenn beide Zahlen ihr Komma gleich weit verschieben, bleibt das Ergebnis gleich." : `Wie viele Stellen hinter dem Komma hat ${fmt(result)}? Auf die beiden Zahlen kannst du sie verschieden verteilen.` },
      step(division ? "Vergleiche deine Paare. Was ist immer gleich?" : "Vergleiche deine Paare. Was ist immer gleich?",
        [division
          ? text("Die zweite Zahl hat immer ", num(1, { width: 1, mistakes: [mk(0, "Dann wäre das Ergebnis so groß wie ohne Kommas. Zähle noch einmal.")] }), " Stelle mehr hinter dem Komma als die erste.")
          : text("Beide Zahlen haben zusammen immer ", num(total, { width: 1, mistakes: [mk(total + 1, "Zähle die Stellen hinter dem Komma in beiden Zahlen eines Paares noch einmal.")] }), " Stellen hinter dem Komma.")],
        "Zähle bei jedem Paar die Stellen hinter dem Komma.",
        division ? "Jedes Paar hat in der zweiten Zahl genau eine Stelle mehr.; Deshalb ist der Quotient zehnmal so groß." : `Zusammen sind es immer ${total} Stellen.; Die Ziffern bleiben gleich, nur die Stellen wandern.`),
    ],
  };
}

// ===========================================================================
// knobel-groesste-summe: ■ · ■ + ■ · ■ mit vier Zahlen oder Brüchen

const POOL_UNIT: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 8]];
const POOL_BIG: [number, number][] = [[3, 2], [4, 3], [5, 4], [5, 3], [2, 3], [3, 4], [1, 2], [2, 5]];

function groessteSumme(level: Level, rng: Rng): Draft {
  const four = retry(() => {
    const f = level === 1 ? sample(rng, [2, 3, 4, 5, 6, 7, 8, 9], 4).map((v) => Q(v))
      : sample(rng, level === 2 ? POOL_UNIT : POOL_BIG, 4).map(([n, d]) => Q(n, d));
    if (new Set(f.map((q) => val(q))).size < 4) return null;
    f.sort((x, y) => cmp(x, y));
    const [p, q, r, s] = f;
    const sums = [add(mul(s, r), mul(q, p)), add(mul(s, q), mul(r, p)), add(mul(s, p), mul(r, q))];
    if (sums.some((x) => x.d > 100) || new Set(sums.map((x) => val(x))).size < 3) return null;
    return f;
  });
  const [p, q, r, s] = four;
  const t = (x: QT) => qs(x, "frac");
  // die drei Paarungen: am größten, in der Mitte, am kleinsten
  const pairings: { a: QT[]; sum: QT }[] = [[s, r, q, p], [s, q, r, p], [s, p, r, q]].map((a) => ({ a, sum: add(mul(a[0], a[1]), mul(a[2], a[3])) }));
  const [big, mid, small] = pairings;
  const max = big.sum;
  const min = small.sum;
  const term = (x: QT[]) => `${t(x[0])} · ${t(x[1])} + ${t(x[2])} · ${t(x[3])}`;
  const value = (x: QT) => (level === 1 ? num(val(x), { width: 3 }) : gq(x, "frac", []));
  /** drei Auswahllisten: Partner der größten Zahl, dann die beiden Zahlen des zweiten Produkts */
  const boxes = (partner: QT, others: QT[]): Content => {
    const rest = shuffleIdx(rng, [p, q, r]);
    const options = rest.map(t);
    const at = (x: QT) => rest.indexOf(x);
    const msg = "Damit kommt eine andere Summe heraus. Rechne nach und probiere einen anderen Partner.";
    return text(fi(s), " · ",
      { gap: "select", options, answer: at(partner), mistakes: options.map((_, i) => i).filter((i) => i !== at(partner)).map((i) => ({ option: i, message: msg })) },
      " + ",
      { gap: "select", options, answer: at(others[0]), accept: [at(others[1])], differs: { gaps: [0], message: "Diese Karte liegt schon. Jede Zahl nur einmal." } },
      " · ",
      { gap: "select", options, answer: at(others[1]), accept: [at(others[0])], differs: { gaps: [0, 1], message: "Diese Karte liegt schon. Jede Zahl nur einmal." } });
  };
  const countStep = step("Wie viele verschiedene Ergebnisse können bei allen Anordnungen überhaupt herauskommen?", [text("Es sind höchstens ", num(3, { width: 2, mistakes: [mk(24, "So viele Anordnungen gibt es. Viele davon haben dasselbe Ergebnis, weil man Faktoren und Summanden tauschen darf."), mk(4, "Entscheidend ist nur, welche zwei Zahlen ein Produkt bilden. Zähle diese Paarungen.")] }), " verschiedene Ergebnisse.")],
    "Ändert sich die Summe, wenn du zwei Faktoren oder die beiden Produkte vertauschst?",
    `Es zählt nur, welche Zahl mit ${t(s)} ins Produkt kommt.; Dafür gibt es drei Möglichkeiten, also drei Ergebnisse.`);
  const orderStep = step("Rechne alle drei Ergebnisse aus. Schreibe sie vom kleinsten zum größten.",
    [text("Kleinstes: ", value(small.sum)), text("Mittleres: ", value(mid.sum)), text("Größtes: ", value(big.sum))],
    `Schreibe die drei Paarungen auf: ${t(s)} kommt einmal mit jeder der anderen Zahlen zusammen.`,
    [small, mid, big].map((x) => `${term(x.a)} = ${t(x.sum)}`).join(".; ") + ".");
  const steps: ReturnType<typeof step>[] = [];
  if (level < 3) steps.push(guess("Wie bekommst du die kleinste Summe?", ["Die beiden kleinsten Zahlen in ein Produkt", "Die größte mit der kleinsten Zahl in ein Produkt", "Das ist egal"], 1));
  steps.push(countStep);
  if (level === 1) {
    steps.push(orderStep);
    steps.push(step("Welche Regel passt zu deinen drei Ergebnissen?", [choiceM(rng,
      "Am größten: die beiden größten Zahlen in ein Produkt. Am kleinsten: die größte mit der kleinsten.",
      ["Am größten: die größte mit der kleinsten Zahl. Am kleinsten: die beiden größten in ein Produkt.",
        "Am größten: die beiden größten in ein Produkt. Am kleinsten: die beiden kleinsten in ein Produkt.",
        "Die Anordnung ist egal, die Summe bleibt immer gleich."],
      () => "Vergleiche mit deinen drei Rechnungen. Liegen die beiden kleinsten zusammen, was liegt dann im anderen Produkt?", 4)],
      "Schau nach, welche Zahlen beim größten und beim kleinsten Ergebnis zusammen standen.",
      `Größtes Ergebnis: ${term(big.a)} = ${t(max)}.; Kleinstes Ergebnis: ${term(small.a)} = ${t(min)}.`));
  } else if (level === 2) {
    steps.push(step(`Jetzt soll genau ${t(mid.sum)} herauskommen. Das ist weder die größte noch die kleinste Summe. ${t(s)} liegt schon.`, [boxes(q, [r, p])],
      "Probiere die Partner für die größte Zahl nacheinander durch und rechne.",
      `${term(mid.a)} = ${t(mid.sum)}.`));
    steps.push(step("Wie groß sind die größte und die kleinste Summe?", [text("Größte: ", value(max)), text("Kleinste: ", value(min))],
      "Die beiden anderen Partner für die größte Zahl fehlen noch.",
      `Größte Summe: ${term(big.a)} = ${t(max)}.; Kleinste Summe: ${term(small.a)} = ${t(min)}.`));
  } else {
    const order = shuffleIdx(rng, pairings);
    const options = order.map((x) => term(shuffleIdx(rng, [0, 1]).flatMap((k) => shuffleIdx(rng, [x.a[2 * k], x.a[2 * k + 1]]))));
    const answer = order.indexOf(small);
    steps.push(step("Welche Anordnung gibt die kleinste Summe?",
      [{ t: "choice", options, answer: [answer], mistakes: options.map((_, i) => i).filter((i) => i !== answer).map((i) => ({ option: i, message: "Es geht noch kleiner. Rechne die drei Summen nach und vergleiche." })) }],
      "Überschlage jedes Produkt. Ist eine Zahl kleiner als 1, macht sie das Produkt kleiner.",
      `${term(small.a)} = ${t(min)}.; Die größte Zahl ${t(s)} steht mit der kleinsten Zahl ${t(p)} zusammen.`));
    steps.push(orderStep);
  }
  return { intro: [text(`Vier Zahlen ${four.map(t).join(", ")} sollen in die vier Kästchen von ☐ · ☐ + ☐ · ☐. Jede Zahl kommt genau einmal vor.`)], steps };
}

function shuffleIdx<T>(rng: Rng, list: T[]): T[] {
  return sample(rng, list, list.length);
}

// ===========================================================================
// knobel-kuchen: Anteile vom Rest

const NUMW = ["", "ein", "zwei", "drei", "vier", "fünf"];
/** „die Hälfte“, „ein Drittel“, „zwei Fünftel“ */
function share(q: QT): Inline[] {
  if (q.n === 1 && q.d === 2) return ["die Hälfte"];
  if (q.n <= 5 && NAME_K[q.d]) return [`${NUMW[q.n]} ${NAME_K[q.d]}`];
  return [fi(q)];
}

/** Bruch eingeben, jeder wertgleiche Bruch zählt */
const bruch = (q: QT): Inline => ({ frac: { num: num(q.n, { width: 2 }), den: num(q.d, { width: 2 }), reduce: "any" } });

const F_FIRST1: [number, number][] = [[1, 4], [1, 3], [1, 5], [1, 2], [1, 6]];
const F_NEXT1: [number, number][] = [[1, 2], [1, 3], [1, 4]];
const F_EQUAL: [number, number][] = [[1, 4], [1, 5], [1, 6], [2, 7], [2, 9], [3, 10], [1, 7], [3, 11]];
const KIDS = ["Anna", "Ben", "Clara", "Dina", "Emil", "Finn", "Greta", "Hannes"];

/** ein Streifen als Kuchen: die ersten `filled` von `cols` Stücken sind schon gegessen */
const strip = (cols: number, filled: number, caption: string): Content => ({ t: "grid", cols, rows: 1, filled: Array.from({ length: filled }, (_, i) => [i, 0] as [number, number]), caption });

function kuchen(level: Level, rng: Rng): Draft {
  const names = sample(rng, KIDS, 5);
  if (level === 1) {
    const { f1, f2 } = retry(() => {
      const [a, b] = pick(rng, F_FIRST1);
      const [c, d] = pick(rng, F_NEXT1);
      const f1 = Q(a, b), f2 = Q(c, d);
      return cmp(mul(sub(Q(1), f1), f2), f1) === 0 && rng() < 0.7 ? null : { f1, f2 };
    });
    const rest1 = sub(Q(1), f1);
    const second = mul(f2, rest1);
    const rest = sub(rest1, second);
    const c = cmp(f1, second);
    const opts = [`${names[0]} hat mehr gegessen.`, `${names[1]} hat mehr gegessen.`, "Beide haben gleich viel gegessen."];
    const idx = c > 0 ? 0 : c < 0 ? 1 : 2;
    return {
      intro: [{ t: "text", parts: [`${names[0]} isst `, ...share(f1), ` vom ganzen Kuchen. Danach isst ${names[1]} `, ...share(f2), " vom Rest."] }],
      steps: [
        guess("Wer isst mehr?", [names[0], names[1], "Beide gleich viel"], idx),
        step(`Wie viel vom ganzen Kuchen ist nach ${names[0]} noch da?`, [text("Es ist noch ", gq(rest1, "frac", [qm(f1, `${names[0]} hat diesen Anteil gegessen. Gefragt ist der Rest.`)]), " vom Kuchen da.")],
          `Das Ganze ist 1. Wie viele Teile bleiben nach ${names[0]}?`, `1 − ${qs(f1, "frac")} = ${qs(rest1, "frac")}.`),
        step(`Wie viel vom ganzen Kuchen isst ${names[1]}?`, [strip(f1.d, f1.n, `Gefärbt: das Stück von ${names[0]}`),
          text(`${names[1]} isst `, gq(second, "frac", [qm(f2, `${names[1]} isst ${qs(f2, "frac")} vom Rest, nicht vom ganzen Kuchen.`)]), " vom ganzen Kuchen.")],
          `${names[1]} isst nur vom Rest. Wie viel ist ${qs(f2, "frac")} von den weißen Stücken?`,
          `${qs(f2, "frac")} von ${qs(rest1, "frac")} = ${qs(second, "frac")}.`),
        step("Wer hat mehr gegessen, und wie viel ist übrig?", [text("Übrig ist ", gq(rest, "frac", []), ". ", { gap: "select", options: opts, answer: idx, mistakes: opts.flatMap((_, i) => i === idx ? [] : [{ option: i, message: "Vergleiche die beiden Anteile vom ganzen Kuchen." }]) })],
          "Vergleiche die Anteile vom ganzen Kuchen.", `${qs(f1, "frac")} und ${qs(second, "frac")}.; Übrig bleibt ${qs(rest, "frac")}.`),
      ],
    };
  }
  if (level === 2) {
    const [a, b] = pick(rng, F_EQUAL);
    const p = Q(a, b);
    const r1 = sub(Q(1), p);
    const g1 = Q(a, b - a);
    const r2 = sub(r1, p);
    const g2 = Q(a, b - 2 * a);
    const left = sub(r2, p);
    return {
      intro: [{ t: "text", parts: [`${names[0]} isst `, ...share(p), ` vom ganzen Kuchen. ${names[1]} und ${names[2]} kommen später und sollen genau so viel bekommen wie ${names[0]}. Sie nehmen nacheinander einen Teil von dem, was gerade noch da ist.`] }],
      steps: [
        guess(`Muss ${names[1]} denselben Bruchteil vom Rest nehmen wie ${names[0]} vom Ganzen?`, ["Ja, denselben", "Einen größeren", "Einen kleineren"], 1),
        step(`Welchen Bruchteil vom Rest muss ${names[1]} nehmen?`, [strip(b, a, `Gefärbt: das Stück von ${names[0]}`), text(`${names[1]} nimmt `, bruch(g1), " vom Rest.")],
          `Wie viele gleich große Stücke sind noch da, und wie viele davon braucht ${names[1]}?`,
          `Noch da sind ${b - a} Stücke, ${names[1]} braucht ${a} davon.; Das sind ${qs(g1, "frac")} vom Rest.`),
        step(`${names[2]} kommt nach ${names[1]}. Welchen Bruchteil vom Rest muss ${names[2]} nehmen?`, [text(`${names[2]} nimmt `, bruch(g2), " vom Rest.")],
          "Zähle wieder die Stücke, die noch da sind.",
          `Noch da sind ${b - 2 * a} Stücke.; ${names[2]} nimmt ${a} davon, das sind ${qs(g2, "frac")}.`),
        step("Wie viel vom ganzen Kuchen bleibt am Ende übrig?", [text("Übrig ist ", gq(left, "frac", []), ".")],
          "Alle drei haben gleich viel vom ganzen Kuchen bekommen.", `3 · ${qs(p, "frac")} sind weg.; Übrig bleibt ${qs(left, "frac")}.`),
      ],
    };
  }
  const n = pick(rng, [3, 4, 5]);
  const spare = pick(rng, [0, 1]);
  const all = n + spare;
  const kids = names.slice(0, n);
  const lines: Content[] = kids.map((name, i) => text(`${name} nimmt `, bruch(Q(1, all - i)), " vom Rest."));
  return {
    intro: [text(`${n} Kinder teilen einen Kuchen. Nacheinander nimmt jedes einen Bruchteil von dem, was gerade noch da ist. Am Ende sollen alle gleich viel haben${spare ? " und genau so viel wie ein Kind soll für die Lehrerin übrig bleiben" : " und nichts soll übrig bleiben"}.`)],
    steps: [
      guess("Nimmt jedes Kind denselben Bruchteil vom Rest?", ["Ja, immer denselben", "Nein, immer mehr vom Rest", "Nein, immer weniger vom Rest"], 1),
      { ...step("Welchen Bruchteil vom Rest nimmt jedes Kind?", lines,
        `In wie viele gleich große Stücke teilst du den Kuchen am besten? Wie viele davon sind vor ${kids[1]} noch da?`,
        `Der Kuchen hat ${all} gleiche Stücke, jedes Kind bekommt eines.; ` + kids.map((name, i) => `${name} nimmt 1 von ${all - i} Stücken`).join(".; ") + "."),
        hintRetry: `Jedes Kind bekommt 1 Stück von ${all}. ${kids[0]} nimmt also 1 von ${all} Stücken.` },
    ],
  };
}

// ===========================================================================
// knobel-plaetzchen: rückwärts rechnen

const TAKE: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5]];
const TAKE3: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [3, 4]];
const ITEMS = ["Plätzchen", "Kekse", "Murmeln", "Gummibärchen", "Nüsse"];
const ORD = ["erste", "zweite", "dritte", "vierte"];

function plaetzchen(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 2 : level === 2 ? 3 : pick(rng, [3, 4]);
  const item = pick(rng, ITEMS);
  // wer am meisten nimmt, soll nicht fast immer das erste Kind sein
  const want = level > 1 ? randInt(rng, 0, n - 1) : 0;
  let tries = 0;
  const found = retry(() => {
    tries++;
    let fractions: QT[];
    if (level === 3) {
      fractions = Array.from({ length: n }, () => { const [a, b] = pick(rng, TAKE3); return Q(a, b); });
      if (new Set(fractions.map((f) => f.d + "/" + f.n)).size < 2) return null;
    } else {
      const pool = level === 2 ? TAKE.slice(0, 3) : TAKE;
      fractions = Array.from({ length: n }, () => { const [a, b] = pick(rng, pool); return Q(a, b); });
    }
    const remain = fractions.reduce((acc, f) => mul(acc, sub(Q(1), f)), Q(1));
    const R = randInt(rng, 2, level === 3 ? 12 : 9);
    const S = R / (remain.n / remain.d);
    if (!Number.isInteger(S) || S > (level === 3 ? 240 : 130) || S < R + n) return null;
    const before: number[] = [S];
    const takes: number[] = [];
    for (const f of fractions) {
      const cur = before[before.length - 1];
      const tk = (cur * f.n) / f.d;
      if (!Number.isInteger(tk) || tk < 1) return null;
      takes.push(tk);
      before.push(cur - tk);
    }
    if (before[n] !== R) return null;
    // „Wer hat am meisten genommen?“ braucht genau eine Antwort
    if (level > 1 && takes.filter((x) => x === Math.max(...takes)).length > 1) return null;
    if (level > 1 && tries < 400 && takes.indexOf(Math.max(...takes)) !== want) return null;
    return { fractions, before, takes, R };
  });
  const { fractions, before, takes, R } = found;
  const sentences: Inline[] = [];
  const same = fractions.every((f) => f.n === fractions[0].n && f.d === fractions[0].d);
  if (same) sentences.push(`${["", "", "Zwei", "Drei", "Vier"][n]} Kinder nehmen nacheinander ${item} aus einer Dose. Jedes nimmt `, ...share(fractions[0]), ` von dem, was gerade in der Dose liegt. Am Ende bleiben ${R} ${item} übrig.`);
  else {
    sentences.push(`${["", "", "Zwei", "Drei", "Vier"][n]} Kinder nehmen nacheinander ${item} aus einer Dose. Jedes nimmt einen Teil von dem, was gerade in der Dose liegt. `);
    fractions.forEach((f, i) => { sentences.push(`Das ${ORD[i]} Kind nimmt `, ...share(f), " davon. "); });
    sentences.push(`Am Ende bleiben ${R} ${item} übrig.`);
  }
  const last = n - 1;
  const explainBack = fractions.map((f, i) => ({ f, i })).reverse().map(({ f, i }) => `Vor dem ${ORD[i]}n Kind lagen ${before[i]} ${item}, denn ${qs(sub(Q(1), f), "frac")} von ${before[i]} sind ${before[i + 1]}`);
  const startGap = intGap(before[0], [{ v: before[1], m: "So viele waren erst nach dem ersten Kind in der Dose." }, { v: takes.reduce((x, y) => x + y, R) - takes[0], m: "Zähle auch das, was das erste Kind genommen hat." }], 4);

  if (level === 1) {
    return {
      intro: [{ t: "text", parts: sentences }],
      steps: [
        { ...step("Rechne rückwärts: Wie viele lagen vor dem zweiten Kind und wie viele am Anfang in der Dose?", [
          text("Bevor das zweite Kind nahm, lagen ", intGap(before[1], [{ v: before[2] + (before[2] * fractions[1].n) / fractions[1].d, m: "Der Bruchteil bezieht sich auf die Zahl vor dem Nehmen, nicht auf den Rest danach." }], 4), ` ${item} in der Dose.`),
          text("Am Anfang lagen ", startGap, ` ${item} in der Dose.`),
        ], `Die ${R} ${item} sind nur ein Teil von dem, was vor dem zweiten Kind da war. Welcher Teil?`, explainBack.join(".; ") + "."),
          hintRetry: `Die ${R} ${item} sind ${qs(sub(Q(1), fractions[last]), "frac")} der Menge davor. Wie viele sind das Ganze?` },
      ],
    };
  }
  const most = takes.indexOf(Math.max(...takes));
  const names = takes.map((_, i) => `Das ${ORD[i]} Kind`);
  return {
    intro: [{ t: "text", parts: sentences }],
    steps: [
      guess("Welches Kind hat am meisten genommen?", names, most),
      { ...step(`Wie viele ${item} lagen am Anfang in der Dose?`, [text("Am Anfang lagen ", startGap, ` ${item} in der Dose.`)],
        `Fang am Ende an. Die ${R} sind ein Teil von dem, was vor dem letzten Kind da war.`, explainBack.join(".; ") + "."),
        hintRetry: `Vor dem letzten Kind: ${R} ${item} sind ${qs(sub(Q(1), fractions[last]), "frac")} davon. Rechne so Kind für Kind zurück.` },
      step("Wer hat wirklich am meisten genommen?", [{ t: "choice", options: names, answer: [most], mistakes: names.map((_, i) => i).filter((i) => i !== most).map((i) => ({ option: i, message: "Rechne für jedes Kind aus, wie viele vor und nach ihm in der Dose lagen." })) }],
        "Der Unterschied vor und nach dem Kind ist das, was es genommen hat.",
        takes.map((tk, i) => `Das ${ORD[i]} Kind nahm ${before[i]} − ${before[i + 1]} = ${tk}`).join(".; ") + "."),
    ],
  };
}

// ===========================================================================

export const k6Knobel4Blocks: BlockDef[] = [
  block("knobel-groesser-kleiner", ALL, groesserKleiner),
  block("knobel-kommaverschiebung", ALL, kommaverschiebung),
  block("knobel-groesste-summe", ALL, groessteSumme),
  block("knobel-kuchen", ALL, kuchen),
  block("knobel-plaetzchen", ALL, plaetzchen),
];

