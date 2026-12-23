// Klasse 6 · Kapitel 6 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Winkeln und Vierecken.
// Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, sum, family). Begründungen sind
// eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, FigureItem, Inline, Level, NumberGap, Pt, Rng, Step } from "../types";
import { type Draft, fmt, mk as mk0, pick, randInt, retry, sample, shuffle, step, table, text } from "./util-f7-k3a";
import { choiceM, multiChoiceM, num } from "./util-f7-k3b";
import { arcMark, figure, pt, seg } from "./util-f6-k3";

/** Auswahl ohne Wertung: erst vermuten, dann prüfen */
const guess = (question: string, options: string[], answer: number): Step =>
  step(`Vermute zuerst: ${question}`, [{ t: "choice", options, answer: [answer], free: true }],
    "Hier zählt deine Vermutung. Du prüfst sie gleich.", "Im nächsten Schritt siehst du, was stimmt.");

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });
const ALL: Level[] = [1, 2, 3];
const sumOf = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);
const deg = (v: number) => `${fmt(v)}°`;

/** Fehlerhinweis mit eigenem „So kommst du weiter“ (sonst setzt die App einen allgemeinen Satz) */
const mk = (value: number, message: string, next = "Lies die Aufgabe noch einmal und rechne Schritt für Schritt nach.") => ({ ...mk0(value, message), why: message, next });

/** Winkellücke (Grad) */
const agap = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => num(answer, { width: 3, ...extra });


const NECK: Record<number, string> = { 3: "Dreieck", 4: "Viereck", 5: "Fünfeck", 6: "Sechseck", 7: "Siebeneck", 8: "Achteck", 9: "Neuneck", 10: "Zehneck", 11: "Elfeck", 12: "Zwölfeck" };
const neck = (n: number) => NECK[n] ?? `${n}-Eck`;

// ===========================================================================
// knobel-zwei-moeglichkeiten: Das gleichschenklige Dreieck, beide Fälle

function triSketch(alpha: number): Content {
  const b = Math.min(10, Math.max(4, 10 * Math.tan((alpha / 2) * Math.PI / 180)));
  const h = b / 2 / Math.tan((alpha / 2) * Math.PI / 180);
  const C: Pt = [0, 0];
  const A: Pt = [-b / 2, h];
  const B: Pt = [b / 2, h];
  const items: FigureItem[] = [
    seg(C, A, { ticks: 1 }), seg(C, B, { ticks: 1 }), seg(A, B),
    arcMark(C, A, B, "α", { r: 1.2 }),
    arcMark(A, C, B, "β", { r: 1.2 }),
    arcMark(B, A, C, "β", { r: 1.2 }),
  ];
  return figure(items, { margin: 1.6 });
}

const EVEN_SPITZ = [20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80, 82, 84, 86, 88];

