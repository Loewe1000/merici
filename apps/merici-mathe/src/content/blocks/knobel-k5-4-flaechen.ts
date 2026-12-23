// Klasse 5 · Kapitel 4 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zu Flächeninhalt und Umfang.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Das größte Gehege (erst vermuten, dann prüfen), die billigste Terrasse mit
// gleich vielen Platten, ein Kästchen anfügen und den Umfang beobachten. Alles prüft die App selbst.

import type { BlockDef, Content, Level, Pt, Rng } from "../types";
import {
  ALL, block, type Cell, cellBox, choiceK, type Draft, fmt, guessStep, hasNoHole, mk, ng, outlineOf, perimeterOf, pick, randInt, randomCells, retry, sample,
  shiftCells, shuffle, stp, table, text, wl,
} from "./util-knobel5";

const NAMES3 = ["A", "B", "C"];

/**
 * Rechteck aus Kästchen als Bild: w Kästchen breit, h hoch; wall = Hauswand oben (dicke Linie).
 * cols/rows: alle Bilder eines Vergleichs bekommen dasselbe Gitter, damit ein Kästchen überall gleich groß ist.
 */
function rectPic(w: number, h: number, cols: number, rows: number, wall = false): Content {
  const filled: Pt[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) filled.push([x + 1, y + 1]);
  return {
    t: "grid", cols, rows, filled,
    polygons: [{ points: [[1, 1], [w + 1, 1], [w + 1, h + 1], [1, h + 1]] }],
    ...(wall ? { lines: [{ from: [0, 1] as Pt, to: [w + 2, 1] as Pt, color: "coral" as const }] } : {}),
  };
}

// ===========================================================================
// knobel-flaeche-gleicher-umfang: Der Zaun

