// Klasse 8 · Kapitel 6 · Mehrstufige Zufallsexperimente: Knobelaufgaben aus docs/plan-knobeln/KLASSE-7-8.md.
// Zahlen und Brüche prüft die App nach dem Wert, Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content } from "../types";
import {
  ALL, block, choose, keyedChoice, selectMix, type Draft, fmt, mk, pick, randInt, retry, sgap, st, table, text, ugap,
} from "./util-knobel-k8";
import { fgap, type Fr, fr, wf, wfs } from "./util-k8-k6";

type Lvl = 1 | 2 | 3;
const ft = (a: Fr) => (a[1] === 1 ? `${a[0]}` : `${a[0]}/${a[1]}`);
const fmtN = (v: number) => fmt(v);

// ===========================================================================
// knobel-zuf-wege: Wie viele Wege?

/** Zahl für Texte mit Tausenderabstand */
const big = (v: number) => fmt(v);
const falling = (d: number, r: number) => Array.from({ length: r }, (_, i) => d - i).reduce((p, q) => p * q, 1);
const times = (parts: number[]) => parts.join(" · ");

function wege(level: Lvl, rng: () => number): Draft {
  let intro: Content[];
  let steps;
  let demo: [string, string] = ["", ""];
  let oldDemo: [string, string] | null = null;
  if (level === 1) {
    const v = randInt(rng, 2, 5), h = randInt(rng, 3, 6), n = randInt(rng, 2, 4);
    const total = v * h * n;
    demo = [`${v} · ${h} · ${n}`, `${v} + ${h} + ${n}`];
    const rad = 3;
    const dd = pick(rng, [10, 8, 6]);
    const symT = dd === 10 ? "den Ziffern 0 bis 9" : `den Ziffern 1 bis ${dd}`;
    intro = [text(`Ein Menü besteht aus einer Vorspeise, einem Hauptgericht und einem Nachtisch. Es gibt ${v} Vorspeisen, ${h} Hauptgerichte und ${n} Nachtische.`)];
    steps = [
      st(
        "Wie viele verschiedene Menüs gibt es? Denke an einen Baum: Jedes Gericht ist ein Ast.",
        [text("Es gibt ", ugap(total, { width: 3, mistakes: [mk(v + h + n, "Du hast die Zahlen addiert. Jede Vorspeise lässt sich mit jedem Hauptgericht und jedem Nachtisch verbinden: Was heißt das für die Rechnung?"), mk(v * h, "Das sind die Möglichkeiten für Vorspeise und Hauptgericht. Der Nachtisch kommt noch dazu.")] }), " verschiedene Menüs.")],
        `Zu jeder der ${v} Vorspeisen gibt es ${h} Hauptgerichte. Wie viele Möglichkeiten sind das für die ersten beiden Gänge?`,
        "Wie viele Möglichkeiten gibt es für Vorspeise und Hauptgericht zusammen? Wie viele Nachtische gehören zu jeder davon?",
        `Im Baum gibt es ${v} Äste für die Vorspeise, an jedem ${h} Äste für das Hauptgericht und an jedem davon ${n} Äste für den Nachtisch.; ${v} · ${h} · ${n} = ${total} Pfade, also ${total} Menüs.`,
      ),
      st(
        `Ein Fahrradschloss hat ${rad} Rädchen mit ${symT}. Wie viele verschiedene Zahlen kann man einstellen?`,
        [text("Man kann ", ugap(dd ** rad, { width: 5, mistakes: [mk(dd * rad, `Du hast ${dd} mal ${rad} gerechnet. Jedes Rädchen hat ${dd} Möglichkeiten, zu jeder gehören wieder ${dd} beim nächsten Rädchen.`), mk(dd ** rad - 1, "Die Einstellung mit lauter gleichen Ziffern gehört auch dazu. Zähle noch einmal alle Möglichkeiten.")] }), " Zahlen einstellen.")],
        "Wie viele Ziffern kannst du beim ersten Rädchen wählen? Wie viele dann beim zweiten?",
        "Wie viele Möglichkeiten hat das zweite Rädchen zu jeder Wahl des ersten? Wie rechnest du?",
        `Jedes der ${rad} Rädchen hat ${dd} Möglichkeiten.; ${times(Array(rad).fill(dd))} = ${big(dd ** rad)}.`,
      ),
      st(
        "Wie viele Zahlen sind es, wenn keine Ziffer doppelt vorkommen soll?",
        [text("Es gibt ", ugap(falling(dd, rad), { width: 4, mistakes: [mk(dd ** rad, "Dabei dürfen Ziffern doppelt vorkommen. Wie viele Ziffern bleiben für das zweite Rädchen, wenn die erste schon vergeben ist?"), mk(dd * rad, `Das wäre ${dd} · ${rad}. Beim Baum wird mit jedem Schritt multipliziert.`)] }), " Zahlen ohne doppelte Ziffer.")],
        `Das erste Rädchen hat ${dd} Möglichkeiten. Wie viele bleiben für das zweite, wenn die erste Ziffer schon vergeben ist?`,
        "Wie viele Ziffern bleiben für das zweite, wie viele für das dritte Rädchen?",
        `${times(Array.from({ length: rad }, (_, i) => dd - i))} = ${big(falling(dd, rad))}.; Mit jedem Rädchen bleibt eine Ziffer weniger.`,
      ),
    ];
  } else if (level === 2) {
    const rad = randInt(rng, 4, 5);
    const d = pick(rng, [10, 8, 6]);
    const sym = d === 10 ? "den Ziffern 0 bis 9" : `den Ziffern 1 bis ${d}`;
    const fix = randInt(rng, 1, d - 1);
    const total = d ** rad, distinct = falling(d, rad), fixed = d ** (rad - 1);
    demo = [times(Array(rad).fill(d)), Array(rad).fill(d).join(" + ")];
    intro = [text(`Ein Zahlenschloss hat ${rad} Rädchen mit ${sym}.`)];
    steps = [
      st(
        "Wie viele verschiedene Zahlen kann man einstellen?",
        [text("Man kann ", ugap(total, { width: 6, mistakes: [mk(d * rad, `Das wäre ${d} · ${rad}. Jedes Rädchen hat ${d} Möglichkeiten, die mit jedem anderen Rädchen kombiniert werden.`), mk(d ** (rad - 1), `Das wären nur ${rad - 1} Rädchen. Wie viele sind es hier?`)] }), " Zahlen einstellen.")],
        "Wie viele Möglichkeiten hat jedes Rädchen, und wie hängen sie zusammen?",
        "In wie viele neue Äste verzweigt sich jeder Ast an jedem Rädchen?",
        `Jedes Rädchen hat ${d} Möglichkeiten.; ${times(Array(rad).fill(d))} = ${big(total)}.`,
      ),
      st(
        "Wie viele Zahlen sind es, wenn keine Ziffer doppelt vorkommen soll?",
        [text("Es gibt ", ugap(distinct, { width: 5, mistakes: [mk(total, "Dabei dürfen Ziffern doppelt vorkommen. Beim zweiten Rädchen bleibt eine Möglichkeit weniger."), ...(rad - 1 <= d ? [mk(falling(d - 1, rad), `Du hast mit ${d - 1} angefangen, aber das erste Rädchen hat noch alle ${d} Möglichkeiten.`)] : [])] }), " Zahlen ohne doppelte Ziffer.")],
        `Beim ersten Rädchen sind alle ${d} Ziffern erlaubt. Wie viele bleiben für das zweite?`,
        "Wie viele Ziffern bleiben für das zweite, das dritte und jedes weitere Rädchen?",
        `${times(Array.from({ length: rad }, (_, i) => d - i))} = ${big(distinct)}.; Mit jedem Rädchen bleibt eine Ziffer weniger.`,
      ),
      st(
        `Die letzte Ziffer soll die ${fix} sein, die anderen Ziffern dürfen beliebig sein. Wie viele Zahlen sind es dann?`,
        [text("Es gibt ", ugap(fixed, { width: 5, mistakes: [mk(total, "Das letzte Rädchen ist festgelegt, es hat nur noch eine Möglichkeit."), mk(d * (rad - 1), "Die freien Rädchen werden multipliziert, nicht addiert.")] }), " solche Zahlen.")],
        "Wie viele Möglichkeiten hat das letzte Rädchen? Wie viele die anderen?",
        "Wie viele Möglichkeiten hat jedes freie Rädchen, wie viele das festgelegte?",
        `Das letzte Rädchen ist mit ${fix} festgelegt (1 Möglichkeit).; ${times([...Array(rad - 1).fill(d), 1])} = ${big(fixed)}.`,
      ),
    ];
  } else {
    const nl = randInt(rng, 2, 3), nd = randInt(rng, 2, 4);
    const letter = pick(rng, ["A", "B", "K", "M", "S", "T"]);
    const L = 26;
    const total = L ** nl * 10 ** nd;
    demo = [times([...Array(nl).fill(L), ...Array(nd).fill(10)]), [...Array(nl).fill(L), ...Array(nd).fill(10)].join(" + ")];
    oldDemo = [`26 · 26${nl === 3 ? " · 26" : ""} · 10 · 10${nd >= 3 ? " · 10" : ""}`, `26 + 26${nl === 3 ? " + 26" : ""} + 10 + 10${nd >= 3 ? " + 10" : ""}`];
    const distinct = falling(L, nl) * 10 ** nd;
    const fixed = L ** (nl - 1) * 10 ** nd;
    const parts = (a: number[], b: number[]) => times([...a, ...b]);
    intro = [text(`Ein Passwort besteht aus ${nl} Buchstaben (26 Möglichkeiten für jeden) und danach ${nd} Ziffern (0 bis 9).`)];
    steps = [
      st(
        "Wie viele Passwörter gibt es, wenn Buchstaben und Ziffern sich wiederholen dürfen?",
        [text("Es gibt ", ugap(total, { width: 7, mistakes: [mk(L * nl + 10 * nd, "Du hast addiert. Jede Wahl wird mit jeder anderen kombiniert."), mk(L ** nl * 10 ** (nd - 1), `Das wäre eine Ziffer zu wenig. Es sind ${nd} Ziffern.`)] }), " Passwörter.")],
        "Wie viele Möglichkeiten hat jede Stelle? Wie rechnest du mit ihnen?",
        "Wie viele Stufen hat der Baum, und wie viele Äste gehen von jedem Knoten einer Stufe aus?",
        `${parts(Array(nl).fill(L), Array(nd).fill(10))} = ${big(total)}.; Die Pfade im Baum verzweigen sich bei jeder Stelle.`,
      ),
      st(
        `Wie viele sind es, wenn ${nl === 2 ? "die beiden Buchstaben" : "alle drei Buchstaben"} verschieden sein sollen?`,
        [text("Es gibt ", ugap(distinct, { width: 7, mistakes: [mk(total, "Dabei dürfen Buchstaben gleich sein. Beim nächsten Buchstaben bleiben weniger Möglichkeiten."), mk(falling(L, nl) * 10 ** (nd - 1), `Es sind ${nd} Ziffern.`)] }), " Passwörter.")],
        `Wie viele Möglichkeiten bleiben für den zweiten Buchstaben, wenn er sich vom ersten unterscheiden soll?`,
        "Wie viele Möglichkeiten bleiben für jeden weiteren Buchstaben, und was ändert sich bei den Ziffern?",
        `${parts(Array.from({ length: nl }, (_, i) => L - i), Array(nd).fill(10))} = ${big(distinct)}.; Nur die Buchstaben verlieren Möglichkeiten.`,
      ),
      st(
        `Wie viele Passwörter fangen mit dem Buchstaben ${letter} an? Wiederholungen sind wieder erlaubt.`,
        [text("Es gibt ", ugap(fixed, { width: 7, mistakes: [mk(total, "Der erste Buchstabe ist festgelegt. Er hat nur eine Möglichkeit."), mk(10 ** nd, nl === 2 ? "Der zweite Buchstabe darf beliebig sein." : "Die beiden anderen Buchstaben dürfen beliebig sein.")] }), " solche Passwörter.")],
        "Wie viele Möglichkeiten hat der erste Buchstabe jetzt? Wie viele die übrigen Stellen?",
        "Wie viele Möglichkeiten hat der festgelegte Buchstabe, wie viele die übrigen Stellen?",
        `${parts([1, ...Array(nl - 1).fill(L)], Array(nd).fill(10))} = ${big(fixed)}.`,
      ),
    ];
  }
  const why = st(
    `Warum rechnet man ${demo[0]} und nicht ${demo[1]}? Welche Begründung stimmt?`,
    [keyedChoice(choose(rng, "Zu jeder Wahl der ersten Stufe gehören alle Möglichkeiten der nächsten.", [
      "Mal ergibt immer die größere Zahl.",
      "Man zählt erst alle Äste der ersten Stufe und dann die der zweiten dazu.",
      "Man darf nur dann multiplizieren, wenn jede Stufe gleich viele Möglichkeiten hat. Sonst müsste man addieren.",
    ], [
      "Das ist keine Begründung für die Aufgabe. Überlege am Baum: Wie viele Äste kommen an jedem Ast der ersten Stufe dazu?",
      "Beim Zusammenzählen würden die Möglichkeiten nur nebeneinanderstehen. Hier werden sie aber kombiniert.",
      "Auch bei verschieden vielen Möglichkeiten je Stufe wird multipliziert. Überlege am Baum: Was passiert an jedem Ast der ersten Stufe?",
    ]), "Zu jeder Wahl der ersten Stufe gehören alle Möglichkeiten der nächsten.", [
      "Mal ergibt immer die größere Zahl.",
      "Man zählt erst alle Äste der ersten Stufe und dann die der zweiten dazu.",
      "Jede Stufe hat dieselbe Zahl von Möglichkeiten, deshalb vervielfacht man diese eine Zahl so oft, wie es Stufen gibt, auch wenn die Zahlen verschieden sind.",
    ])],
    "Stell dir den Baum vor. Wie viele Äste wachsen an jedem Ast der ersten Stufe?",
    "Wenn die erste Stufe 3 Äste hat und an jedem davon einige neue wachsen: Wie rechnest du die Pfade aus?",
    "Zu jedem Pfad der ersten Stufe gibt es alle Möglichkeiten der nächsten Stufe.; Deshalb multipliziert man die Zahl der Möglichkeiten je Stufe.",
  );
  if (oldDemo) why.keyInstruction = `Warum rechnet man ${oldDemo[0]} und nicht ${oldDemo[1]}? Welche Begründung stimmt?`;
  steps.push(why);
  return { intro, steps };
}

