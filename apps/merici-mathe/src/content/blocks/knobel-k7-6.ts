// Klasse 7 · Kapitel 6 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu Zufall und Wahrscheinlichkeit.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Wahrscheinlichkeiten werden aus Anzahlen gleich wahrscheinlicher Möglichkeiten gewonnen;
// Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { Content, Inline, SketchItem, Step } from "../types";
import {
  ALL, block, choiceBal, choiceM, coin, fmt, gen, mk, multiChoiceM, NAMES7, pick, randInt, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Draft, type Level, type Rng,
} from "./util-f7-knobel";

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
const nm = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 3, ...extra });

/** Vermutung ohne Wertung: Jede Wahl zählt, die Prüfung folgt danach. */
const vote = (instruction: string, content: Content[], options: string[], answer: number, hint: string): Step =>
  step(instruction, [...content, { t: "choice", options, answer: [answer], free: true }], hint,
    "Das war deine Vermutung. In den nächsten Schritten prüfst du sie.");

// ===========================================================================
// knobel-zufall-summe: Sechs, sieben oder acht? Zwei Würfel, zwei Spieler

/** Anzahl der Felder mit der Augensumme k */
const ways = (k: number) => 6 - Math.abs(7 - k);
const fields = (sums: number[]) => sums.reduce((n, k) => n + ways(k), 0);
const SUMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const oder = (sums: number[]) => (sums.length === 1 ? `${sums[0]}` : `${sums.slice(0, -1).join(", ")} oder ${sums[sums.length - 1]}`);
const subsets = (pool: number[], k: number): number[][] => (k === 0 ? [[]] : pool.flatMap((v, i) => subsets(pool.slice(i + 1), k - 1).map((r) => [v, ...r])));

const raster = (): Content => ({ t: "chance", devices: [{ k: "outcomes", rows: ["1", "2", "3", "4", "5", "6"], cols: ["1", "2", "3", "4", "5", "6"], cells: "sum", rowName: "1. Würfel", colName: "2. Würfel" }] });

/**
 * Zwei Summenlisten, bei denen das Gefühl „mehr Summen gewinnen öfter“ prüfbar wird: Eine Liste ist länger.
 * Meist hat sie trotzdem gleich viele oder weniger Felder, selten ein oder zwei mehr (sonst wäre die Antwort immer dieselbe Seite).
 */
function duel(level: Level, rng: Rng): { many: number[]; few: number[]; fix: number[] } {
  const kind = pick(rng, level === 1 ? ["equal", "equal", "less", "less", "more"] as const : ["equal", "less", "less", "less", "more"] as const);
  return retry(() => {
    const few = sample(rng, level === 1 ? [6, 7, 8] : [5, 6, 7, 8, 9], level === 1 ? 1 : 2).sort((p, q) => p - q);
    const size = few.length + pick(rng, [1, 2]);
    const nF = fields(few);
    const fits = subsets(SUMS.filter((k) => !few.includes(k)), size).filter((m) => {
      const d = fields(m) - nF;
      return kind === "equal" ? d === 0 : kind === "less" ? d < 0 && d >= -4 : d === 1 || d === 2;
    });
    if (!fits.length) return null;
    const many = pick(rng, fits);
    const d = Math.abs(fields(many) - nF);
    // Summen, die noch niemand hat und dem Schwächeren genau das Fehlende bringen
    const fix = SUMS.filter((k) => !few.includes(k) && !many.includes(k) && ways(k) === d);
    if (level === 2 && d > 0 && !fix.length) return null;
    return { many, few, fix };
  });
}