function zweiMoeglichkeiten(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // Winkel nur über Beziehungen: in gleichen Teilen denken statt nur von 180° abziehen
    const k = pick(rng, [2, 4, 7]);
    const top = 180 / (2 * k + 1);
    const m = pick(rng, [2, 3, 4, 7, 10]);
    const base = 180 / (m + 2);
    const d = 3 * randInt(rng, 5, 16);
    const top3 = (180 - 2 * d) / 3;
    const pairStep = (instruction: string, alpha: number, beta: number, wrong: { v: number; m: string }[], hint: string, hintRetry: string, explanation: string): Step => ({
      ...step(instruction, [text("Der Winkel an der Spitze ist ", agap(alpha, { mistakes: wrong.filter((w) => Number.isInteger(w.v) && w.v !== alpha).map((w) => mk(w.v, w.m)) }), "°."), text("Jeder Basiswinkel ist ", agap(beta), "°.")], hint, explanation),
      hintRetry,
    });
    return {
      intro: [text("In einem gleichschenkligen Dreieck liegt der Winkel α an der Spitze. Die beiden Basiswinkel β sind gleich groß. Kein Winkel ist angegeben, nur wie sie zusammenhängen."), triSketch(50)],
      steps: [
        pairStep(`Jeder Basiswinkel ist ${k}-mal so groß wie der Winkel an der Spitze. Wie groß sind die Winkel?`, top, k * top,
          [{ v: 180 / (k + 1), m: "Es gibt zwei Basiswinkel. Zähle beide mit." }],
          "Nimm den Winkel an der Spitze als 1 Teil. Wie viele Teile hat das ganze Dreieck?",
          `Die Spitze ist 1 Teil, jeder Basiswinkel ${k} Teile. Wie viele Teile sind das zusammen?`,
          `Spitze 1 Teil, Basiswinkel je ${k} Teile, zusammen ${2 * k + 1} Teile.; 1 Teil ist 180° : ${2 * k + 1} = ${deg(top)}.; Jeder Basiswinkel ist ${k} · ${deg(top)} = ${deg(k * top)}.`),
        pairStep(`Anderes Dreieck: Der Winkel an der Spitze ist ${m}-mal so groß wie ein Basiswinkel. Wie groß sind die Winkel?`, m * base, base,
          [{ v: (m * 180) / (2 * m + 1), m: "Jetzt ist die Spitze der große Winkel. Welcher Winkel ist 1 Teil?" }],
          "Welcher Winkel ist diesmal 1 Teil? Wie viele Teile gibt es zusammen?",
          `Jeder Basiswinkel ist 1 Teil, die Spitze ${m} Teile. Zähle alle drei Winkel.`,
          `Basiswinkel je 1 Teil, Spitze ${m} Teile, zusammen ${m + 2} Teile.; 1 Teil ist 180° : ${m + 2} = ${deg(base)}.; Die Spitze ist ${m} · ${deg(base)} = ${deg(m * base)}.`),
        pairStep(`Drittes Dreieck: Jeder Basiswinkel ist um ${deg(d)} größer als der Winkel an der Spitze. Wie groß sind die Winkel?`, top3, top3 + d,
          [{ v: 60 - d / 3, m: "Beide Basiswinkel sind um so viel größer. Ziehe den Unterschied zweimal ab." }, { v: 180 - 2 * d, m: "Das sind noch drei gleich große Winkel zusammen. Teile gerecht auf." }],
          "Stell dir vor, du machst beide Basiswinkel so klein wie die Spitze. Wie viel Grad bleiben?",
          "Danach sind alle drei Winkel gleich groß. Die Summe ist aber kleiner als 180°.",
          `Ziehe bei beiden Basiswinkeln ${deg(d)} ab: 180° − 2 · ${deg(d)} = ${deg(180 - 2 * d)}.; Jetzt sind drei Winkel gleich, die Spitze ist ${deg(180 - 2 * d)} : 3 = ${deg(top3)}.; Jeder Basiswinkel ist ${deg(top3)} + ${deg(d)} = ${deg(top3 + d)}.`),
      ],
    };
  }
  /** wie viele verschiedene gleichschenklige Dreiecke gibt es mit diesem Winkel? */
  const count = (a: number) => (a === 60 || a >= 90 ? 1 : 2);
  const countGap = (a: number): NumberGap => num(count(a), { width: 2, mistakes: [count(a) === 2 ? mk(1, "Probiere beide Stellen aus: Kann der Winkel auch an der Basis liegen?") : mk(2, a === 60 ? "Rechne beide Fälle aus. Sehen die Dreiecke wirklich verschieden aus?" : "Kann ein Dreieck zwei solche Winkel an der Basis haben?")] });
  /** die Dreiecke als Paare der beiden anderen Winkel, kleinerer zuerst */
  const triangles = (a: number): Pt[] => {
    const beta = (180 - a) / 2;
    const other = 180 - 2 * a;
    return [[beta, beta], [Math.min(a, other), Math.max(a, other)]];
  };
  const listStep = (a: number): Step => {
    const two = count(a) === 2;
    const pairs = two ? triangles(a) : triangles(a).slice(0, 1);
    const set: Content = {
      t: "solset", pairs: true, fields: pairs.length, noEmpty: true, allLabel: false, signed: false, lead: two ? "Dreiecke:" : "Dreieck:",
      answer: pairs, accept: pairs.map(([x, y]) => `x = ${x} and y = ${y}`).join(" or "),
    } as Content;
    const base = `Liegt ${deg(a)} an der Spitze, haben die Basiswinkel je ${deg((180 - a) / 2)}.`;
    return {
      ...step(two ? `Gib für das Dreieck mit ${deg(a)} beide Möglichkeiten an. Schreibe jeweils die zwei anderen Winkel, den kleineren zuerst.`
        : `Welche zwei Winkel hat das Dreieck außer ${deg(a)}? Schreibe den kleineren zuerst.`, [set],
        `Lege ${deg(a)} einmal an die Spitze und einmal an die Basis.`,
        two ? `${base}; Liegt ${deg(a)} an der Basis, ist der andere Basiswinkel auch ${deg(a)}, und die Spitze hat ${deg(180 - 2 * a)}.`
          : a === 60 ? `${base}; An der Basis kommt dasselbe Dreieck heraus.` : `${base}; An der Basis geht ${deg(a)} nicht, zwei solche Winkel wären schon zu viel.`),
      hintRetry: two ? `Liegt ${deg(a)} an der Basis, dann gibt es noch einen zweiten Winkel mit ${deg(a)}. Was bleibt für die Spitze?`
        : `Wenn ${deg(a)} an der Spitze liegt: Was bleibt von 180° für die beiden Basiswinkel?`,
    };
  };
  const alpha = pick(rng, EVEN_SPITZ);
  if (level === 2) {
    // manchmal gibt es nur ein Dreieck, sonst wäre nichts zu entscheiden
    const given = rng() < 0.4 ? pick(rng, [60, 90, 96, 100, 104, 110, 120]) : alpha;
    return {
      intro: [text(`Ein gleichschenkliges Dreieck hat einen Winkel von ${deg(given)}. Mehr ist nicht bekannt.`)],
      steps: [
        step("Wie viele verschiedene Dreiecke können das sein?", [text("Anzahl der verschiedenen Dreiecke: ", countGap(given))],
          "Wo kann der bekannte Winkel in einem gleichschenkligen Dreieck liegen?",
          count(given) === 2 ? "Der Winkel kann an der Spitze oder an der Basis liegen.; Beide Fälle ergeben verschiedene Dreiecke, also 2."
            : given === 60 ? "Der Winkel kann an der Spitze oder an der Basis liegen.; Beide Male haben alle Winkel 60°, es ist also 1 Dreieck."
              : `An der Basis müsste ${deg(given)} zweimal vorkommen, das geht nicht.; Der Winkel liegt an der Spitze, also gibt es 1 Dreieck.`),
        listStep(given),
      ],
    };
  }
  // Stufe 3: für welchen Winkel gibt es nur ein Dreieck?
  const special = pick(rng, [60, 90, 96, 100, 104, 110, 120]);
  const order = shuffle(rng, [alpha, special]);
  return {
    intro: [text(`Von zwei gleichschenkligen Dreiecken kennt man nur je einen Winkel: ${deg(order[0])} beim ersten und ${deg(order[1])} beim zweiten.`)],
    steps: [
      step("Wie viele verschiedene Dreiecke sind jeweils möglich?",
        order.map((a) => text(`Mit ${deg(a)}: `, countGap(a), " Möglichkeiten.")),
        "Prüfe bei jedem Winkel beide Stellen: Spitze und Basis. Geht jede?",
        order.map((a) => `Mit ${deg(a)} gibt es ${count(a)} ${count(a) === 1 ? "Dreieck" : "Dreiecke"}`).join(".; ") + `.; ${special === 60 ? "Bei 60° sehen beide Fälle gleich aus: alle Winkel sind 60°." : `${deg(special)} kann nicht zweimal an der Basis liegen, das wären schon mindestens 180°.`}`),
      listStep(alpha),
      step("Ein Winkel soll an der Basis eines gleichschenkligen Dreiecks liegen. Ab welcher Größe geht das nicht mehr?",
        [text("Ab ", agap(90, { mistakes: [mk(180, "Zwei Basiswinkel sind gleich groß. Wie groß darf dann jeder höchstens sein?"), mk(60, "Ein Basiswinkel von 70° geht noch. Probiere es aus.")] }), "° geht es nicht mehr.")],
        "Zwei Basiswinkel sind gleich groß, und die Spitze braucht auch noch Platz.",
        "Zwei Winkel von 90° ergeben schon 180°.; Für die Spitze bliebe nichts übrig."),
    ],
  };
}

// ===========================================================================
// knobel-vieleck-winkelsumme: Welche Winkelsummen gibt es?

/** Vieleck mit n Ecken (Kreis mit Radius r um [0, 0]); diagonals = von der ersten Ecke aus */
function polygonPicture(n: number, diagonals: boolean): Content {
  const pts = Array.from({ length: n }, (_, i): Pt => [3.5 * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n), 3.5 * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / n)]);
  const items: FigureItem[] = [{ k: "polygon", points: pts, fill: true }];
  if (diagonals) for (let i = 2; i < n - 1; i++) items.push(seg(pts[0], pts[i], { dashed: true, color: "coral" }));
  return figure(items, { margin: 0.5, grid: false });
}

