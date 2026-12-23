// Klasse 5 · Kapitel 1 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu großen Zahlen, Runden, Maßstab und Größen.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Alle Aufgaben prüft die App selbst: feste Zahlen, bei mehreren richtigen Lösungen
// eine Bedingung (accept, distinct, sum). Vorne steht oft eine Vermutung ohne Wertung.

import type { BlockDef, Content, Level, NumberGap, Pt, Rng } from "../types";
import { ALL, block, cardPicture, type Draft, fmt, mk, ng, pick, randInt, retry, sample, selK, shuffle, stp, text, vermutung, wl } from "./util-knobel5";

/** Bedingung „x ist eine dieser Zahlen“ */
const oneOf = (list: readonly number[]) => [...new Set(list)].sort((a, b) => a - b).map((v) => `x = ${v}`).join(" or ");

// ===========================================================================
// knobel-zahl-ziffernkarten: Ziffernkarten

/** alle Anordnungen der Ziffern (keine 0 vorn) */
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

const toNum = (d: readonly number[]) => d.reduce((a, x) => a * 10 + x, 0);

/** alle Paare (größer, kleiner) aus zwei gleich langen Zahlen mit allen Karten */
function pairsOf(digits: number[]): [number, number][] {
  const half = digits.length / 2;
  return arrangements(digits).map((n) => {
    const s = String(n).padStart(digits.length, "0");
    return [Number(s.slice(0, half)), Number(s.slice(half))] as [number, number];
  }).filter(([a, b]) => a > b);
}

/** Schritte „möglichst kleiner Unterschied“: Vermutung, Unterschied, größere Zahl */
function smallDifference(rng: Rng, digits: number[], guesses: string[]): Draft["steps"] {
  const half = digits.length / 2;
  const pairs = pairsOf(digits);
  const best = Math.min(...pairs.map(([a, b]) => a - b));
  const winners = pairs.filter(([a, b]) => a - b === best);
  const bigger = winners.map((w) => w[0]);
  const [exA, exB] = pick(rng, winners);
  const sorted = [...digits].sort((a, b) => b - a);
  const naive = toNum(sorted.filter((_, i) => i % 2 === 0)) - toNum(sorted.filter((_, i) => i % 2 === 1));
  const names = half === 2 ? "zweistellige" : "dreistellige";
  const top = half === 2 ? "Zehner" : "Hunderter";
  const rule = `Zuerst sollen die ${top} nah beieinander liegen. Dann zählen die hinteren Ziffern.`;
  const diffGap = ng(best, { width: 4, mistakes: [
    mk(naive, { message: "Es geht noch knapper.", why: "Du hast die Karten einfach der Reihe nach verteilt. Die hinteren Ziffern kann man noch geschickter wählen.", next: "Gib der größeren Zahl hinten kleine Karten und der kleineren große.", short: "Hinten braucht die kleinere Zahl die großen Karten.", tag: "der Reihe nach", row: 1, rule }),
    mk(toNum(sorted.slice(0, half)) - toNum(sorted.slice(half)), { message: "Die großen Karten stehen alle in einer Zahl.", why: "Dann liegen die beiden Zahlen weit auseinander.", next: `Verteile zwei ähnlich große Karten auf die beiden ${top}.`, short: `Die ${top} sollen nah beieinander liegen.`, tag: "große Karten zusammen", row: 0, rule }),
  ] });
  return [
    vermutung(`Lege mit allen Karten zwei ${names} Zahlen. Wie klein kann ihr Unterschied werden?`, guesses, best < (half === 2 ? 5 : 20) ? 0 : best <= (half === 2 ? 15 : 100) ? 1 : 2, [cardPicture(digits)]),
    stp(`Finde nun den kleinsten Unterschied. Jede Karte kommt genau einmal vor.`,
      [cardPicture(digits), text("Der kleinste Unterschied ist ", diffGap, ".")],
      `Wähle zuerst die ${top}. Welche zwei Karten liegen nah beieinander?`,
      `Die kleinere Zahl soll hinten groß sein. Die größere Zahl hinten klein.`,
      `${fmt(exA)} − ${fmt(exB)} = ${fmt(best)}`,
      [wl(`${top} wählen`, `Die vorderen Ziffern zählen am meisten. Nimm zwei Karten, die nah beieinander liegen.`),
        wl("Hintere Ziffern", "Die größere Zahl bekommt hinten kleine Karten, die kleinere Zahl große.", `${fmt(exA)} − ${fmt(exB)} = ${fmt(best)}`)]),
    stp("Zeig es: Wie heißt bei deiner Lösung die größere Zahl?",
      [text("Die größere Zahl ist ", ng(exA, { width: half + 1, accept: oneOf(bigger), acceptMessage: "Mit dieser Zahl als größerer Zahl wird der Unterschied nicht am kleinsten. Rechne die Probe mit den übrigen Karten.", mistakes: [toNum(sorted.slice(0, half)), toNum(sorted.slice(half))].filter((v) => !bigger.includes(v)).map((v) => mk(v, { message: "So liegen die Zahlen weit auseinander.", why: "Die großen Karten stehen alle in deiner Zahl.", next: "Welche Zahl hast du bei deinem kleinsten Unterschied genommen?", short: "Nimm die Zahl aus deiner besten Rechnung.", tag: "größte Zahl", row: 0, rule })) }), ".")],
      "Welche Zahl stand in deiner Rechnung vor dem Minus?",
      "Rechne die größere minus die kleinere Zahl. Passt dein Unterschied?",
      `Zum Beispiel ${fmt(exA)} und ${fmt(exB)}.`,
      [wl("Probe", "Ziehe die kleinere Zahl ab. Es muss dein kleinster Unterschied herauskommen.", `${fmt(exA)} − ${fmt(exB)} = ${fmt(best)}`), wl("Antwort", "Die größere Zahl steht vor dem Minus.", fmt(exA))]),
  ];
}

