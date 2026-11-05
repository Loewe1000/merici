// Handgebaute Beispiele für die neuen Formate Klasse 8–10 (Welle 2) – Entwickler-Vorschau (#/dev, Abschnitt
// „Neue Formate 8–10“) und Selbsttest. Eigene Aufgaben, keine Schulbuch-Aufgaben. Reine Daten.
import type { Content, CurveGap, FracInline, Inline, NumberGap, Pt, Step, TermGap, TreeBranch } from "@app/src/content";
import { lgsTex, rightTriangle, interceptFigure } from "../content/helpers";
import { box3 } from "../content/vec";
import { buildOpChain, backwardText, chainValues } from "@app/src/content/blocks/util-opchain";
import { createRng } from "@app/src/content/rng";
import type { SampleSpec } from "./devSamples";

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });
const frac = (n: number | NumberGap, d: number | NumberGap, reduce?: "remark" | "error"): FracInline => ({ frac: reduce ? { num: n, den: d, reduce } : { num: n, den: d } });
const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });

// ---------------------------------------------------------------------------
// Rundungsvorgabe

const circumference = 2 * Math.PI * 3.7; // 23,2477…
const area = Math.PI * 3.7 ** 2; // 43,0084…

const ROUNDING: SampleSpec = {
  name: "Rundung: Kreis mit dem Taschenrechner",
  steps: [step(
    "Ein runder Tisch hat den Radius 3,7 dm. Berechne Umfang und Flächeninhalt.",
    [
      { t: "text", parts: ["Umfang u ≈ ", num(circumference, { decimal: true, round: 2, unit: "dm", mistakes: [{ value: Number((Math.PI * 3.7).toFixed(2)), message: "Das ist nur π · r – der Umfang ist 2 · π · r.", code: "kreis.halber-umfang" }] })] },
      { t: "text", parts: ["Flächeninhalt A ≈ ", num(area, { decimal: true, round: 0, unit: "dm²" })] },
    ],
    "u = 2 · π · r und A = π · r². Tippe erst alles in den Taschenrechner, runde erst am Ende.",
    "u = 2 · π · 3,7 dm ≈ 23,25 dm; A = π · 3,7² dm² ≈ 43 dm²",
  )],
};

// ---------------------------------------------------------------------------
// Formel-Gruppen: Bruch, Wurzel, Zehnerpotenz, π-Vielfache

const FORMULA_GROUPS: SampleSpec = {
  name: "Formel: Bruch, Wurzel, Zehnerpotenz",
  steps: [
    step("Gib die Steigung der Geraden durch A(−2 | 5) und B(6 | −1) als Bruch an.", [
      { t: "math", tex: "m = \\frac{\\slot{0}}{\\slot{1}}", slots: [num(-3, { signed: true }), num(4, { signed: true })], groups: [{ kind: "frac", num: 0, den: 1, value: [-3, 4], reduce: "remark" }] },
    ], "Steigung = Höhenunterschied geteilt durch Längenunterschied.", "m = (−1 − 5) : (6 − (−2)) = −6/8 = −3/4"),
    step("Zieh die Wurzeln teilweise.", [
      { t: "math", tex: "\\sqrt{72} = \\slot{0}\\sqrt{\\slot{1}}", slots: [num(6), num(2)], groups: [{ kind: "root", coef: 0, rad: 1, value: [6, 2], simplify: "remark" }] },
      { t: "math", tex: "\\sqrt[3]{54} = \\slot{0}\\sqrt[3]{\\slot{1}}", slots: [num(3), num(2)], groups: [{ kind: "root", coef: 0, rad: 1, n: 3, value: [3, 2], simplify: "remark" }] },
    ], "Suche die größte Quadratzahl (bzw. Kubikzahl), die im Radikanden steckt.", "√72 = √(36 · 2) = 6√2; ∛54 = ∛(27 · 2) = 3∛2"),
    step("Schreibe in wissenschaftlicher Schreibweise und als Vielfaches von π.", [
      { t: "math", tex: "0{,}00042 = \\slot{0} \\cdot 10^{\\slot{1}}", slots: [num(4.2, { decimal: true }), num(-4, { signed: true })], groups: [{ kind: "sci", mant: 0, exp: 1, value: 0.00042 }] },
      { t: "math", tex: "150^\\circ = \\frac{\\slot{0}}{\\slot{1}}\\,\\pi", slots: [num(5), num(6)], groups: [{ kind: "frac", num: 0, den: 1, value: [5, 6], reduce: "remark" }] },
    ], "Vor dem Komma steht genau eine Ziffer von 1 bis 9. 180° entsprechen π.", "0,00042 = 4,2 · 10⁻⁴; 150° = 150/180 · π = 5/6 π"),
  ],
};

// ---------------------------------------------------------------------------
// Funktionsgraphen als Anzeige, mit Lücken

const GRAPHS: SampleSpec = {
  name: "Graphen: Parabel, Exponential, Sinus",
  steps: [
    step("Lies den Scheitelpunkt der Parabel ab.", [
      { t: "coord", xMin: -2, xMax: 6, yMin: -4, yMax: 5, graphs: [{ fn: "0.5*(x-2)^2-3", label: "f" }] },
      { t: "text", parts: ["S( ", num(2), " | ", num(-3, { signed: true }), " )"] },
    ], "Der Scheitel ist der tiefste Punkt der Parabel.", "S(2 | −3)"),
    step("Die Kurve nähert sich einer waagerechten Linie. Gib ihre Gleichung an und lies den Wert bei x = 0 ab.", [
      { t: "coord", xMin: -3, xMax: 4, yMin: -1, yMax: 8, graphs: [{ fn: "3*0.5^x+1", label: "g" }], hlines: [{ y: 1 }] },
      { t: "text", parts: ["Asymptote: y = ", num(1), "    g(0) = ", num(4)] },
    ], "Schau, wo die Kurve für große x hinläuft.", "y = 1; g(0) = 3 + 1 = 4"),
    step("Wie oft nimmt die Sinusfunktion zwischen 0 und 2π den Wert 0,5 an?", [
      { t: "coord", xMin: 0, xMax: 2 * Math.PI, xStep: Math.PI / 4, xPi: 4, yMin: -1.5, yMax: 1.5, yStep: 0.5, graphs: [{ fn: "sin(x)", label: "sin" }], hlines: [{ y: 0.5, color: "coral" }] },
      { t: "text", parts: [num(2), " Mal"] },
    ], "Zähle die Schnittpunkte mit der Koralle-Linie.", "zweimal (bei π/6 und 5π/6)"),
  ],
};

const SLOPE: SampleSpec = {
  name: "Steigungsdreieck mit Lücken",
  steps: [step("Trage die Länge der senkrechten Kathete ein und gib die Steigung an.", [
    { t: "coord", xMin: -1, xMax: 7, yMin: -1, yMax: 6, graphs: [{ fn: "0.5*x+1", label: "f" }], slopes: [{ at: [1, 1.5], dx: 4, dy: 2, dxLabel: "4", dyLabel: num(2) }] },
    { t: "text", parts: ["m = ", num(0.5, { decimal: true, mistakes: [{ value: 2, message: "Umgekehrt: senkrecht geteilt durch waagerecht.", code: "steigung.kehrwert" }] })] },
  ], "Steigung = senkrechte Kathete : waagerechte Kathete.", "m = 2 : 4 = 0,5")],
};

// ---------------------------------------------------------------------------
// Graph durch Ziehen

const line: CurveGap = { gap: "curve", kind: "line", label: "f", answer: { m: -0.5, b: 3 } };
const parabola: CurveGap = { gap: "curve", kind: "parabola", label: "p", answer: { a: -1, d: 1, e: 4 } };
const expCurve: CurveGap = { gap: "curve", kind: "exp", label: "h", answer: { a: 2, b: 2, c: -1 } };
const sinCurve: CurveGap = { gap: "curve", kind: "sin", label: "s", answer: { a: 2, b: Math.PI / 2, d: 0, e: 1 } };

/** Punktwolke um y = 0,5x + 1 (feste Abweichungen) */
const cloud: Pt[] = [[1, 1.2], [2, 2.4], [3, 2.1], [4, 3.4], [5, 3.2], [6, 4.4], [7, 4.2], [8, 5.3], [9, 5.4]];
const fit: CurveGap = { gap: "curve", kind: "line", answer: { m: 0.5, b: 1 }, band: { at: [1, 9], tol: 0.75 }, snap: 0.5 };

