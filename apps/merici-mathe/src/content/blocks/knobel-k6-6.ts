// Klasse 6 · Kapitel 6 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Winkeln und Vierecken.
// Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, sum, family). Begründungen sind
// eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, FigureItem, Inline, Level, NumberGap, Pt, Rng, Step, TermGap } from "../types";
import { type Draft, fmt, mk as mk0, pick, randInt, retry, sample, shuffle, step, table, text } from "./util-f7-k3a";
import { choiceM, num } from "./util-f7-k3b";
import { arcMark, figure, polar, pt, seg } from "./util-f6-k3";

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
    const alpha = 30 + 2 * randInt(rng, 0, 50);
    const beta = (180 - alpha) / 2;
    const bB = retry(() => { const v = 2 * randInt(rng, 12, 40); return v === alpha ? null : v; });
    return {
      intro: [text(`Ein gleichschenkliges Dreieck hat an der Spitze einen Winkel von ${deg(alpha)}. Die beiden Schenkel sind gleich lang.`)],
      steps: [
        { ...step("Wie groß sind die beiden Basiswinkel β?",
          [triSketch(alpha), text("Die Basiswinkel sind ", agap(beta, { mistakes: [mk(180 - alpha, "Das ist die Summe beider Basiswinkel. Jeder Basiswinkel ist nur ein Teil davon."), mk(alpha / 2, "Teile nicht den Winkel an der Spitze. Die drei Winkel zusammen ergeben 180°.")] }), "° und ", agap(beta), "°.")],
          `Die drei Winkel im Dreieck ergeben zusammen 180°. Wie viel bleibt nach dem Winkel an der Spitze?`,
          `Die drei Winkel ergeben 180°, also bleiben für die beiden Basiswinkel 180° − ${deg(alpha)} = ${deg(180 - alpha)}.; Beide Basiswinkel sind gleich groß, jeder hat ${deg(beta)}.`),
          hintRetry: `Für die beiden Basiswinkel bleiben zusammen ${deg(180 - alpha)}. Wie teilen sie sich auf, wenn sie gleich groß sind?` },
        step(`Ein anderes gleichschenkliges Dreieck hat Basiswinkel von je ${deg(bB)}. Wie groß ist der Winkel an der Spitze?`,
          [text("Der Winkel an der Spitze ist ", agap(180 - 2 * bB, { mistakes: [mk(180 - bB, "Es gibt zwei Basiswinkel. Beide gehören zu den 180°."), mk(2 * bB, "Das ist die Summe der Basiswinkel. Wie viel fehlt bis 180°?")] }), "°.")],
          "Es gibt zwei gleich große Basiswinkel. Wie viel bleibt von 180°, wenn du beide abziehst?",
          `Beide Basiswinkel zusammen: 2 · ${deg(bB)} = ${deg(2 * bB)}.; Für die Spitze bleiben 180° − ${deg(2 * bB)} = ${deg(180 - 2 * bB)}.`),
      ],
    };
  }
  const alpha = pick(rng, EVEN_SPITZ);
  const beta = (180 - alpha) / 2;
  const other = 180 - 2 * alpha;
  const member = `x = ${alpha} or x = ${beta} or x = ${other}`;
  if (level === 2) {
    const gaps = (name: string, pair: number[]) => {
      const out: Inline[] = [];
      pair.forEach((v, i) => {
        if (i) out.push(" und ");
        out.push({
          gap: "number", answer: v, width: 3, accept: member,
          acceptMessage: "Diese Zahl kommt in keinem passenden Dreieck vor. Überlege, ob der gegebene Winkel an der Spitze oder an der Basis liegt.",
          sum: { group: name, total: 180 - alpha, family: "zm", message: `Zusammen mit dem gegebenen Winkel von ${deg(alpha)} müssen die drei Winkel 180° ergeben. Rechne nach.` },
        } satisfies NumberGap);
        out.push("°");
      });
      return out;
    };
    return {
      intro: [text(`Ein gleichschenkliges Dreieck hat einen Winkel von ${deg(alpha)}. Es ist nicht gesagt, ob er an der Spitze oder an der Basis liegt.`)],
      steps: [
        { ...step("Finde die beiden anderen Winkel. Es gibt zwei Möglichkeiten. Nenne beide.",
          [text("Im ersten Dreieck sind es ", ...gaps("a", [beta, beta]), "."), text("Im zweiten Dreieck sind es ", ...gaps("b", [alpha, other]), ".")],
          `Nimm erst an, ${deg(alpha)} liegt an der Spitze. Wie groß sind dann die Basiswinkel?`,
          `Liegt ${deg(alpha)} an der Spitze, haben die Basiswinkel je (180° − ${deg(alpha)}) : 2 = ${deg(beta)}.; Liegt ${deg(alpha)} an der Basis, ist der andere Basiswinkel auch ${deg(alpha)}, und die Spitze hat 180° − 2 · ${deg(alpha)} = ${deg(other)}.`),
          hintRetry: `Nimm jetzt an, ${deg(alpha)} ist ein Basiswinkel. Dann gibt es noch einen zweiten Basiswinkel. Wie groß ist die Spitze?` },
        step("Warum gibt es zwei Möglichkeiten? Welche Aussage stimmt?", [choiceM(rng,
          `Liegt ${deg(alpha)} an der Spitze, sind die Basiswinkel ${deg(beta)}. Liegt es an der Basis, ist die Spitze ${deg(other)}.`, [
            `Liegt ${deg(alpha)} an der Spitze, sind die Basiswinkel ${deg(alpha)}. Liegt es an der Basis, ist die Spitze ${deg(beta)}.`,
            `Liegt ${deg(alpha)} an der Spitze, sind die Basiswinkel ${deg(other)}. Liegt es an der Basis, ist die Spitze ${deg(beta)}.`,
            `Liegt ${deg(alpha)} an der Spitze, sind die Basiswinkel ${deg(other)}. Liegt es an der Basis, ist die Spitze ${deg(alpha)}.`,
          ], () => "Rechne einen der beiden Fälle nach: Die drei Winkel müssen zusammen 180° ergeben.", 4)],
          "Der Text sagt nicht, wo der gegebene Winkel liegt. Welche Stellen gibt es im gleichschenkligen Dreieck?",
          "Ein gleichschenkliges Dreieck hat eine Spitze und zwei Basiswinkel.; Der gegebene Winkel kann an der Spitze oder an der Basis liegen, das gibt zwei Dreiecke."),
      ],
    };
  }
  // Stufe 3: mit Bedingung (spitz- oder stumpfwinklig) ist nur noch ein Dreieck möglich
  const small = true;
  const alpha3 = pick(rng, [20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44]);
  const beta3 = (180 - alpha3) / 2;
  const other3 = 180 - 2 * alpha3;
  const wantObtuse = small ? rng() < 0.5 : true;
  // Fall A: alpha3 ist die Spitze, Fall B: alpha3 ist ein Basiswinkel (nur möglich, wenn alpha3 < 90)
  const answerA = wantObtuse ? !small : small; // Fall A passt zur Bedingung
  const pair = answerA ? [beta3, beta3] : [alpha3, other3];
  const cond = wantObtuse ? "stumpfwinklig" : "spitzwinklig";
  const member3 = answerA ? `x = ${beta3}` : `x = ${alpha3} or x = ${other3}`;
  const gap3 = (v: number): NumberGap => ({
    gap: "number", answer: v, width: 3, accept: member3,
    acceptMessage: `Diese Zahl passt nicht zu einem ${cond}en Dreieck mit ${deg(alpha3)}. Prüfe beide Orte für ${deg(alpha3)} und die Bedingung.`,
    sum: { group: "t", total: 180 - alpha3, message: `Zusammen mit ${deg(alpha3)} müssen die drei Winkel 180° ergeben.` },
    mistakes: !small ? [] : [mk(answerA ? other3 : beta3, "Dieser Winkel gehört zum anderen möglichen Dreieck. Prüfe, ob es stumpf- oder spitzwinklig ist.", "Rechne beide Dreiecke aus und prüfe, welches zur Bedingung passt.")].filter((m) => m.value !== v && !member3.includes(`x = ${m.value}`)),
  });
  const otherPair = answerA ? [alpha3, other3] : [beta3, beta3];
  const otherCond = wantObtuse ? "spitzwinklig" : "stumpfwinklig";
  const memberB = answerA ? `x = ${alpha3} or x = ${other3}` : `x = ${beta3}`;
  const gap3b = (v: number): NumberGap => ({
    gap: "number", answer: v, width: 3, accept: memberB,
    acceptMessage: `Diese Zahl passt nicht zu einem ${otherCond}en Dreieck mit ${deg(alpha3)}. Prüfe, wo ${deg(alpha3)} liegen muss.`,
    sum: { group: "t2", total: 180 - alpha3, message: `Zusammen mit ${deg(alpha3)} müssen die drei Winkel 180° ergeben.` },
  });
  return {
    intro: [text(`Ein gleichschenkliges Dreieck hat einen Winkel von ${deg(alpha3)}. Es ist nicht gesagt, ob er an der Spitze oder an der Basis liegt. Das Dreieck ist ${cond}.`)],
    steps: [
      { ...step(`Wie groß sind die beiden anderen Winkel?`, [text("Die anderen Winkel sind ", gap3(pair[0]), "° und ", gap3(pair[1]), "°.")],
        `Wo kann ${deg(alpha3)} liegen? Rechne alle Fälle, die es gibt, und prüfe die Bedingung „${cond}“.`,
        `${small ? `Liegt ${deg(alpha3)} an der Spitze, sind die Basiswinkel je ${deg(beta3)}, das Dreieck ist spitzwinklig.; Liegt ${deg(alpha3)} an der Basis, ist die Spitze ${deg(other3)}, das Dreieck ist stumpfwinklig.` : `Ein Winkel von ${deg(alpha3)} ist stumpf. Er kann nur die Spitze sein, denn ein gleichschenkliges Dreieck hat nur einen stumpfen Winkel.; Die Basiswinkel sind je ${deg(beta3)}.`}; Passend zu „${cond}“ sind die Winkel ${deg(pair[0])} und ${deg(pair[1])}.`),
        hintRetry: `Prüfe beide Fälle für ${deg(alpha3)}. Welches der beiden Dreiecke hat einen Winkel über 90°?` },
      step(`Jetzt heißt die Bedingung „${otherCond}“. Wie groß sind dann die beiden anderen Winkel?`,
        [text("Die anderen Winkel sind ", gap3b(otherPair[0]), "° und ", gap3b(otherPair[1]), "°.")],
        `Das ist das andere der beiden Dreiecke. Wo liegt ${deg(alpha3)} dann, an der Spitze oder an der Basis?`,
        `Für „${otherCond}“ liegt ${deg(alpha3)} ${answerA ? "an der Basis" : "an der Spitze"}.; Die anderen Winkel sind ${deg(otherPair[0])} und ${deg(otherPair[1])}.`),
    ],
  };
}

