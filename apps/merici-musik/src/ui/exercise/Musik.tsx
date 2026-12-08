// Ansicht der Übungsart „musik“: zeigt die Aufgabe (Task.data = Aufgabe aus content/musik), prüft sie im Browser mit den
// Regeln aus pruefen.ts und meldet nach höchstens zwei Versuchen first, second oder failed.
import { MUSIK_KIND } from "../../content/musik/defs";
import type { Aufgabe } from "../../content/musik/aufgaben";
import MusikRunde from "./musik/MusikRunde";
import { MusikHostContext } from "./musik/MusikAufgabe";
import { registerExerciseView, type ExerciseViewProps } from "./registry";

function MusikAnsicht({ task, mode, onResult, log, draft, onDraft, autoHint, onTouched, host }: ExerciseViewProps) {
  return (
    <MusikHostContext.Provider value={host ?? null}>
      <MusikRunde
        aufgabe={task.data as Aufgabe}
        modus={mode}
        onErgebnis={(outcome, protokoll, mistakes) => onResult(outcome, protokoll, mistakes)}
        log={log}
        draft={draft}
        onDraft={onDraft}
        autoHint={autoHint}
        onTouched={onTouched}
      />
    </MusikHostContext.Provider>
  );
}

registerExerciseView(MUSIK_KIND, MusikAnsicht);
