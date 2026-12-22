// Aufgabe nur lesend zeigen – für Rückschau (Protokoll), Vorschau (Katalog, Werkstatt) und Prüfansicht: über die registrierte
// Ansicht der Übungsart (ExerciseBody, ui/ReadOnlyLuecken).
import { useMemo, type ReactNode } from "react";
import { ExerciseBody } from "@schule/kern/src/ui/player/registry";
import type { StepLog } from "../shared/logs";
import type { CalcMethodPrefs } from "../content/methods";
import type { Task } from "../content/types";
import { toCore } from "../adapter";
// Ansicht der Übungsart und Rahmen der App anmelden (Mathe und Physik: frameSlots.tsx, sonst ui/exercise der App)
import "@app/src/ui/ansichten.app";

const noop = () => {};

/** Aufgabe ohne Eingaben: Vorschau (solution=false) oder mit Musterlösung (solution=true) */
export function TaskBodyView({ task, solution, methods, shownOnly }: { task: Task; solution: boolean; methods?: CalcMethodPrefs; shownOnly?: boolean }): ReactNode {
  const core = useMemo(() => toCore(task), [task]);
  const options = useMemo(() => ({ methods, shownOnly }), [methods, shownOnly]);
  return <ExerciseBody task={core as never} mode={solution ? "review" : "preview"} onResult={noop} options={options} />;
}

/** Aufgabe mit den Versuchen aus einem Protokoll: Einleitung und je Schritt die Rückschau (StepReview) */
export function ReviewBodyView({ task, steps }: { task: Task; steps: readonly (StepLog | undefined)[] }): ReactNode {
  const core = useMemo(() => toCore(task), [task]);
  return <ExerciseBody task={core as never} mode="review" log={{ steps }} onResult={noop} />;
}