// ===========================================================================
// knobel-vieleck-winkelsumme: Aus Dreiecken die Regel entdecken

function termGap(answer: string, extra: Partial<TermGap> = {}): TermGap {
  return { gap: "term", answer, vars: ["n"], ...extra };
}

function vieleck(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const ns = shuffle(rng, [5, 6, 7, 8, 9, 10]).slice(0, 3).sort((a, b) => a - b);
    const rows = [
      [`${neck(3)}`, "1", "180°"],
      [`${neck(4)}`, "2", "360°"],
      ...ns.map((n) => [neck(n), num(n - 2, { width: 2, mistakes: [mk(n, "Es entstehen weniger Dreiecke, als es Ecken gibt. Zerlege das Vieleck von einer Ecke aus und zähle.", "Zeichne die Diagonalen von einer Ecke aus. Zu den beiden Nachbarecken geht keine.")] }), [num((n - 2) * 180, { width: 4, mistakes: [mk(n * 180, `Es sind nicht ${n} Dreiecke.`, "Multipliziere die Zahl der Dreiecke aus der mittleren Spalte mit 180°.")] }), "°"]] as (string | Inline | Inline[])[]),
    ];
    return {
      intro: [text("Ein Vieleck wird von einer Ecke aus in Dreiecke zerlegt. Jedes Dreieck hat die Winkelsumme 180°. Die ersten beiden Zeilen sind schon ausgefüllt.")],
      steps: [
        { ...step("Fülle die Tabelle aus.", [table(["Vieleck", "Zahl der Dreiecke", "Winkelsumme"], rows)],
          "Beim Viereck sind es 2 Dreiecke, beim Dreieck 1. Wie viele Dreiecke kommen bei jeder weiteren Ecke dazu?",
          `Von einer Ecke aus entstehen ${ns.map((n) => `${n - 2} Dreiecke beim ${neck(n)}`).join(", ")}.; Die Winkelsumme ist die Zahl der Dreiecke mal 180°.`),
          hintRetry: `Zeichne im ${neck(ns[0])} von einer Ecke aus alle Diagonalen. Wie viele Dreiecke zählst du?` },
        step("Eine Regel für jedes n-Eck: Schreibe die Winkelsumme als Term mit n auf.",
          [text("Die Winkelsumme im n-Eck ist ", termGap("(n-2)*180", { mistakes: [{ term: "n*180", message: "Das wären n Dreiecke. Wie viele Dreiecke entstehen wirklich?" }, { term: "(n-1)*180", message: "Zähle noch einmal: Beim Viereck sind es 2 Dreiecke, beim Fünfeck 3. Wie hängt das mit n zusammen?" }] }), "°.")],
          "Das Viereck hat n = 4 Ecken und 2 Dreiecke, das Fünfeck n = 5 und 3 Dreiecke. Wie groß ist die Zahl der Dreiecke in n?",
          "Die Zahl der Dreiecke ist n − 2.; Die Winkelsumme ist (n − 2) · 180°."),
      ],
    };
  }
  if (level === 2) {
    const ns = shuffle(rng, [5, 6, 8, 9, 10, 12, 15, 18, 20]).slice(0, 3).sort((a, b) => a - b);
    const rows = ns.map((n) => [
      `${n}`,
      [num((n - 2) * 180, { width: 4, mistakes: [mk(n * 180, `Von einer Ecke aus entstehen ${n - 2} Dreiecke, nicht ${n}.`, "Zähle die Dreiecke: zwei Ecken weniger als das Vieleck hat.")] }), "°"],
      [num(((n - 2) * 180) / n, { width: 3, mistakes: [mk(360 / n, "Das ist der Winkel am Mittelpunkt, nicht der Innenwinkel an einer Ecke.", "Teile die Winkelsumme des Vielecks durch die Zahl der Ecken.")] }), "°"],
    ] as (string | Inline[])[]);
    const n0 = ns[2];
    return {
      intro: [text("In einem regelmäßigen Vieleck sind alle Seiten gleich lang und alle Innenwinkel gleich groß.")],
      steps: [
        { ...step("Fülle die Tabelle aus.", [table(["Ecken n", "Winkelsumme", "ein Innenwinkel"], rows)],
          "Berechne erst die Winkelsumme. Wie viel bekommt jede Ecke davon?",
          `${ns.map((n) => `${n} Ecken: (${n} − 2) · 180° = ${deg((n - 2) * 180)}, ein Innenwinkel ${deg(((n - 2) * 180) / n)}`).join(".; ")}.`),
          hintRetry: `Beim ${neck(ns[0])} zerfällt das Vieleck in ${ns[0] - 2} Dreiecke. Wie groß ist die Winkelsumme, und wie viele Ecken teilen sie sich?` },
        step("Schreibe die Größe eines Innenwinkels als Term mit n auf.",
          [text("Ein Innenwinkel hat ", termGap("(n-2)*180/n", { fraction: true, mistakes: [{ term: "360/n", message: "Das ist der Winkel an der Mitte. Gesucht ist der Innenwinkel an einer Ecke." }, { term: "(n-2)*180", message: "Das ist die Winkelsumme. Sie verteilt sich auf n gleiche Winkel." }] }), "°.")],
          `Die Winkelsumme für n = ${n0} lautet (${n0} − 2) · 180°. Durch wie viele Winkel teilst du sie?`,
          "Die Winkelsumme (n − 2) · 180° verteilt sich auf n gleiche Winkel.; Ein Innenwinkel hat (n − 2) · 180° : n."),
      ],
    };
  }
  if (rng() < 0.5) {
    // Umkehrung 1: Winkelsumme gegeben, Zahl der Ecken gesucht
    const n = randInt(rng, 7, 25);
    const S = (n - 2) * 180;
    return {
      intro: [text(`Die Winkelsumme eines Vielecks beträgt ${deg(S)}.`)],
      steps: [
        { ...step("Wie viele Ecken hat das Vieleck?",
          [text("Es sind ", num(n - 2, { width: 2, mistakes: [mk(n, "Das ist schon die Zahl der Ecken. Es gibt zwei Dreiecke weniger als Ecken.")] }), " Dreiecke."), text("Das Vieleck hat ", num(n, { width: 2, mistakes: [mk(n - 2, "Das ist die Zahl der Dreiecke. Ein Vieleck hat zwei Ecken mehr.")] }), " Ecken.")],
          `Welche Winkelsumme hat ein Dreieck? Was bedeutet ${deg(S)} für die Zahl der Dreiecke?`,
          `${deg(S)} : 180° = ${n - 2} Dreiecke.; Ein Vieleck hat zwei Ecken mehr als Dreiecke, also ${n} Ecken.`),
          hintRetry: "Beim Viereck sind es 2 Dreiecke, beim Fünfeck 3. Wie hängt die Zahl der Ecken mit der Zahl der Dreiecke zusammen?" },
      ],
    };
  }
  // Umkehrung 2: Innenwinkel eines regelmäßigen Vielecks gegeben, Zahl der Ecken gesucht
  const n = pick(rng, [5, 6, 8, 9, 10, 12, 15, 18, 20, 24]);
  const w = ((n - 2) * 180) / n;
  return {
    intro: [text(`Ein regelmäßiges Vieleck hat Innenwinkel von je ${deg(w)}. Der Außenwinkel ist der Nebenwinkel des Innenwinkels. Wenn du das Vieleck einmal umrundest, drehst du dich bei jeder Ecke um den Außenwinkel.`)],
    steps: [
      { ...step("Wie viele Ecken hat das Vieleck?",
        [text("Der Außenwinkel ist ", agap(180 - w, { mistakes: [mk(w, "Das ist der Innenwinkel. Der Außenwinkel ergänzt ihn zu 180°.")] }), "°."), text("Das Vieleck hat ", num(n, { width: 2, mistakes: [mk(n - 2, "Das ist die Zahl der Dreiecke bei einer Zerlegung. Gesucht ist die Zahl der Ecken.")] }), " Ecken.")],
        "Bei der ganzen Runde drehst du dich insgesamt um 360°. Wie oft musst du den Außenwinkel drehen?",
        `Der Außenwinkel ist 180° − ${deg(w)} = ${deg(180 - w)}.; Eine ganze Runde sind 360°, also ${deg(360)} : ${deg(180 - w)} = ${n} Ecken.`),
        hintRetry: "Der Außenwinkel ergänzt den Innenwinkel zu 180°. Wie oft passt er in einen vollen Umlauf von 360°?" },
    ],
  };
}

