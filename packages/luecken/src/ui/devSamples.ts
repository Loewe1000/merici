// Handgebaute Beispiele für die neuen Darstellungen (Bruch, Potenz, Zeichnung, Kästchenpapier, Koordinatensystem,
// schriftliches Rechnen) – für die Entwickler-Vorschau (#/dev). Reine Daten, damit sie auch ohne Browser prüfbar sind.
import type { Content, FracInline, NumberGap, Pt, SelectGap, Step } from "@app/src/content";

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });
const sel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });
const frac = (num: number | NumberGap, den: number | NumberGap, whole?: number | NumberGap): FracInline => ({ frac: whole === undefined ? { num, den } : { whole, num, den } });
const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });

/** alle Kästchen eines Rechtecks (linke obere Ecke x0,y0; Breite w, Höhe h) */
const cellsOf = (x0: number, y0: number, w: number, h: number): Pt[] =>
  Array.from({ length: w * h }, (_, i) => [x0 + (i % w), y0 + Math.floor(i / w)] as Pt);

const digits = (value: number) => String(value).split("").map(Number);
const pad = <T,>(items: T[], width: number): (T | null)[] => [...Array<null>(Math.max(0, width - items.length)).fill(null), ...items];

/** Schriftliche Addition zweier Zahlen: Überträge und Ergebnis als Ziffernlücken */
function addition(a: number, b: number): Content {
  const sum = a + b;
  const width = String(sum).length;
  const da = pad(digits(a).map(String), width);
  const db = pad(digits(b).map(String), width);
  const carries: (NumberGap | null)[] = Array(width).fill(null);
  let carry = 0;
  const ra = digits(a).reverse();
  const rb = digits(b).reverse();
  for (let i = 0; i < width; i++) {
    const total = (ra[i] ?? 0) + (rb[i] ?? 0) + carry;
    carry = total >= 10 ? 1 : 0;
    // Übertrag in die nächste Stelle (Spalte links davon)
    if (carry && i + 1 < width) carries[width - 2 - i] = num(1, { width: 1, mistakes: [{ value: 0, message: "Denk an den Übertrag." }] });
  }
  return {
    t: "column",
    rows: [
      { cells: da },
      { op: "+", cells: db },
      { carry: true, cells: carries },
      { cells: digits(sum).map((d) => num(d, { width: 1 })) },
    ],
    rules: [2],
  };
}

export interface SampleSpec {
  name: string;
  steps: Step[];
  intro?: Content[];
  /** vollständige Strukturdaten (title/calc, tag/rule/next/row/short) – der Selbsttest prüft die strengen Regeln */
  struct?: boolean;
}

/** Stellenwerttafel H | Z | E (ohne Lücken) für Lösungsweg und Fehlerkarte */
const pvHZE = (...rows: string[][]): Content => ({ t: "placevalue", columns: ["H", "Z", "E"], rows });
const RULE_NEIGHBORS = "Hunderter enden auf **00**. Links vom < steht der kleinere, rechts der größere.";
const RULE_ROUND = "Es entscheidet nur die Ziffer **direkt rechts** neben der Rundungsstelle: 0 bis 4 abrunden, 5 bis 9 aufrunden.";

/** Runden auf Hunderter (483) mit vollständigen Strukturdaten – Vorbild für Klasse 5, Kapitel 1 */
const ROUNDING_SAMPLE: SampleSpec = {
  name: "Runden mit Lösungsweg-Tabelle",
  struct: true,
  steps: [
    {
      instruction: "Zwischen welchen Hundertern liegt 483?",
      hint: "Die Hunderter sind die Zahlen, die auf 00 enden.",
      explanation: "400 < 483 < 500",
      content: [{ t: "text", parts: [
        num(400, { mistakes: [
          { value: 500, message: "Andersherum: Links vom Zeichen < steht die kleinere Zahl.", tag: "vertauscht", rule: RULE_NEIGHBORS, row: 1,
            why: "Das Zeichen < bedeutet „ist kleiner als“. Links gehört also der Hunderter hin, der kleiner ist als 483, rechts der größere.",
            next: "Welcher Hunderter liegt direkt **unter** 483? Der gehört nach links.", short: "Links gehört der kleinere Hunderter hin." },
          { value: 480, message: "Das ist ein Zehner. Hunderter enden auf 2 Nullen.", tag: "Zehner statt Hunderter", rule: RULE_NEIGHBORS, row: 0,
            why: "Du hast nur bis zur Zehnerstelle Nullen gesetzt. Hunderter erkennst du daran, dass sie auf 2 Nullen enden.",
            next: "Schau in der Tafel auf die Hunderterstelle. Die Stellen rechts davon müssen beide 0 sein.", nextShow: [pvHZE(["4", "8", "3"])],
            short: "Das ist ein Zehner, kein Hunderter." },
          { value: 300, message: "Zu klein – gesucht ist der Hunderter direkt vor 483.", tag: "zu klein", rule: RULE_NEIGHBORS, row: 1,
            why: "Zwischen deiner Zahl und 483 liegt noch ein weiterer Hunderter. Gesucht ist der nächste Hunderter unterhalb von 483.",
            next: "Zähle in Hunderterschritten bis kurz vor 483. Der letzte Hunderter davor ist gesucht.", short: "Dazwischen liegt noch ein Hunderter." },
        ] }),
        " < 483 < ",
        num(500, { mistakes: [
          { value: 400, message: "Andersherum: Rechts vom Zeichen < steht die größere Zahl.", tag: "vertauscht", rule: RULE_NEIGHBORS, row: 2,
            why: "Das Zeichen < bedeutet „ist kleiner als“. Rechts gehört also der Hunderter hin, der größer ist als 483.",
            next: "Welcher Hunderter liegt direkt **über** 483? Der gehört nach rechts.", short: "Rechts gehört der größere Hunderter hin." },
          { value: 1000, message: "Das ist ein Tausender. Gesucht ist ein Hunderter.", tag: "Tausender statt Hunderter", rule: RULE_NEIGHBORS, row: 2,
            why: "Du hast schon an der Tausenderstelle abgeschnitten, also eine Stelle zu weit links. Die Hunderter-Nachbarn liegen viel näher an 483.",
            next: "Geh vom Hunderter links einen Hunderterschritt weiter.", short: "Das ist ein Tausender – zu weit weg." },
          { value: 490, message: "Das ist ein Zehner. Hunderter enden auf 2 Nullen.", tag: "Zehner statt Hunderter", rule: RULE_NEIGHBORS, row: 0,
            why: "Du hast nur bis zur Zehnerstelle Nullen gesetzt. Hunderter erkennst du daran, dass sie auf 2 Nullen enden.",
            next: "Schau in der Tafel auf die Hunderterstelle. Die Stellen rechts davon müssen beide 0 sein.", nextShow: [pvHZE(["4", "8", "3"])],
            short: "Das ist ein Zehner, kein Hunderter." },
          { value: 600, message: "Zu groß – gesucht ist der Hunderter direkt nach 483.", tag: "zu groß", rule: RULE_NEIGHBORS, row: 2,
            why: "Zwischen 483 und deiner Zahl liegt noch ein weiterer Hunderter. Gesucht ist der nächste Hunderter oberhalb von 483.",
            next: "Geh vom Hunderter links genau **einen** Hunderterschritt weiter.", short: "Dazwischen liegt noch ein Hunderter." },
        ] }),
      ] }],
      worked: [
        { title: "Hunderter erkennen", text: "Hunderter sind Zahlen, die auf 2 Nullen enden.", calc: ["100, 200, 300, 400, …"] },
        { title: "Hunderter davor", text: "In 483 bleibt die Hunderterziffer stehen, der Rest wird 0.", show: [pvHZE(["4", "8", "3"], ["4", "0", "0"])] },
        { title: "Hunderter danach", text: "Der nächste Hunderter ist um 100 größer.", calc: ["400 + 100 = **500**"] },
        { title: "Am Zahlenstrahl", text: "483 liegt zwischen den beiden Nachbarn.",
          show: [{ t: "numberline", line: { start: 400, end: 500, step: 10, labelEvery: 50 }, marks: [{ value: 483, label: "483" }], dashed: [450] }] },
      ],
    },
    {
      instruction: "Zu welchem Nachbarn liegt 483 näher? Runde auf Hunderter.",
      hint: "Schau auf die Ziffer rechts neben der Hunderterstelle. Bei 0 bis 4 abrunden, bei 5 bis 9 aufrunden.",
      explanation: "483 ≈ 500",
      content: [{ t: "text", parts: ["483 ≈ ", num(500, { mistakes: [
        { value: 483, message: "Das ist noch die Ausgangszahl – sie ist nicht gerundet.", tag: "nicht gerundet", rule: RULE_ROUND, row: 4,
          why: "Beim Runden auf Hunderter werden alle Ziffern rechts von der Hunderterstelle zu Nullen. In deiner Zahl stehen dort noch die Ziffern von 483.",
          next: "Entscheide zuerst: auf- oder abrunden? Danach werden alle Stellen rechts der Hunderterstelle 0.", nextShow: [pvHZE(["4", "8", "3"])],
          short: "Die Zahl ist noch nicht gerundet." },
        { value: 400, message: "Schau noch einmal auf die Ziffer rechts neben der Hunderterstelle.", tag: "abgerundet", rule: RULE_ROUND, row: 2,
          why: "Ob auf- oder abgerundet wird, entscheidet nur die Ziffer direkt rechts neben der Hunderterstelle. Die Hunderterziffer selbst und die letzte Ziffer der Zahl entscheiden nicht.",
          next: "Such diese Ziffer in 483 und prüfe noch einmal.", nextShow: [pvHZE(["4", "8", "3"])],
          short: "Hier entscheidet die 8 – nicht die 3." },
        { value: 583, message: "Die Stellen rechts von der Hunderterstelle werden beim Runden zu 0.", tag: "Rest nicht 0", rule: RULE_ROUND, row: 4,
          why: "Du hast die Hunderterziffer verändert, aber die Ziffern dahinter stehen lassen. Gerundete Zahlen enden auf Nullen.",
          next: "Die Hunderterziffer hast du schon bedacht. Jetzt noch: Was passiert mit Zehnern und Einern?", short: "Die Stellen rechts davon werden 0." },
        { value: 480, message: "Das ist auf Zehner gerundet – gesucht ist auf Hunderter.", tag: "auf Zehner gerundet", rule: RULE_ROUND, row: 1,
          why: "Du hast die Zehnerstelle als Rundungsstelle genommen. Zähle von rechts ab: Einer, Zehner, Hunderter.",
          next: "Zähle in der Tafel von rechts ab: Einer, Zehner, Hunderter. Dort ist die Rundungsstelle.", nextShow: [pvHZE(["4", "8", "3"])],
          short: "Das ist auf Zehner gerundet." },
        { value: 5000, message: "Da sind zu viele Nullen am Ende.", tag: "zu viele Nullen", rule: RULE_ROUND, row: 4,
          why: "Zähle die Stellen: Deine Zahl hat mehr Stellen als 483. Beim Runden kommt keine Stelle dazu.",
          next: "Deine Zahl muss so viele Stellen haben wie 483.", short: "Da ist eine Null zu viel." },
      ] })] }],
      worked: [
        { title: "Mitte finden", text: "Die Mitte zwischen 400 und 500 ist 450. 483 liegt rechts davon.", calc: ["483 > 450", "→ näher an 500"] },
        { title: "Rundungsstelle finden", text: "Gerundet wird auf **Hunderter**. Dort steht eine 4.", show: [pvHZE(["4", "8", "3"])] },
        { title: "Ziffer rechts daneben", text: "Sie entscheidet: An der Zehnerstelle steht eine **8**." },
        { title: "Auf oder ab?", text: "8 ist 5 oder größer – also **aufrunden**.", calc: ["8 ≥ 5 → aufrunden", "4 + 1 = **5**"] },
        { title: "Rest wird 0", text: "Alle Stellen rechts von der Hunderterstelle werden 0.", show: [pvHZE(["4", "8", "3"], ["5", "0", "0"])] },
      ],
    },
  ],
};