const DRAW_LINE: SampleSpec = {
  name: "Graph ziehen: Gerade",
  steps: [step("Zeichne den Graphen von f(x) = −½x + 3.", [{ t: "coord", xMin: -2, xMax: 8, yMin: -2, yMax: 6, draw: [line] }],
    "Beginne am y-Achsenabschnitt; geh 2 nach rechts und 1 nach unten.", "Die Gerade geht durch (0 | 3) und (2 | 2).")],
};
const DRAW_PARABOLA: SampleSpec = {
  name: "Graph ziehen: Parabel",
  steps: [step("Zeichne die Parabel p(x) = −(x − 1)² + 4.", [{ t: "coord", xMin: -3, xMax: 5, yMin: -3, yMax: 6, draw: [parabola] }],
    "Aus der Scheitelpunktform liest du den Scheitel ab; das Minus vorn heißt: nach unten geöffnet.", "Scheitel (1 | 4), eine Einheit weiter rechts liegt der Punkt (2 | 3).")],
};
const DRAW_EXP: SampleSpec = {
  name: "Graph ziehen: Exponentialkurve",
  steps: [step("Skizziere h(x) = 2 · 2ˣ − 1: Setz A auf der y-Achse, B bei x = 1 und schiebe die Asymptote.", [{ t: "coord", xMin: -3, xMax: 3, yMin: -2, yMax: 8, draw: [expCurve] }],
    "Die Asymptote liegt bei y = c; h(0) = a + c.", "Asymptote y = −1, A(0 | 1), B(1 | 3).")],
};
const DRAW_EXP_FINE: SampleSpec = {
  name: "Graph ziehen: Exponentialkurve mit halben Schritten",
  steps: [step("Skizziere k(x) = 3 · 1,5ˣ.", [{ t: "coord", xMin: -3, xMax: 3, yMin: -1, yMax: 11, draw: [{ gap: "curve", kind: "exp", label: "k", answer: { a: 3, b: 1.5, c: 0 }, snapY: 0.5 }] }],
    "k(0) = 3; bei x = 1 ist der Wert 1,5-mal so groß.", "A(0 | 3), B(1 | 4,5), Asymptote y = 0.")],
};
const DRAW_SIN: SampleSpec = {
  name: "Graph ziehen: Sinuskurve",
  steps: [step("Zeichne s(x) = 2 · sin(π/2 · x) + 1.", [{ t: "coord", xMin: -1, xMax: 8, yMin: -2, yMax: 4, draw: [sinCurve] }],
    "Die Mittellinie liegt bei y = 1, die Amplitude ist 2, die Periode 4.", "N(0 | 1) auf der Mittellinie, Hochpunkt H(1 | 3).")],
};
const DRAW_FIT: SampleSpec = {
  name: "Graph ziehen: Ausgleichsgerade",
  steps: [step("Leg eine Ausgleichsgerade durch die Punktwolke.", [{ t: "coord", xMin: 0, xMax: 10, yMin: 0, yMax: 7, dots: cloud, draw: [fit] }],
    "Etwa gleich viele Punkte sollen über und unter der Geraden liegen.", "Zum Beispiel die Gerade durch (0 | 1) und (8 | 5).")],
};

// ---------------------------------------------------------------------------
// Lösungsmengen

const SOLSETS: SampleSpec = {
  name: "Lösungsmenge: Zahlen, leer, Zahlenpaar",
  steps: [
    step("Löse die Gleichung x² = 49.", [{ t: "solset", answer: [-7, 7] }],
      "Welche Zahlen ergeben quadriert 49? Denk an beide Vorzeichen.", "x = 7 oder x = −7, also L = {−7; 7}"),
    step("Löse die Gleichung x² + 4 = 0.", [{ t: "solset", answer: [] }],
      "Kann ein Quadrat negativ sein?", "x² = −4 hat keine Lösung: L = { }"),
    step("Löse das Gleichungssystem: y = 2x − 3 und y = −x + 3.", [{ t: "solset", answer: [[2, 1]], pairs: true, allLabel: "unendlich viele" }],
      "Setze die rechten Seiten gleich.", "2x − 3 = −x + 3 → x = 2, y = 1: L = {(2 | 1)}"),
  ],
};

// ---------------------------------------------------------------------------
// Baumdiagramm (Beutel mit 3 roten und 2 blauen Kugeln, zweimal ziehen mit Zurücklegen)

const leafFrac = (n: number, d: number): Inline[] => [frac(n, d)];
const tree = (gaps: boolean): TreeBranch[] => {
  const second = (first: string): TreeBranch[] => [
    { label: ["rot"], p: [frac(3, 5)], end: first === "rot" ? (gaps ? [frac(num(9), num(25), "remark")] : leafFrac(9, 25)) : leafFrac(6, 25) },
    { label: ["blau"], p: gaps && first === "rot" ? [frac(num(2), num(5), "remark")] : [frac(2, 5)], end: first === "rot" ? leafFrac(6, 25) : leafFrac(4, 25) },
  ];
  return [
    { label: ["rot"], p: [frac(3, 5)], children: second("rot") },
    { label: ["blau"], p: gaps ? [frac(num(2), num(5), "remark")] : [frac(2, 5)], children: second("blau") },
  ];
};

const TREE: SampleSpec = {
  name: "Baumdiagramm mit Lücken und Pfaden",
  intro: [{ t: "text", parts: ["Im Beutel liegen 3 rote und 2 blaue Kugeln. Es wird zweimal mit Zurücklegen gezogen."] }],
  steps: [
    step("Ergänze die fehlenden Wahrscheinlichkeiten.", [{ t: "tree", children: tree(true), endHead: "P(Pfad)" }],
      "An jeder Verzweigung ergeben die Äste zusammen 1. Entlang eines Pfades wird multipliziert.", "1 − 3/5 = 2/5; 3/5 · 3/5 = 9/25"),
    step("Welche Pfade gehören zum Ereignis „genau eine rote Kugel“?", [{ t: "tree", children: tree(false), endHead: "P(Pfad)", pick: { answer: [1, 2] } }],
      "Genau eine rote: einmal rot und einmal blau – in beliebiger Reihenfolge.", "rot – blau und blau – rot"),
  ],
};

// ---------------------------------------------------------------------------
// Vierfeldertafel (Umfrage unter 200 Personen)

const FOURFOLD: SampleSpec = {
  name: "Vierfeldertafel ergänzen",
  intro: [{ t: "text", parts: ["Bei einer Umfrage im Sportverein wurden 200 Personen befragt, ob sie eine Brille tragen."] }],
  steps: [
    step("Ergänze die Vierfeldertafel.", [{
      t: "fourfold", colHeads: ["Brille", "keine Brille"], rowHeads: ["Kind", "Erwachsen"],
      cells: [
        [["30"], [num(70)], ["100"]],
        [[num(55)], ["45"], [num(100)]],
        [[num(85)], ["115"], ["200"]],
      ],
    }], "In jeder Zeile und Spalte ergeben die beiden Felder zusammen die Summe.", "70 = 100 − 30; 55 = 85 − 30; 100 = 55 + 45; 85 = 30 + 55"),
    step("Trage die relativen Häufigkeiten als Dezimalzahl ein.", [{
      t: "fourfold", colHeads: ["Brille", "keine Brille"], rowHeads: ["Kind", "Erwachsen"], total: 200,
      cells: [
        [[num(0.15, { decimal: true })], ["0,35"], ["0,5"]],
        [["0,275"], [num(0.225, { decimal: true })], ["0,5"]],
        [[num(0.425, { decimal: true })], ["0,575"], ["1"]],
      ],
    }], "Teile jede Anzahl durch die Gesamtzahl 200.", "30 : 200 = 0,15; 45 : 200 = 0,225; 85 : 200 = 0,425"),
  ],
};

// ---------------------------------------------------------------------------
// Regressionsergebnis eintragen (Regression im eigenen Werkzeug, z. B. GeoGebra)

const years = [0, 1, 2, 3, 4, 5];
const counts = [52, 61, 70, 83, 95, 111];
/** Exponentialregression wie in GeoGebra (Ausgleich über ln y) */
const expFit = (() => {
  const n = years.length;
  const ly = counts.map(Math.log);
  const mx = years.reduce((a, b) => a + b, 0) / n, my = ly.reduce((a, b) => a + b, 0) / n;
  const sxy = years.reduce((s, x, i) => s + (x - mx) * (ly[i] - my), 0), sxx = years.reduce((s, x) => s + (x - mx) ** 2, 0);
  const k = sxy / sxx;
  return { a: Math.exp(my - k * mx), b: Math.exp(k) };
})();

