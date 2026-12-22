// Ansichten der Übungsarten: die Registry liegt im Kern (@schule/kern/src/ui/player); hier nur die Stylesheets der Ansichten
// und die Typen unter dem bisherigen Pfad.
import "@schule/luecken/src/ui/content/content.css";
import "./exercise.css";

export { ExerciseBody, getExerciseView, registerExerciseView, type ExerciseView } from "@schule/kern/src/ui/player/registry";
export type { ExerciseMistake, ExerciseMode, ExerciseViewProps } from "@schule/kern/src/ui/player/types";
