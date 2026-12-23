// Klasse 7 · Kapitel 4 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu kongruenten Figuren.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Offene Antworten werden über Bedingungen geprüft (accept, sum), Begründungen
// sind eine Auswahl mit eigener Rückmeldung je falscher Option, Konstruktionen nutzen Zirkel und Punkt setzen.

import type { CircleGap, Content, FigureItem, GridPointGap, Pt, SketchItem, Step } from "../types";
import {
  ALL, block, choiceBal, choiceM, fmt, type Inline, mk, multiChoiceM, NAMES7, pick, randInt, retry, sample, selectM, sgap, shuffle, step, table, text,
  type BlockDef, type Draft, type Level, type Rng,
} from "./util-f7-knobel";

const deg = (x: number) => (x * Math.PI) / 180;
const r1 = (v: number) => Math.round(v * 10) / 10;

// ===========================================================================
/** Vermutung ohne Wertung: Jede Wahl zählt, die Prüfung folgt danach. */
const vote = (instruction: string, content: Content[], options: string[], answer: number, hint: string): Step =>
  step(instruction, [...content, { t: "choice", options, answer: [answer], free: true }], hint,
    "Das war deine Vermutung. In den nächsten Schritten prüfst du sie.");

// ===========================================================================
// knobel-kong-reichen: Der Zeuge (welche dritte Angabe legt das Dreieck fest?)

const VERDICTS = ["genau ein Dreieck", "zwei verschiedene Dreiecke", "kein Dreieck"];