function gleicherUmfang(level: Level, rng: Rng): Draft {
  const rule = "Der Flächeninhalt eines Rechtecks ist Länge mal Breite. Bei festem Zaun wird eine Seite länger, wenn die andere kürzer wird.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const areaMistakes = (a: number, b: number) => [
    mi(2 * (a + b), "Das ist der Rand, nicht die Fläche.", "Du hast die Seiten zusammengezählt. Die Fläche sagt, wie viele Quadratmeter innen Platz haben.", "Multipliziere Breite und Länge.", "Hier wird multipliziert.", "Umfang gerechnet", 0),
    mi(a + b, "Das ist die Summe der beiden Seiten.", "Für die Fläche musst du Breite und Länge multiplizieren.", "Multipliziere Breite und Länge.", "Hier wird multipliziert.", "addiert", 0),
  ];

  if (level === 1) {
    const u = pick(rng, [16, 20, 24, 28, 32]);
    const half = u / 2, best = u / 4;
    const others = sample(rng, Array.from({ length: best - 3 }, (_, i) => i + 2), 1);
    const widths = shuffle(rng, [1, best - 1, others[0]]);
    const area = (a: number) => a * (half - a);
    const cols = half - Math.min(...widths) + 2, rows = Math.max(...widths) + 2;
    const cards = widths.map((a) => rectPic(half - a, a, cols, rows));
    const bigIdx = widths.indexOf(Math.max(...widths));
    const step0 = guessStep(
      `Ein Zaun von ${fmt(u)} m Länge soll ein Gehege für Hühner umschließen. Jedes Kästchen ist 1 m². Alle drei Gehege brauchen genau den ganzen Zaun. In welchem haben die Hühner am meisten Platz?`,
      [], NAMES3, bigIdx, cards);
    const step1 = stp("Prüfe deine Vermutung. Wie viele Quadratmeter hat jedes Gehege?",
      [table(["Gehege", "Breite in m", "Länge in m", "Fläche in m²"], widths.map((a, i) => [[NAMES3[i]], [fmt(a)], [fmt(half - a)], [ng(area(a), { mistakes: areaMistakes(a, half - a) })]]))],
      "Die Fläche eines Rechtecks ist Länge mal Breite.",
      "Multipliziere in jeder Zeile Breite und Länge.",
      widths.map((a, i) => `Gehege ${NAMES3[i]} hat ${area(a)} m².`).join(" "),
      [wl("Fläche rechnen", "Multipliziere in jeder Zeile Breite und Länge.", ...widths.map((a) => `${a} m · ${half - a} m = ${area(a)} m²`)),
        wl("Vergleichen", "Der Zaun ist überall gleich lang, die Fläche aber nicht.")]);
    const maxA = best * best;
    const top = Math.max(...widths.map(area));
    const step2 = stp(`Es geht noch besser. Baue mit ${fmt(u)} m Zaun das größte Gehege. Nimm nur ganze Meter.`,
      [text("Das größte Gehege ist ", ng(best, { mistakes: [
        mi(best - 1, "Es geht noch größer.", "Daneben gibt es eine Breite mit mehr Platz.", "Probiere die nächste Breite und vergleiche die Flächen.", "Nebenan ist mehr Platz.", "nicht am größten", 1),
        mi(half, "Dann bleibt keine Länge übrig.", "Breite und Länge teilen sich die Hälfte des Zauns.", "Wie viel Zaun bleibt für die Länge?", "Länge fehlt.", "zu breit", 0),
      ] }), " m breit und hat ", ng(maxA, { width: 5, mistakes: [
        mi(top, "So groß war eines der drei Gehege. Es gibt ein größeres.", "Du hast eines der alten Gehege genommen. Keines davon ist das beste.", "Probiere eine Breite, die noch nicht in der Tabelle steht.", "Ein neues Gehege ist größer.", "altes Gehege", 1),
        mi(u, "Das ist die Zaunlänge.", "Gesucht ist der Platz im Gehege.", "Multipliziere Breite und Länge.", "Breite mal Länge.", "Zaun genannt", 1),
      ] }), " m² Fläche.")],
      "Schau, wie sich die Fläche ändert, wenn Breite und Länge sich ähnlicher werden.",
      "Breite und Länge ergeben zusammen die Hälfte des Zauns. Probiere Paare, die fast gleich sind.",
      `Das Quadrat mit ${best} m Seitenlänge hat ${maxA} m².`,
      [wl("Halber Zaun", "Breite und Länge sind zusammen die Hälfte des Zauns.", `${u} m : 2 = ${half} m`), wl("Am größten", "Je ähnlicher die Seiten, desto größer die Fläche. Am besten ist das Quadrat.", `${best} m · ${best} m = ${maxA} m²`)]);
    return { intro: [text("Gleich viel Zaun heißt nicht gleich viel Platz. Oder doch?")], steps: [step0, step1, step2] };
  }

  if (level === 2) {
    // kurze Zäune, damit die Kästchen in den Bildern gut zu erkennen sind
    const best = randInt(rng, 4, 8);
    const z = 4 * best;
    const area = (a: number) => a * (z - 2 * a);
    // verschiedene Abstände zur besten Breite, also drei verschiedene Flächen
    const offsets = pick(rng, [[-2, 1, 3], [-3, -1, 2], [-1, 2, 3], [-3, 1, 2]]);
    const widths = shuffle(rng, offsets.map((o) => best + o));
    const cols = z - 2 * Math.min(...widths) + 2, rows = Math.max(...widths) + 2;
    const cards = widths.map((a) => rectPic(z - 2 * a, a, cols, rows, true));
    const bed = pick(rng, ["Gemüsebeet", "Blumenbeet", "Kräuterbeet", "Erdbeerbeet"]);
    const biggest = widths.indexOf(widths.reduce((m, a) => (area(a) > area(m) ? a : m)));
    const step0 = guessStep(
      `Ein ${bed} liegt an einer Hauswand (rote Linie). Für die drei anderen Seiten hast du ${fmt(z)} m Zaun. Jedes Kästchen ist 1 m². Welches Beet ist am größten?`,
      [], NAMES3, biggest, cards);
    const step1 = stp("Prüfe deine Vermutung. Der Zaun hat zwei Breiten und eine Länge.",
      [table(["Beet", "Breite in m", "Länge in m", "Fläche in m²"], widths.map((a, i) => [[NAMES3[i]], [fmt(a)], [ng(z - 2 * a, { mistakes: [
        mi(z - a, "Die Breite kommt zweimal vor.", "Zwei Seiten des Zauns sind Breiten. Du hast nur eine abgezogen.", "Ziehe die Breite zweimal vom Zaun ab.", "Zwei Breiten.", "Breite einmal", 0),
      ] })], [ng(area(a), { mistakes: [
        mi(a * z, "Die Länge ist nicht der ganze Zaun.", "Vom Zaun gehen erst beide Breiten ab. Nur der Rest ist die Länge.", "Multipliziere Breite und Länge dieser Zeile.", "Breite mal Länge.", "ganzer Zaun", 0),
      ] })]]))],
      "Von dem Zaun gehen zuerst beide Breiten ab. Was bleibt, ist die Länge.",
      "Rechne für jede Zeile zuerst die Länge aus, dann die Fläche.",
      widths.map((a, i) => `Beet ${NAMES3[i]} ist ${z - 2 * a} m lang und hat ${area(a)} m².`).join(" "),
      [wl("Länge", "Zieh zwei Breiten vom Zaun ab.", ...widths.map((a) => `${z} m − 2 · ${a} m = ${z - 2 * a} m`)), wl("Fläche", "Multipliziere Breite und Länge.", ...widths.map((a) => `${a} m · ${z - 2 * a} m = ${area(a)} m²`))]);
    const maxA = area(best);
    const top = Math.max(...widths.map(area));
    const step2 = stp("Keines der drei Beete ist das beste. Finde das allergrößte Beet mit ganzen Metern.",
      [text("Die beste Breite ist ", ng(best, { mistakes: [
        mi(best + 1, "Probiere noch eine Breite weniger.", "Neben deiner Breite gibt es eine mit mehr Fläche.", "Rechne die Fläche für die Nachbarbreiten aus.", "Nebenan ist mehr Fläche.", "nicht am größten", 0),
        mi(best - 1, "Probiere noch eine Breite mehr.", "Neben deiner Breite gibt es eine mit mehr Fläche.", "Rechne die Fläche für die Nachbarbreiten aus.", "Nebenan ist mehr Fläche.", "nicht am größten", 0),
      ] }), " m. Die Fläche ist dann ", ng(maxA, { width: 5, mistakes: [
        mi(top, "So groß war eines der drei Beete. Es gibt ein größeres.", "Du hast eines der alten Beete genommen.", "Probiere eine Breite, die noch nicht in der Tabelle steht.", "Ein neues Beet ist größer.", "altes Beet", 1),
      ] }), " m².")],
      "Zwischen deinen drei Breiten liegen noch andere. Probiere sie aus.",
      "Rechne Länge und Fläche für Breiten zwischen der kleinsten und der größten aus der Tabelle.",
      `${best} m breit, ${z / 2} m lang: ${maxA} m².`,
      [wl("Probieren", "Rechne die Flächen für weitere Breiten aus.", ...[best - 1, best, best + 1].map((a) => `${a} m · ${z - 2 * a} m = ${area(a)} m²`)), wl("Bestes Beet", "Die größte Zahl gehört zur besten Breite.", `${maxA} m²`)]);
    const why = "Mit dem Spiegelbild entsteht ein Rechteck ohne Wand. Dort ist das Quadrat am besten, und dein Beet ist seine Hälfte.";
    const w = (t: string, message: string, whyT: string, next: string, short: string) => ({ text: t, fb: { message, why: whyT, next, short, row: 2, tag: "Begründung" } });
    // Beet und Spiegelbild als Kästchenbild: die Wand liegt in der Mitte
    const side = 2 * best;
    const mirror: Content = {
      t: "grid", cols: side + 2, rows: side + 2,
      filled: Array.from({ length: side * best }, (_, i): Pt => [1 + (i % side), 1 + best + Math.floor(i / side)]),
      polygons: [
        { points: [[1, 1], [side + 1, 1], [side + 1, best + 1], [1, best + 1]], label: "Spiegelbild" },
        { points: [[1, best + 1], [side + 1, best + 1], [side + 1, side + 1], [1, side + 1]], label: "Beet" },
      ],
      lines: [{ from: [0, best + 1], to: [side + 2, best + 1], color: "coral" }],
      caption: "1 Kästchen = 1 m². Die rote Linie ist die Wand.",
    };
    const step3 = stp("Das Bild zeigt dein bestes Beet und sein Spiegelbild an der Wand. Warum ist diese Form die beste?",
      [mirror,
        text("Beide Beete zusammen brauchen ", ng(2 * z, { width: 4, mistakes: [
          mi(z, "Das ist der Zaun für ein Beet.", "Das Spiegelbild braucht genauso viel Zaun.", "Rechne den Zaun für beide Beete.", "Zwei Beete.", "ein Beet", 1),
        ] }), " m Zaun."),
        text("Jede Seite des großen Rechtecks ist ", ng(side, { width: 3, mistakes: [
          mi(best, "Das ist die Breite von einem Beet.", "Das große Rechteck ist zwei Beete hoch.", "Zähle die Kästchen an einer ganzen Seite.", "Beide Beete zählen.", "nur ein Beet", 1),
        ] }), " m lang."),
        choiceK(rng, why, [
          w("An der Wand liegt nur eine lange Seite. Darum ist bei jedem Beet die Länge doppelt so groß wie die Breite.", "Das gilt nicht bei jedem Beet.", "Deine drei Beete vom Anfang sahen anders aus.", "Schau noch einmal in deine Tabelle.", "Nicht jedes Beet ist so."),
          w("Je länger die Seite an der Wand ist, desto mehr Zaun spart man. Darum wird das Beet dann immer größer.", "Ganz lange Beete sind klein.", "Ein sehr langes Beet ist sehr schmal und hat wenig Fläche.", "Rechne die Fläche bei Breite ein Meter aus.", "Länger ist nicht immer besser."),
        ])],
      "Schau das ganze Bild an. Welche Form hat es ohne die Wand?",
      "Bei welcher Form hat ein fester Zaun den meisten Platz?",
      why,
      [wl("Spiegeln", "Beet und Spiegelbild sind zusammen ein Rechteck ohne Wand. Es hat den doppelten Zaun."),
        wl("Großes Rechteck", "Alle vier Seiten sind gleich lang. Es ist ein Quadrat.", `2 · ${z} m = ${2 * z} m`, `${2 * z} m : 4 = ${side} m`),
        wl("Zurück", "Am größten ist das große Rechteck als Quadrat. Die Hälfte davon ist das beste Beet.")]);
    return { intro: [text("Eine Wand spart Zaun. Ändert das die beste Form?")], steps: [step0, step1, step2, step3] };
  }

  // Stufe 3: Zaunlänge 4k + 2 – zwei verschiedene beste Beete
  const k = randInt(rng, 5, 19);
  const z = 4 * k + 2;
  const maxA = 2 * k * (k + 1);
  const area = (a: number) => a * (z - 2 * a);
  const bed = pick(rng, ["Gemüsebeet", "Blumenbeet", "Kräuterbeet", "Erdbeerbeet"]);
  const step0 = guessStep(
    `Ein ${bed} liegt an einer Hauswand. Für die drei anderen Seiten hast du ${fmt(z)} m Zaun. Breite und Länge sind ganze Meter. Wie viele verschiedene Beete mit der größten Fläche gibt es?`,
    [], ["genau ein Beet", "genau zwei Beete", "genau drei Beete"], 1);
  const widthGap = (v: number) => ng(v, { width: 3, accept: `x = ${k} or x = ${k + 1}`, distinct: "breite", acceptMessage: "Bei dieser Breite ist die Fläche nicht am größten. Vergleiche mit den Nachbarbreiten.", mistakes: [
    mi(k - 1, "Die Nachbarbreite bringt mehr.", "Neben dieser Breite ist die Fläche größer.", "Rechne die Flächen für zwei Nachbarbreiten aus und vergleiche.", "Nebenan ist mehr Fläche.", "nicht am größten", 1),
    mi(k + 2, "Das ist schon etwas zu breit.", "Bei dieser Breite ist die Fläche schon wieder kleiner.", "Gehe einen Meter zurück und vergleiche.", "Etwas zu breit.", "zu breit", 1),
  ] });
  const step1 = stp("Finde alle besten Beete. Welche Breiten haben sie?",
    [text("Ein bestes Beet ist ", widthGap(k), " m breit, ein anderes ", widthGap(k + 1), " m.")],
    "Rechne die Fläche für mehrere Breiten aus. Wo wird sie am größten?",
    "Fange bei einer kleinen Breite an. Wann werden die Flächen wieder kleiner?",
    `Die Breiten ${k} m und ${k + 1} m ergeben dieselbe größte Fläche.`,
    [wl("Flächen vergleichen", "Die Länge ist der Zaun ohne beide Breiten.", ...[k - 1, k, k + 1, k + 2].map((a) => `${a} m · ${z - 2 * a} m = ${area(a)} m²`)), wl("Zwei Sieger", "Zwei Beete haben dieselbe größte Fläche, sehen aber verschieden aus.")]);
  const step2 = stp("Wie groß ist die Fläche dieser besten Beete?",
    [text("Jedes hat ", ng(maxA, { width: 5, mistakes: [
      mi(area(k - 1), "Das ist eine Nachbarfläche.", "Du hast die Fläche neben den besten genommen.", "Nimm die Breiten aus dem letzten Schritt.", "Falsche Breite.", "Nachbar", 0),
      mi(z, "Das ist die Zaunlänge.", "Gesucht ist der Platz im Beet.", "Multipliziere Breite und Länge.", "Breite mal Länge.", "Zaun genannt", 0),
    ] }), " m².")],
    "Nimm eine der beiden Breiten. Wie lang ist dann das Beet?",
    "Rechne zuerst die Länge aus, dann Breite mal Länge.",
    `${k} m · ${z - 2 * k} m = ${maxA} m².`,
    [wl("Erstes Beet", "Länge ausrechnen und mit der Breite malnehmen.", `${k} m · ${z - 2 * k} m = ${maxA} m²`), wl("Zweites Beet", "Das andere Beet hat dieselbe Fläche.", `${k + 1} m · ${z - 2 * k - 2} m = ${maxA} m²`)]);
  return { intro: [text("Manchmal gibt es mehr als einen Sieger.")], steps: [step0, step1, step2] };
}