const REGRESSION: SampleSpec = {
  name: "Regressionsergebnis eintragen",
  intro: [
    { t: "text", parts: ["Die Zahl der Mitglieder eines Schachklubs, x = Jahre seit der Gründung:"] },
    { t: "table", head: [["x"], ...years.map((x) => [String(x)] as Inline[])], rows: [[["Mitglieder"], ...counts.map((c) => [String(c)] as Inline[])]], rowHeads: true, copy: true },
  ],
  steps: [step(
    "Bestimme mit GeoGebra eine Exponentialfunktion f(x) = a · bˣ, die zu den Daten passt, und trage a und b ein (auf zwei Nachkommastellen gerundet).",
    [{ t: "math", tex: "f(x) = \\slot{0} \\cdot \\left(\\slot{1}\\right)^{x}", slots: [num(expFit.a, { decimal: true, round: 2, roundSlack: 1, paste: true, role: "a" }), num(expFit.b, { decimal: true, round: 2, roundSlack: 1, paste: true, role: "b" })] }],
    "In GeoGebra: Punkte eingeben und markieren, dann ⋯ → Regression → Typ „exponentiell“ wählen (Form a · bˣ). Das Ergebnis kannst du kopieren und mit „Einfügen“ übernehmen.",
    `f(x) ≈ ${expFit.a.toFixed(2).replace(".", ",")} · ${expFit.b.toFixed(2).replace(".", ",")}ˣ`,
  )],
};

// ---------------------------------------------------------------------------
// Welle 2b: Termformen, Körper, Helfer, Grafik-Kärtchen, Regler, Einheitskreis, Lösungsmenge als Gerade

const term = (answer: string, extra: Partial<TermGap> = {}): TermGap => ({ gap: "term", answer, ...extra });

const TERM_FORMS: SampleSpec = {
  name: "Termformen: ausklammern, binomisch, Scheitel, Potenzen",
  steps: [
    step("Klammere so weit wie möglich aus.", [{ t: "text", parts: ["12ab + 18a² = ", term("6a(2b + 3a)", { form: "factored", vars: ["a", "b"] })] }],
      "Suche den größten gemeinsamen Faktor aus Zahl und Variablen.", "12ab + 18a² = 6a(2b + 3a)"),
    step("Schreib als Produkt (binomische Formel).", [{ t: "text", parts: ["x² − 10x + 25 = ", term("(x-5)^2", { form: "binomial" })] }],
      "Welche Quadratzahlen stehen außen? Passt das doppelte Produkt in die Mitte?", "x² − 10x + 25 = (x − 5)²"),
    step("Bring in die Scheitelpunktform.", [{ t: "text", parts: ["f(x) = x² − 6x + 11 = ", term("(x-3)^2+2", { form: "vertex" })] }],
      "Quadratische Ergänzung: halbiere −6, quadriere und ergänze.", "x² − 6x + 9 + 2 = (x − 3)² + 2"),
    step("Fasse zusammen (Potenzen mit der Taste xⁿ).", [{ t: "text", parts: ["2a³ · 3a⁴ = ", term("6a^7", { form: "combined", powers: true, maxTerms: 1, mistakes: [{ term: "6a^12", message: "Bei gleicher Basis werden die Exponenten addiert, nicht multipliziert.", code: "potenz.exponenten-multipliziert" }] })] }],
      "Gleiche Basis: Exponenten addieren.", "2 · 3 · a³⁺⁴ = 6a⁷"),
  ],
};

const SOLIDS: SampleSpec = {
  name: "Körper im Schrägbild",
  steps: [
    step("Berechne das Volumen des Zylinders (Taschenrechner).", [
      { t: "figure", width: 28, height: 11, items: [
        { k: "solid", shape: "cylinder", at: [4, 9], r: 3, h: 6, labels: { r: "r = 3 cm", h: "h = 6 cm" }, show: ["r"] },
        { k: "solid", shape: "cone", at: [16, 9], r: 2.5, h: 6, labels: { r: "r", s: "s", h: "h" }, show: ["triangle"] },
        { k: "solid", shape: "sphere", at: [24.5, 6], r: 2.2, labels: { r: "r" }, show: ["r"] },
      ] },
      { t: "text", parts: ["V ≈ ", num(Math.PI * 9 * 6, { decimal: true, round: 1, unit: "cm³" })] },
    ], "V = π · r² · h", "V = π · 3² · 6 cm³ ≈ 169,6 cm³"),
    step("Zusammengesetzt: Prisma, Pyramide und ein Silo aus Zylinder mit Halbkugel. Wie viele Kanten hat die Pyramide?", [
      { t: "figure", width: 24, height: 12, items: [
        { k: "solid", shape: "prism", at: [1, 10], base: [[0, 0], [4, 0], [2, 3]], h: 5, labels: { a: "a", h: "h" } },
        { k: "solid", shape: "pyramid", at: [8, 10], base: [[0, 0], [4, 0], [4, 4], [0, 4]], h: 6, show: ["h", "s"], labels: { h: "h", hs: "hₛ" } },
        { k: "solid", shape: "cylinder", at: [20, 10], r: 2, h: 5, top: "hidden" },
        { k: "solid", shape: "hemisphere", at: [20, 5], r: 2 },
      ] },
      { t: "text", parts: ["Die Pyramide hat ", num(8), " Kanten."] },
    ], "Zähle die Kanten der Grundfläche und die Seitenkanten zur Spitze.", "4 Grundkanten + 4 Seitenkanten = 8"),
  ],
};

const HELPERS: SampleSpec = {
  name: "Helfer: LGS-Kette, Dreieck nach Rolle, Strahlensatz",
  steps: [
    step("Additionsverfahren: Ergänze die Zeile III.", [
      lgsTex([
        { name: "I", l: "2x + y", r: 7 },
        { name: "II", l: "x - y", r: 2 },
        { name: "III", l: { gap: "term", answer: "3x", form: "combined" }, r: num(9), how: "I + II" },
      ]),
    ], "Addiere die linken und die rechten Seiten.", "(2x + y) + (x − y) = 3x; 7 + 2 = 9"),
    step("Welche Seite ist die Gegenkathete von α?", [
      rightTriangle({ a: 6, b: 9, rotate: 25, angle: { at: "A", label: "α" }, sides: { a: "a", b: "b", c: "c" } }),
      { t: "choice", options: ["a", "b", "c"], answer: [0] },
    ], "Die Gegenkathete liegt dem Winkel gegenüber.", "a liegt α gegenüber."),
    step("Berechne x mit dem Strahlensatz.", [
      interceptFigure({ kind: "V", za: 4, zaa: 10, zb: 3, labels: { za: "4", aa: "6", zb: "3", bb: "x" } }),
      { t: "text", parts: ["x = ", num(4.5, { decimal: true })] },
    ], "ZA : AA′ = ZB : BB′", "4 : 6 = 3 : x → x = 4,5"),
  ],
};

const coordCard = (fn: string): Content => ({ t: "coord", xMin: -3, xMax: 3, yMin: -2, yMax: 4, graphs: [{ fn }] });

const CARDS: SampleSpec = {
  name: "Grafik-Kärtchen: Graph wählen und zuordnen",
  steps: [
    step("Welcher Graph gehört zu f(x) = −x² + 3?", [{ t: "choice", options: ["A", "B", "C", "D"], answer: [2], cards: [coordCard("x^2+3"), coordCard("-(x-1)^2+3"), coordCard("-x^2+3"), coordCard("-x^2")] }],
      "Scheitel und Öffnung ablesen.", "C: Scheitel (0 | 3), nach unten geöffnet."),
    step("Ordne die Graphen zu.", [{ t: "match", left: ["f(x) = 2x", "g(x) = 0,5x + 1", "h(x) = −x"], right: ["1", "2", "3"], answer: [1, 2, 0], rightCards: [coordCard("-x"), coordCard("2*x"), coordCard("0.5*x+1")] }],
      "Achte auf Steigung und y-Achsenabschnitt.", "f → 2, g → 3, h → 1"),
  ],
};

const VENN: SampleSpec = {
  name: "Mengendiagramm: Zahlen in Zahlbereiche ziehen",
  steps: [
    step("Ziehe jede Zahl in den kleinsten Bereich, in dem sie liegt.", [{
      t: "match", layout: "nested", left: ["7", "−3", "$\\frac{2}{5}$", "$0{,}\\overline{3}$", "$\\sqrt{9}$", "$\\pi$", "$-\\sqrt{4}$"],
      right: ["ℕ", "ℤ", "ℚ", "ℝ"], rightLabels: ["natürliche Zahlen ℕ", "ganze Zahlen ℤ", "rationale Zahlen ℚ", "reelle Zahlen ℝ"], answer: [0, 1, 2, 2, 0, 3, 1],
      mistakes: [{ left: 4, right: 3, message: "√9 = 3 ist eine natürliche Zahl, also liegt sie schon in ℕ." }, { left: 3, right: 3, message: "0,3̅ = 1/3 ist rational und liegt in ℚ." }, { left: 1, right: 0, message: "−3 ist negativ und liegt nicht in ℕ." }],
    }],
      "Rechne Wurzeln und Brüche erst aus.", "ℕ: 7, √9 · ℤ: −3, −√4 · ℚ: 2/5, 0,3̅ · ℝ: π"),
  ],
};

