// Verbindung der Lücken-Ansicht zum Rahmen des Kerns: Bereich unten (Tastenfeld, Rückmeldung, Hauptknopf), Zustand für die Pause,
// Eingaben als Entwurf, „Aufgabe melden“, „schon etwas getan“.
import { beiSichern } from "@schule/kern/src/leerlauf/leerlauf-kern.mjs";
import { useEffect, useLayoutEffect, useRef } from "react";
import { DockStatus } from "@schule/kern/src/ui/kit/DockStatus";
import { type Round } from "./useRound";
import { inputEmpty } from "../logic/inputEmpty";
import { PadArea } from "../parts/PadArea";
import { type LueckenViewState } from "../ui/snapshotCompat";
import { type Task } from "@app/src/content";

/** Vorgabe zum Pausieren: schon geprüft (erst dann wird gesichert) */
const checkedOf = (r: Round) => r.stepIdx > 0 || r.runs.some((item) => item.errors > 0 || item.mode !== "edit");

export function useEmbedBridge(r: Round, original: Task, onViewState: (state: unknown, pos: { step: number; tries: number }, checked: boolean) => void, onDraft: ((draft: unknown) => void) | undefined) {
  const embed = r.embed!;
  const latest = useRef(r);
  latest.current = r;

  // Bereich unten: bei jedem Rendern neu setzen (der Rahmen liest ihn aus dem Speicher; die Tastenfelder behalten ihre Stelle im Baum)
  useLayoutEffect(() => {
    const { host } = embed;
    if (r.stepIsBroken) {
      host.setDock({ primary: { label: host.nextLabel, onClick: host.skip }, ariaLabel: "Weiter" });
      return;
    }
    const { run, stepLog, stepIdx, updateRun, check, fillOn, dockFeedback, showPad, nothingYet, unchanged, primaryLabel, nudgeEmpty, primary, primaryRef, hasPad, floating } = r;
    host.setDock({
      pad: <PadArea r={r} />,
      status: (
        <DockStatus
          feedback={dockFeedback}
          onForce={() => check(true)}
          onFill={fillOn}
          whyOpen={!!run.showWhy}
          onWhy={() => {
            if (!run.showWhy) stepLog(stepIdx).whyOpened = true;
            updateRun((item) => ({ ...item, showWhy: !item.showWhy }));
          }}
        />
      ),
      primary: showPad ? null : { label: primaryLabel, onClick: () => (nothingYet && (primaryLabel === "Prüfen" || primaryLabel === "Weiter") ? nudgeEmpty() : primary()), ariaDisabled: nothingYet || unchanged, ref: primaryRef },
      withPad: hasPad,
      floating,
      ariaLabel: "Eingabe",
    });
  });
  useLayoutEffect(() => () => embed.host.setDock(null), [embed]);

  // „Aufgabe melden“: Stand der Schritte beim Melden
  useEffect(() => {
    embed.host.setReportContext(() => {
      const s = latest.current;
      const { run } = s;
      return {
        stepIdx: s.stepIdx, inputs: run.inputs, mode: run.mode, failed: !!run.failed, remark: run.feedback?.tone === "remark",
        hintShown: s.hintLevel > 0, whyShown: !!run.showWhy,
        wayShown: run.mode === "solution" && run.tries?.length ? (run.view ?? run.tries.length) === run.tries.length : run.showWay,
        steps: s.logRef.current.key === s.taskKey ? s.logRef.current.steps : [],
      };
    });
    return () => embed.host.setReportContext(null);
  }, [embed]);

  // Zustand für die Pause: bei jeder Änderung der Stelle (Prüfen, Schritt, Tipp, Beispiel)
  const recorded = r.recordedRef.current === r.taskKey;
  useEffect(() => {
    const s = latest.current;
    const done = s.recordedRef.current === s.taskKey;
    const logged = s.logRef.current.key === s.taskKey ? s.logRef.current : null;
    const state: LueckenViewState = {
      stepIdx: s.stepIdx, runs: s.runs, hintLevel: s.hintLevel,
      ...(done ? {} : { steps: logged?.steps ?? [] }),
      ...(!done && logged?.example ? { example: logged.example } : {}),
      ...(s.task.verfahren !== original.verfahren && s.task.verfahren !== undefined ? { verfahren: s.task.verfahren } : {}),
    };
    onViewState(state, { step: s.stepIdx, tries: s.runs.reduce((sum, item) => sum + item.errors, 0) }, checkedOf(s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.pauseKey, r.task]);

  // Eingaben der laufenden Aufgabe als Entwurf (erst nach dem ersten Prüfen, wie beim alten Player)
  const checked = checkedOf(r);
  const inputsKey = checked && r.editing ? JSON.stringify(r.run.inputs) : "";
  const firstInputs = useRef(inputsKey);
  useEffect(() => {
    if (!onDraft) return;
    if (!r.editing) { onDraft(null); return; }
    if (!inputsKey || inputsKey === firstInputs.current) return;
    onDraft(latest.current.run.inputs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputsKey, r.editing]);

  // „Aufhören?“ fragt nach, sobald etwas eingetragen oder ein Schritt weiter ist
  const begun = !recorded && (r.stepIdx > 0 || r.runs.some((item) => item.errors > 0 || item.inputs.some((input) => inputEmpty(input) === false)));
  useEffect(() => { embed.host.setBegun(begun); }, [embed, begun]);

  // Kurz vor dem Abmelden durch Inaktivität: auch Eingaben, die noch nie geprüft wurden
  const ungeprueft = useRef<() => void>(() => {});
  ungeprueft.current = () => { if (onDraft && begun && r.editing) onDraft(latest.current.run.inputs); };
  useEffect(() => beiSichern(() => ungeprueft.current()), []);

  // breite Einleitung neben der Aufgabe: Klasse am Hauptbereich des Rahmens
  useLayoutEffect(() => {
    const main = r.mainRef.current;
    if (!main) return;
    main.classList.toggle("intro-beside", r.introBeside);
    return () => main.classList.remove("intro-beside");
  }, [r.introBeside, r.mainRef]);
}
