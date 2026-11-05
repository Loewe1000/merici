// Handgebaute Beispiele für Zufallsgeräte, Verteilungen und Funktions-/Zahlenstrahl-Darstellungen (Paket E der
// Darstellungs-Bausteine) – Entwickler-Vorschau (#/dev, Abschnitt „Zufall und Verteilungen“) und Selbsttest.
// Vorlagen für Übungen: In der Aufgabe steht nur, was zum Lösen gegeben ist (keine Färbung nach dem Ergebnis, kein
// eingezeichneter Bereich, kein Pfeil zum Ziel) – Markierungen, Färbungen und Ränder kommen erst im Lösungsweg (worked.show).
import type { Content, NumberGap, Step, WorkedLine } from "@app/src/content";
import { bellCoord } from "../content/bell";
import type { SampleSpec } from "./devSamples";

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });
const step = (instruction: string, content: Content[], hint: string, explanation: string, worked?: WorkedLine[]): Step =>
  ({ instruction, content, hint, explanation, ...(worked ? { worked } : {}) });
const multiples = (of: number, to: number) => Array.from({ length: Math.floor(to / of) }, (_, i) => (i + 1) * of);
/** geschütztes Leerzeichen: Formelteile wie „σ = 5“ brechen auf dem Handy nicht um */
const NB = " ";

// ---------------------------------------------------------------------------
// Zufallsgeräte – je Schritt nur das Gerät, um das es geht

const DEVICES: SampleSpec = {
  name: "Zufall: Urnen, Dose, Würfel, Münze, Karten",
  steps: [
    step("Aus welcher Urne ziehst du mit größerer Wahrscheinlichkeit eine rote Kugel?", [
      { t: "chance", devices: [
        { k: "urn", name: "Urne A", balls: [{ color: "coral", n: 6 }, { color: "blue", n: 4 }] },
        { k: "urn", name: "Urne B", balls: [{ color: "coral", n: 9 }, { color: "blue", n: 11 }, { color: "yellow", n: 5 }], counts: true },
      ] },
      { t: "text", parts: ["Urne ", { gap: "select", options: ["A", "B"], answer: 0 }, "."] },
    ], "Vergleiche die Anteile, nicht die Anzahlen.", "A: 6 von 10 sind rot (0,6); B: 9 von 25 (0,36).", [
      { title: "Anteile", text: "Teile die Anzahl der roten Kugeln durch alle Kugeln der Urne.", calc: ["A: 6 : 10 = 0,6", "B: 9 : 25 = 0,36", "0,6 > 0,36"] },
    ]),
    step("Aus der Dose wird eine Kugel gezogen. Wie groß ist die Wahrscheinlichkeit für eine Kugel mit der 2?", [
      { t: "chance", devices: [
        { k: "urn", name: "Dose", vessel: "box", balls: [{ color: "green", n: 3, label: "1" }, { color: "green", n: 3, label: "2" }, { color: "purple", n: 2, label: "3" }] },
      ] },
      { t: "text", parts: ["p = ", { frac: { num: num(3), den: num(8) } }] },
    ], "Zähle alle Kugeln und die Kugeln mit der 2.", "3 von 8 Kugeln tragen die 2: p = 3/8."),
    step("Zwei Würfel werden geworfen. Wie groß ist die Augensumme?", [
      { t: "chance", devices: [{ k: "die", value: 3, name: "Würfel 1" }, { k: "die", value: 5, name: "Würfel 2", color: "yellow" }] },
      { t: "text", parts: ["Augensumme: ", num(8)] },
    ], "Zähle die Augen.", "3 + 5 = 8"),
    step("Eine Münze wird zweimal geworfen. Wie viele verschiedene Ergebnisse gibt es (z. B. erst Wappen, dann Zahl)?", [
      { t: "chance", devices: [{ k: "coin", name: "Münze: beide Seiten" }] },
      { t: "text", parts: ["Ergebnisse: ", num(4)] },
    ], "Jeder Wurf hat 2 Möglichkeiten.", "2 · 2 = 4: WW, WZ, ZW, ZZ", [
      { title: "Alle Paare", text: "Erster Wurf in der Zeile, zweiter in der Spalte.", calc: ["2 · 2 = 4"],
        show: [{ t: "chance", devices: [{ k: "outcomes", rows: ["W", "Z"], cols: ["W", "Z"], cells: "pairs", rowName: "1. Wurf", colName: "2. Wurf" }] }] },
    ]),
    step(`Aus einem Skatspiel mit 32${NB}Karten wird eine Karte gezogen. Im Spiel sind 4${NB}Asse. Wie wahrscheinlich ist ein Ass?`, [
      { t: "chance", devices: [{ k: "cards", pile: 32, faces: ["A♠", "A♥", "A♦", "A♣"], name: "32 Karten, darunter die 4 Asse" }] },
      { t: "text", parts: ["p = ", { frac: { num: num(1), den: num(8) } }, " (gekürzt)"] },
    ], "4 günstige von 32 möglichen Karten.", "4/32 = 1/8"),
  ],
};

