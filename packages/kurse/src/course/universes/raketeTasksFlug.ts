import { worldTasks } from "./worldTasks.ts";
import { routeLanes, type RaketeSetup } from "./rakete.ts";
import {
  flight,
  frozen,
  revise,
  round,
  setups,
  trail,
} from "./raketeTasksGemeinsam.ts";

/** Sternenspur entlang einer Route; die Asteroiden abseits des Kurses sind fest. */
const starTrail = (
  width: number,
  start: number,
  route: string,
  seed: number,
): RaketeSetup => {
  const lanes = routeLanes(start, route);
  const field = lanes
    .map((lane) =>
      Array.from({ length: width }, (_, i) => (i === lane ? "*" : ".")).join(
        "",
      ),
    )
    .reverse();
  field[field.length - 1] = ".".repeat(width);
  return frozen(
    round({ kind: "decoys", route, density: 0.22 }, seed, {
      field,
      lane: start,
      stars: "all",
    }),
  );
};

/** Bewusst zu kurzes Muster der Fehlersuche und seine Strecke. */
const fehlerRoute = "FFR".repeat(4);


/**
 * Kapitel „Kurs durchs Asteroidenfeld“ (Jg. 9): Sequenz, Wiederholung, Muster und Fehlersuche.
 * Ohne Sensoren und ohne Bedingungen: Der Kurs wird vorab geplant.
 */