/** Rechteck, von dem eine Ecke abgeschnitten ist */
const cutPicture = (): Content => figure([
  { k: "polygon", points: [[0, 0], [6, 0], [8, 2], [8, 5], [0, 5]], fill: true },
  seg([6, 0], [8, 0], { dashed: true, color: "muted" }), seg([8, 0], [8, 2], { dashed: true, color: "muted" }),
  seg([6, 0], [8, 2], { color: "coral" }),
], { margin: 0.5, grid: false });

function vieleck(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const cuts = randInt(rng, 3, 8);
    const big = pick(rng, [7, 8, 9, 10]);
    const sum = (big - 2) * 180;
    const rows: (string | Inline | Inline[])[][] = [
      ["Viereck", "2", "360°"],
      ["Fünfeck", num(3, { width: 2, mistakes: [mk(5, "Es entstehen weniger Dreiecke, als es Ecken gibt. Zeichne ein Fünfeck und zähle.")] }), [num(540, { width: 4, mistakes: [mk(900, "Es sind nicht 5 Dreiecke.")] }), "°"]],
      [[num(big, { width: 2, mistakes: [mk(big - 2, "Das ist die Zahl der Dreiecke. Ein Vieleck hat zwei Ecken mehr.")] }), "-Eck"], num(big - 2, { width: 2, mistakes: [mk(sum / 360, "Ein Dreieck hat 180°, nicht 360°.")].filter((m) => m.value !== big - 2) }), `${fmt(sum)}°`],
    ];
    return {
      intro: [text("Ein Viereck hat die Winkelsumme 360°, denn eine Diagonale zerlegt es in zwei Dreiecke."), cutPicture()],
      steps: [
        guess("Von einem Viereck wird eine Ecke abgeschnitten, so wie im Bild. Was passiert mit der Winkelsumme?", ["Sie wird kleiner", "Sie bleibt gleich", "Sie wird größer"], 2),
        { ...step("Prüfe mit Vielecken: Von einer Ecke aus in Dreiecke zerlegen. Fülle die Tabelle aus, in der letzten Zeile rückwärts.", [polygonPicture(5, false), table(["Vieleck", "Zahl der Dreiecke", "Winkelsumme"], rows)],
          "Zeichne von einer Ecke aus alle Diagonalen und zähle die Dreiecke.",
          `Von einer Ecke aus entstehen 3 Dreiecke beim Fünfeck.; ${fmt(sum)}° : 180° = ${big - 2} Dreiecke, das ist ein ${neck(big)}.`),
          hintRetry: "Mit jeder Ecke mehr kommt ein Dreieck dazu. Wie viele sind es dann?" },
        step(`Nach dem Abschneiden hat das Viereck 5 Ecken. Jetzt werden nacheinander noch ${cuts} weitere Ecken abgeschnitten. Wie groß ist die Winkelsumme am Ende?`,
          [text("Die Winkelsumme ist ", num((5 + cuts - 2) * 180, { width: 4, mistakes: [mk(cuts * 180 + 360, "Rechne auch die erste abgeschnittene Ecke mit."), mk(540, "Mit jeder weiteren abgeschnittenen Ecke kommt eine Ecke dazu.")].filter((m) => m.value !== (5 + cuts - 2) * 180) }), "°.")],
          "Wie verändert jeder Schnitt die Zahl der Ecken?",
          `Jeder Schnitt macht aus einer Ecke zwei, also eine Ecke mehr.; Am Ende sind es ${5 + cuts} Ecken und ${3 + cuts} Dreiecke, zusammen ${deg((3 + cuts) * 180)}.`),
      ],
    };
  }
  /** Auswahlfreie Mehrfachlösung: alle Zahlen eintragen */
  const allOf = (answer: number[], lead: string): Content => ({ t: "solset", fields: answer.length, noEmpty: true, allLabel: false, signed: false, lead, answer } as Content);
  if (level === 2) {
    const n = pick(rng, [6, 7, 8, 9]);
    const good = sample(rng, [5, 6, 7, 8, 9, 10, 11, 12], 1)[0];
    const target = good * 180;
    const k = good + 2;
    const threeSums = (m: number) => [(m - 3) * 180, (m - 2) * 180, (m - 1) * 180];
    const rest = "Du schneidest mit einem geraden Schnitt eine Ecke ab. Der Schnitt darf auch genau durch andere Ecken gehen.";
    return {
      intro: [text("Jedes Vieleck lässt sich von einer Ecke aus in Dreiecke zerlegen. Jedes Dreieck hat die Winkelsumme 180°. So sieht ein Schnitt zum Beispiel aus:"), cutPicture()],
      steps: [
        { ...step(`Nimm ein Rechteck. ${rest} Welche Winkelsummen kann das große Reststück haben? Finde alle drei.`, [allOf(threeSums(4), "Winkelsummen:")],
          "Der Schnitt kann durch keine, durch eine oder durch zwei Ecken gehen. Zeichne alle drei Fälle und zähle die Ecken vom Rest.",
          "Durch zwei Ecken bleibt ein Dreieck: 180°.; Durch eine Ecke bleibt ein Viereck: 360°.; Durch keine Ecke bleibt ein Fünfeck: 540°."),
          hintRetry: "Geht der Schnitt durch die beiden Nachbarecken, ist das Reststück besonders klein. Was passiert, wenn er nur durch eine davon geht?" },
        { ...step(`Jetzt ein ${neck(n)}, derselbe Schnitt. Welche drei Winkelsummen kann das Reststück haben?`, [allOf(threeSums(n), "Winkelsummen:")],
          "Wie viele Ecken hat das Reststück in den drei Fällen? Vergleiche mit dem Rechteck.",
          `Das Reststück hat ${n - 1}, ${n} oder ${n + 1} Ecken.; Die Winkelsummen sind ${threeSums(n).map(deg).join(", ")}.`),
          hintRetry: `Das Reststück hat eine Ecke weniger, gleich viele oder eine Ecke mehr als das ${neck(n)}.` },
        step(`Ein Vieleck hat die Winkelsumme ${fmt(target)}°. Wie viele Ecken hat es?`,
          [text("Es hat ", num(k, { width: 2, mistakes: [mk(k - 2, "Das ist die Zahl der Dreiecke. Ein Vieleck hat zwei Ecken mehr.")] }), " Ecken.")],
          "Wie viele Dreiecke sind es? Vergleiche beim Rechteck Ecken und Dreiecke.",
          `${fmt(target)}° : 180° = ${good} Dreiecke.; Ein Vieleck hat zwei Ecken mehr als Dreiecke, also ${k} Ecken.`),
      ],
    };
  }
  // Stufe 3: welche regelmäßigen Vielecke haben einen Innenwinkel in diesem Bereich?
  const range = pick(rng, [
    { lo: 100, hi: 140, ns: [5, 6, 8] }, { lo: 130, hi: 150, ns: [8, 9, 10] }, { lo: 140, hi: 160, ns: [10, 12, 15] }, { lo: 150, hi: 165, ns: [15, 18, 20] },
    { lo: 160, hi: 170, ns: [20, 24, 30] }, { lo: 165, hi: 172, ns: [30, 36, 40] }, { lo: 171, hi: 176, ns: [45, 60, 72] },
  ]);
  const target = pick(rng, [135, 140, 144, 150, 156, 160, 162, 165, 168, 170, 171, 172].filter((w) => !range.ns.includes(360 / (180 - w))));
  const k = 360 / (180 - target);
  return {
    intro: [text("Ein regelmäßiges Vieleck hat lauter gleiche Innenwinkel. Stell dir vor, du läufst außen einmal herum. An jeder Ecke drehst du dich um 180° minus Innenwinkel.")],
    steps: [
      { ...step(`Der Innenwinkel ist eine ganze Zahl, größer als ${range.lo}° und kleiner als ${range.hi}°. Wie viele Ecken kann das regelmäßige Vieleck haben? Finde alle drei.`, [allOf(range.ns, "Eckenzahlen:")],
        "Nach einer ganzen Runde hast du dich um 360° gedreht. Welche Drehungen passen glatt in 360°?",
        `Die Drehung liegt zwischen ${180 - range.hi}° und ${180 - range.lo}°.; ` + range.ns.map((m) => `360° : ${360 / m}° = ${m} Ecken`).join(".; ") + "."),
        hintRetry: `Die Drehung an einer Ecke ist größer als ${180 - range.hi}° und kleiner als ${180 - range.lo}°. Probiere jede ganze Zahl dazwischen.` },
      step(`Ein regelmäßiges Vieleck hat Innenwinkel von ${target}°. Wie viele Ecken hat es?`,
        [text("Es hat ", num(k, { width: 3, mistakes: [mk(180 - target, "Das ist die Drehung an einer Ecke. Wie oft passt sie in 360°?")].filter((m) => m.value !== k) }), " Ecken.")],
        "Wie groß ist die Drehung an jeder Ecke?",
        `An jeder Ecke drehst du dich um ${180 - target}°.; 360° : ${180 - target}° = ${k} Ecken.`),
    ],
  };
}