const OUTCOMES_4: SampleSpec = {
  name: "Zufall: Ergebnisraster 4×4 (kleinere Zahl)",
  steps: [
    step("Zwei 4-seitige Würfel werden geworfen. X ist die kleinere der beiden Zahlen. Wie viele der 16 Paare haben X = 1, 2, 3, 4?", [
      { t: "chance", devices: [{ k: "outcomes", rows: ["1", "2", "3", "4"], cols: ["1", "2", "3", "4"], rowName: "Würfel 1", colName: "Würfel 2", cells: "pairs" }] },
      { t: "table", head: [["k"], ["1"], ["2"], ["3"], ["4"]], rows: [[["Anzahl"], [num(7)], [num(5)], [num(3)], [num(1)]]] },
    ], "Bestimme in jedem Feld die kleinere der beiden Zahlen.", "7 + 5 + 3 + 1 = 16", [
      { title: "Kleinere Zahl je Feld", text: "In jedes Feld die kleinere Zahl schreiben; gleiche Werte haben die gleiche Farbe.", calc: ["X = 1: 7 Felder", "X = 2: 5", "X = 3: 3", "X = 4: 1", "7 + 5 + 3 + 1 = 16"],
        show: [{ t: "chance", devices: [{ k: "outcomes", rows: ["1", "2", "3", "4"], cols: ["1", "2", "3", "4"], rowName: "Würfel 1", colName: "Würfel 2", cells: "min", tint: "min" }] }] },
    ]),
  ],
};

const D6 = ["1", "2", "3", "4", "5", "6"];
const OUTCOMES_6: SampleSpec = {
  name: "Zufall: Würfelpaar 6×6, Augensumme 7",
  steps: [
    step("Zwei Würfel werden geworfen. Wie viele der 36 Paare haben die Augensumme 7?", [
      { t: "chance", devices: [{ k: "outcomes", rows: D6, cols: D6, rowName: "Würfel 1", colName: "Würfel 2", cells: "pairs" }] },
      { t: "text", parts: ["Anzahl: ", num(6)] },
    ], "Zu jeder Zahl auf Würfel 1 gibt es genau eine passende Zahl auf Würfel 2.", "1|6, 2|5, 3|4, 4|3, 5|2, 6|1: 6 von 36 Paaren", [
      { title: "Summen eintragen", text: "Die Felder mit Summe 7 liegen auf einer Diagonalen. 1|6 und 6|1 sind verschiedene Ergebnisse.", calc: ["6 Paare"],
        show: [{ t: "chance", devices: [{ k: "outcomes", rows: D6, cols: D6, rowName: "Würfel 1", colName: "Würfel 2", cells: "sum",
          colors: D6.map((_, r) => D6.map((__, c) => (r + c + 2 === 7 ? "coral" as const : null))) }] }] },
    ]),
  ],
};