function ziffernkarten(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const digits = retry(() => {
      const d = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 4);
      const s = [...d].sort((a, b) => b - a);
      return s[0] - s[1] >= 1 ? d : null;
    });
    const s = [...digits].sort((a, b) => b - a);
    const sums = pairsOf(digits).map(([a, b]) => a + b);
    const maxSum = Math.max(...sums);
    const winners = pairsOf(digits).filter(([a, b]) => a + b === maxSum);
    const members = winners.flat();
    const [exA, exB] = pick(rng, winners);
    const part = (v: number): NumberGap => ng(v, {
      width: 3, accept: oneOf(members), distinct: "s",
      acceptMessage: "So wird die Summe nicht am größten. Welche Karten gehören an die Zehnerstellen?",
      mistakes: [10 * s[0] + s[1], 10 * s[2] + s[3]].map((w) => mk(w, { message: "Die zwei größten Karten gehören in verschiedene Zahlen.", why: "Stehen sie zusammen, ist eine davon nur ein Einer.", next: "Welche Karten sollten Zehner sein?", short: "Große Karten auf beide Zehner verteilen.", tag: "in einer Zahl", row: 0, rule: "Die Zehnerstelle zählt zehnmal so viel wie die Einerstelle." })),
      sum: { group: "s", total: maxSum, message: "Es geht noch größer, oder eine Karte kommt doppelt vor." },
    });
    const rule = "Die Zehnerstelle zählt zehnmal so viel wie die Einerstelle.";
    const sumGap = ng(maxSum, { width: 4, mistakes: [
      mk(10 * (s[0] + s[2]) + s[1] + s[3], { message: "Es geht noch größer.", why: "Eine große Karte steht bei dir an einer Einerstelle. Dort zählt sie nur einfach.", next: "Welche zwei Karten sollten Zehner sein?", short: "Die zwei größten Karten gehören zu den Zehnern.", tag: "Zehner zu klein", row: 0, rule }),
    ] });
    return {
      intro: [text("Du hast vier Ziffernkarten.")],
      steps: [
        stp("Lege zwei zweistellige Zahlen. Ihre Summe soll möglichst groß sein.",
          [cardPicture(digits), text("Die Rechnung heißt ", part(exA), " + ", part(exB), " = ", sumGap, ".")],
          "Welche Stelle zählt mehr, Zehner oder Einer?",
          "Zwei Karten werden Zehner. Welche zwei bringen am meisten?",
          `${fmt(exA)} + ${fmt(exB)} = ${fmt(maxSum)}`,
          [wl("Zehner wählen", "Zehner zählen zehnfach. Darum gehören die zwei größten Karten dorthin."), wl("Addieren", "Die anderen Karten werden Einer. Wie du sie verteilst, ist egal.", `${fmt(exA)} + ${fmt(exB)} = ${fmt(maxSum)}`)]),
        ...smallDifference(rng, digits, ["unter 5", "5 bis 15", "mehr als 15"]),
      ],
    };
  }
  if (level === 2) {
    const found = retry(() => {
      const digits = sample(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 5);
      if (!digits.includes(0)) return null;
      const all = arrangements(digits);
      const target = randInt(rng, 2, 8) * 10000;
      const ranked = all.map((n) => ({ n, d: Math.abs(n - target) })).sort((a, b) => a.d - b.d);
      if (ranked[0].d === ranked[1].d || ranked[0].d > 9000) return null;
      const best = ranked[0].n;
      if (best === Math.max(...all) || best === Math.min(...all)) return null;
      const other = ranked.find((r) => (r.n - target) * (best - target) < 0);
      if (!other) return null;
      return { digits, target, best, second: ranked[1].n, other: other.n };
    });
    const { digits, target, best, second, other } = found;
    const t = fmt(target);
    const dist = (n: number) => fmt(Math.abs(n - target));
    const rule = "Gesucht ist der kleinste Abstand, egal ob die Zahl darunter oder darüber liegt.";
    const gap = ng(best, { width: 6, mistakes: [
      mk(other, { message: `Prüfe die andere Seite von ${t}.`, why: `Auf der anderen Seite von ${t} gibt es eine Zahl, die näher dran ist.`, next: "Lege die beste Zahl darunter und die beste darüber. Vergleiche die Abstände.", short: "Beide Seiten prüfen.", tag: "andere Seite", row: 1, rule }),
      mk(second, { message: `Es gibt eine Zahl, die noch näher an ${t} liegt.`, why: "Deine Zahl ist sehr nah, aber nicht am nächsten.", next: "Vergleiche die Abstände von zwei Kandidaten.", short: "Der Abstand ist noch nicht der kleinste.", tag: "nicht am nächsten", row: 1, rule }),
      mk(Math.max(...arrangements(digits)), { message: "Das ist die größte Zahl, nicht die nächste.", why: "Gesucht ist die Zahl mit dem kleinsten Abstand zum Ziel.", next: `Wie weit ist deine Zahl von ${t} entfernt?`, short: "Der Abstand zählt.", tag: "größte statt nächste", row: 1, rule }),
      mk(Math.min(...arrangements(digits)), { message: "Das ist die kleinste Zahl aus den Karten.", why: "Gesucht ist die Zahl mit dem kleinsten Abstand zum Ziel.", next: `Lege eine Zahl, die nahe bei ${t} liegt.`, short: "Der Abstand zählt.", tag: "kleinste statt nächste", row: 0, rule }),
    ] });
    return {
      intro: [text("Du hast fünf Ziffernkarten. Alle Karten werden benutzt. Vorn steht keine 0.")],
      steps: [
        vermutung(`Welche Zahl kommt ${t} am nächsten? Liegt sie darunter oder darüber?`, ["darunter", "darüber"], best < target ? 0 : 1, [cardPicture(digits)]),
        stp(`Prüfe deine Vermutung. Welche Zahl aus allen Karten liegt ${t} am nächsten?`,
          [cardPicture(digits), text("Die Zahl ist ", gap, ".")],
          "Suche die beste Zahl darunter und die beste darüber.",
          "Darunter soll die Zahl möglichst groß sein, darüber möglichst klein.",
          `${fmt(best)} hat den Abstand ${dist(best)}.`,
          [wl("Zwei Kandidaten", `Lege die größte Zahl unter ${t} und die kleinste über ${t}.`),
            wl("Abstände vergleichen", "Die Zahl mit dem kleineren Abstand gewinnt.", `${fmt(Math.max(best, target))} − ${fmt(Math.min(best, target))} = ${dist(best)}`, `${fmt(Math.max(other, target))} − ${fmt(Math.min(other, target))} = ${dist(other)}`)]),
      ],
    };
  }
  const digits = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 6);
  return { intro: [text("Du hast sechs Ziffernkarten.")], steps: smallDifference(rng, digits, ["unter 20", "20 bis 100", "mehr als 100"]) };
}

// ===========================================================================
// knobel-zahl-runden-raetsel: Runden-Rätsel

const UNIT_NAME: Record<number, string> = { 10: "Zehner", 100: "Hunderter", 1000: "Tausender" };
const rnd = (n: number, unit: number) => Math.round(n / unit) * unit;

interface Fall {
  story: string;
  lo: number;
  hi: number;
  /** beschreibt, warum eine Zahl nicht passt (ohne die Grenzen zu nennen) */
  why: (v: number) => string;
  check: string;
  line: Content;
}

