// Klasse 5 · Kapitel 5 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Volumen und Oberflächeninhalt.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Sparsame Schachteln, der bemalte Würfel, Würfelgebäude, alle mit 3D-Bildern.
// Alles prüft die App selbst: feste Zahlen, Auswahl mit Begründung. Rückmeldungen nennen nie die Lösung.

import type { BlockDef, Content, Level, Rng } from "../types";
import { ALL, block, choiceK, type Draft, fmt, guessStep, mk, ng, pick, randInt, retry, sample, shuffle, stp, table, text, wl } from "./util-knobel5";

type Box = [number, number, number];
const surface = ([a, b, c]: Box) => 2 * (a * b + a * c + b * c);

/** Würfelbau aus a (nach rechts) · b (nach hinten) · c (nach oben) Einheitswürfeln */
function boxCells(a: number, b: number, c: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let z = 0; z < c; z++) for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) out.push([x, y, z]);
  return out;
}
const boxPic = ([a, b, c]: Box, rotatable = false): Content => ({ t: "solid3d", parts: [{ shape: "cubes", cells: boxCells(c, b, a) }], ...(rotatable ? {} : { rotatable: false }) });

// ===========================================================================
// knobel-volumen-quader-aus-wuerfeln: Die sparsame Schachtel

/** alle Quader a ≤ b ≤ c mit a · b · c = n */
function boxesOf(n: number): Box[] {
  const out: Box[] = [];
  for (let a = 1; a * a * a <= n; a++) if (n % a === 0) for (let b = a; b * b <= n / a; b++) if ((n / a) % b === 0) out.push([a, b, n / a / b]);
  return out;
}
const boxText = ([a, b, c]: Box) => `${a} · ${b} · ${c}`;
const NAMES3 = ["A", "B", "C"];

