import type { AutomatonDef, AutomatonKind } from "./automatTypes.ts";
import type { AutomatSetup } from "./automat.ts";
import { parseGrammar, safeGenerates, type Grammar } from "./automatGrammar.ts";
import type { Task } from "../engine.ts";
import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";

/* ---------- small builders for automata (coordinates in the 1000 × 600 editor canvas) ---------- */

/** [id, x, y, accepting?, name?] */
type Node = [
  id: string,
  x: number,
  y: number,
  accepting?: boolean,
  name?: string,
];
const states = (nodes: Node[]) =>
  nodes.map(([id, x, y, accepting, name]) => ({
    id,
    name: name ?? id,
    x,
    y,
    ...(accepting ? { accepting: true } : {}),
  }));
const dea = (
  nodes: Node[],
  start: string,
  edges: [string, string, string][],
): AutomatonDef => ({
  kind: "dea",
  states: states(nodes),
  start,
  transitions: edges.map(([from, read, to]) => ({ from, read, to })),
});
const mealy = (
  nodes: Node[],
  start: string,
  edges: [string, string, string, string][],
): AutomatonDef => ({
  kind: "mealy",
  states: states(nodes),
  start,
  transitions: edges.map(([from, read, to, output]) => ({
    from,
    read,
    to,
    output,
  })),
});
/** Edges: [from, read, to, pop, push]; "" = nothing. */
const keller = (
  nodes: Node[],
  start: string,
  edges: [string, string, string, string, string][],
): AutomatonDef => ({
  kind: "keller",
  states: states(nodes),
  start,
  transitions: edges.map(([from, read, to, pop, push]) => ({
    from,
    read,
    to,
    pop,
    push,
  })),
});
const json = (def: AutomatonDef) => JSON.stringify(def);
/** Starter: the states without transitions (accepting marks only when asked). */
const frame = (def: AutomatonDef, keepAccepting = false) =>
  json({
    ...def,
    states: def.states.map(({ accepting, ...s }) =>
      keepAccepting && accepting ? { ...s, accepting } : s,
    ),
    transitions: [],
  });
const only = (kind: AutomatonKind, id: string, name = id) =>
  json({
    kind,
    states: [{ id, name, x: 150, y: 300 }],
    start: id,
    transitions: [],
  });

const GRAPH = ["runAutomaton"];

/** Rounds of a graph task: the first has random words, all share the machine. */
function rounds(
  base: Omit<AutomatSetup, "words" | "random" | "mode">,
  random: AutomatSetup["random"] | undefined,
  ...lists: string[][]
): AutomatSetup[] {
  return lists.map((words, index) => ({
    ...base,
    mode: "graph" as const,
    words,
    ...(index === 0 && random ? { random } : {}),
  }));
}

/* ---------- Q7: Endliche Automaten ---------- */

const drehkreuz = dea(
  [
    ["gesperrt", 250, 300],
    ["frei", 700, 300, true],
  ],
  "gesperrt",
  [
    ["gesperrt", "m", "frei"],
    ["gesperrt", "d", "gesperrt"],
    ["frei", "m", "frei"],
    ["frei", "d", "gesperrt"],
  ],
);
const codeschloss = dea(
  [
    ["z0", 150, 300],
    ["z1", 400, 300],
    ["z2", 650, 300],
    ["z3", 880, 300, true],
  ],
  "z0",
  [
    ["z0", "2", "z1"],
    ["z1", "7", "z2"],
    ["z2", "1", "z3"],
  ],
);
const gerade = dea(
  [
    ["gerade", 250, 300, true],
    ["ungerade", 700, 300],
  ],
  "gerade",
  [
    ["gerade", "0", "gerade"],
    ["gerade", "1", "ungerade"],
    ["ungerade", "0", "ungerade"],
    ["ungerade", "1", "gerade"],
  ],
);
const endetAufAb = dea(
  [
    ["z0", 150, 300],
    ["z1", 500, 300],
    ["z2", 850, 300, true],
  ],
  "z0",
  [
    ["z0", "a", "z1"],
    ["z0", "b", "z0"],
    ["z1", "a", "z1"],
    ["z1", "b", "z2"],
    ["z2", "a", "z1"],
    ["z2", "b", "z0"],
  ],
);
const ampelNodes: Node[] = [
  ["gruen", 150, 300, false, "grün"],
  ["gelb", 500, 300, false, "gelb"],
  ["rot", 850, 300, false, "rot"],
];
/** Ausgabe ist das Fußgängersignal: nur der Wechsel gibt etwas aus, und zwar je nach Zustand und Ereignis. */
const ampel = mealy(ampelNodes, "gruen", [
  ["gruen", "z", "gruen", "-"],
  ["gruen", "t", "gelb", "-"],
  ["gelb", "z", "rot", "gehen"],
  ["gelb", "t", "gelb", "-"],
  ["rot", "z", "gruen", "stopp"],
  ["rot", "t", "rot", "-"],
]);
/** "Mindestens zwei b" with three pairs of equivalent states. */
const pruefstation = dea(
  [
    ["s0", 130, 170],
    ["s1", 130, 430],
    ["s2", 480, 170],
    ["s3", 480, 430],
    ["s4", 830, 170, true],
    ["s5", 830, 430, true],
  ],
  "s0",
  [
    ["s0", "a", "s1"],
    ["s0", "b", "s2"],
    ["s1", "a", "s0"],
    ["s1", "b", "s2"],
    ["s2", "a", "s3"],
    ["s2", "b", "s4"],
    ["s3", "a", "s2"],
    ["s3", "b", "s5"],
    ["s4", "a", "s5"],
    ["s4", "b", "s4"],
    ["s5", "a", "s4"],
    ["s5", "b", "s5"],
  ],
);
const getraenkeNodes: Node[] = [
  ["s0", 150, 300, false, "0 €"],
  ["s1", 500, 300, false, "1 €"],
  ["s2", 850, 300, false, "2 €"],
];
const getraenke = mealy(getraenkeNodes, "s0", [
  ["s0", "e", "s1", "-"],
  ["s0", "z", "s2", "-"],
  ["s1", "e", "s2", "-"],
  ["s1", "z", "s0", "G"],
  ["s2", "e", "s0", "G"],
  ["s2", "z", "s0", "G+R"],
]);
/** No "bb": reading b twice in a row leads to the rejecting trap. */
const etikett = dea(
  [
    ["s0", 150, 300, true],
    ["s1", 500, 300, true],
    ["fehler", 850, 300],
  ],
  "s0",
  [
    ["s0", "a", "s0"],
    ["s0", "b", "s1"],
    ["s1", "a", "s0"],
    ["s1", "b", "fehler"],
    ["fehler", "a", "fehler"],
    ["fehler", "b", "fehler"],
  ],
);
/** Equal number of a and b, for words up to length 4: five states for the difference -2 … 2. */
const gleichAbBis4 = dea(
  [
    ["m2", 90, 300],
    ["m1", 290, 300],
    ["n0", 490, 300, true],
    ["p1", 690, 300],
    ["p2", 890, 300],
  ],
  "n0",
  [
    ["n0", "a", "p1"],
    ["n0", "b", "m1"],
    ["p1", "a", "p2"],
    ["p1", "b", "n0"],
    ["m1", "a", "n0"],
    ["m1", "b", "m2"],
    ["p2", "b", "p1"],
    ["m2", "a", "m1"],
  ],
);

