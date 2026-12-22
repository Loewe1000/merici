import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";
import { routeLanes, type RaketeRandom, type RaketeSetup } from "./rakete.ts";
import {
  edgeCase,
  fixedField,
  flight,
  round,
  setups,
  trail,
  variable,
} from "./raketeTasksGemeinsam.ts";
import type { Task } from "../engine.ts";
import { ANWENDEN_NACH } from "../anwendenMapping.ts";

/**
 * Zusätzliche Anwenden-Aufgaben der Rakete: Zu jedem Gartenkapitel 1 bis 11 gibt es mindestens drei
 * Pflichtaufgaben (zusammen mit den Aufgaben der Kurs- und Ausweichkapitel). Die Aufgaben zu den
 * Kapiteln 1 bis 5 liegen im Kapitel „Kurs durchs Asteroidenfeld“, die zu 6 bis 12 im Kapitel
 * „Sensoren und Ausweichmanöver“. `ANWENDEN_NACH` ordnet sie den Gartenkapiteln zu.
 */

/** Kurs, bei dem in jeder Reihe außer der Kursspur ein Asteroid liegt: genau ein Weg ist frei. */
function corridor(width: number, start: number, route: string): RaketeSetup {
  const lanes = routeLanes(start, route);
  const blocks: [number, number][] = [];
  for (let row = 1; row < lanes.length - 1; row++)
    for (let lane = 0; lane < width; lane++)
      if (lane !== lanes[row]) blocks.push([row, lane]);
  return trail({ width, start, route, blocks, density: 0, seed: 1 });
}

/** Feste Runde mit festem Kurs und zusätzlichen Eingaben für „nächste Eingabe“. */
const withInputs = (setup: RaketeSetup, inputs: RaketeSetup["inputs"]) => ({
  ...setup,
  inputs,
});

/** Freies Feld: `rows` Reihen, Start in `lane`, Station in `station`. */
const freeField = (
  width: number,
  rows: number,
  lane: number,
  station: number,
  extra: Partial<RaketeSetup> = {},
): RaketeSetup => ({
  field: fixedField(width, rows),
  lane,
  station,
  ...extra,
});

const SCATTER_12: RaketeRandom = {
  kind: "scatter",
  width: 5,
  rows: [12, 12],
  density: 0.25,
};
const DRIFT_STRAIGHT: RaketeRandom = {
  kind: "drift",
  width: 4,
  height: 6,
  heightMax: 14,
  density: 0.3,
  minDodges: 0,
  dodgeChance: 0,
};

/** Ausgefallene Sensoren: Das Ziel lässt sich nur aus der Eingabe erschließen. */
const OHNE_REICHWEITE: Partial<RaketeSetup> = {
  maxQueries: { underway: 0, docked: 0, rowsLeft: 0 },
};

/** Asteroidenkarte: Index i nennt die Spur, in der in Reihe i + 1 ein Asteroid liegt. */
function mapSetup(width: number, start: number, map: number[]): RaketeSetup {
  const rows = map.length;
  const field = fixedField(
    width,
    rows,
    map.map((lane, i) => [i + 1, lane] as [number, number]),
  );
  let lane = start;
  for (const blocked of map) if (blocked === lane) lane++;
  return {
    field,
    lane: start,
    station: lane,
    inputs: [map],
    maxQueries: { asteroidAhead: 0, asteroidLeft: 0, asteroidRight: 0 },
  };
}

/** Flugplan als Liste von Zielspuren: Reihe i + 1 fliegt die Rakete in Spur plan[i]. */
const laneSetup = (plan: number[]): RaketeSetup => ({
  // Je Planreihe liegt ein Stern: Die ganze Liste zählt, nicht nur ihr Ende.
  field: fixedField(7, plan.length).map((line, index) => {
    const lane = plan[plan.length - 1 - index];
    return lane === undefined
      ? line
      : line.slice(0, lane) + "*" + line.slice(lane + 1);
  }),
  lane: 3,
  station: plan[plan.length - 1],
  stars: "all",
  inputs: [plan],
});

/** Flugplan mit 0 = geradeaus, 1 = rechts, 2 = links und Funkbericht über die Lenkmanöver. */
function codeSetup(plan: number[]): RaketeSetup {
  let lane = 2;
  for (const code of plan) lane += code === 1 ? 1 : code === 2 ? -1 : 0;
  return {
    field: fixedField(5, plan.length),
    lane: 2,
    station: lane,
    report: "steers",
    inputs: [plan],
  };
}

/** Drei gleiche Ketten in ungleichen Abständen; ohne Sensoren, damit nur die Funktion das Manöver zusammenfasst. */
const ausweichmanoever: RaketeSetup = {
  field: fixedField(
    3,
    16,
    [2, 3, 4, 8, 9, 10, 12, 13, 14].map((row) => [row, 1] as [number, number]),
  ),
  lane: 1,
  station: 1,
  maxQueries: { asteroidAhead: 0, asteroidLeft: 0, asteroidRight: 0 },
};

/** Wand aus Asteroiden in schrägen Ketten nach rechts oben (Start in Spur 0). */
const wall = (blocks: [number, number][]): RaketeSetup => ({
  field: fixedField(6, 12, blocks),
  lane: 0,
});

const spec = (specs: WorldTaskSpec[], chapter: string): Task[] =>
  worldTasks("rakete", chapter, specs);

