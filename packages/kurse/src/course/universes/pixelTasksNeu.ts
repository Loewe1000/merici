import type { PixelSetup } from "./pixel.ts";
import type { WorldTaskSpec } from "./worldTasks.ts";

/**
 * Pflichtaufgaben des Malroboters für die Gartenkapitel 1 bis 3, 5 bis 7, 9 bis 11 (und eine für 4):
 * kleine feste Bilder und Programme mit genau dem Konstrukt des Kapitels.
 * `weave` setzt sie in `pixelTasks.ts` an die richtige Stelle der Kapitel der Welt.
 */

/** Neue Aufgabe samt Platz: nach der Aufgabe `after` (oder ganz vorn mit `null`). */
export interface NeueAufgabe {
  after: string | null;
  spec: WorldTaskSpec;
}

/** Fügt die neuen Aufgaben in die Reihenfolge der vorhandenen ein (auch hintereinander). */
export function weave(
  existing: WorldTaskSpec[],
  extra: NeueAufgabe[],
): WorldTaskSpec[] {
  const list = [...existing];
  for (const item of extra) {
    const index =
      item.after === null
        ? 0
        : list.findIndex((spec) => spec.id === item.after) + 1;
    if (item.after !== null && index === 0)
      throw new Error(`Unbekannte Aufgabe ${item.after} für ${item.spec.id}`);
    list.splice(index, 0, item.spec);
  }
  return list;
}

const py = (...lines: string[]) => lines.join("\n") + "\n";
const start = (col: number, row: number) => ({ col, row });

/** Zielbild aus markierten Feldern in einer Farbe. */
const markedRule = (
  rows: string[],
  colour: string,
  at: { col: number; row: number },
  more: Partial<PixelSetup> = {},
): PixelSetup => ({
  width: rows[0].length,
  height: rows.length,
  start: at,
  rule: "marked",
  colour,
  marked: rows,
  ...more,
});
/** Zielbild aus Buchstaben (# schwarz, r rot, b blau, y gelb, g grün, . leer). */
const pictureRule = (
  rows: string[],
  at: { col: number; row: number },
  more: Partial<PixelSetup> = {},
): PixelSetup => ({
  width: rows[0].length,
  height: rows.length,
  start: at,
  rule: "picture",
  picture: rows,
  ...more,
});

const movesAll = ["goUp", "goDown", "goLeft", "goRight"];

// ------------------------------------------------------------ Gartenkapitel 1

const ampel: WorldTaskSpec = {
  id: "pixel-ampel",
  title: "Die Ampel",
  subtitle: "Jedes Feld bekommt seine Farbe",
  description:
    "Male eine Ampel aus drei Feldern untereinander: oben rot, in der Mitte gelb, unten grün. Der Roboter steht auf dem obersten Feld der Ampel. Er malt nur das Feld, auf dem er gerade steht.",
  concept: "Sequenz: Reihenfolge und Farbe der Befehle",
  difficulty: 1,
  setups: [pictureRule(["...", ".r.", ".y.", ".g.", "..."], start(1, 1))],
  available: [...movesAll, "paint"],
  starter: "",
  solution: py(
    'paint("red")',
    "go_down()",
    'paint("yellow")',
    "go_down()",
    'paint("green")',
  ),
  hint: "Der Roboter malt nur sein eigenes Feld. Was muss er tun, damit das nächste Feld eine andere Farbe bekommt?",
  tips: [
    "Der Roboter steht schon auf dem obersten Feld. Welche Farbe soll es haben?",
    "Male ein Feld, fahre zum nächsten und male es in der nächsten Farbe. Die Farbe wählst du im Block „Feld malen in …“.",
    "Beginne mit „Feld malen in rot“. Danach fährt der Roboter ein Feld nach unten.",
  ],
  check: {
    prompt:
      "Der Roboter malt ein Feld rot und malt danach sofort gelb, ohne zu fahren. Was ist zu sehen?",
    answer: "Ein gelbes Feld, die alte Farbe wird überdeckt.",
    distractors: [
      "Zwei Felder, ein rotes und ein gelbes.",
      "Ein oranges Feld aus beiden Farben.",
    ],
    explanation:
      "Der Roboter malt immer das Feld unter sich. Malt er dort ein zweites Mal, liegt die neue Farbe über der alten. Für zwei Farben braucht er zwei Felder, also eine Fahrt dazwischen.",
    misconception: "Jeder Malbefehl färbt ein neues Feld",
  },
  maxBlocks: 6,
};

const ecke: WorldTaskSpec = {
  id: "pixel-ecke",
  title: "Die Ecke",
  subtitle: "Mitten im Strich die Richtung wechseln",
  description:
    "Male eine Ecke aus fünf schwarzen Feldern: erst drei Felder nach unten, dann zwei weitere nach rechts. Der Roboter startet auf dem obersten Feld. Das dritte Feld ist das Eckfeld.",
  concept: "Sequenz: Richtung wechseln",
  difficulty: 1,
  setups: [
    markedRule(
      [".....", ".#...", ".#...", ".###.", "....."],
      "black",
      start(1, 1),
    ),
  ],
  available: [...movesAll, "paint"],
  starter: "",
  solution: py(
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_right()",
    'paint("black")',
  ),
  hint: "Welche Richtung braucht der Roboter nach dem Eckfeld?",
  tips: [
    "Zähle die Felder der Ecke: Wie viele liegen untereinander, wie viele daneben?",
    "Male und fahre abwechselnd. Nach dem Eckfeld fährt der Roboter nicht mehr nach unten, sondern nach rechts.",
    "Beginne mit „Feld malen in schwarz“ und „nach unten fahren“. Das tust du, bis der Roboter auf dem Eckfeld steht.",
  ],
  check: {
    prompt: "Wie oft fährt der Roboter, wenn er jedes der fünf Felder malt?",
    answer: "Viermal: zweimal nach unten, zweimal nach rechts.",
    distractors: [
      "Fünfmal: einmal vor jedem gemalten Feld.",
      "Dreimal: einmal je Seite der Ecke.",
    ],
    explanation:
      "Zwischen fünf Feldern liegen vier Fahrten. Der Roboter steht schon auf dem ersten Feld und fährt erst danach zum zweiten, dritten, vierten und fünften.",
    misconception: "Für n Felder braucht man n Fahrten",
  },
  maxBlocks: 9,
};

// ------------------------------------------------------------ Gartenkapitel 2

const buchstabeT: WorldTaskSpec = {
  id: "pixel-buchstabe-t",
  title: "Der Buchstabe T",
  subtitle: "Zurückfahren, ohne zu malen",
  description:
    "Male den Buchstaben T aus schwarzen Feldern: oben eine Zeile aus 5 Feldern, darunter ein Stiel aus 3 Feldern in der Mitte. Der Roboter startet oben links. Zum Stiel fährt er zurück, ohne zu malen.",
  concept: "Sequenz: Weg planen, Reihenfolge der Befehle",
  difficulty: 2,
  setups: [
    markedRule(["#####", "..#..", "..#..", "..#.."], "black", start(0, 0)),
  ],
  available: [...movesAll, "paint"],
  starter: "",
  solution: py(
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_left()",
    "go_left()",
    "go_down()",
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_down()",
    'paint("black")',
  ),
  hint: "Wo steht der Roboter nach dem letzten Feld der oberen Zeile, und wo beginnt der Stiel?",
  tips: [
    "Der Stiel liegt unter dem mittleren Feld der oberen Zeile. Der Roboter steht nach der Zeile aber ganz rechts.",
    "Male zuerst die ganze Zeile. Fahre dann ohne zu malen zur Mitte zurück und male den Stiel von oben nach unten.",
    "Nach dem fünften Feld der Zeile fährt der Roboter zweimal nach links. Dann fährt er nach unten und malt das erste Stielfeld.",
  ],
  check: {
    prompt:
      "Der Roboter hat die fünf Felder der oberen Zeile gemalt. Wo steht er?",
    answer: "Ganz rechts am Ende der Zeile.",
    distractors: [
      "In der Mitte der Zeile, über dem Stiel.",
      "Wieder am Start, oben links.",
    ],
    explanation:
      "Der Roboter fährt beim Malen der Zeile nach rechts und bleibt am letzten Feld stehen. Bevor er den Stiel malt, muss er deshalb zwei Felder zurück zur Mitte fahren.",
    misconception: "Der Roboter steht nach dem Malen dort, wo er weitermalen will",
  },
  maxBlocks: 18,
};