const SLOTS: SampleSpec = {
  name: "Zufall: Sitzreihe mit Plätzen",
  steps: [
    step("In einer Reihe mit 5 Stühlen setzen sich 2 Kinder. Es zählt nur, welche Stühle besetzt sind. Wie viele Möglichkeiten gibt es?", [
      { t: "chance", devices: [{ k: "slots", n: 5, numbered: true, seats: true, marks: [{ at: 2 }, { at: 4 }], name: "ein Beispiel: Stühle 2 und 4" }] },
      { t: "text", parts: ["Möglichkeiten: ", num(10)] },
    ], "Zähle die Paare von Stühlen: 1 und 2, 1 und 3, …", "C(5, 2) = 10", [
      { title: "Paare zählen", text: "Jedes Paar nur einmal: Stuhl 2 und 4 ist dasselbe wie Stuhl 4 und 2.", calc: ["1–2, 1–3, 1–4, 1–5", "2–3, 2–4, 2–5", "3–4, 3–5", "4–5", "4 + 3 + 2 + 1 = 10"] },
    ]),
  ],
};

const WHEELS: SampleSpec = {
  name: "Glücksrad: Winkel ausblenden oder anschreiben",
  steps: [
    step("Ein Glücksrad hat einen grünen Sektor und einen weißen Rest. Wie groß ist die Wahrscheinlichkeit für Grün?", [
      { t: "wheel", sectors: [{ color: "green", weight: 270 }, { color: "white", weight: 90 }], pointer: true },
      { t: "text", parts: ["P(Grün) = ", { frac: { num: num(3), den: num(4) } }] },
    ], "Welcher Anteil des Kreises ist grün?", "270° von 360° sind 3/4."),
    step("Der rote Sektor hat den Mittelpunktswinkel 72°. Wie groß ist die Wahrscheinlichkeit für Rot?", [
      { t: "wheel", sectors: [{ color: "coral", weight: 72 }, { color: "white", weight: 288 }], showAngles: true },
      { t: "text", parts: ["P(Rot) = ", { frac: { num: num(1), den: num(5) } }] },
    ], "72° von 360°.", "72 : 360 = 1/5"),
    step("Ein Kreisel hat 8 gleich große Felder. Wie groß ist die Wahrscheinlichkeit für eine gerade Zahl?", [
      { t: "wheel", sectors: [1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ color: (["green", "coral", "blue"] as const)[(k - 1) % 3], label: String(k) })) },
      { t: "text", parts: ["P(gerade) = ", { frac: { num: num(1), den: num(2) } }] },
    ], "Wie viele der 8 Felder tragen eine gerade Zahl?", "2, 4, 6, 8: 4 von 8 = 1/2"),
    step("Glücksrad mit Gewinnen: Der grüne Sektor (5 €) hat 100°, der gelbe (7 €) hat 70°. Wie groß ist die Wahrscheinlichkeit, 9 € zu gewinnen?", [
      { t: "wheel", sectors: [{ color: "green", weight: 100, label: "5 €" }, { color: "yellow", weight: 70, label: "7 €" }, { color: "blue", weight: 190, label: "9 €" }], pointer: true },
      { t: "text", parts: ["P(G = 9 €) = ", { frac: { num: num(19), den: num(36) } }, " (gekürzt)"] },
    ], "Wie groß ist der Winkel des blauen Sektors?", "360° − 100° − 70° = 190°; 190/360 = 19/36", [
      { title: "Winkel des blauen Sektors", text: "Die drei Winkel ergeben zusammen 360°.", calc: ["360 − 100 − 70 = 190", "190/360 = 19/36"] },
    ]),
  ],
};

// ---------------------------------------------------------------------------
// Verteilungen

const DIST_TWO: SampleSpec = {
  name: "Verteilung: n verdoppeln (zwei Säulendiagramme)",
  steps: [
    step(`Nun werden doppelt so viele Nutzer betrachtet (p${NB}=${NB}0,2). Wie verändert sich das Diagramm?`, [
      { t: "dist", series: [{ binom: { n: 70, p: 0.2 }, label: "n = 70" }, { binom: { n: 140, p: 0.2 }, label: "n = 140" }], from: 0, to: 50, yMax: 0.15, xLabel: "k" },
      { t: "choice", options: ["Es wird nur breiter.", "Es wandert nach rechts, wird breiter und flacher.", "Es bleibt gleich."], answer: [1] },
    ], "Vergleiche, wo der höchste Balken steht und wie hoch er ist (beide Diagramme haben dieselbe Höhenachse).", "Der Erwartungswert verdoppelt sich (14 → 28), die Streuung wächst, die Säulen werden niedriger."),
  ],
};

