import { worldTasks } from "./worldTasks.ts";
import {
  edgeCase,
  fixedField,
  flight,
  frozen,
  revise,
  round,
  setups,
  stationOnce,
  variable,
} from "./raketeTasksGemeinsam.ts";
import type { RaketeRandom } from "./rakete.ts";

/** Zufallsfelder der Aufgaben, deren feste Randfälle nur zur Prüfung dienen (nie als sichtbare Welt). */
const scatterField = (width: number, rows: [number, number], density: number) =>
  ({ kind: "scatter", width, rows, density }) as const;
const SCATTER_LOOSE: RaketeRandom = scatterField(5, [9, 13], 0.25);
const SCATTER_TIGHT: RaketeRandom = scatterField(4, [10, 14], 0.3);
const SCATTER_COUNT: RaketeRandom = {
  kind: "scatter",
  width: 5,
  rows: [12, 18],
  density: 0.2,
  minLeft: 2,
};
const FREE_FIELD: RaketeRandom = { kind: "free", width: 7, rows: [8, 12] };
const SENSOR_FIELD: RaketeRandom = {
  kind: "drift",
  width: 3,
  height: 2,
  density: 0.3,
  minDodges: 0,
  dodgeChance: 0.5,
};

/** Randfall „Zurück auf Kurs“: Asteroidenketten in Spur 2, zu früh zurückzulenken scheitert. */
const kettenFall = (reihen: number[]) =>
  edgeCase(
    {
      field: fixedField(
        5,
        14,
        reihen.map((reihe) => [reihe, 2] as [number, number]),
      ),
      lane: 2,
      station: 2,
    },
    { kind: "return", width: 5, station: 2, rows: [10, 18], density: 0.16 },
  );

/**
 * Kapitel „Sensoren und Ausweichmanöver“ (Jg. 9): Bedingung, Verzweigung, Solange, Variable als
 * Zähler und Logik. Die Rakete entscheidet mit Sensoren selbst, statt einen festen Kurs zu fliegen.
 */