const pluszeichen: WorldTaskSpec = {
  id: "pixel-pluszeichen",
  title: "Das rote Plus",
  subtitle: "Von der Mitte in alle Richtungen",
  description:
    "Male ein Pluszeichen aus 5 Feldern: Die Mitte ist rot, die vier Arme sind blau. Der Roboter startet auf dem oberen Arm. Die Leinwand ist 3 Felder breit und 3 hoch. Die vier Ecken bleiben leer.",
  concept: "Sequenz: Hin und zurück in der richtigen Reihenfolge",
  difficulty: 2,
  setups: [pictureRule([".b.", "brb", ".b."], start(1, 0))],
  available: [...movesAll, "paint"],
  starter: "",
  solution: py(
    'paint("blue")',
    "go_down()",
    'paint("red")',
    "go_left()",
    'paint("blue")',
    "go_right()",
    "go_right()",
    'paint("blue")',
    "go_left()",
    "go_down()",
    'paint("blue")',
  ),
  hint: "Nach jedem Arm muss der Roboter zurück in die Mitte, ehe er zum nächsten Arm fährt.",
  tips: [
    "Die Mitte liegt unter dem Start. Von dort aus erreichst du jeden Arm mit einem Schritt.",
    "Male den oberen Arm, fahre in die Mitte und male sie rot. Gehe dann zu den anderen Armen und kehre jedes Mal zur Mitte zurück.",
    "Male zuerst den oberen Arm blau, fahre nach unten und male die Mitte rot. Danach folgt der linke Arm.",
  ],
  check: {
    prompt:
      "Der Roboter hat den linken Arm gemalt und soll den rechten malen. Wie weit muss er nach rechts fahren?",
    answer: "Zwei Felder, über die Mitte hinweg.",
    distractors: [
      "Ein Feld, in die Mitte der Leinwand.",
      "Drei Felder, bis zum Rand der Leinwand.",
    ],
    explanation:
      "Der linke Arm liegt zwei Felder vom rechten Arm entfernt, die Mitte liegt dazwischen. Der Roboter fährt deshalb zweimal nach rechts und malt erst dann.",
    misconception: "Das nächste Feld liegt immer ein Schritt weiter",
  },
  maxBlocks: 12,
};

const stufenweg: WorldTaskSpec = {
  id: "pixel-stufenweg",
  title: "Der Stufenweg",
  subtitle: "Rechts, unten, rechts, unten",
  description:
    "Male einen Weg wie eine Treppe aus 4 Stufen in Rot: Jede Stufe besteht aus 2 Feldern nebeneinander, die nächste beginnt eine Zeile tiefer. Der Roboter startet oben links. Die Leinwand ist 5 Felder breit und 4 hoch.",
  concept: "Sequenz: längere Folge planen",
  difficulty: 2,
  setups: [
    markedRule(["##...", ".##..", "..##.", "...##"], "red", start(0, 0)),
  ],
  available: [...movesAll, "paint"],
  starter: "",
  solution: py(
    'paint("red")',
    "go_right()",
    'paint("red")',
    "go_down()",
    'paint("red")',
    "go_right()",
    'paint("red")',
    "go_down()",
    'paint("red")',
    "go_right()",
    'paint("red")',
    "go_down()",
    'paint("red")',
    "go_right()",
    'paint("red")',
  ),
  hint: "Auf welchem Feld beginnt die zweite Stufe, und wie kommt der Roboter dorthin?",
  tips: [
    "Die zweite Stufe beginnt unter dem Ende der ersten. Der Roboter fährt also nach unten und nicht nach links.",
    "Jede Stufe heißt: malen, nach rechts fahren, malen. Dazwischen fährt der Roboter nach unten.",
    "Male das Startfeld rot, fahre nach rechts und male das zweite Feld rot. Dann fährt der Roboter nach unten.",
  ],
  check: {
    prompt: "Wie viele Felder hat der Weg insgesamt?",
    answer: "Acht Felder, vier Stufen mit je zwei.",
    distractors: [
      "Vier Felder: eins für jede Stufe.",
      "Zwölf Felder: drei für jede Stufe.",
    ],
    explanation:
      "Jede der 4 Stufen besteht aus 2 gemalten Feldern. Die zweite Stufe beginnt auf dem Feld unter dem Ende der ersten, es wird also kein Feld doppelt gemalt.",
    misconception: "Man zählt die Stufen statt der gemalten Felder",
  },
  maxBlocks: 16,
};

// ------------------------------------------------------------ Gartenkapitel 3

const fehlerLuecke: WorldTaskSpec = {
  id: "pixel-fehler-luecke",
  title: "Der Strich mit Lücke",
  subtitle: "Fehlersuche: Ein Feld bleibt leer",
  description:
    "Das Startprogramm soll einen Strich aus 5 schwarzen Feldern malen, lässt aber ein Feld leer. Finde den Fehler und bessere ihn aus. Der Roboter startet auf dem ersten Feld des Strichs. Sage vorher voraus, welches Feld leer bleibt.",
  concept: "Fehlersuche: Programm Schritt für Schritt nachverfolgen",
  difficulty: 2,
  setups: [
    markedRule(
      [".......", ".#####.", "......."],
      "black",
      start(1, 1),
    ),
  ],
  available: ["goLeft", "goRight", "paint"],
  starter: py(
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_right()",
    "go_right()",
    'paint("black")',
    "go_right()",
    'paint("black")',
  ),
  solution: py(
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_right()",
    'paint("black")',
    "go_right()",
    'paint("black")',
  ),
  hint: "Verfolge das Programm mit dem Finger: Welches Feld überspringt der Roboter, ohne zu malen?",
  tips: [
    "Gehe das Programm von oben nach unten durch. Auf welchem Feld steht der Roboter bei jedem Befehl?",
    "Zwischen zwei gemalten Feldern darf der Roboter nur einmal fahren. Suche die Stelle, an der er zweimal fährt.",
    "Zwischen den beiden Fahrten nach rechts fehlt der Befehl, der das Feld malt.",
  ],
  check: {
    prompt: "Welches Feld des Strichs bleibt beim Startprogramm leer?",
    answer: "Das dritte Feld: Der Roboter fährt dort ohne zu malen weiter.",
    distractors: [
      "Das letzte Feld: Der Roboter malt es nicht mehr.",
      "Das erste Feld: Der Roboter malt es nicht am Start.",
    ],
    explanation:
      "Das Programm malt das erste und das zweite Feld, fährt dann zweimal nach rechts und malt erst das vierte. Das dritte Feld wurde übersprungen. Ein fehlender Befehl lässt sich so durch Nachverfolgen finden.",
    misconception: "Wenn das Bild falsch ist, ist der letzte Befehl schuld",
  },
  maxBlocks: 10,
};

