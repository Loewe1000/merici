import { worldTasks } from "./worldTasks.ts";
import type { TurtleSetup } from "./turtle.ts";
import { figure, fixed, type Pen } from "./turtleFigures.ts";

const drawing = ["forward", "turnLeft", "turnRight"];
const recursion = ["define", "call", "set", "if", "logic", "math"];

/** Die Zielfiguren entstehen mit denselben Rekursionen wie die Referenzlösungen. */
const stairs = (n: number) => (pen: Pen) => {
  if (n <= 0) return;
  pen.forward(20);
  pen.right(90);
  pen.forward(20);
  pen.left(90);
  stairs(n - 1)(pen);
};
/** Stufe hinauf, kleinere Pyramide, Stufe hinunter: Nach dem Selbstaufruf geht es weiter. */
const pyramid = (n: number) => (pen: Pen) => {
  if (n <= 0) return;
  pen.forward(20);
  pen.right(90);
  pen.forward(20);
  pen.left(90);
  pyramid(n - 1)(pen);
  pen.right(90);
  pen.forward(20);
  pen.right(90);
  pen.forward(20);
  pen.left(180);
};
const spiralFrom = (side: number) => (pen: Pen) => {
  if (side >= 120) return;
  pen.forward(side);
  pen.right(90);
  spiralFrom(side + 10)(pen);
};
const tree = (length: number, depth: number) => (pen: Pen) => {
  if (depth <= 0) return;
  pen.forward(length);
  pen.left(30);
  tree(length * 0.7, depth - 1)(pen);
  pen.right(60);
  tree(length * 0.7, depth - 1)(pen);
  pen.left(30);
  pen.forward(-length);
};
const koch =
  (length: number, depth: number, left = true) =>
  (pen: Pen) => {
    const [first, second] = left
      ? [pen.left, pen.right]
      : [pen.right, pen.left];
    if (depth === 0) return pen.forward(length);
    koch(length / 3, depth - 1, left)(pen);
    first(60);
    koch(length / 3, depth - 1, left)(pen);
    second(120);
    koch(length / 3, depth - 1, left)(pen);
    first(60);
    koch(length / 3, depth - 1, left)(pen);
  };
const sierpinski = (side: number, depth: number) => (pen: Pen) => {
  if (depth <= 0) return;
  for (let i = 0; i < 3; i++) {
    sierpinski(side / 2, depth - 1)(pen);
    pen.forward(side);
    pen.right(120);
  }
};
const tree3 = (length: number, depth: number) => (pen: Pen) => {
  if (depth <= 0) return;
  pen.forward(length);
  pen.left(40);
  tree3(length * 0.6, depth - 1)(pen);
  pen.right(40);
  tree3(length * 0.6, depth - 1)(pen);
  pen.right(40);
  tree3(length * 0.6, depth - 1)(pen);
  pen.left(40);
  pen.forward(-length);
};
const greenTree = (length: number, depth: number) => (pen: Pen) => {
  if (depth === 1) {
    pen.colour("green");
    pen.forward(length);
    pen.forward(-length);
    pen.colour("black");
    return;
  }
  pen.forward(length);
  pen.left(30);
  greenTree(length * 0.7, depth - 1)(pen);
  pen.right(60);
  greenTree(length * 0.7, depth - 1)(pen);
  pen.left(30);
  pen.forward(-length);
};

const stairsFigure = figure(stairs(5));
const pyramidFigure = figure(pyramid(4));
const spiralFigure = figure(spiralFrom(10));
const treeFigure = figure(tree(60, 3));
const bigTreeFigure = figure(tree(50, 4));
const kochFigure = figure(koch(180, 2));
const snowflakeFigure = figure((pen) => {
  for (let i = 0; i < 3; i++) {
    koch(120, 2)(pen);
    pen.right(120);
  }
});
const sierpinskiFigure = figure(sierpinski(160, 3));
const tree3Figure = figure(tree3(50, 3));
const markStairsFigure = (stairs: number) =>
  figure((pen) => {
    for (let i = 0; i < stairs; i++) {
      pen.forward(30);
      pen.right(90);
      pen.forward(20);
      pen.left(90);
    }
  });
