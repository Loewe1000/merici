import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";
import { karteSetup, type MusikRandom, type MusikSetup } from "./musik.ts";
import { py, song } from "./musikTasksMelodien.ts";

/**
 * Musikwerkstatt, Anwenden-Aufgaben zu den Gartenkapiteln 9 bis 12: Zählschleife (Tonleiter, Arpeggio),
 * Funktionen (Begleitung, Motiv, Quinte), Eingabe (Notenkarte lesen) und Listen (Melodie als Liste).
 * „Neue Welt“ gibt es nur dort, wo das Reagieren auf eine unbekannte Karte das Lernziel ist (Kapitel 11 und 12).
 */

const SPIELEN = ["play", "rest"];

/** Authored Welten einer Notenkarte: typische, kürzeste und längste Karte. */
const karten = (rule: MusikRandom, name: string, lists: { pitches: number[]; shift?: number }[]): MusikSetup[] =>
  lists.map(({ pitches, shift }) =>
    karteSetup({ melody: "", name, random: rule }, rule, pitches, shift),
  );

export const ZWEITE_LOESUNG_BAUSTEINE: Record<string, string> = {
  "musik-tonleiter": py("ton = 0", "for _ in range(8):", "    play(ton, 1)", "    ton += 1"),
  "musik-begleitung": py(
    "def begleitung():",
    '    drum("gross", 1)',
    '    drum("klein", 1)',
    '    drum("klein", 1)',
    '    drum("klein", 1)',
    "play(0, 1)",
    "play(0, 1)",
    "play(4, 1)",
    "play(4, 1)",
    "begleitung()",
    "play(5, 1)",
    "play(5, 1)",
    "play(4, 2)",
    "begleitung()",
  ),
  "musik-karte-lesen": py("anzahl = read()", "for _ in range(anzahl):", "    play(read(), 1)"),
  "musik-melodie-liste": py(
    "melodie = [0, 2, 4, 7, 4, 2, 0, 2]",
    "i = 0",
    "while i < length(melodie):",
    "    play(melodie[i], 1)",
    "    i += 1",
  ),
};

export const VERGLEICH_BAUSTEINE: Record<string, string> = {
  "musik-tonleiter":
    "Der „für“-Block zählt selbst und hört bei 8 auf. Mit „setze“, „wiederhole“ und „ändere“ geht es auch, aber du pflegst den Zähler selbst. Der „für“-Block ist die kurze Form.",
  "musik-begleitung":
    "In der Funktion darfst du die kleinen Trommeln einzeln setzen oder in einer Wiederholung. Beides klingt gleich. Wichtig ist, dass der Trommeltakt nur einmal gebaut und zweimal aufgerufen wird.",
  "musik-karte-lesen":
    "Die Töne kommen der Reihe nach aus der Eingabe, du brauchst keinen Index. „wiederhole … mal“ reicht. Der „für“-Block mit Zählvariable ist hier nicht nötig, er geht aber genauso.",
  "musik-melodie-liste":
    "Der „für“-Block zählt den Index selbst hoch. Mit „solange“ zählst du ihn selbst mit „ändere“. Beide spielen die ganze Liste, auch wenn sie länger oder kürzer wird, weil „Länge von“ die Zahl liefert.",
};

const NOTENKARTE: MusikRandom = { kind: "karte", form: "folge", count: [3, 7], range: [0, 7], ziel: "spielen" };
const STOPP: MusikRandom = { kind: "karte", form: "ende", count: [3, 7], range: [0, 7], ziel: "spielen" };
const VERSCHIEBEN: MusikRandom = {
  kind: "karte",
  form: "folge",
  count: [3, 6],
  range: [0, 7],
  ziel: "transponieren",
  shift: [1, 3],
  anzahl: true,
};
const KREBS: MusikRandom = { kind: "karte", form: "liste", count: [4, 7], range: [0, 7], ziel: "krebs" };
const HOCH: MusikRandom = { kind: "karte", form: "liste", count: [4, 7], range: [0, 7], ziel: "hoechster" };