function reichen(level: Level, rng: Rng): Draft {
  const c = pick(rng, [5, 6, 7, 8]); // cm, 1 Kästchen = 0,5 cm
  const h = c / 2; // Abstand von B zum Schenkel bei α = 30°
  const L = 2 * c; // Kästchen
  const A: Pt = [1, c + 4];
  const B: Pt = [1 + L, c + 4];
  const E: Pt = [r1(1 + (L + 3) * Math.cos(deg(30))), r1(c + 4 - (L + 3) * Math.sin(deg(30)))];
  const items: FigureItem[] = [
    { k: "segment", from: A, to: B }, { k: "segment", from: A, to: E, extend: "ray" },
    { k: "angle", at: A, a: B, b: E, label: "30°", r: 2.4 },
    { k: "point", at: A, label: "A" }, { k: "point", at: B, label: "B" },
    { k: "text", at: [1 + c, c + 5], text: `c = ${fmt(c)} cm` },
  ];
  const fig: Content = { t: "figure", width: L + 3, height: c + 6, grid: true, tool: "geodreieck", items };
  const story = text(`Kommissarin ${pick(rng, ["Kaya", "Brandt", "Yilmaz", "Novak", "Weber", "Sommer"])} sucht ein dreieckiges Versteck ABC. Sicher weiß sie nur: c = AB = ${fmt(c)} cm und α = 30°. C liegt irgendwo auf dem Strahl von A aus. Ein Zeuge verkauft ihr genau eine weitere Angabe. Ein Kästchen sind 0,5 cm.`);

  const beta = pick(rng, [40, 50, 60, 70, 80, 100]);
  const betaBig = pick(rng, [155, 160, 170]);
  const b = pick(rng, [3, 4, 8, 9]);
  const aLong = c + randInt(rng, 1, 3);
  const aShort = r1(h - pick(rng, [0.5, 1, 1.5]));
  const aMid = r1(h + pick(rng, [0.5, 1, 1.5]));
  const rows: { given: string; v: 0 | 1 | 2; why: string }[] = [
    { given: `β = ${beta}°`, v: 0, why: "Eine Seite und die zwei anliegenden Winkel legen das Dreieck fest (wsw)." },
    { given: `β = ${betaBig}°`, v: 2, why: `30° + ${betaBig}° ist mindestens 180°, mehr als die Winkelsumme erlaubt.` },
    { given: `b = AC = ${fmt(b)} cm`, v: 0, why: "Zwei Seiten und der eingeschlossene Winkel legen das Dreieck fest (sws)." },
    { given: `a = BC = ${fmt(aLong)} cm`, v: 0, why: "Der Winkel liegt der längeren Seite gegenüber (SsW)." },
    { given: `a = BC = ${fmt(aShort)} cm`, v: 2, why: `Der Kreis um B erreicht den Strahl nicht, denn der Abstand ist ${fmt(h)} cm.` },
    { given: `a = BC = ${fmt(aMid)} cm`, v: 1, why: "Der Kreis um B schneidet den Strahl zweimal." },
  ];
  const chosen = level === 1 ? shuffle(rng, [rows[0], rows[1], rows[2], rows[4], rows[5]]) : shuffle(rng, [rows[0], rows[2], rows[3], rows[4], rows[5]]);
  const grid: Content = {
    t: "table", head: [["Der Zeuge sagt …"], ["Dann gibt es …"]],
    rows: chosen.map((r) => [[r.given], [selectM(VERDICTS, r.v, () => `Zeichne die Angabe ${r.given} zu c und α dazu. Wie viele Punkte C entstehen auf dem Strahl?`)]]),
  };
  const tableStep: Step = {
    ...step("Wie viele Dreiecke ABC passen zu jeder Angabe?", [fig, grid],
      "Zeichne jede Angabe in Gedanken dazu. Bei a: Schlage einen Kreis um B. Wie oft trifft er den Strahl?",
      chosen.map((r) => `${r.given}: ${VERDICTS[r.v]}. ${r.why}`).join("; ")),
    hintRetry: "Nimm das Geodreieck und miss, wie weit B vom Strahl entfernt ist. Vergleiche diese Länge mit a.",
  };
  const always = choiceM(rng, "die Länge von b = AC", ["die Länge von a = BC", "die Größe des Winkels β", "die Größe des Winkels γ"], (o) =>
    o.includes("a = BC") ? "Probiere einen ganz kurzen und einen mittleren Wert für a. Gibt es dann immer genau ein Dreieck?"
      : "Probiere einen sehr großen Winkel. Schließt sich das Dreieck dann noch?", 4);
  const alwaysStep: Step = step("Die Kommissarin kennt den Wert noch nicht. Welche Angabe führt bei jedem Wert zu genau einem Dreieck?", [fig, always],
    "Probiere bei jeder Angabe sehr kleine und sehr große Werte aus. Geht immer noch genau ein Dreieck?",
    "Mit b ist der Punkt C auf dem Strahl durch eine Länge festgelegt, egal wie groß b ist (sws).; Bei a, β und γ gibt es Werte, die kein Dreieck oder zwei Dreiecke ergeben.");
  if (level === 1) return { intro: [story], steps: [tableStep, alwaysStep] };

  const two: Step = {
    ...step("Der Zeuge nennt a = BC. Gib eine Länge an, bei der es zwei verschiedene Dreiecke gibt.", [
      fig, text("a = ", sgap(r1(h + 0.5), { width: 4, decimal: true, unit: "cm", accept: `x > ${h} and x < ${c}`, acceptMessage: "Bei dieser Länge gibt es nicht zwei Dreiecke. Schlage in Gedanken den Kreis um B: Wie oft trifft er den Strahl rechts von A?" }))],
      "Der Kreis um B soll den Strahl zweimal treffen. Darf er zu klein oder so groß sein, dass er hinter A schneidet?",
      `Der Kreis muss den Strahl erreichen: a ist länger als der Abstand ${fmt(h)} cm.; Er darf A nicht überschreiten: a ist kürzer als c = ${fmt(c)} cm.; Jede Länge dazwischen ist richtig, zum Beispiel ${fmt(r1(h + 0.5))} cm.`),
    hintRetry: "Miss mit dem Geodreieck den kürzesten Abstand von B zum Strahl. Vergleiche ihn auch mit der Strecke AB.",
  };
  if (level === 2) return { intro: [story], steps: [tableStep, two, alwaysStep] };

  const touch: Step = {
    ...step("Jetzt eine Länge für a, die kürzer als c ist und trotzdem nur ein einziges Dreieck ergibt.", [
      fig, text("a = ", sgap(h, { width: 4, decimal: true, unit: "cm", tolerance: 0.1, mistakes: [mk(c, "Diese Länge ist nicht kürzer als c. Suche eine kürzere.")] }))],
      "Wann trifft ein Kreis einen Strahl nur in genau einem Punkt, ohne ihn zu schneiden?",
      `Der Kreis um B berührt den Strahl nur, wenn sein Radius gleich dem Abstand von B zum Strahl ist.; Dieser Abstand ist ${fmt(h)} cm, die Hälfte von c.; Dann ist der Winkel bei C ein rechter Winkel.`),
    hintRetry: "Mache den Kreis um B langsam kleiner, bis die beiden Schnittpunkte zusammenfallen. Miss dann den Radius mit dem Geodreieck.",
  };
  const all = multiChoiceM(rng, [`a ist ${fmt(c)} cm oder länger`, `a ist genau ${fmt(h)} cm`], [`a liegt zwischen ${fmt(h)} cm und ${fmt(c)} cm`, `a ist kürzer als ${fmt(h)} cm`], (o, right) =>
    right ? "Du hast einen Fall vergessen. Prüfe sehr lange a und den Fall, in dem der Kreis den Strahl nur berührt."
      : o.includes("zwischen") ? "Zeichne ein a in diesem Bereich. Wie oft trifft der Kreis den Strahl?" : "Ist a so kurz, erreicht der Kreis den Strahl dann?");
  return {
    intro: [story],
    steps: [two, touch, step("Wann gibt es zu a genau ein Dreieck? Wähle alle passenden Fälle.", [all],
      "Denke an deine beiden Antworten. Was passiert, wenn der Kreis um B hinter A schneidet?",
      `Ist a ${fmt(c)} cm oder länger, liegt kein zweiter Schnittpunkt auf dem Strahl, es bleibt ein Dreieck.; Ist a genau ${fmt(h)} cm, berührt der Kreis den Strahl nur.; Dazwischen gibt es zwei Dreiecke, darunter keines.`), alwaysStep],
  };
}

// ===========================================================================
// knobel-kong-streichholz: Streichholz-Dreiecke

/** alle nicht kongruenten Dreiecke (a ≤ b ≤ c) mit ganzzahligen Seiten und Umfang n */
function triples(n: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 1; a <= n; a++) for (let b = a; b <= n; b++) {
    const c = n - a - b;
    if (c >= b && a + b > c) out.push([a, b, c]);
  }
  return out;
}

