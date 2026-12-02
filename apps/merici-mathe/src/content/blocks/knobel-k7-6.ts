// Klasse 7 · Kapitel 6 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu Zufall und Wahrscheinlichkeit.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Wahrscheinlichkeiten werden aus Anzahlen gleich wahrscheinlicher Möglichkeiten gewonnen;
// Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { Content, Inline, Step } from "../types";
import {
  ALL, block, choiceBal, choiceM, coin, fmt, mk, NAMES7, pick, randInt, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Draft, type Level, type Rng,
} from "./util-f7-knobel";

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
const nm = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(v, { width: 3, ...extra });

// ===========================================================================
// knobel-zufall-summe: Sechs, sieben oder acht? Zwei Würfel, zwei Spieler

interface Ev { text: string; test: (s: number, a: number, b: number) => boolean }

const EVENTS: Ev[] = [
  { text: "die Summe 7 ist", test: (s) => s === 7 },
  { text: "die Summe 6 oder 8 ist", test: (s) => s === 6 || s === 8 },
  { text: "die Summe 5 oder 9 ist", test: (s) => s === 5 || s === 9 },
  { text: "die Summe 4 oder 10 ist", test: (s) => s === 4 || s === 10 },
  { text: "die Summe 3 oder 11 ist", test: (s) => s === 3 || s === 11 },
  { text: "die Summe 2 oder 12 ist", test: (s) => s === 2 || s === 12 },
  { text: "die Summe kleiner als 6 ist", test: (s) => s < 6 },
  { text: "die Summe größer als 8 ist", test: (s) => s > 8 },
  { text: "die Summe durch 3 teilbar ist", test: (s) => s % 3 === 0 },
  { text: "beide Würfel dieselbe Zahl zeigen (Pasch)", test: (_s, a, b) => a === b },
  { text: "die Summe 6, 7 oder 8 ist", test: (s) => s >= 6 && s <= 8 },
  { text: "die Summe eine Primzahl ist", test: (s) => [2, 3, 5, 7, 11].includes(s) },
];
const count = (ev: Ev) => { let n = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (ev.test(a + b, a, b)) n++; return n; };
const overlap = (x: Ev, y: Ev) => { for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (x.test(a + b, a, b) && y.test(a + b, a, b)) return true; return false; };

const raster = (): Content => ({ t: "chance", devices: [{ k: "outcomes", rows: ["1", "2", "3", "4", "5", "6"], cols: ["1", "2", "3", "4", "5", "6"], cells: "sum", rowName: "1. Würfel", colName: "2. Würfel" }] });

