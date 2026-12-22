import { worldTasks } from "./worldTasks.ts";
import { figure, polygonPath, fixed, type Pen } from "./turtleFigures.ts";
import { localFigure } from "./turtle.ts";
import type { Task, Value } from "../engine.ts";
import type { TurtleSetup } from "./turtle.ts";

/**
 * Zusätzliche Anwenden-Aufgaben der Schildkröte: Zu den Gartenkapiteln 1, 2, 3, 5, 6, 11 und 12
 * kommen Pflichtaufgaben dazu, damit jedes dieser Kapitel mindestens drei hat (zusammen mit den
 * Aufgaben der Figuren- und Musterkapitel). Zum Gartenkapitel 7 (solange) gibt es keine: Die
 * Schildkröte hat nur den Sensor „Stift unten?“ als Wahr-oder-falsch-Wert, und alle Zahlensensoren
 * brauchen Vergleiche aus Kapitel 8.
 * Aufgaben mit Eingabe haben mehrere gezeichnete Welten (Eingabe und Zielfigur passen zusammen).
 */
const drawing = ["forward", "turnLeft", "turnRight"];

/** Eine Welt mit Eingabe: Die Zielfigur gehört zu dieser einen Eingabe. */
const withInput = (
  build: (pen: Pen) => void,
  inputs: Value[],
): TurtleSetup => ({ target: figure(build), inputs });

const gate = figure((pen) => {
  pen.forward(80);
  pen.right(90);
  pen.forward(40);
  pen.right(90);
  pen.forward(80);
});
const sawtooth = figure((pen) => {
  pen.forward(60);
  pen.right(120);
  pen.forward(60);
  pen.left(120);
  pen.forward(60);
  pen.right(120);
  pen.forward(60);
});
const flag = figure((pen) => {
  pen.forward(100);
  pen.right(90);
  pen.forward(50);
  pen.right(90);
  pen.forward(40);
  pen.right(90);
  pen.forward(50);
});
const rhombus = figure((pen) => {
  for (let i = 0; i < 2; i++) {
    pen.forward(60);
    pen.right(60);
    pen.forward(60);
    pen.right(120);
  }
});
const threeStairs = figure((pen) => {
  for (let i = 0; i < 3; i++) {
    pen.forward(30);
    pen.right(90);
    pen.forward(30);
    pen.left(90);
  }
});
const parallelogram = figure((pen) => {
  for (let i = 0; i < 2; i++) {
    pen.forward(80);
    pen.right(60);
    pen.forward(40);
    pen.right(120);
  }
});
const hexagon50 = figure(polygonPath(6, 50));
const triangleWheel = figure((pen) => {
  for (let i = 0; i < 6; i++) {
    polygonPath(3, 50)(pen);
    pen.right(60);
  }
});
const pinwheel = figure((pen) => {
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      pen.forward(60);
      pen.right(90);
      pen.forward(30);
      pen.right(90);
    }
    pen.right(90);
  }
});
const posts = figure((pen) => {
  pen.forward(80);
  pen.up();
  pen.right(90);
  pen.forward(80);
  pen.down();
  pen.right(90);
  pen.forward(80);
});
const hexagonGaps = figure((pen) => {
  for (let i = 0; i < 6; i++) {
    if (i % 2 === 0) pen.forward(50);
    else (pen.up(), pen.forward(50), pen.down());
    pen.right(60);
  }
});