const q7old: WorldTaskSpec[] = [
  {
    id: "auto-drehkreuz",
    title: "Das Drehkreuz im Freibad",
    subtitle: "Zustände und Übergänge",
    description:
      "Das Drehkreuz am Eingang des Freibads kennt zwei Zustände: gesperrt und frei. Eine Münze (m) gibt es frei, ein Durchgang (d) sperrt es wieder. Ein Wort wie „mdm“ ist eine Folge solcher Ereignisse. Ergänze die fehlenden Pfeile, sodass von jedem Zustand für m und d genau einer ausgeht. Das Wort wird akzeptiert, wenn das Drehkreuz am Ende frei ist.",
    concept: "Zustände und Übergänge",
    difficulty: 1,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "drehkreuz",
          context: "Drehkreuz am Eingang des Freibads",
        },
        kind: "dea",
        alphabet: ["m", "d"],
        reference: drehkreuz,
        machineLabels: { m: "Münze einwerfen", d: "durchgehen" },
      },
      { count: 4, maxLength: 6 },
      ["", "m", "d", "md", "dm", "mm", "mdd", "mdm"],
      ["mmd", "dd", "dmd", "mdmd", "mmm", "mdmdmdmdmdmd", "mmmmmmmmmmmm"],
    ),
    available: GRAPH,
    starter: json({
      ...drehkreuz,
      transitions: [{ from: "gesperrt", read: "m", to: "frei" }],
    }),
    solution: json(drehkreuz),
    hint: "Prüfe für jeden Zustand: Gibt es für m und für d einen Pfeil?",
    tips: [
      "Spiele ein Wort von Hand durch: Starte im Startzustand und folge für jedes Zeichen dem passenden Pfeil.",
      "Wirft jemand eine Münze ein, obwohl das Drehkreuz schon frei ist, ändert sich nichts. Der Pfeil führt in denselben Zustand zurück.",
      "Drei Pfeile fehlen noch: gesperrt –d→ gesperrt, frei –m→ frei und frei –d→ gesperrt.",
    ],
    check: {
      prompt:
        "Das Wort „md“ führt das Drehkreuz kurz in den Zustand frei. Wird es akzeptiert?",
      answer:
        "Nein, denn es steht nach dem letzten Zeichen wieder in gesperrt.",
      distractors: [
        "Ja, denn es war unterwegs einmal im Endzustand frei.",
        "Ja, denn jedes Wort, das mit einer Münze beginnt, wird akzeptiert.",
      ],
      explanation:
        "Entscheidend ist nur der Zustand nach dem letzten Zeichen. Zwischenstationen im Endzustand zählen nicht.",
      misconception: "Ein Endzustand unterwegs genügt",
    },
  },
  {
    id: "auto-codeschloss",
    title: "Das Codeschloss 2-7-1",
    subtitle: "Einen DEA entwerfen",
    description:
      "Am Fahrradschuppen sitzt ein Codeschloss mit den Tasten 1, 2 und 7. Es öffnet genau dann, wenn nacheinander 2, 7, 1 gedrückt wird, bei jeder anderen Eingabe bleibt es zu. Entwirf den Automaten selbst: Lege Zustände an, zeichne die Übergänge und markiere den Endzustand „offen“. Fehlt ein Pfeil, bleibt der Automat stecken und lehnt das Wort ab.",
    concept: "Endzustände",
    difficulty: 2,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "codeschloss",
          context: "Codeschloss am Fahrradschuppen",
        },
        kind: "dea",
        alphabet: ["1", "2", "7"],
        reference: codeschloss,
        machineLabels: { "1": "Taste 1", "2": "Taste 2", "7": "Taste 7" },
      },
      { count: 4, maxLength: 5 },
      ["271", "27", "2711", "172", "", "7", "2721", "227"],
      ["2", "71", "2712", "271", "2271", "271271271271", "22222222222"],
    ),
    available: GRAPH,
    starter: only("dea", "z0"),
    solution: json(codeschloss),
    hint: "Jeder richtige Tastendruck bringt dich einen Schritt weiter. Wie viele Schritte gibt es?",
    tips: [
      "Jeder richtige Tastendruck führt in einen neuen Zustand. Vier Zustände, drei Pfeile.",
      "Nur der letzte Zustand ist ein Endzustand: Das Schloss ist offen.",
      "Die Pfeile: z0 –2→ z1, z1 –7→ z2 und z2 –1→ z3. Markiere z3 als Endzustand.",
    ],
    check: {
      prompt: "Das Schloss bekommt die Tasten 2, 7, 1, 1. Was passiert?",
      answer:
        "Nach der ersten 1 ist es offen, denn die zweite 1 hat keinen Pfeil: abgelehnt.",
      distractors: [
        "Es bleibt offen, weil der Automat einmal im Endzustand war.",
        "Es springt in den Startzustand zurück und beginnt mit der nächsten Taste von vorn.",
      ],
      explanation:
        "Ein Wort wird nur akzeptiert, wenn der Automat es ganz liest und danach im Endzustand steht. Ohne passenden Pfeil bleibt er stecken.",
      misconception: "Einmal im Endzustand genügt",
    },
  },
  {
    id: "auto-gerade-einsen",
    title: "Gerade Anzahl Einsen",
    subtitle: "Der Zustand als Gedächtnis",
    description:
      "Die Funkanlage der Werkstatt schickt Bits (0 und 1). Eine Nachricht gilt als unverfälscht, wenn die Anzahl der Einsen gerade ist (null Einsen zählen auch als gerade). Der Empfänger darf sich nur wenig merken. Baue den DEA so, dass er nach jedem Zeichen weiß, ob die Nachricht noch unverfälscht aussieht.",
    concept: "Zustand als Gedächtnis",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "funkempfaenger",
          context: "Funkempfänger mit Paritätsprüfung",
        },
        kind: "dea",
        alphabet: ["0", "1"],
        reference: gerade,
        machineLabels: { "0": "Bit 0", "1": "Bit 1" },
      },
      { count: 4, maxLength: 7 },
      ["", "1", "11", "101", "1001", "0000", "10110"],
      ["0", "111", "0110", "1111", "10101", "1111111111", "10101010101"],
    ),
    available: GRAPH,
    starter: only("dea", "gerade"),
    solution: json(gerade),
    hint: "Welche Information über die bisherigen Zeichen brauchst du wirklich, um am Ende zu entscheiden?",
    tips: [
      "Spiele die Nachrichten „1“, „11“ und „101“ durch: Was musst du dir nach jedem Zeichen merken?",
      "Musst du dir die Anzahl der Einsen merken oder nur eine Eigenschaft davon? Wie viele Fälle gibt es dann?",
      "Zwei Zustände: gerade (Start, Endzustand) und ungerade. Eine 0 führt in denselben Zustand zurück, eine 1 wechselt. Prüfe mit „1“, „11“ und „101“.",
    ],
    check: {
      prompt:
        "Warum reichen zwei Zustände, obwohl beliebig viele Einsen vorkommen können?",
      answer: "Weil nur zählt, ob die Anzahl gerade oder ungerade ist.",
      distractors: [
        "Weil der Automat immer nur die letzten zwei Bits anschaut.",
        "Weil ein DEA für jede Zeichenart genau einen Zustand hat.",
      ],
      explanation:
        "Der Zustand speichert nur, was für die Zukunft wichtig ist. Hier ist das die Parität, nicht die genaue Anzahl.",
      misconception: "Der Automat muss mitzählen",
    },
  },
  {
    id: "auto-endet-auf-ab",
    title: "Endet auf „ab“",
    subtitle: "Rücksprünge im Graphen",
    description:
      "Die Funkzentrale beendet jede Nachricht mit dem Signal „ab“ (a = kurz, b = lang). Der Automat soll alle Wörter aus a und b akzeptieren, die auf „ab“ enden, zum Beispiel „bab“ und „aab“, aber nicht „abb“ oder „ba“. Nach jedem Zeichen kann das Ende ja noch kommen. Überlege, wohin jeder Pfeil zurückführen muss.",
    concept: "Rücksprünge",
    difficulty: 4,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "funkzentrale",
          context: "Endsignal-Erkennung in der Funkzentrale",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: endetAufAb,
        machineLabels: { a: "kurzes Signal", b: "langes Signal" },
      },
      { count: 4, maxLength: 7 },
      ["ab", "aab", "abb", "bab", "aba", "", "a", "b", "abab", "bb"],
      ["bbab", "abba", "aabab", "ba", "abaab", "abababababab", "bbbbbbbbbbab"],
    ),
    available: GRAPH,
    starter: only("dea", "z0"),
    solution: json(endetAufAb),
    hint: "Frage dich bei jedem Zustand: Wie viel vom Ende „ab“ habe ich gerade geschafft?",
    tips: [
      "Zustand 1 heißt: Das letzte Zeichen war ein a. Zustand 2 heißt: Die letzten beiden waren „ab“ (Endzustand).",
      "Auch aus dem Endzustand geht es weiter: Nach „ab“ beginnt mit einem a schon wieder ein neuer Anfang.",
      "Ein b im Startzustand bringt dich nicht weiter und bleibt dort. Ein b im Endzustand zerstört das „ab“: Es beginnt wieder von vorn.",
    ],
    check: {
      prompt:
        "Der Automat hat „a“ gelesen und liest wieder ein a. Wohin muss der Pfeil zeigen?",
      answer: "In denselben Zustand, denn das letzte Zeichen ist wieder ein a.",
      distractors: [
        "In den Startzustand, denn das erste a zählt nun nicht mehr.",
        "In den Endzustand, denn zwei a in Folge ergeben ein gültiges Ende.",
      ],
      explanation:
        "Der Zustand sagt, wie viel vom gesuchten Ende „ab“ schon geschafft ist. Ein zweites a ändert daran nichts, das letzte a ist nur das neue Anfangsstück.",
      misconception: "Ein falsches Zeichen setzt immer ganz zurück",
    },
  },
  {
    id: "auto-ampel",
    title: "Die Ampel am Werkstatttor",
    subtitle: "Mealy-Automat: Eingabe und Ausgabe",
    description:
      "Die Ampel am Werkstatttor reagiert auf t (Fußgänger drückt die Taste) und z (Zeittakt). Taste bei grün schaltet auf gelb, Takt bei gelb auf rot, Takt bei rot auf grün, alles andere ändert nichts. Ausgegeben wird das Fußgängersignal, nur beim Wechsel: „gehen“, sobald die Autos rot haben, „stopp“, sobald sie wieder grün haben, sonst „-“. Schreibe an jeden Pfeil Eingabe / Ausgabe, z. B. z / stopp.",
    concept: "Mealy-Automat",
    difficulty: 5,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "ampel", context: "Ampel am Werkstatttor" },
        kind: "mealy",
        alphabet: ["t", "z"],
        outputs: ["-", "gehen", "stopp"],
        reference: ampel,
        machineLabels: {
          t: "Taste gedrückt",
          z: "Zeittakt",
          "-": "Fußgängersignal bleibt",
          gehen: "Fußgänger gehen",
          stopp: "Fußgänger stoppen",
        },
      },
      { count: 4, maxLength: 6 },
      ["z", "t", "tz", "tzz", "ztz", "tt", "tzt"],
      ["zz", "tzzt", "ttz", "tzzz", "tzztzztzztzz"],
    ),
    available: GRAPH,
    starter: frame(ampel),
    solution: json(ampel),
    hint: "Die Ausgabe hängt vom Pfeil ab, also von Zustand und Eingabe zusammen. Nicht jeder Wechsel gibt etwas aus.",
    tips: [
      "Zustände sind die Farben der Ampel. Ein Pfeil bekommt die Eingabe und, nach dem Schrägstrich, die Ausgabe.",
      "Nur zwei Pfeile geben etwas aus: der Takt bei gelb (die Fußgänger dürfen gehen) und der Takt bei rot (sie müssen wieder stehen). Alle anderen Pfeile geben „-“ aus.",
      "Bei grün ändert ein Takt nichts, bei gelb und rot ändert eine Taste nichts: Der Pfeil führt in denselben Zustand und gibt „-“ aus. Grün mit t führt zu gelb, ebenfalls mit „-“.",
    ],
    check: {
      prompt: "Was unterscheidet einen Mealy-Automaten von einem DEA?",
      answer:
        "Er gibt bei jedem Übergang etwas aus, statt am Ende nur zu urteilen.",
      distractors: [
        "Er hat keine Zustände, sondern ordnet jeder Eingabe eine Ausgabe zu.",
        "Er darf aus einem Zustand mehrere Übergänge für dasselbe Zeichen haben.",
      ],
      explanation:
        "Beim Mealy-Automaten entsteht zu jedem gelesenen Zeichen eine Ausgabe, die von Zustand und Eingabe abhängt: Bei rot gibt z „stopp“ aus, t aber „-“. Die Ausgabefolge ist das Ergebnis, es gibt keine Endzustände.",
      misconception: "Mealy-Automaten sind nichtdeterministisch",
    },
  },
  {
    id: "auto-analyse",
    title: "Was erkennt dieser Automat?",
    subtitle: "Analysieren und vereinfachen",
    description:
      "Die Prüfstation meldet, sobald ein Werkstück nachgearbeitet werden muss. Wörter aus a (Teil in Ordnung) und b (Teil fehlerhaft) laufen durch den Automaten, der im Editor schon steht. Er hat sechs Zustände. Teste Wörter und finde heraus, was er akzeptiert. Baue dann einen Automaten, der genau dasselbe erkennt, mit höchstens 3 Zuständen.",
    concept: "Automaten analysieren",
    difficulty: 3,
    role: "challenge",
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "pruefstation",
          context: "Prüfstation für Werkstücke",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: pruefstation,
        given: pruefstation,
        maxStates: 3,
        machineLabels: { a: "Teil in Ordnung", b: "Teil fehlerhaft" },
      },
      { count: 4, maxLength: 7 },
      ["", "a", "b", "bb", "bab", "abab", "aab", "abba", "baab"],
      [
        "aaaa",
        "abbb",
        "baaab",
        "bbbb",
        "ababab",
        "bababababab",
        "aaaaaaaaaaaab",
      ],
    ),
    available: GRAPH,
    starter: json(pruefstation),
    solution: json(
      dea(
        [
          ["z0", 150, 300],
          ["z1", 500, 300],
          ["z2", 850, 300, true],
        ],
        "z0",
        [
          ["z0", "a", "z0"],
          ["z0", "b", "z1"],
          ["z1", "a", "z1"],
          ["z1", "b", "z2"],
          ["z2", "a", "z2"],
          ["z2", "b", "z2"],
        ],
      ),
    ),
    hint: "Zustände, die sich bei allen Fortsetzungen gleich verhalten, kannst du zusammenfassen.",
    tips: [
      "Probiere kurze Wörter aus und achte darauf, wann der Automat akzeptiert.",
      "Teste Wörter mit null, einem und zwei b. Ab wann akzeptiert der Automat, und ändern die a etwas?",
      "Der Automat akzeptiert genau die Wörter mit mindestens zwei b. Du brauchst drei Zustände: noch kein b, ein b, mindestens zwei b (Endzustand). Im Endzustand bleiben a und b dort.",
    ],
    check: {
      prompt:
        "Im Sechser-Automaten: Warum dürfen s0 und s1 zu einem Zustand werden?",
      answer:
        "Weil für jede Fortsetzung beide Zustände zum selben Urteil führen.",
      distractors: [
        "Weil beide Zustände Pfeile für dieselben Zeichen haben.",
        "Weil beide Zustände vom Startzustand aus gleich schnell erreichbar sind.",
      ],
      explanation:
        "Zustände, die bei allen Fortsetzungen gleich urteilen, sind gleichwertig. Hier merken sie sich nur, ob null, ein oder mindestens zwei b gelesen wurden.",
      misconception: "Zustände mit gleichen Pfeilzeichen sind gleichwertig",
    },
  },
  {
    id: "auto-getraenke",
    title: "Der Getränkeautomat",
    subtitle: "Mealy mit Münzen und Rückgeld",
    description:
      "Eine Flasche kostet 3 €. Der Automat nimmt Münzen zu 1 € (e) und 2 € (z). Bei jedem Einwurf gibt er etwas aus: „-“ (noch nichts), „G“ (Getränk) oder „G+R“ (Getränk und 1 € Rückgeld). Nach der Ausgabe ist der Automat wieder bei 0 €. Zeichne den Mealy-Automaten, dessen Zustände den bisher eingeworfenen Betrag merken.",
    concept: "Mealy mit Gedächtnis",
    difficulty: 4,
    role: "challenge",
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "getraenkeautomat",
          context: "Getränkeautomat in der Werkstatt-Kantine",
        },
        kind: "mealy",
        alphabet: ["e", "z"],
        outputs: ["-", "G", "G+R"],
        reference: getraenke,
        machineLabels: {
          e: "1-€-Münze",
          z: "2-€-Münze",
          "-": "noch nichts",
          G: "Getränk",
          "G+R": "Getränk und 1 € Rückgeld",
        },
      },
      { count: 4, maxLength: 6 },
      ["e", "ee", "eee", "ez", "ze", "zz", "eze", "zeez"],
      ["ze", "zzz", "eeze", "eeeee", "eeeeeeeeeeee", "zzzzzzzzzzzz"],
    ),
    available: GRAPH,
    starter: frame(getraenke),
    solution: json(getraenke),
    hint: "Die Zustände heißen 0 €, 1 € und 2 €. Denke an die Summe, wenn sie 3 € erreicht.",
    tips: [
      "Ein Pfeil bekommt Eingabe / Ausgabe. Bleibt die Summe unter 3 €, lautet die Ausgabe „-“.",
      "Genau 3 € ergeben „G“, 4 € ergeben „G+R“ (3 € für das Getränk, 1 € zurück).",
      "Nach „G“ und „G+R“ kehrt der Automat in den Zustand 0 € zurück.",
    ],
    check: {
      prompt:
        "Dieselbe 2-€-Münze bringt bei 0 € keine Getränkeausgabe, bei 1 € schon. Warum?",
      answer:
        "Weil die Ausgabe vom bisherigen Betrag und von der Münze abhängt.",
      distractors: [
        "Weil eine 2-€-Münze nach einer 1-€-Münze weniger wert ist.",
        "Weil der Automat bei 1 € noch nicht weiß, welche Münze kommt.",
      ],
      explanation:
        "Dieselbe Münze führt je nach bisherigem Betrag zu verschiedenen Ausgaben. Der Zustand ist das Gedächtnis des Automaten.",
      misconception: "Die Ausgabe hängt nur von der Münze ab",
    },
  },
  {
    id: "auto-als-programm",
    title: "Der Automat im Code",
    subtitle: "Vom Zustandsgraphen zum Programm",
    description:
      "Der Etikettenleser prüft Strichcodes aus a (Strich) und b (Lücke). Ungültig ist ein Code mit zwei Lücken (bb) hintereinander. Programmiere den Automaten: Die Variable zustand merkt sich, wo er steht. Lies das Band mit symbol und next_symbol, urteile danach einmal mit „Wort akzeptieren“ (accept) oder „Wort ablehnen“ (reject). Das Band ist jedes Mal ein anderes.",
    concept: "Zustand in einer Variablen",
    difficulty: 4,
    role: "challenge",
    setups: [
      {
        machine: {
          name: "etikettenleser",
          context: "Etikettenleser an der Packstraße",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: etikett,
        mode: "program",
        words: ["ababababab"],
        random: { count: 8, minLength: 5, maxLength: 10 },
        machineLabels: { a: "Strich", b: "Lücke" },
      },
      {
        machine: {
          name: "etikettenleser",
          context: "Etikettenleser an der Packstraße",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: etikett,
        mode: "program",
        words: ["aabbabababab"],
        random: { count: 8, minLength: 5, maxLength: 10 },
      },
      {
        machine: {
          name: "etikettenleser",
          context: "Etikettenleser an der Packstraße",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: etikett,
        mode: "program",
        words: ["abb"],
        random: { count: 8, minLength: 5, maxLength: 10 },
      },
      {
        machine: {
          name: "etikettenleser",
          context: "Etikettenleser an der Packstraße",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: etikett,
        mode: "program",
        words: [""],
        random: { count: 8, minLength: 5, maxLength: 10 },
      },
    ] satisfies AutomatSetup[],
    available: [
      "nextSymbol",
      "symbol",
      "hasSymbol",
      "accept",
      "reject",
      "while",
      "if",
      "set",
      "logic",
    ],
    requirements: { types: ["while", "if", "set"], extraRounds: 6 },
    starter: "zustand = 0\nwhile has_symbol():\n    next_symbol()\n",
    solution: [
      "zustand = 0",
      "while has_symbol():",
      '    if zustand == 0 and symbol() == "b":',
      "        zustand = 1",
      "    else:",
      "        if zustand == 1:",
      '            if symbol() == "b":',
      "                zustand = 2",
      "            else:",
      "                zustand = 0",
      "    next_symbol()",
      "if zustand == 2:",
      "    reject()",
      "else:",
      "    accept()",
      "",
    ].join("\n"),
    hint: "Was muss sich der Automat merken, um „bb“ zu erkennen: nur das letzte Zeichen oder mehr?",
    tips: [
      "Setze zustand vor der Schleife auf 0. In der Schleife schaust du dir das „Zeichen unter dem Lesekopf“ an und änderst zustand, danach geht es mit „Band ein Zeichen weiter“.",
      "Zwei b hintereinander gibt es nur, wenn zustand schon 1 ist und wieder ein b kommt. Dann ist zustand 2, und dabei bleibt es.",
      "Urteile erst nach der Schleife: Bei zustand 2 „Wort ablehnen“, sonst „Wort akzeptieren“.",
    ],
    check: {
      prompt:
        "Das Band ist „abba“. Darf der Automat zustand nach dem letzten a wieder auf den Anfangswert setzen?",
      answer: "Nein, denn ein „bb“ gab es schon; das Wort bleibt ungültig.",
      distractors: [
        "Ja, denn nach einem a beginnt der Automat immer von vorn.",
        "Ja, denn nur die letzten beiden Zeichen entscheiden.",
      ],
      explanation:
        "Das zweite b setzt zustand auf 2: bb wurde gesehen. Aus Zustand 2 führt kein Weg zurück, deshalb bleibt er beim letzten a bei 2 und das Band wird abgelehnt.",
      misconception: "Ein Fehler wird durch das nächste Zeichen vergessen",
    },
  },
  {
    id: "auto-grenze",
    title: "Gleich viele a und b?",
    subtitle: "Die Grenze endlicher Automaten",
    description:
      "Die Zählstation soll Wörter akzeptieren, die gleich viele a wie b enthalten, zum Beispiel „ab“, „ba“ und „abab“. Baue einen DEA, der alle Wörter bis Länge 4 richtig beurteilt. Es geht, aber nur für kurze Wörter, und du brauchst mehrere Zustände. Probiere dann die längeren Wörter unten aus, die nur zur Probe laufen und nicht zählen.",
    concept: "Grenzen von DEAs",
    difficulty: 5,
    role: "challenge",
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "zaehlstation", context: "Zählstation am Förderband" },
        kind: "dea",
        alphabet: ["a", "b"],
        language: { name: "gleich-ab" },
        exhaustive: 4,
        probe: ["aaabbb", "ababab", "aaaabbbb", "aaaaaaaabbbbbbbb"],
        machineLabels: { a: "Teil A", b: "Teil B" },
      },
      { count: 3, minLength: 5, maxLength: 8, extra: true },
      ["", "ab", "ba", "aabb", "abab", "aab", "abb"],
      ["baab", "bbaa", "a", "aaab"],
    ),
    available: GRAPH,
    starter: only("dea", "n0"),
    solution: json(gleichAbBis4),
    hint: "Was musst du dir nach jedem Zeichen merken, um am Ende zu wissen, ob a und b gleich oft vorkamen?",
    tips: [
      "Merke dir den Unterschied (Anzahl a minus Anzahl b). Ein Wort mit höchstens 4 Zeichen kann nur dann wieder bei 0 enden, wenn der Unterschied nie über 2 oder unter −2 geht.",
      "Dann reichen fünf Zustände für die Unterschiede −2 bis 2. Ein a erhöht den Unterschied, ein b senkt ihn. Wo kein passendes Wort mehr möglich ist, bekommt der Zustand keinen Pfeil.",
      "Start- und einziger Endzustand ist der Zustand für den Unterschied 0. Probiere dann „aaabbb“ aus: Der Unterschied 3 fehlt deinem Automaten, genau da liegt die Grenze.",
    ],
    check: {
      prompt:
        "Warum gibt es keinen DEA, der alle Wörter mit gleich vielen a und b erkennt?",
      answer:
        "Weil er beliebig weit zählen müsste, aber nur endlich viele Zustände hat.",
      distractors: [
        "Weil ein DEA nur Wörter mit höchstens vier Zeichen lesen darf, mehr nicht.",
        "Weil ein DEA nur Wörter akzeptieren kann, in denen alle a vor den b stehen.",
      ],
      explanation:
        "Bei mehr a als Zuständen müsste ein Zustand zwei verschiedene Stände merken. Dann verwechselt er sie und macht Fehler. Für diese Sprache braucht man einen Speicher ohne Grenze, zum Beispiel den Keller.",
      misconception: "Mit genug Pfeilen kann ein DEA alles",
    },
  },
];

/* ---------- A5: Kellerautomat und Grammatiken ---------- */

const klammern = keller(
  [
    ["q0", 250, 300],
    ["q1", 750, 300, true],
  ],
  "q0",
  [
    ["q0", "(", "q0", "", "("],
    ["q0", ")", "q0", "(", ""],
    ["q0", "", "q1", "#", ""],
  ],
);
const anbn = keller(
  [
    ["q0", 150, 300],
    ["q1", 500, 300],
    ["q2", 850, 300, true],
  ],
  "q0",
  [
    ["q0", "a", "q0", "", "A"],
    ["q0", "b", "q1", "A", ""],
    ["q1", "b", "q1", "A", ""],
    ["q1", "", "q2", "#", ""],
  ],
);
const gramRegulaer = dea(
  [
    ["S", 150, 300, true],
    ["T", 500, 150],
    ["U", 850, 300],
  ],
  "S",
  [
    ["S", "a", "S"],
    ["S", "b", "T"],
    ["T", "a", "U"],
    ["U", "a", "S"],
  ],
);
const wcwr = keller(
  [
    ["q0", 150, 300],
    ["q1", 500, 300],
    ["q2", 850, 300, true],
  ],
  "q0",
  [
    ["q0", "a", "q0", "", "A"],
    ["q0", "b", "q0", "", "B"],
    ["q0", "c", "q1", "", ""],
    ["q1", "a", "q1", "A", ""],
    ["q1", "b", "q1", "B", ""],
    ["q1", "", "q2", "#", ""],
  ],
);
const ableitenNodes: Node[] = [
  ["q0", 100, 300],
  ["q1", 500, 300],
  ["q2", 890, 300, true],
];
const ableiten = keller(ableitenNodes, "q0", [
  ["q0", "", "q1", "", "S"],
  ["q1", "a", "q1", "S", "Sbb"],
  ["q1", "c", "q1", "S", ""],
  ["q1", "b", "q1", "b", ""],
  ["q1", "", "q2", "#", ""],
]);
const ausdruck = keller(
  [
    ["q0", 100, 300],
    ["q1", 500, 300],
    ["q2", 890, 300, true],
  ],
  "q0",
  [
    ["q0", "", "q1", "", "E"],
    ["q1", "n", "q1", "E", ""],
    ["q1", "(", "q1", "E", "E+E)"],
    ["q1", "+", "q1", "+", ""],
    ["q1", ")", "q1", ")", ""],
    ["q1", "", "q2", "#", ""],
  ],
);

/**
 * Zustandsgrenze der Keller-Aufgaben: knapp über dem Referenzautomaten. Ohne sie ließe sich
 * jede Aufgabe mit einem aufgerollten DEA lösen, der die Tiefe in Zuständen zählt.
 */
const KELLER_ZUSTAENDE: Record<string, number> = {
  klammern: 3,
  anbn: 4,
  klammern2: 3,
  ausdruck: 4,
  wcwr: 4,
  ableiten: 4,
  "gleich-ab": 3,
};
const kellerBase = (
  machine: AutomatSetup["machine"],
  alphabet: string[],
  stackAlphabet: string[],
  language: NonNullable<AutomatSetup["language"]>["name"],
  machineLabels?: Record<string, string>,
) => ({
  machine,
  maxStates: KELLER_ZUSTAENDE[language],
  kind: "keller" as const,
  alphabet,
  stackAlphabet,
  startStack: "#",
  language: { name: language },
  ...(machineLabels ? { machineLabels } : {}),
});

/** Tiefe 13 und 12: weit jenseits dessen, was ein Automat mit wenigen Zuständen mitzählen kann. */
const TIEF_AUF = "(".repeat(13) + ")".repeat(13);
const TIEF_ZU = "(".repeat(13) + ")".repeat(12);