// ===========================================================================
// knobel-flaeche-fliesen: Die billigste Terrasse

function pairs(a: number): [number, number][] {
  const out: [number, number][] = [];
  for (let w = 1; w * w <= a; w++) if (a % w === 0) out.push([w, a / w]);
  return out;
}
const around = ([a, b]: [number, number]) => 2 * (a + b);

function fliesen(level: Level, rng: Rng): Draft {
  const rule = "Alle Rechtecke mit gleich vielen Platten haben dieselbe Fläche, aber nicht denselben Umfang. Die Seiten sind Teiler der Fläche.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const who = pick(rng, ["Familie Brink", "Herr Yilmaz", "Frau Peters", "Familie Nowak", "Oma Grete"]);
  const rim = (p: [number, number]) => ng(around(p), { width: 4, mistakes: [
    mi(p[0] * p[1], "Das ist die Fläche.", "Die Leiste läuft außen herum. Du brauchst alle vier Seiten.", "Zähle die vier Seiten zusammen.", "Vier Seiten addieren.", "Fläche gerechnet", 0),
    mi(p[0] + p[1], "Das sind nur zwei Seiten.", "Die Leiste läuft um die ganze Terrasse.", "Jede Seitenlänge kommt zweimal vor.", "Alle vier Seiten.", "halber Umfang", 0),
  ] });
  const sideGap = (v: number, p: [number, number], group: string, hint = "Das ist noch nicht die billigste Terrasse. Suche Seiten, die ähnlicher sind.") => ng(v, { width: 3, accept: `x = ${p[0]} or x = ${p[1]}`, ...(p[0] !== p[1] ? { distinct: group } : {}), acceptMessage: hint, mistakes: [
    mi(1, "Ein schmaler Streifen ist teuer.", "Lange schmale Terrassen haben sehr viel Rand.", "Suche Seiten, die sich möglichst wenig unterscheiden.", "Gleichmäßiger ist billiger.", "Streifen", 1),
    mi(p[0] * p[1], "Das ist die Zahl der Platten.", "Gesucht ist eine Seitenlänge.", "Welche zwei Zahlen ergeben malgenommen diese Plattenzahl?", "Seiten gesucht.", "Fläche genannt", 1),
  ] });

  if (level === 3) {
    const found = retry(() => {
      const a = randInt(rng, 3, 14), b = randInt(rng, a + 1, 24);
      const area = a * b;
      const best = pairs(area).reduce((m, p) => (around(p) < around(m) ? p : m));
      return around(best) < 2 * (a + b) && area <= 240 ? { a, b, area, best } : null;
    });
    const { a, b, area, best } = found;
    const u = 2 * (a + b);
    const s1 = stp(`${who} hat nur noch einen Zettel: „${fmt(area)} Platten, ${fmt(u)} m Leiste.“ Jede Platte ist 1 m² groß, die Terrasse ist ein Rechteck. Wie lang sind die Seiten?`,
      [text("Eine Seite ist ", sideGap(a, [a, b], "alt", "Diese Seite passt nicht zum Zettel. Prüfe Produkt und Leiste."), " m lang, die andere ", sideGap(b, [a, b], "alt", "Diese Seite passt nicht zum Zettel. Prüfe Produkt und Leiste."), " m.")],
      "Die Leiste geht einmal ringsum. Was sagt sie über Länge und Breite zusammen?",
      "Länge und Breite ergeben zusammen die halbe Leiste. Suche Paare mit dieser Summe und prüfe das Produkt.",
      `${a} m und ${b} m.`,
      [wl("Halbe Leiste", "Länge und Breite kommen je zweimal vor.", `${u} m : 2 = ${a + b} m`), wl("Paare prüfen", "Suche zwei Zahlen mit dieser Summe und der Plattenzahl als Produkt.", `${a} + ${b} = ${a + b}`, `${a} · ${b} = ${area}`)]);
    const s2 = stp(`Ein Nachbar legt gleich viele Platten in der billigsten Form. Wie viele Meter Leiste braucht er?`,
      [text("Er braucht nur ", ng(around(best), { width: 4, mistakes: [
        mi(u, "So viel braucht der erste Plan.", "Es gibt eine Form mit weniger Rand.", "Suche andere Paare mit demselben Produkt.", "Es geht billiger.", "alte Terrasse", 1),
        mi(best[0] + best[1], "Das ist nur die halbe Leiste.", "Jede Seite kommt zweimal vor.", "Zähle alle vier Seiten.", "Alle vier Seiten.", "halber Umfang", 1),
      ] }), " m Leiste.")],
      "Welche Form mit gleich vielen Platten hat den kürzesten Rand?",
      "Suche alle Rechtecke mit dieser Plattenzahl und nimm das, was einem Quadrat am nächsten kommt.",
      `${best[0]} m mal ${best[1]} m: ${around(best)} m.`,
      [wl("Fast ein Quadrat", "Je ähnlicher die Seiten, desto kürzer der Rand.", `${best[0]} · ${best[1]} = ${area}`), wl("Rand", "Jede Seite kommt zweimal vor.", `2 · ${best[0]} + 2 · ${best[1]} = ${around(best)}`)]);
    return { intro: [text("Ein Handwerker hat seinen Plan verlegt. Kannst du die Terrasse trotzdem bauen?")], steps: [s1, s2] };
  }

  if (level === 2) return fliesenAnDerWand(rng, who, rule, mi);

  const area = pick(rng, [12, 16, 18, 20, 24]);
  const prs = pairs(area);
  const best = prs[prs.length - 1];
  const long = prs[0], second = prs[1];
  const intro = [text(`${who} will eine rechteckige Terrasse aus ${fmt(area)} Platten legen, jede 1 m² groß. Außen herum kommt eine teure Leiste.`)];
  const step0 = guessStep("Alle Terrassen haben gleich viele Platten. Brauchen sie auch gleich viel Leiste?", [],
    ["Ja, immer gleich viel", "Nein, lange brauchen mehr", "Nein, lange brauchen weniger"], 1);
  const step1 = stp("Prüfe an zwei Terrassen. Wie viele Meter Leiste braucht jede?",
    [{ t: "figrow", items: [{ content: rectPic(long[1], long[0], long[1] + 2, second[0] + 2), label: "Terrasse A" }, { content: rectPic(second[1], second[0], long[1] + 2, second[0] + 2), label: "Terrasse B" }], cols: 2, phoneCols: 1 },
      text("Terrasse A braucht ", rim(long), " m Leiste."), text("Terrasse B braucht ", rim(second), " m Leiste.")],
    "Zähle die vier Seiten jeder Terrasse zusammen.",
    "Zwei Seiten sind lang, zwei sind kurz.",
    `A: ${around(long)} m, B: ${around(second)} m.`,
    [wl("Terrasse A", "Jede Seite kommt zweimal vor.", `2 · ${long[0]} + 2 · ${long[1]} = ${around(long)}`), wl("Terrasse B", "Gleich viele Platten, aber weniger Rand.", `2 · ${second[0]} + 2 · ${second[1]} = ${around(second)}`)]);
  const step2 = stp("Es geht noch billiger. Wie lang sind die Seiten der billigsten Terrasse?",
    [text("Die Seiten sind ", sideGap(best[0], best, "best"), " m und ", sideGap(best[1], best, "best"), " m lang. Die Leiste ist ", rim(best), " m lang.")],
    "Was war bei B besser als bei A? Treibe das weiter.",
    "Suche alle Rechtecke mit dieser Plattenzahl. Nimm das, dessen Seiten am ähnlichsten sind.",
    `${best[0]} m mal ${best[1]} m mit ${around(best)} m Leiste.`,
    [wl("Alle Rechtecke", "Die Breite muss die Plattenzahl teilen.", ...prs.map(([p, q]) => `${p} · ${q} = ${area}`)), wl("Leiste vergleichen", "Fast quadratisch ist am billigsten.", `2 · ${best[0]} + 2 · ${best[1]} = ${around(best)}`)]);
  return { intro, steps: [step0, step1, step2] };
}