const SLIDER: SampleSpec = {
  name: "Parameter-Regler ohne Zahl",
  steps: [step("Stell den Regler a so ein, dass die Parabel y = a · x² durch den Punkt P geht.", [
    { t: "coord", xMin: -4, xMax: 4, yMin: -2, yMax: 6, points: [{ at: [2, 2], label: "P" }], sliders: [{ gap: "slider", fn: "p*x^2", min: -2, max: 2, step: 0.25, start: 1, answer: 0.5, label: "a" }] },
  ], "Bei x = 2 soll der Wert 2 herauskommen.", "a · 2² = 2 → a = 0,5")],
};

const UNIT_CIRCLE: SampleSpec = {
  name: "Einheitskreis: Punkt ziehen",
  steps: [
    step("Zieh P auf dem Einheitskreis zum Winkel α = 150°.", [{ t: "unitcircle", point: { gap: "unitpoint", answer: 150 }, show: ["cos", "sin"] }],
      "150° liegt im 2. Quadranten, 30° vor 180°.", "P liegt links oben; cos(α) < 0, sin(α) > 0."),
    step("Lies ab: Wie groß ist sin(α) ungefähr?", [{ t: "unitcircle", angle: 30, show: ["sin", "cos"] }, { t: "text", parts: ["sin(α) ≈ ", num(0.5, { decimal: true, tolerance: 0.05 })] }],
      "Die Länge der Koralle-Strecke ist sin(α).", "sin(30°) = 0,5"),
  ],
};

/** coord.angles / coord.rights (P0 E1): Steigungswinkel α der Tangente zur x-Achse, rechter Winkel Tangente–Normale – ohne Werte */
const TANGENT_ANGLE: SampleSpec = {
  name: "Koordinatensystem: Winkelbogen und rechter Winkel (Tangente, Normale)",
  steps: [
    step("Die Tangente t berührt den Graphen von f in B(2 | 1). Wie groß ist ihr Steigungswinkel α?", [
      {
        t: "coord", xMin: -1, xMax: 6, yMin: -1, yMax: 5,
        graphs: [{ fn: "0.25*x^2", label: "f" }, { fn: "x-1", label: "t", color: "g2" }, { fn: "3-x", label: "n", color: "aux", dashed: true }],
        points: [{ at: [2, 1], label: "B" }],
        angles: [{ at: [1, 0], a: [3, 0], b: [2, 1], label: "α" }],
        rights: [{ at: [2, 1], a: [1, 2], b: [1, 0] }],
      },
      { t: "text", parts: ["Die Tangente hat die Steigung m = 1, also α = ", num(45, { unit: "°" })] },
    ], "tan(α) = m.", "tan(α) = 1 → α = 45°. Die Normale n steht senkrecht auf t (rechter Winkel bei B)."),
  ],
};

/** unitcircle.lines / points / quadrants (P0 E2): waagerechte Hilfslinie auf Höhe sin α, Schnittpunkte unmarkiert; mehrere Punkte */
const UNIT_LINES: SampleSpec = {
  name: "Einheitskreis: Hilfslinie auf Höhe sin(α) und mehrere Punkte",
  steps: [
    step("Für welche Winkel zwischen 0° und 180° gilt sin(α) = 0,5?", [
      { t: "unitcircle", lines: [{ y: 0.5, label: "y = 0,5" }] },
      { t: "text", parts: ["α₁ = ", num(30, { unit: "°" }), " und α₂ = ", num(150, { unit: "°" })] },
    ], "Wo schneidet die waagerechte Linie den Kreis?", "sin(30°) = sin(150°) = 0,5"),
    step("Welches Vorzeichen hat cos(α) bei den Punkten P₁ bis P₃?", [
      { t: "unitcircle", quadrants: true, points: [{ angle: 40, label: "P₁" }, { angle: 160, label: "P₂", color: "g2" }, { angle: 250, label: "P₃", color: "g3" }] },
      { t: "text", parts: ["P₁: ", { gap: "select", options: ["+", "−"], answer: 0 }, "  P₂: ", { gap: "select", options: ["+", "−"], answer: 1 }, "  P₃: ", { gap: "select", options: ["+", "−"], answer: 1 }] },
    ], "cos(α) ist die x-Koordinate des Punktes.", "P₁ liegt rechts (I), P₂ und P₃ links (II, III)."),
  ],
};

const SOLSET_LINE: SampleSpec = {
  name: "Lösungsmenge: unendlich viele (Gerade)",
  steps: [step("Löse das Gleichungssystem: y = 2x − 3 und 4x − 2y = 6.", [{ t: "solset", answer: { m: 2, b: -3 }, pairs: true, lineForm: true }],
    "Setz y aus der ersten Gleichung in die zweite ein – was bleibt übrig?", "4x − 2(2x − 3) = 6 ist immer wahr: L = {(x | y) | y = 2x − 3}")],
};

// ---------------------------------------------------------------------------
// Umformungskette (Klasse 7–9): Stufe 1 wählen, Stufe 2 Befehl tippen, Stufe 3 Befehl und Zeile tippen

const EQ_CHAIN: SampleSpec = {
  name: "Umformungskette: wählen, Befehl tippen, Zeile tippen",
  steps: [
    step("Löse die Gleichung.", [{ t: "eqchain", start: "3(x − 2) = x + 4", input: "choose" }],
      "Löse zuerst die Klammer auf. Bringe dann die x-Glieder auf eine Seite.", "3x − 6 = x + 4 → 2x − 6 = 4 → 2x = 10 → x = 5"),
    step("Löse die Gleichung.", [{ t: "eqchain", start: "(x + 5) · 3 = 24", input: "op" }],
      "Rechne rückwärts: Mache das Malnehmen zuerst rückgängig.", "x + 5 = 8 → x = 3"),
    step("Löse die Gleichung.", [{ t: "eqchain", start: "12 − 2x = 3x + 2", input: "line" }],
      "Bringe die x-Glieder auf eine Seite und die Zahlen auf die andere.", "12 = 5x + 2 → 10 = 5x → 2 = x"),
  ],
};

// ---------------------------------------------------------------------------
// Rechenkette (Rückwärtsrechnen): leicht Umkehrungen vorgegeben, mittel Kärtchen wählen/ziehen, schwer Umkehrung tippen; Kette mit drei Rechnungen

const chainStep = (stage: 1 | 2 | 3, ops: { op: "+" | "−" | "·" | ":"; n: number }[], sol: number, eq: string) => step(
  `Löse ${eq} durch Rückwärtsrechnen. Ergänze die Rechenkette.`,
  [buildOpChain(ops, sol, "x", stage, createRng(7 + stage))],
  "Rechne von rechts nach links. Die letzte Rechnung kehrst du zuerst um.",
  `Regel: Rückwärts kehrst du jede Rechnung um, von der letzten zur ersten. ${backwardText(ops, chainValues(ops, sol))}.`,
);

const OP_CHAIN: SampleSpec = {
  name: "Rechenkette: Umkehrungen vorgegeben, wählen/ziehen, tippen; drei Rechnungen",
  steps: [
    chainStep(1, [{ op: "·", n: 7 }, { op: "+", n: 16 }], 8, "7x + 16 = 72"),
    chainStep(2, [{ op: "·", n: 7 }, { op: "+", n: 16 }], 8, "7x + 16 = 72"),
    chainStep(3, [{ op: "·", n: 7 }, { op: "+", n: 16 }], 8, "7x + 16 = 72"),
    chainStep(3, [{ op: "+", n: 7 }, { op: "·", n: 6 }, { op: "−", n: 5 }], -2, "(x + 7) · 6 − 5 = 25"),
  ],
};

const CONDITIONAL: SampleSpec = {
  name: "Bedingter Schritt (nur nach „falsch“)",
  steps: [
    { instruction: "Lea rechnet: 3(x + 2) = 3x + 2. Stimmt das?", content: [{ t: "choice", options: ["richtig", "falsch"], answer: [1] }], hint: "Multipliziere jedes Glied in der Klammer.", explanation: "3(x + 2) = 3x + 6 – die 2 wurde nicht mit 3 multipliziert." },
    { instruction: "Korrigiere die rechte Seite.", showIf: { step: 0, equals: [1] }, content: [{ t: "text", parts: ["3(x + 2) = ", { gap: "term", answer: "3x+6", form: "expanded" }] }], hint: "3 · x und 3 · 2.", explanation: "3x + 6" },
    { instruction: "Setz x = 1 ein: Welchen Wert hat 3(x + 2)?", content: [{ t: "text", parts: [num(9)] }], hint: "Erst die Klammer, dann mal 3.", explanation: "3 · 3 = 9" },
  ],
};