function summe(level: Level, rng: Rng): Draft {
  if (level === 3) return fairness(rng);
  const { many, few, fix } = duel(level, rng);
  const [pa, pb] = shuffle(rng, NAMES7).slice(0, 2);
  // wer von beiden die längere Liste bekommt, ist Zufall
  const swap = coin(rng);
  const sumsA = swap ? few : many, sumsB = swap ? many : few;
  const anna = `die Summe ${oder(sumsA)} ist`, ben = `die Summe ${oder(sumsB)} ist`;
  const nA = fields(sumsA), nB = fields(sumsB);
  const verdict = nA > nB ? 0 : nA < nB ? 1 : 2;
  const better = choiceM(rng, nA > nB ? `${pa}` : nA < nB ? `${pb}` : "Beide gleich", nA > nB ? [`${pb}`, "Beide gleich"] : nA < nB ? [`${pa}`, "Beide gleich"] : [`${pa}`, `${pb}`], (option) =>
    option === "Beide gleich" ? `${pa} hat ${nA} günstige Möglichkeiten und ${pb} hat ${nB}. Sind das gleich viele?`
      : `Vergleiche ${nA} und ${nB}. Wer hat mehr günstige Möglichkeiten von insgesamt 36?`, 3);
  const why = choiceBal(rng, "Es zählt, bei wie vielen der 36 Felder jeder gewinnt.", [
    "Die Summe 7 gewinnt immer, weil sie in der Mitte liegt.",
    "Jede Summe von 2 bis 12 ist gleich wahrscheinlich.",
    "Wer zuerst würfelt, gewinnt öfter als der andere.",
    "Es gewinnt, wer die größeren Summen hat.",
    "Es gewinnt immer, wer mehr verschiedene Summen hat, denn jede weitere Summe bringt gleich viele Chancen dazu.",
  ], (option) => option.startsWith("Die Summe 7")
    ? `Die 7 ist nur die häufigste einzelne Summe. Ein Spieler kann aber mehrere Summen haben. Zähle ${gen(pa)} und ${gen(pb)} Möglichkeiten.`
    : option.startsWith("Jede Summe")
      ? "Schau auf dein Raster: Wie oft kommt die Summe 7 vor, wie oft die Summe 2?"
      : option.startsWith("Es gewinnt")
        ? "Mehr Summen oder größere Summen sind nicht automatisch mehr Chancen: 2 oder 12 sind zusammen nur 2 von 36 Feldern. Zähle die Felder."
        : "Ob jemand zuerst würfelt, ändert die Möglichkeiten nicht. Wovon hängt es ab?", 4);
  const steps: Step[] = [
    vote("Wette zuerst, ohne zu zählen: Auf wen setzt du?", [], [pa, pb, "Beide gleich"], verdict, "Vertraue deinem Gefühl, gezählt wird gleich."),
    { ...step("Zähle, bei wie vielen der 36 Möglichkeiten jeder gewinnt.", [
      text(`${pa}: `, nm(nA, { mistakes: nB !== nA ? [mk(nB, `Das ist ${gen(pb)} Anzahl. Zähle die Möglichkeiten für „${anna}“.`)] : [] }), " von 36"),
      text(`${pb}: `, nm(nB, { mistakes: nA !== nB ? [mk(nA, `Das ist ${gen(pa)} Anzahl. Zähle die Möglichkeiten für „${ben}“.`)] : [] }), " von 36")],
      `Suche in der Tabelle alle Felder, bei denen ${anna}. Zähle sie ab.`,
      `${pa} gewinnt bei ${nA} Feldern, ${pb} bei ${nB} Feldern.; Alle Felder sind gleich wahrscheinlich.`),
      hintRetry: `Färbe in der Tabelle die Felder für „${ben}“ und zähle sie. Mache dasselbe für „${anna}“.` },
    step("Wer hat im Spiel die besseren Chancen?", [better],
      `Vergleiche, bei wie vielen der 36 Felder jeder gewinnt.`,
      `${pa}: ${nA} von 36, ${pb}: ${nB} von 36.; ${nA > nB ? `${pa} hat die besseren Chancen.` : nA < nB ? `${pb} hat die besseren Chancen.` : "Beide haben gleich gute Chancen, das Spiel ist fair."}`),
    step("Welche Begründung stimmt?", [why],
      `Wie oft kommt jede Summe in der Tabelle vor?`,
      `Eine Summe ist wahrscheinlicher, wenn sie auf mehr Arten entsteht.; Hier sind es ${nA} und ${nB} Möglichkeiten.`),
  ];
  if (level === 2 && nA !== nB) {
    const loser = nA < nB ? pa : pb;
    const d = Math.abs(nA - nB);
    steps.push({ ...step(`Mach das Spiel fair: ${loser} bekommt noch eine Summe dazu, die bisher niemand hat. Welche?`,
      [text("Summe: ", nm(fix[0], { accept: fix.map((k) => `x = ${k}`).join(" or "), acceptMessage: `Zähle die Felder dieser Summe. Sie darf noch niemandem gehören und muss genau so viele Felder bringen, wie ${loser} fehlen.` }))],
      `Wie viele Felder fehlen ${loser}? Welche freie Summe hat so viele Felder?`,
      `${loser} ${d === 1 ? "fehlt 1 Feld" : `fehlen ${d} Felder`}.; ${fix.length === 1 ? `Nur die freie Summe ${fix[0]} hat so viele.` : `Die freien Summen ${fix.slice(0, -1).join(", ")} und ${fix[fix.length - 1]} haben so viele, jede davon macht das Spiel fair.`}`),
      hintRetry: "Bestimme zuerst den Unterschied der beiden Anzahlen. Zähle dann in der Tabelle die Felder der Summen, die noch niemand hat." });
  }
  return {
    intro: [text(`Zwei Würfel werden geworfen. ${pa} gewinnt, wenn ${anna}. ${pb} gewinnt, wenn ${ben}. In der Tabelle siehst du alle 36 gleich wahrscheinlichen Möglichkeiten mit ihrer Augensumme.`), raster()],
    steps,
  };
}

