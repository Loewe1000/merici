import type {
  BinaryOperator,
  Builtin,
  ConceptCheck,
  Expression,
  Program,
  Requirements,
  Task,
  Value,
  WorldCase,
} from "./engine.ts";
import { expandedTasks } from "./courseExpansion.ts";
import { accumulateToolboxes, blocksUsed } from "./toolboxFocus.ts";
import { ANWENDEN_NACH } from "./anwendenMapping.ts";
import { GARTEN_ARCHIV, GARTEN_KNOBEL, KNOBEL_IDS } from "./gardenArchive.ts";
import { istAnwenden } from "./areas.ts";
import { nutriaTasks } from "./nutriaWerkstatt.ts";
import { dunkelTasks, gartenArchivTasks, kursLevel, kursLevelIds, kursTasks } from "./gardenNutria/index.ts";
import { ALT_GARTEN_VARIABLE_IDS } from "./gardenNutria/gartenKursIds.ts";
import { buildCheck } from "./gardenQuestions.ts";
import { ANWENDEN_ARCHIV_IDS } from "./universes/anwendenArchiv.ts";
import { archivTasks } from "./universes/archivTasks.ts";
import { kodierTasks } from "./universes/kodierTasks.ts";
import { automatTasks } from "./universes/automatTasks.ts";
import { hausTasks } from "./universes/hausTasks.ts";
import { kuecheTasks } from "./universes/kuecheTasks.ts";
import { kitzTasks } from "./universes/kitzTasks.ts";
import { treibgutTasks } from "./universes/treibgutTasks.ts";
import { netzTasks } from "./universes/netzTasks.ts";
import { kiTasks } from "./universes/kiTasks.ts";
import { lagerTasks } from "./universes/lagerTasks.ts";
import { pixelTasks } from "./universes/pixelTasks.ts";
import { musikTasks } from "./universes/musikTasks.ts";
import { raketeTasks } from "./universes/raketeTasks.ts";
import { raketeAnwendenTasks, raketeKursfolge } from "./universes/raketeTasksAnwenden.ts";
import { turtleTasks } from "./universes/turtleTasks.ts";
import { turtleAnwendenTasks } from "./universes/turtleTasksAnwenden.ts";
import { tasks as originalTasks } from "./courseLegacy.ts";
import { referenceActionCounts } from "./courseMetrics.ts";
import { commandsOf, walkCase, walkSolution } from "./gardenRounds.ts";
import { variableGardenLevels } from "./gardenGenerators.ts";
import {
  collect,
  build,
  interact,
  bridgeCase,
  switchCase,
  expeditionCase,
  harvest,
  left,
  move,
  moves,
  repeat,
  right,
  routeCase,
  rowBody,
  rowRoute,
  sourceBlocks,
  sourceIds,
  straight,
  toOwnTile,
} from "./courseMaps.ts";
export type { Task } from "./engine.ts";
export const legacyTasks = originalTasks;

const v = (name: string): Expression => ({ kind: "var", name });
const b = (
  op: BinaryOperator,
  left: Expression,
  right: Expression,
): Expression => ({ kind: "binary", op, left, right });
const fn = (name: Builtin, ...args: Expression[]): Expression => ({
  kind: "builtin",
  name,
  args,
});
const s = (
  sensor: "path" | "carrot" | "goal" | "water" | "switch",
): Expression => ({
  kind: "sensor",
  sensor,
});
const set = (name: string, value: Expression): Program[number] => ({
  type: "set",
  name,
  value,
});
const change = (name: string, value: Expression = 1): Program[number] => ({
  type: "change",
  name,
  value,
});
const rep = (count: Expression, body: Program): Program[number] => ({
  type: "repeat",
  count,
  body,
});
const choose = (
  condition: Expression | "path" | "carrot" | "goal" | "water" | "switch",
  then: Program,
  otherwise: Program = [],
): Program[number] => ({ type: "if", condition, then, otherwise });
const loop = (
  condition: Expression | "path" | "carrot" | "goal" | "water" | "switch",
  body: Program,
  negate = false,
): Program[number] => ({
  type: "while",
  condition,
  body,
  ...(negate ? { negate } : {}),
});
const forEach = (
  name: string,
  start: Expression,
  end: Expression,
  body: Program,
): Program[number] => ({ type: "for", name, start, end, body });
const write = (value: Expression): Program[number] => ({
  type: "write",
  value,
});
const define = (
  name: string,
  params: string[],
  body: Program,
): Program[number] => ({ type: "define", name, params, body });
const call = (name: string, ...args: Expression[]): Program[number] => ({
  type: "call",
  name,
  args,
});
const append = (name: string, value: Expression): Program[number] => ({
  type: "append",
  name,
  value,
});
const put = (
  name: string,
  index: Expression,
  value: Expression,
): Program[number] => ({ type: "setItem", name, index, value });
const languageAt = (chapter: number): string[] => [
  "move",
  "left",
  "right",
  "collect",
  ...(chapter >= 4 ? ["repeat"] : []),
  ...(chapter >= 6 ? ["if", "senseHere"] : []),
  ...(chapter >= 7 ? ["while"] : []),
  ...(chapter >= 8 ? ["set", "change", "math", "logic", "write"] : []),
  ...(chapter >= 9 ? ["for"] : []),
  ...(chapter >= 10 ? ["define", "call"] : []),
  ...(chapter >= 11 ? ["read", "number", "textPart", "collected"] : []),
  ...(chapter >= 12 ? ["lists", "append", "setItem", "length", "item"] : []),
];
interface Mission {
  id: string;
  title: string;
  chapter: number;
  slot: number;
  description: string;
  concept: string;
  cases: WorldCase[];
  solution: Program;
  starter?: Program;
  available?: string[];
  /** Blöcke, die bewusst als Ablenker im Vorrat bleiben (höchstens zwei). */
  distractors?: string[];
  tips: [string, string, string];
  check: ConceptCheck;
  requirements?: Requirements;
  maxBlocks?: number;
  rubric?: string[];
  optimalSteps?: number;
  /** Version 2 ersetzt den Lernschritt; alter Fortschritt zählt dann nicht mehr. */
  version?: number;
}
function mission(m: Mission): Task {
  const cases = m.cases.map((world, i) => ({
      ...world,
      id: `${m.id}-welt-${i + 1}`,
    })),
    first = cases[0];
  return {
    id: m.id,
    title: m.title,
    subtitle: m.concept,
    description: m.description,
    concept: m.concept,
    difficulty: Math.min(3, 1 + Math.floor((m.chapter - 1) / 4)),
    world: first.world,
    start: first.start,
    goal: first.goal,
    carrots: first.carrots,
    bridges: first.bridges,
    switches: first.switches,
    stations: first.stations,
    inputs: first.inputs,
    initialVariables: first.initialVariables,
    expected: first.expected,
    available: m.available ?? languageAt(m.chapter),
    ...(m.distractors ? { distractors: m.distractors } : {}),
    hint: "",
    tips: m.tips,
    starter: sourceIds(toOwnTile(m.starter ?? []), `${m.id}:starter`),
    solution: sourceIds(toOwnTile(m.solution), `${m.id}:solution`),
    optimalSteps: m.optimalSteps ?? referenceActionCounts[m.id],
    chapterId: `kapitel-${m.chapter}`,
    role: m.slot <= 3 ? "core" : m.slot === 4 ? "transfer" : "challenge",
    version: m.version ?? 1,
    cases,
    check: m.check,
    requirements: m.requirements,
    ...(m.maxBlocks === undefined ? {} : { maxBlocks: m.maxBlocks }),
    ...(m.rubric ? { rubric: m.rubric } : {}),
  };
}
function existing(
  id: string,
  chapter: number,
  slot: number,
  tips: Mission["tips"],
  question: ConceptCheck,
): Task {
  const old = originalTasks.find((task) => task.id === id)!;
  return {
    ...old,
    chapterId: `kapitel-${chapter}`,
    role: slot <= 3 ? "core" : "transfer",
    version: 1,
    tips,
    check: question,
    cases: [
      {
        id: `${id}-welt-1`,
        name: "Originalwelt",
        world: old.world,
        start: old.start,
        goal: old.goal,
        carrots: old.carrots,
        expected: { position: old.goal, collected: "all" },
      },
    ],
  };
}
function withRequirements(task: Task, extra: Requirements): Task {
  return { ...task, requirements: { ...task.requirements, ...extra } };
}
const corner: Program = [move(), left(), move()];
const staircase: Program = [...moves(2), left(), move(), right()];
const guardedStep: Program = [choose("carrot", [collect()]), move()];
const countedHarvest: Program = [
  set("anzahl", 0),
  loop("goal", [choose("carrot", [collect(), change("anzahl")]), move()], true),
];
const dataCase = (name: string, input: number[], output: Value[]): WorldCase =>
  routeCase(
    name,
    input.length
      ? rowRoute(
          Math.max(2, ...input),
          input.length,
          Array.from({ length: input.length }, () => []),
        )
      : [],
    {
      inputs: [input],
      flagAtStart: true,
      expected: { position: "start", collected: 0, output },
    },
  );