export const FORMAT_SAMPLE_SPECS: SampleSpec[] = [CONDITIONAL, ROUNDING, FORMULA_GROUPS, GRAPHS, SLOPE, DRAW_LINE, DRAW_PARABOLA, DRAW_EXP, DRAW_EXP_FINE, DRAW_SIN, DRAW_FIT, SOLSETS, TREE, FOURFOLD, REGRESSION,
  TERM_FORMS, SOLIDS, HELPERS, CARDS, VENN, SLIDER, UNIT_CIRCLE, TANGENT_ANGLE, UNIT_LINES, SOLSET_LINE, EQ_CHAIN, OP_CHAIN];

// ---------------------------------------------------------------------------
// Klasse 11: Histogramm und Boxplot

const CALL_EDGES = [0, 1, 2, 4, 6];
const hist11 = (extra: Partial<Extract<Content, { t: "hist" }>>): Content => ({ t: "hist", edges: CALL_EDGES, yMax: 16, yStep: 4, yLabel: "Häufigkeitsdichte (Anrufe je min)", xLabel: "Dauer in min", ...extra });

const HIST_READ: SampleSpec = {
  name: "Klasse 11: Histogramm ablesen",
  intro: [{ t: "text", parts: ["Dauer von 40 Telefonaten der Klasse, in Minuten. Die Höhe einer Säule ist die Häufigkeitsdichte."] }],
  steps: [
    step("Wie viele Anrufe dauerten von 2 bis unter 4 Minuten?", [hist11({ heights: [8, 12, 8, 2], gaps: [{ cls: 2, gap: num(8, { decimal: true }) }] }), { t: "text", parts: ["Anzahl: ", num(16)] }],
      "Fläche der Säule = Breite mal Höhe.", "Höhe 8 Anrufe je min, Breite 2 min: 8 · 2 = 16 Anrufe."),
    step("Wie viele Anrufe waren es in der Klasse 4 bis unter 6 Minuten?", [hist11({ heights: [8, 12, 8, 2] }), { t: "text", parts: ["Anzahl: ", num(4)] }],
      "Breite und Höhe der rechten Säule.", "2 min · 2 Anrufe je min = 4 Anrufe."),
  ],
};

const HIST_DRAW: SampleSpec = {
  name: "Klasse 11: Histogramm zeichnen (Säulen ziehen)",
  intro: [{ t: "table", head: [["Dauer in min"], ["Anzahl"]], rows: [[["0 bis unter 1"], ["8"]], [["1 bis unter 2"], ["12"]], [["2 bis unter 4"], ["16"]], [["4 bis unter 6"], ["4"]]] }],
  steps: [
    step("Zeichne das Histogramm: Zieh jede Säule auf die richtige Höhe. Die erste Klasse ist schon gezeichnet.", [
      hist11({ draw: { gap: "hist", answer: [8, 12, 8, 2], fixed: [8, null, null, null], snap: 2, naive: [8, 12, 16, 4] } }),
    ], "Die Höhe ist die Häufigkeit je Minute Klassenbreite.", "Höhe = Anzahl : Breite: 8 : 1, 12 : 1, 16 : 2, 4 : 2."),
  ],
};

const HIST_MISSING: SampleSpec = {
  name: "Klasse 11: Histogramm mit fehlender Säule",
  steps: [
    step("Insgesamt gab es 40 Anrufe. Bestimme die fehlende Säulenhöhe (Klasse 2 bis unter 4 min).", [
      hist11({ heights: [8, 12, null, 2], gaps: [{ cls: 2, gap: num(8, { decimal: true }) }] }),
    ], "Erst die Anzahlen der anderen Klassen, dann den Rest bis 40, dann durch die Breite.", "8 + 12 + 4 = 24; 40 − 24 = 16 Anrufe; Höhe 16 : 2 = 8."),
  ],
};

const BOX_COMPARE: SampleSpec = {
  name: "Klasse 11: Boxplots vergleichen",
  intro: [{ t: "text", parts: ["Ergebnisse eines Tests (Punkte) in zwei Klassen."] }],
  steps: [
    step("Lies ab.", [
      { t: "boxplot", axis: { min: 30, max: 100, step: 10, label: "Punkte" }, plots: [
        { label: "Klasse A", min: 45, q1: 58, median: 68, q3: 78, max: 95 },
        { label: "Klasse B", min: 52, q1: 60, median: 66, q3: 72, max: 84, outliers: [98] },
      ] },
      { t: "text", parts: ["Median von Klasse A: ", num(68), " Punkte"] },
      { t: "text", parts: ["Quartilsabstand von Klasse B: ", num(12), " Punkte"] },
    ], "Der Median ist der Strich in der Box.", "Median A = 68; Q₃ − Q₁ = 72 − 60 = 12."),
  ],
};

const BOX_DRAW: SampleSpec = {
  name: "Klasse 11: Boxplot zeichnen (Marken ziehen)",
  steps: [
    step("Zeichne den Boxplot: Minimum 6, Q₁ 12, Median 17, Q₃ 23, Maximum 34. Der Ausreißer ist schon eingezeichnet.", [
      { t: "boxplot", axis: { min: 0, max: 40, step: 5, label: "Minuten" }, draw: { gap: "boxplot", answer: { min: 6, q1: 12, median: 17, q3: 23, max: 34 }, outliers: [38], snap: 1, label: "Wartezeit" } },
    ], "Von links nach rechts: Min, Q₁, Median, Q₃, Max.", "Die Antennen reichen von 6 bis 12 und von 23 bis 34, die Box von 12 bis 23, der Median liegt bei 17."),
  ],
};

const STATS_CARDS: SampleSpec = {
  name: "Klasse 11: Grafik-Kärtchen mit Histogramm und Boxplot",
  steps: [
    step("Welches Histogramm passt zur Tabelle: Klassen 0–2, 2–4, 4–8 mit 10, 20, 20 Werten?", [{ t: "choice", options: ["A", "B", "C"], answer: [1], cards: [
      { t: "hist", edges: [0, 2, 4, 8], heights: [10, 20, 20], yMax: 25, yStep: 5 },
      { t: "hist", edges: [0, 2, 4, 8], heights: [5, 10, 5], yMax: 25, yStep: 5 },
      { t: "hist", edges: [0, 2, 4, 8], heights: [10, 10, 5], yMax: 25, yStep: 5 },
    ] }], "Dichte = Anzahl : Breite.", "5, 10, 5 Werte je Einheit."),
    step("Zu welchem Boxplot gehört die Liste 2, 4, 5, 6, 7, 9, 10?", [{ t: "choice", options: ["A", "B"], answer: [0], cards: [
      { t: "boxplot", axis: { min: 0, max: 12, step: 2 }, plots: [{ min: 2, q1: 4, median: 6, q3: 9, max: 10 }] },
      { t: "boxplot", axis: { min: 0, max: 12, step: 2 }, plots: [{ min: 2, q1: 5, median: 7, q3: 9, max: 10 }] },
    ] }], "Ordne und bestimme Median und Quartile.", "Median 6, Q₁ 4, Q₃ 9."),
  ],
};

// Term-Feld Klasse 11: √ ohne Mal-Punkt, sin/cos, π, ohne Bruch
const TERM_11: SampleSpec = {
  name: "Klasse 11: Term-Feld mit √, sin, cos, π, gekürzt",
  steps: [
    step("Bilde die Ableitung von f(x) = 4√x.", [{ t: "text", parts: ["f′(x) = ", { gap: "term", answer: "2/√x", roots: true, fraction: true }] }],
      "Die Ableitung von √x ist 1/(2√x).", "4 · 1/(2√x) = 2/√x"),
    step("Bilde die Ableitung von g(x) = 6 sin(x) − 2 cos(x).", [{ t: "text", parts: ["g′(x) = ", { gap: "term", answer: "6cos(x)+2sin(x)", trig: true, vars: ["x"] }] }],
      "Sinus wird zu Kosinus, Kosinus wird zu −Sinus.", "g′(x) = 6 cos(x) + 2 sin(x)"),
    step("Die Tangente an den Graphen von sin im Punkt (π | 0) hat die Steigung −1. Gib die Tangentengleichung an.", [{ t: "text", parts: ["y = ", { gap: "term", answer: "-x+π", trig: true, pi: true, vars: ["x"] }] }],
      "Die Gerade geht durch (π | 0) mit Steigung −1.", "y = −(x − π) = −x + π"),
    step("Forme den Differenzenquotienten um und kürze.", [{ t: "text", parts: ["(4h + h²) : h = ", { gap: "term", answer: "4+h", form: "no-division", vars: ["h"] }] }],
      "Klammere h im Zähler aus.", "(4h + h²) : h = 4 + h"),
  ],
};

