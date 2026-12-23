// Klasse 7 · Kapitel 1 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu Zuordnungen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Muster: erst vermuten (Auswahl ohne Wertung), dann prüfen. Offene Antworten werden
// über Bedingungen geprüft, Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import {
  ALL, block, choiceBal, choiceM, type Draft, fmt, type Inline, mk, money, pick, retry, r2, rowsTable, sample, selectM, sgap, shuffle,
  table, text, type BlockDef, type Content, type Level, type Rng,
} from "./util-f7-knobel";
import { step } from "./util-f7-k3a";
import type { GridPointGap, Pt, Step } from "../types";

/** Vermutung ohne Wertung: jede Wahl zählt, die Lösung zeigt nur die erste Option */
const guess = (question: string, options: string[], content: Content[] = []): Step => ({
  instruction: `Vermute zuerst. ${question}`,
  content: [...content, { t: "choice", options, answer: [0], free: true }],
  hint: "Hier gibt es kein Falsch. Wähle, was du vermutest.",
  explanation: "Eine Vermutung zählt nie als Fehler.; Gleich prüfst du sie.",
});

// ===========================================================================
// knobel-zuo-tabellen: Zwei Spalten, zwei Geschichten (dieselben zwei Spalten, verschiedene Regeln und Situationen)

interface Story { text: string; fits: 0 | 1 | 2; test: string }