// ===========================================================================
// knobel-acht-winkel: Zwei Parallelen und eine Querlinie

type ArcColor = "accent" | "coral" | "muted" | undefined;

const NAMES_S = ["α₁", "β₁", "γ₁", "δ₁"];
const NAMES_T = ["α₂", "β₂", "γ₂", "δ₂"];
const NAME8 = [...NAMES_S, ...NAMES_T];

function arcsAround(V: Pt, dirs: number[], labels: (string | null)[], colors: ArcColor[] = []): FigureItem[] {
  const n = dirs.length;
  const items: FigureItem[] = [];
  labels.forEach((label, i) => {
    if (label === null) return;
    items.push(arcMark(V, polar(V, 3, dirs[i]), polar(V, 3, dirs[(i + 1) % n]), label, { color: colors[i] ?? (i % 2 ? "muted" : undefined), r: i % 2 ? 1.7 : 1.1 }));
  });
  return items;
}

/** Zwei Parallelen g, h (waagerecht) und eine Querlinie t unter dem Winkel x; S = g ∩ t, T = h ∩ t; Winkel 0–3 gegen den Uhrzeigersinn */
function parallelFig(x: number, labelsS: (string | null)[], labelsT: (string | null)[], colors: Record<number, ArcColor> = {}): Content {
  const S: Pt = [0, 0];
  const L = 6 / Math.max(0.45, Math.sin((x * Math.PI) / 180));
  const T = polar(S, L, x);
  const items: FigureItem[] = [
    seg(polar(S, 4, 180), polar(S, 11, 0), { label: "g", parallel: 1 }),
    seg(polar(T, 4, 180), polar(T, 11, 0), { label: "h", parallel: 1 }),
    seg(polar(S, 4.5, x + 180), polar(T, 4.5, x), { label: "t" }),
    ...arcsAround(S, [0, x, 180, x + 180], labelsS, [0, 1, 2, 3].map((i) => colors[i])),
    ...arcsAround(T, [0, x, 180, x + 180], labelsT, [0, 1, 2, 3].map((i) => colors[4 + i])),
    pt(S, "S"), pt(T, "T"),
  ];
  return figure(items, { margin: 1.8 });
}