/** ein Streichholz von p nach q: Holz als Linie, Kopf als Punkt am Ende q */
const match = (p: Pt, q: Pt): SketchItem[] => [
  { k: "line", from: p, to: [p[0] + (q[0] - p[0]) * 0.93, p[1] + (q[1] - p[1]) * 0.93], thick: true },
  { k: "circle", center: [p[0] + (q[0] - p[0]) * 0.9, p[1] + (q[1] - p[1]) * 0.9], r: 0.11, fill: "coral", color: "coral" },
];
const pile = (n: number): Content => ({
  t: "sketch", width: n * 0.55 + 0.4, height: 1.4, alt: `${n} Streichhölzer nebeneinander`,
  items: Array.from({ length: n }, (_, i) => match([0.45 + i * 0.55, 0.2], [0.45 + i * 0.55, 1.2])).flat(),
});
/** Grundseite c, darauf von beiden Enden die beiden kürzeren Seiten, die sich nicht treffen */
function openShape(a: number, b: number, c: number): Content {
  const dirA: Pt = [Math.cos(deg(28)), Math.sin(deg(28))];
  const dirB: Pt = [-Math.cos(deg(28)), Math.sin(deg(28))];
  const chain = (from: Pt, d: Pt, k: number) => Array.from({ length: k }, (_, i) => match([from[0] + d[0] * i, from[1] + d[1] * i], [from[0] + d[0] * (i + 1), from[1] + d[1] * (i + 1)])).flat();
  return {
    t: "sketch", width: c + 1, height: Math.max(a, b) * dirA[1] + 1,
    alt: `Eine lange Seite aus ${c} Hölzern, darauf zwei Seiten aus ${a} und ${b} Hölzern, die sich nicht treffen`,
    items: [...chain([0.5, 0.3], [1, 0], c), ...chain([0.5, 0.3], dirA, a), ...chain([0.5 + c, 0.3], dirB, b)],
  };
}

