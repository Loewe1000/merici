// Übungsart „luecken“ (gemeinsames Aufgabenformat, packages/luecken). Dazu die frühere Art „musik“, die es nur noch in gespeicherten
// Aufgaben gibt (Protokolle, Serien, Meldungen, pausierte Runden): Sie wird beim Anzeigen in die gemeinsame Form gebracht.
import { useMemo } from "react";
import { LUECKEN_KIND } from "@schule/luecken/src/adapter";
import { LueckenExerciseView } from "@schule/luecken/src/ui/LueckenExerciseView";
import type { Aufgabe } from "../../content/musik/aufgaben";
import { alsEntwurf, alsProtokoll, gemeinsameForm, MUSIK_KIND } from "../../content/musik/luecken";
import { registerExerciseView, type ExerciseViewProps } from "./registry";
import "../content/ContentView";

function FruehereAnsicht(props: ExerciseViewProps) {
  const { task, log, draft, viewState } = props;
  const a = task.data as Aufgabe;
  const neu = useMemo(() => gemeinsameForm(task), [task]);
  const protokoll = useMemo(() => (log === undefined ? undefined : alsProtokoll(a, log)), [a, log]);
  // Entwurf einer Runde, die vor der Umstellung pausiert wurde: Eingaben, Versuche und Tipps gehen weiter
  const stand = useMemo(() => viewState ?? alsEntwurf(a, draft), [a, draft, viewState]);
  return <LueckenExerciseView {...props} task={neu} log={protokoll} draft={Array.isArray(draft) ? draft : undefined} viewState={stand} />;
}

registerExerciseView(LUECKEN_KIND, LueckenExerciseView);
registerExerciseView(MUSIK_KIND, FruehereAnsicht);