function summe(level: Level, rng: Rng): Draft {
  if (level === 3) return fairness(rng);
  let evA: Ev, evB: Ev;
  if (level === 1) {
    const k = randInt(rng, 1, 5);
    evA = { text: `die Summe ${7 - k} oder ${7 + k} ist`, test: (s) => s === 7 - k || s === 7 + k };
    evB = EVENTS[0];
  } else {
    [evA, evB] = retry(() => { const p = sample(rng, EVENTS, 2); return !overlap(p[0], p[1]) && (count(p[0]) !== count(p[1]) || rng() < 0.25) ? p : null; });
  }
  const anna = evA.text, ben = evB.text;
  const nA = count(evA), nB = count(evB);
  const name = shuffle(rng, NAMES7).slice(0, 2);
  const [pa, pb] = name;
  const verdict = nA > nB ? 0 : nA < nB ? 1 : 2;
  const better = choiceM(rng, nA > nB ? `${pa}` : nA < nB ? `${pb}` : "Beide gleich", nA > nB ? [`${pb}`, "Beide gleich"] : nA < nB ? [`${pa}`, "Beide gleich"] : [`${pa}`, `${pb}`], (option) =>
    option === "Beide gleich" ? `${pa} hat ${nA} günstige Möglichkeiten und ${pb} hat ${nB}. Sind das gleich viele?`
      : `Vergleiche ${nA} und ${nB}. Wer hat mehr günstige Möglichkeiten von insgesamt 36?`, 3);
  void verdict;
  const why = choiceBal(rng, "Es zählt, bei wie vielen der 36 Felder jeder gewinnt.", [
    "Die Mitte der Summen gewinnt immer, also die Summe 7.",
    "Jede Summe von 2 bis 12 ist gleich wahrscheinlich.",
    "Wer zuerst würfelt, gewinnt öfter als der andere.",
    "Es zählt die größte Summe.",
    "Es zählen die Felder, aber nur die der ersten Summe.",
    "Es zählt, wie viele verschiedene Summen jeder Spieler hat, denn mehr Summen bedeuten immer mehr Gewinnchancen für diesen Spieler.",
  ], (option) => option.startsWith("Die Mitte")
    ? `Nur die Summe 7 ist die wahrscheinlichste einzelne Summe. Ein Spieler kann aber mehrere Summen haben. Zähle ${pa}s und ${pb}s Möglichkeiten.`
    : option.startsWith("Jede Summe")
      ? "Schau auf dein Raster: Wie oft kommt die Summe 7 vor, wie oft die Summe 2?"
      : option.startsWith("Es zählt, wie viele") || option.startsWith("Es zählt die größte") || option.startsWith("Es zählen die Felder")
        ? "Mehr Summen oder eine größere Summe sind nicht automatisch mehr Chancen: 2 oder 12 sind zusammen nur 2 von 36 Feldern. Zähle die Felder."
        : "Ob jemand zuerst würfelt, ändert die Möglichkeiten nicht. Wovon hängt es ab?", 4);
  return {
    intro: [text(`Zwei Würfel werden geworfen. ${pa} gewinnt, wenn ${anna}. ${pb} gewinnt, wenn ${ben}. In der Tabelle siehst du alle 36 gleich wahrscheinlichen Möglichkeiten mit ihrer Augensumme.`), raster()],
    steps: [
      { ...step("Zähle, bei wie vielen der 36 Möglichkeiten jeder gewinnt.", [
        text(`${pa}: `, nm(nA, { mistakes: nB !== nA ? [mk(nB, `Das ist ${pb}s Anzahl. Zähle die Möglichkeiten für „${anna}“.`)] : [] }), " von 36"),
        text(`${pb}: `, nm(nB, { mistakes: nA !== nB ? [mk(nA, `Das ist ${pa}s Anzahl. Zähle die Möglichkeiten für „${ben}“.`)] : [] }), " von 36")],
        `Suche in der Tabelle alle Felder, bei denen ${anna}. Zähle sie ab.`,
        `${pa} gewinnt bei ${nA} Feldern, ${pb} bei ${nB} Feldern.; Alle Felder sind gleich wahrscheinlich.`),
        hintRetry: `Färbe in der Tabelle die Felder für „${ben}“ und zähle sie. Mache dasselbe für „${anna}“.` },
      step("Wer hat im Spiel die besseren Chancen?", [better],
        `Vergleiche, bei wie vielen der 36 Felder jeder gewinnt.`,
        `${pa}: ${nA} von 36, ${pb}: ${nB} von 36.; ${nA > nB ? `${pa} hat die besseren Chancen.` : nA < nB ? `${pb} hat die besseren Chancen.` : "Beide haben gleich gute Chancen, das Spiel ist fair."}`),
      step("Welche Begründung stimmt?", [why],
        `Wie oft kommt jede Summe in der Tabelle vor?`,
        `Eine Summe ist wahrscheinlicher, wenn sie auf mehr Arten entsteht.; Hier sind es ${nA} und ${nB} Möglichkeiten.`),
    ],
  };
}