function quaderAusWuerfeln(level: Level, rng: Rng): Draft {
  const rule = "Die Oberfläche eines Quaders besteht aus sechs Rechtecken, je zwei gleich große gehören zusammen.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const n = level === 1 ? pick(rng, [24, 30, 36, 40]) : level === 2 ? pick(rng, [36, 40, 42, 48, 54, 60]) : pick(rng, [60, 72, 90, 96, 100, 120]);
  const thing = pick(rng, ["Pralinen", "Zuckerstücke", "Seifenwürfel", "Käsewürfel"]);
  const boxes = boxesOf(n);
  const best = boxes.reduce((m, b) => (surface(b) < surface(m) ? b : m));
  const minO = surface(best);
  const surfMistakes = (box: Box) => {
    const [a, b, c] = box;
    return [
      mi(surface(box) / 2, "Es fehlen die gegenüberliegenden Seiten.", "Zu jeder Fläche gehört eine gleich große gegenüber.", "Zähle jede Fläche zweimal.", "Jede Fläche zweimal.", "halbe Oberfläche", 0),
      mi(a * b * c, "Das ist das Volumen.", "Gesucht ist der Karton außen herum.", "Berechne die sechs Seitenflächen und addiere sie.", "Außenflächen zählen.", "Volumen", 0),
    ];
  };
  const edgeMistakes = (box: Box) => [
    mi(n, "Dann wäre es nur ein Würfel breit.", "Eine lange Reihe braucht sehr viel Karton.", "Suche drei Kanten, die möglichst ähnlich lang sind.", "Ähnliche Kanten.", "Reihe", 0),
    ...(!box.includes(1) ? [mi(1, "Flache Schachteln brauchen viel Karton.", "Bei einer Kante von einem Würfel wird der Quader sehr flach.", "Probiere größere kurze Kanten.", "Nicht so flach.", "flach", 0)] : []),
  ];
  // Reihenfolge egal: drei verschiedene Kanten über distinct, doppelte Kanten über die Summe
  const edges = (title: string, group: string, box: Box) => {
    const gap = (i: number) => ng(box[i], {
      width: 3, accept: `x = ${box[0]} or x = ${box[1]} or x = ${box[2]}`, acceptMessage: "Diese Kante passt nicht zu dieser Schachtel.",
      ...(new Set(box).size === 3 ? { distinct: group } : { sum: { group, total: box[0] + box[1] + box[2], message: "Diese drei Kanten passen nicht zusammen." } }),
      mistakes: edgeMistakes(box),
    });
    return [text(title, gap(0), " · ", gap(1), " · ", gap(2), "  (Reihenfolge egal)")];
  };
  const oGap = ng(minO, { width: 5, mistakes: [
    mi(surface(boxes[0]), "Das ist die lange Reihe.", "Die Reihe hat die größte Oberfläche.", "Wähle eine Form, die fast ein Würfel ist.", "Kompakt wählen.", "Reihe", 0),
    mi(minO / 2, "Es fehlen die gegenüberliegenden Seiten.", "Zu jeder Fläche gehört eine gleich große gegenüber.", "Zähle jede Fläche zweimal.", "Jede Fläche zweimal.", "halbe Oberfläche", 0),
    mi(n, "Das ist die Zahl der Würfel.", "Gesucht ist die Fläche außen herum.", "Berechne die sechs Seitenflächen.", "Außenflächen.", "Würfel gezählt", 0),
  ] });
  const workedBest = (): ReturnType<typeof wl>[] => [
    wl("Alle Quader", "Schreibe die Zahl als Produkt aus drei Zahlen, der Größe nach.", ...boxes.map(boxText)),
    { ...wl("Sparsamster", "Am ähnlichsten zu einem Würfel ist die beste Wahl.", `2 · (${best[0] * best[1]} + ${best[0] * best[2]} + ${best[1] * best[2]}) = ${minO}`), show: [boxPic(best)] },
  ];
  const stepBest = (lead: string) => stp(lead,
    [...edges("Die Kanten sind ", "best", best), text("Dann braucht man ", oGap, " cm² Karton.")],
    "Welche drei Zahlen ergeben malgenommen die Würfelzahl und sind möglichst ähnlich?",
    "Probiere zuerst eine kurze Kante von zwei oder drei Würfeln.",
    `${boxText(best)} braucht ${minO} cm².`, workedBest());
  const intro = [text(`Eine Firma verpackt ${fmt(n)} ${thing} (Würfel mit 1 cm Kantenlänge) in eine quaderförmige Schachtel ohne Lücken. Sie will möglichst wenig Karton.`)];

  if (level === 1) {
    const cand = sample(rng, boxes.filter((b) => b !== best && b[1] > 1), 3);
    const cMin = cand.map(surface).indexOf(Math.min(...cand.map(surface)));
    const step0 = guessStep("Welche dieser drei Schachteln braucht am wenigsten Karton?", [], NAMES3, cMin, cand.map((b) => boxPic(b)));
    const step1 = stp("Prüfe deine Vermutung. Wie viel Karton braucht jede Schachtel?",
      [{ t: "figrow", items: cand.map((b, i) => ({ content: boxPic(b), label: `${NAMES3[i]}: ${boxText(b)}` })), cols: 3, phoneCols: 1 },
        table(["Schachtel", "Karton in cm²"], cand.map((b, i) => [[NAMES3[i]], [ng(surface(b), { width: 5, mistakes: surfMistakes(b) })]]))],
      "Karton braucht man für alle sechs Außenflächen.",
      "Rechne drei verschiedene Flächen aus, addiere sie und nimm alles zweimal.",
      cand.map((b, i) => `Schachtel ${NAMES3[i]} braucht ${surface(b)} cm².`).join(" "),
      [wl("Drei Flächenarten", "Länge mal Breite, Länge mal Höhe, Breite mal Höhe."), wl("Zweimal nehmen", "Jede Fläche hat eine gegenüber.", ...cand.map((b) => `2 · (${b[0] * b[1]} + ${b[0] * b[2]} + ${b[1] * b[2]}) = ${surface(b)}`))]);
    return { intro, steps: [step0, step1, stepBest("Keine der drei ist die beste. Finde die sparsamste Schachtel.")] };
  }
  if (level === 2) {
    const cnt = boxes.length;
    const stepCnt = stp("Wie viele verschiedene Schachteln sind möglich? Gleiche Kantenlängen zählen nur einmal.",
      [text("Es gibt ", ng(cnt, { width: 3, mistakes: [
        mi(cnt - 1, "Eine Möglichkeit fehlt.", "Vielleicht hast du die lange Reihe vergessen.", "Beginne mit der kurzen Kante eins und gehe der Reihe nach.", "Geordnet suchen.", "vergessen", 0),
        mi(cnt + 1, "Das sind zu viele.", "Du hast einen Quader doppelt gezählt.", "Ordne jeweils die Kanten nach der Größe.", "Vertauschte Kanten sind gleich.", "doppelt", 0),
      ] }), " Schachteln.")],
      "Schreibe die Würfelzahl als Produkt aus drei Zahlen, immer der Größe nach.",
      "Fange mit der kurzen Kante 1 an, dann 2, dann 3.",
      `Es gibt ${cnt} Schachteln.`,
      [wl("Geordnet suchen", "Probiere die kurze Kante der Reihe nach.", ...boxes.map(boxText)), wl("Zählen", `Das sind ${cnt} Quader.`)]);
    return { intro, steps: [stepCnt, stepBest("Welche davon ist die sparsamste?")] };
  }
  const uniqueO = boxes.filter((b) => b !== best && b !== boxes[0] && boxes.filter((c) => surface(c) === surface(b)).length === 1);
  const secret = pick(rng, uniqueO);
  const X = surface(secret);
  const stepSecret = stp(`Ein Praktikant hat auch ${fmt(n)} Würfel verpackt. Auf seinem Zettel steht nur: „${fmt(X)} cm² Karton“. Welche Schachtel war es?`,
    edges("Die Kanten sind ", "secret", secret),
    "Welche Zerlegungen der Würfelzahl kennst du? Teste ihre Oberflächen.",
    "Die Oberfläche liegt zwischen der besten Schachtel und der langen Reihe. Probiere gezielt.",
    `${boxText(secret)} hat ${X} cm².`,
    [wl("Alle Quader", "Jeder Quader hat eine eigene Oberfläche.", ...boxes.map((b) => `${boxText(b)} hat ${surface(b)} cm²`)), wl("Vergleichen", `Nur ${boxText(secret)} hat ${fmt(X)} cm².`)]);
  return { intro, steps: [stepBest("Finde die sparsamste Schachtel."), stepSecret] };
}

