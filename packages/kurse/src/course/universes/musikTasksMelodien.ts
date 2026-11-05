import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";
import type { MusikSetup } from "./musik.ts";

/**
 * Musikwerkstatt, Anwenden-Aufgaben zu den Gartenkapiteln 1 bis 5: Töne setzen, Pausen, Fehlersuche,
 * Wiederholung und Wiederholung in der Wiederholung. Alle Welten sind fest (eine Melodie, eine Rolle).
 * Programme stehen in Python mit den englischen Namen (der Parser versteht auch die deutschen).
 * Melodien: Volkslieder und Kinderlieder ohne Schutz (Alle meine Entchen, Hänschen klein, Morgen kommt der
 * Weihnachtsmann, Ode an die Freude, Bruder Jakob) und eigene Motive.
 */

export const py = (...lines: string[]) => lines.join("\n") + "\n";
export const song = (melody: string, more: Partial<MusikSetup> = {}): MusikSetup[] => [{ melody, ...more }];


const SPIELEN = ["play", "rest"];

/** Zweite, gleichwertige Lösung (Python) von Aufgaben mit zwei sinnvollen Wegen; ein Test prüft sie. */
export const ZWEITE_LOESUNG_MELODIEN: Record<string, string> = {
  "musik-kuckuck": py("play(4, 1)", "play(2, 1)", "rest(1)", "rest(1)", "play(4, 1)", "play(2, 1)"),
  "musik-floete-uebernimmt": py(
    'set_instrument("spieluhr")',
    "play(0, 1)",
    "play(0, 1)",
    "play(4, 1)",
    "play(4, 1)",
    'set_instrument("floete")',
    "play(5, 1)",
    "play(5, 1)",
    "play(4, 2)",
  ),
  "musik-fehler-pause": py(
    "play(7, 1)",
    "play(4, 1)",
    "rest(1)",
    "rest(1)",
    "play(7, 1)",
    "play(4, 1)",
    "rest(1)",
    "rest(1)",
    "play(7, 4)",
  ),
  "musik-dreiklang": py("for _ in range(2):", "    play(0, 1)", "    play(2, 1)", "    play(4, 1)", "    play(0, 1)", "    play(2, 1)", "    play(4, 1)"),
  "musik-trommel-takte": py(
    "for _ in range(4):",
    "    for _ in range(2):",
    '        drum("gross", 1)',
    '        drum("klein", 1)',
  ),
};

/** Vergleich nach dem Lösen (Text im Erfolgsfeld, `Task.vergleich`). */
export const VERGLEICH_MELODIEN: Record<string, string> = {
  "musik-kuckuck":
    "Zwei Pausen von je 1 Schlag klingen genau wie eine Pause von 2 Schlägen. Eine längere Pause braucht einen Block weniger.",
  "musik-floete-uebernimmt":
    "Die Spieluhr ist am Anfang schon eingestellt; du darfst sie aber auch ausdrücklich einstellen. Nötig ist nur der Wechsel zur Flöte. Er gilt, bis du ihn wieder änderst.",
  "musik-fehler-pause":
    "Eine Lücke von 2 Schlägen füllst du mit einer Pause von 2 oder mit zwei Pausen von je 1. Beides klingt gleich. Wichtig ist nur, dass die Pausen zusammen so lang sind wie die Lücke.",
  "musik-dreiklang":
    "Drei Töne viermal oder sechs Töne zweimal: Es klingt gleich. Je kleiner das Stück ist, das du wiederholst, desto kürzer und klarer wird dein Programm.",
  "musik-trommel-takte":
    "Mit einer Wiederholung gehst du Paar für Paar. Mit zwei Wiederholungen baust du den Aufbau nach: 4 Takte mit je 2 Paaren. Beides klingt gleich. Wenn jeder Takt anders wäre, brauchst du die zweite Form.",
};