/** Gartenkapitel 1 bis 5: Befehle, Folgen, Fehlersuche, Wiederholung, verschachtelte Wiederholung. */
const flugAnwenden = spec(
  [
    {
      id: "rakete-sternenpfad",
      title: "Der Sternenpfad",
      subtitle: "Eine Befehlsfolge von Stern zu Stern",
      description:
        "Sammle beide Sterne ein und docke an der Station an. Die drei Spuren zählen ab 0 von links; die Rakete startet in Spur 1. Ein Stern liegt in Reihe 1 in Spur 0, der andere in Reihe 3 in Spur 2. Die Station liegt 6 Reihen über dem Start, wieder in Spur 1.",
      concept: "Befehlsfolge: Lenken und Geradeausfliegen",
      difficulty: 1,
      setups: setups(
        trail({
          width: 3,
          start: 1,
          route: "LRRLFF",
          stars: [1, 3],
          seed: 11,
        }),
      ),
      available: flight,
      starter: "fly()\n",
      solution:
        "steer_left()\nsteer_right()\nsteer_right()\nsteer_left()\nfly()\nfly()\n",
      hint: "Plane den Weg von Stern zu Stern: In welcher Reihe musst du in welche Spur wechseln?",
      tips: [
        "Wie viele Reihen liegen zwischen dem Start und dem ersten Stern, und in welcher Spur liegt er?",
        "Jeder Befehl bringt die Rakete eine Reihe höher. Lenken wechselt dabei die Spur, Geradeausfliegen nicht.",
        "Lenke zuerst zum Stern in Reihe 1. Plane danach den Weg zum zweiten Stern und dann zur Station.",
      ],
      check: {
        prompt:
          "Ein Stern liegt in Reihe 1 in Spur 0, die Rakete steht in Spur 1. Welcher Befehl sammelt ihn ein?",
        answer: "„Nach links lenken“, denn das führt in Reihe 1 und Spur 0.",
        distractors: [
          "„Geradeaus fliegen“, denn der Stern liegt in der nächsten Reihe.",
          "„Nach rechts lenken“, denn rechts liegt die kleinere Spurnummer.",
        ],
        explanation:
          "Spur 0 liegt links von Spur 1. Nach links lenken bringt die Rakete eine Reihe höher und genau in diese Spur.",
        misconception: "Spur 0 liegt rechts von Spur 1",
      },
    },
    {
      id: "rakete-slalom-plan",
      title: "Der Slalom",
      subtitle: "Den Kurs vorher planen",
      description:
        "Fliege den Slalom und docke an der Station an. Das Feld ist 3 Spuren breit, die Rakete startet in Spur 0 und steigt 6 Reihen. In jeder der Reihen 1 bis 5 ist nur ein Feld frei. Die Station liegt oben wieder in Spur 0.",
      concept: "Befehlsfolge vorausplanen",
      difficulty: 2,
      setups: setups(corridor(3, 0, "RRFLLF")),
      available: flight,
      starter: "fly()\n",
      solution:
        "steer_right()\nsteer_right()\nfly()\nsteer_left()\nsteer_left()\nfly()\n",
      hint: "Suche in jeder Reihe das einzige freie Feld und prüfe, ob die Rakete es von ihrer Spur aus erreicht.",
      tips: [
        "Welches Feld ist in Reihe 1 frei, und welcher Befehl führt die Rakete dorthin?",
        "Gehe die Reihen von unten nach oben durch. Die Rakete kann pro Reihe höchstens eine Spur wechseln.",
        "Notiere zuerst für jede Reihe die freie Spur. Aus dem Unterschied zur vorigen Spur ergibt sich der Befehl.",
      ],
      check: {
        prompt:
          "In Reihe 3 ist nur Spur 2 frei, die Rakete steht in Spur 2. Welcher Befehl passt?",
        answer: "„Geradeaus fliegen“, denn die Rakete bleibt in ihrer Spur.",
        distractors: [
          "„Nach links lenken“, denn jede Reihe braucht einen Spurwechsel.",
          "„Nach rechts lenken“, denn die Rakete muss zur Stationsspur.",
        ],
        explanation:
          "Das freie Feld liegt in der Spur, in der die Rakete schon fliegt. Dann ist Geradeausfliegen richtig, denn nur ein Lenkbefehl ändert die Spur.",
        misconception: "In jeder Reihe muss gelenkt werden",
      },
    },
    {
      id: "rakete-sternen-umweg",
      title: "Sterne auf Umwegen",
      subtitle: "Drei Sterne in einer Folge einsammeln",
      description:
        "Sammle alle drei Sterne ein und docke an der Station an. Die Rakete startet in Spur 2 von 5 Spuren. Die Sterne liegen in Reihe 2 in Spur 0, in Reihe 5 in Spur 2 und in Reihe 6 in Spur 3. Die Station liegt 8 Reihen über dem Start in Spur 2.",
      concept: "Befehlsfolge: Ziele nacheinander anfliegen",
      difficulty: 2,
      setups: setups(
        trail({
          width: 5,
          start: 2,
          route: "LLFRRRLF",
          stars: [2, 5, 6],
          density: 0.25,
          seed: 21,
        }),
      ),
      available: flight,
      starter: "fly()\n",
      solution:
        "steer_left()\nsteer_left()\nfly()\nsteer_right()\nsteer_right()\nsteer_right()\nsteer_left()\nfly()\n",
      hint: "Plane die Stücke zwischen den Sternen einzeln: Wie viele Spuren und wie viele Reihen liegen dazwischen?",
      tips: [
        "Wie viele Spuren trennen den Start vom ersten Stern, und wie viele Reihen hast du dafür?",
        "Zwischen zwei Sternen liegt oft mehr Zeit, als die Spuren brauchen. Überbrücke sie mit „Geradeaus fliegen“.",
        "Plane Stück für Stück: Start bis Stern 1, Stern 1 bis Stern 2, Stern 2 bis Stern 3, dann zur Station.",
      ],
      check: {
        prompt:
          "Zwischen zwei Sternen liegen 3 Reihen und 2 Spuren. Wie fliegt die Rakete das Stück?",
        answer: "Zweimal lenken und einmal geradeaus, in beliebiger Reihenfolge.",
        distractors: [
          "Zweimal lenken genügt, die dritte Reihe fliegt sie von allein.",
          "Dreimal lenken, denn jede Reihe braucht einen Lenkbefehl.",
        ],
        explanation:
          "Jede der 3 Reihen braucht einen Befehl. Zwei davon wechseln die Spur, der dritte fliegt geradeaus; die Reihenfolge darf wechseln, solange kein Asteroid im Weg liegt.",
        misconception: "Die Rakete steigt auch ohne Befehl weiter",
      },
    },
    {
      id: "rakete-fehler-lenkrichtung",
      title: "Falsch herum gelenkt",
      subtitle: "Fehlersuche: Die Richtung stimmt nicht",
      description:
        "Das gespeicherte Kursprogramm hat genau einen falschen Befehl, und die Rakete stößt damit an. Finde ihn und ändere ihn. Die Rakete startet in Spur 1 von 4 Spuren, steigt 7 Reihen und dockt oben in Spur 2 an. Lies die Meldung des Zusammenstoßes.",
      concept: "Fehlersuche: Meldung einem Befehl zuordnen",
      difficulty: 2,
      setups: setups(
        trail({
          width: 4,
          start: 1,
          route: "RFRLLFR",
          blocks: [[3, 1]],
          density: 0.2,
          seed: 31,
        }),
      ),
      available: flight,
      starter:
        "steer_right()\nfly()\nsteer_left()\nsteer_left()\nsteer_left()\nfly()\nsteer_right()\n",
      solution:
        "steer_right()\nfly()\nsteer_right()\nsteer_left()\nsteer_left()\nfly()\nsteer_right()\n",
      hint: "In welcher Reihe passiert der Zusammenstoß, und welcher Befehl führt die Rakete in diese Reihe?",
      tips: [
        "Die Meldung nennt Reihe und Spur des Zusammenstoßes. Welcher Befehl bringt die Rakete in diese Reihe?",
        "Dieser Befehl lenkt in die falsche Richtung. Vergleiche, welche Spur an dieser Stelle frei ist.",
        "Ersetze nur diesen einen Befehl durch den, der in die freie Spur führt, und prüfe dann den Rest des Kurses.",
      ],
      check: {
        prompt:
          "Die Rakete meldet einen Zusammenstoß in Reihe 3, Spur 1. Wo liegt der Fehler?",
        answer: "Im dritten Befehl, denn er bringt die Rakete in Reihe 3.",
        distractors: [
          "Im vierten Befehl, denn er bringt die Rakete erst in Reihe 3.",
          "Im ersten Befehl, denn der Fehler liegt immer ganz am Anfang.",
        ],
        explanation:
          "Der erste Befehl führt in Reihe 1, der zweite in Reihe 2 und der dritte in Reihe 3. Dort lenkt das Programm in die Spur mit dem Asteroiden.",
        misconception: "Der Fehler steckt immer im ersten Befehl",
      },
    },
    {
      id: "rakete-fehler-fehlender-befehl",
      title: "Ein Befehl fehlt",
      subtitle: "Fehlersuche: Eine Reihe zu wenig",
      description:
        "Im Kursprogramm fehlt genau ein Befehl, deshalb stößt die Rakete an einen Asteroiden. Füge den fehlenden Befehl an der richtigen Stelle ein. Die Rakete startet in Spur 0 von 4 Spuren, steigt 7 Reihen und dockt oben in Spur 2 an.",
      concept: "Fehlersuche: fehlenden Befehl finden",
      difficulty: 2,
      setups: setups(
        trail({
          width: 4,
          start: 0,
          route: "RRFLFRF",
          blocks: [[3, 1]],
          density: 0.2,
          seed: 41,
        }),
      ),
      available: flight,
      starter:
        "steer_right()\nsteer_right()\nsteer_left()\nfly()\nsteer_right()\nfly()\n",
      solution:
        "steer_right()\nsteer_right()\nfly()\nsteer_left()\nfly()\nsteer_right()\nfly()\n",
      hint: "Zähle die Befehle bis zur Reihe der Meldung. Welcher Befehl fehlt, damit der Kurs dort ein freies Feld trifft?",
      tips: [
        "Wie viele Reihen soll der Kurs haben, und wie viele Befehle stehen im Programm?",
        "Die Meldung nennt die Reihe, in der es knallt. Dort läuft der Kurs schon zu früh in die Lücke.",
        "Überlege, was die Rakete in der Reihe vor dem Zusammenstoß tun müsste, und füge genau diesen Befehl ein.",
      ],
      check: {
        prompt:
          "Das Programm hat 6 Befehle, die Station liegt 7 Reihen über dem Start. Was folgt daraus?",
        answer: "Es fehlt ein Befehl, denn jeder Befehl steigt genau eine Reihe.",
        distractors: [
          "Es fehlt nichts, denn die Rakete steigt die letzte Reihe allein.",
          "Es sind zu viele Befehle, denn der Start zählt als Reihe 1.",
        ],
        explanation:
          "Die Station ist 7 Reihen entfernt. Jeder Flugbefehl steigt genau eine Reihe, also braucht der Kurs 7 Befehle, nicht 6.",
        misconception: "Die Rakete steigt auch ohne Befehl weiter",
      },
    },
    {
      id: "rakete-pendelflug",
      title: "Der Pendelflug",
      subtitle: "Ein Muster aus vier Befehlen",
      description:
        "Die Sterne pendeln zwischen zwei Spuren durchs Asteroidenfeld. Sammle alle Sterne ein und docke an der Station an. Finde das Stück, das sich wiederholt, und benutze höchstens 6 Blöcke.",
      concept: "Feste Wiederholung eines Musters",
      difficulty: 3,
      setups: setups(
        trail({
          width: 4,
          start: 1,
          route: "RFLF".repeat(3),
          stars: [1, 3, 5, 7, 9, 11],
          density: 0.25,
          seed: 51,
        }),
      ),
      available: [...flight, "repeat"],
      starter: "for _ in range(3):\n    steer_right()\n",
      solution:
        "for _ in range(3):\n    steer_right()\n    fly()\n    steer_left()\n    fly()\n",
      hint: "Welches Stück des Kurses kehrt dreimal gleich wieder? Das gehört in die Wiederholung.",
      tips: [
        "Schreibe den Kurs einmal vollständig auf. Wo beginnt das Stück, das sich wiederholt?",
        "Das Muster hat vier Befehle. Wie oft passt es in die 12 Reihen?",
        "Setze die vier Befehle des Musters in eine Wiederholung und wähle die Zahl der Durchläufe passend zur Strecke.",
      ],
      check: {
        prompt: "Die Wiederholung läuft nur 2-mal. In welcher Reihe und Spur steht die Rakete dann?",
        answer: "In Reihe 8, wieder in Spur 1.",
        distractors: [
        "In Reihe 2, dafür in Spur 3.",
        "In Reihe 8, aber in Spur 2.",
      ],
        explanation:
          "Zweimal vier Befehle sind acht Reihen. Ein Durchlauf lenkt einmal nach rechts und einmal nach links, die Rakete ist danach wieder in Spur 1.",
        misconception: "Eine Wiederholung zählt nur als ein Schritt",
      },
      maxBlocks: 6,
      version: 2,
      requirements: { types: ["repeat"] },
    },
    {
      id: "rakete-sternenleiter",
      title: "Die Sternenleiter",
      subtitle: "Muster im Muster",
      description:
        "Die Sterne zeichnen eine Leiter, die hin und her führt. Sammle alle Sterne ein und docke an der Station an. Schaffe es mit höchstens 6 Blöcken, mit Wiederholungen in einer Wiederholung.",
      concept: "Verschachtelte Wiederholung",
      difficulty: 4,
      setups: setups(
        trail({
          width: 4,
          start: 0,
          route: "RRRFLLL".repeat(2),
          stars: "all",
          density: 0.25,
          seed: 61,
        }),
      ),
      available: [...flight, "repeat"],
      starter: "for _ in range(2):\n    steer_right()\n",
      solution:
        "for _ in range(2):\n    for _ in range(3):\n        steer_right()\n    fly()\n    for _ in range(3):\n        steer_left()\n",
      hint: "Die Leiter besteht aus gleichen Stücken. Was wiederholt sich innerhalb eines Stücks?",
      tips: [
        "Folge den Sternen von unten nach oben. Welches große Stück kommt mehrmals vor?",
        "Ein Stück führt mehrmals nach rechts, einmal geradeaus und mehrmals nach links.",
        "Außen zählst du die Stücke. Darin stehen eine Wiederholung nach rechts, ein Flug geradeaus und eine Wiederholung nach links.",
      ],
      check: {
        prompt:
          "Außen läuft die Wiederholung 2-mal, innen 3-mal nach rechts. Wie oft wird „Nach rechts lenken“ ausgeführt?",
        answer: "6-mal, denn die innere Wiederholung läuft bei jedem Außendurchlauf neu.",
        distractors: [
        "3-mal, denn nur die innere Zahl zählt für den Befehl darin.",
        "2-mal, denn nur die äußere Zahl zählt für den Befehl darin.",
      ],
        explanation:
          "Bei jedem der 2 Durchläufe der äußeren Wiederholung läuft die innere 3-mal. Der Befehl wird also 2 mal 3, also 6-mal ausgeführt.",
        misconception: "Bei verschachtelten Wiederholungen zählt nur eine Zahl",
      },
      maxBlocks: 6,
      version: 2,
      requirements: { types: ["repeat"], nested: true },
    },
    {
      id: "rakete-treppenhaus",
      title: "Das Treppenhaus",
      subtitle: "Stufen aus Stufen",
      description:
        "Die Sterne steigen wie in einem Treppenhaus Stufe für Stufe nach oben. Sammle alle Sterne ein und docke an der Station an. Schaffe es mit höchstens 5 Blöcken, mit einer Wiederholung in der Wiederholung.",
      concept: "Verschachtelte Wiederholung mit Muster",
      difficulty: 4,
      setups: setups(
        trail({
          width: 7,
          start: 0,
          route: "FRFRF".repeat(3),
          stars: [2, 4, 7, 9, 12, 14],
          density: 0.25,
          seed: 71,
        }),
      ),
      available: [...flight, "repeat"],
      starter: "for _ in range(3):\n    fly()\n",
      solution:
        "for _ in range(3):\n    for _ in range(2):\n        fly()\n        steer_right()\n    fly()\n",
      hint: "In jeder Stufe wiederholt sich ein Paar aus zwei Befehlen. Danach folgt noch ein einzelner Befehl.",
      tips: [
        "Folge den Sternen von unten nach oben. Welches Stück des Weges kehrt gleich wieder?",
        "Eine Stufe hat 5 Befehle und kommt 3-mal vor. Darin steht zweimal hintereinander dasselbe Paar.",
        "Außen 3-mal: eine innere Wiederholung mit dem Paar aus Geradeausfliegen und Lenken nach rechts, danach ein einzelner Flug geradeaus.",
      ],
      check: {
        prompt: "Die äußere Wiederholung läuft nur 2-mal. In welcher Reihe und Spur steht die Rakete dann?",
        answer: "In Reihe 10 und in Spur 4.",
        distractors: [
        "In Reihe 10 und in Spur 6.",
        "In Reihe 4 und in Spur 4.",
      ],
        explanation:
          "Eine Stufe hat 5 Befehle und lenkt zweimal nach rechts. Nach 2 Stufen sind das 10 Reihen und 4 Spuren.",
        misconception: "Die Zahl der Reihen hängt nur von der Zahl der Lenkbefehle ab",
      },
      maxBlocks: 5,
      version: 2,
      requirements: { types: ["repeat"], nested: true },
    },
  ],
  "welt-rakete",
);