function tabellen(level: Level, rng: Rng): Draft {
  const x0 = level === 3 ? pick(rng, [2, 4, 6]) : pick(rng, level === 1 ? [1, 2, 3, 5] : [2, 3, 4, 5]);
  const y0 = level === 1 ? pick(rng, [3, 4, 5, 6, 7, 8, 9, 11, 12]) : level === 2 ? 6 * pick(rng, [2, 3, 4, 5, 6, 7, 8]) : 4 * pick(rng, [3, 5, 6, 7, 9, 10]);
  const x1 = 2 * x0, x2 = 3 * x0;
  const grid = (xs: number[], ys: Inline[]): Content => rowsTable([["x", ...xs.map((x) => fmt(x))], ["y", ...ys.map((y) => [y])]]);

  const tap: Omit<Story, "fits"> = { text: "Ein Wasserhahn läuft gleichmäßig. x sind die Minuten, y die Liter in der Wanne.", test: "Doppelt so lange läuft der Hahn. Wie viel Wasser ist dann da, und was passiert beim Dreifachen?" };
  const bacteria: Omit<Story, "fits"> = { text: `Bakterien verdoppeln ihre Zahl ${x0 === 1 ? "jede Stunde" : `alle ${fmt(x0)} Stunden`}. x sind die Stunden, y die Bakterien.`, test: "Rechne von Spalte zu Spalte: Wird immer dasselbe addiert oder immer mit 2 multipliziert?" };
  const share: Omit<Story, "fits"> = { text: `Kinder teilen sich ${fmt(x0 * y0)} € gerecht. x sind die Kinder, y ist der Anteil in Euro.`, test: "Rechne den Anteil für jede Anzahl Kinder in der Tabelle aus." };
  const candle: Omit<Story, "fits"> = { text: "Eine Kerze wird in jeder Stunde gleich viel kürzer. x sind die Stunden, y ist die Länge in cm.", test: "Wie viel kürzer wird die Kerze von der ersten zur zweiten Spalte? Wie lang ist sie nach noch einmal so langer Zeit?" };
  const taxi: Story = { text: "Ein Taxi verlangt eine Grundgebühr und dazu je Kilometer gleich viel. x sind die Kilometer, y ist der Preis.", fits: 2, test: "Doppelte Strecke: Wird wegen der Grundgebühr auch der Preis doppelt so groß? Vergleiche mit beiden Tabellen." };
  const savings: Story = { text: "Du sparst jede Woche gleich viel. x sind die Wochen, y ist dein Erspartes in Euro.", fits: 2, test: "Wird dein Erspartes mit der Zeit mehr oder weniger? Und in den Tabellen?" };

  const stories = (list: Story[]): Step => {
    const rows: Inline[][][] = shuffle(rng, list).map((s) => [[s.text], [selectM(["Tabelle A", "Tabelle B", "keine von beiden"], s.fits, () => s.test)]]);
    return step("Welche Geschichte passt zu welcher Tabelle?", [{ t: "table", head: [["Geschichte"], ["passt zu"]], rows }],
      "Prüfe jede Geschichte an den Spalten: Was passiert mit y, wenn x größer wird?",
      level === 3
        ? "Die gemeinsame erste Spalte lässt mehrere Regeln zu.; Erst die Geschichte sagt, welche Regel weitergilt."
        : "Die Zahlen der ersten beiden Spalten lassen mehrere Regeln zu.; Erst die Geschichte sagt, welche Regel weitergilt.");
  };
  const why = (): Step => step("Zwei Spalten sind gegeben. Warum steht damit noch nicht fest, wie es weitergeht?", [choiceBal(rng,
    "Zu denselben zwei Spalten passen mehrere Regeln. Erst die Situation sagt, welche gilt.", [
      "Zwei Spalten reichen immer, wenn x sich verdoppelt. Die dritte folgt dann von selbst.",
      "Ab drei Spalten steht jede Zuordnung fest, egal was die Zahlen beschreiben.",
      "Eine der beiden Tabellen ist falsch gerechnet, denn es gibt nur eine Fortsetzung.",
      "Die Regel mit der größeren Zahl in der nächsten Spalte ist immer die richtige.",
    ], (option) => option.startsWith("Zwei Spalten")
      ? "Du hast selbst zwei Tabellen mit denselben ersten Spalten ausgefüllt. Folgt die dritte also von selbst?"
      : option.startsWith("Ab drei")
        ? "Auch nach drei Spalten könnte die vierte anders weitergehen. Was legt die Regel fest?"
        : option.startsWith("Eine der beiden")
          ? "Prüfe beide Tabellen. Stimmen bei jeder die ersten beiden Spalten mit ihrer Regel überein?"
          : "Ob eine Regel passt, hängt nicht von der Größe der Zahl ab. Schau auf die Geschichten.", 4)],
    "Denke an deine beiden Tabellen. Worin waren sie gleich, worin verschieden?",
    "Zwei Spalten passen zu mehreren Regeln.; Welche Regel gilt, sagt erst die Situation.");

  const whyFirst = (): Step => step("Beide Tabellen haben dieselbe erste Spalte. Warum steht damit nicht fest, wie es weitergeht?", [choiceBal(rng,
    "Zu derselben ersten Spalte passen mehrere Regeln. Erst die Situation sagt, welche gilt.", [
      "Aus der ersten Spalte folgt alles. Eine der beiden Tabellen ist also falsch gerechnet.",
      "Mit der ersten Spalte ist jede Zuordnung proportional, solange x größer als 0 ist.",
      "Nur die Zahlen in der ersten Spalte entscheiden. Die Situation spielt dabei keine Rolle.",
      "Es steht doch fest, denn y muss immer größer werden, wenn x größer wird.",
    ], (option) => option.startsWith("Aus der ersten")
      ? "Prüfe beide Tabellen. Hält jede ihre Regel ein, von der ersten Spalte an?"
      : option.startsWith("Mit der ersten")
        ? "Schau auf Tabelle B. Wächst y dort im selben Verhältnis wie x?"
        : option.startsWith("Nur die Zahlen")
          ? "Du hast aus derselben Spalte zwei verschiedene Tabellen gemacht. Was hat dann entschieden?"
          : "Schau auf Tabelle B. Wird y dort größer?", 4)],
    "Denke an deine beiden Tabellen. Was war gleich, und ab wann wurden sie verschieden?",
    "Die erste Spalte passt zu mehreren Regeln.; Welche Regel gilt, sagt erst die Situation.");

  if (level < 3) {
    const half = level === 2;
    const y1 = half ? y0 / 2 : 2 * y0;
    const a2 = half ? y0 / 3 : 3 * y0; // Tabelle A: antiproportional bzw. proportional
    const b2 = half ? 0 : 4 * y0; // Tabelle B: immer gleich viel weg bzw. immer verdoppelt
    const ruleA = half ? "antiproportional" : "proportional";
    const ruleB = half ? "wird y von Spalte zu Spalte immer um gleich viel kleiner" : "verdoppelt sich y von Spalte zu Spalte";
    return {
      intro: [text("Von einer Tabelle sind nur zwei Spalten bekannt."), grid([x0, x1], [fmt(y0), fmt(y1)])],
      steps: [
        guess("Kann die Tabelle nur auf eine Art weitergehen?", ["Ja, nur auf eine Art", "Nein, auf verschiedene Arten"]),
        { ...step(`Fülle die dritte Spalte auf zwei Arten. Tabelle A ist ${ruleA}. In Tabelle B ${ruleB}.`,
          [text("Tabelle A"), grid([x0, x1, x2], [fmt(y0), fmt(y1), sgap(a2, { width: 4, mistakes: [half
            ? mk(0, "Das wäre immer gleich viel weg. Antiproportional heißt: x · y bleibt gleich.")
            : mk(4 * y0, "Das wäre Verdoppeln von Spalte zu Spalte. Proportional heißt: y : x bleibt gleich.")] })]),
            text("Tabelle B"), grid([x0, x1, x2], [fmt(y0), fmt(y1), sgap(b2, { width: 4, mistakes: [half
              ? mk(y0 / 3, "Das gehört zu Tabelle A. In Tabelle B wird immer gleich viel abgezogen.")
              : mk(3 * y0, "Das gehört zu Tabelle A. In Tabelle B wird y noch einmal verdoppelt.")] })])],
          half ? "Tabelle A: Rechne x · y in der ersten Spalte. Tabelle B: Wie viel wird von der ersten zur zweiten Spalte abgezogen?"
            : "Tabelle A: Rechne y : x in der ersten Spalte. Tabelle B: Mit welcher Zahl wird y von Spalte zu Spalte multipliziert?",
          half ? `In Tabelle A ist x · y = ${fmt(x0 * y0)}, also steht dort ${fmt(a2)}.; In Tabelle B werden immer ${fmt(y0 / 2)} abgezogen, also steht dort ${fmt(b2)}.`
            : `In Tabelle A gehört zu jedem x das gleiche Vielfache: x wird verdreifacht, also auch y, dort steht ${fmt(a2)}.; In Tabelle B wird ${fmt(y1)} noch einmal verdoppelt, also steht dort ${fmt(b2)}.`),
          hintRetry: `Von x = ${fmt(x0)} zu x = ${fmt(x2)} wird x verdreifacht. Das zählt nur für Tabelle A. Tabelle B geht Schritt für Schritt.` },
        stories(half
          ? [{ ...share, fits: 0 }, { ...candle, fits: 1 }, savings]
          : [{ ...tap, fits: 0 }, { ...bacteria, fits: 1 }, taxi]),
        why(),
      ],
    };
  }

  // Stufe 3: dieselbe erste Spalte, zwei Tabellen
  const xa = 2.5 * x0, ya = 2.5 * y0, k = pick(rng, [5, 8, 10]); // nicht 4: sonst stünden y = y0/4 und x = 4·x0 schon als Lücke bzw. Kopf da
  const yb = y0 / 4, xb = 4 * x0;
  const xs = k * x0, small = r2(y0 / k);
  return {
    intro: [text("Zwei Tabellen beginnen mit derselben Spalte. Tabelle A geht proportional weiter, Tabelle B antiproportional."),
      text("Tabelle A"), grid([x0, x1], [fmt(y0), fmt(2 * y0)]), text("Tabelle B"), grid([x0, x1], [fmt(y0), fmt(y0 / 2)])],
    steps: [
      guess(`Bei x = ${fmt(xb)}: Um welchen Faktor liegen die beiden y-Werte dann auseinander?`, ["2-fach", "4-fach", "8-fach", "16-fach"]),
      { ...step("Fülle beide Tabellen.", [
        text("Tabelle A"), grid([xa, xb], [sgap(ya, { width: 4, mistakes: [mk(y0 + xa - x0, "Nicht addieren. In Tabelle A ist y : x in jeder Spalte gleich.")] }), sgap(4 * y0, { width: 4 })]),
        text("Tabelle B"), grid([xb], [sgap(yb, { width: 4, mistakes: [mk(4 * y0, "Das gehört zu Tabelle A. In Tabelle B wird y kleiner, wenn x größer wird.")] })]),
        text(`In Tabelle B steht y = ${fmt(small)} bei x = `, sgap(xs, { width: 4, mistakes: [mk(r2(x0 / k), "Wenn y in Tabelle B kleiner wird, muss x größer werden.")] }), "."),
      ],
        `Vergleiche jede Spalte mit der ersten Spalte x = ${fmt(x0)}. Mit welcher Zahl wird x multipliziert?`,
        `In Tabelle A wachsen x und y mit demselben Faktor, in Tabelle B ist x · y = ${fmt(x0 * y0)}.; Bei x = ${fmt(xb)} steht in A der Wert ${fmt(4 * y0)} und in B der Wert ${fmt(yb)}, das eine ist 16-mal so groß wie das andere.; y = ${fmt(small)} erreicht Tabelle B bei x = ${fmt(xs)}.`),
        hintRetry: `Von x = ${fmt(x0)} zu x = ${fmt(xb)} wird mit 4 multipliziert. Was macht Tabelle A dann mit y, was Tabelle B?` },
      stories([{ ...tap, fits: 0 }, { ...share, fits: 1 }, taxi]),
      whyFirst(),
    ],
  };
}