function exampleStep(rng: Rng, fall: Fall, count: number): Draft["steps"][number] {
  const all = Array.from({ length: fall.hi - fall.lo + 1 }, (_, i) => fall.lo + i);
  const examples = sample(rng, all, count).sort((a, b) => a - b);
  const gap = (v: number) => ng(v, {
    width: 7, accept: `x >= ${fall.lo} and x <= ${fall.hi}`, distinct: "z", acceptMessage: `Diese Zahl passt nicht. ${fall.check}`,
    mistakes: [fall.lo - 1, fall.hi + 1].map((w) => mk(w, { message: "Diese Zahl passt knapp nicht.", why: fall.why(w), next: fall.check, short: "Die Zahl passt nicht.", tag: "falsch gerundet", row: 1 })),
  });
  return stp(`Nenne ${count === 2 ? "zwei" : "drei"} verschiedene Zahlen, die passen könnten.`,
    examples.flatMap((v, i) => [text(`${i + 1}. Zahl: `, gap(v))]),
    "Fang mit einer Zahl an, die sicher passt. Gehe dann ein Stück weiter.", fall.check,
    `Zum Beispiel ${examples.map(fmt).join(" und ")}.`,
    [wl("Ausprobieren", fall.check), wl("Beispiele", "Viele Zahlen passen. Wähle verschiedene.", `z. B. ${examples.map(fmt).join("; ")}`)]);
}

function limitStep(fall: Fall, extra: string): Draft["steps"][number] {
  const low = ng(fall.lo, { width: 7, mistakes: [
    mk(fall.lo + 1, { message: "Geht es noch kleiner?", why: "Deine Zahl passt. Es gibt aber eine kleinere, die auch passt.", next: "Probiere die Zahl direkt darunter.", short: "Es geht noch kleiner.", tag: "nicht die kleinste", row: 0 }),
    mk(fall.lo - 1, { message: "Diese Zahl passt nicht mehr.", why: fall.why(fall.lo - 1), next: fall.check, short: "Zu klein.", tag: "zu klein", row: 0 }),
  ] });
  const high = ng(fall.hi, { width: 7, mistakes: [
    mk(fall.hi - 1, { message: "Geht es noch größer?", why: "Deine Zahl passt. Es gibt aber eine größere, die auch passt.", next: "Probiere die Zahl direkt darüber.", short: "Es geht noch größer.", tag: "nicht die größte", row: 1 }),
    mk(fall.hi + 1, { message: "Diese Zahl passt nicht mehr.", why: fall.why(fall.hi + 1), next: fall.check, short: "Zu groß.", tag: "zu groß", row: 1 }),
  ] });
  return stp(`Wo sind die Grenzen? ${extra}`,
    [fall.line, text("Die kleinste Zahl ist ", low, "."), text("Die größte Zahl ist ", high, ".")],
    "Gehe von deinen Beispielen nach unten. Wann kippt das Runden?",
    "Ab der Ziffer 5 wird aufgerundet. Darunter wird abgerundet.",
    `Kleinste Zahl ${fmt(fall.lo)}, größte Zahl ${fmt(fall.hi)}.`,
    [wl("Untere Grenze", "Direkt darunter rundet die Zahl schon anders.", `kleinste Zahl ${fmt(fall.lo)}`), wl("Obere Grenze", "Direkt darüber rundet die Zahl schon anders.", `größte Zahl ${fmt(fall.hi)}`)]);
}

function countStep(fall: Fall): Draft["steps"][number] {
  const n = fall.hi - fall.lo + 1;
  const gap = ng(n, { width: 4, mistakes: [
    mk(n - 1, { message: "Eine Zahl fehlt.", why: "Beide Randzahlen gehören dazu. Eine davon hast du nicht mitgezählt.", next: "Zähle an einem kleinen Beispiel: Wie viele Zahlen sind 3, 4, 5?", short: "Beide Ränder zählen mit.", tag: "eine vergessen", row: 1 }),
    mk(n + 1, { message: "Eine Zahl zu viel.", why: "Du hast eine Zahl mitgezählt, die nicht mehr passt.", next: "Prüfe die erste und die letzte Zahl deiner Zählung.", short: "Eine Zahl zu viel.", tag: "zu viel gezählt", row: 1 }),
  ] });
  return stp("Wie viele Zahlen passen insgesamt?", [text("Es sind ", gap, " Zahlen.")],
    "Zähle von der kleinsten bis zur größten Zahl. Beide zählen mit.",
    "Denke an 12, 13, 14. Die Differenz ist 2, es sind drei Zahlen.",
    `Es sind ${fmt(n)} Zahlen.`,
    [wl("Abstand", "Ziehe die kleinste von der größten Zahl ab.", `${fmt(fall.hi)} − ${fmt(fall.lo)} = ${fmt(n - 1)}`), wl("Ränder mitzählen", "Zähle 1 dazu.", `${fmt(n - 1)} + 1 = ${fmt(n)}`)]);
}

const strip = (start: number, end: number, step: number, labelEvery: number): Content => ({ t: "numberline", line: { start, end, step, labelEvery } });

function rundenRaetsel(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const unit = pick(rng, [10, 100]);
    const z = unit * randInt(rng, 11, 99);
    const name = UNIT_NAME[unit];
    const [who, what] = pick(rng, [["Im Glas sind Murmeln", "Murmeln"], ["Auf dem Schulfest waren Gäste", "Gäste"], ["Im Buch sind Wörter auf der Seite", "Wörter"], ["In der Kiste liegen Schrauben", "Schrauben"]]);
    const fall: Fall = {
      story: `Detektivfall: ${who}. Auf ${name} gerundet sind es ${fmt(z)} ${what}.`,
      lo: z - unit / 2, hi: z + unit / 2 - 1,
      why: (v) => `${fmt(v)} wird auf ${name} zu ${fmt(rnd(v, unit))} gerundet.`,
      check: `Runde deine Zahl auf ${name}. Kommt ${fmt(z)} heraus?`,
      line: strip(z - unit, z + unit, unit / 10, unit),
    };
    return {
      intro: [text(fall.story)],
      steps: [
        vermutung("Wie viele verschiedene Zahlen könnten es sein?", unit === 10 ? ["5", "9", "10", "11"] : ["50", "99", "100", "101"], 2),
        exampleStep(rng, fall, 3),
        limitStep(fall, "Wie viele können es mindestens und höchstens sein?"),
        countStep(fall),
      ],
    };
  }
  if (level === 2) {
    const t = randInt(rng, 12, 68) * 1000;
    const below = rng() < 0.5;
    const h = below ? t - 500 : t + 500;
    const fall: Fall = {
      story: `Die Zeitung meldet auf Tausender gerundet ${fmt(t)} Fans. Die Kasse meldet auf Hunderter gerundet ${fmt(h)} Fans. Beide haben recht.`,
      lo: below ? t - 500 : t + 450, hi: below ? t - 451 : t + 499,
      why: (v) => rnd(v, 100) !== h ? `${fmt(v)} wird auf Hunderter zu ${fmt(rnd(v, 100))} gerundet.` : `${fmt(v)} wird auf Tausender zu ${fmt(rnd(v, 1000))} gerundet.`,
      check: "Runde deine Zahl auf Hunderter und auf Tausender. Passt beides?",
      line: strip(t - 1000, t + 1000, 100, 1000),
    };
    return { intro: [text(`Detektivfall im Stadion. ${fall.story}`)], steps: [exampleStep(rng, fall, 2), limitStep(fall, "Beide Meldungen müssen stimmen."), countStep(fall)] };
  }
  const big = rng() < 0.5;
  const unit = big ? 100 : 10, up = unit * 10;
  const base = randInt(rng, big ? 2 : 11, big ? 48 : 98) * up;
  const fall: Fall = {
    story: `Lea rundet eine Zahl sofort auf ${UNIT_NAME[up]} und erhält ${fmt(base)}. Tim rundet dieselbe Zahl erst auf ${UNIT_NAME[unit]} und dieses Ergebnis dann auf ${UNIT_NAME[up]}. Er erhält ${fmt(base + up)}.`,
    lo: base + up / 2 - unit / 2, hi: base + up / 2 - 1,
    why: (v) => rnd(v, up) !== base ? `Lea bekommt bei ${fmt(v)} schon ${fmt(rnd(v, up))}.` : `Tim rundet ${fmt(v)} erst zu ${fmt(rnd(v, unit))} und dann zu ${fmt(rnd(rnd(v, unit), up))}.`,
    check: "Prüfe deine Zahl auf beide Arten, wie Lea und wie Tim.",
    line: strip(base, base + up, up / 10, up),
  };
  return {
    intro: [text(fall.story)],
    steps: [
      vermutung("Kann das sein? Beide runden dieselbe Zahl.", ["Nein, beide müssen dasselbe erhalten.", "Ja, so eine Zahl gibt es."], 1),
      exampleStep(rng, fall, 2),
      limitStep(fall, "Bei welchen Zahlen streiten Lea und Tim?"),
      countStep(fall),
    ],
  };
}