export const tasks: Task[] = [
  existing(
    "erste-schritte",
    1,
    1,
    [
      "Sieh dir an, auf welchem Feld Nutrotto jetzt steht und wo die Fahne ist.",
      "Ein Block bewirkt einen Schritt.",
      "Verbinde einen weiteren Vorwärts-Block unter dem ersten.",
    ],
    buildCheck("erste-schritte"),
  ),
  mission({
    id: "einzelschritte",
    title: "Schritt für Schritt",
    chapter: 1,
    slot: 2,
    version: 2,
    concept: "Vorhersagen und prüfen",
    description:
      "Bringe Nutrotto zur Fahne. Sage zuerst voraus, wo {er} nach vorwärts, links, vorwärts steht. Prüfe deine Vorhersage im Einzelschritt und ergänze, was bis zur Fahne fehlt.",
    cases: [
      routeCase("Eine Ecke mit Auslauf", [move(), left(), move(), move()]),
    ],
    available: ["move", "left"],
    starter: [move(), left(), move()],
    solution: [move(), left(), move(), move()],
    tips: [
      "Zeichne dir nach jedem Befehl einen Pfeil für Nutrottos Blickrichtung auf.",
      "Führe den Plan im Einzelschritt aus und vergleiche jeden Schritt mit deiner Vorhersage.",
      "Schau im Einzelschritt, wo Nutrotto nach dem Starter-Plan steht und wohin {er} blickt: Dort beginnt der Rest des Wegs.",
    ],
    check: buildCheck("einzelschritte"),
  }),
  mission({
    id: "reihenfolge-zaehlt",
    title: "Die Reihenfolge zählt",
    chapter: 1,
    slot: 3,
    concept: "Befehle ordnen",
    description:
      "Erreiche die Fahne. Verwende genau zwei Vorwärts-Befehle und eine Linksdrehung. Ordne die bereitliegenden Blöcke.",
    cases: [routeCase("Kleine Ecke", corner)],
    available: ["move", "left"],
    starter: [left(), move(), move()],
    solution: corner,
    requirements: { commands: { move: 2, left: 1 } },
    tips: [
      "Nutrotto schaut am Start nach rechts.",
      "Eine Drehung bewegt Nutrotto nicht auf ein anderes Feld.",
      "Gehe erst zur Ecke. Drehe dort und gehe dann weiter.",
    ],
    check: buildCheck("reihenfolge-zaehlt"),
  }),
  mission({
    id: "anderer-start",
    version: 2,
    title: "Ein Plan, neuer Start",
    chapter: 1,
    slot: 4,
    concept: "Relative Bewegung",
    description:
      "Erreiche die Fahne. Bei jeder neuen Runde liegt der Start woanders und die Wegstücke sind anders lang. Plane den Weg aus Nutrottos Sicht: gerade Stücke und eine Drehung.",
    cases: [
      walkCase("Oben am Ufer", "FFLF"),
      walkCase("Weiter im Inland", "FFLF", { padding: 3 }),
    ],
    available: ["move", "left"],
    starter: [move()],
    solution: walkSolution("FFLF"),
    tips: [
      "Betrachte die Ecke relativ zu Nutrottos Blickrichtung. Mit Neue Welt kannst du einen weiteren Start ausprobieren.",
      "Vergleiche zwei Welten: Was ist in beiden gleich, was ist anders?",
      "Die Form bleibt gleich: gerades Stück, Drehung, gerades Stück. Nur die Längen der Stücke ändern sich.",
    ],
    check: buildCheck("anderer-start"),
  }),
  mission({
    id: "knapper-vorrat",
    title: "Nur sechs Befehle",
    chapter: 1,
    slot: 5,
    concept: "Mit festem Vorrat planen",
    description:
      "Erreiche die Fahne mit genau vier Vorwärts-Befehlen, einer Rechts- und einer Linksdrehung.",
    cases: [
      routeCase("Versetzter Steg", [
        ...moves(2),
        right(),
        move(),
        left(),
        move(),
      ]),
    ],
    available: ["move", "left", "right"],
    solution: [...moves(2), right(), move(), left(), move()],
    requirements: { commands: { move: 4, left: 1, right: 1 } },
    tips: [
      "Zähle getrennt: Welche Befehle bewegen Nutrotto, welche drehen {ihn} nur?",
      "Zeichne den Weg in drei geraden Abschnitten nach.",
      "Die erste Ecke liegt nach zwei Schritten.",
    ],
    check: buildCheck("knapper-vorrat"),
  }),
  existing(
    "um-die-kurve",
    2,
    1,
    [
      "Achte auf Nutrottos Blickrichtung an der Ecke.",
      "Von wo aus gesehen ist links gemeint: von Nutrotto oder vom Bildschirm?",
      "Gehe bis zur Ecke, drehe links und plane den zweiten geraden Abschnitt.",
    ],
    buildCheck("um-die-kurve"),
  ),
  existing(
    "karotten-picknick",
    2,
    2,
    [
      "Wo muss Nutrotto stehen, wenn {er} sammelt: auf, neben oder vor der Karotte?",
      "Sammeln und Gehen sind getrennte Aktionen.",
      "Prüfe vor jedem Sammel-Block, ob Nutrotto schon auf dem Feld mit der Karotte steht.",
    ],
    buildCheck("karotten-picknick"),
  ),
  mission({
    id: "zwei-ecken",
    title: "Um zwei Ecken",
    chapter: 2,
    slot: 3,
    concept: "Blickrichtung verfolgen",
    description:
      "Folge dem Weg über beide Ecken bis zur Fahne. Plane nach jeder Drehung aus Nutrottos neuer Blickrichtung.",
    cases: [
      routeCase("Über den Bach", [
        ...moves(2),
        left(),
        ...moves(2),
        right(),
        ...moves(2),
      ]),
    ],
    solution: [...moves(2), left(), ...moves(2), right(), ...moves(2)],
    starter: [move()],
    tips: [
      "Es gibt drei gerade Wegstücke.",
      "Nach der ersten Drehung schaut Nutrotto nach oben.",
      "Die zweite Ecke braucht die entgegengesetzte Drehung.",
    ],
    check: buildCheck("zwei-ecken"),
  }),
  mission({
    id: "rundweg",
    title: "Picknickrunde",
    chapter: 2,
    slot: 4,
    concept: "Ernten auf einem Rundweg",
    description:
      "Sammle alle Karotten auf dem Ring. Kehre danach zur Fahne am Start zurück. Schleifen brauchst du hier noch nicht.",
    cases: [
      routeCase(
        "Rund um den Teich",
        [
          collect(),
          ...moves(3),
          right(),
          move(),
          collect(),
          ...moves(2),
          right(),
          collect(),
          ...moves(3),
          right(),
          move(),
          collect(),
          ...moves(2),
          right(),
        ],
        { flagAtStart: true },
      ),
    ],
    solution: [
      collect(),
      ...moves(3),
      right(),
      move(),
      collect(),
      ...moves(2),
      right(),
      collect(),
      ...moves(3),
      right(),
      move(),
      collect(),
      ...moves(2),
      right(),
    ],
    tips: [
      "Was ist beim Start schon erledigt, und was noch nicht?",
      "Plane Seite für Seite und sammle jeweils auf dem Feld der Karotte.",
      "Nach vier Rechtsdrehungen schaut Nutrotto wieder wie am Anfang.",
    ],
    check: buildCheck("rundweg"),
  }),
  mission({
    id: "fehler-im-plan",
    title: "Eine falsche Drehung",
    chapter: 2,
    slot: 5,
    concept: "Gezielt reparieren",
    description:
      "Im bereitliegenden Plan ist genau eine Drehung falsch. Ändere höchstens einen Befehl und erreiche die Fahne.",
    cases: [
      routeCase("Der falsche Abzweig", [
        ...moves(2),
        left(),
        ...moves(2),
        right(),
        move(),
      ]),
    ],
    starter: [...moves(2), right(), ...moves(2), right(), move()],
    solution: [...moves(2), left(), ...moves(2), right(), move()],
    requirements: { editLimit: 1 },
    tips: [
      "Führe den Plan schrittweise bis zur ersten Ecke aus.",
      "Wo ist Nutrottos Richtung zum ersten Mal anders als auf dem sichtbaren Weg?",
      "Vergleiche den ersten Drehbefehl mit dem sichtbaren Weg.",
    ],
    check: buildCheck("fehler-im-plan"),
  }),
  mission({
    id: "plan-vor-dem-start",
    title: "Erst planen",
    chapter: 3,
    slot: 1,
    concept: "Eine Beschreibung übersetzen",
    description:
      "Nutrottos Plan: zwei Felder geradeaus, links drehen, ein Feld gehen, rechts drehen, zwei Felder gehen. Übersetze ihn in Befehle.",
    cases: [
      routeCase("Zum Aussichtspunkt", [
        ...moves(2),
        left(),
        move(),
        right(),
        ...moves(2),
      ]),
    ],
    solution: [...moves(2), left(), move(), right(), ...moves(2)],
    tips: [
      "Jeder Teil der Beschreibung hat eine feste Reihenfolge.",
      "Schritte und Drehungen brauchen verschiedene Befehle.",
      "Der erste Abschnitt benötigt zwei Vorwärts-Befehle.",
    ],
    check: buildCheck("plan-vor-dem-start"),
  }),
  mission({
    id: "erste-fehlerstelle",
    title: "Der erste falsche Befehl",
    chapter: 3,
    slot: 2,
    concept: "Ursache vor Folge",
    description:
      "Im Plan steht: vorwärts, links, vorwärts, vorwärts. Wähle im Check den ersten falschen Befehl. Repariere den Plan für den sichtbaren Weg.",
    cases: [routeCase("Zu früh abgebogen", [...moves(2), left(), move()])],
    starter: [move(), left(), move(), move()],
    solution: [...moves(2), left(), move()],
    tips: [
      "Vergleiche nach jedem Befehl den Zustand mit deinem Plan.",
      "Die falsche Richtung entsteht vor dem Schritt ins Wasser.",
      "Die Ecke liegt zwei Felder vom Start entfernt.",
    ],
    check: buildCheck("erste-fehlerstelle"),
  }),
  mission({
    id: "zwei-programme",
    title: "Richtig oder kurz?",
    chapter: 3,
    slot: 3,
    concept: "Korrektheit und Kürze trennen",
    description:
      "Plan A: der Weg zur Fahne, so kurz wie möglich. Plan B: erst viermal rechts drehen, dann derselbe Weg. Im Editor steht Plan B. Probiere ihn aus, kürze ihn dann zu Plan A und beantworte den Check.",
    cases: [walkCase("Zwei Pläne", "FFLFF")],
    starter: commandsOf("RRRRFFLFF"),
    solution: walkSolution("FFLFF"),
    distractors: ["right"],
    tips: [
      "Vier Rechtsdrehungen ergeben eine ganze Drehung.",
      "Vergleiche Endzustand und Befehlszahl getrennt.",
      "Prüfe für beide Pläne: Steht Nutrotto am Ende auf der Fahne, und wie viele Befehle sind es?",
    ],
    check: buildCheck("zwei-programme"),
  }),
  mission({
    id: "ein-plan-drei-welten",
    title: "Neues Ufer, gleicher Plan",
    chapter: 3,
    slot: 4,
    concept: "Systematisch testen",
    description:
      "Erreiche die Fahne in deiner Runde. Vergleiche die Wegstücke relativ zu Nutrotto. Mit Neue Welt bekommst du ein anderes Ufer: Ein Plan, der eine Runde löst, muss nicht jede lösen.",
    cases: [
      walkCase("Am Bootshaus", "FFLFR"),
      walkCase("Am Steg", "FFLFR", { padding: 2 }),
      walkCase("Am Garten", "FFLFR", { padding: 3 }),
    ],
    solution: walkSolution("FFLFR"),
    tips: [
      "Ein Start prüft deine aktuelle Welt. Neue Welt erzeugt eine weitere Runde mit anderen Wegstücken.",
      "In einer neuen Runde können Länge und Reihenfolge der Wegstücke anders sein.",
      "Notiere Schritte und Drehungen, keine Bildschirmpositionen.",
    ],
    check: buildCheck("ein-plan-drei-welten"),
  }),
  mission({
    id: "gegenbeispiel",
    title: "Die Welt, die widerspricht",
    chapter: 3,
    slot: 5,
    concept: "Ein Gegenbeispiel erkennen",
    description:
      "Der Plan geht dreimal vorwärts. In A und B steht die Fahne nach drei Schritten, in C nach zwei. Wähle das Gegenbeispiel im Check und repariere den Plan für Welt C.",
    cases: [
      (() => {
        const world = straight("Welt C · Fahne nach zwei Schritten", 3);
        world.goal = { x: world.start.x + 2, z: world.start.z };
        world.expected = { position: world.goal, collected: "all" };
        return world;
      })(),
    ],
    starter: moves(3),
    solution: moves(2),
    tips: [
      "Weiterlaufen nach der Fahne wird nicht automatisch verhindert.",
      "Ein Gegenbeispiel zeigt eine konkrete Verletzung des Ziels.",
      "Für Welt C muss der Plan nach dem zweiten Schritt enden.",
    ],
    check: buildCheck("gegenbeispiel"),
  }),
  existing(
    "immer-wieder",
    4,
    1,
    [
      "Die gleiche Sammel-Schritt-Gruppe kommt mehrfach vor.",
      "Welche Befehle müssen in jedem Durchlauf stattfinden?",
      "Im Rumpf kommt der Schritt vor dem Sammeln.",
    ],
    buildCheck("immer-wieder"),
  ),
  mission({
    id: "langer-steg",
    title: "Ein langer Steg",
    chapter: 4,
    slot: 2,
    concept: "Gleiche Schritte wiederholen",
    description:
      "Erreiche die Fahne am Ende des sieben Felder langen Stegs. Nutze eine feste Wiederholung für die Schritte.",
    cases: [straight("Sieben Schritte", 7)],
    starter: [repeat(1, [])],
    solution: [repeat(7, [move()])],
    requirements: { types: ["repeat"], maxBlocks: 3 },
    tips: [
      "Zähle die Schritte vom Start bis zur Fahne.",
      "Der Vorwärts-Befehl gehört in den Schleifenrumpf.",
      "Die Zahl am Wiederholungsblock gibt die Anzahl ganzer Durchläufe an.",
    ],
    check: buildCheck("langer-steg"),
  }),
  mission({
    id: "zick-zack",
    title: "Im Zickzack",
    chapter: 4,
    slot: 3,
    concept: "Ein Wegstück als Rumpf",
    description:
      "Der Weg besteht aus drei gleichen Stücken: zwei Schritte, links, ein Schritt, rechts. Erreiche die Fahne mit einer festen Wiederholung.",
    cases: [routeCase("Drei gleiche Ecken", [repeat(3, staircase)])],
    starter: [repeat(3, [move()])],
    solution: [repeat(3, staircase)],
    requirements: { types: ["repeat"], maxBlocks: 8 },
    tips: [
      "Vergleiche Anfang und Ende eines einzelnen Wegstücks.",
      "Wohin schaut Nutrotto am Ende des Stücks, und wohin muss {er} am Anfang des nächsten schauen?",
      "Die Rechtsdrehung gehört noch zum wiederkehrenden Stück.",
    ],
    check: buildCheck("zick-zack"),
  }),
  mission({
    id: "patrouille",
    title: "Eine Runde Wache",
    chapter: 4,
    slot: 4,
    concept: "Endzustand und Route",
    description:
      "Laufe einmal um den quadratischen Platz und kehre zur Fahne zurück. Besuche jedes Feld des Rings, nutze eine feste Wiederholung und höchstens 16 Aktionen.",
    cases: [
      routeCase("Vier Seiten", [repeat(4, [...moves(3), right()])], {
        flagAtStart: true,
        visit: true,
        expected: { direction: 1 },
      }),
    ],
    starter: [repeat(4, [])],
    solution: [repeat(4, [...moves(3), right()])],
    requirements: { types: ["repeat"], maxActions: 16, maxBlocks: 7 },
    tips: [
      "Die Fahne steht am Start, aber alle Ringfelder gehören zum Auftrag.",
      "Jede der vier Seiten besteht aus Schritten und einer Drehung.",
      "Nach vier Seiten sollen Position und Blickrichtung wieder stimmen.",
    ],
    check: buildCheck("patrouille"),
  }),
  mission({
    id: "code-verkuerzen",
    title: "Den Plan kürzen",
    chapter: 4,
    slot: 5,
    concept: "Quellblöcke und Laufaktionen",
    description:
      "Erhalte das Ergebnis des langen Plans: fünf Karotten sammeln und zur Fahne gehen. Fasse ihn mit einer Wiederholung auf höchstens vier Befehlsblöcke zusammen.",
    cases: [
      routeCase("Fünf Erntepausen", [repeat(5, [collect(), move(), move()])]),
    ],
    starter: Array.from({ length: 5 }, () => [
      collect(),
      move(),
      move(),
    ]).flat(),
    solution: [repeat(5, [collect(), move(), move()])],
    maxBlocks: 4,
    requirements: { types: ["repeat"] },
    tips: [
      "Markiere die Gruppe, die fünfmal vorkommt.",
      "Zähle getrennt: geschriebene Blöcke und ausgeführte Aktionen.",
      "Die Gruppe besteht aus zwei Schritten und einmal Sammeln.",
    ],
    check: buildCheck("code-verkuerzen"),
  }),
  mission({
    id: "beet-reihen",
    title: "Reihe für Reihe",
    chapter: 5,
    slot: 1,
    concept: "Schleife in einer Schleife",
    description:
      "Ernte drei Reihen mit jeweils vier Karotten und erreiche die Fahne. Nutze eine äußere Reihen-Schleife und darin eine innere Sammel-Schritt-Schleife. Kehre nach jeder Reihe über den Rückweg zum nächsten Reihenstart zurück.",
    cases: [routeCase("Drei Viererreihen", rowRoute(4, 3))],
    starter: [repeat(3, [repeat(4, [])])],
    solution: [repeat(3, rowBody(4))],
    requirements: { nested: true, types: ["repeat"] },
    tips: [
      "Die Ernte einer Reihe beginnt immer links und läuft nach rechts.",
      "Die innere Schleife erntet eine Reihe; die äußere wiederholt die ganze Reihe mit Übergang.",
      "Nach der Ernte: rechts, Schritt, rechts, zurück über den Rückweg; dann links, Schritt, links.",
    ],
    check: buildCheck("beet-reihen"),
  }),
  mission({
    id: "quadrat-reihe",
    title: "Zwei kleine Rundgänge",
    chapter: 5,
    slot: 2,
    concept: "Wegmodule verschachteln",
    description:
      "Laufe um jedes der zwei Quadrate mit Seitenlänge zwei. Gehe danach jeweils drei Felder zum nächsten Start. Besuche alle Wegfelder und erreiche die Fahne. Nutze verschachtelte Wiederholungen.",
    cases: [
      routeCase(
        "Quadrate am Ufer",
        [repeat(2, [repeat(4, [move(), move(), right()]), ...moves(3)])],
        { visit: true },
      ),
    ],
    starter: [repeat(2, [])],
    solution: [repeat(2, [repeat(4, [move(), move(), right()]), ...moves(3)])],
    requirements: { nested: true },
    tips: [
      "Eine Quadratrunde bringt Nutrotto zu ihrem eigenen Start zurück.",
      "Innen werden die vier Seiten wiederholt, außen die zwei Quadrate.",
      "Der Übergang zum nächsten Quadrat gehört zur äußeren Wiederholung.",
    ],
    check: buildCheck("quadrat-reihe"),
  }),
  mission({
    id: "innen-und-aussen",
    title: "Zwei Zahlen vertauscht",
    chapter: 5,
    slot: 3,
    concept: "Innen und außen unterscheiden",
    description:
      "Der Starter vertauscht die Reihenanzahl und die Zahl der Karotten pro Reihe. Korrigiere die beiden Wiederholungszahlen: drei Reihen, je vier Karotten. Ernte alles und erreiche die Fahne.",
    cases: [routeCase("Drei Reihen, vier Karotten", rowRoute(4, 3))],
    starter: [repeat(4, rowBody(3))],
    solution: [repeat(3, rowBody(4))],
    requirements: { nested: true },
    tips: [
      "Außen wird die Zahl der Reihen festgelegt.",
      "Innen muss sowohl der Hinweg als auch der Rückweg zur Reihenbreite passen.",
      "Die breite Zahl gehört zu den beiden inneren Schleifen, die andere nach außen.",
    ],
    check: buildCheck("innen-und-aussen"),
  }),
  mission({
    id: "gartenraster",
    title: "Der große Garten",
    chapter: 5,
    slot: 4,
    concept: "Einen Reihenplan übertragen",
    description:
      "Ernte drei Reihen mit je fünf Karotten. Nutze den wiederkehrenden Reihenplan, einschließlich Rückweg und Übergang, und erreiche die Fahne.",
    cases: [routeCase("Drei Fünferreihen", rowRoute(5, 3))],
    starter: [repeat(3, [])],
    solution: [repeat(3, rowBody(5))],
    requirements: { types: ["repeat"], nested: true, maxBlocks: 14 },
    tips: [
      "Vergleiche diese Reihen mit der ersten Rasteraufgabe.",
      "Ein anderer Umfang verändert die Zahlen, nicht das Grundmuster.",
      "Fünf Sammel-Schritt-Gruppen gehören in jede Reihe.",
    ],
    check: buildCheck("gartenraster"),
  }),
  mission({
    id: "raster-kompakt",
    title: "Ernten und heimkehren",
    chapter: 5,
    slot: 5,
    concept: "Rückkehr mit Richtung",
    description:
      "Ernte die drei Viererreihen. Kehre danach zum Start zurück und schaue wieder in die Startrichtung. Nutze verschachtelte Wiederholungen und höchstens 16 Befehlsblöcke.",
    cases: [
      routeCase(
        "Hin und zurück",
        [repeat(3, rowBody(4)), left(), repeat(6, [move()]), right()],
        { flagAtStart: true, expected: { position: "start", direction: 1 } },
      ),
    ],
    solution: [repeat(3, rowBody(4)), left(), repeat(6, [move()]), right()],
    maxBlocks: sourceBlocks([
      repeat(3, rowBody(4)),
      left(),
      repeat(6, [move()]),
      right(),
    ]),
    requirements: { nested: true },
    tips: [
      "Nach der letzten Reihenrunde steht Nutrotto sechs Felder quer zu den Reihen vom Start entfernt.",
      "Plane den Rückweg getrennt von der Ernte.",
      "Nach dem Rückweg muss eine Drehung die ursprüngliche Blickrichtung herstellen.",
    ],
    check: buildCheck("raster-kompakt"),
  }),
  mission({
    id: "nur-wenn-vorhanden",
    title: "Erst schauen, dann sammeln",
    chapter: 6,
    slot: 1,
    concept: "Karottensensor",
    description:
      "Sammle auf dem fünf Felder langen Weg alle Karotten und erreiche die Fahne. Prüfe nach jedem Schritt mit einer Wenn-Bedingung, ob hier eine Karotte liegt.",
    cases: [
      straight("Karotten auf 1, 3 und 5", 5, [1, 3, 5]),
      straight("Karotten auf 2 und 4", 5, [2, 4]),
    ],
    starter: [repeat(5, [move()])],
    solution: [repeat(5, guardedStep)],
    requirements: { types: ["if"] },
    tips: [
      "Nicht auf jedem Feld liegt eine Karotte.",
      "Die Sammelaktion gehört in den Dann-Zweig des Karottensensors.",
      "Vorwärtsgehen soll auch bei einem leeren Feld stattfinden.",
    ],
    check: buildCheck("nur-wenn-vorhanden"),
  }),
  mission({
    id: "freier-weg",
    version: 2,
    title: "Geradeaus oder abbiegen?",
    chapter: 6,
    slot: 2,
    concept: "Dann und Sonst",
    description:
      "Erreiche die Fahne: Ist vorne frei, gehe ein Feld. Sonst drehe links und gehe ein Feld. Nutze Wenn/Dann/Sonst.",
    cases: [
      routeCase("Vorne frei", [move()]),
      routeCase("Vorne Wasser, links frei", [left(), move()]),
    ],
    starter: [choose("path", [move()])],
    solution: [choose("path", [move()], [left(), move()])],
    requirements: { types: ["if"] },
    tips: [
      "In einer neuen Runde kann vor Nutrotto Wasser liegen; prüfe deshalb den aktuellen Weg.",
      "Was passiert, wenn die Bedingung wahr ist, und was, wenn sie falsch ist?",
      "Der Sonst-Zweig braucht eine Drehung vor dem Schritt.",
    ],
    check: buildCheck("freier-weg"),
  }),
  existing(
    "sicherer-weg",
    6,
    3,
    [
      "Am Ende des Weges blockiert das Wasser.",
      "Bleibt der Weg vor Nutrotto bei jedem Schritt derselbe?",
      "Ist vorne blockiert, drehe links; gehe danach im gewählten Zweig weiter.",
    ],
    buildCheck("sicherer-weg"),
  ),
  mission({
    id: "wechselnde-karotten",
    title: "Drei verschiedene Ernten",
    chapter: 6,
    slot: 4,
    concept: "Lücken sicher behandeln",
    description:
      "Sammle alle Karotten auf dem Weg. Ein unverändertes Programm muss jede Verteilung der Karotten lösen.",
    cases: [
      straight("Frühe Ernte", 6, [1, 2, 4]),
      straight("Späte Ernte", 6, [3, 5, 6]),
      straight("Leeres Beet", 6, []),
    ],
    starter: [repeat(6, [])],
    solution: [repeat(6, guardedStep)],
    requirements: { types: ["if"], maxBlocks: 6 },
    tips: [
      "Die Weglänge ist gleich, die Karottenpositionen wechseln.",
      "Ein Sensor ersetzt fest eingetragene Sammelpositionen.",
      "Der Vorwärts-Befehl gehört hinter die Karottenprüfung, außerhalb ihres Dann-Zweigs.",
    ],
    check: buildCheck("wechselnde-karotten"),
  }),
  mission({
    id: "zwei-entscheidungen",
    title: "Zwei Fragen an die Welt",
    chapter: 6,
    slot: 5,
    concept: "Unabhängige Prüfungen",
    description:
      "Sammle alle Karotten und erreiche die Fahne nach vier Schritten. Prüfe Karotte und freien Weg getrennt. Ist vorne blockiert, drehe links und gehe weiter.",
    cases: [
      routeCase("Ecke mit Karotten", [
        collect(),
        ...moves(2),
        left(),
        move(),
        collect(),
        move(),
      ]),
      routeCase("Gerade, mit Lücke", [
        move(),
        collect(),
        move(),
        move(),
        collect(),
        move(),
      ]),
      routeCase("Ecke ohne Karotten", [...moves(2), left(), ...moves(2)]),
    ],
    solution: [
      repeat(4, [
        choose("carrot", [collect()]),
        choose("path", [move()], [left(), move()]),
      ]),
    ],
    requirements: { types: ["if"] },
    tips: [
      "Was bedeutet es, wenn vorne keine Karotte liegt: Wasser oder nur ein leeres Feld?",
      "Welche Frage beantwortet jeder der beiden Sensoren?",
      "Prüfe erst die Karotte, dann wähle Gehen oder Abbiegen.",
    ],
    check: buildCheck("zwei-entscheidungen"),
  }),
  mission({
    id: "bis-zum-ufer",
    title: "Bis zum Ufer",
    chapter: 7,
    slot: 1,
    concept: "Bedingung vor jedem Durchlauf",
    description:
      "Gehe, solange vorne frei ist. Stoppe auf dem letzten trockenen Feld vor dem Wasser. Die Fahne am Start ist hier kein Ziel. Nutze eine Solange-Schleife.",
    cases: [2, 4, 7].map((n) =>
      straight(`${n} Felder bis zum Ufer`, n, [], { flagAtStart: true }),
    ),
    starter: [loop("path", [])],
    solution: [loop("path", [move()])],
    requirements: { types: ["while"] },
    tips: [
      "Eine neue Runde kann einen längeren oder kürzeren Weg haben.",
      "Die Schleifenbedingung wird auch vor dem ersten Schritt geprüft.",
      "Der Schritt im Rumpf verändert, welches Feld danach vorne liegt.",
    ],
    check: buildCheck("bis-zum-ufer"),
  }),
  mission({
    id: "fahne-finden",
    title: "Wo steht die Fahne?",
    chapter: 7,
    slot: 2,
    concept: "Ein Ziel statt einer festen Länge",
    description:
      "Erreiche die Fahne, ohne die Schrittzahl einzutragen. Hinter der Fahne geht der Weg weiter. Nutze eine zielabhängige Solange-Schleife.",
    cases: [2, 4, 6].map((n) => {
      const world = straight(`Fahne nach ${n} Schritten`, 7);
      world.goal = { x: world.start.x + n, z: world.start.z };
      world.expected = { position: world.goal, collected: "all" };
      return world;
    }),
    starter: [loop("goal", [])],
    solution: [loop("goal", [move()], true)],
    requirements: { types: ["while"] },
    tips: [
      "Was meldet „Weg vorne frei“, wenn Nutrotto auf der Fahne steht?",
      "Weitergehen soll nur passieren, solange Nutrotto noch nicht am Ziel ist.",
      "Verneine den Ziel-Sensor in der Schleifenbedingung.",
    ],
    check: buildCheck("fahne-finden"),
  }),
  withRequirements(
    existing(
      "bis-zum-ziel",
      7,
      3,
      [
        "Karotten und Ecken können verschiedene Entscheidungen benötigen.",
        "Die äußere Schleife endet erst an der Fahne.",
        "Prüfe im Rumpf zuerst den freien Weg. Auf dem neuen Feld wird eine Karotte gesammelt.",
      ],
      buildCheck("bis-zum-ziel"),
    ),
    { types: ["while"] },
  ),
  mission({
    id: "drei-weglangen",
    title: "Ein Plan für jeden Steg",
    chapter: 7,
    slot: 4,
    concept: "Länge und Ernte verallgemeinern",
    description:
      "Sammle alle Karotten und erreiche die Fahne. Bei einer neuen Runde können Weglänge und Karotten wechseln. Verwende einen Plan ohne feste Schrittzahl.",
    cases: [
      straight("Kurzer leerer Steg", 2),
      straight("Mittlerer Steg", 5, [1, 3]),
      straight("Langer Steg", 7, [2, 5, 7]),
    ],
    starter: [loop("goal", [], true)],
    solution: [loop("goal", guardedStep, true)],
    requirements: { types: ["while"] },
    tips: [
      "Was passiert mit einer festen Zahl, wenn der nächste Steg länger ist?",
      "Der Ziel-Sensor bestimmt das Ende, der Karottensensor die Ernte.",
      "Auch wenn keine Karotte liegt, braucht jeder Durchlauf einen Schritt.",
    ],
    check: buildCheck("drei-weglangen"),
  }),
  mission({
    id: "labyrinth-regel",
    title: "Nutrottos Wegregel",
    chapter: 7,
    slot: 5,
    concept: "Regel und Geltungsbereich",
    description:
      "Erreiche die Fahne in diesen drei Gängen: Gehe geradeaus, wenn vorne frei ist; drehe sonst rechts. Nutze Solange und Wenn. Diese Regel ist für diese Gänge gedacht, nicht für jedes Labyrinth.",
    cases: [
      routeCase("U-förmiger Gang", [
        ...moves(5),
        right(),
        ...moves(3),
        right(),
        ...moves(3),
      ]),
      routeCase("Drei Ecken", [
        ...moves(3),
        right(),
        ...moves(4),
        right(),
        ...moves(2),
        right(),
        ...moves(2),
      ]),
      routeCase(
        "Anderer Anfang",
        [
          ...moves(4),
          right(),
          ...moves(2),
          right(),
          ...moves(2),
          right(),
          move(),
        ],
        { direction: 0 },
      ),
    ],
    solution: [loop("goal", [choose("path", [move()], [right()])], true)],
    requirements: { types: ["while", "if"] },
    tips: [
      "Der Ziel-Sensor muss verhindern, dass der Plan am Ende weiterdreht.",
      "Eine blockierte Richtung braucht zunächst nur eine Drehung; danach wird neu geprüft.",
      "Prüfe die Regel in deinem Gang, besonders nach der letzten Ecke. Mit Neue Welt kannst du einen anderen Gang ausprobieren.",
    ],
    check: buildCheck("labyrinth-regel"),
  }),
  mission({
    id: "karotten-zaehlen",
    title: "Wie groß ist die Ernte?",
    chapter: 8,
    slot: 1,
    concept: "Zähler initialisieren und ändern",
    description:
      "Sammle alle Karotten und erreiche die Fahne. Setze anzahl vor der Ernte auf 0 und erhöhe sie bei jeder gesammelten Karotte um 1. Am Ende muss anzahl die Ernte zählen.",
    cases: [
      straight("Drei Karotten", 5, [1, 3, 4], {
        expected: { variables: { anzahl: 3 } },
      }),
      straight("Eine Karotte", 3, [2], {
        expected: { variables: { anzahl: 1 } },
      }),
    ],
    starter: [set("anzahl", 0)],
    solution: countedHarvest,
    requirements: { types: ["set", "change"] },
    tips: [
      "Der Zähler muss vor seinem ersten Lesen einen Wert bekommen.",
      "Erhöhe ihn im selben Dann-Zweig wie die Sammelaktion.",
      "Setze anzahl vor der Schleife auf 0 und ändere anzahl um 1, wenn eine Karotte gesammelt wurde.",
    ],
    check: buildCheck("karotten-zaehlen"),
  }),
  mission({
    id: "restbedarf",
    title: "Was fehlt noch?",
    chapter: 8,
    slot: 2,
    concept: "Werte berechnen, Quellen erhalten",
    description:
      "Die Variablen bedarf und gesammelt haben schon Startwerte. Berechne rest als bedarf − gesammelt (Block „setze rest auf …“) und gib rest aus. Verändere die beiden Startwerte nicht. Nutrotto bleibt an der Tafel.",
    cases: [
      [7, 3],
      [4, 4],
      [9, 2],
      [5, 0],
    ].map(([bedarf, gesammelt]) =>
      routeCase(`Bedarf ${bedarf}, Ernte ${gesammelt}`, [], {
        initialVariables: { bedarf, gesammelt },
        expected: {
          position: "start",
          collected: 0,
          variables: { bedarf, gesammelt, rest: bedarf - gesammelt },
          output: [bedarf - gesammelt],
        },
      }),
    ),
    starter: [set("rest", 0)],
    solution: [
      set("rest", b("-", v("bedarf"), v("gesammelt"))),
      write(v("rest")),
    ],
    requirements: { types: ["set", "write"], authoredCases: true },
    tips: [
      "Die Startwerte stehen im Zustand zur jeweiligen Welt.",
      "Was passiert mit bedarf und gesammelt, wenn du rest berechnest?",
      "Speichere das Ergebnis der Subtraktion in einer neuen Variablen.",
    ],
    check: buildCheck("restbedarf"),
  }),
  mission({
    id: "zielmenge",
    title: "Genau genug",
    chapter: 8,
    slot: 3,
    concept: "Zähler als Schleifenbedingung",
    description:
      "Die Startvariable ziel nennt die gewünschte Menge. Sammle genau so viele Karotten und stoppe danach; die übrigen bleiben liegen. Nutze einen Zähler anzahl und eine Solange-Schleife. Die Fahne ist hier unerheblich.",
    cases: [0, 2, 4].map((ziel) =>
      straight(`Auftrag: ${ziel} Karotten`, 6, [1, 2, 3, 4, 5, 6], {
        initialVariables: { ziel },
        expected: {
          position: false,
          collected: ziel,
          variables: { ziel, anzahl: ziel },
        },
      }),
    ),
    starter: [set("anzahl", 0)],
    solution: [
      set("anzahl", 0),
      loop(b("<", v("anzahl"), v("ziel")), [
        collect(),
        move(),
        change("anzahl"),
      ]),
    ],
    requirements: { types: ["set", "while", "change"] },
    tips: [
      "Auch die Zielmenge 0 ist ein gültiger Auftrag.",
      "Die Schleife geht nur weiter, solange noch Karotten fehlen.",
      "Vergleiche anzahl mit ziel, bevor du die nächste Karotte sammelst.",
    ],
    check: buildCheck("zielmenge"),
  }),
  mission({
    id: "schrittbudget",
    title: "Nicht weiter als erlaubt",
    chapter: 8,
    slot: 4,
    concept: "Zwei Grenzen gleichzeitig beachten",
    description:
      "Gehe bis zum Ufer oder bis dein Startwert budget verbraucht ist, je nachdem, was zuerst eintritt. Zähle die Schritte in schritte. Nutze Solange mit beiden Bedingungen; die Fahne ist hier unerheblich.",
    cases: [
      [2, 5],
      [4, 4],
      [6, 3],
    ].map(([länge, budget]) => {
      const world = straight(`${länge} Felder, Budget ${budget}`, länge, [], {
        initialVariables: { budget },
        flagAtStart: true,
      });
      world.expected = {
        position: {
          x: world.start.x + Math.min(länge, budget),
          z: world.start.z,
        },
        collected: 0,
        variables: { budget, schritte: Math.min(länge, budget) },
      };
      return world;
    }),
    starter: [set("schritte", 0)],
    solution: [
      set("schritte", 0),
      loop(b("and", s("path"), b("<", v("schritte"), v("budget"))), [
        move(),
        change("schritte"),
      ]),
    ],
    requirements: { types: ["while", "change"] },
    tips: [
      "Die kurze Welt endet, bevor das Budget verbraucht ist.",
      "Wann darf Nutrotto weitergehen: bei einer der Bedingungen oder bei beiden?",
      "Erhöhe schritte nach jedem erfolgreichen Vorwärts-Befehl.",
    ],
    check: buildCheck("schrittbudget"),
  }),
  mission({
    id: "zwei-bedingungen",
    title: "Nur solange Bedarf besteht",
    chapter: 8,
    slot: 5,
    concept: "Sensor und Wert verknüpfen",
    description:
      "Gehe bis zur Fahne. Sammle nur, wenn hier eine Karotte liegt und anzahl noch kleiner als der Startwert bedarf ist. Gib danach rest = bedarf − anzahl aus. Fehlender Vorrat darf einen positiven Rest ergeben.",
    cases: [0, 2, 3, 8].map((bedarf) =>
      straight(`Bedarf ${bedarf}, Vorrat 3`, 5, [1, 3, 5], {
        initialVariables: { bedarf },
        expected: {
          collected: Math.min(bedarf, 3),
          variables: {
            bedarf,
            anzahl: Math.min(bedarf, 3),
            rest: bedarf - Math.min(bedarf, 3),
          },
          output: [bedarf - Math.min(bedarf, 3)],
        },
      }),
    ),
    starter: [set("anzahl", 0)],
    solution: [
      set("anzahl", 0),
      loop(
        "goal",
        [
          choose(b("and", s("carrot"), b("<", v("anzahl"), v("bedarf"))), [
            collect(),
            change("anzahl"),
          ]),
          move(),
        ],
        true,
      ),
      set("rest", b("-", v("bedarf"), v("anzahl"))),
      write(v("rest")),
    ],
    requirements: {
      types: ["if", "while", "change", "write"],
      authoredCases: true,
    },
    tips: [
      "Bei Bedarf 0 bleiben alle Karotten liegen, Nutrotto geht trotzdem zur Fahne.",
      "Karotte vorhanden und noch Bedarf sind unabhängige Voraussetzungen.",
      "Die Ernte endet spätestens mit dem Vorrat. Der Rest darf größer als 0 bleiben.",
    ],
    check: buildCheck("zwei-bedingungen"),
  }),
  mission({
    id: "mitlaufender-zaehler",
    title: "Die Nummer des Durchlaufs",
    chapter: 9,
    slot: 1,
    concept: "Index verwenden",
    description:
      "Die Startvariable n nennt die Zahl der Felder. Schreibe vor jedem Schritt den Schleifenindex auf die Ergebnistafel: 0, 1, …, n−1. Erreiche die Fahne mit einer zählenden Wiederholung.",
    cases: [4, 6].map((n) =>
      straight(`${n} Durchläufe`, n, [], {
        initialVariables: { n },
        expected: { output: Array.from({ length: n }, (_, i) => i) },
      }),
    ),
    starter: [forEach("i", 0, v("n"), [])],
    solution: [forEach("i", 0, v("n"), [write(v("i")), move()])],
    requirements: { types: ["for", "write"] },
    tips: [
      "Mit welchem Wert beginnt die Zählvariable?",
      "Die Zählvariable erhält pro Durchlauf einen neuen Wert.",
      "Gib i aus, bevor Nutrotto zum nächsten Feld geht.",
    ],
    check: buildCheck("mitlaufender-zaehler"),
  }),
  mission({
    id: "wachsende-abschnitte",
    title: "Immer ein Feld mehr",
    chapter: 9,
    slot: 2,
    concept: "Index als Weglänge",
    description:
      "Laufe die Abschnitte mit den Längen 1, 2, 3 und 4. Nach ungeraden Längen links drehen, nach geraden rechts. Besuche alle Wegfelder und erreiche die Fahne. Nutze einen Zählindex als Wiederholungszahl.",
    cases: [
      routeCase(
        "Wachsende Treppe",
        [
          move(),
          left(),
          ...moves(2),
          right(),
          ...moves(3),
          left(),
          ...moves(4),
          right(),
        ],
        { visit: true },
      ),
    ],
    starter: [forEach("i", 1, 5, [])],
    solution: [
      forEach("i", 1, 5, [
        rep(v("i"), [move()]),
        choose(b("==", b("%", v("i"), 2), 1), [left()], [right()]),
      ]),
    ],
    requirements: { types: ["for", "repeat"] },
    tips: [
      "Die obere Grenze 5 gehört nicht mehr zum Bereich.",
      "Der Wert i kann direkt die Schrittzahl der inneren Wiederholung bestimmen.",
      "Der Rechenblock „Rest“ liefert i Rest 2: bei ungeraden Zahlen 1, bei geraden 0.",
    ],
    check: buildCheck("wachsende-abschnitte"),
  }),
  mission({
    id: "null-oder-eins",
    title: "Ein Wert fehlt",
    chapter: 9,
    slot: 3,
    concept: "Exklusive obere Grenze",
    description:
      "Gib die Beetnummern 1 bis einschließlich n aus. Der Starter lässt die letzte Nummer weg. Korrigiere die obere Grenze der zählenden Schleife. Nutrotto bleibt an der Tafel.",
    cases: [3, 5].map((n) =>
      routeCase(`Beete 1 bis ${n}`, [], {
        initialVariables: { n },
        expected: {
          position: "start",
          collected: 0,
          output: Array.from({ length: n }, (_, i) => i + 1),
        },
      }),
    ),
    starter: [forEach("i", 1, v("n"), [write(v("i"))])],
    solution: [forEach("i", 1, b("+", v("n"), 1), [write(v("i"))])],
    requirements: { types: ["for"] },
    tips: [
      "Prüfe, ob n selbst in der Ausgabe vorkommt.",
      "Gehört die obere Grenze selbst noch zu den Durchläufen?",
      "Um n einzuschließen, muss die exklusive Grenze direkt hinter n liegen.",
    ],
    check: buildCheck("null-oder-eins"),
  }),
  mission({
    id: "gestuftes-feld",
    title: "Der Stufengarten",
    chapter: 9,
    slot: 4,
    concept: "Variable Reihenbreite",
    description:
      "Ernte n Reihen: Reihe 1 hat eine Karotte, Reihe 2 zwei, und so weiter. Nach jeder Ernte über den Rückweg zurück und zum nächsten Reihenstart gehen. Erreiche die Fahne mit einem mitzählenden Plan.",
    cases: [3, 4].map((n) =>
      routeCase(
        `${n} wachsende Reihen`,
        Array.from({ length: n }, (_, i) => [
          ...harvest(i + 1),
          right(),
          move(),
          right(),
          ...moves(i + 1),
          left(),
          move(),
          left(),
        ]).flat(),
        { initialVariables: { n } },
      ),
    ),
    starter: [forEach("i", 1, b("+", v("n"), 1), [])],
    solution: [
      forEach("i", 1, b("+", v("n"), 1), [
        rep(v("i"), [collect(), move()]),
        right(),
        move(),
        right(),
        rep(v("i"), [move()]),
        left(),
        move(),
        left(),
      ]),
    ],
    requirements: { types: ["for", "repeat"] },
    tips: [
      "Jede Reihe hat ihre eigene Breite.",
      "Wovon hängt die Länge des Rückwegs ab?",
      "Nimm den Bereich 1 bis einschließlich n; die letzte Reihe darf nicht fehlen.",
    ],
    check: buildCheck("gestuftes-feld"),
  }),
  mission({
    id: "wachsende-spirale",
    title: "Eine Spirale nach außen",
    chapter: 9,
    slot: 5,
    concept: "Kompakter indexabhängiger Weg",
    description:
      "Laufe alle Wegfelder der Spirale ab: Abschnittslängen 1 bis einschließlich n, jeweils danach rechts drehen. Erreiche die Fahne mit höchstens vier Befehlsblöcken. Nutze den Zählindex als Schrittzahl.",
    cases: [4, 6].map((n) =>
      routeCase(
        `Spirale mit ${n} Abschnitten`,
        Array.from({ length: n }, (_, i) => [...moves(i + 1), right()]).flat(),
        { initialVariables: { n }, visit: true },
      ),
    ),
    solution: [
      forEach("i", 1, b("+", v("n"), 1), [rep(v("i"), [move()]), right()]),
    ],
    maxBlocks: 4,
    requirements: { types: ["for", "repeat"] },
    tips: [
      "Die Abschnittslängen ändern sich nach jedem Drehpunkt.",
      "Welche Zahl ändert sich von Abschnitt zu Abschnitt, und wer liefert sie?",
      "Innen reicht eine Wiederholung von i Schritten; die Rechtsdrehung folgt danach.",
    ],
    check: buildCheck("wachsende-spirale"),
  }),
  mission({
    id: "eigener-befehl",
    title: "Mein erster eigener Befehl",
    chapter: 10,
    slot: 1,
    concept: "Definition und Aufruf",
    description:
      "Definiere ernte_schritt: ein Feld vorwärtsgehen, danach die Karotte dort sammeln. Rufe diesen eigenen Befehl für alle vier Karotten auf und erreiche die Fahne.",
    cases: [straight("Vier Ernteschritte", 4, [1, 2, 3, 4])],
    starter: [define("ernte_schritt", [], [])],
    solution: [
      define("ernte_schritt", [], [collect(), move()]),
      repeat(4, [call("ernte_schritt")]),
    ],
    requirements: { minFunctions: 1, types: ["define", "call"] },
    tips: [
      "Eine Definition allein lässt Nutrotto noch nicht loslaufen.",
      "Die Definition beschreibt den Befehl; der Aufruf führt ihn aus.",
      "Der eigene Befehl braucht Gehen vor Sammeln. Seine Aufrufe lassen sich wiederholen.",
    ],
    check: buildCheck("eigener-befehl"),
  }),
  mission({
    id: "wegabschnitt",
    title: "Ecken als eigener Befehl",
    chapter: 10,
    slot: 2,
    concept: "Kopieren durch Aufrufen ersetzen",
    description:
      "Definiere „abschnitt“ für das Stück: zwei Schritte, links, ein Schritt, rechts. Rufe „abschnitt“ für die drei gleichen Wegstücke wiederholt auf und erreiche die Fahne.",
    cases: [routeCase("Drei Aussichtsecken", [repeat(3, staircase)])],
    starter: [define("abschnitt", [], [move()])],
    solution: [
      define("abschnitt", [], staircase),
      repeat(3, [call("abschnitt")]),
    ],
    requirements: { minFunctions: 1, types: ["define", "call"] },
    tips: [
      "Das Stück beginnt und endet mit derselben Blickrichtung.",
      "Ein eigener Befehl soll eine verständliche ganze Teilaufgabe übernehmen.",
      "Die abschließende Rechtsdrehung gehört noch zu abschnitt.",
    ],
    check: buildCheck("wegabschnitt"),
  }),
  mission({
    id: "gehe-mit-parameter",
    title: "Ein Befehl, verschiedene Längen",
    chapter: 10,
    slot: 3,
    concept: "Parameter bestimmen Verhalten",
    description:
      "Definiere den Befehl „gehe“ mit dem Parameter n, der genau n Schritte ausführt. Benutze Aufrufe mit unterschiedlichen Zahlen für die Wegabschnitte: zwei Schritte, links, vier Schritte, rechts, ein Schritt. Erreiche die Fahne.",
    cases: [
      routeCase("Zwei, vier, eins", [
        ...moves(2),
        left(),
        ...moves(4),
        right(),
        move(),
      ]),
    ],
    starter: [define("gehe", ["n"], [move()])],
    solution: [
      define("gehe", ["n"], [rep(v("n"), [move()])]),
      call("gehe", 2),
      left(),
      call("gehe", 4),
      right(),
      call("gehe", 1),
    ],
    requirements: {
      minFunctions: 1,
      parameter: true,
      types: ["define", "call"],
    },
    tips: [
      "Der Starter läuft unabhängig vom Parameter immer nur einen Schritt.",
      "Welchen Wert bekommt n bei jedem einzelnen Aufruf?",
      "Verwende n als Wiederholungszahl innerhalb der Definition.",
    ],
    check: buildCheck("gehe-mit-parameter"),
  }),
  mission({
    id: "gartenmodul",
    title: "Ein Befehl für jedes Beet",
    chapter: 10,
    slot: 4,
    concept: "Wiederverwendbare Funktionen",
    description:
      "Definiere beet für eine vollständige Dreierreihe mit Rückweg und Übergang. Rufe denselben Befehl so oft auf, bis Nutrotto an der Fahne steht. Ernte deinen Garten vollständig.",
    cases: [
      routeCase("Zwei Beete", rowRoute(3, 2)),
      routeCase("Drei Beete", rowRoute(3, 3)),
    ],
    starter: [define("beet", [], [])],
    solution: [
      define("beet", [], rowBody(3)),
      loop("goal", [call("beet")], true),
    ],
    requirements: { minFunctions: 1, types: ["define", "call", "while"] },
    tips: [
      "Jeder Aufruf muss wieder am linken Start der nächsten Reihe enden.",
      "Wer soll entscheiden, wie viele Reihen es gibt: die Funktion oder der Hauptplan?",
      "Prüfe das Ziel zwischen den Aufrufen, nicht mitten in einer geernteten Reihe.",
    ],
    check: buildCheck("gartenmodul"),
  }),
  mission({
    id: "werkzeugkasten",
    title: "Nutrottos Werkzeugkasten",
    chapter: 10,
    slot: 5,
    concept: "Zerlegen und benennen",
    description:
      "Ernte alle Beete und erreiche die Fahne. Die Startvariable beete nennt ihre Anzahl. Zerlege die Mission in mindestens zwei aufgerufene eigene Befehle; mindestens einer braucht einen wirksamen Parameter. Wähle verständliche Namen.",
    cases: [2, 3].map((beete) =>
      routeCase(`${beete} Viererbeete`, rowRoute(4, beete), {
        initialVariables: { beete },
      }),
    ),
    starter: [define("gehe", ["n"], [])],
    solution: [
      define("gehe", ["n"], [rep(v("n"), [move()])]),
      define("ernte", ["n"], [rep(v("n"), [collect(), move()])]),
      define(
        "beet",
        ["n"],
        [
          call("ernte", v("n")),
          right(),
          move(),
          right(),
          call("gehe", v("n")),
          left(),
          move(),
          left(),
        ],
      ),
      rep(v("beete"), [call("beet", 4)]),
    ],
    requirements: { minFunctions: 2, parameter: true },
    rubric: [
      "Namen beschreiben Teilaufgaben statt beliebiger Nummern.",
      "Jede Funktion erfüllt eine zusammenhängende Teilaufgabe mit erkennbarem Ein-/Ausgangszustand.",
      "Parameter ersetzen wechselnde Werte; unnötiges Kopieren wird vermieden.",
    ],
    tips: [
      "Trenne wiederkehrende Wege vom Ernten.",
      "Mehrere Funktionen dürfen einander aufrufen, wenn sie vorher definiert wurden.",
      "Ein Parameter kann die Zahl der Schritte oder der Ernteaktionen steuern.",
    ],
    check: buildCheck("werkzeugkasten"),
  }),
  mission({
    id: "statusmeldung",
    title: "Eine fertige Ernte melden",
    chapter: 11,
    slot: 1,
    concept: "Ausgabe am richtigen Zeitpunkt",
    description:
      "Ernte den Weg vollständig und erreiche die Fahne. Schreibe erst nach der letzten Karotte genau den Text Fertig auf die Ergebnistafel.",
    cases: [
      straight("Ernte mit Lücken", 4, [1, 3, 4], {
        expected: { output: ["Fertig"] },
      }),
    ],
    starter: [loop("goal", [], true)],
    solution: [loop("goal", guardedStep, true), write("Fertig")],
    requirements: { types: ["write"], outputAfterCollection: true },
    tips: [
      "Die Ergebnistafel zeigt die Ausgaben deines Programms in Reihenfolge.",
      "Eine Statusmeldung soll einen bereits erreichten Zustand beschreiben.",
      "Der Ausgabebefehl gehört hinter den Ernteablauf, nicht an den Anfang.",
    ],
    check: buildCheck("statusmeldung"),
  }),
  mission({
    id: "auftrag-lesen",
    title: "Die Auftragstafel lesen",
    chapter: 11,
    slot: 2,
    concept: "Eingaben statt Beispielzahlen",
    description:
      "Lies die Zahl mit „nächste Eingabe“ (sie steht unter „Eingabe“). Sammle genau diese Menge und stoppe. Zähle in anzahl; übrige Karotten bleiben liegen. Die Fahne ist hier unerheblich.",
    cases: [0, 2, 5].map((auftrag) =>
      straight(`Auftrag: ${auftrag}`, 6, [1, 2, 3, 4, 5, 6], {
        inputs: [auftrag],
        expected: {
          position: false,
          collected: auftrag,
          variables: { anzahl: auftrag },
        },
      }),
    ),
    starter: [set("auftrag", fn("read")), set("anzahl", 0)],
    solution: [
      set("auftrag", fn("read")),
      set("anzahl", 0),
      loop(b("<", v("anzahl"), v("auftrag")), [
        collect(),
        move(),
        change("anzahl"),
      ]),
    ],
    requirements: { types: ["while"] },
    tips: [
      "Die Welt bleibt gleich, aber ihr Auftrag wechselt.",
      "Was geschieht, wenn die Schleifenbedingung bei jeder Prüfung erneut „nächste Eingabe“ liest?",
      "Setze auftrag einmal vor der Schleife auf „nächste Eingabe“ und vergleiche anzahl mit auftrag.",
    ],
    check: buildCheck("auftrag-lesen"),
  }),
  mission({
    id: "erntebericht",
    title: "Der echte Erntebericht",
    chapter: 11,
    slot: 3,
    concept: "Tatsächliches Ergebnis ausgeben",
    description:
      "Sammle alle Karotten und erreiche die Fahne. Gib danach mit „gesammelte Karotten“ die tatsächlich eingesammelte Karottenzahl aus; trage keine feste Beispielzahl ein.",
    cases: [
      straight("Zwei Karotten", 4, [1, 3], { expected: { output: [2] } }),
      straight("Vier Karotten", 5, [1, 2, 4, 5], { expected: { output: [4] } }),
      straight("Keine Karotten", 4, [], { expected: { output: [0] } }),
    ],
    starter: [loop("goal", [], true)],
    solution: [loop("goal", guardedStep, true), write(fn("collected"))],
    requirements: { types: ["write"], authoredCases: true },
    tips: [
      "Eine neue Runde kann eine andere Karottenzahl haben.",
      "Welchen Block kennst du, der die aktuelle Ernte meldet?",
      "Gib den berechneten oder gemessenen Wert erst nach der Ernte aus.",
    ],
    check: buildCheck("erntebericht"),
  }),
  mission({
    id: "mehrere-auftraege",
    title: "Auch ein Rest ist ein Ergebnis",
    chapter: 11,
    slot: 4,
    concept: "Leere und unerfüllbare Aufträge",
    description:
      "Lies den Bedarf, gehe bis zur Fahne und sammle höchstens diese Menge. Gib den offenen Restbedarf aus. Ein Auftrag 0 bleibt ohne Ernte; bei zu wenig Vorrat bleibt ein positiver Rest.",
    cases: [
      straight("Kein Bedarf", 4, [1, 2, 3, 4], {
        inputs: [0],
        expected: { collected: 0, output: [0] },
      }),
      straight("Genau genug Vorrat", 4, [1, 2, 3, 4], {
        inputs: [4],
        expected: { collected: 4, output: [0] },
      }),
      straight("Zu wenig Vorrat", 5, [1, 3, 5], {
        inputs: [7],
        expected: { collected: 3, output: [4] },
      }),
    ],
    starter: [set("bedarf", fn("read")), set("anzahl", 0)],
    solution: [
      set("bedarf", fn("read")),
      set("anzahl", 0),
      loop(
        "goal",
        [
          choose(b("and", s("carrot"), b("<", v("anzahl"), v("bedarf"))), [
            collect(),
            change("anzahl"),
          ]),
          move(),
        ],
        true,
      ),
      write(b("-", v("bedarf"), v("anzahl"))),
    ],
    requirements: { types: ["write", "if", "while"], authoredCases: true },
    tips: [
      "Den Auftrag erfüllen und bis zur Fahne gehen sind getrennte Ziele.",
      "Wann darf Nutrotto weitersammeln und wann nicht?",
      "Der Rest ist Bedarf minus tatsächlich gesammelte Menge, nicht minus Vorrat.",
    ],
    check: buildCheck("mehrere-auftraege"),
  }),
  mission({
    id: "textauftrag",
    title: "Ein Auftrag als Text",
    chapter: 11,
    slot: 5,
    concept: "Text und Zahl unterscheiden",
    description:
      "Lies den Textauftrag im Format Ernte: N. Der Zahlentext beginnt bei Index 7. Schneide ihn mit „in … von … bis vor …“ aus und wandle ihn mit „Zahl aus …“ in eine Zahl um, sammle genau N Karotten und gib die gesammelte Menge aus. Stoppe danach; die Fahne ist unerheblich.",
    cases: [0, 2, 12].map((n) =>
      straight(
        `Text: Ernte: ${n}`,
        12,
        Array.from({ length: 12 }, (_, i) => i + 1),
        {
          inputs: [`Ernte: ${n}`],
          expected: { position: false, collected: n, output: [n] },
        },
      ),
    ),
    available: [...languageAt(11), "length"],
    starter: [set("auftrag", fn("read"))],
    solution: [
      set("auftrag", fn("read")),
      set(
        "bedarf",
        fn(
          "number",
          fn("textPart", v("auftrag"), 7, fn("length", v("auftrag"))),
        ),
      ),
      set("anzahl", 0),
      loop(b("<", v("anzahl"), v("bedarf")), [
        collect(),
        move(),
        change("anzahl"),
      ]),
      write(v("anzahl")),
    ],
    requirements: { authoredCases: true },
    tips: [
      "Die Eingabe ist hier ein Text, keine Zahl.",
      "Der Block „in … von … bis vor …“ schneidet einen Teil des Textes aus.",
      "Schneide von Index 7 bis zur „Länge von auftrag“ aus, damit auch zweistellige Aufträge funktionieren.",
    ],
    check: buildCheck("textauftrag"),
  }),
  mission({
    id: "messreihe",
    title: "Drei Beete vermessen",
    chapter: 12,
    slot: 1,
    concept: "Liste in Besuchsreihenfolge aufbauen",
    description:
      "Ernte alle Reihen mit Beeten. Speichere die Ernte jeder Reihe als neuen Eintrag in messwerte, auch die 0 eines leeren Beets. Nutze „gesammelte Karotten“ vor und nach einer Reihe zur Messung. Erreiche die Fahne.",
    cases: [
      routeCase("Ernten 3, 0, 2", rowRoute(4, 3, [[1, 2, 4], [], [2, 3]]), {
        expected: { variables: { messwerte: [3, 0, 2] } },
      }),
      routeCase("Ernten 1, 4, 0", rowRoute(4, 3, [[3], [1, 2, 3, 4], []]), {
        expected: { variables: { messwerte: [1, 4, 0] } },
      }),
    ],
    starter: [set("messwerte", [])],
    solution: [
      set("messwerte", []),
      repeat(3, [
        set("vorher", fn("collected")),
        repeat(4, guardedStep),
        append("messwerte", b("-", fn("collected"), v("vorher"))),
        right(),
        move(),
        right(),
        repeat(4, [move()]),
        left(),
        move(),
        left(),
      ]),
    ],
    requirements: { types: ["append"] },
    tips: [
      "Welches Beet gehört zu welchem Listenplatz?",
      "Die Ernte einer Reihe ist der Unterschied des Gesamtzählers vor und nach dieser Reihe.",
      "Hänge nach jeder Reihe genau einen Wert an, auch wenn der Unterschied 0 ist.",
    ],
    check: buildCheck("messreihe"),
  }),
  mission({
    id: "alle-werte",
    title: "Wie viel war es insgesamt?",
    chapter: 12,
    slot: 2,
    concept: "Eine Liste vollständig durchlaufen",
    description:
      "Lies die Ernteliste. Nutze eine zählende Schleife, um ihre Einträge in summe zu addieren, und gib summe aus. Verarbeite die gelesenen Werte. Auch die leere Liste ist gültig. Nutrotto bleibt an der Tafel.",
    cases: [
      dataCase("Drei Beete: 1, 3, 5", [1, 3, 5], [9]),
      dataCase("Auch Nullen: 0, 3, 0, 5", [0, 3, 0, 5], [8]),
      dataCase("Keine Beete", [], [0]),
    ],
    starter: [set("werte", fn("read")), set("summe", 0)],
    solution: [
      set("werte", fn("read")),
      set("summe", 0),
      forEach("i", 0, fn("length", v("werte")), [
        change("summe", fn("item", v("werte"), v("i"))),
      ]),
      write(v("summe")),
    ],
    requirements: {
      types: ["for", "write"],
      inputFlow: true,
      authoredCases: true,
    },
    tips: [
      "Mit welchem Index beginnt eine Liste, und welcher kommt nicht mehr vor?",
      "Die Summe startet bei 0, bevor der erste Eintrag addiert wird.",
      "Bei einer leeren Liste gibt es keinen Durchlauf; die Summe bleibt 0.",
    ],
    check: buildCheck("alle-werte"),
  }),
  mission({
    id: "bestes-beet",
    title: "Wo wächst am meisten?",
    chapter: 12,
    slot: 3,
    concept: "Maximum und erster Treffer",
    description:
      "Lies die nichtleere Ernteliste. Suche mit einer zählenden Schleife und einer Entscheidung den größten gelesenen Wert. Gib ihn und seine Beetnummer aus. Beete zählen ab 1, Listenindizes ab 0. Bei Gleichstand gewinnt das erste Beet. Nutrotto bleibt an der Tafel.",
    cases: [
      dataCase("Eindeutiger Sieger: 2, 5, 1", [2, 5, 1], [5, 2]),
      dataCase("Gleichstand: 5, 5, 2", [5, 5, 2], [5, 1]),
      dataCase("Nur ein Beet: 7", [7], [7, 1]),
      dataCase("Größter Wert am Ende: 1, 4, 9", [1, 4, 9], [9, 3]),
      dataCase("Nur Nullen: 0, 0", [0, 0], [0, 1]),
    ],
    starter: [set("werte", fn("read"))],
    solution: [
      set("werte", fn("read")),
      set("bestwert", fn("item", v("werte"), 0)),
      set("bestindex", 0),
      forEach("i", 1, fn("length", v("werte")), [
        choose(b(">", fn("item", v("werte"), v("i")), v("bestwert")), [
          set("bestwert", fn("item", v("werte"), v("i"))),
          set("bestindex", v("i")),
        ]),
      ]),
      write(v("bestwert")),
      write(b("+", v("bestindex"), 1)),
    ],
    requirements: {
      types: ["for", "if", "write"],
      inputFlow: true,
      authoredCases: true,
    },
    tips: [
      "Der erste Eintrag liefert einen gültigen Anfangswert für das Maximum.",
      "Speichere Wert und Index zusammen, wenn ein besserer Eintrag gefunden wird.",
      "Bei gleich großen Werten darf der gespeicherte erste Index nicht ersetzt werden.",
    ],
    check: buildCheck("bestes-beet"),
  }),
  mission({
    id: "auftragsliste",
    title: "Jedem Beet sein Auftrag",
    chapter: 12,
    slot: 4,
    concept: "Daten und Welt zuordnen",
    description:
      "Lies die Auftragsliste: Ein Eintrag gehört zu jedem Beet, in Reihenfolge. Sammle am Reihenanfang genau die angegebene Menge, gehe anschließend bis zum Reihenende und über den Rückweg zum nächsten Start. Gib pro Beet die Erntezahl aus und erreiche die Fahne. Nutze eine parametrisierte Erntefunktion.",
    cases: [
      [1, 3],
      [0, 2, 4],
    ].map((aufträge) => {
      const world = routeCase(
        `Aufträge ${aufträge.join(", ")}`,
        rowRoute(4, aufträge.length),
        {
          inputs: [aufträge],
          expected: {
            collected: aufträge.reduce((a, n) => a + n, 0),
            output: aufträge,
          },
        },
      );
      world.expected!.collectedPoints = world.carrots.filter((p) => {
        const row = (p.z - world.start.z) / 2;
        return (
          Number.isInteger(row) && p.x - world.start.x <= (aufträge[row] ?? 0)
        );
      });
      return world;
    }),
    starter: [set("auftraege", fn("read")), define("ernte", ["menge"], [])],
    solution: [
      set("auftraege", fn("read")),
      define("ernte", ["menge"], [rep(v("menge"), [collect(), move()])]),
      forEach("i", 0, fn("length", v("auftraege")), [
        set("auftrag", fn("item", v("auftraege"), v("i"))),
        call("ernte", v("auftrag")),
        write(v("auftrag")),
        rep(b("-", 4, v("auftrag")), [move()]),
        right(),
        move(),
        right(),
        repeat(4, [move()]),
        left(),
        move(),
        left(),
      ]),
    ],
    requirements: {
      parameter: true,
      minFunctions: 1,
      types: ["for", "call", "write"],
    },
    tips: [
      "Welcher Eintrag gehört zu welchem Beet?",
      "Der Index i verbindet das aktuelle Beet mit seinem Auftrag.",
      "Nach der Ernte fehlen bis zum Reihenende noch Reihenbreite minus Auftrag Schritte.",
    ],
    check: buildCheck("auftragsliste"),
  }),
  mission({
    id: "auftraege-ordnen",
    title: "Kleine Aufträge zuerst",
    chapter: 12,
    slot: 5,
    concept: "Sortieren ohne Datenverlust",
    description:
      "Lies die Auftragsliste und ordne ihre Mengen aufsteigend. Gib die geordnete Liste als eine Ausgabe aus. Erhalte alle Werte, auch Doppelwerte und die leere Liste. Nutrotto bleibt an der Tafel. Tausche Einträge mit einer Hilfsvariable.",
    cases: [
      dataCase("Schon geordnet", [1, 2, 3], [[1, 2, 3]]),
      dataCase("Rückwärts", [4, 2, 1], [[1, 2, 4]]),
      dataCase("Doppelwerte", [3, 1, 3, 1], [[1, 1, 3, 3]]),
      dataCase("Keine Aufträge", [], [[]]),
      dataCase(
        "Zwei Durchläufe nötig: 3, 2, 1, 0",
        [3, 2, 1, 0],
        [[0, 1, 2, 3]],
      ),
    ],
    starter: [set("auftraege", fn("read"))],
    solution: [
      set("auftraege", fn("read")),
      forEach("i", 0, fn("length", v("auftraege")), [
        forEach("j", b("+", v("i"), 1), fn("length", v("auftraege")), [
          choose(
            b(
              "<",
              fn("item", v("auftraege"), v("j")),
              fn("item", v("auftraege"), v("i")),
            ),
            [
              set("hilfe", fn("item", v("auftraege"), v("i"))),
              put("auftraege", v("i"), fn("item", v("auftraege"), v("j"))),
              put("auftraege", v("j"), v("hilfe")),
            ],
          ),
        ]),
      ]),
      write(v("auftraege")),
    ],
    requirements: {
      types: ["setItem", "write"],
      inputFlow: true,
      authoredCases: true,
    },
    tips: [
      "Vergleiche einen Eintrag mit den späteren Einträgen.",
      "Ein kleinerer späterer Wert kann durch Tauschen nach vorne rücken.",
      "Sichere den ersten Wert, bevor du ihn überschreibst; sonst geht er beim Tausch verloren.",
    ],
    check: buildCheck("auftraege-ordnen"),
  }),
];
/** Optional expeditions add world mechanics without changing the 60-course progression. */
tasks.push(
  mission({
    id: "expedition-brueckenbau",
    title: "Expedition: Eine Brücke ans andere Ufer",
    chapter: 4,
    slot: 6,
    concept: "Wiederholungen verändern die Welt",
    description:
      "Baue über die zwei markierten Wasserfelder eine Brücke. Baue immer direkt vor Nutrotto und gehe dann darüber. Die Karotte liegt vor der Fahne: Sammle sie, bevor du auf ihr Feld gehst.",
    cases: [bridgeCase("Am Bootshaus"), bridgeCase("Am breiten Ufer", 2, 2)],
    available: [...languageAt(4), "build"],
    starter: [],
    solution: [repeat(2, [build(), move()]), move(), collect(), move()],
    optimalSteps: 7,
    requirements: { types: ["repeat", "build"], maxBlocks: 8 },
    tips: [
      "Was passiert, wenn Nutrotto auf unbebautes Wasser geht?",
      "Der gleiche Zweierschritt lautet: bauen, vorwärts.",
      "Wiederhole bauen und vorwärts zweimal. Danach fehlen noch zwei Schritte und die Ernte auf dem letzten Feld.",
    ],
    check: buildCheck("expedition-brueckenbau"),
  }),
  mission({
    id: "expedition-schleusentor",
    title: "Expedition: Das Schleusentor",
    chapter: 6,
    slot: 6,
    concept: "Schalter, Tor und Weltzustand",
    description:
      "Öffne mit dem Schalter das verbundene Tor. Prüfe zuerst, ob ein Schalter direkt vor Nutrotto steht, und bediene ihn dann. Erreiche die Fahne und ernte unterwegs die Karotte. Der Schalter soll eingeschaltet bleiben.",
    cases: [switchCase("Am Gartentor"), switchCase("Am Schleusentor", 2)],
    available: [...languageAt(6), "interact"],
    starter: [],
    solution: [
      choose("switch", [interact()]),
      repeat(3, [move()]),
      collect(),
      move(),
    ],
    optimalSteps: 6,
    requirements: { types: ["if", "interact"] },
    tips: [
      "Das Tor blockiert den Weg, solange sein Schalter aus ist.",
      "Prüfe zuerst, ob ein Schalter vorne steht, und bediene ihn nur dann.",
      "Bediene zuerst den Schalter. Gehe dann bis vor die Karotte, sammle sie und gehe bis zur Fahne.",
    ],
    check: buildCheck("expedition-schleusentor"),
  }),
  mission({
    id: "expedition-wechselufer",
    title: "Expedition: Nutrottos Werkzeugkasten",
    chapter: 10,
    slot: 6,
    concept: "Ein eigener Befehl reagiert auf die Welt",
    description:
      "Erfinde weiter: Der Befehl erntet eine Karotte, baut eine benötigte Brücke oder bedient einen Schalter direkt vor Nutrotto und geht anschließend ein Feld. Nutze ihn bis zur Fahne. Beide Tore sollen offen und beide Brücken gebaut sein.",
    cases: [
      expeditionCase("Zwischen den Ufern"),
      expeditionCase("Am alten Bootshaus", 2),
    ],
    available: [...languageAt(10), "build", "interact"],
    starter: [define("weiter", [], [])],
    solution: [
      define(
        "weiter",
        [],
        [
          choose("carrot", [collect()]),
          choose("water", [build()]),
          choose("switch", [interact()]),
          move(),
        ],
      ),
      loop("goal", [call("weiter")], true),
    ],
    optimalSteps: 13,
    requirements: {
      minFunctions: 1,
      types: ["define", "call", "while", "build", "interact"],
    },
    tips: [
      "Jede Weltaktion betrifft das Feld direkt vor Nutrotto.",
      "Die drei Prüfungen müssen vor dem Vorwärts-Schritt stehen; eine gebaute Brücke ist kein unüberbrücktes Wasser mehr.",
      "In weiter stehen drei Wenn-Blöcke für Karotte, Wasser und Schalter, danach vorwärts. Der Hauptplan ruft weiter auf, solange Nutrotto nicht am Ziel steht.",
    ],
    check: buildCheck("expedition-wechselufer"),
  }),
);
tasks.push(...expandedTasks);
// Der neue Garten-Kurs (docs/levelentwurf/garten.md) ersetzt die alten Gartenaufgaben mit derselben ID.
for (let i = tasks.length - 1; i >= 0; i--)
  if (/^kapitel-\d+$/.test(tasks[i].chapterId ?? "") && kursLevelIds.has(tasks[i].id))
    tasks.splice(i, 1);