/** Gartenkapitel 1, 2, 3 und 5: im Kapitel „Figuren mit der Schildkröte“. */
const figurenAnwenden = worldTasks("turtle", "welt-turtle", [
  {
    id: "turtle-tor",
    title: "Das Tor",
    subtitle: "Drei Linien, zwei Drehungen",
    description:
      "Zeichne das Tor der Zielfigur: zwei senkrechte Pfosten der Länge 80, oben verbunden durch einen Balken der Länge 40. Die Schildkröte startet unten an einem Pfosten und schaut nach oben. Die Drehungen gehen nach rechts.",
    concept: "Befehlsfolge mit Strecken und Winkeln",
    difficulty: 1,
    setups: fixed(gate),
    available: drawing,
    starter: "forward(80)\n",
    solution:
      "forward(80)\nturn_right(90)\nforward(40)\nturn_right(90)\nforward(80)\n",
    hint: "Das Tor hat drei Linien. Zwischen zwei Linien liegt jeweils eine Drehung.",
    tips: [
      "Wie viele Linien hat das Tor, und wie viele Drehungen liegen dazwischen?",
      "Die Schildkröte dreht sich auf der Stelle und zieht nur beim Gehen eine Linie. Der Pfosten ist die erste Linie.",
      "Gehe zuerst den linken Pfosten hinauf. Drehe dich dann nach rechts, um den Balken zu gehen.",
    ],
    check: {
      prompt:
        "Die Schildkröte hat den Pfosten gezeichnet und dreht sich um 90 Grad nach rechts. Wohin geht sie jetzt?",
      answer: "Nach rechts, denn sie läuft in ihre neue Blickrichtung.",
      distractors: [
        "Nach oben, denn eine Drehung ändert nur die Richtung der Linie.",
        "Nach unten, denn nach einer Rechtsdrehung geht es immer abwärts.",
      ],
      explanation:
        "Nach der Drehung schaut die Schildkröte nach rechts. Der nächste Gehen-Befehl zieht die Linie in diese Richtung.",
      misconception: "Eine Drehung ändert die Richtung der nächsten Linie nicht",
    },
  },
  {
    id: "turtle-saegezahn",
    title: "Der Sägezahn",
    subtitle: "Eine Folge planen, in der die Reihenfolge zählt",
    description:
      "Zeichne den Sägezahn der Zielfigur: vier gleich lange Linien (je 60), die abwechselnd steil nach oben und schräg nach unten laufen. Die Schildkröte startet unten links und schaut nach oben. Die Drehungen betragen 120 Grad, abwechselnd nach rechts und nach links.",
    concept: "Befehlsfolge: Drehungen abwechselnd planen",
    difficulty: 2,
    setups: fixed(sawtooth),
    available: drawing,
    starter: "forward(60)\n",
    solution:
      "forward(60)\nturn_right(120)\nforward(60)\nturn_left(120)\nforward(60)\nturn_right(120)\nforward(60)\n",
    hint: "Nach jeder Linie wechselt die Richtung der Drehung. Prüfe an der Zielfigur, welche Drehung zu welcher Ecke gehört.",
    tips: [
      "Wo liegt die erste Ecke der Zielfigur, und in welche Richtung knickt die Linie dort ab?",
      "Die Drehungen wechseln sich ab: erst eine nach rechts, dann eine nach links.",
      "Gehe die erste Linie, drehe dich nach rechts und gehe die zweite. Danach geht es mit der Gegendrehung weiter.",
    ],
    check: {
      prompt:
        "Die Schildkröte schaut nach der Drehung um 120 Grad nach rechts schräg nach unten. Wie wird sie wieder steil?",
      answer: "Mit einer Drehung um 120 Grad nach links.",
      distractors: [
        "Mit einer weiteren Drehung um 120 Grad nach rechts.",
        "Mit einer Drehung um 60 Grad nach links.",
      ],
      explanation:
        "Die zweite Drehung muss die erste ausgleichen: 120 Grad nach links bringen die Schildkröte zurück in die Startrichtung.",
      misconception: "Zwei Drehungen in dieselbe Richtung führen zurück",
    },
  },
  {
    id: "turtle-fahne",
    title: "Die Fahne",
    subtitle: "Mast und Fahnentuch in einer Folge",
    description:
      "Zeichne die Fahne der Zielfigur: ein Mast der Länge 100 und oben daran ein Tuch, ein Rechteck von 50 mal 40. Die Schildkröte startet unten am Mast und schaut nach oben. Das Tuch hängt rechts am Mast, alle Drehungen gehen nach rechts.",
    concept: "Befehlsfolge: Teile einer Figur aneinanderreihen",
    difficulty: 2,
    setups: fixed(flag),
    available: drawing,
    starter: "forward(100)\n",
    solution:
      "forward(100)\nturn_right(90)\nforward(50)\nturn_right(90)\nforward(40)\nturn_right(90)\nforward(50)\n",
    hint: "Das Tuch beginnt am oberen Ende des Mastes. Die letzte Linie des Tuchs endet wieder am Mast.",
    tips: [
      "Wo endet der Mast, und wo beginnt das Tuch?",
      "Das Tuch ist ein Rechteck mit einer offenen Seite. Der Mast ist seine vierte Seite.",
      "Gehe zuerst den Mast hinauf. Danach zeichnest du drei Seiten des Tuchs, jeweils nach einer Rechtsdrehung.",
    ],
    check: {
      prompt:
        "Das Tuch ist 50 breit und 40 hoch. Wie viele Linien zeichnest du für das Tuch neu?",
      answer: "Drei, denn die vierte Seite ist schon der Mast.",
      distractors: [
        "Vier, denn ein Rechteck hat immer vier eigene Linien.",
        "Zwei, denn ein Rechteck hat nur eine Breite und eine Höhe.",
      ],
      explanation:
        "Das Tuch liegt am Mast. Die obere, die rechte und die untere Seite sind neu, die linke Seite ist der Mast.",
      misconception: "Jede Figur braucht ihre Linien noch einmal eigens",
    },
  },
  {
    id: "turtle-raute",
    title: "Die Raute",
    subtitle: "Vier gleiche Seiten ohne rechten Winkel",
    description:
      "Zeichne die Raute mit vier Seiten der Länge 60; die Schildkröte startet an einer Ecke und schaut nach oben. Die Innenwinkel sind abwechselnd 120 und 60 Grad, zuerst 120. Bestimme selbst, wie weit sich die Schildkröte jeweils nach rechts dreht.",
    concept: "Befehlsfolge mit zwei verschiedenen Drehungen",
    difficulty: 2,
    setups: fixed(rhombus),
    available: drawing,
    starter: "forward(60)\n",
    solution:
      "forward(60)\nturn_right(60)\nforward(60)\nturn_right(120)\nforward(60)\nturn_right(60)\nforward(60)\nturn_right(120)\n",
    hint: "Die Raute ist erst geschlossen, wenn die Schildkröte wieder an ihrer Startecke steht.",
    tips: [
      "Die Schildkröte dreht sich nicht um den Winkel innen in der Ecke, sondern um den Außenwinkel.",
      "Rechne für jede Ecke 180 minus den Innenwinkel.",
      "An der ersten Ecke drehst du 180 minus 120 Grad, an der zweiten 180 minus 60 Grad. Dieses Paar kommt zweimal vor.",
    ],
    check: {
      prompt: "Wie viel Grad dreht sich die Schildkröte bei einer ganzen Raute insgesamt?",
      answer: "360 Grad, denn danach schaut sie wieder in die Startrichtung.",
      distractors: [
        "720 Grad, denn die Schildkröte dreht an jeder Ecke zweimal herum.",
        "180 Grad, denn Innenwinkel und Drehwinkel ergeben so viel.",
      ],
      explanation:
        "Wer eine Figur einmal ganz umrundet und wieder in die Startrichtung schaut, hat sich um 360 Grad gedreht.",
      misconception: "Die Drehungen einer geschlossenen Figur ergeben weniger als 360 Grad",
    },
  },
  {
    id: "turtle-fehler-treppe",
    title: "Die schiefe Treppe",
    subtitle: "Fehlersuche: Eine Drehung geht falsch herum",
    description:
      "Die Schildkröte soll eine Treppe mit drei Stufen zeichnen, doch im Programm ist genau eine Drehung falsch. Finde sie und ändere sie. Jede Stufe geht 30 Schritte nach oben und 30 nach rechts. Die Schildkröte schaut zu Beginn nach oben.",
    concept: "Fehlersuche: falsche Drehrichtung",
    difficulty: 2,
    setups: fixed(threeStairs),
    available: drawing,
    starter:
      "forward(30)\nturn_right(90)\nforward(30)\nturn_left(90)\nforward(30)\nturn_right(90)\nforward(30)\nturn_right(90)\nforward(30)\nturn_right(90)\nforward(30)\nturn_left(90)\n",
    solution:
      "forward(30)\nturn_right(90)\nforward(30)\nturn_left(90)\nforward(30)\nturn_right(90)\nforward(30)\nturn_left(90)\nforward(30)\nturn_right(90)\nforward(30)\nturn_left(90)\n",
    hint: "Vergleiche die gezeichnete Treppe mit der Zielfigur: Ab welcher Stufe weichen sie voneinander ab?",
    tips: [
      "Bei welcher Stufe geht die gezeichnete Treppe nicht mehr schräg nach oben?",
      "Jede Stufe besteht aus einer Drehung nach rechts und einer zurück nach links. Eine Stufe hat die falsche Richtung.",
      "Prüfe die Drehungen der zweiten Stufe. Ändere nur die, die nicht zur ersten Stufe passt.",
    ],
    check: {
      prompt:
        "Die Schildkröte schaut nach rechts und soll wieder nach oben schauen. Welche Drehung ist richtig?",
      answer: "90 Grad nach links, denn das gleicht die Rechtsdrehung aus.",
      distractors: [
        "90 Grad nach rechts, denn jede Stufe dreht nach rechts.",
        "180 Grad nach links, denn so dreht man ganz herum.",
      ],
      explanation:
        "Nach einer Rechtsdrehung um 90 Grad bringt eine Linksdrehung um 90 Grad die Schildkröte zurück in die Startrichtung.",
      misconception: "Eine Treppe dreht immer in dieselbe Richtung",
    },
  },
  {
    id: "turtle-fehler-parallelogramm",
    title: "Das schiefe Parallelogramm",
    subtitle: "Fehlersuche: Ein Drehwinkel stimmt nicht",
    description:
      "Zeichne das Parallelogramm der Zielfigur mit den Seiten 80 und 40. Die Drehungen betragen abwechselnd 60 und 120 Grad nach rechts. Im Programm ist genau eine Zahl falsch, deshalb schließt sich die Figur nicht. Finde sie und ändere sie.",
    concept: "Fehlersuche: falscher Drehwinkel",
    difficulty: 3,
    setups: fixed(parallelogram),
    available: drawing,
    starter:
      "forward(80)\nturn_right(60)\nforward(40)\nturn_right(100)\nforward(80)\nturn_right(60)\nforward(40)\nturn_right(120)\n",
    solution:
      "forward(80)\nturn_right(60)\nforward(40)\nturn_right(120)\nforward(80)\nturn_right(60)\nforward(40)\nturn_right(120)\n",
    hint: "Die Figur schließt sich nicht. Welche Drehung ist anders als die Aufgabe sie nennt?",
    tips: [
      "An welcher Ecke läuft die gezeichnete Linie anders als in der Zielfigur?",
      "Die Aufgabe nennt zwei Drehungen, die sich abwechseln. Prüfe, ob jede Drehung im Programm zu ihrer Ecke passt.",
      "Vergleiche die Drehungen nacheinander mit 60 und 120. Eine davon weicht ab.",
    ],
    check: {
      prompt:
        "Die Seiten stimmen, aber eine Ecke ist zu spitz. Was ist die wahrscheinlichste Ursache?",
      answer: "Eine Drehung hat den falschen Winkel.",
      distractors: [
        "Eine Seite ist zu lang gegangen.",
        "Der Stift war zu früh gehoben.",
      ],
      explanation:
        "Die Länge einer Seite ändert nicht den Winkel der Ecke. Ist die Ecke falsch, stimmt der Drehwinkel davor nicht.",
      misconception: "Falsche Seitenlängen verändern die Winkel",
    },
  },
  {
    id: "turtle-fehler-sechseck",
    title: "Das offene Sechseck",
    subtitle: "Fehlersuche: Eine Seite fehlt",
    description:
      "Zeichne das Sechseck der Zielfigur mit Seitenlänge 50. Im Programm fehlt genau ein Befehl, deshalb bleibt eine Seite offen. Finde den fehlenden Befehl und füge ihn ein. Die Schildkröte schaut zu Beginn nach oben und dreht sich um 60 Grad nach rechts.",
    concept: "Fehlersuche: fehlenden Befehl ergänzen",
    difficulty: 3,
    setups: fixed(hexagon50),
    available: drawing,
    starter:
      "forward(50)\nturn_right(60)\nforward(50)\nturn_right(60)\nforward(50)\nturn_right(60)\nforward(50)\nturn_right(60)\nforward(50)\nturn_right(60)\n",
    solution:
      "forward(50)\nturn_right(60)\nforward(50)\nturn_right(60)\nforward(50)\nturn_right(60)\nforward(50)\nturn_right(60)\nforward(50)\nturn_right(60)\nforward(50)\n",
    hint: "Zähle die Seiten, die das Programm zeichnet, und vergleiche mit der Zielfigur.",
    tips: [
      "Wie viele Seiten hat die Zielfigur, und wie viele zeichnet das Programm?",
      "Das Programm endet mit einer Drehung. Danach fehlt noch Weg, bis die Figur geschlossen ist.",
      "Ergänze am Ende genau einen Befehl, der die letzte Seite zieht.",
    ],
    check: {
      prompt: "Das Programm zeichnet 5 Seiten, ein Sechseck hat 6. Was fehlt?",
      answer: "Ein „gehe“-Befehl für die sechste Seite.",
      distractors: [
        "Eine weitere Drehung um 60 Grad nach rechts.",
        "Ein Befehl „Stift senken“ am Anfang.",
      ],
      explanation:
        "Eine Drehung zieht keine Linie. Erst ein „gehe“-Befehl zeichnet die sechste Seite und schließt das Sechseck.",
      misconception: "Eine Drehung zieht eine Linie",
    },
  },
  {
    id: "turtle-dreiecksrad",
    title: "Das Dreiecksrad",
    subtitle: "Dreiecke, die sich um eine Ecke drehen",
    description:
      "Zeichne das Dreiecksrad: 6 gleichseitige Dreiecke mit Seitenlänge 50, die sich in der Startecke berühren. Nach jedem Dreieck drehst du dich um 60 Grad nach rechts. Benutze zwei Wiederholungen ineinander und höchstens 6 Blöcke.",
    concept: "Verschachtelte Wiederholung: Figur in der Wiederholung",
    difficulty: 4,
    setups: fixed(triangleWheel),
    available: [...drawing, "repeat"],
    starter: "for _ in range(3):\n    forward(50)\n    turn_right(120)\n",
    solution:
      "for _ in range(6):\n    for _ in range(3):\n        forward(50)\n        turn_right(120)\n    turn_right(60)\n",
    hint: "Ein Dreieck ist eine Wiederholung. Das ganze Rad wiederholt dieses Dreieck samt Drehung.",
    tips: [
      "Wie zeichnest du ein einzelnes Dreieck mit einer Wiederholung?",
      "Das Rad ist 6-mal dasselbe: ein Dreieck, danach eine kleine Drehung. Das ist die äußere Wiederholung.",
      "Setze die Wiederholung für das Dreieck in die äußere Wiederholung. Die Drehung um 60 Grad folgt hinter dem Dreieck.",
    ],
    check: {
      prompt: "Außen 6 Durchläufe, innen 3. Wie oft läuft „gehe 50 Schritte“?",
      answer: "18-mal, denn die innere Wiederholung läuft in jedem Außendurchlauf.",
      distractors: [
        "9-mal, denn die beiden Zahlen werden addiert.",
        "6-mal, denn nur die äußere Zahl zählt für die Linien.",
      ],
      explanation:
        "Bei jedem der 6 Durchläufe der äußeren Wiederholung zeichnet die innere 3 Seiten, zusammen also 18 Linien.",
      misconception: "Bei verschachtelten Wiederholungen werden die Zahlen addiert",
    },
    maxBlocks: 6,
    requirements: { types: ["repeat"], nested: true },
  },
  {
    id: "turtle-windrad",
    title: "Das Windrad",
    subtitle: "Rechtecke um eine Ecke",
    description:
      "Zeichne ein Windrad aus 4 Rechtecken (60 lang, 30 breit), die sich in der Startecke berühren. Beginne jedes Rechteck mit der langen Seite, und drehe dich nach jedem Rechteck um 90 Grad nach rechts. Benutze zwei Wiederholungen ineinander und höchstens 8 Blöcke.",
    concept: "Verschachtelte Wiederholung: Rechteck in der Wiederholung",
    difficulty: 4,
    setups: fixed(pinwheel),
    available: [...drawing, "repeat"],
    starter: "for _ in range(2):\n    forward(60)\n    turn_right(90)\n    forward(30)\n    turn_right(90)\n",
    solution:
      "for _ in range(4):\n    for _ in range(2):\n        forward(60)\n        turn_right(90)\n        forward(30)\n        turn_right(90)\n    turn_right(90)\n",
    hint: "Zeichne zuerst ein Rechteck. Wiederhole dann dieses Rechteck samt Drehung viermal.",
    tips: [
      "Wie zeichnest du ein Rechteck mit zwei gleichen Hälften in einer Wiederholung?",
      "Das Windrad besteht aus 4 gleichen Rechtecken, jedes um 90 Grad gedreht.",
      "Setze die Wiederholung für ein Rechteck in eine äußere Wiederholung. Die Drehung um 90 Grad kommt nach jedem Rechteck.",
    ],
    check: {
      prompt: "Wie oft wird „drehe rechts“ beim ganzen Windrad ausgeführt?",
      answer: "20-mal, denn in den Rechtecken 4 mal 4 und dazwischen noch 4.",
      distractors: [
        "3-mal, denn im Programm stehen nur drei Blöcke zum Drehen.",
        "16-mal, denn jedes der 4 Rechtecke braucht genau 4 Drehungen.",
      ],
      explanation:
        "Jedes Rechteck dreht 4-mal, das sind 16 Drehungen. Dazu kommt nach jedem Rechteck die äußere Drehung, also noch 4.",
      misconception: "Ein Block in einer Wiederholung wird nur einmal ausgeführt",
    },
    maxBlocks: 8,
    requirements: { types: ["repeat"], nested: true },
  },
]);

