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

type ProgrammPruefung = Pruefung & { syntax?: boolean };

/** letztes Urteil: Der Player fragt für dieselbe Eingabe mehrmals (vollständig? richtig?), jeder Lauf rechnet alle Runden durch */
let letztes: { aufgabe: string; code: string; pruefung: ProgrammPruefung } | null = null;

/**
 * Läuft das Programm in allen Runden der Aufgabe richtig? Was gar nicht läuft, zählt nicht als Versuch (`laeuftNicht`): Schreibfehler
 * (zusätzlich `syntax: true`) und bei den Codebuch-Aufgaben auch Fehler beim Ablauf (ein Text, wo eine Zahl gebraucht wird).
 */
export function pruefeProgramm(a: AufgabeP, code: string): ProgrammPruefung {
  const aufgabe = JSON.stringify([a.id, a.seed, a.ziel, a.setup]);
  if (letztes?.aufgabe !== aufgabe || letztes.code !== code) letztes = { aufgabe, code, pruefung: laufPruefen(a, code) };
  return letztes.pruefung;
}

function laufPruefen(a: AufgabeP, code: string): ProgrammPruefung {
  const task = aufgabeTask(a);
  if (!task) return { richtig: false, fehlercode: "programm", hinweis: "Diese Aufgabe gibt es nicht mehr." };
  try {
    const auswertung = evaluateProgram(task, fromCode(code, "python", task));
    if (auswertung.status === "success") return { richtig: true };
    const fehler = auswertung.results.find((r) => r.result.status !== "success")?.result.error;
    let hinweis = auswertung.message || "Die Ausgabe stimmt noch nicht.";
    if (a.welt === "werkstatt" && a.id.startsWith("ck") && fehler && !["goal", "carrot_crushed"].includes(fehler.code))
      return { richtig: false, fehlercode: "programm", hinweis, laeuftNicht: true };
    // Häufigster Grund für eine Schleife ohne Ende: Eine ungerade Zahl wird mit / geteilt und wird zur Kommazahl
    if (/Programmschritten wurde angehalten/.test(hinweis) && !/Kommazahl/.test(hinweis))
      hinweis += " Tipp: Teilst du eine ungerade Zahl mit / durch 2, entsteht eine Kommazahl und die Zahl wird nie genau 0. Ziehe vorher den Rest ab.";
    return { richtig: false, fehlercode: "programm", hinweis };
  } catch (fehler) {
    const text = fehler instanceof CodeError || fehler instanceof Error ? fehler.message : String(fehler);
    return { richtig: false, fehlercode: "programm", hinweis: text, syntax: true, laeuftNicht: true };
  }
}