/** Areale, bei denen an der Wand eine andere Form billiger ist als die fast quadratische (eindeutig beste) */
const WALL_AREAS = Array.from({ length: 217 }, (_, i) => i + 24).filter((n) => {
  const [p, q] = pairs(n)[pairs(n).length - 1];
  const rims = pairs(n).flatMap(([a, b]) => (a === b ? [a + 2 * a] : [a + 2 * b, b + 2 * a])).sort((x, y) => x - y);
  return rims[0] < q + 2 * p && rims[0] < rims[1];
});

type Mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row?: number) => ReturnType<typeof mk>;

function fliesenAnDerWand(rng: Rng, who: string, rule: string, mi: Mi): Draft {
  const area = pick(rng, WALL_AREAS);
  const prs = pairs(area);
  // [Länge an der Wand, Tiefe]
  const all = prs.flatMap(([a, b]): [number, number][] => (a === b ? [[a, a]] : [[a, b], [b, a]]));
  const rimOf = ([l, t]: [number, number]) => l + 2 * t;
  const best = all.reduce((m, p) => (rimOf(p) < rimOf(m) ? p : m));
  const [p, q] = prs[prs.length - 1];
  const near: [number, number] = [q, p];
  const longer = all.filter(([l]) => l > best[0]).sort((x, y) => x[0] - y[0])[0];
  const forms: [string, [number, number]][] = [["A", near], ["B", longer]];
  const intro = [text(`${who} will eine rechteckige Terrasse aus ${fmt(area)} Platten an die Hauswand legen, jede 1 m² groß. An der Wand braucht man keine Leiste, an den drei anderen Seiten schon.`)];
  const step0 = guessStep("Ist auch hier die Form am billigsten, die einem Quadrat am nächsten kommt?", [],
    ["Ja, fast quadratisch bleibt am billigsten", "Nein, eine andere Form braucht weniger Leiste"], 1);
  const rimGap = (f: [number, number]) => ng(rimOf(f), { width: 4, mistakes: [
    mi(2 * (f[0] + f[1]), "An der Wand braucht man keine Leiste.", "Du hast alle vier Seiten gezählt. Eine Seite liegt an der Wand.", "Zähle die Länge einmal und die Tiefe zweimal.", "Nur drei Seiten.", "vier Seiten", 0),
    mi(2 * f[0] + f[1], "Länge und Tiefe sind vertauscht.", "An der Wand liegt die Länge. Sie bekommt gegenüber nur einmal eine Leiste.", "Zähle die Länge einmal und die Tiefe zweimal.", "Länge einmal.", "vertauscht", 0),
  ] });
  const step1 = stp("Prüfe an zwei Terrassen. Wie viele Meter Leiste braucht jede?",
    [table(["Terrasse", "an der Wand in m", "Tiefe in m", "Leiste in m"], forms.map(([name, f]) => [[name], [fmt(f[0])], [fmt(f[1])], [rimGap(f)]]))],
    "Welche drei Seiten bekommen eine Leiste?",
    "Die Länge kommt einmal vor, die Tiefe zweimal.",
    forms.map(([name, f]) => `${name}: ${rimOf(f)} m`).join(", ") + ".",
    [wl("Drei Seiten", "Die Seite an der Wand braucht gegenüber eine Leiste, die beiden Tiefen auch."), wl("Rechnen", "Einmal die Länge, zweimal die Tiefe.", ...forms.map(([, f]) => `${f[0]} m + 2 · ${f[1]} m = ${rimOf(f)} m`))]);
  const side = (v: number, other: number) => ng(v, { width: 4, mistakes: [
    mi(other, "Welche Seite liegt an der Wand?", "Die beiden Zahlen stehen vertauscht.", "Die Seite an der Wand braucht gegenüber nur einmal Leiste. Welche darf lang sein?", "Vertauscht.", "vertauscht", 0),
    mi(area, "Das ist die Zahl der Platten.", "Gesucht ist eine Seitenlänge.", "Welche zwei Zahlen ergeben malgenommen diese Plattenzahl?", "Seiten gesucht.", "Fläche genannt", 0),
  ] });
  const step2 = stp("Finde die billigste Terrasse an der Wand.",
    [text("An der Wand ist sie ", side(best[0], best[1]), " m lang, tief ist sie ", side(best[1], best[0]), " m. Dafür braucht man ", ng(rimOf(best), { width: 4, mistakes: [
      mi(rimOf(near), "Es geht noch billiger.", "So viel braucht die fast quadratische Terrasse.", "Probiere eine längere Seite an der Wand.", "Noch nicht die billigste.", "fast quadratisch", 0),
    ] }), " m Leiste.")],
    "Probiere verschiedene Formen. Welche Seite kostet wenig, wenn sie lang ist?",
    "Schreibe alle Rechtecke mit dieser Plattenzahl auf, auch gedreht. Rechne für jedes die drei Seiten.",
    `${best[0]} m an der Wand, ${best[1]} m tief, ${rimOf(best)} m Leiste.`,
    [wl("Alle Formen", "Länge an der Wand plus zweimal die Tiefe.", ...all.filter(([l, t]) => l >= t / 2 && t <= q * 2).map((f) => `${f[0]} m + 2 · ${f[1]} m = ${rimOf(f)} m`)), wl("Die billigste", "Sie ist nicht die, die fast ein Quadrat ist.", `${best[0]} · ${best[1]} = ${area}`)]);
  const right = "Die Seite an der Wand kostet gegenüber nur einmal. Darum darf sie länger sein, und die zwei anderen Seiten werden kürzer.";
  const wrong = (t: string, why: string) => ({ text: t, fb: { message: "Das ist nicht der Grund.", why, next: "Vergleiche, wie oft Länge und Tiefe eine Leiste bekommen.", short: "Die Tiefe zählt doppelt.", row: 0, tag: "Begründung", rule } });
  const step3 = stp("Warum gewinnt jetzt eine längere Form?",
    [choiceK(rng, right, [
      wrong("An der Wand passen mehr Platten hin als im Garten. Darum braucht die längere Terrasse am Ende weniger Platten.", "Die Zahl der Platten ist bei allen Formen gleich."),
      wrong("Lange Rechtecke haben immer einen kürzeren Rand als solche, die fast ein Quadrat sind, auch ohne eine Wand.", "Ohne Wand ist es umgekehrt."),
    ])],
    "Wie oft kommt die Länge in der Leiste vor, wie oft die Tiefe?",
    "Mache die Länge an der Wand größer. Was passiert mit der Tiefe?",
    right,
    [wl("Zählen", "Die Länge zählt einmal, die Tiefe zweimal."), wl("Folgerung", "Weniger Tiefe spart doppelt. Darum lohnt sich eine längere Seite an der Wand.")]);
  return { intro, steps: [step0, step1, step2, step3] };
}