function fairness(rng: Rng): Draft {
  // Ben gewinnt bei einer festen Summe s. Unter mehreren Angeboten sind die fairen zu finden, auch gemischte.
  const s = pick(rng, [4, 5, 6, 8, 9, 10]);
  const nB = ways(s);
  const rest = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((k) => k !== s);
  const offers: { sums: number[]; n: number }[] = [];
  for (const a of rest) offers.push({ sums: [a], n: ways(a) });
  for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) offers.push({ sums: [rest[i], rest[j]], n: ways(rest[i]) + ways(rest[j]) });
  for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) for (let k = j + 1; k < rest.length; k++) offers.push({ sums: [rest[i], rest[j], rest[k]], n: ways(rest[i]) + ways(rest[j]) + ways(rest[k]) });
  const label = (o: { sums: number[] }) => `Summe ${o.sums.length === 1 ? o.sums[0] : `${o.sums.slice(0, -1).join(", ")} oder ${o.sums[o.sums.length - 1]}`}`;
  const fair = offers.filter((o) => o.n === nB);
  const unfair = offers.filter((o) => o.n !== nB && Math.abs(o.n - nB) <= 2);
  const good = retry(() => { const g = sample(rng, fair, 3); return new Set(g.map((o) => o.sums.length)).size >= 2 ? g : null; });
  const bad = retry(() => { const g = sample(rng, unfair, 3); return new Set(g.map((o) => o.sums.length)).size >= 2 ? g : null; });
  const [pa, pb] = shuffle(rng, NAMES7).slice(0, 2);
  const choose = multiChoiceM(rng, good.map(label), bad.map(label), (option, isCorrect) => {
    if (isCorrect) return "Ein faires Angebot fehlt noch. Zähle bei jedem Angebot die Felder in der Tabelle.";
    const o = bad.find((q) => label(q) === option)!;
    return `Mit „${option}“ hat ${pa} ${o.n} günstige Felder, ${pb} aber ${nB}. Das ist nicht gleich viel.`;
  });
  return {
    intro: [text(`Zwei Würfel werden geworfen. ${pb} gewinnt, wenn die Summe ${s} ist. ${pa} bekommt ein Angebot mit einer oder mehreren Summen. Das Spiel soll fair sein, beide sollen gleich oft gewinnen.`), raster()],
    steps: [
      vote(`Wette zuerst: Reicht für ${pa} eine einzige andere Summe, um fair zu spielen?`, [], ["Ja, das kann reichen.", "Nein, es braucht immer zwei."], 0, "Überlege, welche Summen gleich oft vorkommen."),
      { ...step(`Bei wie vielen der 36 Möglichkeiten gewinnt ${pb}?`, [text(`${pb}: `, nm(nB), " von 36")],
        `Suche in der Tabelle alle Felder mit der Summe ${s} und zähle sie.`,
        `Die Summe ${s} kommt ${nB} Mal vor.`),
        hintRetry: `Gehe die Tabelle Zeile für Zeile durch und markiere jede ${s}.` },
      step(`Welche Angebote machen das Spiel fair? Wähle alle.`, [choose],
        "Zähle für jedes Angebot die Felder in der Tabelle zusammen. Welche ergeben genau die gesuchte Anzahl?",
        `${pa} braucht genau ${nB} Felder.; Fair sind: ${good.map(label).join(", ")}.`),
    ],
  };
}

// ===========================================================================
// knobel-zufall-urne: Urne mit Bedingung

const balls = (n: number, farbe: string) => `${n} ${farbe}${n === 1 ? " Kugel" : " Kugeln"}`;

