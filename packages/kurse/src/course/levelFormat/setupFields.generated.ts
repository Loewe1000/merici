// ERZEUGT von scripts/gen-level-schema.ts (npm run levels:schema), nicht von Hand ändern.
// Die Felder des `setup` je Welt, aus den Setup-Interfaces der Welten.
export interface SetupFeld {
  pflicht: boolean;
  /** Grundform des Werts; null bei gemischten Typen */
  form: "array" | "string" | "number" | "boolean" | "object" | null;
  /** Typ aus dem Quelltext */
  typ: string;
  /** Erlaubte Werte, wenn der Typ eine Auswahl fester Texte ist */
  werte?: string[];
  /** Beschreibung aus dem Quelltext (Kommentar am Feld) */
  doku: string;
}
export const SETUP_FELDER: Record<string, Record<string, SetupFeld>> = {
  "lager": {
    "answer": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "max",
        "position",
        "found",
        "moves",
        "brackets",
        "inorder",
        "preorder",
        "prepost",
        "height",
        "tree",
        "trace",
        "inventory",
        "report",
        "count",
        "minpos",
        "contains",
        "linearLooks",
        "sortedFlag",
        "binarySteps",
        "lowerBound",
        "lastPosition",
        "firstPosition",
        "bubbleEnds",
        "pairs",
        "inversions",
        "swapCompare",
        "popOrder",
        "stackMax",
        "sum",
        "hanoiMoves",
        "hanoiLog",
        "rootInfo",
        "treeMin",
        "towerHeight",
        "leaves",
        "visited",
        "armValue",
        "pairReverse",
        "reverseRow",
        "gaps",
        "firstGap",
        "bubblePasses"
      ],
      "typ": "LagerAnswer",
      "doku": "The program must write the expected values of this property."
    },
    "arm": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "armEnd": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "The arm must end over this slot."
    },
    "auxSlots": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Number of slots of the second row behind the shelf."
    },
    "belt": {
      "pflicht": false,
      "form": "object",
      "typ": "LagerBelt",
      "doku": ""
    },
    "countLooks": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Show the look counter even without a limit."
    },
    "crates": {
      "pflicht": true,
      "form": "array",
      "typ": "number[]",
      "doku": ""
    },
    "emptyHand": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "The arm must not hold a crate at the end (default true)."
    },
    "expectOutput": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "max"
      ],
      "typ": "\"max\"",
      "doku": "The program must write this property of the row."
    },
    "fillInOrder": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "The shelf (all other places) is filled from left to right and nothing leaves it."
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "read() values of the round."
    },
    "maxHandling": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Upper bound for grab/drop/swap operations."
    },
    "maxLast": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "The largest crate must stand in the last occupied slot."
    },
    "maxLooks": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "At most this many different looks."
    },
    "maxTravel": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "At most this many arm moves."
    },
    "merge": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Mergesort: no swaps, and each range is put down on the auxiliary shelf."
    },
    "noBiggerOnSmaller": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Hanoi rule: a crate may not be put on a smaller one."
    },
    "occupiedOnly": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "The gripper may only drive down to a node which holds a crate."
    },
    "pivotFirst": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Quicksort: at some moment the last crate stands on its final place, the smaller ones still unsorted before it."
    },
    "random": {
      "pflicht": false,
      "form": "object",
      "typ": "{ min: number; max: number; values: [number, number]; empty?: number | undefined; kind?: LagerRandomKind | undefined; }",
      "doku": "Random rounds: number of crates and value range."
    },
    "showInput": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Status line label for a list in inputs[0], e.g. „Soll-Reihenfolge“."
    },
    "sorted": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Final row must be ascending (ignoring empty slots)."
    },
    "stable": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Equal numbers must keep their original order (ascending marks)."
    },
    "stackContents": {
      "pflicht": false,
      "form": "object",
      "typ": "Record<string, number[]>",
      "doku": "Stack contents at the end, order ignored."
    },
    "stackCrates": {
      "pflicht": false,
      "form": "object",
      "typ": "Record<string, number[]>",
      "doku": "Start content of stacks, bottom to top."
    },
    "stackMax": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Highest stack (default 8)."
    },
    "stacks": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": "Slot indices that are stacks."
    },
    "swapNeighbourOnly": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Swapping is only allowed with the direct neighbour of the held crate's origin."
    },
    "tags": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": "Mark of each crate (colour); equal numbers stay distinguishable."
    },
    "target": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": "Exact final arrangement."
    },
    "targetBelt": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": "Belt queue at the end, front first."
    },
    "targetStacks": {
      "pflicht": false,
      "form": "object",
      "typ": "Record<string, number[]>",
      "doku": "Exact stack contents at the end, bottom to top."
    },
    "tower": {
      "pflicht": false,
      "form": "object",
      "typ": "LagerTower",
      "doku": ""
    },
    "viaStack": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "A crate reaches the shelf only by way of the stack, after the belt is empty."
    }
  },
  "rakete": {
    "field": {
      "pflicht": true,
      "form": "array",
      "typ": "string[]",
      "doku": ""
    },
    "funk": {
      "pflicht": false,
      "form": "object",
      "typ": "FunkSetup",
      "doku": "Funkraum-Runde: statt des Korridors kommt ein Funkspruch an (Feld bleibt leer)."
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "Eingaben für „nächste Eingabe“; im Funkraum aus dem Funkspruch berechnet."
    },
    "lane": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": "Startspur der Rakete (ab 0 von links)."
    },
    "maxQueries": {
      "pflicht": false,
      "form": "object",
      "typ": "Record<string, number>",
      "doku": "Weltziel: höchstens so viele Abfragen je Sensor (z. B. `{ stationLane: 1 }`). Gezählt wird pro Zustand nur einmal: Mehrfachauswertungen der Engine im selben Zustand (gleiche Reihe) kosten nichts, eine Abfrage in jeder Reihe schon."
    },
    "random": {
      "pflicht": false,
      "form": "object",
      "typ": "RaketeRandom",
      "doku": "Zufallsrunde: erzeugt Feld (und ggf. Start/Station) neu."
    },
    "report": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "steers"
      ],
      "typ": "\"steers\"",
      "doku": "Weltziel „Funkbericht“: Am Ende muss die Zahl der Lenkmanöver (nach links oder rechts) gesendet werden, die das Programm tatsächlich geflogen ist."
    },
    "stars": {
      "pflicht": false,
      "form": null,
      "typ": "number | \"all\"",
      "doku": "Mindestens so viele Sterne einsammeln, oder alle."
    },
    "station": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Spur der Station in der obersten Reihe; ohne Angabe zählt jede Spur."
    }
  },
  "turtle": {
    "colour": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Anfangsfarbe des Stiftes (Standard: schwarz)."
    },
    "colours": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Die Stiftfarben gehören zur Aufgabe und werden geprüft."
    },
    "endHeading": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Blickrichtung am Ende, gemessen ab der Startrichtung. Fehlt sie, ist sie frei."
    },
    "fence": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Zaun als Quadrat ±fence. Fehlt er, gilt die Zeichenfläche (±200)."
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "Eingaben für „nächste Eingabe“ in dieser Runde; die Zielfigur gehört zu ihnen (z. B. Seitenlänge oder Liste)."
    },
    "mirrorOk": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Die Aufgabe legt die Drehrichtung nicht fest: Auch die Spiegelfigur (links und rechts vertauscht) gilt als richtig."
    },
    "random": {
      "pflicht": false,
      "form": "object",
      "typ": "{ x: [number, number]; y: [number, number]; headings?: number[] | undefined; }",
      "doku": "Zufällige Runden: Startposition (und Richtung), die Zielfigur wandert mit."
    },
    "start": {
      "pflicht": false,
      "form": "object",
      "typ": "TurtlePose",
      "doku": "Startposition und -richtung (Standard: Mitte, nach oben)."
    },
    "target": {
      "pflicht": true,
      "form": "array",
      "typ": "TurtleSeg[]",
      "doku": "Zielfigur im Koordinatensystem der Schildkröte: Start = (0, 0), Blick nach oben, x nach rechts."
    }
  },
  "pixel": {
    "barColours": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": ""
    },
    "bars": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": "Heights (or lengths) of the bars of the rule bars."
    },
    "colour": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Colour for the rules marked, checker, towers and squares (default black)."
    },
    "colour2": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Second colour of checker2, rings and doubleFrame."
    },
    "fill": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "The whole canvas is painted in this colour at the start (for tasks that erase)."
    },
    "height": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "horizontal": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": ""
    },
    "image": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "Painted fields at the start; one string per row: \".\" empty, # black, r red, b blue, y yellow, g green."
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "read() inputs of the round; for listTowers inputs[0] is the list of heights."
    },
    "marked": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "One string per row; \"#\" marks a field as \"to paint\"."
    },
    "numbers": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "One string per row; a digit is the number on the field, \".\" means none."
    },
    "output": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "The values the program must write, in this order."
    },
    "palette": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "For the rule numbers: palette[n] is the colour of number n."
    },
    "picture": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "Target picture of the rule picture, same letters as `image`."
    },
    "random": {
      "pflicht": false,
      "form": "object",
      "typ": "PixelRandom",
      "doku": ""
    },
    "rule": {
      "pflicht": true,
      "form": "string",
      "werte": [
        "marked",
        "checker",
        "numbers",
        "towers",
        "squares",
        "listTowers",
        "stairs",
        "full",
        "topRow",
        "frame",
        "colStripes",
        "rowStripes",
        "diagonal",
        "cross",
        "mod3",
        "lShape",
        "checker2",
        "rings",
        "doubleFrame",
        "picture",
        "bars"
      ],
      "typ": "PixelRule",
      "doku": "How the target picture follows from marks and numbers."
    },
    "start": {
      "pflicht": false,
      "form": "object",
      "typ": "{ col: number; row: number; }",
      "doku": "Start field, default top left."
    },
    "width": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": ""
    }
  },
  "musik": {
    "beatsPerBar": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Schläge im Takt (Standard 4)."
    },
    "card": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Notenkarte für „nächste Note der Karte spielen“, im selben Notentext."
    },
    "checkInstrument": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": ""
    },
    "checkVolume": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Die Prüfung vergleicht auch die Lautstärke und das Instrument jedes Tons."
    },
    "given": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Noten, die schon auf der Rolle liegen; die Spieluhr steht danach. Gehören zur Vorlage (davor)."
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "Werte für „nächste Eingabe“ (bei „Neue Welt“ vom Zufall gesetzt)."
    },
    "instrument": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "spieluhr",
        "floete"
      ],
      "typ": "MusikInstrument",
      "doku": "Instrument zu Beginn (Standard Spieluhr) und Lautstärke (Standard 3)."
    },
    "melody": {
      "pflicht": true,
      "form": "string",
      "typ": "string",
      "doku": "Die Melodie, die das Programm spielen soll, als Notentext. Zeichen durch Leerzeichen getrennt: `<Ton>[:<Dauer>][@<Lautstärke>][~f]`; Ton als Zahl 0 bis 14 oder Name (c1 bis h1, c2 bis h2, c3; „c“ ohne Ziffer ist c1), `r` Pause, `T` große Trommel, `t` kleine Trommel; `|` Taktstrich (wird geprüft); `~f` Flöte. Beispiel: \"0:1 1:1 2:1 3:1 | 4:2 4:2\"."
    },
    "name": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Name der Melodie, wird über der Rolle gezeigt."
    },
    "output": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "Werte, die das Programm ausgeben muss."
    },
    "random": {
      "pflicht": false,
      "form": "object",
      "typ": "MusikRandom",
      "doku": ""
    },
    "tempo": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Schläge pro Minute beim Abspielen (Standard 100)."
    },
    "volume": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": ""
    }
  },
  "kodier": {
    "random": {
      "pflicht": false,
      "form": "object",
      "typ": "{ kind: \"ziel\"; von: number; bis: number; }",
      "doku": "Zufallsrunde: neue Zielzahl in diesem Bereich"
    },
    "start": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Zahl, die schon eingestellt ist (Standard 0)"
    },
    "stellen": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": "Anzahl der Schalter, 1 bis 8"
    },
    "ziel": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": "Die Zahl, die die Anzeige am Ende zeigen soll"
    }
  },
  "archiv": {
    "allowed": {
      "pflicht": false,
      "form": "array",
      "typ": "GatedClause[]",
      "doku": "Engine-unabhängige Prüfung vor der Ausführung: Klauseln, die in dieser Aufgabe (noch) nicht vorkommen sollen, werden mit freundlicher Meldung abgelehnt. `allowed` sperrt alles Übrige, `forbidden` nennt Klauseln einzeln; beides darf kombiniert werden."
    },
    "anyColumnOrder": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Der Aufgabentext legt die Reihenfolge der Spalten nicht fest."
    },
    "forbidden": {
      "pflicht": false,
      "form": "array",
      "typ": "GatedClause[]",
      "doku": ""
    },
    "forbidTable": {
      "pflicht": false,
      "form": "object",
      "typ": "TableRule",
      "doku": ""
    },
    "intro": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Einstieg: nur eine kleine Tabelle `tiere` (4 Spalten, 8 Zeilen) statt der ganzen Datenbank."
    },
    "ordered": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Compare row order too (default: only when the reference has ORDER BY)."
    },
    "random": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Random rounds: a new seed per round."
    },
    "reference": {
      "pflicht": true,
      "form": "string",
      "typ": "string",
      "doku": "Reference query; its result on the round's database is the goal."
    },
    "requireTable": {
      "pflicht": false,
      "form": "object",
      "typ": "TableRule",
      "doku": "Tabelle, die die Abfrage nutzen muss bzw. nicht nutzen darf, mit eigener Meldung."
    },
    "seed": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": "Seed of the generated data set (Naturstation: tiere, gehege, pfleger, dienste, fuetterungen, patenschaften)."
    },
    "unorderedPair": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Die Werte einer Ergebniszeile bilden ein ungeordnetes Paar: (A, B) und (B, A) zählen gleich."
    }
  },
  "automat": {
    "alphabet": {
      "pflicht": true,
      "form": "array",
      "typ": "string[]",
      "doku": "Input symbols, single characters."
    },
    "complete": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "DEA: every state needs exactly one arrow for every symbol (no stuck runs allowed)."
    },
    "exhaustive": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Check all words up to this length (default for Keller: as long as it stays below ~20000 words)."
    },
    "given": {
      "pflicht": false,
      "form": "object",
      "typ": "AutomatonDef",
      "doku": "Given automaton for analysis and repair tasks; it is also the starter in the editor."
    },
    "grammar": {
      "pflicht": false,
      "form": "object",
      "typ": "GrammarSetup",
      "doku": "Grammar task: the document is a grammar, not an automaton."
    },
    "kind": {
      "pflicht": true,
      "form": "string",
      "werte": [
        "dea",
        "mealy",
        "keller"
      ],
      "typ": "AutomatonKind",
      "doku": ""
    },
    "language": {
      "pflicht": false,
      "form": "object",
      "typ": "{ name: LanguageName; }",
      "doku": "Named language as the oracle instead of (or besides) a reference automaton."
    },
    "machine": {
      "pflicht": true,
      "form": "object",
      "typ": "{ name: string; context: string; }",
      "doku": "The machine: `name` picks the picture (z. B. „drehkreuz“), `context` is one line of story."
    },
    "machineLabels": {
      "pflicht": false,
      "form": "object",
      "typ": "Record<string, string>",
      "doku": "Meaning of symbols and outputs in plain words, e.g. { m: \"Münze\" }."
    },
    "maxStates": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "At most this many states."
    },
    "mode": {
      "pflicht": true,
      "form": "string",
      "werte": [
        "graph",
        "program"
      ],
      "typ": "\"graph\" | \"program\"",
      "doku": ""
    },
    "outputs": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "Mealy: possible outputs (tokens; the output word joins them with \",\")."
    },
    "probe": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "Fixed extra words: simulated and shown, but not part of the goal."
    },
    "random": {
      "pflicht": false,
      "form": "object",
      "typ": "{ count: number; maxLength: number; minLength?: number | undefined; extra?: boolean | undefined; }",
      "doku": "Random words per round, drawn by `vary`; `extra` words only show but do not count."
    },
    "reference": {
      "pflicht": false,
      "form": "object",
      "typ": "AutomatonDef",
      "doku": "Reference automaton: DEA and Mealy are compared completely with it."
    },
    "stackAlphabet": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "Keller: stack symbols besides the start symbol."
    },
    "startStack": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Keller: symbol at the bottom of the stack (default \"#\")."
    },
    "words": {
      "pflicht": true,
      "form": "array",
      "typ": "string[]",
      "doku": "Deterministic test words (program mode: `words[0]` is the tape)."
    }
  },
  "haus": {
    "anfang": {
      "pflicht": false,
      "form": "object",
      "typ": "Partial<Aktoren>",
      "doku": "So stehen die Aktoren zu Beginn (Standard: Lampe, Heizung, Alarm aus, Fenster zu, Anzeige leer)"
    },
    "regel": {
      "pflicht": true,
      "form": "object",
      "typ": "HausRegel",
      "doku": ""
    },
    "takte": {
      "pflicht": true,
      "form": "array",
      "typ": "Messwerte[]",
      "doku": "Die Messwerte je Takt"
    },
    "wirkung": {
      "pflicht": false,
      "form": "object",
      "typ": "{ heizung: number; }",
      "doku": "Die Heizung wirkt zurück (Regeln statt Steuern): Weicht ihr Zustand vom richtigen Verlauf ab, ist der nächste Messwert um `heizung` Grad je Richtung (an: wärmer, aus: kälter) verschoben. `takte` ist der Verlauf bei richtiger Steuerung, der Rest des Sprungs ist die Störung von außen."
    },
    "zufall": {
      "pflicht": false,
      "form": "object",
      "typ": "HausZufall",
      "doku": "Mit Zufall bekommt jede Runde einen neuen Verlauf der Messwerte"
    }
  },
  "netz": {
    "anfragen": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": ""
    },
    "art": {
      "pflicht": true,
      "form": "string",
      "werte": [
        "switch",
        "router",
        "lernen",
        "ausgabe",
        "client",
        "server",
        "senden",
        "empfangen",
        "protokoll"
      ],
      "typ": "NetzArt",
      "doku": ""
    },
    "bestaetigen": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": ""
    },
    "dienst": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "web",
        "dns",
        "dhcp"
      ],
      "typ": "\"web\" | \"dns\" | \"dhcp\"",
      "doku": ""
    },
    "dnsMax": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "eigenerCache": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": ""
    },
    "erwartet": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "Erwartete Ausgabe (write)."
    },
    "frei": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "DHCP: freie Adressen"
    },
    "gesamt": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "groesse": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "inhaltSpalte": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": ""
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "Eingaben für read() (auch für feste Runden)."
    },
    "nachricht": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": ""
    },
    "originale": {
      "pflicht": false,
      "form": "array",
      "typ": "number[][]",
      "doku": "Empfang mit Prüfsumme: die heilen Werte je Paketnummer"
    },
    "pakete": {
      "pflicht": false,
      "form": "array",
      "typ": "NetzPaket[]",
      "doku": "Pakete in der Reihenfolge ihres Eintreffens (auch Protokoll und Empfang)."
    },
    "ports": {
      "pflicht": false,
      "form": "array",
      "typ": "NetzPort[]",
      "doku": ""
    },
    "server": {
      "pflicht": false,
      "form": "array",
      "typ": "NetzServer[]",
      "doku": ""
    },
    "serverMax": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "sperre": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": ""
    },
    "tabelle": {
      "pflicht": false,
      "form": "array",
      "typ": "NetzSeite[]",
      "doku": ""
    },
    "tracker": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "Gesperrte Ziele (Filterregel), zugleich die Eingabe des Programms"
    },
    "unbekannt": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": ""
    },
    "verloren": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": ""
    },
    "verluste": {
      "pflicht": false,
      "form": "array",
      "typ": "(\"paket\" | \"quittung\")[][]",
      "doku": "Je Paketnummer: was bei den ersten Sendeversuchen verloren geht"
    },
    "ziele": {
      "pflicht": false,
      "form": "array",
      "typ": "{ ip: string; name: string; }[]",
      "doku": "Zieladressen mit Namen (nur Anzeige)."
    },
    "zufall": {
      "pflicht": false,
      "form": "object",
      "typ": "NetzZufall",
      "doku": "Beschreibung der Zufallsrunde (`vary` erzeugt daraus eine neue Runde)."
    }
  },
  "ki": {
    "answer": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "sum",
        "countFirst",
        "mean",
        "extremes",
        "countAbove",
        "classCounts",
        "classMeans",
        "bins",
        "outliers",
        "sorted",
        "accRule",
        "accNN",
        "overfit",
        "recall",
        "weightedSum",
        "step",
        "perceptronAll",
        "errorCount",
        "updateStep",
        "epoch",
        "epochs",
        "epochsWeights",
        "trainEpochs",
        "xorTrain",
        "bestLine"
      ],
      "typ": "KiAnswer",
      "doku": ""
    },
    "bins": {
      "pflicht": false,
      "form": "object",
      "typ": "{ start: number; width: number; count: number; }",
      "doku": ""
    },
    "classes": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": ""
    },
    "classify": {
      "pflicht": false,
      "form": "object",
      "typ": "{ minAccuracy: number; }",
      "doku": "Anteil der Testobjekte, der richtig zugeordnet sein muss."
    },
    "dev": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Abstand vom Mittelwert, ab dem ein Wert als Ausreißer zählt."
    },
    "expectLines": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Die Gerade wird genau so oft gezeigt, wie Epochen nötig sind."
    },
    "feature": {
      "pflicht": false,
      "form": "string",
      "typ": "string",
      "doku": "Hauptmerkmal des Levels."
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": ""
    },
    "labels": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "Beschriftung der Ausgaben (eine je erwarteter Zahl)."
    },
    "lr": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "markRule": {
      "pflicht": false,
      "form": "array",
      "typ": "KiCond[]",
      "doku": "Diese Zeilen müssen markiert sein (alle Bedingungen zugleich)."
    },
    "neuron": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Perzeptron-Schema statt Streudiagramm zeigen."
    },
    "random": {
      "pflicht": false,
      "form": "object",
      "typ": "KiRandom",
      "doku": ""
    },
    "rows": {
      "pflicht": true,
      "form": "array",
      "typ": "number[][]",
      "doku": ""
    },
    "rule": {
      "pflicht": false,
      "form": "object",
      "typ": "{ feature: string; t: number; }",
      "doku": "Feste Regel „Merkmal > Grenze ist Klasse 1“ (Genauigkeit messen)."
    },
    "separate": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Die gezeigte Gerade muss alle Datensätze richtig trennen."
    },
    "showTestClasses": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "`test_class_of(i)` ist erlaubt (zum Messen der Genauigkeit)."
    },
    "test": {
      "pflicht": false,
      "form": "array",
      "typ": "number[][]",
      "doku": ""
    },
    "testClasses": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": ""
    },
    "theme": {
      "pflicht": true,
      "form": "string",
      "werte": [
        "obst",
        "tage",
        "wetter",
        "pinguin",
        "blumen",
        "messung",
        "logik",
        "punkte"
      ],
      "typ": "KiThemeId",
      "doku": ""
    },
    "w0": {
      "pflicht": false,
      "form": "array",
      "typ": "number[]",
      "doku": ""
    }
  },
  "kueche": {
    "ansage": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "`sage_dauer` muss genau die Zielminute nennen"
    },
    "ausgaben": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "beide",
        "zettel"
      ],
      "typ": "\"beide\" | \"zettel\"",
      "doku": "Zwei Ausgaben: mittlere Wartezeit in Zettelreihenfolge und mit den Kurzen zuerst; „zettel“ gibt nur die erste aus"
    },
    "bestellung": {
      "pflicht": true,
      "form": "array",
      "typ": "string[]",
      "doku": "Bestellte Gerichte (mehrfach möglich)"
    },
    "gerichte": {
      "pflicht": true,
      "form": "object",
      "typ": "Record<string, string[]>",
      "doku": "Gericht → Schritte, von denen beim Servieren je ein Stück verbraucht wird"
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "(string | string[])[]",
      "doku": "Werte für „nächste Eingabe“"
    },
    "mengeUnbekannt": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Die Rezeptkarte zeigt nicht, wie viele Stücke ein Schritt ergibt"
    },
    "nachschlag": {
      "pflicht": false,
      "form": "object",
      "typ": "Record<string, string>",
      "doku": "Wer das Gericht links bekommt, bestellt danach noch das Gericht rechts (hinten an der Schlange)"
    },
    "ofen": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": ""
    },
    "platten": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": "Anzahl der Herdplatten (0 bis 2)"
    },
    "reihenfolge": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "In der Reihenfolge der Bestellung servieren"
    },
    "schlange": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Am Ende muss die Liste `schlange` jede Bestellung samt Nachschlag enthalten"
    },
    "schritte": {
      "pflicht": true,
      "form": "object",
      "typ": "Record<string, KuecheSchritt>",
      "doku": ""
    },
    "summe": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Höchste erlaubte Summe aller Servierminuten"
    },
    "ziel": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Letzte erlaubte Servierminute"
    },
    "zielArt": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "max",
        "summe",
        "kette",
        "schlange",
        "toast",
        "platten",
        "kurz"
      ],
      "typ": "KuecheZielArt",
      "doku": ""
    },
    "zufall": {
      "pflicht": false,
      "form": "object",
      "typ": "KuecheZufall",
      "doku": ""
    }
  },
  "kitz": {
    "akku": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": "Akku zu Beginn"
    },
    "bericht": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "max",
        "melde-temp",
        "reihe-temps",
        "anzahl",
        "zwei",
        "je-reihe",
        "reihen",
        "passt",
        "alles",
        "bloecke",
        "liste",
        "messungen"
      ],
      "typ": "KitzBericht",
      "doku": ""
    },
    "einAbstieg": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "Nach dem Sinken darf die Drohne nicht mehr steigen"
    },
    "gegenstaende": {
      "pflicht": false,
      "form": "array",
      "typ": "KitzQuelle[]",
      "doku": "Maulwurfshügel und Steine (20 bis 30 °C)"
    },
    "inputs": {
      "pflicht": false,
      "form": "array",
      "typ": "Value[]",
      "doku": "Werte für `naechste_eingabe()` in dieser Runde"
    },
    "kameraversatz": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Verstellte Kamera: wird auf jeden Messwert addiert"
    },
    "kitze": {
      "pflicht": true,
      "form": "array",
      "typ": "KitzQuelle[]",
      "doku": "Rehkitze (35 bis 39 °C)"
    },
    "meldestellen": {
      "pflicht": false,
      "form": "array",
      "typ": "KitzFeld[]",
      "doku": "Markierte Verdachtsstellen"
    },
    "ohneFahnen": {
      "pflicht": false,
      "form": "boolean",
      "typ": "boolean",
      "doku": "In diesem Level wird nur gemeldet, Fahnen zählen als Fehler"
    },
    "pflichtReihen": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Die ersten n Reihen müssen abgesucht sein (Bericht „reihen“ erwartet n)"
    },
    "pflichtSpalten": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Die ersten n Spalten der Reihe 0 müssen abgesucht sein"
    },
    "reihen": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "salz": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Verändert die Temperaturen des Grases"
    },
    "spalten": {
      "pflicht": true,
      "form": "number",
      "typ": "number",
      "doku": ""
    },
    "steigkosten": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Akku für einmal steigen (Standard 0)"
    },
    "tiefkosten": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Akku je Schritt im hohen Gras (Standard 1); oben kostet ein Schritt immer 1"
    },
    "zufall": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "max",
        "alarm",
        "zwei",
        "passt",
        "alles",
        "liste",
        "waermebild",
        "bahn",
        "fahne",
        "wiese",
        "gross",
        "zahl",
        "jereihe",
        "zurueck",
        "hinher",
        "groesse",
        "solange",
        "stelle",
        "umkehr",
        "hoehe",
        "quadrat",
        "funktion",
        "grobfein",
        "grosswiese",
        "merkliste",
        "einsatz",
        "rand"
      ],
      "typ": "KitzZufall",
      "doku": ""
    }
  },
  "treibgut": {
    "ausbau": {
      "pflicht": false,
      "form": "array",
      "typ": "string[]",
      "doku": "Freigeschaltete Ausbauten (IDs aus dem Baum)"
    },
    "roboter": {
      "pflicht": false,
      "form": "string",
      "werte": [
        "steg",
        "steg2",
        "werkbank",
        "floss"
      ],
      "typ": "RoboterId",
      "doku": "Welcher Roboter das Programm bekommt (Standard: der Greifer am unteren Steg)"
    },
    "uhr": {
      "pflicht": false,
      "form": "number",
      "typ": "number",
      "doku": "Takt, bei dem es losgeht"
    },
    "ziel": {
      "pflicht": false,
      "form": "object",
      "typ": "Partial<Record<Gut, number>>",
      "doku": "So viel soll am Ende im Lager liegen, z. B. { \"holz\": 3 }"
    }
  }
};