const DIST_EDGES: SampleSpec = {
  name: "Verteilung: Ränder k ± 0,5 (Stetigkeitskorrektur)",
  steps: [
    step(`Für P(X${NB}=${NB}34) rechnet man bei der Näherung mit der Normalverteilung von 33,5 bis 34,5. Warum ±${NB}0,5 und nicht ±${NB}1?`, [
      { t: "dist", series: [{ binom: { n: 85, p: 0.4 } }], from: 24, to: 44, highlight: [[34, 34]], xLabel: "k" },
      { t: "choice", options: [`Weil die Säule von k bis k${NB}+${NB}1 reicht.`, `Weil die Säule von k${NB}−${NB}0,5 bis k${NB}+${NB}0,5 reicht.`, "Weil man so genauer rundet."], answer: [1] },
    ], "Wie breit ist eine Säule, und wo steht sie?", "Die Säule zu k hat die Breite 1 und liegt mittig über k: von k − 0,5 bis k + 0,5.", [
      { title: "Ränder der Säule", text: "Die Säule zu k = 34 hat die Breite 1 und liegt mittig über 34.", calc: ["34 − 0,5 = 33,5", "34 + 0,5 = 34,5"],
        show: [{ t: "dist", series: [{ binom: { n: 85, p: 0.4 } }], from: 24, to: 44, edges: [34], highlight: [[34, 34]], xLabel: "k" }] },
    ]),
  ],
};

const DIST_TAIL: SampleSpec = {
  name: "Verteilung: Binomialverteilung mit Bereich",
  steps: [
    step(`Welche Wahrscheinlichkeit gehört zu den hervorgehobenen Säulen (n${NB}=${NB}20, p${NB}=${NB}0,3)?`, [
      { t: "dist", series: [{ binom: { n: 20, p: 0.3 }, label: "" }], highlight: [[0, 4]], xLabel: "k" },
      { t: "choice", options: ["P(X < 4)", "P(X ≤ 4)", "P(X ≥ 4)", "P(X = 4)"], answer: [1] },
    ], "Wo beginnt die Markierung, wo endet sie? Achte auf das Band unter den Säulen.", "Alle Säulen von 0 bis 4, die Säule bei 4 gehört dazu: P(X ≤ 4), nicht P(X < 4)."),
  ],
};

const DIST_TABLE: SampleSpec = {
  name: "Verteilung: Wahrscheinlichkeiten über den Säulen",
  steps: [
    step(`X ist die kleinere Zahl zweier 4-seitiger Würfel. Über den Säulen stehen alle Wahrscheinlichkeiten P(X${NB}=${NB}k). Bestimme P(X${NB}≤${NB}2).`, [
      { t: "dist", series: [{ values: [7 / 16, 5 / 16, 3 / 16, 1 / 16], start: 1, label: "P(X = k)" }], showValues: true, xLabel: "k" },
      { t: "text", parts: ["P(X ≤ 2) = ", num(0.75, { decimal: true })] },
    ], "Addiere die ersten beiden Säulen.", "7/16 + 5/16 = 12/16 = 0,75"),
  ],
};

const HIST_MARK: SampleSpec = {
  name: "Histogramm: Stichproben mit Markierung",
  steps: [
    step("Zwanzig simulierte Stichproben ergaben diese Trefferzahlen. Jede Säule umfasst zwei Werte (von 34 bis unter 36, von 36 bis unter 38, …). Die echte Stichprobe ergab 50. Wie viele der simulierten Werte sind mindestens 50?", [
      { t: "hist", edges: [34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60], heights: [1, 0, 2, 2, 3, 3, 2, 3, 1, 1, 1, 0, 1], yMax: 4, yStep: 1, yLabel: "Anzahl", xLabel: "Treffer", marks: [{ x: 50, label: "echt: 50" }] },
      { t: "text", parts: ["Anzahl: ", num(4)] },
    ], "Zähle alle Säulen ab der Marke – die Säule „50 bis unter 52“ gehört dazu.", "1 + 1 + 1 + 0 + 1 = 4"),
  ],
};