/** Kapitel „Bausteine, Karten und Listen“ (Gartenkapitel 9 bis 12). */
export const musikBausteine = worldTasks("musik", "welt-musik-bausteine", [
  // ------------------------------------------------------------------ Gartenkapitel 9
  {
    id: "musik-tonleiter",
    title: "Die Tonleiter",
    subtitle: "Der „für“-Block zählt die Töne",
    description:
      "Spiele die Tonleiter von c bis zum hohen c: die Töne 0 bis 7, jeder dauert 1 Schlag. Es sind acht Töne. Der „für“-Block zählt für dich: Seine Zählvariable bekommt nacheinander die Werte 0, 1, 2 und so weiter. „bis vor 8“ heißt: Die letzte Zahl ist 7.",
    concept: "Zählschleife: die Zählvariable ist der Ton",
    difficulty: 2,
    setups: song("0:1 1:1 2:1 3:1 | 4:1 5:1 6:1 7:1", { name: "Die Tonleiter" }),
    available: [...SPIELEN, "for", "repeat", "set", "change", "math"],
    starter: "",
    solution: py("for ton in range(0, 8):", "    play(ton, 1)"),
    hint: "Welcher Wert ändert sich bei jedem Ton? Das ist die Zählvariable.",
    tips: [
      "Um wie viel steigt jeder Ton gegenüber dem davor?",
      "Die Zählvariable des „für“-Blocks kann direkt der Ton sein. So brauchst du keinen eigenen Zähler.",
      "Der Ton ist die Zählvariable. Sie beginnt bei 0 und zählt bis vor 8. In der Schleife steht nur der Block „Ton spielen“.",
    ],
    check: {
      prompt: "Der „für“-Block zählt von 0 bis vor 8. Welcher Ton ist der letzte?",
      answer: "7, denn bei „bis vor 8“ zählt die 8 nicht mehr mit.",
      distractors: ["8, denn der „für“-Block zählt bis zur Grenze.", "0, denn er zählt von der Grenze rückwärts."],
      explanation:
        "„bis vor 8“ heißt: Der Block hört auf, bevor er die 8 erreicht. Es sind die Werte 0 bis 7, also acht Töne.",
      misconception: "Die Grenze „bis vor“ zählt noch mit",
    },
    maxBlocks: 5,
  },
  {
    id: "musik-arpeggio",
    title: "Das Arpeggio",
    subtitle: "In Schritten von 2 nach oben",
    description:
      "Spiele ein Arpeggio, bei dem die Töne wie eine Harfe nacheinander aufsteigen. Beginne bei 0 und springe immer um 2 höher, bis zur Zahl 14. Jeder Ton dauert einen halben Schlag (Dauer 0.5). Der „für“-Block hat ein Feld „in Schritten von“.",
    concept: "Zählschleife mit Schrittweite",
    difficulty: 3,
    setups: song("0:0.5 2:0.5 4:0.5 6:0.5 8:0.5 10:0.5 12:0.5 14:0.5", { name: "Das Arpeggio" }),
    available: [...SPIELEN, "for", "set"],
    starter: "",
    solution: py("for ton in range(0, 15, 2):", "    play(ton, 0.5)"),
    hint: "Welche Zahl gehört in das Feld „in Schritten von“?",
    tips: [
      "Wie viele Zeilen springt jeder Ton nach oben?",
      "Die Schrittweite steht im „für“-Block. Sie sagt, um wie viel die Zählvariable bei jedem Durchlauf wächst.",
      "Beginne bei 0, nimm die Schrittweite 2. Die Grenze „bis vor“ muss so groß sein, dass die 14 noch mitzählt.",
    ],
    check: {
      prompt: "Die Zählvariable beginnt bei 0 und springt um 2 weiter. Welche ist die kleinste Grenze „bis vor“, bei der die 14 noch mitzählt?",
      answer: "15, denn die Grenze selbst zählt nicht mit.",
      distractors: ["14, denn der letzte Ton soll 14 sein.", "13, denn die Töne gehen in Zweierschritten."],
      explanation:
        "Die Zählvariable nimmt 0, 2, 4, … 14. Für die 14 muss die Grenze größer als 14 sein. Die kleinste Grenze dafür ist 15.",
      misconception: "Die Grenze „bis vor“ ist selbst der letzte Wert",
    },
    maxBlocks: 3,
    requirements: { types: ["for"] },
  },
  {
    id: "musik-terzenleiter",
    title: "Die Zwillingsleiter",
    subtitle: "Zwei Töne je Durchlauf",
    description:
      "Spiele fünf Tonpaare: erst 0 und 2, dann 1 und 3, dann 2 und 4, dann 3 und 5, zuletzt 4 und 6. Jeder Ton dauert einen halben Schlag (Dauer 0.5). Die Zählvariable des „für“-Blocks liefert den ersten Ton jedes Paars; der zweite liegt 2 höher.",
    concept: "Zählschleife mit Rechnung",
    difficulty: 3,
    setups: song("0:0.5 2:0.5 1:0.5 3:0.5 2:0.5 4:0.5 3:0.5 5:0.5 4:0.5 6:0.5", { name: "Die Zwillingsleiter" }),
    available: [...SPIELEN, "for", "set", "math"],
    starter: "",
    solution: py("for i in range(0, 5):", "    play(i, 0.5)", "    play(i + 2, 0.5)"),
    hint: "In jedem Durchlauf stehen zwei Blöcke „Ton spielen“.",
    tips: [
      "Was ist bei jedem Paar der Unterschied zwischen dem ersten und dem zweiten Ton?",
      "Der erste Ton ist die Zählvariable. Für den zweiten rechnest du etwas dazu.",
      "Die Schleife zählt von 0 bis vor 5. Der zweite Ton ist die Zählvariable plus 2.",
    ],
    check: {
      prompt: "Die Zählvariable steht auf 3. Welches Paar spielt die Schleife?",
      answer: "3 und 5, denn der zweite Ton ist um 2 höher.",
      distractors: ["3 und 3, denn beide Blöcke lesen dieselbe Zahl.", "5 und 3, denn der höhere Ton kommt zuerst."],
      explanation:
        "Der erste Block spielt die Zählvariable, der zweite die Zählvariable plus 2. Bei 3 sind das 3 und 5.",
      misconception: "Beide Blöcke spielen denselben Wert der Zählvariable",
    },
    maxBlocks: 4,
    requirements: { types: ["for"] },
  },

  // ------------------------------------------------------------------ Gartenkapitel 10
  {
    id: "musik-begleitung",
    title: "Trommeltakt zwischen den Zeilen",
    subtitle: "Einen eigenen Befehl bauen",
    description:
      "Baue den Trommeltakt als Funktion (ein eigener Befehl) und rufe ihn zweimal auf: erst die große, dann dreimal die kleine Trommel, je 1 Schlag. Das Lied: Takt 1 c, c, g, g. Takt 2 Trommeltakt. Takt 3 a, a, g (das g dauert 2 Schläge). Takt 4 Trommeltakt. Zahlen: c 0, g 4, a 5.",
    concept: "Funktion: einen eigenen Befehl benutzen",
    difficulty: 3,
    setups: song("0:1 0:1 4:1 4:1 | T:1 t:1 t:1 t:1 | 5:1 5:1 4:2 | T:1 t:1 t:1 t:1", { name: "Lied mit Begleitung" }),
    available: [...SPIELEN, "drum", "repeat", "define", "call"],
    starter: "",
    solution: py(
      "def begleitung():",
      '    drum("gross", 1)',
      "    for _ in range(3):",
      '        drum("klein", 1)',
      "play(0, 1)",
      "play(0, 1)",
      "play(4, 1)",
      "play(4, 1)",
      "begleitung()",
      "play(5, 1)",
      "play(5, 1)",
      "play(4, 2)",
      "begleitung()",
    ),
    hint: "Der Trommeltakt kommt zweimal vor. Gib ihm einen Namen und rufe ihn zweimal auf.",
    tips: [
      "Welcher Takt der Rolle kommt zweimal vor?",
      "Baue den Takt einmal in einer Funktion. An den Stellen, wo er klingen soll, rufst du die Funktion auf.",
      "Definiere die Funktion zuerst. Danach steht das Lied, und an Stelle der beiden Trommeltakte steht jeweils der Aufruf.",
    ],
    check: {
      prompt: "Der Trommeltakt ist als Funktion gebaut und wird zweimal aufgerufen. Wie oft klingt er?",
      answer: "Zweimal, einmal bei jedem Aufruf.",
      distractors: ["Einmal, schon beim Definieren.", "Viermal, denn er hat vier Trommeltöne."],
      explanation:
        "Das Definieren legt den Befehl nur fest. Erst jeder Aufruf spielt ihn ab. Zwei Aufrufe ergeben zwei Takte Begleitung.",
      misconception: "Eine Funktion klingt schon, wenn man sie definiert",
    },
    maxBlocks: 14,
    requirements: { types: ["define", "call"], minFunctions: 1 },
  },
  {
    id: "musik-motiv-transponieren",
    title: "Das Motiv mit drei Startpunkten",
    subtitle: "Der Startton ist ein Parameter",
    description:
      "Baue ein Motiv (eine kleine Tonfolge) als Funktion, einen eigenen Befehl. Spiele es dreimal mit den Starttönen 0, 2 und 1. Das Motiv: Startton (1 Schlag), 2 höher (1 Schlag), 4 höher (2 Schläge). Der Startton ist ein Parameter: eine Zahl, die du der Funktion beim Aufruf mitgibst.",
    concept: "Funktion mit Parameter",
    difficulty: 3,
    setups: song("0:1 2:1 4:2 | 2:1 4:1 6:2 | 1:1 3:1 5:2", { name: "Das Motiv" }),
    available: [...SPIELEN, "define", "call", "math", "for", "repeat", "set", "change"],
    starter: "",
    solution: py(
      "def motiv(start):",
      "    play(start, 1)",
      "    play(start + 2, 1)",
      "    play(start + 4, 2)",
      "motiv(0)",
      "motiv(2)",
      "motiv(1)",
    ),
    hint: "Was ändert sich von Motiv zu Motiv, und was bleibt gleich?",
    tips: [
      "Welche Zahl ändert sich bei jedem Motiv, und was bleibt gleich?",
      "Die Zahl, die sich ändert, gibst du der Funktion beim Aufruf mit. Das ist ein Parameter.",
      "Der Startton ist der Parameter. Die anderen Töne des Motivs rechnest du aus ihm: Startton plus 2 und Startton plus 4.",
    ],
    check: {
      prompt: "Du rufst das Motiv mit dem Startton 1 auf. Welche Töne spielt es?",
      answer: "1, 3 und 5, denn alle Töne rechnen vom Startton aus.",
      distractors: ["0, 2 und 4, denn der Parameter ändert nichts.", "1, 1 und 1, denn der Parameter ersetzt jeden Ton."],
      explanation:
        "Die Funktion rechnet mit dem Wert des Parameters: Startton, Startton plus 2, Startton plus 4. Mit 1 sind das 1, 3 und 5.",
      misconception: "Ein Parameter ersetzt alle Zahlen in der Funktion",
    },
    maxBlocks: 8,
    requirements: { types: ["define", "call"], minFunctions: 1 },
  },
  {
    id: "musik-quinte-ergebnis",
    version: 2,
    title: "Der passende Zweitton",
    subtitle: "Eine Funktion gibt ein Ergebnis zurück",
    description:
      "Zu jedem Ton passt ein zweiter, der 4 Stufen höher liegt. Baue eine Funktion, die zu einem Ton den passenden Zweitton als Ergebnis zurückgibt („gib zurück“). Spiele damit die Paare zu den Tönen 0, 1 und 2: erst der Ton, dann sein Zweitton. Jeder Ton dauert 1 Schlag. Nimm den „für“-Block, du darfst höchstens 6 Blöcke benutzen.",
    concept: "Funktion mit Ergebnis",
    difficulty: 3,
    setups: song("0:1 4:1 1:1 5:1 | 2:1 6:1", { name: "Zweitöne" }),
    available: [...SPIELEN, "define", "call", "return", "for", "set", "math"],
    starter: "",
    solution: py(
      "def zweitton(ton):",
      "    return ton + 4",
      "for ton in range(3):",
      "    play(ton, 1)",
      "    play(zweitton(ton), 1)",
    ),
    hint: "Die Funktion spielt nichts. Sie rechnet nur und gibt eine Zahl zurück.",
    tips: [
      "Welche Zahl liegt bei jedem Paar zwischen dem ersten und dem zweiten Ton?",
      "Die Funktion bekommt einen Ton und gibt den Zweitton zurück. Gespielt wird außerhalb der Funktion.",
      "Der Block „Ergebnis von“ steht als Zahl im Block „Ton spielen“. Er ruft die Funktion mit dem Ton auf.",
    ],
    check: {
      prompt: "Was passiert, wenn in der Funktion statt „gib zurück“ ein Block „Ton spielen“ steht?",
      answer: "Sie spielt selbst den Ton, liefert aber keine Zahl zum Weiterrechnen.",
      distractors: [
        "Nichts, denn beide Blöcke tun dasselbe.",
        "Der Ton klingt doppelt so lang wie sonst.",
      ],
      explanation:
        "„gib zurück“ beendet die Funktion und liefert die Zahl an die Stelle, die sie aufgerufen hat. Ein Ton in der Funktion klingt zwar, aber an der Aufrufstelle kommt keine Zahl an.",
      misconception: "Eine Funktion kann ihr Ergebnis auch durch Spielen eines Tons zurückgeben",
    },
    maxBlocks: 6,
    requirements: { types: ["return"], minFunctions: 1 },
  },

  // ------------------------------------------------------------------ Gartenkapitel 11
  {
    id: "musik-karte-lesen",
    title: "Töne aus der Eingabe",
    subtitle: "Die Töne kommen als Eingabe",
    description:
      "Die Eingabe ist eine Zahlenreihe: zuerst die Anzahl der Töne, danach die Töne selbst. Spiele alle Töne der Zahlenreihe, jeder dauert 1 Schlag. Du liest die Werte der Reihe nach mit „nächste Eingabe“. Die Zahlenreihe ist jedes Mal anders: 3 bis 7 Töne, jeder Ton eine Zahl von 0 bis 7.",
    concept: "Eingabe: Werte der Reihe nach lesen",
    difficulty: 3,
    setups: karten(NOTENKARTE, "Zahlenreihe", [
      { pitches: [0, 2, 4, 2, 0] },
      { pitches: [4, 5, 7] },
      { pitches: [7, 5, 4, 2, 4, 5, 7] },
    ]),
    available: [...SPIELEN, "read", "for", "repeat", "set"],
    starter: "",
    solution: py("anzahl = read()", "for i in range(anzahl):", "    play(read(), 1)"),
    hint: "Der erste gelesene Wert ist keine Note, sondern sagt, wie viele Töne folgen.",
    tips: [
      "Welcher Wert in der Box „Eingabe“ kommt zuerst, und was bedeutet er?",
      "Merke dir die Anzahl in einer Variablen. Danach liest du so viele Töne, wie sie sagt.",
      "Lies erst die Anzahl. Danach wiederholst du so oft: einen Wert lesen und ihn als Ton spielen.",
    ],
    check: {
      prompt: "Die Eingabe beginnt mit 5. Was bedeutet das erste „nächste Eingabe“?",
      answer: "Die Zahlenreihe hat 5 Töne, die danach kommen.",
      distractors: ["Der erste Ton hat die Zahl 5, er wird zuerst gespielt.", "Die Spieluhr soll zuerst 5 Schläge lang warten, ohne zu spielen."],
      explanation:
        "Die Zahlenreihe ist so aufgebaut: erst die Anzahl, dann die Töne. Wer die 5 als Ton spielt, verschiebt die ganze Melodie.",
      misconception: "Der erste Eingabewert ist immer ein Ton",
    },
    maxBlocks: 6,
      },
  {
    id: "musik-karte-bis-stopp",
    title: "Bis zum Stoppzeichen",
    subtitle: "Lesen, solange kein Stopp kommt",
    description:
      "Die Eingabe ist eine Zahlenreihe ohne Anzahl. Am Ende steht die Zahl −1: Sie ist das Stoppzeichen und kein Ton. Spiele alle Töne vor dem Stoppzeichen, jeder dauert 1 Schlag. Die Zahlenreihe ist jedes Mal anders: 3 bis 7 Töne, jeder Ton eine Zahl von 0 bis 7.",
    concept: "Eingabe mit Stoppzeichen",
    difficulty: 4,
    setups: karten(STOPP, "Zahlenreihe mit Stopp", [
      { pitches: [0, 2, 4, 2, 0] },
      { pitches: [7, 5, 4] },
      { pitches: [0, 1, 2, 3, 4, 5, 6] },
    ]),
    available: [...SPIELEN, "read", "while", "set", "logic"],
    starter: "",
    solution: py("ton = read()", "while ton != -1:", "    play(ton, 1)", "    ton = read()"),
    hint: "Du liest den nächsten Wert, bevor du entscheidest, ob du weiterspielst.",
    tips: [
      "Woran erkennst du, dass die Zahlenreihe zu Ende ist?",
      "Lies einen Wert, spiele ihn, lies den nächsten. Das wiederholst du, solange der gelesene Wert kein Stoppzeichen ist.",
      "Lies den ersten Wert vor der Schleife. In der Schleife spielst du ihn und liest danach den nächsten.",
    ],
    check: {
      prompt: "Warum liest du den ersten Wert schon vor der „solange“-Schleife?",
      answer: "Die Schleife prüft ihre Bedingung vor dem ersten Durchlauf.",
      distractors: ["Die erste Zahl ist immer das Stoppzeichen.", "Eine Schleife darf nichts lesen."],
      explanation:
        "Die „solange“-Schleife schaut zuerst auf die Bedingung. Dafür braucht sie schon einen gelesenen Wert, den sie mit −1 vergleichen kann.",
      misconception: "Die Bedingung wird erst nach dem ersten Durchlauf geprüft",
    },
    maxBlocks: 6,
    requirements: { types: ["while"] },
  },
  {
    id: "musik-karte-verschieben",
    title: "Höher spielen und zählen",
    subtitle: "Mehrere Eingaben verbinden",
    description:
      "Die Eingabe ist eine Zahlenreihe: zuerst, um wie viele Stufen du höher spielst (1 bis 3), dann die Anzahl der Töne (3 bis 6), dann die Töne (Zahlen von 0 bis 7). Spiele jeden Ton um diese Stufen höher, jeder dauert 1 Schlag. Gib danach die Anzahl der Töne aus.",
    concept: "Eingabe und Ausgabe",
    difficulty: 4,
    setups: karten(VERSCHIEBEN, "Zahlenreihe zum Höherspielen", [
      { pitches: [0, 2, 4, 2], shift: 2 },
      { pitches: [7, 5, 4], shift: 3 },
      { pitches: [0, 1, 2, 3, 4, 5], shift: 1 },
    ]),
    available: [...SPIELEN, "read", "for", "set", "math", "write"],
    starter: "",
    solution: py(
      "verschiebung = read()",
      "anzahl = read()",
      "for i in range(anzahl):",
      "    play(read() + verschiebung, 1)",
      "write(anzahl)",
    ),
    hint: "Die Reihenfolge der Eingabe steht in der Beschreibung. Lies sie genau in dieser Reihenfolge.",
    tips: [
      "Was sind der erste und der zweite Wert der Eingabe?",
      "Merke dir die ersten beiden Werte in Variablen. Danach liest du die Töne und rechnest bei jedem etwas dazu.",
      "Die Ausgabe der Anzahl kommt erst nach der Schleife. Dann steht sie als einziger Wert in der Box „Ausgabe“.",
    ],
    check: {
      prompt: "Warum liest du die Verschiebung als Erstes?",
      answer: "Sie steht zuerst in der Eingabe, und „nächste Eingabe“ liest der Reihe nach.",
      distractors: ["Eine Verschiebung muss in jeder Eingabe am Anfang stehen, das ist Pflicht.", "Die Töne lassen sich erst nach der Verschiebung lesen."],
      explanation:
        "Die Werte kommen in der festen Reihenfolge der Eingabe. Wer sie in anderer Reihenfolge liest, bekommt Anzahl und Töne durcheinander.",
      misconception: "Die Eingabe lässt sich in beliebiger Reihenfolge lesen",
    },
    maxBlocks: 8,
    requirements: { types: ["write"] },
  },

  // ------------------------------------------------------------------ Gartenkapitel 12
  {
    id: "musik-melodie-liste",
    version: 2,
    title: "Die Melodie als Liste",
    subtitle: "Einträge der Reihe nach spielen",
    description:
      "Eine kleine Melodie steht als Liste im Startprogramm: [0, 2, 4, 7, 4, 2, 0, 2]. Spiele alle Töne der Liste nacheinander, jeder dauert 1 Schlag. Der Index ist die Platznummer in der Liste: Der erste Eintrag hat Index 0. „Länge von“ sagt, wie viele Einträge sie hat. Du darfst höchstens 5 Blöcke benutzen.",
    concept: "Liste: Einträge über den Index lesen",
    difficulty: 3,
    setups: song("0:1 2:1 4:1 7:1 | 4:1 2:1 0:1 2:1", { name: "Die Spieluhr-Melodie" }),
    available: [...SPIELEN, "lists", "item", "length", "for", "while", "set", "change", "logic", "math"],
    starter: py("melodie = [0, 2, 4, 7, 4, 2, 0, 2]"),
    solution: py("melodie = [0, 2, 4, 7, 4, 2, 0, 2]", "for i in range(length(melodie)):", "    play(melodie[i], 1)"),
    hint: "Der „für“-Block kann den Index zählen, wenn seine Grenze die Länge der Liste ist.",
    tips: [
      "Wie viele Einträge hat die Liste, und wie heißt der Index des letzten?",
      "Die Zählvariable des „für“-Blocks ist der Index. Mit ihm liest du bei jedem Durchlauf einen Eintrag.",
      "Zähle von 0 bis vor „Länge von“ der Liste. In der Schleife spielst du den Eintrag mit dem Index der Zählvariable.",
    ],
    check: {
      prompt: "Die Liste hat 8 Einträge. Welcher Index gehört zum letzten Eintrag?",
      answer: "7, denn der erste Eintrag hat den Index 0.",
      distractors: ["8, denn die Liste hat acht Einträge, also ist 8 der letzte.", "1, denn der letzte Eintrag steht ganz rechts in der Liste."],
      explanation:
        "Der Index zählt ab 0. Bei acht Einträgen sind es die Indizes 0 bis 7. Darum hört die Schleife „bis vor 8“ auf.",
      misconception: "Der Index des letzten Eintrags ist die Länge der Liste",
    },
    maxBlocks: 5,
      },
  {
    id: "musik-krebs",
    title: "Rückwärts spielen",
    subtitle: "Eine Liste von hinten lesen",
    description:
      "Die Eingabe ist eine Liste von Tönen (4 bis 7 Töne, Zahlen von 0 bis 7). Spiele die Töne rückwärts: zuerst den letzten Ton der Liste, zuletzt den ersten. Jeder Ton dauert 1 Schlag. Der Index des letzten Eintrags ist „Länge von“ minus 1.",
    concept: "Liste: rückwärts durchlaufen",
    difficulty: 4,
    setups: karten(KREBS, "Melodie rückwärts", [
      { pitches: [0, 2, 4, 5] },
      { pitches: [7, 5, 4, 2, 0, 1, 3] },
      { pitches: [1, 3, 2, 6] },
    ]),
    available: [...SPIELEN, "read", "lists", "item", "length", "for", "set", "math"],
    starter: "",
    solution: py(
      "melodie = read()",
      "for i in range(length(melodie)):",
      "    play(melodie[length(melodie) - 1 - i], 1)",
    ),
    hint: "Wenn die Zählvariable steigt, muss der Index fallen.",
    tips: [
      "Welchen Index hat der letzte Eintrag, und welchen der erste?",
      "Die Zählvariable steigt, aber du brauchst einen fallenden Index. Du kannst ihn aus der Länge und der Zählvariable rechnen.",
      "Bei Zählvariable 0 brauchst du den letzten Eintrag. Welchen Index hat er bei 5 Einträgen? Rechne ihn aus Länge und Zählvariable.",
    ],
    check: {
      prompt: "Die Liste hat 5 Einträge. Welchen Index liest die Schleife bei der Zählvariable 1?",
      answer: "3, denn 5 minus 1 minus 1 ist 3.",
      distractors: ["1, denn die Zählvariable ist der Index.", "4, denn der letzte Eintrag hat den Index 4."],
      explanation:
        "Bei Zählvariable 0 liest sie den Index 4, bei 1 den Index 3, und so weiter. Der Index fällt, während die Zählvariable steigt.",
      misconception: "Die Zählvariable ist immer selbst der Index",
    },
    maxBlocks: 5,
      },
  {
    id: "musik-hoechster-ton",
    title: "Der höchste Ton",
    subtitle: "Das Maximum einer Liste finden",
    description:
      "Die Eingabe ist eine Liste von Tönen (4 bis 7 Töne, Zahlen von 0 bis 7). Finde den höchsten Ton. Spiele nur diesen Ton, er dauert 2 Schläge, und gib danach seine Zahl aus. Der höchste Ton kann mehrmals vorkommen.",
    concept: "Liste: das Maximum suchen",
    difficulty: 4,
    setups: karten(HOCH, "Der höchste Ton", [
      { pitches: [2, 5, 3, 0] },
      { pitches: [1, 1, 6, 2, 4, 3, 6] },
      { pitches: [7, 2, 4, 1] },
    ]),
    available: [...SPIELEN, "read", "lists", "item", "length", "for", "if", "set", "logic", "write"],
    starter: "",
    solution: py(
      "melodie = read()",
      "hoechster = melodie[0]",
      "for i in range(length(melodie)):",
      "    if melodie[i] > hoechster:",
      "        hoechster = melodie[i]",
      "play(hoechster, 2)",
      "write(hoechster)",
    ),
    hint: "Merke dir den höchsten Ton, den du bisher gesehen hast.",
    tips: [
      "Welchen Ton nimmst du am Anfang als höchsten Ton an?",
      "Gehe die Liste durch. Ist ein Ton höher als der gemerkte, merkst du dir ab jetzt diesen.",
      "Spiele und gib den gemerkten Ton erst aus, wenn die Schleife fertig ist.",
    ],
    check: {
      prompt: "Welchen Startwert für den höchsten Ton kannst du immer nehmen, egal welche Zahlen kommen?",
      answer: "Den ersten Eintrag der Liste, er gehört sicher dazu.",
      distractors: ["Die Zahl 100, denn sie ist größer als alle Töne der Liste.", "Die Zahl 7, denn die Töne gehen nur bis zur Zahl 7."],
      explanation:
        "Der gemerkte Wert soll zu den Werten der Liste gehören. Mit dem ersten Eintrag stimmt das immer; mit einer festen Zahl wie 100 oder 7 würdest du bei manchen Listen eine Zahl ausgeben, die gar nicht darin steht.",
      misconception: "Der Anfangswert der Suche darf eine beliebige feste Zahl sein",
    },
    maxBlocks: 9,
    requirements: { types: ["if"], extraRounds: 3 },
  },
] satisfies WorldTaskSpec[]);

/** Aufgaben mit Notenkarte als Eingabe: „Neue Welt“ gibt es nur hier (Reagieren auf eine unbekannte Karte). */
for (const task of musikBausteine)
  if (["musik-karte-lesen", "musik-karte-bis-stopp", "musik-karte-verschieben", "musik-krebs", "musik-hoechster-ton"].includes(task.id))
    task.variableWorld = true;
