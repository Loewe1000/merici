import { worldTasks } from "./worldTasks.ts";
import { figure, polygonPath, fixed, type Pen } from "./turtleFigures.ts";
import { turtleFunktionenTasks } from "./turtleTasksFunktionen.ts";
import { turtleMusterTasks } from "./turtleTasksMuster.ts";
import { turtleFraktaleTasks } from "./turtleTasksFraktale.ts";

const drawing = ["forward", "turnLeft", "turnRight"];

const square = figure(polygonPath(4, 80));
const triangle = figure(polygonPath(3, 90));
const rectangle = figure((pen) => {
  for (let i = 0; i < 2; i++) {
    pen.forward(100);
    pen.right(90);
    pen.forward(50);
    pen.right(90);
  }
});
const stairs = figure((pen) => {
  for (let i = 0; i < 4; i++) {
    pen.forward(30);
    pen.right(90);
    pen.forward(30);
    pen.left(90);
  }
});
const hexagon = figure(polygonPath(6, 50));
const pentagon = figure(polygonPath(5, 60));
const star = figure((pen) => {
  for (let i = 0; i < 5; i++) {
    pen.forward(100);
    pen.right(144);
  }
});
const house = figure((pen: Pen) => {
  pen.forward(80);
  pen.right(30);
  pen.forward(80);
  pen.right(120);
  pen.forward(80);
  pen.right(30);
  pen.forward(80);
  pen.right(90);
  pen.forward(80);
});
const eightStar = figure((pen) => {
  for (let i = 0; i < 8; i++) {
    pen.forward(90);
    pen.right(135);
  }
});
const septagram = figure((pen) => {
  for (let i = 0; i < 7; i++) {
    pen.forward(110);
    pen.right(1080 / 7);
  }
});