const TIEF_GEMISCHT = "([".repeat(6) + "])".repeat(6);
const TIEF_SUMME = Array.from({ length: 6 }).reduce<string>(
  (sum) => `(${sum}+n)`,
  "n",
);

const a5old: WorldTaskSpec[] = [
  {
    id: "gram-regulaer",
    title: "Grammatik zum Funkprotokoll",
    subtitle: "Reguläre Grammatik und DEA",
    description:
      "Die Regeln des Funkprotokolls lauten: S → aS | bT | ε,  T → aU,  U → aS. Das Startsymbol ist S, ε steht für das leere Wort. Jedes Nichtterminal wird zu einem Zustand, jede Regel wie S → bT zu einem Pfeil S –b→ T. Baue den DEA, der genau die Wörter dieser Grammatik akzeptiert.",
    concept: "Grammatik und Automat",
    difficulty: 2,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "funkprotokoll", context: "Funkprotokoll mit Regeln" },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: gramRegulaer,
        machineLabels: { a: "Stille", b: "Piepton" },
      },
      { count: 4, maxLength: 7 },
      ["", "a", "baa", "baab", "b", "ba", "baaa", "abaa", "bb", "baabaa"],
      ["aabaa", "abab", "baaba", "aaa", "baabaabaabaa"],
    ),
    available: GRAPH,
    starter: frame(gramRegulaer),
    solution: json(gramRegulaer),
    hint: "Wann darf ein Wort enden? Das verrät dir die Regel mit ε.",
    tips: [
      "Zähle die Regeln, in denen ein Zeichen vor einem Nichtterminal steht: Jede ergibt genau einen Pfeil.",
      "Spiele „baa“ mit deinen Pfeilen durch: Kommst du wieder bei S an? Dann darf das Wort dort enden.",
      "Vier Pfeile: S –a→ S, S –b→ T, T –a→ U, U –a→ S. Markiere S als Endzustand, denn nur S hat die Regel S → ε.",
    ],
    check: {
      prompt:
        "Der fertige Automat liest „baa“ und dann „baaa“. Welche Aussage stimmt?",
      answer: "Beide Wörter werden akzeptiert, denn beide enden im Zustand S.",
      distractors: [
        "Nur „baa“ wird akzeptiert, denn nach der Rückkehr zu S ist Schluss.",
        "Keines wird akzeptiert, denn S wird dabei mehrmals betreten.",
      ],
      explanation:
        "Beide Wörter führen über S zurück nach S. Dort ist wegen S → ε ein Ende erlaubt, und ein Endzustand darf beliebig oft betreten und wieder verlassen werden. Hier führt jedes Zeichen aus S eindeutig weiter, deshalb entsteht ein DEA. Hätte S zwei Regeln mit demselben Zeichen, entstünde ein nichtdeterministischer Automat.",
      misconception: "Ein Endzustand darf nur einmal betreten werden",
    },
  },
  {
    id: "keller-klammern",
    title: "Klammern mit Keller",
    subtitle: "Kellerautomat für Klammerausdrücke",
    description:
      "Der Klammerprüfer liest Zeilen wie (()()) und meldet, ob jede Klammer richtig geschlossen wird. Er hat einen Keller, unten liegt #. Eine öffnende Klammer legst du auf den Keller, eine schließende nimmt eine weg. Ein Übergang liest ein Zeichen, nimmt oben ein Symbol weg (oder keines) und legt neue auf. Ein ε-Übergang liest kein Zeichen. Am Ende darf nur # übrig sein. Höchstens 3 Zustände.",
    concept: "Kellerautomat",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      kellerBase(
        {
          name: "klammerpruefer",
          context: "Klammerprüfer der Werkstattsteuerung",
        },
        ["(", ")"],
        ["("],
        "klammern",
        { "(": "Klammer auf", ")": "Klammer zu", "#": "Kellerboden" },
      ),
      { count: 4, maxLength: 16 },
      [
        "",
        "()",
        "(())",
        "()()",
        "(()",
        "())",
        ")(",
        "((()))()",
        "(()))(",
        "((((((()))))))",
        "((((((())))))",
        TIEF_AUF,
        TIEF_ZU,
      ],
      [
        "(",
        ")",
        "(()())",
        "()(()",
        "((())",
        "((((((()))))))",
        "((((((())))))",
        TIEF_AUF,
        TIEF_ZU,
      ],
    ),
    available: GRAPH,
    starter: json({
      ...klammern,
      transitions: klammern.transitions.filter((t) => t.read === "("),
    }),
    solution: json(klammern),
    hint: "Der Keller zählt, wie viele Klammern noch offen sind.",
    tips: [
      "Der Übergang für „(“ steht schon da. Überlege, was bei „)“ mit dem Keller passieren muss.",
      "Bei „)“ muss oben eine „(“ liegen, die du wegnimmst und durch nichts ersetzt. Liegt oben keine, gibt es keinen passenden Übergang: Der Automat bleibt stecken, und das Wort wird abgelehnt.",
      "Es fehlt noch der ε-Übergang von q0 nach q1: Er nimmt # vom Keller, liest kein Zeichen und bringt den Automaten in den Endzustand.",
    ],
    check: {
      prompt:
        "Warum kann ein DEA beliebig tief geschachtelte Klammern nicht prüfen?",
      answer:
        "Weil er sich die Tiefe merken müsste, aber nur endlich viele Zustände hat.",
      distractors: [
        "Weil ein DEA Klammern nicht von anderen Zeichen unterscheiden kann.",
        "Weil ein DEA nach dem Lesen einer „)“ keinen Zustand mehr zweimal besuchen darf.",
      ],
      explanation:
        "Die Klammertiefe ist beliebig groß. Ein Keller speichert sie als Stapel von „(“, ein DEA hätte irgendwann keinen Zustand mehr übrig.",
      misconception: "Ein DEA kann jede Struktur prüfen",
    },
  },
  {
    id: "keller-anbn",
    title: "a hoch n, b hoch n",
    subtitle: "Was der DEA nicht konnte",
    description:
      "Die Hydraulikpresse fährt n Takte hoch (a) und muss danach genau n Takte wieder herunter (b), mit n ≥ 1. Akzeptiert werden also ab, aabb und aaabbb, aber nicht aab oder abab. Ein DEA kann nicht beliebig weit mitzählen. Mit einem Keller klappt es: Zähle die a im Keller und baue sie bei den b wieder ab. Dein Automat darf höchstens 4 Zustände haben.",
    concept: "Zählen mit dem Keller",
    difficulty: 4,
    language: "automaton",
    setups: rounds(
      kellerBase(
        { name: "presse", context: "Hydraulikpresse mit Hub und Rückhub" },
        ["a", "b"],
        ["A"],
        "anbn",
        { a: "Takt hoch", b: "Takt runter" },
      ),
      { count: 4, maxLength: 16 },
      [
        "ab",
        "aabb",
        "aaabbb",
        "",
        "a",
        "b",
        "aab",
        "abb",
        "ba",
        "abab",
        "aabbb",
        "aaaaaaaabbbbbbbb",
        "aaaaaaaabbbbbbb",
        "a".repeat(12) + "b".repeat(12),
        "a".repeat(12) + "b".repeat(11),
      ],
      [
        "aaaabbbb",
        "abba",
        "aaabb",
        "aabbab",
        "aaaaaaaabbbbbbbb",
        "aaaaaaaabbbbbbb",
        "a".repeat(12) + "b".repeat(12),
        "a".repeat(11) + "b".repeat(12),
      ],
    ),
    available: GRAPH,
    starter: frame(anbn, true),
    solution: json(anbn),
    hint: "Was muss der Automat sich beim Lesen der a merken, damit er später die b abzählen kann?",
    tips: [
      "Drei Zustände: a lesen, b lesen, fertig. Beim ersten b wechselst du vom ersten in den zweiten Zustand.",
      "Im zweiten Zustand nimmt jedes b ein A weg. Gibt es kein A mehr, bleibt der Automat stecken.",
      "Ist das Wort zu Ende und liegt oben nur noch #, nimmst du einen ε-Übergang in den Endzustand.",
    ],
    check: {
      prompt: "Warum akzeptiert dein Kellerautomat „aab“ nicht?",
      answer: "Weil ein A im Keller bleibt und der ε-Übergang nicht passt.",
      distractors: [
        "Weil der Keller nach dem Lesen von zwei a schon voll ist.",
        "Weil die a und b in der falschen Reihenfolge stehen.",
      ],
      explanation:
        "Der Keller wird zum Zähler: Für jedes a liegt ein A darauf, jedes b entfernt eines. Nur wenn der Keller leer ist, hat es gleich viele a wie b gegeben.",
      misconception: "Der Keller prüft die Reihenfolge, nicht die Anzahl",
    },
  },
  {
    id: "gram-kontextfrei",
    title: "Grammatik für Rechenausdrücke",
    subtitle: "Ein Keller für E → n | (E+E)",
    description:
      "Der Taschenrechner der Werkstatt akzeptiert vollständig geklammerte Summen wie n, (n+n) und ((n+n)+n). Die Grammatik lautet E → n | (E+E). Baue einen Kellerautomaten, der genau diese Ausdrücke akzeptiert. Der Keller enthält, was noch erzeugt werden muss. Das Gerüst legt E schon auf den Keller. Das nächste Zeichen zeigt, welche Regel gilt. Höchstens 4 Zustände.",
    concept: "Kontextfreie Grammatik als Keller",
    difficulty: 5,
    role: "challenge",
    language: "automaton",
    setups: rounds(
      kellerBase(
        { name: "taschenrechner", context: "Taschenrechner der Werkstatt" },
        ["n", "+", "(", ")"],
        ["E", "+", ")"],
        "ausdruck",
        { n: "Zahl", E: "noch zu erzeugen", "#": "Kellerboden" },
      ),
      { count: 4, maxLength: 13 },
      [
        "n",
        "(n+n)",
        "((n+n)+n)",
        "(n+(n+n))",
        "",
        "n+n",
        "(n+n",
        "(n)",
        "n)",
        "((n+n)+(n+n))",
        "(n+n)n",
        "(((n+n)+n)+(n+n))",
        "(((n+n)+n)+(n+n)",
        TIEF_SUMME,
        TIEF_SUMME.slice(0, -1),
      ],
      [
        "(n+n)+n",
        "((n))",
        "(n+(n+n)",
        "nn",
        "(((n+n)+n)+(n+n))",
        "(((n+n)+n)+(n+n)",
        TIEF_SUMME,
        TIEF_SUMME.slice(0, -1),
      ],
    ),
    available: GRAPH,
    starter: json({
      ...ausdruck,
      transitions: ausdruck.transitions.filter((t) => t.read === ""),
    }),
    solution: json(ausdruck),
    hint: "Welche zwei Regeln hat E, und woran erkennst du am nächsten Zeichen, welche gilt?",
    tips: [
      "Zwei Regeln für E: Liest du n, verschwindet E. Liest du „(“, ersetzt du E durch E+E) (E zuoberst, danach „+“, danach E, danach „)“).",
      "Die Zeichen + und ) stehen im Keller für das, was noch gelesen werden muss. Liest du sie, nimmst du sie weg.",
      "Das Gerüst akzeptiert am Ende bei #. Es fehlen vier Übergänge in q1: für n, (, + und ).",
    ],
    check: {
      prompt:
        "Der Automat liest „(“, oben liegt E. Was legt er auf den Keller?",
      answer:
        "E+E) mit dem E zuoberst, denn die öffnende Klammer ist schon gelesen.",
      distractors: [
        "(E+E), denn die ganze rechte Seite der Regel kommt auf den Keller.",
        "E+E, denn die schließende Klammer kann der Automat auch so erkennen.",
      ],
      explanation:
        "Die „(“ ist mit dem Lesen schon erzeugt. Übrig sind E, +, E und „)“; das erste E muss ganz oben liegen, weil es als Nächstes abgeleitet wird. Der Keller speichert, was noch fehlt.",
      misconception: "Die ganze rechte Seite der Regel kommt auf den Keller",
    },
  },
];

/* ---------- Referenzautomaten der erweiterten Kapitel ---------- */

/** Treppenhauslicht: t schaltet um, h (hell) schaltet aus. Akzeptiert: Licht an. */
const lichtschalter = dea(
  [
    ["aus", 250, 300],
    ["an", 700, 300, true],
  ],
  "aus",
  [
    ["aus", "t", "an"],
    ["aus", "h", "aus"],
    ["an", "t", "aus"],
    ["an", "h", "aus"],
  ],
);
/** „Enthält ab“ als Tabelle. */
const enthaeltAb = dea(
  [
    ["z0", 150, 300],
    ["z1", 500, 300],
    ["z2", 850, 300, true],
  ],
  "z0",
  [
    ["z0", "a", "z1"],
    ["z0", "b", "z0"],
    ["z1", "a", "z1"],
    ["z1", "b", "z2"],
    ["z2", "a", "z2"],
    ["z2", "b", "z2"],
  ],
);
/** Lastenaufzug mit drei Stockwerken; am Rand bleibt er stehen. */
const aufzug = dea(
  [
    ["eg", 150, 300, false, "EG"],
    ["og1", 500, 300, false, "1. OG"],
    ["og2", 850, 300, true, "2. OG"],
  ],
  "eg",
  [
    ["eg", "h", "og1"],
    ["eg", "r", "eg"],
    ["og1", "h", "og2"],
    ["og1", "r", "eg"],
    ["og2", "h", "og2"],
    ["og2", "r", "og1"],
  ],
);
/** Zähler der b modulo 3; Endzustände: Anzahl nicht durch 3 teilbar. */
const bModDrei = dea(
  [
    ["m0", 150, 300, false, "Rest 0"],
    ["m1", 500, 300, true, "Rest 1"],
    ["m2", 850, 300, true, "Rest 2"],
  ],
  "m0",
  [
    ["m0", "a", "m0"],
    ["m0", "b", "m1"],
    ["m1", "a", "m1"],
    ["m1", "b", "m2"],
    ["m2", "a", "m2"],
    ["m2", "b", "m0"],
  ],
);
const noAccepting = (def: AutomatonDef): AutomatonDef => ({
  ...def,
  states: def.states.map(({ accepting: _accepting, ...s }) => s),
});
const beginntMitA = dea(
  [
    ["start", 150, 300, false, "Start"],
    ["ja", 620, 130, true, "ja"],
    ["nein", 620, 470, false, "nein"],
  ],
  "start",
  [
    ["start", "a", "ja"],
    ["start", "b", "nein"],
    ["ja", "a", "ja"],
    ["ja", "b", "ja"],
    ["nein", "a", "nein"],
    ["nein", "b", "nein"],
  ],
);
/** Genau das Gegenteil: Endzustände getauscht. */
const beginntNichtMitA = dea(
  [
    ["start", 150, 300, true, "Start"],
    ["ja", 620, 130, false, "ja"],
    ["nein", 620, 470, true, "nein"],
  ],
  "start",
  beginntMitA.transitions.map((t) => [t.from, t.read, t.to]),
);
/** Passwortregel: mindestens ein Buchstabe (b) und eine Ziffer (z). */
const passwort = dea(
  [
    ["leer", 130, 300, false, "leer"],
    ["nurb", 480, 140, false, "nur Buchstaben"],
    ["nurz", 480, 460, false, "nur Ziffern"],
    ["gueltig", 860, 300, true, "gültig"],
  ],
  "leer",
  [
    ["leer", "b", "nurb"],
    ["leer", "z", "nurz"],
    ["nurb", "b", "nurb"],
    ["nurb", "z", "gueltig"],
    ["nurz", "z", "nurz"],
    ["nurz", "b", "gueltig"],
    ["gueltig", "b", "gueltig"],
    ["gueltig", "z", "gueltig"],
  ],
);
/** Waschmaschine: nur die vorgesehene Reihenfolge der Ereignisse ist erlaubt. */
const waschmaschine = dea(
  [
    ["offen", 130, 300, false, "offen"],
    ["zu", 400, 130, false, "zu"],
    ["laeuft", 700, 130, false, "läuft"],
    ["fertig", 860, 400, true, "fertig"],
  ],
  "offen",
  [
    ["offen", "z", "zu"],
    ["zu", "o", "offen"],
    ["zu", "s", "laeuft"],
    ["laeuft", "f", "fertig"],
    ["fertig", "o", "offen"],
  ],
);