// ===========================================================================
// knobel-acht-winkel: Ein Käfer läuft im Zickzack zwischen zwei Parallelen

/** g oben, h unten; der Weg knickt ein- oder zweimal. Die Zeichnung ist schematisch (nicht maßstäblich). */
function zigzag(kinks: 1 | 2, labels: { a: string; b: string; g1: string; g2?: string }): Content {
  const h = 9;
  const P: Pt = [0, 0];
  const K1: Pt = [4.5, kinks === 1 ? 4.5 : 3];
  const K2: Pt = [1.5, 6];
  const Q: Pt = kinks === 1 ? [1, h] : [5.5, h];
  const way = kinks === 1 ? [P, K1, Q] : [P, K1, K2, Q];
  const items: FigureItem[] = [
    seg([-3, 0], [9, 0], { label: "g", parallel: 1 }), seg([-3, h], [9, h], { label: "h", parallel: 1 }),
    ...way.slice(1).map((pnt, i) => seg(way[i], pnt, { color: "accent" })),
    arcMark(P, [2, 0], K1, labels.a, { r: 1.4 }),
    arcMark(Q, kinks === 1 ? [Q[0] + 2, h] : [Q[0] - 2, h], way[way.length - 2], labels.b, { r: 1.4 }),
    arcMark(K1, P, way[2], labels.g1, { r: 1.2 }),
    ...(kinks === 2 ? [arcMark(K2, K1, Q, labels.g2!, { r: 1.2 })] : []),
  ];
  return figure(items, { margin: 1.2, grid: false });
}