// ===========================================================================
// knobel-zahl-massstab-detektiv: Maßstab-Detektiv

/** gleich groß gezeichnet, verschiedene Maßstäbe: Welcher Teich ist wirklich größer? */
function pondStep(rng: Rng, per: number): Draft["steps"][number] {
  const pond = (caption: string): Content => ({ t: "grid", cols: 4, rows: 4, filled: [[1, 1], [2, 1], [1, 2], [2, 2]] as Pt[], caption });
  const names = shuffle(rng, ["der auf der alten Karte", "der auf Toms Karte", "keiner, beide sind gleich"]);
  const factor = ng(4, { width: 3, mistakes: [
    mk(2, { message: "Der Teich ist breiter und auch höher.", why: "Du hast nur eine Seite verdoppelt.", next: "Wie viele kleine Teiche passen nebeneinander und übereinander?", short: "Beide Seiten werden doppelt so lang.", tag: "nur eine Seite", row: 1 }),
  ] });
  return stp("Auf beiden Karten ist ein Teich 2 Kästchen breit und 2 Kästchen hoch. Welcher ist in Wirklichkeit größer?",
    [pond("Alte Karte"), pond("Toms Karte"), text("Größer ist ", selK(names, names.indexOf("der auf Toms Karte"), () => ({ message: "Die Zeichnung allein reicht nicht.", why: "Ein Kästchen steht auf Toms Karte für eine längere Strecke.", next: "Rechne die Breite beider Teiche in Meter um.", short: "Der Maßstab entscheidet.", tag: "nur Bild verglichen", row: 0 })), "."),
      text("In ihn passt der andere Teich ", factor, "-mal hinein.")],
    "Wie breit und wie hoch ist jeder Teich in Metern?", "Zeichne den kleinen Teich in den großen hinein.",
    "Toms Teich ist doppelt so breit und doppelt so hoch. Der andere passt 4-mal hinein.",
    [wl("Seiten in Metern", "Zwei Kästchen sind auf jeder Karte verschieden lang.", `2 · ${fmt(per)} m = ${fmt(2 * per)} m`, `2 · ${fmt(2 * per)} m = ${fmt(4 * per)} m`), wl("Fläche", "Breite und Höhe sind doppelt so lang. Darum passt der kleine Teich 2 · 2 mal hinein.", "2 · 2 = 4")]);
}