/** Beginnt mit „ab“, danach beliebig. */
const praefixAb = dea(
  [
    ["s0", 130, 300],
    ["s1", 400, 300],
    ["s2", 700, 300, true],
    ["fehler", 400, 480],
  ],
  "s0",
  [
    ["s0", "a", "s1"],
    ["s0", "b", "fehler"],
    ["s1", "b", "s2"],
    ["s1", "a", "fehler"],
    ["s2", "a", "s2"],
    ["s2", "b", "s2"],
    ["fehler", "a", "fehler"],
    ["fehler", "b", "fehler"],
  ],
);
/** (ab)* ohne Fehlerzustand (unvollständig) und vollständig. */
const abFolgeTeil = dea(
  [
    ["z0", 250, 300, true],
    ["z1", 650, 300],
  ],
  "z0",
  [
    ["z0", "a", "z1"],
    ["z1", "b", "z0"],
  ],
);
const abFolge = dea(
  [
    ["z0", 200, 200, true],
    ["z1", 620, 200],
    ["fehler", 420, 450],
  ],
  "z0",
  [
    ["z0", "a", "z1"],
    ["z0", "b", "fehler"],
    ["z1", "b", "z0"],
    ["z1", "a", "fehler"],
    ["fehler", "a", "fehler"],
    ["fehler", "b", "fehler"],
  ],
);
/** a*b*: erst alle a, dann alle b. */
const reihenfolge = dea(
  [
    ["sa", 150, 250, true],
    ["sb", 600, 250, true],
    ["fehler", 400, 480],
  ],
  "sa",
  [
    ["sa", "a", "sa"],
    ["sa", "b", "sb"],
    ["sb", "b", "sb"],
    ["sb", "a", "fehler"],
    ["fehler", "a", "fehler"],
    ["fehler", "b", "fehler"],
  ],
);
/** Kein „aaa“. */
const ohneAaa = dea(
  [
    ["z0", 100, 250, true, "0 a"],
    ["z1", 370, 250, true, "1 a"],
    ["z2", 640, 250, true, "2 a"],
    ["alarm", 870, 450, false, "Alarm"],
  ],
  "z0",
  [
    ["z0", "a", "z1"],
    ["z0", "b", "z0"],
    ["z1", "a", "z2"],
    ["z1", "b", "z0"],
    ["z2", "a", "alarm"],
    ["z2", "b", "z0"],
    ["alarm", "a", "alarm"],
    ["alarm", "b", "alarm"],
  ],
);
/** Letztes Zeichen b: vier Zustände, zwei davon überflüssig. */
const endetAufB4 = dea(
  [
    ["s0", 110, 180],
    ["s1", 110, 430],
    ["s2", 560, 180, true],
    ["s3", 560, 430, true],
  ],
  "s0",
  [
    ["s0", "a", "s1"],
    ["s0", "b", "s2"],
    ["s1", "a", "s0"],
    ["s1", "b", "s3"],
    ["s2", "a", "s1"],
    ["s2", "b", "s3"],
    ["s3", "a", "s0"],
    ["s3", "b", "s2"],
  ],
);
const endetAufB2 = dea(
  [
    ["e0", 250, 300],
    ["e1", 700, 300, true],
  ],
  "e0",
  [
    ["e0", "a", "e0"],
    ["e0", "b", "e1"],
    ["e1", "a", "e0"],
    ["e1", "b", "e1"],
  ],
);
/** Zwei Schalter: A (a) und B (b) wechseln; akzeptiert: A aus, B an. */
const zweiSchalter = dea(
  [
    ["aa", 150, 150, false, "A aus, B aus"],
    ["na", 650, 150, false, "A an, B aus"],
    ["an", 150, 450, true, "A aus, B an"],
    ["nn", 650, 450, false, "A an, B an"],
  ],
  "aa",
  [
    ["aa", "a", "na"],
    ["aa", "b", "an"],
    ["na", "a", "aa"],
    ["na", "b", "nn"],
    ["an", "a", "nn"],
    ["an", "b", "aa"],
    ["nn", "a", "an"],
    ["nn", "b", "na"],
  ],
);
/** Binärzahl, von vorn gelesen, durch 3 teilbar: der Rest ist der Zustand. */
const durchDrei = dea(
  [
    ["r0", 150, 300, true, "Rest 0"],
    ["r1", 500, 150, false, "Rest 1"],
    ["r2", 850, 300, false, "Rest 2"],
  ],
  "r0",
  [
    ["r0", "0", "r0"],
    ["r0", "1", "r1"],
    ["r1", "0", "r2"],
    ["r1", "1", "r0"],
    ["r2", "0", "r1"],
    ["r2", "1", "r2"],
  ],
);

/** Mealy: Bits umdrehen. */
const invertierer = mealy([["s", 500, 300]], "s", [
  ["s", "0", "s", "1"],
  ["s", "1", "s", "0"],
]);
/** Mealy: 1, wenn sich das Bit gegenüber dem vorigen ändert (vorher gilt 0). */
const flanke = mealy(
  [
    ["v0", 250, 300, false, "vorher 0"],
    ["v1", 700, 300, false, "vorher 1"],
  ],
  "v0",
  [
    ["v0", "0", "v0", "0"],
    ["v0", "1", "v1", "1"],
    ["v1", "0", "v0", "1"],
    ["v1", "1", "v1", "0"],
  ],
);
/** Parkhaus mit zwei freien Plätzen. */
const parkhaus = mealy(
  [
    ["p0", 150, 300, false, "leer"],
    ["p1", 500, 300, false, "1 Auto"],
    ["p2", 850, 300, false, "voll"],
  ],
  "p0",
  [
    ["p0", "e", "p1", "auf"],
    ["p0", "a", "p0", "zu"],
    ["p1", "e", "p2", "auf"],
    ["p1", "a", "p0", "auf"],
    ["p2", "e", "p2", "zu"],
    ["p2", "a", "p1", "auf"],
  ],
);
/** Bezeichner: erst Buchstabe (b), dann Buchstaben und Ziffern (z). */
const bezeichner = dea(
  [
    ["s0", 150, 300],
    ["s1", 520, 150, true],
    ["fehler", 520, 450],
  ],
  "s0",
  [
    ["s0", "b", "s1"],
    ["s0", "z", "fehler"],
    ["s1", "b", "s1"],
    ["s1", "z", "s1"],
    ["fehler", "b", "fehler"],
    ["fehler", "z", "fehler"],
  ],
);
/** +1 auf eine Binärzahl, niedrigstes Bit zuerst. */
const inkrement = mealy(
  [
    ["c1", 250, 300, false, "Übertrag"],
    ["c0", 700, 300, false, "kein Übertrag"],
  ],
  "c1",
  [
    ["c1", "0", "c0", "1"],
    ["c1", "1", "c1", "0"],
    ["c0", "0", "c0", "0"],
    ["c0", "1", "c0", "1"],
  ],
);

/** Kellerautomaten und Regelsysteme. */
const aPlusBPlus = dea(
  [
    ["S", 150, 300],
    ["A", 500, 150],
    ["B", 850, 300, true],
  ],
  "S",
  [
    ["S", "a", "A"],
    ["A", "a", "A"],
    ["A", "b", "B"],
    ["B", "b", "B"],
  ],
);
const klammern2 = keller(
  [
    ["q0", 250, 300],
    ["q1", 750, 300, true],
  ],
  "q0",
  [
    ["q0", "(", "q0", "", "("],
    ["q0", "[", "q0", "", "["],
    ["q0", ")", "q0", "(", ""],
    ["q0", "]", "q0", "[", ""],
    ["q0", "", "q1", "#", ""],
  ],
);
/** S → aSa | bSb | c, top-down. */
const palindromGrammatik = keller(
  [
    ["q0", 100, 300],
    ["q1", 500, 300],
    ["q2", 890, 300, true],
  ],
  "q0",
  [
    ["q0", "", "q1", "", "S"],
    ["q1", "a", "q1", "S", "Sa"],
    ["q1", "b", "q1", "S", "Sb"],
    ["q1", "c", "q1", "S", ""],
    ["q1", "a", "q1", "a", ""],
    ["q1", "b", "q1", "b", ""],
    ["q1", "", "q2", "#", ""],
  ],
);
/** Gleich viele a und b in beliebiger Reihenfolge: der Keller merkt den Überschuss. */
const gleichAbKeller = keller(
  [
    ["q0", 250, 300],
    ["q1", 750, 300, true],
  ],
  "q0",
  [
    ["q0", "a", "q0", "#", "A#"],
    ["q0", "a", "q0", "A", "AA"],
    ["q0", "a", "q0", "B", ""],
    ["q0", "b", "q0", "#", "B#"],
    ["q0", "b", "q0", "B", "BB"],
    ["q0", "b", "q0", "A", ""],
    ["q0", "", "q1", "#", ""],
  ],
);

const pick = (
  list: WorldTaskSpec[],
  id: string,
  over: Partial<WorldTaskSpec> = {},
) => ({
  ...list.find((t) => t.id === id)!,
  ...over,
});
/** Quittungsgeber: für jedes gelesene Zeichen ein Ton. */
const quittung = mealy([["s", 500, 300]], "s", [
  ["s", "a", "s", "ton"],
  ["s", "b", "s", "ton"],
]);
/** Eine Runde mit zufälligen Wörtern, wie bei den Graph-Aufgaben. */
const bandProgram = (
  base: Omit<AutomatSetup, "words" | "random" | "mode">,
  random: NonNullable<AutomatSetup["random"]>,
  ...words: string[]
): AutomatSetup[] =>
  words.map((word) => ({
    ...base,
    mode: "program" as const,
    words: [word],
    random,
  }));

/* ---------- Kapitel 1: Zustände und Übergänge ---------- */

const kapitel1: WorldTaskSpec[] = [
  pick(q7old, "auto-drehkreuz"),
  {
    id: "auto-lichtschalter",
    title: "Das Treppenhauslicht",
    subtitle: "Einen Zustandsgraphen lesen und reparieren",
    description:
      "Das Licht im Treppenhaus hat zwei Zustände: aus (Start) und an. Der Taster (t) schaltet um. Meldet der Helligkeitssensor Tageslicht (h), ist das Licht danach aus. Ein Wort wird akzeptiert, wenn das Licht am Ende an ist. Im Editor steht schon ein Graph, aber zwei Pfeile führen ins falsche Ziel. Spiele einige Wörter durch und korrigiere sie.",
    concept: "Zustandsgraph lesen",
    difficulty: 1,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "treppenlicht",
          context: "Treppenhauslicht mit Taster und Sensor",
        },
        kind: "dea",
        alphabet: ["t", "h"],
        reference: lichtschalter,
        machineLabels: { t: "Taster gedrückt", h: "Sensor meldet hell" },
      },
      { count: 4, maxLength: 6 },
      ["", "t", "h", "th", "tt", "tht", "ttt", "hhh", "thhth"],
      ["tth", "htt", "tttt", "ththt", "tttttttttt", "tttttttttth"],
    ),
    available: GRAPH,
    starter: json({
      ...lichtschalter,
      transitions: [
        { from: "aus", read: "t", to: "an" },
        { from: "aus", read: "h", to: "an" },
        { from: "an", read: "t", to: "an" },
        { from: "an", read: "h", to: "aus" },
      ],
    }),
    solution: json(lichtschalter),
    hint: "Prüfe jeden Pfeil einzeln: Passt sein Ziel zur Beschreibung des Lichts?",
    tips: [
      "Spiele „t“ und „th“ von Hand durch. Welches Ergebnis passt nicht zum Text?",
      "Der Taster schaltet um. Wohin muss also ein t aus dem Zustand an führen? Und was macht h im Zustand aus?",
      "Zwei Pfeile sind falsch: an –t→ soll nach aus führen, aus –h→ soll im Zustand aus bleiben.",
    ],
    check: {
      prompt: "Das Licht ist aus und das Wort „tht“ kommt an. Was geschieht?",
      answer:
        "Es wird akzeptiert, denn das Licht ist nach dem letzten Zeichen wieder an.",
      distractors: [
        "Es wird abgelehnt, denn der Sensor h hat das Licht ausgeschaltet.",
        "Es wird abgelehnt, denn der Taster darf nur einmal gedrückt werden.",
      ],
      explanation:
        "Der Lauf geht aus –t→ an –h→ aus –t→ an. Nur der Zustand nach dem letzten Zeichen entscheidet.",
      misconception: "Ein Zwischenschritt im Wort entscheidet",
    },
  },
  {
    id: "auto-tabelle",
    title: "Vom Papier in den Automaten",
    subtitle: "Die Übergangstabelle eintragen",
    description:
      "Der Prüfer für Funksprüche liegt als Übergangstabelle vor. Zeile z0 (Start): a → z1, b → z0. Zeile z1: a → z1, b → z2. Zeile z2 (Endzustand): a → z2, b → z2. Die drei Zustände stehen schon im Editor. Wechsle auf die Ansicht „Tabelle“, trage alle Übergänge ein und markiere den Endzustand. Teste danach Wörter und überlege, was der Prüfer erkennt.",
    concept: "Übergangstabelle",
    difficulty: 2,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "tabellenpruefer", context: "Prüfer für Funksprüche" },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: enthaeltAb,
        machineLabels: { a: "kurzes Signal", b: "langes Signal" },
      },
      { count: 4, maxLength: 7 },
      ["ab", "ba", "aab", "abb", "bba", "b", "a", "", "bbbb", "aaaa"],
      ["abab", "baab", "bbaa", "aaaabbbb", "bbbbaaaa", "bbbbbbbbbbbbba"],
    ),
    available: GRAPH,
    starter: frame(enthaeltAb),
    solution: json(enthaeltAb),
    hint: "Jede Zeile der Tabelle ist ein Zustand, jede Spalte ein Zeichen: Das Feld nennt den Zielzustand.",
    tips: [
      "Lies die Tabelle Zeile für Zeile: Aus z0 führt a nach z1, also zeichnest du einen Pfeil z0 –a→ z1.",
      "Sechs Felder, sechs Pfeile. Zusätzlich muss z2 als Endzustand markiert sein.",
      "Probiere „ba“, „ab“ und „bbab“: Nur wenn das Wort irgendwo „ab“ enthält, landet der Prüfer in z2 und bleibt dort.",
    ],
    check: {
      prompt: "Welche Wörter akzeptiert der Prüfer?",
      answer:
        "Alle Wörter, in denen irgendwo das Teilwort „ab“ vorkommt, auch mittendrin.",
      distractors: [
        "Alle Wörter, die auf „ab“ enden, also mit dem Signal „ab“ aufhören.",
        "Alle Wörter, die sowohl ein a als auch ein b enthalten, in beliebiger Reihenfolge.",
      ],
      explanation:
        "Aus z2 führt jedes Zeichen zurück nach z2. Hat der Prüfer einmal „ab“ gesehen, bleibt er im Endzustand. „ba“ enthält beide Zeichen, aber nicht „ab“ und wird abgelehnt.",
      misconception: "Ein Endzustand wird nach dem Erreichen wieder verlassen",
    },
  },
  pick(q7old, "auto-codeschloss"),
  {
    id: "auto-aufzug",
    title: "Der Lastenaufzug",
    subtitle: "Randfälle brauchen eigene Pfeile",
    description:
      "Der Lastenaufzug im Lagerhaus fährt zwischen EG, 1. OG und 2. OG. Mit h fährt er ein Stockwerk hoch, mit r eines hinunter. Ganz oben bewirkt h nichts, ganz unten bewirkt r nichts: Er bleibt stehen. Er startet im EG. Ein Wort wird akzeptiert, wenn er am Ende im 2. OG steht. Zeichne den Automaten so, dass er auf jedes Zeichen reagiert.",
    concept: "Zustand als Position",
    difficulty: 2,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "aufzug", context: "Lastenaufzug im Lagerhaus" },
        kind: "dea",
        alphabet: ["h", "r"],
        reference: aufzug,
        machineLabels: { h: "hoch", r: "runter" },
      },
      { count: 4, maxLength: 7 },
      ["", "h", "r", "hh", "hr", "rr", "hhh", "rhh", "hhr"],
      ["hhhh", "rrrr", "hhrh", "hrhrhh", "hhhhhhhh", "hhhhhhhhr", "rrrrrrrrhh"],
    ),
    available: GRAPH,
    starter: frame(aufzug),
    solution: json(aufzug),
    hint: "Was passiert am obersten und am untersten Stockwerk mit dem Zeichen, das nicht weiterfahren kann?",
    tips: [
      "Die Zustände sind die Stockwerke. Zeichne zuerst die Pfeile, bei denen der Aufzug wirklich fährt.",
      "Jeder Zustand braucht Pfeile für h und für r. Wo der Aufzug nicht weiterfahren kann, führt der Pfeil in denselben Zustand zurück.",
      "Sechs Pfeile: EG –h→ 1. OG, 1. OG –h→ 2. OG, 2. OG –r→ 1. OG, 1. OG –r→ EG sowie die Schleifen EG –r→ EG und 2. OG –h→ 2. OG.",
    ],
    check: {
      prompt:
        "Der Aufzug steht im 2. OG, das Zeichen h kommt. Welcher Pfeil gehört dazu?",
      answer:
        "Eine Schleife zurück in das 2. OG, denn er bleibt oben einfach stehen.",
      distractors: [
        "Gar keiner, denn über dem obersten Stockwerk gibt es nichts mehr.",
        "Ein Pfeil in das EG, denn nach dem obersten Stockwerk beginnt es von vorn.",
      ],
      explanation:
        "Ohne Pfeil bliebe der Automat stecken und würde „hhhh“ ablehnen, obwohl der Aufzug dabei im 2. OG steht. Ein Randfall braucht darum eine Schleife.",
      misconception: "Ein Randfall braucht keinen Pfeil",
    },
  },
  {
    id: "auto-endzustaende",
    title: "Welche Zustände zählen?",
    subtitle: "Endzustände bestimmen die Sprache",
    description:
      "Der Zähler am Fließband merkt sich die Anzahl der fehlerhaften Teile (b) nur als Rest bei Division durch 3: Rest 0, Rest 1 oder Rest 2. Gute Teile (a) ändern nichts. Alle Pfeile stehen schon im Editor, nur die Endzustände fehlen. Der Automat soll alle Wörter akzeptieren, in denen die Anzahl der b nicht durch 3 teilbar ist. Null b gilt als durch 3 teilbar.",
    concept: "Endzustände und Sprache",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "bzaehler", context: "Fehlerzähler am Fließband" },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: bModDrei,
        machineLabels: { a: "Teil in Ordnung", b: "Teil fehlerhaft" },
      },
      { count: 4, maxLength: 8 },
      ["", "b", "bb", "bbb", "bbbb", "a", "ab", "abab", "aaa"],
      [
        "bbbbbb",
        "bbbbbbb",
        "ababab",
        "aaaaaaaaaaaab",
        "bbbbbbbbbbbb",
        "bbabbabba",
      ],
    ),
    available: GRAPH,
    starter: json(noAccepting(bModDrei)),
    solution: json(bModDrei),
    hint: "Welche Reste führen zu einem akzeptierten Wort, und welche Zustände stehen für diese Reste?",
    tips: [
      "Die Pfeile bleiben, wie sie sind. Welchen Zustand erreichst du nach null, nach einem und nach zwei b?",
      "Das leere Wort hat null b. Soll es akzeptiert werden? Das entscheidet, ob der Startzustand ein Endzustand ist.",
      "Markiere „Rest 1“ und „Rest 2“ als Endzustände, „Rest 0“ bleibt ohne Markierung.",
    ],
    check: {
      prompt:
        "Du markierst zusätzlich „Rest 0“ als Endzustand. Welche Wörter kommen dazu?",
      answer:
        "Alle Wörter, deren Anzahl an b durch 3 teilbar ist, auch das leere Wort.",
      distractors: [
        "Nur das leere Wort, da „Rest 0“ der Startzustand des Automaten ist.",
        "Alle Wörter mit höchstens drei b, auch das leere Wort, sowie sonst nichts.",
      ],
      explanation:
        "Der Zustand „Rest 0“ wird bei 0, 3, 6, … b erreicht. Wer ihn zum Endzustand macht, nimmt genau diese Wörter in die Sprache auf.",
      misconception: "Der Startzustand ist nur für das leere Wort zuständig",
    },
  },
  {
    id: "auto-komplement",
    title: "Das Gegenteil melden",
    subtitle: "Die Sprache umkehren",
    description:
      "Der Zugangsprüfer akzeptiert alle Wörter, die mit a beginnen. Nach einem Umbau soll er genau die übrigen Wörter akzeptieren, auch das leere Wort. Der Automat im Editor ist vollständig: Er hat für jedes Zeichen in jedem Zustand einen Pfeil. Probiere zuerst Wörter aus und entscheide dann, was du ändern musst. Der Automat darf höchstens 3 Zustände haben.",
    concept: "Wortproblem und Komplement",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "zugangspruefer",
          context: "Zugangsprüfer an der Werkstatttür",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: beginntNichtMitA,
        given: beginntMitA,
        maxStates: 3,
        machineLabels: { a: "Signal A", b: "Signal B" },
      },
      { count: 4, maxLength: 6 },
      ["", "a", "b", "ab", "ba", "aa", "bb", "aab"],
      ["bab", "abab", "baaa", "bbbbbb", "aaaaaaaaaaaa", "bbbbbbbbbbbba"],
    ),
    available: GRAPH,
    starter: json(beginntMitA),
    solution: json(beginntNichtMitA),
    hint: "Welche Wörter endeten bisher in einem Endzustand, welche nicht? Das Urteil soll sich bei allen umkehren.",
    tips: [
      "Teste „a“, „b“ und das leere Wort. Welches Urteil fällt der Automat, welches soll er fällen?",
      "Die Pfeile sind richtig, sie führen jedes Wort zu demselben Zustand wie vorher. Es geht nur um das Urteil am Ende.",
      "Tausche die Endzustände: Wer bisher Endzustand war, ist es nicht mehr, und umgekehrt. Vergiss den Startzustand nicht.",
    ],
    check: {
      prompt:
        "Nach dem Umbau soll das Wort „ba“ akzeptiert werden. In welchem Zustand endet der Lauf?",
      answer: "Im Zustand „nein“, denn er ist nach dem Umbau ein Endzustand.",
      distractors: [
        "Im Zustand „ja“, denn dort enden alle Wörter, die ein a enthalten.",
        "Im Startzustand, denn nach dem Umbau wird nichts mehr gelesen.",
      ],
      explanation:
        "„ba“ beginnt mit b und landet im Zustand „nein“. Weil „nein“ nach dem Umbau Endzustand ist, wird das Wort akzeptiert.",
      misconception: "Beim Umkehren ändern sich die Pfeile",
    },
  },
  {
    id: "auto-passwortregel",
    title: "Die Passwortregel",
    subtitle: "Zwei Bedingungen im Gedächtnis",
    description:
      "Ein Passwort besteht aus Buchstaben (b) und Ziffern (z). Es ist gültig, wenn es mindestens einen Buchstaben und mindestens eine Ziffer enthält, in beliebiger Reihenfolge und Anzahl. Baue den DEA, der genau die gültigen Passwörter akzeptiert. Überlege, was er sich nach jedem Zeichen merken muss.",
    concept: "Mehrere Bedingungen im Zustand",
    difficulty: 3,
    role: "transfer",
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "passwortregel",
          context: "Passwortprüfung am Terminal",
        },
        kind: "dea",
        alphabet: ["b", "z"],
        reference: passwort,
        machineLabels: { b: "Buchstabe", z: "Ziffer" },
      },
      { count: 4, maxLength: 7 },
      ["", "b", "z", "bz", "zb", "bb", "zz", "bbz", "zzb"],
      [
        "zzzz",
        "bbbb",
        "zzzzzzzzzzb",
        "bbbbbbbbbbz",
        "bzbzbzbz",
        "bbbbbbbbbbbb",
      ],
    ),
    available: GRAPH,
    starter: only("dea", "leer", "leer"),
    solution: json(passwort),
    hint: "Welche zwei Fragen muss der Automat nach jedem Zeichen beantworten können?",
    tips: [
      "Er muss wissen, ob schon ein Buchstabe vorkam und ob schon eine Ziffer vorkam. Wie viele Kombinationen gibt es?",
      "Vier Zustände: noch nichts, nur Buchstaben, nur Ziffern, beides (Endzustand). Aus „beides“ bleibt jedes Zeichen dort.",
      "Das erste b führt von „leer“ zu „nur Buchstaben“, danach führt ein z zu „gültig“. Zeichne dieselbe Struktur mit vertauschten Rollen für die Ziffer.",
    ],
    check: {
      prompt: "Warum braucht der Automat vier Zustände und nicht zwei?",
      answer:
        "Er muss sich zwei unabhängige Merkmale merken: Buchstabe und Ziffer.",
      distractors: [
        "Er muss die Länge des Passworts mitzählen, damit er es bewerten kann.",
        "Er braucht je einen Zustand für jedes der vier möglichen Zeichenpaare.",
      ],
      explanation:
        "Es gibt vier Möglichkeiten: weder noch, nur Buchstaben, nur Ziffern, beides. Jede verlangt eine andere Fortsetzung, also einen eigenen Zustand.",
      misconception: "Ein Zustand pro Zeichen genügt",
    },
  },
  {
    id: "auto-waschmaschine",
    title: "Die Waschmaschine",
    subtitle: "Erlaubte Reihenfolgen als Automat",
    description:
      "Eine Waschmaschine nimmt vier Ereignisse wahr: z (Tür zugedrückt), o (Tür geöffnet), s (Start-Taste), f (Programm fertig). Erlaubt ist: z in „offen“, dann o zurück oder s zum Waschen, dann f, danach o zum Entladen. Jedes andere Ereignis ist in diesem Zustand nicht möglich. Akzeptiert werden Abläufe, die mit „fertig“ enden.",
    concept: "Abläufe modellieren",
    difficulty: 3,
    role: "transfer",
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "waschmaschine",
          context: "Waschmaschine im Waschraum",
        },
        kind: "dea",
        alphabet: ["z", "o", "s", "f"],
        reference: waschmaschine,
        machineLabels: {
          z: "Tür zu",
          o: "Tür öffnen",
          s: "Start-Taste",
          f: "Programm fertig",
        },
      },
      { count: 4, minLength: 2, maxLength: 8 },
      [
        "zsf",
        "zsfo",
        "zsfozsf",
        "zo",
        "zozsf",
        "",
        "z",
        "zs",
        "zsfz",
        "sz",
        "zsff",
        "fzsf",
      ],
      ["zozozsf", "zsfozsfozsf", "zsfs", "zszf", "ozsf"],
    ),
    available: GRAPH,
    starter: only("dea", "offen", "offen"),
    solution: json(waschmaschine),
    hint: "Welche Ereignisse sind in welchem Zustand überhaupt möglich? Nur dafür brauchst du Pfeile.",
    tips: [
      "Vier Zustände: offen (Start), zu, läuft, fertig. Lege sie zuerst an und markiere „fertig“ als Endzustand.",
      "Zeichne nur, was erlaubt ist. Alle anderen Ereignisse haben keinen Pfeil: Der Automat bleibt stecken und lehnt das Wort ab.",
      "Pfeile: offen –z→ zu, zu –o→ offen, zu –s→ läuft, läuft –f→ fertig, fertig –o→ offen.",
    ],
    check: {
      prompt:
        "Während die Maschine läuft, kommt o (Tür öffnen). Was geschieht?",
      answer:
        "Kein Pfeil passt, denn das Öffnen ist nicht vorgesehen: Wort wird abgelehnt.",
      distractors: [
        "Er wechselt in den Zustand „offen“, denn die Tür lässt sich immer öffnen.",
        "Er bleibt in „läuft“ und liest das Wort einfach mit dem nächsten Zeichen weiter.",
      ],
      explanation:
        "Ein DEA ohne passenden Pfeil bleibt stecken, das Wort gilt als abgelehnt. Das passt dazu, dass die Tür beim Waschen nicht zu öffnen ist.",
      misconception: "Ein fehlender Pfeil wird übersprungen",
    },
  },
  pick(q7old, "auto-analyse", { difficulty: 4 }),
];

