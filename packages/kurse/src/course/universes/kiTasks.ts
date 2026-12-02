import type { Task } from "../engine.ts";
import { ki, type KiSetup } from "./ki.ts";
import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";

/**
 * Level der Welt „KI-Labor“ (alle Kapitel der Welt, in Kursreihenfolge):
 *  1. „Daten auswerten“: Datensätze, Merkmale, Summe, Mittelwert, Filter, Häufigkeiten.
 *  2. „Klassifizieren mit Regeln“: Schwelle, Entscheidungsbaum, nächster Nachbar, Training und Test.
 *  3. „Das Perzeptron“: gewichtete Summe, Aktivierung, Lernregel, Training, AND/OR/XOR.
 *
 * Jede Runde kommt aus `setup.random` (feste Seeds, siehe `vary` in ki.ts). Ein Level zeigt immer dieselbe Welt;
 * versteckte Zufallsrunden (`extraRounds`) verhindern, dass feste Antworten genügen.
 */

/** Feste Zufallsrunde aus einem Seed (die Vorgabe `random` bleibt für versteckte Runden erhalten). */
function seeded(seed: number): () => number {
  let cursor = seed >>> 0;
  return () => {
    cursor = (cursor + 0x6d2b79f5) >>> 0;
    let value = Math.imul(cursor ^ (cursor >>> 15), cursor | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
const round = (base: Omit<KiSetup, "rows"> & { rows?: number[][] }, seed = 11): KiSetup =>
  ki.vary!({ rows: [], ...structuredClone(base) } as KiSetup, seeded(seed)) as KiSetup;
/** Fester Randfall: wird bewertet, erscheint aber nie als sichtbare Welt (dort gilt `random`). */
const edge = (base: KiSetup, explicit: Partial<KiSetup>): KiSetup => ({ ...base, ...explicit });

/** Vergleiche gehören zum Baustein „logic“, Zählvariablen zu „set“; beides kommt zu „if“, „while“ und „for“ dazu. */
const kiTasksFor = (chapter: string, specs: WorldTaskSpec[]): Task[] =>
  worldTasks(
    "ki",
    chapter,
    specs.map((spec) => {
      const extra = new Set<string>();
      if (spec.available.some((name) => ["if", "while"].includes(name))) extra.add("logic");
      if (spec.available.some((name) => ["for", "while", "define"].includes(name))) extra.add("set");
      const add = [...extra].filter((name) => !spec.available.includes(name));
      return add.length ? { ...spec, available: [...spec.available, ...add] } : spec;
    }),
  );

const data = ["rowCount", "feature"];
const test = ["testRowCount", "testFeature"];
const calc = ["set", "math"];

// ---------------------------------------------------------------- Kapitel 1

const daten = (id: string) => `ki-daten-${id}`;

const s1 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "countFirst",
  labels: ["Anzahl der Datensätze", "Gewicht von Datensatz 0"],
  random: { kind: "plain", n: [6, 9] },
});
const s2 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "sum",
  labels: ["Summe der Gewichte"],
  random: { kind: "plain", n: [6, 10] },
});
const s3 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "mean",
  labels: ["Mittelwert des Gewichts"],
  random: { kind: "plain", n: [6, 10] },
});
const s4 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "extremes",
  labels: ["größtes Gewicht", "Nummer des Datensatzes mit dem größten Gewicht", "kleinstes Gewicht"],
  random: { kind: "plain", n: [7, 11] },
});
const s5 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "countAbove",
  labels: ["Anzahl der Früchte über der Grenze"],
  random: { kind: "plain", n: [8, 12] },
});
const s6 = round({
  theme: "obst",
  markRule: [
    { feature: "gewicht", op: ">", t: 150 },
    { feature: "laenge", op: "<", t: 100 },
  ],
  random: { kind: "plain", n: [10, 14] },
});
const s7 = round({
  theme: "obst",
  answer: "classCounts",
  labels: ["Zahl der Äpfel (Klasse 0)", "Zahl der Birnen (Klasse 1)"],
  random: { kind: "plain", n: [14, 20], p: 0.15 },
});
const s8 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "classMeans",
  labels: ["Mittelwert der Äpfel", "Mittelwert der Birnen"],
  random: { kind: "plain", n: [10, 14] },
});
const s9 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "bins",
  bins: { start: 100, width: 30, count: 5 },
  labels: ["100 bis 129 g", "130 bis 159 g", "160 bis 189 g", "190 bis 219 g", "220 bis 249 g"],
  random: { kind: "bins", n: [16, 24] },
});
const s10 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "outliers",
  dev: 30,
  labels: [],
  random: { kind: "outlier", n: [9, 13] },
});
const s11 = round({
  theme: "obst",
  feature: "gewicht",
  answer: "sorted",
  labels: [],
  random: { kind: "plain", n: [6, 9] },
});