// ===========================================================================
// knobel-volumen-bemalter-wuerfel: Der bemalte Würfel

function paintedCounts([a, b, c]: Box) {
  const inner = [a - 2, b - 2, c - 2];
  return {
    three: 8,
    two: 4 * (inner[0] + inner[1] + inner[2]),
    one: 2 * (inner[0] * inner[1] + inner[0] * inner[2] + inner[1] * inner[2]),
    zero: inner[0] * inner[1] * inner[2],
    inner,
  };
}

function bemalterWuerfel(level: Level, rng: Rng): Draft {
  const rule = "Würfel an einer Ecke haben drei bemalte Seiten, an einer Kante zwei, in der Mitte einer Fläche eine und im Innern keine.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const paint = pick(rng, ["rot angemalt", "blau lackiert", "gelb gestrichen", "grün gestrichen"]);
  const wood = pick(rng, ["Holzwürfeln", "Bauklötzen", "Spielwürfeln"]);
  if (level === 3) {
    const n = pick(rng, [4, 5, 6, 7, 9]);
    const c = paintedCounts([n, n, n]);
    const useOne = rng() < 0.5;
    const given = useOne ? c.one : c.two;
    const sides = useOne ? "genau eine bemalte Seite" : "genau zwei bemalte Seiten";
    const stepN = stp(`Ein großer Würfel aus kleinen Würfeln wurde außen ${paint}. Genau ${fmt(given)} kleine Würfel haben ${sides}. Wie viele kleine Würfel liegen an einer Kante?`,
      [text("An jeder Kante liegen ", ng(n, { width: 3, mistakes: [
        mi(n - 2, "Die Ecken fehlen noch.", "Du hast nur die Würfel zwischen den Ecken gezählt.", "An beiden Enden einer Kante liegt noch je ein Eckwürfel.", "Ecken dazu.", "ohne Ecken", 0),
        mi(n + 2, "Zweimal dazugezählt.", "Es kommen nur die beiden Eckwürfel dazu.", "Wie viele Eckwürfel hat eine Kante?", "Nur zwei Ecken.", "zu viel", 0),
      ] }), " kleine Würfel.")],
      useOne ? "Wo liegen die Würfel mit einer bemalten Seite? Wie viele Flächen teilen sie sich?" : "Wo liegen die Würfel mit zwei bemalten Seiten? Wie viele Kanten teilen sie sich?",
      useOne ? "Teile durch die Zahl der Flächen. Dann erkennst du ein kleines Quadrat ohne Rand." : "Teile durch die Zahl der Kanten. Dann fehlen noch die Ecken.",
      `An jeder Kante liegen ${n} Würfel.`,
      useOne
        ? [wl("Je Fläche", "Ein Würfel hat sechs gleiche Flächen.", `${given} : 6 = ${given / 6}`), wl("Ohne Rand", "Das ist ein Quadrat aus den inneren Würfeln. Rand auf beiden Seiten dazu.", `${n - 2} · ${n - 2} = ${given / 6}`, `${n - 2} + 2 = ${n}`)]
        : [wl("Je Kante", "Ein Würfel hat zwölf gleiche Kanten.", `${given} : 12 = ${given / 12}`), wl("Ecken dazu", "An jedem Ende liegt ein Eckwürfel.", `${given / 12} + 2 = ${n}`)]);
    const stepZero = stp("Wie viele kleine Würfel haben gar keine Farbe?",
      [text("Ohne Farbe sind es ", ng(c.zero, { width: 4, mistakes: [
        mi((n - 1) ** 3, "Eine Schicht zu wenig abgezogen.", "Auf jeder Seite fällt eine Schicht weg, also zwei je Richtung.", "Wie viele Würfel bleiben innen an einer Kante?", "Zwei Schichten weg.", "eine Schicht", 0),
        mi(n ** 3, "Das sind alle Würfel.", "Die bemalten gehören nicht dazu.", "Schneide ringsum eine Schicht ab.", "Nur innen.", "alle", 0),
      ] }), " Würfel.")],
      "Nimm außen eine Schicht weg. Was bleibt übrig?",
      "Der innere Würfel ist in jeder Richtung um zwei Würfel kürzer.",
      `${n - 2} · ${n - 2} · ${n - 2} = ${c.zero}.`,
      [wl("Innerer Würfel", "Außen fällt ringsum eine Schicht weg.", `${n} − 2 = ${n - 2}`), { ...wl("Zählen", "Innen liegt ein Würfel.", `${n - 2} · ${n - 2} · ${n - 2} = ${c.zero}`), show: [boxPic([n, n, n])] }]);
    // innen Kante k: k · k · k ohne Farbe, 6 · k · k mit einer Seite, also „t-mal so viele“ bei k = 6 : t
    // nie der Würfel aus Schritt 1
    const t = pick(rng, [1, 2, 3].filter((x) => 6 / x + 2 !== n));
    const k = 6 / t;
    const ratio = ["genauso viele", "doppelt so viele", "dreimal so viele"][t - 1];
    const many = `${ratio} Würfel mit genau einer bemalten Seite wie ohne Farbe`;
    const stepEqual = stp(`Jetzt suchst du einen anderen großen Würfel. Er hat mindestens einen Würfel ohne Farbe. Und er hat ${many}. Wie lang ist seine Kante?`,
      [text("An jeder Kante liegen dann ", ng(k + 2, { width: 3, mistakes: [
        mi(k, "Das ist die Länge des inneren Würfels.", "Am großen Würfel liegen außen noch zwei Würfel mehr.", "Addiere die beiden Eckwürfel.", "Ecken dazu.", "innen", 1),
        mi(2, "Hier gibt es keinen Würfel ohne Farbe.", "Bei dieser Kante bleibt innen nichts übrig.", "Probiere größere Würfel.", "Innen muss etwas liegen.", "ohne Inneres", 1),
        mi(k + 1, "Prüfe beide Anzahlen.", "Bei dieser Kantenlänge passen die beiden Zahlen nicht zusammen.", "Berechne für verschiedene Größen beide Anzahlen und vergleiche.", "Noch nicht passend.", "falsch", 1),
      ] }), " kleine Würfel.")],
      "Probiere einige Größen aus und vergleiche beide Anzahlen.",
      "Innen liegt ein Würfel. Auf jeder der sechs Flächen liegt ein gleich großes Quadrat. Wann passen die Zahlen?",
      `Die innere Kante muss ${k} sein, also ist die große Kante ${k + 2}.`,
      [wl("Vergleichen", "Innen liegen Kante mal Kante mal Kante Würfel, auf den sechs Flächen sechsmal Kante mal Kante."), wl("Passend", `Das passt bei der inneren Kante ${k}.`, `${k} · ${k} · ${k} = ${k ** 3}`, `6 · ${k} · ${k} = ${6 * k * k}`)]);
    return { intro: [text("Diesmal kennst du nur eine Zahl und musst den Würfel zurückbauen.")], steps: [stepN, stepZero, stepEqual] };
  }
  const dims: Box = level === 1 ? (() => { const n = randInt(rng, 3, 5); return [n, n, n] as Box; })()
    : retry(() => { const x: Box = [randInt(rng, 3, 6), randInt(rng, 3, 5), randInt(rng, 3, 5)]; return x.every((v) => v === x[0]) ? null : x; });
  const [a, b, c] = dims;
  const { three, two, one, zero, inner } = paintedCounts(dims);
  const cube = a === b && b === c;
  const counts = [three, two, one, zero];
  const labels = ["3", "2", "1", "0"];
  const given = level === 1 ? 0 : randInt(rng, 0, 3);
  const total = a * b * c;
  const mist = (i: number): ReturnType<typeof mi>[] => {
    if (i === 0) return [mi(6, "Das sind die Flächen.", "Drei bemalte Seiten haben nur die Würfel, bei denen drei Flächen zusammentreffen.", "Wo treffen sich drei Flächen?", "Die Ecken.", "Flächen", 1), mi(12, "Das sind die Kanten.", "An den Kanten liegen Würfel mit zwei bemalten Seiten.", "Wo treffen sich drei Flächen?", "Die Ecken.", "Kanten", 1)];
    if (i === 1) return [mi(two + 8, "Die Ecken zählen nicht zu den Kanten.", "Eckwürfel haben drei bemalte Seiten.", "Zähle an jeder Kante nur die Würfel zwischen den Ecken.", "Ecken gehören nicht dazu.", "Ecken mitgezählt", 1), mi(12, "Das ist nur die Zahl der Kanten.", "An einer Kante können mehrere Würfel liegen.", "Zähle die Würfel an einer Kante zwischen den Ecken.", "Je Kante mehrere.", "Kanten gezählt", 1)];
    if (i === 2) return [mi(2 * (a * b + a * c + b * c), "Der Rand jeder Fläche zählt nicht.", "Am Rand der Fläche haben die Würfel mehr Farbe.", "Nimm nur die Würfel in der Mitte jeder Fläche.", "Ohne Rand.", "Rand mitgezählt", 1), mi(one / 2, "Jede Fläche hat eine gegenüber.", "Du hast jede Flächenart nur einmal gezählt.", "Nimm jede Fläche zweimal.", "Zweimal.", "einmal gezählt", 1)];
    return [mi(total - 8, "Nur die Ecken reichen nicht.", "Auch an Kanten und Flächen ist Farbe.", "Schneide ringsum eine ganze Schicht weg.", "Eine Schicht weg.", "zu wenig abgezogen", 1), mi((a - 1) * (b - 1) * (c - 1), "Auf beiden Seiten fällt eine Schicht weg.", "Du hast nur auf einer Seite abgezogen.", "Wie viele Würfel bleiben je Richtung?", "Zwei Schichten.", "eine Schicht", 1)];
  };
  const rows = counts.map((v, i) => [[labels[i]], [i === given && level !== 1 ? fmt(v) : ng(v, { width: 4, mistakes: mist(i) })]]).reverse();
  const picture: Content = { t: "solid3d", parts: [{ shape: "cubes", cells: boxCells(a, b, c) }] };
  const step1 = stp(`Der ${cube ? "Würfel" : "Quader"} aus ${fmt(a)} · ${fmt(b)} · ${fmt(c)} kleinen ${wood} wird außen ${paint}, auch unten. Danach nimmt man ihn auseinander. Wie viele kleine Würfel haben 3, 2, 1 oder 0 bemalte Seiten?`,
    [picture, table(["bemalte Seiten", "Anzahl"], rows)],
    "Wo sitzen die Würfel mit drei bemalten Seiten? Und wo die mit zwei?",
    "Drehe das Bild. Zähle die Würfel an einer Kante ohne die beiden Ecken.",
    `Drei: ${three}, zwei: ${two}, eine: ${one}, keine: ${zero}.`,
    [wl("Ecken", "An jeder Ecke sitzt ein Würfel mit drei bemalten Seiten.", `${three} Würfel`), wl("Kanten", "Zwischen den Ecken liegen die Würfel mit zwei bemalten Seiten.", `4 · (${inner.join(" + ")}) = ${two}`), wl("Flächen", "In der Mitte jeder Fläche liegen die Würfel mit einer bemalten Seite.", `2 · (${inner[0]} · ${inner[1]} + ${inner[0]} · ${inner[2]} + ${inner[1]} · ${inner[2]}) = ${one}`), wl("Innen", "Innen ist keine Farbe.", `${inner.join(" · ")} = ${zero}`), wl("Probe", "Alle vier Zahlen ergeben zusammen alle Würfel.", `${three} + ${two} + ${one} + ${zero} = ${total}`)]);
  const step0 = guessStep("Wie viele kleine Würfel haben gar keine Farbe? Schätze zuerst.", [picture], ["keiner", "nur wenige", "die meisten"], zero === 0 ? 0 : 1);
  return { intro: [text("Ein Würfel aus kleinen Würfeln wird außen bemalt und wieder zerlegt.")], steps: [step0, step1] };
}