/* ---------- Kapitel 2: Automaten konstruieren ---------- */

const kapitel2: WorldTaskSpec[] = [
  pick(q7old, "auto-gerade-einsen", { difficulty: 2 }),
  {
    id: "auto-praefix-ab",
    title: "Der Türsteher",
    subtitle: "Der Fehlerzustand fängt alles Falsche",
    description:
      "Der Türsteher lässt nur Codes durch, die mit „ab“ beginnen. Danach darf beliebig viel folgen, zum Beispiel „abba“ oder „ab“. Beginnt ein Code anders, ist er für immer ungültig, auch wenn später noch „ab“ kommt. Baue einen vollständigen DEA: In jedem Zustand muss es für a und für b genau einen Pfeil geben.",
    concept: "Fehlerzustand",
    difficulty: 2,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "tuersteher", context: "Türsteher mit Codeprüfung" },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: praefixAb,
        complete: true,
        machineLabels: { a: "Signal a", b: "Signal b" },
      },
      { count: 4, maxLength: 7 },
      ["ab", "abba", "", "a", "b", "ba", "aab", "abab", "bab", "aa"],
      ["abbbbbbb", "baabab", "aabab", "abaaaaaaaaaa", "bbbbbbbbbbbbab"],
    ),
    available: GRAPH,
    starter: only("dea", "s0"),
    solution: json(praefixAb),
    hint: "Was passiert mit einem Wort, sobald klar ist, dass es nicht mit „ab“ beginnt?",
    tips: [
      "Drei Zustände zählen den richtigen Anfang: noch nichts, „a“ gelesen, „ab“ gelesen (Endzustand).",
      "Ein falsches Zeichen darf nie wieder gutgemacht werden. Dafür brauchst du einen vierten Zustand, aus dem es keinen Weg zurück gibt.",
      "Der Fehlerzustand hat für a und b eine Schleife auf sich selbst. Aus s0 führt b dorthin, aus „a gelesen“ führt ein weiteres a dorthin. Im Endzustand bleibt jedes Zeichen dort.",
    ],
    check: {
      prompt: "Wozu dient der Fehlerzustand in diesem Automaten?",
      answer:
        "Er fängt jedes Wort auf, das nicht mehr passen kann, und bleibt abgelehnt.",
      distractors: [
        "Er zählt die falschen Zeichen eines Wortes mit, damit der Automat sie vergleicht.",
        "Er ist ein zweiter Endzustand, in dem ungültige Wörter akzeptiert werden.",
      ],
      explanation:
        "Der Fehlerzustand ist ein Zustand ohne Endmarkierung und ohne Ausweg: Wer einmal dort ist, bleibt dort, und das Wort wird abgelehnt.",
      misconception: "Der Fehlerzustand zählt Fehler",
    },
  },
  {
    id: "auto-vollstaendig",
    title: "Den Automaten vollständig machen",
    subtitle: "Für jedes Zeichen ein Pfeil",
    description:
      "Der Strichcode-Leser der Packstraße akzeptiert Folgen aus „ab“: das leere Wort, „ab“, „abab“ und so weiter. Der Automat im Editor erkennt diese Wörter, ist aber unvollständig: Manche Zustände haben nicht für beide Zeichen einen Pfeil. Mache ihn vollständig, mit derselben Sprache und höchstens drei Zuständen. Die Ansicht „Tabelle“ zeigt dir die leeren Felder.",
    concept: "Vollständigkeit",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "strichcodeleser",
          context: "Strichcode-Leser an der Packstraße",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: abFolge,
        given: abFolgeTeil,
        maxStates: 3,
        complete: true,
        machineLabels: { a: "Strich", b: "Lücke" },
      },
      { count: 4, maxLength: 8 },
      ["", "ab", "abab", "a", "b", "ba", "aab", "abb", "ababab"],
      ["abba", "bab", "abababababababab", "ababababababababa", "aa"],
    ),
    available: GRAPH,
    starter: json(abFolgeTeil),
    solution: json(abFolge),
    hint: "Welcher Zustand hat für welches Zeichen noch keinen Pfeil, und wohin sollen diese Wörter führen?",
    tips: [
      "Gehe die Zustände einzeln durch: Wo fehlt ein Pfeil für a oder für b?",
      "Ein Wort, das nicht mehr zum Muster passt, soll nie wieder akzeptiert werden. Lege dafür einen neuen Zustand an, der kein Endzustand ist.",
      "Der neue Zustand heißt etwa „fehler“ und hat Schleifen für a und b. z0 –b→ fehler und z1 –a→ fehler.",
    ],
    check: {
      prompt:
        "Was ist an einem vollständigen DEA anders als an einem unvollständigen?",
      answer:
        "Jeder Zustand hat für jedes Zeichen genau einen Pfeil, kein Lauf bleibt stecken.",
      distractors: [
        "Er hat mehr Endzustände, damit er mehr Wörter akzeptieren kann.",
        "Er erkennt eine größere Sprache, auch die bisher fehlenden Wörter werden akzeptiert.",
      ],
      explanation:
        "Vollständigkeit ändert die Sprache nicht. Wörter, die vorher steckenblieben, enden nun im Fehlerzustand und werden dort ausdrücklich abgelehnt.",
      misconception: "Ein vollständiger Automat akzeptiert mehr",
    },
  },
  {
    id: "auto-reihenfolge",
    title: "Erst a, dann b",
    subtitle: "Die Reihenfolge prüfen",
    description:
      "Die Sortierweiche verlangt: Alle Teile A (a) kommen vor allen Teilen B (b). Akzeptiert werden also „aabbb“, „bb“ oder „aaa“ und das leere Wort, nicht aber „aba“ oder „ba“. Wie viele a und b es gibt, ist egal. Baue den DEA und achte auf den Fall, in dem die Reihenfolge verletzt wird.",
    concept: "Reihenfolge prüfen",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "sortierweiche",
          context: "Sortierweiche am Förderband",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: reihenfolge,
        machineLabels: { a: "Teil A", b: "Teil B" },
      },
      { count: 4, maxLength: 8 },
      ["", "a", "b", "ab", "ba", "aabbb", "bb", "aaa", "aba", "bab"],
      ["abab", "aaaaaaaabbbbbbbb", "aaaabaaaa", "bbbbbbbbbbbbba", "aabbbbbb"],
    ),
    available: GRAPH,
    starter: only("dea", "sa"),
    solution: json(reihenfolge),
    hint: "Woran erkennt der Automat, dass die a-Phase vorbei ist, und was passiert danach mit einem a?",
    tips: [
      "Es gibt zwei Phasen: noch a lesen und schon b lesen. Beide Phasen sind Endzustände.",
      "Nach dem ersten b darf kein a mehr kommen. Ein a in der b-Phase führt in einen Zustand, der alles ablehnt.",
      "Drei Zustände: sa (Start, a bleibt dort, b wechselt zu sb), sb (b bleibt, a führt zu „fehler“) und „fehler“ mit Schleifen.",
    ],
    check: {
      prompt:
        "Der Automat akzeptiert „aabbb“ und „aaabb“. Kann derselbe Automat auch prüfen, ob es gleich viele a wie b gibt?",
      answer:
        "Nein, denn dazu müsste er beliebig viele a mitzählen, hat aber nur drei Zustände.",
      distractors: [
        "Ja, denn die Schleifen in sa und sb zählen die Zeichen automatisch mit.",
        "Ja, wenn man den Fehlerzustand weglässt, bleiben genug Zustände zum Zählen.",
      ],
      explanation:
        "Eine Schleife wiederholt nur, sie zählt nicht. Die Reihenfolge kann ein DEA prüfen, die Anzahl nicht. Das ist die Grenze, die du später noch genauer untersuchst.",
      misconception: "Schleifen zählen mit",
    },
  },
  {
    id: "auto-ohne-aaa",
    title: "Kein dreifaches a",
    subtitle: "Zählen bis zum Fehler",
    description:
      "Die Lichtschranke zählt Impulse (a). Drei Impulse unmittelbar hintereinander („aaa“) lösen den Alarm aus und sperren die Anlage dauerhaft. Ein b (Pause) setzt die Zählung zurück. Der Automat akzeptiert alle Wörter, in denen „aaa“ nirgends vorkommt, zum Beispiel „aabaab“, aber nicht „baaab“. Baue den DEA mit höchstens 4 Zuständen.",
    concept: "Fehlerzustand mit Zählung",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "lichtschranke", context: "Lichtschranke mit Alarm" },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: ohneAaa,
        maxStates: 4,
        machineLabels: { a: "Impuls", b: "Pause" },
      },
      { count: 4, maxLength: 8 },
      ["", "a", "aa", "aaa", "aabaab", "baaab", "baa", "aaab", "abab"],
      ["aabaabaabaab", "aabaaab", "aaaaaaaa", "bbbbbbbbbbbb", "ababababababab"],
    ),
    available: GRAPH,
    starter: only("dea", "z0"),
    solution: json(ohneAaa),
    hint: "Wie viele a in Folge hast du gerade gesehen, und was geschieht beim dritten?",
    tips: [
      "Der Zustand zählt die a am Ende des bisherigen Wortes: keines, eines, zwei.",
      "Ein b setzt die Zählung zurück, die Pfeile mit b führen darum immer in den Startzustand. Das dritte a führt in einen Alarmzustand.",
      "Der Alarmzustand ist der einzige Zustand ohne Endmarkierung und hat Schleifen für a und b. Alle anderen drei sind Endzustände.",
    ],
    check: {
      prompt: "Was passiert im Alarmzustand mit weiteren Zeichen?",
      answer:
        "Sie führen dort wieder hinein, denn ein „aaa“ lässt sich nicht rückgängig machen.",
      distractors: [
        "Ein b führt zurück in den Startzustand, denn eine Pause beendet den Alarm.",
        "Der Automat bleibt stecken, denn für den Alarm gibt es keine weiteren Pfeile.",
      ],
      explanation:
        "Das Wort enthält bereits „aaa“. Was danach kommt, ändert daran nichts, also bleibt der Automat im Fehlerzustand und lehnt ab.",
      misconception: "Ein b macht jeden Fehler ungeschehen",
    },
  },
  {
    id: "auto-minimal",
    title: "Unnötige Zustände",
    subtitle: "Minimalität durch Verschmelzen",
    description:
      "Der Endschalter soll alle Wörter aus a und b akzeptieren, die auf b enden. Der Automat im Editor tut das schon, benutzt dafür aber vier Zustände. Je zwei davon verhalten sich gleich. Finde sie und verschmelze sie, sodass der Automat dieselbe Sprache mit nur noch zwei Zuständen erkennt.",
    concept: "Minimalität",
    difficulty: 4,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "endschalter", context: "Endschalter am Förderband" },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: endetAufB2,
        given: endetAufB4,
        maxStates: 2,
        machineLabels: { a: "Teil A", b: "Teil B" },
      },
      { count: 4, maxLength: 7 },
      ["", "a", "b", "ab", "ba", "bb", "aab", "bba", "abab"],
      [
        "aaaaaaaa",
        "bbbbbbbb",
        "aaaaaaab",
        "abababab",
        "babababa",
        "aaaaaaaaaaab",
        "bbbbbbbbbbba",
      ],
    ),
    available: GRAPH,
    starter: json(endetAufB4),
    solution: json(endetAufB2),
    hint: "Zwei Zustände sind gleich, wenn von beiden aus jede Fortsetzung zum selben Urteil führt.",
    tips: [
      "Schaue, welche Zustände Endzustände sind. Nur Zustände mit gleichem Urteil kommen zum Verschmelzen in Frage.",
      "Prüfe bei zwei solchen Zuständen: Führen a und b jeweils wieder in Zustände mit gleichem Urteil? Dann sind sie gleich.",
      "Es bleiben zwei Zustände: einer für „letztes Zeichen war b“ (Endzustand) und einer für alles andere. a führt immer in den zweiten, b immer in den ersten.",
    ],
    check: {
      prompt:
        "Wann dürfen zwei Zustände eines DEA zu einem verschmolzen werden?",
      answer:
        "Wenn man von beiden aus mit jeder Fortsetzung zum gleichen Urteil kommt.",
      distractors: [
        "Wenn beide Endzustände sind oder keiner von beiden ein Endzustand ist.",
        "Wenn aus beiden Zuständen gleich viele Pfeile mit denselben Zeichen herausführen.",
      ],
      explanation:
        "Gleiches Urteil am Ende reicht nicht, die Zustände müssen sich auch bei allen späteren Zeichen gleich verhalten. Dann ist der kleinere Automat gleichwertig.",
      misconception: "Gleiche Endmarkierung genügt zum Verschmelzen",
    },
  },
  pick(q7old, "auto-grenze", { difficulty: 5, role: "core" }),
  {
    id: "auto-zwei-schalter",
    title: "Zwei Schalter",
    subtitle: "Zwei Zustandsmerkmale kombinieren",
    description:
      "Eine Lichterkette hat zwei Schalter. Jedes a legt Schalter A um, jedes b legt Schalter B um; anfangs sind beide aus. Die Kette brennt nur, wenn A aus und B an ist. Baue den DEA, der genau die Wörter akzeptiert, nach denen A aus und B an ist. Null Umschaltungen lassen den Schalter aus.",
    concept: "Produktzustände",
    difficulty: 4,
    role: "transfer",
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "lichterkette",
          context: "Lichterkette mit zwei Schaltern",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: zweiSchalter,
        machineLabels: { a: "Schalter A umlegen", b: "Schalter B umlegen" },
      },
      { count: 4, maxLength: 8 },
      ["", "a", "b", "ab", "ba", "aa", "bb", "bab", "abb"],
      ["abab", "bbb", "aabb", "aaaaaaaaab", "bbbbbbbbbbbbb", "ababababab"],
    ),
    available: GRAPH,
    starter: only("dea", "aa", "A aus, B aus"),
    solution: json(zweiSchalter),
    hint: "Jeder Zustand beschreibt die Stellung beider Schalter. Wie viele Kombinationen gibt es?",
    tips: [
      "Zwei Schalter mit je zwei Stellungen ergeben vier Zustände. Der Startzustand ist „A aus, B aus“.",
      "Ein a ändert nur die Stellung von A, ein b nur die von B. Beide Zeichen wechseln immer in einen anderen Zustand.",
      "Endzustand ist „A aus, B an“. Aus ihm führt a nach „A an, B an“ und b zurück nach „A aus, B aus“.",
    ],
    check: {
      prompt: "Warum genügt ein Zähler für alle a und b zusammen nicht?",
      answer:
        "Weil es auf die Stellung beider Schalter einzeln ankommt, nicht auf die Summe.",
      distractors: [
        "Weil jedes Zeichen einen eigenen Endzustand braucht, damit es erkannt wird.",
        "Weil ein Schalter erst nach zwei Umlegungen wieder in die Ausgangslage kommt.",
      ],
      explanation:
        "„ab“ und „aa“ haben dieselbe Länge, führen aber zu verschiedenen Stellungen. Der Zustand muss die zwei Merkmale getrennt festhalten.",
      misconception: "Die Länge des Wortes genügt als Gedächtnis",
    },
  },
  {
    id: "auto-durch-drei",
    title: "Durch 3 teilbar?",
    subtitle: "Der Rest als Zustand",
    description:
      "Eine Binärzahl kommt Bit für Bit, das höchste Bit zuerst. Der Automat akzeptiert, wenn die bisher gelesene Zahl durch 3 teilbar ist, zum Beispiel „11“ (3), „110“ (6) und „1001“ (9). Das leere Wort und „0“ zählen als 0 und werden akzeptiert. Merke dir nur den Rest der bisherigen Zahl bei Division durch 3. Hängt man ein Bit an, wird aus dem Wert w der Wert 2w + Bit.",
    concept: "Rest als Zustand",
    difficulty: 5,
    role: "transfer",
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "binaerpruefer", context: "Prüfer für Binärzahlen" },
        kind: "dea",
        alphabet: ["0", "1"],
        reference: durchDrei,
        machineLabels: { "0": "Bit 0", "1": "Bit 1" },
      },
      { count: 4, maxLength: 8 },
      ["", "0", "1", "11", "110", "1001", "10", "100", "101", "111"],
      ["1100", "1111", "10101", "1000", "111111111111", "1010101010101"],
    ),
    available: GRAPH,
    starter: only("dea", "r0", "Rest 0"),
    solution: json(durchDrei),
    hint: "Aus dem Rest r und dem neuen Bit b ergibt sich der neue Rest (2r + b) mod 3.",
    tips: [
      "Drei Zustände für die Reste 0, 1 und 2. Der Startzustand hat Rest 0 und ist Endzustand.",
      "Rechne für jeden Rest und jedes Bit nach: Rest 1 und Bit 0 ergeben 2 · 1 + 0 = 2, also Rest 2. Rest 1 und Bit 1 ergeben 3, also Rest 0.",
      "Pfeile: Rest 0 –0→ Rest 0, Rest 0 –1→ Rest 1, Rest 1 –0→ Rest 2, Rest 1 –1→ Rest 0, Rest 2 –0→ Rest 1, Rest 2 –1→ Rest 2.",
    ],
    check: {
      prompt:
        "Warum reichen drei Zustände, obwohl die Zahlen beliebig groß werden?",
      answer:
        "Weil für die Teilbarkeit durch 3 nur der Rest der bisherigen Zahl wichtig ist.",
      distractors: [
        "Weil Binärzahlen nur drei Ziffern lang sein dürfen, mehr liest der Automat nicht.",
        "Weil der Automat für jede Zahl einen neuen Zustand anlegt und dann wieder löscht.",
      ],
      explanation:
        "Zwei Zahlen mit gleichem Rest verhalten sich bei allen Fortsetzungen gleich. Der Zustand merkt sich nur diese Eigenschaft, nicht die Zahl.",
      misconception: "Der Automat speichert die ganze Zahl",
    },
  },
  pick(q7old, "auto-endet-auf-ab", { difficulty: 4, role: "challenge" }),
];