// Level mit den Nutria-Mechaniken (Levelformat-Dokumente in gardenNutria/).
tasks.push(...kursTasks());

/**
 * Prüfbericht Runde 2: Wichtige Lernschritte kommen in die Pflicht, Doppelungen in die Kür.
 * Die IDs bleiben unverändert; nur Rolle und Reihenfolge ändern sich.
 */
const roleChanges: Record<string, "core" | "challenge"> = {
  "lampen-um-die-ecke": "core",
  "erstes-blumenbeet": "challenge",
  "code-verkuerzen": "core",
  "blumenreihe-wiederholen": "challenge",
  "debug-giessen-innen": "core",
  "debug-lichtanlage": "core",
  "innen-und-aussen": "challenge",
  "debug-doppelt-benutzen": "challenge",
  "debug-blumen-zielzustand": "core",
  "station-oder-ecke": "core",
  "kurier-mit-leerfeldern": "challenge",
  "zwei-bedingungen": "core",
  "wasser-verbrauch": "challenge",
  "funktion-lokaler-wert": "core",
  "funktion-paketauftrag": "core",
  "funktion-blumenreihe": "challenge",
};
for (const task of tasks) {
  if (kursLevelIds.has(task.id)) continue;
  const role = roleChanges[task.id];
  if (role) task.role = role;
}
// Archivierte Garten-Aufgaben verlassen den Kurs, bleiben aber über archivedTasks/getTask auffindbar.
export const archivedTasks: Task[] = [];
for (let i = tasks.length - 1; i >= 0; i--)
  if (tasks[i].id in GARTEN_ARCHIV) archivedTasks.unshift(...tasks.splice(i, 1));