/** Gartenkapitel 6 (nur der Sensor „Stift unten?“ gibt hier einen Wahr-oder-falsch-Wert). */
const stiftAnwenden = worldTasks("turtle", "welt-turtle-muster", [
  {
    id: "turtle-zwei-pfosten",
    title: "Zwei Pfosten",
    subtitle: "Der Stift wechselt an jeder Seite",
    description:
      "Zeichne zwei senkrechte Linien der Länge 80, die 80 Schritte auseinander stehen. Die Schildkröte läuft dafür ein Quadrat mit Seitenlänge 80 ab und zeichnet nur die linke und die rechte Seite. Der Stift ist am Anfang unten. Schalte ihn mit „Stift unten?“ um.",
    concept: "Bedingung mit Sensor: Stift umschalten",
    difficulty: 3,
    setups: fixed(posts),
    available: [...drawing, "penUp", "penDown", "penIsDown", "repeat", "if"],
    starter: "for _ in range(4):\n    forward(80)\n    turn_right(90)\n",
    solution:
      "for _ in range(4):\n    forward(80)\n    if pen_is_down():\n        pen_up()\n    else:\n        pen_down()\n    turn_right(90)\n",
    hint: "Nach jeder Seite wechselt der Stift seinen Zustand. Der Sensor verrät, in welchem er gerade ist.",
    tips: [
      "Welche Seiten des Quadrats sind gezeichnet, und welche bleiben leer?",
      "Gezeichnet und leer wechseln sich ab. Der Sensor „Stift unten?“ zeigt, ob der Stift gerade zeichnet.",
      "Gehe eine Seite. Ist der Stift unten, hebe ihn, sonst senke ihn. Danach dreht sich die Schildkröte.",
    ],
    check: {
      prompt:
        "Der Stift ist unten und das Programm prüft „wenn Stift unten, dann heben, sonst senken“. Was passiert?",
      answer: "Der Stift wird gehoben, denn die Bedingung ist wahr.",
      distractors: [
        "Der Stift wird gesenkt, denn „sonst“ läuft zuerst.",
        "Der Stift bleibt unten, denn er war schon unten.",
      ],
      explanation:
        "„Stift unten?“ ist wahr, wenn der Stift unten ist. Dann läuft der Teil nach „dann“ und hebt ihn.",
      misconception: "Der Teil nach „sonst“ läuft zuerst",
    },
    maxBlocks: 8,
    requirements: { types: ["repeat", "if"], tragend: ["if"] },
  },
  {
    id: "turtle-sechseck-luecken",
    title: "Sechseck mit Lücken",
    subtitle: "Jede zweite Seite wird gezeichnet",
    description:
      "Zeichne drei Seiten eines Sechsecks (Seitenlänge 50): jede zweite Seite, die erste ist gezeichnet. Dazwischen läuft die Schildkröte mit gehobenem Stift. Nach jeder Seite drehst du dich um 60 Grad nach rechts. Der Stift ist am Anfang unten; schalte ihn mit „Stift unten?“ um.",
    concept: "Bedingung mit Sensor: Stift umschalten",
    difficulty: 3,
    setups: fixed(hexagonGaps),
    available: [...drawing, "penUp", "penDown", "penIsDown", "repeat", "if"],
    starter: "for _ in range(6):\n    forward(50)\n    turn_right(60)\n",
    solution:
      "for _ in range(6):\n    forward(50)\n    if pen_is_down():\n        pen_up()\n    else:\n        pen_down()\n    turn_right(60)\n",
    hint: "Das Sechseck hat 6 Seiten, aber nur jede zweite wird gezeichnet. Wann ist der Stift unten?",
    tips: [
      "Welche der 6 Seiten sind in der Zielfigur gezeichnet?",
      "Der Stift muss nach jeder Seite seinen Zustand wechseln. Der Sensor „Stift unten?“ sagt, welcher gerade gilt.",
      "Die Wiederholung läuft 6-mal. Darin gehst du eine Seite, schaltest den Stift um und drehst dich.",
    ],
    check: {
      prompt: "Nach wie vielen Seiten ist der Stift zum dritten Mal oben?",
      answer: "Nach der fünften Seite, denn er ist nach jeder ungeraden Seite oben.",
      distractors: [
        "Nach der sechsten Seite, denn er ist immer nach jeder geraden Seite oben.",
        "Nach der dritten Seite, denn er ist nach jeder Seite oben.",
      ],
      explanation:
        "Der Stift wird nach jeder Seite umgeschaltet. Oben ist er nach der 1., 3. und 5. Seite.",
      misconception: "Der Stift wechselt nur bei jeder dritten Seite",
    },
    maxBlocks: 8,
    requirements: { types: ["repeat", "if"], tragend: ["if"] },
  },
]);

