import { worldTasks } from "./worldTasks.ts";
import { funkSetup } from "./rakete.ts";
import { revise, stelleOperation, textTools, variable } from "./raketeTasksGemeinsam.ts";

/** Brute Force probiert 25 Schlüssel; auch die einfachste Doppelschleife mit „stelle“ soll durchlaufen. */
const BRUTE_STEPS = 12000;
/** Zählertabelle auf dem umständlichsten Weg: je Buchstabe den ganzen Funkspruch mit „stelle“ durchgehen. */
const COUNT_STEPS = 40000;

/**
 * Kapitel „Geheime Funksprüche“ (EP): Kryptologie mit Caesar (ver- und entschlüsseln, Brute Force,
 * Häufigkeitsanalyse), Schlüsselraum und Vigenère. Die Operation „stelle“ ist als Werkzeug vorgegeben.
 */
const kryptoTasks = worldTasks("rakete", "welt-rakete-krypto", [
  {
    id: "krypto-buchstabe-verschieben",
    title: "Ein Buchstabe, verschoben",
    subtitle: "Caesar mit Modulo",
    description:
      "Der Caesar-Code verschiebt jeden Buchstaben im Alphabet um eine feste Zahl, den Schlüssel. Mit Schlüssel 3 wird aus A ein D, und nach dem Z geht es wieder bei A weiter. Die Station funkt dir zuerst den Schlüssel, dann einen einzelnen Buchstaben. Verschlüssele ihn und sende den neuen Buchstaben. Deine Operation „stelle“ ist schon vorgegeben.",
    concept: "Verschiebung im Alphabet mit Modulo 26",
    difficulty: 1,
    setups: [
      funkSetup("shiftLetter", "H", 3),
      funkSetup("shiftLetter", "X", 5),
      funkSetup("shiftLetter", "Z", 1),
      funkSetup("shiftLetter", "A", 25),
      funkSetup("shiftLetter", "N", 13),
    ],
    caseNames: [
      "Schlüssel 3",
      "X mit Schlüssel 5: Umbruch hinter dem Z",
      "Z mit Schlüssel 1",
      "A mit dem größten Schlüssel 25",
      "N mit Schlüssel 13",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
    ],
    starter: stelleOperation + "\nschluessel = read()\nbuchstabe = read()\n",
    solution:
      stelleOperation +
      "\nschluessel = read()\nbuchstabe = read()\nneu = (stelle(buchstabe) + schluessel) % 26\nwrite(text_part(alphabet(), neu, neu + 1))\n",
    hint: "Verschieben heißt: Stelle im Alphabet plus Schlüssel. Was passiert, wenn das Ergebnis größer als 25 wird?",
    tips: [
      "Mit „stelle“ bekommst du die Stelle des Buchstabens im Alphabet (A ist 0). Zähle den Schlüssel dazu.",
      "Hinter dem Z (Stelle 25) beginnt das Alphabet von vorn. Die Rechnung dafür heißt „Rest bei Division durch 26“ (%).",
      "Rechne neu = (stelle(buchstabe) + schluessel) % 26 und hole den Buchstaben an dieser Stelle mit „in … von … bis vor …“ aus dem Alphabet.",
    ],
    check: {
      prompt: "Was liefert (23 + 5) % 26, also X (Stelle 23) mit Schlüssel 5?",
      answer: "2, also das C: Hinter dem Z geht es bei A weiter.",
      distractors: [
        "28, also kein Buchstabe: Hinter dem Z endet das Alphabet.",
        "3, also das D: Hinter dem Z zählt man ab 1 weiter.",
      ],
      explanation:
        "23 + 5 ist 28. Modulo 26 bleibt der Rest 2, und die Stelle 2 ist das C. Das Alphabet ist ein Kreis, der Rest bringt Stellen zurück in den Bereich 0 bis 25.",
      misconception: "Das Alphabet hört bei Z auf",
    },
    requirements: { types: ["write"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "krypto-caesar-verschluesseln",
    title: "Funksprüche verschlüsseln",
    subtitle: "Caesar auf ganze Texte",
    description:
      "Jetzt sendest du ganze Funksprüche geheim. Die Station funkt zuerst den Schlüssel, dann den Klartext. Verschiebe jeden Buchstaben um den Schlüssel, Leerzeichen bleiben unverändert, und sende den Geheimtext einmal mit „gib … aus“.",
    concept: "Caesar verschlüsseln",
    difficulty: 2,
    setups: [
      funkSetup("encrypt", "MOND IN SICHT", 3),
      funkSetup("encrypt", "XYZ ABC", 3),
      funkSetup("encrypt", "ZAHN", 1),
      funkSetup("encrypt", "ABC XYZ", 25),
    ],
    caseNames: [
      "Schlüssel 3",
      "Schlüssel 3, Umbruch hinter dem Z",
      "Schlüssel 1: Z rutscht auf A",
      "Schlüssel 25 und Leerzeichen",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
    ],
    starter: stelleOperation + "\nschluessel = read()\nklar = read()\n",
    solution:
      stelleOperation +
      '\nschluessel = read()\nklar = read()\ngeheim = ""\nfor i in range(length(klar)):\n    zeichen = text_part(klar, i, i + 1)\n    if zeichen == " ":\n        geheim = geheim + " "\n    else:\n        neu = (stelle(zeichen) + schluessel) % 26\n        geheim = geheim + text_part(alphabet(), neu, neu + 1)\nwrite(geheim)\n',
    hint: "Du kannst den Buchstaben aus der letzten Aufgabe für jedes Zeichen des Textes wiederholen. Was ist mit den Leerzeichen?",
    tips: [
      "Gehe alle Stellen des Klartextes durch und baue den Geheimtext Zeichen für Zeichen in einer Variablen auf.",
      "Ein Leerzeichen hat keine Stelle im Alphabet. Hänge es unverändert an den Geheimtext an.",
      "Für jeden Buchstaben: neu = (stelle(zeichen) + schluessel) % 26, dann den Buchstaben an Stelle neu anhängen. Sende nach der Schleife.",
    ],
    check: {
      prompt: "Warum steht „% 26“ in der Rechnung zum Verschlüsseln?",
      answer: "Es bringt Stellen hinter dem Z zurück an den Anfang.",
      distractors: [
        "Es sorgt dafür, dass der Schlüssel höchstens 26 sein darf.",
        "Es teilt den Text in Blöcke aus je 26 Zeichen.",
      ],
      explanation:
        "Ohne den Rest wäre die Stelle bei großen Schlüsseln größer als 25 und der Buchstabe nicht mehr im Alphabet. Der Rest wickelt die Stelle auf den Bereich 0 bis 25.",
      misconception: "Modulo begrenzt den Schlüssel",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-caesar-entschluesseln",
    title: "Caesar mit bekanntem Schlüssel",
    subtitle: "Verschieben mit Modulo",
    description:
      "Die Station verschlüsselt ihre Funksprüche mit dem Caesar-Code: Jeder Buchstabe ist im Alphabet um den Schlüssel nach vorn verschoben, nach dem Z geht es wieder bei A weiter. Leerzeichen bleiben. Zuerst funkt sie den Schlüssel, dann den geheimen Text. Entschlüssele ihn und gib den Klartext aus. Deine Operation „stelle“ ist schon vorgegeben.",
    concept: "Substitution mit Modulo",
    difficulty: 3,
    setups: [
      funkSetup("caesar", "MOND IN SICHT", 3),
      funkSetup("caesar", "LANDUNG ERFOLGT", 17),
      funkSetup("caesar", "TANK IST VOLL", 8),
      funkSetup("caesar", "ZAHN", 1),
      funkSetup("caesar", "ABC XYZ", 25),
    ],
    caseNames: [
      "Schlüssel 3",
      "Schlüssel 17, Umbruch am Alphabetanfang",
      "Schlüssel 8",
      "Schlüssel 1: A rutscht auf Z",
      "Schlüssel 25 und Leerzeichen",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
    ],
    starter: stelleOperation + "\nschluessel = read()\ngeheim = read()\n",
    solution:
      stelleOperation +
      '\nschluessel = read()\ngeheim = read()\nklar = ""\nfor i in range(length(geheim)):\n    zeichen = text_part(geheim, i, i + 1)\n    if zeichen == " ":\n        klar = klar + " "\n    else:\n        neu = (stelle(zeichen) - schluessel) % 26\n        klar = klar + text_part(alphabet(), neu, neu + 1)\nwrite(klar)\n',
    hint: "In welche Richtung wandert jeder Buchstabe beim Entschlüsseln? Und was ist an den ersten Buchstaben des Alphabets besonders?",
    tips: [
      "Zum Entschlüsseln gehst du im Alphabet um den Schlüssel zurück: Stelle des Buchstabens minus Schlüssel.",
      "Vor dem A kommt wieder das Z: Du brauchst eine Rechnung, die Stellen unter 0 ans Ende des Alphabets setzt.",
      "Rechne neu = (stelle(zeichen) − schluessel) % 26 und hole den Buchstaben mit „in … von … bis vor …“ aus dem Alphabet. Leerzeichen kopierst du unverändert.",
    ],
    check: {
      prompt:
        "Der Buchstabe B (Stelle 1) wird mit Schlüssel 3 entschlüsselt. Was liefert (1 − 3) % 26?",
      answer:
        "24, also das Y: Hinter dem A geht es rückwärts wieder beim Z weiter.",
      distractors: [
        "−2, also kein Buchstabe: Der Rest bleibt negativ und fällt aus dem Alphabet.",
        "2, also das C: Modulo wirft das Vorzeichen weg und rechnet mit dem Betrag.",
      ],
      explanation:
        "Das Alphabet ist ein Kreis. Modulo 26 wickelt Stellen unter 0 (und über 25) wieder in den Bereich der 26 Buchstaben. Hier gilt der mathematische Rest, der nie negativ ist.",
      misconception: "Das Alphabet hört bei A und Z auf",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "krypto-brute-force",
    title: "Alle Schlüssel durchprobieren",
    subtitle: "Brute Force gegen Caesar",
    description:
      "Ein kurzes Wort kommt Caesar-verschlüsselt an, ohne Schlüssel. Du weißt nur: Es gibt 25 mögliche Schlüssel. Probiere alle aus: Entschlüssele das Wort mit jedem Schlüssel von 1 bis 25 und sende die 25 Ergebnisse nacheinander, den Schlüssel 1 zuerst. Deine Operation „stelle“ ist schon vorgegeben.",
    concept: "Brute Force: alle Schlüssel durchprobieren",
    difficulty: 4,
    setups: [
      funkSetup("brute", "MOND", 7),
      funkSetup("brute", "ORION", 1),
      funkSetup("brute", "VEGA", 25),
      funkSetup("brute", "LUNA", 13),
    ],
    caseNames: [
      "Wort mit Schlüssel 7",
      "Schlüssel 1",
      "Schlüssel 25",
      "Schlüssel 13",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
    ],
    stepLimit: BRUTE_STEPS,
    starter: stelleOperation + "\ngeheim = read()\n",
    solution:
      stelleOperation +
      '\ngeheim = read()\nfor schluessel in range(1, 26):\n    klar = ""\n    for i in range(length(geheim)):\n        neu = (stelle(text_part(geheim, i, i + 1)) - schluessel) % 26\n        klar = klar + text_part(alphabet(), neu, neu + 1)\n    write(klar)\n',
    hint: "Eine Schleife über die 25 Schlüssel enthält eine Schleife über die Buchstaben. Was entsteht pro Schlüssel?",
    tips: [
      "Die äußere Schleife läuft über die Schlüssel 1 bis 25. Für jeden Schlüssel entsteht ein Kandidat, den du sendest.",
      "Für jeden Schlüssel entschlüsselst du das ganze Wort wie in der Aufgabe davor und baust den Kandidaten in einer Variablen auf. Sende ihn, bevor der nächste Schlüssel drankommt.",
      "Äußere Schleife: schluessel von 1 bis 25. Darin: leeren Text anlegen, für jeden Buchstaben (stelle − schluessel) % 26 rechnen und anhängen, danach den Kandidaten senden.",
    ],
    check: {
      prompt:
        "Wie viele Schlüssel muss ein Angreifer bei einem Caesar-Code höchstens ausprobieren?",
      answer: "25, denn der Schlüssel 0 verändert den Text nicht.",
      distractors: [
        "26, denn jeder Buchstabe des Alphabets ist ein Schlüssel.",
        "Beliebig viele, denn auch Schlüssel über 26 gelten.",
      ],
      explanation:
        "Nach 26 Schritten ist man wieder am Anfang: Die Schlüssel 26, 27, … wirken wie 0, 1, … Es bleiben 25 wirksame Schlüssel, die ein Computer in Sekundenbruchteilen prüft.",
      misconception: "Ein Caesar-Code hat 26 oder unendlich viele Schlüssel",
    },
    requirements: {
      types: ["for", "write"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "funk-caesar-knacken",
    title: "Den Schlüssel finden",
    subtitle: "Häufigkeitsanalyse mit einer Zählertabelle",
    description:
      "Diesmal fehlt der Schlüssel. Ein Caesar-verschlüsselter Funkspruch kommt ohne Leerzeichen an. Im Deutschen ist E der häufigste Buchstabe; nach dem Verschieben steht dafür ein anderer. Lege eine Liste mit 26 Zählern an (Stelle 0 ist das A) und zähle damit die Buchstaben. Berechne aus der Stelle des größten Zählers den Schlüssel und gib ihn aus.",
    concept: "Häufigkeitstabelle: Liste mit einem Zähler je Buchstabe",
    difficulty: 4,
    setups: [
      funkSetup("crack", "SENDEZEITENDE", 23),
      funkSetup("crack", "DREIMELDUNGEN", 24),
      funkSetup("crack", "KEINEFEINDE", 22),
      funkSetup("crack", "ZEITENDE", 25),
      funkSetup("crack", "KEINEFEINDE", 3),
    ],
    caseNames: [
      "Schlüssel 23, das E rutscht hinter das Z",
      "Schlüssel 24, das E rutscht hinter das Z",
      "Schlüssel 22, genau an der Grenze",
      "Schlüssel 25, größtmöglicher Schlüssel",
      "Kleiner Schlüssel 3, kein Überlauf",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
      "lists",
      "item",
      "append",
      "setItem",
    ],
    starter: stelleOperation + "\ngeheim = read()\nzaehler = []\n",
    solution:
      stelleOperation +
      '\ngeheim = read()\nzaehler = []\nfor i in range(26):\n    zaehler.append(0)\nfor i in range(length(geheim)):\n    s = stelle(text_part(geheim, i, i + 1))\n    zaehler[s] = zaehler[s] + 1\nbester = 0\nfor i in range(26):\n    if zaehler[i] > zaehler[bester]:\n        bester = i\nwrite((bester - stelle("E")) % 26)\n',
    hint: "Ein Zähler je Buchstabe: Die Stelle des Buchstabens im Alphabet ist zugleich der Index in der Liste.",
    tips: [
      "Lege zuerst 26 Zähler an, alle mit 0: eine Schleife, die 26-mal eine 0 an die Liste hängt. Dann geht es durch den Funkspruch.",
      "Für jedes Zeichen des Funkspruchs bestimmst du mit „stelle“ seine Stelle s und erhöhst den Zähler an dieser Stelle: zaehler[s] = zaehler[s] + 1.",
      'Suche danach die Stelle mit dem größten Zähler (merke dir den bisher besten Index). Der Schlüssel ist der Abstand vom E: (bester − stelle("E")) % 26.',
    ],
    check: {
      prompt: "Warum verrät der häufigste Buchstabe den Schlüssel?",
      answer:
        "Weil jeder Buchstabe gleich verschoben wird: Das E wird immer zum selben Buchstaben.",
      distractors: [
        "Weil der Schlüssel als häufigster Buchstabe im Funkspruch versteckt mitgesendet wird.",
        "Weil der häufigste Buchstabe nach dem Verschieben immer ein A sein muss.",
      ],
      explanation:
        "Die Verschiebung ändert Häufigkeiten nicht, sie benennt nur die Buchstaben um. Der Abstand zwischen E und dem neuen häufigsten Buchstaben ist der Schlüssel.",
      misconception: "Ohne Schlüssel lässt sich ein Caesar-Code nicht lösen",
    },
    // Die Zählertabelle selbst prüft das Weltziel (egal ob mit append oder an fertiger Liste gezählt).
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
    stepLimit: COUNT_STEPS,
  },
  {
    id: "krypto-vigenere-verschluesseln",
    title: "Vigenère: das Schlüsselwort",
    subtitle: "Jeder Buchstabe eine andere Verschiebung",
    description:
      "Beim Caesar-Code wird jeder Buchstabe gleich verschoben. Beim Vigenère-Code bestimmt ein Schlüsselwort die Verschiebungen: Der 1. Buchstabe geht um die Stelle des 1. Schlüsselbuchstabens weiter, der 2. um die des 2. usw., nach dem letzten beginnt das Wort von vorn. Mit BC wird aus AAAA also BCBC. Die Station funkt Schlüsselwort und Klartext (ohne Leerzeichen). Sende den Geheimtext.",
    concept: "Vigenère verschlüsseln: Schlüsselwort mit Modulo",
    difficulty: 5,
    setups: [
      funkSetup("vigenere", "RAKETE", undefined, true, "MOND"),
      funkSetup("vigenere", "AAAA", undefined, true, "BC"),
      funkSetup("vigenere", "ORBIT", undefined, true, "D"),
      funkSetup("vigenere", "KOMET", undefined, true, "ZEUS"),
    ],
    caseNames: [
      "Schlüsselwort kürzer als der Text",
      "Schlüsselwort BC: zwei Verschiebungen im Wechsel",
      "Schlüsselwort aus einem Buchstaben, wie Caesar",
      "Schlüsselwort ist länger als der Text",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
    ],
    starter: stelleOperation + "\nschluesselwort = read()\nklar = read()\n",
    solution:
      stelleOperation +
      '\nschluesselwort = read()\nklar = read()\ngeheim = ""\nfor i in range(length(klar)):\n    k = i % length(schluesselwort)\n    verschiebung = stelle(text_part(schluesselwort, k, k + 1))\n    neu = (stelle(text_part(klar, i, i + 1)) + verschiebung) % 26\n    geheim = geheim + text_part(alphabet(), neu, neu + 1)\nwrite(geheim)\n',
    hint: "Welcher Schlüsselbuchstabe gehört zur Stelle i des Klartextes, wenn das Schlüsselwort kürzer ist?",
    tips: [
      "Jeder Klartextbuchstabe wird wie beim Caesar-Code verschoben, aber die Verschiebung kommt aus dem Schlüsselwort.",
      "Zu Stelle i gehört der Schlüsselbuchstabe an der Stelle „i % Länge des Schlüsselworts“. So beginnt das Wort nach seinem Ende von vorn.",
      "In der Schleife: k = i % Länge, die Verschiebung ist die Stelle des Schlüsselbuchstabens k, dann wie beim Caesar-Code (Stelle + Verschiebung) % 26.",
    ],
    check: {
      prompt: "Warum ist Vigenère schwerer zu knacken als Caesar?",
      answer:
        "Derselbe Klartextbuchstabe wird je nach Stelle unterschiedlich verschlüsselt.",
      distractors: [
        "Beim Vigenère-Code besteht das Alphabet aus mehr Buchstaben als beim Caesar-Code.",
        "Der Vigenère-Code verschlüsselt jeden Text zweimal hintereinander mit demselben Schlüssel.",
      ],
      explanation:
        "Beim Caesar-Code wird aus einem Buchstaben immer derselbe Geheimbuchstabe. Das verrät die Häufigkeiten. Beim Vigenère-Code ändert sich die Verschiebung von Stelle zu Stelle, das verwischt sie.",
      misconception: "Vigenère ist nur ein längerer Caesar-Code",
    },
    requirements: { types: ["for"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "krypto-schluesselraum",
    title: "Wie viele Schlüssel gibt es?",
    subtitle: "Der Schlüsselraum wächst mit der Länge",
    description:
      "Wie sicher ist ein Schlüsselwort? Ein Angreifer muss im schlimmsten Fall alle Wörter gleicher Länge aus den Buchstaben A bis Z ausprobieren. Die Station funkt ein Schlüsselwort. Berechne, wie viele verschiedene Schlüsselwörter dieser Länge es gibt, und sende die Zahl.",
    concept: "Schlüsselraum: Möglichkeiten multiplizieren",
    difficulty: 5,
    setups: [
      funkSetup("keyspace", "MOND"),
      funkSetup("keyspace", "A", undefined),
      funkSetup("keyspace", "AB", undefined),
      funkSetup("keyspace", "PLANET", undefined),
    ],
    caseNames: [
      "Vier Buchstaben",
      "Ein Buchstabe",
      "Zwei Buchstaben",
      "Sechs Buchstaben",
    ],
    available: [...textTools, "for"],
    starter: "schluesselwort = read()\nmoeglich = 1\n",
    solution:
      "schluesselwort = read()\nmoeglich = 1\nfor i in range(length(schluesselwort)):\n    moeglich = moeglich * 26\nwrite(moeglich)\n",
    hint: "Für jede Stelle des Schlüsselworts gibt es dieselbe Zahl an Möglichkeiten. Wie kombinieren sie sich?",
    tips: [
      "Mit einem Buchstaben gibt es 26 Schlüsselwörter. Wie viele sind es mit zwei Buchstaben?",
      "Zu jedem Buchstaben an der ersten Stelle gibt es 26 Möglichkeiten für die zweite. Die Möglichkeiten werden also malgenommen.",
      "Beginne mit 1 und multipliziere in einer Zählschleife über die Länge des Schlüsselworts mit 26. Sende das Ergebnis nach der Schleife.",
    ],
    check: {
      prompt:
        "Warum ist ein Schlüsselwort mit 6 Buchstaben viel sicherer als eines mit 3?",
      answer: "Es gibt 26 · 26 · 26 mal so viele mögliche Schlüsselwörter.",
      distractors: [
        "Es gibt doppelt so viele mögliche Schlüsselwörter wie bei 3.",
        "Es gibt 3 · 26 mal so viele mögliche Schlüsselwörter wie bei 3.",
      ],
      explanation:
        "Mit jedem zusätzlichen Buchstaben wächst die Zahl der Schlüsselwörter um den Faktor 26. Drei weitere Buchstaben ergeben den Faktor 26 · 26 · 26, also mehr als 17 000.",
      misconception: "Der Schlüsselraum wächst nur linear mit der Länge",
    },
    requirements: { types: ["for"], tragend: ["change"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "krypto-vigenere-entschluesseln",
    title: "Vigenère entschlüsseln",
    subtitle: "Mit dem Schlüsselwort zurückrechnen",
    description:
      "Die Station sendet dir einen Vigenère-verschlüsselten Funkspruch (ohne Leerzeichen) und kennt dein Schlüsselwort. Zuerst kommt das Schlüsselwort, danach der Geheimtext. Gehe bei jedem Buchstaben um die Stelle des passenden Schlüsselbuchstabens zurück und sende den Klartext.",
    concept: "Vigenère entschlüsseln",
    difficulty: 5,
    role: "transfer",
    setups: [
      funkSetup("vigenereDecrypt", "RAKETE", undefined, true, "MOND"),
      funkSetup("vigenereDecrypt", "ZUG", undefined, true, "BC"),
      funkSetup("vigenereDecrypt", "ORBIT", undefined, true, "D"),
      funkSetup("vigenereDecrypt", "NOTRUF", undefined, true, "ZEUS"),
    ],
    caseNames: [
      "Schlüsselwort kürzer als der Text",
      "Schlüsselwort BC, Umbruch am Alphabetanfang",
      "Schlüsselwort aus einem Buchstaben",
      "Schlüsselwort kürzer, Z kommt vor",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
    ],
    starter: stelleOperation + "\nschluesselwort = read()\ngeheim = read()\n",
    solution:
      stelleOperation +
      '\nschluesselwort = read()\ngeheim = read()\nklar = ""\nfor i in range(length(geheim)):\n    k = i % length(schluesselwort)\n    verschiebung = stelle(text_part(schluesselwort, k, k + 1))\n    neu = (stelle(text_part(geheim, i, i + 1)) - verschiebung) % 26\n    klar = klar + text_part(alphabet(), neu, neu + 1)\nwrite(klar)\n',
    hint: "Entschlüsseln ist die Umkehrung des Verschlüsselns: Was muss an der Rechnung ausgetauscht werden?",
    tips: [
      "Die Zuordnung der Schlüsselbuchstaben bleibt gleich: Zu Stelle i gehört der Schlüsselbuchstabe an der Stelle „i % Länge“.",
      "Beim Entschlüsseln geht es im Alphabet zurück: Stelle des Geheimbuchstabens minus die Verschiebung.",
      "neu = (stelle(geheimbuchstabe) − verschiebung) % 26. Der Rest sorgt dafür, dass Stellen unter 0 hinten im Alphabet landen.",
    ],
    check: {
      prompt:
        "Beim Vigenère-Code wurde der Buchstabe V mit dem Schlüsselbuchstaben C verschlüsselt. Welcher Klartext ergibt sich?",
      answer: "T, denn C hat die Stelle 2 und es geht zwei Stellen zurück.",
      distractors: [
        "X, denn C hat die Stelle 2 und es geht zwei Stellen weiter.",
        "S, denn C ist der dritte Buchstabe und es geht drei zurück.",
      ],
      explanation:
        "V hat die Stelle 21, der Schlüsselbuchstabe C die Stelle 2. Beim Entschlüsseln rechnet man 21 − 2 = 19, und die Stelle 19 ist das T.",
      misconception:
        "Die Verschiebung zeigt beim Entschlüsseln in dieselbe Richtung",
    },
    requirements: { types: ["for"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "krypto-bekannter-klartext",
    title: "Klartext und Geheimtext",
    subtitle: "Den Schlüssel aus einem Buchstabenpaar lesen",
    description:
      "Ein Funker hat versehentlich denselben Spruch einmal im Klartext und einmal Caesar-verschlüsselt gesendet. Zuerst kommt der Klartext, dann der Geheimtext. Berechne den Schlüssel und sende ihn als Zahl. Ein einziges Buchstabenpaar genügt.",
    concept: "Bekannter Klartext: Schlüssel als Differenz mit Modulo",
    difficulty: 4,
    role: "transfer",
    setups: [
      funkSetup("known", "MOND IN SICHT", 9),
      funkSetup("known", "ZUG", 25),
      funkSetup("known", "ZUG", 1),
      funkSetup("known", "ANKUNFT", 12),
    ],
    caseNames: [
      "Schlüssel 9",
      "Schlüssel 25: Z wird zu Y",
      "Schlüssel 1: Z wird zu A",
      "Klartext beginnt mit A",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
    ],
    starter: stelleOperation + "\nklar = read()\ngeheim = read()\n",
    solution:
      stelleOperation +
      "\nklar = read()\ngeheim = read()\nwrite((stelle(text_part(geheim, 0, 1)) - stelle(text_part(klar, 0, 1))) % 26)\n",
    hint: "Um wie viele Stellen liegt der erste Geheimbuchstabe vom ersten Klartextbuchstaben entfernt?",
    tips: [
      "Der Schlüssel sagt, um wie viele Stellen jeder Buchstabe verschoben wurde. Das gilt auch für den ersten.",
      "Hole die ersten Buchstaben beider Texte und bestimme ihre Stellen mit „stelle“. Der Schlüssel ist der Abstand der Stellen.",
      "Rechne (Stelle des Geheimbuchstabens − Stelle des Klartextbuchstabens) % 26, damit auch Differenzen unter 0 stimmen.",
    ],
    check: {
      prompt:
        "Was haben alle Buchstabenpaare (Klartext, Geheimtext) eines Caesar-Codes gemeinsam?",
      answer: "Der Abstand der beiden Buchstaben im Alphabet ist immer gleich.",
      distractors: [
        "Der Klartextbuchstabe steht immer an derselben Stelle im Alphabet.",
        "Die Zahl der Buchstaben zwischen beiden ist immer genau 26.",
      ],
      explanation:
        "Jeder Buchstabe wird um denselben Schlüssel verschoben. Deshalb ist der Abstand bei jedem Paar derselbe, und ein Paar genügt, um den Schlüssel zu bestimmen.",
      misconception: "Für jeden Buchstaben braucht man einen eigenen Schlüssel",
    },
    requirements: { types: ["write"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "krypto-vollstaendiger-angriff",
    title: "Funkspruch abgefangen",
    subtitle: "Häufigkeitsanalyse bis zum Klartext",
    description:
      "Du fängst einen Caesar-verschlüsselten Funkspruch ab. Er ist kurz und hat keine Leerzeichen. Schlüssel und Klartext kennst du nicht. Im Deutschen ist E der häufigste Buchstabe, und dieser Funkspruch ist so gewählt, dass das E bei ihm vorn liegt. Finde den häufigsten Buchstaben des Funkspruchs, berechne daraus den Schlüssel und sende den entschlüsselten Klartext.",
    concept: "Häufigkeitsanalyse und Entschlüsselung verbinden",
    difficulty: 5,
    role: "challenge",
    setups: [
      funkSetup("crackFull", "MEERES", 23),
      funkSetup("crackFull", "FEDERN", 24),
      funkSetup("crackFull", "ERDE", 25),
      funkSetup("crackFull", "LEBEN", 22),
      funkSetup("crackFull", "HELDEN", 3),
    ],
    caseNames: [
      "Schlüssel 23, das E rutscht hinter das Z",
      "Schlüssel 24",
      "Schlüssel 25, größtmöglicher Schlüssel",
      "Schlüssel 22, genau an der Grenze",
      "Kleiner Schlüssel 3, kein Überlauf",
    ],
    available: [
      ...textTools,
      "alphabet",
      "for",
      "if",
      "logic",
      "define",
      "call",
      "return",
      "lists",
      "item",
      "append",
      "setItem",
    ],
    starter: stelleOperation + "\ngeheim = read()\nzaehler = []\n",
    solution:
      stelleOperation +
      '\ngeheim = read()\nzaehler = []\nfor i in range(26):\n    zaehler.append(0)\nfor i in range(length(geheim)):\n    s = stelle(text_part(geheim, i, i + 1))\n    zaehler[s] = zaehler[s] + 1\nbester = 0\nfor i in range(26):\n    if zaehler[i] > zaehler[bester]:\n        bester = i\nschluessel = (bester - stelle("E")) % 26\nklar = ""\nfor i in range(length(geheim)):\n    neu = (stelle(text_part(geheim, i, i + 1)) - schluessel) % 26\n    klar = klar + text_part(alphabet(), neu, neu + 1)\nwrite(klar)\n',
    hint: "Zwei Aufgaben stecken in einer: erst den Schlüssel aus den Häufigkeiten gewinnen, dann damit entschlüsseln.",
    tips: [
      "Den Schlüssel findest du wie in „Den Schlüssel finden“: Lege eine Zählerliste mit 26 Einträgen an, zähle jeden Buchstaben des Funkspruchs und suche den größten Zähler.",
      "Der Schlüssel ist der Abstand vom E zur Stelle des größten Zählers: (bester − stelle(„E“)) % 26.",
      "Danach entschlüsselst du jeden Buchstaben mit (Stelle − Schlüssel) % 26 und baust den Klartext in einer Variablen auf. Sende ihn erst am Ende.",
    ],
    check: {
      prompt:
        "Wann würde die Häufigkeitsanalyse bei einem sehr kurzen Text den Schlüssel verfehlen?",
      answer: "Wenn ein anderer Buchstabe ebenso oft oder öfter vorkommt.",
      distractors: [
        "Kurze Texte werden vom Caesar-Code gar nicht verschlüsselt.",
        "Das E kommt in kurzen Texten grundsätzlich nie vor.",
      ],
      explanation:
        "Die Regel „E ist am häufigsten“ gilt zuverlässig nur für lange Texte. Bei kurzen Texten entscheidet der Zufall. Dein Funkspruch ist so gewählt, dass das E vorn liegt, sonst würde der Schlüssel falsch.",
      misconception: "Die Häufigkeitsanalyse klappt bei jedem Text",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
    stepLimit: BRUTE_STEPS,
  },
]);

/**
 * Version 2: Welten mit mehr verschiedenen Antworten; beim Vigenère-Verschlüsseln kürzere Beschreibung.
 * Spruch und Schlüssel sind unbekannt, die Level reagieren also auf eine variable Welt.
 */
export const raketeKryptoTasks = variable(revise(kryptoTasks, {
  "krypto-buchstabe-verschieben": { version: 2 },
  "funk-caesar-knacken": { version: 2 },
  "krypto-vigenere-verschluesseln": { version: 2 },
  "krypto-schluesselraum": { version: 2 },
  "krypto-vigenere-entschluesseln": { version: 2 },
  "krypto-vollstaendiger-angriff": { version: 2 },
}));