const datenTasks = kiTasksFor("welt-ki-daten", [
  {
    id: daten("tabelle"),
    title: "Die Datentabelle",
    subtitle: "Datensätze und Merkmale",
    description:
      "Daten stehen in einer Tabelle. Jede Zeile ist ein Datensatz, hier eine Frucht. Jede Spalte ist ein Merkmal, hier gewicht und laenge. Die Datensätze haben die Nummern 0, 1, 2 und so weiter. Gib aus, wie viele Datensätze es gibt und wie schwer der Datensatz 0 ist.",
    concept: "Datensatz und Merkmal",
    difficulty: 1,
    setups: [s1],
    available: [...data, "write"],
    starter: "write(row_count())\n",
    solution: 'write(row_count())\nwrite(feature(0, "gewicht"))\n',
    hint: "Zwei Zahlen sollen herauskommen. Die erste verrät dir „Anzahl der Datensätze“, die zweite ein Merkmal von Datensatz 0.",
    tips: [
      "Du brauchst zwei Ausgaben, nacheinander: zuerst die Anzahl, dann das Gewicht.",
      "Mit „Merkmal … von Datensatz …“ holst du einen Wert aus der Tabelle. Du nennst die Nummer des Datensatzes und den Namen der Spalte.",
      'Der erste Datensatz hat die Nummer 0. Das Merkmal heißt "gewicht" (mit Anführungszeichen).',
    ],
    check: {
      prompt: "Eine Tabelle hat 8 Datensätze. Welche Nummer hat der letzte?",
      answer: "7, denn die Nummern beginnen bei 0.",
      distractors: ["8, denn es gibt 8 Datensätze.", "0, denn der letzte steht ganz unten."],
      explanation:
        "Gezählt wird ab 0. Bei 8 Datensätzen heißen sie 0 bis 7. Darum ist die Anzahl immer um 1 größer als die letzte Nummer.",
      misconception: "Die Nummern der Datensätze beginnen bei 1",
    },
    requirements: { types: ["write"], extraRounds: 2 },
  },
  {
    id: daten("summe"),
    title: "Alle Gewichte zusammenzählen",
    subtitle: "Durch die Tabelle laufen und summieren",
    description:
      "Um viele Datensätze auszuwerten, gehst du die Tabelle Zeile für Zeile durch. Eine Schleife läuft über alle Nummern. Eine Variable sammelt dabei die Summe. Gib die Summe aller Gewichte aus.",
    concept: "Schleife über Datensätze, Summe",
    difficulty: 1,
    setups: [s2],
    available: [...data, "for", ...calc, "write"],
    starter: "summe = 0\n",
    solution:
      'summe = 0\nfor i in range(row_count()):\n    summe = summe + feature(i, "gewicht")\nwrite(summe)\n',
    hint: "Starte bei 0. In jedem Schleifendurchlauf kommt das Gewicht eines Datensatzes dazu.",
    tips: [
      "Die Schleife läuft von 0 bis vor die Anzahl der Datensätze. Die Zählvariable ist die Nummer des Datensatzes.",
      "In der Schleife wird die Summe größer: die neue Summe ist die alte Summe plus das Gewicht von Datensatz i.",
      "Gib die Summe erst nach der Schleife aus, nicht mitten drin.",
    ],
    check: {
      prompt: "Warum steht „summe = 0“ vor der Schleife?",
      answer: "Die Summe braucht einen Startwert, zu dem die Gewichte dazukommen.",
      distractors: [
        "Weil die Schleife sonst nicht anfängt zu laufen.",
        "Weil das erste Gewicht immer 0 ist.",
      ],
      explanation:
        "Eine Variable muss einen Wert haben, bevor man etwas zu ihr addiert. Bei einer Summe ist das die 0, denn sie verändert das Ergebnis nicht.",
      misconception: "Ohne Startwert zählt die Variable von selbst",
    },
    requirements: { types: ["for", "write"], extraRounds: 2 },
  },
  {
    id: daten("mittelwert"),
    title: "Der Mittelwert",
    subtitle: "Summe durch Anzahl",
    description:
      "Der Mittelwert sagt, wie groß ein Merkmal im Durchschnitt ist. Du bekommst ihn, wenn du die Summe durch die Anzahl teilst. Berechne den Mittelwert des Gewichts und gib ihn aus.",
    concept: "Mittelwert",
    difficulty: 2,
    setups: [s3],
    available: [...data, "for", ...calc, "write"],
    starter:
      'summe = 0\nfor i in range(row_count()):\n    summe = summe + feature(i, "gewicht")\n',
    solution:
      'summe = 0\nfor i in range(row_count()):\n    summe = summe + feature(i, "gewicht")\nwrite(summe / row_count())\n',
    hint: "Die Summe hast du schon. Jetzt fehlt noch die Teilung durch die Zahl der Datensätze.",
    tips: [
      "Mittelwert = Summe geteilt durch Anzahl. Beides kennst du schon.",
      "Die Anzahl der Datensätze liefert „Anzahl der Datensätze“. Teile die Summe durch sie.",
      "Rechne nach der Schleife summe / row_count(). Das Ergebnis gibst du aus.",
    ],
    check: {
      prompt: "Die Gewichte sind 100, 100 und 400 Gramm. Was ist der Mittelwert?",
      answer: "200 Gramm, denn 600 geteilt durch 3 ergibt 200.",
      distractors: [
        "100 Gramm, denn das ist der häufigste Wert.",
        "250 Gramm, denn das ist die Mitte zwischen 100 und 400.",
      ],
      explanation:
        "Der Mittelwert ist die Summe durch die Anzahl. Hier ist es (100 + 100 + 400) / 3 = 200. Ein einzelner großer Wert zieht ihn nach oben.",
      misconception: "Der Mittelwert ist der häufigste Wert oder die Mitte zwischen Minimum und Maximum",
    },
    requirements: { types: ["for", "write"], extraRounds: 2 },
  },
  {
    id: daten("extrem"),
    title: "Das schwerste Stück",
    subtitle: "Maximum, Minimum und wo es steht",
    description:
      "Für ein Diagramm willst du wissen, wo die Achse beginnt und endet. Dafür suchst du den größten und den kleinsten Wert. Merke dir beim Durchlaufen den bisher größten Wert und seine Nummer. Gib in dieser Reihenfolge aus: das größte Gewicht, die Nummer seines Datensatzes und das kleinste Gewicht.",
    concept: "Maximum, Minimum und Position",
    difficulty: 2,
    setups: [s4],
    available: [...data, "for", "if", ...calc, "write"],
    starter: 'groesst = feature(0, "gewicht")\nnummer = 0\nkleinst = feature(0, "gewicht")\n',
    solution:
      'groesst = feature(0, "gewicht")\nnummer = 0\nkleinst = feature(0, "gewicht")\nfor i in range(1, row_count()):\n    w = feature(i, "gewicht")\n    if w > groesst:\n        groesst = w\n        nummer = i\n    if w < kleinst:\n        kleinst = w\nwrite(groesst)\nwrite(nummer)\nwrite(kleinst)\n',
    hint: "Starte mit dem Gewicht von Datensatz 0 als bisher größtem und kleinstem Wert. Dann vergleichst du jeden weiteren Datensatz damit.",
    tips: [
      "Du brauchst drei Variablen: den größten Wert, seine Nummer und den kleinsten Wert. Alle starten bei Datensatz 0.",
      "Die Schleife beginnt bei Datensatz 1. Ist ein Gewicht größer als das bisher größte, merkst du dir Gewicht und Nummer. Ist es kleiner als das bisher kleinste, merkst du dir nur das Gewicht.",
      "Zwei getrennte Bedingungen in der Schleife: eine für den größten Wert (mit Nummer) und eine für den kleinsten. Die Ausgaben stehen nach der Schleife.",
    ],
    check: {
      prompt: "Warum startet die Suche nach dem größten Gewicht nicht einfach bei 0?",
      answer: "Mit einem Startwert, der nicht in den Daten steht, könnte ein falsches Maximum herauskommen.",
      distractors: [
        "Weil 0 kein erlaubter Startwert für Variablen ist.",
        "Weil die Schleife sonst bei Datensatz 1 anfangen würde.",
      ],
      explanation:
        "Der Startwert sollte ein echter Wert aus den Daten sein, zum Beispiel der erste Datensatz. Bei Werten, die alle unter dem Startwert liegen, würde sonst ein Wert ausgegeben, der gar nicht in der Tabelle steht.",
      misconception: "Für das Maximum startet man immer bei 0",
    },
    requirements: { types: ["for", "if", "write"], extraRounds: 2 },
  },
  {
    id: daten("zaehlen"),
    title: "Filtern und zählen",
    subtitle: "Nur Datensätze, die zur Bedingung passen",
    description:
      "Filtern heißt: Nur Datensätze zählen, die eine Bedingung erfüllen. Die Grenze kommt als Eingabe, du liest sie mit „nächste Eingabe“. Zähle, wie viele Früchte schwerer als die Grenze sind, und gib die Anzahl aus.",
    concept: "Filtern und Zählen",
    difficulty: 2,
    setups: [s5],
    available: [...data, "read", "for", "if", ...calc, "write"],
    starter: "grenze = read()\nanzahl = 0\n",
    solution:
      'grenze = read()\nanzahl = 0\nfor i in range(row_count()):\n    if feature(i, "gewicht") > grenze:\n        anzahl = anzahl + 1\nwrite(anzahl)\n',
    hint: "Eine Bedingung in der Schleife entscheidet, ob ein Datensatz mitzählt. Der Zähler wächst nur dann.",
    tips: [
      "Zähler und Grenze brauchst du vor der Schleife. Die Grenze liest du genau einmal ein.",
      "In der Schleife steht eine Bedingung: Ist das Gewicht größer als die Grenze? Nur dann wird der Zähler um 1 größer.",
      "Die Ausgabe gehört hinter die Schleife. Dort steht die Gesamtzahl.",
    ],
    check: {
      prompt: "Warum zählst du innerhalb der Bedingung und nicht davor?",
      answer: "Nur so zählen genau die Datensätze mit, die die Bedingung erfüllen.",
      distractors: [
        "Weil Zählen außerhalb der Bedingung nicht erlaubt ist.",
        "Weil die Bedingung sonst nie geprüft würde.",
      ],
      explanation:
        "Steht der Zähler vor der Bedingung, zählt er jeden Datensatz. Erst in der Bedingung wird gefiltert: Der Zähler wächst nur, wenn sie wahr ist.",
      misconception: "Gefiltert wird, indem man vor der Bedingung zählt",
    },
    requirements: { types: ["for", "if", "write"], extraRounds: 3 },
  },
  {
    id: daten("markieren"),
    title: "Zeilen herausfiltern",
    subtitle: "Zwei Bedingungen zugleich",
    description:
      "Auch im Diagramm kannst du filtern. Mit „markiere Datensatz“ hebst du einen Datensatz in Tabelle und Diagramm hervor. Markiere alle Früchte, die schwerer als 150 Gramm und kürzer als 100 Millimeter sind. Beide Bedingungen müssen zugleich gelten.",
    concept: "Filter mit und",
    difficulty: 3,
    setups: [s6],
    available: [...data, "markRow", "for", "if", "logic"],
    starter: 'for i in range(row_count()):\n    if feature(i, "gewicht") > 150:\n        mark_row(i)\n',
    solution:
      'for i in range(row_count()):\n    if feature(i, "gewicht") > 150 and feature(i, "laenge") < 100:\n        mark_row(i)\n',
    hint: "Beide Bedingungen gehören in ein einziges „wenn“, verbunden mit „und“.",
    tips: [
      "Der Starter prüft nur das Gewicht. Es fehlt die zweite Bedingung, die Länge.",
      "Mit „und“ verbindest du zwei Bedingungen. Das Ganze ist nur wahr, wenn beide wahr sind.",
      "Das Gewicht muss größer als 150 sein und zugleich die Länge kleiner als 100. Dann folgt „markiere Datensatz i“.",
    ],
    check: {
      prompt: "Was passiert, wenn du statt „und“ das Wort „oder“ benutzt?",
      answer: "Es werden auch Früchte markiert, bei denen nur eine der beiden Bedingungen gilt.",
      distractors: [
        "Es werden weniger Früchte markiert als mit „und“.",
        "Es wird gar nichts markiert, weil „oder“ nicht für Zahlen gilt.",
      ],
      explanation:
        "„und“ verlangt beides zugleich, „oder“ genügt schon eines. Mit „oder“ passen darum mindestens so viele Datensätze, meist mehr.",
      misconception: "„oder“ ist strenger als „und“",
    },
    requirements: { types: ["for", "if"], extraRounds: 3 },
  },
  {
    id: daten("klassen"),
    title: "Wie viele Äpfel, wie viele Birnen?",
    subtitle: "Klassen und ihre Häufigkeit",
    description:
      "Manche Datensätze tragen eine Klasse. Hier ist 0 ein Apfel und 1 eine Birne. Die Klasse liefert „Klasse von Datensatz“. Zähle getrennt, wie viele Äpfel und wie viele Birnen die Tabelle enthält, und gib erst die Äpfel, dann die Birnen aus.",
    concept: "Klassen zählen, Häufigkeiten",
    difficulty: 2,
    setups: [s7],
    available: ["rowCount", "classOf", "for", "if", ...calc, "write"],
    starter: "aepfel = 0\nbirnen = 0\n",
    solution:
      "aepfel = 0\nbirnen = 0\nfor i in range(row_count()):\n    if class_of(i) == 0:\n        aepfel = aepfel + 1\n    else:\n        birnen = birnen + 1\nwrite(aepfel)\nwrite(birnen)\n",
    hint: "Zwei Zähler, einer je Klasse. Jeder Datensatz zählt für genau einen von beiden.",
    tips: [
      "Lege vor der Schleife zwei Zähler an, einen für Äpfel und einen für Birnen.",
      "Prüfe in der Schleife die Klasse des Datensatzes. Ist sie 0, wächst der Apfel-Zähler, sonst der Birnen-Zähler.",
      "Gib nach der Schleife zuerst den Apfel-Zähler aus, dann den Birnen-Zähler. Beide zusammen ergeben die Zahl der Datensätze.",
    ],
    check: {
      prompt:
        "Ein Programm lernt aus 18 Äpfeln und nur 2 Birnen, Äpfel und Birnen zu unterscheiden. Was ist wahrscheinlich?",
      answer: "Es erkennt Äpfel gut und Birnen schlecht, weil es kaum Beispiele für Birnen kennt.",
      distractors: [
        "Es erkennt beide gleich gut, weil Daten immer neutral sind.",
        "Es erkennt Birnen besonders gut, weil sie selten sind.",
      ],
      explanation:
        "Ein Modell lernt nur, was in den Trainingsdaten vorkommt. Sind die Daten schief verteilt, ist auch das Ergebnis verzerrt. Das ist ein echtes Risiko von KI.",
      misconception: "Mehr Daten einer Sorte machen das Modell fair",
    },
    requirements: { types: ["for", "if", "write"], extraRounds: 3 },
  },
  {
    id: daten("klassenmittel"),
    title: "Mittelwert je Klasse",
    subtitle: "Summe und Anzahl getrennt",
    description:
      "Birnen sind im Schnitt schwerer als Äpfel. Wie viel, das sagt der Mittelwert je Klasse. Du brauchst für jede Klasse eine eigene Summe und eine eigene Anzahl. Gib den Mittelwert des Gewichts erst für die Äpfel, dann für die Birnen aus.",
    concept: "Mittelwert je Klasse",
    difficulty: 3,
    setups: [s8],
    available: ["rowCount", "feature", "classOf", "for", "if", ...calc, "write"],
    starter: "summe0 = 0\nanzahl0 = 0\nsumme1 = 0\nanzahl1 = 0\n",
    solution:
      'summe0 = 0\nanzahl0 = 0\nsumme1 = 0\nanzahl1 = 0\nfor i in range(row_count()):\n    if class_of(i) == 0:\n        summe0 = summe0 + feature(i, "gewicht")\n        anzahl0 = anzahl0 + 1\n    else:\n        summe1 = summe1 + feature(i, "gewicht")\n        anzahl1 = anzahl1 + 1\nwrite(summe0 / anzahl0)\nwrite(summe1 / anzahl1)\n',
    hint: "Das ist der Mittelwert von vorhin, aber zweimal: Je Klasse eine Summe und ein Zähler.",
    tips: [
      "Vier Variablen: Summe und Anzahl für Klasse 0, Summe und Anzahl für Klasse 1.",
      "In der Schleife entscheidet die Klasse des Datensatzes, welche Summe und welcher Zähler wachsen.",
      "Nach der Schleife teilst du jede Summe durch die dazugehörige Anzahl und gibst beide Ergebnisse aus.",
    ],
    check: {
      prompt: "Warum darfst du nicht einfach alle Gewichte zusammen durch die Zahl aller Früchte teilen?",
      answer: "Das ergäbe den Mittelwert aller Früchte, nicht den je Klasse.",
      distractors: [
        "Weil man nur durch 2 teilen darf, wenn es zwei Klassen gibt.",
        "Weil die Klassen sich beim Zusammenzählen aufheben.",
      ],
      explanation:
        "Ein gemeinsamer Mittelwert liegt zwischen den beiden Klassenmitteln und sagt über keine Klasse etwas Genaues. Getrennte Summen und Anzahlen liefern beide Werte.",
      misconception: "Ein Mittelwert aller Daten beschreibt jede Klasse",
    },
    requirements: { types: ["for", "if", "write"], extraRounds: 3 },
  },
  {
    id: daten("haeufigkeit"),
    title: "Häufigkeiten für ein Diagramm",
    subtitle: "Daten in Bereiche einteilen",
    description:
      "Für ein Säulendiagramm teilst du die Gewichte in Bereiche ein: 100 bis 129, 130 bis 159, 160 bis 189, 190 bis 219 und 220 bis 249 Gramm. Eine Liste mit fünf Zählern merkt sich, wie viele Früchte in jeden Bereich fallen. Den Bereich bekommst du so: Ziehe 100 ab, ziehe den Rest bei Teilung durch 30 ab und teile dann durch 30. Gib die fünf Zähler nacheinander aus.",
    concept: "Häufigkeiten, Liste als Zähler",
    difficulty: 4,
    setups: [s9],
    available: [...data, "lists", "item", "setItem", "for", ...calc, "write"],
    starter: "haeufigkeit = [0, 0, 0, 0, 0]\n",
    solution:
      'haeufigkeit = [0, 0, 0, 0, 0]\nfor i in range(row_count()):\n    rest = (feature(i, "gewicht") - 100) % 30\n    k = (feature(i, "gewicht") - 100 - rest) / 30\n    haeufigkeit[k] = haeufigkeit[k] + 1\nfor k in range(5):\n    write(haeufigkeit[k])\n',
    hint: "Der Bereich eines Gewichts ist eine Zahl von 0 bis 4. Sie ist der Platz des Zählers in der Liste.",
    tips: [
      "Die Liste hat fünf Plätze (0 bis 4), einen je Bereich. Alle starten bei 0.",
      "Für jedes Gewicht: Ziehe 100 ab, ziehe den Rest bei Teilung durch 30 ab und teile durch 30. Das Ergebnis ist der Platz.",
      "Erhöhe den Zähler an diesem Platz um 1. Nach der Schleife gibst du alle fünf Plätze der Liste mit einer zweiten Schleife aus.",
    ],
    check: {
      prompt: "Ein Gewicht ist 142 Gramm. In welchen Bereich der Einteilung (Start 100, Breite 30) fällt es?",
      answer: "In Bereich 1, denn 142 minus 100 ist 42, und 42 geteilt durch 30 ergibt ganzzahlig 1 (Rest 12).",
      distractors: [
        "In Bereich 2, denn 142 liegt näher an 150 als an 130.",
        "In Bereich 4, denn 142 geteilt durch 30 ist fast 5.",
      ],
      explanation:
        "42 durch 30 ist 1 Rest 12. Der Bereich 1 reicht von 130 bis 159. Das Ergebnis der Teilung ohne Rest ist die Nummer des Bereichs.",
      misconception: "Gerundet wird zum nächsten Bereichsanfang",
    },
    requirements: { types: ["for", "setItem", "write"], extraRounds: 3 },
  },
  {
    id: daten("ausreisser"),
    title: "Ausreißer finden",
    subtitle: "Weit vom Mittelwert entfernte Werte",
    role: "transfer",
    description:
      "Ein Ausreißer weicht stark vom Rest der Daten ab. Das kann ein echter Sonderfall sein oder ein Messfehler. Hier gilt ein Gewicht als Ausreißer, wenn es mehr als 30 Gramm vom Mittelwert entfernt ist, nach oben oder nach unten. Gib die Gewichte der Ausreißer aus, in der Reihenfolge der Tabelle.",
    concept: "Abstand zum Mittelwert, Ausreißer",
    difficulty: 4,
    setups: [s10],
    available: [...data, "for", "if", ...calc, "write"],
    starter:
      'summe = 0\nfor i in range(row_count()):\n    summe = summe + feature(i, "gewicht")\nmittel = summe / row_count()\n',
    solution:
      'summe = 0\nfor i in range(row_count()):\n    summe = summe + feature(i, "gewicht")\nmittel = summe / row_count()\nfor i in range(row_count()):\n    w = feature(i, "gewicht")\n    abstand = w - mittel\n    if abstand < 0:\n        abstand = 0 - abstand\n    if abstand > 30:\n        write(w)\n',
    hint: "Zuerst der Mittelwert, dann eine zweite Schleife, die jeden Abstand prüft. Der Abstand darf nie negativ sein.",
    tips: [
      "Der Mittelwert steht schon im Starter. Du brauchst noch eine zweite Schleife, die jeden Datensatz prüft.",
      "Der Abstand ist Gewicht minus Mittelwert. Ist er negativ, rechne 0 minus Abstand, dann ist er positiv.",
      "Ist der Abstand größer als 30, gib das Gewicht aus. Die Ausgabe steht direkt in der zweiten Schleife.",
    ],
    check: {
      prompt: "Der Mittelwert ist 150 und ein Wert ist 105. Wie groß ist sein Abstand zum Mittelwert?",
      answer: "45, denn der Abstand ist der Betrag der Differenz, also nie negativ.",
      distractors: [
        "−45, denn 105 liegt unter dem Mittelwert.",
        "255, denn man addiert beide Werte.",
      ],
      explanation:
        "Ein Abstand ist nie negativ. Man bildet die Differenz und lässt das Vorzeichen weg. Nur so erfasst die Bedingung Ausreißer nach oben und nach unten.",
      misconception: "Ein Abstand kann negativ sein",
    },
    requirements: { types: ["for", "if", "write"], extraRounds: 3 },
  },
  {
    id: daten("sortieren"),
    title: "Sortiert für den Plot",
    subtitle: "Werte in eine Liste, dann ordnen",
    role: "challenge",
    description:
      "Viele Auswertungen brauchen sortierte Werte, etwa für ein Ranking oder den Median (die Mitte der sortierten Liste, bei gerader Anzahl der Mittelwert der beiden mittleren Werte). Lies alle Gewichte in eine Liste, sortiere sie aufsteigend und gib sie nacheinander aus. Das Sortieren baust du selbst, zum Beispiel durch Vergleichen und Tauschen benachbarter Werte.",
    concept: "Sortieren einer Liste",
    difficulty: 5,
    setups: [s11],
    available: [...data, "lists", "append", "item", "setItem", "length", "for", "if", ...calc, "write"],
    starter: 'werte = []\nfor i in range(row_count()):\n    werte.append(feature(i, "gewicht"))\n',
    solution:
      'werte = []\nfor i in range(row_count()):\n    werte.append(feature(i, "gewicht"))\nn = length(werte)\nfor runde in range(n - 1):\n    for j in range(n - 1 - runde):\n        if werte[j] > werte[j + 1]:\n            t = werte[j]\n            werte[j] = werte[j + 1]\n            werte[j + 1] = t\nfor i in range(n):\n    write(werte[i])\n',
    hint: "Vergleiche immer zwei Nachbarn in der Liste und tausche sie, wenn sie in der falschen Reihenfolge stehen. Das wiederholst du n − 1 Mal, wenn die Liste n Werte hat.",
    tips: [
      "Die Liste ist schon gefüllt. Du brauchst Schleifen, die Nachbarn in der Liste vergleichen.",
      "Gehe die Liste durch und vergleiche Platz j mit Platz j + 1. Ist der linke größer, tausche beide mit Hilfe einer Zwischenvariable.",
      "Ein Durchgang schiebt den größten Wert ganz nach hinten. Mit n − 1 Durchgängen ist alles sortiert. Gib danach die Liste Platz für Platz aus.",
    ],
    check: {
      prompt: "Warum braucht das Tauschen von zwei Listenplätzen eine Zwischenvariable?",
      answer: "Sonst überschreibt die erste Zuweisung den Wert, der für die zweite noch gebraucht wird.",
      distractors: [
        "Weil Listen nur über Variablen verändert werden dürfen.",
        "Weil man sonst zwei Zahlen gleichzeitig vergleichen würde.",
      ],
      explanation:
        "Setzt du zuerst liste[j] = liste[j + 1], ist der alte Wert von liste[j] weg. Die Zwischenvariable hält ihn so lange fest, bis er an den anderen Platz kommt.",
      misconception: "Zwei Werte lassen sich ohne Zwischenspeicher vertauschen",
    },
    stepLimit: 20000,
    requirements: { types: ["for", "if", "setItem", "write"], extraRounds: 3 },
  },
]);

