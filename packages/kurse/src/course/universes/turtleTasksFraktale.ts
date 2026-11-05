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
      "Ruft sich eine Funktion selbst auf, heißt das Rekursion. Schreibe treppe(n), die eine Treppe mit n Stufen zeichnet: Jede Stufe geht 20 geradeaus und 20 nach rechts, danach schaut die Schildkröte wieder wie vorher. Statt einer Wiederholung ruft treppe sich nach einer Stufe selbst für die restlichen Stufen auf. Bei n gleich 0 ist nichts mehr zu tun, das ist der Basisfall. Rufe treppe(5) auf.",
    concept: "Rekursion mit Basisfall",
    difficulty: 4,
    setups: fixed(stairsFigure),
    available: [...drawing, ...recursion],
    starter:
      "def treppe(n):\n    forward(20)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n",
    solution:
      "def treppe(n):\n    if n > 0:\n        forward(20)\n        turn_right(90)\n        forward(20)\n        turn_left(90)\n        treppe(n - 1)\n\ntreppe(5)\n",
    hint: "Was muss in der Funktion stehen, damit sie irgendwann aufhört, sich selbst aufzurufen?",
    tips: [
      "Zeichne eine Stufe und lass die Funktion den Rest der Treppe selbst zeichnen.",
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
    requirements: requires,
  },
  {
    id: "turtle-spirale-rekursiv",
    title: "Die Spirale, rekursiv",
    subtitle: "Der Basisfall hängt vom Parameter ab",
    description:
      "Schreibe spirale(laenge): Sie zeichnet eine Seite der Länge laenge, dreht sich um 90 Grad nach rechts und ruft sich dann selbst mit einer um 10 größeren Länge auf. Ist die Länge 120 oder mehr, endet die Rekursion und es wird nichts mehr gezeichnet. Starte mit spirale(10).",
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
    requirements: requires,
  },
  {
    id: "turtle-baum",
    title: "Ein Baum aus Bäumen",
    subtitle: "Zwei Selbstaufrufe pro Funktion",
    description:
      "Ein Baum besteht aus einem Stamm und zwei kleineren Bäumen als Ästen. Die Äste zweigen 30 Grad nach links und 30 Grad nach rechts vom Stamm ab und sind 0,7-mal so lang. Schreibe baum(laenge, tiefe) und rufe baum(60, 3) auf. Bei tiefe 0 wird nichts gezeichnet. Am Ende jedes Baumes steht die Schildkröte wieder am Fuß des Stammes und schaut in die alte Richtung.",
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
      prompt: "Wie viele Linien hat der Baum von baum(60, 3)?",
      answer: "Sieben, denn es gibt einen Stamm, zwei Äste und vier Zweige.",
      distractors: [
        "Sechs, denn mit jeder Ebene kommt eine Linie mehr dazu: eins, zwei, drei.",
        "Drei, denn gezeichnet werden nur Stamm und die beiden Äste.",
      ],
      explanation:
        "Auf jeder Ebene verdoppelt sich die Zahl der Linien: 1, 2, 4. Das sind sieben Linien, weil jeder Baum zwei Teilbäume hat.",
      misconception: "Die Zahl der Linien wächst mit jeder Ebene nur um eine",
    },
    requirements: requires,
  },
  {
    id: "turtle-baum-fehler",
    title: "Fehlersuche: der Basisfall",
    subtitle: "Eine Ebene zu viel",
    description:
      "Der Baum soll vier Ebenen haben (Stamm, 2 Äste, 4 Zweige, 8 Spitzen), aber das Programm zeichnet eine Ebene zu viel mit winzigen Linien an den Spitzen. Die Rekursion hört zu spät auf. Sage zuerst voraus, wie viele Linien das Startprogramm zeichnet (Verständnisfrage), und führe es dann aus. Finde die Stelle und korrigiere sie.",
    concept: "Basisfall prüfen: Ungleichung genau setzen",
    difficulty: 4,
    setups: fixed(bigTreeFigure),
    available: [...drawing, ...recursion],
    starter: `${treeCode("tiefe >= 0")}\nbaum(50, 4)\n`,
    solution: `${treeCode("tiefe > 0")}\nbaum(50, 4)\n`,
    hint: "Bei welcher Tiefe soll nichts mehr gezeichnet werden, und bei welcher Tiefe passiert es im Programm noch?",
    tips: [
      "Zähle die Ebenen im Bild und in der Zielfigur. Es ist genau eine zu viel.",
      "Die Stelle liegt in der Bedingung am Anfang der Funktion, nicht in den Aufrufen.",
      "Der Rumpf darf nur laufen, wenn tiefe größer als 0 ist.",
    ],
    check: {
      prompt:
        "Die Zielfigur hat 15 Linien. Wie viele Linien zeichnet das Startprogramm mit einer Ebene mehr?",
      answer: "31 Linien, denn die zusätzliche Ebene hat 16 Linien.",
      distractors: [
        "16 Linien, denn nur eine einzelne Linie kommt dazu.",
        "19 Linien, denn pro Ebene kommen vier Linien dazu.",
      ],
      explanation:
        "Auf jeder Ebene verdoppelt sich die Zahl der Linien: 1, 2, 4, 8 sind 15, mit einer Ebene mehr kommen 16 dazu und es sind 31.",
      misconception: "Eine zusätzliche Ebene fügt nur wenige Linien hinzu",
    },
    requirements: requires,
  },
  {
    id: "turtle-koch",
    title: "Die Koch-Kurve",
    subtitle: "Selbstähnlichkeit",
    description:
      "Die Koch-Kurve ersetzt jede gerade Strecke durch vier Strecken, die je ein Drittel so lang sind und in der Mitte eine Spitze bilden. Jede dieser vier Strecken wird bei größerer Tiefe wieder genauso ersetzt. Schreibe koch(laenge, tiefe) und rufe koch(180, 2) auf. Bei tiefe 0 ist die Kurve eine einfache Strecke. Die Spitze zeigt zur linken Seite der Laufrichtung.",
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
    requirements: requires,
  },
  {
    id: "turtle-schneeflocke",
    title: "Die Schneeflocke",
    subtitle: "Eine Kurve als Baustein",
    description:
      "Setze drei Koch-Kurven der Länge 120 und Tiefe 2 zu einer Schneeflocke zusammen. Die Kurven bilden ein Dreieck, und die Spitzen zeigen nach außen. Du brauchst die Funktion koch(laenge, tiefe) wie in der Aufgabe davor und eine Wiederholung, die sie dreimal aufruft.",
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
    requirements: { ...requires, types: ["define", "call", "if", "repeat"] },
  },
  {
    id: "turtle-sierpinski",
    title: "Das Sierpinski-Dreieck",
    subtitle: "Drei Teile, jeder wieder drei Teile",
    description:
      "Das Sierpinski-Dreieck besteht aus einem Dreieck, an dessen drei Ecken je ein halb so großes sitzt. In jedem davon sitzen wieder drei halb so große und so weiter. Schreibe sierpinski(seite, tiefe) und rufe sierpinski(160, 3) auf. Bei tiefe 0 wird nichts gezeichnet. Die Schildkröte läuft die Seiten im Uhrzeigersinn ab.",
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
    requirements: { ...requires, types: ["define", "call", "if", "repeat"] },
  },
  {
    id: "turtle-baum-dreifach",
    title: "Baum mit drei Ästen",
    subtitle: "Übertragen: andere Verzweigung",
    description:
      "Zeichne einen Baum, bei dem jeder Stamm drei Teilbäume trägt: einen 40 Grad nach links, einen geradeaus und einen 40 Grad nach rechts. Die Teilbäume sind 0,6-mal so lang. Schreibe baum(laenge, tiefe) und rufe baum(50, 3) auf. Am Ende jedes Baumes steht die Schildkröte wieder am Fuß des Stammes und schaut in die alte Richtung.",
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
    requirements: requires,
  },
  {
    id: "turtle-treppe-marke",
    title: "Treppe bis zur Marke",
    subtitle: "Der Basisfall liest die y-Position",
    description:
      "Schreibe treppe(ziel): Sie zeichnet Stufen, bis die Schildkröte mindestens auf der Höhe ziel steht. Das Ziel ist die feste Höhe y = 100, der Startpunkt liegt aber in jeder Welt anders. Eine Stufe geht 30 geradeaus und 20 nach rechts, danach schaut die Schildkröte wieder nach oben. Wie viele Stufen nötig sind, entscheidet kein Zähler, sondern der Sensor „y-Position“ (die Höhe der Schildkröte).",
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
    requirements: requires,
  },
  {
    id: "turtle-baum-gruen",
    title: "Baum mit grünen Blättern",
    subtitle: "Der Basisfall zeichnet in anderer Farbe",
    description:
      "Zeichne baum(50, 4) wie in der Aufgabe zum ersten Baum: Stamm, zwei Äste im Winkel von 30 Grad, Länge je 0,7-mal so lang. Diesmal ist die Linie der letzten Ebene (tiefe gleich 1) grün und alles andere schwarz. Die Blätter sind einfache Linien ohne weitere Äste. Setze die Stiftfarbe selbst, die Voreinstellung ist Schwarz.",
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
    requirements: requires,
  },
]);

// Die Treppe bis zur Marke ist die einzige variable Welt der Fraktale: Der Basisfall muss auf einen
// unbekannten Startpunkt reagieren, deshalb gilt jede Runde als Testfall.
export const turtleFraktaleTasks = fraktale.map((task) =>
  task.id === "turtle-treppe-marke" ? { ...task, variableWorld: true } : task,
);