/** Ziffernlücke, einstellig */
const d1 = (answer: number) => num(answer, { width: 1 });
/** Zellen aus einer Ziffernfolge ("4005" → ["4","0","0","5"]) */
const ds = (text: string) => text.split("");

/**
 * Rechengitter je Verfahren (Verfahrenswahl): Entbündeln mit Durchstreichen und zwei Notizzeilen (oben verringerte
 * Ziffern, darunter die kleine „10“; über Nullen nur das Endergebnis 4 → 3, 0 → 9, „10“ über den Einern), Übertrag oben,
 * Kurzform der Division. entry = Eingabereihenfolge [Zeile, Spalte].
 */
const METHOD_SAMPLES: SampleSpec[] = [
  {
    name: "Entbündeln: 523 − 178 (verringerte Ziffern eintragen)",
    steps: [step("Rechne schriftlich: 523 − 178. Schreibe die verringerten Ziffern über die durchgestrichenen.", [{
      t: "column",
      verfahren: "sub=ae",
      rows: [
        { carry: true, cells: [d1(4), d1(1), null] },
        { carry: true, cells: [null, "10", "10"] },
        { cells: ds("523"), strike: [0, 1] },
        { op: "−", cells: ds("178") },
        { cells: [d1(3), d1(4), d1(5)] },
      ],
      rules: [3],
      // je Spalte von rechts: erst die verringerte Ziffer links daneben, dann die Ergebnisziffer
      entry: [[0, 1], [4, 2], [0, 0], [4, 1], [4, 0]],
    }], "3 − 8 geht nicht: Entbündle einen Zehner. Aus 2 Zehnern wird 1, aus 3 Einern werden 13.", "523 − 178 = 345")],
  },
  {
    name: "Entbündeln über Nullen: 4005 − 1238",
    steps: [step("Rechne schriftlich: 4005 − 1238.", [{
      t: "column",
      verfahren: "sub=ae",
      rows: [
        { carry: true, cells: [d1(3), d1(9), d1(9), null] },
        { carry: true, cells: [null, null, null, "10"] },
        { cells: ds("4005"), strike: [0, 1, 2] },
        { op: "−", cells: ds("1238") },
        { cells: [d1(2), d1(7), d1(6), d1(7)] },
      ],
      rules: [3],
      entry: [[0, 0], [0, 1], [0, 2], [4, 3], [4, 2], [4, 1], [4, 0]],
    }], "5 − 8 geht nicht, und daneben stehen Nullen: Entbündle einen Tausender. Aus 4 wird 3, jede 0 wird zur 9, die Einer bekommen 10.", "4005 − 1238 = 2767")],
  },
  {
    name: "Entbündeln mit fertiger Notiz, 6 Stellen",
    steps: [step("Rechne schriftlich: 600 205 − 138 476. Die Entbündelungen sind schon notiert.", [{
      t: "column",
      verfahren: "sub=ae",
      rows: [
        { carry: true, cells: ["5", "9", "9", "1", "9", null] },
        { carry: true, cells: [null, null, null, "10", null, "10"] },
        { cells: ds("600205"), strike: [0, 1, 2, 3, 4] },
        { op: "−", cells: ds("138476") },
        { cells: [d1(4), d1(6), d1(1), d1(7), d1(2), d1(9)] },
      ],
      rules: [3],
    }], "Bei den Hundertern steht beides: Aus 2 wurde 1, dazu kommen 10 – also 11 − 4.", "600 205 − 138 476 = 461 729")],
  },
  {
    name: "Schriftlich addieren, Übertrag oben",
    steps: [step("Rechne schriftlich: 457 + 385. Schreibe die Überträge oben hin.", [{
      t: "column",
      verfahren: "add=oben",
      rows: [
        { carry: true, cells: [d1(1), d1(1), null] },
        { cells: ds("457") },
        { op: "+", cells: ds("385") },
        { cells: [d1(8), d1(4), d1(2)] },
      ],
      rules: [2],
      // je Spalte von rechts: Ergebnisziffer, dann der Übertrag über der nächsten Spalte
      entry: [[3, 2], [0, 1], [3, 1], [0, 0], [3, 0]],
    }], "7 + 5 = 12: schreibe 2, die 1 kommt oben über die Zehner.", "457 + 385 = 842")],
  },
  {
    name: "Schriftlich dividieren, Kurzform",
    steps: [step("Rechne schriftlich in der Kurzform: 852 : 3. Schreibe nur die Reste.", [{
      t: "column",
      verfahren: "div=kurz",
      rows: [
        { cells: ["8", "5", "2", ":", "3", "=", d1(2), d1(8), d1(4)] },
        { cells: [d1(2), "5", null, null, null, null, null, null, null] },
        { cells: [null, d1(1), "2", null, null, null, null, null, null] },
        { cells: [null, null, d1(0), null, null, null, null, null, null] },
      ],
      rules: [],
      // Quotientenziffer → Rest (mit heruntergeholter Ziffer daneben) → nächste Quotientenziffer …
      entry: [[0, 6], [1, 0], [0, 7], [2, 1], [0, 8], [3, 2]],
    }], "3 in 8 passt 2-mal, 2 · 3 = 6, bis 8 fehlen 2; hole die 5 herunter: 25.", "852 : 3 = 284")],
  },
];