// ===========================================================================
// knobel-zuo-rechtecke: Das sparsamste Gehege (Stufe 3: gleich viel Zaun)

/** Rechtecke mit langer Seite waagrecht, die ins Gitter passen: [Länge, Breite] */
const fits = (cols: number, rows: number, ok: (l: number, b: number) => boolean): [number, number][] => {
  const out: [number, number][] = [];
  for (let b = 1; b <= rows; b++) for (let l = b; l <= cols; l++) if (ok(l, b)) out.push([l, b]);
  return out;
};

/** Gitter: S unten links, das Kind setzt die Ecke gegenüber für drei verschiedene Rechtecke */
function cornerGrid(cols: number, rows: number, list: [number, number][], rng: Rng): { node: Content; picked: [number, number][] } {
  const at = ([l, b]: [number, number]): Pt => [l, rows - b];
  const picked = sample(rng, list, 3).sort((p, q) => p[0] - q[0]);
  const place: GridPointGap[] = picked.map((r, i) => ({
    gap: "gridpoint", label: ["A", "B", "C"][i], answer: at(r), accept: list.map(at),
    ...(i ? { distinctFrom: Array.from({ length: i }, (_, j) => j) } : {}),
  }));
  return { node: { t: "grid", cols, rows, points: [{ at: [0, rows], label: "S" }], place }, picked };
}

function rechtecke(level: Level, rng: Rng): Draft {
  if (level === 3) return zaun(rng);
  // nicht 16 und 18: 4 mal 4 und 6 mal 3 sind die Lösung des vorletzten Schritts
  const { area, list, cols, rows } = retry(() => {
    const a = pick(rng, level === 1 ? [12, 20, 24, 30, 36, 40] : [48, 60, 72, 80, 90, 120]);
    const c = pick(rng, [14, 15, 16, 17, 18, 19, 20]), r = pick(rng, level === 1 ? [6, 7, 8] : [8, 9, 10]);
    const found = fits(c, r, (l, b) => l * b === a);
    return found.length >= 3 ? { area: a, list: found, cols: c, rows: r } : null;
  });
  const { node } = cornerGrid(cols, rows, list, rng);
  const sorted = list.slice().sort((p, q) => p[0] - q[0]);
  const best = sorted[0];
  const u = (l: number, b: number) => 2 * (l + b);
  const which = choiceM(rng, "Länge und Breite der Gehege", ["Länge und Zaunlänge der Gehege", "Länge und Fläche der Gehege", "Breite und Zaunlänge der Gehege"],
    (option) => option.includes("Fläche")
      ? "Die Fläche ist bei allen Gehegen gleich. Wird sie halbiert, wenn die Länge verdoppelt wird?"
      : "Schau in deine Zaun-Tabelle: Verdopple die erste Größe. Wird der Zaun dann genau halb so lang? Rechne Länge mal Zaunlänge für zwei Zeilen.", 4);
  return {
    intro: [text(`Ein Gehege soll genau ${fmt(area)} Kästchen groß sein. Die Seiten sind ganze Kästchen lang.`)],
    steps: [
      guess("Alle Gehege sind gleich groß. Brauchen sie auch gleich viel Zaun?", ["Ja, gleich viel", "Nein, lange schmale brauchen mehr", "Nein, lange schmale brauchen weniger"]),
      { ...step(`S ist die Ecke unten links. Setze für drei verschiedene Gehege die Ecke oben rechts. Die lange Seite liegt waagrecht.`, [node],
        `Länge mal Breite muss ${fmt(area)} sein. Beginne mit einer Breite und rechne die Länge aus.`,
        `Länge · Breite = ${fmt(area)}.; Möglich sind hier ${sorted.map(([l, b]) => `${l} mal ${b}`).join(", ")}.`),
        hintRetry: `Probiere die Breite ${best[1]}. Wie lang muss das Gehege dann sein?` },
      { ...step("Wie viele Kästchenkanten lang ist der Zaun? Trage ein und finde das sparsamste Gehege.", [
        table(["Länge", "Breite", "Zaun"], sorted.map(([l, b]) => [fmt(l), fmt(b), [sgap(u(l, b), { width: 3, mistakes: [mk(l + b, "Der Zaun geht ganz herum. Jede Seitenlänge kommt zweimal vor."), mk(area, "Das ist die Fläche. Gesucht ist der Rand.")] })]])),
        text("Am wenigsten Zaun braucht das Gehege mit der Länge ", sgap(best[0], { width: 3, mistakes: [mk(sorted[sorted.length - 1][0], "Vergleiche die Zahlen in der letzten Spalte. Welche ist die kleinste?")] }), "."),
      ], "Der Zaun besteht aus zwei Längen und zwei Breiten.",
        `Der Zaun ist 2 · (Länge + Breite).; Die kürzeste Zahl ist ${fmt(u(...best))}, beim Gehege ${best[0]} mal ${best[1]}.; Je näher das Gehege am Quadrat ist, desto weniger Zaun braucht es.`),
        hintRetry: `Für ${sorted[0][0]} mal ${sorted[0][1]}: Zähle alle vier Seiten zusammen.` },
      { ...step("Es gibt Gehege, bei denen Fläche und Zaun dieselbe Zahl sind. Es geht jetzt nicht mehr um die Fläche von oben. Finde diese Gehege.", [
        text("Ein Quadrat mit der Seitenlänge ", sgap(4, { width: 2, mistakes: [mk(2, "Ein Quadrat mit Seite 2 hat die Fläche 4, aber den Zaun 8. Probiere eine größere Zahl.")] }), "."),
        text("Ein Rechteck, das kein Quadrat ist: Breite 3, Länge ", sgap(6, { width: 2, mistakes: [mk(3, "Das wäre ein Quadrat. Gesucht ist eine andere Länge.")] }), "."),
      ], "Rechne für eine Seitenlänge Fläche und Zaun aus und vergleiche. Ist die Fläche zu klein, nimm eine längere Seite.",
        "Quadrat 4 mal 4 hat die Fläche 16 und den Zaun 16.; Rechteck 6 mal 3 hat die Fläche 18 und den Zaun 18.; Mit ganzen Zahlen gibt es nur diese beiden."),
        hintRetry: "Probiere beim Rechteck mit Breite 3 nacheinander die Längen 4, 5, 6 und vergleiche Fläche und Zaun." },
      step("Welche Zuordnung zwischen den Gehegen ist antiproportional?", [which], "Antiproportional heißt: Das Produkt der beiden Größen ist immer gleich.",
        `Länge · Breite ist immer ${fmt(area)}.; Deshalb sind Länge und Breite antiproportional, Länge und Zaun aber nicht.`),
    ],
  };
}

