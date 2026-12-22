import { worldTasks } from "./worldTasks.ts";
import { figure, polygonPath, fixed } from "./turtleFigures.ts";

const drawing = ["forward", "turnLeft", "turnRight"];

const spiral = figure((pen) => {
  for (let i = 0, side = 10; i < 20; i++, side += 6) {
    pen.forward(side);
    pen.right(90);
  }
});
const growingStairs = figure((pen) => {
  for (let i = 1; i < 6; i++) {
    pen.forward(20);
    pen.right(90);
    pen.forward(10 * i);
    pen.left(90);
  }
});
const rays = figure((pen) => {
  for (let i = 0; i < 8; i++) {
    pen.colour(i % 2 === 0 ? "red" : "blue");
    pen.forward(60);
    pen.forward(-60);
    pen.right(45);
  }
});
const flower = figure((pen) => {
  pen.colour("red");
  for (let i = 0; i < 8; i++) {
    polygonPath(4, 50)(pen);
    pen.right(45);
  }
});
const growingSquares = figure((pen) => {
  for (let i = 1; i < 7; i++) polygonPath(4, 15 * i)(pen);
});
const triangleSpiral = figure((pen) => {
  for (let i = 0, side = 6; i < 18; i++, side += 6) {
    pen.forward(side);
    pen.right(120);
  }
});
const hexSpiral = figure((pen) => {
  for (let side = 10; side < 110; side += 8) {
    pen.forward(side);
    pen.right(60);
  }
});
const colourRosette = figure((pen) => {
  for (let i = 0; i < 6; i++) {
    pen.colour(i % 2 === 0 ? "red" : "green");
    polygonPath(6, 30)(pen);
    pen.right(60);
  }
});
const circle = figure(polygonPath(36, 10));
const swirl = figure((pen) => {
  for (let i = 0; i < 18; i++) {
    polygonPath(4, 20 + 4 * i)(pen);
    pen.right(20);
  }
});