function achtWinkel(level: Level, rng: Rng): Draft {
  const step5 = (lo: number, hi: number) => 5 * randInt(rng, lo / 5, hi / 5);
  const intro = text("Ein Käfer läuft im Zickzack von der Geraden g zur Geraden h. Die beiden Geraden sind parallel. Die Zeichnung ist nicht maßstäblich.");
  const hint = "Zeichne durch den Knickpunkt eine dritte Parallele. Welche Winkel wandern dorthin?";
  if (level === 1) {
    const { a, b } = retry(() => { const a = step5(25, 65), b = step5(25, 65); return a !== b && a + b !== 90 ? { a, b } : null; });
    const g = a + b;
    return {
      intro: [intro],
      steps: [
        { ...guess("Wie hängt der Knickwinkel mit den beiden Winkeln an den Geraden zusammen?", ["Er ist ihre Summe", "Er ist ihr Unterschied", "Er ist immer 90°", "Er ist ihr Mittelwert"], 0) },
        { ...step("Wie groß ist der Knickwinkel γ?", [zigzag(1, { a: `${a}°`, b: `${b}°`, g1: "γ" }), text("γ = ", agap(g, { mistakes: [mk(180 - g, "Das ist der Winkel, der γ auf 180° ergänzt. Gefragt ist der Knickwinkel selbst."), mk(Math.abs(a - b), "Die beiden Winkel liegen auf verschiedenen Seiten der neuen Parallele. Was folgt daraus?")] }), "°")],
          hint, `Die Parallele durch den Knick teilt γ in zwei Teile.; Beide Teile sind Wechselwinkel, sie sind ${deg(a)} und ${deg(b)} groß.; γ = ${deg(a)} + ${deg(b)} = ${deg(g)}.`),
          hintRetry: "Die neue Parallele teilt den Knickwinkel in zwei Teile. Wie groß ist der obere, wie groß der untere?" },
        step("Warum ist das so? Welche Begründung stimmt?", [choiceM(rng,
          "Die Parallele durch den Knick teilt γ in zwei Wechselwinkel.",
          ["Der Knickwinkel und die beiden anderen Winkel sind Nebenwinkel.", "Die drei Winkel bilden immer ein Dreieck mit der Summe 180°.", "Die beiden Winkel an g und h sind Stufenwinkel und gleich groß."],
          (o) => o.startsWith("Der Knickwinkel") ? "Nebenwinkel liegen am selben Punkt. Liegen diese Winkel dort?" : o.startsWith("Die drei") ? "Die drei Winkel liegen an drei verschiedenen Punkten und bilden kein Dreieck." : "Stufenwinkel wären gleich groß. Hier sind die Winkel verschieden.", 4)],
          "Was hast du beim Zeichnen der dritten Parallele gesehen?", "Eine Parallele durch den Knick erzeugt an beiden Seiten Wechselwinkel.; Zusammen ergeben sie γ."),
      ],
    };
  }
  if (level === 2) {
    const { a, b } = retry(() => { const a = step5(25, 60), b = step5(25, 60); return a !== b && a + b !== 90 ? { a, b } : null; });
    const g = a + b;
    const g2 = 2 * step5(20, 70);
    return {
      intro: [intro],
      steps: [
        { ...step("Wie groß ist β?", [zigzag(1, { a: `${a}°`, b: "β", g1: `${g}°` }), text("β = ", agap(b, { mistakes: [mk(180 - g, "Die Winkel liegen nicht in einem Dreieck. Denk an eine Parallele durch den Knick."), mk(g + a, "Der Knickwinkel besteht aus zwei Teilen. β ist nur einer davon.")].filter((m) => m.value !== b) }), "°")],
          hint, `Die Parallele durch den Knick teilt ${deg(g)} in ${deg(a)} und β.; β = ${deg(g)} − ${deg(a)} = ${deg(b)}.`),
          hintRetry: "Ein Teil des Knickwinkels ist ein Wechselwinkel zum Winkel oben. Wie groß ist der andere Teil?" },
        step(`Ein anderer Käfer knickt um ${g2}° und läuft unter gleichen Winkeln an g und h. Wie groß sind die beiden Winkel?`,
          [text("Jeder Winkel ist ", agap(g2 / 2, { mistakes: [mk(180 - g2, "Die Winkel liegen nicht in einem Dreieck. Denk an die Parallele durch den Knick."), mk(g2, "Der Knickwinkel wird auf beide Winkel aufgeteilt.")].filter((m) => m.value !== g2 / 2) }), "° groß.")],
          "Wie teilt sich der Knickwinkel auf, wenn beide Winkel gleich groß sind?",
          `Der Knickwinkel ist die Summe beider Winkel.; Jeder ist ${deg(g2)} : 2 = ${deg(g2 / 2)}.`),
      ],
    };
  }
  const { a, b, g1, g2 } = retry(() => {
    const a = step5(25, 55), t = step5(30, 65), b = step5(25, 55);
    const g1 = a + t, g2 = t + b;
    const four = [a, g1, g2, b];
    if (a === b || g1 === g2 || sumOf(four) === 360) return null;
    return { a, b, g1, g2 };
  });
  return {
    intro: [text("Ein Käfer läuft im Zickzack von der Geraden g zur Geraden h und knickt zweimal. Die beiden Geraden sind parallel. Die Zeichnung ist nicht maßstäblich.")],
    steps: [
      { ...step("Wie groß ist der zweite Knickwinkel δ?", [zigzag(2, { a: "α", b: "β", g1: "γ", g2: "δ" }), text(`α = ${a}°, β = ${b}°, γ = ${g1}°`), text("δ = ", agap(g2, { mistakes: [mk(g1 - a, "Das ist erst der schräge Teil zwischen den Knicken. Was kommt bei δ noch dazu?"), mk(b, "β ist nur ein Teil von δ.")].filter((m) => m.value !== g2) }), "°")],
        "Zeichne durch beide Knickpunkte je eine weitere Parallele. Jeder Knickwinkel zerfällt in zwei Teile.",
        `Die erste Parallele teilt γ = ${deg(g1)} in ${deg(a)} und ${deg(g1 - a)}.; ${deg(g1 - a)} wandert als Wechselwinkel zum zweiten Knick.; δ = ${deg(g1 - a)} + ${deg(b)} = ${deg(g2)}.`),
        hintRetry: `Wie groß ist der untere Teil des ersten Knickwinkels? Er taucht am zweiten Knick wieder auf.` },
      step("Vergleiche alle vier Winkel im Bild. Welche Gleichung gilt bei jedem solchen Zickzack?", [choiceM(rng, "α + δ = β + γ",
        ["α + β = γ + δ", "α + γ = β + δ", "α + β + γ + δ = 360°"],
        () => `Setze die vier Winkel ein: α = ${a}°, β = ${b}°, γ = ${g1}°, δ = ${g2}°.`, 4)],
        "Lies α, β, γ und δ im Bild ab. Setze die Zahlen in jede Gleichung ein.",
        `Hier ist α = ${a}°, β = ${b}°, γ = ${g1}° und δ = ${g2}°.; ${a}° + ${g2}° = ${b}° + ${g1}°.`),
    ],
  };
}

// ===========================================================================
// knobel-viereck-steckbrief: Vierecke bauen (vierte Ecke D im Gitter setzen)

const GRID = 8;
type V = [number, number];
const sub2 = (p: Pt, q: Pt): V => [p[0] - q[0], p[1] - q[1]];
const crs = (u: V, v: V) => u[0] * v[1] - u[1] * v[0];
const dot2 = (u: V, v: V) => u[0] * v[0] + u[1] * v[1];
const len2 = (p: Pt, q: Pt) => dot2(sub2(p, q), sub2(p, q));

interface Quad { convex: boolean; rect: boolean; rhombus: boolean; square: boolean; para: boolean; kite: boolean; isoTrap: boolean; diagEq: boolean; diagPerp: boolean }
function quad(A: Pt, B: Pt, C: Pt, D: Pt): Quad {
  const P = [A, B, C, D];
  const turns = P.map((p, i) => crs(sub2(P[(i + 1) % 4], p), sub2(P[(i + 2) % 4], P[(i + 1) % 4])));
  const convex = turns.every((t) => t > 0) || turns.every((t) => t < 0);
  const s = P.map((p, i) => len2(p, P[(i + 1) % 4]));
  const rect = [0, 1, 2, 3].every((i) => dot2(sub2(P[(i + 3) % 4], P[i]), sub2(P[(i + 1) % 4], P[i])) === 0);
  const rhombus = s.every((v) => v === s[0]);
  const parAB = crs(sub2(B, A), sub2(C, D)) === 0;
  const parBC = crs(sub2(C, B), sub2(D, A)) === 0;
  const diagEq = len2(A, C) === len2(B, D);
  return {
    convex, rect, rhombus, square: rect && rhombus, para: parAB && parBC,
    kite: (s[0] === s[3] && s[1] === s[2]) || (s[0] === s[1] && s[2] === s[3]),
    isoTrap: (parAB || parBC) && diagEq, diagEq, diagPerp: dot2(sub2(C, A), sub2(D, B)) === 0,
  };
}

/** alle Gitterpunkte D, mit denen ABCD konvex ist und die Eigenschaft hat */
function fourth(A: Pt, B: Pt, C: Pt, test: (q: Quad) => boolean): Pt[] {
  const out: Pt[] = [];
  for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) {
    const D: Pt = [x, y];
    if ([A, B, C].some((p) => p[0] === x && p[1] === y)) continue;
    const q = quad(A, B, C, D);
    if (q.convex && test(q)) out.push(D);
  }
  return out;
}