/** Kapitel „Figuren mit der Schildkröte“: Strecken, Winkel, Wiederholung, Vielecke und Sterne. */
export const turtleFigurenTasks = worldTasks("turtle", "welt-turtle", [
  {
    id: "turtle-quadrat",
    title: "Das erste Quadrat",
    subtitle: "Strecken und Drehungen",
    description:
      "Die Schildkröte steht an einer Ecke des blassen Quadrats und schaut an einer Seite entlang. Zeichne das Quadrat mit Seitenlänge 80 nach: Gehe eine Seite, drehe dich um 90 Grad nach rechts und mache das für alle vier Seiten.",
    concept: "Befehlsfolge mit Strecken und Winkeln",
    difficulty: 1,
    setups: fixed(square),
    available: drawing,
    starter: "forward(80)\n",
    solution:
      "forward(80)\nturn_right(90)\nforward(80)\nturn_right(90)\nforward(80)\nturn_right(90)\nforward(80)\nturn_right(90)\n",
    hint: "Das Quadrat ist erst geschlossen, wenn die Schildkröte wieder an ihrer Startecke steht.",
    tips: [
      "Die Schildkröte dreht sich auf der Stelle. Sie zieht nur beim Gehen eine Linie.",
      "Ein Quadrat hat vier gleich lange Seiten und vier rechte Winkel.",
      "Gehe 80, drehe dich rechts um 90 und wiederhole das, bis das Quadrat geschlossen ist.",
    ],
    check: {
      prompt:
        "Die Schildkröte hat vier Seiten gezeichnet und sich viermal um 90 Grad gedreht. Wohin schaut sie jetzt?",
      answer:
        "In die Startrichtung, denn viermal 90 Grad sind eine volle Drehung.",
      distractors: [
        "Entgegen der Startrichtung, weil sie sich mit jeder Ecke weiter vom Start entfernt.",
        "Nach rechts von der Startrichtung, weil die letzte Drehung nach rechts ging.",
      ],
      explanation:
        "Vier Viertelkreise ergeben 360 Grad, also einmal ganz herum. Die Schildkröte schaut wieder in die Startrichtung.",
      misconception:
        "Nach mehreren Drehungen ist die Blickrichtung nicht vorhersehbar",
    },
  },
  {
    id: "turtle-dreieck",
    title: "Das gleichseitige Dreieck",
    subtitle: "Der Drehwinkel ist nicht der Innenwinkel",
    description:
      "Zeichne ein gleichseitiges Dreieck mit Seitenlänge 90. Die Schildkröte steht an einer Ecke und schaut an einer Seite entlang. Überlege, um wie viel Grad du dich an jeder Ecke nach rechts drehen musst, damit die Figur sich schließt und alle drei Seiten gleich lang sind.",
    concept: "Drehwinkel an der Ecke bestimmen",
    difficulty: 1,
    setups: fixed(triangle),
    available: drawing,
    starter: "forward(90)\n",
    solution:
      "forward(90)\nturn_right(120)\nforward(90)\nturn_right(120)\nforward(90)\nturn_right(120)\n",
    hint: "Nach der dritten Seite muss die Schildkröte genauso schauen wie am Anfang.",
    tips: [
      "Der Drehwinkel der Schildkröte ist nicht der Winkel, den das Dreieck innen an der Ecke hat.",
      "Alle drei Drehungen zusammen ergeben eine volle Runde.",
      "Teile die volle Runde von 360 Grad durch die drei Ecken.",
    ],
    check: {
      prompt:
        "Ein Dreieck hat innen drei Winkel von je 60 Grad. Warum dreht sich die Schildkröte trotzdem um 120 Grad?",
      answer:
        "Sie dreht um den Außenwinkel, denn drei Drehungen müssen 360 Grad ergeben.",
      distractors: [
        "Sie dreht zweimal pro Ecke, weil jede Ecke aus zwei Seiten besteht.",
        "Sie dreht um die Seitenlänge geteilt durch drei, denn 90 geteilt durch drei ist 30.",
      ],
      explanation:
        "Der Innenwinkel und der Drehwinkel ergeben zusammen 180 Grad: 60 plus 120. Die drei Drehungen zu je 120 Grad machen eine volle Runde.",
      misconception: "Der Drehwinkel ist der Innenwinkel der Figur",
    },
  },
  {
    id: "turtle-rechteck",
    title: "Das Rechteck",
    subtitle: "Eine Runde, die sich wiederholt",
    description:
      "Zeichne ein Rechteck: Die Schildkröte läuft erst die lange Seite (100), dreht sich nach rechts, läuft die kurze Seite (50) und dreht sich wieder. Diese Folge aus vier Befehlen musst du nur einmal aufschreiben und mit „wiederhole … mal“ wiederholen. Mit höchstens sechs Blöcken.",
    concept: "Wiederholung einer Befehlsfolge",
    difficulty: 2,
    setups: fixed(rectangle),
    available: [...drawing, "repeat"],
    starter: "forward(100)\nturn_right(90)\nforward(50)\nturn_right(90)\n",
    solution:
      "for _ in range(2):\n    forward(100)\n    turn_right(90)\n    forward(50)\n    turn_right(90)\n",
    hint: "Welche Befehle kommen in jeder Runde gleich vor, und wie viele Runden sind nötig?",
    tips: [
      "Das Rechteck besteht aus zwei gleichen Hälften, jede mit einer langen und einer kurzen Seite.",
      "Packe die vier Befehle in eine Wiederholung. Sie läuft nicht so oft wie das Rechteck Ecken hat.",
      "Eine Runde zeichnet eine lange und eine kurze Seite. Wiederhole sie zweimal.",
    ],
    check: {
      prompt:
        "Eine Runde besteht aus langer Seite, Drehung, kurzer Seite und Drehung. Wie oft muss sie laufen?",
      answer: "Zweimal, denn eine Runde zeichnet zwei der vier Seiten.",
      distractors: [
        "Viermal, denn ein Rechteck hat vier Ecken und jede braucht eine Runde.",
        "Einmal, denn die Schildkröte läuft in einer Runde um das ganze Rechteck.",
      ],
      explanation:
        "Das Rechteck hat vier Seiten, eine Runde zeichnet zwei davon. Nach zwei Runden ist die Figur geschlossen.",
      misconception: "Die Zahl der Wiederholungen ist immer die Zahl der Ecken",
    },
    requirements: { types: ["repeat"] },
    maxBlocks: 6,
  },
  {
    id: "turtle-treppe",
    title: "Die Treppe",
    subtitle: "Rechts- und Linksdrehung im Wechsel",
    description:
      "Zeichne eine Treppe mit vier Stufen. Jede Stufe besteht aus 30 Schritten geradeaus und 30 Schritten nach rechts. Danach schaut die Schildkröte wieder in dieselbe Richtung wie vorher und die nächste Stufe beginnt. Nutze „wiederhole … mal“ und beide Drehbefehle.",
    concept: "Wiederholung mit Rechts- und Linksdrehung",
    difficulty: 2,
    setups: fixed(stairs),
    available: [...drawing, "repeat"],
    starter: "forward(30)\nturn_right(90)\nforward(30)\n",
    solution:
      "for _ in range(4):\n    forward(30)\n    turn_right(90)\n    forward(30)\n    turn_left(90)\n",
    hint: "Was muss nach dem Seitwärtsgehen passieren, damit die nächste Stufe wieder geradeaus beginnt?",
    tips: [
      "Eine Stufe geht erst ein Stück geradeaus und dann ein Stück zur Seite.",
      "Nach dem Stück zur Seite muss die Schildkröte zurückdrehen, bevor die Wiederholung von vorn beginnt.",
      "Gerade 30, rechts 90, gerade 30, links 90. Das viermal.",
    ],
    check: {
      prompt:
        "Die Schildkröte hat die Treppe fertig gezeichnet. Wohin schaut sie?",
      answer:
        "In die Startrichtung, denn in jeder Stufe heben sich die beiden Drehungen auf.",
      distractors: [
        "Nach rechts von der Startrichtung, denn die Treppe führt insgesamt nach rechts.",
        "Nach links von der Startrichtung, denn die Drehung jeder Stufe endet nach links.",
      ],
      explanation:
        "Pro Stufe dreht sie 90 Grad rechts und 90 Grad links. Das ergibt null Grad, also schaut sie am Ende wie am Anfang.",
      misconception: "Die Blickrichtung hängt nur von der letzten Drehung ab",
    },
    requirements: { types: ["repeat"] },
    maxBlocks: 6,
  },
  {
    id: "turtle-sechseck",
    title: "Das Sechseck",
    subtitle: "Feste Wiederholung und der Drehwinkel",
    description:
      "Zeichne ein regelmäßiges Sechseck mit Seitenlänge 50. Alle sechs Seiten sind gleich lang und alle Ecken gleich. Wie weit musst du dich an jeder Ecke nach rechts drehen, damit du nach sechs Seiten wieder am Start ankommst? Nutze eine Wiederholung.",
    concept: "Feste Wiederholung, Winkel = 360° / Ecken",
    difficulty: 2,
    setups: fixed(hexagon),
    available: [...drawing, "repeat"],
    starter: "for _ in range(6):\n    forward(50)\n",
    solution: "for _ in range(6):\n    forward(50)\n    turn_right(60)\n",
    hint: "Wann schaut die Schildkröte wieder genauso wie am Anfang?",
    tips: [
      "Eine Seite und eine Drehung bilden eine Runde, die sich sechsmal wiederholt.",
      "Die sechs gleichen Drehungen ergeben zusammen eine ganze Drehung von 360 Grad.",
      "360 geteilt durch 6 ergibt 60: Drehe an jeder Ecke um 60 Grad.",
    ],
    check: {
      prompt:
        "Um wie viel Grad dreht sich die Schildkröte an jeder Ecke eines regelmäßigen Achtecks?",
      answer: "Um 45 Grad, denn 360 Grad geteilt durch 8 ergibt 45.",
      distractors: [
        "Um 135 Grad, denn so groß ist der Winkel innen in jeder Ecke.",
        "Um 90 Grad, denn jedes regelmäßige Vieleck hat rechte Winkel.",
      ],
      explanation:
        "Der Drehwinkel ist nicht der Innenwinkel der Figur. Alle Drehungen zusammen ergeben eine volle Drehung von 360 Grad.",
      misconception: "Der Drehwinkel ist der Innenwinkel der Figur",
    },
    requirements: { types: ["repeat"] },
    maxBlocks: 4,
  },
  {
    id: "turtle-fuenfeck-fehler",
    title: "Vorhersage: das Fünfeck",
    subtitle: "Erst voraussagen, dann ausführen und verbessern",
    description:
      "Das Programm im Editor soll ein regelmäßiges Fünfeck mit Seitenlänge 60 zeichnen. Lies es genau und beantworte die Verständnisfrage, bevor du es ausführst: Wo steht die Schildkröte nach dem Programm? Führe es dann aus, vergleiche mit der blassen Zielfigur und korrigiere den Fehler.",
    concept: "Ablauf vorhersagen, Fehler im Drehwinkel finden",
    difficulty: 2,
    setups: fixed(pentagon),
    available: [...drawing, "repeat"],
    starter: "for _ in range(5):\n    forward(60)\n    turn_right(60)\n",
    solution: "for _ in range(5):\n    forward(60)\n    turn_right(72)\n",
    hint: "Die Schleife läuft richtig oft. Was sagt die Schildkröte nach fünf Drehungen über die Blickrichtung?",
    tips: [
      "Die Seitenlänge und die Zahl der Wiederholungen stimmen. Es geht um die Zahl hinter „drehe rechts“.",
      "Nach fünf Ecken muss die Schildkröte genau eine volle Runde gedreht haben.",
      "Teile 360 durch 5.",
    ],
    check: {
      prompt:
        "Das Startprogramm läuft fünfmal: gehen, 60 Grad nach rechts drehen. Wo steht die Schildkröte danach?",
      answer:
        "Noch eine Seitenlänge vom Start entfernt, denn die Figur ist offen.",
      distractors: [
        "Wieder genau am Start, denn nach der Schleife schließt sich jede Figur.",
        "Wieder am Start und in Startrichtung, denn fünf Drehungen sind eine volle Runde.",
      ],
      explanation:
        "Fünf Drehungen zu 60 Grad ergeben nur 300 Grad. Die Schildkröte zeichnet fünf Seiten eines Sechsecks und steht vor der sechsten, also eine Seitenlänge vom Start entfernt. Für ein Fünfeck sind 5 mal 72 Grad nötig.",
      misconception: "Eine Wiederholung schließt die Figur von selbst",
    },
    requirements: { types: ["repeat"] },
    maxBlocks: 4,
  },
  {
    id: "turtle-stern",
    title: "Der Fünfzack-Stern",
    subtitle: "Mehr als eine Runde",
    description:
      "Zeichne einen fünfzackigen Stern in einem Zug: fünf gleich lange Linien (je 100), die sich kreuzen. Du brauchst eine Wiederholung und musst den Drehwinkel selbst herausfinden. Anders als beim Fünfeck sieht die Schildkröte an jeder Spitze deutlich weiter zurück. Ob du nach links oder nach rechts drehst, ist egal.",
    concept: "Sterne: Drehwinkel aus mehreren vollen Runden",
    difficulty: 3,
    setups: fixed(star, { mirrorOk: true }),
    available: [...drawing, "repeat"],
    starter: "for _ in range(5):\n    forward(100)\n",
    solution: "for _ in range(5):\n    forward(100)\n    turn_right(144)\n",
    hint: "Wie oft hat sich die Schildkröte insgesamt ganz herumgedreht, wenn der Stern fertig ist?",
    tips: [
      "Beim Fünfeck ist es eine volle Runde. Beim Stern ist die Gesamtdrehung größer.",
      "Nach den fünf Linien muss sich die Schildkröte genau zweimal ganz herumgedreht haben.",
      "Zweimal 360 Grad, geteilt durch die fünf Spitzen.",
    ],
    check: {
      prompt:
        "Warum dreht sich die Schildkröte beim Stern um 144 Grad und nicht um 72 Grad?",
      answer:
        "Bei 72 Grad entstünde ein Fünfeck, für den Stern sind zwei volle Drehungen nötig.",
      distractors: [
        "Der Stern hat längere Seiten als das Fünfeck, deshalb ist der Winkel größer.",
        "Die Spitze hat innen 144 Grad, und der Drehwinkel ist immer der Innenwinkel.",
      ],
      explanation:
        "72 mal 5 ergibt eine volle Drehung und damit ein Fünfeck. 144 mal 5 ergibt 720 Grad, also zwei volle Drehungen, und die Linien kreuzen sich zum Stern.",
      misconception: "Der Drehwinkel hängt von der Seitenlänge ab",
    },
    requirements: { types: ["repeat"] },
    maxBlocks: 4,
  },
  {
    id: "turtle-haus",
    title: "Der Hausumriss",
    subtitle: "Winkel selbst herausfinden",
    description:
      "Zeichne den Umriss eines Hauses in einem Zug, ohne Wiederholung: eine Wand, das Dach aus zwei Linien, die andere Wand und der Boden. Alle fünf Linien sind 80 lang. Das Dach bildet mit dem Boden ein gleichseitiges Dreieck, die Wände stehen senkrecht auf dem Boden. Die Schildkröte steht an der Ecke der ersten Wand und schaut an ihr entlang. Das Haus darf nach links oder nach rechts stehen.",
    concept: "Winkel zusammengesetzter Figuren",
    difficulty: 3,
    role: "transfer",
    setups: fixed(house, { mirrorOk: true }),
    available: drawing,
    starter: "forward(80)\n",
    solution:
      "forward(80)\nturn_right(30)\nforward(80)\nturn_right(120)\nforward(80)\nturn_right(30)\nforward(80)\nturn_right(90)\nforward(80)\n",
    hint: "An der Dachkante geht es nicht um den Winkel im Haus, sondern darum, wie sich die Blickrichtung ändert.",
    tips: [
      "Zerlege den Weg: Wand, Knick zum Dach, Dachspitze, Knick zur Wand, Wand, Boden.",
      "Die Dachspitze ist eine Ecke eines gleichseitigen Dreiecks. Zwischen Wand und Dachseite ändert sich die Richtung nur um 30 Grad, weil die Dachseite 60 Grad zum Boden hat.",
      "Die Drehungen nach rechts sind 30, 120, 30 und 90 Grad, in dieser Reihenfolge.",
    ],
    check: {
      prompt:
        "An der Dachspitze dreht sich die Schildkröte um 120 Grad. Welchen Winkel hat das Dach dort innen?",
      answer:
        "60 Grad, denn Drehwinkel und Innenwinkel ergeben zusammen 180 Grad.",
      distractors: [
        "120 Grad, denn der Drehwinkel ist immer auch der Innenwinkel.",
        "90 Grad, denn Wand und Dach stehen aufeinander senkrecht.",
      ],
      explanation:
        "An jeder Ecke ergänzen sich der Innenwinkel und die Drehung zu 180 Grad. Das gleichseitige Dreieck hat innen 60 Grad, also dreht man um 120.",
      misconception: "Der Drehwinkel ist der Innenwinkel der Figur",
    },
  },
  {
    id: "turtle-achtstern",
    title: "Der Achtzack-Stern",
    subtitle: "Übertragen: neuer Stern, neuer Winkel",
    description:
      "Zeichne diesen Stern aus acht gleich langen Linien (je 90) in einem Zug. Er entsteht wie der Fünfzack-Stern, nur mit anderen Zahlen. Du bekommst die Zielfigur, aber keinen Winkel: Zähle selbst, wie viele volle Drehungen die Schildkröte macht, bis der Stern geschlossen ist. Die Drehrichtung darfst du frei wählen.",
    concept: "Sterne: Winkel aus Drehungen und Ecken berechnen",
    difficulty: 4,
    role: "transfer",
    setups: fixed(eightStar, { mirrorOk: true }),
    available: [...drawing, "repeat"],
    starter: "for _ in range(8):\n    forward(90)\n",
    solution: "for _ in range(8):\n    forward(90)\n    turn_right(135)\n",
    hint: "Bei diesem Stern sind es mehr volle Drehungen als beim Fünfzack-Stern.",
    tips: [
      "Probiere es aus: Mit welchem Winkel schließt sich die Figur nach acht Linien?",
      "Der Gesamtwinkel muss ein Vielfaches von 360 Grad sein. Bei diesem Stern sind es drei volle Drehungen.",
      "Dreimal 360 Grad, geteilt durch die acht Ecken.",
    ],
    check: {
      prompt:
        "Welche Gesamtdrehung hat die Schildkröte, wenn sie acht Linien mit je 135 Grad dazwischen gezeichnet hat?",
      answer:
        "1080 Grad, also drei volle Drehungen, deshalb schließt sich der Stern.",
      distractors: [
        "360 Grad, also genau eine volle Drehung wie bei jedem regelmäßigen Vieleck.",
        "720 Grad, also zwei volle Drehungen wie beim Fünfzack-Stern.",
      ],
      explanation:
        "Acht Drehungen zu je 135 Grad ergeben 1080 Grad. Das sind drei volle Drehungen, die Schildkröte schaut wieder in die Startrichtung und steht am Anfang.",
      misconception:
        "Ein geschlossener Stern braucht immer genau zwei volle Drehungen",
    },
    requirements: { types: ["repeat"] },
    maxBlocks: 4,
  },
  {
    id: "turtle-siebenstern",
    title: "Der Siebenzack-Stern",
    subtitle: "Der Drehwinkel ist keine ganze Zahl",
    description:
      "Zeichne einen siebenzackigen Stern in einem Zug: sieben gleich lange Linien (je 110). Die Schildkröte dreht sich dabei insgesamt dreimal ganz herum, bevor sich die Figur schließt. Der Drehwinkel ist keine ganze Zahl. Du darfst ihn als Rechnung in den Drehblock schreiben oder auf zwei Nachkommastellen runden. Die Drehrichtung darfst du frei wählen.",
    concept:
      "Sterne: Winkel aus Umläufen und Ecken berechnen, auch mit Kommazahl",
    difficulty: 5,
    role: "challenge",
    setups: fixed(septagram, { mirrorOk: true }),
    available: [...drawing, "repeat", "math"],
    starter: "for _ in range(7):\n    forward(110)\n",
    solution:
      "for _ in range(7):\n    forward(110)\n    turn_right(1080 / 7)\n",
    hint: "Wie viele volle Drehungen gehören zu diesem Stern, und auf wie viele Ecken verteilen sie sich?",
    tips: [
      "Beim Fünfzack-Stern sind es zwei volle Drehungen auf fünf Ecken. Hier sind es drei volle Drehungen auf sieben Ecken.",
      "Die Gesamtdrehung ist dreimal 360 Grad. Sie wird gleichmäßig auf die sieben Ecken verteilt.",
      "1080 geteilt durch 7 sind etwa 154,29 Grad. Mit dem Rechenblock bleibt die Zahl genau.",
    ],
    check: {
      prompt:
        "Warum kommt es beim Siebenzack-Stern auf die genaue Rechnung an und nicht auf eine ganze Zahl in der Nähe?",
      answer:
        "Jeder Fehler wird siebenmal addiert, sodass sich die Linien nicht mehr treffen.",
      distractors: [
        "Die Schildkröte rundet jede Drehung selbst auf ganze Grad, das stört die Figur.",
        "Ein Stern mit sieben Zacken schließt sich nur bei ganzzahligen Winkeln.",
      ],
      explanation:
        "Der Winkel 154,29 Grad ist nur gerundet. Bei 155 Grad wäre die Gesamtdrehung 1085 statt 1080 Grad, und der Fehler summiert sich mit jeder Ecke. Der Rechenblock 1080 geteilt durch 7 vermeidet das Runden.",
      misconception: "Ein kleiner Fehler im Drehwinkel bleibt unsichtbar",
    },
    requirements: { types: ["repeat"] },
    maxBlocks: 5,
  },
]);

/** Alle Aufgaben der Zeichenschildkröte in Kapitelreihenfolge. */
export const turtleTasks = [
  ...turtleFigurenTasks,
  ...turtleFunktionenTasks,
  ...turtleMusterTasks,
  ...turtleFraktaleTasks,
];
