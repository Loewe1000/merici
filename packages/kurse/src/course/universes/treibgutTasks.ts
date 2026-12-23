import type { Task } from "../engine.ts";
import type { TreibgutSetup } from "./treibgut.ts";
import { worldTasks } from "./worldTasks.ts";

/**
 * Treibgut ist ein freies Spiel ohne Level. Für Freigabe, Entwurf und Lernstand steht es als ein einziges Level im Kurs:
 * Die Levelseite öffnet dafür das Spiel (src/ui/course/LevelPage.tsx); geschafft ist es mit dem ersten Stapellauf
 * (packages/kurse/server/treibgut.ts). Die Aufgabe selbst ist der erste Handgriff im Spiel.
 */
export const TREIBGUT_TASK = "treibgut-fluss";
export const treibgutTasks: Task[] = worldTasks("treibgut", "welt-treibgut", [
  {
    id: TREIBGUT_TASK,
    title: "Die Werft am Fluss",
    subtitle: "Freies Spiel für Profis",
    description: "Auf dem Fluss treibt Holz vorbei. Lass deinen Greifer sechs Stück Holz fangen, mit „mit der Zange greifen“ (greife()).",
    concept: "Eigene Programme schreiben, messen, verbessern und damit eine Werft ausbauen.",
    difficulty: 1,
    setups: [{ ziel: { holz: 6 } } satisfies TreibgutSetup],
    available: ["grasp"],
    solution: "greife()\n".repeat(6),
    hint: "Jeder Griff fängt ein Stück Holz.",
    tips: ["Jeder Griff fängt ein Stück Holz.", "Hänge mehrere Greifbefehle untereinander.", "Du brauchst sechs Stück, also sechs Griffe."],
    check: {
      prompt: "Wie lange dauert ein Griff?",
      answer: "Einen Takt, und der Fluss fließt dabei weiter.",
      distractors: ["Gar keine Zeit, der Fluss wartet.", "So lange, bis Holz da ist."],
      explanation: "Jeder Befehl des Greifers kostet einen Takt. In dieser Zeit treibt alles eine Spalte weiter.",
      misconception: "Befehle kosten keine Zeit",
    },
    role: "challenge",
    requirements: { authoredCases: true },
  },
]);