function buildStep(instruction: string, [A, B, C]: Pt[], solutions: Pt[], hint: string, hintRetry: string, explanation: string): Step {
  const [answer, ...accept] = solutions;
  const content: Content = {
    t: "grid", cols: GRID, rows: GRID,
    lines: [{ from: A, to: B }, { from: B, to: C }],
    points: [{ at: A, label: "A" }, { at: B, label: "B" }, { at: C, label: "C" }],
    place: [{ gap: "gridpoint", label: "D", answer, ...(accept.length ? { accept } : {}) }],
  };
  return { ...step(instruction, [content], hint, explanation), hintRetry };
}

/** drehen und spiegeln, damit die Aufgaben nicht immer gleich liegen */
const turnBy = (rng: Rng) => {
  const swap = rng() < 0.5, fx = rng() < 0.5, fy = rng() < 0.5;
  return ([x, y]: Pt): Pt => {
    const [a, b] = swap ? [y, x] : [x, y];
    return [fx ? GRID - a : a, fy ? GRID - b : b];
  };
};
const onGrid = (p: Pt) => p[0] >= 0 && p[1] >= 0 && p[0] <= GRID && p[1] <= GRID;

const yesNo = (rng: Rng, question: string, right: string, wrong: string[], message: string, hint: string, explanation: string): Step =>
  step(question, [choiceM(rng, right, wrong, () => message, wrong.length + 1)], hint, explanation);

function viereckSteckbrief(level: Level, rng: Rng): Draft {
  const intro = text("Setze die vierte Ecke D auf einen Gitterpunkt. Das Viereck ABCD soll keine Delle haben. Denk daran: Ein Quadrat ist auch ein Rechteck, eine Raute und ein Drachen.");
  if (level === 1) {
    const t = turnBy(rng);
    const { pts, kite, rhomb } = retry(() => {
      const w = randInt(rng, 1, 3), h = randInt(rng, 1, 3), m = randInt(rng, h, GRID - h - 1);
      const pts = ([[4 - w, m], [4, m - h], [4 + w, m]] as Pt[]).map(t);
      const [A, B, C] = pts;
      const kite = fourth(A, B, C, (q) => q.kite && !q.rhombus);
      const rhomb = fourth(A, B, C, (q) => q.rhombus);
      return pts.every(onGrid) && w !== h && kite.length >= 2 && rhomb.length === 1 ? { pts, kite, rhomb } : null;
    });
    return {
      intro: [intro],
      steps: [
        buildStep("Setze D so, dass ABCD ein Drachen ist, aber keine Raute. Es gibt mehrere Lösungen.", pts, kite,
          "Ein Drachen hat eine Spiegelachse durch zwei Ecken. Welche Ecken liegen auf der Achse?",
          "A und C sind Spiegelbilder. Wo darf D dann liegen?", "D liegt auf der Spiegelachse durch B.; Die Seiten bei D dürfen nicht so lang sein wie die bei B, sonst wäre es eine Raute."),
        buildStep("Setze D jetzt so, dass ABCD eine Raute ist.", pts, rhomb,
          "Eine Raute hat vier gleich lange Seiten. Wie lang sind die Seiten AB und BC?",
          "Spiegle B an der Geraden durch A und C.", "D ist das Spiegelbild von B an AC.; Dann sind alle vier Seiten gleich lang."),
        yesNo(rng, "Ist deine Raute auch ein Drachen?", "Ja, sie hat zwei Paare gleich langer Nachbarseiten.", ["Nein, ein Drachen darf nicht lauter gleiche Seiten haben.", "Nein, ein Drachen hat nur eine Spiegelachse."], "Ein Drachen braucht zwei Paare gleich langer Nachbarseiten. Verboten ist nicht, dass alle gleich sind.", "Was verlangt man von einem Drachen? Erfüllt deine Raute das?", "Eine Raute erfüllt alles, was ein Drachen braucht.; Darum ist jede Raute auch ein Drachen."),
      ],
    };
  }
  if (level === 2) {
    const random = (): Pt => [randInt(rng, 0, GRID), randInt(rng, 0, GRID)];
    const one = retry(() => {
      const pts = [random(), random(), random()];
      const [A, B, C] = pts;
      if (crs(sub2(B, A), sub2(C, B)) === 0 || len2(A, B) < 5 || len2(B, C) < 5) return null;
      const sol = fourth(A, B, C, (q) => q.diagEq && !q.rect && !q.isoTrap && !q.kite);
      return sol.length >= 2 ? { pts, sol } : null;
    });
    const t = turnBy(rng);
    const two = retry(() => {
      // gleichschenkliges Trapez: D ist das Spiegelbild von C an der Mittelsenkrechten von AB
      const w = randInt(rng, 2, 4), v = randInt(rng, 1, 3), h = randInt(rng, 2, 5), y = randInt(rng, 0, GRID - h);
      const pts = ([[4 - w, y + h], [4 + w, y + h], [4 + v, y]] as Pt[]).map(t);
      const [A, B, C] = pts;
      const sol = fourth(A, B, C, (q) => q.isoTrap && !q.rect);
      return v !== w && pts.every(onGrid) && sol.length >= 1 ? { pts, sol } : null;
    });
    return {
      intro: [intro],
      steps: [
        buildStep("Setze D so, dass die Diagonalen AC und BD gleich lang sind und ABCD keine Spiegelachse hat.", one.pts, one.sol,
          "Wie lang ist die Diagonale AC? Geh von B aus genauso weit.",
          "Zähle bei AC die Kästchen nach rechts und nach unten. Dieselben zwei Zahlen darfst du auch vertauschen.", "BD muss so lang sein wie AC.; Dafür gibt es mehrere Gitterpunkte."),
        buildStep("Neue Punkte: Setze D so, dass ABCD ein Trapez mit Spiegelachse ist, aber kein Rechteck.", two.pts, two.sol,
          "Wo liegt die Spiegelachse? Welche beiden Ecken tauschen ihre Plätze?",
          "A und B sind Spiegelbilder. D ist dann das Spiegelbild von C.", "Die Achse geht durch die Mitte von AB.; D ist das Spiegelbild von C."),
        yesNo(rng, "Hat jedes Viereck mit gleich langen Diagonalen eine Spiegelachse?", "Nein, dein erstes Viereck zeigt ein Gegenbeispiel.", ["Ja, gleich lange Diagonalen ergeben immer eine Achse.", "Ja, denn jedes solche Viereck ist ein Rechteck."], "Schau dir dein erstes Viereck noch einmal an. Findest du dort eine Spiegelachse?", "Denk an dein erstes Viereck.", "Das erste Viereck hat gleich lange Diagonalen, aber keine Achse."),
      ],
    };
  }
  const random = (): Pt => [randInt(rng, 0, GRID), randInt(rng, 0, GRID)];
  const one = retry(() => {
    const pts = [random(), random(), random()];
    const [A, B, C] = pts;
    if (len2(A, C) < 16 || crs(sub2(B, A), sub2(C, B)) === 0) return null;
    const sol = fourth(A, B, C, (q) => q.diagEq && q.diagPerp && !q.square);
    return sol.length === 1 ? { pts, sol } : null;
  });
  const two = retry(() => {
    const pts = [random(), random(), random()];
    const [A, B, C] = pts;
    if (crs(sub2(B, A), sub2(C, B)) === 0 || len2(A, B) < 5 || len2(B, C) < 5) return null;
    const sol = fourth(A, B, C, (q) => q.para && !q.rhombus && !q.rect);
    return sol.length === 1 ? { pts, sol } : null;
  });
  return {
    intro: [intro],
    steps: [
      buildStep("Setze D so, dass die Diagonalen AC und BD gleich lang sind und senkrecht aufeinander stehen.", one.pts, one.sol,
        "Zähle bei AC die Kästchen nach rechts und nach unten. Wie geht man genauso weit, aber im rechten Winkel dazu?",
        "Vertausche die beiden Zahlen und drehe bei einer die Richtung um.", "BD ist AC um 90° gedreht.; Damit sind beide gleich lang und senkrecht zueinander."),
      yesNo(rng, "Ist dein Viereck ein Quadrat?", "Nein, die Diagonalen halbieren sich hier nicht gegenseitig.", ["Ja, gleich lange und senkrechte Diagonalen reichen dafür aus.", "Ja, denn alle vier Seiten sind dann von selbst gleich lang."], "Miss die vier Seiten in deinem Bild. Sind sie wirklich alle gleich lang?", "Wo schneiden sich die Diagonalen? Liegt dieser Punkt in ihrer Mitte?", "Beim Quadrat halbieren sich die Diagonalen auch.; Hier tun sie das nicht."),
      buildStep("Neue Punkte: Setze D so, dass ABCD ein Parallelogramm ist.", two.pts, two.sol,
        "Beim Parallelogramm sind gegenüberliegende Seiten parallel. Wie kommst du von B nach C?",
        "Geh von A aus genauso, wie du von B nach C gehst.", "Von A nach D geht es wie von B nach C.; So sind beide Seitenpaare parallel."),
    ],
  };
}