const fehlerSchlange: WorldTaskSpec = {
  id: "pixel-fehler-schlange",
  title: "Die Schlange",
  subtitle: "Fehlersuche: Das Programm bricht ab",
  description:
    "Das Startprogramm soll die ganze Leinwand (3 Felder breit, 3 hoch) in Schlangenlinien grün malen: erst nach rechts, dann nach links, dann wieder nach rechts. Es bricht aber ab. Finde den Fehler und bessere ihn aus. Der Roboter startet oben links.",
  concept: "Fehlersuche: Fehlermeldung lesen",
  difficulty: 2,
  setups: [
    markedRule(["###", "###", "###"], "green", start(0, 0), {
      rule: "full",
    }),
  ],
  available: ["goDown", "goLeft", "goRight", "paint"],
  starter: py(
    'paint("green")',
    "go_right()",
    'paint("green")',
    "go_right()",
    'paint("green")',
    "go_down()",
    'paint("green")',
    "go_right()",
    'paint("green")',
    "go_right()",
    'paint("green")',
    "go_down()",
    'paint("green")',
    "go_right()",
    'paint("green")',
    "go_right()",
    'paint("green")',
  ),
  solution: py(
    'paint("green")',
    "go_right()",
    'paint("green")',
    "go_right()",
    'paint("green")',
    "go_down()",
    'paint("green")',
    "go_left()",
    'paint("green")',
    "go_left()",
    'paint("green")',
    "go_down()",
    'paint("green")',
    "go_right()",
    'paint("green")',
    "go_right()",
    'paint("green")',
  ),
  hint: "Lies die Meldung: An welchem Rand steht der Roboter, und welche Fahrt wollte er danach machen?",
  tips: [
    "Die Meldung nennt den Rand, an dem der Roboter stehen bleibt. Welche Fahrt kommt danach im Programm?",
    "In der mittleren Zeile soll der Roboter in die andere Richtung malen als in der oberen.",
    "Ersetze in der mittleren Zeile die beiden Fahrten nach rechts durch Fahrten in die andere Richtung.",
  ],
  check: {
    prompt:
      "Der Roboter steht in der mittleren Zeile ganz rechts und fährt nach rechts. Was passiert?",
    answer: "Er stößt an den Rand, das Programm bricht ab.",
    distractors: [
      "Er springt an den Anfang der nächsten Zeile.",
      "Er bleibt stehen und malt das Feld noch einmal.",
    ],
    explanation:
      "Die Leinwand hat einen festen Rand. Fährt der Roboter darüber hinaus, meldet die Welt einen Fehler und das Programm endet. Die Meldung zeigt, wo der Roboter stand und in welche Richtung er wollte.",
    misconception: "Am Rand der Leinwand läuft der Roboter einfach weiter",
  },
  maxBlocks: 17,
};

const fehlerFahne: WorldTaskSpec = {
  id: "pixel-fehler-fahne",
  title: "Die Fahne",
  subtitle: "Fehlersuche: Das Bild stimmt nicht",
  description:
    "Das Startprogramm soll eine Fahne malen: ein Mast aus 4 schwarzen Feldern übereinander, daneben oben eine rote Fahne aus 2 mal 2 Feldern. Die Fahne sitzt aber zu tief. Finde den Fehler und bessere ihn aus. Der Roboter startet oben links.",
  concept: "Fehlersuche: falsche Anzahl an einer Stelle",
  difficulty: 2,
  setups: [
    pictureRule(["#rr.", "#rr.", "#...", "#..."], start(0, 0)),
  ],
  available: movesAll.concat("paint"),
  starter: py(
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_up()",
    "go_up()",
    "go_right()",
    'paint("red")',
    "go_right()",
    'paint("red")',
    "go_down()",
    'paint("red")',
    "go_left()",
    'paint("red")',
  ),
  solution: py(
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_down()",
    'paint("black")',
    "go_up()",
    "go_up()",
    "go_up()",
    "go_right()",
    'paint("red")',
    "go_right()",
    'paint("red")',
    "go_down()",
    'paint("red")',
    "go_left()",
    'paint("red")',
  ),
  hint: "Auf welchem Feld steht der Roboter, wenn er mit der roten Fahne beginnt?",
  tips: [
    "Vergleiche die Zielfarben mit dem Ergebnis: In welcher Zeile beginnt die rote Fahne?",
    "Der Roboter steht nach dem Mast unten. Die Fahne soll in der obersten Zeile beginnen.",
    "Zähle die Zeilen zwischen dem untersten Mastfeld und der obersten Zeile. So oft muss der Roboter nach oben fahren.",
  ],
  check: {
    prompt:
      "Der Roboter steht auf dem untersten Feld des Masts und soll in die oberste Zeile. Wie oft fährt er nach oben?",
    answer: "Dreimal, so viele Zeilen liegen über ihm.",
    distractors: [
      "Viermal, einmal je Mastfeld.",
      "Zweimal, so hoch ist die Fahne.",
    ],
    explanation:
      "Der Mast hat 4 Felder. Der Roboter steht auf dem untersten, über ihm liegen noch 3 Zeilen. Er muss also dreimal nach oben fahren, nicht viermal.",
    misconception: "Die Zahl der Fahrten ist so groß wie die Zahl der Felder",
  },
  maxBlocks: 20,
};

// ------------------------------------------------------------ Gartenkapitel 4

const langeLinie: WorldTaskSpec = {
  id: "pixel-lange-linie",
  title: "Die lange Linie",
  subtitle: "Aus acht gleichen Schritten wird eine Wiederholung",
  description:
    "Male eine Linie aus 8 blauen Feldern in die mittlere Zeile. Der Roboter startet auf dem ersten Feld der Linie. Die Leinwand ist 9 Felder breit und 3 hoch. Mit einer Wiederholung brauchst du nur 3 Blöcke.",
  concept: "Feste Wiederholung",
  difficulty: 2,
  setups: [
    markedRule(
      [".........", "########.", "........."],
      "blue",
      start(0, 1),
    ),
  ],
  available: ["goDown", "goLeft", "goRight", "paint", "repeat"],
  starter: "",
  solution: py("for _ in range(8):", '    paint("blue")', "    go_right()"),
  hint: "Welche zwei Befehle wiederholen sich bei jedem Feld der Linie?",
  tips: [
    "Jedes Feld der Linie wird gleich gemalt: malen, ein Feld nach rechts fahren.",
    "Setze diese beiden Befehle in eine Wiederholung. Die Zahl sagt, wie viele Felder die Linie hat.",
    "Beginne mit dem Block „wiederhole … mal“ und setze als Zahl die Länge der Linie ein.",
  ],
  check: {
    prompt:
      "Der Roboter wiederholt „malen, nach rechts fahren“ achtmal. Wo steht er danach?",
    answer: "Ein Feld rechts vom letzten gemalten Feld.",
    distractors: [
      "Auf dem letzten gemalten Feld der Linie.",
      "Wieder auf dem Startfeld der Linie.",
    ],
    explanation:
      "Nach jedem Malen fährt der Roboter ein Feld weiter, auch nach dem letzten. Darum steht er am Ende ein Feld hinter der Linie. Die Leinwand ist breit genug, deshalb gibt es keinen Fehler.",
    misconception: "Der Roboter bleibt nach der Schleife auf dem letzten Feld",
  },
  maxBlocks: 4,
  requirements: { types: ["repeat"] },
};