const ausweichenTasks = worldTasks("rakete", "welt-rakete-ausweichen", [
  {
    id: "rakete-sensor-voraus",
    title: "Erst schauen, dann lenken",
    subtitle: "Die erste Bedingung",
    description:
      "Nur zwei Reihen trennen die Rakete von der Station, aber in der ersten Reihe liegt manchmal ein Asteroid direkt voraus, manchmal nicht. Der Sensor „Asteroid voraus?“ verrät es dir. Weiche bei einem Asteroiden nach rechts aus, sonst fliege geradeaus, und docke an der Station an.",
    concept: "Bedingung mit Sonst-Zweig und Sensor",
    difficulty: 1,
    setups: setups(
      round(SENSOR_FIELD, 12),
      edgeCase({ field: ["...", "#..", "..."], lane: 0 }, SENSOR_FIELD),
      edgeCase({ field: ["...", ".#.", "..."], lane: 0 }, SENSOR_FIELD),
    ),
    caseNames: [
      "Zufallsrunde",
      "Asteroid voraus",
      "Voraus frei, rechts ein Asteroid",
    ],
    available: [...flight, "asteroidAhead", "if"],
    starter: "fly()\n",
    solution: "if asteroid_ahead():\n    steer_right()\nelse:\n    fly()\nfly()\n",
    hint: "Du brauchst eine Entscheidung für die erste Reihe. Was passiert in jedem der beiden Fälle?",
    tips: [
      "Ob ein Asteroid voraus liegt, ist von Runde zu Runde verschieden. Der Sensor muss es dir sagen.",
      "Eine Bedingung hat zwei Zweige: einen für „der Sensor meldet wahr“ und einen für „sonst“. In beiden steigt die Rakete eine Reihe auf.",
      "Wenn Asteroid voraus: nach rechts lenken. Sonst: geradeaus fliegen. Danach fehlt noch eine Reihe bis zur Station.",
    ],
    check: {
      prompt:
        "Der Sensor „Asteroid voraus?“ meldet wahr. Welcher Zweig der Bedingung läuft?",
      answer: "Der Dann-Zweig, er läuft, wenn die Bedingung wahr ist.",
      distractors: [
        "Der Sonst-Zweig, er läuft, wenn ein Hindernis gemeldet wird.",
        "Beide Zweige laufen nacheinander, erst Dann, dann Sonst.",
      ],
      explanation:
        "Eine Bedingung führt genau einen Zweig aus: den Dann-Zweig, wenn sie wahr ist, sonst den Sonst-Zweig.",
      misconception: "Der Sonst-Zweig läuft immer mit",
    },
    requirements: { types: ["if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "rakete-ausweichen",
    title: "Asteroiden ausweichen",
    subtitle: "Erst schauen, dann lenken",
    description:
      "Ein Asteroidenstrom liegt in deiner Spur, jede Runde anders verteilt. Die Rakete startet ganz links. Fliege 14 Reihen weit: Liegt ein Asteroid direkt voraus, weiche nach rechts aus, sonst fliege geradeaus. Wer so fliegt, landet nach jedem Ausweichen auf einem freien Feld. Asteroiden abseits deines Wegs spielen keine Rolle.",
    concept: "Bedingung in einer Wiederholung",
    difficulty: 2,
    setups: setups(
      round({ kind: "drift", width: 6, height: 14, density: 0.14 }, 5),
      round({ kind: "drift", width: 6, height: 14, density: 0.14 }, 21),
      round({ kind: "drift", width: 6, height: 14, density: 0.14 }, 72),
    ),
    caseNames: [
      "Asteroidenstrom",
      "Andere Verteilung",
      "Dritte Verteilung",
    ],
    available: [...flight, "asteroidAhead", "repeat", "if"],
    solution:
      "for _ in range(14):\n    if asteroid_ahead():\n        steer_right()\n    else:\n        fly()\n",
    hint: "In jeder Reihe gibt es genau eine Entscheidung: Weicht die Rakete aus oder fliegt sie geradeaus?",
    tips: [
      "Die Asteroiden liegen jede Runde woanders. Frage deshalb in jeder Reihe den Sensor ab.",
      "Eine Wiederholung mit 14 Durchläufen, darin eine Bedingung „wenn Asteroid voraus“.",
      "Wenn Asteroid voraus: nach rechts lenken. Sonst: geradeaus fliegen.",
    ],
    check: {
      prompt: "Warum steht die Bedingung innerhalb der Wiederholung?",
      answer:
        "Weil in jeder Reihe neu entschieden wird, ob ein Asteroid voraus liegt.",
      distractors: [
        "Weil die Wiederholung sonst nicht anhält, sobald ein Asteroid auftaucht.",
        "Weil Bedingungen in dieser Welt nur innerhalb von Schleifen laufen.",
      ],
      explanation:
        "Die Lage ändert sich mit jeder Reihe. Nur eine Prüfung pro Durchlauf passt auf das, was gerade voraus liegt.",
      misconception:
        "Eine einmalige Prüfung am Anfang genügt für den ganzen Flug",
    },
    requirements: {
      types: ["repeat", "if"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "rakete-solange-fliegen",
    title: "Fliegen, solange Reihen fehlen",
    subtitle: "Die Solange-Schleife",
    description:
      "Die Strecke ist in jeder Runde unterschiedlich lang, sodass eine feste Zahl von Wiederholungen nicht passt. Der Sensor „Noch unterwegs?“ meldet, ob die Rakete die Station noch nicht erreicht hat. Weiche Asteroiden voraus nach rechts aus, fliege sonst geradeaus und mache das so lange, wie die Rakete noch unterwegs ist.",
    concept: "Bedingte Wiederholung mit Zustandssensor",
    difficulty: 2,
    setups: setups(
      round(
        { kind: "drift", width: 6, height: 8, heightMax: 16, density: 0.14 },
        3,
      ),
      round(
        { kind: "drift", width: 6, height: 8, heightMax: 16, density: 0.14 },
        25,
      ),
      round(
        { kind: "drift", width: 6, height: 8, heightMax: 16, density: 0.14 },
        64,
      ),
    ),
    caseNames: ["Erste Strecke", "Andere Länge", "Dritte Länge"],
    available: [...flight, "asteroidAhead", "underway", "while", "if"],
    starter: "while underway():\n    fly()\n",
    solution:
      "while underway():\n    if asteroid_ahead():\n        steer_right()\n    else:\n        fly()\n",
    hint: "Wiederhole die Entscheidung aus der letzten Aufgabe, aber nicht mit einer festen Zahl.",
    tips: [
      "Die Länge der Strecke kennst du nicht. Was verrät dir der Sensor „Noch unterwegs?“ über das Ende?",
      "Die Solange-Schleife prüft ihre Bedingung vor jedem Durchlauf. Solange der Sensor „wahr“ meldet, läuft sie weiter.",
      "Solange die Rakete noch unterwegs ist: Bei Asteroid voraus nach rechts lenken, sonst geradeaus fliegen.",
    ],
    check: {
      prompt:
        "Was passiert, wenn die Bedingung einer Solange-Schleife schon vor dem ersten Durchlauf falsch ist?",
      answer: "Die Befehle in der Schleife laufen kein einziges Mal.",
      distractors: [
        "Die Befehle in der Schleife laufen genau einmal.",
        "Das Programm bricht mit einer Fehlermeldung ab.",
      ],
      explanation:
        "Die Bedingung wird vor jedem Durchlauf geprüft, auch vor dem ersten. Ist sie falsch, wird der Schleifenrumpf übersprungen.",
      misconception: "Eine Solange-Schleife läuft mindestens einmal",
    },
    requirements: {
      types: ["while"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "rakete-links-oder-rechts",
    title: "Links oder rechts?",
    subtitle: "Verzweigung mit mehreren Fällen",
    description:
      "Die Asteroiden sind im ganzen Feld verstreut. Liegt einer voraus, weiche aus: nach rechts, wenn die rechte Seite frei ist, sonst nach links. Auf diesem Weg ist immer eine der beiden Seiten frei. Fliege so lange, bis die Rakete angedockt hat, und frage die Sensoren in jeder Reihe neu ab.",
    concept: "Verschachtelte Bedingung: Fall im Fall",
    difficulty: 3,
    setups: setups(
      round(SCATTER_LOOSE, 7),
      round(SCATTER_LOOSE, 29),
      edgeCase(
        { field: [".....", ".....", ".....", "..##.", "....."], lane: 2 },
        SCATTER_LOOSE,
      ),
      edgeCase(
        { field: [".....", ".....", ".....", ".##..", "....."], lane: 2 },
        SCATTER_LOOSE,
      ),
    ),
    caseNames: [
      "Verstreute Asteroiden",
      "Verstreute Asteroiden, andere Verteilung",
      "Rechts blockiert: nur links ist frei",
      "Links blockiert: nur rechts ist frei",
    ],
    available: [
      ...flight,
      "asteroidAhead",
      "asteroidRight",
      "docked",
      "while",
      "if",
      "logic",
    ],
    starter: "while not docked():\n    fly()\n",
    solution:
      "while not docked():\n    if asteroid_ahead():\n        if asteroid_right():\n            steer_left()\n        else:\n            steer_right()\n    else:\n        fly()\n",
    hint: "Die Entscheidung „links oder rechts“ ist nur nötig, wenn voraus ein Asteroid liegt.",
    tips: [
      "Es gibt drei Fälle: voraus frei, voraus Asteroid mit freier rechter Seite, voraus Asteroid mit blockierter rechter Seite.",
      "Die erste Bedingung fragt nach dem Asteroiden voraus. Nur in ihrem Dann-Zweig steht eine zweite Bedingung für die Seite.",
      "Wenn Asteroid voraus: Ist rechts ein Asteroid, lenke nach links, sonst nach rechts. Sonst fliege geradeaus.",
    ],
    check: {
      prompt:
        "Wann wird in diesem Programm der Sensor „Asteroid rechts voraus?“ abgefragt?",
      answer: "Nur in Reihen, in denen voraus ein Asteroid liegt.",
      distractors: [
        "In jeder einzelnen Reihe, auch wenn voraus alles frei ist.",
        "Nur in der ersten Reihe, danach merkt sich die Rakete den Wert.",
      ],
      explanation:
        "Die zweite Bedingung steht im Dann-Zweig der ersten. Sie wird nur ausgewertet, wenn die erste wahr ist.",
      misconception: "Eine verschachtelte Bedingung wird immer mit geprüft",
    },
    requirements: { types: ["while", "if"], authoredCases: true },
  },
  {
    id: "rakete-enge-schlucht",
    title: "Die enge Schlucht",
    subtitle: "Bedingungen mit und, oder, nicht",
    description:
      "Die Schlucht ist eng, die Asteroiden liegen dicht. Die Bordregel lautet: Liegt voraus ein Asteroid und rechts ist frei, lenke nach rechts. Liegt voraus ein Asteroid und rechts ist blockiert, lenke nach links. Sonst fliege geradeaus. Prüfe in jedem Fall der Regel beide Teile gemeinsam in einer Bedingung mit „und“ und „nicht“.",
    concept: "Logik: und, nicht in Bedingungen",
    difficulty: 3,
    setups: setups(
      round(SCATTER_TIGHT, 13),
      round(SCATTER_TIGHT, 40),
      edgeCase(
        { field: [".....", ".....", ".....", "..##.", "....."], lane: 2 },
        SCATTER_TIGHT,
      ),
      edgeCase(
        { field: [".....", ".....", ".....", ".##..", "....."], lane: 2 },
        SCATTER_TIGHT,
      ),
    ),
    caseNames: [
      "Enge Schlucht",
      "Enge Schlucht, andere Verteilung",
      "Rechts blockiert: nur links ist frei",
      "Links blockiert: nur rechts ist frei",
    ],
    available: [
      ...flight,
      "asteroidAhead",
      "asteroidRight",
      "docked",
      "while",
      "if",
      "logic",
    ],
    starter: "while not docked():\n    fly()\n",
    solution:
      "while not docked():\n    if asteroid_ahead() and not asteroid_right():\n        steer_right()\n    else:\n        if asteroid_ahead() and asteroid_right():\n            steer_left()\n        else:\n            fly()\n",
    hint: "Welche zwei Sensorwerte müssen in jedem Fall der Regel gleichzeitig stimmen?",
    tips: [
      "Jeder Fall der Regel nennt zwei Bedingungen, die zusammen gelten müssen. Dafür gibt es „und“.",
      "„Rechts ist frei“ ist das Gegenteil von „Asteroid rechts voraus“. Dafür gibt es „nicht“.",
      "Erstes Wenn: Asteroid voraus und nicht Asteroid rechts, dann nach rechts. Zweites Wenn: Asteroid voraus und Asteroid rechts, dann nach links.",
    ],
    check: {
      prompt:
        "Die Bedingung lautet „Asteroid voraus UND rechts nicht blockiert“. Wann ist sie wahr?",
      answer: "Wenn voraus ein Asteroid liegt und die rechte Seite frei ist.",
      distractors: [
        "Wenn voraus ein Asteroid liegt oder die rechte Seite frei ist.",
        "Wenn mindestens eine der beiden Teilaussagen falsch ist.",
      ],
      explanation:
        "Ein „und“ ist nur wahr, wenn beide Teile gleichzeitig wahr sind. Schon ein falscher Teil macht die ganze Bedingung falsch.",
      misconception: "„und“ und „oder“ verknüpfen gleich",
    },
    requirements: { types: ["while", "if", "logic"], authoredCases: true },
  },
  {
    id: "rakete-zurueck-zur-station",
    title: "Zurück auf Kurs",
    subtitle: "Fliegen, bis die Station erreicht ist",
    description:
      "Die Station liegt in Spur 2, und dort liegen Asteroiden, manchmal mehrere dicht hintereinander. Weiche nach rechts aus und finde mit „Spur der Rakete“ zurück, sobald die linke Seite frei ist. Wiederhole das, bis „Station erreicht?“ wahr ist, denn die Strecke ist jedes Mal anders lang.",
    concept: "Bedingte Wiederholung und Sensor für die eigene Position",
    difficulty: 4,
    setups: setups(
      round(
        {
          kind: "return",
          width: 5,
          station: 2,
          rows: [10, 18],
          density: 0.16,
        },
        4,
      ),
      round(
        {
          kind: "return",
          width: 5,
          station: 2,
          rows: [10, 18],
          density: 0.16,
        },
        18,
      ),
      round(
        {
          kind: "return",
          width: 5,
          station: 2,
          rows: [10, 18],
          density: 0.16,
        },
        99,
      ),
      kettenFall([2, 4, 5, 6, 9, 10]),
      kettenFall([2, 3, 6, 8, 9, 10]),
    ),
    caseNames: [
      "Erste Strecke",
      "Andere Länge",
      "Dritte Länge",
      "Ketten in Spur 2",
      "Längere Ketten",
    ],
    available: [
      ...flight,
      "asteroidAhead",
      "asteroidLeft",
      "lane",
      "docked",
      "while",
      "if",
      "logic",
    ],
    solution:
      "while not docked():\n    if lane() > 2:\n        if asteroid_left():\n            fly()\n        else:\n            steer_left()\n    else:\n        if asteroid_ahead():\n            steer_right()\n        else:\n            fly()\n",
    hint: "Prüfe in jeder Reihe zuerst, ob die Rakete neben der Stationsspur fliegt, und dann, ob das Zielfeld frei ist.",
    tips: [
        "Die Länge der Strecke ist unbekannt. Wiederhole deshalb, solange nicht „Station erreicht?“.",
        "Nach dem Ausweichen fliegt die Rakete in Spur 3. Zurück darf sie erst, wenn „Asteroid links voraus?“ falsch ist, denn Spur 2 ist vielleicht noch belegt.",
        "Ist „Spur der Rakete“ größer als 2: bei Asteroid links voraus geradeaus, sonst nach links. Sonst: bei Asteroid voraus nach rechts, andernfalls geradeaus.",
      ],
    check: {
      prompt:
        "Warum wiederholt der Block hier „solange nicht „Station erreicht?““ statt eine feste Zahl mal?",
      answer:
        "Weil die Strecke jedes Mal anders lang ist und am Ziel enden soll.",
      distractors: [
        "Weil feste Wiederholungen mit Asteroiden im Feld nicht funktionieren.",
        "Weil eine Solange-Schleife schneller läuft als eine feste Wiederholung.",
      ],
      explanation:
        "Eine Schleife mit Bedingung hört auf, wenn das Ziel erreicht ist, egal, wie lang der Weg war. Das ist die Stärke von „solange“.",
      misconception: "Man muss die Zahl der Durchläufe immer vorher wissen",
    },
    requirements: {
      types: ["while", "if"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "rakete-spur-merken",
    title: "Spur der Station merken",
    subtitle: "Ein Ziel in einer Variablen",
    description:
      "Die Station liegt jedes Mal in einer anderen Spur, und der Funkcomputer verrät sie nur ein einziges Mal. Frage „Spur der Station“ genau einmal ab und merke sie dir in einer Variablen. Lenke in diese Spur und fliege weiter, bis „Station erreicht?“ wahr ist.",
    concept: "Variable als Ziel merken",
    difficulty: 4,
    setups: setups(
      round(FREE_FIELD, 6, stationOnce),
      round(FREE_FIELD, 27, stationOnce),
      round(FREE_FIELD, 90, stationOnce),
      round(FREE_FIELD, 41, stationOnce),
      round(FREE_FIELD, 58, stationOnce),
      edgeCase(
        { field: fixedField(7, 8), lane: 3, station: 0, ...stationOnce },
        FREE_FIELD,
      ),
      edgeCase(
        { field: fixedField(7, 8), lane: 3, station: 6, ...stationOnce },
        FREE_FIELD,
      ),
      edgeCase(
        { field: fixedField(7, 8), lane: 3, station: 3, ...stationOnce },
        FREE_FIELD,
      ),
    ),
    caseNames: [
      "Zufallsstation",
      "Zufallsstation, andere Spur",
      "Zufallsstation, dritte Spur",
      "Zufallsstation, vierte Spur",
      "Zufallsstation, fünfte Spur",
      "Station ganz links",
      "Station ganz rechts",
      "Station in der Startspur",
    ],
    available: [
      ...flight,
      "lane",
      "stationLane",
      "docked",
      "while",
      "if",
      "set",
      "logic",
    ],
    starter: "ziel = station_lane()\n",
    solution:
      "ziel = station_lane()\nwhile not docked():\n    if lane() < ziel:\n        steer_right()\n    else:\n        if lane() > ziel:\n            steer_left()\n        else:\n            fly()\n",
    hint: "Vergleiche in jeder Reihe die Spur der Rakete mit dem gemerkten Ziel und lenke in die passende Richtung.",
    tips: [
      "Die Station liegt jede Runde woanders. Was musst du über sie wissen, bevor die Rakete losfliegt?",
      "Lege den Wert von „Spur der Station“ in einer Variablen ab. Danach vergleichst du in jeder Reihe „Spur der Rakete“ mit dieser Variablen.",
      "Solange nicht „Station erreicht?“: Ist die Spur kleiner als das Ziel, lenke nach rechts. Ist sie größer, lenke nach links. Sonst fliege geradeaus.",
    ],
    check: {
      prompt: "Warum fliegt die Rakete in der Zielspur geradeaus weiter?",
      answer:
        "Weil weder „kleiner als Ziel“ noch „größer als Ziel“ zutrifft und der Sonst-Zweig läuft.",
      distractors: [
        "Weil die Rakete in der Zielspur nicht mehr lenken kann und deshalb geradeaus fliegt.",
        "Weil das Programm in der Zielspur zu Ende ist und die Rakete von selbst weiterfliegt.",
      ],
      explanation:
        "Die beiden Bedingungen prüfen, ob die Rakete links oder rechts vom Ziel fliegt. Stimmt die Spur, trifft keine zu und der Sonst-Zweig fliegt geradeaus.",
      misconception: "Der Sonst-Zweig gehört zu einer anderen Bedingung",
    },
    requirements: {
      types: ["while"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "rakete-lenkungen-zaehlen",
    title: "Funkbericht: Lenkmanöver",
    subtitle: "Eine Variable als Zähler",
    description:
      "Die Station will nach dem Flug wissen, wie oft die Rakete lenken musste. Fliege mit der Regel aus der Aufgabe „Die enge Schlucht“ zur Station: Bei Asteroid voraus nach rechts, wenn rechts frei ist, sonst nach links, ansonsten geradeaus. Zähle jedes Lenkmanöver in einer Variablen mit und sende die Zahl am Ende mit „gib … aus“.",
    concept: "Variable als Zähler",
    difficulty: 4,
    setups: setups(
      round(SCATTER_COUNT, 15, { report: "steers" }),
      round(SCATTER_COUNT, 44, { report: "steers" }),
      edgeCase(
        {
          field: [".....", ".....", ".....", "..##.", "....."],
          lane: 2,
          report: "steers",
        },
        SCATTER_COUNT,
      ),
      edgeCase(
        {
          field: [".....", ".....", ".....", ".##..", "....."],
          lane: 2,
          report: "steers",
        },
        SCATTER_COUNT,
      ),
    ),
    caseNames: [
      "Lange Strecke mit vielen Asteroiden",
      "Lange Strecke, andere Verteilung",
      "Ein Ausweichmanöver nach links",
      "Ein Ausweichmanöver nach rechts",
    ],
    available: [
      ...flight,
      "asteroidAhead",
      "asteroidRight",
      "docked",
      "write",
      "while",
      "if",
      "set",
      "change",
      "logic",
    ],
    starter: "lenkungen = 0\n",
    solution:
      "lenkungen = 0\nwhile not docked():\n    if asteroid_ahead():\n        if asteroid_right():\n            steer_left()\n        else:\n            steer_right()\n        lenkungen += 1\n    else:\n        fly()\nwrite(lenkungen)\n",
    hint: "Der Zähler muss bei jedem Lenken um eins größer werden, aber nicht beim Geradeausfliegen.",
    tips: [
      "Eine Variable merkt sich einen Wert. Sie beginnt vor dem Flug bei 0.",
      "Erhöhe die Variable in dem Zweig, in dem gelenkt wird, jedes Mal um 1. Gesendet wird erst nach der Schleife.",
      "Setze den Zähler vor der Schleife auf 0, erhöhe ihn nach jedem Lenken um 1 und gib ihn nach der Schleife aus.",
    ],
    check: {
      prompt:
        "Wo muss „erhöhe den Zähler um 1“ stehen, damit jedes Lenkmanöver gezählt wird?",
      answer: "Im Zweig, der lenkt, direkt beim Lenkbefehl.",
      distractors: [
        "Vor der Schleife, damit der Zähler am Anfang stimmt.",
        "Hinter der Schleife, dort ist alles gezählt.",
      ],
      explanation:
        "Der Zähler wächst nur dort, wo das Ereignis passiert, und das ist bei jedem Lenken. Vor der Schleife wird er nur auf 0 gesetzt.",
      misconception: "Der Zähler gehört außerhalb der Schleife",
    },
    requirements: { types: ["while", "set", "write"], authoredCases: true },
  },
  {
    id: "rakete-ausweichen-fehlersuche",
    title: "Das Programm taumelt",
    subtitle: "Fehlersuche in der Bedingung",
    description:
      "Das Ausweichprogramm soll bei Asteroiden voraus nach rechts lenken und sonst geradeaus fliegen. Es läuft jedoch nur ohne Asteroiden fehlerfrei: Sobald die Rakete ausweicht, meldet der Bordcomputer Probleme. Finde den Fehler im Programm, bessere ihn aus und flieg 14 Reihen weit.",
    concept: "Fehlersuche: fehlender Sonst-Zweig",
    difficulty: 4,
    role: "transfer",
    setups: setups(
      frozen(round({ kind: "drift", width: 6, height: 14, density: 0.14 }, 9)),
    ),
    available: [...flight, "asteroidAhead", "repeat", "if"],
    starter:
      "for _ in range(14):\n    if asteroid_ahead():\n        steer_right()\n    fly()\n",
    solution:
      "for _ in range(14):\n    if asteroid_ahead():\n        steer_right()\n    else:\n        fly()\n",
    hint: "Zähle, wie viele Befehle die Rakete in einer Reihe bekommt, in der sie ausweicht.",
    tips: [
      "Lies die Meldung des Bordcomputers genau. Sie verrät, was nach dem Ausweichen passiert.",
      "Beim Ausweichen laufen zwei Befehle: das Lenken und danach das Geradeausfliegen. Jeder bringt die Rakete eine Reihe höher.",
      "Das Geradeausfliegen darf nur laufen, wenn nicht ausgewichen wurde. Dafür gibt es den Sonst-Zweig der Bedingung.",
    ],
    check: {
      prompt:
        "Das Programm lenkt in manchen Reihen und fliegt danach trotzdem noch geradeaus. Was fehlt?",
      answer: "Ein Sonst-Zweig, damit nur eine der beiden Aktionen läuft.",
      distractors: [
        "Eine zweite Wiederholung, die das Lenken nochmals ausführt.",
        "Ein weiterer Sensor, der das Geradeausfliegen beim Lenken blockiert.",
      ],
      explanation:
        "Ein Befehl hinter einer Bedingung läuft in jedem Fall. Erst ein Sonst-Zweig sorgt dafür, dass bei einem Asteroiden nur gelenkt und sonst nur geflogen wird.",
      misconception: "Ein Befehl nach dem Wenn läuft nur im Sonst-Fall",
    },
    requirements: { types: ["repeat", "if"] },
  },
  {
    id: "rakete-funkpeilung",
    title: "Funkpeilung zur Station",
    subtitle: "Ziel merken und ansteuern",
    description:
      "Heute liegt die Station in einer anderen Spur als der Start, und das Feld ist voller Asteroiden. Frage die Spur der Station per Funk nur einmal ab und merke sie dir in einer Variablen. Steuere in jeder Reihe zur Stationsspur, weiche aus, wenn der Weg blockiert ist, und docke an.",
    concept: "Variable als Ziel, Vergleiche und Wiederholung",
    difficulty: 5,
    role: "challenge",
    setups: setups(
      round(
        { kind: "radio", width: 7, rows: [12, 20], density: 0.14 },
        8,
        stationOnce,
      ),
      round(
        { kind: "radio", width: 7, rows: [12, 20], density: 0.14 },
        33,
        stationOnce,
      ),
      round(
        { kind: "radio", width: 7, rows: [12, 20], density: 0.14 },
        60,
        stationOnce,
      ),
      round(
        { kind: "radio", width: 7, rows: [12, 20], density: 0.14 },
        14,
        stationOnce,
      ),
      round(
        { kind: "radio", width: 7, rows: [12, 20], density: 0.14 },
        85,
        stationOnce,
      ),
      {
        field: fixedField(7, 9, [
          [2, 3],
          [5, 1],
        ]),
        lane: 3,
        station: 0,
        ...stationOnce,
      },
      {
        field: fixedField(7, 9, [
          [2, 3],
          [6, 5],
        ]),
        lane: 3,
        station: 6,
        ...stationOnce,
      },
      {
        field: fixedField(7, 9, [
          [3, 3],
          [7, 3],
        ]),
        lane: 3,
        station: 3,
        ...stationOnce,
      },
    ),
    caseNames: [
      "Zufallsfeld",
      "Zufallsfeld, andere Verteilung",
      "Zufallsfeld, dritte Verteilung",
      "Zufallsfeld, vierte Verteilung",
      "Zufallsfeld, fünfte Verteilung",
      "Station links, Asteroiden im Weg",
      "Station rechts, Asteroiden im Weg",
      "Station in der Startspur, Asteroiden davor",
    ],
    available: [
      ...flight,
      "asteroidAhead",
      "asteroidLeft",
      "asteroidRight",
      "lane",
      "stationLane",
      "docked",
      "while",
      "if",
      "set",
      "logic",
    ],
    solution:
      "ziel = station_lane()\nwhile not docked():\n    if lane() < ziel and not asteroid_right():\n        steer_right()\n    else:\n        if lane() > ziel and not asteroid_left():\n            steer_left()\n        else:\n            if not asteroid_ahead():\n                fly()\n            else:\n                if asteroid_right():\n                    steer_left()\n                else:\n                    steer_right()\n",
    hint: "Die Rakete lenkt zur Stationsspur, wenn das Zielfeld frei ist. Erst wenn nichts davon geht, fliegt sie geradeaus oder weicht aus.",
    tips: [
      "Du kennst die Lösung der letzten Aufgabe schon: Merke dir die Zielspur. Neu ist, dass jetzt Asteroiden im Weg liegen.",
      "In jeder Reihe gilt: Liegt die Rakete links der Station und rechts ist frei, lenke nach rechts. Entsprechend links.",
      "Sonst fliege geradeaus, wenn frei. Ist auch das blockiert, weiche zur freien Seite aus.",
    ],
    check: {
      prompt:
        "Warum fragst du „Spur der Station“ nur einmal vor der Schleife ab und merkst sie dir?",
      answer:
        "Weil die Station ihre Spur nicht ändert, ein gemerkter Wert genügt.",
      distractors: [
        "Weil der Sensor in der Schleife bei jeder Abfrage eine andere Spur meldet.",
        "Weil Sensoren nur außerhalb von Schleifen abgefragt werden dürfen.",
      ],
      explanation:
        "Die Stationsspur bleibt während des Flugs gleich. Die Variable hält den Wert fest, und der Funkcomputer erlaubt auch nur diese eine Abfrage.",
      misconception: "Ein Sensor muss in jeder Reihe neu abgefragt werden",
    },
    requirements: {
      types: ["while", "if"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
]);

/**
 * Version 2: geänderte Aufgaben (Zustandssensor, Reihenfolge der Variablen-Aufgaben).
 * Alle Level reagieren auf eine unbekannte Welt und sind variabel, bis auf die Fehlersuche
 * im gegebenen Programm: Sie hat eine feste Welt.
 */
export const raketeAusweichenTasks = variable(
  revise(ausweichenTasks, {
    "rakete-sensor-voraus": { version: 2 },
    "rakete-solange-fliegen": { version: 2 },
    "rakete-zurueck-zur-station": { version: 2 },
    "rakete-spur-merken": { version: 2 },
    "rakete-lenkungen-zaehlen": { version: 2 },
  }),
  ["rakete-ausweichen-fehlersuche"],
);