// ---------------------------------------------------------------------------
// Glockenkurve

const bellCards = (kinds: { from?: number; to?: number }[]): Content[] =>
  kinds.map((k) => bellCoord({ mu: 1000, sigma: 5, ticks: [{ at: 995, label: "995" }, { at: 1000, label: "μ" }, { at: 1005, label: "1005" }], areas: [k], marks: [995, 1005], xLabel: "ml" }));

const BELL_PICK: SampleSpec = {
  name: "Glockenkurve: Fläche zu P(X ≤ 995) wählen",
  steps: [
    step(`Die Füllmenge X (in ml) ist normalverteilt mit μ${NB}=${NB}1000 und σ${NB}=${NB}5. Welche Fläche gehört zu P(X${NB}≤${NB}995)?`, [
      { t: "choice", options: ["A", "B", "C", "D"], answer: [1], cards: bellCards([{ from: 995 }, { to: 995 }, { to: 1005 }, { from: 995, to: 1005 }]) },
    ], "Kleiner oder gleich: die Fläche links von der Grenze.", "P(X ≤ 995) ist die Fläche links von 995."),
  ],
};

const BELL_SIGMA: SampleSpec = {
  name: "Glockenkurve: σ-Bänder ohne Prozentzahlen",
  steps: [
    step(`Die Füllmenge X ist normalverteilt mit μ${NB}=${NB}1000 und σ${NB}=${NB}5 (in ml). Bestimme P(990${NB}≤${NB}X${NB}≤${NB}1010).`, [
      bellCoord({ mu: 1000, sigma: 5, span: 3.4, bands: [1, 2, 3], ticks: "sigma", xLabel: "ml" }),
      { t: "text", parts: ["P ≈ ", num(95.4, { decimal: true, unit: "%" })] },
    ], "Wie viele σ liegen 990 und 1010 von μ entfernt?", "990 = μ − 2σ, 1010 = μ + 2σ: 95,4 %"),
  ],
};

const tailFigure = () => bellCoord({ mu: 0, sigma: 1, span: 3.5, ticks: [{ at: 0, label: "μ" }, { at: 1.88, label: "336" }], areas: [{ from: 1.88 }], marks: [1.88], xLabel: "ml" });

const BELL_TAIL: SampleSpec = {
  name: "Glockenkurve: Randfläche mit unbekanntem μ (schematisch)",
  steps: [
    // ohne Skizze: eine gezeichnete Kurve zeigte die Lage von μ schon an
    step(`Die Füllmenge X ist normalverteilt mit σ${NB}=${NB}8${NB}ml. Der Erwartungswert μ soll so eingestellt werden, dass P(X${NB}>${NB}336)${NB}=${NB}0,03 gilt. Wo liegt μ?`, [
      { t: "choice", options: [`links von 336 (μ${NB}<${NB}336)`, `rechts von 336 (μ${NB}>${NB}336)`], answer: [0] },
    ], "Nur 3 % liegen über 336. Wo liegt dann der Gipfel der Glockenkurve?", "Nur 3 % liegen über 336 – der Gipfel μ liegt links davon."),
    step(`Zur Randfläche 0,03 gehört z${NB}≈${NB}1,88: 336 liegt 1,88 Standardabweichungen über μ (Skizze schematisch). Berechne μ (auf ganze ml gerundet).`, [
      tailFigure(),
      { t: "text", parts: ["μ ≈ ", num(321, { unit: "ml" })] },
    ], "μ + 1,88 · σ = 336", "μ = 336 − 1,88 · 8 = 320,96 ≈ 321 ml", [
      { title: "Gleichung", text: "Die Grenze 336 liegt z · σ über μ.", calc: ["μ + 1,88 · 8 = 336", "μ = 336 − 15,04 = 320,96 ≈ 321"] },
    ]),
  ],
};