function fairness(rng: Rng): Draft {
  // Ben gewinnt bei einer festen Summe, Anna soll zwei Summen wählen, sodass das Spiel fair ist
  const s = pick(rng, [3, 4, 5, 7, 9, 11]);
  const nB = 6 - Math.abs(7 - s) ;
  const need = nB; // Anzahl günstiger Möglichkeiten
  // Paare {7−k, 7+k} mit 2·(6−k) Möglichkeiten
  const pairs = [1, 2, 3, 4, 5].map((k) => ({ k, n: 2 * (6 - k), text: `Summe ${7 - k} oder ${7 + k}` }));
  const fairPairs = pairs.filter((p) => p.n === need);
  const fairText = fairPairs.length ? fairPairs[0] : null;
  if (!fairText) {
    // Alle ungeraden Ben-Anzahlen haben kein faires Paar: wähle Ben-Summe so, dass es eines gibt
    return fairness(rng);
  }
  const [pa, pb] = shuffle(rng, NAMES7).slice(0, 2);
  const others = [{ k: 0, n: 6, text: "Summe 7" }, { k: 9, n: 1, text: "Summe 2" }, { k: 9, n: 5, text: "Summe 6" }, { k: 9, n: 3, text: "Summe 10" }].filter((o) => !o.text.endsWith(` ${s}`));
  const wrongPairs = [...pairs.filter((p) => p.n !== need && p.k !== Math.abs(7 - s)), ...others.filter((o) => o.n !== need)];
  const choose = choiceBal(rng, fairText.text, wrongPairs.map((p) => p.text), (option) => {
    const p = wrongPairs.find((q) => q.text === option)!;
    return `Mit „${option}“ hat ${pa} ${p.n} günstige ${p.n === 1 ? "Möglichkeit" : "Möglichkeiten"}, ${pb} aber ${nB}. Das ist nicht gleich viel.`;
  }, 4);
  return {
    intro: [text(`Zwei Würfel werden geworfen. ${pb} gewinnt, wenn die Summe ${s} ist. ${pa} darf zwei Summen wählen, bei denen ${pa} gewinnt. Das Spiel soll fair sein, beide sollen gleich oft gewinnen.`), raster()],
    steps: [
      { ...step(`Bei wie vielen der 36 Möglichkeiten gewinnt ${pb}?`, [text(`${pb}: `, nm(nB), " von 36")],
        `Suche in der Tabelle alle Felder mit der Summe ${s} und zähle sie.`,
        `Die Summe ${s} kommt ${nB} Mal vor.`),
        hintRetry: `Gehe die Tabelle Zeile für Zeile durch und markiere jede ${s}.` },
      step(`Das Spiel soll fair sein: ${pa} und ${pb} gewinnen bei gleich vielen der 36 Möglichkeiten. Welche Summen soll ${pa} wählen?`, [choose],
        "Zähle für jedes Angebot die Möglichkeiten in der Tabelle. Welches ergibt genau die gesuchte Anzahl?",
        `Mit „${fairText.text}“ hat ${pa} ${need} Möglichkeiten, genau so viele wie ${pb}.`),
    ],
  };
}

// ===========================================================================
// knobel-zufall-urne: Urne mit Bedingung