// ===========================================================================
// knobel-zuf-mindestens: Mindestens einmal …

function mindestens(level: Lvl, rng: () => number): Draft {
  const [a0, b0, n0] = level === 1
    ? pick(rng, [[1, 2, 2], [1, 3, 2], [2, 3, 2]] as [number, number, number][])
    : level === 2
      ? pick(rng, [[1, 2, 3], [1, 6, 2], [1, 4, 2], [2, 5, 2], [3, 4, 2], [1, 3, 3]] as [number, number, number][])
      : pick(rng, [[1, 6, 3], [1, 4, 3], [2, 5, 3], [1, 3, 3], [3, 5, 3], [1, 2, 4], [1, 6, 4], [1, 4, 4]] as [number, number, number][]);
  const colors = pick(rng, [["rote", "blaue", "Rot", "eine rote Kugel", "keine rote Kugel"], ["grüne", "gelbe", "Grün", "eine grüne Kugel", "keine grüne Kugel"], ["schwarze", "weiße", "Schwarz", "eine schwarze Kugel", "keine schwarze Kugel"]]);
  const nm = pick(rng, ["Lena", "Ben", "Mia", "Tim", "Hanna", "Ole", "Emma", "Finn", "Aylin", "Jonas", "Nele", "Paul"]);
  const spec = (() => {
    const n = n0, a = a0, b = b0;
    if (a === 1 && b === 2) {
      const face = pick(rng, ["Kopf", "Zahl"]);
      return { n, a, b, event: face, noneWord: `${face === "Zahl" ? "keine" : "kein"} ${face}`, cap: "Würfen", sg: "einem Wurf", story: `${nm} wirft eine Münze ${n}-mal. Wie groß ist die Wahrscheinlichkeit, dass mindestens einmal ${face} fällt?` };
    }
    if (a === 1 && b === 6) {
      const eye = pick(rng, ["Sechs", "Eins", "Fünf"]);
      return { n, a, b, event: `eine ${eye}`, noneWord: `keine ${eye}`, cap: "Würfen", sg: "einem Wurf", story: `${nm} würfelt ${n}-mal. Wie groß ist die Wahrscheinlichkeit, dass mindestens eine ${eye} fällt?` };
    }
    if (b === 3 || b === 4) {
      return { n, a, b, event: colors[2], noneWord: `kein ${colors[2]}`, cap: "Drehungen", sg: "einer Drehung", story: `Ein Glücksrad hat ${b} gleich große Felder, ${a === 1 ? "eines davon ist" : `${a} davon sind`} ${colors[0].replace(/e$/, "")}. ${nm} dreht es ${n}-mal. Wie groß ist die Wahrscheinlichkeit, dass mindestens einmal ${colors[2]} erscheint?` };
    }
    return { n, a, b, event: colors[3], noneWord: colors[4], cap: "Zügen", sg: "einem Zug", story: `In einer Urne liegen ${a} ${colors[0]} und ${b - a} ${colors[1]} Kugeln. ${nm} zieht ${n}-mal, die Kugel wird jedes Mal zurückgelegt. Wie groß ist die Wahrscheinlichkeit, dass mindestens ${colors[3]} dabei ist?` };
  })();
  const { n, a, b } = spec;
  const none1: Fr = fr(b - a, b);
  const noneN: Fr = fr((b - a) ** n, b ** n);
  const atLeast: Fr = fr(b ** n - (b - a) ** n, b ** n);
  const intro = [text(`${spec.story}`)];
  const eventName = spec.event;
  const noneWord = spec.noneWord;
  const step1 = st(
    `Wie groß ist die Wahrscheinlichkeit für „${noneWord}“ bei ${spec.sg}?`,
    [text(`P(${noneWord}) = `, fgap(none1, wf([a, b], `Das ist die Wahrscheinlichkeit für ${eventName}, nicht für das Gegenteil. Wie viele Fälle bleiben, wenn ${eventName} nicht eintritt?`)))],
    `Von ${b} gleich wahrscheinlichen Fällen passt ${eventName} bei ${a}. Bei wie vielen passt es nicht?`,
    `Bei ${a} von ${b} Fällen tritt ${eventName} ein. Wie viele dieser ${b} Fälle bleiben für das Gegenteil?`,
    `Bei ${b - a} von ${b} Fällen tritt ${eventName} nicht ein.; P(${noneWord}) = ${ft(none1)}.`,
  );
  const wrongSum = fr(n * (b - a), b);
  const wrongNoOne = fr(a, b ** n);
  const step2 = st(
    `Wie groß ist die Wahrscheinlichkeit für „${noneWord}“ bei allen ${n} ${spec.cap}? Rechne entlang des einen Pfades im Baum.`,
    [text(`P(${noneWord} in ${n} Versuchen) = `, fgap(noneN, wfs(
      wf(wrongSum, `Entlang eines Pfades wird multipliziert, nicht addiert. Beachte: ${n}-mal hintereinander passiert dasselbe.`),
      wf(wrongNoOne, `Das wäre der Pfad, auf dem immer ${eventName} fällt. Gesucht ist der Pfad ohne ${eventName === "Kopf" ? "Kopf" : eventName}.`),
    )))],
    `Auf dem einen Pfad steht ${n}-mal hintereinander „${noneWord}“. Welche Pfadregel gilt für die Wahrscheinlichkeit eines Pfades?`,
    "Welche Pfadregel gilt für die Wahrscheinlichkeit entlang eines Pfades? Wie oft kommt der einzelne Wert vor?",
    `Pfadregel: ${Array(n).fill(ft(none1)).join(" · ")} = ${ft(noneN)}.; Das ist die Wahrscheinlichkeit des einen Pfades ohne ${eventName}.`,
  );
  const step3 = st(
    `Wie groß ist jetzt die Wahrscheinlichkeit für „mindestens einmal ${eventName}“?`,
    [text(`P(mindestens einmal ${eventName}) = `, fgap(atLeast, wfs(
      wf(noneN, `Das ist die Wahrscheinlichkeit für das Gegenteil, nämlich ${noneWord}. Wie hängen Ereignis und Gegenereignis zusammen?`),
      wf(fr(n * a, b), `Hier wurde addiert, aber die Fälle überschneiden sich: ${eventName} kann bei mehreren Versuchen vorkommen. Nutze das Gegenereignis.`),
    )))],
    `Ereignis und Gegenereignis ergeben zusammen die Wahrscheinlichkeit 1. Was bleibt, wenn du ${ft(noneN)} abziehst?`,
    `Was ist das Gegenereignis zu „mindestens einmal ${eventName}“? Wie hängen die beiden Wahrscheinlichkeiten zusammen?`,
    `P(mindestens einmal ${eventName}) = 1 − P(${noneWord}) = 1 − ${ft(noneN)} = ${ft(atLeast)}.`,
  );
  const step4 = st(
    "Warum ist der Weg über das Gegenereignis einfacher? Welche Begründung stimmt?",
    [choose(rng, "Ohne Treffer gibt es nur einen Pfad, mit mindestens einem Treffer viele.", [
      "Das Gegenereignis ist immer wahrscheinlicher.",
      "Man muss beim Gegenereignis nicht mehr multiplizieren.",
      "Ereignis und Gegenereignis sind immer gleich wahrscheinlich, deshalb darf man einfach mit dem leichteren der beiden rechnen und das Ergebnis übernehmen.",
    ], [
      `Das stimmt nicht allgemein: Hier hat das Gegenereignis ${ft(noneN)}, das Ereignis ${ft(atLeast)}. Entscheidend ist die Zahl der Pfade.`,
      "Beim Gegenereignis wird entlang des Pfades genauso multipliziert wie sonst. Der Vorteil liegt woanders. Wie viele Pfade hat das Gegenereignis?",
      `Sie sind nicht gleich groß: Das Gegenereignis hat ${ft(noneN)}, das Ereignis ${ft(atLeast)}. Entscheidend ist die Zahl der Pfade.`,
    ])],
    "Zeichne je Versuch nur zwei Äste: Treffer und kein Treffer. Wie viele Pfade ohne Treffer gibt es, wie viele mit mindestens einem?",
    "Ein einziger Pfad ist leicht zu rechnen. Viele Pfade musst du alle einzeln addieren.",
    `Je Versuch gibt es die Äste „Treffer“ und „kein Treffer“. Ohne Treffer führt genau ein Pfad, alle anderen Pfade enthalten mindestens einen Treffer.; Man rechnet den einen Pfad aus und zieht ihn von 1 ab.`,
  );
  // Knobelkern (rückwärts): wie viele Versuche, damit die Wahrscheinlichkeit über einer Schwelle liegt?
  // Schwelle so wählen, dass höchstens 5 Versuche nötig sind (ohne Taschenrechner lösbar)
  const needFor = (t: number) => { let m = 1; while (1 - ((b - a) / b) ** m <= t) m++; return m; };
  const thrList = level === 1 ? [0.75, 0.5] : level === 2 ? [0.9, 0.75, 0.5] : [0.95, 0.9, 0.75, 0.5];
  const thr = thrList.find((t) => needFor(t) <= 5) ?? 0.5;
  const need = needFor(thr);
  const stepThr = st(
    `Wie viele Versuche braucht ${nm} mindestens, damit die Wahrscheinlichkeit für „mindestens einmal ${eventName}“ größer als ${fmt(thr * 100)} % ist? Rechne mit Brüchen.`,
    [text(`${nm} braucht mindestens `, sgap(need, { width: 3, signed: false, mistakes: [mk(need - 1, `Mit ${need - 1} ${need - 1 === 1 ? "Versuch" : "Versuchen"} reicht es noch nicht ganz. Rechne die Wahrscheinlichkeit für diese Zahl aus.`)] }), " Versuche.")],
    `Probiere die Zahl der Versuche der Reihe nach aus. Wie groß ist P(${noneWord}) bei k Versuchen, und wann ist 1 minus dieser Wert größer als ${fmt(thr)}?`,
    `Bei k Versuchen multiplizierst du k-mal den Faktor ${ft(none1)}. Dieses Produkt muss kleiner als ${fmt(Math.round((1 - thr) * 100) / 100)} werden.`,
    `P(${noneWord}) wird mit jedem Versuch kleiner: bei ${need - 1} ${need - 1 === 1 ? "Versuch" : "Versuchen"} ist es noch mindestens ${fmt(Math.round((1 - thr) * 100) / 100)}, bei ${need} Versuchen kleiner.; Also braucht ${nm} mindestens ${need} Versuche.`,
  );
  stepThr.keyInstruction = `Wie oft muss ${nm} mindestens versuchen, damit die Wahrscheinlichkeit für „mindestens einmal ${eventName}“ größer als ${fmt(thr * 100)} % ist? Rechne mit Brüchen.`;
  return { intro, steps: [step1, step2, step3, stepThr, step4] };
}