/* ---------- Kapitel 3: Ausgabe und Programm ---------- */

const programBase = {
  machine: {
    name: "etikettenleser",
    context: "Etikettenleser an der Packstraße",
  },
};

const kapitel3Roh: WorldTaskSpec[] = [
  {
    id: "auto-invertierer",
    title: "Bits umdrehen",
    subtitle: "Mealy-Automat: Ausgabe an jedem Pfeil",
    description:
      "Ein Datenkabel soll jedes Bit umdrehen: Aus 0 wird 1, aus 1 wird 0. Ein Mealy-Automat urteilt nicht am Ende, sondern gibt bei jedem Übergang etwas aus. Du schreibst an jeden Pfeil Eingabe / Ausgabe, zum Beispiel 0 / 1. Zu jeder Eingabe soll die umgedrehte Bitfolge entstehen. Baue den Automaten mit dem einen Zustand, der im Editor steht.",
    concept: "Mealy-Automat",
    difficulty: 1,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "invertierer",
          context: "Bit-Invertierer im Datenkabel",
        },
        kind: "mealy",
        alphabet: ["0", "1"],
        outputs: ["0", "1"],
        reference: invertierer,
        maxStates: 1,
        machineLabels: { "0": "Bit 0", "1": "Bit 1" },
      },
      { count: 4, maxLength: 7 },
      ["", "0", "1", "01", "10", "0110", "111", "000"],
      ["1010", "00110011", "1111111111", "0000000000", "01"],
    ),
    available: GRAPH,
    starter: only("mealy", "s"),
    solution: json(invertierer),
    hint: "Die Ausgabe hängt hier nur vom gelesenen Bit ab. Wohin soll jeder Pfeil führen?",
    tips: [
      "Es gibt zwei Eingaben, also zwei Pfeile. Jeder bekommt Eingabe und Ausgabe.",
      "Der Automat muss sich nichts merken: Beide Pfeile führen in denselben Zustand zurück.",
      "0 / 1 und 1 / 0, beide als Schleife am Zustand.",
    ],
    check: {
      prompt: "Was gibt der Invertierer bei der Eingabe „0110“ aus?",
      answer:
        "Eine Folge aus vier Bits, nämlich 1, 0, 0, 1: eine Ausgabe für jedes gelesene Bit.",
      distractors: [
        "Nur eine einzelne Ausgabe am Ende, nämlich 1: Der Automat urteilt erst zuletzt.",
        "Wieder die Folge 0, 1, 1, 0: Der Automat lässt jedes Bit zunächst unverändert.",
      ],
      explanation:
        "Ein Mealy-Automat schreibt bei jedem Übergang eine Ausgabe. Die Ausgabefolge hat so viele Zeichen wie die Eingabe.",
      misconception: "Mealy-Automaten urteilen nur am Ende",
    },
  },
  pick(q7old, "auto-ampel", { role: "core", difficulty: 3 }),
  {
    id: "auto-flanke",
    title: "Flankenmelder",
    subtitle: "Mealy mit Gedächtnis",
    description:
      "Der Sensor an der Lichtschranke liefert Bits. Der Flankenmelder gibt 1 aus, wenn das aktuelle Bit sich vom vorigen unterscheidet, sonst 0. Vor dem ersten Bit gilt das vorige als 0. Aus 0110 wird so 0101. Baue den Mealy-Automaten mit dem Bit-Gedächtnis als Zustand.",
    concept: "Mealy mit Gedächtnis",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "flankenmelder",
          context: "Flankenmelder an der Lichtschranke",
        },
        kind: "mealy",
        alphabet: ["0", "1"],
        outputs: ["0", "1"],
        reference: flanke,
        machineLabels: { "0": "Bit 0", "1": "Bit 1" },
      },
      { count: 4, maxLength: 8 },
      ["", "0", "1", "01", "10", "0110", "111", "000", "1010"],
      ["1111111111", "0101010101", "1100110011", "0000000001", "11"],
    ),
    available: GRAPH,
    starter: only("mealy", "v0", "vorher 0"),
    solution: json(flanke),
    hint: "Die Ausgabe hängt vom neuen und vom vorigen Bit ab. Was muss der Zustand festhalten?",
    tips: [
      "Spiele 0110 durch und schreibe auf, was du jedes Mal vom vorigen Bit wissen musst.",
      "Zwei Zustände: „vorher 0“ und „vorher 1“. Das gelesene Bit ist der neue Zustand.",
      "In „vorher 0“ gibt 0 die Ausgabe 0 und 1 die Ausgabe 1. In „vorher 1“ ist es umgekehrt.",
    ],
    check: {
      prompt: "Warum reicht ein einziger Zustand für den Flankenmelder nicht?",
      answer:
        "Die Ausgabe hängt auch vom vorigen Bit ab, das der Automat merken muss.",
      distractors: [
        "Die Ausgabe hängt von der Länge der Eingabe ab, die der Automat zählen muss.",
        "Ein Mealy-Automat braucht mindestens so viele Zustände wie Ausgabezeichen.",
      ],
      explanation:
        "Dasselbe Bit führt zu verschiedenen Ausgaben, je nachdem, was davor kam. Dieses Gedächtnis ist der Zustand.",
      misconception: "Die Ausgabe hängt nur vom aktuellen Zeichen ab",
    },
  },
  {
    id: "auto-parkhaus",
    title: "Die Parkhausschranke",
    subtitle: "Zählen im Mealy-Automaten",
    description:
      "Eine Parkhausetage hat zwei Plätze. Ein Auto will einfahren (e) oder fährt aus (a). Bei jedem Ereignis zeigt die Schranke „auf“ oder „zu“: Einfahrt ist nur erlaubt, wenn noch ein Platz frei ist, die Ausfahrt öffnet die Schranke, wenn ein Auto drin ist. In allen anderen Fällen bleibt sie „zu“ und die Belegung ändert sich nicht. Die Etage startet leer.",
    concept: "Mealy für Anwendungen",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "parkhaus", context: "Schranke an der Parkhausetage" },
        kind: "mealy",
        alphabet: ["e", "a"],
        outputs: ["auf", "zu"],
        reference: parkhaus,
        machineLabels: {
          e: "Einfahrt",
          a: "Ausfahrt",
          auf: "Schranke offen",
          zu: "Schranke geschlossen",
        },
      },
      { count: 4, maxLength: 7 },
      ["", "e", "a", "ee", "eee", "ea", "ae", "eaea", "eeaa", "eeeaaa"],
      ["eeea", "aaa", "eeeeeeeeee", "eeaaaa", "eaeaeaea", "eeaaeeaa"],
    ),
    available: GRAPH,
    starter: frame(parkhaus),
    solution: json(parkhaus),
    hint: "Die Zustände zählen die belegten Plätze. Welche Ausgabe gehört zu den Randfällen?",
    tips: [
      "Drei Zustände: leer, 1 Auto, voll. Zeichne zuerst die Pfeile, bei denen sich die Belegung wirklich ändert.",
      "Die Randfälle sind Einfahrt bei „voll“ und Ausfahrt bei „leer“. Dort bleibt der Zustand gleich und die Ausgabe ist „zu“.",
      "Bei jeder echten Änderung lautet die Ausgabe „auf“: leer –e→ 1 Auto, 1 Auto –e→ voll, voll –a→ 1 Auto, 1 Auto –a→ leer.",
    ],
    check: {
      prompt:
        "Welche Ausgabefolge entsteht bei der Eingabe „eee“ auf der leeren Etage?",
      answer:
        "auf, auf, zu: Beim dritten Auto sind beide Plätze der Etage schon belegt.",
      distractors: [
        "auf, auf, auf: Die Schranke öffnet bei jedem einfahrenden Auto.",
        "zu, zu, zu: Die Schranke bleibt geschlossen, solange keiner ausfährt.",
      ],
      explanation:
        "Die ersten zwei Einfahrten füllen die Plätze (Ausgabe „auf“). Bei der dritten steht der Automat in „voll“, bleibt dort und gibt „zu“ aus.",
      misconception: "Die Ausgabe hängt nur von der Eingabe ab",
    },
  },
  pick(q7old, "auto-getraenke", { role: "core", difficulty: 4 }),
  pick(q7old, "auto-als-programm", {
    role: "core",
    difficulty: 4,
    caseNames: [
      "Wort ohne Doppel-b",
      "Doppel-b mitten im Wort",
      "Doppel-b am Ende",
      "Leeres Band",
    ],
    requirements: {
      types: ["while", "if", "set"],
      extraRounds: 6,
      authoredCases: true,
    },
  }),
  {
    id: "auto-prog-takt",
    title: "Jedes Etikett quittieren",
    subtitle: "Eine Schleife über das Eingabeband",
    description:
      "Der Quittungsgeber piept für jedes Etikett auf dem Band einmal. Jetzt schreibst du ein Programm statt eines Graphen: Mit „Band hat noch ein Zeichen“ (has_symbol) fragst du, ob noch Etiketten kommen, mit „Band ein Zeichen weiter“ (next_symbol) schiebst du das Band vor, mit „Ausgabe“ (emit) gibst du einen Ton aus. Gib für jedes Zeichen einen Ton aus. Das Band ist jedes Mal anders lang.",
    concept: "Schleife über das Eingabeband",
    difficulty: 2,
    language: "python",
    setups: bandProgram(
      {
        machine: {
          name: "quittungsgeber",
          context: "Quittungsgeber an der Packstraße",
        },
        kind: "mealy",
        alphabet: ["a", "b"],
        outputs: ["ton"],
        reference: quittung,
        machineLabels: { a: "Etikett A", b: "Etikett B", ton: "Piepton" },
      },
      { count: 8, minLength: 3, maxLength: 9 },
      "abba",
      "a",
      "",
      "abababababab",
    ),
    caseNames: [
      "Gemischte Etiketten",
      "Ein einzelnes Etikett",
      "Leeres Band",
      "Langes Band",
    ],
    available: ["nextSymbol", "hasSymbol", "emit", "while"],
    requirements: {
      types: ["while"],
      extraRounds: 4,
      authoredCases: true,
    },
    starter: "while has_symbol():\n    next_symbol()\n",
    solution: 'while has_symbol():\n    emit("ton")\n    next_symbol()\n',
    hint: "Die Schleife läuft, solange noch ein Zeichen unter dem Lesekopf liegt. Was muss in jedem Durchlauf geschehen, damit sie irgendwann endet?",
    tips: [
      "Die Bedingung der Schleife ist „Band hat noch ein Zeichen“. Im Starter fehlt noch die Ausgabe.",
      "In jedem Durchlauf gibst du einen Ton aus und schiebst das Band ein Zeichen weiter.",
      "Ohne „Band ein Zeichen weiter“ liegt immer dasselbe Zeichen unter dem Lesekopf und die Schleife endet nie.",
    ],
    check: {
      prompt: "Was geschieht bei einem leeren Band?",
      answer:
        "Die Schleife läuft gar nicht, denn ihre Bedingung ist von Anfang an falsch.",
      distractors: [
        "Die Schleife läuft genau einmal, denn die Bedingung wird erst am Ende geprüft.",
        "Das Programm bricht mit einem Fehler ab, denn ein leeres Band gibt es nicht.",
      ],
      explanation:
        "Die Bedingung einer solange-Schleife wird vor jedem Durchlauf geprüft. Bei leerem Band ist sie sofort falsch, die Schleife wird übersprungen und es kommt kein Ton.",
      misconception: "Eine Schleife läuft immer mindestens einmal",
    },
  },
  {
    id: "auto-prog-parkhaus",
    title: "Die Schranke als Programm",
    subtitle: "Eine Zustandsvariable statt Graph",
    description:
      "Dieselbe Parkhausetage mit zwei Plätzen, nun als Programm. Statt Zustände zu zeichnen, merkt sich die Variable belegt, wie viele Autos drin sind. Lies das Band mit „Zeichen unter dem Lesekopf“ (symbol) und „Band ein Zeichen weiter“ (next_symbol). Für jedes Zeichen gibst du genau eine Ausgabe mit „Ausgabe“ (emit) aus: „auf“ oder „zu“, nach den Regeln der Schranke. Das Band ist jedes Mal anders.",
    concept: "Zustandsvariable und Ausgabe",
    difficulty: 4,
    language: "python",
    setups: bandProgram(
      {
        machine: { name: "parkhaus", context: "Schranke an der Parkhausetage" },
        kind: "mealy",
        alphabet: ["e", "a"],
        outputs: ["auf", "zu"],
        reference: parkhaus,
        machineLabels: { e: "Einfahrt", a: "Ausfahrt" },
      },
      { count: 8, minLength: 4, maxLength: 10 },
      "eeea",
      "aeaea",
      "eeeeeeaaaaaa",
      "",
    ),
    caseNames: [
      "Dritte Einfahrt trifft auf volle Etage",
      "Ausfahrt aus leerer Etage",
      "Lange Folgen in beide Richtungen",
      "Leeres Band",
    ],
    available: [
      "nextSymbol",
      "symbol",
      "hasSymbol",
      "emit",
      "while",
      "if",
      "set",
      "math",
      "logic",
    ],
    requirements: {
      types: ["while", "if", "set"],
      extraRounds: 6,
      authoredCases: true,
    },
    starter: "belegt = 0\nwhile has_symbol():\n    next_symbol()\n",
    solution: [
      "belegt = 0",
      "while has_symbol():",
      '    if symbol() == "e":',
      "        if belegt < 2:",
      "            belegt = belegt + 1",
      '            emit("auf")',
      "        else:",
      '            emit("zu")',
      "    else:",
      "        if belegt > 0:",
      "            belegt = belegt - 1",
      '            emit("auf")',
      "        else:",
      '            emit("zu")',
      "    next_symbol()",
      "",
    ].join("\n"),
    hint: "Was passiert bei e und bei a, wenn die Etage voll beziehungsweise leer ist?",
    tips: [
      "Setze belegt vor der Schleife auf 0. In der Schleife unterscheidest du mit „Zeichen unter dem Lesekopf“ zwischen e und a und gehst danach mit „Band ein Zeichen weiter“ voran.",
      "Bei e: Ist belegt kleiner als 2, wird belegt größer und die Ausgabe ist „auf“, sonst „zu“. Bei a gilt dasselbe Muster mit belegt größer als 0.",
      "Gib in jedem der vier Fälle genau einmal etwas aus. Änderungen von belegt gibt es nur in den „auf“-Fällen.",
    ],
    check: {
      prompt: "Worin besteht der Zustand dieses Automaten im Programm?",
      answer:
        "Im Wert der Variablen belegt, die die Belegung der Etage festhält.",
      distractors: [
        "Im Zeichen unter dem Lesekopf, das der Automat gerade gelesen hat.",
        "In der Ausgabefolge, die das Programm bis jetzt ausgegeben hat.",
      ],
      explanation:
        "Das Programm merkt sich nur den Wert von belegt. Dieser Wert entspricht den Zuständen leer, 1 Auto und voll im Graphen.",
      misconception: "Der Zustand ist das gelesene Zeichen",
    },
  },
  {
    id: "auto-prog-bezeichner",
    title: "Bezeichner prüfen",
    subtitle: "Ein Compiler liest zeichenweise",
    description:
      "Ein Compiler prüft Namen aus Buchstaben (b) und Ziffern (z). Gültig ist ein nichtleerer Name, der mit einem Buchstaben beginnt; danach darf beides folgen. Die Variable zustand merkt sich, ob noch nichts gelesen wurde, der Name bisher gültig oder schon ungültig ist. Urteile am Ende einmal mit „Wort akzeptieren“ (accept) oder „Wort ablehnen“ (reject). Der Name ist jedes Mal ein anderer.",
    concept: "Anwendung: Bezeichner prüfen",
    difficulty: 3,
    role: "transfer",
    language: "python",
    setups: bandProgram(
      {
        ...programBase,
        machine: {
          name: "bezeichnerpruefer",
          context: "Namensprüfung im Compiler",
        },
        kind: "dea",
        alphabet: ["b", "z"],
        reference: bezeichner,
        machineLabels: { b: "Buchstabe", z: "Ziffer" },
      },
      { count: 8, minLength: 0, maxLength: 9 },
      "bzzbzbbzbzz",
      "zbb",
      "",
      "b",
    ),
    caseNames: [
      "Gültiger Name mit Ziffern",
      "Name beginnt mit einer Ziffer",
      "Leerer Name",
      "Ein einzelner Buchstabe",
    ],
    available: [
      "nextSymbol",
      "symbol",
      "hasSymbol",
      "accept",
      "reject",
      "while",
      "if",
      "set",
      "logic",
    ],
    requirements: {
      types: ["while", "if", "set"],
      extraRounds: 6,
      authoredCases: true,
    },
    starter: "zustand = 0\nwhile has_symbol():\n    next_symbol()\n",
    solution: [
      "zustand = 0",
      "while has_symbol():",
      "    if zustand == 0:",
      '        if symbol() == "b":',
      "            zustand = 1",
      "        else:",
      "            zustand = 2",
      "    next_symbol()",
      "if zustand == 1:",
      "    accept()",
      "else:",
      "    reject()",
      "",
    ].join("\n"),
    hint: "Nur das erste Zeichen entscheidet, ob der Name ungültig wird. Was passiert danach mit den weiteren Zeichen?",
    tips: [
      "Setze zustand vor der Schleife auf 0 („noch nichts gelesen“). Prüfe in der Schleife nur beim ersten Zeichen, ob es ein Buchstabe ist.",
      "Ist das erste Zeichen ein Buchstabe, wird zustand 1 („bisher gültig“), sonst 2 („ungültig“). Für spätere Zeichen ändert sich zustand nicht mehr.",
      "Nach der Schleife wird nur bei zustand 1 akzeptiert. Das leere Band lässt zustand bei 0, es wird abgelehnt.",
    ],
    check: {
      prompt: "Warum wird das leere Band abgelehnt und nicht akzeptiert?",
      answer: "Weil zustand 0 bleibt und nur zustand 1 am Ende akzeptiert.",
      distractors: [
        "Weil ein leeres Band keine Zeichen enthält und daher ungültig ist.",
        "Weil das Programm bei leerem Band zustand automatisch auf 2 setzt.",
      ],
      explanation:
        "Das leere Wort ist kein gültiger Name, deshalb darf Zustand 0 kein Endzustand sein. Dann lehnt das Programm es von selbst ab.",
      misconception: "Das leere Wort wird immer akzeptiert",
    },
  },
  {
    id: "auto-binaer-plus-eins",
    title: "Eins addieren",
    subtitle: "Der Übertrag als Zustand",
    description:
      "Das Rechenwerk addiert 1 zu einer Binärzahl. Die Bits kommen mit dem niedrigsten Bit zuerst, die Ausgabe hat gleich viele Bits. Aus 110 (das ist 3) wird 001 (das ist 4). Ein Übertrag am Ende wird ignoriert. Baue den Mealy-Automaten, dessen Zustand sich merkt, ob noch ein Übertrag offen ist. Er startet mit Übertrag.",
    concept: "Übertrag als Zustand",
    difficulty: 4,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "rechenwerk", context: "Addierer im Rechenwerk" },
        kind: "mealy",
        alphabet: ["0", "1"],
        outputs: ["0", "1"],
        reference: inkrement,
        machineLabels: { "0": "Bit 0", "1": "Bit 1" },
      },
      { count: 4, maxLength: 8 },
      ["", "0", "1", "11", "110", "101", "000", "01", "10"],
      ["111", "1111", "0000", "1011", "11111111", "1111111111", "10000000"],
    ),
    available: GRAPH,
    starter: only("mealy", "c1", "Übertrag"),
    solution: json(inkrement),
    hint: "Mit Übertrag macht eine 1 eine 0 und trägt weiter; eine 0 wird zur 1 und beendet den Übertrag.",
    tips: [
      "Zwei Zustände: noch ein Übertrag offen (Start) oder keiner mehr. Rechne 110 + 1 von Hand, Bit für Bit.",
      "Mit Übertrag: 1 wird zu 0 und der Übertrag bleibt, 0 wird zu 1 und der Übertrag ist weg. Ohne Übertrag wird jedes Bit unverändert ausgegeben.",
      "Übertrag –1/0→ Übertrag, Übertrag –0/1→ kein Übertrag, kein Übertrag –0/0→ und –1/1→ jeweils kein Übertrag.",
    ],
    check: {
      prompt:
        "Was bedeutet der Zustand „Übertrag“ für das nächste gelesene Bit?",
      answer: "Zu diesem Bit wird noch 1 addiert, sonst bliebe es unverändert.",
      distractors: [
        "Das Bit wird verworfen und stattdessen eine 0 ausgegeben.",
        "Das Bit wird mit dem vorigen Bit verglichen und dann umgedreht.",
      ],
      explanation:
        "Im Zustand „Übertrag“ ist die 1 noch nicht verbraucht. Sie wird zum nächsten Bit addiert, im Zustand „kein Übertrag“ wird nur kopiert.",
      misconception: "Die Ausgabe hängt nicht vom Zustand ab",
    },
  },
  {
    id: "auto-prog-inkrement",
    title: "Der Addierer als Programm",
    subtitle: "Mealy-Automat mit Übertragsvariable",
    description:
      "Schreibe den Addierer aus „Eins addieren“ als Programm. Die Variable uebertrag merkt sich, ob noch ein Übertrag offen ist. Lies das Band Bit für Bit mit symbol und next_symbol. Gib für jedes Bit ein Ergebnisbit mit „Ausgabe“ (emit) aus. Das niedrigste Bit kommt zuerst, ein Übertrag am Ende wird ignoriert. Die Zahl ist jedes Mal anders lang.",
    concept: "Mealy-Automat als Programm",
    difficulty: 5,
    role: "challenge",
    language: "python",
    setups: bandProgram(
      {
        machine: { name: "rechenwerk", context: "Addierer im Rechenwerk" },
        kind: "mealy",
        alphabet: ["0", "1"],
        outputs: ["0", "1"],
        reference: inkrement,
        machineLabels: { "0": "Bit 0", "1": "Bit 1" },
      },
      { count: 8, minLength: 3, maxLength: 10 },
      "110",
      "0",
      "1111111111",
      "",
    ),
    caseNames: [
      "Übertrag läuft durch mehrere Bits",
      "Einzelnes Bit 0",
      "Nur Einsen, Übertrag am Ende ignorieren",
      "Leeres Band",
    ],
    available: [
      "nextSymbol",
      "symbol",
      "hasSymbol",
      "emit",
      "while",
      "if",
      "set",
      "logic",
    ],
    requirements: {
      types: ["while", "if", "set"],
      extraRounds: 6,
      authoredCases: true,
    },
    starter: "uebertrag = 1\nwhile has_symbol():\n    next_symbol()\n",
    solution: [
      "uebertrag = 1",
      "while has_symbol():",
      '    if symbol() == "1":',
      "        if uebertrag == 1:",
      '            emit("0")',
      "        else:",
      '            emit("1")',
      "    else:",
      "        if uebertrag == 1:",
      '            emit("1")',
      "            uebertrag = 0",
      "        else:",
      '            emit("0")',
      "    next_symbol()",
      "",
    ].join("\n"),
    hint: "Unterscheide vier Fälle: Bit 0 oder 1, Übertrag da oder nicht. Wann endet der Übertrag?",
    tips: [
      "Der Wert von uebertrag startet bei 1. Pro Bit gibst du genau eine Ziffer aus, danach geht es mit „Band ein Zeichen weiter“ voran.",
      "Bei Übertrag wird aus der 1 eine 0 (der Übertrag bleibt), aus der 0 eine 1 (der Übertrag endet).",
      "Ohne Übertrag gibst du das Bit unverändert aus. Setze uebertrag nur in einem Fall auf 0 und nie wieder auf 1.",
    ],
    check: {
      prompt: "Wann darf das Programm uebertrag wieder auf 1 setzen?",
      answer:
        "Nie, denn ein Übertrag entsteht hier nur zu Beginn der Addition, nie später.",
      distractors: [
        "Immer dann, wenn das gelesene Bit eine 1 ist und das Band noch nicht zu Ende ist.",
        "Immer dann, wenn eine 0 ausgegeben wurde, weil dann ein neuer Übertrag entsteht.",
      ],
      explanation:
        "Es wird nur 1 addiert. Der Übertrag läuft durch die Einsen und endet bei der ersten 0; er kann nicht neu entstehen.",
      misconception: "Jede 1 erzeugt einen neuen Übertrag",
    },
  },
];

