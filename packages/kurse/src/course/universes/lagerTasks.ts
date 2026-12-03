import type { Task } from "../engine.ts";
import { worldTasks } from "./worldTasks.ts";
import {
  bubbleTravel,
  heapInsert,
  insertionLookBudget,
  insertionTravel,
  INSERTION_SLACK,
  QUICKSORT_SLACK,
  quicksortHandling,
  reverseHandling,
  reverseBudget,
  STABLE_SLACK,
  stableSelectionTravel,
  type LagerAnswer,
  type LagerRandomKind,
  type LagerSetup,
} from "./lager.ts";

const setups = (...items: LagerSetup[]) => items;
const movement = ["armLeft", "armRight", "grab", "drop"];

// ---------------------------------------------------------------- Bausteine für die neuen Kapitel

/** Zufallsrunde einer Art; wird an jedes Setup gehängt, damit der Lernbetrieb nie eine feste Runde zeigt. */
const rnd = (
  kind: LagerRandomKind,
  min: number,
  max: number,
  values: [number, number] = [1, 9],
) => ({
  random: { kind, min, max, values },
});
/** Aufgaben, deren Inhalt sich geändert hat, bekommen eine höhere Version. */
const bumpVersion = (tasks: Task[], ids: string[], version = 2) => {
  for (const id of ids) tasks.find((item) => item.id === id)!.version = version;
};
/** Heap-Array eines Suchbaums, in den die Werte der Reihe nach eingefügt werden. */
export const heap = (depth: number, order: number[]): number[] => {
  const nodes: number[] = Array(2 ** depth - 1).fill(0);
  for (const value of order)
    if (!heapInsert(nodes, value)) throw new Error("Turm zu niedrig");
  return nodes;
};
export const sortedDistinct = (n: number, lo: number, step: number) =>
  Array.from({ length: n }, (_, i) => lo + i * step);

/** Sortierte Reihen für die Suchaufgaben. */
const ROW8 = [2, 5, 8, 11, 14, 17, 20, 23];
const ROW11 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33];
/** Blicke, die eine binäre Suche in einer Reihe höchstens braucht. */
const halving = (crates: number[]) => Math.floor(Math.log2(crates.length)) + 1;
/** Lineare Suche im sortierten Regal: Blicke bis zur ersten Kiste, die nicht kleiner ist. */
const sortedLinear = (crates: number[], key: number): LagerSetup => ({
  crates,
  inputs: [key],
  answer: "position",
  maxLooks: Math.min(
    crates.length,
    crates.filter((crate) => crate < key).length + 1,
  ),
  ...rnd("sortedLinear", 6, 10, [1, 40]),
});
/** Binäre Suche mit Blick-Budget. */
const sortedRow = (
  crates: number[],
  key: number,
  answer: LagerAnswer,
): LagerSetup => ({
  crates,
  inputs: [key],
  answer,
  maxLooks: halving(crates),
  ...rnd("sortedSearch", 8, 14, [1, 40]),
});
/** Sortierte Reihe mit doppelten Zahlen: erstes Vorkommen. */
const dupRow = (crates: number[], key: number): LagerSetup => ({
  crates,
  inputs: [key],
  answer: "firstPosition",
  maxLooks: halving(crates) + 1,
  ...rnd("sortedDup", 8, 14, [1, 5]),
});

/** Der Arm fährt auf Platz `ziel`, in der aktuellen Reihe. */
const fahreZu =
  "def fahre_zu(ziel):\n    while arm_position() < ziel:\n        arm_right()\n    while arm_position() > ziel:\n        arm_left()\n\n";
/** Tauscht zwei Kisten des Regals mit einem Tauschgriff. */
const tausche =
  "def tausche(a, b):\n    if a != b:\n        fahre_zu(b)\n        grab()\n        fahre_zu(a)\n        swap()\n        fahre_zu(b)\n        drop()\n\n";
const sortTools = [
  ...movement,
  "swap",
  "crateValue",
  "crateAt",
  "armPosition",
  "slotCount",
  "repeat",
  "for",
  "while",
  "if",
  "set",
  "change",
  "logic",
  "math",
  "define",
  "call",
];

/** Teil von Mergesort: kopiert einen Bereich nach hinten und mischt ihn sortiert zurück. */
const merge =
  "def zusammenfuehren(links, mitte, rechts):\n    for i in range(links, rechts + 1):\n        fahre_zu(i)\n        grab()\n        arm_back()\n        drop()\n        arm_front()\n    i = links\n    j = mitte + 1\n    for k in range(links, rechts + 1):\n        if j > rechts or (i <= mitte and aux_at(i) <= aux_at(j)):\n            quelle = i\n            i = i + 1\n        else:\n            quelle = j\n            j = j + 1\n        fahre_zu(quelle)\n        arm_back()\n        grab()\n        arm_front()\n        fahre_zu(k)\n        drop()\n\n";
const mergeSort =
  "def sortiere(links, rechts):\n    if links < rechts:\n        mitte = slot_middle(links, rechts)\n        sortiere(links, mitte)\n        sortiere(mitte + 1, rechts)\n        zusammenfuehren(links, mitte, rechts)\n\nsortiere(0, slot_count() - 1)\n";
const quickSort =
  "def quicksort(links, rechts):\n    if links < rechts:\n        pivot = crate_at(rechts)\n        grenze = links\n        for j in range(links, rechts):\n            if crate_at(j) < pivot:\n                tausche(grenze, j)\n                grenze = grenze + 1\n        tausche(grenze, rechts)\n        quicksort(links, grenze - 1)\n        quicksort(grenze + 1, rechts)\n\nquicksort(0, slot_count() - 1)\n";

/** Selection Sort: Die Funktion `bringe` setzt die kleinste Kiste des unfertigen Teils an `start`. */
const selectionLoop = (bringe: string) =>
  `for start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    ${bringe}\n`;

export const stackTools = [
  ...movement,
  "armPosition",
  "stackHeight",
  "stackTop",
  "heldValue",
];