function zaun(rng: Rng): Draft {
  const half = pick(rng, [10, 12, 14, 16]); // halber Zaun
  const cols = half - 1, rows = half / 2;
  const list = fits(cols, rows, (l, b) => l + b === half);
  const { node } = cornerGrid(cols, rows, list, rng);
  const sorted = list.slice().sort((p, q) => q[0] - p[0]);
  const best = sorted[sorted.length - 1];
  const kind = choiceBal(rng, "Nein. Länge + Breite bleibt gleich, aber Länge · Breite ändert sich.", [
    "Ja. Die Breite wird immer kleiner, wenn die Länge größer wird.",
    "Ja. Der Zaun bleibt gleich, also gehört alles zu einem festen Wert.",
    "Nein. Die Zuordnung ist proportional, weil die Summe gleich bleibt.",
  ], (option) => option.startsWith("Ja. Die Breite")
    ? "Das reicht nicht. Auch bei y = 20 − x wird y kleiner. Prüfe das Produkt Länge · Breite in deiner Tabelle."
    : option.startsWith("Ja. Der Zaun")
      ? "Antiproportional braucht ein festes Produkt. Ist der Zaun ein Produkt aus Länge und Breite?"
      : "Bei proportionalen Zuordnungen wachsen beide Größen gemeinsam. Tun sie das hier?", 4);
  return {
    intro: [text(`Für jedes Gehege hast du genau ${fmt(2 * half)} Kästchenkanten Zaun. Die Seiten sind ganze Kästchen lang.`)],
    steps: [
      guess("Gleich viel Zaun. Ist in jedem Gehege auch gleich viel Platz?", ["Ja, gleich viel", "Nein, im langen schmalen ist mehr Platz", "Nein, im langen schmalen ist weniger Platz"]),
      { ...step("S ist die Ecke unten links. Setze für drei verschiedene Gehege die Ecke oben rechts. Die lange Seite liegt waagrecht.", [node],
        "Zwei Längen und zwei Breiten ergeben zusammen den Zaun. Wie viel ist dann Länge plus Breite?",
        `Länge + Breite = ${fmt(half)}.; Möglich sind ${sorted.map(([l, b]) => `${l} mal ${b}`).join(", ")}.`),
        hintRetry: `Länge und Breite ergeben zusammen ${fmt(half)}, nicht ${fmt(2 * half)}.` },
      { ...step("Wie viel Platz hat jedes Gehege? Trage ein und finde das beste.", [
        table(["Länge", "Breite", "Fläche"], sorted.map(([l, b]) => [fmt(l), fmt(b), [sgap(l * b, { width: 3, mistakes: [mk(2 * (l + b), "Das ist der Zaun. Gesucht ist der Platz im Gehege.")] })]])),
        text("Den meisten Platz hat das Gehege mit der Länge ", sgap(best[0], { width: 3, mistakes: [mk(sorted[0][0], "Vergleiche die Flächen in der letzten Spalte. Welche ist die größte?")] }), "."),
      ], "Fläche ist Länge mal Breite.", `Die größte Fläche ist ${fmt(best[0] * best[1])}.; Das ist das Quadrat ${best[0]} mal ${best[1]}.; Lange schmale Gehege verschenken Platz.`),
        hintRetry: `Für ${sorted[0][0]} mal ${sorted[0][1]}: Multipliziere Länge und Breite.` },
      step("Sind Länge und Breite dieser Gehege antiproportional?", [kind], "Was müsste bei einer antiproportionalen Zuordnung gleich bleiben? Prüfe es in deiner Tabelle.",
        "Antiproportional wäre die Zuordnung nur bei festem Produkt Länge · Breite.; Hier ist die Summe fest, das Produkt nicht."),
    ],
  };
}

// ===========================================================================
// knobel-zuo-taxi: Doppelt so weit, doppelt so teuer? (Stufe 1 Grundgebühr finden, 2 zwei Anbieter, 3 Mengenrabatt)