function massstabDetektiv(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const per = pick(rng, [20, 50, 100, 200, 500]);
    const k = pick(rng, [4, 6]);
    const lx = randInt(rng, 1, 2), ly = randInt(rng, 4, 6);
    const tower: Pt = [lx, ly], oak: Pt = [lx + k, ly];
    const dx = randInt(rng, 1, 3), dy = retry(() => { const v = randInt(rng, 1, 3); return v === dx ? null : v; });
    const treasure: Pt = [oak[0] + dx, oak[1] - dy];
    const dist = k * per, right = dx * per, up = dy * per;
    const map = (place?: boolean): Content => ({
      t: "grid", cols: 12, rows: 8, points: [{ at: tower, label: "Turm" }, { at: oak, label: "Eiche" }], caption: "Schatzkarte",
      ...(place ? { place: [{ gap: "gridpoint" as const, label: "Schatz", answer: treasure, mistakes: [
        { at: [oak[0] + dx, oak[1] + dy] as Pt, message: "Nach oben, nicht nach unten.", why: "Du bist von der Eiche nach unten gegangen.", next: "Zähle von der Eiche aus nach oben.", short: "Nach oben heißt auf der Karte hoch.", tag: "Richtung", row: 1 },
        { at: [tower[0] + dx, tower[1] - dy] as Pt, message: "Starte bei der Eiche.", why: "Du hast beim Turm angefangen. Der Weg beginnt bei der Eiche.", next: "Gehe von der Eiche aus.", short: "Start ist die Eiche.", tag: "falscher Start", row: 1 },
      ] }] } : {}),
    });
    const perGap = ng(per, { width: 4, mistakes: [
      mk(dist / (k + 1), { message: "Zähle die Kästchen, nicht die Linien.", why: "Du hast eine Gitterlinie zu viel gezählt.", next: "Wie viele Schritte gehst du vom Turm zur Eiche?", short: "Es zählen die Kästchen dazwischen.", tag: "Linien gezählt", row: 0 }),
      mk(dist * k, { message: "Hier wird geteilt.", why: "Die ganze Strecke verteilt sich auf die Kästchen. Ein Kästchen ist also kürzer als die Strecke.", next: "Teile die Strecke auf die Kästchen auf.", short: "Die Strecke wird geteilt.", tag: "malgenommen", row: 1 }),
    ] });
    const scale = per * 100;
    const scaleGap = ng(scale, { width: 6, mistakes: [
      mk(per, { message: "Rechne die Meter erst in Zentimeter um.", why: "Im Maßstab stehen beide Längen in derselben Einheit.", next: "Wie viele cm sind deine Meter?", short: "Beide Längen in cm.", tag: "Einheit vergessen", row: 0 }),
      mk(scale / 10, { message: "Da fehlt eine Null.", why: "Beim Umrechnen in Zentimeter ist eine Null verloren gegangen.", next: "Wie viele cm hat 1 m?", short: "Eine Null fehlt.", tag: "Null vergessen", row: 0 }),
    ] });
    return {
      intro: [text(`Eine alte Schatzkarte hat ihren Maßstab verloren. Du weißt nur: Vom Turm zur Eiche sind es ${fmt(dist)} m.`)],
      steps: [
        stp("Finde heraus, wie lang ein Kästchen in Wirklichkeit ist.", [map(), text("1 Kästchen sind ", perGap, " m.")],
          "Wie viele Kästchen liegen zwischen Turm und Eiche?", `Die ${fmt(dist)} m verteilen sich auf diese Kästchen.`,
          `${fmt(dist)} m : ${fmt(k)} = ${fmt(per)} m`,
          [wl("Kästchen zählen", `Vom Turm zur Eiche sind es ${fmt(k)} Kästchen.`), wl("Teilen", "Teile die wirkliche Strecke durch die Zahl der Kästchen.", `${fmt(dist)} m : ${fmt(k)} = ${fmt(per)} m`)]),
        stp(`Der Schatz liegt ${fmt(right)} m rechts und ${fmt(up)} m über der Eiche. Setze ihn auf die Karte.`, [map(true)],
          "Rechne beide Wege in Kästchen um.", `Wie oft passen ${fmt(per)} m in ${fmt(right)} m?`,
          `${fmt(dx)} Kästchen nach rechts, ${fmt(dy)} nach oben.`,
          [wl("In Kästchen umrechnen", "Teile jede Strecke durch die Länge eines Kästchens.", `${fmt(right)} m : ${fmt(per)} m = ${fmt(dx)}`, `${fmt(up)} m : ${fmt(per)} m = ${fmt(dy)}`), wl("Graben", `Gehe von der Eiche ${fmt(dx)} Kästchen nach rechts und ${fmt(dy)} nach oben.`)]),
        stp("Ein Kästchen ist auf der Karte 1 cm breit. Schreibe den Maßstab auf.", [text("Der Maßstab ist 1 : ", scaleGap, ".")],
          "1 cm auf der Karte sind wie viele cm in Wirklichkeit?", `Rechne ${fmt(per)} m in cm um.`,
          `1 : ${fmt(scale)}`,
          [wl("In cm umrechnen", "Beide Längen brauchen dieselbe Einheit.", `${fmt(per)} m = ${fmt(scale)} cm`), wl("Maßstab", "1 cm auf der Karte entspricht dieser Länge.", `1 : ${fmt(scale)}`)]),
        vermutung(`Tom zeichnet die Karte neu im Maßstab 1 : ${fmt(2 * scale)}. Wird der Weg vom Turm zur Eiche auf seiner Karte länger oder kürzer?`, ["Er wird länger.", "Er bleibt gleich lang.", "Er wird kürzer."], 2),
        stp(`Prüfe Toms Karte im Maßstab 1 : ${fmt(2 * scale)}. Er sagt: „Die Zahl ist doppelt so groß, also wird alles doppelt so lang.“ Prüfe das.`,
          [text("Vom Turm zur Eiche sind es auf Toms Karte ", ng(k / 2, { width: 3, mistakes: [
            mk(2 * k, { message: "Tom irrt sich.", why: "Bei der größeren Zahl steht 1 cm für eine längere Strecke. Die Karte wird kleiner.", next: "Wie viele Meter sind jetzt 1 cm? Wie oft passt das in die Strecke?", short: "Größere Zahl, kleinere Karte.", tag: "Toms Fehler", row: 0 }),
            mk(k, { message: "Die Karte ändert sich.", why: "Der Weg in Wirklichkeit bleibt gleich, aber 1 cm steht für mehr Meter.", next: "Wie viele Meter sind jetzt 1 cm?", short: "1 cm steht für mehr.", tag: "unverändert", row: 0 }),
          ] }), " cm.")],
          "Wie viele Meter sind auf Toms Karte 1 cm?", `Die ${fmt(dist)} m bleiben gleich. Teile sie durch die neue Länge.`,
          `${fmt(dist)} m : ${fmt(2 * per)} m = ${fmt(k / 2)}`,
          [wl("Neue Länge", "Die Maßstabszahl ist doppelt so groß. 1 cm steht für doppelt so viele Meter.", `2 · ${fmt(per)} m = ${fmt(2 * per)} m`), wl("Strecke auf der Karte", "Die Strecke wird nur halb so lang gezeichnet.", `${fmt(dist)} m : ${fmt(2 * per)} m = ${fmt(k / 2)}`)]),
        pondStep(rng, per),
      ],
    };
  }
  if (level === 2) {
    // Tier A sieht auf seinem Foto kürzer aus, ist aber wirklich länger als Tier B (stärker vergrößert)
    const kind = pick(rng, [
      { mm: 2, ref: "Knopf", d: [6, 7, 8], animal: "Käfer", art: "Der", len: [9, 10, 11] },
      { mm: 2, ref: "Knopf", d: [6, 7, 8], animal: "Grille", art: "Die", len: [10, 11] },
      { mm: 2, ref: "Knopf", d: [6, 7, 8], animal: "Hummel", art: "Die", len: [9, 10, 11] },
    ]);
    // mal täuscht das Foto, mal ist das zweite Tier wirklich länger
    const bigger = rng() < 0.5;
    const other = bigger ? { animal: "Hornisse", art: "Die", len: [23, 24, 25] }
      : pick(rng, [{ animal: "Biene", art: "Die", len: [12, 13, 14, 15] }, { animal: "Ameise", art: "Die", len: [12, 13] }]);
    const d = pick(rng, kind.d), len = retry(() => { const v = pick(rng, kind.len); return v === d ? null : v; });
    const refMm = d * kind.mm, real = len * kind.mm, factor = 10 / kind.mm;
    const lenB = retry(() => { const v = pick(rng, other.len); return v > len && (bigger ? v > real : v < real) ? v : null; });
    const dB = pick(rng, [6, 7, 8]);
    const realB = lenB;
    const photoOf = (dRef: number, refName: string, l: number, name: string): Content => {
      const r = dRef / 2;
      return {
        t: "figure", width: Math.max(l, dRef) + 2, height: dRef + 7, grid: true,
        items: [
          { k: "circle", center: [1 + r, 1 + r], r, fill: true, label: refName },
          { k: "polygon", points: [[1, dRef + 4], [2, dRef + 3], [l, dRef + 3], [l + 1, dRef + 4], [l, dRef + 5], [2, dRef + 5]], fill: "coral", label: name },
        ],
      };
    };
    const photo = photoOf(d, kind.ref, len, kind.animal);
    const photoB = photoOf(dB, "Perle", lenB, other.animal);
    const realGap = ng(real, { width: 4, unit: "mm", mistakes: [
      mk(len, { message: "Das sind Kästchen, noch keine Millimeter.", why: "Ein Kästchen ist nicht 1 mm lang. Finde das mit dem Vergleich heraus.", next: `Wie viele Kästchen ist ${kind.ref === "Knopf" ? "der Knopf" : "die Perle"} breit?`, short: "Erst ein Kästchen umrechnen.", tag: "Kästchen abgelesen", row: 0 }),
      mk(len * 10, { message: "So groß ist es nur auf dem Foto.", why: "Du hast die Länge auf dem Foto bestimmt. In Wirklichkeit ist alles kleiner.", next: "Nutze den Vergleichsgegenstand.", short: "Gesucht ist die wirkliche Länge.", tag: "Foto gemessen", row: 1 }),
    ] });
    const factorGap = ng(factor, { width: 3, mistakes: [
      mk(len, { message: "Vergleiche zwei Längen in mm.", why: "Der Maßstab vergleicht die Länge auf dem Foto mit der wirklichen Länge.", next: "Wie lang ist das Tier auf dem Foto in mm?", short: "Foto und Wirklichkeit vergleichen.", tag: "Kästchen", row: 0 }),
      mk(d, { message: "Vergleiche Foto und Wirklichkeit beim Tier.", why: "Du hast eine Anzahl Kästchen genommen.", next: "Wie viele mm ist das Tier auf dem Foto lang?", short: "Beide Längen in mm vergleichen.", tag: "Kästchen des Vergleichs", row: 0 }),
      mk(len * 10 - real, { message: "Frage, wie oft die eine Länge in die andere passt.", why: "Beim Maßstab wird geteilt, nicht abgezogen.", next: "Teile die Foto-Länge durch die wirkliche Länge.", short: "Teilen statt abziehen.", tag: "abgezogen", row: 1 }),
    ] });
    const names = [`${kind.art.toLowerCase()} ${kind.animal}`, `${other.art.toLowerCase()} ${other.animal}`];
    const longer = names[bigger ? 1 : 0];
    const order = shuffle(rng, names);
    return {
      intro: [text(`Auf einem Foto liegt ${kind.art === "Der" ? "ein" : "eine"} ${kind.animal} neben ${kind.ref === "Knopf" ? "einem Knopf" : "einer Perle"}. In Wirklichkeit ist ${kind.ref === "Knopf" ? "der Knopf" : "die Perle"} ${fmt(refMm)} mm breit. Auf dem Foto ist 1 Kästchen 1 cm lang.`)],
      steps: [
        vermutung(`Wie lang ist ${kind.art.toLowerCase()} ${kind.animal} wohl wirklich?`, ["kürzer als 1 cm", "1 cm bis 2 cm", "länger als 2 cm"], real < 10 ? 0 : real <= 20 ? 1 : 2, [photo]),
        stp(`Wie lang ist ${kind.art.toLowerCase()} ${kind.animal} in Wirklichkeit?`, [photo, text(`${kind.art} ${kind.animal} ist `, realGap, " lang.")],
          `Zähle die Kästchen: ${kind.ref === "Knopf" ? "beim Knopf" : "bei der Perle"} und beim Tier.`, `${fmt(d)} Kästchen stehen für ${fmt(refMm)} mm. Wofür steht ein Kästchen?`,
          `${kind.art} ${kind.animal} ist ${fmt(real)} mm lang.`,
          [wl("Ein Kästchen", `${fmt(d)} Kästchen stehen für ${fmt(refMm)} mm.`, `${fmt(refMm)} mm : ${fmt(d)} = ${fmt(kind.mm)} mm`), wl("Tier messen", `${kind.art} ${kind.animal} ist ${fmt(len)} Kästchen lang.`, `${fmt(len)} · ${fmt(kind.mm)} mm = ${fmt(real)} mm`)]),
        stp("Welchen Maßstab hat das Foto?", [text("Der Maßstab ist ", factorGap, " : 1.")],
          "Wie lang ist das Tier auf dem Foto in mm?", "Wie oft passt die wirkliche Länge in die Foto-Länge?",
          `${fmt(len * 10)} mm : ${fmt(real)} mm = ${fmt(factor)}`,
          [wl("Länge auf dem Foto", "Jedes Kästchen ist auf dem Foto 10 mm lang.", `${fmt(len)} · 10 mm = ${fmt(len * 10)} mm`), wl("Vergleichen", "So oft ist das Foto größer als das Tier.", `${fmt(len * 10)} mm : ${fmt(real)} mm = ${fmt(factor)}`)]),
        stp(`Auf einem zweiten Foto sieht ${other.art.toLowerCase()} ${other.animal} länger aus. Dort liegt eine Perle, die ${fmt(dB)} mm breit ist. Welches Tier ist wirklich länger?`,
          [photo, photoB, text(`${other.art} ${other.animal} ist `, ng(realB, { width: 4, unit: "mm", mistakes: [
            mk(lenB * kind.mm, { message: "Jedes Foto hat seine eigene Vergrößerung.", why: "Du hast ein Kästchen wie beim ersten Foto umgerechnet. Das zweite Foto ist anders vergrößert.", next: "Vergleiche auf dem zweiten Foto die Perle mit ihren Kästchen.", short: "Das zweite Foto hat einen anderen Maßstab.", tag: "alter Maßstab", row: 0 }),
          ] }), " lang. Länger ist in Wirklichkeit ", selK(order, order.indexOf(longer), () => ({ message: "Vergleiche die wirklichen Längen.", why: "Auf den Fotos ist verschieden stark vergrößert. Die Länge auf dem Foto täuscht.", next: "Rechne beide Tiere in Millimeter um.", short: "Das Foto täuscht.", tag: "Foto verglichen", row: 1 })), ".")],
          "Wie viele Millimeter stehen auf dem zweiten Foto für ein Kästchen?", "Zähle die Kästchen der Perle und vergleiche mit ihrer Breite.",
          `${other.art} ${other.animal} ist ${fmt(realB)} mm lang, ${kind.art.toLowerCase()} ${kind.animal} ${fmt(real)} mm.`,
          [wl("Zweites Foto", `Die Perle ist ${fmt(dB)} Kästchen und ${fmt(dB)} mm breit. 1 Kästchen steht also für 1 mm.`, `${fmt(lenB)} · 1 mm = ${fmt(realB)} mm`), bigger
            ? wl("Vergleichen", `${other.art} ${other.animal} ist wirklich länger. Hier stimmt der Eindruck vom Foto.`, `${fmt(realB)} mm > ${fmt(real)} mm`)
            : wl("Vergleichen", `${kind.art} ${kind.animal} ist wirklich länger, obwohl ${kind.art === "Der" ? "er" : "sie"} auf dem Foto kürzer ist.`, `${fmt(real)} mm > ${fmt(realB)} mm`)]),
      ],
    };
  }
  const scaleA = pick(rng, [1000, 2000, 2500, 5000, 10000]);
  const k = pick(rng, [2, 3]);
  const wayB = randInt(rng, 3, 5), wayA = wayB * k;
  const [w, h] = k === 2 ? pick(rng, [[6, 4], [8, 4], [8, 6], [10, 4]]) : pick(rng, [[6, 3], [9, 3], [9, 6], [12, 3]]);
  const scaleB = scaleA * k;
  const areaA = w * h, areaB = areaA / (k * k);
  const mapA: Content = { t: "grid", cols: Math.max(w, wayA) + 2, rows: h + 4, filled: Array.from({ length: areaA }, (_, i) => [1 + (i % w), 1 + Math.floor(i / w)] as Pt), polygons: [{ points: [[1, 1], [w + 1, 1], [w + 1, h + 1], [1, h + 1]], label: "Park" }], lines: [{ from: [1, h + 3], to: [1 + wayA, h + 3], label: "Weg" }], caption: "Karte A" };
  const scaleGap = ng(scaleB, { width: 6, mistakes: [
    mk(scaleA / k, { message: "Die Maßstabszahl muss größer werden.", why: "Auf Karte B ist alles kleiner gezeichnet. Ein cm steht dort für eine längere Strecke.", next: "Wofür steht 1 cm auf Karte B?", short: "Kleinere Karte, größere Zahl.", tag: "Richtung vertauscht", row: 1 }),
    mk(scaleA + (wayA - wayB), { message: "Denke an einen Faktor.", why: "Der Weg ist auf Karte B ein Vielfaches kürzer, nicht um ein Stück.", next: "Wie oft passt der Weg von B in den Weg von A?", short: "Faktor statt Unterschied.", tag: "Unterschied statt Faktor", row: 0 }),
    mk(scaleA, { message: "Das ist der Maßstab von Karte A.", why: "Karte B zeigt denselben Weg kürzer. Sie hat einen anderen Maßstab.", next: "Wofür steht 1 cm auf Karte B?", short: "Karte B braucht eine eigene Zahl.", tag: "Karte A", row: 0 }),
  ] });
  const areaGap = ng(areaB, { width: 3, mistakes: [
    mk(areaA / k, { message: "Beide Seiten werden kürzer.", why: "Der Park wird in der Breite und in der Höhe kleiner, nicht nur in einer Richtung.", next: "Wie breit und wie hoch ist der Park auf Karte B?", short: "Breite und Höhe werden kürzer.", tag: "nur eine Seite", row: 0 }),
    mk(areaA, { message: "Auf Karte B ist der Park kleiner.", why: "Du hast die Kästchen von Karte A gezählt.", next: "Zeichne den Park für Karte B kleiner.", short: "Karte B ist kleiner.", tag: "Karte A gezählt", row: 0 }),
  ] });
  return {
    intro: [text(`Karte A hat den Maßstab 1 : ${fmt(scaleA)}. Ein Kästchen ist 1 cm breit. Derselbe Weg ist auf Karte B nur ${fmt(wayB)} cm lang.`)],
    steps: [
      stp("Welchen Maßstab hat Karte B?", [mapA, text("Der Maßstab ist 1 : ", scaleGap, ".")],
        "Zähle den Weg auf Karte A. Wie oft passt der Weg von B hinein?", "Ist der Weg kürzer gezeichnet, steht 1 cm für mehr.",
        `1 : ${fmt(scaleB)}`,
        [wl("Weg vergleichen", `Auf Karte A ist der Weg ${fmt(wayA)} cm lang, auf B ${fmt(wayB)} cm.`, `${fmt(wayA)} : ${fmt(wayB)} = ${fmt(k)}`), wl("Maßstabszahl", "Karte B ist so viel mal kleiner. Die Zahl wird so viel mal größer.", `${fmt(scaleA)} · ${fmt(k)} = ${fmt(scaleB)}`)]),
      vermutung(`Der Park bedeckt auf Karte A ${fmt(areaA)} Kästchen. Wie viele sind es auf Karte B?`, [...new Set([areaA, areaA / k, areaB])].sort((a, b) => b - a).map(fmt), [...new Set([areaA, areaA / k, areaB])].sort((a, b) => b - a).indexOf(areaB), [mapA]),
      stp("Prüfe es. Zeichne dir den Park für Karte B auf.", [text("Auf Karte B bedeckt der Park ", areaGap, " Kästchen.")],
        "Wie breit ist der Park auf Karte B? Wie hoch?", "Breite und Höhe werden beide gleich stark kürzer.",
        `${fmt(w / k)} · ${fmt(h / k)} = ${fmt(areaB)}`,
        [wl("Seiten umrechnen", "Jede Seite wird im selben Verhältnis kürzer.", `${fmt(w)} : ${fmt(k)} = ${fmt(w / k)}`, `${fmt(h)} : ${fmt(k)} = ${fmt(h / k)}`), wl("Fläche", `Darum passt der kleine Park ${fmt(k * k)}-mal in den großen.`, `${fmt(w / k)} · ${fmt(h / k)} = ${fmt(areaB)}`)]),
    ],
  };
}

