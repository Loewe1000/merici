// Klasse 5 · Kapitel 5 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Volumen und Oberflächeninhalt.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Quader aus Würfeln, der bemalte Würfel, der Stein im Wasser.
// Alles prüft die App selbst: feste Zahlen, Auswahl mit Begründung. Rückmeldungen nennen nie die Lösung.

import type { BlockDef, Content, Level, Rng } from "../types";
import { ALL, block, choiceK, type Draft, fmt, mk, ng, pick, randInt, retry, sample, stp, text, wl } from "./util-knobel5";

// ===========================================================================
// knobel-volumen-quader-aus-wuerfeln: Aus Würfeln einen Quader bauen

type Box = [number, number, number];
const surface = ([a, b, c]: Box) => 2 * (a * b + a * c + b * c);

/** alle Quader a ≤ b ≤ c mit a · b · c = n */
function boxesOf(n: number): Box[] {
  const out: Box[] = [];
  for (let a = 1; a * a * a <= n; a++) if (n % a === 0) for (let b = a; b * b <= n / a; b++) if ((n / a) % b === 0) out.push([a, b, n / a / b]);
  return out;
}
const boxText = ([a, b, c]: Box) => `${a} · ${b} · ${c}`;

function quaderAusWuerfeln(level: Level, rng: Rng): Draft {
  const rule = "Die Oberfläche eines Quaders besteht aus sechs Rechtecken, je zwei gleich große gehören zusammen: O = 2 · (a · b + a · c + b · c).";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const stuff = pick(rng, ["Würfeln", "Zuckerwürfeln", "Bauklötzen"]);
  const n = level === 1 ? pick(rng, [8, 12, 16, 18, 20, 24, 27, 30, 32, 36]) : level === 2 ? pick(rng, [24, 30, 36, 40, 42, 48, 54, 60]) : pick(rng, [60, 72, 90, 96, 100, 108, 120, 144, 150, 180]);
  const boxes = boxesOf(n);
  const minO = Math.min(...boxes.map(surface));
  const maxO = Math.max(...boxes.map(surface));
  const best = boxes.find((b) => surface(b) === minO) as Box;
  const sortedO = [...new Set(boxes.map(surface))].sort((p, q) => p - q);
  const secondO = sortedO[1] ?? minO + 2;
  const unique = boxes.filter((b) => surface(b) === minO).length === 1;
  const surfMistakes = (box: Box, row: number) => {
    const [a, b, c] = box;
    const o = surface(box);
    return [
      mi(o / 2, "Es fehlen die gegenüberliegenden Seiten.", "Du hast nur drei der sechs Flächen gezählt. Zu jeder Fläche gehört eine gleich große gegenüber.", "Zähle jede Fläche zweimal: oben und unten, vorn und hinten, links und rechts.", "Jede Fläche kommt zweimal vor.", "nur halbe Oberfläche", row),
      mi(a * b * c, "Das ist das Volumen, nicht die Oberfläche.", "Du hast Länge, Breite und Höhe malgenommen. Das ergibt das Volumen. Gesucht ist die Fläche außen.", "Berechne die Flächen der sechs Seiten und addiere sie.", "Hier wird das Volumen gerechnet.", "Volumen gerechnet", row),
      mi(2 * (a * b + a * c), "Eine Fläche fehlt.", "Du hast nicht alle drei Flächenarten benutzt. Es fehlt oben und unten oder vorn und hinten.", "Welche drei verschiedenen Rechtecke hat ein Quader?", "Drei Flächenarten, je zweimal.", "Flächen vergessen", row),
    ];
  };
  if (level === 1) {
    const rows = boxes.map((box, i) => [[fmt(box[0])], [fmt(box[1])], [fmt(box[2])], i === 0 ? [fmt(surface(box))] : [ng(surface(box), { mistakes: surfMistakes(box, 1) })]]);
    const step1 = stp(`Aus ${fmt(n)} ${stuff} mit 1 cm Kantenlänge wird ein Quader gebaut. Berechne die Oberfläche jedes Quaders.`,
      [{ t: "table", head: [["kürzeste Kante in cm"], ["mittlere Kante in cm"], ["längste Kante in cm"], ["Oberfläche in cm²"]], rows }],
      "Die Oberfläche hat sechs Rechtecke, je zwei sind gleich groß. Rechne in der ersten freien Zeile Länge mal Breite, Länge mal Höhe und Breite mal Höhe.",
      "Das Ergebnis aus der ersten Zeile zeigt dir, wie es geht. Rechne die drei Flächen, addiere sie und nimm sie zweimal.",
      `Die Oberflächen sind ${boxes.map((b) => surface(b)).join(", ")} cm².`,
      [wl("Drei Flächenarten", "Ein Quader hat drei verschiedene Rechtecke, jedes zweimal: Länge mal Breite, Länge mal Höhe, Breite mal Höhe."), wl("Oberflächen", "Berechne jede Zeile: Die drei Flächen addieren, dann mal 2.", ...boxes.slice(1).map((b) => `2 · (${b[0] * b[1]} + ${b[0] * b[2]} + ${b[1] * b[2]}) = ${surface(b)}`))]);
    const right = boxText(best);
    const step2 = stp("Welcher Quader braucht am wenigsten Folie zum Einwickeln?", [choiceK(rng, right, boxes.filter((b) => b !== best).map((b) => ({ text: boxText(b), fb: { message: "Es gibt einen Quader mit kleinerer Oberfläche.", why: `Dieser Quader hat eine Oberfläche von ${surface(b)} cm². In der Tabelle steht ein kleinerer Wert.`, next: "Suche in der Spalte Oberfläche die kleinste Zahl.", short: `Die Oberfläche von ${boxText(b)} ist ${surface(b)} cm².`, row: 1, tag: "nicht am kleinsten" } })))],
      "Folie braucht man für die ganze Oberfläche. Suche in der Tabelle die kleinste Oberfläche.",
      "Je mehr der Quader einem Würfel ähnelt, desto weniger Folie braucht er. Prüfe das an der Tabelle.",
      `Der Quader ${boxText(best)} braucht mit ${minO} cm² am wenigsten Folie.`,
      [wl("Kleinste Oberfläche", "Vergleiche die Zahlen in der Spalte Oberfläche.", ...boxes.map((b) => `${boxText(b)}: ${surface(b)} cm²`)), wl("Entscheiden", `Am wenigsten Folie braucht der Quader mit ${fmt(minO)} cm².`)]);
    return { intro: [text("Aus gleich großen Würfeln lassen sich verschiedene Quader bauen. Alle Würfel werden benutzt.")], steps: [step1, step2] };
  }
  const gapMin = ng(minO, { width: 5, mistakes: [
    mi(maxO, "Das ist die größte Oberfläche, nicht die kleinste.", "Das ist der lange, dünne Quader. Er hat die größte Oberfläche.", "Welcher Quader ist am ähnlichsten zu einem Würfel? Rechne dessen Oberfläche aus.", "Der langgezogene Quader hat die meiste Oberfläche.", "größte genommen", 1),
    mi(secondO, "Es gibt einen noch ausgeglicheneren Quader.", "Dieser Quader hat eine größere Oberfläche als ein anderer. Je gleichmäßiger die Kanten, desto weniger Folie braucht man.", "Suche einen Quader, dessen drei Kanten sich noch weniger unterscheiden.", "Es geht noch gleichmäßiger.", "zweitbester Quader", 1),
    mi(minO + 2 * best[0] + 2, "Ein anderer Quader hat weniger.", "Du hast einen Quader gewählt, der noch nicht die kleinste Oberfläche hat.", "Probiere die Quader, deren Seiten sich möglichst wenig unterscheiden.", "Gleichmäßigere Seiten helfen.", "nicht der kleinste", 1),
  ] });
  const list = [...boxes].sort((p, q) => surface(p) - surface(q)).slice(0, 4).map((b) => `Der Quader ${boxText(b)} hat die Oberfläche 2 · (${b[0] * b[1]} + ${b[0] * b[2]} + ${b[1] * b[2]}) = ${surface(b)} cm².`);
  const stepMin = stp(`Aus ${fmt(n)} ${stuff} mit 1 cm Kantenlänge baust du einen Quader. Wie klein kann die Oberfläche werden?`,
    [text("Die kleinste Oberfläche ist ", gapMin, " cm².")],
    `Suche alle Möglichkeiten, ${fmt(n)} als Produkt aus drei Zahlen zu schreiben. Berechne für jede die Oberfläche.`,
    "Quader, bei denen alle drei Kanten ähnlich lang sind, haben die kleinste Oberfläche. Probiere solche zuerst.",
    `Die kleinste Oberfläche hat ${boxText(best)}: ${minO} cm².`,
    [wl("Alle Quader finden", `Suche alle Möglichkeiten für Länge · Breite · Höhe = ${fmt(n)}.`, ...boxes.map(boxText)), wl("Oberflächen vergleichen", "Berechne jede Oberfläche und nimm die kleinste.", ...list), wl("Ergebnis", `Die kleinste Oberfläche ist ${fmt(minO)} cm².`)]);
  const cnt = boxes.length;
  const stepBest = stp("Zwei Quader gelten als gleich, wenn sie dieselben Kantenlängen haben. Wie viele verschiedene Quader kannst du bauen?",
    [text("Es gibt ", ng(cnt, { width: 3, mistakes: [
      mi(cnt - 1, "Eine Möglichkeit fehlt.", "Du hast einen Quader übersehen. Gehe geordnet vor.", "Beginne mit der kürzesten Kante 1 und suche alle passenden Paare für die anderen beiden Kanten.", "Geordnet suchen.", "eine vergessen", 1),
      mi(cnt + 1, "Das sind zu viele.", "Du hast einen Quader doppelt gezählt, zum Beispiel mit vertauschten Kanten.", "Prüfe, ob zwei deiner Quader dieselben Kantenlängen haben.", "Vertauschte Kanten sind derselbe Quader.", "doppelt gezählt", 1),
    ] }), " verschiedene Quader.")],
    `Schreibe ${fmt(n)} als Produkt aus drei Zahlen. Ordne sie der Größe nach.`,
    "Gehe geordnet vor. Beginne mit der kürzesten Kante 1. Dann kommt die kürzeste Kante 2 und so weiter.",
    `Es gibt ${cnt} Quader.`,
    [wl("Geordnet suchen", "Die kürzeste Kante bestimmt die Suche. Probiere sie der Reihe nach.", ...boxes.map(boxText)), wl("Zählen", `Es sind ${cnt} Quader.`)]);
  void unique;
  if (level === 2) return { intro: [text("Aus gleich großen Würfeln lassen sich verschiedene Quader bauen. Alle Würfel werden benutzt.")], steps: [stepMin, stepBest] };
  const gapMax = ng(maxO, { width: 5, mistakes: [
    mi(minO, "Das ist die kleinste Oberfläche.", "Du hast den Quader mit der kleinsten Oberfläche genommen. Gesucht ist der mit der größten.", "Welcher Quader ist am längsten und dünnsten? Rechne dessen Oberfläche aus.", "Der langgezogene Quader hat die meiste Oberfläche.", "kleinste genommen", 1),
    mi(maxO - 2, "Das ist etwas zu wenig.", "Beim Rechnen ist etwas verloren gegangen. Rechne alle drei Flächenarten jeweils zweimal.", "Rechne noch einmal Schritt für Schritt: drei Flächen, addieren, mal 2.", "Noch einmal rechnen.", "Rechenfehler", 1),
  ] });
  const longBox = boxes[0];
  const stepMax = stp("Wie groß kann die Oberfläche höchstens werden?",
    [text("Die größte Oberfläche ist ", gapMax, " cm².")],
    "Welcher Quader ist am dünnsten und längsten? Seine Oberfläche ist am größten.",
    `Die Würfel liegen in einer langen Reihe: ${fmt(longBox[0])} · ${fmt(longBox[1])} · ${fmt(longBox[2])}. Berechne die Oberfläche dieses Quaders.`,
    `Der lange Quader ${boxText(longBox)} hat die größte Oberfläche: ${maxO} cm².`,
    [wl("Langer Quader", "Je länger und dünner, desto mehr Fläche liegt außen.", boxText(longBox)), wl("Oberfläche", "Rechne drei Flächen, addiere sie und nimm sie mal zwei.", `2 · (${longBox[0] * longBox[1]} + ${longBox[0] * longBox[2]} + ${longBox[1] * longBox[2]}) = ${fmt(maxO)}`)]);
  return { intro: [text("Aus gleich großen Würfeln lassen sich verschiedene Quader bauen. Alle Würfel werden benutzt.")], steps: [stepMin, stepBest, stepMax] };
}

