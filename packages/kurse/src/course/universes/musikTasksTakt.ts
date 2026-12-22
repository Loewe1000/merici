import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";
import { py, song } from "./musikTasksMelodien.ts";

/**
 * Musikwerkstatt, Anwenden-Aufgaben zu den Gartenkapiteln 6 bis 8: Betonung im Takt („Schlag ist betont“),
 * solange (bis zum Taktstrich, solange die Karte Noten hat) und Variablen (Lautstärke, Töne in Schritten).
 * Vergleiche brauchen den Garten erst ab Kapitel 8; bis dahin genügt der Sensor „Schlag ist betont“.
 */

const SPIELEN = ["play", "rest"];
const HOT = "2:1 1:1 0:2 | 2:1 1:1 0:2 | 0:0.5 0:0.5 0:0.5 0:0.5 1:0.5 1:0.5 1:0.5 1:0.5 | 2:1 1:1 0:2";

export const ZWEITE_LOESUNG_TAKT: Record<string, string> = {
  "musik-walzer": py(
    "for _ in range(4):",
    '    drum("gross", 1)',
    "    for _ in range(2):",
    '        drum("klein", 1)',
  ),
  "musik-bis-zum-taktstrich": py("for _ in range(3):", '    drum("klein", 1)'),
  "musik-tonleiter-hinunter": py("ton = 0", "for _ in range(8):", "    play(7 - ton, 1)", "    ton += 1"),
};

export const VERGLEICH_TAKT: Record<string, string> = {
  "musik-walzer":
    "Mit „wenn“ fragt die Spieluhr bei jedem Schlag, ob er betont ist; das klappt bei jeder Taktart. Mit zwei Wiederholungen baust du den Walzer-Takt fest nach: einmal groß, zweimal klein. Beides klingt gleich.",
  "musik-bis-zum-taktstrich":
    "Die „solange“-Schleife fragt die Spieluhr, wo sie steht, und hört am Taktstrich von selbst auf. Die Wiederholung braucht von dir die Zahl 3. Steht die Spieluhr woanders, klappt nur die „solange“-Schleife ohne Änderung.",
  "musik-tonleiter-hinunter":
    "Die Variable kann selbst hinunterzählen (ton −1) oder hochzählen, und du rechnest 7 minus den Zähler. Beides klingt gleich. Direkt hinunterzählen ist einfacher, weil du nichts umrechnen musst.",
};