// ===========================================================================
// knobel-zuf-fair: Ist das fair?

function fair(level: Lvl, rng: () => number): Draft {
  const [r, bl] = level === 1 ? pick(rng, [[2, 2], [3, 3], [4, 4], [3, 1], [1, 3]] as [number, number][]) : level === 2 ? pick(rng, [[3, 3], [4, 4], [5, 5], [6, 6], [3, 2], [4, 3], [5, 3]] as [number, number][]) : pick(rng, [[3, 1], [1, 3], [6, 3], [3, 6], [10, 6], [6, 10], [4, 2], [5, 2], [4, 1]] as [number, number][]);
  const [colR, colB] = pick(rng, [["rote", "blaue"], ["grüne", "gelbe"], ["schwarze", "weiße"]]);
  const [anna, ben] = pick(rng, [["Anna", "Ben"], ["Lea", "Tim"], ["Mia", "Jonas"], ["Hanna", "Ole"], ["Emma", "Finn"]]);
  const n = r + bl;
  const without: Fr = fr(r * (r - 1) + bl * (bl - 1), n * (n - 1));
  const withR: Fr = fr(r * r + bl * bl, n * n);
  const halfWithout = without[0] * 2 === without[1];
  const halfWith = withR[0] * 2 === withR[1];
  void halfWith;
  const rule = "Anna und Ben spielen: Es werden zwei Kugeln nacheinander gezogen. Haben beide Kugeln dieselbe Farbe, gewinnt Anna. Sonst gewinnt Ben.";
  const oldIntro = `In einer Urne liegen ${r} rote und ${bl} blaue Kugeln. ${rule}`;
  const intro: Content[] = [r === 1 || bl === 1
    ? { ...text(`In einer Urne ${r === 1 ? "liegt 1 rote Kugel" : `liegen ${r} rote Kugeln`} und ${bl === 1 ? "1 blaue Kugel" : `${bl} blaue Kugeln`}. ${rule}`), keyAs: [text(oldIntro)] }
    : text(oldIntro)];
  const step1 = st(
    "Die gezogene Kugel wird nicht zurückgelegt. Wie groß ist die Wahrscheinlichkeit, dass Anna gewinnt?",
    [text("P(gleiche Farbe) = ", fgap(without, wfs(
      wf(withR, "Das gilt, wenn die Kugel zurückgelegt wird. Hier bleibt nach dem ersten Zug eine Kugel weniger in der Urne."),
      wf(fr(r + bl > 0 ? (r * r + bl * bl) : 0, n * (n - 1)), `Beim zweiten Zug sind nur noch ${n - 1} Kugeln in der Urne. Passe die Nenner an.`),
    )))],
    "Es gibt zwei Pfade zu gleicher Farbe: zweimal rot und zweimal blau. Berechne beide Pfade und addiere sie.",
    "Welche Pfade führen zu gleicher Farbe? Wie viele Kugeln sind beim zweiten Zug noch in der Urne?",
    `Rot-rot: ${r}/${n} · ${r - 1}/${n - 1}, blau-blau: ${bl}/${n} · ${bl - 1}/${n - 1}.; Pfade, die zur Gewinnbedingung passen, werden addiert: ${r * (r - 1)}/${n * (n - 1)} + ${bl * (bl - 1)}/${n * (n - 1)} = ${ft(without)}.`,
  );
  const step2 = st(
    "Jetzt wird die gezogene Kugel zurückgelegt. Wie groß ist die Wahrscheinlichkeit, dass Anna gewinnt?",
    [text("P(gleiche Farbe) = ", fgap(withR, wfs(
      wf(without, "Das gilt, wenn die Kugel nicht zurückgelegt wird. Hier liegen beim zweiten Zug wieder alle Kugeln in der Urne."),
    )))],
    "Beim zweiten Zug sind wieder alle Kugeln in der Urne. Was ändert sich an den Nennern?",
    "Welche Pfade führen zu gleicher Farbe? Wie viele Kugeln sind beim zweiten Zug in der Urne?",
    `Rot-rot: ${r}/${n} · ${r}/${n}, blau-blau: ${bl}/${n} · ${bl}/${n}.; ${r * r}/${n * n} + ${bl * bl}/${n * n} = ${ft(withR)}.`,
  );
  const fairOption = halfWithout ? "ohne Zurücklegen der Kugel" : r === bl ? "mit Zurücklegen der Kugel" : "bei keiner der Regeln";
  const options = ["mit Zurücklegen der Kugel", "ohne Zurücklegen der Kugel", "bei keiner der Regeln", "bei beiden Regeln"];
  const step3 = st(
    "Ein Spiel ist fair, wenn Anna und Ben dieselbe Gewinnchance haben. Bei welcher Regel ist das Spiel fair?",
    [{ t: "text", parts: ["Fair ist das Spiel ", selectMix(rng, options, options.indexOf(fairOption), (o) => o.startsWith("mit ") ? `Für diese Regel ist P(gleiche Farbe) = ${ft(withR)}. Ist das gleich 1/2?` : o.startsWith("ohne") ? `Für diese Regel ist P(gleiche Farbe) = ${ft(without)}. Ist das gleich 1/2?` : "Prüfe beide Wahrscheinlichkeiten: Ist eine davon gleich 1/2? Sind es beide?"), "."] }],
    "Fair heißt: beide gewinnen mit der Wahrscheinlichkeit 1/2. Vergleiche deine beiden Ergebnisse mit 1/2.",
    `Mit Zurücklegen: ${ft(withR)}. Ohne Zurücklegen: ${ft(without)}. Welcher Bruch ist 1/2?`,
    `${fairOption === "bei keiner der Regeln" ? "Keine Regel ist fair, denn weder mit noch ohne Zurücklegen ist P(gleiche Farbe) = 1/2." : `Fair ist ${fairOption}: P(gleiche Farbe) = 1/2.`}; Mit Zurücklegen ist die Wahrscheinlichkeit ${ft(withR)}, ohne ${ft(without)}.`,
  );
  const noneFair = fairOption === "bei keiner der Regeln";
  const wrongNote = "Prüfe es an den Pfaden: Welche Pfade führen zu gleicher Farbe, und wie wahrscheinlich ist jeder?";
  const step4 = st(
    noneFair ? "Warum ist hier keine der beiden Regeln fair? Welche Begründung stimmt?" : `Warum ist das Spiel fair, wenn die Kugel ${halfWithout ? "nicht " : ""}zurückgelegt wird? Welche Begründung stimmt?`,
    [noneFair
      ? choose(rng, `Für gleiche Farbe ergibt sich mit Zurücklegen ${ft(withR)} und ohne Zurücklegen ${ft(without)}. Beides ist nicht 1/2.`, [
        "Fair geht nur ohne Zurücklegen.",
        "Fair geht nur, wenn man zurücklegt.",
        "Bei zwei Zügen hat gleiche Farbe immer die größere Chance als verschiedene Farbe, deshalb ist kein Spiel mit dieser Regel fair, egal wie viele Kugeln es gibt.",
      ], [
        `Ohne Zurücklegen ist es nur bei manchen Urnen fair. Hier ist die Chance ${ft(without)}. Ist das 1/2?`,
        `Mit Zurücklegen ist es nur bei gleich vielen Kugeln jeder Farbe fair. Hier ist die Chance ${ft(withR)}. Ist das 1/2?`,
        "Das gilt nicht immer: Bei 3 roten Kugeln und 1 blauen Kugel ist ohne Zurücklegen die Chance auf gleiche Farbe genau 1/2. Prüfe die Pfade.",
      ])
      : halfWithout
        ? keyedChoice(choose(rng, "Ohne Zurücklegen sinkt die Chance auf gleiche Farbe, bei dieser Urne genau auf die Hälfte.", [
          "Ohne Zurücklegen sind beim zweiten Zug beide Farben gleich wahrscheinlich.",
          "Weil von einer Farbe mehr Kugeln da sind, gewinnt keiner.",
          "Ohne Zurücklegen bleiben alle Wahrscheinlichkeiten gleich wie mit Zurücklegen, deshalb ist das Spiel bei jeder Urne fair, egal wie viele Kugeln da sind.",
        ], [
          wrongNote,
          "Auch bei unterschiedlichen Zahlen kann ein Spiel fair sein. Entscheidend sind die berechneten Wahrscheinlichkeiten.",
          "Doch: Beim zweiten Zug fehlt eine Kugel, und Zähler und Nenner verändern sich. Vergleiche die beiden Rechnungen.",
        ]), "Ohne Zurücklegen sinkt die Chance auf gleiche Farbe, bei dieser Urne genau auf die Hälfte.", [
          "Ohne Zurücklegen sind alle Kugeln gleich wahrscheinlich.",
          "Weil von einer Farbe mehr Kugeln da sind, gewinnt keiner.",
          "Ohne Zurücklegen bleiben alle Wahrscheinlichkeiten gleich wie mit Zurücklegen, deshalb ist das Spiel bei jeder Urne fair, egal wie viele Kugeln da sind.",
        ])
        : choose(rng, "Bei gleich vielen Kugeln jeder Farbe passt die zweite Kugel in der Hälfte der Fälle zur ersten.", [
          "Mit Zurücklegen ist jedes Spiel fair.",
          "Beim Zurücklegen zieht man öfter, das gleicht die Chancen aus.",
          "Ohne Zurücklegen ändert sich an den Wahrscheinlichkeiten nichts, deshalb ist das Spiel bei beiden Regeln gleich fair, egal wie viele Kugeln es gibt.",
        ], [
          wrongNote + " Probiere es mit 3 roten Kugeln und 1 blauen Kugel.",
          "Öfter ziehen verändert die Wahrscheinlichkeit eines Zuges nicht. Wichtig ist, wie die Urne beim zweiten Zug aussieht.",
          "Doch: Beim zweiten Zug fehlt eine Kugel, und Zähler und Nenner verändern sich. Vergleiche die beiden Rechnungen.",
        ])],
    noneFair ? "Berechne für beide Regeln P(gleiche Farbe) und vergleiche mit 1/2. Welche Farbe kommt öfter vor?" : halfWithout ? "Was ändert sich beim zweiten Zug, wenn die erste Kugel nicht zurückgelegt wird?" : "Wie sieht die Urne beim zweiten Zug aus, wenn die erste Kugel zurückgelegt wurde?",
    noneFair ? `Mit Zurücklegen ist die Chance ${ft(withR)}, ohne ${ft(without)}. Ist einer der Werte 1/2?` : halfWithout ? "Vergleiche die Pfadwahrscheinlichkeiten ohne Zurücklegen mit den Pfaden mit Zurücklegen." : "Es sind gleich viele Kugeln jeder Farbe. Was heißt das für die Wahrscheinlichkeit der Farbe beim zweiten Zug?",
    noneFair ? `Mit Zurücklegen ${ft(withR)}, ohne Zurücklegen ${ft(without)}: Keiner der Werte ist 1/2.; Bei keiner der beiden Regeln ist gleiche Farbe so wahrscheinlich wie verschiedene Farbe.` : halfWithout ? "Ohne Zurücklegen verändern sich die Nenner und Zähler beim zweiten Zug.; Bei dieser Urne ergibt die Summe der beiden Pfade genau 1/2." : "Mit Zurücklegen bleibt die Urne gleich.; Bei gleich vielen Kugeln jeder Farbe hat die zweite Kugel genau dieselbe Chance, zur ersten zu passen oder nicht.",
  );
  void table; void retry; void fmtN;
  // Namen und Farben wechseln (Vorlage: Anna und Ben, rot und blau)
  const stemR = colR.replace(/e$/, ""), stemB = colB.replace(/e$/, "");
  const cap1 = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  const recolor = (text: string) => text
    .replace(/\bAnna\b/g, anna).replace(/\bBen\b/g, ben)
    .replace(/\b([Rr])ot(e|en|er|es|em)?\b/g, (_m, c: string, suf?: string) => (c === "R" ? cap1(stemR) : stemR) + (suf ?? ""))
    .replace(/\b([Bb])lau(e|en|er|es|em)?\b/g, (_m, c: string, suf?: string) => (c === "B" ? cap1(stemB) : stemB) + (suf ?? ""));
  return JSON.parse(recolor(JSON.stringify({ intro, steps: [step1, step2, step3, step4] }))) as Draft;
}