// ===========================================================================
// knobel-volumen-bemalter-wuerfel: Der bemalte Würfel

function bemalterWuerfel(level: Level, rng: Rng): Draft {
  const rule = "Würfel an einer Ecke haben 3 bemalte Seiten, an einer Kante 2, in der Mitte einer Fläche 1 und im Innern keine.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const dims: [number, number, number] = level === 1 ? (() => { const n = randInt(rng, 3, 9); return [n, n, n] as [number, number, number]; })()
    : level === 2 ? retry(() => { const x = [randInt(rng, 3, 5), randInt(rng, 3, 5), randInt(rng, 3, 5)] as [number, number, number]; return x.every((v) => v === x[0]) ? null : x; })
      : retry(() => { const x = [randInt(rng, 3, 7), randInt(rng, 3, 7), randInt(rng, 3, 7)] as [number, number, number]; return x.every((v) => v === x[0]) ? null : x; });
  const [a, b, c] = dims;
  const inner = [a - 2, b - 2, c - 2];
  const three = 8;
  const two = 4 * (inner[0] + inner[1] + inner[2]);
  const one = 2 * (inner[0] * inner[1] + inner[0] * inner[2] + inner[1] * inner[2]);
  const zero = inner[0] * inner[1] * inner[2];
  const total = a * b * c;
  const counts = [three, two, one, zero];
  const labels = ["3", "2", "1", "0"];
  const paint = pick(rng, ["angemalt", "lackiert"]);
  const thing = "Holzwürfel";
  const cube = a === b && b === c;
  const given = randInt(rng, 0, 3);
  const mist = (i: number): ReturnType<typeof mi>[] => {
    const v = counts[i];
    if (i === 0) return [mi(a === b && b === c ? 12 : 4 * 3, "Zähle noch einmal. Bei jedem Quader gibt es gleich viele solche Würfel.", "Würfel mit drei bemalten Seiten sitzen an Stellen, die bei jedem Quader gleich oft vorkommen. Du hast etwas anderes gezählt.", "Wo treffen sich drei Flächen des großen Körpers?", "Bei jedem Quader gleich viele.", "falsch gezählt", 1), mi(6, "Das sind die Flächen, nicht die Ecken.", "Du hast die Anzahl der Flächen genommen. Würfel mit drei bemalten Seiten sitzen an den Ecken.", "Wo treffen sich drei Flächen des großen Körpers?", "Bei jedem Quader gleich viele.", "Flächen gezählt", 1)];
    if (i === 1) return [mi(two + 8, "Die Ecken zählen nicht zu den Kanten.", "Du hast die Würfel an den Ecken mitgezählt. Sie haben drei bemalte Seiten, nicht zwei.", "Zähle an jeder Kante nur die Würfel zwischen den beiden Ecken.", "Ecken gehören nicht dazu.", "Ecken mitgezählt", 1), mi(12 * (a - 2), "Nicht alle Kanten sind gleich lang.", "Du hast so gerechnet, als wären alle zwölf Kanten gleich lang. Bei einem Quader sind es drei Kantenlängen, je viermal.", "Zähle die Kanten nach Länge: Wie viele Kanten hat jede der drei Längen?", "Es gibt drei Kantenlängen.", "alle Kanten gleich", 1)];
    if (i === 2) return [mi(2 * (a * b + a * c + b * c), "Auch Würfel am Rand der Fläche haben mehr bemalte Seiten.", "Du hast alle Würfel der Fläche gezählt. Die am Rand haben zwei oder drei bemalte Seiten.", "Zähle nur die Würfel in der Mitte jeder Fläche, ohne den Rand.", "Der Rand der Fläche zählt nicht.", "Rand mitgezählt", 1), mi(v / 2, "Jede Fläche kommt zweimal vor.", "Du hast jede Flächenart nur einmal gezählt. Zu jeder Fläche gibt es eine gegenüber.", "Rechne für jede Flächenart (Länge − 2) mal (Breite − 2) und nimm es zweimal.", "Jede Fläche zweimal.", "Flächen einmal gezählt", 1)];
    return [mi(total - 8, "Das ist zu viel.", "Du hast nur die Ecken abgezogen. Auch Würfel an den Kanten und Flächen sind bemalt.", "Zieh den ganzen Rand weg: ringsum eine Schicht.", "Eine ganze Schicht fällt weg.", "zu wenig abgezogen", 1), mi((a - 1) * (b - 1) * (c - 1), "Es fällt auf jeder Seite eine Schicht weg.", "Du hast nur auf einer Seite eine Schicht abgezogen. Außen ist rundherum eine Schicht, also zwei je Richtung.", "Wie viele Würfel bleiben in jeder Richtung, wenn du auf beiden Seiten eine Schicht wegnimmst?", "In jeder Richtung zwei Schichten weg.", "eine Schicht zu wenig", 1)];
  };
  const rows = counts.map((v, i) => [[labels[i]], i === given ? [fmt(v)] : [ng(v, { width: 4, mistakes: mist(i) })]]).reverse();
  const step1 = stp(`Ein ${cube ? "Würfel" : "Quader"} aus ${fmt(a)} · ${fmt(b)} · ${fmt(c)} kleinen ${thing === "Holzwürfel" ? "Holzwürfeln" : thing === "Zuckerwürfel" ? "Zuckerwürfeln" : "Käsewürfeln"} wird außen ${paint}. Wie viele kleine Würfel haben 3, 2, 1 oder 0 bemalte Seiten?`,
    [{ t: "table", head: [["bemalte Seiten"], ["Anzahl der kleinen Würfel"]], rows }],
    "Wo sitzen die Würfel mit drei bemalten Seiten, wo die mit zwei, wo die mit einer? Überlege erst, wo sie im großen Körper liegen.",
    `Die Zahlen ${fmt(a)}, ${fmt(b)} und ${fmt(c)} helfen: Eine Kante hat ${fmt(a)} Würfel, zwei davon sind Ecken.`,
    `Mit drei bemalten Seiten sind es ${three} Würfel, mit zwei ${two}, mit einer ${one} und ohne Farbe ${zero}.`,
    [wl("Wo liegen sie?", "Die Ecken haben drei bemalte Seiten, die Kanten zwischen den Ecken zwei, die Flächenmitten eine, das Innere keine."),
      wl("Ecken", "An jeder Ecke des großen Körpers sitzt ein Würfel mit drei bemalten Seiten. Ein Quader hat acht Ecken.", `${three} Würfel`),
      wl("Kanten", "An den zwölf Kanten liegen die Würfel zwischen den Ecken. Es gibt vier Kanten je Richtung, an jeder liegen die Würfel ohne die beiden Ecken.", `4 · (${inner.join(" + ")}) = ${two}`),
      wl("Flächen", "Auf jeder Fläche liegen die Würfel ohne den Rand. Je zwei gegenüberliegende Flächen sind gleich.", `2 · (${inner[0]} · ${inner[1]} + ${inner[0]} · ${inner[2]} + ${inner[1]} · ${inner[2]}) = ${one}`),
      wl("Innen", "Im Innern liegen die Würfel, die ringsum keine Farbe haben.", `${inner.join(" · ")} = ${zero}`)]);  const stepSum = stp("Kontrolle: Wie viele kleine Würfel sind es zusammen?",
    [text("Zusammen sind es ", ng(total, { width: 5, mistakes: [mi(three + two + one, "Die Würfel im Innern fehlen.", "Du hast die Würfel ohne bemalte Seiten vergessen.", "Zähle alle vier Sorten zusammen, auch die Würfel ohne Farbe.", "Alle vier Sorten gehören dazu.", "Innere vergessen", 0)] }), " kleine Würfel."), text("Diese Zahl muss mit der Summe aus der Tabelle übereinstimmen.")],
    "Wie berechnest du das Volumen eines Quaders aus Länge, Breite und Höhe?",
    `Wie viele kleine Würfel liegen in einer Schicht? Wie viele Schichten gibt es?`,
    `${a} · ${b} · ${c} = ${total}; ${three} + ${two} + ${one} + ${zero} = ${total}.`,
    [wl("Volumen", "Länge mal Breite mal Höhe.", `${a} · ${b} · ${c} = ${total}`), wl("Probe", "Die vier Sorten müssen zusammen alle Würfel ergeben.", `${three} + ${two} + ${one} + ${zero} = ${total}`)]);
  const steps = [step1, stepSum];
  if (level === 3) {
    const right = "An jeder Ecke sitzt ein solcher Würfel, und ein Quader hat genau acht Ecken, darum sind es acht.";
    const mk3 = (text: string, message: string, why: string, next: string, short: string, tag: string) => ({ text, fb: { message, why, next, short, row: 0, tag } });
    steps.push(stp("Warum sind es immer genau 8 Würfel mit drei bemalten Seiten?", [choiceK(rng, right, [
      mk3("An jeder Kante sitzt ein solcher Würfel, und ein Quader hat genau acht Kanten, darum sind es acht.", "Ein Quader hat nicht acht, sondern zwölf Kanten.", "Würfel mit drei bemalten Seiten sitzen an den Ecken, nicht an den Kanten. Die Kanten zählen zu den Würfeln mit zwei bemalten Seiten.", "Wie viele Ecken hat ein Quader, wie viele Kanten?", "Ecken, nicht Kanten.", "Kanten statt Ecken"),
      mk3("An jeder Fläche sitzt ein solcher Würfel, und ein Quader hat genau acht Flächen, darum sind es acht.", "Ein Quader hat sechs Flächen.", "Auf den Flächen liegen Würfel mit nur einer bemalten Seite, außer am Rand. Die Zahl der Flächen ist sechs, nicht acht.", "Wo treffen sich drei Flächen des großen Körpers?", "Ecken, nicht Flächen.", "Flächen statt Ecken"),
      mk3("Es gibt acht Würfel, weil ein Quader immer aus acht kleinen Würfeln besteht, die außen liegen.", "Das erklärt nicht, warum es gerade acht sind.", "Wie viele kleine Würfel außen liegen, hängt von den Maßen ab. Die Zahl acht kommt von der Form des großen Körpers.", "Wo im großen Körper liegen Würfel mit drei bemalten Seiten?", "Es kommt auf die Lage an.", "nicht erklärt"),
    ])],
      "Wo sitzen die Würfel mit drei bemalten Seiten im großen Körper? Und wie viele solche Stellen gibt es?",
      "Drei bemalte Seiten treffen sich in einer Ecke. Wie viele Ecken hat ein Quader?",
      right,
      [wl("Lage", "Drei bemalte Seiten haben nur Würfel, bei denen drei Flächen des großen Körpers zusammentreffen. Das ist an den Ecken."), wl("Anzahl", "Ein Quader hat immer 8 Ecken. Darum gibt es immer 8 solche Würfel.")]));
  }
  return { intro: [text(`Ein Körper aus kleinen Würfeln wird außen ${paint}. Danach wird er wieder in die kleinen Würfel zerlegt.`)], steps };
}