// Frühere Nutria-Level ohne Platz im neuen Kurs bleiben als Archiv erhalten.
archivedTasks.push(...gartenArchivTasks());
// Archivierte Aufgaben behalten ihre alten Regeln (Stationen, Schalter): ihr Vorrat enthält, was ihre Lösung nutzt.
for (const task of archivedTasks)
  task.available = [
    ...new Set([...task.available, ...blocksUsed(task.solution), ...blocksUsed(task.starter)]),
  ];
// Knobelaufgaben: freiwillig, nie Voraussetzung (Rolle bleibt "challenge").
for (const task of tasks) if (KNOBEL_IDS.has(task.id)) task.knobel = true;
for (const [chapter, ids] of Object.entries(GARTEN_KNOBEL))
  for (const id of ids) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.chapterId !== `kapitel-${chapter}`)
      throw new Error(`Knobelaufgabe ${id} gehört nicht zu Kapitel ${chapter}.`);
  }
// Stable IDs retain saved work; the seven required stations precede the six extras.
tasks.sort(
  (a, b) =>
    Number(a.chapterId?.split("-")[1]) - Number(b.chapterId?.split("-")[1]) ||
    Number(a.role !== "core") - Number(b.role !== "core"),
);

// Der Garten-Kurs bringt seine Reihenfolge selbst mit (docs/levelentwurf/garten.md).
// Schwierigkeit: Pflicht nach Kapitelabschnitt, Kür gestaffelt von leicht nach schwer.
for (let chapter = 1; chapter <= 12; chapter++) {
  const base = Math.min(3, 1 + Math.floor((chapter - 1) / 4));
  let extra = 0;
  for (const task of tasks)
    if (task.chapterId === `kapitel-${chapter}`)
      task.difficulty =
        task.role === "core"
          ? base
          : Math.min(3, base + Math.floor(++extra / 2));
}
// Der Garten-Kurs nennt die Schwierigkeit je Level (docs/levelentwurf/garten.md).
for (const task of tasks) {
  const eintrag = kursLevel.find((level) => level.doc.id === task.id);
  if (eintrag) task.difficulty = eintrag.doc.difficulty;
}
// Language blocks enter a chapter's toolbox with the first task whose solution (or
// starter) uses them and stay afterwards, so a chapter introduces them one at a time.
// World commands and sensors are chosen per task and stay untouched.
const LANGUAGE_BLOCKS = new Set([
  "repeat",
  "while",
  "if",
  "for",
  "set",
  "change",
  "math",
  "logic",
  "define",
  "call",
  "return",
  "write",
  "read",
  "lists",
  "item",
  "length",
  "append",
  "setItem",
  "number",
  "textPart",
  "collected",
]);
function introduceGradually(chapters: Task[][]) {
  const known = new Set<string>();
  for (const own of chapters) {
    // Core tasks set the pace; the Kür may use everything the chapter has opened.
    const ordered = [
      ...own.filter((task) => task.role === "core"),
      ...own.filter((task) => task.role !== "core"),
    ];
    const opened = new Set(known);
    for (const task of ordered) {
      // Bewusst gesetzte Ablenker öffnen ihren Block ebenfalls (etwa „gib zurück“ als zweite Basisfall-Schreibweise).
      for (const block of [
        ...blocksUsed(task.solution),
        ...blocksUsed(task.starter),
        ...(task.distractors ?? []),
      ])
        if (task.available.includes(block)) opened.add(block);
      task.available = task.available.filter(
        (block) => !LANGUAGE_BLOCKS.has(block) || opened.has(block),
      );
    }
    own.forEach((task) => task.available.forEach((block) => known.add(block)));
  }
}
introduceGradually(
  Array.from({ length: 11 }, (_, i) =>
    tasks.filter((task) => task.chapterId === `kapitel-${i + 1}`),
  ),
);
{
  const worlds = [
    lagerTasks,
    raketeTasks,
    turtleTasks,
    pixelTasks,
    musikTasks,
    kodierTasks,
    archivTasks,
    automatTasks,
    hausTasks,
    netzTasks,
    kiTasks,
    kuecheTasks,
    kitzTasks,
    treibgutTasks,
  ];
  for (const world of worlds) {
    const order = [...new Set(world.map((task) => task.chapterId))];
    introduceGradually(
      order.map((id) => world.filter((task) => task.chapterId === id)),
    );
  }
  // Kitzrettung: Ab dem Zählen wird gerechnet (anzahl + 1, 7 - s), auch bevor eine Musterlösung es braucht.
  for (const task of kitzTasks.slice(kitzTasks.findIndex((t) => t.id === "kitz-zaehlen")))
    if (!task.available.includes("math")) task.available.push("math");
}
/**
 * Die genannten Kapitel je für sich nach Gartenkapitel ordnen (sonst bleibt die Reihenfolge), damit der sichtbare
 * Blockvorrat nur wächst und niemand ein Level sieht, dessen Idee im Garten erst später kommt.
 */