/** Beziehung zweier Winkel (Position 0–7: 0–3 bei S, 4–7 bei T) */
function relation(a: number, b: number): "Scheitelwinkel" | "Nebenwinkel" | "Stufenwinkel" | "Wechselwinkel" | null {
  const va = Math.floor(a / 4), vb = Math.floor(b / 4);
  const pa = a % 4, pb = b % 4;
  if (va === vb) return (pa - pb + 4) % 4 === 2 ? "Scheitelwinkel" : "Nebenwinkel";
  if (pa === pb) return "Stufenwinkel";
  if ((pa - pb + 4) % 4 === 2) return "Wechselwinkel";
  return null;
}

function achtWinkel(level: Level, rng: Rng): Draft {
  // Größe an Position i: gerade Position x, ungerade 180° − x
  const sizeAt = (x: number, i: number) => (i % 2 === 0 ? x : 180 - x);
  const x = retry(() => { const v = randInt(rng, 38, 142); return v >= 82 && v <= 98 ? null : v; });
  let given = 0;
  let k = 0;
  let ratioFirst = true;
  let xFig = x;
  if (level === 2) given = randInt(rng, 0, 7);
  if (level === 3) {
    k = pick(rng, [2, 3, 4, 5, 8, 9]);
    ratioFirst = rng() < 0.5;
    xFig = ratioFirst ? (180 * k) / (k + 1) : 180 / (k + 1); // α₁ ist k-mal so groß wie β₁ bzw. β₁ ist k-mal so groß wie α₁ (α₁ = xFig)
  }
  const xUse = level === 3 ? xFig : level === 2 ? (given % 2 === 0 ? x : 180 - x) : x;
  const givenValue = sizeAt(xUse, given);
  // Die Zeichnung ist bewusst nicht maßstäblich: Der Zeichenwinkel hängt nicht von den Zahlen ab
  const geoX = pick(rng, [58, 64, 71, 109, 116, 122]);
  const labels = NAME8.map((n) => n);
  const fig = parallelFig(geoX, labels.slice(0, 4), labels.slice(4), {});
  const gaps = (i: number): Inline => {
    const v = sizeAt(xUse, i);
    const rel = relation(given, i);
    const next = level === 3
      ? (i % 4 < 2 ? `α₁ und β₁ liegen nebeneinander am Punkt S. Wie viel ergeben sie zusammen, und wie teilen sie sich auf?` : `Welche Beziehung besteht zwischen ${NAME8[i]} und α₁ oder β₁: gleich groß oder zusammen 180°?`)
      : rel ? `Welche Beziehung besteht zwischen ${NAME8[i]} und ${NAME8[given]}? Sind sie gleich groß oder ergeben sie zusammen 180°?`
        : `Gehe in zwei Schritten: Suche zuerst einen Winkel, den du schon kennst und der mit ${NAME8[i]} eine Beziehung hat.`;
    const msg = level === 3
      ? (i % 4 < 2 ? "α₁ und β₁ liegen nebeneinander und ergeben zusammen 180°. Prüfe das Verhältnis." : `${NAME8[i]} ist gleich groß wie α₁ oder β₁, oder ergänzt sie zu 180°. Prüfe, welcher Fall hier gilt.`)
      : `Prüfe, ob ${NAME8[i]} mit dem Winkel ${NAME8[given]} gleich groß ist oder sich zu 180° ergänzt.`;
    return num(v, { width: 3, mistakes: [mk(180 - v, msg, next)] });
  };
  const row = (from: number, to: number): Content => {
    const parts: Inline[] = [];
    for (let i = from; i < to; i++) {
      if (i > from) parts.push(",  ");
      if (level !== 3 && i === given) parts.push(`${NAME8[i]} = ${deg(givenValue)}`);
      else parts.push(`${NAME8[i]} = `, gaps(i), "°");
    }
    return text(...parts);
  };
  const intro = level === 3
    ? text(`Die Geraden g und h sind parallel, die Gerade t schneidet beide. Der Winkel ${ratioFirst ? "α₁ ist" : "β₁ ist"} ${k}-mal so groß wie ${ratioFirst ? "β₁" : "α₁"}. Die Zeichnung ist nicht maßstäblich.`)
    : text(`Die Geraden g und h sind parallel, die Gerade t schneidet beide. Der Winkel ${NAME8[given]} beträgt ${deg(givenValue)}. Die Zeichnung ist nicht maßstäblich.`);
  const steps: Step[] = [
    { keyInstruction: "Bestimme alle anderen Winkel.", ...step(level === 3 ? "Bestimme alle acht Winkel." : "Bestimme alle anderen Winkel.", [fig, row(0, 4), row(4, 8)],
      level === 3
        ? `α₁ und β₁ liegen nebeneinander und ergeben zusammen 180°. Was bedeutet „${k}-mal so groß“ für die Teile?`
        : `Suche zuerst Winkel am selben Punkt, die zu ${NAME8[given]} neben- oder gegenüberliegen. Was gilt für sie?`,
      level === 3
        ? `α₁ + β₁ = 180°, und ${ratioFirst ? "α₁ ist " + k + "-mal β₁" : "β₁ ist " + k + "-mal α₁"}, also ${k + 1} gleiche Teile von zusammen 180°.; Ein Teil ist ${deg(180 / (k + 1))}, der größere Winkel hat ${k} Teile, das sind ${deg((180 * k) / (k + 1))}.; Die Winkel an g und h sind Stufenwinkel, sie sind paarweise gleich groß.`
        : `Nebenwinkel ergänzen sich zu 180°, Scheitelwinkel sind gleich groß.; Weil g und h parallel sind, sind Stufenwinkel und Wechselwinkel gleich groß.; Es kommen nur ${deg(x)} und ${deg(180 - x)} vor.`),
      hintRetry: `Bei S: Nebenwinkel ergänzen sich zu 180°, Scheitelwinkel sind gleich groß. Bei T gelten dieselben Größen wie bei S, weil g und h parallel sind.` },
  ];
  if (level >= 2) {
    // Beziehung zwischen zwei Winkeln benennen
    const kinds = ["Stufenwinkel", "Wechselwinkel", "Scheitelwinkel", "Nebenwinkel"] as const;
    const kind = pick(rng, kinds);
    const [a, b] = retry(() => {
      const aa = randInt(rng, 0, 7);
      const bb = randInt(rng, 0, 7);
      return aa !== bb && relation(aa, bb) === kind ? [aa, bb] : null;
    });
    const why = (o: string): string => {
      switch (o) {
        case "Scheitelwinkel": return "Scheitelwinkel liegen am selben Punkt einander gegenüber. Liegen diese beiden Winkel am selben Punkt?";
        case "Nebenwinkel": return "Nebenwinkel liegen am selben Punkt nebeneinander. Liegen diese beiden Winkel am selben Punkt?";
        case "Stufenwinkel": return "Stufenwinkel liegen an verschiedenen Parallelen auf derselben Seite der Querlinie und auf derselben Seite der Parallelen. Ist das hier so?";
        default: return "Wechselwinkel liegen an verschiedenen Parallelen auf verschiedenen Seiten der Querlinie. Ist das hier so?";
      }
    };
    steps.push(step(`Wie heißen ${NAME8[a]} und ${NAME8[b]} zueinander?`,
      [fig, choiceM(rng, kind, kinds.filter((q) => q !== kind) as unknown as string[], why, 4)],
      "Liegen die beiden Winkel am selben Punkt oder an verschiedenen? Auf welcher Seite der Querlinie liegen sie?",
      `${NAME8[a]} und ${NAME8[b]} sind ${kind}.; ${kind === "Stufenwinkel" || kind === "Wechselwinkel" ? "An Parallelen sind sie gleich groß." : kind === "Scheitelwinkel" ? "Scheitelwinkel sind gleich groß." : "Nebenwinkel ergänzen sich zu 180°."}`));
  }
  return { intro: [intro], steps };
}