/** Eine Streckenfolge: nach jeder Strecke 90 Grad nach rechts. */
const lengthPath = (lengths: number[]) => (pen: Pen) => {
  for (const length of lengths) {
    pen.forward(length);
    pen.right(90);
  }
};
/** Polygonzug mit Seitenlänge 50 und den Drehungen aus der Liste. */
const anglePath = (angles: number[]) => (pen: Pen) => {
  for (const angle of angles) {
    pen.forward(50);
    pen.right(angle);
  }
};
/** Treppe mit den Stufenhöhen aus der Liste; die Stufentiefe ist 30. */
const stairsPath = (heights: number[]) => (pen: Pen) => {
  for (const height of heights) {
    pen.forward(height);
    pen.right(90);
    pen.forward(30);
    pen.left(90);
  }
};

/** Gartenkapitel 11 und 12: Eingabe und Listen bestimmen die Figur. */

/** Ziellinien für die Zaun-Aufgaben: unbeschränkt, weil der Zaun bis 180 reicht. */
const fenceLine = (length: number) => localFigure((pen) => pen.forward(length));
/** Treppe aus gleichen Stufen bis zum Zaun. */
const fenceStairs = (steps: number) =>
  localFigure((pen) => {
    for (let i = 0; i < steps; i++) {
      pen.forward(20);
      pen.right(90);
      pen.forward(20);
      pen.left(90);
    }
  });