// ===========================================================================
// knobel-zahl-kaprekar: Die Zahl, die immer herauskommt (Kaprekar)

/** Ziffern einer Zahl mit len Stellen (führende Nullen bleiben) */
const digitsLen = (n: number, len: number) => String(n).padStart(len, "0").split("").map(Number);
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
  const gapDiff = (x: number, row: number) => {
    const st = kapStep(x, len);
    return ng(st.diff, { width: len + 1, mistakes: [
      mi(st.big + st.small, "Hier wird abgezogen, nicht addiert.", "Gesucht ist der Unterschied zwischen der größten und der kleinsten Zahl.", "Ziehe die kleinere Zahl von der größeren ab.", "Abziehen.", "addiert", row),
      mi(st.diff + 10, "Prüfe den Übertrag.", "Beim schriftlichen Abziehen musst du manchmal borgen. Dabei ist etwas schiefgegangen.", "Rechne Stelle für Stelle nach.", "Übertrag beachten.", "Übertrag", row),
      mi(st.diff - 10, "Prüfe den Übertrag.", "Beim schriftlichen Abziehen musst du manchmal borgen. Dabei ist etwas schiefgegangen.", "Rechne Stelle für Stelle nach.", "Übertrag beachten.", "Übertrag", row),
      mi(st.diff + 100, "Eine Stelle ist falsch.", "An der Hunderterstelle wurde falsch abgezogen.", "Rechne Stelle für Stelle, von rechts nach links.", "Stelle für Stelle abziehen.", "Stelle falsch", row),
    ] });
  };
  const gapBig = (x: number) => { const st = kapStep(x, len); return ng(st.big, { width: len + 1, mistakes: [mi(st.small, "Das ist die kleinste Zahl.", "Für die größte Zahl kommt die größte Ziffer nach vorn.", "Welche Ziffer steht bei der größten Zahl ganz vorn?", "Größte Ziffer nach vorn.", "umgekehrt", 0)] }); };
  const gapSmall = (x: number) => { const st = kapStep(x, len); return ng(st.small, { width: len + 1, mistakes: [mi(st.big, "Das ist die größte Zahl.", "Für die kleinste Zahl kommt die kleinste Ziffer nach vorn.", "Welche Ziffer steht bei der kleinsten Zahl ganz vorn?", "Kleinste Ziffer nach vorn.", "umgekehrt", 0)] }); };
  // jede Runde ist ein eigener Schritt: so steht die nächste Zahl erst da, wenn der Unterschied davor gerechnet ist
  const roundSteps = Array.from({ length: 3 }, (_, r) => {
    const x = chain[r];
    const st = kapStep(x, len);
    const big = level === 3 && r === 0 ? gapBig(x) : String(fmt(st.big));
    const small = level === 2 || (level === 3 && r === 0) ? gapSmall(x) : String(fmt(st.small));
    const task = r === 0
      ? `Runde 1 mit der Startzahl ${fmt(x)}: größte Zahl aus den Ziffern minus kleinste.`
      : `Runde ${r + 1}: Rechne mit dem Ergebnis der letzten Runde weiter.`;
    return stp(`${task} Eine 0 bleibt beim Ordnen eine Ziffer, vorn lässt du sie beim Rechnen weg.`,
      [{ t: "table", head: [["Zahl"], ["größte Zahl"], ["kleinste Zahl"], ["Unterschied"]], rows: [[[fmt(x)], [big], [small], [gapDiff(x, 0)]]] }],
      "Lege die Ziffern neu. Welche Zahl wird die größte, welche die kleinste?",
      "Ziehe die kleinste von der größten Zahl ab.",
      `${fmt(st.big)} − ${fmt(st.small)} = ${fmt(st.diff)}`,
      [wl("Ziffern ordnen", "Bei der größten Zahl steht die größte Ziffer vorn, bei der kleinsten die kleinste."), wl("Abziehen", "Rechne größte minus kleinste Zahl.", `${fmt(st.big)} − ${fmt(st.small)} = ${fmt(st.diff)}`)]);
  });
  const guess = vermutung(
    `Nimm die Ziffern einer Zahl. Rechne immer wieder größte minus kleinste Zahl. Was passiert wohl?`,
    ["Am Ende kommt 0 heraus.", "Es kommen immer neue Zahlen.", "Irgendwann bleibt eine Zahl stehen."], 2);
  const last = chain[chain.length - 1];
  const endGap = ng(target, { width: len + 1, mistakes: [
    mi(chain[3], "Rechne noch weiter.", "Diese Zahl ändert sich in der nächsten Runde noch.", "Rechne Runde für Runde, bis zweimal dieselbe Zahl kommt.", "Noch nicht am Ende.", "zu früh", 0),
  ] });
  const loop = stp("Rechne allein weiter, bis sich etwas wiederholt. Welche Zahl setzt sich fest?",
    [text("Es bleibt die Zahl ", endGap, ".")],
    "Schreibe jedes Ergebnis auf. Vergleiche es mit dem vorigen.",
    `Dein letzter Unterschied ist der neue Start. Rechne noch eine Runde.`,
    `Es bleibt ${fmt(last)}.`,
    [wl("Weiterrechnen", "Mache aus jedem Ergebnis die nächste Runde.", ...chain.slice(3, -1).map((x, i) => `${fmt(x)} führt zu ${fmt(chain[4 + i])}.`)), wl("Entdeckung", `Aus ${fmt(target)} wird wieder ${fmt(target)}.`, `${fmt(kapStep(target, len).big)} − ${fmt(kapStep(target, len).small)} = ${fmt(target)}`)]);
  const lo = 10 ** (len - 1), hi = 10 ** len - 1, repunit = hi / 9;
  const padRule = `Hat ein Ergebnis zu wenige Stellen, ergänze vorn eine 0. Aus ${"9".repeat(len - 1)} wird 0${"9".repeat(len - 1)}.`;
  const repdigits = Array.from({ length: 9 }, (_, i) => (i + 1) * repunit);
  const own = pickStart(2, len === 3 ? 6 : 7);
  const ownGap = ng(own[0], {
    width: len + 1, accept: `x >= ${lo} and x <= ${hi} and ${repdigits.map((v) => `x != ${v}`).join(" and ")}`,
    acceptMessage: `Wähle eine Zahl mit ${len === 3 ? "drei" : "vier"} Stellen, deren Ziffern nicht alle gleich sind.`,
  });
  const ownResult = ng(target, { width: len + 1, mistakes: [mi(own[1], "Das war erst eine Runde.", "Du hast nach der ersten Runde aufgehört.", "Rechne weiter, bis sich nichts mehr ändert.", "Weiterrechnen.", "nur eine Runde", 1)] });
  const ownStep = stp("Jetzt wählst du: Nimm eine eigene Startzahl. Rechne, bis sich nichts mehr ändert.",
    [text(padRule), text("Meine Startzahl ist ", ownGap, "."), text("Am Ende bleibt ", ownResult, ".")],
    "Nimm eine Zahl mit verschiedenen Ziffern. Rechne wie vorher.",
    "Rechne Runde für Runde, bis zweimal dasselbe Ergebnis kommt.",
    `Zum Beispiel ${fmt(own[0])}: Am Ende bleibt ${fmt(target)}.`,
    [wl("Beispiel", `Start mit ${fmt(own[0])}.`, ...own.slice(0, -1).map((x, i) => `${fmt(x)} führt zu ${fmt(own[i + 1])}.`)), wl("Überraschung", "Auch deine Startzahl landet bei derselben Zahl.", fmt(target))]);
  const example = pick(rng, repdigits);
  const stubborn = stp("Gibt es eine Startzahl, die nicht dort landet? Finde eine.",
    [text("Diese Startzahl landet woanders: ", ng(example, { width: len + 1, accept: repdigits.map((v) => `x = ${v}`).join(" or "), acceptMessage: "Diese Zahl landet auch dort. Denke an ganz besondere Ziffern." }), ".")],
    "Was muss passieren, damit schon die erste Runde anders ausgeht?",
    "Wann sind die größte und die kleinste Zahl gleich?",
    `Zum Beispiel ${fmt(example)}. Dort kommt 0 heraus.`,
    [wl("Besondere Ziffern", "Sind alle Ziffern gleich, sind größte und kleinste Zahl gleich."), wl("Ergebnis", "Dann kommt 0 heraus und es bleibt bei 0.", `${fmt(example)} − ${fmt(example)} = 0`)]);
  return { intro: [text(`Mit ${len === 3 ? "drei" : "vier"} Ziffern gibt es ein Rechenspiel mit einem Geheimnis.`)], steps: [guess, ...roundSteps, loop, ownStep, stubborn] };
}

export const knobelK5Kap1Blocks: BlockDef[] = [
  block("knobel-zahl-ziffernkarten", ALL, ziffernkarten),
  block("knobel-zahl-runden-raetsel", ALL, rundenRaetsel),
  block("knobel-zahl-massstab-detektiv", ALL, massstabDetektiv),
  block("knobel-zahl-kaprekar", ALL, kaprekar),
];