// ===========================================================================
// knobel-viereck-steckbrief: Wer bin ich?

const QUAD_NAMES = ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Drachen", "gleichschenkliges Trapez"] as const;
type Quad = (typeof QUAD_NAMES)[number];

/** Steckbriefe, die jeweils genau eine dieser sechs (einander ausschließenden) Viereckssorten beschreiben */
const CLUES: Record<Quad, { easy: string[]; hard: string[] }> = {
  Quadrat: {
    easy: ["Vier gleich lange Seiten und vier rechte Winkel.", "Alle Seiten sind gleich lang, und alle Winkel sind gleich groß."],
    hard: ["Die Diagonalen sind gleich lang, halbieren sich und stehen senkrecht aufeinander.", "Es gibt vier Symmetrieachsen.", "Alle Seiten sind gleich lang, und die Diagonalen sind gleich lang."],
  },
  Rechteck: {
    easy: ["Vier rechte Winkel, aber nicht alle Seiten sind gleich lang.", "Gegenüberliegende Seiten sind gleich lang, alle Winkel sind rechte Winkel, und es gibt zwei Symmetrieachsen."],
    hard: ["Die Diagonalen sind gleich lang und halbieren sich, aber nicht alle Seiten sind gleich lang.", "Es gibt genau zwei Symmetrieachsen, und beide gehen durch Seitenmitten.", "Alle Winkel sind gleich groß, aber nicht alle Seiten."],
  },
  Raute: {
    easy: ["Vier gleich lange Seiten, aber keine rechten Winkel.", "Alle Seiten sind gleich lang, und die Winkel sind nicht alle gleich groß."],
    hard: ["Die Diagonalen halbieren sich und stehen senkrecht aufeinander, sind aber verschieden lang.", "Es gibt genau zwei Symmetrieachsen, und beide gehen durch gegenüberliegende Ecken.", "Gegenüberliegende Winkel sind gleich groß, alle Seiten sind gleich lang, nicht alle Winkel sind gleich."],
  },
  Parallelogramm: {
    easy: ["Gegenüberliegende Seiten sind parallel und gleich lang, es gibt keine Symmetrieachse.", "Gegenüberliegende Seiten sind parallel, es gibt keinen rechten Winkel, und nicht alle Seiten sind gleich lang."],
    hard: ["Das Viereck ist punktsymmetrisch, hat aber keine Symmetrieachse.", "Die Diagonalen halbieren sich, sind verschieden lang und stehen nicht senkrecht aufeinander.", "Gegenüberliegende Seiten sind parallel, es gibt keinen rechten Winkel, und nicht alle Seiten sind gleich lang."],
  },
  Drachen: {
    easy: ["Zwei Paare gleich langer Nachbarseiten und genau eine Symmetrieachse, die durch zwei Ecken geht.", "Zwei Paare gleich langer Nachbarseiten, und es gibt genau eine Symmetrieachse."],
    hard: ["Die Diagonalen stehen senkrecht aufeinander, aber nur eine halbiert die andere.", "Zwei Paare gleich langer Nachbarseiten, aber keine zwei Seiten sind parallel.", "Es gibt genau eine Symmetrieachse, und sie geht durch zwei Ecken."],
  },
  "gleichschenkliges Trapez": {
    easy: ["Genau ein Paar paralleler Seiten und genau eine Symmetrieachse, die durch die Mitten zweier Seiten geht.", "Genau ein Paar paralleler Seiten, die beiden anderen Seiten sind gleich lang."],
    hard: ["Nur zwei Seiten sind parallel, die beiden anderen sind gleich lang, und die Diagonalen sind gleich lang.", "Die Diagonalen sind gleich lang, es gibt genau eine Symmetrieachse, und nur zwei Seiten sind parallel.", "Es gibt genau eine Symmetrieachse, sie geht durch die Mitten zweier Seiten, und nicht alle Winkel sind gleich groß."],
  },
};

const NOM: Record<Quad, string> = { Quadrat: "das Quadrat", Rechteck: "das Rechteck", Raute: "die Raute", Parallelogramm: "das Parallelogramm", Drachen: "der Drachen", "gleichschenkliges Trapez": "das gleichschenklige Trapez" };

