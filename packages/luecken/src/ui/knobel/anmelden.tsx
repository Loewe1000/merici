// Ansicht des Knobelbretts im Fach anmelden (nur Mathe lädt diese Datei).
import type { ComponentType } from "react";
import type { ExerciseViewProps } from "@schule/kern/src/ui/player/types";
import { raetselVon } from "../../content/knobel/fach";
import type { Task } from "../../content/types";
import { ladeAnsichten } from "./ansichten";
import { KnobelKnoten } from "./KnobelKnoten";
import { KnobelSpiel } from "./KnobelSpiel";

/** Knoten „knobel“ zum Ansehen (registerFachAnsicht) */
export const knobelKnoten: ReadonlyMap<string, ComponentType<{ node: never }>> = new Map([["knobel", KnobelKnoten as ComponentType<{ node: never }>]]);

/** eigene Spielansicht für Aufgaben, die aus einem Knobelbrett bestehen (registerLuecken: spiel) */
export const knobelSpiel = (task: Task): ComponentType<ExerciseViewProps & { host: NonNullable<ExerciseViewProps["host"]> }> | null => {
  const raetsel = raetselVon(task);
  if (!raetsel) return null;
  // Ansichten neuer Bretter schon holen, bevor das Spiel sie zeichnet; einen Ladefehler meldet dann die Ansicht selbst
  ladeAnsichten(raetsel.brett).catch(() => undefined);
  return KnobelSpiel;
};