// ===========================================================================
// knobel-parkett: Was passt an einen Punkt?

const PNAME: Record<number, [string, string]> = {
  3: ["Dreieck", "Dreiecke"], 4: ["Quadrat", "Quadrate"], 5: ["Fünfeck", "Fünfecke"], 6: ["Sechseck", "Sechsecke"],
  7: ["Siebeneck", "Siebenecke"], 8: ["Achteck", "Achtecke"], 9: ["Neuneck", "Neunecke"], 10: ["Zehneck", "Zehnecke"], 12: ["Zwölfeck", "Zwölfecke"], 18: ["Achtzehneck", "Achtzehnecke"], 20: ["Zwanzigeck", "Zwanzigecke"], 24: ["Vierundzwanzigeck", "Vierundzwanzigecke"], 42: ["42-Eck", "42-Ecke"], 15: ["Fünfzehneck", "Fünfzehnecke"],
};
const inner = (n: number) => ((n - 2) * 180) / n;

/** regelmäßige Vielecke der Reihe nach um den Punkt P gelegt */
function around(ns: number[]): Content {
  const s = 2.6;
  let dir = 0;
  const items: FigureItem[] = [];
  ns.forEach((n, i) => {
    const points: Pt[] = [[0, 0]];
    let x = 0, y = 0, d = dir;
    for (let k = 0; k < n - 1; k++) {
      x += s * Math.cos((d * Math.PI) / 180);
      y -= s * Math.sin((d * Math.PI) / 180);
      points.push([x, y]);
      d += 360 / n;
    }
    items.push({ k: "polygon", points, fill: i % 2 ? "muted" : true });
    dir += inner(n);
  });
  items.push(pt([0, 0], "P"));
  return figure(items, { margin: 0.6, grid: false });
}

const FLIES = "Die Vielecke füllen die Fläche um P lückenlos, wenn ihre Winkel dort zusammen genau 360° ergeben.";

