import {
  runProgram,
  type Task,
  type Program,
  type Expression as E,
  type Requirements,
  type WorldCase,
  type BinaryOperator,
  type Builtin,
} from "./engine.ts";
import { buildCheck } from "./gardenQuestions.ts";
import { commandsOf, walkCase, walkSolution } from "./gardenRounds.ts";
import {
  move,
  left,
  right,
  moves,
  repeat,
  build,
  collect,
  interact,
  routeCase,
  straight,
  stationCase,
  stepCase,
  sourceIds,
  toOwnTile,
} from "./courseMaps.ts";

const v = (name: string): E => ({ kind: "var", name });
const op = (op: BinaryOperator, left: E, right: E): E => ({
  kind: "binary",
  op,
  left,
  right,
});
const fn = (name: Builtin, ...args: E[]): E => ({
  kind: "builtin",
  name,
  args,
});
const set = (name: string, value: E): Program[number] => ({
  type: "set",
  name,
  value,
});
const add = (name: string, value: E = 1): Program[number] => ({
  type: "change",
  name,
  value,
});
const write = (value: E): Program[number] => ({ type: "write", value });
const rep = (count: E, body: Program): Program[number] => ({
  type: "repeat",
  count,
  body,
});
const choose = (
  condition: E,
  then: Program,
  otherwise: Program = [],
): Program[number] => ({
  type: "if",
  condition:
    typeof condition === "object" &&
    !Array.isArray(condition) &&
    condition.kind === "sensor"
      ? condition.sensor
      : condition,
  then,
  otherwise,
});
const sensor = (
  sensor: "station" | "goal" | "path" | "water" | "switch" | "carrot",
): E => ({ kind: "sensor", sensor });
const loop = (
  condition: E,
  body: Program,
  negate = false,
): Program[number] => ({
  type: "while",
  condition:
    typeof condition === "object" &&
    !Array.isArray(condition) &&
    condition.kind === "sensor"
      ? condition.sensor
      : condition,
  body,
  negate,
});
const each = (
  name: string,
  start: E,
  end: E,
  body: Program,
  step?: E,
): Program[number] => ({
  type: "for",
  name,
  start,
  end,
  body,
  ...(step === undefined ? {} : { step }),
});
const define = (
  name: string,
  params: string[],
  body: Program,
): Program[number] => ({ type: "define", name, params, body });
const call = (name: string, ...args: E[]): Program[number] => ({
  type: "call",
  name,
  args,
});
const append = (name: string, value: E): Program[number] => ({
  type: "append",
  name,
  value,
});
const put = (name: string, index: E, value: E): Program[number] => ({
  type: "setItem",
  name,
  index,
  value,
});
const stationStep: Program = [interact(), move()];
const parcelPair: Program = [interact(), move(), interact(), move()];
const corner: Program = [move(), left(), move(), right()];
// Leerfeld vor dem ersten Beet und zwischen den Beeten.
const gapRoute: Program = [
  move(),
  interact(),
  move(),
  move(),
  interact(),
  move(),
];
// Eine Reihe: drei Stationen, danach der Rückweg über die untere Bahn zur nächsten Reihe (zwei Felder weiter, dazwischen liegt Wasser).
const lampRow: Program = [
  repeat(3, stationStep),
  right(),
  move(),
  right(),
  ...moves(3),
  left(),
  ...moves(2),
  left(),
];
// Beete mit je einem Leerfeld dahinter: die Reihe ist sechs Felder breit.
const gapRow: Program = [
  repeat(3, [interact(), move(), move()]),
  right(),
  move(),
  right(),
  ...moves(6),
  left(),
  ...moves(2),
  left(),
];
// Hin- und Rückreihe: beide Reihen tragen Stationen.
const zigzagRow: Program = [
  repeat(2, stationStep),
  right(),
  move(),
  right(),
  repeat(2, stationStep),
  left(),
  move(),
  left(),
];
// Ein Auftrag: Abholung und Lieferung, danach `gap` Leerfelder bis zum nächsten Auftrag.
const job = (gap: number): Program => [...parcelPair, ...moves(gap)];
const signalRow = (n: number): Program =>
  Array.from({ length: n }, () => stationStep).flat();
const route = (
  p: Program,
  kinds: Parameters<typeof stationCase>[2] = ["beacon"],
  options: Parameters<typeof stationCase>[3] = {},
) => stationCase("Deine Stationen", p, kinds, options);
const data = (
  inputs: import("./engine.ts").Value[],
  output: import("./engine.ts").Value[],
  initialVariables: Record<string, import("./engine.ts").Value> = {},
): WorldCase =>
  routeCase("Nutrottos Werkstatt", [], {
    inputs,
    initialVariables,
    expected: { position: "start", collected: 0, output },
  });
