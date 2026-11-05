// Ansicht der Übungsart „luecken“ nur zum Lesen (Rückschau im Protokoll, Vorschau, Musterlösung): dieselben Darstellungen wie bisher
// (StepReview aus dem Protokoll, StaticTaskBody für Vorschau und Lösung), aber über die registrierte Ansicht (ExerciseBody).
import { useMemo } from "react";
import type { ExerciseViewProps } from "@schule/kern/src/ui/player/types";
import type { Task } from "@app/src/content";
import type { CalcMethodPrefs } from "../content/methods";
import { ContentView } from "@app/src/ui/content/ContentView";
import { StepReview } from "@app/src/ui/RunLog";
import { StaticTaskBody } from "@app/src/ui/TaskPreview";
import { fromCore } from "../adapter";
import { introInCard } from "../logic/situation";
import { SituationBand } from "../parts/Situation";
import { type LueckenResultLog } from "./snapshotCompat";

/** Einstellungen der lesenden Darstellung (ExerciseViewProps.options) */
export interface ReadOnlyOptions {
  /** Verfahrenswahl für die Anzeige; fehlt = die Wahl auf diesem Gerät */
  methods?: CalcMethodPrefs;
  /** nur Schritte, die bei richtigen Antworten erscheinen (showIf); Galerie */
  shownOnly?: boolean;
}

export function ReadOnlyLuecken({ task: core, mode, log, options }: ExerciseViewProps) {
  const task = useMemo(() => fromCore(core as never) as Task, [core]);
  if (log !== undefined) {
    // gespeichertes Protokoll: Einleitung und die Schritte mit den Versuchen des Kindes
    const steps = (log as Partial<LueckenResultLog> | null)?.steps ?? [];
    return (
      <>
        {task.intro && task.intro.length > 0 && (introInCard(task.intro) ? <SituationBand intro={task.intro} /> : <div className="review-intro"><ContentView content={task.intro} /></div>)}
        {task.steps.map((step, index) => (
          <StepReview key={index} step={step} log={steps[index]} number={task.steps.length > 1 ? index + 1 : null} total={task.steps.length} />
        ))}
      </>
    );
  }
  const { methods, shownOnly } = (options ?? {}) as ReadOnlyOptions;
  return <StaticTaskBody task={task} solution={mode === "review"} methods={methods} shownOnly={shownOnly} />;
}