/** Stufe 1 und 2: In der Trommel liegt schon etwas, man darf nur dazulegen. Das kleinste gemeinsame Vielfache reicht deshalb nicht. */
function urneFuellen(level: 1 | 2, rng: Rng): Draft {
  const name = pick(rng, NAMES7);
  const [ra, rb] = pick(rng, level === 1
    ? [[4, 3], [3, 4], [2, 5], [3, 5], [4, 5], [2, 6], [5, 2], [5, 3], [6, 2], [5, 4]]
    : [[4, 6], [6, 4], [8, 3], [8, 6], [10, 4], [6, 10], [9, 6], [4, 10], [10, 6], [8, 12], [9, 12], [6, 15]]);
  const L = lcm(ra, rb);
  const pa = L / ra, pb = L / rb;
  const k = level === 1 ? 2 : pick(rng, [3, 4]);
  // Eine Farbe erzwingt die Größe k · L, die andere allein käme mit weniger aus.
  const redBinds = pa >= 2 && pb >= 2 ? coin(rng) : pa >= 2;
  const p1 = redBinds ? pa : pb, p2 = redBinds ? pb : pa;
  const big = randInt(rng, (k - 1) * p1 + 1, k * p1 - 1);
  const small = randInt(rng, 1, (k - 1) * p2);
  const r0 = redBinds ? big : small, b0 = redBinds ? small : big;
  const N = k * L;
  const endR = k * pa, endB = k * pb, rest = N - endR - endB;
  const tight = redBinds ? { farbe: "rote", n: r0, d: ra, part: pa } : { farbe: "blaue", n: b0, d: rb, part: pb };
  const guessSet = [...new Set([N, L, tight.n * tight.d, r0 + b0 + L, 2 * N, 3 * L, N + L])].slice(0, 4).sort((p, q) => p - q);
  const guess = vote("Vermute zuerst: Wie viele Kugeln müssen am Ende mindestens in der Trommel sein?", [], guessSet.map((v) => `${v} Kugeln`), guessSet.indexOf(N), "Vermute, gerechnet wird gleich.");
  const single = tight.n * tight.d;
  const total: Step = {
    ...step("Wie viele Kugeln müssen am Ende wirklich mindestens in der Trommel sein?",
      [text("mindestens ", nm(N, { width: 4, mistakes: [
        mk(L, `Bei ${L} Kugeln wäre nur Platz für ${balls(tight.part, tight.farbe)}. Es ${tight.n === 1 ? "liegt" : "liegen"} aber schon ${tight.n} darin, und herausnehmen darfst du nicht.`),
        ...(single !== N && single !== L && single % L !== 0 ? [mk(single, "Damit passt eine Farbe. Geht der Anteil der anderen Farbe dann auch in ganzen Kugeln auf?")] : []),
      ] }), " Kugeln")],
      "Zwei Bedingungen: Beide Anteile müssen ganze Kugeln ergeben, und von keiner Farbe dürfen schon mehr darin liegen. Welche Zahlen erfüllen das?",
      `Die Gesamtzahl muss durch ${ra} und ${rb} teilbar sein, also ein Vielfaches von ${L}.; Von den ${tight.farbe}n Kugeln ${tight.n === 1 ? "liegt" : "liegen"} schon ${tight.n} darin, das darf höchstens 1/${tight.d} aller Kugeln sein.; Das kleinste Vielfache, das dafür groß genug ist, ist ${N}.`),
    hintRetry: `Probiere die Vielfachen von ${L} der Reihe nach. Bei welchem ist genug Platz für die Kugeln, die schon darin liegen?`,
  };
  const add = (farbe: string, end: number, have: number) => text(`${farbe} dazu: `, nm(end - have, { mistakes: end !== end - have ? [mk(end, "So viele sind es am Ende. Gefragt ist, wie viele noch dazukommen.")] : [] }));
  const fill: Step = {
    ...step(`Die Trommel soll am Ende ${N} Kugeln enthalten. Wie viele Kugeln legst du von jeder Sorte noch dazu?`,
      [add("rot", endR, r0), add("blau", endB, b0), text("andere Farben dazu: ", nm(rest))],
      `Wie viele rote und wie viele blaue Kugeln müssen es am Ende sein?`,
      `Am Ende sind es ${N} : ${ra} = ${endR} rote und ${N} : ${rb} = ${endB} blaue Kugeln.; Ziehe ab, was schon darin liegt: rot ${endR} − ${r0} = ${endR - r0}, blau ${endB} − ${b0} = ${endB - b0}.; Alle übrigen haben andere Farben: ${N} − ${endR} − ${endB} = ${rest}.`),
    hintRetry: "Rechne zuerst die Anteile von der Gesamtzahl aus. Ziehe dann ab, was schon in der Trommel liegt.",
  };
  const steps: Step[] = [guess, total, fill];
  if (level === 2) {
    steps.push(step(`${name} möchte mehr als ${N} Kugeln verwenden. Nenne eine größere Zahl, bei der die Anteile auch passen.`,
      [text("Kugeln: ", nm(N + L, {
        width: 4,
        // sin(π · x : L) = 0 gilt genau für die Vielfachen von L
        accept: `sin(pi*x/${L}) = 0 and x > ${N}`,
        mistakes: [mk(N, "Das ist die Zahl von vorhin. Nenne eine größere.")],
        acceptMessage: "Mit dieser Zahl gehen die Anteile nicht in ganzen Kugeln auf, oder sie ist nicht größer. Prüfe sie durch jeden Nenner.",
      }))],
      "Welche Zahlen lassen sich durch beide Nenner teilen?",
      `Alle Vielfachen von ${L} ab ${N} passen, zum Beispiel ${N + L}.`));
    const why = choiceBal(rng, `Jedes Vielfache von ${L} ab ${N} passt, andere Zahlen nicht.`, [
      `Jede Zahl ab ${N} passt, denn mit mehr Kugeln wird es immer leichter.`,
      `Nur ${N} passt, bei mehr Kugeln ändern sich die Anteile.`,
      `Jedes Vielfache von ${ra} ab ${N} passt, das reicht für beide Farben.`,
      `Jedes Vielfache von ${L} passt, auch die kleineren als ${N}.`,
    ], (o) => o.startsWith("Jede Zahl ab") ? `Prüfe ${N + 1} Kugeln: Geht der Anteil von rot dann auf?`
      : o.startsWith("Nur") ? "Verdopple alle Kugeln. Ändern sich dann die Anteile?"
        : o.startsWith("Jedes Vielfache von " + L + " passt, auch") ? "Denk an die Kugeln, die schon darin liegen. Ist bei kleineren Zahlen genug Platz?"
          : `Nimm ein Vielfaches von ${ra}, das nicht durch ${rb} teilbar ist. Geht blau dann auf?`, 4);
    steps.push(step("Welche Regel gilt für die Zahl der Kugeln?", [why], "Denk an beide Bedingungen: die Anteile und die Kugeln, die schon darin liegen.",
      `Die Zahl muss durch ${ra} und ${rb} teilbar sein, also ein Vielfaches von ${L}.; Außerdem muss sie mindestens ${N} sein, damit die vorhandenen Kugeln Platz haben.`));
  }
  return {
    intro: [text(`In der Lostrommel für das Schulfest ${r0 === 1 ? "liegt" : "liegen"} schon ${balls(r0, "rote")} und ${balls(b0, "blaue")}. Am Ende soll gelten: P(rot) = 1/${ra} und P(blau) = 1/${rb}. ${name} darf nur Kugeln dazulegen und keine herausnehmen.`)],
    steps,
  };
}