/** Ziel der Treppe: die feste Höhe y = 100. Je nach Startpunkt braucht sie 6, 4 oder 3 Stufen. */
const markStairsRounds: TurtleSetup[] = [
  { x: -50, y: -80, stairs: 6 },
  { x: 10, y: -20, stairs: 4 },
  { x: -20, y: 10, stairs: 3 },
].map(({ x, y, stairs }) => ({
  target: markStairsFigure(stairs),
  start: { x, y, heading: 0 },
  random: { x: [x - 10, x + 10], y: [y, y], headings: [0] },
}));
const greenTreeFigure = figure(greenTree(50, 4));

const treeCode = (condition: string) =>
  `def baum(laenge, tiefe):\n    if ${condition}:\n        forward(laenge)\n        turn_left(30)\n        baum(laenge * 0.7, tiefe - 1)\n        turn_right(60)\n        baum(laenge * 0.7, tiefe - 1)\n        turn_left(30)\n        forward(-laenge)\n`;
const kochCode = (first: string, second: string) =>
  `def koch(laenge, tiefe):\n    if tiefe == 0:\n        forward(laenge)\n    else:\n        koch(laenge / 3, tiefe - 1)\n        ${first}(60)\n        koch(laenge / 3, tiefe - 1)\n        ${second}(120)\n        koch(laenge / 3, tiefe - 1)\n        ${first}(60)\n        koch(laenge / 3, tiefe - 1)\n`;

const requires = {
  types: ["define", "call", "if"],
  parameter: true,
  recursive: true,
};

