import { worldTasks } from "./worldTasks.ts";
import { figure, polygonPath, fixed, type Pen } from "./turtleFigures.ts";

const drawing = ["forward", "turnLeft", "turnRight"];
const pen = ["penUp", "penDown"];
const functions = ["define", "call", "set"];

/** Quadrat mit Seite `side`: Start und Ende am selben Eckpunkt, gleiche Richtung. */
const squareOf = (side: number) => polygonPath(4, side);
/** Springt (Stift oben) um `distance` nach rechts und schaut danach wieder in die alte Richtung. */
const hop = (p: Pen, distance: number) => {
  p.up();
  p.right(90);
  p.forward(distance);
  p.left(90);
  p.down();
};

const dashes = figure((p) => {
  for (let i = 0; i < 5; i++) {
    p.forward(20);
    p.up();
    p.forward(10);
    p.down();
  }
});
const threeSquares = figure((p) => {
  squareOf(40)(p);
  for (let i = 0; i < 2; i++) {
    hop(p, 70);
    squareOf(40)(p);
  }
});
const nestedSquares = figure((p) => {
  squareOf(30)(p);
  squareOf(60)(p);
  squareOf(90)(p);
});
const polygons = figure((p) => {
  polygonPath(3, 90)(p);
  polygonPath(4, 70)(p);
  polygonPath(6, 45)(p);
});
const pentagonOctagon = figure((p) => {
  polygonPath(5, 40)(p);
  polygonPath(8, 25)(p);
});
const house = figure((p) => {
  squareOf(60)(p);
  p.forward(60);
  p.right(90);
  for (let i = 0; i < 3; i++) {
    p.forward(60);
    p.left(120);
  }
});
const star = (side: number) => (p: Pen) => {
  for (let i = 0; i < 5; i++) {
    p.forward(side);
    p.right(144);
  }
};
const starRow = figure((p) => {
  star(30)(p);
  hop(p, 70);
  star(40)(p);
  hop(p, 70);
  star(50)(p);
});
const dashedSquare = figure((p) => {
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 4; i++) {
      p.forward(10);
      p.up();
      p.forward(5);
      p.down();
    }
    p.right(90);
  }
});
const rectangleOf = (width: number, height: number) => (p: Pen) => {
  for (let i = 0; i < 2; i++) {
    p.forward(height);
    p.right(90);
    p.forward(width);
    p.right(90);
  }
};
const skyline = figure((p) => {
  rectangleOf(30, 80)(p);
  p.right(90);
  p.forward(30);
  p.left(90);
  rectangleOf(40, 120)(p);
  p.right(90);
  p.forward(40);
  p.left(90);
  rectangleOf(30, 60)(p);
});
const rosettes = figure((p) => {
  for (let i = 0; i < 5; i++) {
    polygonPath(5, 40)(p);
    p.right(72);
  }
  for (let i = 0; i < 3; i++) {
    polygonPath(3, 60)(p);
    p.right(120);
  }
});

const vieleckDef =
  "def vieleck(n, laenge):\n    for _ in range(n):\n        forward(laenge)\n        turn_right(360 / n)\n";