// ===========================================================================
// knobel-flaeche-kaestchen-umfang: Ein Kästchen dazu

const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cellKeyOf = (x: number, y: number) => `${x},${y}`;
/** freie Nachbarkästchen mit der Zahl ihrer Nachbarn in der Figur */
function neighbours(cells: readonly Cell[]): { cell: Cell; n: number }[] {
  const set = new Set(cells.map(([x, y]) => cellKeyOf(x, y)));
  const seen = new Map<string, { cell: Cell; n: number }>();
  for (const [x, y] of cells) for (const [dx, dy] of DIRS) {
    const k = cellKeyOf(x + dx, y + dy);
    if (set.has(k)) continue;
    const entry = seen.get(k) ?? { cell: [x + dx, y + dy] as Cell, n: 0 };
    entry.n++;
    seen.set(k, entry);
  }
  return [...seen.values()];
}

/** Figur mit Rand (1 Kästchen) im Gitter, so verschoben, dass alle Nachbarn im Gitter liegen */
function placed(cells: readonly Cell[]) {
  const b = cellBox(cells);
  const moved = shiftCells(cells, 1 - b.minX, 1 - b.minY);
  return { moved, cols: b.w + 2, rows: b.h + 2 };
}

/** Figur, in der genau ein freies Kästchen `want` Nachbarn hat und keines mehr */
function figureWith(rng: Rng, size: number, want: number): Cell[] {
  return retry(() => {
    for (let i = 0; i < 20; i++) {
      const c = randomCells(rng, size, 5, 5);
      if (c.length !== size || !hasNoHole(c)) continue;
      const nb = neighbours(c);
      if (nb.filter((x) => x.n >= want).length === 1 && nb.some((x) => x.n === want)) return c;
    }
    return null;
  });
}