const towerMoves = [
  "towerEnter",
  "towerLeft",
  "towerRight",
  "towerUp",
  "towerExit",
];
const treeReading = [
  ...towerMoves,
  "nodeValue",
  "hasLeft",
  "hasRight",
  "if",
  "define",
  "call",
  "write",
];
/** Kapitel „Ordnung im Regal“ (Jg. 10): Plätze, Index, Tauschen, Maximum, Minimum, Zählen. */
const ordnungImRegal = worldTasks("lager", "welt-lager", [
  {
    id: "lager-erste-umlagerung",
    title: "Die erste Umlagerung",
    subtitle: "Greifen, fahren, absetzen",
    description:
      "Die Kiste ganz links soll auf den letzten Platz rechts. Greife sie, fahre den Arm hinüber und setze sie dort ab. Am Ende ist der Greifer leer.",
    concept: "Befehlsfolge mit Zustand",
    difficulty: 1,
    setups: setups({ crates: [7, 0, 0, 0], target: [0, 0, 0, 7] }),
    available: [...movement, "repeat"],
    starter: "grab()\n",
    solution: "grab()\nfor _ in range(3):\n    arm_right()\ndrop()\n",
    hint: "Der Arm trägt die Kiste mit, solange er sie hält.",
    tips: [
      "Ein Befehl wirkt immer auf den Platz direkt unter dem Arm.",
      "Zähle die Plätze: Von Platz 0 bis Platz 3 sind es drei Fahrten. Eine Wiederholung erspart dir gleiche Befehle.",
      "Die Kiste muss im Greifer sein, bevor der Arm losfährt, und sie darf erst am Ziel wieder los.",
    ],
    check: {
      prompt: "Was gilt direkt nach „Kiste greifen“?",
      answer: "Die Kiste ist im Greifer, der Platz darunter ist leer.",
      distractors: [
        "Die Kiste ist im Greifer und liegt zugleich noch auf dem Platz.",
        "Die Kiste bleibt liegen, der Greifer merkt sich nur ihre Zahl.",
      ],
      explanation:
        "Greifen verschiebt die Kiste vom Platz in den Greifer, es kopiert sie nicht. Erst „Kiste absetzen“ legt sie auf einem leeren Platz wieder ab.",
      misconception:
        "Greifen kopiert die Kiste, sie liegt danach noch auf dem Platz",
    },
  },
  {
    id: "lager-dreieckstausch",
    title: "Zwei Kisten tauschen",
    subtitle: "Der freie Platz als Zwischenablage",
    description:
      "Die beiden Kisten links sollen die Plätze tauschen. Der Arm kann nur eine Kiste halten und nur auf freie Plätze absetzen.",
    concept: "Dreieckstausch",
    difficulty: 2,
    setups: setups({ crates: [4, 9, 0], target: [9, 4, 0] }),
    available: movement,
    solution:
      "arm_right()\ngrab()\narm_right()\ndrop()\narm_left()\narm_left()\ngrab()\narm_right()\ndrop()\narm_right()\ngrab()\narm_left()\narm_left()\ndrop()\n",
    hint: "Überlege vorher, welche Kiste wohin muss und in welcher Reihenfolge.",
    tips: [
      "Der Arm kann nur eine Kiste halten. Welcher Platz muss zuerst frei werden, damit die zweite Kiste dorthin kann?",
      "Drei Umsetzungen genügen: eine Kiste auf den freien Platz, die andere an den Platz der ersten, die erste vom freien Platz an ihr Ziel.",
      "Plane den Weg des Arms, bevor du Befehle setzt: Wie viele Plätze liegen zwischen den Stationen?",
    ],
    check: {
      prompt:
        "Warum braucht man beim Tauschen nur mit Greifen und Absetzen einen dritten Platz?",
      answer: "Weil die erste Kiste sonst keinen freien Platz fände.",
      distractors: [
        "Weil der Arm zwischen zwei Plätzen nicht abbiegen kann.",
        "Weil eine Kiste nur über einen Zwischenstopp absetzen darf.",
      ],
      explanation:
        "Der dritte Platz übernimmt die Rolle einer Hilfsvariablen. Ohne ihn würde ein Wert überschrieben.",
      misconception:
        "Zwei Werte lassen sich ohne Zwischenspeicher direkt vertauschen",
    },
  },
  {
    id: "lager-zahl-melden",
    title: "Die Zahl ablesen",
    subtitle: "Ein Sensor liefert, die Ausgabe meldet",
    description:
      "Über dem Arm steht eine Kiste mit einer Zahl. Lies die Zahl mit dem Sensor „Zahl unter dem Arm“ ab und melde sie mit „gib … aus“. Die Regale und ihre Zahlen sind in jeder Runde anders.",
    concept: "Sensor und Ausgabe",
    difficulty: 2,
    setups: setups(
      {
        crates: [7, 3, 5],
        answer: "armValue",
        random: { min: 2, max: 6, values: [1, 40] },
      },
      {
        crates: [31],
        answer: "armValue",
        random: { min: 2, max: 6, values: [1, 40] },
      },
      {
        crates: [12, 12, 4, 9],
        answer: "armValue",
        random: { min: 2, max: 6, values: [1, 40] },
      },
    ),
    caseNames: [
      "Drei Kisten",
      "Nur eine Kiste",
      "Gleiche Zahlen nebeneinander",
    ],
    available: ["crateValue", "write"],
    solution: "write(crate_value())\n",
    hint: "Ein Sensor liefert einen Wert. Du kannst ihn überall einsetzen, wo eine Zahl gebraucht wird.",
    tips: [
      "Der Sensor „Zahl unter dem Arm“ verändert nichts im Regal, er liest nur.",
      "„gib … aus“ hat ein Feld für den Wert, der gemeldet werden soll.",
      "Setze den Sensor in dieses Feld.",
    ],
    check: {
      prompt:
        "Was passiert mit der Kiste, wenn du ihre Zahl mit dem Sensor ablesen lässt?",
      answer: "Nichts: Die Kiste bleibt liegen, du bekommst nur ihre Zahl.",
      distractors: [
        "Der Arm hebt die Kiste hoch und hält sie fest.",
        "Die Kiste wird vom Platz entfernt, ihre Zahl wird gemeldet.",
      ],
      explanation:
        "Ein Sensor schaut nur nach und liefert einen Wert. Verändern können nur Befehle wie Greifen und Absetzen.",
      misconception: "Ablesen und Greifen sind dasselbe",
    },
  },
  {
    id: "lager-merken",
    title: "Eine Zahl merken",
    subtitle: "Die Variable als Gedächtnis",
    description:
      "Auf den ersten beiden Plätzen stehen Kisten, der Arm steht über dem ersten. Melde zuerst die Zahl der zweiten Kiste und danach die Zahl der ersten. Der Sensor sieht aber nur den Platz unter dem Arm: Merke dir die erste Zahl in einer Variablen, bevor du fährst. Die Zahlen sind in jeder Runde andere.",
    concept: "Variable als Gedächtnis",
    difficulty: 2,
    setups: setups(
      {
        crates: [7, 3, 5],
        answer: "pairReverse",
        random: { min: 2, max: 6, values: [1, 40] },
      },
      {
        crates: [4, 9],
        answer: "pairReverse",
        random: { min: 2, max: 6, values: [1, 40] },
      },
      {
        crates: [8, 8, 2, 6],
        answer: "pairReverse",
        random: { min: 2, max: 6, values: [1, 40] },
      },
    ),
    caseNames: ["Drei Kisten", "Genau zwei Kisten", "Zwei gleiche Zahlen"],
    available: ["armRight", "crateValue", "set", "write"],
    solution:
      "erste = crate_value()\narm_right()\nwrite(crate_value())\nwrite(erste)\n",
    hint: "Was der Sensor jetzt sieht, ist nach der Fahrt nicht mehr zu sehen. Eine Variable behält es.",
    tips: [
      "Nach der Fahrt steht der Arm über der zweiten Kiste. Wo ist dann die Zahl der ersten?",
      "Speichere die erste Zahl in einer Variablen, bevor der Arm fährt.",
      "Gib am Ende die Variable aus, nicht noch einmal den Sensor.",
    ],
    check: {
      prompt:
        "Warum reicht es nicht, nach der Fahrt die Zahl der ersten Kiste noch einmal mit dem Sensor zu lesen?",
      answer:
        "Der Sensor sieht nur unter dem Arm, und der Arm ist weitergefahren.",
      distractors: [
        "Der Sensor kann nur einmal pro Programm benutzt werden.",
        "Die erste Kiste ist nach dem Lesen aus dem Regal verschwunden.",
      ],
      explanation:
        "Der Sensor kennt nur den Platz unter dem Arm. Eine Variable speichert den Wert, bis du ihn brauchst.",
      misconception: "Der Sensor kann jede Kiste jederzeit lesen",
    },
  },
  {
    id: "lager-tracetabelle",
    title: "Die Tracetabelle der Summe",
    subtitle: "Die Belegung einer Variablen mitschreiben",
    description:
      "Die Variable last addiert Platz für Platz die Zahlen der Kisten; leere Plätze zählen 0. Das Startprogramm rechnet das schon. Ergänze die Ausgabe so, dass der Stand von last für jeden Platz mit „gib … aus“ gemeldet wird: Du erzeugst eine Tracetabelle, eine Zahl pro Platz.",
    concept: "Tracetabelle: Belegung einer Variablen je Durchlauf",
    difficulty: 3,
    setups: setups({ crates: [3, 0, 5, 2], answer: "trace" }),
    available: [
      "armRight",
      "crateValue",
      "slotCount",
      "repeat",
      "set",
      "math",
      "write",
    ],
    starter:
      "last = crate_value()\nfor _ in range(slot_count() - 1):\n    arm_right()\n    last = last + crate_value()\n",
    solution:
      "last = crate_value()\nwrite(last)\nfor _ in range(slot_count() - 1):\n    arm_right()\n    last = last + crate_value()\n    write(last)\n",
    hint: "Eine Zeile der Tracetabelle ist der Stand von last, nachdem die Kiste addiert wurde.",
    tips: [
      "Eine Tracetabelle hat pro Platz eine Zeile. Mit „gib … aus“ schreibst du genau diese Zeile.",
      "Die Ausgabe gehört direkt unter die Zeile, die last verändert. Davor wäre der Wert noch der alte. Der erste Platz bekommt seine Zeile schon vor der Schleife.",
      "Bei n Plätzen sollen n Zahlen herauskommen, auch bei leeren Plätzen. Dann wiederholt sich der Wert einfach.",
    ],
    check: {
      prompt:
        "Das Regal enthält die Kisten 4, 0, 6, 3. Tracetabelle von last nach Durchlauf 0, 1, 2, 3: 4, 4, ?, 13. Welche Belegung gehört an die Stelle des Fragezeichens?",
      answer: "10, denn zu 4 kommt die Kiste 6 dazu, also 4 + 6.",
      distractors: [
        "6, denn das ist die Zahl der Kiste in diesem Durchlauf.",
        "4, denn last wird nur bei einer leeren Kiste neu berechnet.",
      ],
      explanation:
        "last merkt sich die Summe aller bisherigen Kisten, nicht nur die aktuelle. Die Tabelle zeigt die Belegung nach jedem Durchlauf: 4, 4, 10, 13.",
      misconception: "Die Variable zeigt nur den Wert des aktuellen Durchlaufs",
    },
    requirements: { types: ["repeat"] },
  },
  {
    id: "lager-reihe-rueckwaerts",
    title: "Die Reihe rückwärts vorlesen",
    subtitle: "Eine Schleife mit Zählvariable",
    description:
      "Die Kamera liest mit „Zahl auf Platz …“ jeden Platz, ohne dass der Arm fährt. Melde die Zahlen der Reihe von rechts nach links: zuerst den letzten Platz, zuletzt Platz 0. Das Regal ist in jeder Runde anders lang.",
    concept: "Zählschleife: der Zähler als Platznummer",
    difficulty: 3,
    setups: setups(
      {
        crates: [4, 9, 7, 2],
        answer: "reverseRow",
        random: { min: 4, max: 8, values: [1, 30] },
      },
      {
        crates: [5],
        answer: "reverseRow",
        random: { min: 4, max: 8, values: [1, 30] },
      },
      {
        crates: [3, 3, 8, 3, 1],
        answer: "reverseRow",
        random: { min: 4, max: 8, values: [1, 30] },
      },
    ),
    caseNames: ["Vier Kisten", "Nur ein Platz", "Gleiche Zahlen"],
    available: ["crateAt", "slotCount", "for", "set", "math", "write"],
    solution:
      "for i in range(slot_count()):\n    write(crate_at(slot_count() - 1 - i))\n",
    hint: "Der Zähler läuft von links nach rechts. Rechne aus ihm die Platznummer, die du gerade lesen willst.",
    tips: [
      "Die Schleife zählt i = 0, 1, 2, … Der Platz soll aber von hinten gezählt werden.",
      "Der letzte Platz heißt „Anzahl Plätze minus 1“.",
      "Ziehe den Zähler vom Platz ganz hinten ab: Beim ersten Durchlauf bekommst du den letzten Platz.",
    ],
    check: {
      prompt:
        "Das Regal hat 5 Plätze. Welche Platznummer wird im Durchlauf mit i = 1 gelesen, wenn von rechts gelesen wird?",
      answer: "Platz 3, denn 5 − 1 − 1 ergibt die Platznummer 3.",
      distractors: [
        "Platz 1, denn der Zähler ist die Platznummer.",
        "Platz 4, denn von rechts beginnt die Zählung bei 5.",
      ],
      explanation:
        "Der Zähler i zählt die Durchläufe, nicht die Plätze. Die Rechnung Anzahl − 1 − i macht daraus die Platznummer von rechts.",
      misconception: "Der Zähler einer Schleife ist immer die Platznummer",
    },
  },
  {
    id: "lager-luecken-zaehlen",
    title: "Leere Plätze zählen",
    subtitle: "Die erste Bedingung",
    description:
      "Manche Plätze im Regal sind leer. Der Sensor „Platz leer?“ sagt, ob unter dem Arm keine Kiste steht. Fahre das Regal einmal ab, zähle die leeren Plätze in einer Variablen und melde die Anzahl am Ende mit „gib … aus“. Das Regal ist jede Runde anders.",
    concept: "Bedingung: nur zählen, wenn es zutrifft",
    difficulty: 3,
    setups: setups(
      {
        crates: [3, 0, 5, 2, 0],
        answer: "gaps",
        ...rnd("inventory", 4, 7),
      },
      {
        crates: [4, 6, 2, 8],
        answer: "gaps",
        ...rnd("inventory", 4, 7),
      },
      {
        crates: [0, 0, 7, 0],
        answer: "gaps",
        ...rnd("inventory", 4, 7),
      },
      {
        crates: [0, 1, 0, 1, 1],
        answer: "gaps",
        ...rnd("inventory", 4, 7),
      },
    ),
    caseNames: [
      "Lücken mittendrin und am Ende",
      "Kein Platz ist leer",
      "Die meisten Plätze sind leer",
      "Erster Platz leer",
    ],
    available: [
      "armRight",
      "slotEmpty",
      "slotCount",
      "repeat",
      "if",
      "set",
      "math",
      "write",
    ],
    starter: "leer = 0\nfor _ in range(slot_count() - 1):\n    arm_right()\n",
    solution:
      "leer = 0\nif slot_empty():\n    leer = leer + 1\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if slot_empty():\n        leer = leer + 1\nwrite(leer)\n",
    hint: "Die Variable wächst nur an den Plätzen, an denen der Sensor „leer“ meldet.",
    tips: [
      "Du brauchst eine Variable, die sich merkt, wie viele leere Plätze du schon gesehen hast.",
      "Prüfe an jedem Platz mit „wenn“, ob er leer ist. Nur dann wird gezählt.",
      "Der erste Platz wird geprüft, bevor der Arm fährt, alle anderen nach jeder Fahrt. Die Ausgabe kommt hinter die Schleife.",
    ],
    check: {
      prompt:
        "Das Regal hat vier Plätze, nur der dritte ist leer. Wie oft wird die Zählvariable erhöht?",
      answer: "Einmal, denn nur an dem leeren Platz trifft die Bedingung zu.",
      distractors: [
        "Viermal, denn die Bedingung wird an jedem Platz geprüft.",
        "Dreimal, denn so viele Plätze sind belegt.",
      ],
      explanation:
        "Die Bedingung wird an jedem Platz geprüft, aber der Zähler wächst nur, wenn sie wahr ist.",
      misconception:
        "Der Zähler wächst bei jeder Prüfung, auch wenn sie nicht zutrifft",
    },
    requirements: { types: ["if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "lager-kisten-zaehlen",
    title: "Wie viele Kisten stehen im Regal?",
    subtitle: "Zählen mit einer Variablen",
    description:
      "Im Regal sind manche Plätze leer (Zahl 0). Fahre das Regal einmal ab und zähle in einer Variablen, auf wie vielen Plätzen eine Kiste steht. Gib die Anzahl am Ende mit „gib … aus“ aus. Das Regal ist jede Runde anders. Das Gerüst im Editor fährt schon alle Plätze ab.",
    concept: "Zählen mit Bedingung",
    difficulty: 3,
    setups: setups(
      {
        crates: [3, 0, 5, 2, 0],
        answer: "count",
        ...rnd("inventory", 4, 7),
      },
      { crates: [4, 6, 2, 8], answer: "count", ...rnd("inventory", 4, 7) },
      { crates: [0, 0, 7, 0], answer: "count", ...rnd("inventory", 4, 7) },
      { crates: [0, 1, 0, 1, 1], answer: "count", ...rnd("inventory", 4, 7) },
    ),
    caseNames: [
      "Lücken mittendrin und am Ende",
      "Kein Platz ist leer",
      "Nur eine einzige Kiste",
      "Kisten mit der Zahl 1",
    ],
    available: [
      "armRight",
      "crateValue",
      "slotCount",
      "repeat",
      "for",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "write",
    ],
    starter:
      "for i in range(slot_count()):\n    if i < slot_count() - 1:\n        arm_right()\n",
    solution:
      "anzahl = 0\nfor i in range(slot_count()):\n    if crate_value() != 0:\n        anzahl = anzahl + 1\n    if i < slot_count() - 1:\n        arm_right()\nwrite(anzahl)\n",
    hint: "Eine Variable startet bei 0 und wächst nur, wenn unter dem Arm wirklich eine Kiste steht.",
    tips: [
      "Du brauchst eine Variable, die sich merkt, wie viele Kisten du schon gesehen hast.",
      "Prüfe an jedem Platz, ob die Zahl unter dem Arm von 0 verschieden ist. Nur dann wird gezählt.",
      "Setze die Variable vor der Schleife auf 0 und gib sie erst nach der Schleife aus. Das Zählen gehört vor die Weiterfahrt des Arms.",
    ],
    check: {
      prompt:
        "Das Regal enthält 5, 0, 0, 3, 0. Welchen Wert hat die Zählvariable am Ende?",
      answer: "2, denn nur bei den Kisten 5 und 3 wird um 1 erhöht.",
      distractors: [
        "8, denn die Variable zählt die Zahlen der Kisten zusammen.",
        "5, denn die Variable hält die Zahl der Plätze des Regals.",
      ],
      explanation:
        "Zählen heißt: bei jedem Treffer um 1 erhöhen, nicht den Wert der Kiste addieren. Leere Plätze zählen nicht mit.",
      misconception: "Zählen und Aufsummieren sind dasselbe",
    },
    requirements: { types: ["if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "lager-schwerste-kiste",
    title: "Die größte Zahl melden",
    subtitle: "Maximum beim Abfahren merken",
    description:
      "Fahre einmal an der ganzen Reihe entlang und merke dir die größte Zahl in einer Variablen. Gib sie am Ende mit „gib … aus“ aus. Das Gerüst fährt schon die Reihe ab. Die Reihe ist jede Runde anders lang.",
    concept: "Maximum suchen",
    difficulty: 4,
    setups: setups(
      {
        crates: [3, 8, 2, 5],
        expectOutput: "max",
        random: { min: 4, max: 7, values: [1, 9] },
      },
      {
        crates: [9, 1, 4],
        expectOutput: "max",
        random: { min: 4, max: 7, values: [1, 9] },
      },
      {
        crates: [1, 2, 3, 4, 6],
        expectOutput: "max",
        random: { min: 4, max: 7, values: [1, 9] },
      },
      {
        crates: [5, 5, 5, 5],
        expectOutput: "max",
        random: { min: 4, max: 7, values: [1, 9] },
      },
      {
        crates: [2, 9, 4, 7, 1],
        expectOutput: "max",
        random: { min: 4, max: 7, values: [1, 9] },
      },
    ),
    caseNames: [
      "Größte Zahl mittendrin",
      "Größte Zahl auf dem ersten Platz",
      "Größte Zahl auf dem letzten Platz",
      "Alle Zahlen gleich",
      "Größte Zahl auf Platz 1",
    ],
    available: [
      "armRight",
      "crateValue",
      "slotCount",
      "repeat",
      "if",
      "set",
      "logic",
      "math",
      "write",
    ],
    starter: "for _ in range(slot_count() - 1):\n    arm_right()\n",
    solution:
      "groesste = crate_value()\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if crate_value() > groesste:\n        groesste = crate_value()\nwrite(groesste)\n",
    hint: "Überlege, was die Variable wissen muss, bevor du die erste Kiste angesehen hast.",
    tips: [
      "Eine Variable merkt sich die bisher größte Zahl. Sie wird nur ersetzt, wenn etwas Größeres kommt.",
      "Nach jeder Fahrt vergleichst du die Zahl unter dem Arm mit der gemerkten Zahl.",
      "Lege die Variable vor der Wiederholung an. Die Ausgabe gehört hinter die Wiederholung, sonst gibst du mehrere Zahlen aus.",
    ],
    check: {
      prompt:
        "Warum startet die Variable mit der Zahl der ersten Kiste und nicht einfach mit 100?",
      answer:
        "Mit 100 wäre nie eine Kiste größer, die Variable bliebe bei 100.",
      distractors: [
        "Der Startwert ist egal, die Wiederholung überschreibt ihn sowieso.",
        "Eine Variable darf nur mit einer Zahl aus dem Regal starten.",
      ],
      explanation:
        "Der Startwert muss ein Wert sein, der wirklich vorkommt (oder kleiner als alle ist). Sonst ändert der Vergleich ihn nie.",
      misconception: "Der Startwert eines Maximums ist egal",
    },
    requirements: {
      types: ["repeat", "if"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "lager-leichteste-kiste",
    title: "Die kleinste Zahl und ihr Platz",
    subtitle: "Minimum mit Index",
    description:
      "Finde die kleinste Zahl im Regal. Gib mit „gib … aus“ zuerst die kleinste Zahl aus und danach den Platz, auf dem sie steht. Kommt die kleinste Zahl mehrfach vor, zählt der erste Platz von links. Alle Plätze sind belegt. Das Gerüst fährt schon die Reihe ab. Die Reihe ist jede Runde anders lang.",
    concept: "Minimum und Index merken",
    difficulty: 4,
    setups: setups(
      {
        crates: [6, 3, 8, 5],
        answer: "minpos",
        random: { min: 4, max: 7, values: [1, 9] },
      },
      {
        crates: [1, 4, 7, 9],
        answer: "minpos",
        random: { min: 4, max: 7, values: [1, 9] },
      },
      {
        crates: [8, 5, 3, 2],
        answer: "minpos",
        random: { min: 4, max: 7, values: [1, 9] },
      },
      {
        crates: [4, 2, 7, 2, 9],
        answer: "minpos",
        random: { min: 4, max: 7, values: [1, 9] },
      },
      {
        crates: [5, 5, 5],
        answer: "minpos",
        random: { min: 4, max: 7, values: [1, 9] },
      },
    ),
    caseNames: [
      "Kleinste Zahl mittendrin",
      "Kleinste Zahl auf Platz 0",
      "Kleinste Zahl auf dem letzten Platz",
      "Kleinste Zahl kommt zweimal vor, der erste Platz zählt",
      "Alle Zahlen gleich",
    ],
    available: [
      "armRight",
      "crateValue",
      "armPosition",
      "slotCount",
      "repeat",
      "for",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "write",
    ],
    starter:
      "kleinste = crate_value()\nplatz = 0\nfor _ in range(slot_count() - 1):\n    arm_right()\n",
    solution:
      "kleinste = crate_value()\nplatz = 0\nfor _ in range(slot_count() - 1):\n    arm_right()\n    if crate_value() < kleinste:\n        kleinste = crate_value()\n        platz = arm_position()\nwrite(kleinste)\nwrite(platz)\n",
    hint: "Was muss sich die zweite Variable merken, sobald du eine kleinere Zahl gefunden hast?",
    tips: [
      "Das geht wie beim Maximum, nur umgekehrt. Zusätzlich merkst du dir den Platz.",
      "Findest du eine kleinere Zahl, aktualisierst du zwei Variablen: die Zahl und den Platz.",
      "„Armposition“ liefert den Platz unter dem Arm. Mit „<“ statt „≤“ bleibt bei gleichen Zahlen der erste Platz stehen.",
    ],
    check: {
      prompt:
        "Das Regal enthält 4, 2, 7, 2. Welchen Platz meldet das Programm, wenn es mit „<“ vergleicht?",
      answer: "Platz 1, denn die zweite 2 ist nicht kleiner als die erste.",
      distractors: [
        "Platz 3, denn bei gleichen Zahlen gewinnt die zuletzt gefundene.",
        "Platz 0, denn die Variable beginnt mit der Zahl der ersten Kiste.",
      ],
      explanation:
        "Mit „<“ ersetzt nur eine echt kleinere Zahl die gemerkte. Eine gleich große Zahl später im Regal ändert nichts, der erste Platz bleibt.",
      misconception: "Bei gleichen Zahlen steht am Ende immer der letzte Platz",
    },
    requirements: { types: ["if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "lager-groesste-nach-hinten",
    title: "Die Größte wandert nach hinten",
    subtitle: "Ein Durchlauf von Bubblesort",
    description:
      "Gehe die Reihe von links nach rechts durch. Ist eine Zahl größer als die ihres rechten Nachbarn, tausche die beiden Kisten. Am Ende steht die größte Kiste ganz rechts. „Kisten tauschen“ setzt die gehaltene Kiste ab und nimmt gleichzeitig die Kiste darunter auf. Die Reihe ist jede Runde anders.",
    concept: "Benachbarte Werte vergleichen und tauschen",
    difficulty: 4,
    setups: setups(
      {
        crates: [6, 2, 9, 4, 1],
        maxLast: true,
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [9, 8, 7, 6],
        maxLast: true,
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [1, 2, 3],
        maxLast: true,
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [2, 1],
        maxLast: true,
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [3, 1, 2, 4],
        maxLast: true,
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [9, 2, 3, 4, 5],
        maxLast: true,
        random: { min: 4, max: 6, values: [1, 9] },
      },
    ),
    caseNames: [
      "Gemischte Reihe",
      "Umgekehrt sortiert",
      "Schon sortiert",
      "Zwei Kisten",
      "Die größte Kiste steht schon hinten",
      "Die größte Kiste steht ganz vorn",
    ],
    available: [
      ...movement,
      "swap",
      "crateValue",
      "crateAt",
      "armPosition",
      "slotCount",
      "repeat",
      "if",
      "logic",
      "math",
    ],
    solution:
      "for _ in range(slot_count() - 1):\n    if crate_value() > crate_at(arm_position() + 1):\n        grab()\n        arm_right()\n        swap()\n        arm_left()\n        drop()\n    arm_right()\n",
    hint: "Du brauchst die Zahl des rechten Nachbarn, ohne dorthin zu fahren.",
    tips: [
      "Vergleiche immer die Zahl unter dem Arm mit der ihres rechten Nachbarn.",
      "Zum Tauschen brauchst du Greifen, „Kisten tauschen“ und Absetzen. Zwischen diesen Befehlen muss der Arm sich bewegen, sonst liegt die falsche Kiste im Greifer.",
      "Tauschen geht so: greifen, nach rechts, tauschen, nach links, absetzen. Danach fährt der Arm einen Platz weiter, auch wenn nicht getauscht wurde.",
    ],
    check: {
      prompt:
        "Warum steht die größte Kiste nach einem Durchlauf sicher ganz rechts?",
      answer:
        "Sobald der Arm sie erreicht, wird sie bei jedem Vergleich weiter nach rechts getauscht.",
      distractors: [
        "Der Arm steht am Ende des Durchlaufs rechts und legt dort die größte Kiste ab.",
        "Der Durchlauf sucht zuerst die größte Zahl und trägt sie dann ganz nach rechts.",
      ],
      explanation:
        "Die größte Zahl gewinnt jeden Vergleich und „blubbert“ dadurch Schritt für Schritt bis ans Ende, daher der Name Bubblesort.",
      misconception: "Ein Durchlauf sortiert bereits die ganze Liste",
    },
    requirements: { types: ["repeat", "if"] },
  },
  {
    id: "lager-inventur",
    title: "Inventur",
    subtitle: "Das Regal als Liste einlesen",
    role: "transfer",
    description:
      "Zeit für die Inventur. Der Arm fährt nur nach rechts. Lies alle Plätze des Regals mit „Zahl unter dem Arm“ in eine Liste ein, auch die leeren (Zahl 0). Gib danach aus: zuerst die Summe aller Zahlen, dann die Anzahl der leeren Plätze und zuletzt alle Zahlen des Regals von hinten nach vorn. Das Regal ist jede Runde anders.",
    concept: "Sensorwerte in eine Liste einlesen",
    difficulty: 5,
    setups: setups(
      {
        crates: [4, 0, 7, 0, 2],
        answer: "inventory",
        random: { kind: "inventory", min: 5, max: 8, values: [1, 9] },
      },
      {
        crates: [3, 3, 0, 0],
        answer: "inventory",
        random: { kind: "inventory", min: 5, max: 8, values: [1, 9] },
      },
      {
        crates: [9, 0, 1, 6, 0, 2],
        answer: "inventory",
        random: { kind: "inventory", min: 5, max: 8, values: [1, 9] },
      },
    ),
    available: [
      "armRight",
      "crateValue",
      "slotCount",
      "lists",
      "append",
      "length",
      "item",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
      "write",
    ],
    solution:
      "regal = []\nfor i in range(slot_count()):\n    regal.append(crate_value())\n    if i < slot_count() - 1:\n        arm_right()\nsumme = 0\nleer = 0\nfor i in range(length(regal)):\n    summe = summe + regal[i]\n    if regal[i] == 0:\n        leer = leer + 1\nwrite(summe)\nwrite(leer)\nfor i in range(length(regal)):\n    write(regal[length(regal) - 1 - i])\n",
    hint: "Zuerst die Liste füllen, dann in weiteren Schleifen auswerten. Der Arm kommt nicht zurück: Was musst du dir merken?",
    tips: [
      "Beginne mit einer leeren Liste. Pro Platz hängst du die Zahl unter dem Arm an die Liste an und fährst weiter.",
      "Die Liste hat so viele Einträge wie das Regal Plätze. Eine zweite Schleife läuft über die Länge der Liste.",
      "In der zweiten Schleife wächst die Summe um das Listenelement, und die Zahl der leeren Plätze wächst um 1, wenn das Element 0 ist. Gib Summe und Anzahl erst am Ende aus. Für die Rückwärtsausgabe läufst du mit einer zweiten Zählung von hinten über die Liste.",
    ],
    check: {
      prompt:
        "Das Regal hat die Kisten 3, 0, 5, 0, 2 und du hast es in die Liste regal eingelesen. Welchen Wert liefert regal[3]?",
      answer: "0, denn auch der leere Platz 3 steht als 0 in der Liste.",
      distractors: [
        "5, denn die Liste enthält nur die vollen Plätze.",
        "Fehler, denn ein leerer Platz hat keinen Wert.",
      ],
      explanation:
        "„Zahl unter dem Arm“ liefert für jeden Platz einen Wert, für leere Plätze 0. Die Liste behält die Positionen, deshalb passt regal[i] immer zu Platz i.",
      misconception: "Leere Plätze fehlen in der Liste",
    },
    requirements: { types: ["for", "append"], extraRounds: 2 },
  },
  {
    id: "liste-funktion-bericht",
    title: "Ein Werkzeug für jede Messreihe",
    subtitle: "Eine Funktion bekommt eine ganze Liste",
    role: "transfer",
    description:
      "Drei Hallen melden ihre Wiegelisten. Schreibe die Funktion bericht(werte): Sie gibt erst die Summe, dann die größte Zahl der Liste aus und fährt den Arm einen Platz weiter. Rufe sie dreimal auf, jedes Mal mit der nächsten Liste aus „nächste Eingabe“. In jeder Runde sind die Listen anders.",
    concept: "Funktion mit Liste als Parameter",
    difficulty: 5,
    setups: setups(
      {
        crates: [0, 0, 0, 0],
        armEnd: 3,
        inputs: [
          [3, 8, 2],
          [5, 1, 4, 9],
          [6, 6],
        ],
        answer: "report",
        random: { kind: "reports", min: 3, max: 6, values: [0, 9] },
      },
      {
        crates: [0, 0, 0, 0],
        armEnd: 3,
        inputs: [[7], [0, 2, 0], [1, 2, 3, 4, 5]],
        answer: "report",
      },
      {
        crates: [0, 0, 0, 0],
        armEnd: 3,
        inputs: [
          [9, 9, 1],
          [4, 0],
          [2, 5, 3],
        ],
        answer: "report",
      },
    ),
    available: [
      "armRight",
      "lists",
      "length",
      "item",
      "read",
      "for",
      "repeat",
      "if",
      "set",
      "math",
      "logic",
      "define",
      "call",
      "write",
    ],
    solution:
      "def bericht(werte):\n    summe = 0\n    groesste = werte[0]\n    for i in range(length(werte)):\n        summe = summe + werte[i]\n        if werte[i] > groesste:\n            groesste = werte[i]\n    write(summe)\n    write(groesste)\n    arm_right()\n\nbericht(read())\nbericht(read())\nbericht(read())\n",
    hint: "In der Funktion arbeitest du mit der Liste werte, als hättest du sie selbst mit „nächste Eingabe“ geholt.",
    tips: [
      "Die Funktion heißt bericht und hat einen Parameter. Die Liste, die du beim Aufruf übergibst, heißt in der Funktion werte.",
      "Im Rumpf läufst du einmal über die Liste: Eine Variable sammelt die Summe, eine merkt sich die größte Zahl. Danach zweimal ausgeben und den Arm einen Platz weiterfahren.",
      "Die Funktion rechnet nur mit der Liste, die du ihr übergibst. Setze Summe und größte Zahl in der Funktion auf ihren Anfangswert, gib erst nach der Schleife aus und übergib beim Aufruf die nächste Eingabe.",
    ],
    check: {
      prompt:
        "Du rufst bericht dreimal mit drei verschiedenen Listen auf. Woher weiß die Funktion beim zweiten Aufruf, mit welcher Liste sie rechnen soll?",
      answer:
        "werte steht bei jedem Aufruf für die Liste, die du dort übergibst.",
      distractors: [
        "werte behält die Liste vom ersten Aufruf, bis sie jemand ändert.",
        "Die Funktion nimmt die Liste, die zuletzt mit „nächste Eingabe“ gelesen wurde.",
      ],
      explanation:
        "Ein Parameter ist ein Platzhalter. Bei jedem Aufruf steht er für den Wert, den du übergibst.",
      misconception: "Ein Parameter behält den Wert des ersten Aufrufs",
    },
    requirements: { types: ["define", "for"] },
  },
  {
    id: "lager-umdrehen",
    title: "Das Regal umdrehen",
    subtitle: "Zwei Indizes laufen aufeinander zu",
    role: "challenge",
    description:
      "Das Regal soll gespiegelt werden: Die Kiste ganz links kommt ganz nach rechts, die zweite von links auf den vorletzten Platz und so weiter. Alle Plätze sind belegt. Tausche Paare von außen nach innen mit „Kisten tauschen“. Die Fahrwege sind begrenzt, ein Durchsortieren Platz für Platz reicht nicht. Wie viele Kisten im Regal stehen, ist jede Runde anders.",
    concept: "Liste umkehren mit zwei laufenden Indizes",
    difficulty: 5,
    setups: setups(
      {
        crates: [1, 2, 3, 4, 5],
        target: [5, 4, 3, 2, 1],
        maxTravel: reverseBudget(5),
        maxHandling: reverseHandling(5),
        random: { kind: "flip", min: 4, max: 8, values: [1, 9] },
      },
      {
        crates: [7, 3, 9, 4],
        target: [4, 9, 3, 7],
        maxTravel: reverseBudget(4),
        maxHandling: reverseHandling(4),
        random: { kind: "flip", min: 4, max: 8, values: [1, 9] },
      },
      {
        crates: [2, 8, 5, 1, 6, 9],
        target: [9, 6, 1, 5, 8, 2],
        maxTravel: reverseBudget(6),
        maxHandling: reverseHandling(6),
        random: { kind: "flip", min: 4, max: 8, values: [1, 9] },
      },
      {
        crates: [4, 7],
        target: [7, 4],
        maxTravel: reverseBudget(2),
        maxHandling: reverseHandling(2),
        random: { kind: "flip", min: 4, max: 8, values: [1, 9] },
      },
      {
        crates: [6, 2, 9],
        target: [9, 2, 6],
        maxTravel: reverseBudget(3),
        maxHandling: reverseHandling(3),
        random: { kind: "flip", min: 4, max: 8, values: [1, 9] },
      },
    ),
    caseNames: [
      "Fünf Kisten (ungerade Anzahl)",
      "Vier Kisten (gerade Anzahl)",
      "Sechs Kisten",
      "Nur zwei Kisten",
      "Drei Kisten: nur die mittlere bleibt",
    ],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "swap",
      "armPosition",
      "slotCount",
      "repeat",
      "while",
      "if",
      "set",
      "math",
      "logic",
    ],
    starter: "links = 0\nrechts = slot_count() - 1\n",
    solution:
      "links = 0\nrechts = slot_count() - 1\nwhile links < rechts:\n    grab()\n    while arm_position() < rechts:\n        arm_right()\n    swap()\n    while arm_position() > links:\n        arm_left()\n    drop()\n    links = links + 1\n    rechts = rechts - 1\n    arm_right()\n",
    hint: "Ein Paar braucht einen Hin- und einen Rückweg des Arms. Danach rücken beide Marken ein Feld zur Mitte.",
    tips: [
      "links und rechts sind zwei Marken. Solange links < rechts gilt, gibt es noch ein Paar zum Tauschen.",
      "Ein Paar: greifen, bis rechts fahren, tauschen, zurück bis links fahren, absetzen. Dann links erhöhen und rechts verringern.",
      "Fahre nach jedem Paar nur einen Platz nach rechts, direkt zum nächsten Paar, und nicht erst zurück zum Anfang.",
    ],
    check: {
      prompt: "Wie viele Paare muss der Arm bei 5 Kisten tauschen?",
      answer: "2, denn die Kiste in der Mitte bleibt, wo sie ist.",
      distractors: [
        "5, denn jede Kiste braucht einen Tausch.",
        "3, denn 5 geteilt durch 2 wird aufgerundet.",
      ],
      explanation:
        "Jedes Paar bringt zwei Kisten an ihren Platz. Wenn links und rechts sich treffen, steht die mittlere Kiste schon richtig.",
      misconception: "Beim Umdrehen muss jede Kiste einzeln bewegt werden",
    },
    requirements: { types: ["while", "set"] },
  },
]);

/** Kapitel „Suchen im Regal“ (QP): lineare und binäre Suche, Abbruch, Aufwand, Vorbedingung. */
const suchenImRegal = worldTasks("lager", "welt-lager-suchen", [
  {
    id: "lager-suche-vorhanden",
    title: "Ist die Zahl im Regal?",
    subtitle: "Alle Plätze durchsehen",
    description:
      "Die gesuchte Zahl liefert „nächste Eingabe“. Sieh dir alle Plätze mit „Zahl auf Platz …“ an. Gib mit „gib … aus“ die Zahl 1 aus, wenn eine Kiste mit dieser Zahl im Regal steht, sonst die Zahl 0. Der Arm muss dafür nicht fahren. Regal und gesuchte Zahl sind jede Runde anders.",
    concept: "Suche mit Merker",
    difficulty: 1,
    setups: setups(
      {
        crates: [4, 9, 7, 2, 5, 8],
        inputs: [7],
        answer: "contains",
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [3, 8, 1, 6],
        inputs: [5],
        answer: "contains",
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [7, 2, 9],
        inputs: [7],
        answer: "contains",
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [4, 9, 7, 2, 5, 8],
        inputs: [8],
        answer: "contains",
        ...rnd("search", 5, 8, [1, 20]),
      },
    ),
    caseNames: [
      "Zahl mittendrin",
      "Zahl fehlt",
      "Zahl auf Platz 0",
      "Zahl auf dem letzten Platz",
    ],
    available: [
      "crateAt",
      "slotCount",
      "for",
      "if",
      "set",
      "logic",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\ngefunden = 0\nfor i in range(slot_count()):\n    if crate_at(i) == gesucht:\n        gefunden = 1\nwrite(gefunden)\n",
    hint: "Eine Variable merkt sich, ob du die Zahl schon gesehen hast. Sie darf danach nicht mehr auf 0 zurückspringen.",
    tips: [
      "Lies die gesuchte Zahl zuerst ein und merke sie dir. „Zahl auf Platz …“ schaut an beliebige Plätze, der Arm muss nicht fahren.",
      "Eine Variable startet bei 0. Sie wird 1, sobald ein Platz die gesuchte Zahl trägt.",
      "Die Ausgabe gehört hinter die Schleife. Ein „sonst“-Zweig in der Schleife würde die 1 wieder überschreiben.",
    ],
    check: {
      prompt:
        "Warum darf die Variable nach einem Treffer nicht mehr auf 0 gesetzt werden?",
      answer:
        "Sonst überschreibt ein späterer Platz ohne Treffer das Ergebnis.",
      distractors: [
        "Sonst findet die Schleife die Kiste nicht mehr, sie beginnt neu.",
        "Sonst fährt der Arm nicht weiter, die Variable stoppt ihn.",
      ],
      explanation:
        "Die Variable hält fest, dass es irgendwo einen Treffer gab. Setzt ein späterer Platz sie zurück, geht diese Information verloren.",
      misconception:
        "Die letzte Prüfung entscheidet über das Ergebnis der Suche",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-erste-luecke",
    title: "Die erste Lücke",
    subtitle: "Zählen, solange eine Bedingung gilt",
    description:
      "Im Regal ist mindestens ein Platz leer, davor stehen nur Kisten. Finde mit „Zahl auf Platz …“ den ersten leeren Platz und melde ihn. Zähle dazu die Plätze hoch, solange der Platz noch belegt ist. Wie viele Kisten vor der Lücke stehen, ist jede Runde anders.",
    concept: "Schleife mit Bedingung: solange",
    difficulty: 2,
    setups: setups(
      {
        crates: [4, 9, 7, 0, 5, 8],
        answer: "firstGap",
        ...rnd("firstGap", 5, 10, [1, 20]),
      },
      {
        crates: [3, 0, 0, 0],
        answer: "firstGap",
        ...rnd("firstGap", 5, 10, [1, 20]),
      },
      {
        crates: [6, 2, 9, 1, 0],
        answer: "firstGap",
        ...rnd("firstGap", 5, 10, [1, 20]),
      },
      {
        crates: [5, 8, 0, 7, 0, 3],
        answer: "firstGap",
        ...rnd("firstGap", 5, 10, [1, 20]),
      },
    ),
    caseNames: [
      "Lücke mittendrin",
      "Lücke gleich auf Platz 1",
      "Lücke ganz hinten",
      "Zwei Lücken: die erste zählt",
    ],
    available: ["crateAt", "while", "set", "logic", "math", "write"],
    solution: "i = 0\nwhile crate_at(i) != 0:\n    i = i + 1\nwrite(i)\n",
    hint: "Die Schleife läuft weiter, solange der Platz belegt ist. Wenn sie endet, steht der Zähler auf der Lücke.",
    tips: [
      "Ein Zähler startet bei 0 und steht für den Platz, den du gerade ansiehst.",
      "Erhöhe den Zähler in der Schleife um 1. Die Bedingung fragt, ob auf dem Platz noch eine Kiste steht.",
      "Nach der Schleife gibst du den Zähler aus: Er ist der erste Platz, der die Bedingung nicht mehr erfüllt.",
    ],
    check: {
      prompt:
        "Die Plätze 0, 1 und 2 sind belegt, Platz 3 ist leer. Wie oft läuft der Rumpf der Schleife?",
      answer: "Dreimal, denn Platz 3 ist leer und die Bedingung dort falsch.",
      distractors: [
        "Viermal, denn auch der leere Platz 3 wird noch bearbeitet.",
        "Einmal, denn die Schleife prüft nur den ersten Platz.",
      ],
      explanation:
        "Die Bedingung wird vor jedem Durchlauf geprüft. Beim leeren Platz ist sie falsch, die Schleife endet, und der Zähler steht genau auf diesem Platz.",
      misconception:
        "Der Rumpf der Schleife läuft auch noch einmal, wenn die Bedingung falsch ist",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-lineare-suche",
    title: "Wo ist die gesuchte Kiste?",
    subtitle: "Lineare Suche",
    description:
      "Die gesuchte Zahl liefert „nächste Eingabe“. Sieh dir die Plätze von links nach rechts mit „Zahl auf Platz …“ an und gib mit „gib … aus“ den Platz aus, auf dem die Kiste steht. Steht sie nicht im Regal, gib −1 aus. Die Wiederholung „solange …“ im Gerüst läuft, solange ihre Bedingung gilt. Sie zählt schon alle Plätze durch. Regal und gesuchte Zahl sind jede Runde anders.",
    concept: "Lineare Suche",
    difficulty: 2,
    setups: setups(
      {
        crates: [4, 9, 7, 2, 5, 8],
        inputs: [7],
        answer: "position",
        countLooks: true,
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [3, 8, 1, 6],
        inputs: [5],
        answer: "position",
        countLooks: true,
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [7, 2, 9],
        inputs: [7],
        answer: "position",
        countLooks: true,
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [4, 9, 7, 2, 5, 8],
        inputs: [8],
        answer: "position",
        countLooks: true,
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [6, 3, 9, 3, 5, 8],
        inputs: [3],
        answer: "position",
        countLooks: true,
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [6, 1, 9, 3],
        inputs: [9],
        answer: "position",
        countLooks: true,
        ...rnd("search", 5, 8, [1, 20]),
      },
    ),
    caseNames: [
      "Kiste mittendrin",
      "Kiste fehlt",
      "Kiste auf Platz 0",
      "Kiste auf dem letzten Platz",
      "Zahl kommt zweimal vor, der erste Platz zählt",
      "Kiste vor dem Ende",
    ],
    available: [
      "crateAt",
      "slotCount",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    starter:
      "gesucht = read()\ni = 0\nwhile i < slot_count():\n    i = i + 1\n",
    solution:
      "gesucht = read()\ni = 0\nwhile i < slot_count() and crate_at(i) != gesucht:\n    i = i + 1\nif i == slot_count():\n    i = -1\nwrite(i)\n",
    hint: "Was darf in der Bedingung zuerst stehen, damit nichts außerhalb des Regals gelesen wird?",
    tips: [
      "Merke dir die gesuchte Zahl in einer Variablen, bevor du suchst.",
      "Zähle einen Platzzähler ab 0 hoch, solange die Kiste auf diesem Platz nicht die gesuchte ist.",
      "Prüfe zuerst, ob der Platz noch im Regal liegt, und sieh erst dann nach. Hinter dem letzten Platz gibt es nichts zu sehen.",
    ],
    check: {
      prompt:
        "Wie viele Plätze muss die lineare Suche im ungünstigsten Fall ansehen?",
      answer: "Alle Plätze, denn die Kiste steht ganz hinten oder fehlt.",
      distractors: [
        "Höchstens die Hälfte, denn die Suche hört in der Mitte auf.",
        "Immer alle Plätze, denn die Suche läuft auch nach dem Fund weiter.",
      ],
      explanation:
        "Ohne Ordnung im Regal gibt es keine Abkürzung. Die Suche kann erst aufhören, wenn sie die Kiste gefunden oder alle Plätze gesehen hat.",
      misconception: "Eine Suche ist immer schnell",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-suche-blicke",
    title: "Wie viele Blicke braucht die Suche?",
    subtitle: "Aufwand der linearen Suche zählen",
    description:
      "Suche die Zahl aus „nächste Eingabe“ von links nach rechts und höre auf, sobald du sie gefunden hast. Zähle mit, wie viele Plätze du dir angesehen hast, und gib diese Anzahl (nicht den Platz) mit „gib … aus“ aus. Fehlt die Zahl, hast du alle Plätze angesehen. Regal und gesuchte Zahl sind jede Runde anders.",
    concept: "Aufwand zählen: Vergleiche",
    difficulty: 2,
    setups: setups(
      {
        crates: [4, 9, 7, 2, 5, 8],
        inputs: [7],
        answer: "linearLooks",
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [3, 8, 1, 6],
        inputs: [5],
        answer: "linearLooks",
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [7, 2, 9],
        inputs: [7],
        answer: "linearLooks",
        ...rnd("search", 5, 8, [1, 20]),
      },
      {
        crates: [4, 9, 7, 2, 5, 8],
        inputs: [8],
        answer: "linearLooks",
        ...rnd("search", 5, 8, [1, 20]),
      },
    ),
    caseNames: [
      "Treffer mittendrin",
      "Zahl fehlt: alle Plätze werden angesehen",
      "Treffer auf Platz 0: ein Blick",
      "Treffer auf dem letzten Platz",
    ],
    available: [
      "crateAt",
      "slotCount",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\nblicke = 0\ngefunden = False\ni = 0\nwhile i < slot_count() and not gefunden:\n    blicke = blicke + 1\n    if crate_at(i) == gesucht:\n        gefunden = True\n    i = i + 1\nwrite(blicke)\n",
    hint: "Zähle jeden Platz, den du ansiehst, auch den, auf dem du die Kiste findest.",
    tips: [
      "Eine zweite Variable zählt die Blicke. Sie wächst bei jedem Platz, den du dir ansiehst.",
      "Die Schleife läuft, solange noch Plätze übrig sind und die Kiste noch nicht gefunden ist.",
      "Erhöhe den Zähler vor dem Vergleich, sonst fehlt der Blick auf die gefundene Kiste. Fehlt die Zahl, muss am Ende die Zahl aller Plätze herauskommen.",
    ],
    check: {
      prompt:
        "In einem Regal mit 100 Kisten steht die gesuchte Kiste auf Platz 40. Wie viele Blicke braucht die lineare Suche?",
      answer: "41, denn die Plätze 0 bis 40 werden angesehen.",
      distractors: [
        "40, denn bis zum Platz 40 sind es genau 40 Blicke.",
        "100, denn die Suche sieht sich zuerst alle Plätze an.",
      ],
      explanation:
        "Die Plätze 0 bis 40 sind 41 Plätze. Weil die Suche nach dem Fund aufhört, braucht sie im besten Fall einen Blick, im schlechtesten alle.",
      misconception: "Die Zahl der Blicke ist gleich der Platznummer",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-suche-sortiert-frueh",
    title: "Früher aufhören",
    subtitle: "Abbruch im sortierten Regal",
    description:
      "Das Regal ist aufsteigend sortiert. Suche die Zahl aus „nächste Eingabe“ von links nach rechts und gib ihren Platz aus (−1, wenn sie fehlt). Weil die Kisten geordnet sind, musst du nicht immer bis zum Ende suchen. Du hast nur so viele Blicke, wie dafür nötig sind. Regal und gesuchte Zahl sind jede Runde anders.",
    concept: "Abbruchbedingung bei sortierten Daten",
    difficulty: 3,
    setups: setups(
      sortedLinear(ROW8, 8),
      sortedLinear(ROW8, 1),
      sortedLinear(ROW8, 9),
      sortedLinear(ROW8, 30),
      sortedLinear(ROW8, 2),
    ),
    caseNames: [
      "Treffer mittendrin",
      "Zahl kleiner als alle: ein Blick",
      "Zahl fehlt zwischen zwei Kisten",
      "Zahl größer als alle",
      "Treffer auf Platz 0",
    ],
    available: [
      "crateAt",
      "slotCount",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\ni = 0\nwhile i < slot_count() and crate_at(i) < gesucht:\n    i = i + 1\nif i < slot_count() and crate_at(i) == gesucht:\n    write(i)\nelse:\n    write(-1)\n",
    hint: "Was weißt du über alle Kisten rechts von einer Kiste, die schon zu groß ist?",
    tips: [
      "Was weißt du über alle Kisten rechts von einer Kiste, die schon größer ist als die gesuchte Zahl?",
      "Gehe nach rechts, solange die Zahl auf dem Platz noch kleiner ist als die gesuchte. Danach entscheidet der Platz, an dem du stehst.",
      "Steht dort genau die gesuchte Zahl, gib den Platz aus. Sonst gibt es sie nicht, auch dann, wenn du hinter dem letzten Platz bist, und du gibst −1 aus.",
    ],
    check: {
      prompt:
        "Du suchst die 9 im sortierten Regal 2, 5, 8, 11, 14. Wann kannst du aufhören?",
      answer: "Beim Platz mit der 11, denn dort steht die erste Zahl über 9.",
      distractors: [
        "Beim Platz mit der 8, denn die 8 liegt direkt vor der gesuchten Zahl.",
        "Erst beim letzten Platz, denn die 9 könnte noch weiter hinten stehen.",
      ],
      explanation:
        "Alle Kisten rechts von der 11 sind mindestens so groß wie 11. Die 9 kann also nicht mehr kommen. Im unsortierten Regal gilt dieser Schluss nicht.",
      misconception: "Auch im sortierten Regal muss man alle Plätze ansehen",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-ist-sortiert",
    title: "Ist das Regal sortiert?",
    subtitle: "Die Vorbedingung der binären Suche prüfen",
    description:
      "Die binäre Suche funktioniert nur in einem aufsteigend sortierten Regal. Prüfe diese Vorbedingung: Vergleiche jede Kiste mit ihrem rechten Nachbarn. Gib mit „gib … aus“ die Zahl 1 aus, wenn die Reihe aufsteigend sortiert ist (gleiche Zahlen nebeneinander sind erlaubt), sonst die Zahl 0. Alle Plätze sind belegt. Das Regal ist jede Runde anders.",
    concept: "Vorbedingung „sortiert“ prüfen",
    difficulty: 3,
    setups: setups(
      {
        crates: [2, 5, 8, 11, 14],
        answer: "sortedFlag",
        ...rnd("sortedCheck", 5, 8, [1, 30]),
      },
      {
        crates: [3, 1, 5, 8, 9],
        answer: "sortedFlag",
        ...rnd("sortedCheck", 5, 8, [1, 30]),
      },
      {
        crates: [2, 5, 8, 14, 11],
        answer: "sortedFlag",
        ...rnd("sortedCheck", 5, 8, [1, 30]),
      },
      {
        crates: [4, 4, 7, 9],
        answer: "sortedFlag",
        ...rnd("sortedCheck", 5, 8, [1, 30]),
      },
      {
        crates: [2, 9, 5, 6, 8],
        answer: "sortedFlag",
        ...rnd("sortedCheck", 5, 8, [1, 30]),
      },
    ),
    caseNames: [
      "Das Regal ist sortiert",
      "Falsches Paar ganz vorn",
      "Falsches Paar ganz hinten",
      "Gleiche Zahlen nebeneinander",
      "Falsches Paar mittendrin",
    ],
    available: [
      "crateAt",
      "slotCount",
      "for",
      "if",
      "set",
      "logic",
      "math",
      "write",
    ],
    solution:
      "sortiert = 1\nfor i in range(slot_count() - 1):\n    if crate_at(i) > crate_at(i + 1):\n        sortiert = 0\nwrite(sortiert)\n",
    hint: "Ein einziges Nachbarpaar in falscher Reihenfolge genügt, damit das Regal nicht sortiert ist.",
    tips: [
      "Vergleiche immer zwei Plätze: den Platz i und den Platz i + 1.",
      "Eine Variable startet bei 1. Sie wird 0, sobald ein Paar falsch herum steht. Zurück auf 1 darf sie nicht.",
      "Die Schleife läuft nur bis zum vorletzten Platz, sonst liest du hinter dem Regal. Das sind „Anzahl Plätze“ minus 1 Durchläufe.",
    ],
    check: {
      prompt: "Warum reicht es, nur direkte Nachbarn zu vergleichen?",
      answer: "Sind alle Nachbarpaare geordnet, ist die ganze Reihe geordnet.",
      distractors: [
        "Entfernte Kisten können sich gegenseitig nie beeinflussen.",
        "Ein sortiertes Regal erkennt man schon an der ersten und letzten Kiste.",
      ],
      explanation:
        "Die Ordnung überträgt sich von Paar zu Paar: Aus a ≤ b und b ≤ c folgt a ≤ c. Eine Kiste mit jeder anderen zu vergleichen ist deshalb unnötig.",
      misconception: "Man muss jede Kiste mit jeder anderen vergleichen",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-binaere-suche",
    title: "Halbieren statt abfahren",
    subtitle: "Binäre Suche mit Blick-Budget",
    description:
      "Das Regal ist aufsteigend sortiert. Jeder neue Platz, den die Kamera ansieht, kostet einen Blick. Du hast nur 4 Blicke. Den Platz in der Mitte liefert der Block „Mitte von … und …“. Finde die Zahl aus „nächste Eingabe“ und gib mit „gib … aus“ ihren Platz aus (−1, wenn sie fehlt). Schau immer in die Mitte des Bereichs, der noch in Frage kommt. Das Regal ist jede Runde anders.",
    concept: "Binäre Suche",
    difficulty: 4,
    setups: setups(
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [23],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33],
        inputs: [10],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
        inputs: [13],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [2],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [1],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [24],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
    ),
    caseNames: [
      "Gesuchte Zahl ganz hinten",
      "Gesuchte Zahl fehlt zwischen zwei Kisten",
      "Gesuchte Zahl in der linken Hälfte (Platz 4)",
      "Gesuchte Zahl auf Platz 0",
      "Gesuchte Zahl kleiner als alle",
      "Gesuchte Zahl größer als alle",
    ],
    available: [
      "crateAt",
      "slotMiddle",
      "slotCount",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\nlinks = 0\nrechts = slot_count() - 1\nposition = -1\nwhile links <= rechts and position == -1:\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) == gesucht:\n        position = mitte\n    else:\n        if crate_at(mitte) < gesucht:\n            links = mitte + 1\n        else:\n            rechts = mitte - 1\nwrite(position)\n",
    hint: "Nach jedem Blick fällt mindestens die Hälfte der Plätze weg.",
    tips: [
      "Merke dir mit links und rechts, welcher Bereich noch in Frage kommt. Am Anfang ist es das ganze Regal.",
      "„Mitte von … und …“ liefert den Platz in der Mitte von links und rechts. Ist die Zahl dort zu klein, suchst du rechts davon weiter.",
      "Ist die Zahl in der Mitte zu groß, wird rechts zu Mitte − 1. Stopp, wenn links hinter rechts liegt: Dann gibt es die Zahl nicht.",
    ],
    check: {
      prompt:
        "Warum darf die binäre Suche nur in einem sortierten Regal halbieren?",
      answer:
        "Weil man nur dann nach einem Blick weiß, in welcher Hälfte die Kiste steht.",
      distractors: [
        "Weil man in einem unsortierten Regal nicht erkennen kann, wo die Mitte liegt.",
        "Weil ein unsortiertes Regal mehr Plätze hat und die Mitte deshalb nicht stimmt.",
      ],
      explanation:
        "Ist die Kiste in der Mitte zu klein, sind auch alle links davon zu klein. Dieser Schluss funktioniert nur, wenn das Regal aufsteigend geordnet ist.",
      misconception: "Halbieren funktioniert in jedem Regal",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-binaer-blicke",
    title: "Wie viele Blicke braucht die Halbierung?",
    subtitle: "Aufwand der binären Suche zählen",
    description:
      "Das Regal ist aufsteigend sortiert, die Blicke sind begrenzt. Suche die Zahl aus „nächste Eingabe“ mit der binären Suche und gib am Ende mit „gib … aus“ aus, wie viele Plätze du dir angesehen hast (nicht den Platz der Kiste). Höre auf, sobald du die Zahl gefunden hast oder kein Bereich mehr übrig ist. Das Regal ist jede Runde anders.",
    concept: "Aufwand der binären Suche",
    difficulty: 4,
    setups: setups(
      sortedRow(ROW8, 11, "binarySteps"),
      sortedRow(ROW8, 23, "binarySteps"),
      sortedRow(ROW8, 1, "binarySteps"),
      sortedRow(ROW8, 24, "binarySteps"),
      sortedRow(ROW11, 10, "binarySteps"),
    ),
    caseNames: [
      "Treffer gleich in der Mitte",
      "Zahl ganz hinten",
      "Zahl fehlt vor dem ersten Platz",
      "Zahl fehlt hinter dem letzten Platz",
      "Zahl fehlt zwischen zwei Kisten",
    ],
    available: [
      "crateAt",
      "slotMiddle",
      "slotCount",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\nlinks = 0\nrechts = slot_count() - 1\nblicke = 0\ngefunden = False\nwhile links <= rechts and not gefunden:\n    mitte = slot_middle(links, rechts)\n    blicke = blicke + 1\n    if crate_at(mitte) == gesucht:\n        gefunden = True\n    else:\n        if crate_at(mitte) < gesucht:\n            links = mitte + 1\n        else:\n            rechts = mitte - 1\nwrite(blicke)\n",
    hint: "Jeder Durchlauf der Schleife entspricht genau einem Blick in die Mitte.",
    tips: [
      "Das Gerüst ist die binäre Suche aus der letzten Aufgabe. Zusätzlich zählt eine Variable die Durchläufe.",
      "Jeder Durchlauf sieht genau einen Platz an, die Mitte. Erhöhe den Zähler dort.",
      "Hört die Suche beim Fund auf, zählt der Fund noch mit. Fehlt die Zahl, endet die Schleife, wenn der Bereich leer ist.",
    ],
    check: {
      prompt:
        "Das Regal hat 1000 Kisten. Wie viele Blicke braucht die binäre Suche höchstens?",
      answer: "10, denn 1000 lässt sich nur etwa zehnmal halbieren.",
      distractors: [
        "500, denn nach dem ersten Blick bleibt eine Hälfte übrig.",
        "1000, denn im ungünstigen Fall wird jeder Platz angesehen.",
      ],
      explanation:
        "Jeder Blick halbiert den Bereich: 1000, 500, 250 und so weiter. Nach etwa 10 Halbierungen bleibt höchstens eine Kiste. Die lineare Suche bräuchte bis zu 1000 Blicke.",
      misconception: "Die binäre Suche spart nur wenige Blicke",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-suche-letzte",
    title: "Die letzte passende Kiste",
    subtitle: "Gleiche Zahlen im Regal",
    role: "transfer",
    description:
      "Manche Zahlen kommen mehrfach im Regal vor. Gesucht ist die Zahl aus „nächste Eingabe“. Gib den Platz der letzten Kiste mit dieser Zahl aus (−1, wenn es keine gibt). Das Regal ist nicht sortiert. Regal und gesuchte Zahl sind jede Runde anders.",
    concept: "Suche mit mehreren Treffern",
    difficulty: 4,
    setups: setups(
      {
        crates: [4, 2, 7, 2, 5, 2],
        inputs: [2],
        answer: "lastPosition",
        ...rnd("searchDup", 6, 9, [1, 6]),
      },
      {
        crates: [4, 2, 7, 2, 5, 8],
        inputs: [2],
        answer: "lastPosition",
        ...rnd("searchDup", 6, 9, [1, 6]),
      },
      {
        crates: [3, 8, 1, 6, 8],
        inputs: [5],
        answer: "lastPosition",
        ...rnd("searchDup", 6, 9, [1, 6]),
      },
      {
        crates: [7, 7, 7],
        inputs: [7],
        answer: "lastPosition",
        ...rnd("searchDup", 6, 9, [1, 6]),
      },
      {
        crates: [5, 1, 9],
        inputs: [1],
        answer: "lastPosition",
        ...rnd("searchDup", 6, 9, [1, 6]),
      },
    ),
    caseNames: [
      "Letzte Kiste ganz hinten",
      "Letzte Kiste mittendrin",
      "Zahl fehlt",
      "Nur gleiche Zahlen",
      "Zahl kommt nur einmal vor",
    ],
    available: [
      "crateAt",
      "slotCount",
      "for",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\nplatz = -1\nfor i in range(slot_count()):\n    if crate_at(i) == gesucht:\n        platz = i\nwrite(platz)\n",
    hint: "Soll die Suche beim ersten Fund aufhören?",
    tips: [
      "Bei der letzten passenden Kiste darf die Suche nicht beim ersten Treffer enden.",
      "Entweder gehst du von links durch alle Plätze und überschreibst bei jedem Treffer den gemerkten Platz. Oder du gehst von rechts und hörst beim ersten Treffer auf.",
      "Die Variable für den Platz startet bei −1. So bleibt sie bei einer fehlenden Zahl richtig.",
    ],
    check: {
      prompt:
        "Das Regal enthält 5, 3, 5, 3. Du suchst den Platz der letzten 3. Was ist richtig?",
      answer: "Platz 3, denn die Suche darf nicht beim ersten Fund stoppen.",
      distractors: [
        "Platz 1, denn dort steht die 3 zum ersten Mal im Regal.",
        "Beide Plätze, 1 und 3, denn es gibt zwei Treffer im Regal.",
      ],
      explanation:
        "Eine Suche, die beim ersten Fund aufhört, meldet Platz 1. Soll der letzte Treffer gemeldet werden, muss sie bis zum Ende weitersuchen oder von hinten beginnen.",
      misconception: "Eine Suche endet immer beim ersten Fund",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-einfuegestelle",
    title: "Wohin gehört die neue Kiste?",
    subtitle: "Binäre Suche für die Einfügestelle",
    role: "transfer",
    description:
      "Das Regal ist aufsteigend sortiert, die Blicke sind begrenzt. Eine neue Kiste mit der Zahl aus „nächste Eingabe“ soll einsortiert werden. Finde mit der binären Suche, wie viele Kisten im Regal kleiner sind als die neue Zahl, und gib diese Anzahl aus. Steht die Zahl schon im Regal, zählt diese Kiste nicht mit. Das Regal ist jede Runde anders.",
    concept: "Binäre Suche: Einfügeposition",
    difficulty: 5,
    setups: setups(
      sortedRow(ROW8, 12, "lowerBound"),
      sortedRow(ROW8, 1, "lowerBound"),
      sortedRow(ROW8, 30, "lowerBound"),
      sortedRow(ROW8, 11, "lowerBound"),
    ),
    caseNames: [
      "Die Zahl gehört in die Mitte",
      "Die Zahl ist kleiner als alle",
      "Die Zahl ist größer als alle",
      "Die Zahl steht schon im Regal",
    ],
    available: [
      "crateAt",
      "slotMiddle",
      "slotCount",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\nlinks = 0\nrechts = slot_count() - 1\nwhile links <= rechts:\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) < gesucht:\n        links = mitte + 1\n    else:\n        rechts = mitte - 1\nwrite(links)\n",
    hint: "Am Ende der Suche sagt dir die linke Grenze, wie viele Kisten kleiner sind.",
    tips: [
      "Du musst keinen Treffer melden. Es zählt nur, wie viele Kisten links der gesuchten Stelle liegen.",
      "Ist die Kiste in der Mitte kleiner als die neue Zahl, gehört alles links davon auch dazu: Der Bereich beginnt dann hinter der Mitte. Sonst endet er vor der Mitte.",
      "Wiederhole, bis der Bereich leer ist. Dann ist die linke Grenze genau die Zahl der kleineren Kisten.",
    ],
    check: {
      prompt:
        "Warum liefert die linke Grenze am Ende die Zahl der kleineren Kisten?",
      answer:
        "Sie rückt nur hinter Kisten, die kleiner sind als die neue Zahl.",
      distractors: [
        "Sie zählt bei jedem Blick um 1 weiter, egal wie die Kisten stehen.",
        "Sie bleibt immer am Platz der zuletzt angesehenen Mitte stehen.",
      ],
      explanation:
        "Die linke Grenze wird nur auf Mitte + 1 gesetzt, wenn die Kiste in der Mitte kleiner ist. Links von ihr liegen deshalb nur kleinere Kisten, und rechts von der rechten Grenze keine.",
      misconception: "Die Grenzen der Suche zählen nur die Blicke",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
  {
    id: "lager-erste-passende-sortiert",
    title: "Der erste von mehreren gleichen",
    subtitle: "Binäre Suche mit doppelten Zahlen",
    role: "challenge",
    description:
      "Im sortierten Regal kommen manche Zahlen mehrfach vor. Gib den Platz der ersten Kiste mit der Zahl aus „nächste Eingabe“ aus (−1, wenn es sie nicht gibt). Die Blicke sind begrenzt, ähnlich wie bei der binären Suche. Ein Treffer in der Mitte ist nicht unbedingt der erste. Regal und gesuchte Zahl sind jede Runde anders.",
    concept: "Binäre Suche: erstes Vorkommen",
    difficulty: 5,
    setups: setups(
      dupRow([1, 2, 2, 2, 2, 2, 2, 5], 2),
      dupRow([3, 3, 3, 3, 3, 3, 3, 3], 3),
      dupRow([1, 1, 2, 4, 4, 4, 7, 9, 9], 4),
      dupRow([1, 2, 2, 5, 5, 8], 3),
      dupRow([1, 2, 2, 5, 5, 8], 5),
    ),
    caseNames: [
      "Lange Reihe gleicher Zahlen",
      "Alle Zahlen gleich",
      "Gleiche Zahlen in der Mitte",
      "Zahl fehlt zwischen zwei Kisten",
      "Zwei gleiche Zahlen am Ende des Regals",
    ],
    available: [
      "crateAt",
      "slotMiddle",
      "slotCount",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\nlinks = 0\nrechts = slot_count() - 1\nerster = -1\nwhile links <= rechts:\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) == gesucht:\n        erster = mitte\n        rechts = mitte - 1\n    else:\n        if crate_at(mitte) < gesucht:\n            links = mitte + 1\n        else:\n            rechts = mitte - 1\nwrite(erster)\n",
    hint: "Nach einem Treffer kann links davon noch ein weiterer stehen. Wo suchst du also weiter?",
    tips: [
      "Ein Treffer in der Mitte ist noch nicht der erste. Merke dir ihn trotzdem.",
      "Nach einem Treffer suchst du nur noch im linken Teil weiter, denn rechts können nur spätere Treffer liegen.",
      "Die Schleife läuft, bis der Bereich leer ist. Der zuletzt gemerkte Treffer ist der am weitesten links.",
    ],
    check: {
      prompt:
        "Warum sucht die Suche nach einem Treffer links von der Mitte weiter?",
      answer:
        "Weil dort noch eine gleiche Zahl stehen kann, die weiter vorn liegt.",
      distractors: [
        "Weil die Zahlen links von der Mitte immer kleiner als die gesuchte sind.",
        "Weil die rechte Hälfte nach einem Treffer nicht mehr sortiert ist.",
      ],
      explanation:
        "Alle gleichen Zahlen stehen im sortierten Regal nebeneinander. Der erste Platz der Reihe liegt links vom gefundenen. Rechts davon kann es keinen früheren Treffer geben.",
      misconception:
        "Der erste Treffer der binären Suche ist der erste im Regal",
    },
    requirements: { types: ["while"], extraRounds: 3, authoredCases: true },
  },
]);

/** Kapitel „Sortierverfahren“ (QP): Bubble-, Selection-, Insertionsort, Invariante, Aufwand, Stabilität. */
const sortierverfahren = worldTasks("lager", "welt-lager-sortieren", [
  {
    id: "lager-sortieren",
    title: "Das ganze Regal sortieren",
    subtitle: "Durchläufe wiederholen",
    description:
      "Sortiere die ganze Reihe aufsteigend mit Bubblesort. Im Editor steht schon eine eigene Funktion durchlauf, die den Arm an den Anfang fährt, und eine Wiederholung, die sie aufruft. Ergänze in der Funktion den Durchlauf aus „Die Größte wandert nach hinten“ und überlege, wie oft er sich lohnt. Die Reihe ist jede Runde anders.",
    concept: "Bubblesort mit Funktion und verschachtelter Wiederholung",
    difficulty: 3,
    setups: setups(
      {
        crates: [5, 3, 8, 1],
        sorted: true,
        random: { min: 4, max: 6, values: [1, 9] },
      },
      ...[
        [9, 7, 5, 3, 1],
        [2, 1, 2, 1],
        [1, 2, 3, 4],
        [2, 1],
        [2, 3, 4, 1],
      ].map((crates): LagerSetup => ({
        crates,
        sorted: true,
        random: { min: 4, max: 6, values: [1, 9] },
      })),
    ),
    caseNames: [
      "Gemischte Reihe",
      "Umgekehrt sortiert",
      "Gleiche Zahlen",
      "Schon sortiert",
      "Zwei Kisten",
      "Kleinste Kiste ganz hinten",
    ],
    available: [
      ...movement,
      "swap",
      "crateValue",
      "crateAt",
      "armPosition",
      "slotCount",
      "repeat",
      "while",
      "if",
      "logic",
      "math",
      "define",
      "call",
    ],
    starter:
      "def durchlauf():\n    while arm_position() > 0:\n        arm_left()\n\nfor _ in range(slot_count()):\n    durchlauf()\n",
    solution:
      "def durchlauf():\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n\nfor _ in range(slot_count() - 1):\n    durchlauf()\n",
    hint: "Nach jedem Durchlauf steht eine weitere große Kiste an ihrem endgültigen Platz.",
    tips: [
      "Der Arm muss vor jedem Durchlauf zurück nach Platz 0. Das erledigt die Funktion schon. Was kommt danach?",
      "Nach jedem Durchlauf steht eine Kiste mehr richtig. Wann ist die letzte richtig? So oft lohnt sich die Wiederholung.",
      "Der Rumpf der Funktion ist der Durchlauf aus der Aufgabe davor: einmal über alle Nachbarpaare, vergleichen, tauschen, weiterfahren.",
    ],
    check: {
      prompt: "Wie viele Durchläufe braucht Bubblesort bei 5 Kisten höchstens?",
      answer:
        "4, denn nach vier Durchläufen stehen vier Kisten richtig, die fünfte dann auch.",
      distractors: [
        "5, denn jede Kiste braucht einen eigenen Durchlauf, damit sie richtig steht.",
        "1, denn ein Durchlauf, der alle Nachbarn vergleicht, sortiert schon alles.",
      ],
      explanation:
        "Nach k Durchläufen stehen die k größten Kisten rechts. Nach n − 1 Durchläufen bleibt nur noch die kleinste übrig, und die steht vorne.",
      misconception: "Man braucht so viele Durchläufe wie Kisten",
    },
    requirements: { types: ["define", "repeat", "if"] },
  },
  {
    id: "lager-bubblesort-frueh-fertig",
    title: "Schon sortiert?",
    subtitle: "Bubblesort mit frühem Ende",
    description:
      "Bubblesort wiederholt Durchläufe von links nach rechts. Sind die Kisten schon sortiert, ist jeder weitere Durchlauf Verschwendung. Brich ab, sobald ein Durchlauf nichts mehr getauscht hat. Der Arm darf nur eine begrenzte Strecke fahren. Die Reihe ist jede Runde anders.",
    concept: "Abbruchbedingung bei Bubblesort",
    difficulty: 3,
    setups: setups(
      {
        crates: [1, 2, 3, 4, 5, 6],
        sorted: true,
        maxTravel: bubbleTravel([1, 2, 3, 4, 5, 6]) + 5,
        ...rnd("nearlySorted", 6, 7),
      },
      {
        crates: [2, 1, 3, 4, 5, 6],
        sorted: true,
        maxTravel: bubbleTravel([2, 1, 3, 4, 5, 6]) + 5,
        ...rnd("nearlySorted", 6, 7),
      },
      {
        crates: [1, 2, 4, 3, 5, 7, 6],
        sorted: true,
        maxTravel: bubbleTravel([1, 2, 4, 3, 5, 7, 6]) + 6,
        ...rnd("nearlySorted", 6, 7),
      },
      {
        crates: [2, 3, 4, 5, 6, 1],
        sorted: true,
        maxTravel: bubbleTravel([2, 3, 4, 5, 6, 1]) + 5,
        ...rnd("nearlySorted", 6, 7),
      },
      {
        crates: [2, 1],
        sorted: true,
        maxTravel: bubbleTravel([2, 1]) + 5,
        ...rnd("nearlySorted", 6, 7),
      },
    ),
    caseNames: [
      "Schon sortiert",
      "Ein Nachbarpaar vertauscht",
      "Zwei Nachbarpaare vertauscht",
      "Kleinste Kiste ganz hinten",
      "Zwei Kisten",
    ],
    available: [
      ...movement,
      "swap",
      "crateValue",
      "crateAt",
      "armPosition",
      "slotCount",
      "repeat",
      "while",
      "if",
      "set",
      "logic",
      "math",
    ],
    solution:
      "getauscht = True\nwhile getauscht:\n    getauscht = False\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n            getauscht = True\n        arm_right()\n",
    hint: "Merke dir mit einer Variablen, ob in diesem Durchlauf getauscht wurde.",
    tips: [
      "Setze getauscht zu Beginn jedes Durchlaufs auf Falsch und bei jedem Tausch auf Wahr.",
      "Die äußere Wiederholung läuft solange, wie im letzten Durchlauf getauscht wurde.",
      "Vor jedem Durchlauf muss der Arm zurück nach Platz 0. Der Anfang des ersten Durchlaufs kostet keine Fahrt.",
    ],
    check: {
      prompt: "Woran erkennt Bubblesort, dass die Reihe sortiert ist?",
      answer: "Ein ganzer Durchlauf hat keine zwei Nachbarn tauschen müssen.",
      distractors: [
        "Der Arm hat im letzten Durchlauf das rechte Ende des Regals erreicht.",
        "Es wurden n − 1 Durchläufe gemacht, egal was passiert ist.",
      ],
      explanation:
        "Steht kein Nachbarpaar falsch herum, ist die ganze Reihe sortiert. Ein Durchlauf ohne Tausch ist deshalb der Beweis und das Ende.",
      misconception: "Bubblesort braucht immer alle Durchläufe",
    },
    requirements: { types: ["while", "if"], extraRounds: 2 },
  },
  {
    id: "lager-bubble-invariante",
    title: "Was nach jedem Durchlauf feststeht",
    subtitle: "Die Invariante von Bubblesort",
    description:
      "Das Bubblesort-Programm im Editor sortiert in Plätze − 1 Durchläufen. Nach jedem Durchlauf steht die größte der noch offenen Kisten endgültig auf dem hintersten offenen Platz: nach dem ersten auf dem letzten Platz, nach dem zweiten auf dem vorletzten und so weiter. Ergänze das Programm so, dass es diese Kiste nach jedem Durchlauf mit „gib … aus“ meldet. Die Reihe ist jede Runde anders.",
    concept: "Invariante: der fertige Teil wächst",
    difficulty: 4,
    setups: setups(
      {
        crates: [5, 3, 8, 1],
        sorted: true,
        answer: "bubbleEnds",
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [1, 2, 3, 4],
        sorted: true,
        answer: "bubbleEnds",
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [4, 3, 2, 1],
        sorted: true,
        answer: "bubbleEnds",
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [3, 3, 1, 3],
        sorted: true,
        answer: "bubbleEnds",
        random: { min: 4, max: 6, values: [1, 9] },
      },
    ),
    caseNames: [
      "Gemischte Reihe",
      "Schon sortiert",
      "Umgekehrt sortiert",
      "Gleiche Zahlen",
    ],
    available: [
      ...movement,
      "swap",
      "crateValue",
      "crateAt",
      "armPosition",
      "slotCount",
      "repeat",
      "for",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "define",
      "call",
      "write",
    ],
    starter:
      "def durchlauf():\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n\nfor _ in range(slot_count() - 1):\n    durchlauf()\n",
    solution:
      "def durchlauf():\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n\nfor k in range(slot_count() - 1):\n    durchlauf()\n    write(crate_at(slot_count() - 1 - k))\n",
    hint: "Welcher Platz ist nach dem ersten Durchlauf fertig, welcher nach dem zweiten?",
    tips: [
      "Das Programm sortiert schon. Du ergänzt nur die Meldung nach jedem Durchlauf.",
      "Nach dem ersten Durchlauf steht die größte Kiste auf dem letzten Platz, nach dem zweiten die zweitgrößte auf dem vorletzten. Du brauchst einen Zähler der Durchläufe.",
      "Nach dem Durchlauf k (ab 0 gezählt) ist der Platz „Anzahl Plätze − 1 − k“ fertig. Lies dort mit „Zahl auf Platz …“ und gib die Zahl aus.",
    ],
    check: {
      prompt:
        "Nach zwei Durchläufen von Bubblesort auf 7 Kisten: Was ist sicher richtig?",
      answer: "Die zwei größten Kisten stehen auf den beiden letzten Plätzen.",
      distractors: [
        "Die zwei kleinsten Kisten stehen auf den beiden ersten Plätzen.",
        "Die Hälfte der Kisten steht schon an ihrem endgültigen Platz.",
      ],
      explanation:
        "Jeder Durchlauf trägt die größte noch offene Kiste ganz nach rechts. Links davon kann noch alles durcheinander sein, auch die kleinste Kiste muss noch nicht vorn stehen.",
      misconception: "Bubblesort sortiert von beiden Enden gleichzeitig",
    },
    requirements: { authoredCases: true },
  },
  {
    id: "lager-selectionsort",
    title: "Immer die Kleinste nach vorn",
    subtitle: "Selection Sort",
    description:
      "Sortiere das Regal aufsteigend, aber tausche sparsam: Suche in jedem Durchgang die kleinste Kiste des Teils, der noch nicht fertig ist, und tausche sie mit einem einzigen Tausch an dessen Anfang. Die Hilfsfunktionen fahre_zu und tausche stehen schon im Editor. Die Reihe ist jede Runde anders.",
    concept: "Selection Sort",
    difficulty: 4,
    setups: setups(
      {
        crates: [4, 2, 6, 1, 5],
        sorted: true,
        maxHandling: 12,
        ...rnd("selection", 5, 6),
      },
      {
        crates: [5, 3, 8, 1, 9, 2],
        sorted: true,
        maxHandling: 15,
        ...rnd("selection", 5, 6),
      },
      {
        crates: [1, 2, 3, 4],
        sorted: true,
        maxHandling: 9,
        ...rnd("selection", 5, 6),
      },
      {
        crates: [5, 4, 3, 2, 1],
        sorted: true,
        maxHandling: 12,
        ...rnd("selection", 5, 6),
      },
      {
        crates: [2, 3, 4, 1],
        sorted: true,
        maxHandling: 9,
        ...rnd("selection", 5, 6),
      },
      {
        crates: [3, 1, 3, 1],
        sorted: true,
        maxHandling: 9,
        ...rnd("selection", 5, 6),
      },
      {
        crates: [4, 3],
        sorted: true,
        maxHandling: 3,
        ...rnd("selection", 5, 6),
      },
    ),
    caseNames: [
      "Gemischte Reihe",
      "Sechs Kisten",
      "Schon sortiert",
      "Umgekehrt sortiert",
      "Kleinste Kiste ganz hinten",
      "Gleiche Zahlen",
      "Zwei Kisten",
    ],
    available: sortTools,
    starter: fahreZu + tausche,
    solution:
      fahreZu +
      tausche +
      "for start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    tausche(start, kleinste)\n",
    hint: "Erst mit der Kamera die kleinste Kiste finden, dann genau einmal tauschen.",
    tips: [
      "Der linke Teil ist fertig. start ist der erste Platz des Teils, der noch nicht fertig ist.",
      "Merke dir in kleinste den Platz der kleinsten Kiste. Vergleiche mit „Zahl auf Platz …“ alle Plätze rechts von start.",
      "Danach genügt ein Aufruf der Funktion tausche mit start und kleinste. Das sind höchstens drei Handgriffe pro Durchgang.",
    ],
    check: {
      prompt:
        "Wie viele Tauschvorgänge braucht Selection Sort bei n Kisten höchstens?",
      answer:
        "n − 1, denn jeder Durchgang sucht die kleinste Kiste und tauscht nur einmal.",
      distractors: [
        "n · n, denn jede Kiste wird in jedem Durchgang mit jeder anderen getauscht.",
        "Je nach Reihe viel mehr, denn jede falsch stehende Kiste wird einzeln getauscht.",
      ],
      explanation:
        "Selection Sort vergleicht viel, tauscht aber wenig: Erst wenn die kleinste Kiste feststeht, wird einmal getauscht. Das lohnt sich, wenn Tauschen teuer ist.",
      misconception: "Alle Sortierverfahren tauschen gleich oft",
    },
  },
  {
    id: "lager-selection-vergleiche",
    title: "Wie viele Vergleiche?",
    subtitle: "Aufwand von Selection Sort zählen",
    description:
      "Das Selection-Sort-Programm im Editor sortiert schon. Ergänze es so, dass es mitzählt: Jedes Mal, wenn du zwei Kisten auf ihre Größe vergleichst, ist das ein Vergleich. Gib die Zahl der Vergleiche am Ende mit „gib … aus“ aus. Die Hilfsfunktionen fahre_zu und tausche stehen auch im Editor. Die Reihe ist jede Runde anders.",
    concept: "Aufwand: Vergleiche zählen",
    difficulty: 4,
    setups: setups(
      {
        crates: [4, 2, 6, 1, 5],
        sorted: true,
        answer: "pairs",
        maxHandling: 12,
        ...rnd("selection", 5, 6),
      },
      {
        crates: [5, 3, 8, 1, 9, 2],
        sorted: true,
        answer: "pairs",
        maxHandling: 15,
        ...rnd("selection", 5, 6),
      },
      {
        crates: [1, 2, 3, 4],
        sorted: true,
        answer: "pairs",
        maxHandling: 9,
        ...rnd("selection", 5, 6),
      },
    ),
    caseNames: ["Fünf Kisten", "Sechs Kisten", "Schon sortiert"],
    available: [...sortTools, "write"],
    starter: fahreZu + tausche + selectionLoop("tausche(start, kleinste)"),
    solution:
      fahreZu +
      tausche +
      "vergleiche = 0\nfor start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        vergleiche = vergleiche + 1\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    tausche(start, kleinste)\nwrite(vergleiche)\n",
    hint: "Wo im Programm werden zwei Kisten verglichen? Genau dort zählst du.",
    tips: [
      "Das Sortierprogramm ist fertig. Du ergänzt nur einen Zähler.",
      "Der Zähler steht vor den Schleifen auf 0. Er wächst in der inneren Schleife bei jedem Vergleich um 1.",
      "Gib den Zähler nach den Schleifen aus. Bei 5 Kisten sind es 4 + 3 + 2 + 1 Vergleiche.",
    ],
    check: {
      prompt:
        "Wie viele Vergleiche braucht Selection Sort bei 6 Kisten, wenn das Regal schon sortiert ist?",
      answer:
        "15, denn die Suche sieht in jedem Durchgang den ganzen offenen Teil an.",
      distractors: [
        "5, denn bei einem sortierten Regal vergleicht jede Kiste nur mit ihrem Nachbarn.",
        "0, denn ein sortiertes Regal braucht keinen Vergleich und keinen Tausch mehr.",
      ],
      explanation:
        "Selection Sort sucht in jedem Durchgang im ganzen offenen Teil das Minimum, auch wenn alles schon passt. Es sind immer 5 + 4 + 3 + 2 + 1 = 15 Vergleiche, unabhängig von der Anordnung.",
      misconception: "Ein sortiertes Regal ist für jedes Verfahren schneller",
    },
    requirements: { extraRounds: 2, authoredCases: true },
  },
  {
    id: "lager-insertionsort",
    title: "Einsortieren wie Spielkarten",
    subtitle: "Insertion Sort",
    description:
      "Der linke Teil des Regals ist immer schon sortiert, wie Karten in der Hand. Nimm die nächste Kiste und lass sie nach links wandern, solange ihr linker Nachbar größer ist. Dann ist der sortierte Teil um eine Kiste länger. Getauscht wird nur mit dem direkten Nachbarn, und der Arm darf nur eine begrenzte Strecke fahren. Die Hilfsfunktion fahre_zu steht im Editor. Die Reihe ist jede Runde anders.",
    concept: "Insertion Sort",
    difficulty: 5,
    setups: setups(
      {
        crates: [2, 3, 4, 1, 5, 6],
        sorted: true,
        swapNeighbourOnly: true,
        maxTravel: insertionTravel([2, 3, 4, 1, 5, 6]) + INSERTION_SLACK,
        maxLooks: insertionLookBudget([2, 3, 4, 1, 5, 6]),
        ...rnd("insertion", 6, 8),
      },
      {
        crates: [1, 3, 4, 5, 2, 6, 7],
        sorted: true,
        swapNeighbourOnly: true,
        maxTravel: insertionTravel([1, 3, 4, 5, 2, 6, 7]) + INSERTION_SLACK,
        maxLooks: insertionLookBudget([1, 3, 4, 5, 2, 6, 7]),
        ...rnd("insertion", 6, 8),
      },
      {
        crates: [3, 4, 5, 2, 1, 6],
        sorted: true,
        swapNeighbourOnly: true,
        maxTravel: insertionTravel([3, 4, 5, 2, 1, 6]) + INSERTION_SLACK,
        maxLooks: insertionLookBudget([3, 4, 5, 2, 1, 6]),
        ...rnd("insertion", 6, 8),
      },
      ...[
        [2, 3, 4, 5, 6, 1],
        [6, 5, 4, 3, 2, 1],
        [1, 2, 3, 4, 5],
        [2, 1],
      ].map((crates): LagerSetup => ({
        crates,
        sorted: true,
        swapNeighbourOnly: true,
        maxTravel: insertionTravel(crates) + INSERTION_SLACK,
        maxLooks: insertionLookBudget(crates),
        ...rnd("insertion", 6, 8),
      })),
    ),
    caseNames: [
      "Eine kleine Kiste muss weit nach links",
      "Eine Kiste wandert mitten durch die Reihe",
      "Zwei kleine Kisten wandern",
      "Kleinste Kiste ganz hinten",
      "Umgekehrt sortiert",
      "Schon sortiert",
      "Zwei Kisten",
    ],
    available: sortTools,
    starter: fahreZu,
    solution:
      fahreZu +
      "def einsortieren():\n    while arm_position() > 0 and crate_at(arm_position() - 1) > crate_value():\n        grab()\n        arm_left()\n        swap()\n        arm_right()\n        drop()\n        arm_left()\n\nfor i in range(1, slot_count()):\n    fahre_zu(i)\n    einsortieren()\n",
    hint: "Die Kiste wandert nach links, bis ihr Nachbar nicht mehr größer ist oder der Rand erreicht ist.",
    tips: [
      "Beginne bei Platz 1. Platz 0 ist als einzelne Kiste schon sortiert.",
      "Wandern geht so: greifen, nach links, tauschen, nach rechts, absetzen, nach links. Dann steht der Arm wieder über der Kiste.",
      "Wiederhole das Wandern solange, wie links noch ein Platz ist und die Kiste dort größer ist.",
    ],
    check: {
      prompt: "Wann ist Insertion Sort besonders schnell?",
      answer:
        "Wenn das Regal schon fast sortiert ist, denn dann wandert kaum eine Kiste.",
      distractors: [
        "Wenn das Regal umgekehrt sortiert ist, denn dann ist jeder Weg gleich lang.",
        "Immer gleich schnell, denn jede Kiste wird genau einmal angefasst.",
      ],
      explanation:
        "Jede Kiste wandert nur so weit, wie sie nach links gehört. Bei einem fast sortierten Regal sind das fast keine Schritte, bei einem umgekehrten sehr viele.",
      misconception: "Die Reihenfolge am Anfang ist für die Dauer egal",
    },
    requirements: { types: ["while"] },
  },
  {
    id: "lager-tauschzaehler",
    title: "Wie viele Tausche braucht Bubblesort?",
    subtitle: "Aufwand und Unordnung",
    description:
      "Das Bubblesort-Programm steht im Editor: Es fährt zu Beginn jedes Durchlaufs an den Anfang und vergleicht dann alle Nachbarn. Zähle, wie oft es zwei Nachbarn tauschen muss, und gib diese Zahl am Ende mit „gib … aus“ aus. Die Reihe ist jede Runde anders.",
    concept: "Aufwand: Tausche zählen",
    difficulty: 5,
    setups: setups(
      {
        crates: [3, 1, 2],
        sorted: true,
        answer: "inversions",
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [1, 2, 3, 4],
        sorted: true,
        answer: "inversions",
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [4, 3, 2, 1],
        sorted: true,
        answer: "inversions",
        random: { min: 4, max: 6, values: [1, 9] },
      },
      {
        crates: [3, 1, 2, 2],
        sorted: true,
        answer: "inversions",
        random: { min: 4, max: 6, values: [1, 9] },
      },
    ),
    caseNames: [
      "Drei Kisten, zwei Tausche",
      "Schon sortiert: kein Tausch",
      "Umgekehrt sortiert: alle Paare",
      "Gleiche Zahlen werden nicht getauscht",
    ],
    available: [
      ...movement,
      "swap",
      "crateValue",
      "crateAt",
      "armPosition",
      "slotCount",
      "repeat",
      "for",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "write",
    ],
    starter:
      "for _ in range(slot_count() - 1):\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n",
    solution:
      "getauscht = 0\nfor _ in range(slot_count() - 1):\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n            getauscht = getauscht + 1\n        arm_right()\nwrite(getauscht)\n",
    hint: "Ein Tausch geschieht genau dort, wo zwei Nachbarn falsch herum stehen. Wo im Programm passiert das?",
    tips: [
      "Das Sortierprogramm ist fertig. Du ergänzt nur einen Zähler.",
      "Der Zähler startet vor den Schleifen bei 0 und wächst bei jedem Tausch um 1, also in dem Zweig, der die beiden Kisten tauscht.",
      "Gib den Zähler erst nach allen Durchläufen aus. Ein Tausch ist die ganze Folge aus Greifen, Tauschen und Absetzen, nicht jeder einzelne Handgriff.",
    ],
    check: {
      prompt:
        "Das Regal enthält 3, 1, 2. Wie viele Tausche braucht Bubblesort, bis es sortiert ist?",
      answer: "2, denn die 3 muss an der 1 und an der 2 vorbei.",
      distractors: [
        "1, denn nur die 3 steht am falschen Platz.",
        "3, denn jede Kiste wird genau einmal getauscht.",
      ],
      explanation:
        "Jeder Tausch behebt genau ein Paar, das falsch herum steht (3 vor 1 und 3 vor 2). Die Zahl der Tausche ist deshalb die Zahl solcher Paare und hängt nur von der Anordnung ab.",
      misconception:
        "Die Zahl der Tausche hängt nur von der Zahl der Kisten ab",
    },
    requirements: { authoredCases: true },
  },
  {
    id: "lager-bubblesort-stabil",
    title: "Größer oder gleich?",
    subtitle: "Fehlersuche: Bubblesort stabil machen",
    role: "transfer",
    description:
      "Gleiche Zahlen tragen verschiedene Kennungen (1, 2, 3 … von links nach rechts). Ein stabiles Verfahren lässt gleiche Zahlen in ihrer Reihenfolge, die Kennungen steigen also bei gleichen Zahlen auf. Das Bubblesort-Programm im Editor sortiert, mischt aber die Kennungen durcheinander. Finde die Ursache und ändere nur eine Stelle.",
    concept: "Stabilität von Bubblesort",
    difficulty: 5,
    setups: setups({
      crates: [3, 3, 1, 3, 2],
      tags: [1, 2, 3, 4, 5],
      sorted: true,
      stable: true,
    }),
    available: [...sortTools, "crateTag"],
    starter:
      "def durchlauf():\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() >= crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n\nfor _ in range(slot_count() - 1):\n    durchlauf()\n",
    solution:
      "def durchlauf():\n    while arm_position() > 0:\n        arm_left()\n    for _ in range(slot_count() - 1):\n        if crate_value() > crate_at(arm_position() + 1):\n            grab()\n            arm_right()\n            swap()\n            arm_left()\n            drop()\n        arm_right()\n\nfor _ in range(slot_count() - 1):\n    durchlauf()\n",
    hint: "Was soll mit zwei Nachbarn geschehen, die dieselbe Zahl tragen: tauschen oder liegen lassen?",
    tips: [
      "Führe das Programm von Hand mit zwei benachbarten Kisten derselben Zahl aus. Was geschieht mit ihren Kennungen?",
      "Der Vergleich entscheidet, wann getauscht wird. Bei gleichen Zahlen soll nicht getauscht werden.",
      "Ändere nur den Vergleichsoperator: Aus „größer oder gleich“ wird „größer“.",
    ],
    check: {
      prompt:
        "Warum verändert ein Tausch gleicher Nachbarn das Ergebnis, obwohl die Zahlen gleich sind?",
      answer:
        "Die Kennungen vertauschen sich, die Reihenfolge der Gleichen ändert sich.",
      distractors: [
        "Gleiche Zahlen dürfen nie nebeneinander stehen, der Tausch trennt sie.",
        "Der Arm fährt dabei weiter als nötig und zählt dadurch falsch mit.",
      ],
      explanation:
        "Bei gleichen Zahlen sieht man den Tausch nur an den Kennungen. Ein stabiles Verfahren tauscht Gleiche nie, sondern lässt sie in der ursprünglichen Reihenfolge.",
      misconception: "Gleiche Zahlen zu tauschen ist harmlos",
    },
    requirements: { editLimit: 3 },
  },
  {
    id: "lager-verfahren-vergleich",
    title: "Bubblesort gegen Selection Sort",
    subtitle: "Zwei Verfahren, dieselbe Reihe",
    role: "transfer",
    description:
      "Eine Reihe lässt sich mit Bubblesort oder Selection Sort sortieren. Das Selection-Sort-Programm im Editor sortiert schon. Ergänze es so, dass es zwei Zahlen ausgibt: zuerst, wie viele Tausche Bubblesort bräuchte, dann, wie viele Tausche Selection Sort macht. Bubblesort tauscht nur benachbarte Kisten: Zähle die Paare, die es beheben muss, bevor du sortierst. Die Reihe ist jede Runde anders.",
    concept: "Aufwand zweier Sortierverfahren vergleichen",
    difficulty: 5,
    setups: setups(
      {
        crates: [5, 3, 4, 1, 2],
        sorted: true,
        answer: "swapCompare",
        maxHandling: 12,
        ...rnd("selectionDup", 5, 6),
      },
      {
        crates: [4, 3, 2, 1],
        sorted: true,
        answer: "swapCompare",
        maxHandling: 9,
        ...rnd("selectionDup", 5, 6),
      },
      {
        crates: [1, 2, 3, 4],
        sorted: true,
        answer: "swapCompare",
        maxHandling: 9,
        ...rnd("selectionDup", 5, 6),
      },
      {
        crates: [2, 1, 3, 4],
        sorted: true,
        answer: "swapCompare",
        maxHandling: 9,
        ...rnd("selectionDup", 5, 6),
      },
      {
        crates: [2, 3, 4, 1],
        sorted: true,
        answer: "swapCompare",
        maxHandling: 9,
        ...rnd("selectionDup", 5, 6),
      },
      {
        crates: [2, 2, 1],
        sorted: true,
        answer: "swapCompare",
        maxHandling: 6,
        ...rnd("selectionDup", 5, 6),
      },
    ),
    caseNames: [
      "Gemischte Reihe",
      "Umgekehrt sortiert: Selection Sort gewinnt deutlich",
      "Schon sortiert: kein Tausch",
      "Nur ein Paar vertauscht",
      "Kleinste Kiste ganz hinten",
      "Gleiche Zahlen",
    ],
    available: [...sortTools, "write"],
    starter: fahreZu + tausche + selectionLoop("tausche(start, kleinste)"),
    solution:
      fahreZu +
      tausche +
      "bubble = 0\nfor i in range(0, slot_count()):\n    for j in range(i + 1, slot_count()):\n        if crate_at(i) > crate_at(j):\n            bubble = bubble + 1\nselection = 0\nfor start in range(0, slot_count() - 1):\n    kleinste = start\n    for i in range(start + 1, slot_count()):\n        if crate_at(i) < crate_at(kleinste):\n            kleinste = i\n    if kleinste != start:\n        selection = selection + 1\n    tausche(start, kleinste)\nwrite(bubble)\nwrite(selection)\n",
    hint: "Bubblesort behebt mit jedem Tausch genau ein falsch stehendes Paar. Wo im Regal gibt es solche Paare?",
    tips: [
      "Zwei Zähler: einer für die Tausche von Bubblesort, einer für die von Selection Sort. Beide wachsen nur in einem bestimmten Fall.",
      "Welche Paare von Plätzen behebt Bubblesort mit je einem Tausch, und welche lässt es in Ruhe? Zwei verschachtelte Schleifen über die Plätze können sie zählen, der Arm muss dafür nicht fahren.",
      "Selection Sort tauscht nur, wenn die kleinste Kiste nicht schon auf start steht. Zähle genau dann um 1 hoch und gib am Ende beide Zähler aus, Bubblesort zuerst.",
    ],
    check: {
      prompt:
        "Das Regal enthält 4, 3, 2, 1. Welches Verfahren braucht weniger Tausche?",
      answer:
        "Selection Sort mit 2 Tauschen, denn Bubblesort tauscht jedes falsche Paar einzeln.",
      distractors: [
        "Bubblesort mit 3 Tauschen, denn jeder Durchlauf der Reihe tauscht nur einmal.",
        "Beide gleich viele, denn sie sortieren dieselbe Reihe und enden gleich.",
      ],
      explanation:
        "Bubblesort behebt pro Tausch ein falsch stehendes Paar, bei 4, 3, 2, 1 sind das 6 Paare. Selection Sort stellt pro Durchgang die kleinste Kiste mit einem Tausch an ihren Platz: 4 und 1 tauschen, dann 3 und 2, mehr nicht. Dafür vergleicht es immer alle Paare des offenen Teils.",
      misconception: "Alle Sortierverfahren tauschen gleich oft",
    },
    requirements: { types: ["set"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "lager-stabil-sortieren",
    title: "Gleiche Zahlen, andere Kennungen",
    subtitle: "Selection Sort stabil machen",
    role: "challenge",
    description:
      "Manche Kisten tragen dieselbe Zahl, aber verschiedene Kennungen (1, 2, 3 … von links nach rechts). Das Selection-Sort-Programm im Editor sortiert nach Zahl. Die Kennungen kommen durcheinander. Mache das Verfahren stabil, ohne zu einem anderen Sortierverfahren zu wechseln: Gleiche Zahlen behalten ihre Reihenfolge, die Kennungen steigen also auf. Der Arm darf nur eine begrenzte Strecke fahren.",
    concept: "Stabilität von Sortierverfahren",
    difficulty: 5,
    setups: setups(
      {
        crates: [3, 1, 3, 2, 1],
        tags: [1, 2, 3, 4, 5],
        sorted: true,
        stable: true,
        maxTravel: stableSelectionTravel([3, 1, 3, 2, 1]) + STABLE_SLACK,
        ...rnd("tags", 5, 6, [1, 3]),
      },
      {
        crates: [2, 2, 1, 2, 1],
        tags: [1, 2, 3, 4, 5],
        sorted: true,
        stable: true,
        maxTravel: stableSelectionTravel([2, 2, 1, 2, 1]) + STABLE_SLACK,
        ...rnd("tags", 5, 6, [1, 3]),
      },
      {
        crates: [1, 2, 1, 3, 3, 2],
        tags: [1, 2, 3, 4, 5, 6],
        sorted: true,
        stable: true,
        maxTravel: stableSelectionTravel([1, 2, 1, 3, 3, 2]) + STABLE_SLACK,
        ...rnd("tags", 5, 6, [1, 3]),
      },
    ),
    available: [...sortTools, "crateTag"],
    starter: fahreZu + tausche + selectionLoop("tausche(start, kleinste)"),
    solution:
      fahreZu +
      "def nach_vorn(von, nach):\n    if von != nach:\n        fahre_zu(von)\n        grab()\n        fahre_zu(nach)\n        for _ in range(von - nach):\n            swap()\n            arm_right()\n        drop()\n\n" +
      selectionLoop("nach_vorn(kleinste, start)"),
    hint: "Mit „Kennung der Kiste“ siehst du, welche von zwei gleichen Zahlen vorn stehen muss.",
    tips: [
      "Die Funktion tausche setzt eine Kiste über viele Plätze hinweg um. Wo kann dabei eine von zwei gleichen Zahlen an der anderen vorbeispringen?",
      "Stabil bleibt es, wenn die kleinste Kiste nach vorn wandert und die Kisten dazwischen nur einen Platz nach rechts rücken, statt dass eine einzelne weit springt.",
      "Greife die kleinste Kiste, fahre zu start und tausche dich von dort Platz für Platz nach rechts bis zur Lücke. Dort setzt du die zuletzt gehaltene Kiste ab.",
    ],
    check: {
      prompt: "Warum ist Selection Sort mit weitem Tauschen nicht stabil?",
      answer:
        "Weil der Tausch über andere Kisten hinwegspringt und gleiche Zahlen vertauschen kann.",
      distractors: [
        "Weil Selection Sort gleiche Zahlen nie miteinander vergleicht und zufällig anordnet.",
        "Weil Selection Sort zu viele Vergleiche braucht und dadurch die Kennungen verliert.",
      ],
      explanation:
        "Ein Verfahren ist stabil, wenn gleiche Elemente ihre Reihenfolge behalten. Ein Tausch über viele Plätze kann eine von zwei gleichen Kisten nach hinten über die andere schieben.",
      misconception:
        "Gleiche Zahlen behalten beim Sortieren automatisch ihre Reihenfolge",
    },
  },
]);

/** Kapitel „Stapelplatz und Förderband“ (QP). */
const stapelUndBand = worldTasks("lager", "welt-lager-stapel", [
  {
    id: "stapel-umdrehen",
    title: "Mit dem Stapel umdrehen",
    subtitle: "Last in, first out",
    description:
      "Auf Platz 0 liegt ein Stapel Kisten, Platz 1 ist ein leerer Stapelplatz. Der Arm kann von einem Stapel immer nur die oberste Kiste nehmen. Setze alle Kisten von Platz 0 auf Platz 1. Wie viele Kisten es sind, ist jede Runde anders.",
    concept: "Stapel (LIFO)",
    difficulty: 1,
    setups: setups(
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [1, 2, 3, 4] },
        targetStacks: { 1: [4, 3, 2, 1] },
        ...rnd("reverse", 3, 6),
      },
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [5, 9, 2] },
        targetStacks: { 1: [2, 9, 5] },
        ...rnd("reverse", 3, 6),
      },
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [7] },
        targetStacks: { 1: [7] },
        ...rnd("reverse", 3, 6),
      },
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [1, 2, 3, 4, 5, 6, 7] },
        targetStacks: { 1: [7, 6, 5, 4, 3, 2, 1] },
        ...rnd("reverse", 3, 6),
      },
    ),
    caseNames: [
      "Vier Kisten",
      "Drei Kisten mit verschiedenen Zahlen",
      "Nur eine Kiste",
      "Sieben Kisten",
    ],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "stackHeight",
      "repeat",
      "while",
      "logic",
    ],
    solution:
      "while stack_height() > 0:\n    grab()\n    arm_right()\n    drop()\n    arm_left()\n",
    hint: "Frage mit „Kisten auf dem Stapel“, ob auf dem Stapel unter dem Arm noch Kisten liegen.",
    tips: [
      "Überlege, was der Arm für eine einzige Kiste tun muss und wie er danach wieder an die richtige Stelle kommt.",
      "Eine Kiste umsetzen: greifen, nach rechts, absetzen, nach links. Das machst du für jede Kiste.",
      "Wiederhole das, solange „Kisten auf dem Stapel“ größer als 0 ist. Die Zahl der Kisten ist in jeder Runde anders.",
    ],
    check: {
      prompt:
        "Auf Platz 0 liegen von unten nach oben die Kisten 1, 2, 3. Wie liegen sie danach auf Platz 1?",
      answer: "Von unten nach oben: 3, 2, 1",
      distractors: [
        "Von unten nach oben: 1, 2, 3",
        "Von unten nach oben: 3, 1, 2",
      ],
      explanation:
        "Ein Stapel gibt nur sein oberes Ende her: Last in, first out (LIFO). Die oberste Kiste wandert zuerst und liegt auf dem neuen Stapel ganz unten. Wer einen Stapel umschichtet, kehrt dadurch die Reihenfolge um.",
      misconception: "Von einem Stapel kann man jede Kiste nehmen",
    },
  },
  {
    id: "stapel-ablesen",
    title: "Der Reihe nach vom Stapel",
    subtitle: "Wegnehmen in LIFO-Reihenfolge",
    description:
      "Auf Platz 0 liegt ein Stapel, Platz 1 ist ein leerer Stapelplatz. Räume den Stapel nach Platz 1 um und gib jede Zahl mit „gib … aus“ aus, solange du die Kiste in der Hand hast. So liest du den Stapel in der Reihenfolge ab, in der er seine Kisten hergibt. Die Höhe des Stapels ist jede Runde anders.",
    concept: "Stapel: Reihenfolge der Entnahme",
    difficulty: 2,
    setups: setups(
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [1, 2, 3, 4] },
        targetStacks: { 1: [4, 3, 2, 1] },
        answer: "popOrder",
        ...rnd("reverse", 3, 6),
      },
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [5, 9, 2] },
        targetStacks: { 1: [2, 9, 5] },
        answer: "popOrder",
        ...rnd("reverse", 3, 6),
      },
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [7] },
        targetStacks: { 1: [7] },
        answer: "popOrder",
        ...rnd("reverse", 3, 6),
      },
    ),
    caseNames: ["Vier Kisten", "Drei Kisten", "Nur eine Kiste"],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "heldValue",
      "stackHeight",
      "repeat",
      "while",
      "logic",
      "write",
    ],
    solution:
      "while stack_height() > 0:\n    grab()\n    write(held_value())\n    arm_right()\n    drop()\n    arm_left()\n",
    hint: "Die Zahl in der Hand kennst du erst nach dem Greifen.",
    tips: [
      "Du kennst schon, wie man einen Stapel umsetzt. Jetzt kommt eine Ausgabe dazu.",
      "Gib die Zahl aus, solange du die Kiste in der Hand hältst. „Zahl im Greifer“ liefert sie.",
      "Die Ausgabe gehört in dieselbe Schleife wie das Umsetzen: nach „Kiste greifen“ und vor „Kiste absetzen“.",
    ],
    check: {
      prompt:
        "Auf Platz 0 liegen von unten nach oben 6, 2, 9. In welcher Reihenfolge gibt dein Programm die Zahlen aus?",
      answer: "9, 2, 6, denn die oberste Kiste kommt zuerst dran.",
      distractors: [
        "6, 2, 9, denn die unterste Kiste liegt am längsten dort.",
        "2, 6, 9, denn die Zahlen werden vor dem Ausgeben sortiert.",
      ],
      explanation:
        "Ein Stapel gibt die zuletzt aufgelegte Kiste zuerst her (LIFO). Die Ausgabe zeigt die Kisten deshalb von oben nach unten.",
      misconception: "Ein Stapel gibt zuerst die unterste Kiste heraus",
    },
    requirements: { types: ["while"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "stapel-zwei-tuerme",
    title: "Gerade und ungerade trennen",
    subtitle: "Zwei Stapel als Ablage",
    description:
      "Auf Platz 0 liegt ein gemischter Stapel. Kisten mit gerader Zahl sollen auf den Stapel bei Platz 1, Kisten mit ungerader Zahl auf den Stapel bei Platz 2. Am Ende ist Platz 0 leer. Der Stapel ist jede Runde anders.",
    concept: "Stapel als Ablage mit Bedingung",
    difficulty: 2,
    setups: setups(
      {
        crates: [0, 0, 0],
        stacks: [0, 1, 2],
        stackCrates: { 0: [3, 4, 7, 2, 5] },
        stackContents: { 0: [], 1: [4, 2], 2: [3, 7, 5] },
        ...rnd("parity", 5, 8),
      },
      {
        crates: [0, 0, 0],
        stacks: [0, 1, 2],
        stackCrates: { 0: [6, 8, 2] },
        stackContents: { 0: [], 1: [6, 8, 2], 2: [] },
        ...rnd("parity", 5, 8),
      },
      {
        crates: [0, 0, 0],
        stacks: [0, 1, 2],
        stackCrates: { 0: [9, 5, 1, 4] },
        stackContents: { 0: [], 1: [4], 2: [9, 5, 1] },
        ...rnd("parity", 5, 8),
      },
    ),
    caseNames: [
      "Gemischter Stapel (3, 4, 7, 2, 5)",
      "Nur gerade Zahlen, auch große (6, 8, 2)",
      "Große und kleine ungerade Zahlen (9, 5, 1) und die 4",
    ],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "heldValue",
      "stackHeight",
      "stackTop",
      "armPosition",
      "while",
      "if",
      "logic",
      "math",
    ],
    solution:
      "while stack_height() > 0:\n    grab()\n    arm_right()\n    if held_value() % 2 == 1:\n        arm_right()\n    drop()\n    while arm_position() > 0:\n        arm_left()\n",
    hint: "Greife zuerst, dann entscheidet die gehaltene Zahl, wie weit der Arm fährt.",
    tips: [
      "Eine Zahl ist gerade, wenn bei der Teilung durch 2 kein Rest bleibt.",
      "Gerade Kisten fahren einen Platz nach rechts, ungerade einen weiteren.",
      "Nach dem Absetzen muss der Arm zurück über den Platz 0, bevor die Schleife von vorn beginnt.",
    ],
    check: {
      prompt:
        "Die Kisten 4, 7 und 2 liegen auf Platz 0. Wohin kommt die 7: auf den Stapel bei Platz 1 oder 2?",
      answer: "Platz 2, denn 7 ist ungerade (Rest 1 beim Teilen durch 2).",
      distractors: [
        "Platz 1, denn 7 ist die größte der drei Kisten im Stapel.",
        "Platz 2, denn 7 liegt in der Mitte des Stapels der drei Kisten.",
      ],
      explanation:
        "Ungerade Zahlen lassen beim Teilen durch 2 den Rest 1, gerade den Rest 0. Dieser Rest entscheidet über den Stapel, nicht die Reihenfolge der Kisten.",
      misconception:
        "Die Lage der Kiste im Stapel entscheidet über ihren Zielstapel",
    },
    requirements: { types: ["while", "if"], authoredCases: true },
  },
  {
    id: "band-reihenfolge",
    title: "Wer zuerst kommt",
    subtitle: "Das Förderband: first in, first out",
    description:
      "Auf Platz 0 liegt ein Förderband. Es bringt Kisten nacheinander, und du weißt nicht, wie viele es sind. Der Arm nimmt immer die vorderste Kiste, danach rückt die nächste nach. Lege die Kisten in der Reihenfolge ihrer Ankunft auf die Plätze 1, 2, 3 …",
    concept: "Schlange (FIFO)",
    difficulty: 3,
    setups: setups(
      {
        crates: [0, 0, 0, 0, 0],
        belt: { slot: 0, incoming: [5, 2, 8, 3], onBelt: 1 },
        target: [0, 5, 2, 8, 3],
        ...rnd("band", 3, 6, [1, 20]),
      },
      {
        crates: [0, 0, 0],
        belt: { slot: 0, incoming: [9, 4], onBelt: 1 },
        target: [0, 9, 4],
        ...rnd("band", 3, 6, [1, 20]),
      },
      {
        crates: [0, 0, 0, 0, 0, 0, 0],
        belt: { slot: 0, incoming: [1, 6, 2, 7, 3, 8], onBelt: 2 },
        target: [0, 1, 6, 2, 7, 3, 8],
        ...rnd("band", 3, 6, [1, 20]),
      },
      {
        crates: [0, 0],
        belt: { slot: 0, incoming: [6], onBelt: 1 },
        target: [0, 6],
        ...rnd("band", 3, 6, [1, 20]),
      },
      {
        crates: [0, 0, 0, 0, 0, 0, 0, 0],
        belt: { slot: 0, incoming: [4, 9, 1, 8, 2, 7, 3], onBelt: 7 },
        target: [0, 4, 9, 1, 8, 2, 7, 3],
        ...rnd("band", 3, 6, [1, 20]),
      },
    ),
    caseNames: [
      "Vier Kisten",
      "Zwei Kisten",
      "Sechs Kisten",
      "Nur eine Kiste",
      "Sieben Kisten, alle liegen schon auf dem Band",
    ],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "armPosition",
      "beltLength",
      "while",
      "set",
      "change",
      "math",
      "logic",
    ],
    solution:
      "platz = 1\nwhile belt_length() > 0:\n    grab()\n    while arm_position() < platz:\n        arm_right()\n    drop()\n    while arm_position() > 0:\n        arm_left()\n    platz = platz + 1\n",
    hint: "Du weißt nicht, wie viele Kisten kommen. Eine Wiederholung mit einer Bedingung hilft.",
    tips: [
      "Eine Variable platz merkt sich, auf welchen Regalplatz die nächste Kiste kommt. Sie beginnt bei 1.",
      "Pro Kiste: greifen, bis zu platz fahren, absetzen, zurück zum Band, platz um 1 erhöhen.",
      "Wiederhole, solange „Kisten auf dem Band“ größer als 0 ist. Neue Kisten kommen von allein nach.",
    ],
    check: {
      prompt: "Was unterscheidet das Förderband von einem Stapel?",
      answer: "Am Band kommt die zuerst angekommene Kiste auch zuerst dran.",
      distractors: [
        "Am Band kommt die zuletzt angekommene Kiste zuerst dran.",
        "Das Band nimmt immer nur eine Kiste auf, ein Stapel beliebig viele.",
      ],
      explanation:
        "Eine Schlange arbeitet nach dem Prinzip First in, first out (FIFO). Deshalb bleibt die Reihenfolge der Ankunft erhalten, anders als beim Stapel.",
      misconception:
        "Schlange und Stapel liefern die Kisten in derselben Reihenfolge",
    },
  },
  {
    id: "band-umkehren",
    title: "Das Band rückwärts",
    subtitle: "Mit einem Stapel die Reihenfolge umkehren",
    description:
      "Die Kisten kommen auf dem Band (Platz 0) an. Der Stapel bei Platz 1 hilft dir: Setze erst alle Kisten vom Band auf den Stapel und danach vom Stapel ab Platz 2 ins Regal. Im Regal sollen die Kisten in umgekehrter Ankunftsreihenfolge stehen: die zuletzt angekommene links, die zuerst angekommene rechts. Wie viele Kisten kommen, ist jede Runde anders.",
    concept: "Schlange und Stapel zusammen: Umkehren",
    difficulty: 3,
    setups: setups(
      {
        crates: [0, 0, 0, 0, 0],
        stacks: [1],
        belt: { slot: 0, incoming: [5, 2, 8], onBelt: 3 },
        target: [0, 0, 8, 2, 5],
        ...rnd("beltReverse", 3, 5, [1, 20]),
      },
      {
        crates: [0, 0, 0, 0],
        stacks: [1],
        belt: { slot: 0, incoming: [9, 4], onBelt: 2 },
        target: [0, 0, 4, 9],
        ...rnd("beltReverse", 3, 5, [1, 20]),
      },
      {
        crates: [0, 0, 0],
        stacks: [1],
        belt: { slot: 0, incoming: [3], onBelt: 1 },
        target: [0, 0, 3],
        ...rnd("beltReverse", 3, 5, [1, 20]),
      },
      {
        crates: [0, 0, 0, 0, 0, 0],
        stacks: [1],
        belt: { slot: 0, incoming: [1, 6, 2, 7], onBelt: 4 },
        target: [0, 0, 7, 2, 6, 1],
        ...rnd("beltReverse", 3, 5, [1, 20]),
      },
    ),
    caseNames: ["Drei Kisten", "Zwei Kisten", "Nur eine Kiste", "Vier Kisten"],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "armPosition",
      "stackHeight",
      "beltLength",
      "while",
      "set",
      "change",
      "math",
      "logic",
    ],
    solution:
      "while belt_length() > 0:\n    grab()\n    arm_right()\n    drop()\n    arm_left()\narm_right()\nplatz = 2\nwhile stack_height() > 0:\n    grab()\n    while arm_position() < platz:\n        arm_right()\n    drop()\n    while arm_position() > 1:\n        arm_left()\n    platz = platz + 1\n",
    hint: "Was kommt vom Stapel zuerst herunter: die Kiste, die zuerst, oder die, die zuletzt hineinkam?",
    tips: [
      "Zwei Schritte: erst alles vom Band auf den Stapel, dann alles vom Stapel ins Regal.",
      "Das Band liefert die Kisten in Ankunftsreihenfolge. Der Stapel kehrt sie um, weil die zuletzt aufgelegte Kiste zuerst wieder herunterkommt.",
      "Ins Regal setzt du ab Platz 2 der Reihe nach ab. Eine Variable merkt sich den nächsten freien Regalplatz.",
    ],
    check: {
      prompt:
        "Auf dem Band kommen 4, 7, 1 an. Wie stehen sie nach dem Umweg über den Stapel ab Platz 2?",
      answer: "1, 7, 4, denn der Stapel kehrt die Reihenfolge um.",
      distractors: [
        "4, 7, 1, denn das Band behält die Reihenfolge bei.",
        "1, 4, 7, denn die Kisten werden unterwegs sortiert.",
      ],
      explanation:
        "Das Band liefert 4, 7, 1 in dieser Reihenfolge. Auf den Stapel gelegt liegt die 1 oben und kommt zuerst wieder herunter. So kehrt der Stapel die Reihenfolge um.",
      misconception: "Band und Stapel ändern die Reihenfolge der Kisten nicht",
    },
    requirements: { types: ["while"], authoredCases: true },
  },
  {
    id: "band-rotieren",
    title: "Die Größte nach vorn",
    subtitle: "Eine Warteschlange drehen",
    description:
      "Auf dem Band (Platz 0) liegen mehrere Kisten. Der Arm kann nur die vorderste nehmen und hinten wieder auf das Band legen. Drehe das Band so weit, dass die Kiste mit der größten Zahl vorn liegt. Die übrigen Kisten bleiben dabei im Kreis in ihrer Reihenfolge. Es kommt keine Kiste vom Band herunter. Wie viele Kisten auf dem Band liegen, ist jede Runde anders.",
    concept: "Schlange: Rotieren",
    difficulty: 4,
    setups: setups(
      {
        crates: [0],
        belt: { slot: 0, incoming: [3, 9, 4, 7], onBelt: 4 },
        targetBelt: [9, 4, 7, 3],
        ...rnd("beltRotate", 4, 6, [1, 20]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [2, 5, 8], onBelt: 3 },
        targetBelt: [8, 2, 5],
        ...rnd("beltRotate", 4, 6, [1, 20]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [9, 1, 4], onBelt: 3 },
        targetBelt: [9, 1, 4],
        ...rnd("beltRotate", 4, 6, [1, 20]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [4, 2, 9, 6, 1], onBelt: 5 },
        targetBelt: [9, 6, 1, 4, 2],
        ...rnd("beltRotate", 4, 6, [1, 20]),
      },
    ),
    caseNames: [
      "Größte Kiste an zweiter Stelle",
      "Größte Kiste ganz hinten",
      "Größte Kiste liegt schon vorn",
      "Fünf Kisten",
    ],
    available: [
      "grab",
      "drop",
      "beltFront",
      "beltLength",
      "repeat",
      "while",
      "if",
      "set",
      "logic",
    ],
    solution:
      "n = belt_length()\ngroesste = 0\nfor _ in range(n):\n    if belt_front() > groesste:\n        groesste = belt_front()\n    grab()\n    drop()\nwhile belt_front() != groesste:\n    grab()\n    drop()\n",
    hint: "Beim Drehen fällt keine Kiste vom Band: Greifen und Absetzen am selben Platz legt die vorderste hinten an.",
    tips: [
      "Greifen und gleich wieder Absetzen am Band schiebt die vorderste Kiste nach hinten. Das Band dreht sich damit um einen Platz.",
      "Erst musst du herausfinden, welche Zahl die größte ist: Dreh das ganze Band einmal um und merke dir dabei die größte vorderste Zahl.",
      "Danach drehst du weiter, bis „Vorderste Zahl am Band“ gleich der gemerkten Zahl ist.",
    ],
    check: {
      prompt:
        "Das Band hat die Kisten 4, 9, 2 (vorn zuerst). Wie liegen sie nach einmal Greifen und Absetzen?",
      answer: "9, 2, 4, denn die 4 wird hinten wieder angelegt.",
      distractors: [
        "2, 4, 9, denn die Kisten werden beim Drehen sortiert.",
        "4, 2, 9, denn die vorderste und die letzte tauschen.",
      ],
      explanation:
        "Am Band wird die vorderste Kiste genommen und hinten angelegt. Alle anderen rücken einen Platz vor. Die Reihenfolge im Kreis bleibt erhalten.",
      misconception: "Greifen und Absetzen am Band verändert nichts",
    },
    requirements: { types: ["while"], authoredCases: true },
  },
  {
    id: "stapel-maximum",
    title: "Die größte Kiste im Stapel",
    subtitle: "Nur die oberste Kiste ist erreichbar",
    description:
      "Auf Platz 0 liegt ein Stapel, Platz 1 ist ein leerer Stapelplatz. Finde die größte Zahl im Stapel und gib sie mit „gib … aus“ aus. Danach muss der Stapel auf Platz 0 wieder genau so liegen wie am Anfang. Die Höhe des Stapels ist jede Runde anders.",
    concept: "Stapel: Suche mit Hilfsstapel",
    difficulty: 4,
    setups: setups(
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [3, 8, 2, 5] },
        targetStacks: { 0: [3, 8, 2, 5] },
        answer: "stackMax",
        ...rnd("stackMax", 3, 6),
      },
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [9, 1, 4] },
        targetStacks: { 0: [9, 1, 4] },
        answer: "stackMax",
        ...rnd("stackMax", 3, 6),
      },
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [1, 4, 9] },
        targetStacks: { 0: [1, 4, 9] },
        answer: "stackMax",
        ...rnd("stackMax", 3, 6),
      },
      {
        crates: [0, 0],
        stacks: [0, 1],
        stackCrates: { 0: [4, 4, 4] },
        targetStacks: { 0: [4, 4, 4] },
        answer: "stackMax",
        ...rnd("stackMax", 3, 6),
      },
    ),
    caseNames: [
      "Größte Kiste mittendrin",
      "Größte Kiste ganz unten",
      "Größte Kiste oben",
      "Alle Zahlen gleich",
    ],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "heldValue",
      "stackHeight",
      "stackTop",
      "repeat",
      "while",
      "if",
      "set",
      "logic",
      "write",
    ],
    solution:
      "groesste = 0\nwhile stack_height() > 0:\n    if stack_top() > groesste:\n        groesste = stack_top()\n    grab()\n    arm_right()\n    drop()\n    arm_left()\narm_right()\nwhile stack_height() > 0:\n    grab()\n    arm_left()\n    drop()\n    arm_right()\nwrite(groesste)\n",
    hint: "Zum Zurückbauen musst du den Stapel noch einmal umsetzen.",
    tips: [
      "Du siehst immer nur die oberste Kiste. Um die darunter zu sehen, musst du die obere wegnehmen.",
      "Setze die Kisten nacheinander auf den freien Stapel bei Platz 1 und merke dir dabei die größte Zahl.",
      "Setze danach alle Kisten zurück. Weil jedes Umsetzen die Reihenfolge umkehrt, liegt der Stapel nach dem Zurücksetzen wieder wie am Anfang.",
    ],
    check: {
      prompt:
        "Der Stapel hat unten 2, dann 7, oben 4. Du setzt ihn auf Platz 1 um. Wie liegt er danach?",
      answer: "Von unten: 4, 7, 2, denn das Umsetzen kehrt die Reihenfolge um.",
      distractors: [
        "Von unten: 2, 7, 4, denn Stapel behalten die Reihenfolge bei.",
        "Von unten: 7, 4, 2, denn der Stapel ordnet nach der Größe.",
      ],
      explanation:
        "Die oberste Kiste (4) wandert zuerst und liegt auf dem neuen Stapel unten. Wer den Stapel ein zweites Mal umsetzt, stellt die ursprüngliche Reihenfolge wieder her.",
      misconception: "Umsetzen ändert die Reihenfolge eines Stapels nicht",
    },
    requirements: {
      types: ["while", "if"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "band-und-stapel",
    title: "Rangieren",
    subtitle: "Band und Stapel wie im Rangierbahnhof",
    role: "transfer",
    description:
      "Die Kisten kommen am Band (Platz 0) in fester Reihenfolge an. Der Stapel bei Platz 1 ist das Abstellgleis. Stelle die Kisten ab Platz 2 in der Reihenfolge auf, die „nächste Eingabe“ als Liste liefert. Das Band und der Stapel dürfen dabei Kisten zwischenlagern. Die Hilfsfunktionen fahre_zu und bringe stehen im Editor. Die Wunschliste ist jede Runde anders.",
    concept: "Band und Stapel zusammen einsetzen",
    difficulty: 4,
    setups: setups(
      {
        crates: [0, 0, 0, 0, 0, 0],
        stacks: [1],
        belt: { slot: 0, incoming: [1, 2, 3, 4], onBelt: 4 },
        inputs: [[2, 1, 4, 3]],
        target: [0, 0, 2, 1, 4, 3],
        showInput: "Reihenfolge",
        ...rnd("rangier", 4, 5, [1, 9]),
      },
      {
        crates: [0, 0, 0, 0, 0],
        stacks: [1],
        belt: { slot: 0, incoming: [3, 1, 2], onBelt: 3 },
        inputs: [[3, 2, 1]],
        target: [0, 0, 3, 2, 1],
        showInput: "Reihenfolge",
        ...rnd("rangier", 4, 5, [1, 9]),
      },
      {
        crates: [0, 0, 0, 0, 0, 0],
        stacks: [1],
        belt: { slot: 0, incoming: [4, 2, 1, 3], onBelt: 4 },
        inputs: [[1, 2, 4, 3]],
        target: [0, 0, 1, 2, 4, 3],
        showInput: "Reihenfolge",
        ...rnd("rangier", 4, 5, [1, 9]),
      },
    ),
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "armPosition",
      "crateAt",
      "for",
      "while",
      "set",
      "change",
      "math",
      "logic",
      "define",
      "call",
      "read",
      "lists",
      "length",
      "item",
    ],
    solution:
      fahreZu +
      "def bringe(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\nziel = read()\nplatz = 2\nfor i in range(length(ziel)):\n    gewollt = item(ziel, i)\n    while crate_at(1) != gewollt:\n        bringe(0, 1)\n    bringe(1, platz)\n    platz = platz + 1\n",
    starter:
      fahreZu +
      "def bringe(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\n",
    hint: "Schau mit „Zahl auf Platz …“ auf die oberste Kiste des Abstellgleises.",
    tips: [
      "Gehe die Wunschliste der Reihe nach durch. Für jede Zahl gibt es genau einen Weg ins Regal: über die Spitze des Stapels.",
      "Liegt die gewünschte Kiste noch nicht oben auf dem Stapel, schiebe die vorderste Kiste vom Band auf den Stapel.",
      "Liegt sie oben, bringst du sie auf den nächsten freien Regalplatz ab Platz 2. Die Hilfsfunktionen fahre_zu und bringe(von, nach) stehen schon im Editor.",
    ],
    check: {
      prompt:
        "Warum lässt sich mit nur einem Abstellgleis nicht jede Reihenfolge herstellen?",
      answer:
        "Weil vom Stapel nur die oberste Kiste kommt und tiefere Kisten blockiert sind.",
      distractors: [
        "Weil das Band die Kisten schneller liefert, als der Arm sie abnehmen kann.",
        "Weil ein Stapel nur Kisten mit aufsteigender Zahl aufnehmen darf.",
      ],
      explanation:
        "Eine Kiste unter einer anderen kommt erst heraus, wenn die obere weg ist. Manche Reihenfolgen verlangen aber genau das Gegenteil. Diese Aufgaben sind deshalb so gewählt, dass es klappt.",
      misconception: "Mit Band und Stapel gelingt jede Reihenfolge",
    },
  },
  {
    id: "dynamische-reihung",
    title: "Das wachsende Regal",
    subtitle: "Einfügen in der Mitte kostet Verschiebungen",
    role: "transfer",
    description:
      "Das Regal ab Platz 1 ist aufsteigend sortiert, ganz rechts ist ein Platz frei. Auf dem Band (Platz 0) liegt eine neue Kiste. Füge sie an der richtigen Stelle ein, sodass die Reihe sortiert bleibt: Dafür müssen größere Kisten einen Platz nach rechts rücken. Gib mit „gib … aus“ aus, wie viele Kisten du verschoben hast. Regal und neue Kiste sind jede Runde anders.",
    concept: "Einfügen in eine Reihung und Verschiebeaufwand",
    difficulty: 5,
    setups: setups(
      {
        crates: [0, 3, 5, 8, 9, 0],
        belt: { slot: 0, incoming: [6], onBelt: 1 },
        target: [0, 3, 5, 6, 8, 9],
        answer: "moves",
        ...rnd("insertRow", 4, 6, [1, 40]),
      },
      {
        crates: [0, 4, 7, 12, 0],
        belt: { slot: 0, incoming: [20], onBelt: 1 },
        target: [0, 4, 7, 12, 20],
        answer: "moves",
        ...rnd("insertRow", 4, 6, [1, 40]),
      },
      {
        crates: [0, 5, 6, 7, 8, 0],
        belt: { slot: 0, incoming: [1], onBelt: 1 },
        target: [0, 1, 5, 6, 7, 8],
        answer: "moves",
        ...rnd("insertRow", 4, 6, [1, 40]),
      },
    ),
    caseNames: [
      "Einfügen in der Mitte",
      "Einfügen ganz hinten (nichts verschieben)",
      "Einfügen ganz vorn (alle verschieben)",
    ],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "armPosition",
      "crateAt",
      "slotCount",
      "while",
      "set",
      "change",
      "math",
      "logic",
      "define",
      "call",
      "write",
    ],
    solution:
      fahreZu +
      "neu = crate_at(0)\nverschoben = 0\np = slot_count() - 2\nwhile p >= 1 and crate_at(p) > neu:\n    fahre_zu(p)\n    grab()\n    arm_right()\n    drop()\n    verschoben = verschoben + 1\n    p = p - 1\nfahre_zu(0)\ngrab()\nfahre_zu(p + 1)\ndrop()\nwrite(verschoben)\n",
    hint: "Beginne mit dem Verschieben ganz rechts, denn nur dort ist ein Platz frei.",
    tips: [
      "„Zahl auf Platz …“ mit Platz 0 zeigt dir die neue Kiste auf dem Band. Der letzte Regalplatz ist frei, die letzte belegte Kiste steht auf „Anzahl Plätze“ − 2.",
      "Gehe von rechts nach links. Ist die Kiste auf Platz p größer als die neue, schiebe sie einen Platz nach rechts und zähle.",
      "Wenn keine größere Kiste mehr links steht, bringst du die neue Kiste vom Band auf Platz p + 1.",
    ],
    check: {
      prompt: "Warum ist das Einfügen ganz vorne teurer als ganz hinten?",
      answer:
        "Weil beim Einfügen vorne alle Kisten dahinter um einen Platz rücken müssen.",
      distractors: [
        "Weil die Plätze vorne kleiner sind und die Kisten dort enger stehen.",
        "Weil der Arm bis ganz nach vorn fahren muss und jede Fahrt gleich viel kostet.",
      ],
      explanation:
        "In einer Reihung stehen die Elemente direkt hintereinander. Eine Lücke in der Mitte entsteht nur, wenn alle Elemente dahinter verschoben werden. Das ist der Preis für den schnellen Zugriff über die Platznummer.",
      misconception: "Einfügen kostet in einer Reihung immer gleich viel",
    },
    requirements: { extraRounds: 2, authoredCases: true },
  },
  {
    id: "stapel-klammern",
    title: "Passen die Klammern?",
    subtitle: "Klammerprüfung mit einem Stapel",
    role: "challenge",
    description:
      "Auf dem Band liegen Klammerkisten: 1, 2 und 3 öffnen eine Klammer, 4, 5 und 6 schließen sie (4 schließt 1, 5 schließt 2, 6 schließt 3). Prüfe mit dem Stapel bei Platz 1, ob alle Klammern passen. Gib 1 aus, wenn ja, sonst 0. Platz 2 nimmt erledigte Paare auf. Der Arm startet über Platz 1. Die Kisten auf dem Band sind jede Runde anders.",
    concept: "Klammerprüfung mit Stapel",
    difficulty: 5,
    setups: setups(
      {
        crates: [0, 0, 0],
        arm: 1,
        stacks: [1, 2],
        belt: { slot: 0, incoming: [1, 2, 5, 4], onBelt: 4 },
        answer: "brackets",
        emptyHand: false,
        ...rnd("brackets", 4, 8),
      },
      {
        crates: [0, 0, 0],
        arm: 1,
        stacks: [1, 2],
        belt: { slot: 0, incoming: [1, 2, 4, 5], onBelt: 4 },
        answer: "brackets",
        emptyHand: false,
        ...rnd("brackets", 4, 8),
      },
      {
        crates: [0, 0, 0],
        arm: 1,
        stacks: [1, 2],
        belt: { slot: 0, incoming: [1, 1, 4], onBelt: 3 },
        answer: "brackets",
        emptyHand: false,
        ...rnd("brackets", 4, 8),
      },
      {
        crates: [0, 0, 0],
        arm: 1,
        stacks: [1, 2],
        belt: { slot: 0, incoming: [4, 1], onBelt: 2 },
        answer: "brackets",
        emptyHand: false,
        ...rnd("brackets", 4, 8),
      },
      {
        crates: [0, 0, 0],
        arm: 1,
        stacks: [1, 2],
        belt: { slot: 0, incoming: [1, 4, 2, 5], onBelt: 4 },
        answer: "brackets",
        emptyHand: false,
        ...rnd("brackets", 4, 8),
      },
      {
        crates: [0, 0, 0],
        arm: 1,
        stacks: [1, 2],
        belt: { slot: 0, incoming: [1, 4, 4], onBelt: 3 },
        answer: "brackets",
        emptyHand: false,
        ...rnd("brackets", 4, 8),
      },
      {
        crates: [0, 0, 0],
        arm: 1,
        stacks: [1, 2],
        belt: { slot: 0, incoming: [1, 5], onBelt: 2 },
        answer: "brackets",
        emptyHand: false,
        ...rnd("brackets", 4, 8),
      },
      {
        crates: [0, 0, 0],
        arm: 1,
        stacks: [1, 2],
        belt: { slot: 0, incoming: [], onBelt: 0 },
        answer: "brackets",
        emptyHand: false,
        ...rnd("brackets", 4, 8),
      },
    ),
    caseNames: [
      "Verschachtelt und richtig",
      "Falsche Reihenfolge der Schließer",
      "Zwei öffnende, eine schließende",
      "Schließende Klammer zuerst",
      "Nacheinander und richtig",
      "Überzählige schließende Klammer am Ende",
      "Schließende Klammer vom falschen Typ",
      "Leere Eingabe",
    ],
    available: [
      "armLeft",
      "armRight",
      "grab",
      "drop",
      "heldValue",
      "stackTop",
      "stackHeight",
      "beltLength",
      "while",
      "if",
      "set",
      "math",
      "logic",
      "write",
    ],
    solution:
      "passt = 1\nwhile belt_length() > 0 and passt == 1:\n    arm_left()\n    grab()\n    arm_right()\n    if held_value() <= 3:\n        drop()\n    else:\n        if stack_top() == held_value() - 3:\n            arm_right()\n            drop()\n            arm_left()\n            grab()\n            arm_right()\n            drop()\n            arm_left()\n        else:\n            passt = 0\nif passt == 1 and stack_height() == 0:\n    write(1)\nelse:\n    write(0)\n",
    hint: "Öffnende Kisten wandern auf den Stapel. Eine schließende Kiste muss zur obersten Kiste passen.",
    tips: [
      "Hole die vorderste Kiste vom Band und fahre mit ihr zum Stapel bei Platz 1. Dort entscheidest du mit „Zahl im Greifer“.",
      "Öffnet die Kiste, kommt sie auf den Stapel. Schließt sie, muss „Oberste Zahl“ gleich „Zahl im Greifer“ − 3 sein.",
      "Bei einem Paar legst du beide Kisten auf Platz 2 ab. Passt es nicht, merkst du dir das in einer Variablen. Am Ende muss der Stapel leer sein.",
    ],
    check: {
      prompt:
        "Welche Eigenschaft des Stapels macht die Klammerprüfung möglich?",
      answer:
        "Die zuletzt geöffnete Klammer liegt oben und muss als Erste geschlossen werden.",
      distractors: [
        "Der Stapel sortiert die Klammern nach ihrer Zahl, passende liegen nebeneinander.",
        "Der Stapel zählt, wie viele Klammern geöffnet sind, und meldet es am Ende.",
      ],
      explanation:
        "Verschachtelte Klammern schließen sich in umgekehrter Reihenfolge der Öffnung. Genau das liefert ein Stapel (LIFO) von allein.",
      misconception:
        "Für die Klammerprüfung genügt es, öffnende und schließende zu zählen",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
]);

/** Kapitel „Teile und herrsche“ (QP eA): Rekursion mit Hanoi, Mergesort und Quicksort. */
const teileUndHerrsche = worldTasks("lager", "welt-lager-rekursion", [
  {
    id: "rek-fahren",
    title: "Rekursion ohne Schleife",
    subtitle: "Eine Funktion ruft sich selbst auf",
    description:
      "Bringe die Kiste vom ersten auf den letzten Platz, aber ohne Schleife. Schreibe eine Funktion fahre(n): Sind noch Fahrten übrig, fährt der Arm einen Platz nach rechts und ruft fahre für den Rest selbst auf. Der Ansatz im Editor stürzt noch ab: Es fehlt der Basisfall.",
    concept: "Rekursion: Basisfall und Selbstaufruf",
    difficulty: 1,
    setups: setups({ crates: [7, 0, 0, 0, 0], target: [0, 0, 0, 0, 7] }),
    available: [
      "armRight",
      "grab",
      "drop",
      "slotCount",
      "if",
      "set",
      "logic",
      "math",
      "define",
      "call",
    ],
    starter:
      "def fahre(n):\n    arm_right()\n    fahre(n - 1)\n\ngrab()\nfahre(slot_count() - 1)\ndrop()\n",
    solution:
      "def fahre(n):\n    if n > 0:\n        arm_right()\n        fahre(n - 1)\n\ngrab()\nfahre(slot_count() - 1)\ndrop()\n",
    hint: "Wann soll die Funktion aufhören, sich selbst aufzurufen?",
    tips: [
      "Eine rekursive Funktion erledigt einen kleinen Schritt und überlässt den Rest einem Aufruf von sich selbst.",
      "Der Parameter n zählt die Fahrten, die noch nötig sind. Mit jedem Aufruf wird er um 1 kleiner.",
      "Bei n gleich 0 ist nichts mehr zu tun: Dann darf die Funktion sich nicht noch einmal aufrufen. Das ist der Basisfall.",
    ],
    check: {
      prompt:
        "fahre wird mit n = 2 aufgerufen. Wie oft fährt der Arm dabei nach rechts?",
      answer: "Zweimal, denn der Aufruf mit n = 0 fährt nicht mehr.",
      distractors: [
        "Dreimal, denn auch der Aufruf mit n = 0 fährt noch einmal.",
        "Einmal, denn nur der erste Aufruf fährt.",
      ],
      explanation:
        "Jeder Aufruf mit n > 0 fährt einen Platz und ruft sich mit n − 1 auf. Beim Basisfall n = 0 endet die Kette ohne Fahrt.",
      misconception: "Der Aufruf im Basisfall tut auch noch etwas",
    },
    requirements: { recursive: true },
  },
  {
    id: "rek-summe",
    title: "Die Summe rekursiv",
    subtitle: "Eine Funktion ruft sich selbst auf",
    description:
      "Gib die Summe aller Zahlen im Regal aus (leere Plätze zählen 0). Schreibe dazu eine rekursive Funktion summe(platz), die ihr Ergebnis mit „gib zurück“ liefert. Der Arm bleibt stehen, die Kamera liest mit „Zahl auf Platz …“. Beginne bei Platz 0. Das Regal ist jede Runde anders.",
    concept: "Rekursion mit Basisfall",
    difficulty: 1,
    setups: setups(
      {
        crates: [3, 1, 4, 1, 5],
        answer: "sum",
        random: { min: 3, max: 7, values: [0, 9] },
      },
      {
        crates: [9],
        answer: "sum",
        random: { min: 3, max: 7, values: [0, 9] },
      },
      {
        crates: [0, 0, 6, 0],
        answer: "sum",
        random: { min: 3, max: 7, values: [0, 9] },
      },
      {
        crates: [2, 7],
        answer: "sum",
        random: { min: 3, max: 7, values: [0, 9] },
      },
    ),
    caseNames: [
      "Mehrere Kisten",
      "Nur ein Platz",
      "Fast alle Plätze leer",
      "Zwei Plätze",
    ],
    available: [
      "crateAt",
      "slotCount",
      "if",
      "set",
      "logic",
      "math",
      "define",
      "call",
      "return",
      "write",
    ],
    solution:
      "def summe(platz):\n    if platz == slot_count():\n        return 0\n    return crate_at(platz) + summe(platz + 1)\n\nwrite(summe(0))\n",
    hint: "Wie groß ist die Summe der Plätze hinter dem letzten Platz?",
    tips: [
      "Wie hängt die Summe der Plätze ab Platz i mit der Summe der Plätze ab Platz i + 1 zusammen?",
      "Die Summe ab Platz i ist die Zahl auf Platz i plus die Summe ab Platz i + 1. Eine rekursive Funktion braucht außerdem einen Basisfall: einen Fall, bei dem sie nicht weiter aufruft, sondern direkt antwortet.",
      "Hinter dem letzten Platz ist die Summe 0. Das ist der Basisfall. Von außen rufst du die Funktion mit Platz 0 auf und gibst ihr Ergebnis aus.",
    ],
    check: {
      prompt:
        "Das Regal hat 3 Plätze, summe wird mit Platz 0 aufgerufen. Welche Aufrufe warten noch auf ihr Ergebnis, wenn der Basisfall für Platz 3 erreicht ist?",
      answer:
        "summe(0), summe(1) und summe(2), denn jeder wartet auf den nächsten.",
      distractors: [
        "Nur summe(3), denn die früheren Aufrufe sind dann schon alle fertig.",
        "Keiner, denn jeder Aufruf gibt sein Ergebnis zurück, bevor der nächste beginnt.",
      ],
      explanation:
        "Jeder Aufruf addiert erst, wenn der Aufruf für den nächsten Platz sein Ergebnis zurückgibt. Beim Basisfall stehen deshalb summe(0), summe(1) und summe(2) wartend übereinander. Danach werden sie von hinten nach vorn fertig: Platz 2 plus 0, dann Platz 1 plus dieses Ergebnis und so weiter.",
      misconception: "Ein Aufruf ist fertig, bevor der nächste beginnt",
    },
    requirements: { recursive: true, extraRounds: 2, authoredCases: true },
  },
  {
    id: "rek-maximum",
    title: "Teile und herrsche im Regal",
    subtitle: "Das Maximum aus zwei Hälften",
    description:
      "Finde die größte Zahl im Regal, ohne den Arm zu bewegen. Die Funktion groesstes(links, rechts) soll für einen Bereich von Plätzen die größte Zahl zurückgeben: Sie teilt den Bereich in der Mitte, fragt sich selbst für beide Hälften und nimmt die größere Antwort. Gib das Ergebnis für das ganze Regal aus. Der Ansatz im Editor stürzt noch ab. Das Regal ist jede Runde anders.",
    concept: "Rekursion: Teilen und Zusammensetzen",
    difficulty: 2,
    setups: setups(
      {
        crates: [3, 8, 2, 5],
        answer: "max",
        random: { min: 4, max: 8, values: [1, 9] },
      },
      {
        crates: [9],
        answer: "max",
        random: { min: 4, max: 8, values: [1, 9] },
      },
      {
        crates: [1, 2, 3, 4, 6],
        answer: "max",
        random: { min: 4, max: 8, values: [1, 9] },
      },
      {
        crates: [7, 7, 7],
        answer: "max",
        random: { min: 4, max: 8, values: [1, 9] },
      },
    ),
    caseNames: [
      "Größte Zahl mittendrin",
      "Nur ein Platz",
      "Größte Zahl ganz hinten",
      "Alle Zahlen gleich",
    ],
    available: [
      "crateAt",
      "slotMiddle",
      "slotCount",
      "if",
      "set",
      "logic",
      "math",
      "define",
      "call",
      "return",
      "write",
    ],
    starter:
      "def groesstes(links, rechts):\n    mitte = slot_middle(links, rechts)\n    a = groesstes(links, mitte)\n    b = groesstes(mitte + 1, rechts)\n    if a > b:\n        return a\n    return b\n\nwrite(groesstes(0, slot_count() - 1))\n",
    solution:
      "def groesstes(links, rechts):\n    if links == rechts:\n        return crate_at(links)\n    mitte = slot_middle(links, rechts)\n    a = groesstes(links, mitte)\n    b = groesstes(mitte + 1, rechts)\n    if a > b:\n        return a\n    return b\n\nwrite(groesstes(0, slot_count() - 1))\n",
    hint: "Was ist die größte Zahl eines Bereichs, der nur aus einem Platz besteht?",
    tips: [
      "Das Maximum eines Bereichs ist das größere der Maxima seiner beiden Hälften.",
      "Der Basisfall ist ein Bereich mit nur einem Platz: Die Antwort steht direkt auf diesem Platz.",
      "Ergänze am Anfang der Funktion die Abfrage nach dem Bereich mit einem Platz und gib dort die Zahl zurück. Der Rest des Ansatzes stimmt schon.",
    ],
    check: {
      prompt:
        "Warum stürzt der Ansatz ohne Basisfall ab, obwohl jede Hälfte kleiner wird?",
      answer: "Ein Bereich mit einem Platz wird beim Teilen nicht kleiner.",
      distractors: [
        "Die Funktion ruft sich auf, bevor sie den Bereich geteilt hat.",
        "Bei ungerader Platzzahl sind die Hälften nie gleich groß, das stört die Funktion.",
      ],
      explanation:
        "Bei einem Bereich mit einem Platz ist die Mitte dieser Platz, und der Aufruf für die linke Hälfte ist derselbe Aufruf wie vorher. Der Basisfall unterbricht diese Kette.",
      misconception:
        "Jeder rekursive Aufruf bearbeitet automatisch ein kleineres Problem",
    },
    requirements: { recursive: true, extraRounds: 2, authoredCases: true },
  },
  {
    id: "rek-binaere-suche",
    title: "Binäre Suche rekursiv",
    subtitle: "Eine Funktion ruft sich selbst auf",
    description:
      "Das Regal ist sortiert und die Blicke sind begrenzt. Schreibe eine rekursive Funktion suche(links, rechts, gesucht), die den Platz der gesuchten Zahl mit „gib zurück“ liefert, oder −1, wenn es sie nicht gibt. Gib das Ergebnis für das ganze Regal aus. Regal und gesuchte Zahl sind jede Runde anders.",
    concept: "Rekursion mit return",
    difficulty: 3,
    setups: setups(
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [8],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33],
        inputs: [32],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
        inputs: [34],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [2],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [5],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [6],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [1],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
      {
        crates: [2, 5, 8, 11, 14, 17, 20, 23],
        inputs: [24],
        answer: "position",
        maxLooks: 4,
        ...rnd("sortedSearch", 8, 14, [1, 40]),
      },
    ),
    caseNames: [
      "Gesuchte Zahl links der Mitte",
      "Gesuchte Zahl fehlt rechts",
      "Gesuchte Zahl ganz hinten",
      "Gesuchte Zahl auf Platz 0 (Bereich mit einer Kiste)",
      "Gesuchte Zahl auf Platz 1",
      "Gesuchte Zahl fehlt (Bereich mit einer Kiste)",
      "Gesuchte Zahl kleiner als alle",
      "Gesuchte Zahl größer als alle",
    ],
    available: [
      "crateAt",
      "slotMiddle",
      "slotCount",
      "if",
      "set",
      "logic",
      "math",
      "define",
      "call",
      "return",
      "read",
      "write",
    ],
    solution:
      "def suche(links, rechts, gesucht):\n    if links > rechts:\n        return -1\n    mitte = slot_middle(links, rechts)\n    if crate_at(mitte) == gesucht:\n        return mitte\n    if crate_at(mitte) < gesucht:\n        return suche(mitte + 1, rechts, gesucht)\n    return suche(links, mitte - 1, gesucht)\n\nwrite(suche(0, slot_count() - 1, read()))\n",
    hint: "Mit jedem Aufruf wird der Bereich, den die Funktion untersucht, kleiner.",
    tips: [
      "Basisfall zuerst: Ist links größer als rechts, gibt es die Zahl nicht, und die Funktion gibt −1 zurück.",
      "Liegt die gesuchte Kiste genau in der Mitte, gib den Platz mit return zurück.",
      "Sonst ruft die Funktion sich selbst für die passende Hälfte auf und gibt deren Ergebnis mit return weiter.",
    ],
    check: {
      prompt: "Was passiert, wenn die rekursive Suche keinen Basisfall hat?",
      answer: "Sie ruft sich endlos selbst auf, bis der Computer abbricht.",
      distractors: [
        "Sie findet die Kiste auch dann, braucht aber etwas mehr Blicke als sonst.",
        "Sie bricht von allein ab, sobald der Bereich leer ist, und gibt −1 zurück.",
      ],
      explanation:
        "Jeder Aufruf macht das Problem kleiner. Der Basisfall ist die Stelle, an der das Problem so klein ist, dass die Funktion direkt antworten kann. Ohne ihn hört die Kette der Aufrufe nie auf.",
      misconception: "Rekursion endet von allein",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "rek-hanoi",
    title: "Die Türme von Hanoi",
    subtitle: "Rekursion mit drei Stapeln",
    description:
      "Auf Platz 0 liegt ein Turm aus drei Scheiben, unten die größte. Bringe den ganzen Turm auf Platz 2. Der Arm trägt immer nur eine Scheibe, und keine größere Scheibe darf auf eine kleinere. Platz 1 hilft beim Zwischenlagern. Die Hilfsfunktionen fahre_zu und bewege(von, nach) sind schon da.",
    concept: "Rekursion: Hanoi",
    difficulty: 3,
    setups: setups({
      crates: [0, 0, 0],
      stacks: [0, 1, 2],
      stackCrates: { 0: [3, 2, 1] },
      noBiggerOnSmaller: true,
      targetStacks: { 2: [3, 2, 1] },
    }),
    available: [
      ...movement,
      "armPosition",
      "stackHeight",
      "while",
      "if",
      "set",
      "math",
      "logic",
      "define",
      "call",
    ],
    starter:
      fahreZu +
      "def bewege(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\n",
    solution:
      fahreZu +
      "def bewege(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\ndef turm(n, von, nach, hilf):\n    if n > 0:\n        turm(n - 1, von, hilf, nach)\n        bewege(von, nach)\n        turm(n - 1, hilf, nach, von)\n\nturm(stack_height(), 0, 2, 1)\n",
    hint: "Ein Turm mit n Scheiben besteht aus kleineren Türmen.",
    tips: [
      "Was muss mit den kleineren Scheiben passieren, bevor die größte Scheibe bewegt werden kann?",
      "Eine Funktion für n Scheiben ruft sich für n − 1 Scheiben selbst auf, einmal vor und einmal nach dem Zug der größten Scheibe. Für 0 Scheiben ist nichts zu tun.",
      "Die Funktion bekommt n, von, nach und hilf. Erst n − 1 Scheiben von „von“ auf „hilf“, dann bewege(von, nach), dann n − 1 Scheiben von „hilf“ auf „nach“. Starte mit der Höhe des Stapels auf Platz 0.",
    ],
    check: {
      prompt: "Welche Scheibe wird beim Turm von Hanoi am häufigsten bewegt?",
      answer: "Die kleinste, denn sie zieht in jedem zweiten Zug.",
      distractors: [
        "Die größte, denn sie muss den weitesten Weg zurücklegen.",
        "Alle gleich oft, denn jede Scheibe zieht zweimal.",
      ],
      explanation:
        "Die größte Scheibe zieht genau einmal, in der Mitte der Lösung, die zweitgrößte zweimal, die drittgrößte viermal und so weiter. Die kleinste zieht deshalb in jedem zweiten Zug.",
      misconception: "Jede Scheibe wird gleich oft bewegt",
    },
    requirements: { recursive: true },
  },
  {
    id: "rek-hanoi-zuege",
    title: "Wie viele Züge braucht der Turm?",
    subtitle: "Rekursion mit Rückgabewert",
    description:
      "Auf Platz 0 liegt ein Turm aus Scheiben, unten die größte. Der Arm bewegt nichts. Berechne mit einer rekursiven Funktion zuege(n), wie viele Züge das Umsetzen eines Turms aus n Scheiben nach den Hanoi-Regeln (eine Scheibe pro Zug, nie eine größere auf eine kleinere) mindestens braucht, und gib die Zahl für den Turm auf Platz 0 aus. Die Höhe des Turms liefert „Kisten auf dem Stapel“.",
    concept: "Rekursion: Hanoi-Aufwand",
    difficulty: 4,
    setups: setups({
      crates: [0, 0, 0],
      stacks: [0, 1, 2],
      stackCrates: { 0: [5, 4, 3, 2, 1] },
      noBiggerOnSmaller: true,
      targetStacks: { 0: [5, 4, 3, 2, 1] },
      answer: "hanoiMoves",
    }),
    available: [
      "stackHeight",
      "if",
      "set",
      "logic",
      "math",
      "define",
      "call",
      "return",
      "write",
    ],
    solution:
      "def zuege(n):\n    if n == 0:\n        return 0\n    return 2 * zuege(n - 1) + 1\n\nwrite(zuege(stack_height()))\n",
    hint: "Wie viele Züge braucht ein Turm ohne Scheiben?",
    tips: [
      "Ein Turm mit n Scheiben: erst n − 1 Scheiben beiseite, dann die große Scheibe, dann die n − 1 Scheiben wieder darauf.",
      "Die Zahl der Züge ist also zweimal die Zahl für n − 1 Scheiben, plus der Zug der größten Scheibe.",
      "Basisfall: Ein Turm ohne Scheiben braucht 0 Züge. Die Funktion bekommt n und gibt den Wert mit „gib zurück“ zurück. Aufgerufen wird sie mit „Kisten auf dem Stapel“.",
    ],
    check: {
      prompt: "Wie viele Züge braucht ein Turm aus 4 Scheiben mindestens?",
      answer: "15, denn 2 · 7 + 1: zweimal Turm mit 3 Scheiben plus ein Zug.",
      distractors: [
        "8, denn jede Scheibe wird zweimal bewegt, also 4 · 2.",
        "16, denn jede der 4 Scheiben braucht jeweils 4 Züge.",
      ],
      explanation:
        "Es gilt z(1) = 1, z(2) = 3, z(3) = 7 und z(4) = 2 · 7 + 1 = 15. Mit jeder Scheibe mehr verdoppelt sich der Aufwand.",
      misconception: "Der Aufwand wächst nur linear mit der Zahl der Scheiben",
    },
    requirements: { recursive: true },
  },
  {
    id: "rek-umdrehen",
    title: "Das Regal rekursiv spiegeln",
    subtitle: "Außen tauschen, innen weitermachen",
    description:
      "Spiegle das Regal: Die erste Kiste tauscht mit der letzten, die zweite mit der vorletzten und so weiter. Alle Plätze sind belegt. Schreibe dazu die rekursive Funktion umdrehen(links, rechts) für den Bereich von Platz links bis Platz rechts. Hilfsfunktionen fahre_zu und tausche(a, b) stehen im Editor. Der Greifer darf nur so oft zugreifen, wie es Paare gibt. Das Regal ist jede Runde anders lang.",
    concept: "Rekursion: Bereich schrumpft",
    difficulty: 4,
    setups: setups(
      {
        crates: [1, 2, 3, 4, 5],
        target: [5, 4, 3, 2, 1],
        maxHandling: 6,
        ...rnd("flipRec", 4, 7),
      },
      {
        crates: [7, 3, 9, 4],
        target: [4, 9, 3, 7],
        maxHandling: 6,
        ...rnd("flipRec", 4, 7),
      },
      {
        crates: [2, 8, 5, 1, 6, 9],
        target: [9, 6, 1, 5, 8, 2],
        maxHandling: 9,
        ...rnd("flipRec", 4, 7),
      },
      {
        crates: [4, 7],
        target: [7, 4],
        maxHandling: 3,
        ...rnd("flipRec", 4, 7),
      },
    ),
    caseNames: [
      "Fünf Kisten",
      "Vier Kisten",
      "Sechs Kisten",
      "Nur zwei Kisten",
    ],
    available: [
      ...movement,
      "swap",
      "armPosition",
      "slotCount",
      "while",
      "if",
      "set",
      "math",
      "logic",
      "define",
      "call",
    ],
    starter: fahreZu + tausche,
    solution:
      fahreZu +
      tausche +
      "def umdrehen(links, rechts):\n    if links < rechts:\n        tausche(links, rechts)\n        umdrehen(links + 1, rechts - 1)\n\numdrehen(0, slot_count() - 1)\n",
    hint: "Wann ist der innere Bereich so klein, dass es nichts mehr zu tauschen gibt?",
    tips: [
      "Wenn die beiden äußeren Kisten schon richtig stehen: Was bleibt dann noch zu spiegeln?",
      "Außen tauschen, dann den inneren Bereich spiegeln. Er reicht von links + 1 bis rechts − 1.",
      "Solange links kleiner als rechts ist, gibt es ein Paar zu tauschen. Sonst ist der Bereich leer oder hat nur die mittlere Kiste, und nichts ist mehr zu tun.",
    ],
    check: {
      prompt: "Wann hört umdrehen(links, rechts) auf, sich aufzurufen?",
      answer:
        "Sobald links nicht mehr kleiner als rechts ist, endet der Aufruf.",
      distractors: [
        "Sobald die Kiste auf dem Platz links die kleinste Zahl trägt.",
        "Sobald der Greifer beim Tauschen eine Kiste in der Hand hält.",
      ],
      explanation:
        "Der Basisfall ist ein Bereich mit höchstens einer Kiste. Jeder Aufruf macht den Bereich um zwei Kisten kleiner, bis dieser Fall erreicht ist.",
      misconception: "Die Rekursion hängt von den Zahlen auf den Kisten ab",
    },
    requirements: { recursive: true },
  },
  {
    id: "rek-mergesort",
    title: "Mergesort mit Hilfsregal",
    subtitle: "Teilen, sortieren, zusammenführen",
    description:
      "Hinter dem Regal steht ein gleich großes Hilfsregal („Arm zum Hilfsregal“ und „Arm zum Regal“ wechseln die Reihe, „Zahl hinten auf Platz …“ liest hinten). Sortiere rekursiv: Teile den Bereich in zwei Hälften, sortiere beide ebenso und führe sie zusammen. Die Funktion zusammenfuehren(links, mitte, rechts) ist schon fertig. Schreibe sortiere(links, rechts). Die Reihe ist jede Runde anders.",
    concept: "Mergesort",
    difficulty: 5,
    setups: setups(
      {
        crates: [5, 2, 8, 1],
        auxSlots: 4,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [4, 3, 2, 1],
        auxSlots: 4,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [3, 6, 1, 5, 2, 4],
        auxSlots: 6,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [2, 1],
        auxSlots: 2,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [3, 1, 3, 1, 2],
        auxSlots: 5,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [1, 2, 3, 4],
        auxSlots: 4,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
    ),
    caseNames: [
      "Gemischte Reihe",
      "Umgekehrt sortiert",
      "Sechs Kisten",
      "Zwei Kisten",
      "Fünf Kisten mit gleichen Zahlen",
      "Schon sortiert",
    ],
    available: [
      ...movement,
      "swap",
      "armBack",
      "armFront",
      "armPosition",
      "auxAt",
      "crateAt",
      "slotCount",
      "slotMiddle",
      "for",
      "while",
      "if",
      "set",
      "change",
      "math",
      "logic",
      "define",
      "call",
    ],
    starter: fahreZu + merge,
    solution: fahreZu + merge + mergeSort,
    hint: "Teile das Problem, bis es winzig ist, und füge die Teillösungen wieder zusammen.",
    tips: [
      "Basisfall: Ein Bereich mit nur einer Kiste ist schon sortiert. Ist links nicht kleiner als rechts, gibt es nichts zu tun.",
      "Sonst teilt „Mitte von … und …“ den Bereich. Sortiere erst die linke Hälfte, dann die rechte, jeweils mit sortiere.",
      "Zum Schluss führt zusammenfuehren(links, mitte, rechts) die beiden sortierten Hälften zusammen. Starte mit dem ganzen Regal: von Platz 0 bis zum letzten Platz.",
    ],
    check: {
      prompt: "Wozu braucht Mergesort das Hilfsregal?",
      answer:
        "Beim Zusammenführen liegen die Hälften dort, vorn wird neu gefüllt.",
      distractors: [
        "Dort werden die größten Kisten abgelegt, damit vorne mehr Platz zum Sortieren bleibt.",
        "Es ersetzt die Rekursion: Das Hilfsregal merkt sich, welche Hälfte schon sortiert ist.",
      ],
      explanation:
        "Das Zusammenführen schreibt jede Kiste an ihre endgültige Stelle. Damit dabei keine Kiste überschrieben wird, kommen alle erst nach hinten. Mergesort braucht deshalb zusätzlichen Platz.",
      misconception: "Mergesort sortiert ohne zusätzlichen Platz",
    },
    requirements: { recursive: true },
  },
  {
    id: "rek-quicksort",
    title: "Quicksort",
    subtitle: "Pivot wählen, aufteilen, wiederholen",
    role: "transfer",
    description:
      "Nimm die letzte Kiste des Bereichs als Pivot. Tausche alle kleineren Kisten nach vorn, setze den Pivot dazwischen und sortiere beide Seiten mit demselben Verfahren. Schreibe quicksort(links, rechts). Die Hilfsfunktionen fahre_zu und tausche(a, b) sind schon da. Der Greifer darf nur begrenzt oft greifen, tauschen und absetzen. Die Reihe ist jede Runde anders.",
    concept: "Quicksort",
    difficulty: 5,
    setups: setups(
      {
        crates: [4, 7, 1, 6, 3, 5],
        sorted: true,
        maxHandling: quicksortHandling([4, 7, 1, 6, 3, 5]) + QUICKSORT_SLACK,
        ...rnd("quicksort", 5, 7),
      },
      {
        crates: [5, 4, 3, 2, 1],
        sorted: true,
        maxHandling: quicksortHandling([5, 4, 3, 2, 1]) + QUICKSORT_SLACK,
        ...rnd("quicksort", 5, 7),
      },
      {
        crates: [5, 3, 8, 1, 9, 2],
        sorted: true,
        maxHandling: quicksortHandling([5, 3, 8, 1, 9, 2]) + QUICKSORT_SLACK,
        ...rnd("quicksort", 5, 7),
      },
      ...[
        [1, 2, 3, 4, 5],
        [3, 1, 3, 2, 3],
        [2, 2, 2, 2],
        [2, 1],
        [4, 5, 6, 1],
      ].map((crates): LagerSetup => ({
        crates,
        sorted: true,
        maxHandling: quicksortHandling(crates) + QUICKSORT_SLACK,
        ...rnd("quicksort", 5, 7),
      })),
    ),
    caseNames: [
      "Gemischte Reihe",
      "Umgekehrt sortiert",
      "Sechs Kisten",
      "Schon sortiert",
      "Der Pivot kommt mehrfach vor",
      "Alle Zahlen gleich",
      "Zwei Kisten",
      "Kleinste Kiste ganz hinten",
    ],
    available: sortTools,
    starter: fahreZu + tausche,
    solution: fahreZu + tausche + quickSort,
    hint: "Nach dem Aufteilen steht der Pivot schon an seinem endgültigen Platz.",
    tips: [
      "Merke dir den Pivot (die Kiste auf Platz rechts) und eine Grenze, die bei links beginnt.",
      "Gehe alle Plätze von links bis rechts − 1 durch. Ist die Kiste kleiner als der Pivot, tausche sie an die Grenze und schiebe die Grenze weiter.",
      "Zuletzt tauschst du den Pivot an die Grenze. Dann sortierst du links davon und rechts davon mit quicksort. Den Basisfall bildet ein Bereich mit höchstens einer Kiste.",
    ],
    check: {
      prompt:
        "Wann arbeitet Quicksort mit dem letzten Element als Pivot besonders schlecht?",
      answer:
        "Bei einem schon sortierten Regal, denn der Pivot teilt nur eine Kiste ab.",
      distractors: [
        "Bei einem Regal mit lauter verschiedenen Zahlen, weil der Pivot dann nie in der Mitte landet.",
        "Bei einem Regal mit vielen Kisten, weil dann immer viele Aufrufe nötig sind.",
      ],
      explanation:
        "Ist der Pivot immer die größte oder kleinste Kiste, bleibt eine Seite leer und die andere fast so groß wie vorher. Dann sind n Aufrufe hintereinander nötig, statt etwa log n.",
      misconception: "Quicksort ist immer schnell",
    },
    requirements: { recursive: true },
  },
  {
    id: "rek-hanoi-protokoll",
    title: "Hanoi mit Protokoll",
    subtitle: "Anderes Ziel, gleiche Idee",
    role: "transfer",
    description:
      "Diesmal soll der Turm von Platz 0 auf Platz 1 ziehen, Platz 2 hilft beim Zwischenlagern. Der Turm hat drei Scheiben. Führe Buch über jeden Zug: Gib vor jedem Zug erst den Platz aus, von dem die Scheibe kommt, und dann den Platz, auf den sie geht. Die Hilfsfunktionen fahre_zu und bewege(von, nach) stehen im Editor, die Rekursion schreibst du selbst.",
    concept: "Rekursion übertragen: Hanoi mit anderem Ziel",
    difficulty: 5,
    setups: setups({
      crates: [0, 0, 0],
      stacks: [0, 1, 2],
      stackCrates: { 0: [3, 2, 1] },
      noBiggerOnSmaller: true,
      targetStacks: { 1: [3, 2, 1] },
      answer: "hanoiLog",
    }),
    available: [
      ...movement,
      "armPosition",
      "stackHeight",
      "while",
      "if",
      "set",
      "math",
      "logic",
      "define",
      "call",
      "write",
    ],
    starter:
      fahreZu +
      "def bewege(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\n",
    solution:
      fahreZu +
      "def bewege(von, nach):\n    fahre_zu(von)\n    grab()\n    fahre_zu(nach)\n    drop()\n\ndef turm(n, von, nach, hilf):\n    if n > 0:\n        turm(n - 1, von, hilf, nach)\n        write(von)\n        write(nach)\n        bewege(von, nach)\n        turm(n - 1, hilf, nach, von)\n\nturm(stack_height(), 0, 1, 2)\n",
    hint: "Wie ändern sich die Rollen von Start, Ziel und Hilfsplatz?",
    tips: [
      "Die Idee ist dieselbe wie beim Turm von Platz 0 nach Platz 2. Nur Ziel und Hilfsplatz tauschen ihre Plätze.",
      "Die Funktion bekommt Start, Ziel und Hilfsplatz als Parameter. Beim Aufruf für den kleineren Turm vertauschen sich ihre Rollen.",
      "Das Protokoll gehört direkt vor den Zug der größten Scheibe: erst von, dann nach ausgeben, dann bewegen. Aufgerufen wird mit der Höhe des Stapels, Start 0, Ziel 1 und Hilfsplatz 2.",
    ],
    check: {
      prompt:
        "Der Turm hat 2 Scheiben und zieht von Platz 0 nach Platz 1. Welche Zahlen stehen im Protokoll?",
      answer: "0, 2, 0, 1, 2, 1: erst die kleine Scheibe auf den Hilfsplatz 2.",
      distractors: [
        "0, 1, 0, 2, 1, 2: erst die kleine Scheibe direkt auf das Ziel 1.",
        "0, 1, 0, 1: beide Scheiben ziehen in einem Zug auf den Platz 1.",
      ],
      explanation:
        "Die kleine Scheibe muss den Platz räumen, auf dem die große landet, und geht deshalb zuerst auf den Hilfsplatz 2. Dann zieht die große von 0 nach 1, und die kleine folgt von 2 nach 1.",
      misconception: "Die kleinste Scheibe kann gleich auf das Ziel",
    },
    requirements: { recursive: true },
  },
  {
    id: "rek-merge-selbst",
    title: "Das Zusammenführen selbst bauen",
    subtitle: "Zwei sortierte Hälften mischen",
    role: "challenge",
    description:
      "Die Funktion sortiere(links, rechts) aus der Mergesort-Aufgabe steht im Editor, nur das Zusammenführen fehlt. Schreibe zusammenfuehren(links, mitte, rechts): Die Plätze von links bis mitte und von mitte + 1 bis rechts sind sortiert. Kopiere den Bereich ins Hilfsregal, lies dort immer die kleinere der beiden vordersten Kisten und lege sie der Reihe nach vorn ab. Die Reihe ist jede Runde anders.",
    concept: "Mergesort: Zusammenführen",
    difficulty: 5,
    setups: setups(
      {
        crates: [5, 2, 8, 1],
        auxSlots: 4,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [4, 3, 2, 1],
        auxSlots: 4,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [3, 6, 1, 5, 2, 4],
        auxSlots: 6,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [2, 1],
        auxSlots: 2,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [3, 1, 3, 1, 2],
        auxSlots: 5,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
      {
        crates: [1, 2, 3, 4],
        auxSlots: 4,
        sorted: true,
        ...rnd("mergesort", 4, 6),
      },
    ),
    caseNames: [
      "Gemischte Reihe",
      "Umgekehrt sortiert",
      "Sechs Kisten",
      "Zwei Kisten",
      "Fünf Kisten mit gleichen Zahlen",
      "Schon sortiert",
    ],
    available: [
      ...movement,
      "swap",
      "armBack",
      "armFront",
      "armPosition",
      "auxAt",
      "crateAt",
      "slotCount",
      "slotMiddle",
      "for",
      "while",
      "if",
      "set",
      "change",
      "math",
      "logic",
      "define",
      "call",
    ],
    starter:
      fahreZu +
      "def zusammenfuehren(links, mitte, rechts):\n    fahre_zu(links)\n\n" +
      mergeSort,
    solution: fahreZu + merge + mergeSort,
    hint: "Kein Platz im Regal darf überschrieben werden, bevor seine Kiste gelesen wurde. Wohin bringst du sie deshalb zuerst?",
    tips: [
      "Das Zusammenführen überschreibt Plätze. Damit keine Kiste verloren geht, kommen zuerst alle Kisten des Bereichs ins Hilfsregal.",
      "Zwei Zähler laufen durch die beiden Hälften im Hilfsregal. Die kleinere vordere Kiste wandert auf den nächsten freien Platz im Regal, danach rückt ihr Zähler weiter.",
      "Ist eine Hälfte aufgebraucht, kommen die übrigen Kisten der anderen dran. Vergleiche mit „Zahl hinten auf Platz …“ und wechsle mit „Arm zum Hilfsregal“ und „Arm zum Regal“ zwischen den Reihen.",
    ],
    check: {
      prompt:
        "Beim Zusammenführen von 2, 5 und 3, 4 steht die 2 vorn. Welche Kiste kommt als Nächste dran?",
      answer: "Die 3, denn sie ist die kleinere der beiden vordersten Kisten.",
      distractors: [
        "Die 5, denn sie ist die größte Kiste der ersten Hälfte.",
        "Die 4, denn sie ist die letzte Kiste der zweiten Hälfte.",
      ],
      explanation:
        "Beide Hälften sind schon sortiert, deshalb ist immer eine der beiden vordersten Kisten die kleinste der übrigen. Es genügt, diese zwei zu vergleichen.",
      misconception:
        "Beim Zusammenführen muss man alle übrigen Kisten vergleichen",
    },
    requirements: { recursive: true },
  },
]);

/** Kapitel „Der Sortierturm“ (QP eA): binäre Suchbäume zum Anfassen. */
const sortierturm = worldTasks("lager", "welt-lager-baum", [
  {
    id: "baum-wurzel",
    title: "Die Wurzel und ihre Kinder",
    subtitle: "Knoten im Turm ansehen",
    description:
      "Im Turm liegen die Kisten wie in einem Baum: oben die Wurzel, darunter links und rechts je ein Kind. Fahre mit „In den Turm einfahren“ an die Wurzel. Gib mit „gib … aus“ die Zahl der Wurzel aus, danach die Zahl ihres linken Kindes und die ihres rechten Kindes. Fehlt ein Kind, gib 0 aus. Am Ende verlässt der Greifer den Turm wieder. Der Turm ist jede Runde anders gefüllt.",
    concept: "Baum: Wurzel, Kinder, Knoten",
    difficulty: 1,
    setups: setups(
      {
        crates: [0],
        tower: { depth: 3, values: [4, 2, 6, 1, 3, 5, 7] },
        answer: "rootInfo",
        ...rnd("tree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        tower: { depth: 3, values: [5, 0, 9, 0, 0, 7, 12] },
        answer: "rootInfo",
        ...rnd("tree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        tower: { depth: 3, values: [5, 3, 0, 1, 4, 0, 0] },
        answer: "rootInfo",
        ...rnd("tree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        tower: { depth: 3, values: [8, 0, 0, 0, 0, 0, 0] },
        answer: "rootInfo",
        ...rnd("tree", 4, 7, [1, 30]),
      },
    ),
    caseNames: [
      "Wurzel mit zwei Kindern",
      "Linkes Kind fehlt",
      "Rechtes Kind fehlt",
      "Nur die Wurzel",
    ],
    available: [
      ...towerMoves,
      "nodeValue",
      "hasLeft",
      "hasRight",
      "if",
      "write",
    ],
    solution:
      "tower_enter()\nwrite(node_value())\nif has_left():\n    tower_left()\n    write(node_value())\n    tower_up()\nelse:\n    write(0)\nif has_right():\n    tower_right()\n    write(node_value())\n    tower_up()\nelse:\n    write(0)\ntower_exit()\n",
    hint: "Nach dem Hinabfahren muss der Greifer wieder zum Knoten zurück, bevor er das andere Kind besucht.",
    tips: [
      "Nach „In den Turm einfahren“ steht der Greifer an der Wurzel. „Zahl im Knoten“ liest die Kiste dort.",
      "Ob es ein Kind gibt, sagen „Linkes Kind belegt?“ und „Rechtes Kind belegt?“. Fahre nur hinunter, wenn es eines gibt, sonst gibst du 0 aus.",
      "Nach dem Ablesen eines Kindes fährst du mit „Turm: nach oben“ zurück zur Wurzel. Gibt es das Kind nicht, gib 0 aus.",
    ],
    check: {
      prompt:
        "Was geschieht, wenn du nach dem linken Kind nicht nach oben fährst und „Turm: nach rechts unten“ nutzt?",
      answer:
        "Der Greifer fährt zum rechten Kind des linken Kindes, nicht der Wurzel.",
      distractors: [
        "Der Greifer springt von allein zur Wurzel zurück und fährt nach rechts.",
        "Der Greifer fährt nach rechts aus dem Turm hinaus und endet dort.",
      ],
      explanation:
        "Der Greifer merkt sich seinen Knoten. Jede Fahrt nach unten geht vom aktuellen Knoten aus weiter. Zur Wurzel zurück kommt er nur mit „Turm: nach oben“.",
      misconception:
        "Der Greifer kehrt nach jedem Besuch von allein zum Elternknoten zurück",
    },
    requirements: { types: ["if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "baum-kleinste",
    title: "Die kleinste Kiste im Turm",
    subtitle: "Immer nach links",
    description:
      "Der Turm ist ein Suchbaum: Links von einem Knoten liegen nur kleinere Zahlen, rechts nur größere. Finde die kleinste Zahl im Turm und gib sie mit „gib … aus“ aus. Du darfst dir nur so viele Knoten ansehen, wie der Turm Ebenen hat. Am Ende verlässt der Greifer den Turm. Der Turm ist jede Runde anders gefüllt.",
    concept: "Suchbaum: Minimum",
    difficulty: 2,
    setups: setups(
      {
        crates: [0],
        tower: { depth: 3, values: [4, 2, 6, 1, 3, 5, 7] },
        answer: "treeMin",
        maxLooks: 3,
        ...rnd("tree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        tower: { depth: 3, values: [5, 0, 9, 0, 0, 7, 12] },
        answer: "treeMin",
        maxLooks: 3,
        ...rnd("tree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        answer: "treeMin",
        maxLooks: 4,
        ...rnd("tree", 4, 7, [1, 30]),
      },
    ),
    caseNames: [
      "Vollständiger Turm",
      "Die Wurzel hat kein linkes Kind",
      "Tiefer Turm mit Lücken",
    ],
    available: [...towerMoves, "nodeValue", "hasLeft", "while", "if", "write"],
    solution:
      "tower_enter()\nwhile has_left():\n    tower_left()\nwrite(node_value())\ntower_exit()\n",
    hint: "Welche Kinder eines Knotens tragen kleinere Zahlen als er selbst?",
    tips: [
      "Im Suchbaum liegt alles Kleinere links vom Knoten. Die kleinste Zahl steht also ganz links.",
      "Fahre immer nach links, solange es ein linkes Kind gibt. „Linkes Kind belegt?“ sagt dir das.",
      "Der Knoten, an dem es kein linkes Kind mehr gibt, trägt die kleinste Zahl. Lies dort, gib sie aus und verlasse den Turm.",
    ],
    check: {
      prompt:
        "An der Wurzel eines Suchbaums liegt die 8. Wo kann die kleinste Zahl des Turms liegen?",
      answer:
        "Im linken Ast, denn rechts von der Wurzel ist alles größer als 8.",
      distractors: [
        "Im rechten Ast, denn dort liegen die Zahlen nahe bei der 8.",
        "An der Wurzel, denn dort beginnt der Baum mit der kleinsten Zahl.",
      ],
      explanation:
        "Im Suchbaum sind alle Zahlen im linken Ast kleiner als die Wurzel und alle im rechten größer. Das Minimum liegt deshalb im linken Ast, so weit links wie möglich.",
      misconception: "Die Wurzel eines Suchbaums trägt die kleinste Zahl",
    },
    requirements: { extraRounds: 2, authoredCases: true },
  },
  {
    id: "baum-einfuegen",
    title: "Kisten in den Turm",
    subtitle: "Einfügen in einen Suchbaum",
    description:
      "Der Turm ist ein Suchbaum: Links von einer Kiste stehen kleinere Zahlen, rechts alle anderen, auch gleiche. Ein freier Knoten zeigt die Zahl 0. Nimm alle Kisten vom Band, und lege jede an ihren Platz im Turm, von der Wurzel aus nach unten. Der Arm bleibt dabei über dem Band. Die Schleife über das Band steht schon im Editor, du schreibst nur den Abstieg im Turm. Die Kisten sind jede Runde andere.",
    concept: "Einfügen in einen binären Suchbaum",
    difficulty: 2,
    setups: setups(
      {
        crates: [0],
        belt: { slot: 0, incoming: [5, 3, 8, 1, 4, 7], onBelt: 6 },
        tower: { depth: 3, values: [] },
        answer: "tree",
        ...rnd("insertTree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [4, 2, 6, 1, 3, 5, 7], onBelt: 7 },
        tower: { depth: 3, values: [] },
        answer: "tree",
        ...rnd("insertTree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [6, 3, 9], onBelt: 3 },
        tower: { depth: 3, values: [] },
        answer: "tree",
        ...rnd("insertTree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [4, 2, 4, 3], onBelt: 4 },
        tower: { depth: 3, values: [] },
        answer: "tree",
        ...rnd("insertTree", 4, 7, [1, 30]),
      },
    ),
    caseNames: [
      "Sechs Kisten",
      "Sieben Kisten: der Turm wird voll",
      "Drei Kisten",
      "Gleiche Zahlen gehören nach rechts",
    ],
    available: [
      "grab",
      ...towerMoves.filter((name) => name !== "towerUp"),
      "placeNode",
      "nodeValue",
      "heldValue",
      "beltLength",
      "while",
      "if",
      "logic",
    ],
    solution:
      "while belt_length() > 0:\n    grab()\n    tower_enter()\n    while node_value() != 0:\n        if held_value() < node_value():\n            tower_left()\n        else:\n            tower_right()\n    place_node()\n    tower_exit()\n",
    starter:
      "while belt_length() > 0:\n    grab()\n    tower_enter()\n    # Abstieg: nach links oder rechts, bis der Knoten frei ist\n    place_node()\n    tower_exit()\n",
    hint: "Laufe im Turm nach unten, bis „Zahl im Knoten“ den Wert 0 liefert: Dort ist der Knoten frei.",
    tips: [
      "Pro Kiste: greifen, in den Turm fahren, ablegen, wieder hinaus. Wiederhole das, solange Kisten auf dem Band liegen.",
      "Im Turm wandert die Kiste nach unten, solange der Knoten belegt ist. Wiederhole dafür „Turm: nach links unten“ oder „Turm: nach rechts unten“.",
      "Ist „Zahl im Greifer“ kleiner als „Zahl im Knoten“, fahre nach links, sonst nach rechts. Am freien Knoten (Zahl 0) legst du die Kiste mit „Kiste im Knoten ablegen“ ab.",
    ],
    check: {
      prompt: "Wo landet die allererste Kiste im leeren Turm?",
      answer:
        "An der Wurzel, denn dort ist der erste freie Knoten des leeren Turms.",
      distractors: [
        "Auf dem linken Knoten, denn die erste Kiste ist immer eine kleine Zahl.",
        "Auf dem untersten Knoten, denn oben soll Platz für spätere Kisten bleiben.",
      ],
      explanation:
        "Die Wurzel ist der Einstieg in den Baum. Ist sie frei, wird die Kiste dort abgelegt. Alle weiteren Kisten wandern von der Wurzel aus nach links oder rechts.",
      misconception: "Die Form des Baumes steht vor dem Einfügen fest",
    },
  },
  {
    id: "baum-suchen",
    title: "Ist die Kiste im Turm?",
    subtitle: "Suchen mit einem Vergleich pro Ebene",
    description:
      "Im Turm liegen schon Kisten als Suchbaum. Finde mit „nächste Eingabe“ heraus, welche Zahl gesucht wird, und gib 1 aus, wenn sie im Turm liegt, sonst 0. Du darfst nur so viele Knoten ansehen, wie der Turm Ebenen hat. Folge immer nur einem Ast. Turm und gesuchte Zahl sind jede Runde anders.",
    concept: "Suche im binären Suchbaum",
    difficulty: 3,
    setups: setups(
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
        },
        inputs: [11],
        answer: "found",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
        },
        inputs: [20],
        answer: "found",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        inputs: [4],
        answer: "found",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
        },
        inputs: [8],
        answer: "found",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
        },
        inputs: [15],
        answer: "found",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        inputs: [15],
        answer: "found",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        inputs: [2],
        answer: "found",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        inputs: [9],
        answer: "found",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
    ),
    caseNames: [
      "Zahl liegt tief im Turm",
      "Zahl fehlt (größer als alle)",
      "Zahl liegt in einem Blatt",
      "Zahl an der Wurzel",
      "Zahl im letzten Blatt rechts",
      "Zahl fehlt, innerer Knoten ohne rechtes Kind",
      "Zahl fehlt, Blatt ohne rechtes Kind",
      "Zahl fehlt, Knoten ohne linkes Kind",
    ],
    available: [
      ...towerMoves,
      "nodeValue",
      "hasLeft",
      "hasRight",
      "while",
      "if",
      "set",
      "logic",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\ngefunden = 0\nweiter = True\ntower_enter()\nwhile weiter:\n    if node_value() == gesucht:\n        gefunden = 1\n        weiter = False\n    else:\n        if gesucht < node_value() and has_left():\n            tower_left()\n        else:\n            if gesucht > node_value() and has_right():\n                tower_right()\n            else:\n                weiter = False\ntower_exit()\nwrite(gefunden)\n",
    hint: "An jedem Knoten fällt eine ganze Seite des Turms weg.",
    tips: [
      "Fahre zuerst in den Turm und merke dir mit einer Variablen, ob du schon fertig bist.",
      "Gleiche Zahl: gefunden. Kleiner: nach links. Größer: nach rechts. Ohne passendes Kind gibt es die Kiste nicht.",
      "Prüfe mit „Linkes Kind belegt?“ oder „Rechtes Kind belegt?“, ob es in die Richtung weitergeht, bevor du fährst. Vergiss „Turm verlassen“ am Ende nicht.",
    ],
    check: {
      prompt:
        "Du suchst die 7. An der Wurzel steht 8. Wohin gehst du, und was weißt du dann über die rechte Seite?",
      answer:
        "Nach links, denn rechts liegen nur Zahlen über 8, die 7 ist dort nicht.",
      distractors: [
        "Nach links, denn rechts könnte die 7 noch liegen, die Suche schaut später nach.",
        "Nach rechts, denn dort liegen die Zahlen, die der 8 am nächsten sind.",
      ],
      explanation:
        "Alles rechts vom Knoten ist größer als 8. Mit einem einzigen Vergleich fällt deshalb die ganze rechte Seite weg. So braucht die Suche pro Ebene nur einen Knoten.",
      misconception: "Die Suche im Baum muss auch den anderen Ast prüfen",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "baum-inorder",
    title: "Sortiert ausgeben",
    subtitle: "Inorder-Traversierung",
    description:
      "Der Turm ist ein Suchbaum. Gib alle Kisten aus, und zwar aufsteigend sortiert. Besuche dazu zuerst den linken Ast, dann den Knoten selbst, dann den rechten Ast. Eine Funktion, die sich für jeden Ast selbst aufruft, genügt. Der Turm ist jede Runde anders gefüllt.",
    concept: "Inorder-Traversierung (rekursiv)",
    difficulty: 4,
    setups: setups(
      {
        crates: [0],
        tower: { depth: 3, values: [4, 2, 6, 1, 3, 5, 7] },
        answer: "inorder",
        ...rnd("tree", 5, 7, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        answer: "inorder",
        ...rnd("tree", 5, 7, [1, 30]),
      },
      {
        crates: [0],
        tower: { depth: 3, values: [5, 0, 9, 0, 0, 7, 12] },
        answer: "inorder",
        ...rnd("tree", 5, 7, [1, 30]),
      },
    ),
    available: treeReading,
    solution:
      "def inorder():\n    if has_left():\n        tower_left()\n        inorder()\n        tower_up()\n    write(node_value())\n    if has_right():\n        tower_right()\n        inorder()\n        tower_up()\n\ntower_enter()\ninorder()\ntower_exit()\n",
    hint: "Jeder Aufruf lässt den Greifer am selben Knoten zurück, an dem er gestartet ist.",
    tips: [
      "Die Funktion arbeitet am Knoten, an dem der Greifer steht, und lässt ihn dort wieder zurück.",
      "Zuerst der linke Ast: Wenn es ein linkes Kind gibt, fahre hinunter, rufe die Funktion auf und fahre wieder hinauf.",
      "Dann die Zahl im Knoten ausgeben, dann derselbe Ablauf für den rechten Ast. Aufgerufen wird die Funktion einmal nach „In den Turm einfahren“.",
    ],
    check: {
      prompt:
        "Warum kommen die Zahlen bei Inorder aufsteigend sortiert heraus?",
      answer:
        "Weil links nur kleinere und rechts nur größere Zahlen als im Knoten liegen.",
      distractors: [
        "Weil der Greifer die Knoten Ebene für Ebene von oben nach unten besucht.",
        "Weil die Ausgabe die Zahlen automatisch sortiert, bevor sie sie anzeigt.",
      ],
      explanation:
        "Im Suchbaum ist alles links vom Knoten kleiner und alles rechts größer. Wer erst links, dann den Knoten, dann rechts ausgibt, gibt jede Zahl nach allen kleineren aus.",
      misconception: "Die Ausgabe eines Baums ist immer zufällig",
    },
    requirements: { recursive: true },
  },
  {
    id: "baum-pre-post",
    title: "Preorder und Postorder",
    subtitle: "Traversierungen vergleichen",
    description:
      "Gib zuerst alle Kisten in Preorder aus (erst der Knoten, dann linker Ast, dann rechter Ast) und danach alle Kisten in Postorder (erst linker Ast, dann rechter Ast, dann der Knoten). Die Ausgabe besteht also aus zwei Teilen hintereinander. Der Turm ist jede Runde anders gefüllt.",
    concept: "Preorder und Postorder",
    difficulty: 4,
    setups: setups(
      {
        crates: [0],
        tower: { depth: 3, values: [4, 2, 6, 1, 3, 5, 7] },
        answer: "prepost",
        ...rnd("tree", 5, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        answer: "prepost",
        ...rnd("tree", 5, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: { depth: 3, values: [5, 0, 9, 0, 0, 7, 12] },
        answer: "prepost",
        ...rnd("tree", 5, 9, [1, 30]),
      },
    ),
    available: treeReading,
    solution:
      "def preorder():\n    write(node_value())\n    if has_left():\n        tower_left()\n        preorder()\n        tower_up()\n    if has_right():\n        tower_right()\n        preorder()\n        tower_up()\n\ndef postorder():\n    if has_left():\n        tower_left()\n        postorder()\n        tower_up()\n    if has_right():\n        tower_right()\n        postorder()\n        tower_up()\n    write(node_value())\n\ntower_enter()\npreorder()\npostorder()\ntower_exit()\n",
    hint: "Überlege, wann der Knoten selbst an der Reihe ist: vor seinen Ästen oder danach?",
    tips: [
      "Schreibe zwei Funktionen mit demselben Aufbau wie bei Inorder. Beide fahren die Äste ab und kehren zum Knoten zurück.",
      "Bei Preorder steht die Ausgabe der Zahl im Knoten ganz am Anfang, bei Postorder ganz am Ende.",
      "Der Greifer steht nach der ersten Funktion wieder an der Wurzel. Du kannst die zweite also gleich danach aufrufen.",
    ],
    check: {
      prompt:
        "Welche Kiste wird bei Preorder immer zuerst ausgegeben, welche bei Postorder zuletzt?",
      answer: "Beide Male dieselbe: die Kiste an der Wurzel des Turms.",
      distractors: [
        "Bei Preorder die kleinste Kiste, bei Postorder die größte.",
        "Bei beiden die Kiste ganz links unten im Turm.",
      ],
      explanation:
        "Preorder besucht den Knoten vor seinen Ästen, Postorder danach. Die Wurzel ist der Knoten über allen anderen, deshalb steht sie am Anfang der einen und am Ende der anderen Ausgabe.",
      misconception: "Alle Traversierungen beginnen mit derselben Kiste",
    },
    requirements: { recursive: true },
  },
  {
    id: "baum-hoehe",
    title: "Wie hoch ist der Turm?",
    subtitle: "Die Höhe rekursiv bestimmen",
    description:
      "Der Turm ist gefüllt. Seine Höhe ist die Zahl der Ebenen auf dem längsten Weg von der Wurzel nach unten (nur die Wurzel: Höhe 1). Die Kamera liest mit „Zahl in Knoten …“ (Wurzel: Knoten 0, Kinder von i: 2 · i + 1 und 2 · i + 2, leer: 0). Schreibe hoehe(knoten) rekursiv und gib die Höhe des ganzen Turms aus. Der Turm ist jede Runde anders.",
    concept: "Baum: Höhe rekursiv",
    difficulty: 4,
    setups: setups(
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [4, 2, 6, 1, 3, 5, 7, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        answer: "towerHeight",
        ...rnd("tree", 6, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        answer: "towerHeight",
        ...rnd("tree", 6, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [5, 0, 9, 0, 0, 7, 12, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        answer: "towerHeight",
        ...rnd("tree", 6, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        answer: "towerHeight",
        ...rnd("tree", 6, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [3, 0, 5, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0, 9],
        },
        answer: "towerHeight",
        ...rnd("tree", 6, 9, [1, 30]),
      },
    ),
    caseNames: [
      "Gleichmäßiger Turm",
      "Ungleich hohe Äste",
      "Der linke Ast fehlt",
      "Nur die Wurzel",
      "Kette nach rechts",
    ],
    available: [
      "nodeAt",
      "if",
      "set",
      "logic",
      "math",
      "define",
      "call",
      "return",
      "write",
    ],
    solution:
      "def hoehe(knoten):\n    if node_at(knoten) == 0:\n        return 0\n    links = hoehe(2 * knoten + 1)\n    rechts = hoehe(2 * knoten + 2)\n    if links > rechts:\n        return links + 1\n    return rechts + 1\n\nwrite(hoehe(0))\n",
    hint: "Wie hoch ist ein leerer Knoten?",
    tips: [
      "Die Höhe eines Knotens ist 1 plus die Höhe seines höheren Astes. Ein leerer Knoten hat die Höhe 0.",
      "Ist die Zahl im Knoten 0, ist er leer: Das ist der Basisfall. Sonst fragt sich die Funktion selbst für die beiden Kinder.",
      "Die Kinder von Knoten i sind die Knoten 2 · i + 1 und 2 · i + 2. Vergleiche die beiden Antworten und gib 1 plus die größere zurück. Aufgerufen wird mit der Wurzel, Knoten 0.",
    ],
    check: {
      prompt:
        "Ein Turm hat die Höhe 3. Wie viele Kisten hat er mindestens und höchstens?",
      answer:
        "Mindestens 3 und höchstens 7, denn jede Ebene hat doppelt so viele Plätze.",
      distractors: [
        "Mindestens 3 und höchstens 3, denn die Höhe zählt genau die Kisten.",
        "Mindestens 1 und höchstens 7, denn die Wurzel genügt als Kiste.",
      ],
      explanation:
        "Höhe 3 heißt drei Ebenen. Eine Kette hat nur 3 Kisten, ein voller Turm 1 + 2 + 4 = 7. Die Höhe sagt nicht, wie viele Kisten im Turm liegen.",
      misconception: "Höhe und Zahl der Kisten sind dasselbe",
    },
    requirements: { recursive: true, extraRounds: 2, authoredCases: true },
  },
  {
    id: "baum-suchweg",
    title: "Wie viele Knoten besucht die Suche?",
    subtitle: "Der Aufwand im Suchbaum",
    role: "transfer",
    description:
      "Im Turm liegen Kisten als Suchbaum. Suche die Zahl aus „nächste Eingabe“ und gib aus, wie viele Knoten du besucht hast, bis du sie gefunden hast oder klar war, dass sie fehlt. Der Knoten, an dem die Suche endet, zählt mit. Mehr Knoten, als der Turm Ebenen hat, kannst du nie brauchen. Turm und gesuchte Zahl sind jede Runde anders.",
    concept: "Aufwand der Suche im Baum",
    difficulty: 4,
    setups: setups(
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
        },
        inputs: [11],
        answer: "visited",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
        },
        inputs: [20],
        answer: "visited",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15],
        },
        inputs: [8],
        answer: "visited",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        inputs: [15],
        answer: "visited",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        inputs: [9],
        answer: "visited",
        maxLooks: 4,
        ...rnd("treeSearch", 7, 12, [1, 30]),
      },
    ),
    caseNames: [
      "Zahl liegt tief im Turm",
      "Zahl fehlt (größer als alle)",
      "Zahl an der Wurzel: ein Knoten",
      "Zahl fehlt, Knoten ohne rechtes Kind",
      "Zahl fehlt, Knoten ohne linkes Kind",
    ],
    available: [
      ...towerMoves,
      "nodeValue",
      "hasLeft",
      "hasRight",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "read",
      "write",
    ],
    solution:
      "gesucht = read()\nbesucht = 1\nweiter = True\ntower_enter()\nwhile weiter:\n    if node_value() == gesucht:\n        weiter = False\n    else:\n        if gesucht < node_value() and has_left():\n            tower_left()\n            besucht = besucht + 1\n        else:\n            if gesucht > node_value() and has_right():\n                tower_right()\n                besucht = besucht + 1\n            else:\n                weiter = False\ntower_exit()\nwrite(besucht)\n",
    hint: "Die Wurzel zählt schon, bevor du zum ersten Mal weiterfährst.",
    tips: [
      "Das ist die Suche aus „Ist die Kiste im Turm?“ mit einem Zähler dazu.",
      "Der Zähler startet bei 1 für die Wurzel. Jedes Mal, wenn der Greifer ein Kind besucht, steigt er um 1.",
      "Die Suche endet am gefundenen Knoten oder am letzten Knoten, von dem es in die gewünschte Richtung nicht weitergeht. Dieser zählt noch mit.",
    ],
    check: {
      prompt:
        "Wie viele Knoten besucht die Suche in einem Turm mit 4 Ebenen höchstens?",
      answer: "4, denn die Suche besucht pro Ebene einen Knoten.",
      distractors: [
        "15, denn die Suche muss jeden Knoten einmal ansehen.",
        "8, denn mit jedem Schritt fällt die Hälfte der Kisten weg.",
      ],
      explanation:
        "Die Suche folgt einem einzigen Ast von der Wurzel nach unten. Seine Länge ist höchstens die Zahl der Ebenen. Bei einem ausgeglichenen Turm sind das wenige Knoten, bei einer Kette dagegen alle.",
      misconception: "Die Suche im Baum sieht immer alle Knoten an",
    },
    requirements: { extraRounds: 3, authoredCases: true },
  },
  {
    id: "baum-blaetter",
    title: "Wie viele Blätter hat der Turm?",
    subtitle: "Ein Knoten ohne Kinder",
    role: "transfer",
    description:
      "Ein Blatt ist ein Knoten mit einer Kiste, unter dem keine weitere Kiste liegt. Zähle mit einer rekursiven Funktion blaetter(knoten) alle Blätter des gefüllten Turms und gib die Anzahl aus. Die Kamera liest mit „Zahl in Knoten …“ den Knoten (Wurzel: Knoten 0, Kinder von i: 2 · i + 1 und 2 · i + 2, leer: 0). Der Turm ist jede Runde anders.",
    concept: "Baum: Blätter zählen",
    difficulty: 5,
    setups: setups(
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [4, 2, 6, 1, 3, 5, 7, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        answer: "leaves",
        ...rnd("tree", 6, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [8, 3, 10, 1, 6, 0, 14, 0, 0, 4, 7, 0, 0, 13, 0],
        },
        answer: "leaves",
        ...rnd("tree", 6, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        answer: "leaves",
        ...rnd("tree", 6, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: {
          depth: 4,
          values: [3, 0, 5, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0, 9],
        },
        answer: "leaves",
        ...rnd("tree", 6, 9, [1, 30]),
      },
      {
        crates: [0],
        tower: { depth: 3, values: [5, 3, 0, 2, 4, 0, 0] },
        answer: "leaves",
        ...rnd("tree", 4, 7, [1, 30]),
      },
      {
        crates: [0],
        tower: { depth: 3, values: [5, 0, 7, 0, 0, 6, 9] },
        answer: "leaves",
        ...rnd("tree", 4, 7, [1, 30]),
      },
    ),
    caseNames: [
      "Gleichmäßiger Turm",
      "Ungleich hohe Äste",
      "Nur die Wurzel ist ein Blatt",
      "Kette nach rechts: nur ein Blatt",
      "Knoten mit nur einem Ast, darunter zwei Blätter",
      "Rechter Ast mit zwei Blättern, links fehlt das Kind",
    ],
    available: [
      "nodeAt",
      "if",
      "set",
      "logic",
      "math",
      "define",
      "call",
      "return",
      "write",
    ],
    solution:
      "def blaetter(knoten):\n    if node_at(knoten) == 0:\n        return 0\n    if node_at(2 * knoten + 1) == 0 and node_at(2 * knoten + 2) == 0:\n        return 1\n    return blaetter(2 * knoten + 1) + blaetter(2 * knoten + 2)\n\nwrite(blaetter(0))\n",
    hint: "Wie viele Blätter hat ein Knoten ohne Kinder, und wie viele ein Knoten mit Kindern?",
    tips: [
      "Ein Knoten ohne Kinder ist ein Blatt: Er zählt als 1. Ein leerer Knoten zählt als 0.",
      "Sonst ist die Zahl der Blätter die Summe der Blätter im linken und im rechten Ast.",
      "Ob ein Knoten Kinder hat, siehst du an den Zahlen in den Knoten 2 · i + 1 und 2 · i + 2: Sind beide 0, ist er ein Blatt.",
    ],
    check: {
      prompt:
        "Ein Turm besteht aus 5 Kisten in einer Kette, jede hat nur ein Kind. Wie viele Blätter hat er?",
      answer: "1, denn nur die unterste Kiste hat kein Kind.",
      distractors: [
        "5, denn jede Kiste der Kette ist ein eigenes Blatt.",
        "2, denn eine Kette hat einen Anfang und ein Ende.",
      ],
      explanation:
        "Ein Blatt hat keine Kinder. In der Kette besitzt jede Kiste außer der untersten ein Kind. Ein schiefer Turm ist deshalb hoch und hat nur ein Blatt.",
      misconception: "Jeder Knoten eines schiefen Baums ist ein Blatt",
    },
    requirements: { recursive: true, extraRounds: 2, authoredCases: true },
  },
  {
    id: "baum-entartet",
    title: "Ein schiefer Turm",
    subtitle: "Vorsortierte Eingabe und die Höhe des Baums",
    role: "challenge",
    description:
      "Diesmal kommen die Kisten meist sortiert auf dem Band an. Füge sie wie zuvor in den Turm ein. Was fällt am Turm auf? Messe danach die Höhe des Turms: Zähle, wie viele Ebenen belegt sind (nicht, wie viele Kisten es sind), und gib die Zahl mit „gib … aus“ aus. Wie viele Kisten kommen, ist jede Runde anders.",
    concept: "Entarteter Baum und Höhe",
    difficulty: 5,
    setups: setups(
      {
        crates: [0],
        belt: { slot: 0, incoming: [1, 2, 3, 4, 5], onBelt: 5 },
        tower: { depth: 5, values: [] },
        answer: "height",
        ...rnd("chain", 3, 5, [1, 30]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [9, 7, 5, 3], onBelt: 4 },
        tower: { depth: 5, values: [] },
        answer: "height",
        ...rnd("chain", 3, 5, [1, 30]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [2, 4, 6], onBelt: 3 },
        tower: { depth: 5, values: [] },
        answer: "height",
        ...rnd("chain", 3, 5, [1, 30]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [3, 5, 4, 6], onBelt: 4 },
        tower: { depth: 5, values: [] },
        answer: "height",
        ...rnd("chain", 3, 5, [1, 30]),
      },
      {
        crates: [0],
        belt: { slot: 0, incoming: [4, 4, 4], onBelt: 3 },
        tower: { depth: 5, values: [] },
        answer: "height",
        ...rnd("chain", 3, 5, [1, 30]),
      },
    ),
    caseNames: [
      "Aufsteigende Kette",
      "Absteigende Kette",
      "Kurze aufsteigende Kette",
      "Mit Knick: Kistenzahl ist nicht die Höhe",
      "Gleiche Zahlen",
    ],
    available: [
      "grab",
      ...towerMoves.filter((name) => name !== "towerUp"),
      "placeNode",
      "nodeValue",
      "heldValue",
      "hasLeft",
      "hasRight",
      "beltLength",
      "while",
      "if",
      "set",
      "change",
      "logic",
      "math",
      "write",
    ],
    solution:
      "while belt_length() > 0:\n    grab()\n    tower_enter()\n    while node_value() != 0:\n        if held_value() < node_value():\n            tower_left()\n        else:\n            tower_right()\n    place_node()\n    tower_exit()\nhoehe = 1\ntower_enter()\nwhile has_left() or has_right():\n    if has_left():\n        tower_left()\n    else:\n        tower_right()\n    hoehe = hoehe + 1\ntower_exit()\nwrite(hoehe)\n",
    hint: "In einem schiefen Turm hat jeder Knoten höchstens ein Kind. Folge ihm bis zum Ende.",
    tips: [
      "Das Einfügen kennst du schon aus der ersten Aufgabe des Kapitels.",
      "Danach fährst du von der Wurzel immer weiter zum vorhandenen Kind und zählst jede Ebene mit.",
      "Starte den Zähler bei 1 für die Wurzel. Du kannst aufhören, sobald weder „Linkes Kind belegt?“ noch „Rechtes Kind belegt?“ stimmt.",
    ],
    check: {
      prompt: "Warum wird der Turm bei sortierten Kisten so hoch?",
      answer:
        "Weil jede neue Kiste größer (oder kleiner) ist als alle vorigen und im selben Ast landet.",
      distractors: [
        "Weil der Turm bei jeder Eingabe gleich hoch wird, ob sortiert oder nicht.",
        "Weil die Wurzel bei sortierten Kisten immer die größte Zahl enthält und alles darunter hängt.",
      ],
      explanation:
        "Bei sortierter Eingabe ist jede neue Kiste größer (oder kleiner) als alle bisherigen und wandert deshalb immer in denselben Ast. Es entsteht eine Kette, in der jede Suche so lange dauert wie in einer Liste. Ein flacher Baum entsteht dagegen, wenn früh mittlere Zahlen eingefügt werden, zum Beispiel 4, 2, 6, 1, 3, 5, 7.",
      misconception: "Ein Suchbaum ist immer schnell",
    },
    requirements: { extraRounds: 2, authoredCases: true },
  },
]);

// Inhaltlich geänderte Aufgaben: höhere Version (Schülerfortschritt hängt an den IDs).
bumpVersion(ordnungImRegal, ["lager-erste-umlagerung", "lager-dreieckstausch"]);
bumpVersion(suchenImRegal, [
  "lager-suche-vorhanden",
  "lager-lineare-suche",
  "lager-ist-sortiert",
  "lager-binaer-blicke",
]);
bumpVersion(sortierverfahren, [
  "lager-bubble-invariante",
  "lager-verfahren-vergleich",
]);
bumpVersion(teileUndHerrsche, [
  "rek-hanoi",
  "rek-hanoi-protokoll",
  "rek-merge-selbst",
]);
bumpVersion(sortierturm, ["baum-hoehe", "baum-blaetter", "baum-entartet"]);

/**
 * Feste Welten: Befehlsfolgen, ein gegebenes Programm ergänzen oder prüfen, Hanoi mit gegebenem Turm.
 * Alle übrigen Level (Suchen, Sortieren, Zählen und Schleifen über unbekannte Reihen, Stapel,
 * Bänder, Listen und Bäume) sind variabel: Sie sollen mit einer unbekannten Welt zurechtkommen.
 */
const FESTE_WELTEN = new Set([
  "lager-erste-umlagerung",
  "lager-dreieckstausch",
  "lager-tracetabelle",
  "lager-bubblesort-stabil",
  "rek-fahren",
  "rek-hanoi",
  "rek-hanoi-zuege",
  "rek-hanoi-protokoll",
]);

export const lagerTasks = [
  ...ordnungImRegal,
  ...suchenImRegal,
  ...sortierverfahren,
  ...stapelUndBand,
  ...teileUndHerrsche,
  ...sortierturm,
].map((task) =>
  FESTE_WELTEN.has(task.id) ? task : { ...task, variableWorld: true },
);