function urne(level: Level, rng: Rng): Draft {
  const threeColors = level === 3;
  // Anteile als Brüche 1/a, 1/b (und 1/c)
  const sets: number[][] = threeColors
    ? [[4, 6, 9], [3, 4, 10], [5, 6, 4], [3, 8, 6], [4, 10, 6], [9, 6, 4], [3, 5, 4], [4, 9, 6]]
    : level === 1
      ? [[4, 3], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [2, 6], [5, 2], [5, 3], [6, 2], [6, 4], [5, 4]]
      : [[4, 6], [6, 4], [8, 3], [8, 6], [10, 4], [6, 10], [9, 6], [4, 10], [10, 6], [8, 12], [9, 12], [6, 15]];
  const dens = pick(rng, sets);
  const L = dens.reduce((p, q) => lcm(p, q), 1);
  const rest = L - dens.reduce((p, q) => p + L / q, 0);
  const lcmOk = rest >= 1;
  if (!lcmOk) return urne(level, rng);
  const k = randInt(rng, 2, level === 1 ? 5 : 3);
  const N = L * k;
  const names = threeColors ? ["rot", "blau", "grün"] : ["rot", "blau"];
  const listDens = (xs: number[]) => (xs.length === 1 ? `${xs[0]}` : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);
  const props = dens.map((d, i) => `P(${names[i]}) = ${"1/" + d}`);
  const frac = (d: number): Inline => ({ frac: { num: 1, den: d } } as unknown as Inline);
  const probs: Inline[] = dens.flatMap((d, i) => [i ? ", " : "", `P(${names[i]}) = `, frac(d)]);
  void props;
  const gaps = dens.map((d, i) => text(`${names[i]}: `, nm(N / d, { mistakes: [mk(d, `Das ist der Nenner. Gesucht ist der Anteil 1/${d} von ${N} Kugeln, also ${N} geteilt durch ${d}.`)] })));
  // Die Frage „Kann die Urne auch M Kugeln haben?“ gibt es in beiden Richtungen: M ist ein Vielfaches des kgV (ja) oder nicht (nein)
  const yesCase = rng() < 0.4;
  const wrongN = yesCase ? L * pick(rng, [4, 5, 6].filter((v) => v !== k)) : pick(rng, [L - 1, L + 1, L + 2, Math.max(2, L - 2)].filter((v) => v % L !== 0 && v > 1));
  const teilbar = `${wrongN} lässt sich in ${listDens(dens)} gleich große Teile teilen`;
  const reason = yesCase
    ? choiceM(rng, `Ja, denn ${teilbar}, es ergeben sich ganze Zahlen.`, [
      `Ja, denn ${wrongN} ist größer als die kleinste Urne mit ${L} Kugeln, und mit mehr Kugeln geht es immer.`,
      `Nein, denn bei mehr Kugeln ändern sich die Anteile und P(rot) wäre nicht mehr 1/${dens[0]}.`,
      `Nein, denn die Urne muss genau so viele Kugeln haben wie die kleinste mögliche Urne mit ${L} Kugeln.`,
    ], (option) => option.startsWith("Ja, denn " + String(wrongN) + " ist größer")
      ? `Nicht jede größere Zahl geht. Prüfe: Ist ${wrongN} durch ${listDens(dens)} teilbar?`
      : option.includes("ändern sich die Anteile")
        ? `Mit ${wrongN} Kugeln können die Anteile gleich bleiben. Rechne ${wrongN} : ${dens[0]} und ${wrongN} : ${dens[1]}. Sind das ganze Zahlen?`
        : `Auch ${wrongN} ist ein Vielfaches von ${L}. Prüfe: Ist ${wrongN} durch ${listDens(dens)} teilbar?`, 4)
    : choiceM(rng, `Nein, denn ${wrongN} lässt sich nicht gleichmäßig in ${listDens(dens)} Teile teilen.`, [
      `Nein, denn die Zahl der Kugeln muss mindestens ${2 * L} sein, kleinere Urnen gibt es nicht.`,
      `Ja, denn ${wrongN} lässt sich in ${dens[0]} gleiche Gruppen teilen, das reicht für P(rot).`,
      "Ja, denn rot und blau sind zusammen weniger als alle Kugeln, der Rest wird mit anderen Farben aufgefüllt, und das geht bei jeder Gesamtzahl.",
    ], (option) => option.startsWith("Nein, denn die Zahl der Kugeln muss mindestens")
      ? `Die kleinste mögliche Urne hat ${L} Kugeln, das hast du in Schritt 2 gefunden. Warum geht ${wrongN} trotzdem nicht?`
      : option.includes("gleiche Gruppen")
        ? `Prüfe auch die anderen Anteile: Ist ${wrongN} durch ${listDens(dens)} teilbar?`
        : `Die Anteile ${dens.map((d) => `1/${d}`).join(", ")} müssen ganze Kugelzahlen ergeben. Prüfe, ob ${wrongN} durch ${listDens(dens)} teilbar ist.`, 4);
  const steps: Step[] = [
    { ...step(`Die Urne hat ${N} Kugeln. Wie viele Kugeln jeder Farbe sind darin?`, [...gaps, text("andere Farben: ", nm(rest * k, { mistakes: [mk(N - dens.reduce((p, q) => p + N / q, 0) + 0, "")].filter((m) => m.message) }))],
      `${"1/" + dens[0]} der Kugeln sind rot. Wie viele sind das von ${N} Kugeln?`,
      `${dens.map((d, i) => `${names[i]}: ${N} : ${d} = ${fmt(N / d)}`).join("; ")}; Die übrigen Kugeln haben andere Farben: ${N} − ${dens.map((d) => fmt(N / d)).join(" − ")} = ${fmt(rest * k)}.`),
      hintRetry: `Der Nenner ${dens[0]} sagt: Die Kugeln werden in ${dens[0]} gleich große Gruppen geteilt, und eine Gruppe ist rot. Wie viele Kugeln hat so eine Gruppe?` },
    { ...step(`Wie viele Kugeln braucht die Urne mindestens, damit ${threeColors ? "alle drei Anteile" : "beide Anteile"} möglich sind?`, [text("mindestens ", nm(L, { mistakes: [mk(dens.reduce((p, q) => p * q, 1), "Das geht auch, ist aber nicht die kleinste Zahl. Suche die kleinste Zahl, die durch jeden Nenner teilbar ist.")].filter((m) => m.value !== L) }), " Kugeln")],
      `Bei P(rot) = 1/${dens[0]} wird die Urne in ${dens[0]} gleich große Gruppen geteilt, bei P(blau) = 1/${dens[1]} in ${dens[1]}. Was muss dann für die Zahl der Kugeln gelten?`,
      `Gesucht ist die kleinste Zahl, die durch ${listDens(dens)} teilbar ist.; Das ist ${fmt(L)}.`),
      hintRetry: `Schreibe die Vielfachen von ${Math.max(...dens)} auf. Welches davon ist auch durch ${listDens(dens.filter((d) => d !== Math.max(...dens)))} teilbar?` },
  ];
  if (level >= 2) steps.push(step(`Kann die Urne auch ${wrongN} Kugeln haben?`, [reason],
    `Prüfe, ob ${wrongN} durch ${listDens(dens)} teilbar ist.`,
    yesCase ? `Die Anzahl muss ein Vielfaches von ${fmt(L)} sein. ${wrongN} ist eines davon.; Rot und blau ergeben dann ganze Zahlen: ${dens.map((d) => `${wrongN} : ${d} = ${fmt(wrongN / d)}`).join(", ")}.`
      : `Die Anzahl muss ein Vielfaches von ${fmt(L)} sein. ${wrongN} ist keines davon.; Deshalb passt keine ganze Zahl roter und blauer Kugeln.`));
  return {
    intro: [text(`Eine Urne enthält ${threeColors ? "rote, blaue und grüne" : "rote und blaue"} Kugeln und weitere Kugeln anderer Farben. Zieht man blind eine Kugel, gilt ${dens.map((d, i) => `P(${names[i]}) = 1/${d}`).join(" und ")}.`)],
    steps,
  };
  void probs;
}