const flugTasks = worldTasks("rakete", "welt-rakete", [
  {
    id: "rakete-erster-flug",
    title: "Erster Flug",
    subtitle: "Ein Befehl, eine Reihe",
    description:
      "Die Rakete steht am Start, die Station wartet oben im Feld. Mit „Geradeaus fliegen“ steigt die Rakete genau eine Reihe auf. Bring sie mit einer Folge solcher Befehle bis zur Station und sammle den Stern auf dem Weg ein.",
    concept: "Befehlsfolge: ein Befehl, eine Reihe",
    difficulty: 1,
    setups: setups(
      trail({ width: 3, start: 1, route: "FFFFFF", stars: [3], seed: 2 }),
    ),
    available: ["fly"],
    solution: "fly()\nfly()\nfly()\nfly()\nfly()\nfly()\n",
    hint: "Zähle im Bild die Reihen zwischen der Rakete und der Station.",
    tips: [
      "Jeder Befehl bringt die Rakete genau eine Reihe höher, auch wenn sie ihre Spur nicht ändert.",
      "Die Station liegt in der Spur der Rakete. Du brauchst also nur einen einzigen Befehl, aber mehrmals.",
      "Sechs Reihen liegen zwischen Start und Station. Wie viele Befehle brauchst du, wenn jeder eine Reihe aufsteigt?",
    ],
    check: {
      prompt:
        "Du setzt den Befehl „Geradeaus fliegen“ ein einziges Mal ein. Was passiert?",
      answer: "Die Rakete steigt eine Reihe auf und bleibt in ihrer Spur.",
      distractors: [
        "Die Rakete fliegt in ihrer Spur durch bis zur Station.",
        "Die Rakete wartet auf den nächsten Befehl und bleibt stehen.",
      ],
      explanation:
        "Jeder Flugbefehl ist genau ein Schritt: eine Reihe höher. Für eine längere Strecke braucht es mehrere Befehle hintereinander.",
      misconception: "Ein Befehl fliegt die ganze Strecke",
    },
  },
  {
    id: "rakete-lenken",
    title: "Um die Asteroiden herum",
    subtitle: "Lenken und Spur wechseln",
    description:
      "In Spur 2 versperren Asteroiden den Weg. Mit „Nach rechts lenken“ und „Nach links lenken“ steigt die Rakete weiter eine Reihe auf und wechselt dabei die Spur. Fliege um die Asteroiden herum und docke an der Station an, die wieder in Spur 2 liegt.",
    concept: "Lenken: Reihe höher und Spur wechseln",
    difficulty: 1,
    setups: setups(
      trail({
        width: 5,
        start: 2,
        route: "FRFLFF",
        blocks: [
          [2, 1],
          [2, 2],
          [3, 2],
          [4, 3],
        ],
        seed: 5,
      }),
    ),
    available: flight,
    starter: "fly()\n",
    solution: "fly()\nsteer_right()\nfly()\nsteer_left()\nfly()\nfly()\n",
    hint: "Prüfe vor jedem Befehl, welches Feld in der nächsten Reihe frei ist.",
    tips: [
      "Das Lenken bringt die Rakete ebenfalls eine Reihe höher. Nur die Spur ändert sich zusätzlich.",
      "Gehe die Reihen von unten nach oben durch: Wo liegt vor dir ein Asteroid, und auf welcher Seite ist frei?",
      "Nach dem ersten Befehl stehen Asteroiden in der Spur voraus und links davon: Lenke nach rechts. Später führt ein Befehl wieder zurück in Spur 2.",
    ],
    check: {
      prompt: "Du lenkst die Rakete aus Spur 2 nach rechts. Wo ist sie danach?",
      answer: "Eine Reihe höher und eine Spur weiter rechts, in Spur 3.",
      distractors: [
        "In derselben Reihe, nur eine Spur weiter rechts in Spur 3.",
        "Eine Reihe höher, aber in der alten Spur 2 geblieben.",
      ],
      explanation:
        "Auch beim Lenken steigt die Rakete eine Reihe auf. Zusätzlich wechselt sie die Spur um eins in die gewählte Richtung.",
      misconception: "Lenken bringt die Rakete nicht weiter nach oben",
    },
  },
  {
    id: "rakete-kurs-planen",
    title: "Kurs durch das Feld",
    subtitle: "Planen, solange die Rakete steigt",
    description:
      "Das Feld ist voller Asteroiden und die Zeit läuft mit. Plane den Kurs von unten nach oben so, dass kein Asteroid im Weg liegt. Sammle beide Sterne ein und docke an der Station in Spur 2 an.",
    concept: "Befehlsfolge mit laufender Zeit",
    difficulty: 2,
    setups: setups({
      field: [
        ".....",
        ".#...",
        "...#.",
        ".*#..",
        "...#.",
        "..#..",
        "..#*.",
        ".#.#.",
        ".....",
      ],
      lane: 2,
      station: 2,
      stars: "all",
    }),
    available: flight,
    starter: "fly()\n",
    solution:
      "fly()\nsteer_right()\nfly()\nsteer_left()\nsteer_left()\nfly()\nsteer_right()\nfly()\n",
    hint: "Liegt über der Rakete ein Asteroid: In welcher Reihe musst du dann schon gelenkt haben?",
    tips: [
      "Überlege, was jeder einzelne Befehl mit der Reihe der Rakete macht, und prüfe es am ersten Befehl.",
      "Gehe die Reihen von unten nach oben durch und prüfe vor jedem Befehl, welches Zielfeld frei ist.",
      "Notiere dir den Kurs Reihe für Reihe auf Papier, bevor du Blöcke setzt. Lenke zu einem Stern, wenn du ihn erreichen kannst, und achte darauf, am Ende in der Stationsspur zu sein.",
    ],
    check: {
      prompt:
        "Du lenkst in Reihe 3 nach links. In welcher Reihe ist die Rakete danach?",
      answer: "In Reihe 4, denn auch das Lenken bringt sie eine Reihe höher.",
      distractors: [
        "In Reihe 3, denn beim Lenken bleibt sie in ihrer Reihe stehen.",
        "In Reihe 2, denn beim Lenken weicht sie ein Stück zurück.",
      ],
      explanation:
        "Jeder Flugbefehl bringt die Rakete eine Reihe höher, auch das Geradeausfliegen. Ein Stillstand ist nicht möglich, also muss der Kurs vorher geplant werden.",
      misconception: "Lenken bringt die Rakete nicht weiter nach oben",
    },
  },
  {
    id: "rakete-fehler-im-kurs",
    title: "Fehler im Kursprogramm",
    subtitle: "Fehlersuche: Wo stimmt der Befehl nicht?",
    description:
      "Der Bordcomputer hat ein Kursprogramm gespeichert, aber die Rakete stößt damit gegen einen Asteroiden. Im Programm ist genau ein Befehl falsch. Lies die Meldung des Zusammenstoßes, finde den Fehler und ändere den Befehl. Die Station liegt in Spur 2.",
    concept: "Fehlersuche: Meldung einem Befehl zuordnen",
    difficulty: 2,
    setups: setups(
      trail({
        width: 5,
        start: 1,
        route: "FRRFLLFR",
        blocks: [
          [2, 0],
          [2, 1],
          [3, 1],
          [3, 2],
          [4, 2],
          [5, 3],
          [6, 2],
        ],
        seed: 8,
      }),
    ),
    available: flight,
    starter:
      "fly()\nsteer_right()\nfly()\nfly()\nsteer_left()\nsteer_left()\nfly()\nsteer_right()\n",
    solution:
      "fly()\nsteer_right()\nsteer_right()\nfly()\nsteer_left()\nsteer_left()\nfly()\nsteer_right()\n",
    hint: "In welcher Reihe passiert der Zusammenstoß, und welcher Befehl bringt die Rakete in diese Reihe?",
    tips: [
      "Die Meldung nennt Reihe und Spur des Zusammenstoßes. Jeder Befehl bringt die Rakete eine Reihe weiter.",
      "Der wievielte Befehl bringt die Rakete in die Reihe aus der Meldung? Prüfe, welches Feld dort frei ist.",
      "Dieser Befehl führt in eine Spur, in der ein Asteroid liegt. Ersetze ihn durch einen Befehl, der in ein freies Feld führt, und prüfe, ob der Rest des Kurses dann noch passt.",
    ],
    check: {
      prompt:
        "Die Rakete meldet einen Zusammenstoß in Reihe 3. Welcher Befehl ist der Verdächtige?",
      answer: "Der dritte Befehl, denn er bringt die Rakete in Reihe 3.",
      distractors: [
        "Der vierte Befehl, denn die Rakete prallt erst beim Verlassen von Reihe 3 ab.",
        "Der zweite Befehl, denn die Startreihe zählt als Reihe 1.",
      ],
      explanation:
        "Die Startreihe ist Reihe 0. Der erste Befehl führt in Reihe 1, der zweite in Reihe 2 und der dritte in Reihe 3. Der Fehler steckt also im dritten Befehl.",
      misconception:
        "Die Nummer des Befehls und die Reihe passen nicht zusammen",
    },
  },
  {
    id: "rakete-lange-gerade",
    title: "Die lange Gerade",
    subtitle: "Gleiches wiederholen statt abschreiben",
    description:
      "Die Station ist weit weg und eine Spur weiter rechts. Zwischen Start und Station liegen so viele Reihen, dass zehn gleiche Blöcke untereinander unhandlich werden. Nutze die Wiederholung („wiederhole … mal“) und komme mit höchstens drei Blöcken aus.",
    concept: "Feste Wiederholung eines einzelnen Befehls",
    difficulty: 2,
    setups: setups(
      trail({ width: 3, start: 1, route: "FFFFFFFFFFR", seed: 9 }),
    ),
    available: [...flight, "repeat"],
    starter: "for _ in range(3):\n    fly()\n",
    solution: "for _ in range(10):\n    fly()\nsteer_right()\n",
    hint: "Welcher Befehl kommt in der Strecke immer wieder vor, und wie oft hintereinander?",
    tips: [
      "Zähle die Reihen bis zur Station. Fast alle Reihen werden mit demselben Befehl geflogen.",
      "Die Wiederholung enthält nur den Befehl, der sich wiederholt. Das einmalige Lenken steht außerhalb.",
      "Alle Reihen bis auf die letzte fliegt die Rakete geradeaus: Das gehört in die Wiederholung. Danach folgt ein einziges Lenkmanöver zur Stationsspur.",
    ],
    check: {
      prompt:
        "Warum ist „wiederhole 10-mal: Geradeaus fliegen“ besser als zehn einzelne Blöcke?",
      answer: "Das Programm bleibt kurz und lässt sich leicht ändern.",
      distractors: [
        "Die Rakete fliegt dadurch schneller als mit einzelnen Blöcken.",
        "Die Rakete weicht dann von allein den Asteroiden aus.",
      ],
      explanation:
        "Die Rakete fliegt in beiden Fällen gleich. Die Wiederholung spart Blöcke, und bei einer längeren Strecke ändert man nur eine Zahl.",
      misconception: "Eine Wiederholung ändert den Flug",
    },
    maxBlocks: 3,
    requirements: { types: ["repeat"] },
  },
  {
    id: "rakete-sternenzickzack",
    title: "Die Sternenspur",
    subtitle: "Ein Muster, das sich wiederholt",
    description:
      "Ein Sternenschwarm zieht sich im Zickzack durchs Feld: einen Stern nach rechts, den nächsten wieder links, immer im Wechsel. Sammle alle Sterne ein. Du darfst nur wenige Blöcke verwenden, finde das Muster und wiederhole es.",
    concept: "Feste Wiederholung eines Musters",
    difficulty: 3,
    setups: setups(starTrail(5, 1, "RLRLRLRLRL", 3)),
    available: [...flight, "repeat"],
    starter: "for _ in range(5):\n    steer_right()\n",
    solution: "for _ in range(5):\n    steer_right()\n    steer_left()\n",
    hint: "Suche das Stück, das sich immer gleich wiederholt.",
    tips: [
      "Gehe den Weg der Sterne Reihe für Reihe ab: Welche Lenkbefehle brauchst du nacheinander?",
      "Zehn Reihen, ein Muster aus zwei Befehlen: Wie oft passt das Muster in die Strecke?",
      "Setze die beiden Lenkbefehle des Musters in eine Wiederholung. Die Zahl der Durchläufe ergibt sich aus der Strecke.",
    ],
    check: {
      prompt: "Was gehört in den Wiederholungsblock?",
      answer:
        "Das Paar aus „nach rechts“ und „nach links“, das sich wiederholt.",
      distractors: [
        "Alle zehn Befehle einzeln, damit die Wiederholung nichts vergisst.",
        "Nur „nach rechts“, „nach links“ folgt danach von allein.",
      ],
      explanation:
        "In die Wiederholung kommt das kleinste Stück, das sich gleich wiederholt. Die Zahl der Durchläufe ergibt sich aus der Strecke.",
      misconception: "In eine Schleife gehört die gesamte Befehlsfolge",
    },
    maxBlocks: 5,
    requirements: { types: ["repeat"] },
  },
  {
    id: "rakete-sternenwelle",
    title: "Die Sternenwelle",
    subtitle: "Eine Wiederholung in der Wiederholung",
    description:
      "Die Sterne schwingen in einer Welle: dreimal nach rechts, dreimal nach links, und das Ganze noch einmal. Neu: Eine Wiederholung darf in einer anderen Wiederholung stehen (verschachteln). Mit nur sieben Blöcken geht es, wenn du Muster in Muster verschachtelst. Sammle alle Sterne ein.",
    concept: "Verschachtelte Wiederholung",
    difficulty: 4,
    setups: setups(
      trail({
        width: 5,
        start: 1,
        route: "RRRLLLRRRLLL",
        stars: "all",
        seed: 10,
      }),
    ),
    available: [...flight, "repeat"],
    starter: "for _ in range(3):\n    steer_right()\n",
    solution:
      "for _ in range(2):\n    for _ in range(3):\n        steer_right()\n    for _ in range(3):\n        steer_left()\n",
    hint: "Welches Stück der Welle kehrt wieder, und was wiederholt sich innerhalb dieses Stücks?",
    tips: [
      "Die Welle besteht aus zwei gleichen Hälften. Schreibe eine Hälfte auf.",
      "In einer Hälfte wiederholt sich zuerst der Befehl nach rechts, dann der Befehl nach links.",
      "Die äußere Wiederholung zählt, wie oft die Welle vorkommt. Darin stehen zwei innere Wiederholungen, je eine für jede Richtung, jeweils so oft, wie die Sterne in dieser Richtung laufen.",
    ],
    check: {
      prompt: "Warum braucht der Kurs eine Wiederholung in der Wiederholung?",
      answer:
        "Das Muster wiederholt sich, und in ihm wiederholen sich Befehle.",
      distractors: [
        "Eine innere Wiederholung lässt die Rakete doppelt so schnell fliegen.",
        "Ohne innere Wiederholung kann die Rakete nicht nach links lenken.",
      ],
      explanation:
        "Die innere Wiederholung beschreibt die Treppenstufen einer Hälfte, die äußere die zwei Hälften der Welle. So bleibt das Programm kurz.",
      misconception:
        "Verschachtelte Wiederholungen ändern die Fluggeschwindigkeit",
    },
    maxBlocks: 7,
    requirements: { types: ["repeat"], nested: true },
  },
  {
    id: "rakete-treppe",
    title: "Die Sternentreppe",
    subtitle: "Ein Muster aus drei Befehlen",
    description:
      "Eine Treppe aus Sternen führt schräg nach rechts durchs Feld: zwei Stufen nach rechts, dann ein Stück geradeaus, und das Ganze noch zweimal. Alle Sterne müssen eingesammelt werden. Finde das Muster und komme mit höchstens vier Blöcken aus.",
    concept: "Wiederholung eines Musters aus drei Befehlen",
    difficulty: 4,
    role: "transfer",
    setups: setups(
      trail({ width: 7, start: 0, route: "RRFRRFRRF", stars: "all", seed: 4 }),
    ),
    available: [...flight, "repeat"],
    starter: "for _ in range(3):\n    steer_right()\n    steer_right()\n",
    solution:
      "for _ in range(3):\n    steer_right()\n    steer_right()\n    fly()\n",
    hint: "Schreibe den Kurs einmal vollständig auf. Welches Stück kehrt wieder?",
    tips: [
      "Folge den Sternen von unten nach oben und notiere, welcher Befehl in jeder Reihe nötig ist.",
      "Das Muster besteht aus drei Befehlen und kommt mehrmals hintereinander vor. Zähle, wie oft.",
      "Setze die drei Befehle des Musters in eine Wiederholung. Die Zahl der Durchläufe verrät dir die Strecke.",
    ],
    check: {
      prompt:
        "Das Muster aus drei Befehlen wird dreimal wiederholt. Wie viele Reihen steigt die Rakete dabei?",
      answer: "9 Reihen: Jeder der 9 Befehle bringt sie eine Reihe weiter.",
      distractors: [
        "3 Reihen: Eine Wiederholung zählt nur als ein einziger Schritt.",
        "6 Reihen: Nur die beiden Lenkbefehle bringen sie weiter.",
      ],
      explanation:
        "Dreimal drei Befehle sind neun Befehle, und jeder bringt die Rakete eine Reihe höher, auch das Geradeausfliegen.",
      misconception: "Eine Wiederholung zählt nur als ein Schritt",
    },
    maxBlocks: 4,
    requirements: { types: ["repeat"] },
  },
  {
    id: "rakete-schleifenfehler",
    title: "Die Schleife kommt zu kurz",
    subtitle: "Fehlersuche in einer Wiederholung",
    description:
      "Der Kurs folgt einem Muster, das sich viermal wiederholt, und führt ganz nach oben. Das gespeicherte Programm nutzt eine Wiederholung, aber die Rakete kommt nicht bei der Station an. Finde den Fehler im Muster und behebe ihn. Alle Sterne müssen mit.",
    concept: "Fehlersuche: unvollständiges Muster in der Wiederholung",
    difficulty: 4,
    role: "transfer",
    setups: setups(
      trail({
        width: 5,
        start: 0,
        route: fehlerRoute,
        stars: [2, 5, 8, 11],
        seed: 14,
      }),
    ),
    available: [...flight, "repeat"],
    starter: "for _ in range(4):\n    fly()\n    fly()\n",
    solution: "for _ in range(4):\n    fly()\n    fly()\n    steer_right()\n",
    hint: "Wie viele Reihen steigt die Rakete in einem Durchlauf, und wie viele müssen es insgesamt sein?",
    tips: [
      "Die Rakete kommt nicht oben an. Zähle, wie viele Reihen ein Durchlauf der Wiederholung fliegt.",
      "Die Sterne liegen in jeder Gruppe an derselben Stelle. Passt das Muster im Programm dazu?",
      "Zwölf Reihen in vier Durchläufen: Jeder Durchlauf muss drei Befehle haben, nicht zwei.",
    ],
    check: {
      prompt:
        "Die Schleife läuft viermal, aber die Rakete kommt nicht oben an. Was ist die wahrscheinlichste Ursache?",
      answer: "Im Muster fehlt ein Befehl, jeder Durchlauf steigt zu wenig.",
      distractors: [
        "Die Schleife läuft wegen der 4 nur einmal statt viermal.",
        "In einer Schleife steigt die Rakete grundsätzlich langsamer.",
      ],
      explanation:
        "Die Reihen insgesamt sind die Befehle pro Durchlauf mal die Zahl der Durchläufe. Fehlt dem Muster ein Befehl, bleibt die Rakete unter der Station.",
      misconception: "Die Zahl der Durchläufe allein bestimmt die Strecke",
    },
    requirements: { types: ["repeat"] },
  },
  {
    id: "rakete-doppelmuster",
    title: "Hinunter und wieder hinauf",
    subtitle: "Zwei Muster nacheinander",
    description:
      "Die Sterne bilden ein V: Zuerst zieht sich eine Treppe nach links, dann zurück nach rechts. Beide Hälften sind jeweils ein sich wiederholendes Muster. Sammle alle Sterne ein und komme mit höchstens sechs Blöcken aus.",
    concept: "Zwei Wiederholungen hintereinander",
    difficulty: 5,
    role: "challenge",
    setups: setups(
      trail({
        width: 5,
        start: 4,
        route: "LFLFLFLFRFRFRFRF",
        stars: "all",
        seed: 6,
      }),
    ),
    available: [...flight, "repeat"],
    starter: "for _ in range(4):\n    steer_left()\n    fly()\n",
    solution:
      "for _ in range(4):\n    steer_left()\n    fly()\nfor _ in range(4):\n    steer_right()\n    fly()\n",
    hint: "Das V besteht aus zwei Hälften. Was ist in jeder Hälfte das Muster?",
    tips: [
      "Folge den Sternen von unten nach oben. Wo ändert sich die Richtung, in die die Stufen laufen?",
      "Jede Hälfte hat ein eigenes Muster aus zwei Befehlen. Du brauchst also zwei Wiederholungen.",
      "Jede Hälfte ist ein Muster aus Lenken und Geradeausfliegen in einer Wiederholung. Die zweite Hälfte lenkt in die Gegenrichtung der ersten.",
    ],
    check: {
      prompt:
        "Zwei Wiederholungen stehen untereinander. Wann beginnt die zweite?",
      answer: "Erst wenn die erste Wiederholung alle Durchläufe beendet hat.",
      distractors: [
        "Schon nach dem ersten Durchlauf, dann wechseln beide sich ab.",
        "Gleichzeitig mit der ersten, beide laufen dann parallel.",
      ],
      explanation:
        "Ein Programm läuft von oben nach unten. Die zweite Wiederholung beginnt erst, wenn die erste vollständig fertig ist.",
      misconception: "Wiederholungen laufen gleichzeitig oder abwechselnd",
    },
    maxBlocks: 6,
    requirements: { types: ["repeat"] },
  },
]);

/** Version 2: Kurs-Aufgaben mit überarbeiteten Texten (feste Welt je Aufgabe). */
export const raketeFlugTasks = revise(flugTasks, {
  "rakete-erster-flug": { version: 2 },
  "rakete-lenken": { version: 2 },
  "rakete-kurs-planen": { version: 2 },
  "rakete-fehler-im-kurs": { version: 2 },
  "rakete-lange-gerade": { version: 2 },
  "rakete-sternenzickzack": { version: 2 },
  "rakete-sternenwelle": { version: 2 },
  "rakete-treppe": { version: 2 },
  "rakete-schleifenfehler": { version: 2 },
  "rakete-doppelmuster": { version: 2 },
});