// ------------------------------------------------------------ Gartenkapitel 5

const zaun: WorldTaskSpec = {
  id: "pixel-zaun",
  title: "Der Zaun",
  subtitle: "Eine Wiederholung in der Wiederholung",
  description:
    "Male einen Zaun: 3 Pfosten aus je 3 schwarzen Feldern übereinander, dazwischen je eine leere Spalte. Der Roboter startet unten links, zwei Spalten vor dem ersten Pfosten. Nutze eine Wiederholung in einer Wiederholung.",
  concept: "Verschachtelte Wiederholung",
  difficulty: 3,
  setups: [
    markedRule(["..#.#.#", "..#.#.#", "..#.#.#"], "black", start(0, 2)),
  ],
  available: ["goUp", "goDown", "goLeft", "goRight", "paint", "repeat"],
  starter: "",
  solution: py(
    "for _ in range(3):",
    "    go_right()",
    "    go_right()",
    "    for _ in range(2):",
    '        paint("black")',
    "        go_up()",
    '    paint("black")',
    "    for _ in range(2):",
    "        go_down()",
  ),
  hint: "Ein Pfosten ist ein kleines Programm für sich. Wie oft brauchst du es, und was steht dazwischen?",
  tips: [
    "Schreibe zuerst nur das Programm für einen Pfosten: nach oben malen, dann wieder nach unten fahren.",
    "Vor jedem Pfosten fährt der Roboter zwei Spalten nach rechts. Beides zusammen wiederholst du dreimal.",
    "Die äußere Wiederholung läuft 3-mal. Sie beginnt mit zwei Fahrten nach rechts, danach folgt eine innere Wiederholung, die einen Pfosten malt.",
  ],
  check: {
    prompt:
      "Die äußere Wiederholung läuft dreimal, die innere zweimal je Pfosten. Wie oft läuft die innere insgesamt?",
    answer: "Sechsmal: zweimal in jedem der drei Durchgänge.",
    distractors: [
      "Zweimal: so oft, wie ihre Zahl sagt.",
      "Fünfmal: zweimal plus dreimal zusammen.",
    ],
    explanation:
      "Bei jedem Durchgang der äußeren Wiederholung startet die innere neu und läuft zweimal. Bei drei Durchgängen sind das 2 mal 3 gleich 6 Durchläufe.",
    misconception: "Die innere Wiederholung läuft nur einmal so oft wie ihre Zahl",
  },
  maxBlocks: 9,
  requirements: { types: ["repeat"], nested: true },
};

// ------------------------------------------------------------ Gartenkapitel 6

const fleckenRows = ["..##..", "..#..#", "......", "#....."];
const fleckenSetup: PixelSetup = {
  width: 6,
  height: 4,
  start: start(0, 0),
  rule: "picture",
  fill: "blue",
  marked: fleckenRows,
  picture: fleckenRows.map((row) =>
    [...row].map((letter) => (letter === "#" ? "." : "b")).join(""),
  ),
};
const visit = (count: number, body: string[]) =>
  py(
    `for _ in range(${count}):`,
    ...body.map((line) => `    ${line}`),
    "    next_field()",
  );

const fleckenLoeschen: WorldTaskSpec = {
  id: "pixel-flecken-loeschen",
  title: "Flecken löschen",
  subtitle: "Nur löschen, wenn das Feld markiert ist",
  description:
    "Die Leinwand ist blau gemalt, einige Felder sind schraffiert markiert. Lösche genau diese Felder, alle anderen bleiben blau. Die Leinwand ist 6 Felder breit und 4 hoch. Der Roboter fährt schon über alle 24 Felder. Ergänze, wann er löscht.",
  concept: "Einfache Bedingung mit einem Wahr-oder-falsch-Sensor",
  difficulty: 1,
  setups: [fleckenSetup],
  available: ["nextField", "erase", "repeat", "if", "isMarked"],
  starter: visit(24, []),
  solution: visit(24, ["if is_marked():", "    erase()"]),
  hint: "Der Sensor „Feld ist markiert“ ist wahr oder falsch. Wann soll der Roboter löschen?",
  tips: [
    "Der Roboter besucht jedes Feld einmal. An jedem Feld musst du entscheiden, ob gelöscht wird.",
    "Die Bedingung führt ihre Befehle nur aus, wenn „Feld ist markiert“ wahr ist. Auf allen anderen Feldern bleibt sie still.",
    "Setze in die Wiederholung vor „zum nächsten Feld“ den Block „wenn … dann“. Welche Bedingung und welcher Befehl gehören hinein?",
  ],
  check: {
    prompt:
      "Das Programm besucht 24 Felder, 5 davon sind markiert. Wie oft wird „Feld löschen“ ausgeführt?",
    answer: "Fünfmal: nur auf den markierten Feldern.",
    distractors: [
      "24-mal: auf jedem besuchten Feld einmal.",
      "Einmal: die Bedingung gilt nur beim ersten Feld.",
    ],
    explanation:
      "Die Bedingung wird an allen 24 Feldern geprüft, ihr Befehl läuft aber nur dort, wo der Sensor wahr liefert. Das sind die 5 markierten Felder.",
    misconception: "Befehle in einer Bedingung laufen auf jedem Feld",
  },
  maxBlocks: 5,
  requirements: { types: ["repeat", "if"] },
};

const rotBlauRows = ["#..#.", ".#.#.", "..#..", "##..#"];
const rotBlau: WorldTaskSpec = {
  id: "pixel-rot-oder-blau",
  title: "Rot oder blau",
  subtitle: "Zwei Möglichkeiten mit „sonst“",
  description:
    "Male alle markierten Felder rot und alle anderen Felder blau. Die Leinwand ist 5 Felder breit und 4 hoch. Der Roboter fährt schon über alle 20 Felder. Ergänze die Entscheidung mit „wenn … dann … sonst“. Male jedes Feld nur einmal.",
  concept: "Bedingung mit zwei Wegen",
  difficulty: 2,
  setups: [
    pictureRule(
      rotBlauRows.map((row) =>
        [...row].map((letter) => (letter === "#" ? "r" : "b")).join(""),
      ),
      start(0, 0),
      { marked: rotBlauRows },
    ),
  ],
  available: ["nextField", "paint", "repeat", "if", "isMarked"],
  starter: visit(20, []),
  solution: visit(20, [
    "if is_marked():",
    '    paint("red")',
    "else:",
    '    paint("blue")',
  ]),
  hint: "Auf jedem Feld wird genau eine der beiden Farben gemalt. Welche, entscheidet der Sensor.",
  tips: [
    "Jedes der 20 Felder bekommt eine Farbe. Es gibt kein Feld, das leer bleibt.",
    "Der Block „wenn … dann … sonst“ hat zwei Teile. Der Teil nach „dann“ läuft bei wahr, der Teil nach „sonst“ bei falsch.",
    "Setze „wenn … dann … sonst“ vor „zum nächsten Feld“. Welche Farbe gehört in welchen Teil?",
  ],
  check: {
    prompt:
      "Der Roboter steht auf einem markierten Feld und malt rot. Was geschieht mit dem Teil nach „sonst“?",
    answer: "Er wird auf diesem Feld nicht ausgeführt.",
    distractors: [
      "Er malt das Feld danach noch blau.",
      "Er malt das nächste Feld blau.",
    ],
    explanation:
      "Von den zwei Teilen läuft pro Feld genau einer. Ist das Feld markiert, läuft der Teil nach „dann“, der Teil nach „sonst“ wird übersprungen. Beim nächsten Feld entscheidet der Sensor neu.",
    misconception: "Beide Teile von „wenn … sonst“ laufen nacheinander",
  },
  maxBlocks: 6,
  requirements: { types: ["repeat", "if"], maxActions: 40 },
};