// Term-/Gleichungsfeld Klasse 12: e-Funktion (Taste eˣ), ln, exakte Werte, mehrere Variablen
const TERM_12: SampleSpec = {
  name: "Klasse 12: Term-Feld mit eˣ, ln, exakter Wert",
  steps: [
    step("Bilde die Ableitung von f(x) = e^(2x+1).", [{ t: "text", parts: ["f′(x) = ", { gap: "term", answer: "2e^(2x+1)", exp: true, vars: ["x"] }] }],
      "Faktor k nach vorn: Die Ableitung von e^(kx + r) ist k · e^(kx + r).", "f′(x) = 2 · e^(2x+1)"),
    step("Bilde die Ableitung von g(x) = 3e^(−0,5x).", [{ t: "text", parts: ["g′(x) = ", { gap: "term", answer: "-1.5e^(-0.5x)", exp: true, vars: ["x"] }] }],
      "Der Faktor 3 bleibt, dazu kommt die innere Ableitung −0,5.", "g′(x) = −1,5 · e^(−0,5x)"),
    step("Bilde die Ableitung von h(x) = x · e^(−x) und klammere e^(−x) aus.", [{ t: "text", parts: ["h′(x) = ", { gap: "term", answer: "e^(-x)*(1-x)", exp: true, form: "factored", vars: ["x"] }] }],
      "Produktregel: h′(x) = 1 · e^(−x) + x · (−e^(−x)).", "h′(x) = e^(−x) · (1 − x)"),
    step("Bilde die Ableitung von k(x) = ln(x² + 1).", [{ t: "text", parts: ["k′(x) = ", { gap: "term", answer: "2x/(x^2+1)", ln: true, fraction: true, powers: true, vars: ["x"] }] }],
      "Kettenregel: innere Ableitung 2x durch das Argument.", "k′(x) = 2x/(x² + 1)"),
    step("Die Funktion f(t) = a · e^(−kt) beschreibt eine Abnahme. Schreibe f′(t).", [{ t: "text", parts: ["f′(t) = ", { gap: "term", answer: "-a*k*e^(-k*t)", exp: true, vars: ["a", "k", "t"] }] }],
      "Der Faktor k nach vorn, mit Minus.", "f′(t) = −a · k · e^(−kt)"),
    step("Löse e^(2x) = 3 und gib die Lösung exakt an.", [{ t: "text", parts: ["x = ", { gap: "term", answer: "ln(3)/2", ln: true, exact: true, fraction: true, vars: ["x"] }] }],
      "Auf beiden Seiten ln anwenden: 2x = ln(3).", "x = ln(3) : 2 ≈ 0,55 (die Dezimalzahl zählt hier nicht)"),
    step("Stelle die Gleichung zur Lösung x = ln(5)/2 auf, die e^(2x) = 5 entspricht.", [{ t: "text", parts: [{ gap: "equation", answer: "e^(2x)=5", exp: true, vars: ["x"] }] }],
      "Links die e-Funktion, rechts die Zahl.", "e^(2x) = 5"),
  ],
};

// Intervall-Feld Klasse 11
const INTERVAL_11: SampleSpec = {
  name: "Klasse 11: Intervall-Feld",
  steps: [
    step("Schreibe die Menge {x | −2 < x ≤ 5} als Intervall.", [{ t: "text", parts: ["D = ", { gap: "interval", answer: "]-2; 5]", union: true, reals: true, mistakes: [{ interval: "[-2; 5[", message: "Prüfe, bei welcher Grenze die Zahl dazugehört: ≤ heißt dazugehörig." }] }] }],
      "Bei < bleibt die Klammer offen (nach außen), bei ≤ ist sie geschlossen.", "−2 gehört nicht dazu: ]−2; …; 5 gehört dazu: …; 5]"),
    step("Für welche x ist die Wurzel √(x − 3) definiert? Gib das Intervall an.", [{ t: "text", parts: ["D = ", { gap: "interval", answer: "[3; ∞[", union: true, reals: true }] }],
      "Der Radikand darf nicht negativ sein.", "x − 3 ≥ 0 ergibt x ≥ 3. ∞ ist keine Zahl: dort steht die Klammer offen."),
    step("Die Funktion f(x) = 1/(x − 4) ist bei x = 4 nicht definiert. Schreibe den Definitionsbereich auf.", [{ t: "text", parts: ["D = ", { gap: "interval", answer: "]-∞; 4[ ∪ ]4; ∞[", form: "interval", union: true, reals: true }] }],
      "Alle Zahlen bis auf 4: zwei Teile.", "D = ]−∞; 4[ ∪ ]4; ∞[ (auch ℝ ∖ {4})"),
  ],
};

// Kurve ziehen, ganzrationale Funktion
const DRAW_POLY_FREE: SampleSpec = {
  name: "Klasse 11: Kurve ziehen (ganzrational, freie Punkte)",
  steps: [step("Zeichne den Graphen von f(x) = 0,5 · (x + 2)(x − 1)(x − 3): Setz vier Punkte, die Kurve geht durch alle.",
    [{ t: "coord", xMin: -5, xMax: 5, yMin: -5, yMax: 5, draw: [{ gap: "curve", kind: "poly", label: "f", answer: { fn: "0.5*(x+2)*(x-1)*(x-3)" } }] }],
    "Die Nullstellen kannst du aus dem Term ablesen. Ein vierter Punkt legt die Höhe fest: f(0).", "Nullstellen −2, 1, 3; f(0) = 3.")],
};
const DRAW_POLY_FIXED: SampleSpec = {
  name: "Klasse 11: Kurve ziehen (ganzrational, feste Stellen)",
  steps: [step("Zeichne den Graphen von g(x) = x³ − 4x: Zieh die Punkte A bis D an die richtige Höhe.",
    [{ t: "coord", xMin: -3, xMax: 3, yMin: -4, yMax: 4, draw: [{ gap: "curve", kind: "poly", label: "g", answer: { coef: [0, -4, 0, 1] }, xs: [-2, -1, 0, 2] }] }],
    "Setz die Stellen in den Term ein.", "g(−2) = 0, g(−1) = 3, g(0) = 0, g(2) = 0.")],
};

// Integralrechnung Klasse 12/13: Flächen im Koordinatensystem, Stammfunktion bis auf Konstante, Graph von F bis auf Verschiebung, Formelsatz
const rects = (fn: (x: number) => number, a: number, b: number, n: number, upper: boolean) =>
  Array.from({ length: n }, (_, i) => {
    const x0 = a + ((b - a) * i) / n, x1 = a + ((b - a) * (i + 1)) / n;
    const h = upper ? Math.max(fn(x0), fn(x1)) : Math.min(fn(x0), fn(x1));
    return { points: [[x0, 0], [x0, h], [x1, h], [x1, 0]] as Pt[], fill: false as const, hatch: "accent" as const, color: "accent" as const };
  });
const INTEGRAL_12: SampleSpec = {
  name: "Klasse 12: Flächen, Stammfunktion bis auf Konstante, Integralschreibweise",
  steps: [
    step("Die Fläche unter dem Graphen von f(x) = x²/4 + 1 wird von x = 0 bis x = 4 durch vier Rechtecke von unten angenähert (Untersumme). Berechne ihren Inhalt.",
      [{ t: "coord", xMin: -1, xMax: 5, yMin: -1, yMax: 6, graphs: [{ fn: "x^2/4+1", label: "f" }], polygons: rects((x) => x * x / 4 + 1, 0, 4, 4, false) },
        { t: "text", parts: ["U₄ = ", num(7.5, { decimal: true, unit: "FE" })] }],
      "Die Höhen sind f(0), f(1), f(2), f(3), jede Breite ist 1.", "U₄ = 1 · (1 + 1,25 + 2 + 3,25) = 7,5"),
    step("Die Fläche zwischen dem Graphen von g(x) = x² − 4 und der x-Achse im Intervall [−1; 3]: Der Teil unterhalb der x-Achse ist koralle mit „\\“, der Teil oberhalb grün mit „/“ gefärbt. Wo liegt die Nullstelle?",
      [{ t: "coord", xMin: -3, xMax: 4, yMin: -5, yMax: 6, graphs: [{ fn: "x^2-4", label: "g" }], areas: [{ fn: "x^2-4", from: -1, to: 3 }] },
        { t: "text", parts: ["x = ", num(2)] }],
      "Wo wechselt die Fläche von Koralle zu Grün?", "g(2) = 0: Dort wechselt das Vorzeichen."),
    step("Gib eine Stammfunktion von f(x) = 3x² − 2x an. Die Konstante musst du nicht angeben.",
      [{ t: "text", parts: ["F(x) = ", { gap: "term", answer: "x^3-x^2", upToConstant: true, powers: true, vars: ["x"], mistakes: [{ term: "6x-2", message: "Das ist die Ableitung. Gesucht ist die Funktion, die abgeleitet f ergibt." }] }] }],
      "Leite dein Ergebnis zur Probe ab.", "F(x) = x³ − x² (+ C)"),
    step("Skizziere den Graphen einer Stammfunktion F von f(x) = 3x² − 3. Die Lage in y-Richtung ist beliebig.",
      [{ t: "coord", xMin: -3, xMax: 3, yMin: -4, yMax: 4, draw: [{ gap: "curve", kind: "poly", label: "F", answer: { fn: "x^3-3x" }, xs: [-2, -1, 1, 2], upToShift: true }] }],
      "Wo f(x) = 0 ist, hat F einen Hoch- oder Tiefpunkt.", "F hat bei x = −1 einen Hochpunkt und bei x = 1 einen Tiefpunkt (z. B. F(x) = x³ − 3x)."),
    step("Berechne das Integral.",
      [{ t: "math", tex: "\\int_{1}^{3} 2x\\,\\mathrm{d}x = \\left[ x^2 \\right]_{1}^{3} = \\slot{0}", slots: [num(8)] }],
      "F(3) − F(1).", "9 − 1 = 8"),
  ],
};