/** Kapitel „Fraktale“: Rekursion mit Basisfall, Selbstähnlichkeit. Die Tiefen sind klein gewählt (Schrittgrenze). */
const fraktale = worldTasks("turtle", "welt-turtle-fraktale", [
  {
    id: "turtle-treppe-rekursiv",
    title: "Die Treppe, rekursiv",
    subtitle: "Eine Funktion ruft sich selbst auf",
    description:
      "Ruft sich eine Funktion selbst auf, heißt das Rekursion. Schreibe treppe(n), die eine Stufe zeichnet (20 geradeaus, 20 nach rechts) und sich für die restlichen Stufen selbst aufruft, bei n gleich 0 passiert nichts (Basisfall). Rufe treppe(5) auf.",
    concept: "Rekursion mit Basisfall",
    difficulty: 4,
    setups: fixed(stairsFigure),
    available: [...drawing, ...recursion, "return"],
    // „if n == 0: return“ ist ein üblicher Basisfall; ohne Ablenker-Eintrag blendet der Vorrat den Block aus.
    distractors: ["return"],
    starter:
      "def treppe(n):\n    forward(20)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n",
    solution:
      "def treppe(n):\n    if n > 0:\n        forward(20)\n        turn_right(90)\n        forward(20)\n        turn_left(90)\n        treppe(n - 1)\n\ntreppe(5)\n",
    hint: "Was muss in der Funktion stehen, damit sie irgendwann aufhört, sich selbst aufzurufen?",
    tips: [
      "Zeichne eine Stufe, nach der die Schildkröte wieder wie vorher schaut, und lass die Funktion den Rest der Treppe selbst zeichnen.",
      "Der Rest der Treppe hat eine Stufe weniger. Ist keine Stufe mehr übrig, soll nichts mehr passieren.",
      "Wenn n größer als 0 ist: Stufe zeichnen, dann treppe mit n minus 1 aufrufen.",
    ],
    check: {
      prompt:
        "Was geschieht bei treppe(0), wenn die Bedingung „n größer als 0“ heißt?",
      answer: "Nichts: Die Bedingung ist falsch, die Funktion endet sofort.",
      distractors: [
        "Eine Stufe wird gezeichnet, denn der erste Aufruf läuft immer vollständig.",
        "Die Funktion ruft treppe(−1) auf und zeichnet dabei eine halbe Stufe.",
      ],
      explanation:
        "Bei n gleich 0 ist die Bedingung nicht erfüllt, der Rumpf wird übersprungen und es gibt keinen weiteren Aufruf. Das ist der Basisfall, der die Rekursion beendet.",
      misconception:
        "Der erste Aufruf einer rekursiven Funktion zeichnet immer etwas",
    },
    requirements: { ...requires, minCalls: 5 },
  },
  {
    id: "turtle-spirale-rekursiv",
    title: "Die Spirale, rekursiv",
    subtitle: "Der Basisfall hängt vom Parameter ab",
    description:
      "Schreibe spirale(laenge): Zeichne eine Seite der Länge laenge, drehe 90 Grad nach rechts und rufe spirale mit einer um 10 größeren Länge auf. Ab Länge 120 wird nichts mehr gezeichnet. Starte mit spirale(10).",
    concept: "Rekursion mit wachsendem Parameter, Basisfall durch Vergleich",
    difficulty: 4,
    setups: fixed(spiralFigure),
    available: [...drawing, ...recursion],
    starter: "def spirale(laenge):\n    forward(laenge)\n    turn_right(90)\n",
    solution:
      "def spirale(laenge):\n    if laenge < 120:\n        forward(laenge)\n        turn_right(90)\n        spirale(laenge + 10)\n\nspirale(10)\n",
    hint: "Nicht die Zahl der Schritte zählt, sondern wann die Länge den Grenzwert erreicht.",
    tips: [
      "Jeder Aufruf zeichnet eine Seite und übergibt eine größere Länge an den nächsten Aufruf.",
      "Die Funktion soll nur zeichnen, solange die Länge unter dem Grenzwert liegt.",
      "Wenn laenge kleiner als 120 ist: gehen, drehen, spirale mit laenge plus 10 aufrufen.",
    ],
    check: {
      prompt:
        "Was passiert, wenn die Funktion sich immer selbst aufruft, auch ohne die Bedingung?",
      answer:
        "Sie ruft sich endlos auf, denn kein Basisfall hält die Rekursion an.",
      distractors: [
        "Die Spirale wird nach elf Seiten von selbst fertig, weil die Länge begrenzt ist.",
        "Es wird nur die erste Seite gezeichnet, weil der Aufruf danach nichts bewirkt.",
      ],
      explanation:
        "Ohne Basisfall gibt es keinen Aufruf, der anhält. Die Länge wächst immer weiter und die Schildkröte würde bis zum Abbruch immer größere Seiten zeichnen.",
      misconception:
        "Rekursion endet von allein, wenn sich der Parameter ändert",
    },
    requirements: { ...requires, minCalls: 11 },
  },
  {
    id: "turtle-pyramide-rekursiv",
    title: "Hinauf und wieder hinunter",
    subtitle: "Nach dem Selbstaufruf geht es weiter",
    role: "challenge",
    description:
      "Schreibe pyramide(n): Zeichne eine Stufe hinauf, rufe pyramide mit n minus 1 auf und zeichne danach eine Stufe hinunter (20 nach rechts, dann 20 hinunter). Am Ende schaut die Schildkröte wieder wie am Anfang, bei n gleich 0 passiert nichts. Rufe pyramide(4) auf.",
    concept: "Rekursion mit Arbeit vor und nach dem Selbstaufruf",
    difficulty: 4,
    setups: fixed(pyramidFigure),
    available: [...drawing, ...recursion, "return"],
    distractors: ["return"],
    starter:
      "def pyramide(n):\n    forward(20)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n",
    solution:
      "def pyramide(n):\n    if n > 0:\n        forward(20)\n        turn_right(90)\n        forward(20)\n        turn_left(90)\n        pyramide(n - 1)\n        turn_right(90)\n        forward(20)\n        turn_right(90)\n        forward(20)\n        turn_left(180)\n\npyramide(4)\n",
    hint: "Was muss jeder Aufruf noch erledigen, wenn die kleinere Pyramide fertig ist?",
    tips: [
      "Nimm die kleinere Pyramide als fertig an: Sie beginnt am Ende deiner Stufe und endet auf derselben Höhe auf der anderen Seite. Was fehlt dann noch?",
      "Die Stufe hinunter steht nach dem Selbstaufruf, aber noch im „wenn“. Jeder Aufruf zeichnet so seine eigene Stufe hinunter.",
      "Nach der Stufe hinunter schaut die Schildkröte in die falsche Richtung. Welche Drehung bringt sie zurück in die Richtung vom Anfang?",
    ],
    check: {
      prompt: "Wann zeichnet der Aufruf pyramide(2) seine Stufe hinunter?",
      answer: "Erst wenn pyramide(1) ganz fertig ist.",
      distractors: [
        "Sofort nach seiner eigenen Stufe hinauf.",
        "Gar nicht, das macht nur pyramide(0).",
      ],
      explanation:
        "Der Aufruf wartet beim Selbstaufruf, bis pyramide(1) mit allem fertig ist. Dann geht er in der nächsten Zeile weiter und zeichnet seine Stufe hinunter.",
      misconception: "Nach dem Selbstaufruf ist eine Funktion zu Ende",
    },
    requirements: { ...requires, minCalls: 4 },
  },
  {
    id: "turtle-baum",
    title: "Ein Baum aus Bäumen",
    subtitle: "Zwei Selbstaufrufe pro Funktion",
    description:
      "Ein Baum ist ein Stamm mit zwei 0,7-mal so langen Bäumen als Ästen, 30 Grad nach links und 30 Grad nach rechts. Schreibe baum(laenge, tiefe), die bei tiefe 0 nichts zeichnet und am Ende wieder am Fuß des Stammes in die alte Richtung schaut. Rufe baum(60, 3) auf.",
    concept: "Rekursion mit zwei Selbstaufrufen, Rückkehr zur Ausgangslage",
    difficulty: 4,
    setups: fixed(treeFigure),
    available: [...drawing, ...recursion],
    starter: "def baum(laenge, tiefe):\n    forward(laenge)\n",
    solution: `${treeCode("tiefe > 0")}\nbaum(60, 3)\n`,
    hint: "Jeder Teilbaum muss die Schildkröte genau dort zurücklassen, wo sie vor ihm stand.",
    tips: [
      "Ein Baum ist ein Stamm mit zwei kleineren Bäumen an der Spitze. Die Funktion ruft sich also zweimal selbst auf. Zum Ausprobieren: Teste auch die Tiefen 1, 2 und 4. Bei sehr großer Tiefe sind es zu viele Aufrufe.",
      "Zwischen den beiden Aufrufen muss die Schildkröte von der linken zur rechten Astrichtung drehen. Am Ende geht sie den Stamm rückwärts zurück.",
      "Wenn tiefe größer als 0 ist: Stamm gehen, 30 links, Teilbaum, 60 rechts, Teilbaum, 30 links, Stamm zurück.",
    ],
    check: {
      prompt:
        "Wie oft wird baum bei baum(60, 3) insgesamt aufgerufen, die Aufrufe mit tiefe 0 mitgezählt?",
      answer: "15-mal, denn die Ebenen haben 1, 2, 4 und 8 Aufrufe.",
      distractors: [
        "7-mal, denn gezählt werden nur die Aufrufe, die zeichnen.",
        "8-mal, denn gezählt werden nur die Aufrufe der letzten Ebene.",
      ],
      explanation:
        "Im Aufrufbaum ruft jeder Aufruf mit tiefe größer als 0 zwei weitere auf. Von tiefe 3 bis tiefe 0 sind es 1 + 2 + 4 + 8 = 15 Aufrufe, 7 davon zeichnen eine Linie.",
      misconception: "Aufrufe, die nichts zeichnen, zählen nicht mit",
    },
    requirements: { ...requires, minCalls: 7 },
  },
  {
    id: "turtle-baum-fehler",
    title: "Fehlersuche: der Basisfall",
    subtitle: "Eine Ebene zu viel",
    description:
      "Der Baum soll vier Ebenen haben, das Programm zeichnet aber eine zu viel mit winzigen Linien an den Spitzen. Zähle vorher auf Papier, wie viele Linien das Startprogramm zeichnet, und führe es dann aus. Der Aufruf baum(50, 4) bleibt, der Fehler steckt in der Funktion.",
    concept: "Basisfall prüfen: Ungleichung genau setzen",
    difficulty: 4,
    setups: fixed(bigTreeFigure),
    available: [...drawing, ...recursion],
    starter: `${treeCode("tiefe >= 0")}\nbaum(50, 4)\n`,
    solution: `${treeCode("tiefe > 0")}\nbaum(50, 4)\n`,
    hint: "Bei welcher Tiefe soll nichts mehr gezeichnet werden, und bei welcher Tiefe passiert es im Programm noch?",
    tips: [
      "Zähle die Ebenen im Bild und in der Zielfigur (Stamm, 2 Äste, 4 Zweige, 8 Spitzen). Die Rekursion hört zu spät auf.",
      "Die Stelle liegt in der Bedingung am Anfang der Funktion, nicht in den Aufrufen.",
      "Der Rumpf darf nur laufen, wenn tiefe größer als 0 ist.",
    ],
    check: {
      prompt:
        "Wie viele Linien hat das Startprogramm gezeichnet?",
      answer: "31 Linien, denn die zusätzliche Ebene hat 16 Linien.",
      distractors: [
        "16 Linien, denn nur eine einzelne Linie kommt dazu.",
        "19 Linien, denn pro Ebene kommen vier Linien dazu.",
      ],
      explanation:
        "Auf jeder Ebene verdoppelt sich die Zahl der Linien: 1, 2, 4, 8 sind 15, mit einer Ebene mehr kommen 16 dazu und es sind 31.",
      misconception: "Eine zusätzliche Ebene fügt nur wenige Linien hinzu",
    },
    requirements: { ...requires, minCalls: 15, startCalls: true },
  },
  {
    id: "turtle-koch",
    title: "Die Koch-Kurve",
    subtitle: "Selbstähnlichkeit",
    description:
      "Die Koch-Kurve ersetzt jede Strecke durch vier Strecken von je einem Drittel der Länge, mit einer Spitze zur linken Seite der Laufrichtung. Schreibe koch(laenge, tiefe), die bei tiefe 0 eine einfache Strecke zeichnet und sonst aus vier kleineren Koch-Kurven besteht. Rufe koch(180, 2) auf.",
    concept: "Rekursion mit vier Selbstaufrufen, Selbstähnlichkeit",
    difficulty: 5,
    setups: fixed(kochFigure),
    available: [...drawing, ...recursion],
    starter: "def koch(laenge, tiefe):\n    forward(laenge)\n",
    solution: `${kochCode("turn_left", "turn_right")}\nkoch(180, 2)\n`,
    hint: "Die Kurve endet in derselben Richtung, in der sie begonnen hat. Welche Drehungen heben sich dafür auf?",
    tips: [
      "Bei tiefe 0 geht die Schildkröte einfach geradeaus. Sonst zeichnet sie vier kleinere Koch-Kurven hintereinander. Zum Ausprobieren: Teste auch die Tiefen 0, 1 und 3. Ab Tiefe 5 braucht die Kurve sehr viele Aufrufe.",
      "Zwischen den vier Kurven stehen drei Drehungen: erst links, dann stärker nach rechts, dann wieder links.",
      "Kurve, links 60, Kurve, rechts 120, Kurve, links 60, Kurve, jede mit laenge durch 3 und tiefe minus 1.",
    ],
    check: {
      prompt: "Aus wie vielen geraden Strecken besteht koch(180, 2)?",
      answer: "16, denn jede der vier Strecken wird wieder durch vier ersetzt.",
      distractors: [
        "8, denn bei jeder Tiefe kommen vier Strecken dazu: 4 plus 4.",
        "12, denn drei Ersetzungen mit je vier Strecken ergeben zwölf.",
      ],
      explanation:
        "Bei Tiefe 0 gibt es eine Strecke, bei Tiefe 1 vier und bei Tiefe 2 vier mal vier gleich 16. Die Zahl der Strecken wird mit jeder Tiefe mit 4 multipliziert.",
      misconception: "Bei jeder Tiefe kommen nur wenige Strecken dazu",
    },
    requirements: { ...requires, minCalls: 21 },
  },
  {
    id: "turtle-schneeflocke",
    title: "Die Schneeflocke",
    subtitle: "Eine Kurve als Baustein",
    description:
      "Setze drei Koch-Kurven der Länge 120 und Tiefe 2 zu einer Schneeflocke zusammen, einem Dreieck mit den Spitzen nach außen. Nutze koch(laenge, tiefe) aus der Aufgabe davor und rufe die Funktion in einer Wiederholung dreimal auf.",
    concept: "Rekursive Funktion als Baustein in einer Schleife",
    difficulty: 5,
    setups: fixed(snowflakeFigure),
    available: [...drawing, "repeat", ...recursion],
    starter: kochCode("turn_left", "turn_right"),
    solution: `${kochCode("turn_left", "turn_right")}\nfor _ in range(3):\n    koch(120, 2)\n    turn_right(120)\n`,
    hint: "Welche Drehung gehört zu den Ecken eines gleichseitigen Dreiecks?",
    tips: [
      "Die Schneeflocke ist ein Dreieck, bei dem jede Seite eine Koch-Kurve ist.",
      "Nach jeder Kurve steht die Schildkröte an einer Ecke des Dreiecks und muss sich zur nächsten Seite drehen.",
      "Dreimal: koch(120, 2) aufrufen, dann um 120 Grad nach rechts drehen.",
    ],
    check: {
      prompt:
        "Warum dreht sich die Schildkröte nach jeder Koch-Kurve um 120 Grad?",
      answer:
        "Die drei Kurven bilden ein Dreieck, und an dessen Ecken dreht man um 120 Grad.",
      distractors: [
        "Die Koch-Kurve selbst dreht um 120 Grad, und diese Drehung wird nur fortgesetzt.",
        "Die Kurve endet in einer anderen Richtung, und diese Abweichung muss ausgeglichen werden.",
      ],
      explanation:
        "Die Koch-Kurve endet in derselben Richtung, in der sie begonnen hat. Die 120 Grad gehören zur Ecke des Dreiecks, wie beim gleichseitigen Dreieck.",
      misconception: "Eine rekursive Kurve ändert die Gesamtrichtung",
    },
    requirements: { ...requires, types: ["define", "call", "if", "repeat"], minCalls: 21 },
  },
  {
    id: "turtle-sierpinski",
    title: "Das Sierpinski-Dreieck",
    subtitle: "Drei Teile, jeder wieder drei Teile",
    description:
      "Beim Sierpinski-Dreieck sitzt an jeder Ecke eines Dreiecks ein halb so großes Sierpinski-Dreieck. Schreibe sierpinski(seite, tiefe), die bei tiefe 0 nichts zeichnet und die Seiten im Uhrzeigersinn abläuft. Rufe sierpinski(160, 3) auf.",
    concept: "Rekursion mit drei Selbstaufrufen in einer Schleife",
    difficulty: 5,
    setups: fixed(sierpinskiFigure),
    available: [...drawing, "repeat", ...recursion],
    starter:
      "def sierpinski(seite, tiefe):\n    for _ in range(3):\n        forward(seite)\n        turn_right(120)\n",
    solution:
      "def sierpinski(seite, tiefe):\n    if tiefe > 0:\n        for _ in range(3):\n            sierpinski(seite / 2, tiefe - 1)\n            forward(seite)\n            turn_right(120)\n\nsierpinski(160, 3)\n",
    hint: "An jeder Ecke des Dreiecks wird erst das kleinere Sierpinski-Dreieck gezeichnet und dann die Seite gegangen.",
    tips: [
      "Das Grundgerüst ist ein Dreieck: dreimal eine Seite gehen und um 120 Grad nach rechts drehen. Zum Ausprobieren: Teste auch die Tiefen 1, 2 und 4.",
      "Bevor die Schildkröte eine Seite geht, zeichnet sie an dieser Ecke ein halb so großes Dreieck.",
      "Wenn tiefe größer als 0 ist, dreimal: sierpinski mit seite durch 2 und tiefe minus 1, dann seite gehen, dann 120 Grad rechts.",
    ],
    check: {
      prompt:
        "Wie viele Dreiecke jeder Größe zeichnet sierpinski(160, 3) insgesamt?",
      answer:
        "13, denn es gibt eins mit Seite 160, drei mit 80 und neun mit 40.",
      distractors: [
        "27, denn es gibt drei Ebenen mit je drei Aufrufen: dreimal drei mal drei.",
        "9, denn nur die kleinsten Dreiecke werden gezeichnet.",
      ],
      explanation:
        "Jedes Dreieck zeichnet seinen Umriss und ruft dreimal die nächste Tiefe auf. Das ergibt 1 plus 3 plus 9 gleich 13 Dreiecke. Die 27 Aufrufe der letzten Ebene zeichnen nichts.",
      misconception: "Nur die letzte Rekursionsebene zeichnet etwas",
    },
    requirements: { ...requires, types: ["define", "call", "if", "repeat"], minCalls: 13 },
  },
  {
    id: "turtle-baum-dreifach",
    title: "Baum mit drei Ästen",
    subtitle: "Übertragen: andere Verzweigung",
    description:
      "Jetzt trägt jeder Stamm drei 0,6-mal so lange Teilbäume, 40 Grad nach links, geradeaus und 40 Grad nach rechts. Schreibe baum(laenge, tiefe), die bei tiefe 0 nichts zeichnet und am Ende wieder am Fuß des Stammes in die alte Richtung schaut. Rufe baum(50, 3) auf.",
    concept: "Rekursion mit drei Selbstaufrufen und Rückkehr zur Ausgangslage",
    difficulty: 5,
    role: "transfer",
    setups: fixed(tree3Figure),
    available: [...drawing, ...recursion],
    starter: "def baum(laenge, tiefe):\n    forward(laenge)\n",
    solution:
      "def baum(laenge, tiefe):\n    if tiefe > 0:\n        forward(laenge)\n        turn_left(40)\n        baum(laenge * 0.6, tiefe - 1)\n        turn_right(40)\n        baum(laenge * 0.6, tiefe - 1)\n        turn_right(40)\n        baum(laenge * 0.6, tiefe - 1)\n        turn_left(40)\n        forward(-laenge)\n\nbaum(50, 3)\n",
    hint: "Wie muss die Schildkröte nach jedem Teilbaum zur nächsten Astrichtung drehen?",
    tips: [
      "Das Gerüst ist wie beim Baum mit zwei Ästen, nur mit einem Selbstaufruf mehr.",
      "Die drei Richtungen liegen jeweils 40 Grad auseinander. Am Ende drehst du zurück zur Stammrichtung.",
      "Links 40, Teilbaum, rechts 40, Teilbaum, rechts 40, Teilbaum, links 40, Stamm zurück.",
    ],
    check: {
      prompt:
        "Warum muss die Schildkröte nach den Teilbäumen den Stamm rückwärts zurückgehen?",
      answer:
        "Der Aufrufer zeichnet an derselben Stelle weiter, wo er vorher stand.",
      distractors: [
        "Sonst würde der Stamm nur halb so lang gezeichnet wie der Baum.",
        "Sonst würde die Funktion den Stamm doppelt zeichnen und das gibt einen Fehler.",
      ],
      explanation:
        "Ein Teilbaum soll die Schildkröte so zurücklassen, wie er sie vorgefunden hat. Nur dann kann der nächste Teilbaum von derselben Stelle aus zeichnen.",
      misconception:
        "Eine Funktion muss ihren Ausgangszustand nicht wiederherstellen",
    },
    requirements: { ...requires, minCalls: 13 },
  },
  {
    id: "turtle-treppe-marke",
    title: "Treppe bis zur Höhe 100",
    subtitle: "Der Basisfall liest die y-Position",
    description:
      "Schreibe treppe(ziel), die Stufen zeichnet (30 geradeaus, 20 nach rechts, danach wieder Blick nach oben), bis die Schildkröte mindestens auf der Höhe ziel steht, und rufe treppe(100) auf. Der Startpunkt liegt in jeder Welt anders. Zähle keine Stufen, sondern prüfe im Basisfall den Sensor „y-Position“.",
    concept: "Rekursion mit Basisfall aus einem Sensor (Position)",
    difficulty: 5,
    role: "transfer",
    setups: markStairsRounds,
    caseNames: [
      "Start tief unten",
      "Start knapp unter der Mitte",
      "Start schon weit oben",
    ],
    available: [...drawing, "turtleY", ...recursion],
    starter:
      "def treppe(ziel):\n    forward(30)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n",
    solution:
      "def treppe(ziel):\n    if turtle_y() < ziel:\n        forward(30)\n        turn_right(90)\n        forward(20)\n        turn_left(90)\n        treppe(ziel)\n\ntreppe(100)\n",
    hint: "Woran erkennst du, dass die Treppe hoch genug ist, ohne die Stufen zu zählen?",
    tips: [
      "Der Sensor „y-Position“ zeigt die Höhe. Das Ziel y = 100 ist in jeder Runde gleich, die Zahl der Stufen aber nicht. Gib die Zielhöhe als Parameter weiter.",
      "Der Basisfall prüft vor jeder Stufe die Höhe. Ist die Zielhöhe erreicht, passiert nichts mehr. Sonst folgen eine Stufe und der Selbstaufruf.",
      "Wenn y-Position kleiner als ziel ist: gehe 30, rechts 90, gehe 20, links 90, dann treppe(ziel). Aufgerufen wird mit treppe(100).",
    ],
    check: {
      prompt:
        "Die Schildkröte beginnt bei y = 10 und wird mit treppe(100) gestartet. Nach wie vielen Stufen hört die Rekursion auf?",
      answer: "Nach drei Stufen, denn dann ist y = 100 erreicht.",
      distractors: [
        "Nach vier Stufen, denn die letzte Stufe wird noch ganz gezeichnet.",
        "Nach fünf Stufen, denn eine Treppe hat immer dieselbe Stufenzahl.",
      ],
      explanation:
        "Jede Stufe hebt die Schildkröte um 30: von 10 über 40 und 70 auf 100. Dann ist die Bedingung „y kleiner als 100“ falsch und die Rekursion endet. Wer weiter unten startet, braucht mehr Stufen, derselbe Parameter passt zu jedem Startpunkt.",
      misconception: "Eine Treppe hat in jeder Runde dieselbe Stufenzahl",
    },
    requirements: { ...requires, minCalls: 3 },
  },
  {
    id: "turtle-baum-gruen",
    title: "Baum mit grünen Blättern",
    subtitle: "Der Basisfall zeichnet in anderer Farbe",
    description:
      "Zeichne baum(50, 4) wie beim ersten Baum (30 Grad, 0,7-mal so lang), diesmal mit Blättern. Die Linien der letzten Ebene (tiefe gleich 1) sind grün und haben keine weiteren Äste, alles andere ist schwarz. Setze die Stiftfarbe selbst, die Voreinstellung ist Schwarz.",
    concept: "Basisfall mit eigener Aufgabe, Farbe im rekursiven Aufruf",
    difficulty: 5,
    role: "challenge",
    setups: fixed(greenTreeFigure, { colours: true }),
    available: [...drawing, "penColor", ...recursion],
    starter: treeCode("tiefe > 0"),
    solution:
      'def baum(laenge, tiefe):\n    if tiefe == 1:\n        pen_color("green")\n        forward(laenge)\n        forward(-laenge)\n        pen_color("black")\n    else:\n        forward(laenge)\n        turn_left(30)\n        baum(laenge * 0.7, tiefe - 1)\n        turn_right(60)\n        baum(laenge * 0.7, tiefe - 1)\n        turn_left(30)\n        forward(-laenge)\n\nbaum(50, 4)\n',
    hint: "Der Basisfall ist hier nicht mehr „nichts tun“, sondern ein eigener Zweig mit Blatt.",
    tips: [
      "Die Funktion unterscheidet zwei Fälle: Blatt (tiefe gleich 1) und Ast (tiefe größer als 1).",
      "Beim Blatt wird grün gezeichnet. Danach muss der Stift wieder schwarz werden, sonst färbt sich der Rest grün.",
      "Blatt: grün, gehen, zurückgehen, schwarz. Sonst: wie beim ersten Baum.",
    ],
    check: {
      prompt:
        "Warum muss das Programm die Farbe nach dem grünen Blatt wieder auf Schwarz stellen?",
      answer:
        "Der Stift behält die Farbe, sonst würden die nächsten Äste auch grün.",
      distractors: [
        "Schwarz ist die einzige Farbe, in der Äste gezeichnet werden dürfen.",
        "Jede Farbe gilt nur für eine Linie und wird danach von selbst zurückgesetzt.",
      ],
      explanation:
        "Eine Stiftfarbe gilt, bis eine andere gewählt wird. Ohne das Zurücksetzen würden alle Linien nach dem ersten Blatt grün gezeichnet.",
      misconception: "Die Stiftfarbe gilt nur für die nächste Linie",
    },
    requirements: { ...requires, minCalls: 15 },
  },
]);

// Die Treppe bis zur Höhe 100 ist die einzige variable Welt der Fraktale: Der Basisfall muss auf einen
// unbekannten Startpunkt reagieren, deshalb gilt jede Runde als Testfall.
export const turtleFraktaleTasks = fraktale.map((task) =>
  task.id === "turtle-treppe-marke" ? { ...task, variableWorld: true } : task,
);