// ===========================================================================
// knobel-volumen-wuerfelgebaeude: Würfelgebäude umbauen

type Heights = number[][];
const volumeOf = (h: Heights) => h.flat().reduce((a, b) => a + b, 0);
/** Oberfläche eines Würfelgebäudes inklusive Boden: oben und unten je Turm, dazu alle Seiten */
function surfaceOfTowers(h: Heights): number {
  const rows = h.length, cols = h[0].length;
  const at = (r: number, c: number) => (r < 0 || c < 0 || r >= rows || c >= cols ? 0 : h[r][c]);
  let s = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (h[r][c] > 0) s += 2;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s += Math.max(0, h[r][c] - at(r + dr, c + dc));
  }
  return s;
}
const LETTERS = "ABCD";
const nameOf = (x: { r: number; c: number }) => `${LETTERS[x.r]}${x.c + 1}`;
const towerTable = (h: Heights): Content => ({ t: "table", head: [[""], ...h[0].map((_, c) => [String(c + 1)])], rows: h.map((row, r) => [[LETTERS[r]], ...row.map((v) => [String(v)])]), rowHeads: true });
function building(h: Heights): Content {
  const cells: [number, number, number][] = [];
  h.forEach((row, r) => row.forEach((v, c) => { for (let z = 0; z < v; z++) cells.push([c, h.length - 1 - r, z]); }));
  return { t: "solid3d", parts: [{ shape: "cubes", cells }] };
}