// ------------------------------------------------------------ Gartenkapitel 7

const streifen = (length: number): PixelSetup => ({
  width: 10,
  height: 2,
  start: start(0, 0),
  rule: "picture",
  marked: ["#".repeat(length) + ".".repeat(10 - length), ".".repeat(10)],
  picture: ["r".repeat(length) + ".".repeat(10 - length), ".".repeat(10)],
});
const markierterStreifen: WorldTaskSpec = {
  id: "pixel-markierter-streifen",
  title: "Der markierte Streifen",
  subtitle: "Wie lang er ist, weiß der Roboter nicht",
  description:
    "Male den markierten Streifen in der obersten Zeile rot. Der Roboter startet oben links auf dem ersten markierten Feld und fährt nach rechts, solange das Feld unter ihm markiert ist. Der Streifen ist jedes Mal anders lang: 3 bis 8 Felder.",
  concept: "Bedingte Wiederholung: solange eine Bedingung gilt",
  difficulty: 2,
  setups: [streifen(6), streifen(3), streifen(8)],
  available: ["goDown", "goRight", "paint", "isMarked", "while", "repeat"],
  starter: "",
  solution: py("while is_marked():", '    paint("red")', "    go_right()"),
  hint: "Der Roboter kennt die Länge nicht. Woran erkennt er, dass der Streifen zu Ende ist?",
  tips: [
    "Der Streifen ist jedes Mal anders lang. Eine feste Zahl in einer Wiederholung passt deshalb nicht.",
    "Der Block „solange“ wiederholt, solange seine Bedingung gilt. Der Sensor „Feld ist markiert“ sagt dem Roboter, ob er noch auf dem Streifen steht.",
    "Setze den Sensor „Feld ist markiert“ in den Block „solange“. Welche zwei Befehle braucht der Roboter auf jedem Feld des Streifens?",
  ],
  check: {
    prompt: "Wann hört „solange Feld ist markiert“ auf, den Roboter fahren zu lassen?",
    answer: "Sobald er auf einem Feld ohne Markierung steht.",
    distractors: [
      "Nach 6 Durchläufen, wie in der ersten Runde.",
      "Sobald er das Ende der Zeile erreicht.",
    ],
    explanation:
      "Vor jedem Durchlauf prüft „solange“ die Bedingung neu. Steht der Roboter auf einem Feld ohne Markierung, ist sie nicht mehr erfüllt und die Wiederholung endet, gleich nach wie vielen Feldern.",
    misconception: "Eine solange-Wiederholung läuft immer gleich oft",
  },
  maxBlocks: 4,
  requirements: { types: ["while"], extraRounds: 2 },
};

const regenSetup = (length: number): PixelSetup => ({
  width: 5,
  height: 8,
  start: start(2, 0),
  rule: "picture",
  marked: Array.from({ length: 8 }, (_, y) => (y < length ? "..#.." : ".....")),
  picture: Array.from({ length: 8 }, (_, y) =>
    y < length ? "..b.." : y === length ? "..#.." : ".....",
  ),
});
const regentropfen: WorldTaskSpec = {
  id: "pixel-regentropfen",
  title: "Der Regentropfen",
  subtitle: "Fallen, bis der Boden kommt",
  description:
    "Ein Regentropfen fällt durch die markierten Felder einer Spalte. Male sie blau und das Feld darunter, den Boden, schwarz. Der Roboter startet oben in der mittleren Spalte. Die markierte Strecke ist jedes Mal anders lang: 2 bis 7 Felder.",
  concept: "Bedingte Wiederholung mit Abschluss nach der Schleife",
  difficulty: 2,
  setups: [regenSetup(5), regenSetup(2), regenSetup(7)],
  available: ["goUp", "goDown", "paint", "isMarked", "while", "repeat"],
  starter: "",
  solution: py(
    "while is_marked():",
    '    paint("blue")',
    "    go_down()",
    'paint("black")',
  ),
  hint: "Auf welchem Feld endet die Wiederholung, und was ist dort noch nicht gemalt?",
  tips: [
    "Die markierte Strecke ist mal kürzer, mal länger. Der Roboter muss ihr Ende selbst erkennen.",
    "Wiederhole „malen und nach unten fahren“, solange das Feld markiert ist. Den Boden malst du danach.",
    "Nach der Wiederholung steht der Roboter auf dem ersten Feld ohne Markierung, dem Boden. Male es dort schwarz.",
  ],
  check: {
    prompt:
      "Auf welchem Feld steht der Roboter, wenn „solange Feld ist markiert“ endet?",
    answer: "Auf dem Boden, dem ersten Feld ohne Markierung.",
    distractors: [
      "Auf dem letzten markierten Feld darüber.",
      "Wieder am Start oben in der Spalte.",
    ],
    explanation:
      "Der Roboter fährt nach jedem Malen ein Feld weiter und prüft dann die Bedingung. Er erreicht den Boden, bevor er ihn malen konnte. Darum steht der Befehl für den Boden hinter der Wiederholung.",
    misconception: "Die Wiederholung endet auf dem letzten gemalten Feld",
  },
  maxBlocks: 5,
  requirements: { types: ["while"], extraRounds: 2 },
};

/** Weg mit Ecke: `across` Felder nach rechts (mit dem Eckfeld), danach `down` Felder nach unten. */
const wegMitEcke = (across: number, down: number): PixelSetup => ({
  width: 8,
  height: 7,
  start: start(0, 0),
  rule: "picture",
  marked: Array.from({ length: 7 }, (_, y) =>
    y === 0
      ? "#".repeat(across) + ".".repeat(8 - across)
      : y <= down
        ? ".".repeat(across - 1) + "#" + ".".repeat(8 - across)
        : ".".repeat(8),
  ),
  picture: Array.from({ length: 7 }, (_, y) =>
    y === 0
      ? "g".repeat(across) + ".".repeat(8 - across)
      : y <= down
        ? ".".repeat(across - 1) + "g" + ".".repeat(8 - across)
        : ".".repeat(8),
  ),
});
const markierterWeg: WorldTaskSpec = {
  id: "pixel-markierter-weg",
  title: "Der markierte Weg",
  subtitle: "Zwei Wiederholungen nacheinander",
  description:
    "Male den markierten Weg grün: erst nach rechts bis zur Ecke, dann nach unten. Der Roboter startet oben links. Der Weg ist jedes Mal anders lang: 3 bis 7 Felder nach rechts (mit dem Eckfeld), danach 2 bis 4 Felder nach unten.",
  concept: "Zwei bedingte Wiederholungen hintereinander",
  difficulty: 2,
  setups: [wegMitEcke(6, 3), wegMitEcke(3, 4), wegMitEcke(7, 2)],
  available: ["goDown", "goLeft", "goRight", "paint", "isMarked", "while", "repeat"],
  starter: "",
  solution: py(
    "while is_marked():",
    '    paint("green")',
    "    go_right()",
    "go_left()",
    "while is_marked():",
    '    paint("green")',
    "    go_down()",
  ),
  hint: "Auf welchem Feld steht der Roboter, wenn die erste Wiederholung endet, und was prüft die zweite dort?",
  tips: [
    "Der Weg hat zwei Strecken, jede mit eigener Länge. Für jede Strecke brauchst du eine eigene Wiederholung.",
    "Die erste Wiederholung endet erst auf einem Feld ohne Markierung, rechts neben der Ecke. Von dort aus geht es nicht nach unten weiter.",
    "Fahre nach der ersten Wiederholung einmal nach links, zurück auf das Eckfeld. Dann beginnt die zweite Wiederholung.",
  ],
  check: {
    prompt: "Wo steht der Roboter, wenn die erste Wiederholung endet?",
    answer: "Auf dem ersten Feld ohne Markierung, neben der Ecke.",
    distractors: [
      "Auf dem Eckfeld, dem letzten markierten Feld.",
      "Wieder am Anfang der obersten Zeile.",
    ],
    explanation:
      "Die Wiederholung läuft, solange das Feld markiert ist. Der Roboter fährt nach dem Malen der Ecke noch ein Feld weiter und erkennt erst dort, dass der Weg zu Ende ist. Darum muss er für die zweite Strecke erst zurück zur Ecke.",
    misconception: "Eine Wiederholung endet auf dem letzten Feld, das sie bearbeitet hat",
  },
  maxBlocks: 8,
  requirements: { types: ["while"], extraRounds: 2 },
};