/** Kapitel „Takt und Betonung“ (Gartenkapitel 6 bis 8). */
export const musikTakt = worldTasks("musik", "welt-musik-takt", [
  // ------------------------------------------------------------------ Gartenkapitel 6
  {
    id: "musik-eins-gross",
    version: 2,
    title: "Groß auf dem ersten Schlag",
    subtitle: "Der erste Schlag im Takt ist betont",
    description:
      "Trommle 8-mal, jeder Ton dauert 1 Schlag. Der erste Schlag jedes Takts ist betont: Dort schlägst du die große Trommel, sonst die kleine. Der Block „Schlag ist betont“ meldet wahr, wenn die Spieluhr am Anfang eines Takts steht. Nimm „wenn … dann … sonst“. Du darfst höchstens 4 Blöcke benutzen, eine Wiederholung reicht also für alle 8 Schläge.",
    concept: "Bedingung: auf den Takt reagieren",
    difficulty: 2,
    setups: song("T:1 t:1 t:1 t:1 | T:1 t:1 t:1 t:1", { name: "Groß auf Eins" }),
    available: [...SPIELEN, "drum", "repeat", "if", "isAccent"],
    starter: "",
    solution: py(
      "for _ in range(8):",
      "    if is_accent():",
      '        drum("gross", 1)',
      "    else:",
      '        drum("klein", 1)',
    ),
    hint: "Die Spieluhr merkt selbst, wo im Takt sie steht.",
    tips: [
      "Auf welchen Schlägen liegt die große Trommel, und auf welchen die kleine?",
      "Frage bei jedem Schlag, ob er betont ist. Je nach Antwort schlägt die Spieluhr die große oder die kleine Trommel.",
      "Die Wiederholung läuft einmal je Schlag. In ihr entscheidet „wenn … dann … sonst“ mit „Schlag ist betont“.",
    ],
    check: {
      prompt: "Wann meldet „Schlag ist betont“ wahr?",
      answer: "Wenn die Spieluhr genau am Anfang eines Takts steht.",
      distractors: [
        "Wenn ein Ton lauter ist als der Ton davor.",
        "Wenn die große Trommel schon einmal geschlagen wurde.",
      ],
      explanation:
        "„Schlag ist betont“ fragt nur nach der Stelle im Takt: Steht die Spieluhr auf Schlag 1, ist die Antwort wahr, sonst falsch.",
      misconception: "Betont heißt: etwas wurde schon gespielt",
    },
    maxBlocks: 4,
    requirements: { types: ["if"] },
  },
  {
    id: "musik-marsch",
    version: 2,
    title: "Der Marsch",
    subtitle: "Laut auf Eins, sonst leise",
    description:
      "Spiele 8-mal den Ton c (Zahl 0), jeder Ton dauert 1 Schlag. Je dicker das Kästchen auf der Rolle, desto lauter der Ton: Der erste Schlag jedes Takts ist betont und laut (Lautstärke 5), alle anderen sind leise (Lautstärke 2). „Lautstärke setzen“ gilt für alle Töne danach. Du darfst höchstens 6 Blöcke benutzen.",
    concept: "Bedingung: Betonung durch Lautstärke",
    difficulty: 2,
    setups: song("0:1@5 0:1@2 0:1@2 0:1@2 | 0:1@5 0:1@2 0:1@2 0:1@2", { name: "Der Marsch", checkVolume: true }),
    available: [...SPIELEN, "setVolume", "repeat", "if", "isAccent"],
    starter: "",
    solution: py(
      "for _ in range(8):",
      "    if is_accent():",
      "        set_volume(5)",
      "    else:",
      "        set_volume(2)",
      "    play(0, 1)",
    ),
    hint: "Die Lautstärke muss vor dem Ton stehen, den sie betrifft.",
    tips: [
      "Welche Kästchen sind dick, welche dünn, und auf welchen Schlägen?",
      "Stelle bei jedem Schlag erst die Lautstärke ein, je nachdem, ob er betont ist, und spiele dann den Ton.",
      "Der Ton selbst steht hinter dem „wenn … dann … sonst“ in der Wiederholung, nicht in ihm.",
    ],
    check: {
      prompt: "Warum steht der Block „Ton spielen“ hinter dem „wenn … dann … sonst“?",
      answer: "Die Lautstärke muss schon eingestellt sein, wenn der Ton klingt.",
      distractors: [
        "Ein Ton darf nie in einem „wenn“ stehen, das ist verboten.",
        "Der Ton würde sonst bei jedem Schlag zweimal gespielt werden.",
      ],
      explanation:
        "Die Lautstärke gilt für alle Töne danach. Erst wird sie eingestellt, dann klingt der Ton. Stünde er davor, hätte er noch die alte Lautstärke.",
      misconception: "Die Reihenfolge von Lautstärke und Ton ist egal",
    },
    maxBlocks: 6,
    requirements: { types: ["if"] },
  },
  {
    id: "musik-walzer",
    title: "Der Walzer",
    subtitle: "Drei Schläge im Takt",
    description:
      "Ein Walzer hat 3 Schläge im Takt. Trommle 12-mal, jeder Ton dauert 1 Schlag: auf dem ersten Schlag jedes Takts die große Trommel, auf den anderen beiden die kleine. „Schlag ist betont“ meldet wahr am Anfang jedes Takts, auch wenn der Takt nur 3 Schläge hat. Du kannst danach fragen oder den Takt fest nachbauen.",
    concept: "Takt mit 3 Schlägen: fragen oder fest nachbauen",
    difficulty: 3,
    setups: song("T:1 t:1 t:1 | T:1 t:1 t:1 | T:1 t:1 t:1 | T:1 t:1 t:1", { name: "Der Walzer", beatsPerBar: 3 }),
    available: [...SPIELEN, "drum", "repeat", "if", "isAccent"],
    starter: "",
    solution: py(
      "for _ in range(12):",
      "    if is_accent():",
      '        drum("gross", 1)',
      "    else:",
      '        drum("klein", 1)',
    ),
    hint: "Wie viele Töne hat ein Takt? Das sagen dir die Taktstriche.",
    tips: [
      "Zähle die Töne zwischen zwei Taktstrichen. Welcher davon ist betont?",
      "Du kannst bei jedem Schlag fragen, ob er betont ist, oder einen Takt fest nachbauen und ihn wiederholen.",
      "Die Gesamtzahl der Trommeltöne ist 12: vier Takte mit je 3 Tönen.",
    ],
    check: {
      prompt: "Der Takt hat nur 3 Schläge. Wann ist „Schlag ist betont“ wahr?",
      answer: "Auf jedem dritten Trommelton, nämlich am Anfang jedes Takts.",
      distractors: [
        "Auf jedem vierten Trommelton, wie bei jedem Takt.",
        "Nur beim allerersten Trommelton des Stücks.",
      ],
      explanation:
        "Der Sensor kennt die Zahl der Schläge im Takt. Beim Walzer beginnt alle 3 Schläge ein neuer Takt, dann ist er wahr.",
      misconception: "Ein Takt hat immer 4 Schläge",
    },
    maxBlocks: 8,
    requirements: { types: ["repeat"] },
  },

  // ------------------------------------------------------------------ Gartenkapitel 7
  {
    id: "musik-notenkarte",
    title: "Die Notenkarte",
    subtitle: "Spielen, solange noch Noten da sind",
    description:
      "Spiele alle Noten der Notenkarte nacheinander, ohne sie zu zählen. Nimm „solange“: „Karte hat noch Noten“ meldet wahr, solange noch Noten auf der Karte liegen, und „nächste Note der Karte spielen“ nimmt die nächste. Dein Programm wird auch mit anderen Karten geprüft.",
    concept: "Bedingte Wiederholung: solange noch etwas da ist",
    difficulty: 2,
    setups: [
      { melody: HOT, card: HOT, name: "Ein altes Kinderlied" },
      { melody: "0:1 2:1 4:2", card: "0:1 2:1 4:2", name: "Kurze Karte" },
      { melody: "0:1 r:1 2:1 4:1 | 5:2 4:1 2:1 | 0:2", card: "0:1 r:1 2:1 4:1 | 5:2 4:1 2:1 | 0:2", name: "Karte mit Pause" },
    ],
    available: [...SPIELEN, "playCard", "cardHasNotes", "while"],
    starter: "",
    solution: py("while card_has_notes():", "    play_card()"),
    hint: "Die Schleife prüft vor jedem Durchlauf, ob noch eine Note auf der Karte liegt.",
    tips: [
      "Wie oft musst du eine Note von der Karte spielen? Weißt du es vorher?",
      "Du musst die Zahl nicht kennen: Die Wiederholung „solange“ fragt immer wieder, ob noch Noten da sind.",
      "Als Bedingung nimmst du „Karte hat noch Noten“. In der Schleife steht nur der Block, der die nächste Note spielt.",
    ],
    check: {
      prompt: "Wann hört „solange Karte hat noch Noten“ auf?",
      answer: "Wenn keine Note mehr auf der Karte liegt.",
      distractors: ["Nach der ersten Note, denn „solange“ läuft nur einmal.", "Am nächsten Taktstrich, denn dort beginnt ein neuer Takt."],
      explanation:
        "Die „solange“-Schleife prüft ihre Bedingung vor jedem Durchlauf. Sie läuft, bis die Bedingung falsch wird: Dann ist die Karte leer.",
      misconception: "Eine solange-Schleife läuft immer genau so oft wie ein fester Wert",
    },
    maxBlocks: 3,
    requirements: { types: ["while"], authoredCases: true },
  },
  {
    id: "musik-bis-zum-taktstrich",
    version: 2,
    title: "Bis zum Taktstrich",
    subtitle: "Den Takt auffüllen",
    description:
      "Die Spieluhr hat schon einen Ton gespielt (das c, es liegt auf der Rolle) und steht mitten im Takt. Der Taktstrich ist die senkrechte Linie zwischen zwei Takten. Fülle den Rest des Takts mit der kleinen Trommel, jeder Ton dauert 1 Schlag. „Schlag ist unbetont“ ist wahr, solange die Spieluhr mitten im Takt steht, und falsch am Taktstrich. Du darfst höchstens 2 Blöcke benutzen.",
    concept: "Bedingte Wiederholung: bis eine Stelle erreicht ist",
    difficulty: 2,
    setups: song("t:1 t:1 t:1", { name: "Bis zum Taktstrich", given: "0:1" }),
    available: [...SPIELEN, "drum", "while", "repeat", "isUnaccented"],
    starter: "",
    solution: py("while is_unaccented():", '    drum("klein", 1)'),
    hint: "Die Spieluhr weiß selbst, wann der Takt voll ist.",
    tips: [
      "Wo steht die Spieluhr jetzt, und wie viele Schläge fehlen bis zum Taktstrich?",
      "Du kannst die Schläge zählen oder die Spieluhr fragen. Fragen klappt auch, wenn sie woanders stünde.",
      "Wiederhole „Trommel schlagen“, solange der Schlag unbetont ist. Die Bedingung steht im Block „solange“.",
    ],
    check: {
      prompt: "Warum nimmst du „Schlag ist unbetont“ und nicht „Schlag ist betont“?",
      answer: "Die Schleife soll laufen, solange der Takt noch nicht voll ist.",
      distractors: [
        "„solange“ läuft, bis die Bedingung wahr wird.",
        "Die Bedingung „betont“ ist in einer Schleife nicht erlaubt.",
      ],
      explanation:
        "„solange“ läuft, solange seine Bedingung wahr ist. Am Taktstrich soll die Schleife aufhören. Dort ist „Schlag ist unbetont“ falsch.",
      misconception: "Die solange-Bedingung beschreibt das Ende, nicht das Weiterlaufen",
    },
    maxBlocks: 2,
  },
  {
    id: "musik-karte-und-schlussschlag",
    title: "Karte und Schlusstrommel",
    subtitle: "Was nach der Schleife kommt",
    description:
      "Spiele alle Noten der Notenkarte nacheinander. Beende das Stück danach mit der großen Trommel (Dauer 1). Die Trommel gehört nicht in die Wiederholung, sondern kommt erst, wenn die Karte leer ist. Nimm „solange“ und „Karte hat noch Noten“.",
    concept: "Bedingte Wiederholung, danach ein Abschluss",
    difficulty: 2,
    setups: [
      { melody: "0:1 0:1 4:1 4:1 | 5:1 5:1 4:2 | T:1", card: "0:1 0:1 4:1 4:1 | 5:1 5:1 4:2", name: "Morgen kommt der Weihnachtsmann" },
      { melody: "0:1 2:1 T:1", card: "0:1 2:1", name: "Kurze Karte" },
      { melody: "0:1 4:1 5:1 4:1 | 2:1 1:1 0:2 | T:1", card: "0:1 4:1 5:1 4:1 | 2:1 1:1 0:2", name: "Lange Karte" },
    ],
    available: [...SPIELEN, "playCard", "cardHasNotes", "while", "drum"],
    starter: "",
    solution: py("while card_has_notes():", "    play_card()", 'drum("gross", 1)'),
    hint: "Was in der Schleife steht, läuft jedes Mal. Der Schlussschlag soll nur einmal kommen.",
    tips: [
      "Was klingt als Letztes auf der Rolle, und wie oft kommt es vor?",
      "Ein Block hinter der Schleife läuft erst, wenn die Schleife fertig ist.",
      "Setze den Block „Trommel schlagen“ unter die Schleife, nicht in sie hinein.",
    ],
    check: {
      prompt: "Wann läuft der Block, der hinter der „solange“-Schleife steht?",
      answer: "Genau einmal, nachdem die Schleife zu Ende ist.",
      distractors: ["Bei jedem Durchlauf der Schleife, so wie ihre Blöcke.", "Gar nicht, denn nach einer Schleife geht es nicht weiter."],
      explanation:
        "Das Programm führt die Schleife aus, bis ihre Bedingung falsch ist, und macht dann mit dem nächsten Block darunter weiter.",
      misconception: "Blöcke hinter einer Schleife werden mitwiederholt",
    },
    maxBlocks: 4,
    requirements: { types: ["while"], authoredCases: true },
  },

  // ------------------------------------------------------------------ Gartenkapitel 8
  {
    id: "musik-crescendo",
    title: "Immer lauter",
    subtitle: "Eine Variable merkt die Lautstärke",
    description:
      "Spiele den Ton c (Zahl 0) fünfmal, jeder Ton dauert 1 Schlag. Der erste Ton hat Lautstärke 1, jeder weitere ist eine Stufe lauter, der letzte hat Lautstärke 5. Merke dir die Lautstärke in einer Variablen und setze sie schon vor der Wiederholung auf 1. (Eine Variable ist ein Platz mit Namen, an dem das Programm eine Zahl merkt.)",
    concept: "Variable: ein Wert, der sich ändert",
    difficulty: 3,
    setups: song("0:1@1 0:1@2 0:1@3 0:1@4 0:1@5", { name: "Immer lauter", checkVolume: true }),
    available: [...SPIELEN, "setVolume", "repeat", "set", "change", "math"],
    starter: "",
    solution: py("stufe = 1", "for _ in range(5):", "    set_volume(stufe)", "    play(0, 1)", "    stufe += 1"),
    hint: "Bei jedem Durchlauf wird die Lautstärke eine Stufe größer.",
    tips: [
      "Um wie viel unterscheidet sich die Lautstärke zweier Töne nebeneinander?",
      "Eine Variable kann die Lautstärke merken. Nach jedem Ton ändere sie um den Unterschied.",
      "Setze die Variable vor der Wiederholung auf 1. In der Wiederholung stellst du die Lautstärke ein, spielst den Ton und änderst die Variable.",
    ],
    check: {
      prompt: "Warum setzt du die Variable vor der Wiederholung und nicht in ihr?",
      answer: "Sonst würde sie bei jedem Durchlauf wieder auf 1 springen.",
      distractors: [
        "Eine Variable darf nicht in einer Wiederholung gesetzt werden.",
        "Sonst bleibt sie bei 0, und dann sind alle Töne stumm."
      ],
      explanation:
        "Der Anfangswert gilt nur einmal. Stünde „setze auf 1“ in der Wiederholung, würde jeder Ton wieder mit Lautstärke 1 beginnen.",
      misconception: "Der Anfangswert gehört in die Wiederholung",
    },
    maxBlocks: 6,
    requirements: { types: ["set"], tragend: ["change"] },
  },
  {
    id: "musik-schlag-drei-still",
    version: 2,
    title: "Schlag drei bleibt still",
    subtitle: "Den Schlag mit einer Zahl vergleichen",
    description:
      "Spiele zwei Takte (8 Schläge) mit dem Ton c (Zahl 0), jeder Ton dauert 1 Schlag. Auf dem 3. Schlag jedes Takts ist stattdessen eine Pause von 1 Schlag. „Schlag im Takt“ sagt dir die Nummer des Schlags, an dem die Spieluhr steht. Vergleiche sie mit der Zahl 3. Du darfst höchstens 5 Blöcke benutzen.",
    concept: "Vergleichen: eine Zahl mit einer Zahl",
    difficulty: 3,
    setups: song("0:1 0:1 r:1 0:1 | 0:1 0:1 r:1 0:1", { name: "Schlag drei bleibt still" }),
    available: [...SPIELEN, "repeat", "if", "beat", "logic"],
    starter: "",
    solution: py("for _ in range(8):", "    if beat() == 3:", "        rest(1)", "    else:", "        play(0, 1)"),
    hint: "Der Block „Schlag im Takt“ ist eine Zahl, die du mit 3 vergleichst.",
    tips: [
      "Auf welchem Schlag liegt die Lücke, und wie oft kommt sie vor?",
      "Frage bei jedem Schlag, ob die Nummer des Schlags 3 ist. Dann ist Pause, sonst klingt der Ton.",
      "Der Vergleich „=“ steht in der Bedingung von „wenn … dann … sonst“. Links steht „Schlag im Takt“, rechts die Zahl 3.",
    ],
    check: {
      prompt: "Welche Bedingung stimmt, wenn die Spieluhr auf dem dritten Schlag steht?",
      answer: "„Schlag im Takt“ ist gleich 3.",
      distractors: ["„Schlag im Takt“ ist größer als 3.", "„Schlag ist betont“ ist wahr."],
      explanation:
        "Mit „=“ vergleichst du die Nummer des Schlags mit 3. „betont“ gilt nur auf dem ersten Schlag, und „größer als 3“ erst ab Schlag 4.",
      misconception: "Der dritte Schlag lässt sich mit „betont“ fragen",
    },
    maxBlocks: 5,
    requirements: { types: ["if", "logic"] },
  },
  {
    id: "musik-tonleiter-hinunter",
    title: "Die Tonleiter hinunter",
    subtitle: "Eine Variable zählt rückwärts",
    description:
      "Spiele die Tonleiter vom hohen c (Zahl 7) hinunter bis zum c (Zahl 0): acht Töne, jeder dauert 1 Schlag. Du darfst höchstens 5 Blöcke benutzen. Merke dir den Ton in einer Variablen (ein Platz mit Namen, an dem das Programm eine Zahl merkt).",
    concept: "Variable: ein Wert wird kleiner",
    difficulty: 3,
    setups: song("7:1 6:1 5:1 4:1 | 3:1 2:1 1:1 0:1", { name: "Die Tonleiter hinunter" }),
    available: [...SPIELEN, "repeat", "set", "change", "math"],
    starter: "",
    solution: py("ton = 7", "for _ in range(8):", "    play(ton, 1)", "    ton -= 1"),
    hint: "Welcher Wert ändert sich bei jedem Ton, und um wie viel?",
    tips: [
      "Um wie viele Zeilen fällt jedes Kästchen gegenüber dem davor?",
      "Eine Variable kann den Ton merken. Nach jedem Ton änderst du sie um den Unterschied.",
      "Setze die Variable vor der Wiederholung auf den ersten Ton. In der Wiederholung spielst du sie und änderst sie danach.",
    ],
    check: {
      prompt: "Die Variable steht auf 5. Du änderst sie um −1. Welcher Ton kommt danach?",
      answer: "4, denn 5 plus −1 sind 4.",
      distractors: ["1, denn die Zahl 1 ersetzt die 5.", "6, denn die Änderung geht nach oben."],
      explanation:
        "„ändere … um −1“ rechnet den alten Wert plus −1 und merkt das Ergebnis. Aus 5 wird 4; die Variable zählt rückwärts.",
      misconception: "„ändere um −1“ setzt die Variable auf 1",
    },
    maxBlocks: 5,
    requirements: { types: ["set"], tragend: ["change"] },
  },
  {
    id: "musik-jeder-dritte",
    title: "Jeder dritte Ton ist laut",
    subtitle: "Mit dem Rest beim Teilen zählen",
    description:
      "Spiele 12-mal den Ton c (Zahl 0): Jeder dritte ist laut (Lautstärke 5), die anderen sind leise (2). Zähle die Töne in einer Variablen mit, beginnend bei 1. „Rest“ sagt, was beim Teilen übrig bleibt (7 Rest 3 ist 1, 9 Rest 3 ist 0): Unter „Rechnen“ stellst du im Rechenblock statt „+“ das Wort „Rest“ ein (in Python %). Du darfst höchstens 7 Blöcke benutzen.",
    concept: "Rest beim Teilen: jedes dritte Mal",
    difficulty: 4,
    setups: song("0:1@2 0:1@2 0:1@5 0:1@2 | 0:1@2 0:1@5 0:1@2 0:1@2 | 0:1@5 0:1@2 0:1@2 0:1@5", {
      name: "Jeder dritte Ton",
      checkVolume: true,
    }),
    available: [...SPIELEN, "setVolume", "repeat", "if", "set", "change", "logic", "math"],
    starter: "",
    solution: py(
      "nummer = 1",
      "for _ in range(12):",
      "    if nummer % 3 == 0:",
      "        set_volume(5)",
      "    else:",
      "        set_volume(2)",
      "    play(0, 1)",
      "    nummer += 1",
    ),
    hint: "Ob ein Ton laut ist, hängt von seiner Nummer ab, nicht von seinem Platz im Takt.",
    tips: [
      "Welche Nummern haben die lauten Töne, und was ist bei ihnen gleich?",
      "Teile die Nummer des Tons durch 3 und frage nach dem Rest: Im Rechenblock wählst du „Rest“ statt „+“. Danach stellst du die Lautstärke ein und spielst.",
      "Setze die Variable vor der Wiederholung auf 1. Frage in der Wiederholung, ob „Nummer Rest 3“ gleich 0 ist, und zähle nach dem Ton um 1 weiter.",
    ],
    check: {
      prompt: "Die Variable steht auf 8. Was ergibt „8 Rest 3“?",
      answer: "2, denn nach zwei Dreiern bleiben 2 übrig.",
      distractors: ["0, denn 8 gehört zur Dreierreihe.", "3, denn geteilt wird durch die 3."],
      explanation:
        "8 sind zwei Dreier und noch 2. Diese 2 ist der Rest. Nur bei 3, 6, 9 und 12 bleibt nichts übrig, dort ist der Ton laut.",
      misconception: "Der Rest ist die Zahl, durch die geteilt wird",
    },
    maxBlocks: 7,
    requirements: { types: ["if", "math"], tragend: ["if", "change"] },
  },
] satisfies WorldTaskSpec[]);
