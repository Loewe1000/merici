// Format P ohne Oberfläche: Die Aufgabe als Kurs-Level und die Prüfung eines Programms mit der Kurs-Engine. Die Ansicht
// (ui/exercise/kodier/KodierProgramm.tsx) und die Tests nutzen dasselbe.
import type { AufgabeP, Pruefung } from "./aufgaben";
import { CodeError, fromCode } from "@schule/kurse/src/course/code.ts";
import { evaluateProgram, type Task } from "@schule/kurse/src/course/engine.ts";
import { kodierTasks } from "@schule/kurse/src/course/universes/kodierTasks.ts";
import { werkstattTasks } from "@schule/kurse/src/course/universes/werkstattTasks.ts";
import { gradedRound } from "@schule/kurse/src/course/worldRounds.ts";

/** Die Aufgabe als Kurs-Level: bei der Schalterwelt die gewertete Runde zum Seed (Randfälle, Zufallswelten), sonst die Werkstatt-Aufgabe mit dem Setup dieser Runde. */
export function aufgabeTask(a: AufgabeP): Task | undefined {
  if (a.welt === "werkstatt") {
    const basis = werkstattTasks.find((t) => t.id === a.taskId);
    if (!basis) return undefined;
    const cases = basis.cases?.length
      ? [{ ...basis.cases[0], name: "Deine Runde", universeSetup: a.setup }, ...basis.cases.slice(1)]
      : undefined;
    return { ...basis, universeSetup: a.setup, ...(cases ? { cases } : {}) } as Task;
  }
  const basis = kodierTasks.find((t) => t.id === "kodier-bi2-programm");
  if (!basis) return undefined;
  // Die gewertete Runde zum Seed (Randfälle, Zufallswelten); die sichtbare Welt zeigt die Zielzahl aus dem Auftrag.
  const runde = gradedRound(basis, a.seed);
  const mitZiel = (setup: unknown) => ({ ...(setup as object), ziel: a.ziel });
  return {
    ...runde,
    universeSetup: mitZiel(runde.universeSetup),
    ...(runde.cases ? { cases: runde.cases.map((fall, index) => (index === 0 ? { ...fall, universeSetup: mitZiel(fall.universeSetup) } : fall)) } : {}),
  } as Task;
}

/** Läuft das Programm in allen Runden der Aufgabe richtig? Schreibfehler melden sich als `syntax: true` (kein Versuch). */
export function pruefeProgramm(a: AufgabeP, code: string): Pruefung & { syntax?: boolean } {
  const task = aufgabeTask(a);
  if (!task) return { richtig: false, fehlercode: "programm", hinweis: "Diese Aufgabe gibt es nicht mehr." };
  try {
    const auswertung = evaluateProgram(task, fromCode(code, "python", task));
    if (auswertung.status === "success") return { richtig: true };
    return { richtig: false, fehlercode: "programm", hinweis: auswertung.message || "Die Ausgabe stimmt noch nicht." };
  } catch (fehler) {
    const text = fehler instanceof CodeError || fehler instanceof Error ? fehler.message : String(fehler);
    return { richtig: false, fehlercode: "programm", hinweis: text, syntax: true };
  }
}