function kaestchenUmfang(level: Level, rng: Rng): Draft {
  const rule = "Jede Seite, mit der das neue Kästchen anliegt, verschwindet aus dem Rand. Die übrigen Seiten kommen neu dazu.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });

  if (level === 3) {
    const n = randInt(rng, 7, 30);
    const minP = 2 * Math.ceil(2 * Math.sqrt(n));
    const maxP = 2 * n + 2;
    const w = Math.ceil(Math.sqrt(n)), h = Math.ceil(n / w);
    const step0 = guessStep(`Du legst eine Figur aus ${fmt(n)} Kästchen, die mit ganzen Seiten aneinanderliegen. Kann ihr Umfang eine ungerade Zahl sein?`, [],
      ["Ja, bei passender Form", "Nein, niemals", "Nur bei ungerader Kästchenzahl"], 1);
    const step1 = stp("Wie klein kann der Umfang werden? Jede Kästchenseite ist 1 cm lang.",
      [text("Der kleinste Umfang ist ", ng(minP, { mistakes: [
        mi(maxP, "Das ist ein langer Streifen.", "Ein Streifen hat sehr viel Rand.", "Lege die Kästchen kompakt, fast wie ein Quadrat.", "Kompakt legen.", "Streifen", 0),
        mi(minP + 2, "Es geht noch kompakter.", "Es gibt eine Form mit weniger Rand.", "Probiere ein Rechteck, das fast ein Quadrat ist.", "Noch kompakter.", "nicht kompakt", 0),
        mi(4 * Math.floor(Math.sqrt(n)), "Ein Quadrat passt hier nicht genau.", "Du hast die übrigen Kästchen vergessen.", "Wo legst du die übrigen Kästchen an?", "Reste anlegen.", "Reste vergessen", 0),
      ] }), " cm.")],
      "Welche Form hat wenig Rand: ein Streifen oder fast ein Quadrat?",
      "Lege die Kästchen in ein Rechteck, das fast ein Quadrat ist, und zähle dessen Rand.",
      `Der kleinste Umfang ist ${minP} cm.`,
      [wl("Kompakt", `Die Kästchen passen in ein Rechteck mit ${w} und ${h} Kästchen Seitenlänge.`), wl("Rand", "Der Rand ist so lang wie der Rand dieses Rechtecks.", `2 · ${w} + 2 · ${h} = ${minP}`)]);
    const step2 = stp("Und wie groß kann der Umfang höchstens werden?",
      [text("Der größte Umfang ist ", ng(maxP, { mistakes: [
        mi(2 * n, "Es fehlen die beiden Enden.", "An beiden Enden des Streifens liegt noch je eine Seite.", "Zähle einen Streifen aus drei Kästchen nach.", "Die Enden zählen.", "Enden vergessen", 0),
        mi(4 * n, "So viel Rand haben einzelne Kästchen.", "Wo Kästchen aneinanderliegen, verschwinden Seiten.", "Wie viele Seiten gehen verloren, wenn zwei anliegen?", "Anliegende Seiten fehlen.", "einzeln", 0),
      ] }), " cm.")],
      "Wie legst du die Kästchen, damit möglichst wenige Seiten verschwinden?",
      "Jedes neue Kästchen soll nur mit einer Seite anliegen. Probiere drei Kästchen.",
      `Ein Streifen aus ${n} Kästchen: ${maxP} cm.`,
      [wl("Streifen", "Jedes Kästchen liegt nur an einem oder zwei anderen."), wl("Zählen", "Oben und unten je eine Seite pro Kästchen, dazu beide Enden.", `${n} + ${n} + 2 = ${maxP}`)]);
    const right = "Jede Stelle, an der zwei Kästchen anliegen, nimmt vom Rand aller einzelnen Kästchen genau zwei Seiten weg.";
    const wr = (t: string, why: string) => ({ text: t, fb: { message: "Das erklärt es nicht.", why, next: "Lege zwei Kästchen aneinander und zähle, wie viele Seiten verschwinden.", short: "Zwei Seiten auf einmal.", row: 1, tag: "Begründung" } });
    const step3 = stp("Warum ist der Umfang immer eine gerade Zahl?",
      [choiceK(rng, right, [
        wr("Ein Kästchen hat vier gleich lange Seiten, und darum hat jede Figur aus Kästchen auch immer gleich lange Seiten am Rand.", "Die Figur kann sehr verschieden lange Ränder haben. Das allein erklärt nichts."),
        wr("Jede Figur aus Kästchen lässt sich in zwei gleich große Hälften teilen, und darum ist auch der Umfang immer gerade.", "Viele Figuren lassen sich nicht halbieren."),
      ])],
      "Stell dir alle Kästchen einzeln vor. Was passiert beim Zusammenschieben?",
      "Zwei Kästchen legen sich aneinander. Wie viele Seiten verschwinden aus dem Rand?",
      right,
      [wl("Einzeln", "Alle Kästchen einzeln haben eine gerade Zahl von Seiten.", `4 · ${n} = ${4 * n}`), wl("Zusammenschieben", "Jede Berührung nimmt genau zwei Seiten weg. Gerade minus gerade bleibt gerade.")]);
    return { intro: [text("Aus gleich vielen Kästchen entstehen ganz verschiedene Ränder.")], steps: [step0, step1, step2, step3] };
  }

  if (level === 2) return auffuellen(rng, mi);

  const size = randInt(rng, 5, 7);
  const cells = figureWith(rng, size, 2);
  const { moved, cols, rows } = placed(cells);
  const P = perimeterOf(moved);
  const set = new Set(moved.map(([x, y]) => cellKeyOf(x, y)));
  const free: Pt[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!set.has(cellKeyOf(x, y))) free.push([x, y]);
  const target = neighbours(moved).find((x) => x.n === 2) as { cell: Cell; n: number };
  const picture: Content = { t: "grid", cols, rows, filled: moved, polygons: [{ points: outlineOf(moved) }] };
  const grid: Content = { t: "grid", cols, rows, filled: moved, polygons: [{ points: outlineOf(moved) }], shade: { gap: "shade", answer: 1, cells: free, exact: [target.cell] } };
  const after: Content = { t: "grid", cols, rows, filled: [...moved, target.cell] };
  const step0 = guessStep("Du klebst ein Kästchen an die Figur. Kann der Umfang dabei gleich bleiben?",
    [picture], ["Nein, er wird immer größer", "Ja, an passenden Stellen"], 1);
  const step1 = umfangStep(picture, P, size, mi);
  const step2 = stp("Färbe genau ein Kästchen so dazu, dass der Umfang gleich bleibt.",
    [grid],
    "Überlege: Wie viele Seiten verschwinden, wenn das neue Kästchen anliegt?",
    "Liegt das neue Kästchen mit zwei Seiten an, verschwinden zwei und zwei kommen neu.",
    "Das Kästchen liegt mit zwei Seiten an: zwei Seiten weg, zwei neu.",
    [{ ...wl("Anliegen zählen", "Nur an einer Stelle liegt das neue Kästchen mit zwei Seiten an."), show: [after] }, wl("Rand", "Zwei Seiten verschwinden, zwei kommen dazu.")]);
  return { intro: [text("Alle Kästchen sind 1 cm lang und breit. Mehr Fläche heißt nicht immer mehr Rand.")], steps: [step0, step1, step2] };
}