/** A data case with a telling name (graded when `authoredCases` is set). */
const named = (name: string, item: WorldCase): WorldCase => ({
  ...item,
  name,
});
const language = (chapter: number) => [
  "move",
  "left",
  "right",
  ...(chapter >= 4 ? ["repeat"] : []),
  ...(chapter >= 6 ? ["if", "senseHere"] : []),
  ...(chapter >= 7 ? ["while"] : []),
  ...(chapter >= 8 ? ["set", "change", "math", "logic", "write"] : []),
  ...(chapter >= 9 ? ["for"] : []),
  ...(chapter >= 10 ? ["define", "call"] : []),
  ...(chapter >= 11 ? ["read", "number", "textPart", "length"] : []),
  ...(chapter >= 12 ? ["lists", "append", "setItem", "item"] : []),
];
interface Lesson {
  id: string;
  title: string;
  chapter: number;
  role?: "core" | "challenge" | "transfer";
  concept: string;
  description: string;
  cases: WorldCase[];
  solution: Program;
  starter?: Program;
  requirements?: Requirements;
  available?: string[];
  /** Blöcke, die bewusst als Ablenker im Vorrat bleiben (höchstens zwei). */
  distractors?: string[];
  tips: [string, string, string];
  /** Version 2 ersetzt den Lernschritt; alter Fortschritt zählt dann nicht mehr. */
  version?: number;
}
function lesson(m: Lesson): Task {
  const first = m.cases[0];
  const task: Task = {
    ...first,
    id: m.id,
    title: m.title,
    subtitle: m.concept,
    description: m.description,
    concept: m.concept,
    difficulty:
      m.role === "core" || !m.role
        ? Math.min(3, 1 + Math.floor((m.chapter - 1) / 5))
        : 3,
    chapterId: `kapitel-${m.chapter}`,
    role: m.role ?? "core",
    version: m.version ?? 1,
    available: [
      ...new Set([
        ...(m.available ?? language(m.chapter)),
        ...(m.chapter >= 8 ? ["set", "logic"] : []),
      ]),
    ],
    ...(m.distractors ? { distractors: m.distractors } : {}),
    hint: "",
    tips: m.tips,
    starter: sourceIds(toOwnTile(m.starter ?? []), `${m.id}:starter`),
    solution: sourceIds(toOwnTile(m.solution), `${m.id}:solution`),
    cases: m.cases.map((world, index) => ({
      ...world,
      id: `${m.id}-welt-${index + 1}`,
    })),
    check: buildCheck(m.id, m.concept),
    requirements: m.requirements,
    optimalSteps: 0,
  };
  // Reference metadata only; scoring still executes the learner's program independently.
  task.optimalSteps = runProgram(
    { ...task, cases: undefined, requirements: undefined },
    task.solution,
  ).steps;
  return task;
}
const lessons: Lesson[] = [
  // 1 — Aktionen kennenlernen, noch ohne Schleifen oder Bedingungen.
  {
    id: "erste-laterne",
    title: "Licht an!",
    chapter: 1,
    concept: "Aktion vor Bewegung",
    description:
      "Schalte die Laterne direkt vor Nutrotto ein. Gehe danach zur Fahne. Benutzen und Gehen sind zwei verschiedene Befehle.",
    cases: [route(stationStep)],
    solution: stationStep,
    tips: [
      "Nutrotto muss vor der Laterne stehen.",
      "Hat sich Nutrottos Position verändert, nachdem {er} die Laterne benutzt hat?",
      "Nach dem Einschalten liegt die Fahne direkt vor Nutrotto.",
    ],
  },
  {
    id: "erstes-blumenbeet",
    title: "Blumen mit Lücken",
    chapter: 1,
    role: "challenge",
    version: 2,
    concept: "Aktion nur an der Station",
    description:
      "Gieße beide Beete. Vor dem ersten Beet und zwischen den Beeten liegt je ein Leerfeld, auf dem es nichts zu tun gibt.",
    cases: [route(gapRoute, ["garden"])],
    solution: gapRoute,
    tips: [
      "Prüfe bei jedem Schritt, ob vor Nutrotto schon ein Beet liegt.",
      "Auf einem Leerfeld brauchst du nur „vorwärts“.",
      "Zähle die Felder bis zum ersten Beet. Gegossen wird nur, wenn ein Beet direkt vor Nutrotto liegt.",
    ],
  },
  {
    id: "erstes-paket",
    title: "Die erste Lieferung",
    chapter: 1,
    concept: "Aufnehmen vor Abgeben",
    description:
      "Hole das Paket an der braunen Abholstation ab. Liefere es an der blauen Paketstation ab und gehe zur Fahne. Benutze jede Station direkt davor.",
    cases: [walkCase("Deine Stationen", "pFdFLF")],
    solution: walkSolution("pFdFLF"),
    tips: [
      "Was trägt Nutrotto, wenn {er} am Start losgeht?",
      "Die braune Station gibt, die blaue Station nimmt ein Paket.",
      "Plane in drei Teilen: bis zur Abholung, bis zur Lieferung und von dort zur Fahne.",
    ],
  },
  {
    id: "licht-vor-schritt",
    title: "Zu früh losgelaufen",
    chapter: 1,
    concept: "Reihenfolge reparieren",
    description:
      "Der Starter läuft los, bevor die Laterne leuchtet. Bringe die Befehle in die richtige Reihenfolge, sodass die Laterne eingeschaltet wird und Nutrotto zur Fahne kommt.",
    cases: [walkCase("Deine Stationen", "bFLFF")],
    starter: commandsOf("FbLFF"),
    solution: walkSolution("bFLFF"),
    requirements: { editLimit: 2 },
    tips: [
      "Führe den Starter im Einzelschritt aus und achte auf die Laterne.",
      "Welches Feld liegt vor Nutrotto, wenn {er} den Schritt gemacht hat?",
      "Vertausche vorwärts und Station benutzen.",
    ],
  },
  {
    id: "paket-zurueck",
    title: "Kurier auf dem Rückweg",
    chapter: 1,
    role: "challenge",
    concept: "Drehen und zurückliefern",
    description:
      "Hole das Paket am Ende des Stegs ab. Drehe um und liefere es an der anderen Station. Nutrotto soll an der Lieferung enden.",
    cases: [
      route(
        [move(), interact(), left(), left(), move(), interact(), move()],
        ["pickup", "delivery"],
      ),
    ],
    solution: [move(), interact(), left(), left(), move(), interact(), move()],
    tips: [
      "Die Abholung steht zwei Felder vor dem Start.",
      "Zweimal links dreht Nutrotto um.",
      "Gehe einmal, hole ab, drehe zweimal links, gehe einmal, liefere und gehe nochmals.",
    ],
  },
  {
    id: "lampen-um-die-ecke",
    title: "Lichter hinter der Ecke",
    chapter: 1,
    role: "challenge",
    concept: "Blickrichtung verfolgen",
    description:
      "Schalte die beiden Laternen ein. Zwischen ihnen liegt eine Linkskurve. Nutrotto muss bei jedem Benutzen zur Laterne schauen.",
    cases: [route([interact(), move(), left(), interact(), move()])],
    solution: [interact(), move(), left(), interact(), move()],
    tips: [
      "Wohin schaut Nutrotto nach der Kurve, und wo liegt die zweite Laterne?",
      "Drehe erst, nachdem {er} die erste Laterne benutzt und den Schritt gemacht hat.",
      "Zwei Laternen, eine Kurve: Überlege, ob die Drehung vor oder nach dem Schritt kommt.",
    ],
  },
  {
    id: "blumen-ohne-fahne",
    title: "Nur die Blumen zählen",
    chapter: 1,
    role: "challenge",
    concept: "Zielzustand statt Zielort",
    description:
      "Gieße alle drei Beete. Nutrotto muss kein bestimmtes Feld erreichen.",
    cases: [route(signalRow(3), ["garden"], { expected: { position: false } })],
    solution: [...signalRow(2), interact()],
    requirements: { maxActions: 5 },
    tips: [
      "Was muss am Ende wahr sein: Wo Nutrotto steht oder wie es den Beeten geht?",
      "Nach dem Gießen des letzten Beets ist die Aufgabe erledigt.",
      "Benutzen und gehen zweimal; dann nur noch benutzen.",
    ],
  },
  {
    id: "drei-lampen-fuenf-bloecke",
    title: "Nur die passenden Lichter",
    chapter: 1,
    role: "challenge",
    concept: "Ausgewählte Zielzustände",
    description:
      "Schalte nur die erste und die dritte Laterne ein. Die mittlere bleibt aus. Nutrotto darf auf beliebigem Feld enden; höchstens vier Aktionen sind erlaubt.",
    cases: [
      route(signalRow(3), ["beacon"], {
        expected: { position: false, serviced: ["station-1", "station-3"] },
      }),
    ],
    solution: [interact(), move(), move(), interact()],
    requirements: { maxActions: 4 },
    tips: [
      "Lies die Aufgabe genau: Welche Laterne soll leuchten, welche nicht?",
      "An der zweiten Laterne gehst du ohne Aktion vorbei.",
      "Benutzen, zweimal vorwärts, benutzen. Danach ist keine weitere Bewegung nötig.",
    ],
  },
  // 2 — räumliche Planung und mehrere Teilziele.
  {
    id: "beete-zwei-kurven",
    title: "Der Blumenwinkel",
    chapter: 2,
    concept: "Mehrteilige Sequenz",
    description:
      "Gieße die drei Beete entlang des Weges mit einer Linkskurve und einer Rechtskurve. Erreiche anschließend die Fahne.",
    cases: [
      route(
        [
          interact(),
          move(),
          left(),
          interact(),
          move(),
          right(),
          interact(),
          move(),
        ],
        ["garden"],
      ),
    ],
    solution: [
      interact(),
      move(),
      left(),
      interact(),
      move(),
      right(),
      interact(),
      move(),
    ],
    tips: [
      "Markiere im Kopf die beiden Drehpunkte.",
      "Benutzen kommt jeweils vor dem Schritt auf das Beet.",
      "Gieße und gehe, links; gieße und gehe, rechts; gieße und gehe.",
    ],
  },
  {
    id: "paket-um-die-ecke",
    title: "Lieferung ums Eck",
    chapter: 2,
    concept: "Zwei Teilaufgaben planen",
    description:
      "Hole das Paket ab und liefere es hinter der Rechtskurve. An der Fahne soll Nutrotto kein Paket mehr tragen.",
    cases: [
      route(
        [interact(), move(), right(), move(), interact(), move()],
        ["pickup", "delivery"],
      ),
    ],
    solution: [interact(), move(), right(), move(), interact(), move()],
    tips: [
      "Plane erst die Abholung, dann die Lieferung.",
      "Die blaue Station steht hinter der Kurve.",
      "Abholen, vorwärts, rechts, vorwärts, liefern, vorwärts.",
    ],
  },
  {
    id: "laternen-und-blumen",
    title: "Licht und Wasser",
    chapter: 2,
    concept: "Gleicher Befehl, andere Wirkung",
    description:
      "Schalte die Laterne ein und gieße die beiden Blumenbeete. Der Befehl Station benutzen wirkt passend zur Station vor Nutrotto.",
    cases: [
      route(
        [
          interact(),
          move(),
          move(),
          interact(),
          move(),
          left(),
          interact(),
          move(),
        ],
        ["beacon", "garden", "garden"],
      ),
    ],
    solution: [
      interact(),
      move(),
      move(),
      interact(),
      move(),
      left(),
      interact(),
      move(),
    ],
    tips: [
      "Ein leeres Feld braucht keine Aktion.",
      "Vor dem ersten Beet liegen zwei Schritte.",
      "Benutzen, zweimal vorwärts, benutzen, vorwärts, links, benutzen, vorwärts.",
    ],
  },
  {
    id: "post-zwei-pakete",
    title: "Zwei Pakete im Gepäck",
    chapter: 2,
    concept: "Zustand verändert sich",
    description:
      "Hole an der Abholung zwei Pakete ab. Liefere an jeder der beiden blauen Stationen eines. Erreiche die Fahne mit leerem Gepäck.",
    cases: [
      route(signalRow(3), ["pickup", "delivery", "delivery"], {
        quantities: [2, 1, 1],
      }),
    ],
    solution: signalRow(3),
    tips: [
      "Die Abholstation enthält zwei Pakete.",
      "Wie viele Pakete trägt Nutrotto nach der Abholung und nach jeder Lieferung?",
      "Benutze alle drei Stationen in der Reihenfolge des Weges.",
    ],
  },
  {
    id: "lichter-treppenweg",
    title: "Die Lichtertreppe",
    chapter: 2,
    role: "challenge",
    version: 2,
    concept: "Relative Richtungen",
    description:
      "Schalte an jeder der drei Stufen die Laterne ein und folge dem Treppenweg. Ende an der Fahne.",
    cases: [
      route(
        Array.from({ length: 3 }, () => [
          interact(),
          move(),
          left(),
          move(),
          right(),
        ]).flat(),
      ),
    ],
    solution: Array.from({ length: 3 }, () => [
      interact(),
      move(),
      left(),
      move(),
      right(),
    ]).flat(),
    tips: [
      "Nach jeder Stufe schaut Nutrotto wieder in dieselbe Richtung.",
      "Eine Stufe besteht aus fünf Befehlen.",
      "Benutzen, vorwärts, links, vorwärts, rechts; diesen Ablauf dreimal hintereinander.",
    ],
  },
  {
    id: "erste-bruecke-ohne-schleife",
    title: "Der kleine Bach",
    chapter: 2,
    role: "challenge",
    concept: "Bauen vor Betreten",
    description:
      "Baue eine Brücke auf der markierten Wasserstelle. Gehe über die Brücke und erreiche die Fahne am gegenüberliegenden Ufer. Die Schilfbrücke trägt nur einmal: Sobald Nutrotto sie verlässt, sinkt sie wieder.",
    cases: [
      (() => {
        const w = straight("Kleiner Bach", 2);
        const p = { x: w.start.x + 1, z: w.start.z };
        const grid = w.world.map((r) => r.split(""));
        grid[p.z][p.x] = "~";
        return {
          ...w,
          world: grid.map((r) => r.join("")),
          bridges: [p],
          expected: { ...w.expected, built: "all" as const },
        };
      })(),
    ],
    available: [...language(2), "build"],
    solution: [build(), move(), move()],
    tips: [
      "Was passiert, wenn Nutrotto auf ein Wasserfeld ohne Brücke tritt?",
      "Bauen wirkt auf das Feld direkt vorne.",
      "Baue, gehe über die Brücke und gehe ans Ufer.",
    ],
  },
  {
    id: "garten-ruecklieferung",
    title: "Blumen und Rücklieferung",
    chapter: 2,
    role: "challenge",
    concept: "Mehrere Ziele koordinieren",
    description:
      "Gieße das Beet, hole das Paket dahinter ab und liefere es links neben dem Weg. Erreiche danach die Fahne.",
    cases: [
      route(
        [interact(), move(), interact(), move(), left(), interact(), move()],
        ["garden", "pickup", "delivery"],
      ),
    ],
    solution: [
      interact(),
      move(),
      interact(),
      move(),
      left(),
      interact(),
      move(),
    ],
    tips: [
      "Die Blumen und die Abholung brauchen denselben Aktionsblock.",
      "Nach der Abholung gehe erst ein Feld, bevor du links drehst.",
      "Gießen, gehen, abholen, gehen, links, liefern, gehen.",
    ],
  },
  {
    id: "paket-ohne-umweg",
    title: "Expresslieferung",
    chapter: 2,
    role: "challenge",
    concept: "Wegbudget",
    description:
      "Hole und liefere das Paket. Zwischen den Stationen liegen drei Schritte. Nutze höchstens fünf Aktionen und ende vor der Lieferstation.",
    cases: [
      route(
        [interact(), ...moves(3), interact(), move()],
        ["pickup", "delivery"],
        { expected: { position: false } },
      ),
    ],
    solution: [interact(), ...moves(3), interact()],
    requirements: { maxActions: 5 },
    tips: [
      "Nach der Lieferung musst du nicht weitergehen.",
      "Zwei Stationsaktionen und drei Schritte reichen.",
      "Abholen, dreimal vorwärts, liefern.",
    ],
  },
  // 3 — vorhandene fehlerhafte Pläne gezielt ändern.
  {
    id: "debug-laterne",
    title: "Eine Laterne fehlt",
    chapter: 3,
    concept: "Fehlende Aktion",
    description:
      "Der Starter schaltet nur die erste Laterne ein. Ergänze die fehlende Aktion vor der zweiten und erreiche die Fahne.",
    cases: [walkCase("Deine Stationen", "bFbFF")],
    starter: commandsOf("bFFF"),
    solution: walkSolution("bFbFF"),
    requirements: { editLimit: 1 },
    tips: [
      "Beobachte die zweite Laterne im Einzelschritt.",
      "Vergleiche die Befehle mit der Aufgabe: Was kommt zu wenig vor?",
      "Füge Station benutzen an der Stelle ein, an der Nutrotto direkt vor der zweiten Laterne steht.",
    ],
  },
  {
    id: "debug-paket-reihenfolge",
    title: "Lieferung ohne Gepäck?",
    chapter: 3,
    version: 2,
    concept: "Tracetabelle: Zustand mitschreiben",
    description:
      "Im Starter stehen zwei Befehle in der falschen Reihenfolge. Notiere nach jedem Befehl, was Nutrotto trägt, finde die erste falsche Zeile und repariere den Plan mit höchstens einem Tausch.",
    cases: [route(parcelPair, ["pickup", "delivery"])],
    starter: [move(), interact(), interact(), move()],
    solution: parcelPair,
    requirements: { editLimit: 2 },
    tips: [
      "Lege eine Tabelle an: Befehl, Position, Gepäck.",
      "Suche die Zeile, in der das Gepäck zum ersten Mal nicht zum Plan passt.",
      "Tausche die ersten beiden Blöcke: erst Station benutzen, dann vorwärts.",
    ],
  },
  {
    id: "debug-drehung-im-garten",
    title: "Die falsche Kurve",
    chapter: 3,
    concept: "Erste Abweichung finden",
    description:
      "Nutrotto dreht im Starter nach rechts statt nach links. Ändere genau diesen Befehl und gieße beide Beete.",
    cases: [walkCase("Deine Stationen", "gFLFgF")],
    starter: commandsOf("gFRFgF"),
    solution: walkSolution("gFLFgF"),
    requirements: { editLimit: 1 },
    distractors: ["right"],
    tips: [
      "Die erste Station funktioniert bereits.",
      "Die Drehung bestimmt, in welche Richtung Nutrotto danach schaut und geht.",
      "Ersetze rechts drehen durch links drehen.",
    ],
  },
  {
    id: "debug-doppelt-benutzen",
    title: "Einmal reicht",
    chapter: 3,
    concept: "Unnötige Aktion entfernen",
    description:
      "Der Starter gießt das erste Beet zweimal und hält an. Entferne den überflüssigen Block; beide Beete sollen blühen.",
    cases: [route(signalRow(2), ["garden"])],
    starter: [interact(), interact(), move(), interact(), move()],
    solution: signalRow(2),
    requirements: { editLimit: 1 },
    tips: [
      "Wie oft steht Benutzen am ersten Beet, und wie oft wird es gebraucht?",
      "Die Fehlermeldung erscheint noch vor dem ersten Schritt.",
      "Lösche einen der beiden ersten Benutzen-Blöcke.",
    ],
  },
  {
    id: "debug-lieferung-zwei-fehler",
    title: "Kurierplan mit zwei Fehlern",
    chapter: 3,
    role: "challenge",
    version: 2,
    concept: "Fehler einzeln beheben",
    description:
      "Im Starter fehlen die Abholung und die Linksdrehung. Repariere die Fehler nacheinander: Starte nach jeder Änderung neu und beobachte, wohin die Meldung wandert.",
    cases: [
      route(
        [interact(), move(), left(), interact(), move()],
        ["pickup", "delivery"],
      ),
    ],
    starter: [move(), interact(), move()],
    solution: [interact(), move(), left(), interact(), move()],
    requirements: { editLimit: 2 },
    tips: [
      "Ändere nur die Stelle, an der die erste Fehlermeldung erscheint.",
      "Nach der Reparatur zeigt der Einzelschritt einen neuen Fehler weiter hinten.",
      "Ergänze Benutzen am Start und links drehen nach dem ersten Schritt.",
    ],
  },
  {
    id: "debug-blumen-zielzustand",
    title: "Fahne erreicht, trotzdem falsch",
    chapter: 3,
    role: "challenge",
    concept: "Korrektheit hat mehrere Ziele",
    description:
      "Der Starter erreicht die Fahne, lässt aber beide Beete trocken. Ergänze höchstens zwei Aktionen, damit auch der Garten fertig ist.",
    cases: [
      route([interact(), move(), move(), interact(), move()], ["garden"]),
    ],
    starter: moves(3),
    solution: [interact(), move(), move(), interact(), move()],
    requirements: { editLimit: 2 },
    tips: [
      "Lies die Aufgabe noch einmal: Was soll außer der Fahne erledigt sein?",
      "Beide Beete müssen gegossen werden.",
      "Ergänze Benutzen vor dem ersten und vor dem letzten Schritt.",
    ],
  },
  {
    id: "debug-bruecke",
    title: "Bauen an der falschen Stelle",
    chapter: 3,
    role: "challenge",
    version: 2,
    concept: "Gegenbeispiel: Vorbedingung einer Aktion",
    description:
      "Der Starter möchte auf Wasser treten, bevor die Brücke gebaut ist. Ordne die Befehle richtig und erreiche das andere Ufer. Im Check suchst du ein Gegenbeispiel zu einer Behauptung.",
    cases: [
      (() => {
        const w = straight("Baufehler", 2);
        const p = { x: w.start.x + 1, z: w.start.z };
        const grid = w.world.map((r) => r.split(""));
        grid[p.z][p.x] = "~";
        return {
          ...w,
          world: grid.map((r) => r.join("")),
          bridges: [p],
          expected: { ...w.expected, built: "all" as const },
        };
      })(),
    ],
    available: [...language(3), "build"],
    starter: [move(), build(), move()],
    solution: [build(), move(), move()],
    requirements: { editLimit: 2 },
    tips: [
      "Welcher Befehl scheitert im Einzelschritt als Erster?",
      "Die Brücke muss stehen, bevor Nutrotto das Wasserfeld betritt.",
      "Vertausche die ersten beiden Blöcke.",
    ],
  },
  {
    id: "debug-blick-am-ende",
    title: "Angekommen, falsch gedreht",
    chapter: 3,
    role: "challenge",
    concept: "Endrichtung als Ziel",
    description:
      "Schalte beide Laternen ein. An der Fahne soll Nutrotto wieder in {sein}e Startblickrichtung schauen. Entferne die unnötige letzte Drehung.",
    cases: [route(signalRow(2), ["beacon"], { expected: { direction: 1 } })],
    starter: [...signalRow(2), right()],
    solution: signalRow(2),
    requirements: { editLimit: 1 },
    distractors: ["right"],
    tips: [
      "Der Weg selbst ist bereits richtig.",
      "Prüfe Nutrottos Blickrichtung nach dem letzten Befehl.",
      "Lösche rechts drehen am Ende.",
    ],
  },
  // 4 — wiederkehrende Weltaktionen, ganze Rümpfe und Grenzen.
  {
    id: "lampenreihe-wiederholen",
    title: "Die Lichterkette",
    chapter: 4,
    concept: "Zweiergruppe wiederholen",
    description:
      "Schalte vier Laternen ein und erreiche die Fahne. Fasse Benutzen und Gehen in einer Wiederholung zusammen.",
    cases: [route(signalRow(4))],
    solution: [repeat(4, stationStep)],
    requirements: { types: ["repeat"], maxBlocks: 3 },
    tips: [
      "Die gleiche Zweiergruppe kommt viermal vor.",
      "Welche Befehle brauchst du für eine einzelne Laterne?",
      "Die Wiederholungszahl ist die Zahl der Laternen; der Rumpf enthält genau die Befehle für eine Laterne.",
    ],
  },
  {
    id: "blumenreihe-wiederholen",
    title: "Gießen im Takt",
    chapter: 4,
    concept: "Schleifenrumpf vervollständigen",
    description:
      "Der Starter geht durch fünf trockene Beete. Ergänze das Gießen in der Wiederholung und lass alle Beete blühen.",
    cases: [route(signalRow(5), ["garden"])],
    starter: [repeat(5, [move()])],
    solution: [repeat(5, stationStep)],
    requirements: { types: ["repeat"], editLimit: 1 },
    tips: [
      "Gehen allein gießt kein Beet.",
      "Die Aktion muss in jedem Durchlauf ausgeführt werden.",
      "Setze Station benutzen vor vorwärts in die Schleife.",
    ],
  },
  {
    id: "paketpaare-wiederholen",
    title: "Die Poststraße",
    chapter: 4,
    concept: "Vierergruppe wiederholen",
    description:
      "Drei Paare aus Abholung und Lieferung liegen hintereinander. Liefere jedes Paket mit derselben wiederholten Vierergruppe.",
    cases: [route([repeat(3, parcelPair)], ["pickup", "delivery"])],
    solution: [repeat(3, parcelPair)],
    requirements: { types: ["repeat"], maxBlocks: 5 },
    tips: [
      "Ein Auftrag umfasst zwei Stationen.",
      "Zur Gruppe gehören Abholen, Gehen, Liefern und Gehen.",
      "Wiederhole die vollständige Vierergruppe dreimal.",
    ],
  },
  {
    id: "licht-und-luecke",
    title: "Zwischen den Laternen",
    chapter: 4,
    concept: "Leerfelder in den Rumpf aufnehmen",
    description:
      "Zwischen drei Laternen liegt jeweils ein leeres Feld. Wiederhole Benutzen und zwei Schritte; erreiche die Fahne.",
    cases: [route([repeat(3, [interact(), move(), move()])])],
    solution: [repeat(3, [interact(), move(), move()])],
    requirements: { types: ["repeat"], maxBlocks: 4 },
    tips: [
      "Nicht jedes Wegfeld ist eine Station.",
      "Wie viele Felder liegen zwischen zwei Laternen, einschließlich der Laterne selbst?",
      "Ein Durchlauf erledigt genau eine Laterne und führt Nutrotto vor die nächste.",
    ],
  },
  {
    id: "lampen-treppen-schleife",
    title: "Licht auf jeder Stufe",
    chapter: 4,
    role: "challenge",
    concept: "Größere wiederholte Einheit",
    description:
      "Vier gleiche Stufen tragen je eine Laterne. Schalte sie alle ein und erreiche die Fahne mit höchstens sechs Befehlsblöcken.",
    cases: [route([repeat(4, [interact(), ...corner])])],
    solution: [repeat(4, [interact(), ...corner])],
    requirements: { types: ["repeat"], maxBlocks: 6 },
    tips: [
      "Eine Stufe endet mit derselben Blickrichtung, mit der sie begann.",
      "Die Drehungen gehören mit in den Rumpf.",
      "Schreibe zuerst die Befehle für eine einzige Stufe auf. Dieser Teil kommt in die Wiederholung.",
    ],
  },
  {
    id: "debug-wiederholung-lieferung",
    title: "Liefern gehört dazu",
    chapter: 4,
    role: "challenge",
    concept: "Rumpf statt Grenze reparieren",
    description:
      "Der Starter wiederholt nur das Abholen. Ergänze die zweite Station samt Schritt im Rumpf, sodass alle drei Lieferungen gelingen.",
    cases: [route([repeat(3, parcelPair)], ["pickup", "delivery"])],
    starter: [repeat(3, stationStep)],
    solution: [repeat(3, parcelPair)],
    requirements: { types: ["repeat"], editLimit: 2 },
    tips: [
      "Die Anzahl drei ist richtig.",
      "Was erledigt ein Durchlauf im Starter, und was müsste er erledigen?",
      "Ergänze hinten im Rumpf ein zweites Benutzen und Vorwärts.",
    ],
  },
  {
    id: "blumen-zwei-serien",
    title: "Zwei Gießrhythmen",
    chapter: 4,
    role: "challenge",
    concept: "Zwei Schleifen mit verschiedenen Rümpfen",
    description:
      "Gieße zuerst drei direkt benachbarte Beete, danach zwei Beete mit je einem Leerfeld dahinter. Nutze zwei passende Wiederholungen.",
    cases: [
      route(
        [repeat(3, stationStep), repeat(2, [interact(), move(), move()])],
        ["garden"],
      ),
    ],
    solution: [repeat(3, stationStep), repeat(2, [interact(), move(), move()])],
    requirements: { types: ["repeat"], maxBlocks: 7 },
    tips: [
      "Vergleiche den Weg vor und nach dem dritten Beet.",
      "Benutze je eine Schleife pro Abschnitt.",
      "Dreimal benutzen und gehen; danach zweimal benutzen und zwei Schritte.",
    ],
  },
  // 5 — echte Verschachtelung, wiederkehrende Reihenwechsel.
  {
    id: "laternen-zwei-reihen",
    title: "Die Lichtanlage",
    chapter: 5,
    concept: "Innere Aktionen, äußerer Reihenwechsel",
    description:
      "Erledige zwei Reihen mit je drei Laternen. Gehe nach jeder Reihe über den Rückweg zum nächsten Start. Nutze eine innere und eine äußere Wiederholung.",
    cases: [route([repeat(2, lampRow)], ["beacon"])],
    solution: [repeat(2, lampRow)],
    requirements: { types: ["repeat"], nested: true },
    tips: [
      "Die innere Schleife erledigt drei Stationen.",
      "Der Rückweg gehört in den äußeren Rumpf.",
      "Innen dreimal benutzen und gehen; danach rechts, gehen, rechts, drei Schritte, links, zweimal gehen, links. Alles zweimal.",
    ],
  },
  {
    id: "beet-reihen-giessen",
    title: "Beete mit Lücken in zwei Reihen",
    chapter: 5,
    version: 2,
    concept: "Rückweg so breit wie die Reihe",
    description:
      "Gieße zwei Reihen mit je drei Beeten; hinter jedem Beet liegt ein Leerfeld. Gehe nach jeder Reihe über den Rückweg zum nächsten Start. Nutze eine innere und eine äußere Wiederholung.",
    cases: [route([repeat(2, gapRow)], ["garden"])],
    solution: [repeat(2, gapRow)],
    requirements: { types: ["repeat"], nested: true },
    tips: [
      "Wie breit ist eine Reihe mit Beeten und Leerfeldern?",
      "Der Rückweg gehört in den äußeren Rumpf und muss die ganze Reihe zurücklegen.",
      "Innen dreimal: benutzen, vorwärts, vorwärts. Außen: rechts, vorwärts, rechts, den Rückweg gehen, links, zweimal vorwärts, links.",
    ],
  },
  {
    id: "post-zwei-touren",
    title: "Zwei Posttouren",
    chapter: 5,
    concept: "Verschachtelte Auftragsgruppen",
    description:
      "Erledige zweimal drei Paketpaare. Dieselbe Stufe nach links liegt zwischen den beiden Touren und nach der zweiten Tour; am Ende steht die Fahne. Wiederhole die Pakete innen und die vollständige Tour außen.",
    cases: [
      route(
        [repeat(2, [repeat(3, parcelPair), left(), move(), right()])],
        ["pickup", "delivery"],
      ),
    ],
    solution: [repeat(2, [repeat(3, parcelPair), left(), move(), right()])],
    requirements: { nested: true },
    tips: [
      "Ein Paketpaar bleibt die Vierergruppe aus dem letzten Kapitel.",
      "Nach drei Paaren kommt der Tourwechsel.",
      "Außen zweimal; innen dreimal abholen, gehen, liefern, gehen; danach links, gehen, rechts.",
    ],
  },
  {
    id: "debug-lichtanlage",
    title: "Nur eine Reihe leuchtet",
    chapter: 5,
    role: "challenge",
    concept: "Äußere Schleifengrenze",
    description:
      "Der Starter schaltet nur die erste von zwei Laternenreihen ein. Ändere genau eine Wiederholungszahl.",
    cases: [
      route([repeat(2, [repeat(2, stationStep), left(), move(), right()])]),
    ],
    starter: [repeat(1, [repeat(2, stationStep), left(), move(), right()])],
    solution: [repeat(2, [repeat(2, stationStep), left(), move(), right()])],
    requirements: { nested: true, editLimit: 1 },
    tips: [
      "Zähle, wie viele Reihen im Starter leuchten.",
      "Die äußere Schleife bestimmt die Zahl der Reihen.",
      "Ändere die äußere Zahl von eins auf zwei.",
    ],
  },
  {
    id: "licht-raster-drei",
    title: "Hin und zurück leuchten",
    chapter: 5,
    role: "challenge",
    version: 2,
    concept: "Zwei innere Schleifen in einer äußeren",
    description:
      "Schalte vier Reihen mit je zwei Laternen im Zickzack ein: eine Reihe hin, eine Reihe tiefer zurück, dann wieder hin und zurück. Fasse jedes Hin-und-zurück-Paar in der äußeren Wiederholung zusammen.",
    cases: [route([repeat(2, zigzagRow)])],
    solution: [repeat(2, zigzagRow)],
    requirements: { nested: true },
    tips: [
      "Ein Paar besteht aus einer Hinreihe und einer Rückreihe.",
      "Die Rückreihe ist selbst eine innere Schleife mit Laternen.",
      "Außen zweimal: innen zweimal benutzen und gehen, rechts, gehen, rechts, wieder innen zweimal benutzen und gehen, links, gehen, links.",
    ],
  },
  {
    id: "blumen-dreifache-gruppe",
    title: "Garten aus Gartengruppen",
    chapter: 5,
    role: "challenge",
    concept: "Drei Schleifenebenen",
    description:
      "Gieße zwei Gartenabschnitte mit je zwei Gruppen aus zwei Beeten. Zwischen den Abschnitten geht Nutrotto eine Stufe links. Nutze drei verschachtelte Wiederholungen.",
    cases: [
      route(
        [
          repeat(2, [
            repeat(2, [repeat(2, stationStep)]),
            left(),
            move(),
            right(),
          ]),
        ],
        ["garden"],
      ),
    ],
    solution: [
      repeat(2, [repeat(2, [repeat(2, stationStep)]), left(), move(), right()]),
    ],
    requirements: { nested: true },
    tips: [
      "Wie viele Ebenen hat die Verschachtelung, und wie oft läuft jede?",
      "Die beiden inneren Ebenen brauchen nur den Stationsschritt.",
      "Außen zwei Abschnitte, darin zweimal zwei Stationsschritte; dann links, vorwärts, rechts.",
    ],
  },
  {
    id: "pakete-wechselnde-gruppen",
    title: "Posthof und Nebenstraße",
    chapter: 5,
    role: "challenge",
    concept: "Verschachtelung mit verschiedenem Tempo",
    description:
      "Erledige zwei Touren mit je zwei Paketpaaren. Nach jeder Tour liegen zwei Leerfelder. Fasse die vollständige Tour außen zusammen.",
    cases: [
      route(
        [repeat(2, [repeat(2, parcelPair), repeat(2, [move()])])],
        ["pickup", "delivery"],
      ),
    ],
    solution: [repeat(2, [repeat(2, parcelPair), repeat(2, [move()])])],
    requirements: { nested: true, maxBlocks: 9 },
    tips: [
      "Die Leerfelder sind keine Lieferstationen.",
      "Jede Tour hat eine Paket-Schleife und eine Weg-Schleife.",
      "Außen zweimal: innen zwei Paketpaare, danach innen zwei Vorwärts-Schritte.",
    ],
  },
  {
    id: "debug-giessen-innen",
    title: "Gießen außerhalb der Schleife",
    chapter: 5,
    role: "challenge",
    concept: "Aktion in den inneren Rumpf verschieben",
    description:
      "Im Starter wird nur das erste Beet jeder Gruppe gegossen. Repariere die Verschachtelung, damit alle sechs Beete blühen.",
    cases: [
      route(
        [repeat(2, [repeat(3, stationStep), left(), move(), right()])],
        ["garden"],
      ),
    ],
    starter: [
      repeat(2, [interact(), repeat(3, [move()]), left(), move(), right()]),
    ],
    solution: [repeat(2, [repeat(3, stationStep), left(), move(), right()])],
    requirements: { nested: true, editLimit: 2 },
    tips: [
      "Gießen muss für jedes Beet erfolgen.",
      "Die Aktion gehört in die innere Schleife vor Gehen.",
      "Verschiebe Benutzen von vor der Dreier-Schleife in deren Rumpf.",
    ],
  },
  // 6 — Prüfungen mit positiven und negativen Situationen.
  {
    id: "licht-nur-an-stationen",
    title: "Laternen und Beete trotz Lücken",
    chapter: 6,
    version: 2,
    concept: "Station vorne prüfen",
    description:
      "Erledige alle Stationen und erreiche die Fahne. Dazwischen liegen leere Wegfelder. Prüfe vor jedem Schritt mit „Station vorne?“, ob vorne eine offene Station steht.",
    cases: [
      stepCase("Laternen und Beete", [
        "lamp",
        "none",
        "garden",
        "lamp",
        "none",
      ]),
    ],
    solution: [repeat(5, [choose(sensor("station"), [interact()]), move()])],
    requirements: { types: ["if", "interact"] },
    tips: [
      "Was liegt vor Nutrotto, wenn die Bedingung nicht zutrifft?",
      "Station benutzen ist nur erlaubt, wenn dort eine offene Station steht.",
      "Der Rumpf braucht eine Prüfung mit dem Stationssensor; der Schritt nach vorn gehört in jeden Durchlauf, auch auf Leerfeldern.",
    ],
  },
  {
    id: "giessen-nur-am-beet",
    title: "Ernte und Laternen",
    chapter: 6,
    version: 2,
    concept: "Zwei Sensoren, zwei Aktionen",
    description:
      "Sammle alle Karotten, schalte alle Laternen ein und erreiche die Fahne. Auf dem Weg wechseln leere Felder, Karotten und Laternen. Prüfe vor jedem Schritt, was vorne liegt.",
    cases: [
      stepCase("Ernte und Licht", ["carrot", "lamp", "none", "carrot", "lamp"]),
      stepCase("Licht und Ernte", ["lamp", "none", "carrot", "lamp", "carrot"]),
    ],
    available: [...language(6), "collect"],
    solution: [
      repeat(5, [
        choose(sensor("carrot"), [collect()]),
        choose(sensor("station"), [interact()]),
        move(),
      ]),
    ],
    requirements: { types: ["if", "collect", "interact"] },
    tips: [
      "Karotten und Laternen sind verschiedene Dinge am Weg.",
      "Jede Sorte braucht ihren eigenen Sensor und ihre eigene Aktion.",
      "Zwei Sensoren, zwei Prüfungen: Jede löst ihre eigene Aktion aus. Der Schritt nach vorn folgt am Ende jedes Durchlaufs.",
    ],
  },
  {
    id: "kurier-mit-leerfeldern",
    title: "Brücke oder Licht?",
    chapter: 6,
    role: "challenge",
    version: 2,
    concept: "Sonst-wenn-Kette",
    description:
      "Vor Nutrotto liegt entweder Wasser, eine Laterne oder ein leeres Feld. Überbrücke das Wasser, schalte die Laterne ein, sonst tu nichts. Setze dazu in den Sonst-Zweig eine zweite Prüfung.",
    cases: [
      stepCase("Wasser und Laternen", [
        "lamp",
        "water",
        "none",
        "water",
        "lamp",
      ]),
    ],
    available: [...language(6), "build"],
    solution: [
      repeat(5, [
        choose(
          sensor("water"),
          [build()],
          [choose(sensor("station"), [interact()])],
        ),
        move(),
      ]),
    ],
    requirements: { types: ["if", "build", "interact"] },
    tips: [
      "Vor Nutrotto trifft höchstens einer der drei Fälle zu.",
      "Hänge die zweite Prüfung in den Sonst-Zweig der ersten.",
      "Der Schritt nach vorne gehört nicht in die Prüfungen: Er passiert in jedem Durchlauf, egal was vor Nutrotto lag.",
    ],
  },
  {
    id: "bauen-wenn-wasser",
    title: "Land oder Brücke?",
    chapter: 6,
    concept: "Aktion nach Sensorwert",
    description:
      "Überquere den Weg mit den markierten Wasserstellen. Baue nur, wenn vorne unüberbrücktes Wasser liegt. Erreiche die Fahne.",
    cases: [1, 2].map((at) => {
      const w = straight("Land und Bach", 3);
      const p = { x: w.start.x + at, z: w.start.z };
      const grid = w.world.map((r) => r.split(""));
      grid[p.z][p.x] = "~";
      return {
        ...w,
        world: grid.map((r) => r.join("")),
        bridges: [p],
        expected: { ...w.expected, built: "all" as const },
      };
    }),
    available: [...language(6), "build"],
    solution: [repeat(3, [choose(sensor("water"), [build()]), move()])],
    requirements: { types: ["if", "build"] },
    tips: [
      "Was passiert, wenn du auf trockenem Land baust?",
      "Die Prüfung gehört vor den Schritt.",
      "Für jedes Feld des Wegs: wenn „Wasser vorne?“, Brücke bauen; danach vorwärts.",
    ],
  },
  {
    id: "debug-station-sonst",
    title: "Nicht in den falschen Zweig",
    chapter: 6,
    role: "challenge",
    concept: "Dann und Sonst unterscheiden",
    description:
      "Der Starter benutzt eine Station nur, wenn dort keine steht. Repariere die Zweige, sodass alle Laternen eingeschaltet werden.",
    cases: [route([interact(), move(), move(), interact(), move()])],
    starter: [repeat(3, [choose(sensor("station"), [], [interact()]), move()])],
    solution: [repeat(3, [choose(sensor("station"), [interact()]), move()])],
    requirements: { types: ["if"], editLimit: 2 },
    tips: [
      "Die Bedingung ist bereits richtig.",
      "Die Aktion gehört zum wahren Fall.",
      "Verschiebe „Station benutzen“ vom Sonst-Zweig in den Dann-Zweig.",
    ],
  },
  {
    id: "station-oder-ecke",
    title: "Licht oder Kurve",
    chapter: 6,
    role: "challenge",
    concept: "Alternative Aktionen",
    description:
      "Laufe vier Wegstücke. Wenn vorne eine Laterne steht, schalte sie ein; sonst liegt dort Wasser und Nutrotto muss links drehen. Gehe danach jeweils ein Feld.",
    cases: [
      route([
        interact(),
        move(),
        left(),
        move(),
        interact(),
        move(),
        left(),
        move(),
      ]),
    ],
    solution: [
      repeat(4, [choose(sensor("station"), [interact()], [left()]), move()]),
    ],
    requirements: { types: ["if"], maxBlocks: 5 },
    tips: [
      "Der Sonst-Zweig übernimmt die Kurve.",
      "Der Vorwärts-Schritt gehört hinter beide Zweige.",
      "Viermal: wenn „Station vorne?“, Station benutzen, sonst links drehen; anschließend vorwärts.",
    ],
  },
  {
    id: "zwei-sensoren-lichtbruecke",
    title: "Laternen am Bach",
    chapter: 6,
    role: "challenge",
    concept: "Zwei unabhängige Prüfungen",
    description:
      "Schalte die Laternen ein und baue die markierte Brücke. Prüfe vor jedem der vier Schritte getrennt auf Station und auf Wasser.",
    cases: [
      (() => {
        const w = route([
          interact(),
          move(),
          move(),
          interact(),
          move(),
          move(),
        ]);
        const p = { x: w.start.x + 2, z: w.start.z };
        const grid = w.world.map((r) => r.split(""));
        grid[p.z][p.x] = "~";
        return {
          ...w,
          world: grid.map((r) => r.join("")),
          bridges: [p],
          expected: { ...w.expected, built: "all" as const },
        };
      })(),
    ],
    available: [...language(6), "build"],
    solution: [
      repeat(4, [
        choose(sensor("station"), [interact()]),
        choose(sensor("water"), [build()]),
        move(),
      ]),
    ],
    requirements: { types: ["if", "interact", "build"] },
    tips: [
      "Ein Sonst-Zweig kann die zweite Prüfung nicht ersetzen.",
      "Jede Prüfung löst ihre eigene Aktion aus.",
      "Viermal: wenn „Station vorne?“, benutzen; wenn „Wasser vorne?“, bauen; vorwärts.",
    ],
  },
  // 7 — variable Weglängen, Fortschritt und Terminierung.
  ...(["beacon", "garden"] as const).map((kind, index): Lesson => ({
    id: ["laternen-bis-zum-ziel", "garten-solange-weg"][index],
    title: ["Licht bis zur Fahne", "Gießen bis ans Ufer"][index],
    chapter: 7,
    concept: index === 1 ? "Wegsensor als Abbruch" : "Zielsensor als Abbruch",
    description: `Erledige alle Stationen auf dem wechselnden Weg. ${index === 1 ? "Gehe solange vorne frei ist." : "Gehe solange Nutrotto nicht an der Fahne steht."} Benutze eine Station nur, wenn vorne eine offene steht.`,
    cases: [3, 5, 7].map((n) =>
      route(
        Array.from({ length: n }, (_, i) => [
          ...(i < 2 || i === n - 1 ? [interact()] : []),
          move(),
        ]).flat(),
        [kind],
      ),
    ),
    solution: [
      loop(
        sensor(index === 1 ? "path" : "goal"),
        [choose(sensor("station"), [interact()]), move()],
        index !== 1,
      ),
    ],
    requirements: { types: ["while", "if"] },
    tips: [
      index === 1
        ? "Wo endet der Weg, und was meldet „Weg vorne frei“ dort?"
        : "Eine feste Wiederholungszahl passt nicht zu jedem Start.",
      "Was muss in jedem Durchlauf geschehen, damit Nutrotto vorankommt, und was nur manchmal?",
      `${index === 1 ? "Die Schleife endet, wenn der Weg endet" : "Die Schleife endet am Ziel"}. Im Rumpf entscheidet der Stationssensor über die Aktion; der Schritt folgt immer.`,
    ],
  })),
  {
    id: "post-ohne-feste-laenge",
    title: "Post auf wechselnden Wegen",
    chapter: 7,
    version: 2,
    concept: "Bedingung als Ende einer Reihe",
    description:
      "Hole an der Abholung alle Pakete ab und liefere sie nacheinander an den folgenden Stationen. Die Reihe aus Stationen ist jedes Mal anders lang; danach endet der Weg.",
    cases: [3, 4, 6].map((n) =>
      stepCase("Postreihe", [
        "pickup",
        ...Array.from({ length: n - 1 }, () => "delivery" as const),
      ]),
    ),
    solution: [loop(sensor("station"), [interact(), move()])],
    requirements: { types: ["while"] },
    tips: [
      "Die Stationen stehen ohne Lücke hintereinander; irgendwann endet die Reihe.",
      "Welche Bedingung kann die Schleife steuern, ohne die Länge der Reihe zu kennen?",
      "Die Reihe endet von selbst: Der Stationssensor reicht als Bedingung. Im Rumpf passiert die Aktion und der Schritt.",
    ],
  },
  {
    id: "bruecken-bis-zum-ziel",
    title: "Bauen bis zur Fahne",
    chapter: 7,
    concept: "Fortschritt verändert die Welt",
    description:
      "Der Weg enthält unterschiedlich viele markierte Wasserfelder. Baue benötigte Brücken und gehe weiter, bis Nutrotto an der Fahne steht.",
    cases: [2, 4].map((n) => {
      const w = straight("Bauweg", n + 1);
      const bridges = Array.from({ length: n }, (_, i) => ({
        x: w.start.x + i + 1,
        z: w.start.z,
      }));
      const grid = w.world.map((r) => r.split(""));
      bridges.forEach((p) => (grid[p.z][p.x] = "~"));
      return {
        ...w,
        world: grid.map((r) => r.join("")),
        bridges,
        expected: { ...w.expected, built: "all" as const },
      };
    }),
    available: [...language(7), "build"],
    solution: [
      loop(sensor("goal"), [choose(sensor("water"), [build()]), move()], true),
    ],
    requirements: { types: ["while", "if", "build"] },
    tips: [
      "Wann soll die Schleife anhalten: vor dem Wasser oder an der Fahne?",
      "Der Zielsensor eignet sich hier besser als der Wegsensor.",
      "Die Schleife endet am Ziel. Im Rumpf entscheidet der Wassersensor, ob gebaut wird; der Schritt folgt immer.",
    ],
  },
  {
    id: "debug-endlose-laterne",
    title: "Die Schleife kommt nicht weiter",
    chapter: 7,
    role: "challenge",
    concept: "Terminierung reparieren",
    description:
      "Im Starter fehlt der Vorwärts-Schritt in der Schleife. Repariere mit einer Änderung, sodass alle Laternen eingeschaltet werden und Nutrotto anhält.",
    cases: [route(signalRow(3))],
    starter: [
      loop(sensor("goal"), [choose(sensor("station"), [interact()])], true),
    ],
    solution: [
      loop(
        sensor("goal"),
        [choose(sensor("station"), [interact()]), move()],
        true,
      ),
    ],
    requirements: { types: ["while"], editLimit: 1 },
    tips: [
      "Was ändert sich in der Welt, nachdem die erste Laterne leuchtet?",
      "Beobachte im Einzelschritt, ob sich nach dem letzten Befehl noch etwas ändert.",
      "Füge „vorwärts“ hinter den Wenn-Block ein, aber innerhalb der Schleife.",
    ],
  },
  {
    id: "debug-falsches-schleifenziel",
    title: "Schon am Start fertig?",
    chapter: 7,
    role: "challenge",
    concept: "Verneinung am Ziel",
    description:
      "Der Starter läuft nur, solange Nutrotto schon am Ziel steht. Korrigiere die Bedingung mit einer Änderung und gieße alle Beete.",
    cases: [route(signalRow(4), ["garden"])],
    starter: [
      loop(sensor("goal"), [choose(sensor("station"), [interact()]), move()]),
    ],
    solution: [
      loop(
        sensor("goal"),
        [choose(sensor("station"), [interact()]), move()],
        true,
      ),
    ],
    requirements: { types: ["while"], editLimit: 1 },
    tips: [
      "Ist die Bedingung am Start wahr oder falsch?",
      "Die Runde soll laufen, bis das Ziel erreicht ist.",
      "Stelle die Schleife auf „solange nicht am Ziel“.",
    ],
  },
  {
    id: "lichtweg-mit-kurven",
    title: "Der Nachtpfad",
    chapter: 7,
    role: "challenge",
    concept: "Wegfolge mit Entscheidungen",
    description:
      "Schalte die Laternen am Treppenweg ein. Wenn vorne kein freier Weg liegt, drehe links. Benutze vorhandene Stationen vor jedem Schritt und halte an der Fahne.",
    cases: [
      route([
        interact(),
        move(),
        left(),
        move(),
        interact(),
        move(),
        left(),
        move(),
      ]),
    ],
    solution: [
      loop(
        sensor("goal"),
        [
          choose(sensor("path"), [], [left()]),
          choose(sensor("station"), [interact()]),
          move(),
        ],
        true,
      ),
    ],
    requirements: { types: ["while", "if"] },
    tips: [
      "Die Wasserstelle zeigt den nächsten Drehpunkt.",
      "Nach der Drehung muss die Station neu geprüft werden.",
      "Ist der Weg vorne frei, tue nichts; im Sonst-Zweig drehst du links.",
    ],
  },
  {
    id: "baustelle-licht-und-blumen",
    title: "Die gemischte Baustelle",
    chapter: 7,
    role: "challenge",
    concept: "Sensoren kombinieren",
    description:
      "Erledige Laternen und Beete, überbrücke markiertes Wasser und erreiche die Fahne. Die Weltaktionen gehören jeweils vor den Schritt.",
    cases: [
      (() => {
        const w = route(
          [
            interact(),
            move(),
            move(),
            interact(),
            move(),
            move(),
            interact(),
            move(),
          ],
          ["beacon", "garden", "beacon"],
        );
        const p = { x: w.start.x + 2, z: w.start.z };
        const grid = w.world.map((r) => r.split(""));
        grid[p.z][p.x] = "~";
        return {
          ...w,
          world: grid.map((r) => r.join("")),
          bridges: [p],
          expected: { ...w.expected, built: "all" as const },
        };
      })(),
    ],
    available: [...language(7), "build"],
    solution: [
      loop(
        sensor("goal"),
        [
          choose(sensor("station"), [interact()]),
          choose(sensor("water"), [build()]),
          move(),
        ],
        true,
      ),
    ],
    requirements: { types: ["while", "if", "build", "interact"] },
    tips: [
      "„Station vorne?“ erkennt Laternen und Beete gleichermaßen.",
      "Prüfe, was „Wasser vorne?“ unmittelbar nach dem Bauen meldet.",
      "Solange nicht „am Ziel“: Station prüfen und benutzen; Wasser prüfen und bauen; vorwärts.",
    ],
  },
  // 8 — Werte initialisieren, verändern und sinnvoll ausgeben.
  {
    id: "laternen-zaehler",
    title: "Wie viele Lichter?",
    chapter: 8,
    concept: "Ereignisse statt Schritte zählen",
    description:
      "Schalte alle Laternen ein und erreiche die Fahne. Zähle nur die tatsächlich eingeschalteten Laternen in anzahl und gib den Zähler am Ende aus.",
    cases: [2, 4].map((n) =>
      route(
        Array.from({ length: n + 2 }, (_, i) => [
          ...(i < n ? [interact()] : []),
          move(),
        ]).flat(),
        ["beacon"],
        { expected: { output: [n], variables: { anzahl: n } } },
      ),
    ),
    solution: [
      set("anzahl", 0),
      loop(
        sensor("goal"),
        [choose(sensor("station"), [interact(), add("anzahl")]), move()],
        true,
      ),
      write(v("anzahl")),
    ],
    requirements: { types: ["set", "change", "while", "write"] },
    tips: [
      "Beginne bei null erledigten Laternen.",
      "Was soll gezählt werden: jeder Schritt oder jede eingeschaltete Laterne?",
      "Setze anzahl auf 0; ändere anzahl um 1, sobald eine Station benutzt wurde. Gib anzahl nach der Schleife aus.",
    ],
  },
  {
    id: "wasser-verbrauch",
    title: "Die Gießkanne",
    chapter: 8,
    concept: "Restmenge berechnen",
    description:
      "Gieße die drei Beete. wasser beginnt bei 8; jedes Beet verbraucht 2. Ziehe beim Gießen 2 ab und gib den Rest an der Fahne aus.",
    cases: [
      route(signalRow(3), ["garden"], {
        initialVariables: { wasser: 8 },
        expected: { variables: { wasser: 2 }, output: [2] },
      }),
    ],
    solution: [
      loop(
        sensor("goal"),
        [choose(sensor("station"), [interact(), add("wasser", -2)]), move()],
        true,
      ),
      write(v("wasser")),
    ],
    requirements: { types: ["change", "write"] },
    tips: [
      "Verändere wasser beim Gießen, nicht bei jeder beliebigen Bewegung.",
      "Wie viel Wasser verbrauchen alle drei Beete zusammen?",
      "Nach jedem Benutzen wasser um −2 ändern; am Ende wasser ausgeben.",
    ],
  },
  {
    id: "paket-bilanz",
    title: "Die Paketbilanz",
    chapter: 8,
    concept: "Positive und negative Änderung",
    description:
      "Hole drei Pakete ab und liefere danach zweimal eines. Nutrotto soll mit einem Paket zur Fahne kommen. Führe dieselbe Bilanz in gepaeck und gib sie aus.",
    cases: [
      (() => {
        const w = route(signalRow(3), ["pickup", "delivery", "delivery"], {
          quantities: [3, 1, 1],
        });
        return {
          ...w,
          expected: {
            ...w.expected,
            cargo: 1,
            variables: { gepaeck: 1 },
            output: [1],
          },
        };
      })(),
    ],
    solution: [
      set("gepaeck", 0),
      interact(),
      add("gepaeck", 3),
      move(),
      repeat(2, [interact(), add("gepaeck", -1), move()]),
      write(v("gepaeck")),
    ],
    requirements: { types: ["set", "change", "write"] },
    tips: [
      "Was ändert sich im Gepäck bei der Abholung, was bei der Lieferung?",
      "Eine Bilanz kann auch negative Änderungen enthalten.",
      "Startwert 0; nach Abholung +3, nach jeder Lieferung −1; zum Schluss ausgeben.",
    ],
  },
  {
    id: "energie-kosten",
    title: "Energie für den Bau",
    chapter: 8,
    concept: "Ausdruck und Zuweisung",
    description:
      "Nutrotto plant eine Brücke mit laenge Planken. Jede Planke kostet 3 Energie. Berechne kosten aus laenge und gib kosten sowie die Restenergie von 20 aus. Nutrotto bleibt in der Werkstatt.",
    cases: [3, 5].map((n) => data([], [n * 3, 20 - n * 3], { laenge: n })),
    available: ["set", "math", "write"],
    solution: [
      set("kosten", op("*", v("laenge"), 3)),
      write(v("kosten")),
      write(op("-", 20, v("kosten"))),
    ],
    requirements: { types: ["set", "write"] },
    tips: [
      "Die aktuelle Länge steht bei Werte & Ausgabe.",
      "Multiplikation berechnet die Gesamtkosten.",
      "Setze kosten auf laenge mal Preis je Planke; gib kosten und die Restenergie aus.",
    ],
  },
  {
    id: "debug-falscher-startwert",
    title: "Ein Licht zu viel gezählt",
    chapter: 8,
    role: "challenge",
    concept: "Initialisierung reparieren",
    description:
      "Der Starter zählt eine Laterne zu viel. Repariere mit genau einer Änderung die Initialisierung und gib die tatsächliche Anzahl aus.",
    cases: [route(signalRow(4), ["beacon"], { expected: { output: [4] } })],
    starter: [
      set("anzahl", 1),
      loop(sensor("goal"), [interact(), add("anzahl"), move()], true),
      write(v("anzahl")),
    ],
    solution: [
      set("anzahl", 0),
      loop(sensor("goal"), [interact(), add("anzahl"), move()], true),
      write(v("anzahl")),
    ],
    requirements: { types: ["set", "change"], editLimit: 1 },
    tips: [
      "Am Anfang ist noch keine Laterne eingeschaltet.",
      "Die Schleife erhöht bereits einmal je Laterne.",
      "Ändere den Startwert von anzahl von 1 auf 0.",
    ],
  },
  {
    id: "pakete-gerade-pruefen",
    version: 2,
    title: "Paketpaare oder Einzelpaket?",
    chapter: 8,
    role: "challenge",
    concept: "Rest bei Division",
    description:
      "Der Wert n (die Paketanzahl) steht schon bereit, du musst ihn nicht lesen. Gib „Paare“ aus, wenn n durch 2 teilbar ist, sonst „Einzelpaket“. Nutze eine Entscheidung und den Divisionsrest.",
    cases: (
      [
        ["Gerade Anzahl: 4", 4],
        ["Ungerade Anzahl: 5", 5],
        ["Null Pakete", 0],
        ["Ein einzelnes Paket", 1],
      ] as [string, number][]
    ).map(([label, n]) =>
      named(label, data([], [n % 2 === 0 ? "Paare" : "Einzelpaket"], { n })),
    ),
    available: ["if", "math", "logic", "write"],
    solution: [
      choose(
        op("==", op("%", v("n"), 2), 0),
        [write("Paare")],
        [write("Einzelpaket")],
      ),
    ],
    requirements: { types: ["if", "write"], authoredCases: true },
    tips: [
      "Bei geraden Zahlen ist der Rest bei Division durch 2 null.",
      "Auch null ist durch zwei teilbar.",
      "Wenn n Rest 2 gleich 0: Paare; sonst Einzelpaket.",
    ],
  },
  {
    id: "garten-nur-mit-budget",
    title: "Gießen mit Budget",
    chapter: 8,
    role: "challenge",
    concept: "UND und Abbruchbedingungen",
    description:
      "Gehe zur Fahne und gieße die Beete der Reihe nach, solange noch Wasser übrig ist. wasser nennt den Vorrat und sinkt nach jedem Gießen um 1. Benutze ein Beet nur, wenn eine Station vorne steht UND wasser größer als 0 ist.",
    cases: [
      (() => {
        const w = route(signalRow(4), ["garden"], {
          initialVariables: { wasser: 2 },
        });
        return {
          ...w,
          expected: {
            ...w.expected,
            serviced: ["station-1", "station-2"],
            variables: { wasser: 0 },
          },
        };
      })(),
    ],
    solution: [
      loop(
        sensor("goal"),
        [
          choose(op("and", sensor("station"), op(">", v("wasser"), 0)), [
            interact(),
            add("wasser", -1),
          ]),
          move(),
        ],
        true,
      ),
    ],
    requirements: { types: ["while", "if", "change"] },
    tips: [
      "Nicht alle Beete bekommen Wasser.",
      "Der Weg geht weiter, auch wenn die Kanne leer ist.",
      "Solange nicht „am Ziel“: wenn „Station vorne?“ und wasser > 0, Station benutzen und wasser um −1 ändern; dann vorwärts.",
    ],
  },
  {
    id: "lieferkosten-vergleichen",
    version: 2,
    title: "Welcher Auftrag passt?",
    chapter: 8,
    role: "challenge",
    concept: "Vergleiche und logische Verknüpfung",
    description:
      "Die Werte pakete und strecke stehen schon bereit, du musst sie nicht lesen. Ein Auftrag passt nur, wenn pakete höchstens 4 UND strecke höchstens 6 ist. Gib „passt“ oder „zu groß“ aus. Nutrotto bleibt in der Werkstatt.",
    cases: (
      [
        ["Beides klein genug", 3, 5],
        ["Zu viele Pakete", 5, 2],
        ["Strecke zu lang", 1, 7],
        ["Beide Grenzen genau", 4, 6],
        ["Genau 4 Pakete", 4, 3],
        ["Genau 6 Strecke", 2, 6],
      ] as [string, number, number][]
    ).map(([label, pakete, strecke]) =>
      named(
        label,
        data([], [pakete <= 4 && strecke <= 6 ? "passt" : "zu groß"], {
          pakete,
          strecke,
        }),
      ),
    ),
    available: ["if", "math", "logic", "write"],
    solution: [
      choose(
        op("and", op("<=", v("pakete"), 4), op("<=", v("strecke"), 6)),
        [write("passt")],
        [write("zu groß")],
      ),
    ],
    requirements: { types: ["if", "write"], authoredCases: true },
    tips: [
      "Beide Grenzen müssen eingehalten werden.",
      "Gilt „höchstens 4“ auch für genau 4?",
      "Prüfe „pakete ≤ 4“ und „strecke ≤ 6“ und verknüpfe beide mit „und“.",
    ],
  },
  // 9 — der Index steuert Aktionen und Ergebnisse.
  {
    id: "lampen-mit-nummern",
    title: "Die Laternen bekommen Nummern",
    chapter: 9,
    concept: "Index sinnvoll ausgeben",
    description:
      "Der Wert n steht schon bereit. Schalte n Laternen ein. Gib vor jedem Einschalten die Nummer von 1 bis n aus. Nutze eine zählende Schleife und erreiche die Fahne.",
    cases: [3, 5].map((n) =>
      route(signalRow(n), ["beacon"], {
        initialVariables: { n },
        expected: { output: Array.from({ length: n }, (_, i) => i + 1) },
      }),
    ),
    solution: [
      each("i", 1, op("+", v("n"), 1), [write(v("i")), interact(), move()]),
    ],
    requirements: { types: ["for", "write"] },
    tips: [
      "Die letzte Nummer n soll noch vorkommen.",
      "Wie hängt die Endgrenze mit der letzten gewünschten Nummer zusammen?",
      "Der Index läuft von 1 bis n: Gib ihn in jedem Durchlauf aus, bevor du die Station benutzt.",
    ],
  },
  {
    id: "countdown-zaehlschleife",
    title: "Countdown fürs Boot",
    chapter: 9,
    concept: "Negative Schrittweite",
    description:
      "Der Wert n steht schon bereit. Gib einen Countdown von n bis einschließlich 1 aus, danach „Los!“. Nutze eine zählende Schleife mit Schrittweite −1.",
    cases: [3, 5].map((n) =>
      data([], [...Array.from({ length: n }, (_, i) => n - i), "Los!"], { n }),
    ),
    available: ["for", "write", "math"],
    solution: [each("i", v("n"), 0, [write(v("i"))], -1), write("Los!")],
    requirements: { types: ["for", "write"] },
    tips: [
      "Ein Countdown zählt abwärts.",
      "Wo liegt die Endgrenze, wenn die 1 noch dazugehören soll?",
      "Zähle abwärts bis vor 0, gib in der Schleife den Index aus und erst nach der Schleife das Startsignal.",
    ],
  },
  {
    id: "quadratzahlen-tafel",
    title: "Planken für quadratische Plattformen",
    chapter: 9,
    concept: "Index im Ausdruck",
    description:
      "Berechne für die Seitenlängen 1 bis n jeweils die Zahl der Bodenplanken einer quadratischen Plattform. Gib die Ergebnisse der Reihe nach aus.",
    cases: [3, 4].map((n) =>
      data(
        [],
        Array.from({ length: n }, (_, i) => (i + 1) ** 2),
        { n },
      ),
    ),
    available: ["for", "write", "math"],
    solution: [
      each("i", 1, op("+", v("n"), 1), [write(op("*", v("i"), v("i")))]),
    ],
    requirements: { types: ["for", "write"] },
    tips: [
      "Wie viele Planken liegen in einer Reihe, und wie viele Reihen gibt es?",
      "Der Index ist eine Zahl und darf in einer Rechnung stehen.",
      "Die Schleife läuft über alle Seitenlängen; berechne die Planken aus dem Index und gib sie aus.",
    ],
  },
  {
    id: "jede-zweite-laterne",
    title: "Jede zweite Laterne",
    chapter: 9,
    version: 2,
    concept: "Indexabhängige Auswahl",
    description:
      "Die Startvariable n nennt die Zahl der Laternen am Weg. Schalte nur die Laternen mit geraden Nummern ein: 2, 4, 6 und so weiter. Nutze den Schleifenindex und erreiche die Fahne.",
    cases: [6, 4].map((n) => {
      const w = route(signalRow(n), ["beacon"], { initialVariables: { n } });
      return {
        ...w,
        expected: {
          ...w.expected,
          serviced: Array.from(
            { length: Math.floor(n / 2) },
            (_, i) => `station-${(i + 1) * 2}`,
          ),
        },
      };
    }),
    solution: [
      each("i", 1, op("+", v("n"), 1), [
        choose(op("==", op("%", v("i"), 2), 0), [interact()]),
        move(),
      ]),
    ],
    requirements: { types: ["for", "if"] },
    tips: [
      "Die erste Laterne bleibt aus.",
      "Woran erkennst du mit dem Rest bei Division durch 2, ob eine Nummer gerade ist?",
      "Prüfe im Rumpf mit dem Rest bei Division durch 2, ob der Index gerade ist; nur dann wird benutzt. Der Schritt gehört in jeden Durchlauf.",
    ],
  },
  {
    id: "summe-paketnummern",
    title: "Die Summe der Auftragsnummern",
    chapter: 9,
    role: "challenge",
    concept: "Akkumulator und Index",
    description:
      "Berechne die Summe 1 + 2 + … + n mit einer zählenden Schleife. Gib das Ergebnis aus; eine ausgeschriebene feste Summe reicht nicht.",
    cases: [4, 7].map((n) => data([], [(n * (n + 1)) / 2], { n })),
    available: ["for", "set", "change", "math", "write"],
    solution: [
      set("summe", 0),
      each("i", 1, op("+", v("n"), 1), [add("summe", v("i"))]),
      write(v("summe")),
    ],
    requirements: { types: ["for", "write"] },
    tips: [
      "summe startet bei null.",
      "Im Durchlauf wird der aktuelle Index addiert.",
      "Setze summe auf 0, addiere i für i von 1 bis n, gib summe aus.",
    ],
  },
  {
    id: "nummern-in-zweierschritten",
    title: "Nur gerade Auftragsnummern",
    chapter: 9,
    role: "challenge",
    concept: "Schrittweite größer als eins",
    description:
      "Gib die geraden Auftragsnummern von 2 bis einschließlich n aus. Nutze in der zählenden Schleife die Schrittweite 2.",
    cases: [5, 8].map((n) =>
      data(
        [],
        Array.from({ length: Math.floor(n / 2) }, (_, i) => (i + 1) * 2),
        { n },
      ),
    ),
    available: ["for", "write", "math"],
    solution: [each("i", 2, op("+", v("n"), 1), [write(v("i"))], 2)],
    requirements: { types: ["for", "write"] },
    tips: [
      "Die Reihe beginnt mit 2.",
      "Eine Schrittweite 2 überspringt die ungeraden Nummern.",
      "Beginne bei 2 und überspringe mit der Schrittweite die ungeraden Nummern; denke an die Endgrenze.",
    ],
  },
  {
    id: "giessmengen-tabelle",
    title: "Wachsende Gießmengen",
    chapter: 9,
    role: "challenge",
    version: 2,
    concept: "Abhängige innere Schleifengrenze",
    description:
      "Gib für Beet 1 eine 1 aus, für Beet 2 zweimal die 2 und so weiter bis Beet n. Zähle in gesamt mit, wie viele Zahlen du ausgibst, und gib gesamt zuletzt aus. Nutze zwei verschachtelte zählende Schleifen.",
    cases: [3, 4].map((n) =>
      data(
        [],
        [
          ...Array.from({ length: n }, (_, i) =>
            Array.from({ length: i + 1 }, () => i + 1),
          ).flat(),
          (n * (n + 1)) / 2,
        ],
        { n },
      ),
    ),
    available: ["for", "write", "math", "set", "change"],
    solution: [
      set("gesamt", 0),
      each("i", 1, op("+", v("n"), 1), [
        each("j", 0, v("i"), [write(v("i")), add("gesamt")]),
      ]),
      write(v("gesamt")),
    ],
    requirements: { types: ["for", "write"], nested: true },
    tips: [
      "Der äußere Index ist die Beetnummer.",
      "Die innere Schleife läuft so oft wie die aktuelle Beetnummer.",
      "Setze gesamt auf 0. Außen i von 1 bis vor n + 1; innen j von 0 bis vor i: i ausgeben und gesamt um 1 ändern. Danach gesamt ausgeben.",
    ],
  },
  {
    id: "debug-countdown-grenze",
    title: "Die Null gehört nicht dazu",
    chapter: 9,
    role: "challenge",
    concept: "Abwärts-Off-by-one",
    description:
      "Der Starter gibt n bis 0 aus. Der Countdown soll aber bei 1 enden. Korrigiere genau eine Grenze.",
    cases: [4, 6].map((n) =>
      data(
        [],
        Array.from({ length: n }, (_, i) => n - i),
        { n },
      ),
    ),
    available: ["for", "write"],
    starter: [each("i", v("n"), -1, [write(v("i"))], -1)],
    solution: [each("i", v("n"), 0, [write(v("i"))], -1)],
    requirements: { types: ["for"], editLimit: 1 },
    tips: [
      "Die Schrittweite −1 ist bereits richtig.",
      "Gehört die Endgrenze selbst noch zum Bereich?",
      "Ändere die Endgrenze von −1 auf 0.",
    ],
  },
  // 10 — wiederverwendbare Teilaufgaben, Parameter und lokaler Zustand.
  {
    id: "funktion-blumenreihe",
    title: "Ein eigener Gießbefehl",
    chapter: 10,
    concept: "Parameter steuert Wiederholung",
    description:
      "Definiere den Befehl „giessen“ mit dem Parameter „anzahl“, um anzahl Beete zu gießen und jeweils weiterzugehen. Benutze den Befehl zuerst für zwei, dann für drei Beete.",
    cases: [route(signalRow(5), ["garden"])],
    solution: [
      define("giessen", ["anzahl"], [rep(v("anzahl"), stationStep)]),
      call("giessen", 2),
      call("giessen", 3),
    ],
    requirements: { minFunctions: 1, parameter: true },
    tips: [
      "Die gleiche Funktion braucht verschiedene Anzahlen.",
      "Der Parameter steuert die Wiederholungszahl.",
      "Definiere „giessen“ mit anzahl: wiederhole anzahl mal Station benutzen und vorwärts; rufe „giessen“ mit 2 und mit 3 auf.",
    ],
  },
  {
    id: "funktion-paketauftrag",
    title: "Ein Befehl für die Post",
    chapter: 10,
    role: "challenge",
    version: 2,
    concept: "Parameter für den veränderlichen Teil",
    description:
      "Drei Aufträge bestehen jeweils aus Abholung und Lieferung. Danach liegen zwei, null oder ein Leerfeld bis zum nächsten Auftrag. Definiere „liefern“ mit dem Parameter „luecke“ und erledige damit alle drei Aufträge.",
    cases: [route([...job(2), ...job(0), ...job(1)], ["pickup", "delivery"])],
    solution: [
      define(
        "liefern",
        ["luecke"],
        [...parcelPair, rep(v("luecke"), [move()])],
      ),
      call("liefern", 2),
      call("liefern", 0),
      call("liefern", 1),
    ],
    requirements: { minFunctions: 1, parameter: true },
    tips: [
      "Was ist bei allen drei Aufträgen gleich und was verschieden?",
      "Der verschiedene Teil gehört in den Parameter, der gleiche in den Rumpf.",
      "Rumpf: Station benutzen, vorwärts, Station benutzen, vorwärts, dann „luecke“-mal vorwärts; rufe „liefern“ mit 2, mit 0 und mit 1 auf.",
    ],
  },
  {
    id: "funktion-licht-und-beet",
    title: "Zwei Werkzeuge, ein Garten",
    chapter: 10,
    concept: "Aufgaben zerlegen",
    description:
      "Erledige zuerst zwei Laternen und danach drei Beete. Definiere „licht“ für einen Stationsschritt und die Funktion „reihe“ mit dem Parameter n. Sie ruft „licht“ n-mal auf. Nutze „reihe“ für beide Abschnitte.",
    cases: [
      route(signalRow(5), ["beacon", "beacon", "garden", "garden", "garden"]),
    ],
    solution: [
      define("licht", [], stationStep),
      define("reihe", ["n"], [rep(v("n"), [call("licht")])]),
      call("reihe", 2),
      call("reihe", 3),
    ],
    requirements: { minFunctions: 2, parameter: true },
    tips: [
      "Der Stationsschritt funktioniert für Laternen und Beete.",
      "Welche Teilaufgabe wiederholt sich in beiden Abschnitten?",
      "Definiere „licht“: Station benutzen, vorwärts; definiere „reihe“ mit n: „licht“ n-mal aufrufen; rufe „reihe“ mit 2 und mit 3 auf.",
    ],
  },
  {
    id: "debug-funktion-aufruf",
    title: "Definiert, aber noch nicht benutzt",
    chapter: 10,
    concept: "Aufruf ergänzen",
    description:
      "Der Starter definiert eine passende Stationsfunktion, ruft sie aber nicht auf. Ergänze den Aufruf in der Schleife und schalte die drei Laternen ein.",
    cases: [route(signalRow(3))],
    starter: [define("licht", [], stationStep), repeat(3, [])],
    solution: [define("licht", [], stationStep), repeat(3, [call("licht")])],
    requirements: { minFunctions: 1, editLimit: 1 },
    tips: [
      "Beobachte im Einzelschritt: Bewegt sich Nutrotto überhaupt?",
      "Der Rumpf der Wiederholung ist leer.",
      "Setze den Block „licht“ in die Dreier-Schleife.",
    ],
  },
  {
    id: "funktion-lokaler-wert",
    title: "Gleicher Name, anderer Wert",
    chapter: 10,
    role: "challenge",
    concept: "Lokaler Parameter überschreibt nicht global",
    description:
      "Setze n auf 9. Definiere die Funktion „zeige“ mit dem Parameter n. Sie gibt n aus. Rufe „zeige“ mit 2 und mit 5 auf und gib danach das globale n aus. Erwartet sind 2, 5, 9.",
    cases: [data([], [2, 5, 9])],
    available: ["define", "call", "set", "write"],
    solution: [
      set("n", 9),
      define("zeige", ["n"], [write(v("n"))]),
      call("zeige", 2),
      call("zeige", 5),
      write(v("n")),
    ],
    requirements: { minFunctions: 1, parameter: true, types: ["write"] },
    tips: [
      "Wo gelten Parameter, und wo gilt das n, das du auf 9 gesetzt hast?",
      "Welchen Wert hat n, wenn die Funktion fertig ist?",
      "Setze n auf 9; definiere „zeige“ mit n: n ausgeben; rufe „zeige“ mit 2 und mit 5 auf; gib zuletzt n aus.",
    ],
  },
  {
    id: "funktion-energiebericht",
    title: "Kosten als Rückgabewert",
    chapter: 10,
    role: "challenge",
    version: 2,
    concept: "Funktion mit Rückgabewert",
    description:
      "Definiere die Funktion „kosten“ mit dem Parameter „planken“. Sie gibt nichts aus, sondern liefert planken mal 3 mit „gib zurück“. Gib danach die Kosten für 2, 4 und 7 Planken aus, indem du „kosten“ jeweils aufrufst. Fest eingetragene Ergebnisse reichen nicht.",
    cases: [data([], [6, 12, 21])],
    available: ["define", "call", "return", "math", "write"],
    solution: [
      define(
        "kosten",
        ["planken"],
        [{ type: "return", value: op("*", v("planken"), 3) }],
      ),
      write({ kind: "call", name: "kosten", args: [2] }),
      write({ kind: "call", name: "kosten", args: [4] }),
      write({ kind: "call", name: "kosten", args: [7] }),
    ],
    requirements: { minFunctions: 1, parameter: true, types: ["return"] },
    tips: [
      "„gib zurück“ liefert einen Wert an die Stelle, an der die Funktion aufgerufen wurde.",
      "Die Formel steht nur einmal in der Funktion; ausgegeben wird außerhalb mit „gib … aus“.",
      "In „kosten“ steht „gib zurück planken mal 3“; danach dreimal „gib … aus“ mit dem Aufruf von „kosten“ für 2, 4 und 7.",
    ],
  },
  {
    id: "funktion-kuriergruppen",
    title: "Posttour mit Zwischenraum",
    chapter: 10,
    role: "challenge",
    version: 2,
    concept: "Mehrere Parameter und Funktionskomposition",
    description:
      "Definiere „paar“ für eine Lieferung und „tour“ mit den Parametern n und luecke: „tour“ ruft „paar“ n-mal auf und geht nach jedem Paar luecke Felder weiter. Erledige zwei Paare mit je einem Leerfeld und danach drei Paare ohne Leerfeld.",
    cases: [
      route(
        [repeat(2, [...parcelPair, move()]), repeat(3, parcelPair)],
        ["pickup", "delivery"],
      ),
    ],
    solution: [
      define("paar", [], parcelPair),
      define(
        "tour",
        ["n", "luecke"],
        [rep(v("n"), [call("paar"), rep(v("luecke"), [move()])])],
      ),
      call("tour", 2, 1),
      call("tour", 3, 0),
    ],
    requirements: { minFunctions: 2, parameter: true },
    tips: [
      "Die kleine Funktion erledigt genau einen Auftrag.",
      "Die große Funktion hat zwei Parameter: einen für die Zahl der Paare, einen für den Abstand.",
      "„paar“: benutzen, vorwärts, benutzen, vorwärts. „tour“: n-mal „paar“ aufrufen, danach luecke-mal vorwärts. Rufe „tour“ mit 2 und 1, dann mit 3 und 0 auf.",
    ],
  },
  // 11 — echte Eingabeabhängigkeit, Text und Umwandlung.
  {
    id: "preis-aus-texteingabe",
    title: "Der digitale Lieferschein",
    chapter: 11,
    concept: "Text zu Zahl umwandeln",
    description:
      "Lies eine als Text eingegebene Paketanzahl. Wandle sie in eine Zahl um und gib die Lieferkosten aus: 4 pro Paket.",
    cases: ["3", "7", "0"].map((n) => data([n], [Number(n) * 4])),
    available: ["read", "number", "set", "math", "write"],
    solution: [
      set("pakete", fn("number", fn("read"))),
      write(op("*", v("pakete"), 4)),
    ],
    requirements: { types: ["write"], inputFlow: true },
    tips: [
      "Lies die Eingabe und prüfe: Ist sie ein Text oder eine Zahl?",
      "Welcher Block macht aus einem Text eine Zahl?",
      "Wandle die gelesene Eingabe in eine Zahl um, speichere sie und rechne damit; gib das Ergebnis aus.",
    ],
  },
  {
    id: "giessauftrag-lesen",
    title: "Die Gießbestellung",
    chapter: 11,
    concept: "Eingabe steuert Weltaktion",
    description:
      "Lies, wie viele Beete gegossen werden sollen. Gieße genau diese Zahl von Beeten und erreiche die Fahne. Gib danach die Zahl der gegossenen Beete aus.",
    cases: [2, 4, 5].map((n) =>
      route(signalRow(n), ["garden"], {
        inputs: [n],
        expected: { output: [n] },
      }),
    ),
    solution: [set("n", fn("read")), rep(v("n"), stationStep), write(v("n"))],
    requirements: { types: ["write"], inputFlow: true },
    tips: [
      "Die Eingabe ist bereits eine Zahl.",
      "Wofür brauchst du die gelesene Zahl, ohne sie mehrmals zu lesen?",
      "Speichere die gelesene Zahl; sie bestimmt, wie oft der Gießschritt wiederholt wird. Gib sie danach aus.",
    ],
  },
  {
    id: "lieferbudget-eingabe",
    version: 2,
    title: "Passt der Auftrag ins Budget?",
    chapter: 11,
    concept: "Zwei Eingaben verknüpfen",
    description:
      "Lies zuerst die Paketanzahl, dann das Budget. Ein Paket kostet 3. Gib „ja“ aus, wenn das Budget reicht, sonst „nein“.",
    cases: (
      [
        ["Budget reicht deutlich", 3, 10],
        ["Budget knapp zu klein", 4, 11],
        ["Kein Paket, kein Budget", 0, 0],
        ["Budget genau passend", 4, 12],
      ] as [string, number, number][]
    ).map(([label, n, budget]) =>
      named(label, data([n, budget], [budget >= n * 3 ? "ja" : "nein"])),
    ),
    available: ["read", "set", "math", "if", "write"],
    solution: [
      set("pakete", fn("read")),
      set("budget", fn("read")),
      choose(
        op(">=", v("budget"), op("*", v("pakete"), 3)),
        [write("ja")],
        [write("nein")],
      ),
    ],
    requirements: {
      types: ["if", "write"],
      inputFlow: true,
      authoredCases: true,
    },
    tips: [
      "Die Reihenfolge der Leseaufrufe zählt.",
      "Was soll geschehen, wenn das Budget genau dem Preis entspricht?",
      "Lies pakete, dann budget; wenn budget ≥ pakete mal 3, gib „ja“ aus, sonst „nein“.",
    ],
  },
  {
    id: "namensschild-lesen",
    title: "Das Reihenschild",
    chapter: 11,
    version: 2,
    concept: "Text und Zahl nacheinander lesen",
    description:
      "Lies zuerst den Namen einer Beetreihe, dann die Zahl ihrer Beete. Gieße so viele Beete, gehe zur Fahne und gib danach erst den Namen und dann die Zahl aus.",
    cases: (
      [
        ["Nordsteg", 2],
        ["Am alten Ufer", 4],
        ["Südbrücke", 3],
      ] as [string, number][]
    ).map(([name, n]) =>
      route(signalRow(n), ["garden"], {
        inputs: [name, n],
        expected: { output: [name, n] },
      }),
    ),
    solution: [
      set("name", fn("read")),
      set("n", fn("read")),
      rep(v("n"), stationStep),
      write(v("name")),
      write(v("n")),
    ],
    requirements: { types: ["write"], inputFlow: true },
    tips: [
      "In welcher Reihenfolge stehen die beiden Eingaben auf der Tafel?",
      "Speichere beide Werte in Variablen, bevor du sie benutzt.",
      "Lies den Namen, lies die Zahl; wiederhole n mal Station benutzen und vorwärts; gib zuerst den Namen, dann die Zahl aus.",
    ],
  },
  {
    id: "eingaben-bis-stop",
    title: "Aufträge bis zum Stoppsignal",
    chapter: 11,
    role: "challenge",
    concept: "Sentinel und laufende Summe",
    description:
      "Lies Paketanzahlen, bis −1 erscheint. Addiere alle vorherigen Zahlen und gib die Summe aus. Das Stoppsignal zählt nicht mit.",
    cases: [[2, 3, -1], [0, 4, 1, -1], [-1]].map((values) =>
      data(values, [values.slice(0, -1).reduce((a, b) => a + b, 0)]),
    ),
    available: ["read", "set", "change", "while", "math", "write"],
    solution: [
      set("summe", 0),
      set("wert", fn("read")),
      loop(op("!=", v("wert"), -1), [
        add("summe", v("wert")),
        set("wert", fn("read")),
      ]),
      write(v("summe")),
    ],
    requirements: { types: ["while", "write"], inputFlow: true },
    tips: [
      "Lies einmal vor der Schleife, damit du das Signal prüfen kannst.",
      "Lies im Rumpf den nächsten Wert für die nächste Prüfung.",
      "Setze summe auf 0 und lies wert; solange wert ≠ −1: wert zu summe addieren und erneut lesen; dann summe ausgeben.",
    ],
  },
  {
    id: "leerer-name",
    title: "Ein Name darf nicht leer sein",
    chapter: 11,
    role: "challenge",
    concept: "Leerer Text ist eine Eingabe",
    description:
      "Lies einen Stationsnamen. Gib „Name fehlt“ aus, wenn der Text leer ist; andernfalls gib den Namen aus.",
    cases: (
      [
        ["Leerer Name", ""],
        ["Normaler Name", "Ufer West"],
        ["Name ist die Ziffer 0", "0"],
      ] as [string, string][]
    ).map(([label, name]) =>
      named(label, data([name], [name.length ? name : "Name fehlt"])),
    ),
    available: ["read", "set", "if", "math", "write"],
    solution: [
      set("name", fn("read")),
      choose(
        op("==", v("name"), ""),
        [write("Name fehlt")],
        [write(v("name"))],
      ),
    ],
    requirements: {
      types: ["if", "write"],
      inputFlow: true,
      authoredCases: true,
    },
    tips: [
      "Was ist ein leerer Name: ein Text, eine Zahl oder gar nichts?",
      "Womit vergleichst du Texte sonst, zum Beispiel „Ufer West“?",
      "Wenn name gleich dem leeren Text ist, gib „Name fehlt“ aus; sonst gib name aus.",
    ],
  },
  {
    id: "auftrag-erster-buchstabe",
    version: 2,
    title: "Den Auftragscode lesen",
    chapter: 11,
    role: "challenge",
    concept: "Teiltext und Entscheidung",
    description:
      "Lies einen Code, der mit L oder G beginnt. Gib „Licht“ bei L und „Garten“ bei G aus. Prüfe nur das erste Zeichen, nicht den ganzen Code.",
    cases: ["L12", "G04", "L7", "G120"].map((code) =>
      data([code], [code[0] === "L" ? "Licht" : "Garten"]),
    ),
    available: ["read", "set", "textPart", "if", "math", "write"],
    solution: [
      set("code", fn("read")),
      choose(
        op("==", fn("textPart", v("code"), 0, 1), "L"),
        [write("Licht")],
        [write("Garten")],
      ),
    ],
    requirements: { types: ["if", "write"], inputFlow: true },
    tips: [
      "Welche Position hat das erste Zeichen eines Textes?",
      "Der Block „in … von … bis vor …“ schneidet einen Teil aus einem Text aus.",
      "Lies code; schneide von 0 bis vor 1 aus code aus und vergleiche das Ergebnis mit „L“.",
    ],
  },
  {
    id: "zwei-angebote-vergleichen",
    version: 2,
    title: "Der günstigere Transport",
    chapter: 11,
    role: "challenge",
    concept: "Vergleich mit Gleichstand",
    description:
      "Lies zwei Transportpreise. Gib „A“, „B“ oder „gleich“ aus, je nachdem welches Angebot billiger ist. Behandle den Gleichstand ausdrücklich.",
    cases: (
      [
        ["A ist billiger", 5, 7],
        ["B ist billiger", 9, 4],
        ["Gleicher Preis", 6, 6],
        ["Ein Preis ist 0", 0, 1],
        ["Beide Preise 0", 0, 0],
      ] as [string, number, number][]
    ).map(([label, a, b]) =>
      named(label, data([a, b], [a < b ? "A" : b < a ? "B" : "gleich"])),
    ),
    available: ["read", "set", "if", "math", "write"],
    solution: [
      set("a", fn("read")),
      set("b", fn("read")),
      choose(
        op("<", v("a"), v("b")),
        [write("A")],
        [choose(op("<", v("b"), v("a")), [write("B")], [write("gleich")])],
      ),
    ],
    requirements: {
      types: ["if", "write"],
      inputFlow: true,
      authoredCases: true,
    },
    tips: [
      "Welche Fälle gibt es, wenn du zwei Zahlen vergleichst?",
      "Prüfe dein Programm mit den Preisen 6 und 6.",
      "Wenn a < b: A; sonst wenn b < a: B; sonst gleich.",
    ],
  },
  // 12 — Verarbeitung ganzer Listen, einschließlich Randfällen.
  {
    id: "positive-lieferungen",
    title: "Wie viele echte Lieferungen?",
    chapter: 12,
    concept: "Filtern und zählen",
    description:
      "Lies eine Liste von Liefermengen. Zähle die Werte größer als 0 und gib die Anzahl aus. Eine leere Liste ergibt 0.",
    cases: [[0, 3, 0, 2], [], [1, 1, 1]].map((a) =>
      data([a], [a.filter((x) => x > 0).length]),
    ),
    available: language(12),
    solution: [
      set("werte", fn("read")),
      set("anzahl", 0),
      each("i", 0, fn("length", v("werte")), [
        choose(op(">", fn("item", v("werte"), v("i")), 0), [add("anzahl")]),
      ]),
      write(v("anzahl")),
    ],
    requirements: { types: ["for", "if", "write"], inputFlow: true },
    tips: [
      "Die Länge der Liste ist nicht die Zahl positiver Werte.",
      "Erhöhe den Zähler nur bei einem Wert größer als null.",
      "Lies werte; setze anzahl auf 0; prüfe jedes Element; gib am Ende anzahl aus.",
    ],
  },
  {
    id: "liste-doppelte-kosten",
    title: "Eine neue Kostenliste",
    chapter: 12,
    concept: "Liste transformieren",
    description:
      "Lies die Paketmengen als Liste. Erzeuge eine neue Liste mit den doppelten Werten und gib sie aus. Die Eingabeliste soll unverändert bleiben.",
    cases: [[2, 0, 5], [], [1, 4]].map((a) => data([a], [a.map((x) => x * 2)])),
    solution: [
      set("werte", fn("read")),
      set("kosten", []),
      each("i", 0, fn("length", v("werte")), [
        append("kosten", op("*", fn("item", v("werte"), v("i")), 2)),
      ]),
      write(v("kosten")),
    ],
    requirements: { types: ["for", "append", "write"], inputFlow: true },
    tips: [
      "kosten beginnt als leere Liste.",
      "Hänge für jedes Eingabeelement den doppelten Wert an.",
      "Für i von 0 bis vor „Länge von werte“: hänge den Eintrag in werte an Index i mal 2 an kosten an; gib dann kosten aus.",
    ],
  },
  {
    id: "liste-rueckwaerts",
    title: "Den Rückweg planen",
    chapter: 12,
    concept: "Liste in umgekehrter Reihenfolge",
    description:
      "Lies die Stationsnummern als Liste. Erzeuge eine neue Liste in umgekehrter Reihenfolge und gib sie aus. Auch eine leere Liste muss funktionieren.",
    cases: [[1, 4, 7], [], [9], [2, 2, 5]].map((a) =>
      data([a], [[...a].reverse()]),
    ),
    solution: [
      set("weg", fn("read")),
      set("zurueck", []),
      each(
        "i",
        op("-", fn("length", v("weg")), 1),
        -1,
        [append("zurueck", fn("item", v("weg"), v("i")))],
        -1,
      ),
      write(v("zurueck")),
    ],
    requirements: { types: ["for", "append", "write"], inputFlow: true },
    tips: [
      "Welchen Index hat das letzte Element von weg?",
      "Abwärts ist −1 die exklusive Grenze hinter Index 0.",
      "Von „Länge von weg“ − 1 bis vor −1 in Schritten von −1: Eintrag an zurueck anhängen; zurueck ausgeben.",
    ],
  },
  {
    id: "liste-kleinster-wert",
    title: "Der kleinste Wasserstand",
    chapter: 12,
    concept: "Minimum mit passendem Startwert",
    description:
      "Lies eine nichtleere Liste von Wasserständen. Bestimme den kleinsten Wert und gib ihn aus. Werte können auch negativ sein.",
    cases: (
      [
        ["Negativer Wert in der Mitte", [3, -2, 5]],
        ["Nur positive Werte", [8, 4]],
        ["Ein einziger Wert", [-5]],
        ["Nur Nullen", [0, 0]],
        ["Kleinster Wert am Ende", [9, 6, 2]],
      ] as [string, number[]][]
    ).map(([label, a]) => named(label, data([a], [Math.min(...a)]))),
    solution: [
      set("werte", fn("read")),
      set("minimum", fn("item", v("werte"), 0)),
      each("i", 1, fn("length", v("werte")), [
        choose(op("<", fn("item", v("werte"), v("i")), v("minimum")), [
          set("minimum", fn("item", v("werte"), v("i"))),
        ]),
      ]),
      write(v("minimum")),
    ],
    requirements: {
      types: ["for", "if", "write"],
      inputFlow: true,
      authoredCases: true,
    },
    tips: [
      "Welcher Startwert wäre für die Liste [8, 4] sicher falsch?",
      "Das erste echte Element ist ein sicherer Startwert.",
      "Setze minimum auf den Eintrag an Index 0; prüfe ab Index 1, ob ein Eintrag kleiner ist; gib minimum aus.",
    ],
  },
  {
    id: "liste-nur-positive",
    title: "Die gültigen Bestellungen",
    chapter: 12,
    role: "challenge",
    version: 2,
    concept: "Filterliste mit zwei Bedingungen",
    description:
      "Lies die Bestellmengen. Gültig sind nur Mengen von 1 bis 5. Erzeuge eine neue Liste mit den gültigen Mengen; behalte ihre Reihenfolge. Gib die neue Liste aus.",
    cases: [[4, -1, 7, 2], [], [6, 9, 0], [5, 5, 1]].map((a) =>
      data([a], [a.filter((x) => x >= 1 && x <= 5)]),
    ),
    solution: [
      set("werte", fn("read")),
      set("gueltig", []),
      each("i", 0, fn("length", v("werte")), [
        choose(
          op(
            "and",
            op(">=", fn("item", v("werte"), v("i")), 1),
            op("<=", fn("item", v("werte"), v("i")), 5),
          ),
          [append("gueltig", fn("item", v("werte"), v("i")))],
        ),
      ]),
      write(v("gueltig")),
    ],
    requirements: { types: ["for", "if", "append", "write"], inputFlow: true },
    tips: [
      "Zwei Grenzen gelten gleichzeitig.",
      "Verbinde die beiden Vergleiche mit „und“ und hänge nur passende Werte an.",
      "Für jeden Eintrag: wenn er mindestens 1 und höchstens 5 ist, hänge ihn an gueltig an; gib danach gueltig aus.",
    ],
  },
  {
    id: "liste-mittelwerte-paare",
    title: "Ruhigere Pegelmessungen",
    chapter: 12,
    role: "challenge",
    concept: "Benachbarte Werte zusammenführen",
    description:
      "Lies mindestens zwei Pegelwerte. Erzeuge die Mittelwerte jedes benachbarten Paars: aus [2, 6, 4] wird [4, 5] (auch Kommazahlen sind möglich). Gib die neue Liste aus.",
    cases: [
      [2, 6, 4],
      [0, 2],
      [-2, 2, 6, 10],
    ].map((a) => data([a], [a.slice(1).map((x, i) => (a[i] + x) / 2)])),
    solution: [
      set("werte", fn("read")),
      set("mittel", []),
      each("i", 0, op("-", fn("length", v("werte")), 1), [
        append(
          "mittel",
          op(
            "/",
            op(
              "+",
              fn("item", v("werte"), v("i")),
              fn("item", v("werte"), op("+", v("i"), 1)),
            ),
            2,
          ),
        ),
      ]),
      write(v("mittel")),
    ],
    requirements: { types: ["for", "append", "write"], inputFlow: true },
    tips: [
      "Der letzte Wert hat keinen rechten Nachbarn.",
      "Die Schleife muss vor dem letzten Index enden.",
      "Für i bis vor „Länge von werte“ − 1: hänge den Mittelwert der Einträge an Index i und i + 1 an mittel an.",
    ],
  },
  {
    id: "liste-benachbarte-duplikate",
    title: "Doppelte Haltestellen",
    chapter: 12,
    role: "challenge",
    concept: "Vorheriges Element vergleichen",
    description:
      "Lies eine Wegliste. Entferne nur direkt aufeinanderfolgende doppelte Stationsnummern: [1,1,2,1] wird [1,2,1]. Gib die neue Liste aus; leer bleibt leer.",
    cases: [[1, 1, 2, 1], [], [3, 3, 3], [1, 2, 2, 3]].map((a) =>
      data([a], [a.filter((x, i) => i === 0 || x !== a[i - 1])]),
    ),
    solution: [
      set("weg", fn("read")),
      set("kurz", []),
      each("i", 0, fn("length", v("weg")), [
        choose(
          op(
            "or",
            op("==", v("i"), 0),
            op(
              "!=",
              fn("item", v("weg"), v("i")),
              fn("item", v("weg"), op("-", v("i"), 1)),
            ),
          ),
          [append("kurz", fn("item", v("weg"), v("i")))],
        ),
      ]),
      write(v("kurz")),
    ],
    requirements: { types: ["for", "if", "append", "write"], inputFlow: true },
    tips: [
      "Gleiche Nummern an getrennten Stellen bleiben erhalten.",
      "Was gibt es vor dem ersten Eintrag?",
      "Wenn i gleich 0 ist oder der Eintrag an Index i ungleich dem Eintrag an Index i − 1 ist: anhängen. „oder“ schützt den ersten Index.",
    ],
  },
  {
    id: "liste-haeufigkeiten",
    title: "Wie oft fährt jedes Boot?",
    chapter: 12,
    role: "challenge",
    concept: "Liste als Zähltabelle",
    description:
      "Lies eine Liste mit Bootsnummern von 0 bis 3. Zähle in einer Liste mit vier Einträgen, wie oft jede Nummer vorkommt, und gib die Zähltabelle aus.",
    cases: [[0, 2, 2, 3], [], [1, 1, 1], [3, 0, 3, 0]].map((a) =>
      data(
        [a],
        [Array.from({ length: 4 }, (_, i) => a.filter((x) => x === i).length)],
      ),
    ),
    solution: [
      set("boote", fn("read")),
      set("anzahl", [0, 0, 0, 0]),
      each("i", 0, fn("length", v("boote")), [
        set("nummer", fn("item", v("boote"), v("i"))),
        put(
          "anzahl",
          v("nummer"),
          op("+", fn("item", v("anzahl"), v("nummer")), 1),
        ),
      ]),
      write(v("anzahl")),
    ],
    requirements: { types: ["for", "setItem", "write"], inputFlow: true },
    tips: [
      "Der Wert eines Eingabeelements ist hier selbst ein Index.",
      "Alle vier Zähler beginnen bei null.",
      "Für jede nummer: setze in anzahl an Index nummer den alten Eintrag plus 1; gib danach die ganze Zähltabelle aus.",
    ],
  },
];
export const expandedTasks = lessons.map(lesson);