// ===========================================================================
// knobel-zuf-pascal: Pfade und Pascal

const binom = (n: number, k: number): number => (k < 0 || k > n ? 0 : k === 0 || k === n ? 1 : binom(n - 1, k - 1) + binom(n - 1, k));

function pascal(level: Lvl, rng: () => number): Draft {
  const [n, k] = level === 1
    ? pick(rng, [[4, 2], [4, 3], [5, 2], [5, 3]] as [number, number][])
    : level === 2
      ? pick(rng, [[5, 2], [5, 3], [6, 2], [6, 4], [6, 3]] as [number, number][])
      : pick(rng, [[6, 3], [6, 2], [7, 2], [7, 3], [7, 4], [7, 5]] as [number, number][]);
  const face = pick(rng, ["Kopf", "Zahl"]);
  const pnm = pick(rng, ["Lena", "Ben", "Mia", "Tim", "Hanna", "Ole", "Emma", "Finn", "Aylin", "Jonas", "Nele", "Paul"]);
  const paths = binom(n, k);
  const total = 2 ** n;
  const intro = [text(`${pnm} wirft eine Münze ${n}-mal. Du zählst die Pfade, die genau ${k}-mal „${face}“ enthalten, mit dem Pascal'schen Dreieck.`)];
  // Pascal-Tabelle: Zeilen 0..n, die letzten beiden Zeilen zum Ausfüllen
  const hideFrom = Math.max(2, n - 1);
  const maxCols = n + 1;
  const rows: (string | ReturnType<typeof ugap>[])[][] = [];
  for (let r = 0; r <= n; r++) {
    const row: (string | ReturnType<typeof ugap>[])[] = [`Zeile ${r}`];
    for (let c = 0; c < maxCols; c++) {
      if (c > r) row.push("");
      else if (r >= hideFrom && r > 1 && c > 0 && c < r) row.push([ugap(binom(r, c), { width: 3 })]);
      else row.push(`${binom(r, c)}`);
    }
    rows.push(row);
  }
  const head = ["", ...Array.from({ length: maxCols }, (_, c) => `${c}`)];
  const step1 = st(
    "Ergänze die letzten Zeilen des Pascal'schen Dreiecks. Jede Zahl ist die Summe der beiden Zahlen darüber.",
    [table(head, rows as (string | ReturnType<typeof ugap>[])[][])],
    "Addiere die Zahl direkt darüber und die Zahl schräg links darüber. Was ergeben sie zusammen?",
    `In Zeile ${hideFrom} steht in Spalte 1 die Summe von ${binom(hideFrom - 1, 0)} und ${binom(hideFrom - 1, 1)}. Rechne so Zahl für Zahl weiter.`,
    `Zeile ${n}: ${Array.from({ length: n + 1 }, (_, c) => binom(n, c)).join(", ")}.; Jede Zahl ist die Summe aus der Zahl direkt darüber und der Zahl schräg links darüber.`,
  );
  const step2 = st(
    `Wie viele Pfade des Baums haben genau ${k}-mal ${face}? Lies es aus dem Dreieck ab.`,
    [text("Es sind ", ugap(paths, { width: 3, mistakes: [mk(total, `Das sind alle Pfade. Gesucht sind nur die, in denen genau so oft ${face} vorkommt.`), mk(k, `Das ist die Zahl der Würfe mit ${face}, nicht die Zahl der Pfade.`)] }), " Pfade.")],
    "Welche Zeile gehört zu der Zahl der Würfe, und welche Spalte zu der Zahl der Treffer? Die Spalten zählen ab 0.",
    `Spalte 0 gehört zu „${face === "Zahl" ? "keine" : "kein"} ${face}“, Spalte 1 zu „einmal ${face}“. Zu welcher Spalte gehört „${k}-mal ${face}“?`,
    `In Zeile ${n} Spalte ${k} steht ${paths}.; Es gibt ${paths} Pfade mit genau ${k}-mal ${face}.`,
  );
  const step3 = st(
    `Wie groß ist die Wahrscheinlichkeit für genau ${k}-mal ${face} bei ${n} Würfen? Alle Pfade des Baums sind gleich wahrscheinlich.`,
    [text(`P(genau ${k}-mal ${face}) = `, fgap(fr(paths, total), wfs(
      wf([paths, 2 * n], "Der Baum hat nicht 2n Pfade, sondern bei jedem Wurf verdoppelt sich die Zahl der Pfade."),
      wf([paths, n], "Der Nenner ist die Zahl aller Pfade, nicht die Zahl der Würfe."),
    )))],
    "Günstige Pfade durch alle Pfade. Alle Pfade haben dieselbe Wahrscheinlichkeit.",
    `Wie viele Pfade hat der Baum? Bei jedem der ${n} Würfe verdoppelt sich ihre Zahl. Wie viele davon sind günstig?`,
    `${paths} günstige Pfade von ${total}.; P = ${paths}/${total}${ft(fr(paths, total)) === `${paths}/${total}` ? "" : ` = ${ft(fr(paths, total))}`}.`,
  );
  const other = face === "Kopf" ? "Zahl" : "Kopf";
  const step4 = st(
    "Warum zählt man in dem Dreieck zwei Zahlen zusammen? Welche Begründung stimmt?",
    [keyedChoice(choose(rng, `Ein Pfad mit k-mal ${face} endet mit ${other} oder mit ${face}. Beide Gruppen zählt man zusammen.`, [
      "Man multipliziert die beiden Zahlen darüber.",
      "Man addiert die Zahl links und die Zahl rechts in derselben Zeile.",
      "Die Zahlen im Dreieck haben mit den Pfaden des Baums nichts zu tun, sie sind einfach nach der Regel „Summe der beiden darüber“ aufgebaut und passen zufällig.",
    ], [
      `Prüfe es: ${binom(n - 1, k - 1)} mal ${binom(n - 1, k)} ist nicht ${paths}. Überlege, wie ein Pfad enden kann, der genau k-mal ${face} enthält.`,
      "Die beiden Zahlen stehen in der Zeile darüber, nicht in derselben Zeile wie die Zahl darunter.",
      `Die Zahlen sind genau die Pfadzahlen. Überlege: Wie kann ein Pfad enden, der genau k-mal ${face} enthält?`,
    ]), `Ein Pfad mit k-mal ${face} endet mit ${other} oder mit ${face}: ${paths} = ${binom(n - 1, k - 1)} + ${binom(n - 1, k)}.`, [
      "Man multipliziert die beiden Zahlen darüber.",
      "Man addiert die Zahl links und die Zahl rechts in derselben Zeile.",
      "Die Zahlen im Dreieck haben mit den Pfaden des Baums nichts zu tun, sie sind einfach nach der Regel „Summe der beiden darüber“ aufgebaut und passen zufällig.",
    ])],
    `Überlege, wie ein Pfad mit k-mal ${face} im letzten Wurf endet.`,
    `Der letzte Wurf ist ${face} oder ${other}. Wie oft hatte der Pfad davor ${face} in jedem der beiden Fälle?`,
    `Der letzte Wurf ist entweder ${other} (davor schon k-mal ${face}) oder ${face} (davor (k − 1)-mal).; Beide Fälle ergeben zusammen die Zahl in der Zeile darunter.`,
  );
  // Knobelkern: Muster der Zeilensumme, mindestens bzw. höchstens
  let stepK;
  if (level === 1) {
    stepK = st(
      `Wie viele Pfade hat der Baum bei ${n} Würfen insgesamt? Prüfe es an den Zahlen von Zeile ${n}.`,
      [text(`Der Baum hat `, ugap(total, { width: 4, mistakes: [mk(2 * n, "Das wäre 2 · n. Zähle die Zahlen der Zeile zusammen oder überlege, wie sich die Zahl der Pfade bei jedem Wurf ändert.")] }), " Pfade.")],
      "Wie ändert sich die Zahl der Pfade mit jedem Wurf? Was haben die Zahlen einer Zeile damit zu tun?",
      "Berechne zuerst die Summen der Zeilen 0, 1, 2 und 3. Welches Muster siehst du, und wie viele Pfade hat der Baum nach jedem Wurf?",
      `Die Zahlen der Zeile ${n} ergeben zusammen ${total}.; Das ist die Zahl aller Pfade, denn jeder Pfad gehört zu genau einer Zahl der Zeile.`,
    );
  } else if (level === 2) {
    const atLeast = Array.from({ length: n - k + 1 }, (_, i) => binom(n, k + i)).reduce((p, q) => p + q, 0);
    stepK = st(
      `Wie viele Pfade haben mindestens ${k}-mal ${face}? Nutze die Zahlen der Zeile ${n}.`,
      [text("Es sind ", ugap(atLeast, { width: 4, mistakes: [mk(paths, `Das sind nur die Pfade mit genau ${k}-mal ${face}. Zähle die Zahlen ab Spalte ${k} bis zum Ende zusammen.`)] }), " Pfade.")],
      `Welche Anzahlen von ${face} gehören zu „mindestens ${k}-mal“? Welche Zahlen der Zeile ${n} sind das?`,
      "Welche Zahlen der Zeile musst du zusammenzählen?",
      `Spalten ${k} bis ${n} addieren: ${Array.from({ length: n - k + 1 }, (_, i) => binom(n, k + i)).join(" + ")} = ${atLeast}.`,
    );
  } else {
    const atMost = Array.from({ length: k + 1 }, (_, i) => binom(n, i)).reduce((p, q) => p + q, 0);
    stepK = st(
      `Wie groß ist die Wahrscheinlichkeit für höchstens ${k}-mal ${face}?`,
      [text(`P(höchstens ${k}-mal ${face}) = `, fgap(fr(atMost, total), wfs(wf([paths, total], `Das ist die Wahrscheinlichkeit für genau ${k}-mal. „Höchstens“ heißt auch weniger.`))))],
      `Welche Anzahlen von ${face} gehören zu „höchstens ${k}-mal“? Welche Zahlen der Zeile ${n} sind das?`,
      "Welche Zahlen der Zeile musst du zusammenzählen, und durch welche Zahl teilst du dann?",
      `${Array.from({ length: k + 1 }, (_, i) => binom(n, i)).join(" + ")} = ${atMost} günstige Pfade.; P = ${atMost}/${total}${ft(fr(atMost, total)) === `${atMost}/${total}` ? "" : ` = ${ft(fr(atMost, total))}`}.`,
    );
  }
  return { intro, steps: level === 1 ? [step1, step2, stepK, step3, step4] : [step1, step2, step3, stepK, step4] };
}

export const k8Knobel6Blocks: BlockDef[] = [
  block("knobel-zuf-wege", ALL, wege),
  block("knobel-zuf-mindestens", ALL, mindestens),
  block("knobel-zuf-fair", ALL, fair),
  block("knobel-zuf-pascal", ALL, pascal),
];
