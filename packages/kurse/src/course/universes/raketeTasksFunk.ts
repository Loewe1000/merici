import { worldTasks } from "./worldTasks.ts";
import { funkSetup } from "./rakete.ts";
import { revise, stelleOperation, textTools, variable } from "./raketeTasksGemeinsam.ts";

/**
 * Kapitel „Der Funkraum“ (EP): Zeichenketten mit Index und Teilstring, Zählen, Umkehren und Suchen.
 * Die Rakete ist angedockt. Der Funkspruch kommt über read(), die Antwort geht mit write() raus;
 * Eingaben und erwartete Antwort werden aus dem Setup berechnet (siehe `funkSetup` in rakete.ts).
 */
const funkTasks = worldTasks("rakete", "welt-rakete-funk", [
  {
    id: "funk-erstes-zeichen",
    title: "Das erste Zeichen",
    subtitle: "Ein Zeichen über seine Stelle holen",
    description:
      "Im Funkraum knistert es: Ein Funkspruch kommt an. Die Station kennzeichnet jeden Spruch mit seinem ersten Zeichen. Lies ihn mit „nächste Eingabe“ (read) und sende sein erstes Zeichen mit „gib … aus“ (write). Gezählt wird ab 0.",
    concept: "Teilstring: ein Zeichen an einer Stelle",
    difficulty: 1,
    setups: [
      funkSetup("first", "ALLES IN ORDNUNG"),
      funkSetup("first", "SOS"),
      funkSetup("first", "TREFFEN AM MOND"),
    ],
    caseNames: ["Drei Wörter", "Ein kurzes Wort", "Mehrere Wörter"],
    available: ["read", "write", "set", "textPart"],
    starter: "spruch = read()\n",
    solution: "spruch = read()\nwrite(text_part(spruch, 0, 1))\n",
    hint: "Ein Block schneidet ein Stück aus einem Text. Wo beginnt und wo endet das erste Zeichen?",
    tips: [
      "Der Funkspruch kommt als Text an. Er muss zuerst in einer Variablen stehen, damit du mit ihm arbeiten kannst.",
      "Die Stellen eines Textes werden ab 0 gezählt. Mit „in … von … bis vor …“ holst du das Stück von Stelle a bis vor Stelle b.",
      "Das erste Zeichen reicht von Stelle 0 bis vor Stelle 1. Sende es mit „gib … aus“.",
    ],
    check: {
      prompt: "An welcher Stelle steht das erste Zeichen eines Textes?",
      answer: "An Stelle 0, denn die Zählung beginnt bei 0.",
      distractors: [
        "An Stelle 1, denn man zählt wie im Alltag ab 1.",
        "An Stelle −1, denn vor dem Text steht ein Anfangszeichen.",
      ],
      explanation:
        "In der Informatik beginnt die Zählung bei 0. Das erste Zeichen steht an Stelle 0, das zweite an Stelle 1.",
      misconception: "Die Stellen eines Textes beginnen bei 1",
    },
    requirements: { types: ["write"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-erstes-letztes",
    title: "Erstes und letztes Zeichen",
    subtitle: "Zeichen über ihre Stelle holen",
    description:
      "Im Funkraum knistert es: Ein Funkspruch kommt an. Die Station prüft ihn mit zwei Zeichen, dem ersten und dem letzten. Lies den Funkspruch mit „nächste Eingabe“ (read) und sende zuerst das erste und dann das letzte Zeichen, jeweils mit „gib … aus“ (write). Gezählt wird ab 0.",
    concept: "Index und Teilstring",
    difficulty: 1,
    setups: [
      funkSetup("ends", "LANDUNG ERFOLGT"),
      funkSetup("ends", "FUNKSTILLE", undefined),
      funkSetup("ends", "SOS", undefined),
      funkSetup("ends", "X", undefined),
    ],
    caseNames: [
      "Zwei Wörter",
      "Ein Wort",
      "Erstes und letztes Zeichen gleich",
      "Ein einziges Zeichen",
    ],
    available: [...textTools],
    starter: "spruch = read()\n",
    solution:
      "spruch = read()\nwrite(text_part(spruch, 0, 1))\nwrite(text_part(spruch, length(spruch) - 1, length(spruch)))\n",
    hint: "Welche Stelle hat das erste Zeichen, und welche das letzte? Die Länge des Textes hilft beim letzten.",
    tips: [
      "Die Stellen eines Textes werden ab 0 gezählt: Das erste Zeichen steht an Stelle 0.",
      "Mit „in … von … bis vor …“ holst du das Zeichen an Stelle i: von i bis vor i + 1. Die Länge verrät dir, wo der Text endet.",
      "Das letzte Zeichen steht an der Stelle „Länge − 1“: von „Länge − 1“ bis vor „Länge“. Sende beide Zeichen nacheinander.",
    ],
    check: {
      prompt:
        "Ein Funkspruch hat 12 Zeichen. An welcher Stelle steht sein letztes Zeichen?",
      answer: "An Stelle 11, denn die Zählung beginnt bei 0 und endet bei 11.",
      distractors: [
        "An Stelle 12, denn die Länge ist zugleich die letzte Stelle.",
        "An Stelle 13, denn hinter dem Text steht noch ein Endzeichen.",
      ],
      explanation:
        "Die Stellen laufen von 0 bis Länge − 1. Bei 12 Zeichen ist das die Stelle 11. Stelle 12 liegt schon hinter dem Text.",
      misconception: "Das letzte Zeichen steht an der Stelle der Länge",
    },
    requirements: { types: ["write"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-buchstaben-zaehlen",
    title: "Nur Buchstaben zählen",
    subtitle: "Zeichen eines Textes durchlaufen",
    description:
      "Die Rakete hat angedockt, im Funkraum knistert es: Ein Funkspruch kommt an. Die Station rechnet pro Buchstabe ab, die Leerzeichen zwischen den Wörtern sind gratis. Lies den Funkspruch mit „nächste Eingabe“ (read) und gib die Anzahl seiner Buchstaben mit „gib … aus“ (write) zurück.",
    concept: "Zeichen eines Textes durchlaufen",
    difficulty: 2,
    setups: [
      funkSetup("count", "ALLES IN ORDNUNG"),
      funkSetup("count", "SAUERSTOFF REICHT NOCH"),
      funkSetup("count", "TREFFPUNKT AM MOND"),
      funkSetup("count", "SOS"),
      funkSetup("count", "A B C D E"),
    ],
    caseNames: [
      "Drei Wörter",
      "Drei Wörter, lang",
      "Drei Wörter, kurz",
      "Ein Wort ohne Leerzeichen",
      "Einzelne Buchstaben",
    ],
    available: [...textTools, "for", "if", "logic"],
    starter: "spruch = read()\n",
    solution:
      'spruch = read()\nanzahl = 0\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) != " ":\n        anzahl = anzahl + 1\nwrite(anzahl)\n',
    hint: "Gehe alle Stellen des Funkspruchs durch und zähle nur die Zeichen, die kein Leerzeichen sind.",
    tips: [
      "Mit „Länge von …“ weißt du, wie viele Zeichen der Funkspruch hat, Leerzeichen eingeschlossen.",
      "Eine Zählschleife geht alle Stellen von 0 bis zur Länge minus 1 durch. Das einzelne Zeichen an Stelle i liefert „in … von … bis vor …“ mit i und i + 1.",
      "Erhöhe den Zähler nur, wenn das Zeichen kein Leerzeichen ist, und sende die Zahl erst nach der Schleife mit „gib … aus“.",
    ],
    check: {
      prompt:
        "Warum steht „gib … aus“ (write) hinter der Schleife und nicht darin?",
      answer:
        "Weil die Zahl erst nach allen Zeichen feststeht und einmal gesendet wird.",
      distractors: [
        "Weil „gib … aus“ innerhalb einer Schleife nicht erlaubt ist und Fehler erzeugt.",
        "Weil die Schleife sonst nie zu Ende geht, wenn darin etwas ausgegeben wird.",
      ],
      explanation:
        "Innerhalb der Schleife wäre der Zähler noch unvollständig und die Station bekäme viele Zahlen. Erst nach der Schleife ist das Ergebnis fertig.",
      misconception: "Ergebnisse werden schon während des Zählens gesendet",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-vokale",
    title: "Vokale als Bonuspunkte",
    subtitle: "Zählen mit einer zusammengesetzten Bedingung",
    description:
      "Die Station vergibt für jeden Vokal im Funkspruch einen Bonuspunkt. Als Vokal zählen A, E, I, O und U. Lies den Funkspruch mit „nächste Eingabe“ (read) und sende die Zahl seiner Vokale mit „gib … aus“ (write).",
    concept: "Zählen mit „oder“-Bedingung",
    difficulty: 2,
    setups: [
      funkSetup("vowels", "ALLES IN ORDNUNG"),
      funkSetup("vowels", "PST", undefined),
      funkSetup("vowels", "AEIOU", undefined),
      funkSetup("vowels", "SAUERSTOFF REICHT NOCH", undefined),
    ],
    caseNames: [
      "Mehrere Wörter",
      "Kein einziger Vokal",
      "Nur Vokale",
      "Lange Meldung",
    ],
    available: [...textTools, "for", "if", "logic"],
    starter: "spruch = read()\nanzahl = 0\n",
    solution:
      'spruch = read()\nanzahl = 0\nfor i in range(length(spruch)):\n    zeichen = text_part(spruch, i, i + 1)\n    if zeichen == "A" or zeichen == "E" or zeichen == "I" or zeichen == "O" or zeichen == "U":\n        anzahl = anzahl + 1\nwrite(anzahl)\n',
    hint: "Gehe alle Zeichen durch und erhöhe den Zähler nur, wenn das Zeichen einer der fünf Vokale ist.",
    tips: [
      "Das Zeichen an Stelle i holst du mit „in … von … bis vor …“. Speichere es in einer Variablen, dann musst du es nicht fünfmal holen.",
      "Ein Zeichen ist ein Vokal, wenn es A ist oder E ist oder I ist oder O ist oder U ist. Dafür gibt es „oder“.",
      "Erhöhe den Zähler in der Zählschleife nur, wenn die Bedingung mit den fünf „oder“ zutrifft, und sende ihn erst nach der Schleife.",
    ],
    check: {
      prompt: "Welche Verknüpfung passt zu „das Zeichen ist ein Vokal“?",
      answer: "Das Zeichen ist A oder E oder I oder O oder U.",
      distractors: [
        "Das Zeichen ist A und E und I und O und U.",
        "Das Zeichen ist weder A noch E noch I noch O noch U.",
      ],
      explanation:
        "Es genügt, wenn das Zeichen zu einem der fünf Vokale passt. Mit „und“ müsste es alle fünf zugleich sein, das ist unmöglich.",
      misconception: "„und“ prüft, ob eines von mehreren zutrifft",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-jedes-zweite",
    title: "Jedes zweite Zeichen",
    subtitle: "Stellen mit dem Rest unterscheiden",
    description:
      "Ein sparsamer Funker will Sendezeit sparen und schickt der Station nur einen Auszug: das 1., 3., 5. Zeichen und so weiter, also die Zeichen an den Stellen 0, 2, 4, … (ab 0 gezählt). Lies den Funkspruch mit „nächste Eingabe“ (read), entscheide für jede Stelle, ob ihr Zeichen in den Auszug kommt, setze die Auszugszeichen zu einem Text zusammen und sende ihn einmal mit „gib … aus“ (write).",
    concept: "Auswahl über die Stelle mit Rest (Modulo)",
    difficulty: 3,
    setups: [
      funkSetup("second", "KURS HALTEN"),
      funkSetup("second", "FUNK"),
      funkSetup("second", "A"),
      funkSetup("second", "LANDUNG"),
    ],
    caseNames: [
      "Ungerade Länge, mit Leerzeichen",
      "Gerade Länge",
      "Ein einziges Zeichen",
      "Ungerade Länge, ein Wort",
    ],
    available: [...textTools, "for", "if", "logic"],
    starter: 'spruch = read()\nauszug = ""\n',
    solution:
      'spruch = read()\nauszug = ""\nfor i in range(length(spruch)):\n    if i % 2 == 0:\n        auszug = auszug + text_part(spruch, i, i + 1)\nwrite(auszug)\n',
    hint: "Wie erkennst du an der Zahl i, ob eine Stelle gerade ist?",
    tips: [
      "Gehe alle Stellen von 0 bis Länge − 1 durch. Jedes Zeichen braucht eine Entscheidung: behalten oder nicht.",
      "Eine Stelle ist gerade, wenn bei Division durch 2 kein Rest bleibt. Den Rest liefert „%“.",
      "Hänge in der Zählschleife das Zeichen an Stelle i an den Auszug an, wenn i % 2 gleich 0 ist. Sende den Auszug nach der Schleife.",
    ],
    check: {
      prompt: "Welche Stellen behält die Bedingung „i % 2 == 0“?",
      answer: "Die Stellen 0, 2, 4 und so weiter.",
      distractors: [
        "Die Stellen 1, 3, 5 und so weiter.",
        "Nur die Stelle 0 und die letzte Stelle.",
      ],
      explanation:
        "Bei geraden Zahlen bleibt bei der Division durch 2 kein Rest. Stelle 0 ist gerade, deshalb behält die Bedingung das erste Zeichen.",
      misconception: "„% 2 == 0“ trifft auf die ungeraden Stellen zu",
    },
    requirements: { types: ["for", "if"], tragend: ["if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-umkehren",
    title: "Rückwärts gesendet",
    subtitle: "Einen Text umkehren",
    description:
      "Die Antenne ist verkehrt herum ausgerichtet: Der Funkspruch kommt von hinten nach vorn an, zum Beispiel „TBUALRE NEKCODNA“ statt „ANDOCKEN ERLAUBT“. Lies ihn mit „nächste Eingabe“ (read) und gib ihn in der richtigen Reihenfolge aus. Baue den neuen Text dafür Zeichen für Zeichen in einer Variablen auf.",
    concept: "Transposition: Text umkehren",
    difficulty: 3,
    setups: [
      funkSetup("reverse", "LANDUNG ERFOLGT"),
      funkSetup("reverse", "NOTRUF AN BASIS"),
      funkSetup("reverse", "MOND VORAUS"),
    ],
    available: [...textTools, "for"],
    starter: 'spruch = read()\nklar = ""\n',
    solution:
      'spruch = read()\nklar = ""\nfor i in range(length(spruch)):\n    klar = text_part(spruch, i, i + 1) + klar\nwrite(klar)\n',
    hint: "Gehe den Spruch von vorn nach hinten durch und setze jedes neue Zeichen vor den bisherigen Text.",
    tips: [
      'Du brauchst eine Variable für den neuen Text. Sie beginnt als leerer Text "".',
      "Mit + setzt du Texte zusammen. Hängst du das neue Zeichen vorn an (zeichen + klar), landet das zuletzt gelesene Zeichen ganz vorn.",
      "Gehe in einer Zählschleife alle Stellen durch: Das Zeichen an Stelle i liefert „in … von … bis vor …“, es kommt vor den bisherigen Text. Sende erst nach der Schleife.",
    ],
    check: {
      prompt: "Warum wird das neue Zeichen vor den bisherigen Text gesetzt?",
      answer:
        "Weil das zuletzt gelesene Zeichen ganz vorn stehen soll und die Reihenfolge dreht.",
      distractors: [
        "Weil + bei Texten immer von rechts nach links arbeitet und das Ergebnis dreht.",
        "Weil neue Zeichen immer vorn eingefügt werden müssen, sonst geht der Text verloren.",
      ],
      explanation:
        "Jedes neue Zeichen rutscht vor alle früheren. Das erste Zeichen steht am Ende, das letzte am Anfang: der Text ist umgekehrt.",
      misconception: "Hinten anhängen kehrt einen Text um",
    },
    requirements: { types: ["for"], extraRounds: 2 },
  },
  {
    id: "funk-buchstabe-suchen",
    title: "Wo steht der Buchstabe?",
    subtitle: "Das erste Vorkommen suchen",
    description:
      "Die Station sucht in Funksprüchen nach einem bestimmten Buchstaben. Zuerst funkt sie den gesuchten Buchstaben, dann den Funkspruch. Sende die Stelle, an der der Buchstabe zum ersten Mal vorkommt (ab 0 gezählt). Kommt er gar nicht vor, sende −1.",
    concept: "Suchen: erstes Vorkommen oder −1",
    difficulty: 3,
    setups: [
      funkSetup("find", "ANDOCKEN ERLAUBT", undefined, true, "E"),
      funkSetup("find", "KURS HALTEN", undefined, true, "X"),
      funkSetup("find", "NOTRUF AN BASIS", undefined, true, "S"),
      funkSetup("find", "KURS HALTEN", undefined, true, "K"),
    ],
    caseNames: [
      "Buchstabe kommt mehrfach vor",
      "Buchstabe kommt nicht vor",
      "Erstes von zwei Vorkommen",
      "Gesuchtes Zeichen steht an Stelle 0",
    ],
    available: [...textTools, "for", "if", "logic"],
    starter: "buchstabe = read()\nspruch = read()\nstelle = -1\n",
    solution:
      "buchstabe = read()\nspruch = read()\nstelle = -1\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) == buchstabe and stelle == -1:\n        stelle = i\nwrite(stelle)\n",
    hint: "Du merkst dir die Stelle, solange noch nichts gefunden ist. Was soll bei einem zweiten Treffer passieren?",
    tips: [
      "Die Variable für die Stelle beginnt mit −1: Das bedeutet „noch nichts gefunden“.",
      "Vergleiche in der Zählschleife jedes Zeichen mit dem gesuchten Buchstaben. Speichere die Stelle nur, wenn noch nichts gefunden wurde.",
      "Wenn das Zeichen passt und die Stelle noch −1 ist: Setze die Stelle auf i. Nach der Schleife sendest du die Stelle.",
    ],
    check: {
      prompt:
        "Der Buchstabe kommt an Stelle 4 und an Stelle 9 vor. Warum steht in der Bedingung „und stelle == −1“?",
      answer:
        "Damit nur das erste Vorkommen gespeichert wird, nicht das spätere.",
      distractors: [
        "Damit die Schleife nach dem ersten Treffer sofort abgebrochen wird.",
        "Damit negative Stellen nie als Ergebnis gesendet werden können.",
      ],
      explanation:
        "Nach dem ersten Treffer ist die Variable nicht mehr −1. Die Bedingung schützt den Wert vor dem Überschreiben durch spätere Treffer.",
      misconception: "Die Schleife endet von selbst beim ersten Treffer",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-funkspruch-bestaetigen",
    title: "Funkspruch bestätigen",
    subtitle: "Eine eigene Operation anlegen und aufrufen",
    description:
      "Die Station will sicher sein, dass sie dich versteht, und bittet um Bestätigung: Der Funkspruch soll zweimal gesendet werden. Lies ihn mit „nächste Eingabe“ (read) und lege eine eigene Operation „senden“ an, die ihn mit „gib … aus“ (write) ausgibt. Rufe sie danach zweimal auf.",
    concept: "Eigene Operation definieren und aufrufen",
    difficulty: 3,
    setups: [
      funkSetup("echo", "ALLES IN ORDNUNG"),
      funkSetup("echo", "X"),
      funkSetup("echo", "LANDUNG UM ZEHN UHR"),
    ],
    caseNames: ["Drei Wörter", "Ein einziges Zeichen", "Lange Meldung"],
    available: ["read", "write", "set", "define", "call"],
    starter: "spruch = read()\n",
    solution:
      "spruch = read()\ndef senden():\n    write(spruch)\nsenden()\nsenden()\n",
    hint: "Welche Befehle sollen jedes Mal laufen, wenn die Station den Funkspruch hört? Genau die gehören in die Operation.",
    tips: [
      "Eine Operation fasst Befehle unter einem Namen zusammen. Du legst sie einmal an und kannst sie dann beliebig oft aufrufen.",
      "Die Operation soll den Funkspruch ausgeben, also muss er vorher in einer Variablen stehen. Lies ihn deshalb vor dem Anlegen der Operation.",
      "Das Anlegen der Operation sendet noch nichts. Erst jeder Aufruf führt ihre Befehle aus: Rufe sie so oft auf, wie die Station den Funkspruch hören soll.",
    ],
    check: {
      prompt:
        "Du rufst eine Operation zweimal auf. Wie oft laufen ihre Befehle?",
      answer: "Zweimal, denn bei jedem Aufruf laufen alle ihre Befehle.",
      distractors: [
        "Einmal, denn schon das Anlegen führt die Befehle aus.",
        "Dreimal, denn das Anlegen zählt als erster Aufruf.",
      ],
      explanation:
        "Das Anlegen legt die Operation nur fest. Jeder Aufruf führt ihre Befehle einmal aus, zwei Aufrufe also zweimal.",
      misconception: "Das Anlegen einer Operation führt sie schon aus",
    },
    requirements: {
      types: ["define", "call"],
      // Ein Ausgabeblock für zwei Ausgaben: Die Operation läuft zweimal, mit zwei Aufrufen oder in einer Schleife.
      commands: { write: 1 },
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "funk-zeichen-an-stelle",
    title: "Ein Zeichen, eine Stelle",
    subtitle: "Eine Operation mit Parametern",
    description:
      "Die Station will wieder das erste und das letzte Zeichen des Funkspruchs hören. Diesmal soll es eine eigene Operation „zeichen“ geben: Sie bekommt den Text und eine Stelle als Parameter und sendet das Zeichen an dieser Stelle. Rufe sie zweimal mit verschiedenen Stellen auf. Gezählt wird ab 0.",
    concept: "Operation mit Parametern",
    difficulty: 3,
    setups: [
      funkSetup("ends", "LANDUNG ERFOLGT"),
      funkSetup("ends", "FUNKSTILLE"),
      funkSetup("ends", "SOS"),
      funkSetup("ends", "X"),
    ],
    caseNames: [
      "Zwei Wörter",
      "Ein Wort",
      "Erstes und letztes Zeichen gleich",
      "Ein einziges Zeichen",
    ],
    available: [...textTools, "define", "call"],
    starter: "spruch = read()\n",
    solution:
      "spruch = read()\ndef zeichen(quelle, position):\n    write(text_part(quelle, position, position + 1))\nzeichen(spruch, 0)\nzeichen(spruch, length(spruch) - 1)\n",
    hint: "Was ändert sich zwischen den beiden Aufrufen, und was bleibt gleich? Das Veränderliche wird ein Parameter.",
    tips: [
      "Ein Parameter ist ein Platzhalter in der Operation. Beim Aufruf bekommt er einen Wert, und bei jedem Aufruf darf es ein anderer sein.",
      "Die Operation braucht zwei Angaben: aus welchem Text und an welcher Stelle gelesen wird. Beide stehen als Parameter in der Klammer.",
      "Beim ersten Aufruf bekommt die Operation die Stelle 0, beim zweiten die Stelle „Länge − 1“. Den Text gibst du beide Male mit.",
    ],
    check: {
      prompt:
        "Die Operation „zeichen“ hat zwei Parameter. Was passiert beim Aufruf zeichen(spruch, 0)?",
      answer:
        "Quelle bekommt den Funkspruch und position die 0, denn die Reihenfolge entscheidet.",
      distractors: [
        "Position bekommt den Funkspruch und quelle die 0, denn der Name entscheidet.",
        "Beide Parameter bekommen den Wert 0, denn der Funkspruch ist ja schon bekannt.",
      ],
      explanation:
        "Die Werte im Aufruf werden der Reihe nach den Parametern zugeordnet: Der erste Wert gehört dem ersten Parameter, der zweite dem zweiten.",
      misconception: "Die Reihenfolge der Werte beim Aufruf ist egal",
    },
    requirements: {
      types: ["define", "call"],
      parameter: true,
      commands: { write: 1 },
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "funk-position-im-alphabet",
    title: "Stelle im Alphabet",
    subtitle: "Eine eigene Operation mit Ergebnis",
    description:
      "Jedes Raumschiff hat ein Rufzeichen aus Buchstaben. Die Station funkt dir eines zu und will für jeden Buchstaben wissen, an welcher Stelle er im Alphabet steht (A hat die Stelle 0, B die 1, …). Schreibe eine Operation „stelle“ mit dem Parameter buchstabe, die die Stelle zurückgibt (return), und gib die Stellen nacheinander aus. Das Alphabet liefert der Sensor „Alphabet“ (alphabet).",
    concept: "Suchen im Alphabet als eigene Operation",
    difficulty: 4,
    setups: [
      funkSetup("position", "ORION"),
      funkSetup("position", "ZEUS"),
      funkSetup("position", "VEGA"),
      funkSetup("position", "AZ"),
      funkSetup("position", "B"),
    ],
    caseNames: [
      "Rufzeichen ORION",
      "Rufzeichen mit Z",
      "Rufzeichen mit A",
      "Erster und letzter Buchstabe des Alphabets",
      "Ein einzelner Buchstabe",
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
    starter: "rufzeichen = read()\n",
    solution:
      stelleOperation +
      "\nrufzeichen = read()\nfor k in range(length(rufzeichen)):\n    write(stelle(text_part(rufzeichen, k, k + 1)))\n",
    hint: "Wie findest du heraus, an welcher Stelle des Alphabets ein bestimmter Buchstabe steht?",
    tips: [
      "Das Alphabet ist ein Text („Alphabet“). Mit „in … von … bis vor …“ holst du den Buchstaben an Stelle i: von i bis vor i + 1.",
      "Gehe in der Operation die Stellen 0 bis 25 durch. Passt der Buchstabe, gib die Stelle mit „gib zurück“ (return) zurück.",
      "Rufe „stelle“ für jeden Buchstaben des Rufzeichens auf und sende das Ergebnis mit „gib … aus“, eine Zahl pro Buchstabe.",
    ],
    check: {
      prompt: "Was bewirkt „return“ in der Operation „stelle“?",
      answer:
        "Es gibt die gefundene Stelle an den Aufrufer zurück und beendet die Operation.",
      distractors: [
        "Es sendet die Stelle sofort an die Station, ganz ohne Ausgabe-Befehl.",
        "Es springt zum nächsten Buchstaben des Rufzeichens und sucht dort weiter.",
      ],
      explanation:
        "„gib zurück“ (return) liefert ein Ergebnis an die Stelle, die die Operation aufgerufen hat. Gesendet wird erst, wenn das Hauptprogramm etwas ausgibt.",
      misconception: "return sendet Daten nach außen",
    },
    requirements: {
      types: ["for", "define", "return"],
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "funk-erstes-wort",
    title: "Das erste Wort",
    subtitle: "Einen Teilstring ausschneiden",
    description:
      "Die Station benennt jeden Funkspruch nach seinem ersten Wort. Lies den Funkspruch und sende nur dieses Wort: alles bis vor dem ersten Leerzeichen. Besteht der Funkspruch nur aus einem Wort, ist das ganze Wort gemeint.",
    concept: "Teilstring zwischen Anfang und erstem Leerzeichen",
    difficulty: 4,
    role: "transfer",
    setups: [
      funkSetup("firstWord", "LANDUNG ERFOLGT"),
      funkSetup("firstWord", "FUNKSTILLE", undefined),
      funkSetup("firstWord", "AN BORD ALLES GUT", undefined),
      funkSetup("firstWord", "NOTRUF AN BASIS", undefined),
    ],
    caseNames: [
      "Zwei Wörter",
      "Nur ein Wort, kein Leerzeichen",
      "Kurzes erstes Wort",
      "Mehrere Leerzeichen im Text",
    ],
    available: [...textTools, "for", "if", "logic"],
    starter: "spruch = read()\nende = length(spruch)\n",
    solution:
      'spruch = read()\nende = length(spruch)\nfor i in range(length(spruch)):\n    if text_part(spruch, i, i + 1) == " " and ende == length(spruch):\n        ende = i\nwrite(text_part(spruch, 0, ende))\n',
    hint: "Suche die Stelle des ersten Leerzeichens. Ohne Leerzeichen reicht das Wort bis zum Ende.",
    tips: [
      "Das Wort endet vor dem ersten Leerzeichen. Suche also dessen Stelle, ähnlich wie bei der Suche nach einem Buchstaben.",
      "Starte mit dem Ende bei der Länge des Textes. Findest du ein Leerzeichen, merkst du dir die Stelle, aber nur beim ersten.",
      "Das Wort ist der Teilstring von 0 bis vor das Ende. Sende ihn nach der Schleife.",
    ],
    check: {
      prompt:
        "Der Funkspruch lautet „MOND VORAUS“. An welcher Stelle steht das erste Leerzeichen?",
      answer: "An Stelle 4, denn davor stehen die Stellen 0 bis 3 mit MOND.",
      distractors: [
        "An Stelle 5, denn gezählt wird ab 1 und MOND hat vier Zeichen.",
        "An Stelle 3, denn das D steht vor dem Leerzeichen an Stelle 3.",
      ],
      explanation:
        "M, O, N und D stehen an den Stellen 0, 1, 2 und 3. Das Leerzeichen folgt an Stelle 4, und „bis vor 4“ liefert genau das Wort MOND.",
      misconception: "Die Stellen eines Textes beginnen bei 1",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-palindrom",
    title: "Vorwärts wie rückwärts",
    subtitle: "Umkehren und vergleichen",
    description:
      "Manche Wörter lesen sich vorwärts und rückwärts gleich, zum Beispiel ANNA. Die Station nennt solche Funksprüche Palindrome. Lies den Funkspruch (ohne Leerzeichen), und sende JA, wenn er ein Palindrom ist, sonst NEIN.",
    concept: "Text umkehren und mit dem Original vergleichen",
    difficulty: 4,
    role: "transfer",
    setups: [
      funkSetup("palindrome", "RENTNER"),
      funkSetup("palindrome", "ANNA", undefined),
      funkSetup("palindrome", "ERDE", undefined),
      funkSetup("palindrome", "A", undefined),
      funkSetup("palindrome", "ANTENNA"),
    ],
    caseNames: [
      "Palindrom mit ungerader Länge",
      "Palindrom mit gerader Länge",
      "Gleicher Anfang und gleiches Ende, aber kein Palindrom",
      "Ein einzelner Buchstabe",
      "Außen zwei Paare gleich, innen nicht",
    ],
    available: [...textTools, "for", "if", "logic"],
    starter: 'spruch = read()\numgekehrt = ""\n',
    solution:
      'spruch = read()\numgekehrt = ""\nfor i in range(length(spruch)):\n    umgekehrt = text_part(spruch, i, i + 1) + umgekehrt\nif umgekehrt == spruch:\n    write("JA")\nelse:\n    write("NEIN")\n',
    hint: "Du hast das Umkehren eines Textes schon geübt. Was musst du danach noch tun?",
    tips: [
      "Baue den umgekehrten Text Zeichen für Zeichen in einer Variablen auf, wie in der Aufgabe „Rückwärts gesendet“.",
      "Ein Palindrom ist gleich seinem umgekehrten Text. Vergleiche beide mit „=“.",
      "Nach der Schleife entscheidest du: Wenn der umgekehrte Text gleich dem Funkspruch ist, sende JA, sonst NEIN.",
    ],
    check: {
      prompt:
        "Warum reicht es nicht, nur das erste und das letzte Zeichen zu vergleichen?",
      answer: "Auch die Zeichen in der Mitte müssen paarweise übereinstimmen.",
      distractors: [
        "Erstes und letztes Zeichen sind in einem Text immer verschieden.",
        "Das letzte Zeichen lässt sich im Text nicht einzeln abfragen.",
      ],
      explanation:
        "ERDE beginnt und endet mit E und ist trotzdem kein Palindrom. Erst der Vergleich aller Paare von außen nach innen entscheidet.",
      misconception: "Anfang und Ende genügen für ein Palindrom",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "funk-gartenzaun",
    title: "Gartenzaun-Verschlüsselung",
    subtitle: "Transposition mit zwei Zeilen",
    description:
      "Ein Funker schreibt seinen Text im Zickzack in zwei Zeilen: das 1., 3., 5. Zeichen kommt in die obere Zeile, das 2., 4., 6. in die untere. Gesendet wird erst die obere, dann die untere Zeile. Aus HALLO wird HLO und AL, also HLOAL. Lies den Funkspruch (ohne Leerzeichen) und gib den Klartext aus.",
    concept: "Transposition mit zwei Zeilen",
    difficulty: 5,
    role: "challenge",
    setups: [
      funkSetup("fence", "TREFFPUNKTISTDERMOND"),
      funkSetup("fence", "NEUERKURSAUFDENMARS"),
      funkSetup("fence", "BATTERIEFASTLEERBITTEHILFE"),
      funkSetup("fence", "HALLO"),
      funkSetup("fence", "OKAY"),
      funkSetup("fence", "ABC"),
    ],
    caseNames: [
      "Gerade Länge (20 Zeichen)",
      "Ungerade Länge (19 Zeichen)",
      "Gerade Länge (26 Zeichen)",
      "Ungerade Länge, Beispiel HALLO",
      "Gerade Länge, kurz",
      "Ungerade Länge, nur drei Zeichen",
    ],
    available: [...textTools, "for", "if", "logic"],
    starter: "geheim = read()\n",
    solution:
      'geheim = read()\nn = length(geheim)\nhaelfte = (n + n % 2) / 2\nklar = ""\nfor i in range(haelfte):\n    klar = klar + text_part(geheim, i, i + 1)\n    if haelfte + i < n:\n        klar = klar + text_part(geheim, haelfte + i, haelfte + i + 1)\nwrite(klar)\n',
    hint: "Wo endet im gesendeten Text die obere Zeile, und wie kommst du von dort zurück zur Reihenfolge des Klartexts?",
    tips: [
      "Die obere Zeile hat aufgerundet die Hälfte der Zeichen: Bei 5 Zeichen sind es 3, bei 6 sind es 3.",
      "Mit „Länge von …“ und (n + n % 2) / 2 rundest du die Hälfte auf. Das Zeichen an Stelle i gehört nach oben, das Zeichen an Stelle haelfte + i darunter.",
      "Gehe i von 0 bis haelfte − 1: erst das Zeichen an Stelle i anhängen, dann, falls haelfte + i noch im Text liegt, das darunter. Die Zeichen holst du mit „in … von … bis vor …“.",
    ],
    check: {
      prompt: "Warum muss man bei ungerader Länge besonders aufpassen?",
      answer:
        "Weil die obere Zeile ein Zeichen mehr hat und das letzte Paar unvollständig ist.",
      distractors: [
        "Weil der Gartenzaun bei ungerader Länge ein Leerzeichen als Füllzeichen einfügt.",
        "Weil bei ungerader Länge die untere Zeile ein Zeichen mehr hat als die obere.",
      ],
      explanation:
        "Bei ungerader Länge ist die obere Zeile um eins länger. Beim Zusammensetzen gibt es für das letzte obere Zeichen keinen Partner mehr.",
      misconception: "Beide Zeilen sind immer gleich lang",
    },
    requirements: { types: ["for"], extraRounds: 2, authoredCases: true },
  },
]);

/**
 * Version 2: Welten mit mehr Funksprüchen. Der Funkspruch ist unbekannt, die Level reagieren
 * also auf eine variable Welt.
 */
export const raketeFunkTasks = variable(revise(funkTasks, {
  "funk-vokale": { version: 2 },
  "funk-umkehren": { version: 2 },
  "funk-buchstabe-suchen": { version: 2 },
  "funk-erstes-wort": { version: 2 },
  "funk-erstes-letztes": { version: 2 },
  "funk-palindrom": { version: 2 },
}));
