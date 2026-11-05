// Handgebaute Beispiele für die Sachskizze (t:"sketch", Baukasten src/content/sketchkit.ts) und für 2D-Geometrie-Skizzen mit
// `figure` – für die Entwickler-Vorschau (#/dev, Abschnitt „Sachskizzen“) und die Galerie (#/dev/galerie). Realistische Aufgaben
// aus den Funden (Paket B). Regeln, die diese Vorlagen zeigen: je Frage genau die Skizze, die zu ihr gehört (mehrere Skizzen =
// mehrere Schritte, jede Skizze im Inhalt ihres Schritts); was die Aufgabe erfragt, steht nicht im Bild (nur „?“); was maßstäblich
// wirkt, ist maßstäblich gezeichnet (size bzw. Zahlen in den Beschriftungen); der Lösungsweg zeigt die Skizze mit dem Ergebnis.
// Reine Daten, ohne Browser prüfbar.
import type { Content, NumberGap, Pt, Step, WorkedLine } from "@app/src/content";
import {
  arch, calcTree, candle, circleScene, course, fall, fan, ferrisWheel, fillGraphs, gableRoof, heightProfile, ladderOnWall,
  pendulum, planGrid, ramp, rectChange, rectangle, relief, route, shadow, springLoad, tank, throwPath, vesselCard, vesselCards, vesselRow, wheel,
} from "../content/sketchkit";
import type { SampleSpec } from "./devSamples";

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });
const step = (instruction: string, content: Content[], hint = "Lies die Aufgabe noch einmal genau.", explanation = "So kommst du auf die Lösung.", worked?: WorkedLine[]): Step => ({ instruction, content, hint, explanation, ...(worked ? { worked } : {}) });
const line = (text: string, calc?: string[], show?: Content[], title?: string): WorkedLine => ({ text, ...(title ? { title } : {}), ...(calc ? { calc } : {}), ...(show ? { show } : {}) });
const answer = (parts: Extract<Content, { t: "text" }>["parts"]): Content => ({ t: "text", parts });

// ---------------------------------------------------------------------------
// Geometrie-Skizzen 2D mit `figure` (Karo-Einheiten, y nach unten) – Phase 2 setzt diese Funde mit figure um

type Fig = Extract<Content, { t: "figure" }>;
const fig = (width: number, height: number, items: Fig["items"]): Fig => ({ t: "figure", width, height, items });
const poly = (points: Pt[], extra: Record<string, unknown> = {}) => ({ k: "polygon" as const, points, ...extra });

const TRIANGLE: Fig = fig(9, 6, [
  poly([[1, 5], [8, 5], [3.4, 0.8]], { sideLabels: ["c", "a", "b"] }),
  { k: "point", at: [1, 5], label: "A" }, { k: "point", at: [8, 5], label: "B" }, { k: "point", at: [3.4, 0.8], label: "C" },
]);

const QUAD_CARDS: Fig[] = [
  fig(7, 5, [poly([[1, 4], [5, 4], [6.2, 1], [2.2, 1]])]),                       // Parallelogramm
  fig(7, 5, [poly([[0.8, 4], [6.2, 4], [4.8, 1], [2.2, 1]])]),                   // (gleichschenkliges) Trapez
  fig(7, 5, [poly([[3.5, 0.4], [6.3, 2.2], [3.5, 4.6], [0.7, 2.2]])]),           // Raute
  fig(7, 5, [poly([[3, 0.4], [5.8, 2], [3, 4.8], [1.2, 2]])]),                   // Drachenviereck
];

// Kreis und Gerade: Sekante schneidet deutlich (Abstand 0,8 bei r = 2), Tangente berührt (Abstand 2), Passante läuft vorbei
const CIRCLE_LINE_CARDS: Fig[] = [
  fig(6, 5.4, [{ k: "circle", center: [3, 3], r: 2 }, { k: "segment", from: [0, 2.2], to: [6, 2.2], extend: "line" }]),   // Sekante
  fig(6, 5.4, [{ k: "circle", center: [3, 3], r: 2 }, { k: "segment", from: [0, 1], to: [6, 1], extend: "line" }]),       // Tangente
  fig(6, 5.4, [{ k: "circle", center: [3, 3], r: 2 }, { k: "segment", from: [0, 0.3], to: [6, 0.3], extend: "line" }]),   // Passante
];

// ---------------------------------------------------------------------------
// Frei kombinierte Skizzen (eigene Elemente) – Trasse 1 Einheit = 1 m, maßstäblich

const TRASSE = (solution = false): Content => ({ t: "sketch", width: 9.8, height: 4.6, items: [
  // kompakt (kurze Anfahrt, Anstieg 1,0 m auf 3 m): breite, flache Skizzen werden auf dem Handy sonst winzig
  { k: "ground", from: [0.2, 0.8], to: [3, 0.8] },
  { k: "ground", from: [3, 0.8], to: [6, 1.8] },
  { k: "ground", from: [6, 1.8], to: [8.6, 1.8] },
  // Lkw (maßstäblich 1,8 m hoch, fährt nach rechts bergauf): Kastenaufbau, Fahrerhaus mit Fenster, zwei Räder
  { k: "rect", at: [0.8, 1.05], w: 1.45, h: 1.55, fill: "muted" },
  { k: "poly", points: [[2.3, 1.05], [2.95, 1.05], [2.95, 1.6], [2.75, 2.05], [2.3, 2.05]], fill: "accent" },
  { k: "poly", points: [[2.4, 1.6], [2.85, 1.6], [2.7, 1.95], [2.4, 1.95]], fill: true },
  { k: "circle", center: [1.2, 1.03], r: 0.23, fill: "ink" },
  { k: "circle", center: [2.6, 1.03], r: 0.23, fill: "ink" },
  { k: "dim", from: [0.8, 0.8], to: [0.8, 2.6], offset: 0.5, label: "1,8 m" },
  { k: "circle", center: [7, 4.12], r: 0.22, fill: "muted", label: undefined },
  { k: "text", at: [7, 4.45], text: "Rohr", place: "n" },
  // Rohrhöhe neben dem Rohr (Beschriftung links in der freien Luft über der Straße), Anstieg rechts hinter dem Straßenende
  { k: "line", from: [3, 0.8], to: [9.4, 0.8], dashed: true, color: "muted" },
  { k: "line", from: [6.4, 3.9], to: [8.4, 3.9], dashed: true, color: "muted" },
  { k: "line", from: [8.6, 1.8], to: [9.4, 1.8], dashed: true, color: "muted" },
  { k: "dim", from: [8.2, 0.8], to: [8.2, 3.9], label: "3,1 m", side: "left" },
  { k: "dim", from: [9.2, 0.8], to: [9.2, 1.8], label: "1,0 m", side: "right" },
  ...(solution ? [{ k: "dim" as const, from: [6.4, 1.8] as Pt, to: [6.4, 3.9] as Pt, label: "2,1 m", color: "coral" as const, side: "left" as const }] : []),
] });