// ===========================================================================
// knobel-zufall-folge: Fünfmal Kopf in Folge

function folge(level: Level, rng: Rng): Draft {
  const n = level === 1 ? pick(rng, [3, 4]) : level === 2 ? pick(rng, [4, 5]) : pick(rng, [5, 6, 7]);
  const total = 2 ** n;
  const name = pick(rng, NAMES7);
  const same = "K".repeat(n);
  const mixed = retry(() => { const s = Array.from({ length: n }, () => (coin(rng) ? "K" : "Z")).join(""); return s !== same && s.includes("Z") && s.includes("K") ? s : null; });
  // Vergleich: zwei bestimmte Folgen (gleich wahrscheinlich) oder eine bestimmte Folge gegen „irgendeine Folge mit genau einem Z“
  const oneZ = coin(rng);
  const other = oneZ ? `eine Folge mit genau einem Z (egal wo)` : mixed;
  const sel = selectM(["wahrscheinlicher als", "genauso wahrscheinlich wie", "weniger wahrscheinlich als"], oneZ ? 2 : 1, () => oneZ
    ? `Zähle: Wie viele Folgen aus ${n} Würfen haben genau ein Z, und wie viele Folgen sind ${same}?`
    : `Jede Folge aus ${n} Würfen ist eine von ${total} gleich wahrscheinlichen Möglichkeiten. Wie viele Möglichkeiten sind es für ${same}, wie viele für ${mixed}?`);
  const m = level === 1 ? n - 1 : randInt(rng, 1, n - 1);
  const startK = "K".repeat(m);
  const folgen = (v: number) => `${fmt(v)} ${v === 1 ? "Folge" : "Folgen"}`;
  const steps: Step[] = [
    { ...step(`Eine Münze wird ${n} Mal geworfen. Wie viele verschiedene Folgen aus K (Kopf) und Z (Zahl) gibt es?`, [text(`Anzahl: `, nm(total, { mistakes: [mk(2 * n, `Das wäre die Anzahl, wenn jeder Wurf nur einmal zählt. Bei jedem weiteren Wurf verdoppelt sich die Zahl der Folgen.`), mk(n * n, "Bei jedem weiteren Wurf verdoppelt sich die Zahl der Folgen.")].filter((m) => m.value !== total) }))],
      `Bei einem Wurf gibt es 2 Möglichkeiten. Wie viele sind es nach 2 Würfen, wie viele nach 3?`,
      `Mit jedem Wurf verdoppelt sich die Anzahl: ${Array.from({ length: n }, (_, i) => 2 ** (i + 1)).join(", ")}.; Bei ${n} Würfen gibt es ${total} Folgen.`),
      hintRetry: "Schreibe alle Folgen für 2 Würfe auf: KK, KZ, ZK, ZZ. Wie viele werden es bei einem Wurf mehr?" },
    { ...step(`${name} hat ${m} Mal hintereinander Kopf geworfen. Wie viele der ${total} Folgen beginnen mit ${startK}, und wie viele davon enden mit Z?`,
      [text(`beginnen mit ${startK}: `, nm(2 ** (n - m)), " Folgen"), text("davon enden mit Z: ", nm(2 ** (n - m - 1)), " Folgen")],
      `Nach ${m} Mal K ${n - m === 1 ? "steht noch 1 Wurf" : `stehen noch ${n - m} Würfe`} aus. Wie viele Möglichkeiten gibt es dafür?`,
      `Die Folgen beginnen mit ${startK}, danach ${n - m === 1 ? "folgt noch 1 Wurf" : `folgen noch ${n - m} Würfe`} mit je 2 Möglichkeiten. Das sind ${folgen(2 ** (n - m))}.; Bei genau der Hälfte davon ist der letzte Wurf Z, das sind ${folgen(2 ** (n - m - 1))}. Der letzte Wurf ist also mit gleicher Wahrscheinlichkeit K oder Z.`),
      hintRetry: `Schreibe ${startK} hin und füge ${n - m === 1 ? "den restlichen Wurf" : `die restlichen ${n - m} Würfe`} an. Wie viele Möglichkeiten hat jeder weitere Wurf?` },
  ];
  if (level >= 2) steps.push(step(`Vergleiche die Folge ${same} mit ${oneZ ? "einer Folge mit genau einem Z (egal wo)" : `der Folge ${mixed}`}.`, [text(`${same} ist `, sel, ` ${other}.`)],
    oneZ ? `Wie viele Folgen gibt es mit genau einem Z? Wie viele davon sind ${same}?` : `Wie viele Folgen gibt es insgesamt? Wie viele davon sind ${same}, wie viele ${mixed}?`,
    oneZ ? `${same} ist genau eine Folge, eine Folge mit genau einem Z gibt es ${n} Mal, je nachdem wo das Z steht.; ${same} ist also weniger wahrscheinlich.` : `Es gibt ${total} gleich wahrscheinliche Folgen. ${same} ist eine davon, ${mixed} auch.; Beide haben die Wahrscheinlichkeit 1/${total}.`));
  const why = choiceBal(rng, "Die Münze hat kein Gedächtnis, Kopf und Zahl bleiben gleich wahrscheinlich.", [
    `Nach ${n - 1} Mal Kopf ist Zahl wahrscheinlicher, das gleicht sich aus.`,
    `Die Münze ist unfair, sonst käme nicht ${n - 1} Mal Kopf hintereinander.`,
    "Beim nächsten Wurf kommt sicher Zahl.",
    "Zahl ist jetzt dran.",
    `Nach ${n - 1} Mal Kopf muss die Münze irgendwann Zahl zeigen, denn sonst würde Kopf bei vielen Würfen öfter vorkommen als Zahl.`,
  ], (option) => option.startsWith("Nach") || option.startsWith("Nach")
    ? `Du hast gezählt: Von den Folgen, die mit ${"K".repeat(n - 1)} beginnen, enden gleich viele mit K und mit Z. Was heißt das?`
    : option.startsWith("Die Münze ist") || option.startsWith("Das kann nicht")
      ? `Auch eine faire Münze zeigt manchmal ${n - 1} Mal Kopf hintereinander. Von ${total} Folgen beginnen 2 mit ${"K".repeat(n - 1)}.`
      : "Ob Zahl kommt, ist nicht sicher. Wie viele Folgen mit Z am Ende hast du gezählt?", 4);
  steps.push(step(`${name} hat ${n - 1} Mal hintereinander Kopf geworfen und sagt: „Jetzt muss Zahl kommen, sonst ist die Münze unfair.“ Welche Begründung stimmt?`, [why],
    `Vergleiche, wie viele Folgen mit ${"K".repeat(n - 1)} beginnen und mit K enden, und wie viele mit Z enden.`,
    `Von den Folgen, die mit ${"K".repeat(n - 1)} beginnen, enden eine mit K und eine mit Z.; Die Münze hat kein Gedächtnis, also bleiben beide Ausgänge gleich wahrscheinlich.`));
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
  return {
    intro: [text(`Es gibt ${n} Türen. Hinter einer ist ein Preis, hinter den anderen nichts. ${name} wählt Tür ${first}. Der Moderator weiß, wo der Preis ist. Er öffnet ${opened} ${opened === 1 ? "andere Tür" : "andere Türen"}, hinter ${opened === 1 ? "der" : "denen"} nichts ist, und fragt: „Willst du bei Tür ${first} bleiben oder zur übrigen Tür wechseln?“`)],
    steps: [
      { ...step("Der Preis kann hinter jeder Tür gleich wahrscheinlich sein. Fülle die Tabelle aus.", [grid],
        `Überlege für jede Zeile: Du hast Tür ${first} gewählt. Wo ist der Preis? Welche Tür bleibt zum Wechseln übrig?`,
        `Ist der Preis hinter Tür ${first}, gewinnst du durch Bleiben, und die andere Tür ist leer.; Ist der Preis woanders, hat der Moderator genau diese Tür nicht geöffnet. Beim Wechseln gewinnst du.`),
        hintRetry: `Nimm an, der Preis ist hinter Tür ${first === 1 ? 2 : 1}. Der Moderator öffnet dann nur leere Türen. Welche Tür bleibt neben Tür ${first} zu?` },
      step("Zähle die Fälle.", counts,
        `${n === 3 ? "Überlege für jede Tür:" : "Überlege für alle Türen, nicht nur für die drei der Tabelle:"} Bei wie vielen möglichen Preisorten gewinnt Bleiben, bei wie vielen Wechseln?`,
        `Bleiben gewinnt nur, wenn der Preis hinter Tür ${first} ist, also in 1 von ${n} Fällen.; Wechseln gewinnt in allen anderen Fällen, also in ${n - 1} von ${n}.`),
      step("Was solltest du tun?", [better],
        `Vergleiche 1 von ${n} mit ${n - 1} von ${n}.`,
        `Wechseln gewinnt in ${n - 1} von ${n} Fällen, Bleiben nur in 1 von ${n}.; Die Wahrscheinlichkeit zu gewinnen ist beim Wechseln ${n - 1}/${n}.`),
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
