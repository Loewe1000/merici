// Ansicht der Übungsart „kodier“ (Codierwerkstatt): zeigt die Aufgabe (Task.data = Aufgabe aus content/kodier), prüft sie
// im Browser mit den Regeln aus pruefen.ts und meldet nach höchstens zwei Versuchen first, second oder failed.
import { KODIER_KIND } from "../../content/kodier/defs";
import type { Aufgabe } from "../../content/kodier/aufgaben";
import KodierRunde from "./kodier/KodierRunde";
import { KodierHostContext } from "./kodier/KodierAufgabe";
import { registerExerciseView, type ExerciseViewProps } from "./registry";

function KodierAnsicht({ task, mode, onResult, log, draft, onDraft, autoHint, onTouched, host }: ExerciseViewProps) {
  const aufgabe = task.data as Aufgabe;
  return (
    // Der Rahmen der Runde gibt der Aufgabe den Bereich unten (Prüfen, Rückmeldung), wie bei den Aufgaben in Mathe
    <KodierHostContext.Provider value={host ?? null}>
      <KodierRunde
        aufgabe={aufgabe}
        modus={mode}
        onErgebnis={(outcome, protokoll, mistakes) => onResult(outcome, protokoll, mistakes)}
        log={log}
        draft={draft}
        onDraft={onDraft}
        autoHint={autoHint}
        onTouched={onTouched}
      />
    </KodierHostContext.Provider>
  );
}

registerExerciseView(KODIER_KIND, KodierAnsicht);