function urne(level: Level, rng: Rng): Draft {
  if (level !== 3) return urneFuellen(level, rng);
  const name = pick(rng, NAMES7);
  // grün ist doppelt so wahrscheinlich wie blau: P(grün) = 2/b
  const [ra, rb] = pick(rng, [[4, 9], [3, 8], [5, 8], [4, 10], [3, 10], [5, 10], [4, 12], [6, 9], [6, 8], [3, 7], [4, 7], [2, 9]]);
  const fracs: [string, number, number][] = [["rot", 1, ra], ["blau", 1, rb], ["grün", rb % 2 === 0 ? 1 : 2, rb % 2 === 0 ? rb / 2 : rb]];
  const L = fracs.reduce((p, [, , d]) => lcm(p, d), 1);
  const restL = L - fracs.reduce((p, [, z, d]) => p + (z * L) / d, 0);
  if (restL < 1) return urne(level, rng);
  const given = `P(rot) = 1/${ra}, P(blau) = 1/${rb}, und grün ist doppelt so wahrscheinlich wie blau.`;
  const others = fracs.map((f) => (L * f[1]) / f[2]);
  const guessOptions = [...new Set([L, ra * rb, ra + rb, Math.max(ra, rb), 2 * L])].filter((v) => v > 1).slice(0, 4);
  while (guessOptions.length < 4) guessOptions.push(3 * L + guessOptions.length);
  const sorted = [...new Set(guessOptions)].sort((p, q) => p - q);
  const guess = vote("Vermute zuerst: Wie viele Kugeln braucht die Lostrommel mindestens?", [], sorted.map((v) => `${v} Kugeln`), sorted.indexOf(L), "Vermute, gerechnet wird gleich.");
  const minStep: Step = {
    ...step("Wie viele Kugeln braucht die Lostrommel wirklich mindestens?", [text("mindestens ", nm(L, { mistakes: [mk(ra * rb, "Das geht auch, ist aber nicht die kleinste Zahl. Suche die kleinste Zahl, die durch jeden Nenner teilbar ist.")].filter((m) => m.value !== L) }), " Kugeln")],
      "Jeder Anteil muss eine ganze Zahl von Kugeln sein. Was muss dann für die Gesamtzahl gelten?",
      `Die Gesamtzahl muss durch ${fracs.map((f) => f[2]).join(" und ")} teilbar sein.; Die kleinste solche Zahl ist ${fmt(L)}.`),
    hintRetry: `Schreibe die Vielfachen von ${Math.max(...fracs.map((f) => f[2]))} auf. Welches passt auch zu den anderen Nennern?`,
  };
  const fill: Step = {
    ...step(`Fülle die kleinste Lostrommel mit ${L} Kugeln. Wie viele Kugeln jeder Farbe legst du hinein?`,
      [...fracs.map((f, i) => text(`${f[0]}: `, nm(others[i], { mistakes: [mk(f[2], `Das ist der Nenner. Gesucht ist der Anteil ${f[1]}/${f[2]} von ${L} Kugeln.`)].filter((m) => m.value !== others[i]) }))), text("andere Farben: ", nm(restL))],
      `Wie groß ist eine Gruppe, wenn du ${L} Kugeln in ${ra} gleiche Teile teilst?`,
      `${fracs.map((f, i) => `${f[0]}: ${L} : ${f[2]}${f[1] > 1 ? ` · ${f[1]}` : ""} = ${fmt(others[i])}`).join("; ")}; Die übrigen ${fmt(restL)} Kugeln haben andere Farben.`),
    hintRetry: "Teile die Gesamtzahl durch den Nenner und nimm so viele Teile, wie der Zähler sagt. Der Rest bekommt andere Farben.",
  };
  const more: Step = step(`${name} möchte mehr als ${L} Lose. Nenne eine andere Zahl von Kugeln, bei der die Anteile auch passen.`,
    [text("Kugeln: ", nm(2 * L, {
      width: 4,
      // sin(π · x : L) = 0 gilt genau für die Vielfachen von L, ohne obere Grenze
      accept: `sin(pi*x/${L}) = 0 and x > ${L}`,
      mistakes: [mk(L, "Das ist die kleinste Zahl von vorhin. Nenne eine größere.")],
      acceptMessage: "Mit dieser Zahl gehen die Anteile nicht in ganzen Kugeln auf. Prüfe sie durch jeden Nenner.",
    }))],
    "Welche Zahlen lassen sich durch jeden Nenner teilen? Denke an deine kleinste Zahl.",
    `Alle Vielfachen von ${fmt(L)} passen, zum Beispiel ${fmt(2 * L)}.; Denn dann gehen alle Anteile in ganzen Kugeln auf.`);
  const why = choiceBal(rng, `Jedes Vielfache von ${L} passt, jede andere Zahl nicht.`, [
    `Jede Zahl ab ${L} passt, denn mit mehr Kugeln wird es immer leichter.`,
    `Nur ${L} passt, bei mehr Kugeln ändern sich die Anteile.`,
    `Jedes Vielfache von ${ra} passt, das reicht für alle Farben.`,
    "Jede gerade Zahl passt, weil man sie gleich aufteilen kann.",
  ], (o) => o.startsWith("Jede Zahl ab") ? `Prüfe ${L + 1} Kugeln: Geht der Anteil von rot dann auf?`
    : o.startsWith("Nur") ? `Verdopple alle Kugeln. Ändert sich dann der Anteil von rot?`
      : o.startsWith("Jedes Vielfache") ? `Nimm ein Vielfaches von ${ra}, das nicht durch ${rb} teilbar ist. Geht blau dann auf?`
        : "Prüfe eine gerade Zahl, zum Beispiel die kleinste mögliche plus 2.", 4);
  const rule = step("Welche Regel gilt für die Zahl der Kugeln?", [why], "Vergleiche deine beiden passenden Zahlen.", `Die Zahl muss durch alle Nenner teilbar sein, also ein Vielfaches von ${fmt(L)} sein.`);
  return {
    intro: [text(`Für das Schulfest füllt ${name} eine Lostrommel mit Kugeln. Es gilt ${given} Die übrigen Kugeln haben andere Farben.`)],
    steps: [guess, minStep, fill, more, rule],
  };
}