/** Kapitel „Melodien und Rhythmus“ (Gartenkapitel 1 bis 5). */
export const musikMelodien = worldTasks("musik", "welt-musik", [
  // ------------------------------------------------------------------ Gartenkapitel 1
  {
    id: "musik-erste-toene",
    title: "Die ersten vier Töne",
    subtitle: "Befehle laufen der Reihe nach ab",
    description: `Spiele die ersten vier Töne von „Alle meine Entchen“: c, d, e, f. Nimm den Block „Ton spielen“ mit der Dauer 1 (ein Schlag). Unter der Notenrolle steht, welche Zahl zu welchem Ton gehört. Das Ziel sind die gestrichelten Kästchen: Sie zeigen die Melodie.`,
    concept: "Sequenz: Befehle laufen nacheinander ab",
    difficulty: 1,
    setups: song("0:1 1:1 2:1 3:1", { name: "Alle meine Entchen" }),
    available: SPIELEN,
    starter: py("play(0, 1)"),
    solution: py("play(0, 1)", "play(1, 1)", "play(2, 1)", "play(3, 1)"),
    hint: "Jeder Ton der Melodie braucht einen eigenen Block.",
    tips: [
      "Welche Zahlen stehen links an den Zeilen, in denen die Ziel-Kästchen (die gestrichelten Kästchen) liegen?",
      "Die Blöcke laufen von oben nach unten, so wie die Melodie auf der Rolle von links nach rechts läuft.",
      "Der erste Ton ist die Zahl 0. Der nächste Block spielt den Ton im Kästchen daneben, eine Zeile höher.",
    ],
    check: {
      prompt: "Du setzt vier Blöcke „Ton spielen“ untereinander. Wann klingt der zweite Ton?",
      answer: "Wenn der erste Ton zu Ende ist, denn die Blöcke laufen nacheinander.",
      distractors: [
        "Zugleich mit dem ersten Ton, denn alle Blöcke starten gemeinsam.",
        "Erst ganz am Schluss, nachdem alle vier Blöcke fertig sind.",
      ],
      explanation:
        "Ein Programm führt einen Block nach dem anderen aus. Jeder Ton beginnt, wenn der Ton davor zu Ende ist. Auf der Notenrolle liegen die Kästchen darum hintereinander.",
      misconception: "Alle Blöcke eines Programms klingen gleichzeitig",
    },
    maxBlocks: 6,
  },
  {
    id: "musik-lange-toene",
    title: "Lange und kurze Töne",
    subtitle: "Die Dauer bestimmt die Länge des Kästchens",
    description:
      "Spiele die ersten zwei Takte von „Alle meine Entchen“: c, d, e, f, dann zweimal g. Die beiden g dauern je 2 Schläge, alle anderen Töne 1 Schlag. Ein Takt hat 4 Schläge. g ist die Zahl 4, c bis f sind 0 bis 3. Die Dauer steht im Block „Ton spielen“ hinter „Dauer“. Die Spieluhr hält einen Ton nicht aus: Wie lang er ist, zeigt die Rolle.",
    concept: "Sequenz mit verschieden langen Tönen",
    difficulty: 1,
    setups: song("0:1 1:1 2:1 3:1 | 4:2 4:2", { name: "Alle meine Entchen" }),
    available: SPIELEN,
    starter: "",
    solution: py("play(0, 1)", "play(1, 1)", "play(2, 1)", "play(3, 1)", "play(4, 2)", "play(4, 2)"),
    hint: "Ein langer Ton hat eine größere Dauer im Block.",
    tips: [
      "Vergleiche die Länge der letzten Kästchen mit den ersten. Wie viele Schläge ist ein Kästchen lang?",
      "Die Dauer im Block „Ton spielen“ ist die Zahl der Schläge. Sie bestimmt, wie lang das Kästchen wird.",
      "Die ersten vier Töne haben die Dauer 1. Bei den letzten beiden Tönen ändere die Dauer.",
    ],
    check: {
      prompt: "Zwei Töne dauern je 2 Schläge. Wie viele Schläge füllen sie zusammen?",
      answer: "4 Schläge, das ist genau ein ganzer Takt.",
      distractors: [
        "2 Schläge, denn beide Töne klingen zur gleichen Zeit.",
        "8 Schläge, denn jeder Ton zählt doppelt.",
      ],
      explanation:
        "Die Töne klingen nacheinander. Die Dauern werden addiert: 2 + 2 = 4. Ein Takt hat 4 Schläge, die Rolle zeigt die Taktstriche.",
      misconception: "Die Dauern zweier Töne zählen nicht zusammen",
    },
    maxBlocks: 8,
  },
  {
    id: "musik-kuckuck",
    title: "Der Kuckucksruf",
    subtitle: "Eine Pause lässt die Spieluhr warten",
    description:
      "Der Kuckuck ruft zweimal: g, e, dann eine Pause, dann wieder g, e. Jeder Ton dauert 1 Schlag, die Pause 2 Schläge. Der Block „Pause“ lässt die Spieluhr warten, ohne zu spielen. g ist die Zahl 4, e ist die Zahl 2.",
    concept: "Sequenz mit Pause",
    difficulty: 1,
    setups: song("4:1 2:1 r:2 | 4:1 2:1", { name: "Kuckucksruf" }),
    available: SPIELEN,
    starter: "",
    solution: py("play(4, 1)", "play(2, 1)", "rest(2)", "play(4, 1)", "play(2, 1)"),
    hint: "Auf der Rolle ist zwischen den Rufen eine Lücke. Dort gehört eine Pause hin.",
    tips: [
      "Wie viele Schläge ist die Lücke zwischen den beiden Rufen breit?",
      "Eine Pause hat wie ein Ton eine Dauer. Sie steht an der Stelle, an der die Lücke ist.",
      "Spiele den ersten Ruf, dann die Pause mit der Dauer der Lücke, dann den zweiten Ruf.",
    ],
    check: {
      prompt: "Die Pause hat die Dauer 2. Wann beginnt danach der nächste Ton?",
      answer: "2 Schläge nach dem Ende des Tons davor.",
      distractors: [
        "Sofort, denn eine Pause spielt ja keinen Ton.",
        "Erst nach 4 Schlägen, denn eine Pause zählt doppelt.",
      ],
      explanation:
        "Auch eine Pause braucht Zeit. Die Spieluhr wartet so viele Schläge, wie die Dauer sagt, und spielt dann weiter.",
      misconception: "Eine Pause kostet keine Zeit",
    },
    maxBlocks: 6,
  },

  // ------------------------------------------------------------------ Gartenkapitel 2
  {
    id: "musik-treppe",
    title: "Die Treppe hinauf und hinunter",
    subtitle: "Die Reihenfolge bestimmt die Melodie",
    description:
      "Die Töne steigen wie eine Treppe nach oben und gehen wieder hinunter: c, d, e, f, g, dann f, e, d, c. Das letzte c dauert 4 Schläge, alle anderen Töne 1 Schlag. Lies auf der Rolle ab, in welcher Reihenfolge die Kästchen liegen.",
    concept: "Reihenfolge der Befehle",
    difficulty: 2,
    setups: song("0:1 1:1 2:1 3:1 | 4:1 3:1 2:1 1:1 | 0:4", { name: "Die Treppe" }),
    available: SPIELEN,
    starter: "",
    solution: py(
      "play(0, 1)",
      "play(1, 1)",
      "play(2, 1)",
      "play(3, 1)",
      "play(4, 1)",
      "play(3, 1)",
      "play(2, 1)",
      "play(1, 1)",
      "play(0, 4)",
    ),
    hint: "Die Treppe hat eine höchste Stufe. Davor geht es hinauf, danach hinunter.",
    tips: [
      "Welcher Ton ist die höchste Stufe, und wie oft kommt er vor?",
      "Erst die Stufen hinauf, dann ohne den höchsten Ton wieder hinunter bis zum Anfangston.",
      "Die Zahlen der Töne steigen bis 4 und fallen danach wieder. Der letzte Block hat die Dauer 4.",
    ],
    check: {
      prompt: "Welche Folge von Zahlen beschreibt „hinauf und wieder hinunter“?",
      answer: "0, 1, 2, 3, 4, 3, 2, 1, 0",
      distractors: ["0, 1, 2, 3, 4, 4, 3, 2, 1, 0", "0, 1, 2, 3, 4, 0, 1, 2, 3, 4"],
      explanation:
        "Die höchste Stufe 4 wird nur einmal gespielt. Danach geht es in umgekehrter Reihenfolge hinunter. Wer die 4 zweimal setzt, hat einen Ton zu viel.",
      misconception: "Der höchste Ton kommt auf dem Rückweg noch einmal vor",
    },
    maxBlocks: 9,
  },
  {
    id: "musik-haenschen-klein",
    title: "Hänschen klein",
    subtitle: "Ein Lied in zwei Takten planen",
    description:
      "Spiele den Anfang von „Hänschen klein“ in zwei Takten: g, e, e, dann f, d, d. Der letzte Ton jedes Takts dauert 2 Schläge, die anderen 1 Schlag. Ein Takt hat 4 Schläge. Zahlen: d ist 1, e ist 2, f ist 3, g ist 4.",
    concept: "Reihenfolge und Dauer planen",
    difficulty: 2,
    setups: song("4:1 2:1 2:2 | 3:1 1:1 1:2", { name: "Hänschen klein" }),
    available: SPIELEN,
    starter: "",
    solution: py("play(4, 1)", "play(2, 1)", "play(2, 2)", "play(3, 1)", "play(1, 1)", "play(1, 2)"),
    hint: "Beide Takte sind ähnlich gebaut: zwei kurze Töne, dann ein langer.",
    tips: [
      "Wie viele Töne hat jeder Takt, und welcher davon ist der längste?",
      "Beide Takte haben die Dauern 1, 1 und 2. Nur die Tonhöhen sind verschieden.",
      "Beide Takte haben die Dauern 1, 1 und 2. Der zweite Takt beginnt bei f, der Zahl 3.",
    ],
    check: {
      prompt: "Ein Takt hat 4 Schläge. Welche Dauern passen zu den drei Tönen „g, e, e“?",
      answer: "1, 1 und 2, denn zusammen sind das 4 Schläge.",
      distractors: ["1, 1 und 1, denn zusammen sind das 3 Schläge.", "2, 2 und 2, denn zusammen sind das 6 Schläge."],
      explanation:
        "Die Töne eines Takts müssen zusammen 4 Schläge dauern, sonst rutscht der nächste Takt aus dem Raster. Die Taktstriche auf der Rolle helfen beim Nachzählen.",
      misconception: "Die Dauern müssen nicht in den Takt passen",
    },
    maxBlocks: 6,
  },
  {
    id: "musik-floete-uebernimmt",
    title: "Erst Spieluhr, dann Flöte",
    subtitle: "Ein Befehl gilt, bis du ihn änderst",
    description:
      "Spiele die erste Zeile von „Morgen kommt der Weihnachtsmann“ mit zwei Instrumenten: Die Spieluhr spielt c, c, g, g, danach spielt die Flöte a, a, g. Das letzte g dauert 2 Schläge, alle anderen Töne 1 Schlag. Die Spieluhr ist am Anfang schon eingestellt. Zahlen: c ist 0, g ist 4, a ist 5.",
    concept: "Zustand: ein Befehl gilt, bis er geändert wird",
    difficulty: 2,
    setups: song("0:1 0:1 4:1 4:1 | 5:1~f 5:1~f 4:2~f", { name: "Morgen kommt der Weihnachtsmann", checkInstrument: true }),
    available: [...SPIELEN, "setInstrument"],
    starter: "",
    solution: py(
      "play(0, 1)",
      "play(0, 1)",
      "play(4, 1)",
      "play(4, 1)",
      'set_instrument("floete")',
      "play(5, 1)",
      "play(5, 1)",
      "play(4, 2)",
    ),
    hint: "Über der Rolle steht, welches Instrument gerade spielt. Kästchen der Flöte sind gestreift.",
    tips: [
      "Ab welchem Kästchen beginnen die Streifen?",
      "Der Block „Instrument wechseln“ ändert den Klang aller Töne danach. Er spielt selbst keinen Ton.",
      "Wechsle das Instrument genau an der Stelle, an der die gestreiften Kästchen beginnen.",
    ],
    check: {
      prompt: "Du wechselst nach vier Tönen zur Flöte und spielst dann noch drei Töne. Wie klingen diese?",
      answer: "Nach Flöte, bis du das Instrument wieder wechselst.",
      distractors: ["Nur der erste davon klingt nach Flöte, die anderen nicht.", "Nach Spieluhr, denn die Flöte braucht eigene Töne."],
      explanation:
        "Das Instrument ist wie ein Schalter: Was du einmal einstellst, gilt für alle folgenden Töne, bis du es wieder änderst.",
      misconception: "Ein Befehl wirkt nur auf den nächsten Block",
    },
  },

  // ------------------------------------------------------------------ Gartenkapitel 3
  {
    id: "musik-fehler-falscher-ton",
    title: "Ein falscher Ton",
    subtitle: "Die Rückmeldung nennt Takt und Schlag",
    description:
      "Das Startprogramm soll „a, a, a, a“ und dann ein langes g spielen, klingt aber schief. Drücke „Start“ und lies die Rückmeldung. Finde den einen falschen Ton und bessere ihn aus. a ist die Zahl 5, g ist die Zahl 4.",
    concept: "Fehlersuche: die erste Fehlerstelle finden",
    difficulty: 2,
    setups: song("5:1 5:1 5:1 5:1 | 4:4", { name: "Alle meine Entchen" }),
    available: SPIELEN,
    starter: py("play(5, 1)", "play(5, 1)", "play(6, 1)", "play(5, 1)", "play(4, 4)"),
    solution: py("play(5, 1)", "play(5, 1)", "play(5, 1)", "play(5, 1)", "play(4, 4)"),
    hint: "Die Rückmeldung sagt, in welchem Takt und auf welchem Schlag der erste falsche Ton steht.",
    tips: [
      "In welchem Takt und auf welchem Schlag ist der erste Ton, den die Rückmeldung nennt?",
      "Zähle von links: Welcher Block des Programms spielt diesen Ton?",
      "Ändere nur die Zahl dieses einen Blocks, damit sie zum Ziel-Kästchen (dem gestrichelten Kästchen) passt.",
    ],
    check: {
      prompt: "Die Rückmeldung nennt „Takt 1, Schlag 3“. Welcher Block des Programms ist gemeint?",
      answer: "Der dritte Block, denn er spielt den Ton auf Schlag 3.",
      distractors: ["Der erste Block, denn Fehler stehen immer ganz am Anfang.", "Der letzte Block, denn dort endet das Programm."],
      explanation:
        "Jeder Block mit Dauer 1 füllt einen Schlag. Der dritte Block beginnt auf Schlag 3. So findest du die Stelle im Programm aus Takt und Schlag.",
      misconception: "Die Fehlerstelle ist immer der erste oder der letzte Block",
    },
    maxBlocks: 6,
  },
  {
    id: "musik-fehler-pause",
    title: "Die fehlenden Pausen",
    subtitle: "Lücken auf der Rolle lesen",
    description:
      "Das Startprogramm soll einen Klingelton spielen: hohes c (c2, Zahl 7), g (Zahl 4), 2 Schläge Pause, noch einmal so, dann ein langes hohes c (4 Schläge). Im Programm fehlen die beiden Pausen. Ergänze sie.",
    concept: "Fehlersuche: fehlende Befehle ergänzen",
    difficulty: 2,
    setups: song("7:1 4:1 r:2 | 7:1 4:1 r:2 | 7:4", { name: "Klingelton" }),
    available: SPIELEN,
    starter: py("play(7, 1)", "play(4, 1)", "play(7, 1)", "play(4, 1)", "play(7, 4)"),
    solution: py("play(7, 1)", "play(4, 1)", "rest(2)", "play(7, 1)", "play(4, 1)", "rest(2)", "play(7, 4)"),
    hint: "Die Rückmeldung sagt, wo ein Ton zu früh beginnt. Davor fehlt etwas.",
    tips: [
      "Beginnt in der Rückmeldung ein Ton zu früh oder zu spät?",
      "Eine Lücke auf der Rolle ist eine Pause. Im Startprogramm ist an dieser Stelle noch keine.",
      "Setze jede Pause an die Stelle, an der auf der Rolle die Lücke liegt. Es fehlen zwei.",
    ],
    check: {
      prompt: "Ein Ton beginnt in deinem Programm zu früh. Was fehlt davor wahrscheinlich?",
      answer: "Eine Pause, denn ohne Pause folgt der nächste Ton sofort.",
      distractors: ["Ein weiterer Ton davor, denn sonst bleibt es zu leise.", "Eine Wiederholung davor, denn nur sie kann Zeit lassen."],
      explanation:
        "Ohne Pause beginnt jeder Ton direkt nach dem vorigen. Beginnt ein Ton früher als im Ziel, fehlt davor Zeit: eine Pause.",
      misconception: "Zu früh beginnende Töne brauchen noch einen Ton davor",
    },
    maxBlocks: 9,
  },
  {
    id: "musik-fehler-vertauscht",
    title: "Die vertauschten Töne",
    subtitle: "Zwei Töne stehen falsch herum",
    description:
      "Das Startprogramm soll die erste Zeile der „Ode an die Freude“ spielen: e, e, f, g, dann g, f, e, d. Zwei Töne stehen in der falschen Reihenfolge. Bessere das Programm aus. Zahlen: d ist 1, e ist 2, f ist 3, g ist 4.",
    concept: "Fehlersuche: falsche Reihenfolge",
    difficulty: 2,
    setups: song("2:1 2:1 3:1 4:1 | 4:1 3:1 2:1 1:1", { name: "Ode an die Freude" }),
    available: SPIELEN,
    starter: py("play(2, 1)", "play(2, 1)", "play(4, 1)", "play(3, 1)", "play(4, 1)", "play(3, 1)", "play(2, 1)", "play(1, 1)"),
    solution: py("play(2, 1)", "play(2, 1)", "play(3, 1)", "play(4, 1)", "play(4, 1)", "play(3, 1)", "play(2, 1)", "play(1, 1)"),
    hint: "Die Rückmeldung nennt den ersten Ton, der nicht stimmt.",
    tips: [
      "Welcher Ton wird erwartet, und welcher wird gespielt?",
      "Im Programm stehen zwei benachbarte Töne in der falschen Reihenfolge.",
      "Du kannst die beiden Blöcke tauschen oder bei beiden die Zahl ändern.",
    ],
    check: {
      prompt: "Zwei Töne stehen in der falschen Reihenfolge. Wie viele Blöcke musst du anfassen?",
      answer: "Zwei: entweder tauschen oder jede Zahl ändern.",
      distractors: ["Einen, denn ein einzelner Block ist schuld.", "Alle acht, denn die Folge muss neu entstehen."],
      explanation:
        "Vertauschte Töne betreffen genau zwei Stellen. Mit dem Tauschen der Blöcke oder dem Ändern beider Zahlen ist die Melodie wieder richtig.",
      misconception: "Bei jedem Fehler muss das ganze Programm neu entstehen",
    },
    maxBlocks: 8,
  },

  // ------------------------------------------------------------------ Gartenkapitel 4
  {
    id: "musik-trommelwirbel",
    title: "Der Trommelwirbel",
    subtitle: "Gleiche Befehle wiederholen",
    description:
      "Spiele einen Trommelwirbel: Schlage 8-mal hintereinander die kleine Trommel. Jeder Ton dauert einen halben Schlag (Dauer 0.5). Nimm „wiederhole … mal“, dann brauchst du den Block „Trommel schlagen“ nur einmal. Du darfst höchstens 3 Blöcke benutzen.",
    concept: "Feste Wiederholung",
    difficulty: 1,
    setups: song("t:0.5 t:0.5 t:0.5 t:0.5 t:0.5 t:0.5 t:0.5 t:0.5", { name: "Trommelwirbel" }),
    available: [...SPIELEN, "drum", "repeat"],
    starter: "",
    solution: py("for _ in range(8):", '    drum("klein", 0.5)'),
    hint: "Welcher Block steht in der Wiederholung, und wie oft läuft sie?",
    tips: [
      "Wie oft ist die kleine Trommel auf der Rolle zu sehen?",
      "Setze den Block „Trommel schlagen“ in eine Wiederholung. Die Zahl dort sagt, wie oft er läuft.",
      "Wähle die kleine Trommel, setze die Dauer auf 0.5 und wiederhole den Block so oft, wie Punkte auf der Rolle liegen.",
    ],
    check: {
      prompt: "Warum brauchst du für den Wirbel nur einen Block „Trommel schlagen“?",
      answer: "Die Wiederholung führt den Block mehrmals aus.",
      distractors: ["Eine Trommel schlägt immer von selbst weiter.", "Die Dauer 0.5 bedeutet acht Schläge."],
      explanation:
        "„wiederhole … mal“ führt die Blöcke in sich so oft aus, wie die Zahl sagt. Ein Block in einer Wiederholung ersetzt viele gleiche Blöcke.",
      misconception: "Die Dauer legt fest, wie oft ein Block läuft",
    },
    maxBlocks: 3,
    requirements: { types: ["repeat"] },
  },
  {
    id: "musik-refrain-zweimal",
    title: "Die Zeile zweimal",
    subtitle: "Eine ganze Zeile wiederholen",
    description:
      "Spiele die erste Zeile von „Morgen kommt der Weihnachtsmann“ zweimal nacheinander: c, c, g, g, a, a, g. Das letzte g dauert 2 Schläge, alle anderen Töne 1 Schlag. Nimm „wiederhole … mal“. Du darfst höchstens 9 Blöcke benutzen. Zahlen: c ist 0, g ist 4, a ist 5.",
    concept: "Feste Wiederholung eines Musters",
    difficulty: 2,
    setups: song("0:1 0:1 4:1 4:1 | 5:1 5:1 4:2 | 0:1 0:1 4:1 4:1 | 5:1 5:1 4:2", { name: "Morgen kommt der Weihnachtsmann" }),
    available: [...SPIELEN, "repeat"],
    starter: "",
    solution: py("for _ in range(2):", "    play(0, 1)", "    play(0, 1)", "    play(4, 1)", "    play(4, 1)", "    play(5, 1)", "    play(5, 1)", "    play(4, 2)"),
    hint: "Schreibe die Zeile nur einmal und wiederhole sie.",
    tips: [
      "Welche sieben Töne kommen auf der Rolle zweimal nacheinander vor?",
      "Setze die ganze Zeile in eine Wiederholung. Die Zeile steht dann nur einmal im Programm.",
      "Baue erst die Zeile mit den sieben Tönen. Umschließe sie danach mit „wiederhole … mal“.",
    ],
    check: {
      prompt: "Die Zeile hat sieben Töne und läuft zweimal. Wie viele Töne spielt die Spieluhr insgesamt?",
      answer: "14 Töne, denn sieben Töne laufen zweimal.",
      distractors: ["7 Töne, denn die Zeile steht nur einmal im Programm.", "9 Töne, denn die Wiederholung zählt als zwei Blöcke."],
      explanation:
        "Die Wiederholung führt die ganze Zeile aus, wie oft die Zahl sagt. Im Programm steht die Zeile einmal, die Melodie spielt sie zweimal.",
      misconception: "Ein Block in der Wiederholung läuft nur einmal",
    },
    maxBlocks: 9,
    requirements: { types: ["repeat"] },
  },
  {
    id: "musik-dreiklang",
    title: "Der Dreiklang",
    subtitle: "Welches Stück wiederholst du?",
    description:
      "Spiele den Dreiklang c, e, g viermal hintereinander. Jeder Ton dauert 1 Schlag, es sind zwölf Töne in drei Takten. Nimm „wiederhole … mal“. Du darfst höchstens 8 Blöcke benutzen. Zahlen: c ist 0, e ist 2, g ist 4.",
    concept: "Feste Wiederholung eines Musters",
    difficulty: 2,
    setups: song("0:1 2:1 4:1 0:1 | 2:1 4:1 0:1 2:1 | 4:1 0:1 2:1 4:1", { name: "Dreiklang" }),
    available: [...SPIELEN, "repeat"],
    starter: "",
    solution: py("for _ in range(4):", "    play(0, 1)", "    play(2, 1)", "    play(4, 1)"),
    hint: "Welche drei Töne wiederholen sich?",
    tips: [
      "Welche drei Töne kommen immer wieder, und wie oft?",
      "Das wiederholte Stück darf klein oder größer sein: Wichtig ist, dass am Ende zwölf Töne in der richtigen Folge klingen.",
      "Setze mindestens drei Töne in eine Wiederholung. Die Zahl dort passt zur Länge des Stücks.",
    ],
    check: {
      prompt: "Du wiederholst sechs Töne zweimal statt drei Töne viermal. Was ändert sich beim Hören?",
      answer: "Nichts, beide Programme spielen dieselben zwölf Töne.",
      distractors: ["Es klingt doppelt so schnell, denn die Schleife ist kürzer.", "Es klingt anders, denn die Zahlen sind verschieden."],
      explanation:
        "Der Klang hängt nur von den Tönen und ihrer Reihenfolge ab. Wie das Programm sie zusammenfasst, hört man nicht.",
      misconception: "Eine andere Wiederholung ändert den Klang",
    },
    maxBlocks: 8,
  },
  {
    id: "musik-bruder-jakob-eins",
    title: "Bruder Jakob, erster Teil",
    subtitle: "Zwei Zeilen, je zweimal",
    description:
      "Spiele den Anfang von „Bruder Jakob“: erst c, d, e, c zweimal, dann e, f, g zweimal. Das g dauert 2 Schläge, alle anderen Töne 1 Schlag. Nimm zweimal „wiederhole … mal“. Du darfst höchstens 11 Blöcke benutzen. Zahlen: c ist 0, d ist 1, e ist 2, f ist 3, g ist 4.",
    concept: "Mehrere Wiederholungen nacheinander",
    difficulty: 2,
    setups: song("0:1 1:1 2:1 0:1 | 0:1 1:1 2:1 0:1 | 2:1 3:1 4:2 | 2:1 3:1 4:2", { name: "Bruder Jakob" }),
    available: [...SPIELEN, "repeat"],
    starter: "",
    solution: py(
      "for _ in range(2):",
      "    play(0, 1)",
      "    play(1, 1)",
      "    play(2, 1)",
      "    play(0, 1)",
      "for _ in range(2):",
      "    play(2, 1)",
      "    play(3, 1)",
      "    play(4, 2)",
    ),
    hint: "Das Lied hat zwei verschiedene Zeilen, jede kommt zweimal.",
    tips: [
      "Wie viele verschiedene Zeilen hat das Lied, und wie oft kommt jede vor?",
      "Jede Zeile bekommt ihre eigene Wiederholung. Die Wiederholungen stehen untereinander.",
      "Baue die erste Zeile mit vier Tönen in die erste Wiederholung, die zweite Zeile mit drei Tönen in die zweite.",
    ],
    check: {
      prompt: "Warum brauchst du zwei Wiederholungen und nicht eine?",
      answer: "Die beiden Zeilen haben verschiedene Töne.",
      distractors: ["Eine Wiederholung darf höchstens vier Blöcke enthalten.", "Jedes Lied hat genau zwei Wiederholungen."],
      explanation:
        "Eine Wiederholung führt immer dasselbe Stück aus. Zwei verschiedene Zeilen brauchen zwei Stücke, also zwei Wiederholungen hintereinander.",
      misconception: "Ein Programm darf nur eine Wiederholung haben",
    },
    maxBlocks: 11,
    requirements: { types: ["repeat"] },
  },

  // ------------------------------------------------------------------ Gartenkapitel 5
  {
    id: "musik-rhythmus-strophe",
    title: "Rhythmus für vier Takte",
    subtitle: "Takte aus Schlägen aufbauen",
    description:
      "Spiele den Rhythmus für vier Takte. Jeder Takt hat 4 Schläge: erst die große Trommel, dann dreimal die kleine Trommel. Jeder Trommelton dauert 1 Schlag. Nimm eine Wiederholung in einer Wiederholung. Du darfst höchstens 6 Blöcke benutzen.",
    concept: "Verschachtelte Wiederholung: Takte aus Schlägen",
    difficulty: 3,
    setups: song("T:1 t:1 t:1 t:1 | T:1 t:1 t:1 t:1 | T:1 t:1 t:1 t:1 | T:1 t:1 t:1 t:1", { name: "Rhythmus der Strophe" }),
    available: [...SPIELEN, "drum", "repeat"],
    starter: "",
    solution: py("for _ in range(4):", '    drum("gross", 1)', "    for _ in range(3):", '        drum("klein", 1)'),
    hint: "Ein Takt ist: einmal groß, dreimal klein. Wie oft läuft der Takt?",
    tips: [
      "Was ist in jedem Takt gleich, und wie oft wiederholt sich der ganze Takt?",
      "Die äußere Wiederholung läuft einmal je Takt. In ihr steht die große Trommel und eine innere Wiederholung für die kleinen.",
      "Baue zuerst einen Takt: die große Trommel und eine innere Wiederholung für die kleinen. Umschließe ihn danach mit der äußeren.",
    ],
    check: {
      prompt: "Die innere Wiederholung läuft 3-mal und die äußere 4-mal. Wie oft schlägt die kleine Trommel?",
      answer: "12-mal, denn die innere Wiederholung läuft in jedem der vier Takte.",
      distractors: ["3-mal, denn die innere Wiederholung läuft nur einmal im Programm.", "7-mal, denn die beiden Zahlen der Wiederholungen werden addiert."],
      explanation:
        "Bei jedem Durchlauf der äußeren Wiederholung läuft die innere ganz durch: 4 mal 3 sind 12 Schläge auf der kleinen Trommel.",
      misconception: "Die Zahlen zweier ineinander liegender Wiederholungen werden addiert",
    },
    maxBlocks: 6,
    requirements: { types: ["repeat"], nested: true },
  },
  {
    id: "musik-schaukel",
    title: "Die Schaukel",
    subtitle: "Jeder Takt hat zwei Teile",
    description:
      "Die Schaukel schwingt drei Takte lang. In jedem Takt spielst du erst c, e, c, e (je einen halben Schlag, Dauer 0.5) und danach g für 2 Schläge. Nimm zwei „wiederhole“-Blöcke ineinander. Zahlen: c ist 0, e ist 2, g ist 4.",
    concept: "Verschachtelte Wiederholung mit Teilmuster",
    difficulty: 3,
    setups: song("0:0.5 2:0.5 0:0.5 2:0.5 4:2 | 0:0.5 2:0.5 0:0.5 2:0.5 4:2 | 0:0.5 2:0.5 0:0.5 2:0.5 4:2", { name: "Die Schaukel" }),
    available: [...SPIELEN, "repeat"],
    starter: "",
    solution: py("for _ in range(3):", "    for _ in range(2):", "        play(0, 0.5)", "        play(2, 0.5)", "    play(4, 2)"),
    hint: "In einem Takt kommt ein Paar c, e zweimal vor, dann ein langer Ton.",
    tips: [
      "Was steht in jedem der drei Takte genau gleich?",
      "Die äußere Wiederholung baut einen Takt. In ihr steht eine innere Wiederholung für das Paar und danach der lange Ton.",
      "Die innere Wiederholung läuft 2-mal und enthält die zwei kurzen Töne. Der lange Ton steht hinter ihr in der äußeren Wiederholung.",
    ],
    check: {
      prompt: "Der Ton g mit 2 Schlägen steht hinter der inneren Wiederholung. Wie oft klingt er?",
      answer: "3-mal, einmal in jedem Durchlauf der äußeren Wiederholung.",
      distractors: ["6-mal, denn er läuft nach jedem Paar.", "1-mal, denn er steht nur einmal im Programm."],
      explanation:
        "Der Block steht in der äußeren, aber nicht in der inneren Wiederholung. Er läuft darum einmal je Takt, also dreimal.",
      misconception: "Ein Block hinter der inneren Wiederholung läuft nur einmal",
    },
    maxBlocks: 7,
    requirements: { types: ["repeat"], nested: true },
  },
  {
    id: "musik-trommel-takte",
    title: "Trommeln im Wechsel",
    subtitle: "Vier Takte im Wechsel",
    description:
      "Spiele vier Takte Trommel im Wechsel: große Trommel, kleine Trommel, große, kleine, und so weiter. Es sind 16 Trommeltöne, jeder dauert 1 Schlag. Benutze nur „wiederhole … mal“, kein „wenn“. Du darfst höchstens 6 Blöcke benutzen.",
    concept: "Wiederholungen: ein Muster, zwei Wege",
    difficulty: 3,
    setups: song(
      "T:1 t:1 T:1 t:1 | T:1 t:1 T:1 t:1 | T:1 t:1 T:1 t:1 | T:1 t:1 T:1 t:1",
      { name: "Trommeln im Wechsel" },
    ),
    available: [...SPIELEN, "drum", "repeat"],
    starter: "",
    solution: py("for _ in range(8):", '    drum("gross", 1)', '    drum("klein", 1)'),
    hint: "Welches Paar aus zwei Trommeltönen wiederholt sich?",
    tips: [
      "Wie viele gleiche Paare aus großer und kleiner Trommel siehst du auf der Rolle?",
      "Ein Paar ist ein Stück, das du wiederholen kannst. Du kannst die Paare auch zu Takten zusammenfassen.",
      "Du wählst, was du wiederholst: ein Paar aus zwei Trommeltönen oder einen ganzen Takt. Die Zahl der Wiederholungen passt dazu.",
    ],
    check: {
      prompt: "Zwei Programme klingen gleich. Eines wiederholt 8-mal ein Paar, das andere 4-mal einen Takt. Welches stimmt?",
      answer: "Beide sind richtig, nur ihre Form ist verschieden.",
      distractors: ["Nur das mit den Takten ist richtig, denn Lieder bestehen aus Takten.", "Nur das mit den Paaren ist richtig, denn es ist kürzer."],
      explanation:
        "Die Spieluhr hört nur Töne und Pausen. Ob du Paare oder Takte wiederholst, ist eine Frage der Übersicht: Takte zeigen den Aufbau, Paare sind kürzer.",
      misconception: "Es gibt für eine Melodie nur ein richtiges Programm",
    },
    maxBlocks: 6,
    requirements: { types: ["repeat"] },
  },
] satisfies WorldTaskSpec[]);