// ---------------------------------------------------------------- Kapitel 2

const regel = (id: string) => `ki-regel-${id}`;
const classify = { minAccuracy: 1 };

const r1 = round({
  theme: "obst",
  feature: "gewicht",
  classify,
  random: { kind: "threshold", t: 150, margin: 8, nTest: 8 },
});
const r2 = round({
  theme: "obst",
  feature: "gewicht",
  classify,
  random: { kind: "threshold", readT: [125, 195], margin: 8, nTest: 8 },
});
const r3 = round({
  theme: "obst",
  feature: "gewicht",
  classify,
  random: { kind: "means", nTest: 8 },
});
const r4 = round({ theme: "wetter", classify, random: { kind: "two", nTest: 10 } });
const r5 = round({ theme: "pinguin", classify, random: { kind: "tree", nTest: 9 } });
const r6 = round({
  theme: "messung",
  feature: "wert",
  classify,
  random: { kind: "nn1", nTest: 8 },
});
const r7 = round({ theme: "blumen", classify, random: { kind: "nn2", nTest: 8 } });
const r8 = round({
  theme: "obst",
  showTestClasses: true,
  answer: "accRule",
  rule: { feature: "gewicht", t: 160 },
  labels: ["Genauigkeit in Prozent"],
  random: { kind: "acc", n: [10, 10], nTest: 10 },
});
const r9 = round({
  theme: "obst",
  showTestClasses: true,
  answer: "accNN",
  labels: ["Genauigkeit auf den Trainingsdaten in Prozent", "Genauigkeit auf den Testdaten in Prozent"],
  random: { kind: "acc", n: [10, 10], nTest: 10 },
});
const r10 = round({ theme: "blumen", classify, random: { kind: "knn3", nTest: 6 } });
const r11 = round({
  theme: "obst",
  showTestClasses: true,
  answer: "recall",
  labels: ["Genauigkeit insgesamt in Prozent", "davon bei den Birnen in Prozent"],
  random: { kind: "bias" },
});

/** Innere Schleife des nächsten Nachbarn in zwei Dimensionen (Abstand zum Quadrat). */
const nnBody = (fx: string, fy: string, tx: string, ty: string, pad: string) =>
  [
    "beste = 1000000",
    "art = 0",
    "for j in range(row_count()):",
    `    dx = ${tx} - feature(j, "${fx}")`,
    `    dy = ${ty} - feature(j, "${fy}")`,
    "    d = dx * dx + dy * dy",
    "    if d < beste:",
    "        beste = d",
    "        art = class_of(j)",
  ]
    .map((line) => pad + line)
    .join("\n");

const predictFn = `def vorhersage(x, y):\n${nnBody("gewicht", "laenge", "x", "y", "    ")}\n    return art\n\n`;
const nnTools = ["rowCount", "feature", "classOf", "define", "call", "return", "for", "if", ...calc];