/** Gartenkapitel 6 bis 12: Sensoren, solange, Zählschleife, Funktionen, Eingabe und Listen. */
const ausweichenAnwenden = spec(
  [
    {
      id: "rakete-schlucht-wiederholt",
      title: "Durch den Asteroidenschwarm",
      subtitle: "Ein Fall im Fall, in jeder Reihe",
      description:
        "Fliege durch den Asteroidenschwarm und docke an der Station an. Das Feld ist 5 Spuren breit, die Rakete startet in Spur 2, die Station liegt 12 Reihen höher. Liegt voraus ein Asteroid, lenke nach rechts, wenn rechts frei ist, sonst nach links. Die Asteroiden liegen jedes Mal anders.",
      concept: "Verschachtelte Bedingung in einer Wiederholung",
      difficulty: 3,
      setups: setups(
        round(SCATTER_12, 7),
        round(SCATTER_12, 29),
        edgeCase(
          { field: fixedField(5, 12, [[4, 2], [4, 3]]), lane: 2 },
          SCATTER_12,
        ),
        edgeCase(
          { field: fixedField(5, 12, [[4, 2], [4, 1]]), lane: 2 },
          SCATTER_12,
        ),
      ),
      caseNames: [
        "Verstreute Asteroiden",
        "Verstreute Asteroiden, andere Verteilung",
        "Rechts blockiert: nur links ist frei",
        "Links blockiert: nur rechts ist frei",
      ],
      available: [
        ...flight,
        "asteroidAhead",
        "asteroidRight",
        "repeat",
        "if",
      ],
      starter: "for _ in range(12):\n    fly()\n",
      solution:
        "for _ in range(12):\n    if asteroid_ahead():\n        if asteroid_right():\n            steer_left()\n        else:\n            steer_right()\n    else:\n        fly()\n",
      hint: "Die Frage nach der rechten Seite stellt sich nur, wenn voraus ein Asteroid liegt.",
      tips: [
        "Welche Fälle gibt es in einer Reihe: voraus frei, voraus Asteroid mit freier rechter Seite, voraus Asteroid mit blockierter rechter Seite?",
        "Die erste Bedingung fragt nach dem Asteroiden voraus. Nur wenn sie zutrifft, brauchst du eine zweite Bedingung für die rechte Seite.",
        "Frage in jeder der 12 Reihen neu. Setze die zweite Bedingung in den Teil nach „dann“ der ersten.",
      ],
      check: {
        prompt: "Voraus ist frei. Wird dann „Asteroid rechts voraus?“ abgefragt?",
        answer: "Nein, die zweite Bedingung steht im Teil nach „dann“ der ersten.",
        distractors: [
          "Ja, beide Bedingungen werden in jeder Reihe zusammen geprüft.",
          "Ja, aber das Ergebnis wird in diesem Fall nicht benutzt.",
        ],
        explanation:
          "Die innere Bedingung läuft nur, wenn die äußere wahr ist. Ist voraus frei, wird sie gar nicht ausgewertet.",
        misconception: "Eine verschachtelte Bedingung wird immer mit geprüft",
      },
      requirements: { types: ["repeat", "if"], authoredCases: true },
    },
    {
      id: "rakete-geradeaus-solange",
      title: "Geradeaus bis zur Station",
      subtitle: "Eine Strecke unbekannter Länge",
      description:
        "Fliege geradeaus zur Station: Die Strecke ist jedes Mal 6 bis 14 Reihen lang, die Spur 0 ist frei. Der Sensor „Noch unterwegs?“ meldet, ob die Rakete die Station noch nicht erreicht hat. Die Rakete startet in Spur 0. Fliege so lange, wie sie noch unterwegs ist.",
      concept: "Bedingte Wiederholung mit Zustandssensor",
      difficulty: 2,
      setups: setups(
        round(DRIFT_STRAIGHT, 3),
        round(DRIFT_STRAIGHT, 25),
        round(DRIFT_STRAIGHT, 64),
      ),
      caseNames: ["Erste Strecke", "Andere Länge", "Dritte Länge"],
      available: [...flight, "underway", "while"],
      starter: "fly()\n",
      solution: "while underway():\n    fly()\n",
      hint: "Die Länge der Strecke kennst du nicht. Woran erkennt die Rakete, dass sie am Ziel ist?",
      tips: [
        "Wie viele Reihen die Strecke hat, steht nicht fest. Was verrät dir der Sensor „Noch unterwegs?“?",
        "Die solange-Schleife prüft ihre Bedingung vor jedem Durchlauf. Sie läuft weiter, solange der Sensor „wahr“ meldet.",
        "Setze den Sensor als Bedingung in „solange“. Der Befehl darin ist „Geradeaus fliegen“.",
      ],
      check: {
        prompt:
          "Die Rakete hat die Station erreicht. Was meldet „Noch unterwegs?“ danach?",
        answer: "Falsch, und die solange-Schleife hört auf.",
        distractors: [
          "Wahr, die Rakete fliegt dann noch eine Reihe weiter.",
          "Wahr, die Schleife läuft noch einmal durch.",
        ],
        explanation:
          "Der Sensor ist wahr, solange die Station noch nicht erreicht ist. Danach ist er falsch, und die Bedingung der Schleife trifft nicht mehr zu.",
        misconception: "Die solange-Schleife läuft nach dem Ziel noch einmal",
      },
      requirements: { types: ["while"], extraRounds: 2, authoredCases: true },
    },
    {
      id: "rakete-schraege-wand",
      title: "Die schräge Asteroidenwand",
      subtitle: "Ausweichen, solange etwas im Weg ist",
      description:
        "Fliege durch die schräge Asteroidenwand und docke an der Station an. Die Asteroiden stehen in Ketten schräg nach rechts oben, jede Kette ist jedes Mal anders lang. Weiche nach rechts aus, solange voraus ein Asteroid liegt, und nutze dafür eine Schleife in der Schleife.",
      concept: "Schleife in der Schleife: Sensor als Bedingung",
      difficulty: 3,
      setups: setups(
        wall([
          [3, 0],
          [4, 1],
          [5, 2],
          [8, 3],
          [9, 4],
        ]),
        wall([
          [2, 0],
          [5, 1],
          [6, 2],
          [7, 3],
        ]),
        wall([
          [1, 0],
          [2, 1],
          [3, 2],
          [4, 3],
          [5, 4],
        ]),
        wall([
          [4, 3],
          [7, 4],
        ]),
      ),
      caseNames: [
        "Zwei Ketten",
        "Eine einzelne und eine lange Kette",
        "Die Kette beginnt direkt am Start",
        "Kein Asteroid im Weg",
      ],
      available: [
        ...flight,
        "asteroidAhead",
        "underway",
        "while",
      ],
      starter: "while underway():\n    fly()\n",
      solution:
        "while underway():\n    while asteroid_ahead():\n        steer_right()\n    fly()\n",
      hint: "Nach einem Ausweichen liegt oft gleich wieder ein Asteroid voraus. Wie lange musst du ausweichen?",
      tips: [
        "Wo liegt nach einem Ausweichen der nächste Asteroid der Kette, und wann ist die Kette zu Ende?",
        "Das Ausweichen ist selbst eine Wiederholung: Sie läuft so lange, wie voraus ein Asteroid liegt.",
        "Die äußere solange-Schleife fliegt die Strecke. Darin steht die innere solange-Schleife, die ausweicht, und danach ein Flug geradeaus.",
      ],
      check: {
        prompt:
          "Die Kette ist 3 Asteroiden lang. Wie oft läuft die innere Schleife für diese Kette?",
        answer: "3-mal, bis voraus nichts mehr im Weg liegt.",
        distractors: [
          "Genau 1-mal, denn eine Bedingung wird nur einmal geprüft.",
          "Immer 2-mal, denn die Schleife läuft zweimal pro Kette.",
        ],
        explanation:
          "Die Bedingung wird vor jedem Durchlauf neu geprüft. Die innere Schleife weicht aus, bis der Sensor „falsch“ meldet, bei 3 Asteroiden also 3-mal.",
        misconception: "Die Zahl der Durchläufe steht vorher fest",
      },
      version: 2,
      requirements: { types: ["while"], nested: true, authoredCases: true },
    },
    {
      id: "rakete-wachsende-stufen",
      title: "Wachsende Stufen",
      subtitle: "Die Zählvariable gibt die Stufenlänge an",
      description:
        "Sammle alle Sterne ein und docke an der Station an. Die Rakete startet in Spur 0 von 5 Spuren. Sie fliegt 1 Reihe geradeaus und lenkt nach rechts, dann 2 Reihen geradeaus und lenkt, dann 3 Reihen, dann 4 Reihen. Die Zählvariable des „für“-Blocks gibt die Stufenlänge an, benutze höchstens 6 Blöcke.",
      concept: "Zählschleife: Zählvariable als Anzahl",
      difficulty: 4,
      setups: setups(
        trail({
          width: 5,
          start: 0,
          route: "FR" + "FFR" + "FFFR" + "FFFFR",
          stars: [2, 5, 9],
          density: 0.25,
          seed: 81,
        }),
      ),
      available: [...flight, "for", "repeat", "set"],
      starter: "for i in range(1, 5):\n    fly()\n",
      solution:
        "for i in range(1, 5):\n    for _ in range(i):\n        fly()\n    steer_right()\n",
      hint: "Die Zählvariable wächst von Stufe zu Stufe um 1, genau wie die Stufenlänge.",
      tips: [
        "Wie lang ist die erste Stufe, wie lang die letzte? Welche Zahlen läuft der „für“-Block durch?",
        "Die Zählvariable darf als Anzahl in einer inneren Wiederholung stehen. So wird jede Stufe länger.",
        "Der „für“-Block läuft von 1 bis vor 5. Darin fliegt die Rakete so viele Reihen geradeaus, wie die Zählvariable sagt, und lenkt dann.",
      ],
      check: {
        prompt:
          "Die Zählvariable hat den Wert 3. Wie viele Reihen fliegt die Rakete in dieser Stufe geradeaus?",
        answer: "3 Reihen, denn die Zählvariable gibt die Stufenlänge an.",
        distractors: [
          "1 Reihe, denn in jedem Durchlauf fliegt sie nur einmal.",
          "4 Reihen, denn der Zählwert beginnt bei 1 und endet bei 5.",
        ],
        explanation:
          "Die innere Wiederholung läuft so oft, wie die Zählvariable angibt. Bei i gleich 3 sind das 3 Reihen, dann folgt der Lenkbefehl.",
        misconception: "Die Zählvariable ändert nichts an der Zahl der Reihen",
      },
      maxBlocks: 6,
      version: 3,
      requirements: { types: ["for"], tragend: ["for"] },
    },
    {
      id: "rakete-jede-dritte-reihe",
      title: "Jede dritte Reihe",
      subtitle: "Der Rest der Division entscheidet",
      description:
        "Sammle alle Sterne ein und docke an der Station an. Die Rakete startet in Spur 0 von 5 Spuren und fliegt 12 Befehle weit. Sie lenkt bei den Befehlen 3, 6, 9 und 12 nach rechts und fliegt sonst geradeaus. Der „für“-Block zählt die Befehle ab 0; benutze „Rest“ bei der Division durch 3.",
      concept: "Zählschleife: Bedingung auf der Zählvariablen",
      difficulty: 4,
      setups: setups(
        trail({
          width: 5,
          start: 0,
          route: "FFR".repeat(4),
          stars: [3, 6, 9],
          density: 0.25,
          seed: 91,
        }),
      ),
      available: [...flight, "for", "if", "math", "logic", "set"],
      starter: "for i in range(12):\n    fly()\n",
      solution:
        "for i in range(12):\n    if i % 3 == 2:\n        steer_right()\n    else:\n        fly()\n",
      hint: "Welche Zählwerte gehören zu den Befehlen 3, 6, 9 und 12, wenn der erste Befehl den Zählwert 0 hat?",
      tips: [
        "Welchen Zählwert hat der dritte Befehl? Der „für“-Block fängt bei 0 an.",
        "Zählwert 2, 5, 8 und 11 lassen bei der Division durch 3 immer denselben Rest. Welchen?",
        "Prüfe in jedem Durchlauf, ob der Rest 2 ist: Dann lenken, sonst geradeaus fliegen.",
      ],
      check: {
        prompt: "Welchen Rest lässt der Zählwert 5 bei der Division durch 3?",
        answer: "Den Rest 2, denn 5 ist 3 mal 1 plus 2.",
        distractors: [
          "Den Rest 1, denn der Zählwert 5 ist der sechste Befehl.",
          "Den Rest 0, denn die Zahl 5 liegt nahe bei der 6.",
        ],
        explanation:
          "Bei 5 geteilt durch 3 passt die 3 einmal hinein, und es bleibt 2. So bekommen die Zählwerte 2, 5, 8 und 11 alle denselben Rest 2.",
        misconception: "Der Rest ist die Zahl vor dem nächsten Vielfachen",
      },
      version: 2,
      requirements: { types: ["for", "if", "math"] },
    },
    {
      id: "rakete-bogen",
      title: "Der Bogen über die Asteroiden",
      subtitle: "Drei Abschnitte nach dem Zählwert",
      description:
        "Fliege einen Bogen über die Asteroiden in Spur 0 und docke an der Station an. Die Rakete startet in Spur 0 von 4 Spuren und steigt 9 Reihen: 3 Reihen nach rechts, 3 Reihen geradeaus, 3 Reihen nach links. Wähle den Befehl nach dem Zählwert des „für“-Blocks und benutze höchstens 7 Blöcke.",
      concept: "Zählschleife: Abschnitte nach der Zählvariablen",
      difficulty: 4,
      setups: setups(
        trail({
          width: 4,
          start: 0,
          route: "RRRFFFLLL",
          blocks: [
            [4, 0],
            [5, 0],
            [6, 0],
          ],
          density: 0.2,
          seed: 101,
        }),
      ),
      available: [...flight, "for", "if", "logic", "set"],
      starter: "for i in range(9):\n    fly()\n",
      solution:
        "for i in range(9):\n    if i < 3:\n        steer_right()\n    else:\n        if i < 6:\n            fly()\n        else:\n            steer_left()\n",
      hint: "Der Zählwert ändert sich nach 3 und nach 6 Durchläufen. Daran erkennst du den Abschnitt.",
      tips: [
        "In welchen Durchläufen steigt die Rakete nach rechts, in welchen geradeaus, in welchen nach links?",
        "Mit zwei Vergleichen des Zählwerts trennst du die drei Abschnitte. Der zweite steht im Teil nach „sonst“ des ersten.",
        "Ist der Zählwert kleiner als 3, lenke nach rechts. Ist er kleiner als 6, fliege geradeaus. Sonst lenke nach links.",
      ],
      check: {
        prompt: "Welcher Befehl läuft beim Zählwert 4?",
        answer: "„Geradeaus fliegen“, denn 4 ist nicht kleiner als 3, aber kleiner als 6.",
        distractors: [
          "„Nach rechts lenken“, denn 4 ist kleiner als der Endwert 9.",
          "„Nach links lenken“, denn 4 gehört schon zur zweiten Hälfte.",
        ],
        explanation:
          "Der erste Vergleich „kleiner als 3“ trifft nicht zu, also läuft der Teil nach „sonst“. Dort trifft „kleiner als 6“ zu, und die Rakete fliegt geradeaus.",
        misconception: "Alle Vergleiche laufen unabhängig voneinander",
      },
      maxBlocks: 7,
      version: 3,
      requirements: { types: ["for", "if"], tragend: ["for", "if"] },
    },
    {
      id: "rakete-umfliegen-funktion",
      title: "Das Ausweichmanöver",
      subtitle: "Eine eigene Funktion für ein Manöver",
      description:
        "Docke in Spur 1 von 3 Spuren an, 16 Reihen über dem Start; die Asteroidensensoren sind ausgefallen. In deiner Spur liegen Asteroiden in den Reihen 2 bis 4, 8 bis 10 und 12 bis 14. Definiere für das Ausweichen eine Funktion, rufe sie 3-mal auf und benutze höchstens 13 Blöcke.",
      concept: "Funktion ohne Parameter",
      difficulty: 3,
      setups: setups(ausweichmanoever),
      available: [...flight, "define", "call"],
      starter: "fly()\n",
      solution:
        "def umfliegen():\n    steer_right()\n    fly()\n    fly()\n    steer_left()\nfly()\numfliegen()\nfly()\nfly()\numfliegen()\numfliegen()\nfly()\n",
      hint: "Ein Ausweichmanöver bleibt gleich, egal bei welchem Asteroiden. Was gehört in die Funktion?",
      tips: [
        "Wie weicht die Rakete einer Kette aus 3 Asteroiden aus und kommt in ihre Spur zurück?",
        "Alles, was bei jedem Asteroiden gleich abläuft, gehört in die Funktion. Geradeausfliegen dazwischen steht außerhalb.",
        "Die Funktion lenkt nach rechts, fliegt 2 Reihen und lenkt zurück. Rufe sie vor jeder Kette auf und zähle die Reihen dazwischen.",
      ],
      check: {
        prompt: "Warum ist eine Funktion für das Ausweichmanöver besser als dreimal dieselben Blöcke?",
        answer: "Man ändert das Manöver nur an einer Stelle, nicht dreimal.",
        distractors: [
          "Die Rakete fliegt damit schneller an den Asteroiden vorbei.",
          "Die Rakete weicht mit einer Funktion von allein aus.",
        ],
        explanation:
          "Die Funktion bündelt das Manöver unter einem Namen. Wenn es sich ändern soll, ändert man es einmal, und alle Aufrufe folgen.",
        misconception: "Eine Funktion macht den Flug schneller",
      },
      maxBlocks: 13,
      version: 3,
      requirements: { types: ["define", "call"], minFunctions: 1 },
    },
    {
      id: "rakete-spurwechsel-funktion",
      title: "Spurwechsel mit Parameter",
      subtitle: "Eine Funktion, die die Zahl der Spuren kennt",
      description:
        "Docke an der Station in Spur 5 an. Die Rakete startet in Spur 0: erst 2 Spuren nach rechts wechseln, dann 2 Reihen geradeaus, dann 3 Spuren nach rechts, dann 1 Reihe geradeaus. Definiere eine Funktion, die die Zahl der Spuren als Parameter bekommt, und benutze höchstens 8 Blöcke.",
      concept: "Funktion mit Parameter",
      difficulty: 4,
      setups: setups(
        trail({
          width: 6,
          start: 0,
          route: "RRFFRRRF",
          density: 0.25,
          seed: 111,
        }),
      ),
      available: [...flight, "define", "call", "repeat", "set"],
      starter: "fly()\n",
      solution:
        "def rechts(spuren):\n    for _ in range(spuren):\n        steer_right()\nrechts(2)\nfly()\nfly()\nrechts(3)\nfly()\n",
      hint: "Beide Spurwechsel lenken nach rechts, nur die Zahl der Spuren ist verschieden. Was ändert sich?",
      tips: [
        "Was ist bei beiden Spurwechseln gleich, und was ist verschieden?",
        "Das Verschiedene wird zum Parameter der Funktion. In der Funktion wiederholt sich das Lenken so oft wie der Parameter.",
        "Rufe die Funktion zuerst mit 2 auf und später mit 3. Dazwischen fliegt die Rakete geradeaus.",
      ],
      check: {
        prompt: "Die Funktion wird mit dem Wert 3 aufgerufen. Was passiert im Rumpf?",
        answer: "Der Parameter hat den Wert 3, die Rakete lenkt 3-mal nach rechts.",
        distractors: [
          "Der Parameter bleibt 2, denn der erste Aufruf legt ihn fest.",
          "Die Rakete lenkt 3-mal nach links, denn ein Parameter dreht um.",
        ],
        explanation:
          "Bei jedem Aufruf bekommt der Parameter den Wert, der in der Klammer steht. So lenkt dieselbe Funktion bei 2 zweimal und bei 3 dreimal.",
        misconception: "Ein Parameter behält den Wert des ersten Aufrufs",
      },
      maxBlocks: 8,
      version: 2,
      requirements: {
        types: ["define", "call"],
        parameter: true,
        minFunctions: 1,
      },
    },
    {
      id: "rakete-spurabstand-ergebnis",
      title: "Abstand zur Stationsspur",
      subtitle: "Eine Funktion gibt ein Ergebnis zurück",
      description:
        "Docke an der Station in Spur 4 an, die Startspur ist jedes Mal anders. Definiere eine Funktion, die zu einer Zielspur ausrechnet, wie viele Spuren die Rakete noch entfernt ist, und das Ergebnis zurückgibt. Frage die Spur der Rakete nur einmal ab, lenke so oft nach rechts und fliege dann zur Station.",
      concept: "Funktion mit Rückgabe",
      difficulty: 4,
      setups: setups(
        freeField(6, 8, 1, 4, { maxQueries: { lane: 1 } }),
        freeField(6, 8, 0, 4, { maxQueries: { lane: 1 } }),
        freeField(6, 8, 2, 4, { maxQueries: { lane: 1 } }),
        freeField(6, 8, 3, 4, { maxQueries: { lane: 1 } }),
      ),
      caseNames: [
        "Start in Spur 1",
        "Start in Spur 0",
        "Start in Spur 2",
        "Start in Spur 3",
      ],
      available: [
        ...flight,
        "lane",
        "underway",
        "define",
        "call",
        "return",
        "repeat",
        "while",
        "math", "set",],
      starter: "fly()\n",
      solution:
        "def abstand(ziel):\n    return ziel - lane()\nfor _ in range(abstand(4)):\n    steer_right()\nwhile underway():\n    fly()\n",
      hint: "Das Ergebnis der Funktion sagt, wie oft die Rakete lenken muss. Wie rechnest du es aus Zielspur und Spur der Rakete?",
      tips: [
        "Die Startspur ist jedes Mal anders. Wie rechnest du aus, wie viele Spuren bis Spur 4 fehlen?",
        "Die Funktion bekommt die Zielspur und gibt eine Zahl zurück. Mit „Ergebnis von“ benutzt du die Zahl als Anzahl.",
        "Setze „gib zurück“ an das Ende der Funktion. Das Ergebnis steht als Zahl in der Wiederholung vor dem Lenken.",
      ],
      check: {
        prompt:
          "Die Funktion gibt „Zielspur minus Spur der Rakete“ zurück. Was liefert sie bei Spur 2 und Ziel 4?",
        answer: "Die Zahl 2, denn bis zur Spur 4 fehlen zwei Spuren.",
        distractors: [
        "Die Zahl 4, denn die Zielspur ist immer das Ergebnis.",
        "Die Zahl 6, denn Spur und Ziel werden zusammengezählt.",
      ],
        explanation:
          "Das Ergebnis ist 4 minus 2, also 2. Mit „gib zurück“ liefert die Funktion diese Zahl an die Stelle, an der sie aufgerufen wird.",
        misconception: "Die Funktion gibt immer ihren Parameter zurück",
      },
      version: 3,
      requirements: {
        types: ["define", "return", "math"],
        parameter: true,
        authoredCases: true,
      },
    },
    {
      id: "rakete-reihen-funk",
      title: "Die Reihen per Funk",
      subtitle: "Eine Zahl aus der Eingabe",
      description:
        "Die Sensoren sind ausgefallen, deshalb funkt die Station, wie viele Reihen die Rakete steigen muss. Lies die Zahl mit „nächste Eingabe“ und fliege so viele Reihen geradeaus bis zur Station. Die Zahl ist jedes Mal anders (3 bis 11).",
      concept: "Eingabe als Anzahl der Wiederholungen",
      difficulty: 2,
      setups: setups(
        freeField(3, 5, 1, 1, { inputs: [5], ...OHNE_REICHWEITE }),
        freeField(3, 8, 1, 1, { inputs: [8], ...OHNE_REICHWEITE }),
        freeField(3, 3, 1, 1, { inputs: [3], ...OHNE_REICHWEITE }),
        freeField(3, 11, 1, 1, { inputs: [11], ...OHNE_REICHWEITE }),
      ),
      caseNames: ["5 Reihen", "8 Reihen", "3 Reihen", "11 Reihen"],
      available: [...flight, "read", "repeat"],
      starter: "for _ in range(4):\n    fly()\n",
      solution: "for _ in range(read()):\n    fly()\n",
      hint: "Die Zahl aus der Eingabe sagt, wie oft die Rakete geradeaus fliegt.",
      tips: [
        "Wie viele Reihen die Rakete steigt, steht nicht im Programm. Wo bekommst du die Zahl her?",
        "„nächste Eingabe“ liefert die Zahl. Du kannst sie direkt als Anzahl in die Wiederholung einsetzen.",
        "Setze „nächste Eingabe“ in das Zahlenfeld von „wiederhole … mal“. Darin fliegt die Rakete geradeaus.",
      ],
      check: {
        prompt: "Die Eingabe ist 6. Wie oft läuft „Geradeaus fliegen“ in deinem Programm?",
        answer: "6-mal, denn die gelesene Zahl bestimmt die Wiederholungen.",
        distractors: [
          "1-mal, denn die Eingabe wird nur einmal gelesen.",
          "5-mal, denn die Zählung der Wiederholung beginnt bei 0.",
        ],
        explanation:
          "Die Wiederholung liest die Zahl einmal und läuft dann genau so oft. Bei 6 fliegt die Rakete 6 Reihen und steht an der Station.",
        misconception: "Die Eingabe legt nur fest, wie oft gelesen wird",
      },
      version: 2,
      requirements: { authoredCases: true },
    },
    {
      id: "rakete-zielspur-funk",
      title: "Die Zielspur per Funk",
      subtitle: "Eine Eingabe als Ziel merken",
      description:
        "Die Station funkt ihre Spur. Lies sie mit „nächste Eingabe“, lenke in diese Spur und docke an. Das Feld ist frei, 7 Spuren breit (0 bis 6) und 8 Reihen hoch, die Rakete startet in Spur 3. Die Zielspur ist jedes Mal anders.",
      concept: "Eingabe als Ziel einer solange-Schleife",
      difficulty: 3,
      setups: setups(
        freeField(7, 8, 3, 0, { inputs: [0] }),
        freeField(7, 8, 3, 6, { inputs: [6] }),
        freeField(7, 8, 3, 1, { inputs: [1] }),
        freeField(7, 8, 3, 5, { inputs: [5] }),
        freeField(7, 8, 3, 3, { inputs: [3] }),
      ),
      caseNames: [
        "Station ganz links",
        "Station ganz rechts",
        "Station in Spur 1",
        "Station in Spur 5",
        "Station in der Startspur",
      ],
      available: [
        ...flight,
        "lane",
        "underway",
        "read",
        "while",
        "set", "logic",],
      starter: "ziel = read()\n",
      solution:
        "ziel = read()\nwhile lane() < ziel:\n    steer_right()\nwhile lane() > ziel:\n    steer_left()\nwhile underway():\n    fly()\n",
      hint: "Die Rakete lenkt, solange sie links oder rechts der Zielspur fliegt. Danach steigt sie geradeaus.",
      tips: [
        "Wo liegt die Rakete im Vergleich zur Zielspur: links, rechts oder schon darin?",
        "Lies die Zielspur einmal und merke sie dir in einer Variablen. Dann vergleichst du sie mit „Spur der Rakete“.",
        "Lenke nach rechts, solange die Spur kleiner als das Ziel ist. Entsprechend nach links. Danach fliegt die Rakete bis zur Station.",
      ],
      check: {
        prompt: "Die Eingabe ist 3 und die Rakete steht in Spur 3. Wie oft lenkt sie?",
        answer: "Gar nicht, beide Bedingungen treffen nicht zu.",
        distractors: [
          "1-mal, denn eine Schleife läuft mindestens einmal.",
          "3-mal, denn die Zielspur gibt die Zahl der Lenkungen an.",
        ],
        explanation:
          "Die Rakete ist schon in der Zielspur. Weder „kleiner als Ziel“ noch „größer als Ziel“ trifft zu, die Schleifen laufen nicht, und sie fliegt geradeaus.",
        misconception: "Eine solange-Schleife läuft mindestens einmal",
      },
      requirements: { types: ["while"], authoredCases: true },
    },
    {
      id: "rakete-kursplan-text",
      title: "Der Kursplan als Text",
      subtitle: "Buchstabe für Buchstabe fliegen",
      description:
        "Die Station funkt einen Kursplan als Text: R heißt nach rechts lenken, L nach links lenken, F geradeaus fliegen. Lies den Text mit „nächste Eingabe“ und fliege den Plan Buchstabe für Buchstabe. Der Plan ist 6 oder 7 Buchstaben lang und jedes Mal anders. Das Feld lässt ihn zu.",
      concept: "Text lesen und Buchstaben auswerten",
      difficulty: 4,
      setups: setups(
        withInputs(
          trail({ width: 4, start: 1, route: "RFRLLF", seed: 131 }),
          ["RFRLLF"],
        ),
        withInputs(
          trail({ width: 5, start: 2, route: "LLFRRF", seed: 132 }),
          ["LLFRRF"],
        ),
        withInputs(
          trail({ width: 3, start: 0, route: "RRLRLFF", seed: 133 }),
          ["RRLRLFF"],
        ),
        withInputs(
          trail({ width: 3, start: 1, route: "FFFFFF", seed: 134 }),
          ["FFFFFF"],
        ),
      ),
      caseNames: [
        "Plan RFRLLF",
        "Plan LLFRRF",
        "Plan RRLRLFF",
        "Plan nur geradeaus",
      ],
      available: [
        ...flight,
        "read",
        "length",
        "textPart",
        "repeat",
        "for",
        "set",
        "if",
        "logic", "math",],
      starter: "plan = read()\n",
      solution:
        'plan = read()\nfor i in range(length(plan)):\n    zeichen = text_part(plan, i, i + 1)\n    if zeichen == "R":\n        steer_right()\n    else:\n        if zeichen == "L":\n            steer_left()\n        else:\n            fly()\n',
      hint: "Jeder Buchstabe des Plans ist ein Befehl. Du brauchst den Buchstaben an Stelle i.",
      tips: [
        "Wie viele Befehle der Plan hat, steht in seiner Länge. Welcher Block liefert sie?",
        "Mit „Textteil“ holst du den Buchstaben an Stelle i. Die Stellen zählen ab 0.",
        "Gehe die Stellen des Plans der Reihe nach durch und wähle zu jedem Buchstaben den passenden Flugbefehl.",
      ],
      check: {
        prompt: "Der Plan ist „RFL“. Welcher Buchstabe steht an Stelle 1?",
        answer: "F, denn die Stellen zählen ab 0: R ist Stelle 0.",
        distractors: [
          "R, denn die erste Stelle trägt immer die Nummer 1.",
          "L, denn Stelle 1 ist das Ende des Textes.",
        ],
        explanation:
          "Im Text beginnt die Zählung bei 0: R steht an Stelle 0, F an Stelle 1 und L an Stelle 2.",
        misconception: "Die Stellen im Text zählen ab 1",
      },
      requirements: { types: ["if"], authoredCases: true },
    },
    {
      id: "rakete-spurplan-liste",
      title: "Der Flugplan als Liste",
      subtitle: "Zu jeder Reihe eine Zielspur",
      description:
        "Die Station funkt einen Flugplan als Liste: Der Eintrag mit Index 0 ist die Spur, in der die Rakete nach der ersten Reihe fliegt, Index 1 gehört zur zweiten Reihe, und so weiter. Lies die Liste mit „nächste Eingabe“ und fliege den Plan, denn auf ihm liegen Sterne, die du alle brauchst. Die Rakete startet in Spur 3 von 7 Spuren. Die Liste hat 5 bis 7 Einträge.",
      concept: "Liste lesen und Eintrag für Eintrag auswerten",
      difficulty: 4,
      setups: setups(
        laneSetup([4, 5, 5, 4, 3, 3]),
        laneSetup([2, 1, 0, 0, 1]),
        laneSetup([3, 3, 4, 5, 6, 6, 5]),
      ),
      caseNames: ["Plan nach rechts und zurück", "Plan nach links", "Plan mit Pausen"],
      available: [
        ...flight,
        "lane",
        "read",
        "length",
        "item",
        "lists",
        "for",
        "set",
        "if", "logic",],
      starter: "plan = read()\n",
      solution:
        "plan = read()\nfor i in range(length(plan)):\n    if lane() < plan[i]:\n        steer_right()\n    else:\n        if lane() > plan[i]:\n            steer_left()\n        else:\n            fly()\n",
      hint: "In der Reihe mit Index i vergleichst du die Spur der Rakete mit dem Eintrag an Index i.",
      tips: [
        "Wie viele Reihen fliegt die Rakete, und woran erkennst du das an der Liste?",
        "Der „für“-Block läuft über die Indizes der Liste. „in Liste Index i“ liefert die Zielspur der Reihe.",
        "Ist die Spur der Rakete kleiner als der Eintrag, lenke nach rechts. Ist sie größer, nach links. Sonst fliege geradeaus.",
      ],
      check: {
        prompt: "Die Liste ist [4, 5, 5]. Welche Zielspur gehört zur dritten Reihe?",
        answer: "Spur 5, denn Index 2 ist der dritte Eintrag.",
        distractors: [
          "Spur 4, denn die dritte Reihe hat den Index 3.",
          "Spur 2, denn der Index nennt die Spur selbst.",
        ],
        explanation:
          "Die Indizes zählen ab 0: Index 0 ist der erste Eintrag, Index 1 der zweite und Index 2 der dritte, also Spur 5.",
        misconception: "Der Index einer Liste beginnt bei 1",
      },
      version: 2,
      requirements: { types: ["if"], authoredCases: true },
    },
    {
      id: "rakete-asteroidenkarte-liste",
      title: "Die Asteroidenkarte",
      subtitle: "Eine Liste sagt, wo es gefährlich wird",
      description:
        "Die Sensoren sind ausgefallen, deshalb funkt die Station eine Asteroidenkarte als Liste: Der Eintrag mit Index 0 nennt die Spur des Asteroiden in Reihe 1, Index 1 gehört zu Reihe 2 und so weiter. Lies die Liste mit „nächste Eingabe“. Weiche nach rechts aus, wenn der Asteroid in deiner Spur liegt, sonst fliege geradeaus.",
      concept: "Liste als Karte: Eintrag mit der eigenen Spur vergleichen",
      difficulty: 4,
      setups: setups(
        mapSetup(5, 0, [0, 3, 1, 3, 2, 3]),
        mapSetup(5, 0, [2, 0, 1, 1, 4, 2, 3]),
        mapSetup(5, 0, [4, 4, 4, 1, 2, 4]),
      ),
      caseNames: ["Karte mit vier Ausweichmanövern", "Karte mit fünf", "Karte ohne Gefahr"],
      available: [
        ...flight,
        "lane",
        "read",
        "length",
        "item",
        "lists",
        "for",
        "set",
        "if",
        "logic",
      ],
      starter: "karte = read()\n",
      solution:
        "karte = read()\nfor i in range(length(karte)):\n    if karte[i] == lane():\n        steer_right()\n    else:\n        fly()\n",
      hint: "Der Eintrag an Index i nennt die Spur der nächsten Reihe. Ist es deine Spur, musst du ausweichen.",
      tips: [
        "Welche Reihe gehört zum Eintrag mit Index 0, und in welcher Spur fliegt die Rakete dort?",
        "Vergleiche in jedem Durchlauf den Eintrag an Index i mit „Spur der Rakete“.",
        "Sind beide gleich, lenke nach rechts. Sonst fliege geradeaus. Der „für“-Block läuft über alle Indizes der Liste.",
      ],
      check: {
        prompt: "Die Liste beginnt mit 0, die Rakete fliegt in Spur 0. Was tut sie in Reihe 1?",
        answer: "Sie lenkt nach rechts, denn dort liegt ein Asteroid in ihrer Spur.",
        distractors: [
          "Sie fliegt geradeaus, denn Spur 0 ist die Startspur.",
          "Sie lenkt nach links, denn Spur 0 ist ganz links.",
        ],
        explanation:
          "Der erste Eintrag ist 0 und stimmt mit der Spur der Rakete überein. Der Asteroid liegt also voraus, und sie weicht nach rechts aus.",
        misconception: "Ein Eintrag der Liste hat nichts mit dem Flug zu tun",
      },
      version: 2,
      requirements: { types: ["if"], authoredCases: true },
    },
    {
      id: "rakete-lenkbilanz-liste",
      title: "Flugplan mit Bilanz",
      subtitle: "Eine Liste fliegen und die Lenkungen zählen",
      description:
        "Fliege den Flugplan und gib am Ende mit „gib … aus“ aus, wie oft die Rakete gelenkt hat. Der Plan kommt als Liste: 1 heißt nach rechts lenken, 2 nach links lenken, 0 geradeaus fliegen. Die Rakete startet in Spur 2 von 5 Spuren. Die Liste hat 6 bis 8 Einträge.",
      concept: "Liste auswerten und mit einer Variablen zählen",
      difficulty: 5,
      setups: setups(
        codeSetup([0, 1, 1, 0, 2, 0]),
        codeSetup([2, 2, 0, 1, 0, 0, 1]),
        codeSetup([0, 0, 0, 1, 0, 0, 0, 0]),
        codeSetup([1, 2, 1, 2, 1, 2, 0, 0]),
      ),
      caseNames: [
        "Drei Lenkungen",
        "Vier Lenkungen",
        "Eine Lenkung",
        "Sechs Lenkungen",
      ],
      available: [
        ...flight,
        "read",
        "write",
        "length",
        "item",
        "lists",
        "for",
        "set",
        "change",
        "if",
        "logic", "math",],
      starter: "plan = read()\nlenkungen = 0\n",
      solution:
        "plan = read()\nlenkungen = 0\nfor i in range(length(plan)):\n    if plan[i] == 1:\n        steer_right()\n        lenkungen += 1\n    else:\n        if plan[i] == 2:\n            steer_left()\n            lenkungen += 1\n        else:\n            fly()\nwrite(lenkungen)\n",
      hint: "Der Zähler wächst nur, wenn gelenkt wird, und wird erst nach der Schleife ausgegeben.",
      tips: [
        "Bei welchen Einträgen lenkt die Rakete, und bei welchem fliegt sie geradeaus?",
        "Merke dir die Zahl der Lenkungen in einer Variablen, die vor der Schleife bei 0 beginnt.",
        "Erhöhe den Zähler an beiden Stellen, an denen gelenkt wird. Gib ihn nach der Schleife einmal aus.",
      ],
      check: {
        prompt: "Die Liste ist [1, 0, 2]. Wie viele Lenkungen meldet das Programm?",
        answer: "2, denn nur die Einträge 1 und 2 lenken, die 0 fliegt geradeaus.",
        distractors: [
          "3, denn jeder Eintrag der Liste zählt als eine Lenkung.",
          "1, denn nach rechts und links wird zusammen nur einmal gezählt.",
        ],
        explanation:
          "Der Zähler steigt bei 1 (rechts) und bei 2 (links) um 1, bei 0 bleibt er stehen. Bei [1, 0, 2] zeigt er am Ende 2.",
        misconception: "Jeder Listeneintrag zählt als Lenkung",
      },
      version: 2,
      requirements: { types: ["write"], authoredCases: true },
    },
  ],
  "welt-rakete-ausweichen",
);