const symmetryFigure = (solution: boolean) => bellCoord({
  mu: 22, sigma: 3,
  areas: solution ? [{ to: 17 }, { from: 27 }, { from: 17, to: 27, color: "muted", plain: true }] : [{ to: 17 }],
  marks: [17, 27], axis: true, ticks: [{ at: 17, label: "17" }, { at: 22, label: "μ = 22" }, { at: 27, label: "27" }], xLabel: "°C",
});

const BELL_SYMMETRY: SampleSpec = {
  name: "Glockenkurve: gleich große Randflächen",
  steps: [
    step(`Die Temperatur T ist normalverteilt mit μ${NB}=${NB}22. Gegeben ist P(T${NB}≤${NB}17)${NB}=${NB}0,0478 (markiert). Welche Gleichung folgt aus der Symmetrie?`, [
      symmetryFigure(false),
      { t: "choice", options: [`P(17 ≤ T ≤ 27) =${NB}1${NB}−${NB}2${NB}·${NB}0,0478`, `P(17 ≤ T ≤ 27) =${NB}1${NB}−${NB}0,0478`, `P(17 ≤ T ≤ 27) =${NB}2${NB}·${NB}0,0478`], answer: [0] },
    ], "17 und 27 liegen gleich weit von μ = 22 entfernt. Wie groß ist dann die Fläche rechts von 27?", "Rechts von 27 liegt ebenfalls 0,0478. Mitte = 1 − 2 · 0,0478", [
      { title: "Symmetrie", text: "27 ist der Spiegelpunkt von 17 an μ = 22: Beide Randflächen sind gleich groß.", calc: ["P(T ≥ 27) = 0,0478", "Mitte = 1 − 0,0478 − 0,0478 = 1 − 2 · 0,0478"], show: [symmetryFigure(true)] },
    ]),
  ],
};

const BELL_PLAIN: SampleSpec = {
  name: "Glockenkurve: Pulswerte μ = 64, σ = 8",
  steps: [
    step(`Ruhepuls der Erwachsenen: μ${NB}=${NB}64 und σ${NB}=${NB}8. Welcher Anteil hat einen Puls zwischen 56 und 72?`, [
      bellCoord({ mu: 64, sigma: 8, areas: [{ from: 56, to: 72 }], marks: [56, 72], xLabel: "1/min" }),
      { t: "text", parts: ["Anteil ≈ ", num(68.3, { decimal: true, unit: "%" })] },
    ], "56 = μ − σ, 72 = μ + σ.", "μ ± σ: 68,3 %"),
  ],
};

// ---------------------------------------------------------------------------
// Zahlenstrahl, Pfeildiagramm, Koordinatensystem

const NL_ROWS: SampleSpec = {
  name: "Zahlenstrahl: Zwei Läufer, gemeinsamer Start",
  steps: [
    step("Jonas braucht für eine Runde 4 min, Lea 9 min. Beide starten zusammen. Nach wie vielen Minuten sind sie zum ersten Mal wieder gleichzeitig am Start?", [
      { t: "numberline", line: { start: 0, end: 40, step: 4, labelEvery: 4 }, unit: "min", dots: [{ value: 0, label: "Start" }],
        rows: [{ label: "Jonas: alle 4 min", values: multiples(4, 40) }, { label: "Lea: alle 9 min", values: [], color: "coral" }] },
      { t: "text", parts: ["Nach ", num(36, { unit: "min" }), "."] },
    ], "Trage Leas Zeiten ein: 9, 18, … Welche kommt auch bei Jonas vor?", "Vielfache von 4 und 9: das erste gemeinsame ist 36 (kgV).", [
      { title: "Vielfache vergleichen", text: "Jonas: 4, 8, …, 36. Lea: 9, 18, 27, 36. Die erste gemeinsame Zahl ist 36.", calc: ["kgV(4, 9) = 36"],
        show: [{ t: "numberline", line: { start: 0, end: 40, step: 4, labelEvery: 4 }, unit: "min", marks: [{ value: 36, label: "36" }], dashed: [36],
          rows: [{ label: "Jonas: alle 4 min", values: multiples(4, 40) }, { label: "Lea: alle 9 min", values: multiples(9, 40), color: "coral" }] }] },
    ]),
  ],
};