function nachGartenkapitel(list: Task[], ...kapitel: string[]): Task[] {
  const sorted = new Map(
    kapitel.map((id) => [
      id,
      list
        .filter((task) => task.chapterId === id)
        .sort((a, b) => (ANWENDEN_NACH[a.id] ?? 0) - (ANWENDEN_NACH[b.id] ?? 0)),
    ]),
  );
  return list.map((task) => sorted.get(task.chapterId ?? "")?.shift() ?? task);
}
// Worlds follow the garden course with their own chapters and IDs.
tasks.push(
  ...lagerTasks,
  ...raketeKursfolge([...raketeTasks, ...raketeAnwendenTasks]),
  ...nachGartenkapitel([...turtleTasks, ...turtleAnwendenTasks], "welt-turtle"),
  ...nachGartenkapitel(pixelTasks, "welt-pixel", "welt-pixel-bedingt", "welt-pixel-daten"),
  ...musikTasks,
  ...kodierTasks,
  ...archivTasks,
  ...automatTasks,
  ...hausTasks,
  ...netzTasks,
  ...kiTasks,
  ...kuecheTasks,
  ...kitzTasks,
  ...treibgutTasks,
);
// Vertiefen „Im Dunkeln“ (Garten-Level mit nur Nutrottos Sicht): eigenes Kapitel nach allen anderen Aufgaben.
tasks.push(...dunkelTasks());
// Anwenden-Aufgaben über drei pro Gartenkapitel hinaus verlassen den Kurs.
for (let i = tasks.length - 1; i >= 0; i--)
  if (ANWENDEN_ARCHIV_IDS.has(tasks[i].id)) archivedTasks.unshift(...tasks.splice(i, 1));