// Vektoren, Geraden, Ebenen (Klasse 12/13, Kapitel 5): Schrägbild coord3, Pfeilspitzen, Spaltenvektor-Eingabe, Vektor-Prüfarten
const vnum = (answer: number): NumberGap => ({ gap: "number", answer, signed: true, decimal: true });
/** Spaltenvektor als Formel mit Lücken: slots ab Nummer `from` */
const colTex = (from: number, n = 3) => `\\begin{pmatrix}${Array.from({ length: n }, (_, i) => `\\slot{${from + i}}`).join("\\\\")}\\end{pmatrix}`;
const col = (v: number[]) => `\\begin{pmatrix}${v.join("\\\\")}\\end{pmatrix}`;

const COORD3_12: SampleSpec = {
  name: "Klasse 12: Räumliches Koordinatensystem (Schrägbild)",
  steps: [
    step("Lies die Koordinaten des Punktes P ab. Die gestrichelten Hilfslinien zeigen den Weg vom Ursprung.", [
      { t: "coord3", points: [{ at: [3, 4, 2], label: "P", guides: "box" }] },
      { t: "text", parts: ["P( ", num(3), " | ", num(4), " | ", num(2), " )"] },
    ], "Erst entlang der x₁-Achse, dann parallel zur x₂-Achse, zuletzt nach oben.", "P(3 | 4 | 2)"),
    step("Der Quader steht auf der x₁x₂-Ebene. Gib die Koordinaten der Ecke G an (oben, vorn rechts).", [
      { t: "coord3", points: [{ at: [0, 0, 0], label: "O", place: "sw" }, { at: [3, 4, 2], label: "G" }, { at: [3, 0, 0], label: "A" }, { at: [0, 4, 0], label: "C" }], segments: box3([0, 0, 0], [3, 4, 2]) },
      { t: "text", parts: ["G( ", num(3), " | ", num(4), " | ", num(2), " )"] },
    ], "Die Kanten sind 3, 4 und 2 Einheiten lang.", "G(3 | 4 | 2)"),
    step("Der Pfeil v zeigt von A nach B. Gib seine Koordinaten als Spaltenvektor an.", [
      { t: "coord3", points: [{ at: [1, 1, 0], label: "A" }, { at: [3, 4, 2], label: "B" }], segments: [{ from: [1, 1, 0], to: [3, 4, 2], arrow: true, color: "coral", label: "v" }] },
      { t: "math", tex: `\\vec{v} = ${colTex(0)}`, slots: [num(2), num(3), num(2)] },
    ], "Spitze minus Fuß, Komponente für Komponente.", "v = B − A = (2 | 3 | 2)"),
    step("Gerade g und Ebene E im Schrägbild; negative Koordinaten liegen hinter der Zeichenebene.", [
      { t: "coord3", points: [{ at: [-2, 2, 1], label: "Q", guides: "path" }, { at: [2, 1, 3], label: "R", hollow: true }], lines: [{ p: [0, 0, 1], u: [1, 1, 0.5], range: [-2, 2], label: "g", color: "coral" }], planes: [{ p: [0, 0, 0], u: [0, 3, 0], v: [2, 0, 0], label: "E" }] },
      { t: "text", parts: ["Q liegt ", { gap: "select", options: ["vor", "hinter"], answer: 1 } as Inline, " der x₂x₃-Ebene."] },
    ], "Das Vorzeichen von x₁ entscheidet.", "x₁ = −2 < 0: hinter der Ebene"),
  ],
};

const ARROWS_12: SampleSpec = {
  name: "Klasse 12: Pfeile (Vektoren) in der Ebene",
  steps: [
    step("Lies den Vektor ab, den der Pfeil im Koordinatensystem darstellt.", [
      { t: "coord", xMin: -1, xMax: 6, yMin: -1, yMax: 5, lines: [{ points: [[1, 1], [5, 3]], arrow: true, color: "coral", label: "a" }], points: [{ at: [1, 1], label: "A" }] },
      { t: "math", tex: `\\vec{a} = ${colTex(0, 2)}`, slots: [num(4), num(2)] },
    ], "Wie weit nach rechts, wie weit nach oben?", "a = (4 | 2)"),
    step("Zwei Pfeile in der Zeichnung: Welcher stellt a + b dar?", [
      { t: "figure", width: 10, height: 6, grid: true, items: [{ k: "segment", from: [1, 5], to: [5, 3], arrow: true, label: "a", color: "accent" }, { k: "segment", from: [5, 3], to: [8, 4], arrow: true, label: "b", color: "accent" }, { k: "segment", from: [1, 5], to: [8, 4], arrow: true, dashed: true, label: "?" }] },
      { t: "text", parts: ["Die Summe zeigt von ", { gap: "select", options: ["A nach C", "C nach A"], answer: 0 } as Inline, "."] },
    ], "Pfeil an Pfeil setzen: Die Summe geht vom Anfang des ersten zur Spitze des zweiten.", "Hintereinanderausführen: vom Fuß von a zur Spitze von b"),
  ],
};