/**
 * Höchsten Turm (genau einer mit 4) um den obersten Würfel kürzen und ihn woanders hinsetzen. touch = Zahl der Würfel,
 * die er am neuen Platz mit einer ganzen Seite berührt. Am alten Platz ist es 1, also neue Oberfläche O + 2 − 2 · touch.
 */
function movesOf(h: Heights) {
  const flat = h.flatMap((row, r) => row.map((v, c) => ({ r, c, v })));
  const tallest = flat.reduce((a, b) => (b.v > a.v ? b : a));
  const apply = (to: { r: number; c: number }) => { const g = h.map((row) => [...row]); g[tallest.r][tallest.c] -= 1; g[to.r][to.c] += 1; return g; };
  const moves = flat.filter((x) => x !== tallest).map((x) => {
    const g = apply(x);
    const top = g[x.r][x.c];
    const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dr, dc]) => (g[x.r + dr]?.[x.c + dc] ?? 0) >= top).length;
    return { r: x.r, c: x.c, touch: beside + (top > 1 ? 1 : 0), ground: top === 1 };
  });
  return { tallest, apply, moves };
}
type Move = ReturnType<typeof movesOf>["moves"][number];
/** 0 = Oberfläche wird größer, 1 = bleibt gleich, 2 = wird kleiner */
const trend = (m: Move) => Math.min(m.touch, 2);