const TRAIT: Record<Quad, string> = {
  Quadrat: "vier gleich lange Seiten, vier rechte Winkel, vier Symmetrieachsen.",
  Rechteck: "vier rechte Winkel, gleich lange Diagonalen, zwei Symmetrieachsen durch die Seitenmitten.",
  Raute: "vier gleich lange Seiten, senkrechte Diagonalen, zwei Symmetrieachsen durch die Ecken.",
  Parallelogramm: "zwei Paare paralleler Seiten, sich halbierende Diagonalen und im allgemeinen Fall keine Symmetrieachse.",
  Drachen: "zwei Paare gleich langer Nachbarseiten, eine Symmetrieachse durch zwei Ecken.",
  "gleichschenkliges Trapez": "ein Paar paralleler Seiten, gleich lange Diagonalen, eine Symmetrieachse durch die Seitenmitten.",
};

const STATEMENTS: { text: string; ok: boolean; hint: string }[] = [
  { text: "Jedes Quadrat ist auch ein Rechteck.", ok: true, hint: "Prüfe, ob ein Quadrat alle Eigenschaften eines Rechtecks hat: vier rechte Winkel, gegenüberliegende Seiten gleich lang." },
  { text: "Jedes Rechteck ist auch ein Quadrat.", ok: false, hint: "Stell dir ein Rechteck vor, dessen Seiten verschieden lang sind. Ist es ein Quadrat?" },
  { text: "Jede Raute ist auch ein Parallelogramm.", ok: true, hint: "Prüfe, ob bei einer Raute gegenüberliegende Seiten parallel sind." },
  { text: "Jedes Parallelogramm ist auch eine Raute.", ok: false, hint: "Stell dir ein Parallelogramm mit verschieden langen Seiten vor. Hat es vier gleich lange Seiten?" },
  { text: "Jedes Quadrat ist auch eine Raute.", ok: true, hint: "Prüfe, ob ein Quadrat vier gleich lange Seiten hat." },
  { text: "Jeder Drachen ist auch eine Raute.", ok: false, hint: "Hat ein Drachen immer vier gleich lange Seiten? Denke an zwei Paare gleich langer Nachbarseiten." },
  { text: "Jede Raute ist auch ein Drachen.", ok: true, hint: "Prüfe, ob eine Raute zwei Paare gleich langer Nachbarseiten hat." },
  { text: "Jedes Rechteck ist auch ein Parallelogramm.", ok: true, hint: "Prüfe, ob beim Rechteck gegenüberliegende Seiten parallel sind." },
  { text: "Jedes Quadrat ist auch ein Drachen.", ok: true, hint: "Hat ein Quadrat zwei Paare gleich langer Nachbarseiten und eine Symmetrieachse durch zwei Ecken?" },
  { text: "Jedes Quadrat ist auch ein Parallelogramm.", ok: true, hint: "Prüfe, ob beim Quadrat gegenüberliegende Seiten parallel sind." },
  { text: "Jeder Drachen ist auch ein Parallelogramm.", ok: false, hint: "Stell dir einen Drachen mit zwei langen und zwei kurzen Seiten vor. Sind gegenüberliegende Seiten parallel?" },
  { text: "Jede Raute ist auch ein Rechteck.", ok: false, hint: "Hat eine Raute immer vier rechte Winkel? Denke an eine schiefe Raute." },
  { text: "Jedes Parallelogramm hat eine Symmetrieachse.", ok: false, hint: "Stell dir ein schiefes Parallelogramm vor. Findest du eine Linie, an der du es spiegeln kannst?" },
  { text: "Jedes gleichschenklige Trapez ist auch ein Parallelogramm.", ok: false, hint: "Wie viele Paare paralleler Seiten hat ein gleichschenkliges Trapez?" },
];

function viereckSteckbrief(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 4 : level === 2 ? 5 : 6;
  const pool: Quad[] = level === 1 ? ["Quadrat", "Rechteck", "Raute", "Parallelogramm", "Drachen"] : [...QUAD_NAMES];
  const shapes = sample(rng, pool, count);
  const clueFor = (s: Quad): string => (level === 1 ? pick(rng, CLUES[s].easy) : level === 2 ? pick(rng, [...CLUES[s].easy, ...CLUES[s].hard]) : pick(rng, CLUES[s].hard));
  const lefts = shuffle(rng, shapes).map((s) => ({ s, clue: clueFor(s) }));
  const rights = shuffle(rng, shapes);
  const DAT: Record<Quad, string> = { Quadrat: "zum Quadrat", Rechteck: "zum Rechteck", Raute: "zur Raute", Parallelogramm: "zum Parallelogramm", Drachen: "zum Drachen", "gleichschenkliges Trapez": "zum gleichschenkligen Trapez" };
  const AKK: Record<Quad, string> = { Quadrat: "das Quadrat", Rechteck: "das Rechteck", Raute: "die Raute", Parallelogramm: "das Parallelogramm", Drachen: "den Drachen", "gleichschenkliges Trapez": "das gleichschenklige Trapez" };
  const mistakes: { left: number; right: number; message: string; why: string; next: string }[] = [];
  lefts.forEach((l, i) => rights.forEach((r, j) => {
    if (l.s === r) return;
    mistakes.push({
      left: i, right: j,
      message: `Prüfe, ob alle Angaben des Steckbriefs ${DAT[r]} passen. ${NOM[r][0].toUpperCase()}${NOM[r].slice(1)} hat diese Eigenschaften: ${TRAIT[r]}`,
      why: `Mindestens eine Angabe des Steckbriefs gilt für ${AKK[r]} nicht.`,
      next: `Vergleiche den Steckbrief mit den Eigenschaften von ${AKK[r]}: ${TRAIT[r]}`,
    });
  }));
  const matchNode: Content = { t: "match", left: lefts.map((l) => l.clue), right: rights as string[], answer: lefts.map((l) => rights.indexOf(l.s)), mistakes };
  const steps: Step[] = [
    { ...step("Ordne jedem Steckbrief das passende Viereck zu.", [matchNode],
      "Gehe die Angaben jedes Steckbriefs durch: Seiten, Winkel, Symmetrieachsen, Diagonalen. Welche Vierecke bleiben übrig?",
      lefts.map((l) => `${l.clue} Das ist ${NOM[l.s]}, denn ${NOM[l.s]} hat ${TRAIT[l.s]}`).join(";\n")),
      hintRetry: "Streiche zuerst alle Vierecke, die eine Angabe des Steckbriefs nicht erfüllen. Zähle bei Symmetrieachsen die Linien, an denen du spiegeln kannst." },
  ];
  if (level === 3) {
    const yes = sample(rng, STATEMENTS.filter((p) => p.ok), 1);
    const no = sample(rng, STATEMENTS.filter((p) => !p.ok), 1);
    const more = sample(rng, STATEMENTS.filter((p) => !yes.includes(p) && !no.includes(p)), 1);
    const picks = shuffle(rng, [...yes, ...no, ...more]);
    const lines = picks.map((p) => text(`${p.text} `, { gap: "select", options: ["stimmt", "stimmt nicht"], answer: p.ok ? 0 : 1, mistakes: [{ option: p.ok ? 1 : 0, message: p.hint }] } as Inline));
    const houseStep = step("Denke an das Haus der Vierecke: Eine Sorte kann auch zu einer anderen gehören, wenn sie deren Eigenschaften hat. Welche Aussagen stimmen?", lines,
      "Prüfe jede Aussage: Hat die erste Figur alle Eigenschaften der zweiten?",
      picks.map((p) => `${p.text} Das ${p.ok ? "stimmt" : "stimmt nicht"}.`).join(";\n"));
    steps.push({ ...houseStep, keyInstruction: "Jetzt gilt das Haus der Vierecke: Eine Sorte kann auch zu einer anderen gehören, wenn sie deren Eigenschaften hat. Welche Aussagen stimmen?" });
  }
  const intro: Content = {
    ...text("Jeder Steckbrief gehört zu einem anderen Namen. Nimm den Namen, der am genauesten passt. Ein Quadrat ist zum Beispiel auch ein Rechteck, aber „Quadrat“ passt genauer."),
    // früherer Wortlaut, Fingerabdruck wie vorher
    keyAs: [text("Jedes Viereck gehört zu genau einer dieser Sorten. Ein Quadrat zählt hier nur als Quadrat, nicht als Rechteck oder Raute.")],
  };
  return { intro: [intro], steps };
}