// ===========================================================================
// knobel-volumen-wuerfelgebaeude: Würfeltürme, Volumen und Oberfläche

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
const towerTable = (h: Heights): Content => ({ t: "table", rows: h.map((row) => row.map((v) => [String(v)])) });

function wuerfelgebaeude(level: Level, rng: Rng): Draft {
  const rule = "Zur Oberfläche zählen alle Würfelseiten, die man von außen sieht, auch die unten am Boden.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const size = level === 1 ? 3 : 4;
  const h: Heights = retry(() => {
    const g = Array.from({ length: size }, () => Array.from({ length: size }, () => (rng() < 0.2 ? 0 : randInt(rng, 1, 3))));
    g[randInt(rng, 0, size - 1)][randInt(rng, 0, size - 1)] = 4;
    const v = volumeOf(g);
    return v >= (level === 1 ? 8 : 14) && v <= (level === 1 ? 16 : 30) && g.flat().filter((x) => x > 0).length >= size + 2 ? g : null;
  });
  const V = volumeOf(h), O = surfaceOfTowers(h);
  const cells = h.flat().filter((x) => x > 0).length;
  const topBottom = 2 * cells;
  const intro = text(`Die Zahlen zeigen, wie viele Würfel in jedem Feld aufeinander stehen. Jeder Würfel ist 1 cm hoch, breit und lang. Feld ohne Zahl oder mit 0 ist leer.`);
  const volGap = ng(V, { mistakes: [
    mi(cells, "Das ist die Zahl der Türme, nicht der Würfel.", "Du hast die Felder mit Würfeln gezählt. Auf einem Feld können mehrere Würfel stehen.", "Addiere alle Zahlen in der Tabelle.", "Alle Zahlen addieren.", "Türme gezählt", 0),
    mi(V + 1, "Nachzählen: Es ist eine Zahl zu viel.", "Beim Zusammenzählen ist ein Würfel dazugekommen.", "Zähle noch einmal Zeile für Zeile zusammen.", "Noch einmal zusammenzählen.", "falsch addiert", 0),
    mi(V - 1, "Nachzählen: Es fehlt eine Zahl.", "Beim Zusammenzählen ist ein Würfel verloren gegangen.", "Zähle noch einmal Zeile für Zeile zusammen.", "Noch einmal zusammenzählen.", "falsch addiert", 0),
  ] });
  const step1 = stp("Wie viele Würfel sind das zusammen?", [intro, towerTable(h), text("Es sind ", volGap, " Würfel.")],
    "Addiere die Zahlen in der Tabelle, zum Beispiel Zeile für Zeile.",
    "Rechne erst jede Zeile aus. Addiere dann die Zeilensummen.",
    `Das Volumen ist ${V} cm³.`,
    [wl("Zeilen addieren", "Zähle die Zahlen jeder Zeile zusammen.", ...h.map((row) => `${row.join(" + ")} = ${row.reduce((a, b) => a + b, 0)}`)), wl("Gesamt", "Alle Zeilensummen zusammen ergeben die Zahl der Würfel.", `${V} Würfel`)]);
  const surfGap = (val: number, base: number) => ng(val, { width: 4, mistakes: [
    mi(6 * base, "So viel Oberfläche hätten die Würfel einzeln.", "Du hast jeden Würfel einzeln mit sechs Seiten gezählt. Dort, wo Würfel zusammenstoßen, sieht man die Seiten nicht.", "Zähle nur die Seiten, die man von außen sieht.", "Nur sichtbare Seiten.", "Würfel einzeln", 1),
    mi(val - topBottom, "Oben und unten fehlen.", "Du hast nur die Seiten gezählt. Oben und unten haben auch Fläche.", "Zähle auch die Fläche oben und unten.", "Auch oben und unten zählen.", "oben und unten vergessen", 1),
    mi(val - cells, "Der Boden fehlt.", "Du hast die Fläche am Boden nicht mitgezählt. Er gehört zur Oberfläche.", "Zähle auch die Würfelseiten, die auf dem Boden liegen.", "Auch der Boden zählt.", "Boden vergessen", 1),
  ] });
  const step2 = stp("Wie groß ist die Oberfläche, mit dem Boden?", [towerTable(h), text("Die Oberfläche ist ", surfGap(O, V), " cm².")],
    "Zähle oben und unten die Felder mit Würfeln, dann die Seiten ringsum. Dort, wo ein Turm höher ist als sein Nachbar, sieht man Seiten.",
    "Gehe Turm für Turm durch. Wie viele Seiten ragen an jeder der vier Seiten über den Nachbarn hinaus?",
    `Oben und unten ${topBottom} Seiten, dazu ${O - topBottom} Seiten ringsum: ${O} cm².`,
    [wl("Oben und unten", `Es gibt ${cells} Felder mit Würfeln. Oben und unten sieht man je ${cells} Seiten.`, `${cells} + ${cells} = ${topBottom}`), wl("Rundherum", "Ein Turm zeigt an jeder Seite so viele Würfelseiten, wie er höher ist als der Nachbar.", `${O - topBottom} Seiten`), wl("Zusammen", "Zähle beides zusammen.", `${topBottom} + ${O - topBottom} = ${O}`)]);
  // Umstellen: der oberste Würfel des höchsten Turms wandert auf ein leeres oder niedrigeres Feld
  const flat: { r: number; c: number; v: number }[] = [];
  h.forEach((row, r) => row.forEach((v, c) => flat.push({ r, c, v })));
  const tallest = flat.reduce((a, b) => (b.v > a.v ? b : a));
  const moves = flat.filter((x) => !(x.r === tallest.r && x.c === tallest.c));
  const apply = (to: { r: number; c: number }) => { const g = h.map((row) => [...row]); g[tallest.r][tallest.c] -= 1; g[to.r][to.c] += 1; return g; };
  const nameOf = (x: { r: number; c: number }) => `Zeile ${x.r + 1}, Spalte ${x.c + 1}`;
  const steps = [step1, step2];
  if (level === 1) {
    const to = retry(() => { const t = pick(rng, moves); return surfaceOfTowers(apply(t)) !== O ? t : null; });
    const O2 = surfaceOfTowers(apply(to));
    steps.push(stp(`Du nimmst den obersten Würfel vom höchsten Turm (${nameOf(tallest)}) und setzt ihn auf das Feld ${nameOf(to)}. Wie groß ist die Oberfläche dann?`,
      [towerTable(h), text("Die Oberfläche ist jetzt ", ng(O2, { width: 4, mistakes: [
        mi(O, "Das war vorher.", "Du hast die Oberfläche von vorher genannt. Sie hat sich durch das Umsetzen verändert.", "Zähle die sichtbaren Seiten nach dem Umsetzen noch einmal. Welche Seiten sind neu, welche weg?", "Neu zählen.", "nichts geändert", 1),
      ] }), " cm².")],
      "Das Volumen bleibt gleich. Aber was passiert mit den sichtbaren Seiten?",
      "Welche Seiten sind durch das Umsetzen neu zu sehen, welche verdeckt?",
      `Vorher ${O} cm², nachher ${O2} cm².`,
      [wl("Umsetzen", "Das Volumen bleibt gleich, die Oberfläche verändert sich."), wl("Neu zählen", "Zähle oben und unten und die Seiten ringsum noch einmal.", `${O2} cm²`)]));
  } else if (level === 3) {
    const allVals = moves.map((t) => surfaceOfTowers(apply(t)));
    const minV = Math.min(...allVals);
    const bestTo = moves[allVals.indexOf(minV)];
    const otherTo = moves.find((t) => surfaceOfTowers(apply(t)) > minV);
    steps.push(stp(`Der oberste Würfel des höchsten Turms (${nameOf(tallest)}) darf auf ein beliebiges anderes Feld gesetzt werden. Wie klein kann die Oberfläche dann werden?`,
      [towerTable(h), text("Die kleinste Oberfläche ist ", ng(minV, { width: 4, mistakes: [
        mi(O, "So groß ist sie vorher.", "Du hast die Oberfläche von vorher genannt. Durch geschicktes Umsetzen wird sie kleiner.", "Wo stößt der Würfel an möglichst viele Nachbarn?", "Ein besseres Feld suchen.", "nichts geändert", 1),
        mi(Math.max(...allVals), "Das ist die größte, nicht die kleinste.", "Das ist die Oberfläche bei der schlechtesten Wahl.", "Suche ein Feld, bei dem der Würfel viele Nachbarn berührt.", "Die kleinste ist gesucht.", "größte genommen", 1),
      ].filter((m) => m.value !== minV) }), " cm².")],
      "Je mehr Würfelseiten sich berühren, desto weniger Oberfläche bleibt. Probiere mehrere Felder aus.",
      "Zähle für ein Feld die Oberfläche nach dem Umsetzen. Gibt es ein besseres?",
      `Die kleinste mögliche Oberfläche ist ${minV} cm².`,
      [wl("Mögliche Felder", "Probiere Felder aus, bei denen der Würfel an viele Würfel stößt.", `Setzt du ihn auf ${nameOf(bestTo)}, sind es ${minV} cm².`, ...(otherTo ? [`Setzt du ihn auf ${nameOf(otherTo)}, sind es ${surfaceOfTowers(apply(otherTo))} cm².`] : [])), wl("Kleinster Wert", `Die kleinste Oberfläche ist ${minV} cm².`, `Vorher waren es ${O} cm².`)]));
  } else {
    // drei Möglichkeiten: Welche Umstellung macht die Oberfläche am kleinsten?
    const cand = retry(() => {
      const picks = sample(rng, moves, 3);
      const vals = picks.map((t) => surfaceOfTowers(apply(t)));
      return new Set(vals).size === 3 ? picks : null;
    });
    const vals = cand.map((t) => surfaceOfTowers(apply(t)));
    const best = vals.indexOf(Math.min(...vals));
    const opt = (t: { r: number; c: number }) => `Auf ${nameOf(t)}`;
    steps.push({ ...stp(`Der oberste Würfel des höchsten Turms (${nameOf(tallest)}) wird auf ein anderes Feld gesetzt. Bei welchem dieser drei Felder wird die Oberfläche am kleinsten?`,
      [towerTable(h), choiceK(rng, opt(cand[best]), cand.flatMap((t, i) => (i === best ? [] : [{ text: opt(t), fb: { message: "Es gibt eine Möglichkeit mit weniger Oberfläche.", why: `Mit dieser Umstellung hat das Gebäude ${vals[i]} cm² Oberfläche. Bei einer anderen Möglichkeit ist es weniger.`, next: "Zähle für jede Möglichkeit die sichtbaren Seiten neu. Wo stößt der Würfel an die meisten anderen Würfel?", short: `Hier sind es ${vals[i]} cm².`, row: 1, tag: "nicht am kleinsten", rule } }]))) ],
      "Je mehr Würfelseiten sich berühren, desto weniger Oberfläche bleibt. Wo stößt der Würfel an viele Nachbarn?",
      "Zähle für jede Möglichkeit die Oberfläche nach dem Umsetzen.",
      `Am kleinsten wird die Oberfläche mit dem Feld in ${nameOf(cand[best])}: ${Math.min(...vals)} cm².`,
      [wl("Alle Möglichkeiten", "Zähle nach jedem Umsetzen die sichtbaren Seiten.", ...cand.map((t, i) => `${opt(t)}: ${vals[i]} cm².`)), wl("Entscheiden", "Die kleinste Zahl gehört zur besten Möglichkeit.")]), keyInstruction: `Der oberste Würfel des höchsten Turms (${nameOf(tallest)}) wird auf ein anderes Feld gesetzt. Wohin, damit die Oberfläche am kleinsten wird?` });
  }
  return { intro: [text(level === 1 ? "Aus Würfeln wird ein kleines Gebäude gebaut." : "Ein Gebäude aus Würfeln wird umgebaut.")], steps };
}

export const knobelK5Kap5Blocks: BlockDef[] = [
  block("knobel-volumen-quader-aus-wuerfeln", ALL, quaderAusWuerfeln),
  block("knobel-volumen-bemalter-wuerfel", ALL, bemalterWuerfel),
  block("knobel-volumen-wuerfelgebaeude", ALL, wuerfelgebaeude),
];

void ({} as Content);