/**
 * Kapitel 3: Mealy-Graphen zuerst (Pflicht), dann der erste Programm-Schritt mit nur einem neuen
 * Konzept (Schleife). Die Zustandsvariable im Programm (mehrere neue Konzepte auf einmal) gehört zur Kür.
 */
const kapitel3Reihenfolge: [string, WorldTaskSpec["role"]][] = [
  ["auto-invertierer", "core"],
  ["auto-ampel", "core"],
  ["auto-flanke", "core"],
  ["auto-parkhaus", "core"],
  ["auto-getraenke", "core"],
  ["auto-binaer-plus-eins", "core"],
  ["auto-prog-takt", "core"],
  ["auto-als-programm", "transfer"],
  ["auto-prog-parkhaus", "transfer"],
  ["auto-prog-bezeichner", "transfer"],
  ["auto-prog-inkrement", "challenge"],
];
const kapitel3: WorldTaskSpec[] = kapitel3Reihenfolge.map(([id, role]) => ({
  ...kapitel3Roh.find((spec) => spec.id === id)!,
  role,
}));

/* ---------- Kapitel 4: Keller und Grammatiken ---------- */

const erzeugtGrammatik = "S -> aSb | T\nT -> bT | ε";
const erzeugtWoerter = [
  "",
  "b",
  "ab",
  "abb",
  "aab",
  "aabb",
  "aabbb",
  "ba",
  "abab",
  "bb",
  "aaabb",
  "aaabbb",
];
const grammarDoc = (field: Record<string, unknown>) =>
  JSON.stringify({ kind: "grammatik", states: [], ...field });
const gramErzeugt = parseGrammar(erzeugtGrammatik, { alphabet: ["a", "b"] })
  .grammar as Grammar;
const ableitenGrammatik = "S -> aSbb | c";
const ableitenZiele = ["c", "acbb", "aacbbbb"];