// Gartenlevel haben eine feste Welt, außer wo der Umgang mit einer unbekannten Welt das Lernziel ist.
tasks.forEach((task) => {
  if (!task.universe && variableGardenLevels.has(task.id)) task.variableWorld = true;
});
// Anwenden-Aufgaben bekommen ihr Gartenkapitel aus den Daten (anwendenMapping.ts).
for (const task of tasks)
  if (istAnwenden(task)) {
    const chapter = ANWENDEN_NACH[task.id];
    if (!chapter)
      throw new Error(`Anwenden-Aufgabe ${task.id} fehlt in anwendenMapping.ts`);
    task.anwendenNach = chapter;
  }
// Archivierte Anwenden-Aufgaben behalten ihre Zuordnung für Verlauf und Tests.
for (const task of archivedTasks)
  if (ANWENDEN_NACH[task.id] !== undefined) task.anwendenNach = ANWENDEN_NACH[task.id];
for (const id of Object.keys(ANWENDEN_NACH))
  if (
    !tasks.some((task) => task.id === id && istAnwenden(task)) &&
    !archivedTasks.some((task) => task.id === id)
  )
    throw new Error(`anwendenMapping.ts nennt ${id}, aber das ist keine Anwenden-Aufgabe`);
// Blöcke werden innerhalb einer Welt nie weniger (siehe toolboxFocus.ts).
accumulateToolboxes(tasks);
// Listenoperationen ohne Listenliterale brauchen den Listenbaustein im erlaubten Vorrat,
// aber nicht im gezeigten Menü (das Literal fehlt in der Lösung).
for (const task of tasks)
  if (
    /^kapitel-\d+$/.test(task.chapterId ?? "") &&
    ["item", "append", "setItem"].some((block) => blocksUsed(task.solution).has(block)) &&
    !task.available.includes("lists")
  )
    task.available.push("lists");
// Archivierte Garten-Aufgaben (gardenArchive.ts) bekommen dieselbe feste Welt-Kennzeichnung wie im Kurs.
archivedTasks.forEach((task) => {
  if (!task.universe && ALT_GARTEN_VARIABLE_IDS.has(task.id)) task.variableWorld = true;
});
export const TASKS = tasks;
/**
 * Versteckte Beispielaufgaben (Nutria-Werkstatt, docs/NUTRIA_MECHANIKEN.md): spielbar über `?task=<id>`,
 * aber nicht im Kurs, nicht in `tasks`/`TASKS` (kein Lernstand, kein Freies Üben, keine Audits der Kursregeln).
 */
export const hiddenTasks: Task[] = nutriaTasks;
/** Kursaufgabe nach ID; archivierte Garten-Aufgaben lösen ebenfalls auf (für Verlauf, Lehrer-Ansichten, Prüfungen). */
export const getTask = (id: string) =>
  tasks.find((task) => task.id === id) ??
  archivedTasks.find((task) => task.id === id) ??
  hiddenTasks.find((task) => task.id === id);
/** Nur Aufgaben des laufenden Kurses (ohne Archiv). */
export const getCourseTask = (id: string) => tasks.find((task) => task.id === id);
