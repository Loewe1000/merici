import type { Program, Task } from "./engine.ts";
export type { Task } from "./engine.ts";

const move = (): Program[number] => ({ type: "move" });
const collect = (): Program[number] => ({ type: "collect" });

/** Original Nutrotto missions, with a deliberately gradual language toolbox. */
export const tasks: Task[] = [
  {
    id: "erste-schritte",
    title: "Hallo, Nutrotto!",
    subtitle: "Deine ersten Befehle",
    description:
      "Bringe Nutrotto zur Fahne. Sie ist zwei Felder vor {ihm}: Gib {ihm} genau so viele Befehle.",
    concept: "Befehlsfolgen",
    difficulty: 1,
    world: [
      "~~~~~~~",
      "~~~~~~~",
      "~~...~~",
      "~.....~",
      "~~...~~",
      "~~~~~~~",
      "~~~~~~~",
    ],
    start: { x: 1, z: 3, direction: 1 },
    goal: { x: 3, z: 3 },
    carrots: [],
    available: ["move"],
    hint: "Ein Vorwärts-Block bewegt Nutrotto ein Feld. Füge noch einen hinzu.",
    starter: [{ type: "move", id: "first-move" }],
    solution: [move(), move()],
    optimalSteps: 2,
  },
  {
    id: "um-die-kurve",
    title: "Immer der Nase nach",
    subtitle: "Gehen und drehen",
    description:
      "Folge dem Weg zur Fahne. Gehe bis zur Ecke, drehe dort nach links und gehe weiter.",
    concept: "Richtung und Reihenfolge",
    difficulty: 1,
    world: [
      "~~~~~~~",
      "~~~~.~~",
      "~~~~.~~",
      "~~~~.~~",
      "~....~~",
      "~~~~~~~",
      "~~~~~~~",
    ],
    start: { x: 1, z: 4, direction: 1 },
    goal: { x: 4, z: 1 },
    carrots: [],
    available: ["move", "left", "right"],
    hint: "Dreimal vorwärts, nach links drehen, dreimal vorwärts.",
    starter: [],
    solution: [
      move(),
      move(),
      move(),
      { type: "left" },
      move(),
      move(),
      move(),
    ],
    optimalSteps: 7,
  },
  {
    id: "karotten-picknick",
    title: "Zeit für ein Picknick",
    subtitle: "Karotten einsammeln",
    description:
      "Sammle beide Karotten auf dem Weg und gehe zur Fahne. Sammle eine Karotte von dem Feld aus, vor dem sie liegt.",
    concept: "Aktionen gezielt ausführen",
    difficulty: 2,
    world: [
      "~~~~~~~",
      "~~~~~~~",
      "~~~~~~~",
      "~.....~",
      "~~~~~~~",
      "~~~~~~~",
      "~~~~~~~",
    ],
    start: { x: 1, z: 3, direction: 1 },
    goal: { x: 5, z: 3 },
    carrots: [
      { x: 2, z: 3 },
      { x: 4, z: 3 },
    ],
    available: ["move", "left", "right", "collect"],
    hint: "Stelle Nutrotto vor die Karotte und sammle, dann geh weiter.",
    starter: [],
    solution: [collect(), move(), move(), collect(), move(), move()],
    optimalSteps: 6,
  },
  {
    id: "immer-wieder",
    title: "Vier Karotten im Takt",
    subtitle: "Wiederholungen entdecken",
    description:
      "Sammle vier Karotten und gehe zur Fahne. Nutze höchstens vier Blöcke.",
    concept: "Wiederholung mit fester Anzahl",
    difficulty: 2,
    world: [
      "~~~~~~~",
      "~~~~~~~",
      "~~~~~~~",
      "~.....~",
      "~~~~~~~",
      "~~~~~~~",
      "~~~~~~~",
    ],
    start: { x: 1, z: 3, direction: 1 },
    goal: { x: 5, z: 3 },
    carrots: [2, 3, 4, 5].map((x) => ({ x, z: 3 })),
    available: ["move", "left", "right", "collect", "repeat"],
    hint: "Zähle die Karotten: Diese Zahl gehört in den Wiederholungsblock. Was muss in jedem Durchlauf geschehen?",
    starter: [],
    solution: [{ type: "repeat", count: 4, body: [collect(), move()] }],
    optimalSteps: 8,
    maxBlocks: 4,
  },
  {
    id: "sicherer-weg",
    title: "Ein kluger Umweg",
    subtitle: "Bedingungen prüfen",
    description:
      "Gehe zur Fahne. Prüfe den Weg: Ist er blockiert, drehe nach links.",
    concept: "Wenn … dann … sonst",
    difficulty: 3,
    world: [
      "~~~~~~~",
      "~####.~",
      "~####.~",
      "~####.~",
      "~####.~",
      "~.....~",
      "~~~~~~~",
    ],
    start: { x: 1, z: 5, direction: 1 },
    goal: { x: 5, z: 1 },
    carrots: [],
    available: ["move", "left", "right", "collect", "repeat", "if"],
    hint: "Wiederhole achtmal: Weg frei → vorwärts. Sonst → links drehen, vorwärts.",
    starter: [],
    solution: [
      {
        type: "repeat",
        count: 8,
        body: [
          {
            type: "if",
            condition: "path",
            then: [move()],
            otherwise: [{ type: "left" }, move()],
          },
        ],
      },
    ],
    optimalSteps: 9,
  },
  {
    id: "bis-zum-ziel",
    title: "Nach Hause, Nutrotto!",
    subtitle: "Wiederholen bis zum Ziel",
    description:
      "Sammle alle Karotten und gehe zur Fahne. Nutze höchstens sieben Blöcke.",
    concept: "Schleifen mit Bedingung",
    difficulty: 3,
    world: [
      "~~~~~~~",
      "~.####~",
      "~.####~",
      "~.####~",
      "~.####~",
      "~.....~",
      "~~~~~~~",
    ],
    start: { x: 5, z: 5, direction: 3 },
    goal: { x: 1, z: 1 },
    carrots: [
      { x: 3, z: 5 },
      { x: 1, z: 3 },
    ],
    available: ["move", "left", "right", "collect", "repeat", "if", "while", "senseAhead"],
    hint: "Solange nicht am Ziel: Ist vorne eine Karotte, sammle sie. Weg frei → vorwärts, sonst rechts drehen.",
    starter: [],
    solution: [
      {
        type: "while",
        condition: "goal",
        negate: true,
        body: [
          {
            type: "if",
            condition: "path",
            then: [
              {
                type: "if",
                condition: "carrot",
                then: [collect()],
                otherwise: [],
              },
              move(),
            ],
            otherwise: [{ type: "right" }],
          },
        ],
      },
    ],
    optimalSteps: 11,
    maxBlocks: 7,
  },
];

export const TASKS = tasks;
export function getTask(id: string): Task | undefined {
  return tasks.find((task) => task.id === id);
}