const regelTasks = kiTasksFor("welt-ki-regeln", [
  {
    id: regel("grenze"),
    title: "Eine Regel mit Grenze",
    subtitle: "Der Schwellenwert",
    description:
      "Ein Klassifizierer ordnet ein neues Objekt einer Klasse zu. Die einfachste Regel ist ein Schwellenwert: Ab einem Merkmalswert wechselt die Klasse. Hier gilt: Ist eine Frucht schwerer als 150 Gramm, ist sie eine Birne (Klasse 1), sonst ein Apfel (Klasse 0). Ordne alle Testobjekte zu.",
    concept: "Schwellenwert-Regel",
    difficulty: 2,
    setups: [r1],
    available: [...test, "assignClass", "for", "if", "math"],
    starter:
      'for i in range(test_row_count()):\n    if test_feature(i, "gewicht") > 150:\n        assign_class(i, 1)\n',
    solution:
      'for i in range(test_row_count()):\n    if test_feature(i, "gewicht") > 150:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n',
    hint: "Jedes Testobjekt braucht eine Klasse. Auch die leichten Früchte gehören zugeordnet, nicht nur die schweren.",
    tips: [
      "Eine Schleife geht über alle Testobjekte. Ihre Werte holst du mit „Merkmal … von Testobjekt …“.",
      "Ist das Gewicht größer als 150, ordne Klasse 1 zu. Was gilt sonst?",
      "Nutze „sonst“: Dort ordnest du Klasse 0 zu. Dann hat jedes Testobjekt eine Klasse.",
    ],
    check: {
      prompt: "Eine Frucht wiegt genau 150 Gramm. Welche Klasse bekommt sie nach der Regel „schwerer als 150“?",
      answer: "Klasse 0 (Apfel), denn 150 ist nicht größer als 150.",
      distractors: ["Klasse 1 (Birne), denn 150 ist die Grenze.", "Keine, denn auf der Grenze entscheidet die Regel nicht."],
      explanation:
        "„Größer als“ schließt die Grenze selbst aus. Der Sonst-Zweig fängt alles ab, was nicht größer ist, also auch genau 150.",
      misconception: "Ein Wert genau auf der Grenze gehört zur oberen Klasse",
    },
    requirements: { types: ["for", "if"], extraRounds: 2 },
  },
  {
    id: regel("eingabe"),
    title: "Die Grenze kommt von außen",
    subtitle: "Schwellenwert als Eingabe",
    description:
      "Nicht immer ist die Grenze bekannt. Oft liefert ein Experte oder ein anderes Programm sie. Hier kommt sie als Eingabe, du liest sie mit „nächste Eingabe“. Gilt „schwerer als die Grenze“, ordne Klasse 1 zu, sonst Klasse 0.",
    concept: "Schwellenwert als Variable",
    difficulty: 2,
    setups: [r2],
    available: [...test, "assignClass", "read", "for", "if", ...calc],
    starter: "grenze = read()\n",
    solution:
      'grenze = read()\nfor i in range(test_row_count()):\n    if test_feature(i, "gewicht") > grenze:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n',
    hint: "Das ist die Regel von eben. Nur steht an der Stelle der festen Zahl jetzt eine Variable.",
    tips: [
      "Lies die Grenze einmal ein, bevor die Schleife beginnt, und speichere sie in einer Variable.",
      "Vergleiche das Gewicht jedes Testobjekts mit dieser Variable statt mit einer festen Zahl.",
      "Größer als die Grenze: Klasse 1. Sonst: Klasse 0. Beide Zweige ordnen zu.",
    ],
    check: {
      prompt: "Was ist der Vorteil, die Grenze als Variable zu speichern?",
      answer: "Das Programm funktioniert für jede Grenze, ohne dass man die Regel umschreiben muss.",
      distractors: ["Das Programm läuft dadurch schneller.", "Eine Variable macht die Grenze genauer."],
      explanation:
        "Eine Variable macht die Zahl austauschbar. Dasselbe Programm passt dann zu vielen Situationen. Fest eingebaute Zahlen muss man bei jeder Änderung im Programm suchen.",
      misconception: "Variablen machen Programme schneller oder genauer",
    },
    requirements: { types: ["for", "if"], extraRounds: 3 },
  },
  {
    id: regel("mitte"),
    title: "Die Grenze aus den Daten",
    subtitle: "Aus Trainingsdaten lernen",
    description:
      "Jetzt kennst du die Grenze nicht. Du leitest sie aus den Trainingsdaten ab. Rechne den Mittelwert des Gewichts für Klasse 0 und für Klasse 1 aus. Die Mitte zwischen beiden Mittelwerten ist deine Grenze. Ordne danach jedes Testobjekt zu: Ist es schwerer als die Grenze, gehört es zu Klasse 1, sonst zu Klasse 0. Das ist Lernen aus Daten, denn das Programm bestimmt die Regel selbst.",
    concept: "Trainieren: Grenze aus Klassenmitteln",
    difficulty: 3,
    setups: [r3],
    available: ["rowCount", "feature", "classOf", ...test, "assignClass", "for", "if", ...calc],
    starter:
      'summe0 = 0\nanzahl0 = 0\nsumme1 = 0\nanzahl1 = 0\nfor i in range(row_count()):\n    if class_of(i) == 0:\n        summe0 = summe0 + feature(i, "gewicht")\n        anzahl0 = anzahl0 + 1\n    else:\n        summe1 = summe1 + feature(i, "gewicht")\n        anzahl1 = anzahl1 + 1\n',
    solution:
      'summe0 = 0\nanzahl0 = 0\nsumme1 = 0\nanzahl1 = 0\nfor i in range(row_count()):\n    if class_of(i) == 0:\n        summe0 = summe0 + feature(i, "gewicht")\n        anzahl0 = anzahl0 + 1\n    else:\n        summe1 = summe1 + feature(i, "gewicht")\n        anzahl1 = anzahl1 + 1\ngrenze = (summe0 / anzahl0 + summe1 / anzahl1) / 2\nfor i in range(test_row_count()):\n    if test_feature(i, "gewicht") > grenze:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n',
    hint: "Aus den Trainingsdaten holst du die beiden Mittelwerte. Aus ihnen wird die Grenze. Erst danach benutzt du die Testdaten.",
    tips: [
      "Der Starter berechnet schon Summen und Anzahlen je Klasse aus den Trainingsdaten. Daraus bekommst du die zwei Mittelwerte.",
      "Die Grenze liegt in der Mitte der beiden Mittelwerte: Addiere sie und teile durch 2.",
      "Mit dieser Grenze gehst du über die Testobjekte: Größer als die Grenze ist Klasse 1, sonst Klasse 0.",
    ],
    check: {
      prompt: "Wozu dienen die Trainingsdaten in diesem Level?",
      answer: "Aus ihnen berechnet das Programm die Grenze, es lernt also seine Regel.",
      distractors: [
        "Mit ihnen wird am Ende die Genauigkeit gemessen.",
        "Sie werden den Testdaten zugeordnet, damit sie größer werden.",
      ],
      explanation:
        "Trainingsdaten sind Beispiele mit bekannter Klasse. Aus ihnen entsteht das Modell, hier die Grenze. Die Testdaten kommen erst danach und prüfen, ob das Modell auch für Neues stimmt.",
      misconception: "Trainings- und Testdaten dienen demselben Zweck",
    },
    stepLimit: 20000,
    requirements: { types: ["for", "if"], extraRounds: 3 },
  },
  {
    id: regel("zwei"),
    title: "Zwei Merkmale zugleich",
    subtitle: "Eine Regel mit und",
    description:
      "Oft reicht ein Merkmal nicht. Eine Wetterstation misst die Luftfeuchte in Prozent und den Luftdruck in Hektopascal. Es regnet, wenn die Feuchte über 65 liegt und zugleich der Druck unter 1005. Sage für jeden Messpunkt voraus, ob es regnet (Klasse 1) oder trocken bleibt (Klasse 0).",
    concept: "Regel mit zwei Merkmalen",
    difficulty: 3,
    setups: [r4],
    available: [...test, "assignClass", "for", "if", "logic", "math"],
    starter:
      'for i in range(test_row_count()):\n    if test_feature(i, "feuchte") > 65:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n',
    solution:
      'for i in range(test_row_count()):\n    if test_feature(i, "feuchte") > 65 and test_feature(i, "druck") < 1005:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n',
    hint: "Der Starter beachtet nur die Feuchte. Der Druck gehört zur Bedingung dazu.",
    tips: [
      "Im Diagramm siehst du: Es regnet nur im Bereich mit hoher Feuchte und niedrigem Druck.",
      "Verbinde beide Bedingungen mit „und“. Beide müssen zugleich stimmen.",
      "Feuchte größer als 65 und Druck kleiner als 1005 ergibt Klasse 1. Alles andere ergibt Klasse 0.",
    ],
    check: {
      prompt: "Die Feuchte ist 80 Prozent, der Druck 1020 Hektopascal. Was sagt die Regel voraus?",
      answer: "Trocken, denn der Druck ist nicht unter 1005, also stimmt nur eine der beiden Bedingungen.",
      distractors: ["Regen, denn die Feuchte ist hoch.", "Regen, denn mindestens eine Bedingung stimmt."],
      explanation:
        "Bei „und“ müssen beide Bedingungen wahr sein. Hier ist nur die Feuchte hoch. Der hohe Druck spricht gegen Regen, deshalb gilt trocken.",
      misconception: "Bei „und“ genügt eine wahre Bedingung",
    },
    requirements: { types: ["for", "if"], extraRounds: 2 },
  },
  {
    id: regel("baum"),
    title: "Der Entscheidungsbaum",
    subtitle: "Verschachtelte Verzweigungen",
    description:
      "Ein Entscheidungsbaum stellt Fragen nacheinander. Jede Antwort führt zur nächsten Frage oder zu einer Klasse. Bei den Pinguinen fragst du zuerst nach der Flosse. Ist sie höchstens 200 Millimeter lang, ist es ein Rotband (Klasse 0). Ist sie länger, fragst du nach dem Schnabel. Über 45 Millimeter ist es ein Gelbfuß (Klasse 2), sonst ein Blaustirn (Klasse 1).",
    concept: "Entscheidungsbaum als verschachteltes if",
    difficulty: 3,
    setups: [r5],
    available: [...test, "assignClass", "for", "if", "math"],
    starter:
      'for i in range(test_row_count()):\n    if test_feature(i, "flosse") > 200:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n',
    solution:
      'for i in range(test_row_count()):\n    if test_feature(i, "flosse") > 200:\n        if test_feature(i, "schnabel") > 45:\n            assign_class(i, 2)\n        else:\n            assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n',
    hint: "Im Zweig „Flosse über 200“ steckt eine zweite Frage. Sie gehört in diesen Zweig hinein.",
    tips: [
      "Der Starter kennt nur zwei Klassen. Für drei Klassen brauchst du eine zweite Frage.",
      "Die zweite Frage (Schnabel über 45?) steht nur in dem Zweig, in dem die Flosse über 200 liegt.",
      "Innen: Schnabel über 45 ist Klasse 2, sonst Klasse 1. Außen bleibt: Flosse nicht über 200 ist Klasse 0.",
    ],
    check: {
      prompt:
        "Ein Pinguin hat eine Flosse von 190 Millimetern und einen Schnabel von 55 Millimetern. Welche Klasse sagt der Baum voraus?",
      answer: "Rotband (Klasse 0), denn schon die erste Frage entscheidet.",
      distractors: [
        "Gelbfuß (Klasse 2), denn der Schnabel ist über 45.",
        "Blaustirn (Klasse 1), denn der Schnabel ist lang.",
      ],
      explanation:
        "Der Baum fragt zuerst nach der Flosse. 190 ist nicht größer als 200, also ist der Fall erledigt. Die Schnabelfrage kommt nur auf dem anderen Zweig.",
      misconception: "Alle Fragen eines Baums werden immer gestellt",
    },
    requirements: { types: ["for", "if"], extraRounds: 2 },
  },
  {
    id: regel("nachbar1"),
    title: "Der nächste Nachbar",
    subtitle: "Eine Messreihe ohne einfache Grenze",
    description:
      "Manchmal reicht keine Grenze: Hier liegt Gruppe B in der Mitte und Gruppe A auf beiden Seiten. Beim nächsten Nachbarn schaust du dir die Trainingsdaten an. Suche für jedes Testobjekt den Trainingspunkt, der ihm am nächsten liegt, und übernimm dessen Klasse. Als Abstand nimmst du das Quadrat des Unterschieds, denn der kleinste Wert bleibt der kleinste.",
    concept: "Nächster Nachbar in einer Dimension",
    difficulty: 4,
    setups: [r6],
    available: ["rowCount", "feature", "classOf", ...test, "assignClass", "for", "if", ...calc],
    starter:
      'for i in range(test_row_count()):\n    x = test_feature(i, "wert")\n    beste = 1000000\n    art = 0\n',
    solution:
      'for i in range(test_row_count()):\n    x = test_feature(i, "wert")\n    beste = 1000000\n    art = 0\n    for j in range(row_count()):\n        d = (x - feature(j, "wert")) * (x - feature(j, "wert"))\n        if d < beste:\n            beste = d\n            art = class_of(j)\n    assign_class(i, art)\n',
    hint: "Für jedes Testobjekt läufst du in einer inneren Schleife über alle Trainingsdaten und merkst dir den kleinsten Abstand samt Klasse.",
    tips: [
      "Zwei verschachtelte Schleifen: außen die Testobjekte, innen die Trainingsdaten.",
      "In der inneren Schleife rechnest du den Abstand zum Quadrat. Ist er kleiner als der beste bisher, merkst du dir ihn und die Klasse dieses Trainingspunkts.",
      "Nach der inneren Schleife ordnest du dem Testobjekt die gemerkte Klasse zu. Der beste Abstand startet mit einer sehr großen Zahl.",
    ],
    check: {
      prompt: "Warum startet der beste Abstand mit 1000000?",
      answer: "Jeder echte Abstand ist kleiner, also wird der erste Trainingspunkt sicher übernommen.",
      distractors: ["Weil Abstände immer sechsstellig sind.", "Weil das Programm sonst keinen Abstand berechnen kann."],
      explanation:
        "Ein Minimum braucht einen Startwert, den jeder echte Wert unterbietet. Eine sehr große Zahl leistet das. Danach ersetzt jeder bessere Abstand den alten.",
      misconception: "Der Startwert beim Minimum ist beliebig",
    },
    stepLimit: 20000,
    requirements: { types: ["for", "if"], extraRounds: 2 },
  },
  {
    id: regel("nachbar2"),
    title: "Nächster Nachbar in der Fläche",
    subtitle: "Abstand mit zwei Merkmalen",
    description:
      "Mit zwei Merkmalen liegen die Daten in einer Fläche. Den Abstand liefert der Satz des Pythagoras. Zum Vergleichen reicht das Quadrat des Abstands, also Unterschied in x zum Quadrat plus Unterschied in y zum Quadrat. Keine einzelne Grenze trennt die vier Blumengruppen. Ordne jedes Testobjekt der Klasse des Trainingspunkts zu, der ihm am nächsten liegt.",
    concept: "Nächster Nachbar in der Ebene",
    difficulty: 4,
    setups: [r7],
    available: ["rowCount", "feature", "classOf", ...test, "assignClass", "for", "if", ...calc],
    starter:
      'for i in range(test_row_count()):\n    x = test_feature(i, "kelch")\n    y = test_feature(i, "blatt")\n    beste = 1000000\n    art = 0\n',
    solution: `for i in range(test_row_count()):\n    x = test_feature(i, "kelch")\n    y = test_feature(i, "blatt")\n${nnBody("kelch", "blatt", "x", "y", "    ")}\n    assign_class(i, art)\n`,
    hint: "Wie beim Nachbarn in einer Dimension, nur besteht der Abstand jetzt aus zwei Teilen: Unterschied im Kelch und Unterschied im Blatt.",
    tips: [
      "Die Schleifen bleiben gleich. Nur die Abstandsrechnung wächst um das zweite Merkmal.",
      "Abstand zum Quadrat = (x − Kelch)² + (y − Blatt)². Schreibe die Quadrate als Produkte.",
      "Rechne dx = x − Kelch des Trainingspunkts, dy = y − Blatt, dann d = dx · dx + dy · dy. Der kleinste d-Wert bestimmt die Klasse.",
    ],
    check: {
      prompt: "Warum darf man die Wurzel beim Vergleichen von Abständen weglassen?",
      answer: "Die Wurzel ändert die Reihenfolge der Abstände nicht, der kleinste bleibt der kleinste.",
      distractors: [
        "Weil Wurzeln im Programm nicht berechnet werden können.",
        "Weil Abstände ohne Wurzel genauer sind.",
      ],
      explanation:
        "Die Wurzel ist eine wachsende Funktion: Ist ein Wert kleiner, ist auch seine Wurzel kleiner. Zum Vergleichen reicht daher der Abstand zum Quadrat.",
      misconception: "Ohne Wurzel ist der Abstand falsch",
    },
    stepLimit: 20000,
    requirements: { types: ["for", "if"], extraRounds: 2 },
  },
  {
    id: regel("genauigkeit"),
    title: "Genauigkeit messen",
    subtitle: "Wie oft liegt die Regel richtig?",
    description:
      "Ein Modell ist nur so gut, wie seine Vorhersagen stimmen. Die Genauigkeit ist der Anteil richtiger Vorhersagen, in Prozent. Zum Messen darfst du hier die wahren Klassen der Testobjekte abfragen. Die Regel lautet: Über 160 Gramm ist es eine Birne. Zähle, wie oft sie stimmt, und gib die Genauigkeit in Prozent aus.",
    concept: "Genauigkeit",
    difficulty: 3,
    setups: [r8],
    available: [...test, "testClassOf", "for", "if", ...calc, "write"],
    starter:
      'richtig = 0\nfor i in range(test_row_count()):\n    if test_feature(i, "gewicht") > 160:\n        vorhersage = 1\n    else:\n        vorhersage = 0\n',
    solution:
      'richtig = 0\nfor i in range(test_row_count()):\n    if test_feature(i, "gewicht") > 160:\n        vorhersage = 1\n    else:\n        vorhersage = 0\n    if vorhersage == test_class_of(i):\n        richtig = richtig + 1\nwrite(100 * richtig / test_row_count())\n',
    hint: "Vergleiche die Vorhersage mit der wahren Klasse. Jeder Treffer zählt 1. Am Ende rechnest du in Prozent um.",
    tips: [
      "Die Vorhersage steht schon im Starter. Es fehlt der Vergleich mit der wahren Klasse des Testobjekts.",
      "Stimmt die Vorhersage mit „wahre Klasse von Testobjekt“ überein, wächst der Zähler richtig um 1.",
      "Genauigkeit = 100 mal richtig geteilt durch die Zahl der Testobjekte. Gib das Ergebnis nach der Schleife aus.",
    ],
    check: {
      prompt: "Von 20 Testobjekten sagt eine Regel 17 richtig voraus. Wie groß ist die Genauigkeit?",
      answer: "85 Prozent, denn 17 von 20 sind richtig.",
      distractors: ["17 Prozent, denn es sind 17 Treffer.", "3 Prozent, denn 3 Vorhersagen sind falsch."],
      explanation:
        "Die Genauigkeit ist Treffer durch Gesamtzahl mal 100, also 17 / 20 · 100 = 85. Sie sagt, wie groß der Anteil der richtigen Vorhersagen ist.",
      misconception: "Genauigkeit ist die Zahl der Treffer",
    },
    requirements: { types: ["for", "if", "write"], extraRounds: 3 },
  },
  {
    id: regel("training-test"),
    title: "Training und Test trennen",
    subtitle: "Warum man nicht mit den Übungsdaten prüft",
    description:
      "Ein Schüler, der die Aufgaben schon kennt, schneidet gut ab, aber das beweist nichts. Beim Modell ist es genauso. Beim nächsten Nachbarn ist jeder Trainingspunkt sein eigener nächster Nachbar, mit Abstand 0. Miss die Genauigkeit des nächsten Nachbarn erst auf den Trainingsdaten, dann auf den Testdaten, jeweils in Prozent (100 · richtig / Anzahl), und gib beide Werte aus.",
    concept: "Trainings- und Testdaten",
    difficulty: 4,
    setups: [r9],
    available: [...nnTools, ...test, "testClassOf", "write"],
    starter: predictFn,
    solution:
      predictFn +
      'richtig = 0\nfor i in range(row_count()):\n    if vorhersage(feature(i, "gewicht"), feature(i, "laenge")) == class_of(i):\n        richtig = richtig + 1\nwrite(100 * richtig / row_count())\nrichtig = 0\nfor i in range(test_row_count()):\n    if vorhersage(test_feature(i, "gewicht"), test_feature(i, "laenge")) == test_class_of(i):\n        richtig = richtig + 1\nwrite(100 * richtig / test_row_count())\n',
    hint: "Die Funktion vorhersage(x, y) ist schon fertig. Du rufst sie einmal für alle Trainingsdaten und einmal für alle Testobjekte auf und zählst die Treffer.",
    tips: [
      "Zwei Schleifen mit je einem Zähler: Die erste geht über die Trainingsdaten, die zweite über die Testobjekte.",
      "Bei den Trainingsdaten vergleichst du die Vorhersage mit „Klasse von Datensatz“, bei den Testobjekten mit „wahre Klasse von Testobjekt“.",
      "Setze den Zähler vor der zweiten Schleife wieder auf 0. Rechne jeweils 100 · richtig / Anzahl und gib die beiden Werte nacheinander aus.",
    ],
    check: {
      prompt: "Das Modell erreicht auf den Trainingsdaten 100 Prozent, auf neuen Daten 70 Prozent. Was heißt das?",
      answer: "Die 100 Prozent sagen wenig. Für neue Daten zählt die Genauigkeit auf den Testdaten.",
      distractors: [
        "Die Testdaten sind falsch, denn das Modell ist perfekt.",
        "Das Modell ist zu 85 Prozent genau, denn man nimmt den Durchschnitt.",
      ],
      explanation:
        "Ein Modell kann Trainingsdaten auswendig kennen. Erst Testdaten, die es nie gesehen hat, zeigen, wie gut es verallgemeinert. Darum trennt man beide streng.",
      misconception: "Gute Ergebnisse auf den Trainingsdaten beweisen ein gutes Modell",
    },
    stepLimit: 40000,
    requirements: { types: ["for", "if", "define"], extraRounds: 2 },
  },
  {
    id: regel("knn3"),
    title: "Drei Nachbarn stimmen ab",
    subtitle: "Mit Rauschen in den Daten",
    role: "challenge",
    description:
      "In echten Daten stecken Fehler. Hier haben zwei Trainingspunkte die falsche Klasse. Ist ein solcher Punkt der nächste Nachbar, entscheidet er falsch. Besser fragst du die drei nächsten Nachbarn: Die Klasse, die mindestens zwei von ihnen haben, gewinnt. Merke dir dazu, welche Trainingspunkte du schon benutzt hast.",
    concept: "k nächste Nachbarn, Rauschen",
    difficulty: 5,
    setups: [r10],
    available: [
      "rowCount",
      "feature",
      "classOf",
      ...test,
      "assignClass",
      "lists",
      "append",
      "item",
      "setItem",
      "for",
      "if",
      "logic",
      ...calc,
    ],
    starter:
      'for i in range(test_row_count()):\n    x = test_feature(i, "kelch")\n    y = test_feature(i, "blatt")\n    benutzt = []\n    for j in range(row_count()):\n        benutzt.append(0)\n    stimmen = 0\n',
    solution:
      'for i in range(test_row_count()):\n    x = test_feature(i, "kelch")\n    y = test_feature(i, "blatt")\n    benutzt = []\n    for j in range(row_count()):\n        benutzt.append(0)\n    stimmen = 0\n    for runde in range(3):\n        beste = 1000000\n        wahl = 0\n        for j in range(row_count()):\n            dx = x - feature(j, "kelch")\n            dy = y - feature(j, "blatt")\n            d = dx * dx + dy * dy\n            if benutzt[j] == 0 and d < beste:\n                beste = d\n                wahl = j\n        benutzt[wahl] = 1\n        stimmen = stimmen + class_of(wahl)\n    if stimmen >= 2:\n        assign_class(i, 1)\n    else:\n        assign_class(i, 0)\n',
    hint: "Suche dreimal den nächsten Nachbarn. Nach jedem Fund markierst du ihn als benutzt, damit er beim nächsten Mal übersprungen wird.",
    tips: [
      "Eine Liste benutzt hat für jeden Trainingspunkt eine 0. Sie hilft dir, schon gefundene Nachbarn zu überspringen.",
      "Eine mittlere Schleife läuft dreimal. Sie sucht den nächsten noch nicht benutzten Punkt, markiert ihn und zählt seine Klasse zu den Stimmen.",
      "Klasse 1 hat gewonnen, wenn die Stimmen (Summe der Klassen der drei Nachbarn) mindestens 2 sind. Ordne danach zu.",
    ],
    check: {
      prompt: "Warum hilft die Abstimmung von drei Nachbarn gegen einen falsch beschrifteten Trainingspunkt?",
      answer: "Ein einzelner Fehler wird von den zwei anderen Nachbarn überstimmt.",
      distractors: [
        "Weil drei Nachbarn immer genauer messen als einer.",
        "Weil der falsche Punkt dadurch aus den Daten verschwindet.",
      ],
      explanation:
        "Der falsche Punkt bleibt in den Daten, aber er hat nur eine Stimme von dreien. Solange die anderen beiden richtig liegen, entscheidet die Mehrheit richtig.",
      misconception: "Mehr Nachbarn korrigieren die Daten selbst",
    },
    stepLimit: 60000,
    requirements: { types: ["for", "if", "setItem"], extraRounds: 2 },
  },
  {
    id: regel("verzerrt"),
    title: "Wenn die Daten schief sind",
    subtitle: "Genauigkeit kann täuschen",
    role: "transfer",
    description:
      "In den Trainingsdaten gibt es kaum Birnen. Der nächste Nachbar erkennt Birnen darum schlecht, trotzdem sieht die Gesamtgenauigkeit gut aus. Miss auf den Testdaten die Genauigkeit insgesamt und nur bei den Birnen, beides in Prozent. Gib erst die Gesamtgenauigkeit, dann die bei den Birnen aus. Runden musst du nicht, eine Nachkommastelle genügt.",
    concept: "Verzerrte Daten, Genauigkeit je Klasse",
    difficulty: 4,
    setups: [r11],
    available: [...nnTools, ...test, "testClassOf", "write"],
    starter: predictFn,
    solution:
      predictFn +
      'richtig = 0\nbirnen = 0\nerkannt = 0\nfor i in range(test_row_count()):\n    v = vorhersage(test_feature(i, "gewicht"), test_feature(i, "laenge"))\n    w = test_class_of(i)\n    if v == w:\n        richtig = richtig + 1\n    if w == 1:\n        birnen = birnen + 1\n        if v == 1:\n            erkannt = erkannt + 1\nwrite(100 * richtig / test_row_count())\nwrite(100 * erkannt / birnen)\n',
    hint: "Du brauchst drei Zähler: richtige Vorhersagen insgesamt, Birnen insgesamt und erkannte Birnen.",
    tips: [
      "Die Funktion vorhersage(x, y) ist fertig. Zähle in einer Schleife über die Testobjekte, wie oft sie mit der wahren Klasse übereinstimmt.",
      "Zusätzlich zählst du, wie viele Testobjekte wirklich Birnen sind und bei wie vielen davon die Vorhersage ebenfalls Birne lautet.",
      "Die erste Ausgabe ist 100 · richtig / Anzahl der Testobjekte, die zweite 100 · erkannt / Anzahl der Birnen.",
    ],
    check: {
      prompt: "Ein Modell hat 85 Prozent Genauigkeit, erkennt aber nur 30 Prozent der Birnen. Was zeigt das?",
      answer: "Die Gesamtzahl täuscht. Das Modell ist bei der seltenen Klasse schlecht, weil es dort wenige Beispiele sah.",
      distractors: [
        "Das Modell ist insgesamt sehr gut, die Birnen sind nicht wichtig.",
        "Die Daten sind genau richtig verteilt.",
      ],
      explanation:
        "Bei schiefen Daten bestimmt die große Klasse die Gesamtgenauigkeit. Wer die seltene Klasse nicht einzeln prüft, übersieht Fehler. Gerade bei Menschen kann das benachteiligen.",
      misconception: "Eine hohe Gesamtgenauigkeit heißt, dass alle Gruppen gut erkannt werden",
    },
    stepLimit: 40000,
    requirements: { types: ["for", "if", "define"], extraRounds: 2 },
  },
]);