const kapitel4: WorldTaskSpec[] = [
  pick(a5old, "gram-regulaer"),
  {
    id: "gram-erzeugt",
    title: "Was erzeugt diese Grammatik?",
    subtitle: "Wörter einer Grammatik beurteilen",
    description:
      "Die Regelwerk-Maschine kennt die Grammatik S → aSb | T und T → bT | ε. Startsymbol ist S, ε steht für das leere Wort. Ein Wort gehört zur erzeugten Sprache, wenn es sich von S aus mit diesen Regeln ableiten lässt. Entscheide für jedes Wort der Liste, ob die Grammatik es erzeugt, und überlege dir, welche Sprache die Grammatik insgesamt beschreibt.",
    concept: "Erzeugte Sprache einer Grammatik",
    difficulty: 2,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "regelwerk", context: "Regelwerk der Werkstatt" },
        kind: "dea",
        alphabet: ["a", "b"],
        grammar: { aufgabe: "erzeugt", given: erzeugtGrammatik },
      },
      undefined,
      erzeugtWoerter,
    ),
    available: GRAPH,
    starter: grammarDoc({ urteile: {} }),
    solution: grammarDoc({
      urteile: Object.fromEntries(
        erzeugtWoerter.map((w) => [w, safeGenerates(gramErzeugt, w)]),
      ),
    }),
    hint: "Leite ein Wort von S aus ab: Welche Regel erzeugt das erste Zeichen?",
    tips: [
      "Beginnt ein Wort mit a, bleibt nur die Regel S → aSb. Beginnt es mit b oder ist es leer, hilft T weiter.",
      "S → aSb setzt außen ein a und ein b um ein Teilwort. T → bT | ε erzeugt nur b, auch gar keins.",
      "Schreibe jedes Wort als n mal a, gefolgt von m mal b. Prüfe, ob für jedes a mindestens ein b folgt.",
    ],
    check: {
      prompt: "Welche Sprache erzeugt die Grammatik S → aSb | T, T → bT | ε?",
      answer:
        "Alle Wörter aus n mal a, gefolgt von mindestens n mal b (also auch mehr).",
      distractors: [
        "Alle Wörter aus gleich vielen a und b, in beliebiger Reihenfolge.",
        "Alle Wörter, die mit a beginnen und mit b enden, sonst beliebig.",
      ],
      explanation:
        "Jedes S → aSb setzt ein a nach außen und ein b dazu. Mit T → bT dürfen danach beliebig viele weitere b folgen, auch keins. Das leere Wort gehört dazu, „aab“ nicht: Zwei a brauchen mindestens zwei b.",
      misconception:
        "Die Grammatik erzeugt nur Wörter mit gleich vielen a und b",
    },
  },
  {
    id: "gram-ableiten",
    title: "Wörter ableiten",
    subtitle: "Schritt für Schritt von S aus",
    description:
      "Die Grammatik S → aSbb | c erzeugt Wörter wie c, acbb und aacbbbb. Eine Ableitung beginnt beim Startsymbol S. In jedem Schritt wird genau ein Nichtterminal durch die rechte Seite einer seiner Regeln ersetzt. Schreibe die Satzformen mit ⇒ hintereinander, bis kein Nichtterminal mehr übrig ist. Leite die drei Wörter im Editor ab.",
    concept: "Ableitung in einer Grammatik",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "regelwerk",
          context: "Ableitungsmaschine im Regelwerk",
        },
        kind: "dea",
        alphabet: ["a", "b", "c"],
        grammar: {
          aufgabe: "ableiten",
          given: ableitenGrammatik,
          targets: ableitenZiele,
        },
      },
      undefined,
      ableitenZiele,
    ),
    available: GRAPH,
    starter: grammarDoc({ ableitungen: {} }),
    solution: grammarDoc({
      ableitungen: {
        c: "S ⇒ c",
        acbb: "S ⇒ aSbb ⇒ acbb",
        aacbbbb: "S ⇒ aSbb ⇒ aaSbbbb ⇒ aacbbbb",
      },
    }),
    hint: "Wie oft du zuerst S → aSbb wählst, verrät dir die Zahl der a im Wort.",
    tips: [
      "Jeder Schritt ersetzt das S entweder durch aSbb oder durch c. Das c beendet die Ableitung, denn danach steht kein S mehr da.",
      "Für acbb wendest du S → aSbb genau einmal an und danach S → c. Die Satzform wächst vorn um ein a und hinten um zwei b.",
      "Für aacbbbb: S ⇒ aSbb ⇒ aaSbbbb und dann S → c. Schreibe in jedem Schritt die ganze Satzform hin, nicht nur die Änderung.",
    ],
    check: {
      prompt: "Was geschieht in einem einzelnen Ableitungsschritt?",
      answer:
        "Genau ein Nichtterminal wird durch die rechte Seite einer seiner Regeln ersetzt.",
      distractors: [
        "Alle Nichtterminale der Satzform werden zugleich durch ihre rechten Seiten ersetzt.",
        "Ein Nichtterminal wird durch ein beliebiges Wort aus den Zeichen des Alphabets ersetzt.",
      ],
      explanation:
        "Eine Regel A → β darf ein einzelnes A durch genau β ersetzen. So bleibt jeder Schritt nachprüfbar. Zwei Ersetzungen auf einmal sind zwei Schritte, und ein beliebiges Wort gibt keine Regel her.",
      misconception:
        "In einem Schritt dürfen mehrere Nichtterminale ersetzt werden",
    },
  },
  {
    id: "gram-regulaer-ab",
    title: "Erst a, dann b",
    subtitle: "Eine reguläre Grammatik entwerfen",
    description:
      "Das Funksignal besteht aus mindestens einem a, gefolgt von mindestens einem b: ab, aab, abb, aabb und so weiter. Schreibe eine reguläre Grammatik mit dem Startsymbol S, die genau diese Wörter erzeugt. Reguläre Regeln haben rechts nur ε, ein Zeichen oder ein Zeichen mit einem Nichtterminal dahinter (A → aB). Du darfst höchstens 8 Regeln verwenden. Im Editor kannst du Wörter ausprobieren.",
    concept: "Reguläre Grammatik entwerfen",
    difficulty: 3,
    language: "automaton",
    setups: rounds(
      {
        machine: { name: "funksignal", context: "Funksignal mit Regelwerk" },
        kind: "dea",
        alphabet: ["a", "b"],
        reference: aPlusBPlus,
        grammar: { aufgabe: "entwerfen", regular: true, maxRules: 8 },
        machineLabels: { a: "Signal a", b: "Signal b" },
      },
      { count: 4, maxLength: 8 },
      ["ab", "aab", "abb", "aabb", "a", "b", "", "ba", "aba", "abab"],
      [
        "aaaabbbb",
        "aaaaaaaaaabbbbbb",
        "aaaaaaaaaaaaaa",
        "bbbbbbbbbbbb",
        "aaaaaaab",
      ],
    ),
    available: GRAPH,
    starter: grammarDoc({ regeln: "" }),
    solution: grammarDoc({ regeln: "S -> aA\nA -> aA | bB\nB -> bB | ε" }),
    hint: "Jedes Nichtterminal steht dafür, was als Nächstes noch kommen darf. Wann darf das Wort enden?",
    tips: [
      "Überlege, in welchen Phasen das Signal sein kann: erst a, dann b. Jede Phase bekommt ein Nichtterminal.",
      "Das erste a muss sein: S → aA. A darf weitere a erzeugen oder zu den b wechseln. Wann endet das Wort?",
      "Fünf Regeln: S → aA, A → aA, A → bB, B → bB und B → ε. Alternativ darf A direkt enden: A → aA | bB | b und B → bB | b.",
    ],
    check: {
      prompt: "Wann endet eine Ableitung in einer regulären Grammatik?",
      answer:
        "Sobald eine Regel ohne Nichtterminal rechts angewendet wird, etwa B → ε.",
      distractors: [
        "Sobald das erzeugte Wort alle Zeichen des Alphabets mindestens einmal enthält.",
        "Sobald dasselbe Nichtterminal zum zweiten Mal in der Satzform vorkommt.",
      ],
      explanation:
        "Solange rechts ein Nichtterminal steht, geht die Ableitung weiter. Eine Regel wie B → ε oder A → a lässt es verschwinden. Im Automaten entspricht das einem Endzustand.",
      misconception: "Eine Ableitung endet, wenn alle Zeichen vorkamen",
    },
  },
  {
    id: "gram-entwerfen-anbn",
    title: "Grammatik für aⁿbⁿ",
    subtitle: "Kontextfrei statt regulär",
    description:
      "Die Hydraulikpresse fährt n Takte hoch (a) und danach genau n Takte herunter (b), mit n ≥ 1: ab, aabb, aaabbb. Schreibe eine kontextfreie Grammatik mit dem Startsymbol S, die genau diese Wörter erzeugt. Ein Nichtterminal darf in einer Regel an beliebiger Stelle stehen. Du darfst höchstens 4 Regeln verwenden. Probiere Wörter im Editor aus.",
    concept: "Kontextfreie Grammatik entwerfen",
    difficulty: 4,
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "pressenregeln",
          context: "Regeln der Hydraulikpresse",
        },
        kind: "dea",
        alphabet: ["a", "b"],
        language: { name: "anbn" },
        grammar: { aufgabe: "entwerfen", maxRules: 4 },
        machineLabels: { a: "Takt hoch", b: "Takt runter" },
      },
      { count: 4, maxLength: 12 },
      ["ab", "aabb", "aaabbb", "", "a", "b", "aab", "abb", "ba", "abab"],
      [
        "aaaabbbb",
        "aaaaaaaabbbbbbbb",
        "aaaaaaaabbbbbbb",
        "aaaaaaaaaaaabbbbbbbbbbbb",
        "abba",
      ],
    ),
    available: GRAPH,
    starter: grammarDoc({ regeln: "" }),
    solution: grammarDoc({ regeln: "S -> aSb | ab" }),
    hint: "Wie entsteht aus einem Wort der Sprache das nächstlängere?",
    tips: [
      "Das kürzeste Wort ist ab. Das nächste, aabb, entsteht, indem man um ab außen ein a und ein b setzt.",
      "Das Nichtterminal steht dafür in der Mitte der Regel: links ein a, dann S, rechts ein b. So kannst du innen weiter ableiten.",
      "Zwei Regeln reichen: S → aSb und S → ab. Mit S → aSb | ε würdest du auch das leere Wort erzeugen, das gehört nicht dazu.",
    ],
    check: {
      prompt: "Warum erzeugt keine reguläre Grammatik die Sprache aⁿbⁿ?",
      answer:
        "Das Nichtterminal müsste mitten im Wort stehen, bei regulären Regeln steht es ganz hinten.",
      distractors: [
        "Reguläre Grammatiken dürfen höchstens zwei verschiedene Zeichen pro Regel verwenden.",
        "Reguläre Grammatiken dürfen jedes Nichtterminal nur in einer einzigen Regel benutzen.",
      ],
      explanation:
        "Um a und b gleich oft zu erzeugen, setzt man außen ein a und ein b um ein Teilwort. Dafür muss das Nichtterminal zwischen den Zeichen stehen. Regulär wächst das Wort nur an einem Ende, der Automat kann nicht zählen.",
      misconception: "Reguläre Grammatiken können beliebig weit zählen",
    },
  },
  pick(a5old, "keller-klammern"),
  pick(a5old, "keller-anbn"),
  {
    id: "keller-klammern2",
    title: "Runde und eckige Klammern",
    subtitle: "Der Keller merkt sich die Art",
    description:
      "Der Formelprüfer liest Ausdrücke mit zwei Klammerarten, ( ) und [ ]. Jede Klammer muss von ihrer eigenen Art geschlossen werden: „([])“ und „[()]“ sind richtig, „([)]“ und „(]“ nicht. Im Editor stehen die Übergänge für die runden Klammern. Ergänze die eckigen, sodass der Kellerautomat genau die richtig geklammerten Ausdrücke akzeptiert. Höchstens 3 Zustände.",
    concept: "Keller mit mehreren Symbolen",
    difficulty: 4,
    role: "transfer",
    language: "automaton",
    setups: rounds(
      kellerBase(
        { name: "formelpruefer", context: "Formelprüfer im Taschenrechner" },
        ["(", ")", "[", "]"],
        ["(", "["],
        "klammern2",
        {
          "(": "runde auf",
          ")": "runde zu",
          "[": "eckige auf",
          "]": "eckige zu",
          "#": "Kellerboden",
        },
      ),
      { count: 4, maxLength: 14 },
      [
        "",
        "()",
        "[]",
        "([])",
        "[()]",
        "([)]",
        "(]",
        "[(])",
        "(()",
        "([]",
        ")(",
        "[".repeat(6) + "]".repeat(6),
        "(".repeat(6) + "]".repeat(6),
      ],
      [
        "([()])",
        "[[[[]]]]",
        "(([[([])]]))",
        "(([[([])]])",
        "(([[([])]]]",
        "[](())[]",
        TIEF_GEMISCHT,
        TIEF_GEMISCHT.slice(0, -1) + "]",
      ],
    ),
    available: GRAPH,
    starter: json({
      ...klammern2,
      transitions: klammern2.transitions.filter(
        (t) => t.read !== "[" && t.read !== "]",
      ),
    }),
    solution: json(klammern2),
    hint: "Die eckigen Klammern verhalten sich wie die runden. Was muss der Keller zusätzlich unterscheiden?",
    tips: [
      "Schaue dir die Übergänge der runden Klammern an: Eine öffnende legt ein Symbol ab, eine schließende nimmt genau dieses Symbol weg.",
      "Für „[“ legst du ein anderes Symbol auf den Keller. Bei „]“ muss oben dieses Symbol liegen, sonst bleibt der Automat stecken.",
      "Zwei neue Übergänge im Zustand q0: „[“ legt „[“ auf den Keller, „]“ nimmt „[“ weg.",
    ],
    check: {
      prompt:
        "Warum reicht ein einziges Kellersymbol für beide Klammerarten nicht?",
      answer:
        "Beim Schließen muss bekannt sein, welche Art zuletzt geöffnet wurde.",
      distractors: [
        "Ein Kellersymbol darf nur einmal im Keller liegen, sonst bleibt er stecken.",
        "Der Keller würde bei mehr als vier offenen Klammern überlaufen und abbrechen.",
      ],
      explanation:
        "Mit nur einem Symbol zählt der Keller die offenen Klammern, aber vergisst die Art. „([)]“ wäre dann fälschlich in Ordnung. Dieser Kellerautomat ist deterministisch: In jeder Lage passt höchstens ein Übergang.",
      misconception: "Der Keller zählt nur, er merkt sich keine Reihenfolge",
    },
  },
  {
    id: "gram-palindrom",
    title: "Gespiegelt aus der Grammatik",
    subtitle: "Eine kontextfreie Grammatik für w c wᴿ",
    description:
      "Der Code des Schließfachs ist gespiegelt: erst ein Wort w aus a und b, dann das Trennzeichen c, dann w rückwärts. Richtig sind „c“, „abcba“ und „aacaa“, falsch sind „abcab“ und „abc“. Schreibe eine kontextfreie Grammatik mit dem Startsymbol S, die genau diese Codes erzeugt. Du darfst höchstens 5 Regeln verwenden. Im Editor kannst du Wörter ausprobieren.",
    concept: "Grammatik entwerfen und spiegeln",
    difficulty: 4,
    role: "transfer",
    language: "automaton",
    setups: rounds(
      {
        machine: {
          name: "spiegelregeln",
          context: "Regeln für gespiegelte Codes",
        },
        kind: "dea",
        alphabet: ["a", "b", "c"],
        language: { name: "wcwr" },
        grammar: { aufgabe: "entwerfen", maxRules: 5 },
        machineLabels: { a: "Taste a", b: "Taste b", c: "Trennzeichen" },
      },
      { count: 4, maxLength: 11 },
      [
        "c",
        "aca",
        "abcba",
        "abc",
        "bcb",
        "abcab",
        "",
        "ab",
        "cc",
        "abbabcbabba",
        "abbabcbabaa",
      ],
      ["bbcbb", "aabcbaa", "bcab", "aabbcbbaa", "abbabcbabba", "abbabcbabaa"],
    ),
    available: GRAPH,
    starter: grammarDoc({ regeln: "" }),
    solution: grammarDoc({ regeln: "S -> aSa | bSb | c" }),
    hint: "Jeder längere Code entsteht aus einem kürzeren, indem du außen ein Zeichen und sein Spiegelbild ergänzt.",
    tips: [
      "Das kürzeste Wort ist c. Jeder längere Code entsteht, indem du um einen kürzeren außen ein Zeichen links und das gleiche rechts setzt.",
      "Außen kann ein a-Paar oder ein b-Paar stehen. Beide Fälle brauchen eine eigene Regel, in der S in der Mitte bleibt.",
      "Drei Regeln: S → aSa, S → bSb und S → c. Die c-Regel beendet die Ableitung, ohne sie wird kein Wort fertig.",
    ],
    check: {
      prompt: "Warum erzeugt S → aSa | bSb | c das Wort „abcab“ nicht?",
      answer:
        "Außen entstehen immer zwei gleiche Zeichen zugleich, deshalb ist jedes Wort gespiegelt.",
      distractors: [
        "Das Zeichen c darf nur am Ende eines Wortes stehen und nicht mittendrin.",
        "Die Regel S → aSa darf in einer Ableitung nur ein einziges Mal benutzt werden.",
      ],
      explanation:
        "Jede Anwendung von S → aSa oder S → bSb setzt links und rechts dasselbe Zeichen. In „abcab“ steht links vom c „ab“, rechts aber ebenfalls „ab“ statt „ba“: Das ist nicht gespiegelt.",
      misconception: "Gespiegelt und wiederholt ist dasselbe",
    },
  },
  pick(a5old, "gram-kontextfrei"),
];

/** Verteilt die richtige Antwort gleichmäßig auf die drei Positionen (Reihenfolge der Distraktoren bleibt). */
function placeAnswer(task: Task, position: number): Task {
  const check = task.check;
  if (!check) return task;
  const right = check.options.find((o) => o.id === check.correct)!;
  const wrong = check.options.filter((o) => o.id !== check.correct);
  const labels = wrong.map((o) => o.label);
  labels.splice(position, 0, right.label);
  return {
    ...task,
    check: {
      ...check,
      options: labels.map((label, i) => ({ id: String(i), label })),
      correct: String(position),
    },
  };
}

/**
 * Programmaufgaben lesen ein Band unbekannter Länge und Zusammensetzung: Ihre Welt ist variabel.
 * Alle Automaten- und Grammatikaufgaben haben dagegen eine feste Aufgabe (eine Welt für alle).
 */
const spread = (tasks: Task[], offset: number) =>
  tasks.map((task, k) => {
    const placed = placeAnswer(task, (offset + k) % 3);
    return (task.universeSetup as AutomatSetup).mode === "program"
      ? { ...placed, variableWorld: true }
      : placed;
  });

export const automatKapitel1 = spread(
  worldTasks("automat", "welt-automat", kapitel1),
  0,
);
export const automatKapitel2 = spread(
  worldTasks("automat", "welt-automat-bauen", kapitel2),
  10,
);
export const automatKapitel3 = spread(
  worldTasks("automat", "welt-automat-ausgabe", kapitel3),
  20,
);
export const automatKapitel4 = spread(
  worldTasks("automat", "welt-automat-keller", kapitel4),
  30,
);

export const automatTasks = [
  ...automatKapitel1,
  ...automatKapitel2,
  ...automatKapitel3,
  ...automatKapitel4,
];

/** Reference automata and rounds, exported for the tests. */
export const automatReferences = {
  drehkreuz,
  codeschloss,
  gerade,
  endetAufAb,
  ampel,
  pruefstation,
  getraenke,
  etikett,
  gleichAbBis4,
  klammern,
  anbn,
  gramRegulaer,
  wcwr,
  ableiten,
  ausdruck,
  lichtschalter,
  enthaeltAb,
  aufzug,
  bModDrei,
  beginntMitA,
  beginntNichtMitA,
  passwort,
  waschmaschine,
  praefixAb,
  abFolgeTeil,
  abFolge,
  reihenfolge,
  ohneAaa,
  endetAufB4,
  endetAufB2,
  zweiSchalter,
  durchDrei,
  invertierer,
  flanke,
  parkhaus,
  bezeichner,
  inkrement,
  aPlusBPlus,
  klammern2,
  palindromGrammatik,
  gleichAbKeller,
};