/** Kapitel „Spiralen und Muster“: Variablen, Zählschleifen, Rechnen mit der Laufvariablen, Farbe. */
export const turtleMusterTasks = worldTasks("turtle", "welt-turtle-muster", [
  {
    id: "turtle-spirale",
    title: "Die Quadratspirale",
    subtitle: "Eine Variable verändert sich",
    description:
      "Zeichne eine eckige Spirale mit 20 Seiten. Die erste Seite ist 10 lang, jede weitere ist 6 länger als die vorige (10, 16, 22, …). Nach jeder Seite drehst du dich um 90 Grad nach rechts. Merke dir die Seitenlänge in einer Variablen.",
    concept: "Variable verändert sich in der Schleife",
    difficulty: 3,
    setups: fixed(spiral),
    available: [...drawing, "repeat", "set", "change", "math"],
    starter: "laenge = 10\n",
    solution:
      "laenge = 10\nfor _ in range(20):\n    forward(laenge)\n    turn_right(90)\n    laenge += 6\n",
    hint: "Die Länge muss sich bei jeder Runde ändern, sonst entsteht nur ein Quadrat.",
    tips: [
      "Setze die Variable vor der Schleife auf 10, nicht in der Schleife.",
      "In der Schleife: erst gehen, dann drehen, dann die Länge um 6 erhöhen.",
      "Erhöhe die Länge um 6 ganz am Ende der Schleife, nach dem Drehen.",
    ],
    check: {
      prompt:
        "Die Länge startet bei 10 und wächst nach jeder Seite um 6. Welchen Wert hat laenge nach dem dritten Durchlauf?",
      answer: "28, denn sie wurde dreimal um 6 erhöht und startete bei 10.",
      distractors: [
        "22, denn das ist die Länge der dritten Seite, die gerade gezeichnet wurde.",
        "18, denn nur die drei Erhöhungen zählen, der Startwert nicht mehr.",
      ],
      explanation:
        "Die Variable merkt sich ihren Wert über die Runden: 10, 16, 22 und nach der dritten Erhöhung 28. Die dritte Seite war 22 lang, weil die Länge erst nach dem Gehen erhöht wird.",
      misconception:
        "Eine Variable zeigt nach der Schleife die zuletzt gezeichnete Seitenlänge",
    },
    requirements: { types: ["repeat", "set"], tragend: ["variable", "change"] },
  },
  {
    id: "turtle-treppe-wachsend",
    title: "Die wachsende Treppe",
    subtitle: "Die Zählschleife liefert die Zahlen",
    description:
      "Zeichne eine Treppe mit fünf Stufen, deren Breite wächst. Jede Stufe geht erst 20 geradeaus und dann nach rechts: bei der ersten Stufe 10, bei der zweiten 20, dann 30, 40 und 50. Danach schaut die Schildkröte wieder wie vorher. Die Zählschleife („für i von 1 bis vor 6“) zählt i von 1 bis 5. Rechne mit i.",
    concept: "Zählschleife, Rechnen mit der Laufvariablen",
    difficulty: 3,
    setups: fixed(growingStairs),
    available: [...drawing, "for", "set", "math"],
    starter: "for i in range(1, 6):\n    forward(20)\n",
    solution:
      "for i in range(1, 6):\n    forward(20)\n    turn_right(90)\n    forward(i * 10)\n    turn_left(90)\n",
    hint: "Wie hängt die Breite einer Stufe vom Zählwert i ab?",
    tips: [
      "In jedem Durchlauf hat i einen anderen Wert. Damit lässt sich die Breite berechnen.",
      "Das Stück geradeaus bleibt gleich, nur das Stück zur Seite wächst mit i.",
      "Gehe 20, drehe nach rechts, gehe 10 mal i, drehe nach links.",
    ],
    check: {
      prompt: "Wie viele Stufen entstehen bei „für i von 1 bis vor 6“?",
      answer: "Fünf, denn i nimmt die Werte 1, 2, 3, 4 und 5 an.",
      distractors: [
        "Sechs, denn die 6 am Ende der Schleife gehört noch dazu.",
        "Vier, denn der Durchlauf mit i gleich 1 zählt nicht mit.",
      ],
      explanation:
        "„Bis vor 6“ heißt: Die 6 selbst wird nicht mehr erreicht. Bei 1 beginnt es, also laufen 1, 2, 3, 4 und 5.",
      misconception: "Die Endzahl einer Zählschleife gehört mit zur Schleife",
    },
    requirements: { types: ["for"], tragend: ["for"] },
  },
  {
    id: "turtle-blume",
    title: "Blume aus Quadraten",
    subtitle: "Schleife in der Schleife",
    description:
      "Zeichne eine rote Blume: acht Quadrate mit Seitenlänge 50. Alle Quadrate teilen sich die Startecke der Schildkröte, jedes ist gegenüber dem vorigen um 45 Grad gedreht. Wähle zuerst mit dem Block „Stiftfarbe“ die Farbe Rot: Der Stift behält sie für alle folgenden Linien. Das erste Quadrat ist deine innere Wiederholung.",
    concept: "Verschachtelte Wiederholung, Stiftfarbe",
    difficulty: 3,
    setups: fixed(flower, { colours: true }),
    available: [...drawing, "penColor", "repeat"],
    solution:
      'pen_color("red")\nfor _ in range(8):\n    for _ in range(4):\n        forward(50)\n        turn_right(90)\n    turn_right(45)\n',
    hint: "Ein Quadrat zeichnen, dann um 45 Grad weiterdrehen, das achtmal.",
    tips: [
      "Die innere Schleife zeichnet ein Quadrat, die äußere wiederholt es. Die Farbe stellst du einmal am Anfang mit dem Block „Stiftfarbe“ ein.",
      "Zwischen zwei Quadraten dreht sich die Schildkröte zusätzlich, damit das nächste anders liegt als das vorige.",
      "Acht Quadrate mal 45 Grad sind 360 Grad, dann schließt sich die Blume.",
    ],
    check: {
      prompt: "Wo steht die Drehung um 45 Grad und warum?",
      answer:
        "In der äußeren Schleife, denn sie passiert nur einmal pro Quadrat.",
      distractors: [
        "In der inneren Schleife, denn jede Ecke braucht diese Drehung zusätzlich.",
        "Hinter beiden Schleifen, denn gedreht wird erst, wenn die Blume fertig ist.",
      ],
      explanation:
        "Was in der inneren Schleife steht, wiederholt sich bei jedem Quadrat viermal. Was hinter ihr in der äußeren steht, passiert nur einmal pro Quadrat.",
      misconception:
        "Befehle in der äußeren und inneren Schleife wirken gleich",
    },
    requirements: { types: ["repeat"] },
    maxBlocks: 8,
  },
  {
    id: "turtle-wachsende-quadrate",
    title: "Wachsende Quadrate",
    subtitle: "Verschachtelt und mit Laufvariable",
    description:
      "Zeichne sechs Quadrate, die sich alle die Startecke teilen und in dieselbe Richtung gezeichnet werden. Das erste hat die Seitenlänge 15, jedes weitere ist um 15 länger, das letzte hat also 90. Die Seitenlänge berechnest du aus dem Zählwert der äußeren Schleife. Die Drehrichtung darfst du frei wählen, sie muss nur bei allen Quadraten gleich sein.",
    concept: "Verschachtelte Schleifen, Rechnen mit der Laufvariablen",
    difficulty: 4,
    setups: fixed(growingSquares, { mirrorOk: true }),
    available: [...drawing, "repeat", "for", "set", "math"],
    starter: "for i in range(1, 7):\n    forward(15)\n",
    solution:
      "for i in range(1, 7):\n    for _ in range(4):\n        forward(i * 15)\n        turn_right(90)\n",
    hint: "Die Seitenlänge ändert sich nur, wenn ein Quadrat fertig ist, nicht von Seite zu Seite.",
    tips: [
      "Die äußere Schleife zählt die Quadrate, die innere zeichnet eines.",
      "Das erste Quadrat hat 15, das zweite 30: Die Seitenlänge ist ein Vielfaches des Zählwerts.",
      "Innen gehst du i mal 15 Schritte und drehst um 90 Grad, viermal.",
    ],
    check: {
      prompt:
        "Was passiert, wenn in der inneren Schleife nur 15 statt 15 mal i steht?",
      answer:
        "Es entsteht nur ein Quadrat, weil alle sechs genau übereinander liegen.",
      distractors: [
        "Die Quadrate werden immer kleiner, weil sie sich gegenseitig überdecken.",
        "Die Quadrate wachsen weiter, denn die äußere Schleife erhöht den Wert trotzdem.",
      ],
      explanation:
        "Die äußere Schleife zählt zwar weiter, doch der Zählwert fließt nirgends in die Länge ein. Alle sechs Quadrate sind dann gleich groß.",
      misconception: "Die Laufvariable wirkt auch, wenn sie nicht benutzt wird",
    },
    requirements: { types: ["for", "repeat"], nested: true },
  },
  {
    id: "turtle-stift-wechsel",
    title: "Strichmuster mit Umschalter",
    subtitle: "Der Sensor „Stift unten?“ entscheidet",
    description:
      "Zeichne die gestrichelte Linie der Zielfigur: Sie besteht aus neun gleich langen Abschnitten (je 20), abwechselnd gezeichnet und leer, der erste ist gezeichnet. Neu ist der Sensor „Stift unten?“: Mit „wenn … dann … sonst“ schaltest du den Stift nach jedem Abschnitt um.",
    concept: "Bedingung mit Sensor: wenn … dann … sonst",
    difficulty: 3,
    setups: fixed(
      figure((pen) => {
        for (let i = 0; i < 9; i++) {
          if (i % 2 === 0) pen.forward(20);
          else (pen.up(), pen.forward(20), pen.down());
        }
      }),
    ),
    available: ["forward", "penUp", "penDown", "penIsDown", "repeat", "if"],
    starter: "for _ in range(9):\n    forward(20)\n",
    solution:
      "for _ in range(9):\n    forward(20)\n    if pen_is_down():\n        pen_up()\n    else:\n        pen_down()\n",
    hint: "Der Stift soll nach jedem Abschnitt seinen Zustand wechseln. Woran erkennt das Programm, in welchem Zustand er gerade ist?",
    tips: [
      "Der Sensor „Stift unten?“ ist wahr, wenn die Schildkröte gerade zeichnet. Er passt als Bedingung in „wenn … dann … sonst“.",
      "Gehe zuerst einen Abschnitt. Danach wird der Stift umgeschaltet: Ist er unten, hebe ihn, sonst senke ihn.",
      "Die Wiederholung läuft so oft, wie die Zielfigur Abschnitte hat (neun). Gezeichnet und leer wechseln sich dabei ab.",
    ],
    check: {
      prompt:
        "Der Stift ist oben, und das Programm prüft „wenn Stift unten, dann heben, sonst senken“. Was passiert?",
      answer:
        "Der Stift wird gesenkt, denn die Bedingung ist falsch und Sonst läuft.",
      distractors: [
        "Nichts passiert, denn nur im Dann-Zweig wird am Stift etwas verändert.",
        "Der Stift wird gehoben, denn der Dann-Zweig läuft immer als Erster.",
      ],
      explanation:
        "Die Bedingung „Stift unten?“ ist falsch, wenn der Stift oben ist. Dann läuft der Sonst-Zweig und senkt ihn. So wechselt der Stift mit jedem Durchlauf seinen Zustand.",
      misconception: "Der Sonst-Zweig läuft immer zusätzlich zum Dann-Zweig",
    },
    requirements: { types: ["repeat", "if"], tragend: ["if"] },
    maxBlocks: 8,
  },
  {
    id: "turtle-strahlenkranz",
    title: "Strahlenkranz",
    subtitle: "Die Farbe hängt von i ab",
    description:
      "Zeichne acht Strahlen der Länge 60, die von der Startposition ausgehen. Zwischen zwei Strahlen liegen 45 Grad. Die Strahlen sind abwechselnd rot und blau, der erste ist rot. Jeder Strahl geht hinaus und wieder zurück zur Mitte. Eine negative Schrittzahl lässt die Schildkröte rückwärts laufen. Neu ist die Bedingung „wenn … dann … sonst“: Sie wählt die Farbe nach dem Zählwert i.",
    concept: "Bedingung auf der Laufvariablen, Stiftfarbe",
    difficulty: 4,
    setups: fixed(rays, { colours: true }),
    available: [...drawing, "penColor", "for", "set", "if", "logic", "math"],
    starter: "for i in range(0, 8):\n    forward(60)\n    forward(-60)\n",
    solution:
      'for i in range(0, 8):\n    if i % 2 == 0:\n        pen_color("red")\n    else:\n        pen_color("blue")\n    forward(60)\n    forward(-60)\n    turn_right(45)\n',
    hint: "Woran erkennt man an der Zahl i, ob ein Strahl der erste, dritte, … oder der zweite, vierte, … ist?",
    tips: [
      "Eine Bedingung führt je nach Lage den einen oder den anderen Zweig aus. Der Rest bei der Division durch 2 ist 0, wenn i gerade ist, und 1, wenn i ungerade ist.",
      "Wähle die Stiftfarbe mit „wenn … dann … sonst“ vor dem Zeichnen des Strahls.",
      "Wenn der Rest von i durch 2 gleich 0 ist, rot, sonst blau. Dann gehen, zurückgehen und um 45 Grad drehen.",
    ],
    check: {
      prompt:
        "Welche Strahlen sind rot, wenn die Bedingung „der Rest von i durch 2 gleich 0“ heißt und i von 0 bis 7 läuft?",
      answer:
        "Der erste, dritte, fünfte und siebte, denn dort ist i gleich 0, 2, 4 und 6.",
      distractors: [
        "Der zweite, vierte, sechste und achte, denn dort ist i gerade und größer als 0.",
        "Nur der erste, denn der Rest von i durch 2 ist nur beim Start gleich 0 und danach nicht.",
      ],
      explanation:
        "Die Zählung beginnt bei 0. Der erste Strahl hat i gleich 0, der zweite i gleich 1 und so weiter. Gerade Werte von i gehören zum ersten, dritten, fünften und siebten Strahl.",
      misconception: "Die Zählvariable beginnt beim ersten Durchlauf mit 1",
    },
    requirements: { types: ["for", "if"], tragend: ["for", "if"] },
  },
  {
    id: "turtle-dreiecksspirale-fehler",
    title: "Fehlersuche: die Dreiecksspirale",
    subtitle: "Der Winkel passt nicht zum Muster",
    description:
      "Das Programm soll eine eckige Spirale zeichnen, die aus gleichseitigen Dreiecken entsteht: 18 Seiten, die erste ist 6 lang, jede weitere um 6 länger, an jeder Ecke ein Drehwinkel, der zum gleichseitigen Dreieck gehört. Das Bild sieht anders aus als die Zielfigur. Finde den Fehler.",
    concept: "Fehler im Drehwinkel einer Spirale finden",
    difficulty: 4,
    setups: fixed(triangleSpiral),
    available: [...drawing, "repeat", "set", "change", "math"],
    starter:
      "laenge = 6\nfor _ in range(18):\n    forward(laenge)\n    turn_right(60)\n    laenge += 6\n",
    solution:
      "laenge = 6\nfor _ in range(18):\n    forward(laenge)\n    turn_right(120)\n    laenge += 6\n",
    hint: "Vergleiche den Drehwinkel mit dem, den du beim gleichseitigen Dreieck verwendet hast.",
    tips: [
      "Die Länge wächst richtig. Das Muster stimmt nur nicht, weil die Richtung nach jeder Seite falsch ist.",
      "Beim gleichseitigen Dreieck dreht sich die Schildkröte nach jeder Seite um den Außenwinkel.",
      "Der Drehwinkel ist 360 geteilt durch 3.",
    ],
    check: {
      prompt:
        "Welcher Wert ändert sich in dieser Spirale von Durchlauf zu Durchlauf?",
      answer:
        "Nur die Seitenlänge, denn der Drehwinkel ist in jedem Durchlauf gleich.",
      distractors: [
        "Seitenlänge und Drehwinkel, denn beide hängen von laenge ab.",
        "Nur der Drehwinkel, denn er wird mit jeder Seite um 6 größer.",
      ],
      explanation:
        "Nur laenge wird in jeder Runde um 6 erhöht. Der Drehwinkel ist eine feste Zahl in der Schleife und bleibt gleich.",
      misconception: "Alle Zahlen in einer Schleife ändern sich mit",
    },
    requirements: { types: ["repeat", "set"], tragend: ["variable", "change"] },
  },
  {
    id: "turtle-spirale-solange",
    title: "Spirale bis zur Zielgröße",
    subtitle: "Die Bedingung entscheidet, wann Schluss ist",
    description:
      "Zeichne eine sechseckige Spirale: Die erste Seite ist 10 lang, jede weitere um 8 länger, nach jeder Seite drehst du dich um 60 Grad nach rechts. Du sollst nicht ausrechnen, wie viele Seiten es werden. Die Spirale soll enden, sobald die nächste Seite 110 oder länger wäre. Nutze „solange …“.",
    concept: "Bedingungsschleife mit wachsender Variable",
    difficulty: 4,
    setups: fixed(hexSpiral),
    available: [...drawing, "while", "logic", "set", "change", "math"],
    starter: "laenge = 10\n",
    solution:
      "laenge = 10\nwhile laenge < 110:\n    forward(laenge)\n    turn_right(60)\n    laenge += 8\n",
    hint: "Welche Bedingung muss gelten, damit noch eine weitere Seite gezeichnet wird?",
    tips: [
      "Die Schleife prüft vor jedem Durchlauf, ob sie weiterlaufen darf. Eine Zahl wie 20 brauchst du nicht.",
      "In der Bedingung steht die Variable, die sich in der Schleife ändert.",
      "Solange laenge kleiner als 110 ist: gehen, drehen, laenge um 8 erhöhen.",
    ],
    check: {
      prompt: "Wann endet die Solange-Schleife in dieser Spirale?",
      answer: "Sobald laenge den Wert 110 erreicht oder überschreitet.",
      distractors: [
        "Nach genau 110 Durchläufen, denn so oft läuft die Schleife.",
        "Sobald die Schildkröte wieder an der Startposition steht.",
      ],
      explanation:
        "Die Bedingung wird vor jedem Durchlauf geprüft. Die Länge wächst um 8 pro Runde, bis sie nicht mehr kleiner als 110 ist. Die Zahl der Durchläufe ergibt sich daraus.",
      misconception: "Die Zahl in der Bedingung ist die Anzahl der Durchläufe",
    },
    requirements: { types: ["while", "set"], tragend: ["while"] },
  },
  {
    id: "turtle-farbrosette",
    title: "Farbige Sechseck-Rosette",
    subtitle: "Übertragen: Blume mit Farbwechsel",
    description:
      "Zeichne sechs Sechsecke mit Seitenlänge 30, die sich alle die Startecke teilen und jeweils um 60 Grad weitergedreht sind. Die Sechsecke sind abwechselnd rot und grün, das erste ist rot. Jedes Sechseck hat eine einzige Farbe.",
    concept: "Verschachtelung mit Laufvariable und Farbwechsel",
    difficulty: 4,
    role: "transfer",
    setups: fixed(colourRosette, { colours: true }),
    available: [
      ...drawing,
      "penColor",
      "repeat",
      "for",
      "set",
      "if",
      "logic",
      "math",
    ],
    starter:
      "for i in range(0, 6):\n    for _ in range(6):\n        forward(30)\n        turn_right(60)\n",
    solution:
      'for i in range(0, 6):\n    if i % 2 == 0:\n        pen_color("red")\n    else:\n        pen_color("green")\n    for _ in range(6):\n        forward(30)\n        turn_right(60)\n    turn_right(60)\n',
    hint: "Die Farbe muss feststehen, bevor das Sechseck zu zeichnen beginnt.",
    tips: [
      "Die Aufgabe ähnelt der Blume. Neu ist der Farbwechsel nach geradem und ungeradem Zählwert.",
      "Die Farbe bleibt gesetzt, bis du eine neue wählst. Wähle sie also vor der inneren Schleife.",
      "Äußere Schleife mit i: Farbe nach dem Rest von i durch 2 wählen, ein Sechseck zeichnen, um 60 Grad weiterdrehen.",
    ],
    check: {
      prompt: "Warum steht der Farbwechsel vor der inneren Schleife?",
      answer:
        "Die Farbe bleibt bis zum nächsten Wechsel, so bekommt das ganze Sechseck sie.",
      distractors: [
        "Der Stift setzt die Farbe nach jeder Seite zurück, daher muss sie vorher stehen.",
        "Die innere Schleife kann die Farbe nicht lesen, wenn sie später gesetzt wird.",
      ],
      explanation:
        "Eine gewählte Stiftfarbe gilt für alle folgenden Linien, bis eine andere gewählt wird. Wer die Farbe vor die innere Schleife setzt, färbt das ganze Sechseck gleich.",
      misconception: "Die Stiftfarbe gilt nur für die nächste Linie",
    },
    requirements: { types: ["for", "repeat", "if"] },
  },
  {
    id: "turtle-kreis",
    title: "Kreis bis zur Startrichtung",
    subtitle: "Die Blickrichtung entscheidet, wann Schluss ist",
    description:
      "Ein Vieleck mit vielen kurzen Seiten sieht fast wie ein Kreis aus. Zeichne es, ohne die Zahl der Ecken zu verwenden: Die Schildkröte geht 10 Schritte, dreht sich um 10 Grad nach rechts und macht das so lange, bis sie wieder in ihrer Startrichtung schaut. Den Sensor „Blickrichtung“ gibt es neu: Er liefert die Richtung der Schildkröte in Grad. Du darfst auch nach links drehen.",
    concept: "Bedingungsschleife mit Sensor: die Gesamtdrehung ist 360 Grad",
    difficulty: 4,
    role: "transfer",
    setups: fixed(circle, { mirrorOk: true }),
    available: [...drawing, "heading", "while", "logic", "set"],
    starter: "start = heading()\n",
    solution:
      "start = heading()\nforward(10)\nturn_right(10)\nwhile heading() != start:\n    forward(10)\n    turn_right(10)\n",
    hint: "Wann schaut die Schildkröte wieder in die Richtung, in der sie begonnen hat?",
    tips: [
      "Der Sensor „Blickrichtung“ zeigt die aktuelle Richtung in Grad. Merke dir die Richtung zu Beginn in einer Variablen.",
      "Die Solange-Schleife prüft ihre Bedingung vor jedem Durchlauf. Am Anfang schaut die Schildkröte noch in die Startrichtung, also gehört der erste Schritt samt Drehung vor die Schleife.",
      "Merke dir die Startrichtung, gehe 10 und drehe um 10. Danach: solange die Blickrichtung ungleich der Startrichtung ist, wiederhole beides.",
    ],
    check: {
      prompt:
        "Warum endet das Programm nach 36 Linien, obwohl die Zahl 36 nirgends im Programm steht?",
      answer:
        "Nach 36 Drehungen zu je 10 Grad ist die Schildkröte genau einmal herum.",
      distractors: [
        "Die Schleife zählt die Linien mit und hört bei 36 von selbst auf.",
        "Nach 36 Linien stößt die Schildkröte an den Rand der Zeichenfläche.",
      ],
      explanation:
        "Die Blickrichtung wächst mit jeder Drehung um 10 Grad. Sie ist wieder die Startrichtung, sobald 360 Grad zusammenkommen, also nach 36 Drehungen. Die Zahl der Ecken folgt aus dem Winkel.",
      misconception:
        "Eine Schleife braucht immer eine feste Zahl von Durchläufen",
    },
    requirements: { types: ["while", "set"] },
  },
  {
    id: "turtle-wirbel",
    title: "Der Wirbel",
    subtitle: "Muster mit wenigen Blöcken",
    description:
      "Zeichne 18 Quadrate, die sich die Startecke teilen. Das erste hat die Seitenlänge 20, jedes weitere ist um 4 länger. Von einem Quadrat zum nächsten dreht sich die Schildkröte zusätzlich um 20 Grad nach rechts. Schaffst du es mit höchstens acht Blöcken?",
    concept:
      "Verschachtelung, Rechnen mit der Laufvariablen, Drehung pro Runde",
    difficulty: 5,
    role: "challenge",
    setups: fixed(swirl),
    available: [...drawing, "repeat", "for", "set", "math"],
    starter: "for i in range(0, 18):\n    forward(20)\n",
    solution:
      "for i in range(0, 18):\n    for _ in range(4):\n        forward(20 + 4 * i)\n        turn_right(90)\n    turn_right(20)\n",
    hint: "Die Seitenlänge hängt von i ab. Wie lässt sich das erste Quadrat mit 20 und das zweite mit 24 beschreiben?",
    tips: [
      "Das Muster entsteht wie die Blume, nur wachsen die Quadrate und der Zusatzwinkel ist ein anderer.",
      "Die Länge ist ein Startwert plus ein Vielfaches von i, wenn i bei 0 beginnt.",
      "Innen: gehen mit 20 plus 4 mal i, drehen um 90, viermal. Außen: um 20 Grad weiterdrehen.",
    ],
    check: {
      prompt:
        "Wie weit drehen die Zusatzdrehungen die Schildkröte nach allen 18 Quadraten insgesamt?",
      answer: "360 Grad, also einmal ganz herum, denn 18 mal 20 sind 360.",
      distractors: [
        "180 Grad, denn nur jede zweite Zusatzdrehung wirkt auf die Richtung.",
        "Gar nicht, denn nach jedem Quadrat steht die Schildkröte wieder wie am Start.",
      ],
      explanation:
        "Die Drehungen im Quadrat ergeben für sich 360 Grad und ändern die Richtung nicht. Die Zusatzdrehung von 20 Grad kommt 18-mal vor und ergibt 360 Grad.",
      misconception: "Zusatzdrehungen heben sich durch die Quadrate auf",
    },
    requirements: { types: ["for", "repeat"], nested: true },
    maxBlocks: 8,
  },
]);