// ------------------------------------------------------------ Gartenkapitel 9

const wachsendeSaeulen: WorldTaskSpec = {
  id: "pixel-wachsende-saeulen",
  title: "Wachsende Säulen",
  subtitle: "Die Zählvariable ist die Höhe",
  description:
    "Male vier blaue Säulen nebeneinander, die immer um ein Feld höher werden: 1, 2, 3 und 4 Felder. Die Leinwand ist 5 Felder breit und 5 hoch. Der Roboter startet unten links auf einem freien Feld. Nutze den „für“-Block.",
  concept: "Zählschleife: die Zählvariable als Anzahl",
  difficulty: 3,
  setups: [
    markedRule(
      [".....", "....#", "...##", "..###", ".####"].map((row) => row),
      "blue",
      start(0, 4),
    ),
  ],
  available: ["goUp", "goDown", "goRight", "paint", "repeat", "for", "set"],
  starter: "",
  solution: py(
    "for i in range(1, 5):",
    "    go_right()",
    "    for _ in range(i):",
    '        paint("blue")',
    "        go_up()",
    "    for _ in range(i):",
    "        go_down()",
  ),
  hint: "Welche Zahl ist in jedem Durchgang des „für“-Blocks gleichzeitig die Höhe der Säule?",
  tips: [
    "Die Säulen sind 1, 2, 3 und 4 Felder hoch. Die Zählvariable des „für“-Blocks nimmt genau diese Werte an.",
    "Lass die Zählvariable von 1 bis vor 5 laufen. Pro Durchgang fährt der Roboter eine Spalte weiter, malt die Säule und kommt zurück nach unten.",
    "Setze im „für“-Block zuerst „nach rechts fahren“. Danach folgt eine Wiederholung, die so oft läuft, wie die Zählvariable sagt.",
  ],
  check: {
    prompt:
      "Der „für“-Block zählt von 1 bis vor 5. Wie hoch wird die Säule im dritten Durchgang?",
    answer: "3 Felder hoch, wie der Wert der Zählvariable.",
    distractors: [
      "2 Felder hoch, wie im Durchgang davor.",
      "4 Felder hoch, wie der letzte Wert.",
    ],
    explanation:
      "Die Zählvariable hat im ersten Durchgang den Wert 1, im zweiten 2 und im dritten 3. Weil sie als Anzahl der Wiederholungen dient, wird die dritte Säule 3 Felder hoch.",
    misconception: "Die Zählvariable beginnt immer bei 0",
  },
  maxBlocks: 9,
  requirements: { types: ["for"], nested: true, tragend: ["for"] },
};

const wachsendeAbstaende: WorldTaskSpec = {
  id: "pixel-wachsende-abstaende",
  title: "Wachsende Abstände",
  subtitle: "Mit dem Zähler immer weiter fahren",
  description:
    "Male 5 schwarze Punkte in die oberste Zeile: Der erste ist das Startfeld, danach liegt jeder Punkt 1, 2, 3 und 4 Felder weiter rechts. Die Leinwand ist 11 Felder breit. Der Roboter startet oben links. Nutze den „für“-Block.",
  concept: "Zählschleife: die Zählvariable als Weglänge",
  difficulty: 3,
  setups: [
    markedRule(
      ["##.#..#...#", "..........."],
      "black",
      start(0, 0),
    ),
  ],
  available: ["goDown", "goRight", "paint", "repeat", "for", "set"],
  starter: "",
  solution: py(
    'paint("black")',
    "for i in range(1, 5):",
    "    for _ in range(i):",
    "        go_right()",
    '    paint("black")',
  ),
  hint: "Wie viele Felder fährt der Roboter im ersten, zweiten, dritten und vierten Durchgang?",
  tips: [
    "Der Abstand wächst: 1, 2, 3, 4 Felder. Die Zählvariable des „für“-Blocks wächst genauso.",
    "Male das Startfeld vor dem „für“-Block. Pro Durchgang fährt der Roboter so viele Felder nach rechts, wie die Zählvariable sagt, und malt.",
    "Lass die Zählvariable von 1 bis vor 5 laufen. Im Block steht zuerst eine Wiederholung mit der Zählvariable als Anzahl.",
  ],
  check: {
    prompt: "Wie viele Felder fährt der Roboter insgesamt nach rechts?",
    answer: "Zehn Felder: 1 plus 2 plus 3 plus 4.",
    distractors: [
      "Vier Felder: einmal je Durchgang.",
      "Fünf Felder: so viele wie Punkte.",
    ],
    explanation:
      "In den vier Durchgängen fährt der Roboter 1, 2, 3 und 4 Felder. Zusammen sind das 10 Felder, der letzte Punkt liegt also in Spalte 10, ganz rechts auf der Leinwand.",
    misconception: "Jeder Durchgang fährt gleich weit",
  },
  maxBlocks: 7,
  requirements: { types: ["for"], nested: true, tragend: ["for"] },
};

// ----------------------------------------------------------- Gartenkapitel 10