// ===========================================================================
// knobel-parkett: Welche Vielecke füllen eine Fläche?

const PNAME: Record<number, [string, string]> = {
  3: ["Dreieck", "Dreiecke"], 4: ["Quadrat", "Quadrate"], 5: ["Fünfeck", "Fünfecke"], 6: ["Sechseck", "Sechsecke"],
  8: ["Achteck", "Achtecke"], 9: ["Neuneck", "Neunecke"], 10: ["Zehneck", "Zehnecke"], 12: ["Zwölfeck", "Zwölfecke"], 15: ["Fünfzehneck", "Fünfzehnecke"], 18: ["Achtzehneck", "Achtzehnecke"], 20: ["Zwanzigeck", "Zwanzigecke"], 24: ["Vierundzwanzigeck", "Vierundzwanzigecke"], 30: ["Dreißigeck", "Dreißigecke"],
};
const COUNT_WORD = ["", "ein", "zwei", "drei", "vier", "fünf", "sechs"];
const inner = (n: number) => ((n - 2) * 180) / n;

function listPolys(ns: number[]): string {
  const counts = new Map<number, number>();
  for (const n of ns) counts.set(n, (counts.get(n) ?? 0) + 1);
  const parts = [...counts.entries()].map(([n, c]) => `${COUNT_WORD[c]} ${PNAME[n][c > 1 ? 1 : 0]}`);
  return parts.length <= 1 ? parts.join("") : parts.slice(0, -1).join(", ") + " und " + parts[parts.length - 1];
}

/** bekannte Anordnungen, die genau 360° ergeben */
const FULL: number[][] = [[4, 8, 8], [3, 12, 12], [4, 6, 12], [3, 6, 3, 6], [3, 3, 3, 4, 4], [3, 3, 4, 3, 4], [3, 3, 3, 3, 6], [3, 4, 6, 4], [6, 6, 6], [4, 4, 4, 4], [3, 3, 3, 3, 3, 3]];