function parkett(level: Level, rng: Rng): Draft {
  const intro = text(`${pick(rng, ["Mia", "Lea", "Ida", "Ben", "Emil", "Noah"])} legt ein Muster aus Fliesen. Alle Vielecke sind regelmäßig und haben gleich lange Seiten. ${FLIES}`);
  if (level === 1) {
    const sorts = shuffle(rng, [3, 4, 6, pick(rng, [5, 7]), pick(rng, [8, 10, 12])]);
    const shown = pick(rng, [5, 8]);
    const count = shown === 5 ? 3 : 2;
    const gap = 360 - count * inner(shown);
    const lines = sorts.map((n) => {
      const ok = 360 % inner(n) === 0 && Number.isInteger(360 / inner(n));
      return text(`Nur ${PNAME[n][1]}: `, { gap: "select", options: ["passt lückenlos", "passt nicht"], answer: ok ? 0 : 1, mistakes: [{ option: ok ? 1 : 0, message: `Wie groß ist ein Winkel beim ${PNAME[n][0]}? Passt er ohne Rest in 360°?` }] });
    });
    return {
      intro: [intro],
      steps: [
        guess("Mit welchen Sorten allein kann man einen ganzen Boden lückenlos belegen?", ["Nur mit Quadraten", "Mit Dreiecken, Quadraten und Sechsecken", "Mit jedem regelmäßigen Vieleck"], 1),
        { ...step("Prüfe jede Sorte.", lines,
          "Berechne für jede Sorte den Innenwinkel: Winkelsumme durch Zahl der Ecken.",
          sorts.map((n) => `${PNAME[n][0]}: Innenwinkel ${n === 7 ? "rund 128,6°" : deg(inner(n))}, ${Number.isInteger(360 / inner(n)) ? `${360 / inner(n)} Stück ergeben 360°` : "360° lässt sich damit nicht glatt teilen"}`).join(".; ") + "."),
          hintRetry: "Ein Vieleck mit n Ecken zerfällt in n − 2 Dreiecke. So findest du seinen Innenwinkel." },
        step(`Hier liegen ${count} ${PNAME[shown][1]} um P. Wie groß ist die Lücke?`,
          [around(Array(count).fill(shown)), text("Die Lücke ist ", agap(gap, { mistakes: [mk(inner(shown), "Das ist ein Innenwinkel. Gefragt ist, was bis 360° fehlt.")] }), "° groß.")],
          `Wie viele Grad belegen die ${count} ${PNAME[shown][1]} schon?`,
          `${count} · ${deg(inner(shown))} = ${deg(count * inner(shown))}.; Bis 360° fehlen ${deg(gap)}.`),
      ],
    };
  }
  if (level === 2) {
    const [n1, n2, x1, y1] = pick(rng, [[3, 4, 3, 2], [3, 12, 1, 2], [4, 8, 1, 2]] as const);
    const solset = (answer: Pt[]): Content => ({ t: "solset", pairs: true, fields: answer.length, noEmpty: true, allLabel: false, signed: false, lead: "Paare:", answer, accept: answer.map(([x, y]) => `x = ${x} and y = ${y}`).join(" or ") } as Content);
    const first = Array<number>(x1).fill(n1).concat(Array<number>(y1).fill(n2));
    // nur Mischungen, die in diesem Durchgang noch nicht gelöst wurden: zwei gehen nie, zwei gehen doch
    const never = sample(rng, [
      ["Dreiecke und Achtecke", "60° und 135°"], ["Dreiecke und Fünfecke", "60° und 108°"], ["Dreiecke und Zehnecke", "60° und 144°"],
      ["Quadrate und Fünfecke", "90° und 108°"], ["Quadrate und Sechsecke", "90° und 120°"], ["Quadrate und Zwölfecke", "90° und 150°"], ["Sechsecke und Achtecke", "120° und 135°"],
    ] as const, 2);
    const unused = ([
      [3, 4, "Dreiecke und Quadrate", "3 · 60° + 2 · 90° = 360°"], [3, 12, "Dreiecke und Zwölfecke", "1 · 60° + 2 · 150° = 360°"], [4, 8, "Quadrate und Achtecke", "1 · 90° + 2 · 135° = 360°"],
    ] as const).filter((m) => m[0] !== n1 || m[1] !== n2);
    const works = sample(rng, [...unused.map((m) => [m[2], m[3]] as const), ["Fünfecke und Zehnecke", "2 · 108° + 1 · 144° = 360°"] as const], 2);
    return {
      intro: [intro, text("Jetzt darfst du zwei Sorten mischen. Von jeder Sorte liegt mindestens ein Vieleck am Punkt P.")],
      steps: [
        step(`Mische ${PNAME[n1][1]} und ${PNAME[n2][1]}. Wie viele von jeder Sorte brauchst du? Schreibe (Anzahl ${PNAME[n1][1]} | Anzahl ${PNAME[n2][1]}).`, [solset([[x1, y1]])],
          "Wie groß sind die beiden Innenwinkel? Probiere, wie oft jeder in 360° vorkommen kann.",
          `${x1} · ${deg(inner(n1))} + ${y1} · ${deg(inner(n2))} = 360°.`),
        step("Belohnung: So sieht dein Punkt aus. Mische jetzt Dreiecke und Sechsecke. Hier gibt es zwei Möglichkeiten: (Anzahl Dreiecke | Anzahl Sechsecke).", [around(first), solset([[4, 1], [2, 2]])],
          "Lege zuerst ein Sechseck, dann zwei. Wie viele Grad bleiben jeweils für die Dreiecke?",
          "4 · 60° + 1 · 120° = 360°.; 2 · 60° + 2 · 120° = 360°."),
        step("Welche dieser Mischungen passen nie? Es können mehrere sein.", [multiChoiceM(rng, never.map((m) => m[0]), works.map((m) => m[0]), (option, missing) => missing
          ? `Probiere bei ${option} noch einmal verschiedene Anzahlen. Kommst du wirklich auf 360°?`
          : `Bei ${option} gibt es eine Lösung. Probiere auch zwei Stück von einer Sorte.`)],
          "Schreibe zu jeder Mischung die beiden Winkel auf und probiere, auf 360° zu kommen.",
          never.map((m) => `${m[0]} (${m[1]}) passen nie`).join(".; ") + ".; " + works.map((m) => `${m[0]} passen: ${m[1]}`).join(".; ") + "."),
      ],
    };
  }
  // Stufe 3
  const [single, double] = pick(rng, [[3, 12], [4, 8], [10, 5]] as const);
  const threeKinds = rng() < 0.5 ? { first: 4, pairs: [[5, 20], [6, 12]] as Pt[] } : { first: 3, pairs: [[7, 42], [8, 24], [9, 18], [10, 15]] as Pt[] };
  const set: Content = {
    t: "solset", pairs: true, fields: 2, noEmpty: true, allLabel: false, signed: false, lead: "Paare:",
    answer: threeKinds.pairs.slice(-2), accept: threeKinds.pairs.map(([x, y]) => `x = ${x} and y = ${y}`).join(" or "),
  } as Content;
  const rest = 360 - inner(threeKinds.first);
  return {
    intro: [intro],
    steps: [
      step(`An P liegen ein ${PNAME[single][0]} und zwei gleiche andere Vielecke. Zusammen passen sie genau. Wie viele Ecken haben die beiden anderen?`,
        [text("Jedes hat ", num(double, { width: 2, mistakes: [mk(single, "Die beiden anderen sind eine andere Sorte. Wie viel Grad bleiben für sie?")] }), " Ecken.")],
        "Wie viele Grad bleiben für die beiden gleichen Vielecke? Und für jedes einzelne?",
        `Es bleiben ${deg(360 - inner(single))}, jedes hat ${deg((360 - inner(single)) / 2)}.; Das ist der Innenwinkel im ${PNAME[double][0]}.`),
      { ...step(`Jetzt drei verschiedene Sorten, je einmal: ein ${PNAME[threeKinds.first][0]} und zwei weitere. Finde zwei Möglichkeiten. Schreibe die Eckenzahlen der beiden weiteren, die kleinere zuerst.`, [set],
        `Für die beiden weiteren bleiben zusammen ${deg(rest)}. Probiere für die erste Sorte 5, 6, 7 und so weiter.`,
        threeKinds.pairs.slice(-2).map(([x, y]) => `${deg(inner(threeKinds.first))} + ${x === 7 ? "128,57°" : deg(inner(x))} + ${y === 42 ? "171,43°" : deg(inner(y))} = 360°`).join(".; ") + "."),
        hintRetry: "Nimm einen Innenwinkel an, rechne den Rest aus und prüfe mit dem Außenwinkel, ob es dazu ein Vieleck gibt: 360° durch den Außenwinkel." },
    ],
  };
}

// ===========================================================================

export const k6Knobel6Blocks: BlockDef[] = [
  block("knobel-zwei-moeglichkeiten", ALL, zweiMoeglichkeiten),
  block("knobel-vieleck-winkelsumme", ALL, vieleck),
  block("knobel-acht-winkel", ALL, achtWinkel),
  block("knobel-viereck-steckbrief", ALL, viereckSteckbrief),
  block("knobel-parkett", ALL, parkett),
];