const SPRING_OSC: Content = { t: "sketch", width: 9, height: 6.4, items: [
  { k: "ground", from: [0.4, 6.1], to: [2.6, 6.1], side: "above" },
  { k: "spring", from: [1.5, 6.1], to: [1.5, 3.85] },
  { k: "icon", name: "weight", at: [1.5, 2.95], h: 0.9 },
  // Graph dicht neben der Feder (schmaler Rahmen → auf dem Handy höher)
  { k: "line", from: [2.2, 3.4], to: [3.3, 3.4], dashed: true, color: "muted" },
  { k: "axes", at: [3.3, 3.4], x: 5.3, y: 2.8, xLabel: "t", yLabel: "s" },
  // große, schwach gedämpfte Ausschläge: die Schwingungen bleiben auch auf dem Handy zählbar
  { k: "curve", fn: "3.4+2.3*exp(-0.2*(x-3.3))*cos(6.28*(x-3.3))", domain: [3.3, 8.3], thick: true },
  { k: "line", from: [4.3, 0.7], to: [4.3, 5.8], dashed: true, color: "muted" },
  { k: "dim", from: [3.3, 0.7], to: [4.3, 0.7], label: "1 s", side: "right" },
] };

// Steigungsdreieck genau auf der Geraden (Steigung 3,8 : 4,6), Breite 1 und Höhe m
const SLOPE_M = 3.8 / 4.6, yOn = (x: number) => 0.9 + (x - 1.6) * SLOPE_M;
const SLOPE_ANGLE: Content = { t: "sketch", width: 8, height: 5.4, items: [
  { k: "axes", at: [0.8, 0.8], x: 7, y: 4.5, xLabel: "x", yLabel: "y" },
  { k: "line", from: [1.6, 0.9], to: [6.2, 4.7], thick: true },
  { k: "line", from: [3, yOn(3)], to: [5.8, yOn(3)], dashed: true, color: "coral" },
  { k: "line", from: [5.8, yOn(3)], to: [5.8, yOn(5.8)], dashed: true, color: "coral" },
  { k: "angle", at: [3, yOn(3)], a: [5.8, yOn(3)], b: [5.8, yOn(5.8)], label: "α", r: 1.1, color: "coral" },
  { k: "dim", from: [3, yOn(3)], to: [5.8, yOn(3)], label: "1", offset: -0.5, color: "coral" },
  { k: "dim", from: [5.8, yOn(3)], to: [5.8, yOn(5.8)], label: "m", offset: -0.5, color: "coral" },
] };

// ---------------------------------------------------------------------------