// ---------------------------------------------------------------- Kapitel 3

const perz = (id: string) => `ki-perz-${id}`;

const GRID: number[][] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];
/** Logik-Tabelle: feste Daten, Klassen je Zeile (0,0), (0,1), (1,0), (1,1). */
const logicSetup = (classes: number[], more: Partial<KiSetup> = {}): KiSetup => ({
  theme: "logik",
  rows: GRID,
  classes,
  w0: [0, 0, 0],
  lr: 1,
  ...more,
});
const AND = [0, 0, 0, 1];
const OR = [0, 1, 1, 1];
const XOR = [0, 1, 1, 0];

const p1 = round({
  theme: "logik",
  neuron: true,
  answer: "weightedSum",
  labels: ["gewichtete Summe s"],
  random: { kind: "neuron" },
});
const p2 = round({
  theme: "logik",
  neuron: true,
  answer: "step",
  labels: ["Ausgabe des Perzeptrons"],
  random: { kind: "neuron" },
});
// Randfall: Die Summe ist genau 0 (Reihenfolge der Eingaben x1, x2, w1, w2, b).
const p2edge = edge(p2, { inputs: [2, 1, 1, 2, -4] });
const p3 = round({
  theme: "punkte",
  answer: "perceptronAll",
  labels: [],
  random: { kind: "weights", n: [6, 8] },
});
const p4 = logicSetup(AND, { separate: true });
const p5 = round({
  theme: "punkte",
  answer: "errorCount",
  labels: ["Zahl der falsch eingeordneten Punkte"],
  random: { kind: "weights", n: [7, 9] },
});
const p6 = round({
  theme: "logik",
  neuron: true,
  answer: "updateStep",
  labels: ["neues w1", "neues w2", "neues b"],
  random: { kind: "update" },
});
// Randfall: Die Ausgabe stimmt schon (Reihenfolge w1, w2, b, x1, x2, Ziel, Lernrate).
const p6edge = edge(p6, { inputs: [1, 1, -1, 2, 0, 1, 1] });
const p7 = round({
  theme: "punkte",
  answer: "epoch",
  lr: 1,
  w0: [0, 0, 0],
  labels: ["w1 nach der Epoche", "w2 nach der Epoche", "b nach der Epoche"],
  random: { kind: "points", n: [6, 8] },
});
const p8and = logicSetup(AND, { separate: true, expectLines: true });
const p8or = logicSetup(OR, { separate: true, expectLines: true });
const p9 = round({
  theme: "punkte",
  separate: true,
  expectLines: true,
  answer: "trainEpochs",
  lr: 1,
  w0: [0, 0, 0],
  labels: ["Zahl der Epochen"],
  random: { kind: "points", n: [8, 10] },
});
const p10 = round({
  theme: "punkte",
  answer: "epochsWeights",
  labels: ["Zahl der Epochen", "w1", "w2", "b"],
  random: { kind: "lrStart", n: [6, 8] },
});
// Feste Vergleichsrunden (Reihenfolge der Eingaben: Lernrate, w1, w2, b). Bei Start 0 ändert die Lernrate
// nur die Größe der Gewichte, nicht die Epochenzahl. Bei anderem Start kann sie auch die Epochenzahl ändern.
const p10rows = [[0, 5], [5, 9], [7, 1], [1, 3], [4, 4], [6, 1], [6, 6], [4, 9], [8, 8]];
const p10classes = [1, 0, 1, 1, 1, 1, 0, 0, 0];
const p10fixed = (inputs: number[]): KiSetup =>
  (({ random: _ohneZufall, ...fest }) => fest)(
    edge(p10, { rows: p10rows, classes: p10classes, inputs, w0: inputs.slice(1), lr: inputs[0] }),
  ) as KiSetup;