const stempel: WorldTaskSpec = {
  id: "pixel-plus-funktion",
  title: "Das Plus als Funktion",
  subtitle: "Eine Funktion, dreimal aufgerufen",
  description:
    "Male drei rote Pluszeichen nebeneinander. Jedes besteht aus 5 Feldern, zwischen zwei Pluszeichen liegt eine leere Spalte. Der Roboter startet auf der Mitte des ersten Plus. Schreibe eine Funktion „kreuz“, die ein Plus malt und in dessen Mitte endet.",
  concept: "Funktion definieren und mehrmals aufrufen",
  difficulty: 4,
  setups: [
    markedRule(
      [".#...#...#.", "###.###.###", ".#...#...#."],
      "red",
      start(1, 1),
    ),
  ],
  available: [...movesAll, "paint", "repeat", "define", "call"],
  starter: "",
  solution: py(
    "def kreuz():",
    '    paint("red")',
    "    go_up()",
    '    paint("red")',
    "    go_down()",
    "    go_down()",
    '    paint("red")',
    "    go_up()",
    "    go_left()",
    '    paint("red")',
    "    go_right()",
    "    go_right()",
    '    paint("red")',
    "    go_left()",
    "",
    "kreuz()",
    "for _ in range(4):",
    "    go_right()",
    "kreuz()",
    "for _ in range(4):",
    "    go_right()",
    "kreuz()",
  ),
  hint: "Wo muss der Roboter am Ende der Funktion stehen, damit der nächste Aufruf an der richtigen Stelle beginnt?",
  tips: [
    "Die drei Pluszeichen sind gleich. Du musst das Plus nur einmal beschreiben und dann dreimal benutzen.",
    "Schreibe zuerst die Funktion für ein Plus, von der Mitte aus. Am Ende kehrt der Roboter in die Mitte zurück. Dann fährst du zur nächsten Mitte.",
    "Zwischen zwei Mitten liegen 4 Felder. Rufe die Funktion auf, fahre 4 Felder nach rechts und rufe sie wieder auf.",
  ],
  check: {
    prompt:
      "Die Funktion malt 5 Felder. Wie oft steht „Feld malen in …“ im ganzen Programm?",
    answer: "Fünfmal, nur in der Funktion.",
    distractors: [
      "Fünfzehnmal, in jedem Plus fünfmal.",
      "Dreimal, einmal für jedes Plus.",
    ],
    explanation:
      "Die Befehle zum Malen stehen nur einmal in der Funktion. Wer die Funktion aufruft, führt sie aus, ohne sie noch einmal zu schreiben. Das spart Blöcke und Fehler.",
    misconception: "Jeder Aufruf braucht eine eigene Kopie der Befehle",
  },
  maxBlocks: 24,
  requirements: { types: ["define"] },
};

const dreiBalken: WorldTaskSpec = {
  id: "pixel-balken-funktion",
  title: "Drei Balken",
  subtitle: "Eine Funktion mit der Länge als Parameter",
  description:
    "Male drei blaue Balken untereinander, jeder beginnt am linken Rand: Sie sind 5, 3 und 4 Felder lang. Der Roboter startet oben links. Schreibe eine Funktion „balken“ mit dem Parameter „laenge“. Nach einem Balken steht der Roboter wieder am Anfang seiner Zeile.",
  concept: "Funktion mit einem Parameter",
  difficulty: 4,
  setups: [
    markedRule(["#####.", "###...", "####.."], "blue", start(0, 0)),
  ],
  available: ["goDown", "goLeft", "goRight", "paint", "repeat", "define", "call", "set"],
  starter: "",
  solution: py(
    "def balken(laenge):",
    "    for _ in range(laenge):",
    '        paint("blue")',
    "        go_right()",
    "    for _ in range(laenge):",
    "        go_left()",
    "",
    "balken(5)",
    "go_down()",
    "balken(3)",
    "go_down()",
    "balken(4)",
  ),
  hint: "Was ist bei jedem Balken anders, und was bleibt gleich? Der Parameter nimmt das Verschiedene auf.",
  tips: [
    "Alle drei Balken werden gleich gemalt, nur die Länge ist verschieden.",
    "Die Funktion malt „laenge“ Felder und fährt danach genauso weit zurück. So beginnt der nächste Balken eine Zeile tiefer am Rand.",
    "Rufe die Funktion mit 5 auf, fahre eine Zeile nach unten und rufe sie mit 3 auf. Dann folgt der dritte Balken.",
  ],
  check: {
    prompt:
      "Die Funktion läuft mit „laenge“ gleich 3. Wie oft fährt der Roboter dabei insgesamt?",
    answer: "Sechsmal: dreimal vor und dreimal zurück.",
    distractors: [
      "Dreimal: nur einmal je Balkenfeld.",
      "Neunmal: dreimal je Befehl im Balken.",
    ],
    explanation:
      "Beide Wiederholungen der Funktion laufen „laenge“-mal: die erste malt und fährt nach rechts, die zweite fährt zurück. Bei 3 sind das 3 plus 3 gleich 6 Fahrten.",
    misconception: "Der Parameter gilt nur für eine Wiederholung der Funktion",
  },
  maxBlocks: 14,
  requirements: { types: ["define", "repeat"], parameter: true },
};

const zweiRechtecke: WorldTaskSpec = {
  id: "pixel-rechtecke",
  title: "Zwei Rechtecke",
  subtitle: "Eine Funktion mit Breite und Höhe",
  description:
    "Male zwei gelbe Rechtecke nebeneinander: 5 Felder breit und 2 hoch, dann 3 breit und 4 hoch, dazwischen eine leere Spalte. Der Roboter startet unten links im ersten Rechteck. Schreibe eine Funktion „rechteck“ mit den Parametern „breite“ und „hoehe“.",
  concept: "Funktion mit zwei Parametern",
  difficulty: 4,
  setups: [
    markedRule(
      [
        "..........",
        "......###.",
        "......###.",
        "#####.###.",
        "#####.###.",
      ],
      "yellow",
      start(0, 4),
    ),
  ],
  available: [
    "goUp",
    "goDown",
    "goLeft",
    "goRight",
    "paint",
    "repeat",
    "define",
    "call",
    "set",
  ],
  starter: "",
  solution: py(
    "def rechteck(breite, hoehe):",
    "    for _ in range(hoehe):",
    "        for _ in range(breite):",
    '            paint("yellow")',
    "            go_right()",
    "        for _ in range(breite):",
    "            go_left()",
    "        go_up()",
    "    for _ in range(hoehe):",
    "        go_down()",
    "",
    "rechteck(5, 2)",
    "for _ in range(6):",
    "    go_right()",
    "rechteck(3, 4)",
  ),
  hint: "Das Rechteck besteht aus Zeilen. Welche der beiden Zahlen bestimmt, wie viele Zeilen es sind?",
  tips: [
    "Beide Rechtecke sind gleich gebaut, nur Breite und Höhe sind anders. Beides werden Parameter.",
    "Male in der Funktion eine Zeile von „breite“ Feldern, fahre zurück und eine Zeile höher. Das wiederholst du „hoehe“-mal. Zum Schluss fährt der Roboter wieder nach unten.",
    "Die äußere Wiederholung läuft „hoehe“-mal, die innere „breite“-mal. Nach dem ersten Aufruf fährt der Roboter 6 Felder nach rechts.",
  ],
  check: {
    prompt: "Wie viele Felder malt der Aufruf mit Breite 3 und Höhe 4?",
    answer: "Zwölf Felder: vier Zeilen mit je drei Feldern.",
    distractors: [
      "Sieben Felder: drei plus vier zusammen.",
      "Vier Felder: eine einzige Zeile.",
    ],
    explanation:
      "Die äußere Wiederholung läuft viermal, bei jeder Zeile malt die innere dreimal. Das sind 4 mal 3 gleich 12 Felder. Die Parameter wirken wie Maße: Breite mal Höhe.",
    misconception: "Die Zahl der Felder ist die Summe aus Breite und Höhe",
  },
  maxBlocks: 17,
  requirements: { types: ["define", "repeat"], parameter: true, nested: true },
};

// ----------------------------------------------------------- Gartenkapitel 11