export const SKETCH_SAMPLE_SPECS: SampleSpec[] = [
  {
    name: "Sachskizze: Leiter an der Wand (Maße einzeln)",
    steps: [
      step("Eine 5,4 m lange Leiter lehnt unter 71° an einer Hauswand. Wie hoch reicht sie?", [
        ladderOnWall({ steep: 71, angle: "71°", length: "5,4 m", height: "?" }),
        answer(["Höhe ≈ ", num(5.1, { unit: "m", decimal: true, tolerance: 0.05 })]),
      ], "Die Leiter ist die längste Seite des rechtwinkligen Dreiecks.", "h = 5,4 m · sin(71°) ≈ 5,1 m", [
        line("Die Höhe liegt dem Winkel gegenüber, die Leiter ist die Hypotenuse – also Sinus.", ["sin(71°) = h : 5,4 m", "h = 5,4 m · sin(71°) ≈ 5,1 m"], [ladderOnWall({ steep: 71, angle: "71°", length: "5,4 m", height: "≈ 5,1 m" })]),
      ]),
      step("Dieselbe Leiter steht unten 1,8 m von der Wand entfernt. Unter welchem Winkel lehnt sie?", [
        ladderOnWall({ steep: 70.5, length: "5,4 m", base: "1,8 m", angle: "?" }),
        answer(["Winkel ≈ ", num(70.5, { unit: "°", decimal: true, tolerance: 0.5 })]),
      ], "Der Abstand zur Wand liegt am Winkel an.", "cos(α) = 1,8 : 5,4 → α ≈ 70,5°", [
        line("Der Abstand liegt am Winkel an, die Leiter ist die Hypotenuse – also Kosinus.", ["cos(α) = 1,8 : 5,4 ≈ 0,333", "α ≈ 70,5°"], [ladderOnWall({ steep: 70.5, length: "5,4 m", base: "1,8 m", angle: "≈ 70,5°" })]),
      ]),
    ],
  },
  {
    name: "Sachskizze: Welche Skizze passt? (Karten)",
    steps: [step("Eine 5,4 m lange Leiter lehnt an einer Hauswand. Mit dem Boden bildet sie einen Winkel von 71°. Welche Skizze passt?", [{
      t: "choice", options: ["A", "B", "C"], answer: [0],
      // alle Karten tragen dieselben Angaben – entscheidend ist, WO sie stehen: Winkel am Boden oder an der Wand, 5,4 m an der Leiter oder am Boden
      cards: [
        ladderOnWall({ steep: 71, angle: "71°", length: "5,4 m", fixed: 19 }),
        ladderOnWall({ steep: 19, angle: "71°", angleAt: "wall", length: "5,4 m", fixed: 19 }),
        ladderOnWall({ steep: 71, angle: "71°", base: "5,4 m", fixed: 19 }),
      ],
    }], "Der Winkel liegt zwischen Boden und Leiter; 5,4 m ist die Länge der Leiter.", "A: In B liegen die 71° zwischen Leiter und Wand, in C sind 5,4 m der Abstand vom Fuß zur Wand.")],
  },
  {
    name: "Sachskizze: Rampe und Straße mit Steigung",
    steps: [
      step("Eine Rollstuhlrampe steigt auf 6,1 m waagerechter Strecke um 0,2 m. Wie groß ist die Steigung in Prozent?", [
        ramp({ run: "6,1 m", rise: "0,2 m" }),
        answer(["Steigung ≈ ", num(3.3, { unit: "%", decimal: true, tolerance: 0.1 })]),
      ], "Steigung = Höhe : waagerechte Strecke.", "0,2 : 6,1 ≈ 0,033 = 3,3 %", [line("Höhe durch waagerechte Strecke teilen, dann in Prozent.", ["0,2 m : 6,1 m ≈ 0,033", "0,033 = 3,3 %"])]),
      step("Das Schild zeigt 7 % Steigung. Wie viele Meter steigt die Straße auf 100 m waagerechter Strecke?", [
        ramp({ kind: "road", run: "100 m", rise: "?", sign: "7 %" }),
        answer(["Die Straße steigt ", num(7, { unit: "m" })]),
      ], "7 % heißt: 7 m Höhe auf 100 m.", "7 % von 100 m = 7 m", [line("7 % heißt 7 m Höhe je 100 m waagerecht.", ["7 % · 100 m = 7 m"], [ramp({ kind: "road", run: "100 m", rise: "7 m", sign: "7 %" })])]),
    ],
  },
  {
    name: "Sachskizze: Haus mit Dach und Stockwerken",
    steps: [
      step("Das Haus hat 5 Stockwerke. Ein Stockwerk ist etwa 3 m hoch, das Dach noch einmal 5 m. Wie hoch ist das Haus ungefähr?", [
        gableRoof({ size: { width: 10, wall: 15, roof: 5 }, floors: 5, windows: true, roofHeight: "5 m", total: "?" }),
        answer(["≈ ", num(20, { unit: "m" })]),
      ], "Erst die Stockwerke, dann das Dach.", "5 · 3 m + 5 m = 20 m", [line("Stockwerke zusammen, dann das Dach dazu.", ["5 · 3 m = 15 m", "15 m + 5 m = 20 m"], [gableRoof({ size: { width: 10, wall: 15, roof: 5 }, floors: 5, windows: true, wallHeight: "15 m", roofHeight: "5 m", total: "20 m" })])]),
      step("Ein Gartenhaus ist 9 m breit, das Dach ist 2 m hoch. Wie lang ist ein Dachsparren (schräge Dachkante)?", [
        gableRoof({ size: { width: 9, wall: 3, roof: 2 }, width: "9 m", roofHeight: "2 m", rafter: "?" }),
        answer(["Sparren ≈ ", num(4.9, { unit: "m", decimal: true, tolerance: 0.05 })]),
      ], "Der Sparren ist die Hypotenuse – die halbe Breite ist eine Kathete.", "s² = 4,5² + 2² → s ≈ 4,9 m", [line("Halbe Hausbreite und Dachhöhe sind die Katheten.", ["s² = 4,5² + 2² = 24,25", "s ≈ 4,9 m"], [gableRoof({ size: { width: 9, wall: 3, roof: 2 }, width: "9 m", roofHeight: "2 m", rafter: "≈ 4,9 m", halfWidth: "4,5 m" })])]),
    ],
  },
  {
    name: "Sachskizze: Brückenbogen und Halle",
    steps: [
      step("Der Bogen der Brücke ist eine Parabel (Spannweite 20 m, Höhe 6 m). Der Ursprung liegt in der Mitte der Fahrbahn. Welcher Ansatz passt?", [
        arch({ size: [20, 6], span: "20 m", rise: "6 m", axes: "center", axisLabels: ["x", "y"], foot: true }),
        { t: "choice", options: ["f(x) = ax²", "f(x) = ax² + 6", "f(x) = a(x − 10)² + 6"], answer: [1] },
      ], "Wo liegt der Scheitel im Koordinatensystem?", "Scheitel S(0|6) auf der y-Achse → f(x) = ax² + 6", [line("Der Scheitel liegt auf der y-Achse in 6 m Höhe.", ["S(0|6) → f(x) = ax² + 6"], [arch({ size: [20, 6], span: "20 m", axes: "center", axisLabels: ["x", "y"], vertex: "S(0|6)", foot: "(10|0)" })])]),
      step("Die Halle (20 m breit, 8 m hoch) hat einen Parabelbogen. Der Ursprung liegt am linken Fußpunkt. Welcher Ansatz passt?", [
        arch({ kind: "hall", size: [20, 8], span: "20 m", rise: "8 m", axes: "foot", axisLabels: ["x", "y"], origin: "O" }),
        { t: "choice", options: ["f(x) = ax² + 8", "f(x) = a(x − 10)² + 8", "f(x) = a(x + 10)² + 8"], answer: [1] },
      ], "Der Scheitel liegt in der Mitte über dem Boden.", "Scheitel S(10|8) → f(x) = a(x − 10)² + 8", [line("Der Scheitel liegt 10 m rechts vom Ursprung in 8 m Höhe.", ["S(10|8) → f(x) = a(x − 10)² + 8"], [arch({ kind: "hall", size: [20, 8], span: "20 m", axes: "foot", axisLabels: ["x", "y"], origin: "O", vertex: "S(10|8)" })])]),
    ],
  },
  {
    name: "Sachskizze: Wurfbahnen (Ball, Symmetrie)",
    steps: [
      step("Ein Ball wird in A(0|2) abgeworfen und fliegt auf einer Parabel mit dem Scheitel S(4|6) (Angaben in m). Wie weit fliegt er?", [
        throwPath({ size: { start: 2, apex: [4, 6] }, axes: ["x", "h"], start: "A(0|2)", apex: "S(4|6)", landing: "?" }),
        answer(["Wurfweite ≈ ", num(8.9, { unit: "m", decimal: true, tolerance: 0.1 })]),
      ], "Stelle die Scheitelform auf und setze A ein.", "h(x) = −0,25(x − 4)² + 6; h(x) = 0 → x ≈ 8,9", [
        line("Scheitelform aufstellen, mit A den Faktor a bestimmen.", ["h(x) = a(x − 4)² + 6", "2 = 16a + 6 → a = −0,25"]),
        line("Landepunkt: Höhe 0.", ["(x − 4)² = 24", "x = 4 + √24 ≈ 8,9 m"], [throwPath({ size: { start: 2, apex: [4, 6] }, axes: ["x", "h"], start: "A(0|2)", apex: "S(4|6)", landing: true, range: "≈ 8,9 m" })]),
      ]),
      step("Die Punkte A und C der Flugbahn liegen gleich hoch: A bei x = 1 m, C bei x = 7 m. Bei welchem x liegt der höchste Punkt?", [
        throwPath({ size: { start: 1.5, apex: [4, 5] }, axes: ["x", "h"], marks: [{ x: 1, label: "A" }, { x: 7, label: "C" }] }),
        answer(["x = ", num(4, { unit: "m" })]),
      ], "Die Parabel ist symmetrisch zur Senkrechten durch den Scheitel.", "Mitte zwischen 1 und 7: (1 + 7) : 2 = 4", [line("Gleich hohe Punkte liegen symmetrisch zum Scheitel.", ["(1 + 7) : 2 = 4"], [throwPath({ size: { start: 1.5, apex: [4, 5] }, axes: ["x", "h"], marks: [{ x: 1, label: "A" }, { x: 7, label: "C" }], apex: "x = 4" })])]),
    ],
  },
  {
    name: "Sachskizze: Senkrechter Fall und Pendel",
    steps: [
      step("Ein Ball fällt vom Balkon 11,25 m tief. Für die Fallstrecke gilt s\u00a0=\u00a05\u00a0·\u00a0t² (s in m, t in s). Wie lange fällt er?", [
        fall({ scene: "balcony", height: "11,25 m", time: "t = ?" }),
        answer(["t = ", num(1.5, { unit: "s", decimal: true })]),
      ], "Setze s = 11,25 ein.", "5 · t² = 11,25 → t² = 2,25 → t = 1,5 s", [line("Fallstrecke einsetzen und nach t auflösen.", ["5 · t² = 11,25", "t² = 2,25", "t = 1,5 s"])]),
      step("Ein Stein fällt von einer Brücke 20 m tief ins Wasser (s\u00a0=\u00a05\u00a0·\u00a0t²). Wie lange fällt er?", [
        fall({ scene: "bridge", object: "stone", height: "20 m", time: "t = ?" }),
        answer(["t = ", num(2, { unit: "s" })]),
      ], "Setze s = 20 ein.", "5 · t² = 20 → t = 2 s", [line("Fallstrecke einsetzen und nach t auflösen.", ["5 · t² = 20", "t² = 4", "t = 2 s"])]),
      step("Ein 1,2 m langes Pendel wird um 40° ausgelenkt. Um wie viel liegt die Kugel jetzt höher als im tiefsten Punkt?", [
        pendulum({ length: "1,2 m", angle: "40°", swing: 40, lift: "?" }),
        answer(["≈ ", num(28, { unit: "cm", tolerance: 1 })]),
      ], "Die Kugel hängt jetzt 1,2 m · cos(40°) unter der Aufhängung.", "1,2 m − 1,2 m · cos(40°) ≈ 0,28 m", [line("Abstand unter der Aufhängung vergleichen.", ["1,2 m · cos(40°) ≈ 0,92 m", "1,2 m − 0,92 m ≈ 0,28 m = 28 cm"], [pendulum({ length: "1,2 m", angle: "40°", swing: 40, lift: "≈ 28 cm" })])]),
    ],
  },
  {
    name: "Sachskizze: Höhenprofile (Weg, Gelände)",
    steps: [
      // Höhenunterschiede im gleichen Maßstab (200 m und 50 m)
      step("Ein Wanderweg führt vom Start 200 m hinauf und dann 50 m hinunter zum Ziel auf 510 m. Wie hoch liegt der Start?", [
        heightProfile({ heights: [0.15, 0.85, 0.675], names: ["Start", undefined, "Ziel"], values: [undefined, undefined, "510 m"], dims: [{ from: 0, to: 1, label: "200 m" }, { from: 1, to: 2, label: "50 m" }] }),
        answer(["Start auf ", num(360, { unit: "m" })]),
      ], "Rechne vom Ziel rückwärts.", "510 m + 50 m − 200 m = 360 m", [line("Vom Ziel rückwärts: erst wieder hinauf, dann hinunter.", ["510 m + 50 m = 560 m", "560 m − 200 m = 360 m"], [heightProfile({ heights: [0.15, 0.85, 0.675], names: ["Start", "Gipfel", "Ziel"], values: ["360 m", "560 m", "510 m"] })])]),
      step("Welcher Ort liegt tiefer: das Dorf oder der See?", [
        heightProfile({ heights: [0.1, 0.8, 0.45, 0.95, 0.2, 0.55], names: ["Tal", "Pass", "Dorf", "Gipfel", "See", "Hütte"], terrain: true, axes: ["Weg", "Höhe"] }),
        { t: "choice", options: ["das Dorf", "der See"], answer: [1] },
      ], "Vergleiche, wie hoch die Punkte über der Weg-Achse liegen.", "Der See liegt tiefer als das Dorf."),
    ],
  },
  {
    name: "Sachskizze: Über und unter der Null-Linie",
    steps: [step("Der Mount Everest ist 8849 m hoch, der Marianengraben 10 935 m tief. Wie groß ist der Höhenunterschied?", [
      relief({ zero: "Meeresspiegel", peak: { name: "Mount Everest", value: 8849, label: "8849 m" }, deep: { name: "Marianengraben", value: 10935, label: "10 935 m" }, gap: "?" }),
      answer(["", num(19784, { unit: "m" })]),
    ], "Vom Gipfel bis zum Meeresspiegel, dann bis zum Grund.", "8849 m + 10 935 m = 19 784 m", [line("Höhe über und Tiefe unter dem Meeresspiegel addieren.", ["8849 m + 10 935 m = 19 784 m"])])],
  },
  {
    name: "Sachskizze: Rechtecke mit Zaun, Bach und Becken",
    steps: [
      step("Eine Pferdeweide ist 80 m lang und 30 m breit. Wie lang ist der Zaun rundherum?", [
        rectangle({ fence: "all", fenceLabel: "Zaun", wLabel: "80 m", hLabel: "30 m" }),
        answer(["Zaun: ", num(220, { unit: "m" })]),
      ], "Der Zaun läuft an allen vier Seiten.", "2 · 80 m + 2 · 30 m = 220 m"),
      step("Ein Gehege am Bach bekommt 100 m Zaun auf drei Seiten (am Bach keiner). Die zwei Seiten zum Bach hin sind je 30 m lang. Wie lang ist die dritte Seite?", [
        rectangle({ fence: { open: "top", as: "stream" }, size: [40, 30], hLabel: "30 m", hLabelRight: "30 m", wLabel: "?" }),
        answer(["", num(40, { unit: "m" })]),
      ], "Zieh die beiden Seiten vom ganzen Zaun ab.", "100 m − 2 · 30 m = 40 m"),
      step("Ein Becken ist 25 m lang, 10 m breit und bis 2 m Tiefe mit Wasser gefüllt. Wie viel Wasser ist darin?", [
        rectangle({ basin: true, wLabel: "25 m", hLabel: "2 m", breadth: "10 m" }),
        answer(["", num(500, { unit: "m³" })]),
      ], "Länge · Breite · Tiefe.", "25 m · 10 m · 2 m = 500 m³"),
    ],
  },
  {
    name: "Sachskizze: Seiten verlängern und verkürzen",
    steps: [
      step("Ein quadratisches Beet hat die Seitenlänge a m. Eine Seite wird um 6 m länger, die andere um 1 m kürzer. Multipliziere aus.", [
        rectChange({ a: "a", b: "a", plusX: "6 m", minusY: "1 m", per: 0.45 }),
        answer(["(a + 6)(a − 1) = a² + ", num(5), "a − 6"]),
      ], "Jeder Summand der ersten Klammer mal jeden der zweiten.", "(a + 6)(a − 1) = a² − a + 6a − 6 = a² + 5a − 6", [line("Ausmultiplizieren und zusammenfassen.", ["(a + 6)(a − 1) = a² − a + 6a − 6", "= a² + 5a − 6"])]),
      step("Ein quadratisches Beet (Seite x m) wird an zwei Seiten um je 1 m breiter. Die Fläche wächst um 15 m². Wie lang war eine Seite?", [
        rectChange({ a: "x", b: "x", plusX: "1 m", plusY: "1 m", per: 3.6 / 7, area: "Zuwachs: 15 m²" }),
        answer(["x = ", num(7, { unit: "m" })]),
      ], "Der Zuwachs besteht aus zwei Streifen x · 1 und einem Eckquadrat 1 · 1.", "x + x + 1 = 15 → x = 7", [line("Der Zuwachs (schraffiert) sind zwei Streifen und das Eckquadrat.", ["x + x + 1 = 15", "2x = 14 → x = 7"])]),
    ],
  },
  {
    name: "Sachskizze: Kreis-Situationen (Rad, Manege, Turm, Riesenrad)",
    steps: [
      step("Das Rad (Durchmesser 35 cm) rollt eine Umdrehung weit. Wie lang ist der Weg?", [
        wheel({ d: "35 cm" }),
        answer(["Weg ≈ ", num(110, { unit: "cm", tolerance: 1 })]),
      ], "Eine Umdrehung = einmal der Umfang.", "u = π · 35 cm ≈ 110 cm", [line("Eine Umdrehung ist ein Umfang.", ["u = π · d = π · 35 cm ≈ 110 cm"], [wheel({ d: "35 cm", path: "≈ 110 cm" })])]),
      step("Die Manege im Zirkus hat den Radius 6,5 m. Wie lang ist ihr Rand?", [
        circleScene({ r: "6,5 m", edge: true, edgeLabel: "Rand", fill: "accent" }),
        answer(["Rand ≈ ", num(40.8, { unit: "m", decimal: true, tolerance: 0.1 })]),
      ], "Umfang = 2 · π · r.", "u = 2 · π · 6,5 m ≈ 40,8 m"),
      step("Vom Turm aus sieht man 5 km weit in alle Richtungen. Wie groß ist die Fläche, die man überblickt?", [
        circleScene({ center: "tower", dashed: true, fill: "accent", r: "5 km" }),
        answer(["A ≈ ", num(78.5, { unit: "km²", decimal: true, tolerance: 0.1 })]),
      ], "Fläche = π · r².", "A = π · (5 km)² ≈ 78,5 km²"),
      step("Das Riesenrad hat 40 m Durchmesser, seine Achse ist 22 m hoch. Wie hoch ist der höchste Punkt des Rads?", [
        ferrisWheel({ size: [40, 22], diameter: "40 m", axle: "22 m", top: "?", gondola: 50 }),
        answer(["", num(42, { unit: "m" })]),
      ], "Vom Boden bis zur Achse, dann noch ein Radius.", "22 m + 20 m = 42 m", [line("Achshöhe plus Radius.", ["r = 40 m : 2 = 20 m", "22 m + 20 m = 42 m"], [ferrisWheel({ size: [40, 22], diameter: "40 m", axle: "22 m", top: "42 m", gondola: 50 })])]),
    ],
  },
  {
    name: "Sachskizze: Scheibenwischer und Uhr (Bogenmaß)",
    steps: [
      step("Der Wischer ist 50 cm lang und dreht sich um x = 1,2 (Bogenmaß). Wie lang ist der Bogen seiner Spitze?", [
        fan({ r: "50 cm", arc: "?", from: 45, to: 45 + 68.75 }),
        answer(["b = ", num(60, { unit: "cm" })]),
      ], "Im Bogenmaß gilt b = r · x.", "b = 50 cm · 1,2 = 60 cm", [line("Bogenlänge = Radius · Winkel im Bogenmaß.", ["b = 50 cm · 1,2 = 60 cm"], [fan({ r: "50 cm", arc: "60 cm", from: 45, to: 45 + 68.75 })])]),
      step("Der Minutenzeiger einer Turmuhr ist 50 cm lang. Welchen Weg legt seine Spitze in 10 Minuten zurück?", [
        fan({ clock: true, from: 90, to: 30, r: "50 cm", arc: "?" }),
        answer(["≈ ", num(52.4, { unit: "cm", decimal: true, tolerance: 0.1 })]),
      ], "10 Minuten sind ein Sechstel der Runde.", "b = 2 · π · 50 cm : 6 ≈ 52,4 cm", [line("10 Minuten = 60° = ein Sechstel des Umfangs.", ["u = 2 · π · 50 cm ≈ 314,2 cm", "b = u : 6 ≈ 52,4 cm"], [fan({ clock: true, from: 90, to: 30, r: "50 cm", arc: "≈ 52,4 cm" })])]),
    ],
  },
  {
    name: "Sachskizze: Schatten und Segelkurs",
    steps: [
      step("Der Schatten eines Baums ist 12 m lang, die Sonnenstrahlen treffen unter 36° auf den Boden. Wie hoch ist der Baum?", [
        shadow({ object: "tree", height: "?", shadow: "12 m", angle: "36°" }),
        answer(["Höhe ≈ ", num(8.7, { unit: "m", decimal: true, tolerance: 0.1 })]),
      ], "Baum und Schatten sind die Katheten.", "h = 12 m · tan(36°) ≈ 8,7 m", [line("Der Baum liegt dem Winkel gegenüber, der Schatten am Winkel an – also Tangens.", ["tan(36°) = h : 12 m", "h = 12 m · tan(36°) ≈ 8,7 m"])]),
      step("Ein Boot segelt von A aus 3,5 km nach Südwesten bis B, dann 4,6 km nach Süden bis C. Wie weit ist C von A entfernt?", [
        course({ legs: [{ bearing: 225, len: 3.5, label: "3,5 km" }, { bearing: 180, len: 4.6, label: "4,6 km" }], names: ["A", "B", "C"] }),
        answer(["AC ≈ ", num(7.5, { unit: "km", decimal: true, tolerance: 0.1 })]),
      ], "Bei B knickt der Kurs um 45° ab – der Innenwinkel ist 135°.", "AC² = 3,5² + 4,6² − 2 · 3,5 · 4,6 · cos(135°) → AC ≈ 7,5 km", [
        line("Innenwinkel bei B: von Südwest nach Süd sind es 45° Knick, also 180° − 45° = 135°.", undefined, [course({ legs: [{ bearing: 225, len: 3.5, label: "3,5 km" }, { bearing: 180, len: 4.6, label: "4,6 km" }], names: ["A", "B", "C"], angles: [{ at: 1, label: "135°" }], direct: "≈ 7,5 km" })]),
        line("Kosinussatz im Dreieck ABC.", ["AC² = 3,5² + 4,6² − 2 · 3,5 · 4,6 · cos(135°) ≈ 56,2", "AC ≈ 7,5 km"]),
      ]),
    ],
  },
  {
    name: "Sachskizze: Brüche als Kreis",
    steps: [step("Ein Pfannkuchen wird in 4 gleiche Stücke geschnitten, 1 Stück wird gegessen. Welches Bild passt?", [{
      t: "choice", options: ["A", "B", "C", "D"], answer: [1],
      // echtes Pfannkuchen-Bild (Qwen), gegessene Stücke grau – Ablenker: 3 statt 1 gegessen, 3 bzw. 5 Stücke
      cards: [{ t: "share", shape: "circle", wholes: [{ look: "pfannkuchen", lookRest: true, parts: 4, segs: [{ n: 1 }] }] }, { t: "share", shape: "circle", wholes: [{ look: "pfannkuchen", lookRest: true, parts: 4, segs: [{ n: 3 }] }] }, { t: "share", shape: "circle", wholes: [{ look: "pfannkuchen", lookRest: true, parts: 3, segs: [{ n: 2 }] }] }, { t: "share", shape: "circle", wholes: [{ look: "pfannkuchen", lookRest: true, parts: 5, segs: [{ n: 4 }] }] }],
    }], "Zähle erst, in wie viele gleiche Stücke geteilt ist, dann die fehlenden.", "B: 4 gleiche Stücke, 1 fehlt.")],
  },
  {
    name: "Gefäße: Gefäß zum Graphen (Karten)",
    steps: [step("Vier Gefäße werden gleichmäßig mit Wasser gefüllt. Die Graphen zeigen die Füllhöhe h über der Zeit t. Ordne jedem Graphen sein Gefäß zu.", [
      fillGraphs(["funnel", "cylinder", "stack-wide", "vase"], ["Graph A", "Graph B", "Graph C", "Graph D"]),
      {
        t: "match", left: ["Graph A", "Graph B", "Graph C", "Graph D"], right: ["Gefäß 1", "Gefäß 2", "Gefäß 3", "Gefäß 4"], answer: [1, 0, 3, 2],
        rightCards: vesselCards(["cylinder", "funnel", "vase", "stack-wide"]),
      },
    ], "Wo das Gefäß schmal ist, steigt das Wasser schnell; wo es breit ist, langsam.", "A – Trichter, B – Zylinder, C – unten breit, oben schmal, D – bauchige Vase", [
      line("Wo das Gefäß schmal ist, steigt das Wasser schnell (steiler Graph); wo es breit ist, langsam (flacher Graph).", [
        "Graph A: erst steil, dann flach → unten schmal, oben breit → Gefäß 2",
        "Graph B: gerade → überall gleich breit → Gefäß 1",
        "Graph C: erst flach, dann steil → unten breit, oben schmal → Gefäß 4",
        "Graph D: steil, flach, steil → bauchige Vase → Gefäß 3",
      ], [vesselRow(["cylinder", "funnel", "vase", "stack-wide"], { fill: 0.5, names: ["Gefäß 1", "Gefäß 2", "Gefäß 3", "Gefäß 4"] })]),
    ])],
  },
  {
    name: "Gefäße: Auswahl",
    steps: [step("Welches Gefäß ist unten schmal und oben breit?", [{ t: "choice", options: ["A", "B", "C", "D"], answer: [0], cards: vesselCards(["funnel", "taper", "vase", "cylinder"]) }], "Vergleiche die Breite am Boden und am Rand.", "A: der Trichter wird nach oben breiter.")],
  },
  {
    name: "Gefäße: Glas mit Füllhöhe",
    steps: [step("Ein zylinderförmiges Trinkglas hat innen den Durchmesser 6 cm. Es enthält 200 ml Saft. Wie hoch steht der Saft?", [
      // maßstäblich: 6 cm breit, 9 cm hoch, Saft 7,1 cm
      vesselCard("cylinder", { w: 2.8, h: 4.2, fill: 7.1 / 9, labels: { d: "6 cm" }, level: "h = ?" }),
      answer(["h ≈ ", num(7.1, { unit: "cm", decimal: true, tolerance: 0.1 })]),
    ], "200 ml = 200 cm³; Volumen = Grundfläche · Höhe.", "h = 200 cm³ : (π · 3² cm²) ≈ 7,1 cm", [line("Grundfläche ausrechnen, dann Volumen durch Grundfläche teilen.", ["G = π · (3 cm)² ≈ 28,3 cm²", "h = 200 cm³ : 28,3 cm² ≈ 7,1 cm"], [vesselCard("cylinder", { w: 2.8, h: 4.2, fill: 7.1 / 9, labels: { d: "6 cm" }, level: "≈ 7,1 cm" })])])],
  },
  {
    name: "Sachskizze: Kerze, Feder, Becken",
    steps: [
      step("Eine Kerze ist 20 cm hoch und brennt pro Stunde 2,5 cm herunter. Wann ist sie abgebrannt?", [
        candle({ height: "20 cm", burn: "2,5 cm pro Stunde" }),
        answer(["nach ", num(8, { unit: "h" })]),
      ], "Wie oft passen 2,5 cm in 20 cm?", "20 cm : 2,5 cm = 8 → nach 8 Stunden"),
      step("Ohne Gewicht ist die Feder 10 cm lang. Jedes Gewichtsstück verlängert sie um 2 cm. Wie lang ist sie mit 3 Gewichtsstücken?", [
        springLoad({ weights: 3, length: "?" }),
        answer(["", num(16, { unit: "cm" })]),
      ], "Die Verlängerungen kommen zur Länge ohne Gewicht dazu.", "10 cm + 3 · 2 cm = 16 cm"),
      step("Oben fließen 30 l Wasser pro Minute in das Becken, unten 20 l pro Minute ab. Um wie viele Liter nimmt das Wasser pro Minute zu?", [
        tank({ inflow: "30 l/min", outflow: "20 l/min" }),
        answer(["", num(10, { unit: "l" })]),
      ], "Zufluss minus Abfluss.", "30 l − 20 l = 10 l pro Minute"),
    ],
  },
  {
    name: "Sachskizze: Wegskizze, Plan und Rechenbaum",
    steps: [
      step("Auf der Karte sind es 8,5 cm und 7,5 cm (1 cm auf der Karte ≙ 400 m). Wie lang ist der ganze Weg?", [
        route({ stops: ["Jugendherberge", "Campingplatz", "Aussichtsturm"], legs: ["8,5 cm", "7,5 cm"], scale: { len: 1, label: "1 cm ≙ 400 m" } }),
        answer(["", num(6400, { unit: "m" })]),
      ], "Erst die Kartenstrecken addieren, dann mit 400 m malnehmen.", "(8,5 + 7,5) · 400 m = 6400 m", [line("Rechenbaum: erst addieren, dann in Meter umrechnen.", ["8,5 cm + 7,5 cm = 16 cm", "16 · 400 m = 6400 m"], [calcTree({ label: "6400 m", kids: [{ label: "16 cm", kids: [{ label: "8,5 cm" }, { label: "7,5 cm" }] }, { label: "· 400" }] })])]),
      step("In welchem Planquadrat steht der Baum?", [
        planGrid({ cols: 5, rows: 4, objects: [{ cell: [2, 1], icon: "tree" }, { cell: [4, 3], icon: "flag" }, { cell: [1, 4], icon: "car" }] }),
        { t: "choice", options: ["A1", "B1", "B2", "D3"], answer: [1] },
      ], "Erst den Buchstaben oben, dann die Zahl links.", "Spalte B, Zeile 1 → B1"),
    ],
  },
  {
    name: "Sachskizze frei kombiniert: Trasse, Federpendel, Steigungswinkel",
    steps: [
      step("Ein 1,8 m hoher Lkw fährt die Straße hinauf. Passt er unter dem Rohr hindurch?", [
        TRASSE(),
        { t: "choice", options: ["ja", "nein"], answer: [0] },
      ], "Wie hoch hängt das Rohr über der Fahrbahn an dieser Stelle?", "3,1 m − 1,0 m = 2,1 m > 1,8 m → ja", [line("Rohr über der Fahrbahn: Höhe des Rohrs minus Anstieg der Straße.", ["3,1 m − 1,0 m = 2,1 m", "2,1 m > 1,8 m → der Lkw passt"], [TRASSE(true)])]),
      step("Die markierte Zeit ist genau eine Schwingung des Federpendels. Wie viele Schwingungen schafft es in 10 s?", [
        SPRING_OSC,
        answer(["", num(10)]),
      ], "Eine Schwingung dauert 1 s.", "10 s : 1 s = 10"),
      step("Das Steigungsdreieck hat die Breite 1 und die Höhe m. Welche Beziehung gilt für den Winkel α?", [
        SLOPE_ANGLE,
        { t: "choice", options: ["tan(α) = m", "sin(α) = m", "cos(α) = m"], answer: [0] },
      ], "Gegenkathete durch Ankathete.", "tan(α) = m : 1 = m"),
    ],
  },
  {
    name: "Geometrie-Skizzen mit figure: Dreieck, Vierecke, Kreis und Gerade",
    steps: [
      step("Welche Seiten schließen den Winkel bei A ein?", [TRIANGLE, { t: "choice", options: ["c und b", "c und a", "a und b"], answer: [0] }], "Welche Seiten gehen von A aus?", "Von A gehen c (nach B) und b (nach C) aus."),
      step("Welches Viereck hat vier gleich lange Seiten und keinen rechten Winkel?", [{ t: "choice", options: ["Parallelogramm", "Trapez", "Raute", "Drachenviereck"], answer: [2], cards: QUAD_CARDS }], "Vergleiche die Seitenlängen.", "Die Raute hat vier gleich lange Seiten."),
      step("Welche Skizze zeigt eine Tangente?", [{ t: "choice", options: ["A", "B", "C"], answer: [1], cards: CIRCLE_LINE_CARDS }], "Schneiden, berühren oder vorbeigehen?", "B: Die Gerade berührt den Kreis nur in einem Punkt."),
    ],
  },
  {
    // vessel.layers (P0 E3): Saftmischung in Schichten, Füllhöhen nur als Verhältnis (keine Skala, keine Literangaben im Bild)
    name: "Sachskizze: Messbecher mit drei Saftschichten (vessel.layers)",
    steps: [step("Lena mischt 1 1/2 l Apfelsaft, 1/8 l Orangensaft und 7/10 l Kirschsaft in einem Messbecher. Wie viel Saft ist es zusammen?", [
      { t: "sketch", width: 4, height: 4.2, items: [{ k: "vessel", at: [2, 0.3], h: 3.6, w: 2.2, shape: "cylinder", layers: [{ to: 1.5 / 2.6, label: "Apfel" }, { to: 1.625 / 2.6, label: "Orange", tone: "g2" }, { to: 2.325 / 2.6, label: "Kirsch", tone: "g3" }] }] },
      answer(["zusammen ", num(2.325, { unit: "l", decimal: true })]),
    ], "Bringe die Brüche auf einen gemeinsamen Nenner oder rechne mit Dezimalzahlen.", "1,5 l + 0,125 l + 0,7 l = 2,325 l")],
  },
  {
    // table.figs (P0 E4): Bildspalte – je Tabellenzeile eine kleine Zeichnung des Vierecks (ohne Achsen), am Handy schmaler
    name: "Bildspalte: Viereck je Tabellenzeile (table.figs)",
    steps: [step("Wie viele Symmetrieachsen hat das Viereck?", [{
      t: "table", head: [["Viereck"], ["Symmetrieachsen"]], figs: [QUAD_CARDS[2], QUAD_CARDS[3], QUAD_CARDS[0]],
      rows: [[["Raute (kein Quadrat)"], [num(2)]], [["Drachenviereck"], [num(1)]], [["Parallelogramm"], [num(0)]]],
    }], "Stell dir vor, du faltest das Viereck. Passen beide Hälften genau aufeinander?", "Raute: 2 (die Diagonalen) · Drachenviereck: 1 · Parallelogramm: 0")],
  },
];