const NL_INTERVAL: SampleSpec = {
  name: "Zahlenstrahl: Wurzel als Intervall",
  steps: [
    step("Zwischen welchen benachbarten natürlichen Zahlen liegt √15?", [
      { t: "numberline", line: { start: 0, end: 8, step: 1, labelEvery: 1 } },
      { t: "text", parts: [num(3), " < √15 < ", num(4)] },
    ], "Welche Quadratzahlen liegen direkt unter und über 15?", "3² = 9 < 15 < 16 = 4²", [
      { title: "Quadratzahlen", text: "15 liegt zwischen 9 und 16, also liegt √15 zwischen 3 und 4 – näher an 4.", calc: ["3² = 9 < 15 < 16 = 4²", "√15 ≈ 3,87"],
        show: [{ t: "numberline", line: { start: 0, end: 8, step: 1, labelEvery: 1 }, ranges: [{ from: 3, to: 4, openFrom: true, openTo: true }], marks: [{ value: Math.sqrt(15), label: "√15 ≈ 3,87" }] }] },
    ]),
  ],
};

const NL_EVENTS: SampleSpec = {
  name: "Zahlenstrahl: Trefferzahlen und Ereignis",
  steps: [
    step("Bei 9 Versuchen sind 0 bis 9 Treffer möglich. Wie viele Trefferzahlen gehören zum Ereignis „mehr als 4 Treffer“?", [
      { t: "numberline", line: { start: 0, end: 9, step: 1, labelEvery: 1 }, dots: Array.from({ length: 10 }, (_, k) => ({ value: k, color: "muted" as const })) },
      { t: "text", parts: ["Anzahl: ", num(5)] },
    ], "„Mehr als 4“: Gehört die 4 dazu?", "5, 6, 7, 8, 9 – das sind 5 Trefferzahlen.", [
      { title: "Ereignis markieren", text: "Mehr als 4 beginnt bei 5 (die 4 gehört nicht dazu) und endet bei 9.", calc: ["{5, 6, 7, 8, 9}: 5 Trefferzahlen"],
        show: [{ t: "numberline", line: { start: 0, end: 9, step: 1, labelEvery: 1 }, dots: Array.from({ length: 10 }, (_, k) => ({ value: k, color: "muted" as const })), ranges: [{ from: 5, to: 9, label: "mehr als 4" }] }] },
    ]),
  ],
};

const NL_START: SampleSpec = {
  name: "Zahlenstrahl: Startmarke und Richtung",
  steps: [
    step("Eine Spielerin startet bei s(0) = 4 m und läuft 3 m in positiver Richtung (nach rechts). Wo ist sie dann?", [
      { t: "numberline", line: { start: -1, end: 9, step: 1, labelEvery: 1 }, unit: "m", dots: [{ value: 4, label: "Start" }] },
      { t: "text", parts: ["s = ", num(7, { unit: "m" })] },
    ], "Positive Richtung: nach rechts, also addieren.", "4 + 3 = 7", [
      { title: "3 m nach rechts", text: "Vom Start 4 m aus 3 m in positiver Richtung.", calc: ["4 + 3 = 7"],
        show: [{ t: "numberline", line: { start: -1, end: 9, step: 1, labelEvery: 1 }, unit: "m", dots: [{ value: 4 }, { value: 7, color: "coral" }], arrows: [{ from: 4, to: 7, label: "+3 m" }] }] },
    ]),
    step("Danach läuft sie 5 m in negativer Richtung (nach links). Wo ist sie jetzt?", [
      { t: "numberline", line: { start: -1, end: 9, step: 1, labelEvery: 1 }, unit: "m", dots: [{ value: 7, label: "jetzt" }] },
      { t: "text", parts: ["s = ", num(2, { unit: "m" })] },
    ], "Negative Richtung: nach links, also subtrahieren.", "7 − 5 = 2", [
      { title: "5 m nach links", text: "Von 7 m aus 5 m in negativer Richtung.", calc: ["7 − 5 = 2"],
        show: [{ t: "numberline", line: { start: -1, end: 9, step: 1, labelEvery: 1 }, unit: "m", dots: [{ value: 7 }, { value: 2, color: "coral" }], arrows: [{ from: 7, to: 2, label: "−5 m" }] }] },
    ]),
  ],
};