/** Schritt „Zähle den Umfang“ */
function umfangStep(picture: Content, P: number, size: number, mi: Mi) {
  return stp("Zähle zuerst den Umfang der Figur. Jede Kästchenseite ist 1 cm lang.",
    [picture, text("Der Umfang ist ", ng(P, { mistakes: [
      mi(4 * size, "So viel Rand haben einzelne Kästchen.", "Wo zwei Kästchen aneinanderliegen, sind die Seiten innen.", "Zähle nur Seiten, die außen liegen.", "Innere Seiten zählen nicht.", "alle Seiten", 0),
      mi(size, "Das ist die Zahl der Kästchen.", "Gesucht ist die Länge des Randes.", "Gehe am Rand entlang und zähle jede Seite.", "Randseiten zählen.", "Fläche gezählt", 0),
      mi(P + 2, "Zwei Seiten zu viel.", "Eine Seite hast du vielleicht doppelt gezählt.", "Setze an jede Randseite einen Strich.", "Nichts doppelt zählen.", "zu viel", 0),
      mi(P - 2, "Zwei Seiten fehlen.", "Auch Seiten in Einbuchtungen gehören zum Rand.", "Gehe den Rand langsam ab.", "Einbuchtungen mitzählen.", "zu wenig", 0),
    ] }), " cm.")],
    "Gehe einmal ganz um die Figur herum.",
    "Starte an einer Ecke und zähle jede Kästchenseite bis zurück zum Start.",
    `Der Umfang ist ${P} cm.`,
    [wl("Rand abgehen", "Jede Kästchenseite am Rand zählt 1 cm."), wl("Ergebnis", `Der Umfang ist ${P} cm.`)]);
}