function streichholz(level: Level, rng: Rng): Draft {
  const n = level === 1 ? pick(rng, [9, 11, 12]) : level === 2 ? pick(rng, [14, 15, 16, 17, 18]) : pick(rng, [13, 15, 17, 19]);
  const all = triples(n);
  const name = pick(rng, NAMES7);
  const maxSide = Math.floor((n - 1) / 2);
  const two = sample(rng, all, 2);
  const f = (name: string, t: [number, number, number]): Content => text(`${name}: `, ...shuffle(rng, t).flatMap((v, i): Inline[] => [i ? " und " : "", sgap(v, {
    width: 2,
    accept: `x >= 1 and x <= ${maxSide}`,
    acceptMessage: "Diese Seite passt nicht. Jede Seite hat mindestens 1 Streichholz und ist kürzer als die beiden anderen zusammen, sonst schließt sich das Dreieck nicht.",
    sum: { group: name, total: n, family: "streich", message: `Zusammen sind es nicht ${fmt(n)} Streichhölzer. Rechne die drei Seiten zusammen.` },
  })]));
  const bad = ((): [number, number, number] => { const c = Math.ceil(n / 2) + 1; const a = 2; return [...[a, n - a - c].sort((p, q) => p - q), c] as [number, number, number]; })();
  const badSum = bad[0] + bad[1];
  const reason = choiceBal(rng, "Zwei Seiten zusammen sind nicht länger als die dritte.", [
    "Die Streichhölzer reichen nicht für ein Dreieck.",
    "Alle drei Seiten müssen verschieden lang sein.",
    "Die längste Seite muss doppelt so lang sein wie die kürzeste.",
    "Die Seiten sind nicht gleich lang.",
    "Bei einem Dreieck muss die längste Seite genauso lang sein wie die beiden anderen zusammen.",
  ], (option) => option.startsWith("Die Streichhölzer")
    ? `Mit ${fmt(n)} Streichhölzern hast du selbst Dreiecke gelegt. Was ist bei (${bad.join(", ")}) anders?`
    : option.startsWith("Bei einem Dreieck muss")
      ? `Dann wären ${bad[0]} + ${bad[1]} genau ${bad[2]}. Würden sich die Enden dann zu einem Dreieck treffen oder nur eine Linie bilden?`
      : `Schau auf das Bild: Wie lang sind die beiden kürzeren Seiten zusammen? Vergleiche mit der langen Seite.`, 4);
  const guessOf = (k: number) => {
    const opts = [k - 2, k - 1, k, k + 1].map((v) => Math.max(1, v));
    const set = [...new Set(opts)];
    while (set.length < 4) set.push(set[set.length - 1] + 1);
    return set.sort((p, q) => p - q);
  };
  const guess = guessOf(all.length);
  const guessStep = vote(`Vermute zuerst: Wie viele verschiedene Dreiecke kannst du mit genau ${n} Streichhölzern legen? Zwei Dreiecke sind gleich, wenn sie kongruent sind.`,
    [pile(n)], guess.map(String), guess.indexOf(all.length), "Schätze, du darfst später nachprüfen.");
  const twoStep: Step = {
    ...step(`Lege zwei nicht kongruente Dreiecke mit genau ${n} Streichhölzern. Jede Seite besteht aus ganzen Hölzern. Gib die drei Seiten an.`,
      [pile(n), f("Dreieck 1", two[0]), f("Dreieck 2", two[1])],
      `Die drei Seiten ergeben zusammen ${fmt(n)}. Wie lang darf eine einzelne Seite höchstens sein, damit sich ein Dreieck schließt?`,
      `Zusammen müssen die Seiten ${fmt(n)} ergeben, und jede Seite muss kürzer sein als die Summe der beiden anderen.; Zum Beispiel ${two[0].join(", ")} und ${two[1].join(", ")}.`),
    hintRetry: `Die beiden kürzeren Seiten müssen zusammen länger sein als die längste. Wie lang darf die längste dann höchstens sein, wenn alle drei ${fmt(n)} ergeben?`,
  };
  const whyStep: Step = step(`Jemand legt (${bad.join(", ")}) und das Dreieck klappt nicht zu. Warum?`, [openShape(...bad), reason],
    `Welche zwei Seiten musst du zusammen mit der dritten vergleichen?`,
    `Die zwei kürzeren Seiten ${fmt(bad[0])} und ${fmt(bad[1])} sind zusammen ${fmt(badSum)} lang. Das ist nicht länger als ${fmt(bad[2])}.; In jedem Dreieck müssen zwei Seiten zusammen länger sein als die dritte.`);
  const countGap = (m: number): Content => {
    const list = triples(m);
    let eq = 0;
    for (let a = 1; a <= m; a++) for (let b = a; b <= m; b++) { const c = m - a - b; if (c >= b && a + b >= c) eq++; }
    return text("Anzahl: ", sgap(list.length, { width: 2, mistakes: eq !== list.length ? [mk(eq, "Du zählst einen Fall mit, in dem sich das Dreieck nicht schließt. Zwei Seiten zusammen müssen länger sein als die dritte.")] : [] }));
  };
  const listText = (m: number) => `Alle Möglichkeiten: ${triples(m).map((t) => `(${t.join(", ")})`).join(", ")}.; Das sind ${fmt(triples(m).length)} verschiedene Dreiecke.`;
  const countStep = (m: number, instr: string, content: Content[]): Step => ({
    ...step(instr, [...content, countGap(m)],
      "Ordne nach der längsten Seite: Welche längste Seite ist überhaupt möglich, und welche zwei Seiten passen dazu?",
      listText(m)),
    hintRetry: "Beginne mit der kürzesten Seite 1 und suche alle passenden Paare. Dann mit 2, und so weiter.",
  });
  if (level === 1) return { steps: [guessStep, twoStep, countStep(n, `Prüfe jetzt deine Vermutung. Wie viele nicht kongruente Dreiecke gibt es insgesamt mit ${n} Streichhölzern? Zähle deine beiden mit.`, [pile(n)]), whyStep] };
  if (level === 2) return { steps: [guessStep, countStep(n, `Finde jetzt alle. Wie viele nicht kongruente Dreiecke gibt es mit ${n} Streichhölzern?`, [pile(n)]), whyStep] };
  const more = vote(`Jetzt kommt ein Streichholz dazu, also ${n + 1}. Was vermutest du: Wie viele verschiedene Dreiecke gibt es dann?`, [pile(n + 1)],
    ["mehr als vorher", "genauso viele", "weniger als vorher"], 2, "Vermute, dann zähle nach.");
  return {
    steps: [countStep(n, `${name} hat ${n} Streichhölzer. Wie viele nicht kongruente Dreiecke kann man damit legen, wenn man alle benutzt?`, [pile(n)]), more,
      countStep(n + 1, `Zähle nach: Wie viele sind es mit ${n + 1} Streichhölzern?`, [pile(n + 1)])],
  };
}

// ===========================================================================
// knobel-kong-karte: Die gefälschte Schatzkarte (Dreiecke schräg auf dem Gitter)

type V2 = [number, number];
interface Tri { pts: [V2, V2, V2]; sides: number[]; key: string; area2: number }
const d2 = (p: V2, q: V2) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

/** Gitterdreiecke in einem 4×4-Feld: alle Seiten schräg und verschieden lang, kein rechter Winkel */
const TRIS: Tri[] = (() => {
  const pts: V2[] = [];
  for (let x = 0; x <= 4; x++) for (let y = 0; y <= 4; y++) pts.push([x, y]);
  const out: Tri[] = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
    const [A, B, C] = [pts[i], pts[j], pts[k]];
    if ([[A, B], [B, C], [C, A]].some(([p, q]) => p[0] === q[0] || p[1] === q[1])) continue;
    const area2 = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]));
    if (area2 < 6) continue;
    const s = [d2(A, B), d2(B, C), d2(C, A)];
    if (new Set(s).size < 3 || s.includes(25)) continue;
    const m = Math.max(...s);
    if (s.reduce((p, q) => p + q, 0) === 2 * m) continue;
    out.push({ pts: [A, B, C], sides: s, key: [...s].sort((p, q) => p - q).join(","), area2 });
  }
  return out;
})();
const shared = (a: Tri, b: Tri) => a.sides.filter((v) => b.sides.includes(v)).length;

/** die acht Drehungen und Spiegelungen des Gitters */
const SYM: ((p: V2) => V2)[] = [
  ([x, y]) => [x, y], ([x, y]) => [-y, x], ([x, y]) => [-x, -y], ([x, y]) => [y, -x],
  ([x, y]) => [-x, y], ([x, y]) => [x, -y], ([x, y]) => [y, x], ([x, y]) => [-y, -x],
];
function moved(pts: readonly V2[], s: number, ox: number, oy: number): V2[] {
  const q = pts.map((p) => SYM[s](p));
  const mx = Math.min(...q.map((p) => p[0])), my = Math.min(...q.map((p) => p[1]));
  return q.map(([x, y]) => [x - mx + ox, y - my + oy] as V2);
}