const ARROWS: SampleSpec = {
  name: "Pfeildiagramm: Kinder und Sportarten",
  steps: [
    step("Ist die Zuordnung Kind → Sportart eindeutig (eine Funktion)?", [
      { t: "arrowdiag", leftName: "Kind", rightName: "Sportart", left: ["Felix", "Mia", "Luca", "Emma"], right: ["Tennis", "Fußball", "Handball", "Judo"],
        arrows: [[0, 0], [1, 0], [2, 1], [2, 2], [3, 3]] },
      { t: "choice", options: ["Ja", "Nein"], answer: [1] },
    ], "Hat jedes Kind genau eine Sportart?", "Luca hat zwei Pfeile – nicht eindeutig."),
    step("Ist die Zuordnung A → B eindeutig (eine Funktion)?", [
      { t: "arrowdiag", leftName: "A", rightName: "B", left: ["c", "d", "e"], right: ["2", "4", "9"], arrows: [[0, 0], [1, 1], [2, 1]], ovals: true },
      { t: "choice", options: ["Ja", "Nein"], answer: [0] },
    ], "Zähle die Pfeile, die bei jedem Element links beginnen.", "Jedes Element links hat genau einen Pfeil. Zwei Pfeile dürfen auf dasselbe Ziel zeigen, und 9 darf ohne Pfeil bleiben."),
  ],
};

const bedFigure = (solution: boolean): Content => ({
  t: "coord", xMin: 0, xMax: 9, yMin: 0, yMax: 80, xStep: 1, yStep: 10, grid: false, yNumbers: false, xTicks: [{ at: 0, label: "O" }], xLabel: "x", yLabel: "y",
  graphs: [{ fn: "-x^2+75", label: "f" }],
  polygons: [{ points: [[0, 0], [2, 0], [2, 71], [0, 71]], fill: true, ...(solution ? { label: "h(x)" } : {}) }],
  points: [{ at: [2, 71], label: "P" }],
  vlines: [{ x: 3, label: "3 m", top: 78 }],
  ...(solution ? { lines: [{ points: [[2, 0], [2, 71]], color: "coral" as const }] } : {}),
});

const COORD_BED: SampleSpec = {
  name: "Koordinatensystem: Beet unter der Parabel",
  steps: [
    step("Ein rechteckiges Beet liegt unter der Parabel f(x) = −x² + 75 (in m): Ecke O im Ursprung, die Ecke P liegt auf der Parabel. Das Beet ist x breit, höchstens 3 m (gestrichelte Linie). Gib die Höhe h des Beets in Abhängigkeit von x an.", [
      bedFigure(false),
      { t: "text", parts: ["h(x) = ", { gap: "term", answer: "-x^2+75", vars: ["x"] }] },
    ], "P hat die x-Koordinate x und liegt auf der Parabel.", "h(x) = f(x) = −x² + 75", [
      { title: "Höhe = Funktionswert", text: "Die rechte Kante des Beets reicht von der x-Achse bis zum Punkt P(x | f(x)) auf der Parabel.", calc: ["h(x) = f(x) = −x² + 75"], show: [bedFigure(true)] },
    ]),
  ],
};

export const CHANCE_SAMPLE_SPECS: SampleSpec[] = [
  DEVICES, OUTCOMES_4, OUTCOMES_6, SLOTS, WHEELS,
  DIST_TWO, DIST_EDGES, DIST_TAIL, DIST_TABLE, HIST_MARK,
  BELL_PICK, BELL_SIGMA, BELL_TAIL, BELL_SYMMETRY, BELL_PLAIN,
  NL_ROWS, NL_INTERVAL, NL_EVENTS, NL_START, ARROWS, COORD_BED,
];