const A_VEC = [2, -1, 3], U_VEC = [1, 2, -2];
const VEC_INPUT_12: SampleSpec = {
  name: "Klasse 12: Vektoren eingeben (kollinear, orthogonal, Punkt auf Gerade/Ebene, Gleichung)",
  steps: [
    step("Gib einen Vektor an, der zu a kollinear ist (und nicht der Nullvektor).", [
      { t: "math", tex: `\\vec{a} = ${col(A_VEC)}\\qquad \\vec{b} = ${colTex(0)}`, slots: [vnum(-4), vnum(2), vnum(-6)], groups: [{ kind: "vec", v: [0, 1, 2], rule: { is: "collinear", to: A_VEC }, name: "a" }] },
    ], "Multipliziere a mit einer Zahl r ≠ 0.", "z. B. −2 · a = (−4 | 2 | −6)"),
    step("Gib einen Vektor an, der auf a und u senkrecht steht.", [
      { t: "math", tex: `\\vec{a} = ${col(A_VEC)}\\quad \\vec{u} = ${col(U_VEC)}\\quad \\vec{n} = ${colTex(0)}`, slots: [vnum(-4), vnum(7), vnum(5)], groups: [{ kind: "vec", v: [0, 1, 2], rule: { is: "orthogonal", to: [A_VEC, U_VEC] }, name: "a" }] },
    ], "Skalarprodukt mit beiden Vektoren gleich 0 setzen.", "z. B. n = (−4 | 7 | 5): a·n = −8 − 7 + 15 = 0 und u·n = −4 + 14 − 10 = 0"),
    step("Gib den Ortsvektor eines Punktes der Geraden g an.", [
      { t: "math", tex: `g:\\ \\vec{x} = ${col([1, 0, 2])} + t \\cdot ${col(U_VEC)}\\qquad \\vec{p} = ${colTex(0)}`, slots: [vnum(2), vnum(2), vnum(0)], groups: [{ kind: "vec", v: [0, 1, 2], rule: { is: "onLine", p: [1, 0, 2], u: U_VEC } }] },
    ], "Setze für t eine Zahl ein.", "t = 1: (2 | 2 | 0)"),
    step("Gib eine weitere Gleichung derselben Geraden an (nicht die gegebene).", [
      { t: "math", tex: `g:\\ \\vec{x} = ${col([1, 0, 2])} + t \\cdot ${col(U_VEC)}`, align: "left" },
      { t: "math", tex: `g:\\ \\vec{x} = ${colTex(0)} + t \\cdot ${colTex(3)}`, slots: [vnum(2), vnum(2), vnum(0), vnum(2), vnum(4), vnum(-4)], groups: [{ kind: "line", p: [0, 1, 2], u: [3, 4, 5], of: { p: [1, 0, 2], u: U_VEC }, differ: true }] },
    ], "Anderer Stützpunkt (t einsetzen) oder Vielfaches des Richtungsvektors.", "Stützvektor (2 | 2 | 0) (t = 1), Richtung 2 · u"),
    step("Gib eine Gerade h an, die g in einem Punkt schneidet.", [
      { t: "math", tex: `g:\\ \\vec{x} = ${col([1, 0, 2])} + t \\cdot ${col(U_VEC)}`, align: "left" },
      { t: "math", tex: `h:\\ \\vec{x} = ${colTex(0)} + s \\cdot ${colTex(3)}`, slots: [vnum(0), vnum(0), vnum(0), vnum(2), vnum(2), vnum(0)], groups: [{ kind: "lage", p: [0, 1, 2], u: [3, 4, 5], g: { p: [1, 0, 2], u: U_VEC }, rel: "intersect" }] },
    ], "Wähle einen Punkt von g als Stützpunkt von h und eine andere Richtung.", "z. B. h durch den Punkt für t = 1 mit Richtung (0 | 0 | 1)"),
    step("Gib eine Gerade h an, die zu g windschief ist.", [
      { t: "math", tex: `g:\\ \\vec{x} = ${col([1, 0, 2])} + t \\cdot ${col(U_VEC)}`, align: "left" },
      { t: "math", tex: `h:\\ \\vec{x} = ${colTex(0)} + s \\cdot ${colTex(3)}`, slots: [vnum(0), vnum(0), vnum(0), vnum(0), vnum(0), vnum(1)], groups: [{ kind: "lage", p: [0, 1, 2], u: [3, 4, 5], g: { p: [1, 0, 2], u: U_VEC }, rel: "skew" }] },
    ], "Nicht parallel und kein gemeinsamer Punkt.", "z. B. durch O mit Richtung (0 | 0 | 1)"),
    step("Gib eine Parametergleichung der Ebene E durch die Punkte A, B und C an (Stützvektor frei wählbar).", [
      { t: "math", tex: `A${col([1, 0, 0])},\\ B${col([1, 2, 0])},\\ C${col([1, 0, 3])}` },
      { t: "math", tex: `E:\\ \\vec{x} = ${colTex(0)} + r \\cdot ${colTex(3)} + s \\cdot ${colTex(6)}`, slots: [vnum(1), vnum(0), vnum(0), vnum(0), vnum(2), vnum(0), vnum(0), vnum(0), vnum(3)], groups: [{ kind: "plane", p: [0, 1, 2], u: [3, 4, 5], w: [6, 7, 8], of: { p: [1, 0, 0], u: [0, 2, 0], w: [0, 0, 3] } }] },
    ], "Stützvektor = ein Punkt, Spannvektoren = Verbindungsvektoren.", "x = A + r·AB + s·AC"),
  ],
};

const COORD_EQ_12: SampleSpec = {
  name: "Klasse 12: Koordinatengleichung eingeben (dieselbe Ebene, Punkt, Gerade, senkrecht)",
  steps: [
    step("Gib eine andere Koordinatengleichung derselben Ebene an.", [
      { t: "math", tex: "E\\colon\\ 2x_1 - x_2 + 3x_3 = 9", align: "left" },
      { t: "math", tex: "E\\colon\\ \\slot{0}\\,x_1+\\slot{1}\\,x_2+\\slot{2}\\,x_3=\\slot{3}", slots: [vnum(4), vnum(-2), vnum(6), vnum(18)], groups: [{ kind: "coordEq", n: [0, 1, 2], d: 3, rule: { is: "sameAs", n: [2, -1, 3], d: 9, differ: true } }] },
    ], "Multipliziere die ganze Gleichung mit derselben Zahl (auch rechts).", "z. B. 2 · E: 4x₁ − 2x₂ + 6x₃ = 18"),
    step("Gib eine Koordinatengleichung einer Ebene an, die den Punkt P(1 | 1 | 1) enthält und parallel zu E ist.", [
      { t: "math", tex: "E\\colon\\ 2x_1 - x_2 + 3x_3 = 9", align: "left" },
      { t: "math", tex: "F\\colon\\ \\slot{0}\\,x_1+\\slot{1}\\,x_2+\\slot{2}\\,x_3=\\slot{3}", slots: [vnum(2), vnum(-1), vnum(3), vnum(4)], groups: [{ kind: "coordEq", n: [0, 1, 2], d: 3, rule: [{ is: "contains", point: [1, 1, 1] }, { is: "parallelTo", n: [2, -1, 3], d: 9 }] }] },
    ], "Gleicher Normalenvektor; d aus dem Punkt P berechnen.", "n = (2 | −1 | 3), d = 2 − 1 + 3 = 4"),
    step("Gib eine Koordinatengleichung einer Ebene an, die die Gerade g enthält.", [
      { t: "math", tex: `g:\\ \\vec{x} = ${col([1, 0, 1])} + t \\cdot ${col([0, 1, 0])}`, align: "left" },
      { t: "math", tex: "E\\colon\\ \\slot{0}\\,x_1+\\slot{1}\\,x_2+\\slot{2}\\,x_3=\\slot{3}", slots: [vnum(1), vnum(0), vnum(-1), vnum(0)], groups: [{ kind: "coordEq", n: [0, 1, 2], d: 3, rule: { is: "containsLine", p: [1, 0, 1], u: [0, 1, 0] } }] },
    ], "n muss auf dem Richtungsvektor senkrecht stehen; d aus dem Stützpunkt.", "n = (1 | 0 | −1), d = 0"),
    step("Trage die Achsenabschnitte ein.", [
      { t: "math", tex: "E\\colon\\ \\frac{x_1}{\\slot{0}}+\\frac{x_2}{\\slot{1}}+\\frac{x_3}{\\slot{2}}=1", slots: [vnum(3), vnum(-2), vnum(6)] },
    ], "Der Achsenabschnitt steht im Nenner.", "E: 2x₁ − 3x₂ + x₃ = 6 hat die Achsenabschnitte 3, −2 und 6"),
  ],
};

const LAGE_GE_12: SampleSpec = {
  name: "Klasse 12: Gerade zu Ebene konstruieren (senkrecht, parallel, liegt in E, Winkel)",
  steps: [
    step("Gib eine Gerade h an, die E im Punkt D(1 | 0 | 1) senkrecht schneidet.", [
      { t: "math", tex: "E\\colon\\ 2x_1 - x_2 + x_3 = 3", align: "left" },
      { t: "math", tex: `h:\\ \\vec{x} = ${colTex(0)} + t \\cdot ${colTex(3)}`, slots: [vnum(1), vnum(0), vnum(1), vnum(2), vnum(-1), vnum(1)], groups: [{ kind: "lageGE", p: [0, 1, 2], u: [3, 4, 5], E: { n: [2, -1, 1], d: 3 }, rel: "intersectOrthogonal", at: [1, 0, 1] }] },
    ], "Der Richtungsvektor ist ein Vielfaches des Normalenvektors.", "h: x = D + t · n"),
    step("Gib eine Gerade h an, die zu E echt parallel ist.", [
      { t: "math", tex: "E\\colon\\ 2x_1 - x_2 + x_3 = 3", align: "left" },
      { t: "math", tex: `h:\\ \\vec{x} = ${colTex(0)} + t \\cdot ${colTex(3)}`, slots: [vnum(0), vnum(0), vnum(0), vnum(1), vnum(2), vnum(0)], groups: [{ kind: "lageGE", p: [0, 1, 2], u: [3, 4, 5], E: { n: [2, -1, 1], d: 3 }, rel: "parallel" }] },
    ], "Richtung senkrecht zu n; Stützpunkt nicht in E.", "O liegt nicht in E, u = (1 | 2 | 0): n · u = 0"),
    step("Gib einen Vektor an, der mit a den Winkel 45° bildet.", [
      { t: "math", tex: `\\vec{a} = ${col([1, 0, 0])}\\qquad \\vec{b} = ${colTex(0)}`, slots: [vnum(1), vnum(1), vnum(0)], groups: [{ kind: "vec", v: [0, 1, 2], rule: { is: "angle", to: [1, 0, 0], deg: 45 }, name: "a" }] },
    ], "cos(45°) = (a · b) / (|a| · |b|).", "b = (1 | 1 | 0)"),
  ],
};

export const FORMAT11_SAMPLE_SPECS: SampleSpec[] = [HIST_READ, HIST_DRAW, HIST_MISSING, BOX_COMPARE, BOX_DRAW, STATS_CARDS, TERM_11, TERM_12, INTERVAL_11, DRAW_POLY_FREE, DRAW_POLY_FIXED, INTEGRAL_12, COORD3_12, ARROWS_12, VEC_INPUT_12, COORD_EQ_12, LAGE_GE_12];