/**
 * Stufe 2: so viele Kästchen wie möglich anfügen, ohne dass der Umfang wächst. Die Figur hat schon den Umfang ihres
 * umschließenden Rechtecks, darum ist genau das volle Rechteck die einzige größte Figur.
 */
function auffuellen(rng: Rng, mi: Mi): Draft {
  const cells = retry(() => {
    const size = randInt(rng, 6, 10);
    for (let i = 0; i < 40; i++) {
      const c = randomCells(rng, size, 5, 4);
      const b = cellBox(c);
      const gaps = b.w * b.h - c.length;
      if (c.length === size && hasNoHole(c) && b.w >= 3 && b.h >= 3 && gaps >= 3 && gaps <= 8 && perimeterOf(c) === 2 * (b.w + b.h)) return c;
    }
    return null;
  });
  const { moved, cols, rows } = placed(cells);
  const b = cellBox(moved);
  const P = perimeterOf(moved);
  const size = moved.length;
  const add = b.w * b.h - size;
  const set = new Set(moved.map(([x, y]) => cellKeyOf(x, y)));
  const free: Pt[] = [];
  const missing: Pt[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (set.has(cellKeyOf(x, y))) continue;
    free.push([x, y]);
    if (x >= b.minX && x < b.minX + b.w && y >= b.minY && y < b.minY + b.h) missing.push([x, y]);
  }
  const picture: Content = { t: "grid", cols, rows, filled: moved, polygons: [{ points: outlineOf(moved) }] };
  const grid: Content = { t: "grid", cols, rows, filled: moved, polygons: [{ points: outlineOf(moved) }], shade: { gap: "shade", answer: add, cells: free, exact: missing } };
  const after: Content = { t: "grid", cols, rows, filled: [...moved, ...missing] };
  const step0 = guessStep("Du darfst Kästchen ankleben, aber der Umfang soll nicht größer werden. Wie viele schaffst du höchstens?",
    [picture], ["kein einziges", "genau eines", "mehrere"], 2);
  const step1 = umfangStep(picture, P, size, mi);
  const step2 = stp("Färbe so viele Kästchen wie möglich dazu. Der Umfang darf nicht größer werden.",
    [grid],
    "Fange bei den Lücken an, an denen ein Kästchen mit zwei oder mehr Seiten anliegt.",
    "Nach jedem Kästchen entstehen neue passende Stellen. Mache weiter, bis es keine mehr gibt.",
    "Am Ende ist ein volles Rechteck entstanden.",
    [{ ...wl("Lücken füllen", "Jedes Kästchen liegt mit mindestens zwei Seiten an. Am Ende steht ein Rechteck."), show: [after] }, wl("Nicht weiter", "Jedes Kästchen außerhalb des Rechtecks macht den Rand größer.")]);
  const step3 = stp("Wie viele Kästchen hat deine neue Figur, und wie groß ist ihr Umfang?",
    [text("Sie hat ", ng(b.w * b.h, { width: 3, mistakes: [
      mi(add, "Das sind nur die neuen Kästchen.", "Die alten Kästchen gehören auch zur Figur.", "Zähle alle gefärbten Kästchen.", "Alle zählen.", "nur neue", 0),
    ] }), " Kästchen und den Umfang ", ng(P, { width: 3, mistakes: [
      mi(P + 2 * add, "Der Rand ist nicht gewachsen.", "Du durftest nur Kästchen ankleben, die den Umfang nicht größer machen.", "Gehe um das Rechteck herum und zähle.", "Rand neu zählen.", "gewachsen", 0),
    ] }), " cm.")],
    "Welche Form ist entstanden?",
    "Rechne bei einem Rechteck die Kästchen und den Rand aus.",
    `${b.w * b.h} Kästchen, Umfang ${P} cm.`,
    [wl("Kästchen", "Reihen mal Kästchen je Reihe.", `${b.w} · ${b.h} = ${b.w * b.h}`), wl("Umfang", "Derselbe Umfang wie am Anfang.", `2 · ${b.w} + 2 · ${b.h} = ${P}`)]);
  return { intro: [text("Alle Kästchen sind 1 cm lang und breit. Wie viel Fläche passt in denselben Rand?")], steps: [step0, step1, step2, step3] };
}

export const knobelK5Kap4Blocks: BlockDef[] = [
  block("knobel-flaeche-gleicher-umfang", ALL, gleicherUmfang),
  block("knobel-flaeche-fliesen", ALL, fliesen),
  block("knobel-flaeche-kaestchen-umfang", ALL, kaestchenUmfang),
];