const p10zero1 = p10fixed([1, 0, 0, 0]);
const p10zero4 = p10fixed([4, 0, 0, 0]);
const p10start1 = p10fixed([1, 2, -1, 3]);
const p10start2 = p10fixed([2, 2, -1, 3]);
const p11 = round({
  theme: "logik",
  rows: GRID,
  classes: XOR,
  answer: "xorTrain",
  expectLines: true,
  labels: ["Fehler in der letzten Epoche"],
  random: { kind: "xor" },
});
const p12 = (classes: number[]): KiSetup =>
  logicSetup(classes, {
    answer: "bestLine",
    labels: ["Zahl der richtig eingeordneten Punkte der besten Gerade"],
  });

/** Ein Durchgang durch die Trainingsdaten mit der Lernregel (Zeilen im Rumpf einer Schleife über i). */
const passLines = (rate: string): string[] => [
  'x1 = feature(i, "x1")',
  'x2 = feature(i, "x2")',
  "s = w1 * x1 + w2 * x2 + b",
  "if s >= 0:",
  "    ausgabe = 1",
  "else:",
  "    ausgabe = 0",
  "fehler = class_of(i) - ausgabe",
  "if fehler != 0:",
  "    falsch = falsch + 1",
  `w1 = w1 + ${rate}fehler * x1`,
  `w2 = w2 + ${rate}fehler * x2`,
  `b = b + ${rate}fehler`,
];
const pad = (lines: string[], spaces: number) =>
  lines.map((line) => " ".repeat(spaces) + line).join("\n");
const zero = "w1 = 0\nw2 = 0\nb = 0\n";
const trainTools = [...data, "classOf", "for", "if", ...calc];

