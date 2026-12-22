import { worldTasks } from "./worldTasks.ts";
import {
  eanComplete,
  flipBit,
  funkSetup,
  hammingEncode,
  hammingLetterBits,
} from "./rakete.ts";
import { textTools, variable } from "./raketeTasksGemeinsam.ts";

/** Programmtext aus Zeilen. */
const code = (...lines: string[]) => lines.join("\n") + "\n";

/** Randfall, den jede Lösung bestehen muss; sichtbar ist an seiner Stelle eine Zufallsrunde. */
const fixed = (kind: Parameters<typeof funkSetup>[0], message: string) =>
  funkSetup(kind, message);

/** Codewort zu vier Datenbits, an Stelle `position` (ab 1) gekippt; ohne Position fehlerfrei. */
const received = (data: string, position?: number) => {
  const word = hammingEncode(data);
  return position === undefined ? word : flipBit(word, position - 1);
};

/** Nachricht aus 7-Bit-Blöcken: Buchstabe für Buchstabe codiert, bei `flips` je Block an der Stelle (ab 1) gekippt. */
const blocks = (letters: string, flips: (number | null)[]) =>
  [...letters]
    .map((letter, i) => {
      const word = hammingEncode(hammingLetterBits(letter));
      const at = flips[i];
      return at === null ? word : flipBit(word, at - 1);
    })
    .join("");

/** Bekannte Operation aus „Fehlerstelle finden“: das Syndrom c1 + 2 · c2 + 4 · c4 eines 7-Bit-Wortes. */
const fehlerstelleOperation = code(
  "def fehlerstelle(wort):",
  "    b1 = number(text_part(wort, 0, 1))",
  "    b2 = number(text_part(wort, 1, 2))",
  "    b3 = number(text_part(wort, 2, 3))",
  "    b4 = number(text_part(wort, 3, 4))",
  "    b5 = number(text_part(wort, 4, 5))",
  "    b6 = number(text_part(wort, 5, 6))",
  "    b7 = number(text_part(wort, 6, 7))",
  "    c1 = (b1 + b3 + b5 + b7) % 2",
  "    c2 = (b2 + b3 + b6 + b7) % 2",
  "    c4 = (b4 + b5 + b6 + b7) % 2",
  "    return c1 + 2 * c2 + 4 * c4",
);

/** Operation für „Den Huffman-Baum bauen“: Stelle der kleinsten Zahl, Einträge mit 0 sind schon benutzt. */
const kleinsteOperation = code(
  "def kleinste(liste):",
  "    stelle = 0",
  "    wert = 1000",
  "    for i in range(length(liste)):",
  "        if liste[i] > 0 and liste[i] < wert:",
  "            stelle = i",
  "            wert = liste[i]",
  "    return stelle",
);

const base = [...textTools, "number", "for", "if", "logic"];
const withFunctions = [...base, "define", "call", "return"];

/**
 * Kapitel „Sparsam und sicher funken“ (EP): Kodieren, nicht Verschlüsseln. Lauflängenkodierung und
 * Huffman sparen Funkzeit, Paritätsbit, Prüfziffer und Hamming-Code finden und beheben Übertragungsfehler.
 * Bitfolgen und Ziffern sind Texte; aus Zahlen werden Ziffern mit text_part() auf einer Ziffernfolge geholt.
 */