function wuerfelgebaeude(level: Level, rng: Rng): Draft {
  const rule = "Zur Oberfläche zählen alle Würfelseiten, die man von außen sieht, auch die unten am Boden.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const size = level === 1 ? 3 : 4;
  // Stufe 1: zuerst die Wirkung wählen, damit größer, gleich und kleiner etwa gleich oft vorkommen
  const effect = level === 1 ? randInt(rng, 0, 2) : -1;
  const h: Heights = retry(() => {
    const g = Array.from({ length: size }, () => Array.from({ length: size }, () => (rng() < 0.3 ? 0 : randInt(rng, 1, 3))));
    g[randInt(rng, 0, size - 1)][randInt(rng, 0, size - 1)] = 4;
    const v = volumeOf(g);
    if (v < (level === 1 ? 8 : 12) || v > (level === 1 ? 16 : 26) || g.flat().filter((x) => x > 0).length < size + 1) return null;
    // es muss Plätze geben, an denen die Oberfläche gleich bleibt, und solche, an denen sie kleiner wird
    const m = movesOf(g).moves;
    return m.some((x) => trend(x) === 1) && m.some((x) => trend(x) === 2) && (effect < 0 || m.some((x) => trend(x) === effect)) ? g : null;
  });
  const O = surfaceOfTowers(h);
  const cells = h.flat().filter((x) => x > 0).length;
  const topBottom = 2 * cells;
  const { tallest, apply, moves } = movesOf(h);
  const surfaceAt = (m: Move) => surfaceOfTowers(apply(m));
  const intro = [text("Auf jedem Feld stehen Würfel mit 1 cm Kantenlänge übereinander. Reihe A ist hinten.")];
  const view = [building(h), towerTable(h)];
  const step1 = stp("Wie groß ist die Oberfläche des Gebäudes? Der Boden zählt mit.",
    [...view, text("Die Oberfläche ist ", ng(O, { width: 4, mistakes: [
      mi(6 * volumeOf(h), "So viel hätten die Würfel einzeln.", "Wo Würfel zusammenstoßen, sieht man die Seiten nicht.", "Zähle nur, was außen sichtbar ist.", "Nur außen.", "einzeln", 0),
      mi(O - cells, "Der Boden fehlt.", "Auch die Unterseite gehört zur Oberfläche.", "Zähle die Felder mit Würfeln noch einmal für unten.", "Boden mitzählen.", "Boden vergessen", 0),
      mi(O - topBottom, "Oben und unten fehlen.", "Du hast nur die Seitenwände gezählt.", "Zähle auch oben und unten.", "Oben und unten.", "nur Seiten", 0),
    ] }), " cm².")],
    "Drehe das Gebäude. Zähle oben, unten und die vier Seiten getrennt.",
    "Von oben und unten sieht man je ein Quadrat pro Feld. Zähle dann die Wände ringsum.",
    `${O} cm².`,
    [wl("Oben und unten", "Jedes Feld mit Würfeln zählt oben und unten je eine Seite.", `${cells} + ${cells} = ${topBottom}`), wl("Rundherum", "Ein Turm zeigt so viele Seiten, wie er höher ist als der Nachbar.", `${O - topBottom} Seiten`), wl("Zusammen", "Alles addieren.", `${topBottom} + ${O - topBottom} = ${O}`)]);
  const move = `Den obersten Würfel vom höchsten Turm (Feld ${nameOf(tallest)}) darfst du versetzen.`;
  const oldPlace = "Am alten Platz berührt er nur einen Würfel: den darunter.";

  /** Berührungen am neuen Platz vergleichen statt alles neu zu zählen */
  const touchStep = (to: Move, instruction: string) => {
    const O2 = surfaceAt(to);
    return stp(instruction,
      [building(apply(to)), towerTable(apply(to)), text(oldPlace),
        text("Am neuen Platz (Feld ", nameOf(to), ") berührt er ", ng(to.touch, { width: 2, mistakes: [
          to.ground
            ? mi(to.touch + 1, "Der Boden ist kein Würfel.", "Unten steht der Würfel auf dem Boden. Diese Seite zählt zur Oberfläche.", "Zähle nur die Nachbarwürfel.", "Boden zählt nicht.", "Boden gezählt", 1)
            : mi(to.touch - 1, "Ein Würfel fehlt.", "Auch der Würfel darunter wird berührt.", "Zähle unten und an allen vier Seiten.", "Auch unten zählen.", "unten vergessen", 1),
        ] }), " Würfel."),
        text("Die Oberfläche ist jetzt ", ng(O2, { width: 4, mistakes: [
          mi(O, "So war sie vorher.", "Jetzt berührt der Würfel andere Seiten als vorher.", "Vergleiche die Berührungen alt und neu.", "Berührungen vergleichen.", "unverändert", 2),
          mi(O + 1 - to.touch, "Eine Berührung verdeckt zwei Seiten.", "Verdeckt ist eine Seite am Würfel und eine am Nachbarn.", "Rechne für jede Berührung zwei Seiten.", "Immer zwei Seiten.", "halb gezählt", 2),
        ] }), " cm².")],
      "Welche Nachbartürme reichen so hoch wie der versetzte Würfel?",
      "Berührt er mehr oder weniger Würfel als vorher? Jede Berührung verdeckt zwei Seiten.",
      `Vorher ${O} cm², nachher ${O2} cm².`,
      [wl("Alter Platz", "Dort gibt er 2 verdeckte Seiten frei.", `${O} + 2 = ${O + 2}`),
        { ...wl("Neuer Platz", `Er berührt ${to.touch} Würfel.`), show: [building(apply(to))] },
        wl("Abziehen", "Jede Berührung verdeckt zwei Seiten.", `${O + 2} − 2 · ${to.touch} = ${O2}`)]);
  };

  /** Selbst versetzen: gleich bleiben, oder kleiner werden, wenn das Beispiel davor schon gleich blieb */
  const ownStep = (example: Move) => {
    const want = trend(example) === 1 ? 2 : 1;
    const goal = want === 1 ? "gleich bleibt" : "kleiner wird";
    const names = moves.map(nameOf);
    const good = moves.flatMap((m, i) => (trend(m) === want ? [i] : []));
    const why = ["Dort berührt er keinen Würfel. Die Oberfläche wird größer.", "Dort berührt er genauso viele Würfel wie vorher. Die Oberfläche bleibt gleich.", "Dort berührt er mehr Würfel als vorher. Die Oberfläche wird kleiner."];
    return stp(`Jetzt du: Nimm wieder das erste Gebäude. Versetze den Würfel so, dass die Oberfläche ${goal}.`,
      [...view, text(oldPlace), text("Setze ihn auf Feld ", {
        gap: "select", options: names, answer: good[0], ...(good.length > 1 ? { accept: good.slice(1) } : {}),
        mistakes: moves.flatMap((m, i) => (trend(m) === want ? [] : [{ option: i, message: "Dort klappt es nicht.", why: why[trend(m)], next: "Zähle am neuen Platz, wie viele Würfel er berührt.", short: "Ein anderer Platz passt.", row: 0, tag: "falscher Platz", rule }])),
      }, ".")],
      want === 1 ? "Wie viele Würfel muss er am neuen Platz berühren?" : "Muss er dort mehr oder weniger Würfel berühren als vorher?",
      "Der Würfel darunter zählt auch. Wie hoch sind die Nachbartürme?",
      `Zum Beispiel Feld ${names[good[0]]}.`,
      [{ ...wl("Berührungen", want === 1 ? "Er muss wieder genau einen Würfel berühren." : "Er muss mindestens zwei Würfel berühren.", `Feld ${names[good[0]]}`), show: [building(apply(moves[good[0]]))] },
        wl("Vergleichen", want === 1 ? "Gleich viele Berührungen wie vorher, also bleibt die Oberfläche gleich." : "Mehr Berührungen als vorher, also wird die Oberfläche kleiner.")]);
  };

  if (level === 1) {
    const to = pick(rng, moves.filter((m) => trend(m) === effect));
    const step0 = guessStep(`${move} Du setzt ihn auf Feld ${nameOf(to)}. Was passiert mit der Oberfläche?`, view,
      ["Sie wird größer", "Sie bleibt gleich", "Sie wird kleiner"], effect);
    const step2 = touchStep(to, "Prüfe deine Vermutung. Zähle nicht alles neu, sondern vergleiche die Berührungen.");
    return { intro, steps: [step1, step0, step2, ownStep(to)] };
  }

  if (level === 2) {
    const cand = retry(() => {
      const picks = sample(rng, moves, 3);
      return new Set(picks.map(surfaceAt)).size === 3 ? picks : null;
    });
    const vals = cand.map(surfaceAt);
    const best = vals.indexOf(Math.min(...vals));
    const names = cand.map((t) => `Feld ${nameOf(t)}`);
    const step2 = stp(`${move} Bei welchem dieser drei neuen Gebäude ist die Oberfläche am kleinsten?`,
      [{ t: "choice", options: names, answer: [best], cards: cand.map((t) => building(apply(t))), mistakes: names.flatMap((_, i) => (i === best ? [] : [{ option: i, message: "Es gibt ein Gebäude mit weniger Oberfläche.", why: "Ein anderer Platz lässt den Würfel an mehr Nachbarn stoßen.", next: "Zähle, wie viele Würfel er an jedem Platz berührt.", short: "Ein anderer Platz ist besser.", row: 0, tag: "nicht am kleinsten", rule }])) }],
      "Je mehr Würfelseiten sich berühren, desto weniger Oberfläche bleibt.",
      "Drehe die Bilder. An welchem Platz stößt der Würfel an die meisten Nachbarn?",
      `Am kleinsten ist sie bei Feld ${nameOf(cand[best])}.`,
      [wl("Berührungen", "Zähle für jeden Platz die berührten Würfel.", ...cand.map((t) => `Auf Feld ${nameOf(t)} berührt er ${t.touch} Würfel.`)), wl("Entscheiden", "Die meisten Berührungen geben die kleinste Oberfläche.")]);
    const step3 = touchStep(cand[best], "Wie groß ist die Oberfläche beim besten Gebäude? Vergleiche die Berührungen.");
    return { intro, steps: [step1, step2, step3, ownStep(cand[best])] };
  }

  const all = moves.map(surfaceAt);
  const minV = Math.min(...all);
  const names = moves.map(nameOf);
  const bestIdx = all.indexOf(minV);
  const accept = all.flatMap((v, i) => (v === minV && i !== bestIdx ? [i] : []));
  const badIdx = all.indexOf(Math.max(...all));
  const step2 = stp(`${move} Wo muss er hin, damit die Oberfläche so klein wie möglich wird? Es kann mehrere gute Plätze geben.`,
    [...view, text("Setze ihn auf Feld ", { gap: "select", options: names, answer: bestIdx, ...(accept.length ? { accept } : {}), mistakes: names.flatMap((_, i) => (all[i] === minV ? [] : [{ option: i, message: "Es gibt einen besseren Platz.", why: "Ein anderer Platz verdeckt mehr Würfelseiten.", next: "Suche ein Feld, auf dem der Würfel viele Nachbarn hat.", short: "Ein anderer Platz ist besser.", row: 0, tag: i === badIdx ? "schlechtester Platz" : "nicht der beste", rule }])) }, ". Die Oberfläche ist dann ",
      ng(minV, { width: 4, mistakes: [
        mi(O, "So war sie vorher.", "Am besten Platz berührt der Würfel mehr Seiten als vorher.", "Vergleiche die Berührungen alt und neu.", "Berührungen vergleichen.", "unverändert", 1),
        mi(Math.max(...all), "Das ist der schlechteste Platz.", "Dort stehen fast alle Seiten frei.", "Suche einen Platz mit vielen Nachbarn.", "Mehr Nachbarn.", "größte", 1),
      ] }), " cm².")],
    "Ein Würfel mit vielen Nachbarn verdeckt viele Seiten.",
    "Suche eine Lücke zwischen höheren Türmen. Zähle dort, wie viele Seiten verschwinden.",
    `Zum Beispiel Feld ${names[bestIdx]} mit ${minV} cm².`,
    [{ ...wl("Bester Platz", "Der Würfel stößt hier an möglichst viele Nachbarn.", `Feld ${names[bestIdx]}`), show: [building(apply(moves[bestIdx]))] }, wl("Oberfläche", "Am alten Platz werden 2 Seiten frei. Jede neue Berührung verdeckt zwei.", `${O} + 2 − 2 · ${moves[bestIdx].touch} = ${minV}`)]);
  return { intro, steps: [step1, step2, ownStep(moves[bestIdx])] };
}

export const knobelK5Kap5Blocks: BlockDef[] = [
  block("knobel-volumen-quader-aus-wuerfeln", ALL, quaderAusWuerfeln),
  block("knobel-volumen-bemalter-wuerfel", ALL, bemalterWuerfel),
  block("knobel-volumen-wuerfelgebaeude", ALL, wuerfelgebaeude),
];

void choiceK; void shuffle;
