// Klasse 5 · Kapitel 5 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Volumen und Oberflächeninhalt.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Sparsame Schachteln, der bemalte Würfel, Würfelgebäude, alle mit 3D-Bildern.
// Alles prüft die App selbst: feste Zahlen, Auswahl mit Begründung. Rückmeldungen nennen nie die Lösung.

import { quaderAusWuerfeln } from "./knobel-k5-raetsel/quader-aus-wuerfeln";
import { wuerfelgebaeude } from "./knobel-k5-raetsel/wuerfelgebaeude";
import type { BlockDef, Content, Level, Rng } from "../types";
import { ALL, block, choiceK, type Draft, fmt, guessStep, mk, ng, pick, randInt, retry, shuffle, stp, table, text, wl } from "./util-knobel5";

type Box = [number, number, number];

/** Würfelbau aus a (nach rechts) · b (nach hinten) · c (nach oben) Einheitswürfeln */
function boxCells(a: number, b: number, c: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let z = 0; z < c; z++) for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) out.push([x, y, z]);
  return out;
}
const boxPic = ([a, b, c]: Box, rotatable = false): Content => ({ t: "solid3d", parts: [{ shape: "cubes", cells: boxCells(c, b, a) }], ...(rotatable ? {} : { rotatable: false }) });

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

export const knobelK5Kap5Blocks: BlockDef[] = [
  quaderAusWuerfeln,
  block("knobel-volumen-bemalter-wuerfel", ALL, bemalterWuerfel),
  wuerfelgebaeude,
];

void choiceK; void shuffle;