export const NEW_SAMPLE_SPECS: SampleSpec[] = [
  ROUNDING_SAMPLE,
  {
    name: "Bruch mit Lücken im Satz",
    steps: [step("Erweitere mit 3.", [
      { t: "text", parts: ["Erweitere mit 3: ", frac(2, 5), " = ", frac(num(6), num(15, { mistakes: [{ value: 5, message: "Erweitere auch den Nenner." }] }))] },
      { t: "text", parts: ["Tabelle mit Brüchen:"] },
      { t: "table", head: [["Bruch"], ["erweitert mit 2"]], rows: [[[frac(1, 4)], [frac(num(2), num(8))]]] },
    ], "Zähler und Nenner werden mit derselben Zahl multipliziert.", "2/5 = (2·3)/(5·3) = 6/15; 1/4 = 2/8")],
  },
  {
    name: "Gemischte Zahl",
    steps: [step("Schreibe als gemischte Zahl.", [
      { t: "text", parts: [frac(11, 4), " = ", frac(num(3), 4, num(2))] },
      { t: "text", parts: ["Und umgekehrt: ", frac(3, 5, 1), " = ", frac(num(8), 5)] },
    ], "Wie viele ganze Viertel-Päckchen (4/4) stecken in 11/4?", "11/4 = 8/4 + 3/4 = 2 3/4; 1 3/5 = 5/5 + 3/5 = 8/5")],
  },
  {
    name: "Potenz",
    steps: [step("Ergänze.", [
      { t: "text", parts: ["2 · 2 · 2 · 2 · 2 = ", { pow: { base: 2, exp: num(5) } }] },
      { t: "text", parts: [{ pow: { base: 3, exp: 2 } }, " = ", num(9, { mistakes: [{ value: 6, message: "3² heißt 3 · 3, nicht 3 · 2." }] })] },
      { t: "text", parts: [{ pow: { base: num(10), exp: 3 } }, " = 1000"] },
    ], "Der Exponent sagt, wie oft die Basis mit sich selbst multipliziert wird.", "2 · 2 · 2 · 2 · 2 = 2⁵; 3² = 3 · 3 = 9; 10³ = 10 · 10 · 10 = 1000")],
  },
  {
    name: "Strecke, Strahl, Gerade",
    steps: [step("Welche Linie ist ein Strahl?", [
      {
        t: "figure", width: 12, height: 8, grid: true, items: [
          { k: "segment", from: [1, 1], to: [7, 1], label: "a" }, { k: "point", at: [1, 1], label: "A" }, { k: "point", at: [7, 1], label: "B" },
          { k: "segment", from: [2, 4], to: [6, 4], extend: "ray", label: "b" }, { k: "point", at: [2, 4], label: "C" },
          { k: "segment", from: [3, 7], to: [7, 7], extend: "line", label: "c", color: "accent" },
        ],
      },
      { t: "choice", options: ["a", "b", "c"], answer: [1] },
    ], "Ein Strahl hat einen Anfangspunkt, aber kein Ende.", "b beginnt in C und geht nach rechts unendlich weiter.")],
  },
  {
    name: "Parallel und senkrecht (Zeichnung)",
    steps: [step("Setze ∥ oder ⊥ ein.", [
      {
        t: "figure", width: 13, height: 9, grid: true, items: [
          { k: "segment", from: [2, 6], to: [10, 2], extend: "line", label: "g" },
          { k: "segment", from: [4, 8], to: [12, 4], extend: "line", label: "h", color: "accent" },
          { k: "segment", from: [5, 2], to: [7, 6], extend: "line", label: "k" },
          { k: "right-angle", at: [6, 4], a: [10, 2], b: [7, 6] },
          { k: "point", at: [6, 4], label: "S" },
        ],
      },
      { t: "text", parts: ["g ", sel(["∥", "⊥"], 0), " h"] },
      { t: "text", parts: ["g ", sel(["∥", "⊥"], 1), " k"] },
    ], "Parallele Geraden schneiden sich nie; senkrechte bilden einen rechten Winkel.", "g ∥ h und g ⊥ k (rechter Winkel bei S).")],
  },
  {
    name: "Rechteck mit Seitenlängen",
    steps: [step("Berechne den Umfang.", [
      {
        t: "figure", width: 12, height: 8, grid: true, items: [
          { k: "polygon", points: [[1, 7], [11, 7], [11, 1], [1, 1]], fill: true, sideLabels: ["5 cm", "3 cm", null, null] },
          { k: "right-angle", at: [1, 7], a: [11, 7], b: [1, 1] },
          { k: "point", at: [1, 7], label: "A" }, { k: "point", at: [11, 7], label: "B" }, { k: "point", at: [11, 1], label: "C" }, { k: "point", at: [1, 1], label: "D" },
        ],
      },
      { t: "text", parts: ["u = ", num(16, { unit: "cm", mistakes: [{ value: 15, message: "Das ist der Flächeninhalt – gesucht ist der Umfang." }, { value: 8, message: "Ein Rechteck hat vier Seiten." }] })] },
    ], "Der Umfang ist der Weg einmal ganz herum.", "u = 2 · 5 cm + 2 · 3 cm = 16 cm")],
  },
  {
    name: "Quader im Schrägbild",
    steps: [step("Wie lang sind alle Kanten zusammen?", [
      { t: "figure", width: 10, height: 8, grid: true, items: [{ k: "cuboid", at: [1, 7], a: 6, b: 4, c: 4, labels: { a: "3 cm", b: "2 cm", c: "2 cm" } }] },
      { t: "text", parts: ["Kantenlänge insgesamt: ", num(28, { unit: "cm", mistakes: [{ value: 7, message: "Jede Kantenlänge kommt viermal vor." }] })] },
    ], "Ein Quader hat 12 Kanten: je 4 gleich lange.", "4 · 3 cm + 4 · 2 cm + 4 · 2 cm = 28 cm")],
  },
  {
    name: "Würfelgebäude",
    steps: [step("Aus wie vielen Würfeln besteht das Gebäude?", [
      {
        t: "figure", width: 12, height: 10, items: [{
          k: "cubes", cells: [
            [0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0],
            [0, 1, 1], [1, 1, 1], [0, 0, 1],
            [0, 1, 2],
          ],
        }],
      },
      { t: "text", parts: ["Anzahl Würfel: ", num(10, { mistakes: [{ value: 9, message: "Denk an die Würfel, die unten versteckt sind." }, { value: 8, message: "Denk an die Würfel, die unten versteckt sind." }] })] },
    ], "Zähle Stockwerk für Stockwerk. Jeder Würfel oben braucht einen darunter.", "unten 6, Mitte 3, oben 1: 10 Würfel")],
  },
  {
    name: "Körpernetz",
    steps: [step("Welche Fläche liegt im Würfel gegenüber von A?", [
      {
        t: "figure", width: 8, height: 6, items: [{
          k: "net", size: 2, faces: [[2, 0], [0, 2], [2, 2], [4, 2], [6, 2], [2, 4]],
          marks: [{ face: 0, text: "1" }, { face: 1, text: "A" }, { face: 2, text: "2" }, { face: 3, text: "3" }, { face: 4, text: "4" }, { face: 5, text: "5" }],
        }],
      },
      { t: "choice", options: ["1", "2", "3", "4", "5"], answer: [2] },
    ], "Gegenüberliegende Flächen berühren sich im Netz nicht – in einer Reihe liegt eine dazwischen.", "In der Reihe A, 2, 3, 4 liegt 3 gegenüber von A.")],
  },
  {
    name: "Kästchen färben (3/4)",
    steps: [step("Färbe den Anteil.", [
      { t: "text", parts: ["Färbe ", frac(3, 4), " des Rechtecks."] },
      { t: "grid", cols: 6, rows: 5, polygons: [{ points: [[1, 1], [5, 1], [5, 4], [1, 4]] }], shade: { gap: "shade", answer: 9, cells: cellsOf(1, 1, 4, 3) } },
    ], "Teile das Rechteck in 4 gleich große Teile. Wie viele Kästchen hat ein Teil?", "12 Kästchen : 4 = 3 Kästchen je Viertel; 3 Viertel = 9 Kästchen")],
  },
  {
    name: "Fläche auf Karopapier",
    steps: [step("Wie groß ist die Fläche?", [
      { t: "grid", cols: 7, rows: 6, filled: [...cellsOf(1, 1, 2, 4), ...cellsOf(3, 3, 3, 2)], polygons: [{ points: [[1, 1], [3, 1], [3, 3], [6, 3], [6, 5], [1, 5]] }], caption: "1 Kästchen = 1 cm²" },
      { t: "text", parts: ["A = ", num(14, { unit: "cm²", mistakes: [{ value: 18, message: "Das ist der Umfang – gesucht sind die Kästchen innen." }] })] },
    ], "Zerlege die Figur in zwei Rechtecke.", "2 · 4 + 3 · 2 = 8 + 6 = 14 Kästchen = 14 cm²")],
  },
  {
    name: "Punkte im Koordinatensystem",
    steps: [step("Trage die Punkte P(6|2) und Q(2|5) ein.", [
      {
        t: "coord", xMax: 8, yMax: 6, points: [{ at: [1, 1], label: "A" }],
        place: [{ gap: "gridpoint", label: "P", answer: [6, 2] }, { gap: "gridpoint", label: "Q", answer: [2, 5] }],
      },
    ], "Erst nach rechts (x), dann nach oben (y).", "P: 6 nach rechts, 2 nach oben. Q: 2 nach rechts, 5 nach oben.")],
  },
  {
    name: "Viereck im Koordinatensystem",
    steps: [step("Setze D so, dass ABCD ein Rechteck ist.", [
      { t: "coord", xMax: 7, yMax: 5, points: [{ at: [1, 1], label: "A" }, { at: [6, 1], label: "B" }, { at: [6, 4], label: "C" }], polygons: [{ points: [[1, 1], [6, 1], [6, 4]] }], place: [{ gap: "gridpoint", label: "D", answer: [1, 4] }] },
    ], "D liegt über A und auf gleicher Höhe wie C.", "D(1|4)")],
  },
  {
    name: "Schriftlich addieren (Übertrag)",
    steps: [step("Rechne schriftlich: 457 + 385.", [addition(457, 385)], "Beginne rechts bei den Einern. 7 + 5 = 12: schreibe 2, übertrage 1.", "457 + 385 = 842")],
  },
  {
    name: "Schriftlich subtrahieren",
    steps: [step("Rechne schriftlich: 803 − 257.", [{
      t: "column",
      rows: [
        { cells: ["8", "0", "3"] },
        { op: "−", cells: ["2", "5", "7"] },
        { cells: [num(5, { width: 1 }), num(4, { width: 1 }), num(6, { width: 1 })] },
      ],
      rules: [1],
    }], "Beginne rechts: Von 7 bis 13 sind es 6, übertrage 1.", "803 − 257 = 546")],
  },
  {
    name: "Schriftlich multiplizieren",
    steps: [step("Rechne schriftlich: 243 · 32.", [{
      t: "column",
      rows: [
        { cells: ["2", "4", "3", "·", "3", "2"] },
        { cells: [null, null, num(7, { width: 1 }), num(2, { width: 1 }), num(9, { width: 1 }), null] },
        { op: "+", cells: [null, null, null, num(4, { width: 1 }), num(8, { width: 1 }), num(6, { width: 1 })] },
        { cells: [null, null, num(7, { width: 1 }), num(7, { width: 1 }), num(7, { width: 1 }), num(6, { width: 1 })] },
      ],
      rules: [0, 2],
    }], "Erst 243 · 3, dann 243 · 2 – eine Stelle weiter rechts. Dann addieren.", "243 · 3 = 729, 243 · 2 = 486; 7 290 + 486 = 7 776")],
  },
  {
    name: "Schriftlich dividieren",
    steps: [step("Rechne schriftlich: 852 : 3.", [{
      t: "column",
      rows: [
        { cells: ["8", "5", "2", ":", "3", "=", num(2, { width: 1 }), num(8, { width: 1 }), num(4, { width: 1 })] },
        { op: "−", cells: [num(6, { width: 1 }), null, null, null, null, null, null, null, null] },
        { cells: [num(2, { width: 1 }), num(5, { width: 1 }), null, null, null, null, null, null, null] },
        { op: "−", cells: [num(2, { width: 1 }), num(4, { width: 1 }), null, null, null, null, null, null, null] },
        { cells: [null, num(1, { width: 1 }), num(2, { width: 1 }), null, null, null, null, null, null] },
        { op: "−", cells: [null, num(1, { width: 1 }), num(2, { width: 1 }), null, null, null, null, null, null] },
        { cells: [null, null, num(0, { width: 1 }), null, null, null, null, null, null] },
      ],
      rules: [1, 3, 5],
    }], "Wie oft passt 3 in 8? Rechne mal, zieh ab, hol die nächste Ziffer herunter.", "852 : 3 = 284")],
  },
  ...METHOD_SAMPLES,
  {
    name: "Stellenwerttafel mit Nachkommastellen",
    steps: [step("Trage 3,075 in die Stellenwerttafel ein.", [
      { t: "placevalue", columns: ["Z", "E", "z", "h", "t"], rows: [[null, num(3), num(0), num(7), num(5)]], commaAfter: 1 },
      { t: "placevalue", columns: ["E", "z", "h", "t", "zt"], rows: [["0", "4", "0", "2", "5"]] },
    ], "Nach dem Komma: Zehntel, Hundertstel, Tausendstel.", "3 E, 0 z, 7 h, 5 t")],
  },
  {
    name: "Periodenstrich und Brüche in Kärtchen",
    steps: [step("Welche Zahl ist gleich 1/3?", [
      { t: "text", parts: ["Periodisch: 0,3\u0305 und 0,1\u03056\u0305 und 2,1\u03054\u03052\u0305 sowie 0,08\u03053\u0305."] },
      { t: "table", head: [["Bruch"], ["Dezimalzahl"]], rows: [[[frac(1, 6)], ["0,16\u0305"]], [[frac(5, 11)], ["0,4\u03055\u0305"]]] },
      { t: "choice", options: ["0,3\u0305", "0,33", "3/10", "1 1/3"], answer: [0] },
      { t: "text", parts: ["Auswahl: ", sel(["2/3", "3/4", "0,6\u0305"], 2)] },
      { t: "sort", items: ["2/3", "1/2", "1 1/4", "3/4"], answer: [1, 0, 3, 2], direction: "kleinste zuerst" },
      { t: "match", left: ["1/4", "0,5", "2 1/2"], right: ["1/2", "0,25", "2,5"], answer: [1, 0, 2] },
    ], "1 : 3 = 0,333…", "1/3 = 0,3\u0305 (Periode 3)")],
  },
  {
    name: "Negative Zahlen (Minus-Taste)",
    steps: [step("Welche Zahlen gehören zu A und B? Rechne dann.", [
      { t: "numberline", line: { start: -10, end: 10, step: 1, labelEvery: 5 }, labelGaps: [{ value: -7, label: "A", gap: num(-7, { signed: true }) }, { value: 3, label: "B", gap: num(3, { signed: true }) }] },
      { t: "text", parts: ["(−7) + 3 = ", num(-4, { signed: true, mistakes: [{ value: -10, message: "Plus 3 heißt 3 nach rechts." }] })] },
      { t: "text", parts: ["(−2,5) · 2 = ", num(-5, { signed: true, decimal: true })] },
    ], "Links von 0 stehen die negativen Zahlen. Die Minus-Taste schaltet das Vorzeichen um.", "A = −7, B = 3; −7 + 3 = −4; −2,5 · 2 = −5")],
  },
  {
    name: "Koordinatensystem: 4 Quadranten",
    steps: [step("Trage die Punkte A(−3|2), B(2|−1) und C(−1|−3) ein.", [
      {
        t: "coord", xMin: -5, xMax: 5, yMin: -4, yMax: 4, points: [{ at: [3, 3], label: "P" }],
        place: [{ gap: "gridpoint", label: "A", answer: [-3, 2] }, { gap: "gridpoint", label: "B", answer: [2, -1] }, { gap: "gridpoint", label: "C", answer: [-1, -3] }],
        connect: "closed",
      },
    ], "Negative x-Werte liegen links vom Ursprung, negative y-Werte darunter.", "A: 3 nach links, 2 nach oben; B: 2 nach rechts, 1 nach unten; C: 1 nach links, 3 nach unten.")],
  },
  {
    name: "Graph ablesen (Achsen mit Einheit)",
    steps: [step("Wie weit ist Lena nach 3 Stunden gefahren?", [
      {
        t: "coord", xMax: 6, yMax: 80, yStep: 10, xLabel: "Zeit in h", yLabel: "Weg in km", yLabelEvery: 20,
        lines: [{ points: [[0, 0], [2, 30], [3, 30], [6, 75]], label: "Lena" }, { points: [[0, 0], [6, 60]], dashed: true, color: "coral", label: "Tom" }],
      },
      { t: "text", parts: ["Nach 3 h: ", num(30, { unit: "km", tolerance: 2 })] },
    ], "Geh bei 3 h senkrecht nach oben bis zum Graphen und dann waagerecht zur Achse.", "Bei 3 h liegt Lenas Graph bei 30 km (Pause von 2 h bis 3 h).")],
  },
  {
    name: "Kreis, Bogen, Winkel, Parallelen",
    steps: [step("Wie groß ist der Radius?", [
      {
        t: "figure", width: 14, height: 9, grid: true, items: [
          { k: "circle", center: [4, 4.5], r: 3, label: "k" },
          { k: "segment", from: [4, 4.5], to: [7, 4.5], label: "r", color: "accent" }, { k: "point", at: [4, 4.5], label: "M" },
          { k: "arc", center: [4, 4.5], r: 3.8, from: 20, to: 160, dashed: true, color: "muted" },
          { k: "segment", from: [9, 8], to: [13, 8], parallel: 1 }, { k: "segment", from: [10, 5], to: [14, 5], parallel: 1 },
          { k: "segment", from: [9, 8], to: [10, 5], ticks: 1 }, { k: "segment", from: [13, 8], to: [14, 5], ticks: 1 },
          { k: "angle", at: [9, 8], a: [13, 8], b: [10, 5], label: "α" }, { k: "angle", at: [13, 8], a: [14, 5], b: [9, 8], label: "β", color: "coral" },
          { k: "segment", from: [9, 1], to: [13, 3] }, { k: "segment", from: [9, 1], to: [8, 3] }, { k: "angle", at: [9, 1], a: [13, 3], b: [8, 3], label: "140°", reflex: true, color: "muted" },
        ],
      },
      { t: "text", parts: ["r = ", num(1.5, { unit: "cm", decimal: true, mistakes: [{ value: 3, message: "Das ist der Durchmesser." }] })] },
    ], "Ein Kästchen ist 5 mm breit.", "3 Kästchen = 15 mm = 1,5 cm")],
  },
  {
    name: "Winkel messen (Geodreieck)",
    steps: [step("Miss den Winkel α mit dem Geodreieck.", [
      {
        t: "figure", width: 14, height: 9, tool: "geodreieck", items: [
          { k: "segment", from: [3, 7], to: [12, 7], extend: "ray" }, { k: "segment", from: [3, 7], to: [8.36, 2.5], extend: "ray" },
          { k: "angle", at: [3, 7], a: [12, 7], b: [8.36, 2.5], label: "α" }, { k: "point", at: [3, 7], label: "S" },
        ],
      },
      { t: "text", parts: ["α = ", num(40, { unit: "°", tolerance: 2, mistakes: [{ value: 140, message: "Du hast an der falschen Skala abgelesen – α ist spitz." }] })] },
    ], "Lege die Null des Geodreiecks auf den Scheitel S und die lange Kante auf einen Schenkel.", "α ist spitz, etwa 40°.")],
  },
  {
    name: "Winkel zeichnen (Schenkel drehen)",
    steps: [step("Zeichne am Scheitel S einen Winkel von 65°. Miss mit dem Geodreieck.", [
      { t: "figure", width: 14, height: 9, tool: "geodreieck", items: [{ k: "point", at: [4, 8], label: "S" }], angle: { gap: "angle", at: [4, 8], from: [12, 8], answer: 65, label: "α" } },
    ], "Der zweite Schenkel dreht sich gegen den Uhrzeigersinn vom ersten weg.", "Nullpunkt auf S, lange Kante auf den ersten Schenkel, bei 65° markieren.")],
  },
  {
    name: "Spiegeln auf Kästchenpapier",
    steps: [step("Spiegle das Dreieck ABC an der Achse a. Setze A′, B′ und C′.", [
      {
        t: "grid", cols: 12, rows: 8, polygons: [{ points: [[1, 1], [4, 2], [2, 6]] }],
        lines: [{ from: [6, 0], to: [6, 8], extend: "line", dashed: true, color: "coral", label: "a" }],
        points: [{ at: [1, 1], label: "A" }, { at: [4, 2], label: "B" }, { at: [2, 6], label: "C" }],
        place: [{ gap: "gridpoint", label: "A′", answer: [11, 1] }, { gap: "gridpoint", label: "B′", answer: [8, 2] }, { gap: "gridpoint", label: "C′", answer: [10, 6] }],
        connect: "closed",
      },
    ], "Zähle die Kästchen bis zur Achse und auf der anderen Seite gleich weit weiter.", "A liegt 5 Kästchen links der Achse → A′ 5 Kästchen rechts davon.")],
  },
  {
    name: "Symmetrisch ergänzen (genaue Kästchen)",
    steps: [step("Ergänze die Figur achsensymmetrisch zur Achse.", [
      {
        t: "grid", cols: 10, rows: 6, filled: [[2, 1], [3, 1], [4, 1], [3, 2], [4, 2], [4, 3], [4, 4]],
        lines: [{ from: [5, 0], to: [5, 6], extend: "line", dashed: true, color: "coral" }],
        shade: { gap: "shade", answer: 7, cells: cellsOf(5, 0, 5, 6), exact: [[5, 1], [6, 1], [7, 1], [5, 2], [6, 2], [5, 3], [5, 4]] },
      },
    ], "Jedes Kästchen hat sein Spiegelbild gleich weit rechts von der Achse.", "Die rechte Hälfte ist das Spiegelbild der linken.")],
  },
  {
    name: "Terme (freie Eingabe)",
    steps: [step("Schreibe als Term und fasse zusammen.", [
      { t: "text", parts: ["Das Doppelte von x, vermehrt um 3: ", { gap: "term", answer: "2x + 3", mistakes: [{ term: "2(x+3)", message: "Erst verdoppeln, dann 3 dazu." }] }] },
      { t: "text", parts: ["3x + 5 + 2x − 1 = ", { gap: "term", answer: "5x + 4", form: "combined" }] },
      { t: "text", parts: ["2(a + 3b) − a = ", { gap: "term", answer: "a + 6b", form: "combined" }] },
      { t: "text", parts: ["Fläche: ", { gap: "term", answer: "x²", vars: ["x", "y"] }, " cm²"] },
    ], "Gleichartige Glieder (nur x, nur Zahlen) kannst du zusammenfassen.", "2x + 3; 5x + 4; a + 6b; x²")],
  },
  {
    name: "Kreisdiagramm lesen",
    steps: [step("Welcher Anteil der Klasse kommt mit dem Bus?", [
      { t: "pie", title: "Schulweg der 6b", labels: ["Bus", "Fahrrad", "zu Fuß", "Auto"], values: [12, 6, 4, 2] },
      { t: "text", parts: ["Mit dem Bus: ", frac(num(1), num(2)), " der Klasse"] },
    ], "Der Bus-Teil ist ein Halbkreis.", "12 von 24 = 1/2")],
  },
  {
    name: "Kreisdiagramm zeichnen",
    steps: [step("Stelle das Kreisdiagramm ein: Bus 50 %, Fahrrad 25 %, zu Fuß 25 %.", [
      { t: "pie", labels: ["Bus", "Fahrrad", "zu Fuß"], draw: { gap: "pie", answer: [180, 90, 90], snap: 15 } },
    ], "50 % sind ein Halbkreis, 25 % ein Viertelkreis.", "Bus 180°, Fahrrad 90°, zu Fuß 90°")],
  },
  {
    name: "Streifendiagramm",
    steps: [step("Wie viel Prozent sind Mädchen?", [
      { t: "strip", title: "Klasse 6b", labels: ["Mädchen", "Jungen"], values: [60, 40], scale: true },
      { t: "text", parts: ["Mädchen: ", num(60, { unit: "%" })] },
      { t: "text", parts: ["Stelle jetzt ein: rot 30 %, grün 50 %, blau 20 %."] },
      { t: "strip", labels: ["rot", "grün", "blau"], colors: ["coral", "green", "blue"], draw: { gap: "strip", answer: [30, 50, 20], snap: 5 } },
    ], "Lies an der Prozentskala ab.", "60 %; Grenzen bei 30 % und 80 %")],
  },
  {
    name: "Uhr, Glücksrad, Waage",
    steps: [step("Beantworte die Fragen zu den Bildern.", [
      { t: "clock", h: 3, m: 40 },
      { t: "text", parts: ["Wie viele Minuten bis 4 Uhr? ", num(20, { unit: "min" })] },
      { t: "wheel", pointer: true, sectors: [{ color: "green", label: "1" }, { color: "coral", label: "2" }, { color: "blue", label: "3" }, { color: "coral", label: "2" }, { color: "yellow", label: "4", weight: 2 }] },
      { t: "text", parts: ["Wie viele Felder zeigen die 2? ", num(2)] },
      { t: "balance", left: { boxes: 2, weights: [3] }, right: { weights: [5, 4] } },
      { t: "text", parts: ["Ein Päckchen x wiegt ", num(3)] },
    ], "Bei der Waage: Nimm auf beiden Seiten 3 weg.", "3:40 → 20 min; zwei Felder mit 2; 2x + 3 = 9 → x = 3")],
  },
  {
    name: "Pfeile am Zahlenstrahl, offene Antworten",
    steps: [step("Rechne mit dem Zahlenstrahl. Gib dann zwei verschiedene Zahlen an, für die 2 · x < −3 gilt.", [
      { t: "numberline", line: { start: -8, end: 4, step: 1, labelEvery: 2 }, arrows: [{ from: -5, to: 2, label: "+7" }, { from: 2, to: -1, label: "−3" }] },
      { t: "text", parts: ["(−5) + 7 − 3 = ", num(-1, { signed: true })] },
      { t: "text", parts: ["x = ", num(-2, { signed: true, decimal: true, accept: "2*x < -3", distinct: "x" }), " und x = ", num(-3, { signed: true, decimal: true, accept: "2*x < -3", distinct: "x" })] },
    ], "Plus geht nach rechts, minus nach links.", "(−5) + 7 = 2, 2 − 3 = −1; z. B. −2 und −3 (alle Zahlen kleiner als −1,5)")],
  },
  {
    name: "Kreuzzahlrätsel",
    steps: [step("Fülle das Kreuzzahlrätsel aus.", [
      {
        t: "crossnumber",
        cells: [
          [sel(["+", "−"], 1), num(1, { width: 1 }), num(2, { width: 1 }), null],
          [null, num(5, { width: 1 }), ",", num(4, { width: 1 })],
          [null, num(0, { width: 1 }), null, null],
        ],
        numbers: [{ at: [0, 0], n: 1 }, { at: [0, 1], n: 2 }, { at: [1, 1], n: 3 }],
        across: ["1: (−3) · 4", "3: 10,8 : 2"],
        down: ["2: 3 · 50"],
      },
    ], "Vorzeichen, Komma und jede Ziffer bekommen ein eigenes Kästchen.", "−12; 150; 5,4")],
  },
  {
    name: "Kürzen, Anmerkungen, Doppelskala",
    steps: [step("Rechne und kürze vollständig.", [
      { t: "text", parts: [frac(3, 4), " · ", frac(2, 9), " = ", { frac: { num: num(1), den: num(6), reduce: "remark" } }] },
      { t: "text", parts: ["1,5 m = ", num(150, { unit: "cm", mistakes: [{ value: 1.5, message: "Stimmt – aber gib das Ergebnis in cm an.", remark: true }] })] },
      { t: "numberline", line: { start: 0, end: 5, step: 0.5, labelEvery: 1 }, unit: "kg", scale2: { start: 0, end: 15, step: 1.5, labelEvery: 3, unit: "€" }, labelGaps: [{ value: 3, label: "A", gap: num(9, { unit: "€" }) }] },
    ], "Kürze vor dem Multiplizieren: 3 und 9, 2 und 4.", "3/4 · 2/9 = 6/36 = 1/6; 150 cm; 3 kg kosten 9 €")],
  },
  {
    name: "Bruch mit optionalem Ganzen",
    steps: [step("Rechne. Schreibe gemischte Zahlen, wenn es geht.", [
      { t: "text", parts: [frac(3, 4), " + ", frac(2, 4), " = ", { frac: { whole: num(1, { optional: true }), num: num(1), den: num(4), mixed: "remark", reduce: "remark" } }] },
      { t: "text", parts: [frac(1, 6), " + ", frac(2, 6), " = ", { frac: { whole: num(0, { optional: true }), num: num(1), den: num(2), mixed: "remark", reduce: "remark" } }] },
    ], "Addiere die Zähler, der Nenner bleibt.", "3/4 + 2/4 = 5/4 = 1 1/4; 1/6 + 2/6 = 3/6 = 1/2")],
  },
  {
    name: "Konstruieren mit Zirkel",
    steps: [step("Zeichne um A und um B Kreise mit gleichem Radius (größer als die halbe Strecke). Setze die Schnittpunkte P und Q.", [
      {
        t: "figure", width: 14, height: 10, grid: true, items: [
          { k: "segment", from: [4, 5], to: [10, 5] }, { k: "point", at: [4, 5], label: "A" }, { k: "point", at: [10, 5], label: "B" },
        ],
        compass: [
          { gap: "circle", center: [4, 5], r: 4, rMin: 3.2, rMax: 6, label: "Kreis um A" },
          { gap: "circle", center: [10, 5], r: 4, rMin: 3.2, rMax: 6, sameRadiusAs: 0, label: "Kreis um B" },
        ],
        place: [
          { gap: "gridpoint", label: "P", answer: [7, 5 - Math.sqrt(7)], onLine: [[7, 0], [7, 10]] },
          { gap: "gridpoint", label: "Q", answer: [7, 5 + Math.sqrt(7)], onLine: [[7, 0], [7, 10]] },
        ],
      },
    ], "Stich in A ein, zieh den Radius über die Mitte hinaus auf. Dann dasselbe um B.", "Die Schnittpunkte P und Q liegen auf der Mittelsenkrechten von AB.")],
  },
  {
    name: "Kreise im Koordinatensystem, Uhrzeigersinn, Hilfslinien, Geld",
    steps: [step("Zeichne den Kreis um M mit r = 3. Zeichne dann den Winkel im Uhrzeigersinn, stelle das Diagramm ein und rechne.", [
      { t: "coord", xMin: -4, xMax: 6, yMin: -4, yMax: 5, points: [{ at: [1, 1], label: "M" }, { at: [4, 1], label: "R" }], circles: [{ center: [1, 1], r: 2, dashed: true, color: "muted" }], compass: [{ gap: "circle", center: [1, 1], r: 3, label: "Kreis um M" }] },
      {
        t: "figure", width: 14, height: 9, tool: "geodreieck",
        items: [{ k: "point", at: [4, 2], label: "S" }, { k: "arc", center: [4, 2], r: 3, from: 180, to: 270, dashed: true, color: "muted" }],
        angle: { gap: "angle", at: [4, 2], from: [12, 2], answer: 50, clockwise: true, fixedLength: 6, length: 6 },
      },
      { t: "pie", labels: ["ja", "nein"], guides: 8, draw: { gap: "pie", answer: [225, 135], snap: 45 } },
      { t: "text", parts: ["3 · 0,50 € = ", num(1.5, { money: true, unit: "€" })] },
    ], "Der Radius ist der Abstand vom Mittelpunkt zum Kreis.", "Kreis um M(1|1) mit r = 3; 50° im Uhrzeigersinn; 5/8 ja; 1,50 €")],
  },
  {
    name: "Zweimal spiegeln (Punkte fallen zusammen)",
    steps: [step("Spiegle P an a zu P′ und P′ an b zu P″.", [
      {
        t: "grid", cols: 12, rows: 6,
        lines: [{ from: [4, 0], to: [4, 6], extend: "line", dashed: true, color: "coral", label: "a" }, { from: [0, 3], to: [12, 3], extend: "line", dashed: true, color: "coral", label: "b" }],
        points: [{ at: [2, 3], label: "P" }],
        place: [{ gap: "gridpoint", label: "P′", answer: [6, 3] }, { gap: "gridpoint", label: "P″", answer: [6, 3] }],
      },
    ], "P′ liegt auf der Achse b – dann ist P″ derselbe Punkt.", "P′(6|3) liegt auf b, also P″ = P′.")],
  },
  {
    name: "Sortieren mit gleichrangigen Schritten",
    steps: [step("Bringe die Schritte der Konstruktion in eine richtige Reihenfolge.", [
      { t: "sort", items: ["Kreis um B zeichnen", "Strecke AB zeichnen", "Kreis um A zeichnen", "Schnittpunkte verbinden"], answer: [1, 2, 0, 3], groups: [[0, 2]], direction: "zuerst oben" },
    ], "Die beiden Kreise kannst du in beliebiger Reihenfolge zeichnen.", "AB, dann die Kreise um A und B (egal welcher zuerst), dann die Schnittpunkte verbinden.")],
  },
  {
    name: "Gleichung aufstellen",
    steps: [step("Stelle eine Gleichung auf und löse sie.", [
      { t: "text", parts: ["Das Dreifache einer Zahl x, vermehrt um 2, ergibt 11: ", { gap: "equation", answer: "3x + 2 = 11", form: "model" }] },
      { t: "text", parts: ["Lösung: ", { gap: "equation", answer: "x = 3", form: "solved", mistakes: [{ equation: "3 = x", message: "Stimmt – schreib x links.", remark: true }] }] },
    ], "Übersetze Satz für Satz: das Dreifache von x ist 3x.", "3x + 2 = 11 | − 2 → 3x = 9 | : 3 → x = 3")],
  },
  {
    name: "Lösungsweg und Warum (Zahl, Auswahl, Term)",
    steps: [
      {
        instruction: "Runde 4 372 auf Hunderter.",
        content: [{ t: "text", parts: ["4 372 ≈ ", num(4400, {
          mistakes: [
            { value: 4300, message: "Du hast abgerundet.", why: "Beim Runden auf Hunderter entscheidet die Ziffer **rechts** von der Hunderterstelle – das ist die Zehnerziffer. Ist sie 5 oder größer, wird aufgerundet. Schau also, welche Ziffer bei 4 372 an der Zehnerstelle steht." },
            { value: 4370, message: "Das ist auf Zehner gerundet.", why: "Du hast die richtige Regel benutzt, aber an der falschen Stelle: Gefragt sind **Hunderter**. Nach dem Runden müssen Zehner und Einer 0 sein." },
            { value: 4000, message: "Das ist auf Tausender gerundet.", why: "Gerundet werden soll auf Hunderter, nicht auf Tausender. Nur die Zehner und Einer werden zu 0 – die Hunderterziffer bleibt stehen oder wird um 1 größer." },
            { value: 4472, message: "Die Zehner und Einer müssen 0 werden.", why: "Beim Runden auf Hunderter werden alle Stellen rechts von den Hundertern zu 0. Du hast die Hunderterziffer erhöht, aber die Zehner und Einer stehen gelassen." },
          ],
        })] }],
        hint: "Schau auf die Zehnerziffer.",
        explanation: "Zehnerziffer 7 → aufrunden: 4 400",
        worked: [
          { text: "Gerundet wird auf **Hunderter**. Entscheidend ist die Ziffer rechts daneben: die **Zehnerziffer**.", show: [{ t: "placevalue", columns: ["T", "H", "Z", "E"], rows: [["4", "3", "7", "2"]] }] },
          { text: "Die Zehnerziffer ist 7. Das ist 5 oder mehr, also wird **aufgerundet**: Die Hunderterziffer 3 wird zu 4." },
          { text: "Zehner und Einer werden zu 0. Ergebnis: **4 372 ≈ 4 400**." },
        ],
      },
      {
        instruction: "Setze das richtige Zeichen ein und schreibe als Term.",
        content: [
          { t: "text", parts: ["45 302 ", { gap: "select", options: ["<", "=", ">"], answer: 0, mistakes: [{ option: 2, message: "Andersherum.", why: "Beide Zahlen haben gleich viele Stellen, also vergleichst du von links. Bei Zehntausendern, Tausendern und Hundertern sind sie gleich – erst die Zehnerziffer entscheidet." }] }, " 45 320"] },
          { t: "text", parts: ["Das Doppelte von x, vermehrt um 3: ", { gap: "term", answer: "2x + 3", mistakes: [{ term: "2(x+3)", message: "Erst verdoppeln, dann 3 dazu.", why: "Mit der Klammer wird die 3 mitverdoppelt. Im Satz steht aber: erst x verdoppeln, **danach** 3 dazuzählen." }, { term: "x + 2 + 3", message: "Doppelte heißt mal 2.", why: "„Das Doppelte“ bedeutet: zweimal so viel, also mal 2 – nicht plus 2." }] }] },
        ],
        hint: "Vergleiche Stelle für Stelle von links.",
        explanation: "45 302 < 45 320; 2x + 3",
        worked: [
          { text: "Beim Vergleichen zuerst die Stellenzahl: beide haben 5 Stellen. Dann von links: 4 = 4, 5 = 5, 3 = 3, **0 < 2** bei den Zehnern." },
          { text: "„Das Doppelte von x“ ist 2 · x = 2x; „vermehrt um 3“ heißt + 3. Zusammen: **2x + 3**." },
        ],
      },
    ],
  },
  {
    name: "Lösungsweg und Warum (Auswahl, Zuordnen, Säule, Punkt, Kästchen)",
    steps: [
      {
        instruction: "Welche Zahl ist auf Hunderter gerundet 800?",
        content: [{ t: "choice", options: ["749", "781", "851", "708"], answer: [1], mistakes: [
          { option: 0, message: "749 wird auf 700 gerundet.", why: "Die Zehnerziffer von 749 ist 4 – das ist kleiner als 5, also wird abgerundet. Nur Zahlen ab 750 werden auf 800 aufgerundet." },
          { option: 2, message: "851 wird auf 900 gerundet.", why: "Bei 851 ist die Zehnerziffer 5, also wird aufgerundet – auf den nächsten Hunderter über 800." },
          { option: 3, message: "708 wird auf 700 gerundet.", why: "708 liegt ganz nah bei 700. Die Zehnerziffer ist 0, also abrunden." },
        ] }],
        hint: "Ab 750 wird auf 800 aufgerundet, bis 849 abgerundet.",
        explanation: "781 ≈ 800",
        worked: [
          { text: "Auf 800 werden alle Zahlen von **750 bis 849** gerundet.", show: [{ t: "numberline", line: { start: 700, end: 900, step: 10, labelEvery: 50 }, dashed: [750, 850], marks: [{ value: 800, label: "M" }] }] },
          { text: "Nur **781** liegt in diesem Bereich." },
        ],
      },
      {
        instruction: "Ordne zu und zeichne.",
        content: [
          { t: "match", left: ["3 m", "45 cm"], right: ["300 cm", "450 mm", "30 cm"], answer: [0, 1], mistakes: [{ left: 0, right: 2, message: "1 m sind 100 cm.", why: "Zwischen Meter und Zentimeter liegt der Faktor 100, nicht 10. 3 m sind also 3 · 100 cm." }] },
          { t: "bars", orientation: "vertical", labels: ["Mo", "Di"], values: [4, { gap: "bar", answer: 7, mistakes: [{ value: 6, message: "Zähle die Linien noch einmal.", why: "Beginne bei 0 und zähle jede Linie der Achse – die unterste Linie ist 0, nicht 1." }] }], axisStep: 1, max: 10 },
          { t: "numberline", line: { start: 0, end: 100, step: 10, labelEvery: 50 }, point: { gap: "point", answer: 70, tolerance: 0, mistakes: [{ value: 60, message: "Ein Strich zu wenig.", why: "Ein Strich bedeutet hier 10. Zähle von 0 aus in Zehnerschritten bis zur gesuchten Zahl." }] } },
          { t: "grid", cols: 6, rows: 5, polygons: [{ points: [[1, 1], [5, 1], [5, 4], [1, 4]] }], shade: { gap: "shade", answer: 6, cells: cellsOf(1, 1, 4, 3), mistakes: [{ count: 4, message: "Das ist ein Drittel.", why: "Die Figur hat 12 Kästchen. Für die Hälfte teilst du durch 2, nicht durch 3." }] } },
        ],
        hint: "1 m = 100 cm; zähle die Linien von 0.",
        explanation: "3 m = 300 cm, 45 cm = 450 mm; Di: 7; 70; 6 Kästchen",
        worked: [
          { text: "3 m = 3 · 100 cm = **300 cm**; 45 cm = 45 · 10 mm = **450 mm**." },
          { text: "Bei der Säule zählst du von der Grundlinie 0 aus die Linien hoch bis 7." },
          { text: "Die Hälfte von 12 Kästchen sind **6 Kästchen**.", show: [{ t: "grid", cols: 6, rows: 5, filled: cellsOf(1, 1, 2, 3), polygons: [{ points: [[1, 1], [5, 1], [5, 4], [1, 4]] }] }] },
        ],
      },
    ],
  },
  {
    name: "Punkt setzen mit Warum",
    steps: [{
      instruction: "Trage P(4|1) ein.",
      content: [{ t: "coord", xMax: 6, yMax: 4, place: [{ gap: "gridpoint", label: "P", answer: [4, 1], mistakes: [{ at: [1, 4], message: "x und y vertauscht.", why: "Die erste Zahl sagt, wie weit du nach **rechts** gehst, die zweite, wie weit nach **oben**. Du bist zuerst nach oben gegangen." }] }] }],
      hint: "Erst nach rechts, dann nach oben.",
      explanation: "4 nach rechts, 1 nach oben.",
      worked: [{ text: "Starte im Ursprung (0|0)." }, { text: "Gehe **4** Kästchen nach rechts und dann **1** Kästchen nach oben." }],
    }],
  },
  {
    name: "Flächen einfärben, freiwilliger Übertrag",
    steps: [step("Rechne schriftlich: 356 + 278. Die Überträge kannst du notieren.", [
      {
        t: "figure", width: 12, height: 5, grid: true, items: [
          { k: "polygon", points: [[1, 1], [5, 1], [5, 4], [1, 4]], fill: "coral", label: "A" },
          { k: "polygon", points: [[6, 1], [11, 1], [11, 4], [6, 4]], fill: "muted", hatch: "accent", label: "B" },
        ],
      },
      {
        t: "column",
        rows: [
          { cells: [null, "3", "5", "6"] },
          { op: "+", cells: [null, "2", "7", "8"] },
          { carry: true, cells: [num(0, { width: 1, free: true }), num(0, { width: 1, free: true }), num(0, { width: 1, free: true }), null] },
          { cells: [null, num(6, { width: 1 }), num(3, { width: 1 }), num(4, { width: 1 })] },
        ],
        rules: [2],
      },
    ], "Beginne rechts: 6 + 8 = 14, schreibe 4, übertrage 1.", "356 + 278 = 634")],
  },
  {
    name: "Mehrere Würfelgebäude",
    steps: [step("Wie viele Würfel hat jedes Gebäude?", [
      { t: "figure", width: 16, height: 8, items: [
        { k: "cubes", cells: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]], label: "A" },
        { k: "cubes", cells: [[0, 0, 0], [0, 0, 1], [0, 0, 2]], label: "B" },
        { k: "cubes", cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 1, 0], [1, 0, 1]], label: "C" },
      ] },
      { t: "figure", width: 20, height: 9, items: [
        { k: "cubes", cells: [[0, 0, 0], [0, 0, 1]], at: [2, 7], label: "Figur 1" },
        { k: "cubes", cells: [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], at: [8, 7], label: "Figur 2" },
      ] },
      { t: "figure", width: 18, height: 10, items: [{ k: "cubes", cells: [[0, 0, 0], [3, 0, 0], [3, 0, 1], [6, 0, 0], [6, 0, 1], [6, 0, 2]] }] },
      { t: "text", parts: ["A: ", num(4), "  B: ", num(3), "  C: ", num(5)] },
    ], "Zähle auch verdeckte Würfel.", "A 4, B 3, C 5")],
  },
];