/** Gartenkapitel 6: weltgesteuerte Solange-Schleifen am Zaun. */
const zaunAnwenden = worldTasks("turtle", "welt-turtle-muster", [
  {
    id: "turtle-strahl",
    title: "Bis zum Zaun",
    subtitle: "Solange der nächste Schritt noch passt",
    description:
      "Zeichne eine gerade Linie bis zum grauen Zaun. Wie weit der Zaun entfernt ist, weißt du vorher nicht: Start, Blickrichtung und Zaun sind in jeder Runde anders. Frage vor jedem Schritt mit „Platz für 10 Schritte?“, ob du noch gehen darfst. Die Zahl im Sensor und die Zahl in „gehe“ müssen zusammenpassen. Höchstens 4 Blöcke.",
    concept: "Solange mit einem Weltsensor: Länge unbekannt",
    difficulty: 2,
    setups: [
      { fence: 180, start: { x: -100, y: -40, heading: 90 }, target: fenceLine(280) },
      { fence: 140, start: { x: 20, y: -100, heading: 0 }, target: fenceLine(240) },
      { fence: 180, start: { x: 100, y: 100, heading: 270 }, target: fenceLine(280) },
      { fence: 180, start: { x: -90, y: 40, heading: 90 }, target: fenceLine(270) },
    ],
    caseNames: ["Zaun 180, Start links", "Zaun 140, Start unten", "Zaun 180, Start rechts oben", "Zaun 180 mit Rest"],
    available: ["forward", "while", "roomFor"],
    starter: "forward(10)\n",
    solution: "while room_for(10):\n    forward(10)\n",
    hint: "Der Sensor schaut genau so weit voraus, wie du danach gehst.",
    tips: [
      "Was passiert, wenn du eine feste Zahl von Schritten gehst?",
      "Der Zaun steht in jeder Runde woanders. Frage vor jedem Schritt, ob noch genug Platz ist.",
      "Nimm dieselbe Zahl im Sensor und in „gehe“, zum Beispiel 10.",
    ],
    check: {
      prompt: "Du fragst „Platz für 20 Schritte?“ und gehst danach nur 10 Schritte. Was passiert?",
      answer: "Die Schildkröte bleibt zu früh stehen, obwohl noch mindestens 10 Schritte gepasst hätten.",
      distractors: [
        "Die Schildkröte läuft durch den Zaun, weil Sensor und Schritt nicht zueinander passen.",
        "Die Schildkröte läuft trotzdem immer bis genau an den Zaun, weil sie nur 10 Schritte geht.",
      ],
      explanation:
        "Der Sensor verlangt Platz für 20 Schritte. Sind nur noch 10 bis 19 frei, endet die Schleife, obwohl ein Schritt von 10 noch gepasst hätte.",
      misconception: "Der Sensor schützt unabhängig von der Schrittweite",
    },
    maxBlocks: 4,
    requirements: { types: ["while"], tragend: ["while"], maxActions: 40, authoredCases: true },
  },
  {
    id: "turtle-treppe-zaun",
    title: "Die Treppe zum Zaun",
    subtitle: "Eine ganze Stufe in der Schleife",
    description:
      "Zeichne eine Treppe bis zum Zaun: Jede Stufe geht 20 Schritte nach oben, dann 20 Schritte nach rechts. Danach schaut die Schildkröte wieder nach oben. Wie viele Stufen passen, hängt vom Zaun ab. Setze eine ganze Stufe in die Schleife und prüfe vor jeder Stufe mit „Platz für 20 Schritte?“. Höchstens 7 Blöcke.",
    concept: "Solange mit einem vollständigen Bewegungsmuster",
    difficulty: 3,
    setups: [
      { fence: 180, start: { x: -180, y: -180, heading: 0 }, target: fenceStairs(18) },
      { fence: 140, start: { x: -140, y: -60, heading: 0 }, target: fenceStairs(10) },
      { fence: 100, start: { x: -100, y: 0, heading: 0 }, target: fenceStairs(5) },
    ],
    caseNames: ["Zaun 180, 18 Stufen", "Zaun 140, 10 Stufen", "Zaun 100, 5 Stufen"],
    available: ["forward", "turnLeft", "turnRight", "while", "roomFor"],
    starter: "forward(20)\nturn_right(90)\nforward(20)\nturn_left(90)\n",
    solution:
      "while room_for(20):\n    forward(20)\n    turn_right(90)\n    forward(20)\n    turn_left(90)\n",
    hint: "Nach jeder Stufe muss die Schildkröte wieder nach oben schauen, sonst fragt der Sensor in die falsche Richtung.",
    tips: [
      "Aus welchen vier Befehlen besteht eine Stufe?",
      "Die Stufe endet mit einer Linksdrehung. Nur so fragt der nächste Sensor wieder nach oben.",
      "Setze die ganze Stufe in die Schleife. Der Sensor steht vor der Stufe.",
    ],
    check: {
      prompt: "Die letzte Linksdrehung der Stufe fehlt. Was prüft der Sensor dann vor der nächsten Stufe?",
      answer: "Ob nach rechts Platz ist, denn die Schildkröte schaut jetzt nach rechts.",
      distractors: [
        "Ob nach oben Platz ist, denn der Sensor schaut unabhängig davon immer nach oben.",
        "Gar nichts, denn nach dieser Drehung meldet der Sensor einen Fehler.",
      ],
      explanation:
        "Der Sensor prüft immer in Blickrichtung. Ohne die Linksdrehung schaut die Schildkröte nach rechts. Dort kann noch Platz sein, und die nächste Stufe läuft in die falsche Richtung.",
      misconception: "Der Sensor prüft unabhängig von der Blickrichtung",
    },
    maxBlocks: 7,
    requirements: { types: ["while"], tragend: ["while"], maxActions: 100, authoredCases: true },
  },
  {
    id: "turtle-schleife-ohne-schritt",
    title: "Die Schleife ohne Schritt",
    subtitle: "Finde den Fehler: Die Schleife kommt nicht voran",
    description:
      "Das Startprogramm dreht sich nur im Kreis und kommt dem Zaun nicht näher. Repariere es mit genau einer Änderung: Die Schleife soll eine gerade Linie bis zum Zaun zeichnen. Der Sensor „Platz für 20 Schritte?“ und die Schrittweite gehören zusammen.",
    concept: "Terminierung reparieren: Der Rumpf muss den Zustand ändern",
    difficulty: 2,
    setups: [
      { fence: 160, start: { x: -100, y: 0, heading: 90 }, target: fenceLine(260) },
      { fence: 120, start: { x: 0, y: -100, heading: 0 }, target: fenceLine(220) },
      { fence: 180, start: { x: -80, y: 80, heading: 90 }, target: fenceLine(260) },
    ],
    caseNames: ["Zaun 160", "Zaun 120", "Zaun 180"],
    available: ["forward", "turnRight", "while", "roomFor"],
    distractors: ["turnRight"],
    starter: "while room_for(20):\n    turn_right(20)\n",
    solution: "while room_for(20):\n    forward(20)\n",
    hint: "Was ändert sich in der Welt, wenn sich die Schildkröte nur dreht?",
    tips: [
      "Führe das Startprogramm aus und beobachte, wo die Schildkröte nach vielen Durchläufen steht.",
      "Eine Schleife endet nur, wenn der Rumpf den Zustand ändert, den die Bedingung prüft.",
      "Ersetze die Drehung durch einen Schritt, der zum Sensor passt.",
    ],
    check: {
      prompt: "Warum endet „solange Platz für 20 Schritte: drehe rechts“ nicht?",
      answer: "Die Schildkröte kommt dem Zaun nicht näher, also bleibt die Bedingung wahr.",
      distractors: [
        "Drehungen zählen nicht als Befehl in einer Schleife.",
        "Der Sensor „Platz für …“ funktioniert nur nach einem Schritt.",
      ],
      explanation:
        "Die Bedingung hängt von der Position und Blickrichtung ab. Nur eine Bewegung auf den Zaun zu kann sie falsch machen.",
      misconception: "Eine Schleife endet nach einer festen Zahl von Durchläufen",
    },
    maxBlocks: 4,
    stepLimit: 100,
    requirements: { types: ["while"], editLimit: 1, maxActions: 40, authoredCases: true },
  },
]);