function parkett(level: Level, rng: Rng): Draft {
  const starts = ["Ein Boden soll lückenlos mit regelmäßigen Vielecken belegt werden.", "Mira legt Fliesen in Form regelmäßiger Vielecke.", "Ein Pflasterer plant einen Gehweg aus regelmäßigen Vielecken.", "Emil entwirft ein Muster aus regelmäßigen Vielecken."];
  const start = `${pick(rng, starts)} Alle Seiten sind gleich lang. Am Punkt P treffen mehrere Ecken zusammen.`;
  // keyAs: früherer Wortlaut („füllen den Raum“), Fingerabdruck wie vorher
  const intro: Content = {
    ...text(`${start} Sie füllen die Fläche um P lückenlos, wenn ihre Winkel zusammen genau 360° ergeben.`),
    keyAs: [text(`${start} Sie füllen den Raum um P, wenn ihre Winkel zusammen genau 360° ergeben.`)],
  };
  if (level === 1) {
    const n = pick(rng, [3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30]);
    const w = inner(n);
    const k = Math.floor(360 / w);
    const gapDeg = 360 - k * w;
    return {
      intro: [intro],
      steps: [
        { ...step(`Ein regelmäßiges ${neck(n)} hat n = ${n} Ecken. Wie groß ist ein Innenwinkel?`,
          [text("Ein Innenwinkel ist ", agap(w, { mistakes: [mk(360 / n, "Das ist der Winkel am Mittelpunkt, nicht an der Ecke.", "Teile die Winkelsumme des Vielecks durch die Zahl der Ecken."), mk((n - 2) * 180, "Das ist die Winkelsumme. Sie verteilt sich auf alle Ecken.", "Teile diese Summe durch die Zahl der Ecken.")] }), "° groß.")],
          `Wie groß ist die Winkelsumme im ${neck(n)}? Wie viel bekommt jede der ${n} Ecken?`,
          `Die Winkelsumme ist (${n} − 2) · 180° = ${deg((n - 2) * 180)}.; Jeder der ${n} Winkel hat ${deg(w)}.`),
          hintRetry: `Das ${neck(n)} zerfällt in ${n - 2} Dreiecke. Wie groß ist die Winkelsumme, und durch wie viele Ecken teilst du sie?` },
        step(`Wie viele ${PNAME[n][1]} passen höchstens um einen Punkt, ohne sich zu überlappen?`,
          [text("Es passen höchstens ", num(k, { width: 2, mistakes: [mk(k + 1, "Dann ergeben die Winkel mehr als 360°. Die Vielecke würden sich überlappen."), mk(k - 1, "Passt noch eines dazu? Rechne die Winkelsumme nach.")] }), ` ${PNAME[n][1]} um den Punkt.`)],
          `Wie oft passt ${deg(w)} in 360°? Denke an ganze Vielecke.`,
          (Number.isInteger(360 / w) ? `${deg(360)} : ${deg(w)} = ${fmt(360 / w)}.` : `${k} · ${deg(w)} = ${deg(k * w)} passt noch, ${k + 1} · ${deg(w)} = ${deg((k + 1) * w)} wäre zu viel.`) + `; Es passen ${k} ganze ${PNAME[n][1]}.`),
        step("Bleibt um den Punkt eine Lücke? Wie groß ist sie?",
          [text("Die Lücke ist ", agap(gapDeg, { mistakes: [mk(w - gapDeg, "Das ist der Winkel, der zu einem weiteren Vieleck noch fehlt. Wie groß ist die Lücke selbst?")].filter((m) => m.value !== gapDeg) }), "° groß.")],
          `Rechne ${k} · ${deg(w)}. Wie viel fehlt bis 360°?`,
          `${k} · ${deg(w)} = ${deg(k * w)}.; Bis 360° fehlen ${deg(gapDeg)}.${gapDeg === 0 ? " Es bleibt keine Lücke." : " Dort passt kein ganzes Vieleck mehr hinein."}`),
      ],
    };
  }
  if (level === 2) {
    // Anordnung am Punkt: bekannte volle Anordnung oder zufällig gemischte
    const wantV = pick(rng, [0, 1, 2]);
    const ns = retry(() => {
      if (wantV === 0) return shuffle(rng, pick(rng, FULL));
      const size = randInt(rng, 3, 5);
      const list = Array.from({ length: size }, () => pick(rng, [3, 4, 5, 6, 8, 9, 10, 12]));
      const s = sumOf(list.map(inner));
      if (s === 360 || (wantV === 1 ? s > 360 : s < 360)) return null;
      return new Set(list).size >= 2 || size === 3 ? list : null;
    });
    const kinds = [...new Set(ns)].sort((a, b) => a - b);
    const total = sumOf(ns.map(inner));
    const verdict = total === 360 ? 0 : total < 360 ? 1 : 2;
    const options = ["Die Winkel ergeben genau 360°.", "Die Winkel ergeben weniger als 360°, es bleibt eine Lücke.", "Die Winkel ergeben mehr als 360°, die Vielecke überlappen sich."];
    return {
      intro: [intro, text(`Am Punkt P treffen sich ${listPolys(ns)}.`)],
      steps: [
        step("Wie groß ist der Innenwinkel jeder Sorte?", [table(["Vieleck", "Innenwinkel"], kinds.map((n) => [PNAME[n][0], [num(inner(n), { width: 3, mistakes: [mk(360 / n, "Das ist der Winkel am Mittelpunkt, nicht an der Ecke.", "Teile die Winkelsumme des Vielecks durch die Zahl der Ecken."), mk((n - 2) * 180, "Das ist die Winkelsumme. Sie verteilt sich auf alle Ecken.", "Teile diese Summe durch die Zahl der Ecken.")] }), "°"]] as (string | Inline[])[]))],
          "Berechne für jede Sorte die Winkelsumme und teile sie durch die Zahl der Ecken.",
          kinds.map((n) => `Beim ${PNAME[n][0]} gilt (${n} − 2) · 180° : ${n} = ${deg(inner(n))}.`).join(";\n")),
        step(`Wie groß ist die Summe aller Winkel an P?`, [text("Die Summe ist ", agap(total, { mistakes: [mk(sumOf(kinds.map(inner)), "Jede Ecke zählt so oft, wie das Vieleck an P vorkommt.")].filter((m) => m.value !== total) }), "°.")],
          `Wie oft kommt jedes Vieleck an P vor? Addiere alle Winkel, auch gleiche mehrfach.`,
          `Die Summe ist ${ns.map((n) => deg(inner(n))).join(" + ")} = ${deg(total)}.`),
        step("Was bedeutet das für den Punkt P?", [choiceM(rng, options[verdict], options.filter((_, i) => i !== verdict),
          (o) => o.startsWith("Die Winkel ergeben genau") ? "Vergleiche die Summe aus Schritt 2 genau mit 360°. Stimmt es wirklich?" : "Vergleiche die Summe aus Schritt 2 mit 360°. Ist sie kleiner oder größer?", 3)],
          "Vergleiche die Summe aus Schritt 2 mit 360°.",
          total === 360 ? "Die Summe ist genau 360°." : total < 360 ? `Die Summe ${deg(total)} ist kleiner als 360°, es bleibt eine Lücke.` : `Die Summe ${deg(total)} ist größer als 360°, die Vielecke überlappen sich.`),
      ],
    };
  }
  // Stufe 3: ein Vieleck fehlt
  const combo = pick(rng, FULL);
  const kinds = [...new Set(combo)];
  const missing = pick(rng, kinds);
  const rest = [...combo];
  rest.splice(rest.indexOf(missing), 1);
  const restShown = shuffle(rng, rest);
  const wm = inner(missing);
  return {
    intro: [intro, {
      ...text(`Am Punkt P treffen sich ${listPolys(restShown)} und noch ein weiteres regelmäßiges Vieleck. Zusammen füllen sie die Fläche um P genau.`),
      keyAs: [text(`Am Punkt P treffen sich ${listPolys(restShown)} und noch ein weiteres regelmäßiges Vieleck. Zusammen füllen sie den Raum um P genau.`)],
    }],
    steps: [
      { ...step("Welches Vieleck fehlt? Berechne erst den Winkel, der noch fehlt, dann die Zahl der Ecken.",
        [text("Der fehlende Winkel ist ", agap(wm, { mistakes: [mk(360 - sumOf([...new Set(rest)].map(inner)), "Gleiche Vielecke zählen mehrfach. Jedes genannte Vieleck bringt seinen Winkel mit.", "Addiere die Innenwinkel aller genannten Vielecke, auch gleicher, und ziehe sie von 360° ab.")].filter((m) => m.value !== wm) }), "° groß."), text("Das fehlende Vieleck hat ", num(missing, { width: 2, mistakes: [mk(Math.round(360 / wm), "Das ist die Zahl der Vielecke dieser Sorte, die um einen Punkt passen würden. Gesucht ist die Zahl der Ecken.", "Probiere n = 3, 4, 5 … und rechne jeweils (n − 2) · 180° : n.")].filter((m) => m.value !== missing) }), " Ecken.")],
        "Berechne zuerst die Innenwinkel der genannten Vielecke und ziehe sie von 360° ab.",
        `Die genannten Vielecke haben zusammen ${deg(sumOf(rest.map(inner)))}.; Für das fehlende bleiben ${deg(360)} − ${deg(sumOf(rest.map(inner)))} = ${deg(wm)}.; Probiere n = 3, 4, 5 … : (n − 2) · 180° : n ergibt ${deg(wm)} für n = ${missing}, also ein ${PNAME[missing][0]}.`),
        hintRetry: "Ziehe die Summe der genannten Innenwinkel von 360° ab. Rechne dann den Innenwinkel für n = 3, 4, 5 … und suche den passenden." },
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