const TARIFFS = [
  { thing: "Ein Taxi", unit: "km", one: "Kilometer", g: [3, 4, 5], p: [2, 3], m: [2, 3, 4] },
  { thing: "Ein E-Roller", unit: "Minuten", one: "Minute", g: [1, 2], p: [0.2, 0.3, 0.5], m: [5, 10] },
  { thing: "Ein Klempner", unit: "Stunden", one: "Stunde", g: [30, 40, 50], p: [40, 50, 60], m: [2, 3, 4] },
  { thing: "Ein Fotobuch", unit: "Seiten", one: "Seite", g: [5, 8, 10], p: [0.5, 1], m: [10, 20] },
];

function taxi(level: Level, rng: Rng): Draft {
  if (level === 2) return zweiAnbieter(rng);
  if (level === 3) return rabatt(rng);
  const t = pick(rng, TARIFFS), g = pick(rng, t.g), p = pick(rng, t.p), m = pick(rng, t.m);
  const price = (x: number) => r2(g + p * x);
  const P1 = price(m), P2 = price(2 * m), P4 = price(4 * m);
  return {
    intro: [text(`${t.thing} kostet eine feste Grundgebühr und dazu immer gleich viel je ${t.one}. ${fmt(m)} ${t.unit} kosten ${money(P1)}. ${fmt(2 * m)} ${t.unit} kosten ${money(P2)}.`)],
    steps: [
      guess(`${fmt(4 * m)} ${t.unit} sind doppelt so viel wie ${fmt(2 * m)}. Ist dann auch der Preis doppelt so hoch?`, ["Ja, genau doppelt so hoch", "Nein, weniger als doppelt so hoch", "Nein, mehr als doppelt so hoch"]),
      { ...step(`Finde heraus, was je ${t.one} bezahlt wird und wie hoch die Grundgebühr ist.`, [
        text(`Je ${t.one}: `, sgap(p, { width: 5, decimal: true, unit: "€", mistakes: [mk(r2(P1 / m), "Dabei hast du die Grundgebühr mitgeteilt. Was kommt zwischen den beiden Fahrten nur dazu?"), mk(r2(P2 - P1), `Das ist der Preis für ${fmt(m)} ${t.unit} zusätzlich. Gesucht ist der Preis für eine Einheit.`)] })),
        text("Grundgebühr: ", sgap(g, { width: 5, decimal: true, unit: "€", mistakes: [mk(r2(P1 - (P2 - P1) / 2), "Prüfe: Ziehe den ganzen Anteil für die erste Menge vom ersten Preis ab.")] })),
      ], `Von ${fmt(m)} auf ${fmt(2 * m)} ${t.unit} steigt der Preis. Die Grundgebühr steckt in beiden Preisen. Woher kommt also der Unterschied?`,
        `Die ${fmt(m)} ${t.unit} mehr kosten ${money(P2)} − ${money(P1)} = ${money(r2(P2 - P1))}.; Je ${t.one} sind das ${money(r2(P2 - P1))} : ${fmt(m)} = ${money(p)}.; Die Grundgebühr ist ${money(P1)} − ${fmt(m)} · ${money(p)} = ${money(g)}.`),
        hintRetry: `Der Unterschied ${money(r2(P2 - P1))} gehört zu ${fmt(m)} ${t.unit}. Was kostet dann eine Einheit?` },
      { ...step(`Was kosten ${fmt(4 * m)} ${t.unit} wirklich?`, [text("Preis: ", sgap(P4, { width: 5, decimal: true, unit: "€", mistakes: [mk(r2(2 * P2), "Damit bezahlst du die Grundgebühr zweimal."), mk(r2(4 * P1), "Damit bezahlst du die Grundgebühr viermal.")] }))],
        "Die Grundgebühr fällt nur einmal an.", `${money(g)} + ${fmt(4 * m)} · ${money(p)} = ${money(P4)}.; Doppelt so weit ist nicht doppelt so teuer, weil die Grundgebühr nur einmal bezahlt wird.`),
        hintRetry: `Rechne zuerst ${fmt(4 * m)} · ${money(p)}. Zähle dann die Grundgebühr einmal dazu.` },
    ],
  };
}