const eingabeAnwenden = worldTasks("turtle", "welt-turtle-muster", [
  {
    id: "turtle-quadrat-wunsch",
    title: "Quadrat nach Wunsch",
    subtitle: "Die Seitenlänge kommt per Eingabe",
    description:
      "Zeichne ein Quadrat, dessen Seitenlänge als Zahl kommt: Lies sie mit „nächste Eingabe“. Die Schildkröte steht an einer Ecke, schaut nach oben und dreht sich nach rechts. Die Seitenlänge ist jedes Mal anders (60 bis 100). Höchstens 7 Blöcke.",
    concept: "Eingabe lesen und als Seitenlänge nutzen",
    difficulty: 2,
    setups: [60, 100, 70, 90].map((side) =>
      withInput(polygonPath(4, side), [side]),
    ),
    caseNames: ["Seite 60", "Seite 100", "Seite 70", "Seite 90"],
    available: [...drawing, "repeat", "read", "set"],
    starter: "seite = read()\n",
    solution:
      "seite = read()\nfor _ in range(4):\n    forward(seite)\n    turn_right(90)\n",
    hint: "Die gelesene Zahl ist die Länge, die du bei jedem „gehe“ einsetzt.",
    tips: [
      "Die Seitenlänge steht nicht im Programm. Woher bekommst du sie?",
      "„nächste Eingabe“ liefert die Zahl. Merke sie dir in einer Variablen, damit du sie viermal benutzen kannst.",
      "Lies die Zahl einmal vor der Wiederholung. Setze die Variable als Länge in „gehe … Schritte“ ein.",
    ],
    check: {
      prompt:
        "Die Eingabe ist 70. Wie oft liest dein Programm „nächste Eingabe“?",
      answer: "Einmal, am Anfang, und merkt sich die Zahl.",
      distractors: [
        "Viermal, einmal für jede Seite des Quadrats.",
        "Gar nicht, denn die Zahl steht schon im Programm.",
      ],
      explanation:
        "Jedes „nächste Eingabe“ holt die nächste Zahl. Wer die Seitenlänge viermal liest, bekommt beim zweiten Mal keine neue Zahl mehr. Darum merkt man sie sich in einer Variablen.",
      misconception: "Eine Eingabe muss bei jeder Verwendung neu gelesen werden",
    },
    maxBlocks: 7,
    requirements: { authoredCases: true },
  },
  {
    id: "turtle-rechteck-eingaben",
    title: "Rechteck nach Maß",
    subtitle: "Zwei Eingaben nacheinander",
    description:
      "Zeichne ein Rechteck, dessen Maße als zwei Zahlen kommen: Die erste ist die senkrechte Seite, die zweite die waagerechte. Lies beide mit „nächste Eingabe“. Die Schildkröte steht an einer Ecke, dreht sich nach rechts und schaut am Anfang und am Ende nach oben. Beide Seiten liegen zwischen 30 und 120. Höchstens 9 Blöcke.",
    concept: "Mehrere Eingaben lesen und in der richtigen Reihenfolge nutzen",
    difficulty: 3,
    setups: [
      [90, 40],
      [40, 110],
      [60, 60],
      [120, 30],
    ].map(([height, width]) => ({
      ...withInput(
        (pen) => {
          for (let i = 0; i < 2; i++) {
            pen.forward(height);
            pen.right(90);
            pen.forward(width);
            pen.right(90);
          }
        },
        [height, width],
      ),
      endHeading: 0,
    })),
    caseNames: ["90 hoch, 40 breit", "40 hoch, 110 breit", "Quadrat 60", "120 hoch, 30 breit"],
    available: [...drawing, "repeat", "read", "set"],
    starter: "hoehe = read()\n",
    solution:
      "hoehe = read()\nbreite = read()\nfor _ in range(2):\n    forward(hoehe)\n    turn_right(90)\n    forward(breite)\n    turn_right(90)\n",
    hint: "Die erste Zahl gehört zur ersten Seite, die zweite zur Seite danach. Lies sie in dieser Reihenfolge.",
    tips: [
      "Welche Zahl kommt zuerst, und zu welcher Seite des Rechtecks gehört sie?",
      "Lies beide Zahlen vor der Wiederholung und gib ihnen je eine Variable. So bleiben sie für beide Durchläufe erhalten.",
      "Das Rechteck besteht aus zwei gleichen Hälften: erst die senkrechte Seite, dann die waagerechte, jeweils mit einer Drehung.",
    ],
    check: {
      prompt:
        "Die Eingaben sind 90 und 40. Welche Zahl nimmt der erste „gehe“-Befehl?",
      answer: "Die 90, denn sie wurde zuerst gelesen und gehört zur senkrechten Seite.",
      distractors: [
        "Die 40, denn die zuletzt gelesene Zahl gilt zuerst.",
        "Die 130, denn beide Zahlen werden zusammengezählt.",
      ],
      explanation:
        "Die Eingaben kommen in der Reihenfolge, in der sie gelesen werden: Die erste Zahl ist 90 und gibt die senkrechte Seite an.",
      misconception: "Die zuletzt gelesene Eingabe gilt zuerst",
    },
    maxBlocks: 9,
    requirements: { authoredCases: true },
    version: 2,
  },
  {
    id: "turtle-vieleck-wunsch",
    title: "Vieleck nach Wunsch",
    subtitle: "Eckenzahl und Seitenlänge per Eingabe",
    description:
      "Zeichne ein regelmäßiges Vieleck (alle Seiten gleich lang, alle Drehungen gleich). Die erste Eingabe ist die Zahl der Ecken, die zweite die Seitenlänge. Die Schildkröte steht an einer Ecke, schaut nach oben und dreht sich nach rechts. Die Eckenzahl liegt zwischen 3 und 8. Höchstens 8 Blöcke.",
    concept: "Eingaben für Wiederholung und Drehwinkel",
    difficulty: 4,
    setups: [
      [3, 90],
      [5, 60],
      [6, 50],
      [8, 40],
    ].map(([n, side]) => withInput(polygonPath(n, side), [n, side])),
    caseNames: ["Dreieck", "Fünfeck", "Sechseck", "Achteck"],
    available: [...drawing, "repeat", "read", "set", "math"],
    starter: "ecken = read()\nseite = read()\n",
    solution:
      "ecken = read()\nseite = read()\nfor _ in range(ecken):\n    forward(seite)\n    turn_right(360 / ecken)\n",
    hint: "Die Zahl der Ecken bestimmt, wie oft du gehst und wie weit du dich bei jeder Ecke drehst.",
    tips: [
      "Wie viele Seiten hat ein Vieleck mit der gelesenen Eckenzahl?",
      "Alle Drehungen zusammen ergeben eine volle Runde von 360 Grad. Teile sie auf die Ecken auf.",
      "Lies zuerst die Eckenzahl, dann die Seitenlänge. Die Wiederholung läuft so oft, wie es Ecken gibt.",
    ],
    check: {
      prompt:
        "Die Eingabe ist 6 Ecken. Um wie viel Grad dreht sich die Schildkröte an jeder Ecke?",
      answer: "Um 60 Grad, denn 360 geteilt durch 6 ist 60.",
      distractors: [
        "Um 120 Grad, denn 6 mal 20 ist 120.",
        "Um 30 Grad, denn 180 geteilt durch 6 ist 30.",
      ],
      explanation:
        "Alle Drehungen ergeben zusammen 360 Grad. Bei 6 Ecken dreht sich die Schildkröte an jeder Ecke um 360 geteilt durch 6, also um 60 Grad.",
      misconception: "Der Drehwinkel hängt nicht von der Eckenzahl ab",
    },
    maxBlocks: 8,
    requirements: { authoredCases: true },
    version: 2,
  },
  {
    id: "turtle-streckenzug-liste",
    title: "Der Streckenzug",
    subtitle: "Die Längen kommen als Liste",
    description:
      "Zeichne einen Streckenzug aus einer Liste von Längen: Lies sie mit „nächste Eingabe“. Gehe für jeden Eintrag so weit, wie er sagt, und drehe dich danach um 90 Grad nach rechts. Die Schildkröte startet an der Ecke und schaut nach oben. Die Liste hat 4 bis 5 Einträge.",
    concept: "Liste lesen und Eintrag für Eintrag nutzen",
    difficulty: 3,
    setups: [
      [30, 60, 90, 60],
      [80, 40, 80, 40],
      [20, 40, 60, 80, 100],
    ].map((lengths) => withInput(lengthPath(lengths), [lengths])),
    caseNames: ["Liste 30, 60, 90, 60", "Liste 80, 40, 80, 40", "Liste mit fünf Einträgen"],
    available: [...drawing, "for", "read", "length", "item", "lists", "set"],
    starter: "laengen = read()\n",
    solution:
      "laengen = read()\nfor i in range(length(laengen)):\n    forward(laengen[i])\n    turn_right(90)\n",
    hint: "Der Eintrag mit Index i ist die Länge der i-ten Linie. Die Zählung beginnt bei 0.",
    tips: [
      "Wie viele Linien hat der Streckenzug, und woran erkennst du das an der Liste?",
      "Der „für“-Block läuft über die Indizes der Liste. „in Liste Index i“ liefert die Länge der Linie.",
      "Gehe in jedem Durchlauf den Eintrag an Index i und drehe dich dann um 90 Grad nach rechts.",
    ],
    check: {
      prompt: "Die Liste ist [30, 60, 90]. Wie lang ist die Linie mit Index 1?",
      answer: "60, denn Index 1 ist der zweite Eintrag.",
      distractors: [
        "30, denn der Index 1 steht für die erste Linie.",
        "90, denn die Linie mit Index 1 kommt zuletzt.",
      ],
      explanation:
        "Der Index zählt ab 0: Index 0 ist 30, Index 1 ist 60 und Index 2 ist 90.",
      misconception: "Der Index einer Liste beginnt bei 1",
    },
    requirements: { authoredCases: true },
  },
  {
    id: "turtle-winkelliste",
    title: "Drehungen aus einer Liste",
    subtitle: "Die Winkel kommen als Liste",
    description:
      "Zeichne eine Figur aus einer Liste von Drehungen: Lies sie mit „nächste Eingabe“. Gehe für jeden Eintrag 50 Schritte und drehe dich danach um so viel Grad nach rechts, wie der Eintrag sagt. Die Schildkröte schaut zu Beginn nach oben. Die Liste hat 3 bis 5 Einträge.",
    concept: "Liste lesen: Drehung je Eintrag",
    difficulty: 4,
    setups: [
      [120, 120, 120],
      [90, 90, 90, 90],
      [60, 120, 60, 120],
      [72, 72, 72, 72, 72],
    ].map((angles) => withInput(anglePath(angles), [angles])),
    caseNames: ["Dreieck", "Quadrat", "Parallelogramm", "Fünfeck"],
    available: [...drawing, "for", "read", "length", "item", "lists", "set"],
    starter: "winkel = read()\n",
    solution:
      "winkel = read()\nfor i in range(length(winkel)):\n    forward(50)\n    turn_right(winkel[i])\n",
    hint: "Jede Linie ist gleich lang. Nur die Drehung danach kommt aus der Liste.",
    tips: [
      "Was ist bei jeder Linie gleich, und was steht in der Liste?",
      "Die Liste gibt die Drehung nach der Linie an. Die Zahl der Einträge ist die Zahl der Linien.",
      "Gehe in jedem Durchlauf 50 Schritte und setze den Eintrag an Index i als Drehwinkel ein.",
    ],
    check: {
      prompt: "Die Liste ist [90, 90, 90, 90]. Welche Figur entsteht?",
      answer: "Ein Quadrat, denn 4 Drehungen zu je 90 Grad schließen die Figur.",
      distractors: [
        "Ein Dreieck, denn die Figur hat so viele Ecken wie Einträge minus 1.",
        "Eine gerade Linie, denn alle Drehungen heben sich auf.",
      ],
      explanation:
        "Vier Linien zu je 50 Schritten und vier Drehungen um 90 Grad ergeben ein geschlossenes Quadrat.",
      misconception: "Die Zahl der Linien hat nichts mit der Liste zu tun",
    },
    requirements: { authoredCases: true },
  },
  {
    id: "turtle-treppe-liste",
    title: "Treppe nach Plan",
    subtitle: "Die Stufenhöhen kommen als Liste",
    description:
      "Zeichne eine Treppe, deren Stufenhöhen als Liste kommen: Lies sie mit „nächste Eingabe“. Jede Stufe geht erst so hoch, wie der Eintrag sagt, dann 30 Schritte nach rechts. Die Schildkröte schaut zu Beginn nach oben. Die Liste hat 3 bis 5 Einträge.",
    concept: "Liste lesen: Höhe je Stufe",
    difficulty: 4,
    setups: [
      [30, 50, 20, 40],
      [30, 30, 30, 30, 30],
      [20, 60, 30],
    ].map((heights) => withInput(stairsPath(heights), [heights])),
    caseNames: ["Unterschiedliche Stufen", "Gleiche Stufen", "Drei Stufen"],
    available: [...drawing, "for", "read", "length", "item", "lists", "set"],
    starter: "hoehen = read()\n",
    solution:
      "hoehen = read()\nfor i in range(length(hoehen)):\n    forward(hoehen[i])\n    turn_right(90)\n    forward(30)\n    turn_left(90)\n",
    hint: "Eine Stufe besteht aus einem Stück hoch und einem festen Stück nach rechts.",
    tips: [
      "Was ist bei jeder Stufe gleich, und was steht in der Liste?",
      "Die Liste gibt nur die Höhe an. Das Stück nach rechts ist immer gleich lang.",
      "Gehe in jedem Durchlauf erst nach oben, dann nach rechts, und drehe dich danach wieder nach oben.",
    ],
    check: {
      prompt: "Die Liste ist [30, 50, 20]. Wie hoch ist die zweite Stufe?",
      answer: "50, denn der Eintrag mit Index 1 gehört zur zweiten Stufe.",
      distractors: [
        "30, denn der Eintrag mit Index 1 ist der erste.",
        "20, denn die zweite Stufe liegt am Ende der Treppe.",
      ],
      explanation:
        "Index 0 gehört zur ersten Stufe, Index 1 zur zweiten und Index 2 zur dritten. Die zweite Stufe ist also 50 hoch.",
      misconception: "Die zweite Stufe hat den Index 2",
    },
    requirements: { authoredCases: true },
  },
]);

const markVariable = (list: Task[]) =>
  list.map((task) => ({ ...task, variableWorld: true }));

/** Anwenden-Aufgaben der Schildkröte nach Gartenkapitel geordnet (1, 2, 3, 5, 6, 11, 12). */
export const turtleAnwendenTasks: Task[] = [
  ...figurenAnwenden,
  ...stiftAnwenden,
  ...zaunAnwenden,
  ...markVariable(eingabeAnwenden),
];