const auftrag = (direction: "waagerecht" | "senkrecht", count: number): PixelSetup => ({
  width: 6,
  height: 6,
  start: start(0, 0),
  rule: "picture",
  picture: Array.from({ length: 6 }, (_, y) =>
    direction === "waagerecht"
      ? y === 0
        ? "#".repeat(count) + ".".repeat(6 - count)
        : "......"
      : y < count
        ? "#....."
        : "......",
  ),
  inputs: [direction, count],
});
const linieNachAuftrag: WorldTaskSpec = {
  id: "pixel-linie-nach-auftrag",
  title: "Linie nach Auftrag",
  subtitle: "Ein Text und eine Zahl kommen als Eingabe",
  description:
    "Male eine schwarze Linie ab dem Start oben links. Du bekommst zwei Eingaben: zuerst die Richtung als Text, „waagerecht“ (nach rechts) oder „senkrecht“ (nach unten), dann die Zahl der Felder (2 bis 5). Die Leinwand ist 6 Felder breit und 6 hoch.",
  concept: "Eingabe lesen: Text und Zahl",
  difficulty: 2,
  setups: [
    auftrag("waagerecht", 4),
    auftrag("senkrecht", 5),
    auftrag("waagerecht", 2),
  ],
  available: [
    "goDown",
    "goRight",
    "paint",
    "read",
    "repeat",
    "if",
    "logic",
    "set",
  ],
  starter: "",
  solution: py(
    "richtung = read()",
    "anzahl = read()",
    'if richtung == "waagerecht":',
    "    for _ in range(anzahl):",
    '        paint("black")',
    "        go_right()",
    "else:",
    "    for _ in range(anzahl):",
    '        paint("black")',
    "        go_down()",
  ),
  hint: "Der Text entscheidet, in welche Richtung der Roboter fährt. Womit kannst du einen Text prüfen?",
  tips: [
    "Die zwei Eingaben kommen in einer festen Reihenfolge: erst die Richtung, dann die Zahl.",
    "Speichere beide Eingaben in je einer Variablen. Vergleiche dann den Text mit „waagerecht“ und wähle mit „wenn … dann … sonst“ die Richtung.",
    "Lies die Richtung mit „nächste Eingabe“ in eine Variable, dann die Zahl in eine zweite. Danach folgt der Block „wenn … dann … sonst“.",
  ],
  check: {
    prompt: "Die Eingaben sind „senkrecht“ und 3. Was malt das Programm?",
    answer: "Drei Felder untereinander ab dem Start.",
    distractors: [
      "Drei Felder nebeneinander ab dem Start.",
      "Drei Felder, aber nur halb gemalt.",
    ],
    explanation:
      "Der Text „senkrecht“ ist nicht gleich „waagerecht“. Darum läuft der Teil nach „sonst“, und der Roboter fährt dreimal nach unten. Eine andere Eingabe ergibt ein anderes Bild, ohne dass sich das Programm ändert.",
    misconception: "Ein Programm kann nur mit Zahlen entscheiden",
  },
  maxBlocks: 12,
  requirements: { types: ["if"], extraRounds: 2 },
};

const wortSetup = (word: string): PixelSetup => ({
  width: 8,
  height: 2,
  start: start(0, 0),
  rule: "picture",
  picture: ["#".repeat(word.length) + ".".repeat(8 - word.length), "........"],
  inputs: [word],
});
const wortBalken: WorldTaskSpec = {
  id: "pixel-wortbalken",
  title: "Wortlänge als Balken",
  subtitle: "Ein Wort wird zu einer Zahl",
  description:
    "Die Eingabe ist ein Wort mit 4 bis 7 Buchstaben. Male in der obersten Zeile für jeden Buchstaben ein schwarzes Feld. Der Roboter startet oben links. Die Leinwand ist 8 Felder breit. Der Block „Länge von …“ zählt die Buchstaben.",
  concept: "Eingabe als Text, Länge eines Textes",
  difficulty: 2,
  setups: [wortSetup("Roboter"), wortSetup("Bild"), wortSetup("Malen")],
  available: ["goDown", "goRight", "paint", "read", "repeat", "length", "set"],
  starter: "",
  solution: py(
    "wort = read()",
    "for _ in range(length(wort)):",
    '    paint("black")',
    "    go_right()",
  ),
  hint: "Welche Zahl braucht die Wiederholung, wenn jeder Buchstabe ein Feld bekommt?",
  tips: [
    "Das Wort ist jedes Mal ein anderes, seine Länge auch. Das Programm muss sie selbst bestimmen.",
    "Der Block „Länge von …“ liefert die Zahl der Buchstaben eines Textes. Diese Zahl ist die Anzahl der Wiederholungen.",
    "Lies das Wort mit „nächste Eingabe“ in eine Variable. Setze „Länge von“ dieser Variablen in die Wiederholung.",
  ],
  check: {
    prompt: "Das Wort ist „Malen“. Welche Zahl liefert „Länge von …“?",
    answer: "5, so viele Buchstaben hat das Wort.",
    distractors: [
      "1, das Wort ist ein einziger Text.",
      "6, ein Buchstabe mehr als das Wort hat.",
    ],
    explanation:
      "„Länge von“ zählt die Zeichen eines Textes. „Malen“ hat die Buchstaben M, a, l, e und n, also 5. Das Programm malt darum 5 Felder.",
    misconception: "Ein Text hat immer die Länge 1",
  },
  maxBlocks: 5,
  requirements: { types: ["repeat"], extraRounds: 2 },
};

// ------------------------------------------------------------------ Einordnung

export const MUSTER_NEU: NeueAufgabe[] = [
  { after: "pixel-erster-strich", spec: ampel },
  { after: "pixel-ampel", spec: ecke },
  { after: "pixel-ecke", spec: buchstabeT },
  { after: "pixel-buchstabe-t", spec: pluszeichen },
  { after: "pixel-pluszeichen", spec: stufenweg },
  { after: "pixel-stufenweg", spec: fehlerLuecke },
  { after: "pixel-fehler-luecke", spec: fehlerSchlange },
  { after: "pixel-fehler-schlange", spec: fehlerFahne },
  { after: "pixel-fehler-fahne", spec: langeLinie },
  { after: "pixel-winkel", spec: zaun },
  { after: "pixel-streifen-zeilen", spec: stempel },
  { after: "pixel-plus-funktion", spec: dreiBalken },
  { after: "pixel-balken-funktion", spec: zweiRechtecke },
];
export const BEDINGT_NEU: NeueAufgabe[] = [
  { after: "pixel-markierte-felder", spec: fleckenLoeschen },
  { after: "pixel-flecken-loeschen", spec: rotBlau },
  { after: "pixel-rot-oder-blau", spec: markierterStreifen },
  { after: "pixel-markierter-streifen", spec: regentropfen },
  { after: "pixel-regentropfen", spec: markierterWeg },
];
export const DATEN_NEU: NeueAufgabe[] = [
  { after: "pixel-zwei-saeulen", spec: linieNachAuftrag },
  { after: "pixel-linie-nach-auftrag", spec: wortBalken },
  { after: "pixel-saeulendiagramm", spec: wachsendeSaeulen },
  { after: "pixel-wachsende-saeulen", spec: wachsendeAbstaende },
];

/** Ids der neuen Aufgaben, deren Welt je Runde wechselt: der Umgang mit unbekannten Werten ist dort das Lernziel. */
export const NEU_VARIABEL = [
  "pixel-markierter-streifen",
  "pixel-regentropfen",
  "pixel-markierter-weg",
  "pixel-linie-nach-auftrag",
  "pixel-wortbalken",
];