/** Kapitel „Eigene Befehle mit Parametern“: Stift heben, Unterprogramme, Parameter und Zerlegung. */
export const turtleFunktionenTasks = worldTasks(
  "turtle",
  "welt-turtle-funktionen",
  [
    {
      id: "turtle-strichlinie",
      title: "Die Strichlinie",
      subtitle: "Stift heben und senken",
      description:
        "Zeichne eine gestrichelte Linie aus fünf Strichen. Jeder Strich ist 20 lang, dazwischen liegen Lücken von 10. Mit „Stift heben“ läuft die Schildkröte weiter, ohne zu zeichnen. Mit „Stift senken“ zeichnet sie wieder. Mit höchstens sechs Blöcken.",
      concept: "Stift heben und senken",
      difficulty: 2,
      setups: fixed(dashes),
      available: [...drawing, ...pen, "repeat"],
      starter: "forward(20)\n",
      solution:
        "for _ in range(5):\n    forward(20)\n    pen_up()\n    forward(10)\n    pen_down()\n",
      hint: "Welche Befehle bilden einen Strich samt Lücke, und wie oft kommt diese Folge vor?",
      tips: [
        "Ein Strich ist ein Stück mit gesenktem Stift, die Lücke ein Stück mit gehobenem Stift.",
        "Am Ende einer Runde muss der Stift wieder gesenkt sein, damit der nächste Strich sichtbar wird.",
        "Wiederhole fünfmal: gehen, Stift heben, gehen, Stift senken.",
      ],
      check: {
        prompt:
          "Die Schildkröte führt „Stift heben“ aus und geht dann 10 Schritte. Was passiert?",
        answer: "Sie läuft 10 Schritte weiter, ohne eine Linie zu zeichnen.",
        distractors: [
          "Sie bleibt stehen, bis der Stift wieder gesenkt wird.",
          "Sie geht 10 Schritte zurück und zeichnet dabei nichts.",
        ],
        explanation:
          "Der Stift bestimmt nur, ob gezeichnet wird. Die Bewegung selbst wird nicht verändert: Sie läuft weiter, nur ohne Spur.",
        misconception: "Mit gehobenem Stift bewegt sich die Schildkröte nicht",
      },
      requirements: { types: ["repeat"] },
      maxBlocks: 6,
    },
    {
      id: "turtle-eigener-befehl",
      title: "Mein erster eigener Befehl",
      subtitle: "Unterprogramm ohne Parameter",
      description:
        "Zeichne drei Quadrate (Seite 40) in einer Reihe. Der Abstand von einer Startecke zur nächsten ist 70, die Reihe verläuft nach rechts von der Blickrichtung aus. Schreibe einen eigenen Befehl quadrat() und benutze ihn dreimal. Zwischen den Quadraten läuft die Schildkröte mit gehobenem Stift zur nächsten Ecke.",
      concept: "Unterprogramm definieren und aufrufen",
      difficulty: 2,
      setups: fixed(threeSquares),
      available: [...drawing, ...pen, "repeat", ...functions],
      starter:
        "def quadrat():\n    for _ in range(4):\n        forward(40)\n        turn_right(90)\n",
      solution:
        "def quadrat():\n    for _ in range(4):\n        forward(40)\n        turn_right(90)\n\nquadrat()\nfor _ in range(2):\n    pen_up()\n    turn_right(90)\n    forward(70)\n    turn_left(90)\n    pen_down()\n    quadrat()\n",
      hint: "Ein Unterprogramm tut nichts, solange du es nicht aufrufst.",
      tips: [
        "Die Definition legt fest, was „quadrat“ bedeutet. Der Aufruf führt es aus.",
        "Nach einem Quadrat steht die Schildkröte wieder an der Startecke und schaut in die Startrichtung.",
        "Rufe quadrat auf, hebe den Stift, drehe nach rechts, gehe 70, drehe zurück und senke den Stift. Das dreimal.",
      ],
      check: {
        prompt:
          "Die Quadrate sollen 60 statt 40 lang werden. Was musst du im Programm ändern?",
        answer:
          "Nur die Zahl in der Definition von quadrat(), denn die Aufrufe bleiben gleich.",
        distractors: [
          "Alle drei Aufrufe, weil jedes Quadrat für sich gezeichnet wird.",
          "Die Wiederholung vor den Aufrufen, weil sich die Zahl der Ecken ändert.",
        ],
        explanation:
          "Die Definition steht an einer einzigen Stelle. Wer sie ändert, ändert alle Aufrufe auf einmal. Das ist der Vorteil eines eigenen Befehls.",
        misconception:
          "Jeder Aufruf einer Funktion muss einzeln angepasst werden",
      },
      requirements: { types: ["define", "call", "repeat"] },
    },
    {
      id: "turtle-quadrat-parameter",
      title: "Quadrate in drei Größen",
      subtitle: "Ein Parameter bestimmt die Seitenlänge",
      description:
        "Zeichne drei Quadrate, die sich die Startecke teilen und alle in dieselbe Richtung gezeichnet werden: mit Seitenlänge 30, 60 und 90. Schreibe einen Befehl quadrat(seite), der die Seitenlänge als Parameter bekommt, und rufe ihn dreimal mit verschiedenen Werten auf.",
      concept: "Funktion mit einem Parameter",
      difficulty: 3,
      setups: fixed(nestedSquares),
      available: [...drawing, "repeat", ...functions],
      starter:
        "def quadrat(seite):\n    for _ in range(4):\n        forward(40)\n        turn_right(90)\n\nquadrat(30)\n",
      solution:
        "def quadrat(seite):\n    for _ in range(4):\n        forward(seite)\n        turn_right(90)\n\nquadrat(30)\nquadrat(60)\nquadrat(90)\n",
      hint: "Ein Parameter ist ein Platzhalter. Im Rumpf der Funktion muss er dort stehen, wo der Wert wirken soll.",
      tips: [
        "Im Starter ist die Funktion schon da, aber sie zeichnet immer dasselbe Quadrat.",
        "Der Name in der Klammer der Definition steht für den Wert aus dem Aufruf. Benutze ihn im Rumpf.",
        "Statt der festen Zahl bei „gehe“ gehört die Variable seite.",
      ],
      check: {
        prompt: "Was bewirkt der Parameter seite beim Aufruf quadrat(90)?",
        answer: "Er legt fest, wie lang jede der vier Seiten ist, hier 90.",
        distractors: [
          "Er legt fest, wie oft die Schleife läuft, nämlich 90-mal.",
          "Er legt fest, um wie viel Grad sich die Schildkröte dreht, nämlich 90.",
        ],
        explanation:
          "Der Wert 90 wird für seite eingesetzt. Er steht im Rumpf bei „gehe“, also bestimmt er die Länge jeder Seite. Die Schleife läuft immer viermal.",
        misconception: "Ein Parameter verändert die Anzahl der Wiederholungen",
      },
      requirements: { types: ["define", "call", "repeat"], parameter: true },
    },
    {
      id: "turtle-vielecke",
      title: "Drei Vielecke an einer Ecke",
      subtitle: "Funktion mit Parametern",
      description:
        "Zeichne ein Dreieck (Seite 90), ein Quadrat (Seite 70) und ein Sechseck (Seite 45). Alle drei beginnen an derselben Ecke und derselben ersten Richtung. Schreibe dafür eine Funktion vieleck(n, laenge), die mit n Ecken und Seitenlänge laenge zeichnet, und rufe sie dreimal auf. Die Funktion dreht an jeder Ecke nach rechts.",
      concept: "Funktion mit Parametern",
      difficulty: 4,
      setups: fixed(polygons),
      available: [...drawing, "repeat", "math", ...functions],
      starter:
        "def vieleck(n, laenge):\n    for _ in range(n):\n        forward(laenge)\n",
      solution:
        "def vieleck(n, laenge):\n    for _ in range(n):\n        forward(laenge)\n        turn_right(360 / n)\n\nvieleck(3, 90)\nvieleck(4, 70)\nvieleck(6, 45)\n",
      hint: "Nach jedem Vieleck steht die Schildkröte wieder am Start und schaut in die Startrichtung.",
      tips: [
        "n bestimmt, wie oft die Schleife läuft und wie groß die Drehung ist.",
        "Der Drehwinkel hängt von n ab: 360 / n.",
        "Rufe die Funktion dreimal auf: vieleck(3, 90), vieleck(4, 70), vieleck(6, 45).",
      ],
      check: {
        prompt: "Was passiert bei vieleck(6, 45)?",
        answer:
          "Die Schleife läuft 6-mal, geht jeweils 45 Schritte und dreht sich um 60 Grad.",
        distractors: [
          "Die Schleife läuft 45-mal, die Seiten sind 6 lang und die Drehung ist 8 Grad.",
          "Es entsteht ein Sechseck mit Seitenlänge 45, aber die Drehung beträgt 45 Grad.",
        ],
        explanation:
          "Die Parameter werden in der Reihenfolge der Aufruf-Argumente eingesetzt: n ist 6, laenge ist 45. Die Drehung 360 / n ergibt 60.",
        misconception: "Die Reihenfolge der Argumente ist egal",
      },
      requirements: { types: ["define", "call", "repeat"], parameter: true },
      maxBlocks: 8,
    },
    {
      id: "turtle-vieleck-fehler",
      title: "Fehlersuche: der Drehwinkel",
      subtitle: "Ein Parameter am falschen Platz",
      description:
        "Der Befehl vieleck(n, laenge) soll ein Fünfeck (Seite 40) und ein Achteck (Seite 25) zeichnen, beide an derselben Ecke und in derselben ersten Richtung. Das Programm zeichnet etwas anderes. Finde den Fehler in der Definition und behebe ihn.",
      concept: "Fehler bei Parametern finden",
      difficulty: 3,
      setups: fixed(pentagonOctagon),
      available: [...drawing, "repeat", "math", ...functions],
      starter: `${vieleckDef.replace("360 / n", "360 / laenge")}\nvieleck(5, 40)\nvieleck(8, 25)\n`,
      solution: `${vieleckDef}\nvieleck(5, 40)\nvieleck(8, 25)\n`,
      hint: "Steht die Schildkröte nach dem ersten Aufruf wieder am Start und schaut in die Startrichtung?",
      tips: [
        "Die Seitenlängen stimmen, aber die Vielecke schließen sich nicht. Das liegt an der Drehung.",
        "Der Drehwinkel hängt davon ab, wie viele Ecken die Figur hat, nicht davon, wie lang eine Seite ist.",
        "Teile 360 durch den Parameter, der die Zahl der Ecken angibt.",
      ],
      check: {
        prompt:
          "Bei welchem Aufruf würde die Drehung 360 geteilt durch laenge zufällig trotzdem stimmen?",
        answer: "Bei vieleck(6, 6), denn dann sind n und laenge gleich.",
        distractors: [
          "Bei vieleck(4, 90), denn dann ist 90 der Winkel eines Quadrats.",
          "Bei jedem Aufruf mit geradem n, denn dann geht die Rechnung immer auf.",
        ],
        explanation:
          "Nur wenn n und laenge denselben Wert haben, liefern beide Rechnungen dasselbe. Bei vieleck(4, 90) ergibt 360 / 90 nur 4 Grad. Ein einzelner Testfall kann einen Fehler verstecken.",
        misconception: "Wenn ein Testfall stimmt, ist das Programm richtig",
      },
      requirements: { types: ["define", "call", "repeat"], parameter: true },
    },
    {
      id: "turtle-haus-bausteine",
      title: "Haus aus Bausteinen",
      subtitle: "Zerlegen in eigene Befehle",
      description:
        "Zeichne ein Haus: ein Quadrat mit Seite 60 und darauf ein gleichseitiges Dreieck mit Seite 60 als Dach, das nach außen zeigt. Zerlege die Figur in zwei eigene Befehle, quadrat(seite) und dreieck(seite), und baue das Haus aus ihren Aufrufen. Nach dem Quadrat steht die Schildkröte wieder an der Startecke. Das Dach sitzt auf der zweiten Seite des Quadrats, an der du nach der ersten Seite ankommst.",
      concept: "Zerlegung in Teilaufgaben",
      difficulty: 4,
      setups: fixed(house),
      available: [...drawing, "repeat", ...functions],
      starter:
        "def quadrat(seite):\n    for _ in range(4):\n        forward(seite)\n        turn_right(90)\n",
      solution:
        "def quadrat(seite):\n    for _ in range(4):\n        forward(seite)\n        turn_right(90)\n\ndef dreieck(seite):\n    for _ in range(3):\n        forward(seite)\n        turn_left(120)\n\nquadrat(60)\nforward(60)\nturn_right(90)\ndreieck(60)\n",
      hint: "Das Dach beginnt an der Ecke, die du über die erste Seite des Quadrats erreichst, und läuft zuerst an der Quadratseite entlang.",
      tips: [
        "Zeichne erst das Quadrat. Danach steht die Schildkröte wieder am Start.",
        "Gehe an der Seitenwand zur Ecke, an der das Dach beginnt, und richte die Schildkröte auf die Oberkante aus.",
        "Das Dreieck dreht an jeder Ecke nach links, dann zeigt es vom Quadrat weg.",
      ],
      check: {
        prompt:
          "Warum lohnt es sich, quadrat und dreieck als eigene Befehle zu schreiben?",
        answer:
          "Jeder Teil wird einmal gelöst und getestet und lässt sich danach wiederverwenden.",
        distractors: [
          "Das Programm läuft dadurch schneller, weil insgesamt weniger Linien entstehen.",
          "Die Schildkröte braucht dann zwischen den Formen keine Drehungen mehr.",
        ],
        explanation:
          "Eigene Befehle machen aus einer großen Aufgabe kleine Teilaufgaben, die einzeln lösbar sind. Die Zahl der Linien und der nötigen Drehungen bleibt gleich.",
        misconception:
          "Funktionen machen das Programm schneller oder sparen Linien",
      },
      requirements: {
        types: ["define", "call", "repeat"],
        parameter: true,
        minFunctions: 2,
      },
    },
    {
      id: "turtle-sternenreihe",
      title: "Sternenreihe",
      subtitle: "Befehle kombinieren",
      description:
        "Zeichne drei fünfzackige Sterne in einer Reihe, die Seitenlängen sind 30, 40 und 50. Jeder Stern beginnt 70 weiter rechts als der vorige (von der Blickrichtung aus gesehen), die Strecke dazwischen wird nicht gezeichnet. Schreibe zwei Befehle: stern(seite) und weiter(abstand), und baue die Reihe aus Aufrufen.",
      concept: "Zerlegung, Wiederverwendung, Stift heben",
      difficulty: 4,
      setups: fixed(starRow),
      available: [...drawing, ...pen, "repeat", ...functions],
      starter:
        "def stern(seite):\n    for _ in range(5):\n        forward(seite)\n        turn_right(144)\n",
      solution:
        "def stern(seite):\n    for _ in range(5):\n        forward(seite)\n        turn_right(144)\n\ndef weiter(abstand):\n    pen_up()\n    turn_right(90)\n    forward(abstand)\n    turn_left(90)\n    pen_down()\n\nstern(30)\nweiter(70)\nstern(40)\nweiter(70)\nstern(50)\n",
      hint: "Die Folge aus Stift heben, Seitwärtsgehen und Stift senken kommt mehrfach vor.",
      tips: [
        "Der Stern kehrt nach dem Zeichnen zur Startecke zurück und schaut in die Startrichtung.",
        "Alles, was zwischen zwei Sternen passiert, gehört in einen zweiten Befehl mit einem Parameter.",
        "Rufe stern(30), weiter(70), stern(40), weiter(70) und stern(50) nacheinander auf.",
      ],
      check: {
        prompt:
          "Du willst den Abstand zwischen den Sternen auf 90 vergrößern. Was änderst du?",
        answer:
          "Nur die beiden Aufrufe von weiter, denn die Definitionen bleiben unverändert.",
        distractors: [
          "Die Definition von stern, weil die Sterne sonst zu nah beieinander liegen.",
          "Beide Definitionen, weil sich dann auch die Seiten der Sterne ändern.",
        ],
        explanation:
          "Der Abstand ist der Parameter von weiter. Er kommt nur in den Aufrufen vor. Die Definitionen bleiben, wie sie sind.",
        misconception: "Wer Parameter nutzt, muss die Definition anpassen",
      },
      requirements: {
        types: ["define", "call", "repeat"],
        parameter: true,
        minFunctions: 2,
      },
    },
    {
      id: "turtle-strichquadrat",
      title: "Das gestrichelte Quadrat",
      subtitle: "Übertragen: Strichlinie als Befehl",
      description:
        "Zeichne ein gestricheltes Quadrat mit Seitenlänge 60. Auf jeder Seite liegen vier Striche (je 10 lang), nach jedem Strich folgt eine Lücke von 5, auch nach dem letzten. Schreibe dafür einen Befehl strich(anzahl), der eine gestrichelte Seite zeichnet. Die Drehrichtung darfst du frei wählen.",
      concept: "Stift und Parameter in einer eigenen Funktion",
      difficulty: 4,
      role: "transfer",
      setups: fixed(dashedSquare, { mirrorOk: true }),
      available: [...drawing, ...pen, "repeat", ...functions],
      starter:
        "def strich(anzahl):\n    for _ in range(anzahl):\n        forward(10)\n",
      solution:
        "def strich(anzahl):\n    for _ in range(anzahl):\n        forward(10)\n        pen_up()\n        forward(5)\n        pen_down()\n\nfor _ in range(4):\n    strich(4)\n    turn_right(90)\n",
      hint: "Die Strichlinie der ersten Aufgabe lässt sich als Befehl wiederverwenden.",
      tips: [
        "Die Funktion zeichnet eine Seite. Das Quadrat entsteht aus vier Aufrufen mit Drehungen dazwischen.",
        "Der Parameter ist die Zahl der Striche. Er gehört in die Wiederholung der Funktion.",
        "Ein Strich besteht aus gehen, Stift heben, gehen und Stift senken.",
      ],
      check: {
        prompt: "Wie weit läuft die Schildkröte bei strich(6) insgesamt?",
        answer: "90 Schritte, denn sechs Striche zu 10 und sechs Lücken zu 5.",
        distractors: [
          "60 Schritte, denn die Lücken zählen nicht, nur die sechs Striche.",
          "85 Schritte, denn nach dem letzten Strich folgt keine Lücke mehr.",
        ],
        explanation:
          "In der Funktion folgt auf jeden Strich eine Lücke, also auch auf den letzten. Die Schildkröte läuft 6 mal 10 plus 6 mal 5 Schritte.",
        misconception: "Mit gehobenem Stift zählt die Strecke nicht",
      },
      requirements: { types: ["define", "call", "repeat"], parameter: true },
    },
    {
      id: "turtle-skyline",
      title: "Skyline",
      subtitle: "Übertragen: Rechteck mit zwei Parametern",
      description:
        "Zeichne eine Skyline aus drei Hochhäusern, die Wand an Wand auf einer gemeinsamen Grundlinie stehen: Breite mal Höhe sind 30 mal 80, 40 mal 120 und 30 mal 60. Das erste Haus beginnt an der Startecke, die anderen folgen von der Blickrichtung aus gesehen nach rechts. Schreibe dafür einen Befehl rechteck(breite, hoehe).",
      concept: "Funktion mit zwei Parametern, Reihenfolge der Argumente",
      difficulty: 4,
      role: "transfer",
      setups: fixed(skyline),
      available: [...drawing, "repeat", ...functions],
      starter:
        "def rechteck(breite, hoehe):\n    for _ in range(2):\n        forward(hoehe)\n        turn_right(90)\n",
      solution:
        "def rechteck(breite, hoehe):\n    for _ in range(2):\n        forward(hoehe)\n        turn_right(90)\n        forward(breite)\n        turn_right(90)\n\nrechteck(30, 80)\nturn_right(90)\nforward(30)\nturn_left(90)\nrechteck(40, 120)\nturn_right(90)\nforward(40)\nturn_left(90)\nrechteck(30, 60)\n",
      hint: "Die Grundlinie darf mehrfach gezeichnet werden. Du musst den Stift nicht heben.",
      tips: [
        "In der Funktion läuft die Schildkröte erst die Höhe, dann die Breite, jeweils mit einer Drehung dazwischen.",
        "Nach einem Rechteck steht die Schildkröte wieder an der Startecke. Gehe an der Grundlinie um die Breite weiter.",
        "Rufe rechteck mit 30, 80 auf, wandere 30 weiter, rufe rechteck mit 40, 120 auf, wandere 40 weiter und rufe rechteck mit 30, 60 auf.",
      ],
      check: {
        prompt:
          "Du vertauschst beim Aufruf rechteck(30, 80) die Zahlen zu rechteck(80, 30). Was passiert?",
        answer:
          "Es entsteht ein liegendes Rechteck, denn jetzt ist die Breite 80 und die Höhe 30.",
        distractors: [
          "Es entsteht dasselbe Rechteck, denn Breite mal Höhe ergibt immer dasselbe.",
          "Das Programm bricht mit einem Fehler ab, weil 80 größer als 30 ist.",
        ],
        explanation:
          "Die Argumente werden nach der Reihenfolge den Parametern zugeordnet. Der erste Wert ist die Breite, der zweite die Höhe.",
        misconception: "Die Reihenfolge der Argumente ist egal",
      },
      requirements: { types: ["define", "call", "repeat"], parameter: true },
    },
    {
      id: "turtle-rosette-befehle",
      title: "Rosetten aus Vielecken",
      subtitle: "Ein Befehl ruft einen anderen auf",
      description:
        "Eine Rosette besteht aus n gleichen n-Ecken, die sich die Startecke teilen und von einem zum nächsten um 360 geteilt durch n Grad gedreht sind. Zeichne mit zwei Aufrufen eine Rosette aus fünf Fünfecken (Seite 40) und eine aus drei Dreiecken (Seite 60), beide an derselben Startecke. Baue dafür vieleck(n, laenge) und rosette(n, laenge), wobei rosette den Befehl vieleck aufruft.",
      concept: "Verschachtelte Funktionsaufrufe",
      difficulty: 5,
      role: "challenge",
      setups: fixed(rosettes),
      available: [...drawing, "repeat", "math", ...functions],
      starter: vieleckDef,
      solution: `${vieleckDef}\ndef rosette(n, laenge):\n    for _ in range(n):\n        vieleck(n, laenge)\n        turn_right(360 / n)\n\nrosette(5, 40)\nrosette(3, 60)\n`,
      hint: "Nach einem Vieleck steht die Schildkröte wieder am Start. Was fehlt, bis das nächste anders liegt?",
      tips: [
        "Die Rosette ist eine Schleife über Aufrufe von vieleck. Das Vieleck selbst musst du nicht neu schreiben.",
        "n kommt in rosette zweimal vor: als Zahl der Vielecke und als Zahl der Ecken.",
        "Rufe in der Schleife vieleck(n, laenge) auf und drehe danach um 360 / n nach rechts.",
      ],
      check: {
        prompt:
          "Wie oft läuft die Schleife in vieleck insgesamt bei rosette(5, 40)?",
        answer: "25-mal: fünfmal pro Fünfeck, und es gibt fünf Fünfecke.",
        distractors: [
          "10-mal: zwei Schleifen mit je fünf Durchläufen werden addiert.",
          "5-mal: die Schleife in rosette läuft fünfmal und ruft vieleck nur auf.",
        ],
        explanation:
          "Bei verschachtelten Aufrufen werden die Durchläufe multipliziert: Fünf Aufrufe von vieleck, jeder mit fünf Schleifendurchläufen.",
        misconception: "Bei Verschachtelung addieren sich die Wiederholungen",
      },
      requirements: {
        types: ["define", "call", "repeat"],
        parameter: true,
        minFunctions: 2,
      },
    },
  ],
);