function zweiAnbieter(rng: Rng): Draft {
  const { g, p, q, n, m1 } = retry(() => {
    const gg = pick(rng, [3, 4, 5, 6]), pp = pick(rng, [1.5, 2]), nn = pick(rng, [4, 6, 8, 10, 12, 16]), m = pick(rng, [2, 3, 5]);
    const qq = pp + gg / nn;
    return Math.abs(qq * 4 - Math.round(qq * 4)) < 1e-9 && nn !== m && nn !== 2 * m ? { g: gg, p: pp, q: qq, n: nn, m1: m } : null;
  });
  const price = (x: number) => r2(g + p * x);
  const P1 = price(m1), P2 = price(2 * m1);
  const coord: Content = { t: "coord", xMax: 20, yMax: 50, yStep: 5, yLabelEvery: 10, xLabelEvery: 5, xLabel: "km", yLabel: "€",
    lines: [{ points: [[0, g], [20, price(20)]], label: "A" }, { points: [[0, 0], [Math.min(20, r2(50 / q)), r2(Math.min(20, r2(50 / q)) * q)]], label: "B", dashed: true, color: "coral" }] };
  return {
    intro: [text(`Zwei Taxis in der Stadt. Taxi A verlangt eine Grundgebühr und einen Preis je Kilometer: ${fmt(m1)} km kosten ${money(P1)}, ${fmt(2 * m1)} km kosten ${money(P2)}. Taxi B verlangt keine Grundgebühr, aber ${money(q)} je Kilometer.`)],
    steps: [
      guess("Welches Taxi ist billiger?", ["immer Taxi A", "immer Taxi B", "das hängt von der Strecke ab"]),
      { ...step("Wie rechnet Taxi A?", [
        text("Je Kilometer: ", sgap(p, { width: 5, decimal: true, unit: "€", mistakes: [mk(r2(P1 / m1), "Dabei hast du die Grundgebühr mitgeteilt. Vergleiche die beiden Fahrten.")] })),
        text("Grundgebühr: ", sgap(g, { width: 5, decimal: true, unit: "€" })),
      ], "Vergleiche die beiden Preise. Der Unterschied gehört nur zu den zusätzlichen Kilometern.",
        `${fmt(m1)} km mehr kosten ${money(r2(P2 - P1))}, also ${money(p)} je Kilometer.; Die Grundgebühr ist ${money(P1)} − ${fmt(m1)} · ${money(p)} = ${money(g)}.`),
        hintRetry: `${fmt(m1)} km zusätzlich kosten ${money(r2(P2 - P1))}. Was kostet 1 km?` },
      { ...step("Bei welcher Strecke kosten beide Taxis genau gleich viel?", [text("Strecke: ", sgap(n, { width: 4, unit: "km", mistakes: [mk(g, "Das ist die Grundgebühr in Euro. Gesucht ist eine Strecke in Kilometern.")] }))],
        "Taxi B ist je Kilometer teurer. Wie viel holt Taxi A mit jedem Kilometer auf?",
        `Taxi B ist je Kilometer um ${money(r2(q - p))} teurer.; Taxi A hat am Anfang ${money(g)} Vorsprung für B aufzuholen.; ${money(g)} : ${money(r2(q - p))} = ${fmt(n)}, also sind es ${fmt(n)} km.`),
        hintRetry: `Je Kilometer holt A genau ${money(r2(q - p))} auf. Wie oft muss das passieren, um ${money(g)} auszugleichen?`,
        hintShow: [coord] },
      { ...step("Nenne eine Strecke, bei der Taxi B billiger ist, und eine, bei der Taxi A billiger ist.", [
        text("B ist billiger bei ", sgap(1, { width: 4, decimal: true, unit: "km", accept: `x > 0 and x < ${n}`, acceptMessage: "Vergleiche beide Preise für diese Strecke. B ist dort nicht billiger." }), "."),
        text("A ist billiger bei ", sgap(n + 2, { width: 4, decimal: true, unit: "km", accept: `x > ${n}`, acceptMessage: "Vergleiche beide Preise für diese Strecke. A ist dort nicht billiger." }), "."),
      ], "Denke an die Strecke, bei der beide gleich viel kosten. Was passiert davor, was danach?",
        `Bei weniger als ${fmt(n)} km ist B billiger, bei mehr als ${fmt(n)} km ist A billiger.; Die Grundgebühr lohnt sich erst auf langen Strecken.`),
        hintRetry: `Bei genau ${fmt(n)} km sind beide gleich teuer. Liegt die Grundgebühr bei kurzen Fahrten stärker im Gewicht?` },
    ],
  };
}

function rabatt(rng: Rng): Draft {
  const { it, p, t, cheap, T, below, first } = retry(() => {
    const item = pick(rng, [
      { where: "Beim Bäcker", one: "ein Brötchen", many: "Brötchen", p: [0.4, 0.5, 0.6, 0.7], d: 0.1, t: [10, 12, 15, 20] },
      { where: "Im Copyshop", one: "eine Kopie", many: "Kopien", p: [0.2, 0.3, 0.4], d: 0.05, t: [20, 25, 30, 40] },
      { where: "Im Baumarkt", one: "eine Schraube", many: "Schrauben", p: [0.3, 0.4, 0.5], d: 0.05, t: [20, 30, 40, 50] },
      { where: "Auf dem Markt", one: "eine Blume", many: "Blumen", p: [1.5, 2, 2.5, 3], d: 0.5, t: [10, 12, 15] },
    ]);
    const price = pick(rng, item.p), limit = pick(rng, item.t), less = r2(price - item.d);
    const total = r2(limit * less);
    const n = Math.floor(total / price + 1e-9) + 1; // erste Anzahl unter limit, die mehr kostet als limit Stück
    return n <= limit - 3 ? { it: item, p: price, t: limit, cheap: less, T: total, below: r2((limit - 1) * price), first: n } : null;
  });
  return {
    intro: [text(`${it.where} kostet ${it.one} ${money(p)}. Wer mindestens ${t} ${it.many} kauft, bezahlt für jedes Stück ${money(it.d)} weniger.`)],
    steps: [
      guess("Kann es sein, dass man für weniger Ware mehr bezahlt?", ["Nein, weniger Ware kostet immer weniger", "Ja, das kann passieren"]),
      { ...step(`Was kosten ${t - 1} ${it.many}, was kosten ${t}?`, [
        text(`${t - 1} ${it.many}: `, sgap(below, { width: 5, decimal: true, unit: "€", mistakes: [mk(r2((t - 1) * cheap), `Den Rabatt gibt es erst ab ${t} Stück.`)] })),
        text(`${t} ${it.many}: `, sgap(T, { width: 5, decimal: true, unit: "€", mistakes: [mk(r2(t * p), "Ab hier gilt der Rabatt für jedes Stück.")] })),
      ], `Ab welcher Anzahl gilt der kleinere Preis?`, `${t - 1} · ${money(p)} = ${money(below)}.; ${t} · ${money(cheap)} = ${money(T)}.; Ein Stück weniger kostet hier mehr.`),
        hintRetry: `Bei ${t - 1} Stück gilt noch der volle Preis ${money(p)}.` },
      { ...step(`Wie viele ${it.many} muss man mindestens nehmen, ohne Rabatt, damit es schon teurer ist als ${t} Stück?`,
        [text("Anzahl: ", sgap(first, { width: 3, mistakes: [mk(first - 1, `Rechne ${first - 1} · ${money(p)} nach. Ist das wirklich mehr als ${money(T)}?`), mk(t - 1, "Auch kleinere Anzahlen sind schon teurer. Gesucht ist die kleinste.")] }))],
        `Vergleiche mit dem Preis für ${t} Stück. Wie viele Stück zum vollen Preis passen in diesen Betrag?`,
        `${t} Stück kosten ${money(T)}.; ${first - 1} Stück kosten ${money(r2((first - 1) * p))}, ${first} Stück kosten ${money(r2(first * p))}.; Ab ${first} Stück sollte man lieber ${t} nehmen.`),
        hintRetry: `Probiere ${t - 2} Stück: Kosten sie mehr als ${money(T)}? Gehe dann weiter nach unten.` },
    ],
  };
}