const sicherTasks = worldTasks("rakete", "welt-rakete-sicher", [
  {
    id: "sicher-lauf-codieren",
    title: "Bildzeilen kurz funken",
    subtitle: "Lauflängenkodierung",
    description:
      "Funkzeit ist knapp: Die Lauflängenkodierung schreibt für jede Reihe gleicher Zeichen erst die Länge, dann das Zeichen, aus WWWWBBW wird 4W2B1W. Die Station funkt dir eine Bildzeile aus W (weiß) und B (schwarz). Sende sie einmal als Lauflängencode.",
    concept: "Lauflängenkodierung: Läufe zählen und codieren",
    difficulty: 2,
    setups: [
      funkSetup("rleEncode", "WWWWBBW"),
      fixed("rleEncode", "WWWWWWWWW"),
      fixed("rleEncode", "WBWBWB"),
      fixed("rleEncode", "BBBWW"),
    ],
    caseNames: [
      "Bildzeile aus dem Funk",
      "Ein einziger Lauf aus 9 Pixeln",
      "Lauter einzelne Pixel",
      "Die Zeile beginnt mit Schwarz",
    ],
    available: base,
    starter: code(
      "zeile = read()",
      'ziffern = "0123456789"',
      'codiert = ""',
      "lauf = 1",
    ),
    solution: code(
      "zeile = read()",
      'ziffern = "0123456789"',
      'codiert = ""',
      "lauf = 1",
      "for i in range(1, length(zeile)):",
      "    if text_part(zeile, i, i + 1) == text_part(zeile, i - 1, i):",
      "        lauf = lauf + 1",
      "    else:",
      "        codiert = codiert + text_part(ziffern, lauf, lauf + 1) + text_part(zeile, i - 1, i)",
      "        lauf = 1",
      "codiert = codiert + text_part(ziffern, lauf, lauf + 1) + text_part(zeile, length(zeile) - 1, length(zeile))",
      "write(codiert)",
    ),
    hint: "Zähle in einer Variablen mit, wie lang der aktuelle Lauf ist. Wann ist ein Lauf zu Ende, und was passiert beim letzten Lauf?",
    tips: [
      "Gehe die Zeile von der zweiten Stelle an durch und vergleiche jedes Pixel mit dem davor. Gleich heißt: Der Lauf wird um 1 länger.",
      "Ist das Pixel anders, ist der Lauf zu Ende. Hänge seine Länge und sein Zeichen an den Code an und beginne den neuen Lauf mit der Länge 1. Eine Zahl wird zur Ziffer, indem du sie mit „in … von … bis vor …“ aus der Ziffernfolge holst.",
      "Nach der Schleife ist der letzte Lauf noch nicht angehängt. Das geht mit denselben zwei Teilen: Länge als Ziffer, dann das letzte Zeichen der Zeile.",
    ],
    check: {
      prompt: "Welche Bildzeile wird durch die Lauflängenkodierung länger als vorher?",
      answer: "WBWBWB",
      distractors: ["WWWWWWWW", "WWWWBBBB"],
      explanation:
        "WBWBWB wird zu 1W1B1W1B1W1B, also 12 Zeichen statt 6. Aus WWWWWWWW wird 8W, aus WWWWBBBB wird 4W4B. Jeder Lauf kostet zwei Zeichen, egal wie lang er ist.",
      misconception: "Die Lauflängenkodierung macht jeden Text kürzer",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-lauf-decodieren",
    title: "Den Code wieder auspacken",
    subtitle: "Lauflänge decodieren",
    description:
      "Jetzt empfängst du den Code, zum Beispiel 4W2B1W für die Bildzeile WWWWBBW. Die Zahl sagt, wie oft das Zeichen danach steht. Decodiere den Code und sende die Bildzeile einmal.",
    concept: "Lauflängenkodierung decodieren",
    difficulty: 2,
    setups: [
      funkSetup("rleDecode", "WWWWBBW"),
      fixed("rleDecode", "WWWWWWWWW"),
      fixed("rleDecode", "WBWBWB"),
      fixed("rleDecode", "BBBWW"),
    ],
    caseNames: [
      "Code aus dem Funk",
      "Ein einziger Lauf aus 9 Pixeln",
      "Lauter Läufe der Länge 1",
      "Die Zeile beginnt mit Schwarz",
    ],
    available: base,
    starter: code("codiert = read()", 'zeile = ""'),
    solution: code(
      "codiert = read()",
      'zeile = ""',
      "for i in range(0, length(codiert), 2):",
      "    anzahl = number(text_part(codiert, i, i + 1))",
      "    zeichen = text_part(codiert, i + 1, i + 2)",
      "    for k in range(anzahl):",
      "        zeile = zeile + zeichen",
      "write(zeile)",
    ),
    hint: "Der Code besteht aus Paaren: erst eine Zahl, dann ein Zeichen. Gehe Paar für Paar durch und wiederhole das Zeichen so oft, wie die Zahl sagt.",
    tips: [
      "Die Paare beginnen an den Stellen 0, 2, 4, … Dafür gibt es range(0, länge, 2).",
      "An der Stelle i steht die Zahl, an der Stelle i + 1 das Zeichen. Aus dem Text der Zahl wird mit „Zahl aus Text“ (number()) eine Zahl.",
      "Eine innere Schleife, die so oft läuft, wie die Zahl sagt, hängt das Zeichen jedes Mal an die Bildzeile an. Gesendet wird erst nach der äußeren Schleife.",
    ],
    check: {
      prompt:
        "Wann lohnt sich die Lauflängenkodierung nicht?",
      answer:
        "Wenn kaum gleiche Zeichen hintereinander stehen. Jeder Lauf kostet zwei Zeichen.",
      distractors: [
        "Wenn die Bildzeile sehr lang ist. Lange Zeilen kann man nicht kodieren.",
        "Wenn nur zwei verschiedene Zeichen vorkommen. Dann braucht man keinen Code.",
      ],
      explanation:
        "Die Kodierung spart nur, wenn die Läufe im Mittel länger als 2 sind. Wechseln die Zeichen ständig, wird der Code genauso lang oder länger als die Zeile.",
      misconception: "Je mehr Zeichen, desto mehr spart die Kodierung",
    },
    requirements: { types: ["for"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-huffman-codieren",
    title: "In Bits funken",
    subtitle: "Huffman codieren",
    description:
      "Huffman gibt häufigen Zeichen kurze Bitfolgen, die Station nutzt diese Codetabelle:\nE → 0 · N → 10 · A → 110 · T → 111\nSie funkt dir ein Wort aus E, N, A und T. Sende es als eine einzige Bitfolge.",
    concept: "Huffman codieren mit einer Codetabelle",
    difficulty: 2,
    setups: [
      funkSetup("huffEncode", "TANNE"),
      fixed("huffEncode", "EEEE"),
      fixed("huffEncode", "TTT"),
      fixed("huffEncode", "ANTENNE"),
    ],
    caseNames: [
      "Wort aus dem Funk",
      "Lauter kurze Codes",
      "Lauter lange Codes",
      "Alle vier Buchstaben",
    ],
    available: base,
    starter: code("spruch = read()", 'bits = ""'),
    solution: code(
      "spruch = read()",
      'bits = ""',
      "for i in range(length(spruch)):",
      "    zeichen = text_part(spruch, i, i + 1)",
      '    if zeichen == "E":',
      '        bits = bits + "0"',
      '    if zeichen == "N":',
      '        bits = bits + "10"',
      '    if zeichen == "A":',
      '        bits = bits + "110"',
      '    if zeichen == "T":',
      '        bits = bits + "111"',
      "write(bits)",
    ),
    hint: "Jeder Buchstabe wird durch seine Bitfolge ersetzt. Die Bitfolgen hängst du in einer Variablen aneinander.",
    tips: [
      "Gehe das Wort Zeichen für Zeichen durch und baue die Bitfolge als Text auf.",
      "Prüfe das Zeichen: Ist es ein E, hängst du 0 an, ist es ein N, hängst du 10 an. Für A und T geht es genauso.",
      "Die Bits sind Texte und stehen in Anführungszeichen, damit sie aneinandergehängt und nicht addiert werden. Gesendet wird einmal nach der Schleife.",
    ],
    check: {
      prompt: "Warum bekommt das häufigste Zeichen bei Huffman den kürzesten Code?",
      answer:
        "Es wird am öftesten gesendet, jedes gesparte Bit zählt dort am meisten.",
      distractors: [
        "Es steht im Alphabet ganz vorn und ist leichter zu merken.",
        "Es muss als erstes gesendet werden und bekommt den kürzesten Code.",
      ],
      explanation:
        "Die Gesamtlänge ist die Summe aus Häufigkeit mal Codelänge. Kurze Codes bei den häufigen Zeichen drücken diese Summe am stärksten. Wie der Baum aus den Häufigkeiten entsteht, übst du in der Aufgabe „Den Huffman-Baum bauen“: Verbinde immer die zwei seltensten Zeichen zu einem Knoten, bis nur noch ein Baum übrig ist.",
      misconception: "Die Länge der Codes hängt von der Reihenfolge im Alphabet ab",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-huffman-decodieren",
    title: "Bitstrom lesen",
    subtitle: "Huffman decodieren",
    description:
      "Die Station funkt einen Bitstrom mit dieser Codetabelle:\nE → 0 · N → 10 · A → 110 · T → 111\nSammle die Bits, bis sie zu einem Code passen, dann steht ein Buchstabe fest. Sende den Funkspruch einmal.",
    concept: "Huffman decodieren mit präfixfreier Codetabelle",
    difficulty: 3,
    setups: [
      funkSetup("huffDecode", "TANNE"),
      fixed("huffDecode", "EEEE"),
      fixed("huffDecode", "TTT"),
      fixed("huffDecode", "ANTENNE"),
      fixed("huffDecode", "NENNE"),
    ],
    caseNames: [
      "Bitstrom aus dem Funk",
      "Lauter kurze Codes: 0000",
      "Lauter lange Codes: 111111",
      "Alle vier Buchstaben",
      "Der Code 10 für N, nie nur 1",
    ],
    available: base,
    starter: code(
      "bits = read()",
      'codiert = ""',
      'spruch = ""',
      "for i in range(length(bits)):",
      "    codiert = codiert + text_part(bits, i, i + 1)",
      '    if codiert == "0":',
      '        spruch = spruch + "E"',
      '        codiert = ""',
    ),
    solution: code(
      "bits = read()",
      'codiert = ""',
      'spruch = ""',
      "for i in range(length(bits)):",
      "    codiert = codiert + text_part(bits, i, i + 1)",
      '    if codiert == "0":',
      '        spruch = spruch + "E"',
      '        codiert = ""',
      '    if codiert == "10":',
      '        spruch = spruch + "N"',
      '        codiert = ""',
      '    if codiert == "110":',
      '        spruch = spruch + "A"',
      '        codiert = ""',
      '    if codiert == "111":',
      '        spruch = spruch + "T"',
      '        codiert = ""',
      "write(spruch)",
    ),
    hint: "Du sammelst die Bits in einer Variablen. Passt das Gesammelte zu einem Code, wird der Buchstabe angehängt und die Sammlung wieder geleert.",
    tips: [
      "Im Starter steht schon der erste Fall: Ist das Gesammelte 0, ist es ein E, und die Sammlung beginnt neu.",
      "Ergänze die anderen drei Codes auf dieselbe Weise: 10 ist ein N, 110 ein A und 111 ein T.",
      "Wichtig ist, dass du nach jedem erkannten Code die Sammlung leerst. Gesendet wird einmal nach der Schleife.",
    ],
    check: {
      prompt: "Warum darf kein Code der Anfang eines anderen Codes sein?",
      answer:
        "Sonst bleibt unklar, wo ein Code endet. Die Bitfolge wäre mehrdeutig.",
      distractors: [
        "Sonst werden die Codes länger als 8 Bit und passen nicht mehr in ein Byte.",
        "Sonst ist der Bitstrom am Ende nicht mehr kürzer als der Text selbst.",
      ],
      explanation:
        "Der Empfänger liest Bit für Bit, ohne Trennzeichen und ohne vorauszuschauen. Bit für Bit ohne Vorausschau geht das nur, wenn kein Code der Anfang eines anderen ist. Im Huffman-Baum sind die Buchstaben deshalb nur Blätter.",
      misconception: "Die Codes dürfen sich beliebig überschneiden",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-huffman-sparen",
    title: "Wie viele Bits spart Huffman?",
    subtitle: "Mit 8 Bit pro Zeichen vergleichen",
    description:
      "Als Text gespeichert braucht jedes Zeichen 8 Bit, mit Huffman sind es weniger:\nE 1 Bit · N 2 Bit · A und T je 3 Bit\nDie Station funkt ein Wort aus E, N, A und T. Sende, wie viele Bits Huffman spart.",
    concept: "Länge mit Huffman und mit 8 Bit pro Zeichen vergleichen",
    difficulty: 3,
    setups: [
      funkSetup("huffSaved", "ANTENNE"),
      fixed("huffSaved", "EEEE"),
      fixed("huffSaved", "TTTT"),
      fixed("huffSaved", "TANNE"),
    ],
    caseNames: [
      "Funkspruch aus E, N, A und T",
      "Nur E: größte Ersparnis",
      "Nur T: Code mit 3 Bit",
      "Gemischter Funkspruch",
    ],
    available: [...base],
    starter: code("spruch = read()", "huffman = 0"),
    solution: code(
      "spruch = read()",
      "huffman = 0",
      "for i in range(length(spruch)):",
      "    zeichen = text_part(spruch, i, i + 1)",
      '    if zeichen == "E":',
      "        huffman = huffman + 1",
      '    if zeichen == "N":',
      "        huffman = huffman + 2",
      '    if zeichen == "A" or zeichen == "T":',
      "        huffman = huffman + 3",
      "write(8 * length(spruch) - huffman)",
    ),
    hint: "Zähle zuerst die Bits mit Huffman Zeichen für Zeichen. Als Text gespeichert sind es 8 mal die Zahl der Zeichen.",
    tips: [
      "Gehe den Funkspruch Zeichen für Zeichen durch und zähle in einer Variablen die Bits, die der Code des Zeichens braucht.",
      "Ein E braucht 1 Bit, ein N 2 Bit, ein A oder T 3 Bit. Das A und das T haben dieselbe Länge, das lässt sich in einer Bedingung mit „oder“ zusammenfassen.",
      "Nach der Schleife gilt: Ersparnis gleich 8 mal die Länge des Funkspruchs minus die Bits mit Huffman.",
    ],
    check: {
      prompt:
        "Vier Zeichen kommen gleich oft vor. Spart Huffman gegenüber einer festen Länge von 2 Bit je Zeichen etwas?",
      answer:
        "Nein: Der Baum wird ausgeglichen, alle vier Codes haben 2 Bit.",
      distractors: [
        "Ja, Huffman spart immer und macht jeden Code kürzer.",
        "Ja, aber nur bei dem Zeichen, das im Alphabet zuerst kommt.",
      ],
      explanation:
        "Bei vier gleich häufigen Zeichen wird der Baum ausgeglichen und alle vier Codes haben 2 Bit, genau wie bei einer festen 2-Bit-Kodierung. Huffman spart gegenüber einer festen Länge erst dann etwas, wenn die Häufigkeiten ungleich genug sind. Gegenüber 8 Bit pro Zeichen spart schon die 2-Bit-Kodierung viel, Huffman bringt hier nichts dazu.",
      misconception: "Huffman macht jeden Text kürzer",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-huffman-baum",
    title: "Den Huffman-Baum bauen",
    subtitle: "Die zwei kleinsten zusammenfassen",
    description:
      "Die Station funkt die Häufigkeiten von E, N, A und T: Sende die Länge in Bit, die der Huffman-Baum ergibt.\n1. Fasse dreimal die zwei kleinsten Zahlen zur Summe zusammen („kleinste“ hilft, 0 zählt nicht).\n2. Addiere die drei Summen.",
    concept: "Huffman-Baum aus Häufigkeiten bauen und die Gesamtlänge bestimmen",
    difficulty: 4,
    setups: [
      funkSetup("huffTree", "5311"),
      fixed("huffTree", "5311"),
      fixed("huffTree", "2222"),
      fixed("huffTree", "9111"),
      fixed("huffTree", "1952"),
    ],
    caseNames: [
      "Häufigkeiten aus dem Funk",
      "Ein Zeichen ist besonders häufig",
      "Alle gleich häufig: ausgeglichener Baum",
      "Ein neuer Knoten gehört selbst zu den kleinsten",
      "Die Häufigkeiten stehen nicht sortiert",
    ],
    available: [...withFunctions, "lists", "append", "item", "setItem"],
    starter: kleinsteOperation + code("", "gewichte = []", "for i in range(4):", "    gewichte.append(read())", "gesamt = 0"),
    solution:
      kleinsteOperation +
      code(
        "",
        "gewichte = []",
        "for i in range(4):",
        "    gewichte.append(read())",
        "gesamt = 0",
        "for runde in range(3):",
        "    a = kleinste(gewichte)",
        "    x = gewichte[a]",
        "    gewichte[a] = 0",
        "    b = kleinste(gewichte)",
        "    y = gewichte[b]",
        "    gewichte[b] = 0",
        "    gewichte.append(x + y)",
        "    gesamt = gesamt + x + y",
        "write(gesamt)",
      ),
    hint: "Jede Runde holt zwei kleinste Einträge aus der Liste, setzt sie auf 0 und hängt ihre Summe als neuen Knoten an. Die Summe zählt zur Gesamtlänge.",
    tips: [
      "Dreimal wiederholen: Aus vier Zeichen wird nach einer Zusammenfassung ein Knoten weniger, nach drei Zusammenfassungen bleibt einer übrig.",
      "Hole mit der Operation die Stelle der kleinsten Zahl, merke dir ihren Wert und setze den Eintrag auf 0, damit er nicht noch einmal gewählt wird. Dann dasselbe noch einmal für die zweitkleinste.",
      "Hänge die Summe der beiden Werte an die Liste an, denn der neue Knoten kann in der nächsten Runde selbst zu den kleinsten gehören. Zähle die Summe zur Gesamtlänge dazu und sende sie nach der Schleife.",
    ],
    check: {
      prompt: "Warum fasst das Verfahren immer die zwei kleinsten Häufigkeiten zusammen?",
      answer:
        "Sie rutschen im Baum nach unten und bekommen die längsten Codes. Dort kostet jedes Bit am wenigsten.",
      distractors: [
        "Sie sollen die kürzesten Codes bekommen, damit seltene Zeichen schnell gesendet werden.",
        "Es dürfen nur Zeichen mit genau gleicher Häufigkeit zusammengefasst werden.",
      ],
      explanation:
        "Jede Zusammenfassung macht die Codes der Zeichen darunter um ein Bit länger. Das soll bei möglichst wenigen Vorkommen geschehen, also bei den seltensten Zeichen. Die häufigen Zeichen bleiben oben im Baum und behalten kurze Codes.",
      misconception: "Seltene Zeichen bekommen die kurzen Codes",
    },
    requirements: { types: ["for"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-huffman-codelaengen",
    title: "Codelängen aus dem Baum",
    subtitle: "Wie lang wird der Code jedes Buchstabens?",
    description:
      "Baue aus den Häufigkeiten von E, N, A und T den Baum wie zuvor. Sende die vier Codelängen (erst E, dann N, A, T).\n1. Zähle, an wie vielen Zusammenfassungen ein Buchstabe beteiligt ist.\n2. Bei Gleichstand kommt der vordere Eintrag zuerst.",
    concept: "Aus dem Huffman-Baum die Codelänge jedes Buchstabens bestimmen",
    difficulty: 5,
    setups: [
      funkSetup("huffLengths", "4271"),
      fixed("huffLengths", "5311"),
      fixed("huffLengths", "2222"),
      fixed("huffLengths", "9111"),
      fixed("huffLengths", "1248"),
    ],
    caseNames: [
      "Häufigkeiten aus dem Funk",
      "Gleichstand: der vordere Eintrag zuerst",
      "Alle gleich häufig: alle Codes 2 Bit",
      "Ein Zeichen ist besonders häufig",
      "Die Zusammenfassungen bilden eine Kette",
    ],
    available: [...withFunctions, "lists", "append", "item", "setItem"],
    starter:
      kleinsteOperation +
      code(
        "",
        "gewichte = []",
        "for i in range(4):",
        "    gewichte.append(read())",
        'inhalt = ["0", "1", "2", "3"]',
        "laenge = [0, 0, 0, 0]",
      ),
    solution:
      kleinsteOperation +
      code(
        "",
        "gewichte = []",
        "for i in range(4):",
        "    gewichte.append(read())",
        'inhalt = ["0", "1", "2", "3"]',
        "laenge = [0, 0, 0, 0]",
        "for runde in range(3):",
        "    a = kleinste(gewichte)",
        "    x = gewichte[a]",
        "    gewichte[a] = 0",
        "    b = kleinste(gewichte)",
        "    y = gewichte[b]",
        "    gewichte[b] = 0",
        "    gewichte.append(x + y)",
        "    zusammen = inhalt[a] + inhalt[b]",
        "    inhalt.append(zusammen)",
        "    for k in range(length(zusammen)):",
        "        s = number(text_part(zusammen, k, k + 1))",
        "        laenge[s] = laenge[s] + 1",
        "for i in range(4):",
        "    write(laenge[i])",
      ),
    hint: "Baue den Baum wie in der letzten Aufgabe. Zusätzlich führst du Buch, welche Buchstaben in jedem Knoten stecken, und zählst bei jeder Zusammenfassung für alle diese Buchstaben eine Stelle dazu.",
    tips: [
      "Die Liste „inhalt“ gehört zur Liste der Häufigkeiten: An derselben Stelle steht als Text, welche Buchstaben im Knoten stecken (0 für E, 1 für N, 2 für A, 3 für T).",
      "Bei jeder Zusammenfassung stecken in dem neuen Knoten die Buchstaben beider Knoten. Setze ihre beiden Texte zusammen und hänge das Ergebnis an „inhalt“ an, so wie die Summe an die Häufigkeiten.",
      "Gehe den zusammengesetzten Text Zeichen für Zeichen durch, mache aus jedem Zeichen mit number() eine Stelle und erhöhe dort die Codelänge um 1. Sende die vier Längen erst nach den Zusammenfassungen, einzeln mit „gib … aus“.",
    ],
    check: {
      prompt:
        "Ein Buchstabe ist an genau 3 Zusammenfassungen beteiligt. Wie lang ist sein Code?",
      answer:
        "3 Bit, denn jede Zusammenfassung fügt ein Bit hinzu.",
      distractors: [
        "1 Bit, denn er steht nur an einer Stelle im Baum.",
        "4 Bit, denn der Baum hat vier Buchstaben.",
      ],
      explanation:
        "Auf dem Weg von der Wurzel zum Buchstaben steht für jede Zusammenfassung, an der er beteiligt ist, eine Abzweigung, also ein Bit. Die Zahl der Buchstaben im Baum spielt dafür keine Rolle. Bei vier Buchstaben ist 3 der größte mögliche Wert.",
      misconception: "Die Codelänge hängt von der Zahl der Buchstaben ab, nicht von den Zusammenfassungen",
    },
    requirements: { types: ["for"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-paritaet-anhaengen",
    title: "Ein Bit zur Sicherheit",
    subtitle: "Gerade Parität",
    description:
      "Auf der Funkstrecke können Bits kippen. Bei gerader Parität hängst du ein Bit an, sodass die Zahl der Einsen im ganzen Wort gerade ist. Die Station funkt 7 Datenbits: Sende das Wort mit Paritätsbit.",
    concept: "Paritätsbit bei gerader Parität berechnen",
    difficulty: 3,
    setups: [
      funkSetup("parityAppend", "1011001"),
      fixed("parityAppend", "0000000"),
      fixed("parityAppend", "1111111"),
      fixed("parityAppend", "0100000"),
    ],
    caseNames: [
      "Datenbits aus dem Funk",
      "Keine Eins: Parität bleibt 0",
      "Sieben Einsen: ungerade",
      "Genau eine Eins",
    ],
    available: base,
    starter: code("wort = read()", "einsen = 0"),
    solution: code(
      "wort = read()",
      "einsen = 0",
      "for i in range(length(wort)):",
      '    if text_part(wort, i, i + 1) == "1":',
      "        einsen = einsen + 1",
      "if einsen % 2 == 0:",
      '    write(wort + "0")',
      "else:",
      '    write(wort + "1")',
    ),
    hint: "Zähle die Einsen. Ist ihre Zahl schon gerade, hängst du eine 0 an, sonst eine 1.",
    tips: [
      "Gehe das Wort Bit für Bit durch und zähle in einer Variablen, wie viele Einsen du siehst.",
      "Ob eine Zahl gerade ist, siehst du am Rest bei Division durch 2: Bei gerader Zahl ist der Rest 0.",
      "Gerade Zahl von Einsen: Hänge „0“ an. Ungerade: Hänge „1“ an, dann sind es eine Eins mehr und die Zahl ist gerade. Sende das Wort einmal.",
    ],
    check: {
      prompt:
        "Das Wort 1011001 hat vier Einsen. Welches Paritätsbit gehört bei gerader Parität dazu?",
      answer: "0, denn vier Einsen sind schon eine gerade Zahl.",
      distractors: [
        "1, denn das Bit zeigt an, dass Einsen vorkommen.",
        "1, denn gerade Parität verlangt ein Paritätsbit 1.",
      ],
      explanation:
        "Das Paritätsbit wird nur so gewählt, dass die Zahl der Einsen im ganzen Wort gerade wird. Sind es schon vier, bleibt es bei einer 0.",
      misconception: "Das Paritätsbit sagt, ob Einsen vorkommen",
    },
    requirements: { types: ["for"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-paritaet-pruefen",
    title: "Ist das Wort heil angekommen?",
    subtitle: "Parität prüfen",
    description:
      "Jetzt bist du der Empfänger: Die Station funkt ein Wort aus 8 Bit mit gerader Parität. Ist die Zahl der Einsen gerade, sende OK, sonst FEHLER. Aber Vorsicht, die Prüfung hat eine Grenze.",
    concept: "Parität prüfen und ihre Grenze erkennen",
    difficulty: 3,
    setups: [
      funkSetup("parityCheck", "10110010"),
      fixed("parityCheck", "10110010"),
      fixed("parityCheck", "10110011"),
      fixed("parityCheck", "10010010"),
      fixed("parityCheck", "00000000"),
      fixed("parityCheck", "11110110"),
    ],
    caseNames: [
      "Wort aus dem Funk",
      "Alles heil: vier Einsen",
      "Das Paritätsbit am Ende ist gekippt",
      "Ein Datenbit ist gekippt",
      "Nur Nullen",
      "Zwei Bits gekippt: bleibt unbemerkt",
    ],
    available: base,
    starter: code("wort = read()", "einsen = 0"),
    solution: code(
      "wort = read()",
      "einsen = 0",
      "for i in range(length(wort)):",
      '    if text_part(wort, i, i + 1) == "1":',
      "        einsen = einsen + 1",
      "if einsen % 2 == 0:",
      '    write("OK")',
      "else:",
      '    write("FEHLER")',
    ),
    hint: "Du zählst wie beim Anhängen, nur über alle 8 Bit. Das Ergebnis ist ein Urteil statt eines neuen Bits.",
    tips: [
      "Zähle die Einsen im ganzen Wort, auch die im letzten Bit, dem Paritätsbit.",
      "Der Rest der Zahl der Einsen bei Division durch 2 ist 0, wenn die Parität stimmt.",
      "Sende „OK“ bei Rest 0 und sonst „FEHLER“, genau so geschrieben, in Großbuchstaben.",
    ],
    check: {
      prompt:
        "Auf der Funkstrecke sind zwei Bits eines Wortes gekippt. Was meldet die Paritätsprüfung?",
      answer:
        "OK, denn die Zahl der Einsen ändert sich um 2, 0 oder minus 2.",
      distractors: [
        "FEHLER, denn jedes gekippte Bit wird einzeln gezählt.",
        "FEHLER, aber nur wenn beide Bits von 0 auf 1 gekippt sind.",
      ],
      explanation:
        "Ein Paritätsbit erkennt nur eine ungerade Zahl gekippter Bits, also einen, drei und so weiter. Bei zwei gekippten Bits bleibt die Zahl der Einsen gerade, die Prüfung sagt OK und der Fehler bleibt unentdeckt. Der Hamming-Code geht weiter.",
      misconception: "Ein Paritätsbit erkennt jede Störung",
    },
    requirements: { types: ["for"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-hamming-codieren",
    title: "Hamming: Prüfbits berechnen",
    subtitle: "Hamming(7,4) codieren",
    description:
      "Der Hamming-Code zeigt, wo ein Fehler steckt. Die Station funkt vier Datenbits d1 d2 d3 d4: Sende das Codewort p1 p2 d1 p4 d2 d3 d4.\nJedes Prüfbit macht die Einsen an seinen Positionen gerade:\np1 → 1, 3, 5, 7 · p2 → 2, 3, 6, 7 · p4 → 4, 5, 6, 7",
    concept: "Hamming(7,4): Paritätsbits berechnen",
    difficulty: 4,
    setups: [
      funkSetup("hammingEncode", "1011"),
      fixed("hammingEncode", "0000"),
      fixed("hammingEncode", "1111"),
      fixed("hammingEncode", "1000"),
      fixed("hammingEncode", "0001"),
    ],
    caseNames: [
      "Vier Datenbits aus dem Funk",
      "Nur Nullen",
      "Nur Einsen",
      "Nur d1 ist 1",
      "Nur d4 ist 1",
    ],
    available: base,
    starter: code(
      "daten = read()",
      "d1 = number(text_part(daten, 0, 1))",
      "d2 = number(text_part(daten, 1, 2))",
      "d3 = number(text_part(daten, 2, 3))",
      "d4 = number(text_part(daten, 3, 4))",
      'ziffern = "01"',
    ),
    solution: code(
      "daten = read()",
      "d1 = number(text_part(daten, 0, 1))",
      "d2 = number(text_part(daten, 1, 2))",
      "d3 = number(text_part(daten, 2, 3))",
      "d4 = number(text_part(daten, 3, 4))",
      'ziffern = "01"',
      "p1 = (d1 + d2 + d4) % 2",
      "p2 = (d1 + d3 + d4) % 2",
      "p4 = (d2 + d3 + d4) % 2",
      "write(text_part(ziffern, p1, p1 + 1) + text_part(ziffern, p2, p2 + 1) + text_part(daten, 0, 1) + text_part(ziffern, p4, p4 + 1) + text_part(daten, 1, 4))",
    ),
    hint: "Jedes Paritätsbit rechnest du aus den Datenbits seiner Gruppe. Welche Datenbits gehören zu p1, p2 und p4?",
    tips: [
      "Rechne die Prüfbits, statt die 16 Codewörter einzeln abzufragen: p1 prüft die Positionen 1, 3, 5 und 7. Die Positionen 3, 5 und 7 sind d1, d2 und d4. Der Rest ihrer Summe bei Division durch 2 ist p1.",
      "p2 gehört zu d1, d3 und d4 (Positionen 3, 6 und 7), p4 zu d2, d3 und d4 (Positionen 5, 6 und 7).",
      "Setze das Codewort in der Reihenfolge p1 p2 d1 p4 d2 d3 d4 zusammen. Aus einer Zahl 0 oder 1 wird wieder ein Zeichen, indem du sie mit „in … von … bis vor …“ aus der Ziffernfolge holst.",
    ],
    check: {
      prompt: "Position 6 kippt. Welche Prüfgruppen merken das?",
      answer: "p2 und p4",
      distractors: ["p1 und p2", "nur p4"],
      explanation:
        "6 = 4 + 2. Position 6 gehört zur Gruppe von p2 (2, 3, 6, 7) und zur Gruppe von p4 (4, 5, 6, 7), nicht zu der von p1 (1, 3, 5, 7).",
      misconception: "Ein Paritätsbit prüft nur seine Nachbarn",
    },
    // 16 „wenn“ mit fertigen Codewörtern brauchen über 30 Blöcke, jeder Rechenweg deutlich weniger.
    requirements: {
      types: ["math"],
      maxBlocks: 30,
      extraRounds: 2,
      authoredCases: true,
    },
  },
  {
    id: "sicher-hamming-fehlerstelle",
    title: "Hamming: die Fehlerstelle",
    subtitle: "Das Syndrom bestimmen",
    description:
      "Die Station funkt ein Codewort, in dem höchstens ein Bit gekippt ist. Eine Prüfung ergibt 1, wenn die Einsen an ihren Positionen ungerade viele sind, sonst 0:\nc1 → 1, 3, 5, 7 · c2 → 2, 3, 6, 7 · c4 → 4, 5, 6, 7\nSende die Fehlerstelle, 0 heißt kein Fehler:\nc1 + 2 · c2 + 4 · c4",
    concept: "Hamming(7,4): Fehlerstelle (Syndrom) bestimmen",
    difficulty: 5,
    setups: [
      funkSetup("hammingSyndrome", received("1011", 5)),
      fixed("hammingSyndrome", received("1011")),
      fixed("hammingSyndrome", received("0110", 1)),
      fixed("hammingSyndrome", received("1101", 4)),
      fixed("hammingSyndrome", received("0101", 7)),
      fixed("hammingSyndrome", received("1110", 3)),
    ],
    caseNames: [
      "Empfangenes Wort aus dem Funk",
      "Kein Fehler: Ergebnis 0",
      "Fehler an Position 1, einem Paritätsbit",
      "Fehler an Position 4, einem Paritätsbit",
      "Fehler an Position 7, dem letzten Bit",
      "Fehler an Position 3, einem Datenbit",
    ],
    available: base,
    starter: code(
      "wort = read()",
      "b1 = number(text_part(wort, 0, 1))",
      "b2 = number(text_part(wort, 1, 2))",
      "b3 = number(text_part(wort, 2, 3))",
      "b4 = number(text_part(wort, 3, 4))",
      "b5 = number(text_part(wort, 4, 5))",
      "b6 = number(text_part(wort, 5, 6))",
      "b7 = number(text_part(wort, 6, 7))",
    ),
    solution: code(
      "wort = read()",
      "b1 = number(text_part(wort, 0, 1))",
      "b2 = number(text_part(wort, 1, 2))",
      "b3 = number(text_part(wort, 2, 3))",
      "b4 = number(text_part(wort, 3, 4))",
      "b5 = number(text_part(wort, 4, 5))",
      "b6 = number(text_part(wort, 5, 6))",
      "b7 = number(text_part(wort, 6, 7))",
      "c1 = (b1 + b3 + b5 + b7) % 2",
      "c2 = (b2 + b3 + b6 + b7) % 2",
      "c4 = (b4 + b5 + b6 + b7) % 2",
      "write(c1 + 2 * c2 + 4 * c4)",
    ),
    hint: "Drei Prüfungen, je eine pro Gruppe. Zusammen ergeben sie die Position als Binärzahl c4 c2 c1.",
    tips: [
      "c1 gehört zu den Positionen 1, 3, 5 und 7, also zu b1, b3, b5 und b7. Der Rest ihrer Summe bei Division durch 2 ist c1.",
      "c2 gehört zu b2, b3, b6 und b7, c4 zu b4, b5, b6 und b7. Rechne beide auf dieselbe Weise.",
      "Aus den drei Ergebnissen wird eine Zahl: Nimm jedes mit seinem Gewicht 1, 2 oder 4 mal und addiere. Gesendet wird nur diese eine Zahl.",
    ],
    check: {
      prompt:
        "Die Prüfung ergibt c1 = 1, c2 = 0 und c4 = 1. Welches Bit ist gekippt?",
      answer: "Das Bit an Position 5, denn c1 zählt 1 und c4 zählt 4.",
      distractors: [
        "Das Bit an Position 2, denn es sind zwei Prüfergebnisse gleich 1.",
        "Das Bit an Position 4, denn c4 steht ganz links und zählt zuerst.",
      ],
      explanation:
        "c1 zählt 1, c2 zählt 2 und c4 zählt 4. Bei c1 = 1, c2 = 0, c4 = 1 ist die Position 1 + 4 = 5. Nur Position 5 liegt in genau den Gruppen von c1 und c4.",
      misconception: "Die Fehlerstelle ist die Zahl der Prüfungen mit Ergebnis 1",
    },
    requirements: { extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-hamming-korrigieren",
    title: "Hamming: das Bit zurückkippen",
    subtitle: "Fehler korrigieren",
    description:
      "Wer die Fehlerstelle kennt, kippt das Bit an dieser Position einfach zurück. In dem empfangenen Codewort ist höchstens ein Bit gekippt, und „fehlerstelle“ ist schon vorgegeben. Sende das korrigierte Codewort.",
    concept: "Hamming(7,4): ein gekipptes Bit korrigieren",
    difficulty: 5,
    setups: [
      funkSetup("hammingFix", received("1011", 6)),
      fixed("hammingFix", received("1011")),
      fixed("hammingFix", received("0110", 1)),
      fixed("hammingFix", received("1101", 4)),
      fixed("hammingFix", received("0101", 7)),
      fixed("hammingFix", received("1000", 2)),
    ],
    caseNames: [
      "Empfangenes Wort aus dem Funk",
      "Kein Fehler: nichts wird gekippt",
      "Fehler an Position 1, am Anfang",
      "Fehler an Position 4",
      "Fehler an Position 7, am Ende",
      "Fehler an Position 2",
    ],
    available: withFunctions,
    starter: fehlerstelleOperation + code("", "wort = read()", "stelle = fehlerstelle(wort)"),
    solution:
      fehlerstelleOperation +
      code(
        "",
        "wort = read()",
        "stelle = fehlerstelle(wort)",
        "if stelle == 0:",
        "    write(wort)",
        "else:",
        '    if text_part(wort, stelle - 1, stelle) == "1":',
        '        neu = "0"',
        "    else:",
        '        neu = "1"',
        "    write(text_part(wort, 0, stelle - 1) + neu + text_part(wort, stelle, 7))",
      ),
    hint: "Die Position zählt ab 1, die Stellen im Text ab 0. Das Bit an Position stelle steht im Text an der Stelle stelle − 1.",
    tips: [
      "Ist die Fehlerstelle 0, war nichts gekippt: Sende das Wort unverändert.",
      "Sonst holst du das Bit an der Stelle stelle − 1 und bestimmst sein Gegenteil: aus 1 wird 0, aus 0 wird 1.",
      "Setze das Wort aus drei Teilen zusammen: alles vor dem Bit, das gekippte Bit und alles dahinter. Den Teil davor holst du mit „in … von … bis vor …“.",
    ],
    check: {
      prompt:
        "Die Fehlerstelle ist 0. Was machst du mit dem empfangenen Wort?",
      answer: "Nichts, denn das Wort ist fehlerfrei und bleibt unverändert.",
      distractors: [
        "Das erste Bit wird gekippt, denn 0 zeigt auf Position 0.",
        "Das letzte Bit wird gekippt, damit die Parität stimmt.",
      ],
      explanation:
        "Die Fehlerstelle 0 heißt: Alle drei Prüfungen sind in Ordnung. Es gibt keine Position 0 im Codewort, also gibt es nichts zu kippen.",
      misconception: "Jedes empfangene Wort muss korrigiert werden",
    },
    requirements: { types: ["if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-pruefziffer",
    title: "Prüfziffer am Strichcode",
    subtitle: "EAN-13 prüfen",
    description:
      "Die Station funkt eine EAN-13 mit 13 Ziffern: Sende JA, wenn sie gültig ist, sonst NEIN.\n1. Zähle die Ziffern an den Stellen 0, 2, 4, … einfach und an den Stellen 1, 3, 5, … dreifach.\n2. Addiere alles, auch die letzte Ziffer.\n3. Gültig ist die Nummer, wenn die Summe durch 10 teilbar ist.",
    concept: "Prüfziffer berechnen und die Nummer prüfen",
    difficulty: 4,
    role: "transfer",
    setups: [
      funkSetup("eanCheck", eanComplete("590123412345")),
      fixed("eanCheck", eanComplete("590123412345")),
      fixed("eanCheck", "5901234123458"),
      fixed("eanCheck", "5901734123457"),
      fixed("eanCheck", eanComplete("550000000000")),
    ],
    caseNames: [
      "Nummer aus dem Funk",
      "Gültige Nummer",
      "Falsche Prüfziffer am Ende",
      "Eine Ziffer in der Mitte falsch",
      "Prüfziffer 0",
    ],
    available: base,
    starter: code("nummer = read()", "summe = 0"),
    solution: code(
      "nummer = read()",
      "summe = 0",
      "for i in range(13):",
      "    ziffer = number(text_part(nummer, i, i + 1))",
      "    if i % 2 == 0:",
      "        summe = summe + ziffer",
      "    else:",
      "        summe = summe + 3 * ziffer",
      "if summe % 10 == 0:",
      '    write("JA")',
      "else:",
      '    write("NEIN")',
    ),
    hint: "Die Stelle der Ziffer entscheidet, ob du mit 1 oder mit 3 malnimmst. Zähle die Stellen ab 0. Welche Stellen haben den Rest 0 bei Division durch 2?",
    tips: [
      "Gehe alle 13 Stellen durch und mache aus dem Zeichen mit „Zahl aus Text“ (number()) eine Ziffer.",
      "An den Stellen 0, 2, 4, … zählt die Ziffer einfach, an den Stellen 1, 3, 5, … dreifach. Zähle ab 0.",
      "Zum Schluss prüfst du, ob die Summe durch 10 teilbar ist: Der Rest bei Division durch 10 muss 0 sein.",
    ],
    check: {
      prompt:
        "Beim Eintippen vertauschen sich zwei benachbarte Ziffern. Bemerkt die Prüfziffer das immer?",
      answer:
        "Nein, bei Unterschied 5 (2 und 7) bleibt der Rest der Summe durch 10 gleich.",
      distractors: [
        "Ja, eine Prüfziffer erkennt jeden Fehler, auch dieses Vertauschen.",
        "Nein, sie bemerkt nur, wenn eine Ziffer ganz fehlt oder zu viel ist.",
      ],
      explanation:
        "Die Summe ändert sich beim Vertauschen um das Doppelte des Unterschieds der beiden Ziffern. Ist dieser Unterschied 5, ändert sie sich um 10, die Summe ist also anders, aber der Rest bei Division durch 10 bleibt gleich. Falsche Einzelziffern bemerkt die Prüfung dagegen immer.",
      misconception: "Eine Prüfziffer erkennt jeden Fehler",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
  },
  {
    id: "sicher-hamming-nachricht",
    title: "Nachricht mit Störungen",
    subtitle: "Mehrere Blöcke korrigieren und decodieren",
    description:
      "Die Station funkt drei 7-Bit-Blöcke, in jedem ist höchstens ein Bit gekippt. „fehlerstelle“ ist vorgegeben, sende das Wort aus drei Buchstaben.\n1. Korrigiere jeden Block.\n2. Lies die Datenbits (Positionen 3, 5, 6, 7) als Binärzahl, d1 ist die höchste Stelle.\n3. 0 ist A, 1 ist B und so weiter, 15 ist P.",
    concept: "Hamming-Blöcke korrigieren und Datenbits decodieren",
    difficulty: 5,
    role: "challenge",
    setups: [
      funkSetup("hammingMessage", blocks("BAD", [3, null, 6])),
      fixed("hammingMessage", blocks("HOF", [null, null, null])),
      fixed("hammingMessage", blocks("EIN", [1, 4, 7])),
      fixed("hammingMessage", blocks("FAN", [null, 2, null])),
      fixed("hammingMessage", blocks("PAP", [5, 7, 3])),
    ],
    caseNames: [
      "Nachricht aus dem Funk",
      "Kein Block gestört",
      "In jedem Block ein Fehler, am Anfang, in der Mitte und am Ende",
      "Nur der mittlere Block ist gestört",
      "Buchstaben A und P: lauter Nullen und Einsen",
    ],
    available: [...withFunctions, "alphabet"],
    starter:
      fehlerstelleOperation +
      code("", "nachricht = read()", 'wort = ""'),
    solution:
      fehlerstelleOperation +
      code(
        "",
        "nachricht = read()",
        'wort = ""',
        "for block in range(3):",
        "    teil = text_part(nachricht, 7 * block, 7 * block + 7)",
        "    stelle = fehlerstelle(teil)",
        "    if stelle > 0:",
        '        if text_part(teil, stelle - 1, stelle) == "1":',
        '            teil = text_part(teil, 0, stelle - 1) + "0" + text_part(teil, stelle, 7)',
        "        else:",
        '            teil = text_part(teil, 0, stelle - 1) + "1" + text_part(teil, stelle, 7)',
        "    wert = 8 * number(text_part(teil, 2, 3)) + 4 * number(text_part(teil, 4, 5)) + 2 * number(text_part(teil, 5, 6)) + number(text_part(teil, 6, 7))",
        "    wort = wort + text_part(alphabet(), wert, wert + 1)",
        "write(wort)",
      ),
    hint: "Ein Block nach dem anderen: schneide ihn aus der Nachricht, korrigiere ihn, lies seine vier Datenbits als Zahl und hänge den Buchstaben an.",
    tips: [
      "Block Nummer block beginnt an der Stelle 7 · block und endet vor 7 · block + 7. Schneide ihn mit „in … von … bis vor …“ aus.",
      "Korrigiere den Block wie in der letzten Aufgabe. Das Ergebnis kannst du wieder in derselben Variablen speichern.",
      "Die Datenbits d1, d2, d3, d4 stehen an den Stellen 2, 4, 5 und 6 des Blocks (ab 0). Der Wert ist 8 · d1 + 4 · d2 + 2 · d3 + d4, und der Buchstabe steht in alphabet() an dieser Stelle.",
    ],
    check: {
      prompt:
        "Wie viele gekippte Bits pro Block kann der Hamming-Code (7,4) sicher korrigieren?",
      answer: "Eines, denn bei zwei Fehlern zeigt die Fehlerstelle falsch.",
      distractors: [
        "Zwei, denn der Code hat drei Paritätsbits zur Kontrolle.",
        "Beliebig viele, solange die Paritätsbits nicht betroffen sind.",
      ],
      explanation:
        "Das Syndrom nennt genau eine Position. Sind zwei Bits gekippt, zeigt es auf eine dritte Position, und die Korrektur macht alles noch schlimmer. Für mehr Fehler braucht man längere Codes oder mehr Prüfbits.",
      misconception: "Mehr Prüfbits korrigieren automatisch mehr Fehler",
    },
    requirements: { types: ["for", "if"], extraRounds: 2, authoredCases: true },
    stepLimit: 4000,
  },
]);

/** Die Welten sind zufällig: Bildzeilen, Bitfolgen und Nummern sind bei jedem Start neu. */
export const raketeSicherTasks = variable(sicherTasks);