// ===========================================================================
// knobel-zufall-folge: Fünfmal Kopf in Folge

function folge(level: Level, rng: Rng): Draft {
  const n = level === 1 ? pick(rng, [3, 4]) : level === 2 ? pick(rng, [4, 5]) : pick(rng, [5, 6, 7]);
  const total = 2 ** n;
  const name = pick(rng, NAMES7);
  const same = "K".repeat(n);
  const mixed = retry(() => { const s = Array.from({ length: n }, () => (coin(rng) ? "K" : "Z")).join(""); return s !== same && s.includes("Z") && s.includes("K") ? s : null; });
  // Vergleich: zuerst die vermutete Folge, ab Stufe 2 auch gegen „irgendeine Folge mit genau einem Z“
  const oneZ = level >= 2;
  const CMP = ["wahrscheinlicher als", "genauso wahrscheinlich wie", "weniger wahrscheinlich als"];
  const sel = selectM(CMP, 1, () => `Jede Folge aus ${n} Würfen ist eine von ${total} gleich wahrscheinlichen Möglichkeiten. Wie viele Möglichkeiten sind es für ${same}, wie viele für ${mixed}?`);
  const selZ = selectM(CMP, 2, () => `Zähle: Wie viele Folgen aus ${n} Würfen haben genau ein Z, und wie viele Folgen sind ${same}?`);
  const m = level === 1 ? n - 1 : randInt(rng, 3, n - 1);
  const startK = "K".repeat(m);
  const folgen = (v: number) => `${fmt(v)} ${v === 1 ? "Folge" : "Folgen"}`;
  // alle Folgen mit genau einem Z, ausgeschrieben, damit das Ereignis eindeutig ist
  const oneZList = Array.from({ length: n }, (_, i) => `${"K".repeat(i)}Z${"K".repeat(n - 1 - i)}`);
  const steps: Step[] = [
    vote(`Eine Münze wird ${n} Mal geworfen. Vermute zuerst: Welche Folge kommt eher, ${same} oder ${mixed}?`, [], [same, mixed, "beide gleich oft"], 2, "Vertraue deinem Gefühl, gezählt wird gleich."),
    { ...step(`Eine Münze wird ${n} Mal geworfen. Wie viele verschiedene Folgen aus K (Kopf) und Z (Zahl) gibt es?`, [text(`Anzahl: `, nm(total, { mistakes: [mk(2 * n, `Das wäre die Anzahl, wenn jeder Wurf nur einmal zählt. Bei jedem weiteren Wurf verdoppelt sich die Zahl der Folgen.`), mk(n * n, "Bei jedem weiteren Wurf verdoppelt sich die Zahl der Folgen.")].filter((m) => m.value !== total) }))],
      `Bei einem Wurf gibt es 2 Möglichkeiten. Wie viele sind es nach 2 Würfen, wie viele nach 3?`,
      `Mit jedem Wurf verdoppelt sich die Anzahl: ${Array.from({ length: n }, (_, i) => 2 ** (i + 1)).join(", ")}.; Bei ${n} Würfen gibt es ${total} Folgen.`),
      hintRetry: "Schreibe alle Folgen für 2 Würfe auf: KK, KZ, ZK, ZZ. Wie viele werden es bei einem Wurf mehr?" },
    { ...step(`Wie viele der ${total} Folgen beginnen mit ${startK}, und wie viele davon enden mit Z?`,
      [text(`beginnen mit ${startK}: `, nm(2 ** (n - m)), " Folgen"), text("davon enden mit Z, Anzahl: ", nm(2 ** (n - m - 1)))],
      `Nach ${m} Mal K ${n - m === 1 ? "steht noch 1 Wurf" : `stehen noch ${n - m} Würfe`} aus. Wie viele Möglichkeiten gibt es dafür?`,
      `Die Folgen beginnen mit ${startK}, danach ${n - m === 1 ? "folgt noch 1 Wurf" : `folgen noch ${n - m} Würfe`} mit je 2 Möglichkeiten. Das sind ${folgen(2 ** (n - m))}.; Bei genau der Hälfte davon ist der letzte Wurf Z, ${n - m === 1 ? "das ist" : "das sind"} ${folgen(2 ** (n - m - 1))}. Der letzte Wurf ist also mit gleicher Wahrscheinlichkeit K oder Z.`),
      hintRetry: `Schreibe ${startK} hin und füge ${n - m === 1 ? "den restlichen Wurf" : `die restlichen ${n - m} Würfe`} an. Wie viele Möglichkeiten hat jeder weitere Wurf?` },
  ];
  steps.splice(2, 0, step("Jetzt prüfst du deine Vermutung. Vergleiche.",
    [text(`${same} ist `, sel, ` ${mixed}.`), ...(oneZ ? [
      text(`Ereignis A: Es kommt genau ${same}.`),
      text(`Ereignis B: Es kommt irgendeine Folge mit genau einem Z, also ${oneZList.slice(0, -1).join(", ")} oder ${oneZList[n - 1]}.`),
      text("Ereignis A ist ", selZ, " Ereignis B."),
    ] : [])],
    oneZ ? `Wie viele der ${total} Folgen sind ${same}, wie viele ${mixed}? Und wie viele gehören zu Ereignis B?` : `Wie viele Folgen gibt es insgesamt? Wie viele davon sind ${same}, wie viele ${mixed}?`,
    `Es gibt ${total} gleich wahrscheinliche Folgen. ${same} ist eine davon, ${mixed} auch.; Beide haben die Wahrscheinlichkeit 1/${total}.${oneZ ? `; Zu Ereignis A gehört 1 Folge, zu Ereignis B gehören ${n} Folgen. A ist also weniger wahrscheinlich als B.` : ""}`));
  const mm = m === 1 ? "1 Mal" : `${m} Mal hintereinander`;
  const why = choiceBal(rng, "Die Münze hat kein Gedächtnis, Kopf und Zahl bleiben gleich wahrscheinlich.", [
    `Nach ${mm} Kopf ist Zahl wahrscheinlicher, das gleicht sich aus.`,
    `Die Münze ist unfair, sonst käme nicht ${mm} Kopf.`,
    "Beim nächsten Wurf kommt sicher Zahl.",
    `Nach ${mm} Kopf muss die Münze bald Zahl zeigen, sonst käme Kopf bei vielen Würfen öfter vor als Zahl.`,
  ], (option) => option.startsWith("Nach")
    ? `Du hast gezählt: Von den Folgen, die mit ${startK} beginnen, haben gleich viele als nächstes K wie Z. Was heißt das?`
    : option.startsWith("Die Münze ist")
      ? `Auch eine faire Münze zeigt manchmal ${mm} Kopf.`
      : "Ob Zahl kommt, ist nicht sicher. Wie viele Folgen mit Z am Ende hast du gezählt?", 4);
  steps.push(step(`${name} hat ${mm} Kopf geworfen und sagt: „Jetzt muss Zahl kommen, sonst ist die Münze unfair.“ Welche Begründung stimmt?`, [why],
    `Vergleiche, wie viele Folgen mit ${startK} beginnen und als nächstes K haben, und wie viele Z.`,
    `Von den Folgen, die mit ${startK} beginnen, haben gleich viele als nächstes K wie Z.; Die Münze hat kein Gedächtnis, also bleiben beide Ausgänge gleich wahrscheinlich.`));
  return { steps };
}