// ===========================================================================
// knobel-zuo-karten: Proportional, antiproportional oder keines von beiden?

type Kind = "p" | "a" | "n";
interface Card { text: string; kind: Kind; test: string }

const CARDS: Card[] = [
  { text: "Anzahl der Brötchen und Gesamtpreis (jedes Brötchen kostet gleich viel)", kind: "p", test: "Vergleiche den Preis für 2 Brötchen mit dem Preis für 4 Brötchen." },
  { text: "Fahrzeit und Strecke bei gleichbleibender Geschwindigkeit", kind: "p", test: "Ein Auto fährt 1 Stunde und dann 2 Stunden gleich schnell. Vergleiche die Strecken." },
  { text: "Anzahl der Äpfel und Gesamtgewicht (alle Äpfel wiegen gleich viel)", kind: "p", test: "Vergleiche das Gewicht von 3 Äpfeln mit dem von 6 Äpfeln." },
  { text: "Seitenlänge eines Quadrats und Umfang", kind: "p", test: "Berechne den Umfang für die Seitenlänge 2 cm und für 4 cm." },
  { text: "Menge Benzin und Preis an der Tankstelle", kind: "p", test: "Vergleiche den Preis für 10 Liter mit dem Preis für 20 Liter." },
  { text: "Anzahl der Arbeiter und Bauzeit (alle arbeiten gleich schnell)", kind: "a", test: "Was passiert mit der Bauzeit, wenn doppelt so viele Arbeiter helfen?" },
  { text: "Geschwindigkeit und Fahrzeit für eine feste Strecke", kind: "a", test: "Du fährst doppelt so schnell. Wie verändert sich die Fahrzeit für dieselbe Strecke?" },
  { text: "Anzahl der Kinder und Anteil jedes Kindes an 24 Gummibärchen", kind: "a", test: "Vergleiche den Anteil bei 4 Kindern mit dem bei 8 Kindern." },
  { text: "Anzahl der Wasserhähne und Füllzeit einer Badewanne (alle Hähne gleich)", kind: "a", test: "Was passiert mit der Füllzeit, wenn zwei Hähne statt einem laufen?" },
  { text: "Länge und Breite aller Rechtecke mit 36 Kästchen", kind: "a", test: "Vergleiche die Breite bei Länge 3 mit der Breite bei Länge 6." },
];

/** Schwindler: „je mehr, desto mehr“, aber nicht proportional. f(s) ist für s und 2s nachrechenbar. */
interface Fake { text: string; label: string; value: string; unit: string; f: (s: number) => number; s: number[]; tarn?: Tarn }
/** nur Schwindler mit festem Anfangswert: je größer die Zahl, desto näher am Doppelten, es fehlt aber immer genau der Anfangswert */
interface Tarn { ask: string; unit: string; min: number; example: number; start: number }
const FAKES: Fake[] = [
  { text: "Seitenlänge eines Quadrats und Flächeninhalt", label: "Seite in cm", value: "Fläche in cm²", unit: "cm²", f: (s) => s * s, s: [2, 3, 4, 5, 6] },
  { text: "Kantenlänge eines Würfels und Volumen", label: "Kante in cm", value: "Volumen in cm³", unit: "cm³", f: (s) => s * s * s, s: [1, 2, 3, 4, 5] },
  { text: "Strecke und Taxipreis (Grundpreis 3 €, dazu 2 € je Kilometer)", label: "Strecke in km", value: "Preis in €", unit: "€", f: (s) => 3 + 2 * s, s: [1, 2, 3, 4, 5],
    tarn: { ask: "Nenne eine Strecke, bei der die doppelte Strecke mehr als 1,9-mal so viel kostet.", unit: "km", min: 13.5, example: 20, start: 3 } },
  { text: "Zeit und Wasserstand (am Anfang stehen 10 cm Wasser in der Wanne, jede Minute kommen 2 cm dazu)", label: "Zeit in min", value: "Wasserstand in cm", unit: "cm", f: (s) => 10 + 2 * s, s: [3, 4, 5, 6, 8],
    tarn: { ask: "Nenne eine Zeit, bei der nach der doppelten Zeit das Wasser mehr als 1,9-mal so hoch steht.", unit: "min", min: 45, example: 60, start: 10 } },
  { text: "Länge eines Rechtecks (Breite 3 cm) und Umfang", label: "Länge in cm", value: "Umfang in cm", unit: "cm", f: (s) => 2 * s + 6, s: [2, 3, 4, 5, 7],
    tarn: { ask: "Nenne eine Länge, bei der die doppelte Länge mehr als 1,9-mal so viel Umfang hat.", unit: "cm", min: 27, example: 30, start: 6 } },
];