function karte(level: Level, rng: Rng): Draft {
  const fits = (o: Tri, f: Tri) => level === 1
    ? shared(o, f) <= 1 && Math.abs(o.area2 - f.area2) <= 4
    : level === 2
      ? shared(o, f) === 2 && Math.abs(o.area2 - f.area2) >= 2 && Math.abs(o.area2 - f.area2) <= 5
      : shared(o, f) === 2 && o.area2 === f.area2;
  const { orig, fake } = retry(() => {
    const o = pick(rng, TRIS);
    const cands = TRIS.filter((f) => f.key !== o.key && fits(o, f));
    return cands.length ? { orig: o, fake: pick(rng, cands) } : null;
  });
  const copies = level === 1 ? 3 : 4;
  const names = ["A", "B", "C", "D"].slice(0, copies);
  const fakeAt = randInt(rng, 0, copies - 1);
  const syms = sample(rng, [1, 2, 3, 4, 5, 6, 7], copies);
  const slots: V2[] = [[7, 1], [13, 1], [4, 7], [10, 7]];
  const polygons = [{ points: moved(orig.pts, 0, 1, 1) as Pt[], label: "O" },
    ...names.map((label, i) => ({ points: moved((i === fakeAt ? fake : orig).pts, syms[i], ...slots[i]) as Pt[], label }))];
  const board: Content = { t: "grid", cols: 18, rows: 12, polygons };
  const fakeName = names[fakeAt];
  const which: Content = {
    t: "choice", options: names.map((x) => `Dreieck ${x}`), answer: [fakeAt],
    mistakes: names.flatMap((x, i) => i === fakeAt ? [] : [{
      option: i,
      message: `Vergleiche alle drei Seiten von Dreieck ${x} mit dem Original: Wie viele Kästchen geht jede Seite nach rechts oder links, wie viele nach oben oder unten?`,
    }]),
  };
  const step2 = choiceBal(rng, "Eine Seite hat Kästchenschritte, die das Original bei keiner Seite hat.", [
    "Es ist anders gedreht als das Original, also ist es nicht kongruent.",
    "Es ist gespiegelt, und ein Spiegelbild ist nie kongruent zum Original.",
    "Es liegt an einer anderen Stelle der Karte als das Original.",
    "Keine seiner Seiten verläuft waagrecht oder senkrecht, deshalb passt es nicht.",
  ], (o) => o.includes("gedreht") ? "Drehe in Gedanken eines der echten Dreiecke. Ändert sich dabei eine Seitenlänge?"
    : o.includes("gespiegelt") ? "Ein Spiegelbild hat dieselben Seitenlängen. Ist es dann kongruent?"
      : o.includes("Stelle") ? "Verschieben ändert keine Länge. Was unterscheidet die Fälschung wirklich?"
        : "Auch die Seiten des Originals sind schräg. Vergleiche die Schritte jeder Seite.", 4);

  // Kopie zu Ende zeichnen: P und Q stehen schon, R wird gesetzt
  const s = pick(rng, [1, 2, 3, 4, 5, 6, 7]);
  const img = moved(orig.pts, s, 9, 2);
  const [P, Q, R0] = img;
  const ac = d2(orig.pts[0], orig.pts[2]), bc = d2(orig.pts[1], orig.pts[2]);
  const places: V2[] = [];
  for (let x = 0; x <= 18; x++) for (let y = 0; y <= 9; y++) {
    const r: V2 = [x, y];
    const u = d2(P, r), v = d2(Q, r);
    if ((u === ac && v === bc) || (u === bc && v === ac)) places.push(r);
  }
  const accept = places.filter((r) => r[0] !== R0[0] || r[1] !== R0[1]);
  const o2 = moved(orig.pts, 0, 1, 2);
  const finish: Content = {
    t: "grid", cols: 18, rows: 9, polygons: [{ points: o2 as Pt[], label: "O" }],
    lines: [{ from: P as Pt, to: Q as Pt }], points: [{ at: P as Pt, label: "P" }, { at: Q as Pt, label: "Q" }],
    place: [{ gap: "gridpoint", label: "R", answer: R0 as Pt, accept: accept as Pt[] }],
  };
  const stepsDef: Step[] = [
    { ...step("Welches Dreieck ist die Fälschung?", [board, which],
      "Vergleiche Seiten, nicht die Lage. Wie beschreibst du eine schräge Seite mit Kästchen?",
      `Jede Seite beschreibst du durch zwei Schritte, zum Beispiel 3 Kästchen quer und 1 Kästchen hoch. Gedreht vertauschen sie sich.; Dreieck ${fakeName} hat eine Seite, die im Original nicht vorkommt.`),
      hintRetry: "Schreibe für das Original zu jeder Seite die beiden Schrittzahlen auf, zum Beispiel 3 und 1. Suche diese Paare in jedem Dreieck." },
    step("Woran hast du es sicher erkannt?", [step2],
      "Welcher Kongruenzsatz braucht alle drei Seiten?",
      "Stimmen alle drei Seiten überein, sind die Dreiecke kongruent (sss), auch gedreht oder gespiegelt.; Weicht eine Seite ab, ist es eine Fälschung."),
    { ...step("Unter einer echten Kopie liegt der Schatz. Die Seite PQ ist schon gezeichnet. Setze die dritte Ecke R.", [finish],
      "Welche Seite des Originals ist so lang wie PQ? Wie weit ist dann R von P und von Q entfernt?",
      "Die Seite PQ entspricht einer Seite des Originals.; R liegt von P und Q genau so weit entfernt wie die dritte Ecke des Originals von den Enden dieser Seite."),
      hintRetry: "Beschreibe die beiden anderen Seiten des Originals in Kästchenschritten. Trage sie von P oder Q aus ab, auch gedreht oder gespiegelt." },
  ];
  return { intro: [text(`Ein Pirat hat sein Schatzdreieck O ${copies === 3 ? "dreimal" : "viermal"} auf der Karte abgezeichnet, mal gedreht, mal gespiegelt. Einmal hat er sich vermalt.`)], steps: stepsDef };
}

