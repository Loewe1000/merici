// Ansichten der Übungsarten. Jede Übungsart (Task.kind) registriert eine React-Komponente, die ihre Aufgabe
// anzeigt, prüft und am Ende das Ergebnis meldet. Wie viele Versuche es gibt, entscheidet die Ansicht selbst:
// onResult("first") = gleich richtig, "second" = im 2. Versuch richtig, "failed" = nicht gelöst.
import type { ComponentType } from "react";
import type { ExerciseViewProps } from "./types";

export type ExerciseView = ComponentType<ExerciseViewProps>;

const views = new Map<string, ExerciseView>();

export function registerExerciseView(kind: string, view: ExerciseView): void {
  views.set(kind, view);
}

export function getExerciseView(kind: string): ExerciseView | undefined {
  return views.get(kind);
}

/** Darstellung einer Aufgabe über die registrierte Ansicht; unbekannte Art: Hinweis statt weißer Seite */
export function ExerciseBody(props: ExerciseViewProps) {
  const View = views.get(props.task.kind);
  if (!View) return <p className="muted exercise-missing">Diese Übungsart kann gerade nicht angezeigt werden ({props.task.kind}).</p>;
  return <View {...props} />;
}
