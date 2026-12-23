// Übungsart „luecken“ (gemeinsames Aufgabenformat, packages/luecken): Darin laufen alle Sprach-Aufgaben. Dazu die Generator-Form
// „sprache“ für gespeicherte Aufgaben (Protokolle, Serien, Meldungen, pausierte Runden): Sie wird beim Anzeigen in die gemeinsame
// Form gebracht.
import { useMemo } from "react";
import { LUECKEN_KIND } from "@schule/luecken/src/adapter";
import { LueckenExerciseView } from "@schule/luecken/src/ui/LueckenExerciseView";
import type { Aufgabe } from "../../content/sprache/aufgaben";
import { alsEntwurf, alsProtokoll, gemeinsameForm, SPRACHE_KIND } from "../../content/sprache/luecken";
import { registerExerciseView, type ExerciseViewProps } from "./registry";
import "../content/ContentView";

function FruehereAnsicht(props: ExerciseViewProps) {
  const { task, log, draft, viewState } = props;
  const a = task.data as Aufgabe;
  const neu = useMemo(() => gemeinsameForm(task), [task]);
  const protokoll = useMemo(() => (log === undefined ? undefined : alsProtokoll(a, log)), [a, log]);
  // Entwurf einer pausierten Runde in der Generator-Form: Eingaben, Versuche und Tipps gehen weiter
  const stand = useMemo(() => viewState ?? alsEntwurf(a, draft), [a, draft, viewState]);
  return <LueckenExerciseView {...props} task={neu} log={protokoll} draft={Array.isArray(draft) ? draft : undefined} viewState={stand} />;
}

registerExerciseView(LUECKEN_KIND, LueckenExerciseView);
registerExerciseView(SPRACHE_KIND, FruehereAnsicht);