// ===========================================================================
// knobel-kong-zweimal: Zwei Dreiecke aus denselben Angaben (SsW mit Winkel gegenüber der kürzeren Seite)

const seg = (from: Pt, to: Pt, extra: Record<string, unknown> = {}): FigureItem => ({ k: "segment", from, to, ...extra } as FigureItem);
const pointItem = (at: Pt, label: string): FigureItem => ({ k: "point", at, label });
const rpt = (p: Pt): Pt => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];

function zweimal(level: Level, rng: Rng): Draft {
  // Fälle: 2 = zwei Dreiecke, 1 = eines (a ≥ b), 0 = keines (a < b · sin α)
  const kind: 0 | 1 | 2 = level === 1 ? 2 : (pick(rng, level === 2 ? [1, 2] : [0, 1, 2]) as 0 | 1 | 2);
  const alpha = level === 3 ? 30 : pick(rng, [30, 35, 40, 45]);
  const b = pick(rng, [8, 10, 12]); // in Kästchen, 1 Kästchen = 0,5 cm
  const s = b * Math.sin(deg(alpha));
  const a = retry(() => {
    const v = kind === 2 ? randInt(rng, Math.ceil(s) + 1, b - 1) : kind === 1 ? randInt(rng, b + 1, b + 2) : randInt(rng, 2, Math.floor(s) - 1);
    if (kind === 2) { const h = Math.sqrt(v * v - s * s); return h >= 1.5 ? v : null; }
    return v >= 2 ? v : null;
  });
  const disc = a * a - s * s;
  const sq = disc > 0 ? Math.sqrt(disc) : 0;
  const base = b * Math.cos(deg(alpha));
  const d1 = base - sq, d2 = base + sq;
  const dx = 2, dy = Math.ceil(s) + 2;
  const sh = (p: Pt): Pt => [p[0] + dx, p[1] + dy];
  const A: Pt = sh([0, 0]);
  const C: Pt = sh([base, -s]);
  const far = Math.max(d2, b) + 3;
  const rayEnd: Pt = sh([far, 0]);
  const items: FigureItem[] = [
    seg(A, rayEnd), seg(A, C), pointItem(A, "A"), pointItem(C, "C"),
    { k: "angle", at: A, a: rayEnd, b: C, label: `${alpha}°`, r: 2.6 } as FigureItem,
  ];
  const roles: Pt[] = [];
  const places: GridPointGap[] = [];
  const mistakesAt = (p: Pt[]): GridPointGap["mistakes"] => [
    { at: A, message: "A ist der Scheitel des Winkels, nicht der gesuchte Schnittpunkt." },
    { at: C, message: "C ist der Mittelpunkt des Kreises, nicht der Schnittpunkt." },
  ].filter(() => p.length >= 0);
  const circle: CircleGap = { gap: "circle", center: C, r: a, label: "Kreis um C" };
  if (kind === 2) {
    const B1: Pt = sh([d1, 0]), B2: Pt = sh([d2, 0]);
    roles.push(B1, B2);
    places.push(
      { gap: "gridpoint", label: "B₁", answer: rpt(B1), tolerance: 0.3, accept: [rpt(B2)], onCircles: [0], rayFrom: [A, rayEnd], distinctFrom: [1], mistakes: mistakesAt([]) },
      { gap: "gridpoint", label: "B₂", answer: rpt(B2), tolerance: 0.3, accept: [rpt(B1)], onCircles: [0], rayFrom: [A, rayEnd], distinctFrom: [0], mistakes: mistakesAt([]) },
    );
  } else if (kind === 1) {
    const B: Pt = sh([d2, 0]);
    roles.push(B);
    places.push({ gap: "gridpoint", label: "B", answer: rpt(B), tolerance: 0.3, onCircles: [0], rayFrom: [A, rayEnd], mistakes: mistakesAt([]) });
  }
  const width = Math.ceil(Math.max(far + dx, dx + a + base) + 2);
  const height = Math.ceil(dy + 2);
  const fig = (extra: Partial<Extract<Content, { t: "figure" }>>): Content => ({ t: "figure", width, height, grid: true, items, ...extra } as Content);
  const dist = (p: Pt) => p[0] - A[0];
  const cmOf = (kaestchen: number) => r1(kaestchen * 0.5);
  const steps: Step[] = [];
  const ctext = `${fmt(cmOf(a))} cm`;
  const bText = `${fmt(cmOf(b))} cm`;
  const countChoice: Content = {
    t: "choice", options: ["kein Dreieck", "genau ein Dreieck", "zwei verschiedene Dreiecke"], answer: [kind],
    mistakes: [0, 1, 2].filter((i) => i !== kind).map((i) => ({
      option: i,
      message: i === 0 ? "Prüfe, ob der Kreis um C den freien Schenkel überhaupt erreicht. Ist der Abstand von C zum Schenkel kleiner als der Radius?"
        : i === 1 ? "Der Kreis um C schneidet den freien Schenkel vielleicht öfter. Wie oft liegt ein Schnittpunkt auf dem Strahl, nicht dahinter?"
          : "Wie oft schneidet der Kreis um C den Schenkel auf der richtigen Seite von A? Zähle die Schnittpunkte auf dem Strahl.",
    })),
  };
  const intro = text(`Gegeben sind α = ${alpha}°, b = AC = ${bText} und a = BC = ${ctext}. Der Winkel α liegt bei A, die Seite a liegt ihm gegenüber. Der Punkt C und der Schenkel von A aus sind schon gezeichnet. Ein Kästchen sind 0,5 cm.`);
  if (level === 1) steps.push(vote("Vermute zuerst: Wie viele verschiedene Dreiecke ABC passen zu diesen Angaben?", [fig({})],
    ["kein Dreieck", "genau ein Dreieck", "zwei verschiedene Dreiecke"], 2, "Stell dir den Zirkel in C vor."));
  if (level >= 2) steps.push({ ...step("Wie viele verschiedene Dreiecke ABC gibt es mit diesen Angaben?", [fig({}), countChoice],
    `Der Punkt B liegt auf dem freien Schenkel und hat von C den Abstand ${ctext}. Wie oft kann das passieren?`,
    kind === 2 ? "Der Kreis um C mit dem Radius a schneidet den Schenkel zweimal, auf dem Strahl liegen beide Schnittpunkte. Es gibt zwei verschiedene Dreiecke."
      : kind === 1 ? "Der Kreis um C schneidet den Strahl nur einmal. Der zweite Schnittpunkt liegt hinter A, also nicht auf dem Schenkel. Es gibt genau ein Dreieck."
        : "Der Kreis um C erreicht den Schenkel nicht, denn a ist kürzer als der Abstand von C zum Schenkel. Es gibt kein Dreieck."),
    hintRetry: "Zeichne den Kreis um C mit dem Radius a. Wo schneidet er den freien Schenkel?" });
  steps.push({ ...step(level === 1 ? "Zeichne den Kreis um C mit dem Radius a und setze alle Punkte B, die zu einem Dreieck passen. Beschrifte sie B₁ und B₂." : "Zeichne den Kreis um C mit dem Radius a und setze alle Punkte B, die zu einem Dreieck passen.",
    [fig({ compass: [circle], ...(places.length ? { place: places } : {}) })],
    `B liegt auf dem freien Schenkel und ist ${ctext} von C entfernt. Wo ist das?`,
    kind === 2 ? "Der Kreis um C mit dem Radius a schneidet den Schenkel in zwei Punkten B₁ und B₂.; Zu jedem der beiden Punkte gehört ein Dreieck ABC mit den gegebenen Angaben."
      : kind === 1 ? "Der Kreis um C mit dem Radius a schneidet den Strahl nur einmal.; Der zweite Schnittpunkt liegt auf der anderen Seite von A, er gehört nicht zum Schenkel."
        : "Der Kreis um C mit dem Radius a erreicht den Schenkel nicht.; Es gibt keinen Schnittpunkt, also kein Dreieck."),
    hintRetry: `Stich mit dem Zirkel in C ein und stelle den Radius ${ctext} ein. Welche Punkte des Schenkels liegen auf dem Kreis?` });
  const why = kind === 2
    ? choiceBal(rng, "a ist kürzer als b, aber länger als der Abstand von C zum Schenkel. Darum schneidet der Kreis um C ihn zweimal.", [
      "a ist kürzer als b, und dann gibt es immer genau zwei Dreiecke, egal wie kurz a ist.",
      "Der Winkel α ist zu klein, deshalb passt er zu zwei Seiten.",
      "Die Seite a ist länger als b, deshalb gibt es zwei Dreiecke.",
      "Bei SsW gibt es immer zwei Dreiecke, egal wo der Winkel liegt.",
      "Es gibt nur ein Dreieck.",
      "Zu jeder Seite und jedem Winkel gibt es zwei Dreiecke, weil man den Schenkel nach links oder nach rechts legen kann.",
    ], (option) => option.startsWith("a ist kürzer")
      ? "Stell dir einen sehr kleinen Radius a vor. Erreicht der Kreis um C den Schenkel dann noch?"
      : option.startsWith("Der Winkel α ist")
      ? "Die Größe des Winkels allein erklärt es nicht. Vergleiche a und b: Welche Seite ist länger?"
      : option.startsWith("Die Seite a ist")
        ? `Vergleiche ${ctext} und ${bText}: Welche der beiden Seiten ist die längere?`
        : "Es kommt darauf an, wo der Winkel liegt. Liegt er der längeren Seite gegenüber, gibt es nur ein Dreieck.", 4)
    : kind === 1
      ? choiceBal(rng, "Der Winkel α liegt der längeren Seite gegenüber. Der zweite Schnittpunkt liegt hinter A.", [
        "Der Winkel α ist zu groß, deshalb gibt es nur ein Dreieck.",
        "Der Kreis um C ist zu klein, deshalb erreicht er den Schenkel nur einmal.",
        "Bei SsW gibt es immer genau ein Dreieck, egal wo der Winkel liegt.",
        "Der Kreis um C ist zu groß.",
        "Der Winkel α ist kleiner als 90°, deshalb gibt es bei SsW immer nur ein Dreieck, auch wenn die Seite a kürzer als b wäre.",
      ], (option) => option.startsWith("Der Winkel α ist")
        ? `Die Größe von α allein entscheidet nicht. Vergleiche die Seiten ${ctext} und ${bText}.`
        : option.startsWith("Der Kreis um C ist zu klein")
          ? "Der Kreis ist groß genug, er schneidet die Gerade durch den Schenkel sogar zweimal. Wo liegt der andere Schnittpunkt?"
        : option.startsWith("Der Kreis um C ist zu groß")
          ? "Die Größe allein erklärt es nicht. Vergleiche a und b und schau, wo die Schnittpunkte liegen."
          : "Bei SsW kommt es auf die Lage des Winkels an. Gegenüber welcher Seite liegt α hier?", 4)
      : choiceBal(rng, "Die Seite a ist kürzer als der Abstand von C zum Schenkel, der Kreis erreicht ihn nicht.", [
        "Der Winkel α ist zu klein, man kann ihn nicht anlegen.",
        "Die Seite a ist kürzer als b, und dann gibt es nie ein Dreieck.",
        "Man braucht einen dritten Winkel, damit es ein Dreieck gibt.",
        "Die Seite b ist länger als a, deshalb kann sich das Dreieck nur schließen, wenn man den Winkel α noch größer macht.",
      ], (option) => option.startsWith("Der Winkel")
        ? "Der Winkel lässt sich anlegen, er ist schon gezeichnet. Was passiert mit dem Kreis um C?"
        : option.startsWith("Die Seite a ist kürzer als b")
          ? "Auch wenn a kürzer als b ist, kann es Dreiecke geben. Entscheidend ist, ob a bis zum Schenkel reicht."
        : option.startsWith("Die Seite b")
          ? "Die Seite b ist schon gezeichnet. Entscheidend ist die Seite a: Reicht sie bis zum Schenkel?"
          : "Mit der Seite a und dem Winkel α wäre ein Dreieck festgelegt, wenn der Kreis den Schenkel erreichte. Erreicht er ihn?", 4);
  steps.push(step("Welche Begründung stimmt?", [why],
    kind === 0 ? "Vergleiche den Radius des Kreises mit dem Abstand von C zum freien Schenkel." : "Vergleiche die Längen von a und b. Gegenüber welcher Seite liegt der Winkel α?",
    kind === 2 ? `a = ${ctext} ist kürzer als b = ${bText}, aber länger als der Abstand von C zum Schenkel.; Darum schneidet der Kreis um C den Schenkel zweimal auf dem Strahl, und es gibt zwei verschiedene Dreiecke.`
      : kind === 1 ? `Der Winkel α liegt der längeren Seite a gegenüber (a = ${ctext} ist länger als b = ${bText}).; Der zweite Schnittpunkt liegt hinter A, also ist das Dreieck eindeutig (Kongruenzsatz SsW).`
        : "Der Kreis erreicht den Schenkel nicht.; Mit diesen Angaben gibt es kein Dreieck."));
  if (level === 3) {
    // Berührfall: a kürzer als b und trotzdem genau ein Dreieck (α = 30°, Abstand = b : 2)
    const touch = cmOf(s);
    steps.push({ ...step(`Jetzt darfst du die Seite a selbst wählen, b und α bleiben. Bei welcher Länge a, kürzer als b = ${bText}, gibt es genau ein Dreieck?`,
      [fig({ tool: "geodreieck" } as never), text("a = ", sgap(touch, { width: 4, decimal: true, unit: "cm", tolerance: 0.15, mistakes: [mk(cmOf(b), "Das ist die Länge von b. Gesucht ist eine kürzere Seite a.")] }))],
      "Wann trifft ein Kreis den Schenkel nur in einem einzigen Punkt, ohne ihn zu schneiden?",
      `Der Kreis um C berührt den Schenkel nur, wenn sein Radius gleich dem kürzesten Abstand von C zum Schenkel ist.; Dieser Abstand ist ${fmt(touch)} cm. Dann gibt es genau ein Dreieck.`),
      hintRetry: "Miss mit dem Geodreieck den kürzesten Abstand von C zum Schenkel. Er steht senkrecht auf dem Schenkel." });
  }
  void dist; void roles; void table;
  return { intro: [intro], steps };
}

// ===========================================================================

export const k7Knobel4Blocks: BlockDef[] = [
  block("knobel-kong-reichen", ALL, reichen),
  block("knobel-kong-streichholz", ALL, streichholz),
  block("knobel-kong-karte", ALL, karte),
  block("knobel-kong-zweimal", ALL, zweimal),
];