const perzeptronTasks = kiTasksFor("welt-ki-perzeptron", [
  {
    id: perz("summe"),
    title: "Die gewichtete Summe",
    subtitle: "Was ein Perzeptron rechnet",
    description:
      "Ein Perzeptron ist das einfachste künstliche Neuron. Es bekommt zwei Eingaben x1 und x2, jede mit einem Gewicht, w1 und w2, dazu einen Zusatzwert b, den Bias. Die gewichtete Summe s ist w1 mal x1 plus w2 mal x2 plus b. Lies die fünf Zahlen in der Reihenfolge x1, x2, w1, w2, b ein und gib s aus.",
    concept: "Gewichtete Summe",
    difficulty: 1,
    setups: [p1],
    available: ["read", "set", "math", "write"],
    starter: "x1 = read()\nx2 = read()\nw1 = read()\nw2 = read()\nb = read()\n",
    solution:
      "x1 = read()\nx2 = read()\nw1 = read()\nw2 = read()\nb = read()\ns = w1 * x1 + w2 * x2 + b\nwrite(s)\n",
    hint: "Jede Eingabe wird mit ihrem Gewicht multipliziert. Dazu kommt der Bias.",
    tips: [
      "Die Eingaben kommen in der Reihenfolge x1, x2, w1, w2, b. Der Starter liest sie schon alle ein.",
      "Rechne w1 mal x1, dazu w2 mal x2, dazu b.",
      "s = w1 * x1 + w2 * x2 + b. Gib s danach aus.",
    ],
    check: {
      prompt: "Es ist x1 = 2, x2 = 3, w1 = 1, w2 = −1 und b = 4. Wie groß ist s?",
      answer: "3, denn 1 · 2 + (−1) · 3 + 4 = 3.",
      distractors: ["5, denn man addiert nur die Eingaben.", "9, denn 2 + 3 + 4 = 9."],
      explanation:
        "Jede Eingabe zählt mit ihrem Gewicht, also 2 − 3 + 4 = 3. Ein negatives Gewicht schwächt eine Eingabe, ein positives verstärkt sie.",
      misconception: "Die Gewichte werden einfach dazugezählt",
    },
    requirements: { types: ["write"], extraRounds: 3 },
  },
  {
    id: perz("stufe"),
    title: "Schwelle und Aktivierung",
    subtitle: "Feuern oder nicht",
    description:
      "Aus der Summe s macht das Perzeptron eine Entscheidung. Ist s mindestens 0, feuert es und gibt 1 aus, sonst gibt es 0 aus. Das ist die Aktivierung, hier eine Stufenfunktion. Der Bias b verschiebt die Stufe, er ist die Schwelle mit umgekehrtem Vorzeichen. Lies x1, x2, w1, w2, b ein und gib die Ausgabe des Perzeptrons aus.",
    concept: "Stufenfunktion, Schwelle und Bias",
    difficulty: 2,
    setups: [p2, p2edge],
    caseNames: ["Startrunde", "Genau auf der Schwelle"],
    available: ["read", "set", "math", "if", "write"],
    starter:
      "x1 = read()\nx2 = read()\nw1 = read()\nw2 = read()\nb = read()\ns = w1 * x1 + w2 * x2 + b\n",
    solution:
      "x1 = read()\nx2 = read()\nw1 = read()\nw2 = read()\nb = read()\ns = w1 * x1 + w2 * x2 + b\nif s >= 0:\n    write(1)\nelse:\n    write(0)\n",
    hint: "Die Summe hast du schon. Jetzt entscheidet eine Bedingung, ob 1 oder 0 ausgegeben wird.",
    tips: [
      "Die Ausgabe ist nicht s selbst, sondern nur 1 oder 0.",
      "Ist s größer oder gleich 0, gib 1 aus. Sonst gib 0 aus.",
      "Beachte den Randfall: Bei s = 0 feuert das Perzeptron noch, denn die Regel heißt größer oder gleich.",
    ],
    check: {
      prompt: "Die Summe ist s = 0. Was gibt das Perzeptron aus?",
      answer: "1, denn die Stufe feuert schon bei s = 0.",
      distractors: ["0, denn 0 heißt: nichts passiert.", "Es gibt keine Ausgabe, denn s = 0 ist nicht erlaubt."],
      explanation:
        "Die Regel lautet „s größer oder gleich 0“. Genau auf der Schwelle ist das Perzeptron also aktiv. Dieser Randfall ist eine häufige Fehlerquelle.",
      misconception: "Bei s = 0 bleibt das Perzeptron still",
    },
    requirements: { types: ["if", "write"], extraRounds: 3, authoredCases: true },
  },
  {
    id: perz("funktion"),
    title: "Ein Perzeptron als Funktion",
    subtitle: "Alle Punkte durchrechnen",
    description:
      "Damit du das Perzeptron oft benutzen kannst, packst du es in eine Funktion. perzeptron(x1, x2, w1, w2, b) gibt 1 oder 0 zurück. Lies danach w1, w2 und b ein. Gib für jeden Datensatz der Tabelle die Ausgabe des Perzeptrons aus, in der Reihenfolge der Tabelle. Die Merkmale heißen x1 und x2.",
    concept: "Perzeptron als Funktion",
    difficulty: 3,
    setups: [p3],
    available: [...data, "read", "define", "call", "return", "for", "if", ...calc, "write"],
    starter: "def perzeptron(x1, x2, w1, w2, b):\n    s = w1 * x1 + w2 * x2 + b\n",
    solution:
      'def perzeptron(x1, x2, w1, w2, b):\n    s = w1 * x1 + w2 * x2 + b\n    if s >= 0:\n        return 1\n    return 0\n\nw1 = read()\nw2 = read()\nb = read()\nfor i in range(row_count()):\n    write(perzeptron(feature(i, "x1"), feature(i, "x2"), w1, w2, b))\n',
    hint: "Die Funktion rechnet die Summe und gibt je nach Schwelle 1 oder 0 zurück. Das Programm ruft sie für jede Tabellenzeile auf.",
    tips: [
      "In der Funktion steht schon die Summe s. Entscheide dort mit „wenn“, was zurückgegeben wird.",
      "Gib 1 zurück (mit return), wenn s mindestens 0 ist, sonst 0. Das Programm liest danach w1, w2 und b ein.",
      "Eine Schleife läuft über alle Datensätze. Für jeden rufst du die Funktion mit den Merkmalen x1 und x2 auf und gibst das Ergebnis aus.",
    ],
    check: {
      prompt: "Was bewirkt „gib zurück“ (in Python return) in einer Funktion?",
      answer: "Es beendet die Funktion und gibt einen Wert an die Stelle zurück, an der sie aufgerufen wurde.",
      distractors: ["Es gibt den Wert auf dem Bildschirm aus.", "Es startet die Funktion von vorn."],
      explanation:
        "„gib zurück“ (return) liefert das Ergebnis an den Aufrufer. Ausgegeben wird erst, wenn du es mit „gib … aus“ selbst tust, so wie hier in der Schleife.",
      misconception: "„gib zurück“ druckt den Wert",
    },
    requirements: { types: ["define", "for", "write"], extraRounds: 3 },
  },
  {
    id: perz("and"),
    title: "AND mit Gewichten",
    subtitle: "Gewichte von Hand finden",
    description:
      "Das logische UND ist 1, wenn beide Eingaben 1 sind. Im Diagramm liegen die vier Eingaben als Punkte, nur (1, 1) gehört zur Klasse 1. Ein Perzeptron trennt sie mit einer Geraden. Auf der einen Seite feuert es, auf der anderen nicht. Finde Gewichte w1, w2 und einen Bias b, deren Gerade den Punkt (1, 1) von den drei anderen trennt, und zeige sie.",
    concept: "Trenngerade, AND",
    difficulty: 3,
    setups: [p4],
    available: ["showLine"],
    starter: "show_line(0, 0, 0)\n",
    solution: "show_line(1, 1, -2)\n",
    hint: "Nur wenn beide Eingaben 1 sind, soll die Summe mindestens 0 sein. Bei einer 1 allein muss sie unter 0 bleiben.",
    tips: [
      "Probiere gleiche Gewichte für beide Eingaben, zum Beispiel 1 und 1.",
      "Bei zwei Einsen ist die Summe w1 + w2 + b. Bei einer Eins allein ist sie w1 + b oder w2 + b.",
      "Bei (1, 1) soll die Summe mindestens 0 sein, bei (1, 0) und (0, 1) darunter. Probiere b so, dass beides passt.",
    ],
    check: {
      prompt: "Warum kann ein Perzeptron mit einer einzigen Geraden AND lösen?",
      answer: "Die Klasse 1 liegt auf einer Seite, die Klasse 0 auf der anderen, dazwischen passt eine Gerade.",
      distractors: ["Weil AND nur zwei Eingaben hat.", "Weil ein Perzeptron jede Aufgabe mit zwei Eingaben lösen kann."],
      explanation:
        "Ein Perzeptron kann nur Daten trennen, die sich durch eine Gerade (allgemein eine Ebene) trennen lassen. Bei AND ist das der Fall. Wie es bei anderen Aufgaben aussieht, zeigt später XOR.",
      misconception: "Ein Perzeptron löst jede Aufgabe mit zwei Eingaben",
    },
  },
  {
    id: perz("fehler"),
    title: "Fehler zählen",
    subtitle: "Wie gut sind diese Gewichte?",
    description:
      "Bevor ein Perzeptron lernt, muss es wissen, wie schlecht es gerade ist. Du bekommst die Gewichte w1, w2 und den Bias b als Eingaben, in dieser Reihenfolge. Zähle, bei wie vielen Punkten der Tabelle die Ausgabe des Perzeptrons von der Klasse abweicht. Gib die Zahl der Fehler aus.",
    concept: "Fehler eines Perzeptrons",
    difficulty: 3,
    setups: [p5],
    available: [...data, "classOf", "read", "for", "if", ...calc, "write"],
    starter: "w1 = read()\nw2 = read()\nb = read()\nfehler = 0\n",
    solution:
      'w1 = read()\nw2 = read()\nb = read()\nfehler = 0\nfor i in range(row_count()):\n    s = w1 * feature(i, "x1") + w2 * feature(i, "x2") + b\n    if s >= 0:\n        ausgabe = 1\n    else:\n        ausgabe = 0\n    if ausgabe != class_of(i):\n        fehler = fehler + 1\nwrite(fehler)\n',
    hint: "Pro Punkt: Ausgabe des Perzeptrons berechnen und mit der Klasse vergleichen. Weichen beide ab, wächst der Zähler.",
    tips: [
      "Du brauchst eine Schleife über alle Datensätze und einen Zähler für die Fehler.",
      "Berechne in der Schleife die gewichtete Summe s und daraus die Ausgabe: 1, wenn s mindestens 0 ist, sonst 0.",
      "Ist die Ausgabe ungleich der Klasse des Datensatzes, zählst du einen Fehler. Gib die Fehlerzahl nach der Schleife aus.",
    ],
    check: {
      prompt: "Die Ausgabe ist 1, die Klasse des Punktes ist 0. Was ist das?",
      answer: "Ein Fehler, denn Ausgabe und Klasse sind verschieden.",
      distractors: ["Ein Treffer, denn die Ausgabe ist größer.", "Kein Fehler, denn 1 und 0 sind beide erlaubt."],
      explanation:
        "Ein Fehler liegt immer dann vor, wenn die Ausgabe nicht der Klasse entspricht, egal in welche Richtung. Genau diese Abweichung nutzt später die Lernregel.",
      misconception: "Nur zu kleine Ausgaben sind Fehler",
    },
    requirements: { types: ["for", "if", "write"], extraRounds: 3 },
  },
  {
    id: perz("regel"),
    title: "Die Lernregel",
    subtitle: "Ein Lernschritt",
    description:
      "Das Perzeptron lernt aus Fehlern. Der Fehler ist das Ziel minus die Ausgabe, also 0, 1 oder −1. Mit ihm ändert sich jedes Gewicht nach der Regel w = w + lernrate · fehler · x. Der Bias ändert sich um lernrate · fehler. Lies w1, w2, b, x1, x2, das Ziel und die Lernrate ein und gib das neue w1, w2 und b aus.",
    concept: "Lernregel des Perzeptrons",
    difficulty: 4,
    setups: [p6, p6edge],
    caseNames: ["Startrunde", "Ausgabe stimmt schon"],
    available: ["read", "set", "math", "if", "write"],
    starter:
      "w1 = read()\nw2 = read()\nb = read()\nx1 = read()\nx2 = read()\nziel = read()\nlernrate = read()\ns = w1 * x1 + w2 * x2 + b\nif s >= 0:\n    ausgabe = 1\nelse:\n    ausgabe = 0\n",
    solution:
      "w1 = read()\nw2 = read()\nb = read()\nx1 = read()\nx2 = read()\nziel = read()\nlernrate = read()\ns = w1 * x1 + w2 * x2 + b\nif s >= 0:\n    ausgabe = 1\nelse:\n    ausgabe = 0\nfehler = ziel - ausgabe\nwrite(w1 + lernrate * fehler * x1)\nwrite(w2 + lernrate * fehler * x2)\nwrite(b + lernrate * fehler)\n",
    hint: "Erst den Fehler berechnen, dann jedes Gewicht um lernrate mal Fehler mal die zugehörige Eingabe verändern.",
    tips: [
      "Der Starter rechnet schon die Ausgabe. Dir fehlt der Fehler: Ziel minus Ausgabe.",
      "Neues w1 = w1 + lernrate · fehler · x1, ebenso für w2 mit x2. Beim Bias fällt die Eingabe weg, er wird zu b + lernrate · fehler.",
      "Gib die drei neuen Werte nacheinander aus: w1, w2, b. Ist der Fehler 0, bleiben alle drei unverändert.",
    ],
    check: {
      prompt: "Das Ziel ist 1, die Ausgabe war 0, x1 = 3 und die Lernrate 1. Wie ändert sich w1?",
      answer: "Es wird um 3 größer, denn 1 · 1 · 3 = 3.",
      distractors: ["Es wird um 3 kleiner, denn die Ausgabe war zu klein.", "Es ändert sich nicht, denn x1 ist kein Gewicht."],
      explanation:
        "Der Fehler ist 1 − 0 = 1. Dann gilt Änderung = Lernrate · Fehler · x1 = 3. Das Gewicht wächst, damit die Summe bei dieser Eingabe beim nächsten Mal größer wird.",
      misconception: "Bei einer zu kleinen Ausgabe werden die Gewichte kleiner",
    },
    requirements: { types: ["write", "if"], extraRounds: 3, authoredCases: true },
  },
  {
    id: perz("epoche"),
    title: "Eine Epoche",
    subtitle: "Einmal durch alle Trainingsdaten",
    description:
      "Eine Epoche heißt: Das Perzeptron geht einmal durch alle Trainingsdaten und lernt nach jedem Datensatz. Starte mit w1 = 0, w2 = 0 und b = 0 und mit der Lernrate 1. Die Klassen der Datensätze sind das Ziel. Gib nach einer Epoche w1, w2 und b aus, in dieser Reihenfolge.",
    concept: "Epoche",
    difficulty: 4,
    setups: [p7],
    available: trainTools.concat("write"),
    starter: zero + "falsch = 0\n",
    solution: `${zero}falsch = 0\nfor i in range(row_count()):\n${pad(passLines(""), 4)}\nwrite(w1)\nwrite(w2)\nwrite(b)\n`,
    hint: "Das ist der Lernschritt von eben, aber in einer Schleife über alle Datensätze. Die Gewichte bleiben von Schritt zu Schritt erhalten.",
    tips: [
      "Die Schleife läuft über alle Datensätze in der Reihenfolge der Tabelle.",
      "In jedem Durchlauf: Ausgabe berechnen, Fehler = Klasse − Ausgabe, dann w1, w2 und b ändern. Die Lernrate ist 1 und fällt aus der Rechnung heraus.",
      "Die Gewichte starten vor der Schleife und werden darin immer weiter verändert. Gib sie erst nach der Schleife aus.",
    ],
    check: {
      prompt: "Warum werden w1, w2 und b vor der Schleife auf 0 gesetzt und nicht in der Schleife?",
      answer: "Sonst würde jeder Datensatz bei 0 neu anfangen und nichts würde gelernt.",
      distractors: ["Weil Variablen in Schleifen nicht verändert werden dürfen.", "Weil 0 die beste Startwahl ist."],
      explanation:
        "Die Gewichte sind das Gedächtnis des Perzeptrons. Sie müssen von einem Datensatz zum nächsten erhalten bleiben. Nur der Start gehört vor die Schleife.",
      misconception: "Variablen werden in jedem Durchlauf neu gestartet",
    },
    requirements: { types: ["for", "if", "write"], extraRounds: 3 },
  },
  {
    id: perz("training"),
    title: "AND und OR lernen",
    subtitle: "Epochen, bis nichts mehr falsch ist",
    description:
      "Jetzt lernt das Perzeptron selbst. Es wiederholt Epochen, bis eine Epoche ganz ohne Fehler bleibt. Zeige am Ende jeder Epoche die Gerade mit „zeige Gerade“, auch am Ende der letzten, fehlerfreien. So siehst du, wie sie sich dreht. Dasselbe Programm muss AND und OR lernen.",
    concept: "Training bis fehlerfrei",
    difficulty: 4,
    setups: [p8and, p8or],
    caseNames: ["AND", "OR"],
    available: [...trainTools, "showLine", "while"],
    starter: `${zero}falsch = 0\nfor i in range(row_count()):\n${pad(passLines(""), 4)}\nshow_line(w1, w2, b)\n`,
    solution: `${zero}falsch = 1\nwhile falsch > 0:\n    falsch = 0\n    for i in range(row_count()):\n${pad(passLines(""), 8)}\n    show_line(w1, w2, b)\n`,
    hint: "Der Starter macht genau eine Epoche. Packe sie in eine Wiederholung, die endet, sobald in einer Epoche kein Fehler vorkam.",
    tips: [
      "Zähle in jeder Epoche die Fehler in einer Variable, die vor jeder Epoche auf 0 gesetzt wird.",
      "Eine „solange“-Schleife wiederholt die Epoche, solange die Fehlerzahl größer als 0 ist. Vor der ersten Epoche muss sie deshalb größer als 0 sein.",
      "Am Ende jedes Durchgangs der „solange“-Schleife steht „zeige Gerade“. Die Fehlerzahl wird zu Beginn jeder Epoche zurückgesetzt.",
    ],
    check: {
      prompt: "Warum endet das Training erst, wenn eine ganze Epoche ohne Fehler war?",
      answer: "Nach einer Änderung können frühere Datensätze wieder falsch sein. Erst eine fehlerfreie Epoche zeigt, dass alle stimmen.",
      distractors: [
        "Weil jede Epoche genau einen Fehler behebt.",
        "Weil das Perzeptron sonst nicht weiß, wie viele Datensätze es gibt.",
      ],
      explanation:
        "Jede Änderung der Gewichte kann einen Punkt reparieren und einen anderen verschlechtern. Das Perzeptron-Verfahren findet bei trennbaren Daten aber nach endlich vielen Epochen eine Lösung.",
      misconception: "Wenn der letzte Datensatz stimmt, ist das Training fertig",
    },
    stepLimit: 30000,
    requirements: { types: ["while", "for", "if"], authoredCases: true },
  },
  {
    id: perz("punkte"),
    title: "Eine Punktwolke trennen",
    subtitle: "Zufällige Daten, derselbe Algorithmus",
    role: "transfer",
    description:
      "Dasselbe Verfahren trennt auch eine Punktwolke, wenn sich blaue und orange Punkte durch eine Gerade trennen lassen. Trainiere wieder bis zu einer fehlerfreien Epoche und zeige die Gerade nach jeder Epoche. Gib am Ende zusätzlich aus, wie viele Epochen du gebraucht hast, die letzte fehlerfreie mitgezählt.",
    concept: "Perzeptron-Training auf Punktdaten",
    difficulty: 4,
    setups: [p9],
    available: [...trainTools, "showLine", "while", "write"],
    starter: `${zero}falsch = 1\nepochen = 0\n`,
    solution: `${zero}falsch = 1\nepochen = 0\nwhile falsch > 0:\n    falsch = 0\n    epochen = epochen + 1\n    for i in range(row_count()):\n${pad(passLines(""), 8)}\n    show_line(w1, w2, b)\nwrite(epochen)\n`,
    hint: "Das ist das Training von eben. Neu ist nur ein Zähler für die Epochen, den du am Ende ausgibst.",
    tips: [
      "Der Starter legt den Epochenzähler an. Er wächst bei jedem Durchgang der „solange“-Schleife um 1.",
      "Schleife, Lernregel und „zeige Gerade“ kennst du schon aus dem letzten Level. Sie bleiben gleich.",
      "Gib den Zähler nach der „solange“-Schleife aus, nicht mitten im Training.",
    ],
    check: {
      prompt: "Die Punkte lassen sich nicht durch eine Gerade trennen. Was passiert mit dem Training?",
      answer: "Es endet nie von selbst, denn es bleibt in jeder Epoche mindestens ein Fehler.",
      distractors: ["Es endet nach genau einer Epoche.", "Es findet eine gekrümmte Linie, die alle Punkte trennt."],
      explanation:
        "Nur trennbare Daten bringen das Perzeptron-Verfahren zum Ende. Sonst ändern sich die Gewichte in jeder Epoche weiter, und das Training endet nie. Ein Programm sollte dann eine Obergrenze für die Epochen haben.",
      misconception: "Das Perzeptron findet immer eine Lösung",
    },
    stepLimit: 40000,
    requirements: { types: ["while", "for", "if", "write"], extraRounds: 2 },
  },
  {
    id: perz("lernrate"),
    title: "Startgewichte und Lernrate",
    subtitle: "Wie viele Epochen dauert es?",
    description:
      "Die Lernrate bestimmt, wie stark jeder Fehler die Gewichte verschiebt. Lies zuerst die Lernrate, dann w1, w2 und b als Startwerte ein. Trainiere bis zu einer fehlerfreien Epoche. Gib aus, wie viele Epochen du gebraucht hast. Die letzte, fehlerfreie Epoche zählt mit. Gib danach w1, w2 und b. Vergleiche die Runden mit Start 0 und die Runden mit einem anderen Start. Was fällt dir auf?",
    concept: "Lernrate und Startgewichte",
    difficulty: 5,
    setups: [p10, p10zero1, p10zero4, p10start1, p10start2],
    caseNames: [
      "Zufällige Runde",
      "Start 0, Lernrate 1",
      "Start 0, Lernrate 4",
      "Start 2, −1, 3 und Lernrate 1",
      "Start 2, −1, 3 und Lernrate 2",
    ],
    available: [...trainTools, "read", "while", "write"],
    starter: "lernrate = read()\nw1 = read()\nw2 = read()\nb = read()\nepochen = 0\nfalsch = 1\n",
    solution: `lernrate = read()\nw1 = read()\nw2 = read()\nb = read()\nepochen = 0\nfalsch = 1\nwhile falsch > 0:\n    falsch = 0\n    epochen = epochen + 1\n    for i in range(row_count()):\n${pad(passLines("lernrate * "), 8)}\nwrite(epochen)\nwrite(w1)\nwrite(w2)\nwrite(b)\n`,
    hint: "Die Lernrate taucht jetzt in jeder Änderung auf: lernrate mal Fehler mal Eingabe. Eine Gerade musst du hier nicht zeigen. Gib nach dem Training erst die Epochen aus, dann w1, w2 und b.",
    tips: [
      "Lies die vier Startwerte in der Reihenfolge Lernrate, w1, w2, b ein. Dann trainierst du wie bisher.",
      "In der Lernregel steht jetzt die Lernrate als Faktor, auch beim Bias.",
      "Gib nach dem Training die Zahl der Epochen aus, danach w1, w2 und b. Der Zähler wächst am Anfang jeder Epoche.",
    ],
    check: {
      prompt: "Alle Startgewichte sind 0. Was ändert eine größere Lernrate?",
      answer: "Alle Gewichte werden mit demselben Faktor multipliziert (gestreckt), die Trennlinie und die Zahl der Epochen bleiben gleich.",
      distractors: [
        "Das Training braucht weniger Epochen, weil die Schritte größer sind.",
        "Die Gewichte bleiben gleich, nur die Gerade ändert sich.",
      ],
      explanation:
        "Jeder Schritt ist Lernrate mal Fehler mal Eingabe. Bei Start 0 besteht jedes Gewicht nur aus solchen Schritten, also ist es die Lernrate mal eine Zahl, die nur von den Fehlern abhängt. Ob ein Punkt richtig liegt, entscheidet nur das Vorzeichen der Summe, und das ändert sich nicht, wenn man alle Gewichte mit demselben positiven Faktor streckt. Darum laufen alle Epochen gleich ab, nur die Gewichte sind um diesen Faktor gestreckt. Bei einem Start ungleich 0 wächst der Start nicht mit. Dann verschiebt sich das Verhältnis von Start und Schritten, und die Zahl der Epochen kann sich ändern, zu- oder abnehmen.",
      misconception: "Eine größere Lernrate macht das Training immer schneller",
    },
    stepLimit: 60000,
    requirements: { types: ["while", "for", "if", "write"], extraRounds: 2, authoredCases: true },
  },
  {
    id: perz("xor"),
    title: "Die Grenze des Perzeptrons: XOR",
    subtitle: "Was keine Gerade kann",
    description:
      "XOR ist 1, wenn genau eine Eingabe 1 ist. Im Diagramm liegen die beiden Einsen über Kreuz zu den beiden Nullen, und keine Gerade kann sie trennen. Trainiere das Perzeptron trotzdem, so viele Epochen, wie die erste Eingabe sagt. Danach folgen die Startwerte w1, w2 und b. Zeige die Gerade nach jeder Epoche und gib am Ende die Fehler der letzten Epoche aus.",
    concept: "Lineare Trennbarkeit, XOR",
    difficulty: 5,
    setups: [p11],
    available: [...trainTools, "read", "showLine", "write"],
    starter: "epochen = read()\nw1 = read()\nw2 = read()\nb = read()\nfalsch = 0\n",
    solution: `epochen = read()\nw1 = read()\nw2 = read()\nb = read()\nfalsch = 0\nfor runde in range(epochen):\n    falsch = 0\n    for i in range(row_count()):\n${pad(passLines(""), 8)}\n    show_line(w1, w2, b)\nwrite(falsch)\n`,
    hint: "Hier gibt es keine „solange“-Schleife, die irgendwann endet. Du trainierst genau so viele Epochen, wie du eingelesen hast.",
    tips: [
      "Die Zahl der Epochen steht fest. Eine Zählschleife mit dieser Zahl ersetzt die „solange“-Schleife.",
      "Setze die Fehlerzahl zu Beginn jeder Epoche auf 0, damit am Ende nur die letzte Epoche zählt.",
      "Zeige die Gerade nach jeder Epoche und gib die Fehlerzahl erst nach der Zählschleife aus. Sie bleibt über 0, egal wie lange du trainierst.",
    ],
    check: {
      prompt: "Warum bleibt bei XOR in jeder Epoche mindestens ein Fehler?",
      answer: "Keine einzelne Gerade kann die zwei Einsen von den zwei Nullen trennen.",
      distractors: ["Weil die Lernrate zu klein ist.", "Weil das Perzeptron zu wenig Epochen bekommt."],
      explanation:
        "Ein einzelnes Perzeptron trennt nur linear. XOR braucht mehr: Erst mehrere Perzeptronen in Schichten, also ein kleines neuronales Netz, lösen es.",
      misconception: "Mit genug Epochen lernt ein Perzeptron jede Aufgabe",
    },
    stepLimit: 40000,
    requirements: { types: ["for", "if", "write"], extraRounds: 3 },
  },
  {
    id: perz("beste-gerade"),
    title: "Die beste Gerade durch Probieren",
    subtitle: "Alle kleinen Gewichte durchsuchen",
    role: "challenge",
    description:
      "Statt zu lernen kannst du auch alle kleinen Gewichte durchprobieren. Teste jede Kombination mit w1, w2 und b zwischen −2 und 2 (ganze Zahlen). Zähle für jede, wie viele Punkte das Perzeptron richtig einordnet, und merke dir den besten Wert. Gib ihn aus. Das Programm muss bei AND, OR und XOR funktionieren. So siehst du, dass bei XOR nie alle vier Punkte richtig sein können.",
    concept: "Suche über alle Gewichte, Grenze bei XOR",
    difficulty: 5,
    setups: [p12(AND), p12(OR), p12(XOR)],
    caseNames: ["AND", "OR", "XOR"],
    available: [...data, "classOf", "for", "if", ...calc, "write"],
    starter: "beste = 0\n",
    solution:
      'beste = 0\nfor w1 in range(-2, 3):\n    for w2 in range(-2, 3):\n        for b in range(-2, 3):\n            richtig = 0\n            for i in range(row_count()):\n                s = w1 * feature(i, "x1") + w2 * feature(i, "x2") + b\n                if s >= 0:\n                    ausgabe = 1\n                else:\n                    ausgabe = 0\n                if ausgabe == class_of(i):\n                    richtig = richtig + 1\n            if richtig > beste:\n                beste = richtig\nwrite(beste)\n',
    hint: "Drei verschachtelte Schleifen für w1, w2 und b. Innen zählst du die richtigen Punkte und vergleichst mit dem bisher besten Wert.",
    tips: [
      "Jede der drei Zählschleifen läuft von −2 bis 2. In Python schreibst du range(-2, 3), im Block „von −2 bis vor 3“. Die Ausgabe ist 1, wenn die Summe mindestens 0 ist, sonst 0.",
      "Ganz innen steht eine vierte Schleife über die Datensätze. Dort zählst du, wie viele Ausgaben der Klasse entsprechen.",
      "Nach der inneren Schleife: Ist die Trefferzahl größer als beste, merkst du sie dir. Gib beste ganz am Ende aus.",
    ],
    check: {
      prompt: "Das Programm gibt bei XOR höchstens 3 aus. Was sagt das über XOR?",
      answer: "Mit einer einzigen Geraden sind höchstens 3 von 4 Punkten richtig zu trennen.",
      distractors: ["Das Programm hat zu wenige Gewichte probiert.", "XOR hat nur 3 Punkte."],
      explanation:
        "Das gilt nicht nur für kleine Gewichte, denn für XOR gibt es keine Gerade, die alle vier Punkte trennt. Das Probieren zeigt es hier nur in Zahlen.",
      misconception: "Mit größeren Gewichten findet man bestimmt eine Lösung",
    },
    stepLimit: 60000,
    requirements: { types: ["for", "if", "write"], authoredCases: true },
  },
]);

export const kiTasks: Task[] = [...datenTasks, ...regelTasks, ...perzeptronTasks];