/**
 * Reihenfolge im Kurs: In den beiden Anwenden-Kapiteln folgen die Aufgaben den Gartenkapiteln,
 * die übrigen Kapitel bleiben, wie sie sind.
 */
export function raketeKursfolge(tasks: Task[]): Task[] {
  const kapitel = [...new Set(tasks.map((task) => task.chapterId))];
  // Halber Schritt: Die reine solange-Schleife kommt vor der mit Bedingung.
  const rang = (task: Task) =>
    (ANWENDEN_NACH[task.id] ?? 0) -
    (task.id === "rakete-geradeaus-solange" ? 0.5 : 0);
  return kapitel.flatMap((id) =>
    tasks
      .filter((task) => task.chapterId === id)
      .sort((a, b) => rang(a) - rang(b)),
  );
}

/**
 * Anwenden-Aufgaben der Rakete zu den Gartenkapiteln: nach Kapitel geordnet. Variable Welt haben
 * die Aufgaben, bei denen das Reagieren auf Unbekanntes das Lernziel ist (Sensoren, Eingaben).
 */
export const raketeAnwendenTasks: Task[] = [
  ...flugAnwenden,
  ...variable(ausweichenAnwenden, [
    "rakete-umfliegen-funktion",
    "rakete-spurwechsel-funktion",
    "rakete-wachsende-stufen",
    "rakete-jede-dritte-reihe",
    "rakete-bogen",
  ]),
];