function karten(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 4 : level === 2 ? 5 : 6;
  // immer ein getarnter Schwindler dabei, Stufe 3 dazu einer mit Fläche oder Volumen
  const hidden = pick(rng, FAKES.filter((f) => f.tarn));
  const fakes = level === 3 ? shuffle(rng, [hidden, pick(rng, FAKES.filter((f) => !f.tarn))]) : [hidden];
  const picked = retry(() => {
    const list = sample(rng, CARDS, count - fakes.length);
    const np = list.filter((c) => c.kind === "p").length, na = list.length - np;
    return np >= 1 && na >= 1 && Math.abs(np - na) <= 2 ? list : null;
  });
  const all: Card[] = shuffle(rng, [...picked, ...fakes.map((f) => ({ text: f.text, kind: "n" as Kind, test: "Rechne die zweite Größe für eine Zahl und für die doppelte Zahl aus." }))]);
  const OPTIONS = ["proportional", "antiproportional", "weder noch"];
  const idx = (k: Kind) => (k === "p" ? 0 : k === "a" ? 1 : 2);
  const rows: Inline[][][] = all.map((c) => [
    [c.text],
    [selectM(OPTIONS, idx(c.kind), (_o, i) => i === 0 ? `${c.test} Wird die zweite Größe dabei im gleichen Verhältnis größer?` : i === 1 ? `${c.test} Wird die zweite Größe dabei im umgekehrten Verhältnis kleiner?` : `${c.test} Gilt eine der beiden Regeln wirklich für alle Zahlen?`)],
  ]);
  const grid: Content = { t: "table", head: [["Zuordnung"], ["Die Zuordnung ist …"]], rows };
  const proof = (fake: Fake): Step => {
    const s = pick(rng, fake.s);
    const a = fake.f(s), b = fake.f(2 * s);
    const g = (v: number, mistakes: ReturnType<typeof mk>[] = []) => sgap(v, { width: 4, mistakes });
    return { ...step(`Überführe den Schwindler: ${fake.text}. Sieht nach „je mehr, desto mehr“ aus. Rechne nach.`, [
      table([fake.label, fake.value], [[fmt(s), [g(a, fake.unit === "cm²" ? [mk(4 * s, "Das ist der Umfang eines Quadrats. Gesucht ist hier der Flächeninhalt.")] : [])]], [fmt(2 * s), [g(b, [mk(2 * a, "Nicht einfach verdoppeln. Rechne die Größe neu aus.")])]]]),
      text("Wäre die Zuordnung proportional, müsste unten stehen: ", g(2 * a, [mk(b, "Das ist der echte Wert. Was müsste dort bei einer proportionalen Zuordnung stehen?")]), "."),
    ], "Rechne beide Werte direkt aus der Beschreibung aus. Verdoppelt sich die zweite Größe wirklich?",
      `Bei ${fmt(s)} sind es ${fmt(a)} ${fake.unit}, bei ${fmt(2 * s)} sind es ${fmt(b)} ${fake.unit}.; Proportional wäre ${fmt(2 * a)} ${fake.unit}.; Ein einziges Gegenbeispiel genügt: weder noch.`),
      hintRetry: "Die obere Zeile rechnest du aus der Beschreibung. Für die Frage darunter verdoppelst du genau diesen Wert." };
  };
  const tarnSteps = (fake: Fake & { tarn: Tarn }): Step[] => {
    const t = fake.tarn, u = fake.unit;
    const gap = choiceBal(rng, `Immer genau ${fmt(t.start)} ${u}, egal wie groß die Zahl ist.`, [
      `Immer weniger, bei sehr großen Zahlen fehlt gar nichts mehr.`,
      `Immer mehr, weil auch die beiden Werte immer größer werden.`,
      `Immer genau ${fmt(2 * t.start)} ${u}, weil der Anfangswert zweimal zählt.`,
      `Gar nichts, sobald die Zahl groß genug ist.`,
    ], (option) => option.startsWith("Immer genau")
      ? "Rechne es für eine Zahl aus: Wert bei der doppelten Zahl und zum Vergleich zweimal der Wert bei der Zahl."
      : option.startsWith("Immer mehr")
        ? "Rechne den Unterschied für eine kleine und für eine große Zahl wirklich aus. Wächst er?"
        : "Rechne den Unterschied für deine große Zahl genau aus. Ist er wirklich kleiner geworden?", 4);
    return [
      { ...step(`Ein Schwindler tarnt sich gut: ${fake.text}. ${t.ask}`, [text("Deine Zahl: ", sgap(t.example, {
        width: 5, decimal: true, unit: t.unit, accept: `x > ${t.min}`,
        acceptMessage: "Rechne den Wert für deine Zahl und für die doppelte Zahl. Teile den großen durch den kleinen. Ist das mehr als 1,9?",
      }))], "Probiere eine Zahl. Rechne beide Werte und vergleiche den zweiten mit dem Doppelten vom ersten.",
        `Zum Beispiel ${fmt(t.example)}: Die Werte sind ${fmt(fake.f(t.example))} ${u} und ${fmt(fake.f(2 * t.example))} ${u}.; Das ist fast doppelt so viel, aber nicht genau.`),
        hintRetry: "Nimm erst eine kleine Zahl und dann eine zehnmal so große. Was passiert mit dem Vergleich?" },
      step("Fast doppelt ist nicht doppelt. Wie viel fehlt bei diesem Schwindler zum genauen Doppelten?", [gap],
        "Vergleiche bei zwei verschiedenen Zahlen: zweimal der erste Wert und der Wert bei der doppelten Zahl.",
        `Zweimal der Wert enthält den Anfangswert doppelt, der Wert bei der doppelten Zahl nur einmal.; Es fehlen immer genau ${fmt(t.start)} ${u}.; Bei großen Zahlen fällt das kaum auf, proportional ist es trotzdem nicht.`),
    ];
  };
  return {
    intro: [text("Auf den Karten stehen Zuordnungen. Schau bei jeder genau hin.")],
    steps: [
      guess("Wenn die eine Größe wächst und die andere auch: Ist das immer proportional?", ["Ja, immer", "Nein, nicht immer"]),
      { ...step("Sortiere die Karten.", [grid],
        "Nimm eine Zahl für die erste Größe und die doppelte Zahl. Was passiert mit der zweiten Größe?",
        `Proportional: Verdoppelt sich die erste Größe, verdoppelt sich auch die zweite.; Antiproportional: Die zweite halbiert sich. Alles andere ist weder noch.`),
        hintRetry: "Verdopple die erste Größe mit einer Zahl deiner Wahl und rechne die zweite Größe aus. Verdoppelt oder halbiert sie sich oder keins von beidem?" },
      ...fakes.map(proof),
      ...tarnSteps(hidden as Fake & { tarn: Tarn }),
    ],
    context: all.map((c) => c.kind).join(""),
  };
}

// ===========================================================================

export const k7Knobel1Blocks: BlockDef[] = [
  block("knobel-zuo-tabellen", ALL, tabellen),
  block("knobel-zuo-rechtecke", ALL, rechtecke),
  block("knobel-zuo-taxi", ALL, taxi),
  block("knobel-zuo-karten", ALL, karten),
];