// ===========================================================================
// knobel-zufall-tuer: Das Ziegenproblem

function tuer(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 3 : level === 2 ? pick(rng, [4, 5]) : pick(rng, [5, 6, 7]);
  const first = randInt(rng, 1, n); // die gewählte Tür
  const name = pick(rng, NAMES7);
  const opened = n - 2;
  const OPT = ["ja", "nein"];
  // Die Tabelle zeigt drei Fälle: die gewählte Tür und zwei andere (zufällig, gemischt)
  const doors = shuffle(rng, [first, ...shuffle(rng, Array.from({ length: n }, (_, k) => k + 1).filter((k) => k !== first)).slice(0, 2)]);
  const rows: Inline[][][] = doors.map((door) => { const i = door - 1; return [
    [`Tür ${i + 1}`],
    [selectM(OPT, i + 1 === first ? 0 : 1, () => `Prüfe die Zeile: Bleibt deine Tür ${first} am Ende die Tür mit dem Preis?`)],
    [selectM(OPT, i + 1 === first ? 1 : 0, () => `Der Moderator öffnet ${opened} leere ${opened === 1 ? "Tür" : "Türen"}, nie die Tür mit dem Preis. Welche Tür bleibt neben Tür ${first} zu, wenn der Preis hinter Tür ${i + 1} ist?`)],
  ]; });
  const grid: Content = { t: "table", head: [["Der Preis ist hinter …"], ["Bleiben gewinnt?"], ["Wechseln gewinnt?"]], rows };
  const counts = [
    text("Bleiben gewinnt in ", nm(1), ` von ${n} Fällen.`),
    text("Wechseln gewinnt in ", nm(n - 1, { mistakes: [mk(1, "Das ist die Zahl für Bleiben. Überlege, bei wie vielen der möglichen Preisorte Wechseln gewinnt.")] }), ` von ${n} Fällen.`),
  ];
  const better = choiceBal(rng, `Wechseln, denn es gewinnt in ${n - 1} von ${n} Fällen.`, [
    "Das ist egal, denn zwei Türen sind übrig, also ist es 1 zu 1.",
    "Bleiben, denn die erste Wahl war ja schon gut.",
    "Das ist reiner Zufall, man kann nichts ausrechnen.",
    "Beide Türen haben dieselbe Chance.",
    "Wechseln, denn der Moderator öffnet immer die Tür mit dem Preis.",
    "Man bleibt besser, denn der Moderator hat leere Türen geöffnet, und deshalb ist die gewählte Tür jetzt sicherer als vorher.",
  ], (option) => option.startsWith("Das ist egal") || option.startsWith("Egal")
    ? `Die beiden Türen sind nicht gleich wahrscheinlich. Deine erste Tür war eine von ${n}. Vergleiche die Zahlen aus deiner Tabelle.`
    : option.startsWith("Bleiben") || option.startsWith("Man bleibt") || option.startsWith("Wechseln, denn der Moderator")
      ? `Überlege: Bei wie vielen von ${n} möglichen Preisorten gewinnt Bleiben, bei wie vielen Wechseln?`
      : "Man kann es ausrechnen, indem man alle Fälle durchzählt, so wie in deiner Tabelle.", 4);
  const stays = shuffle(rng, Array.from({ length: n }, (_, k) => k + 1).filter((k) => k !== first))[0];
  const doorsPic: Content = {
    t: "sketch", width: n * 2 + 0.5, height: 4,
    alt: `${n} Türen. Tür ${first} ist gewählt, Tür ${stays} ist noch zu, die anderen sind geöffnet und leer.`,
    items: Array.from({ length: n }, (_, k) => k + 1).flatMap((k): SketchItem[] => {
      const x = 0.4 + (k - 1) * 2, open = k !== first && k !== stays;
      return [
        { k: "rect", at: [x, 0.5], w: 1.5, h: 2.6, fill: open ? "muted" : k === first ? "mark" : true },
        { k: "text", at: [x + 0.75, 2.2], text: `${k}`, bold: true },
        ...(open ? [{ k: "text", at: [x + 0.75, 1.2], text: "leer" } as SketchItem] : []),
        ...(k === first ? [{ k: "text", at: [x + 0.75, 3.5], text: "du" } as SketchItem] : []),
      ];
    }),
  };
  const guess = vote("Vermute zuerst: Was würdest du tun?", [doorsPic], [`Bei Tür ${first} bleiben.`, "Zur anderen Tür wechseln.", "Das ist egal."], 1, "Antworte aus dem Bauch, gerechnet wird gleich.");
  const hundred: Step = step("Stell dir jetzt 100 Türen vor. Du wählst eine, der Moderator öffnet 98 leere. In wie vielen von 100 Fällen gewinnt Wechseln?",
    [text("Wechseln gewinnt in ", nm(99, { mistakes: [mk(50, "Die beiden Türen sind nicht gleich wahrscheinlich. Wie oft war deine erste Wahl schon richtig?"), mk(1, "Das ist die Zahl für Bleiben.")] }), " von 100 Fällen.")],
    "Wie oft ist deine erste Wahl richtig? Was bleibt für die andere Tür?",
    "Deine erste Wahl stimmt in 1 von 100 Fällen.; In allen anderen 99 Fällen steckt der Preis hinter der übrigen Tür.");
  return {
    intro: [text(`Es gibt ${n} Türen. Hinter einer ist ein Preis, hinter den anderen nichts. ${name} wählt Tür ${first}. Der Moderator weiß, wo der Preis ist. Er öffnet ${opened} ${opened === 1 ? "andere Tür" : "andere Türen"}, hinter ${opened === 1 ? "der" : "denen"} nichts ist, und fragt: „Willst du bei Tür ${first} bleiben oder zur übrigen Tür wechseln?“`)],
    steps: [
      guess,
      { ...step("Jede Tür hat den Preis mit gleicher Wahrscheinlichkeit. Fülle die Tabelle aus.", [grid],
        `Überlege für jede Zeile: Du hast Tür ${first} gewählt. Wo ist der Preis? Welche Tür bleibt zum Wechseln übrig?`,
        `Ist der Preis hinter Tür ${first}, gewinnst du durch Bleiben, und die andere Tür ist leer.; Ist der Preis woanders, hat der Moderator genau diese Tür nicht geöffnet. Beim Wechseln gewinnst du.`),
        hintRetry: `Nimm an, der Preis ist hinter Tür ${first === 1 ? 2 : 1}. Der Moderator öffnet dann nur leere Türen. Welche Tür bleibt neben Tür ${first} zu?` },
      step("Zähle die Fälle.", counts,
        `${n === 3 ? "Überlege für jede Tür:" : "Überlege für alle Türen, nicht nur für die drei der Tabelle:"} Bei wie vielen möglichen Preisorten gewinnt Bleiben, bei wie vielen Wechseln?`,
        `Bleiben gewinnt nur, wenn der Preis hinter Tür ${first} ist, also in 1 von ${n} Fällen.; Wechseln gewinnt in allen anderen Fällen, also in ${n - 1} von ${n}.`),
      step("Was solltest du tun?", [better],
        `Vergleiche 1 von ${n} mit ${n - 1} von ${n}.`,
        `Wechseln gewinnt in ${n - 1} von ${n} Fällen, Bleiben nur in 1 von ${n}.; Die Wahrscheinlichkeit zu gewinnen ist beim Wechseln ${n - 1}/${n}.`),
      ...(level === 3 ? [hundred] : []),
    ],
  };
  void table;
}

// ===========================================================================

export const k7Knobel6Blocks: BlockDef[] = [
  block("knobel-zufall-summe", ALL, summe),
  block("knobel-zufall-urne", ALL, urne),
  block("knobel-zufall-folge", ALL, folge),
  block("knobel-zufall-tuer", ALL, tuer),
];
