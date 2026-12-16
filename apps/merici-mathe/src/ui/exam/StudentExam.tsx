// Testseite des Kindes (docs/TEST-MODUS.md, „Durchführen“): Kopf mit Titel, Restzeit und „Abgeben“, Leiste 1 2 3 …, die Aufgabe
// ohne jede Rückmeldung (ExamTask aus dem Lücken-Player), Zurück/Weiter, laufendes Speichern und Abgabe (auch bei Zeitende).
// Gerendert wird nur diese Seite (ExamGate), keine Navigation.
import { beiSichern } from "@schule/kern/src/leerlauf/leerlauf-kern.mjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, CloudOff, Send } from "lucide-react";
import { ConfirmDialog } from "@schule/kern/src/ui/common";
import { ExamTask } from "@schule/luecken/src/ui/ExamTask";
import type { Task } from "../../content";
import type { CheckLog } from "../../shared/api-types";
import type { ExamAnswer, StudentExamRun } from "../../shared/exam-types";
import { ApiError } from "../../api";
import { examApi } from "../../api-exam";
import { ExamClock } from "./ExamClock";
import "./exam.css";

type Phase = "running" | "submitting" | "done";
type DoneReason = "user" | "time" | "closed";

const SAVE_DELAY = 700;
const RETRY_DELAY = 4000;

const answered = (answer: ExamAnswer | null | undefined) => !!answer && answer.steps.some((log) => log !== null);

/** leer = nichts eingetragen, angefangen = nicht alle Felder, fertig = alles ausgefüllt (egal ob richtig) */
function progressOf(task: Task, answer: ExamAnswer | null | undefined): "empty" | "partial" | "done" {
  const logs = answer?.steps ?? [];
  if (!logs.some(Boolean)) return "empty";
  const complete = task.steps.every((step, index) => { const log = logs[index]; return log ? !log.status.includes("empty") : !!step.showIf; });
  return complete ? "done" : "partial";
}

function unfinishedText(empty: number, partial: number): string {
  const open = empty + partial;
  if (open === 0) return "Alles ausgefüllt.";
  const head = open === 1 ? "Eine Aufgabe ist noch nicht fertig" : `${open} Aufgaben sind noch nicht fertig`;
  return head + (empty > 0 && partial > 0 ? `, davon ${empty === 1 ? "eine leer" : `${empty} leer`}.` : empty > 0 && open === 1 ? " (leer)." : ".");
}
/** Server lehnt ab (Test beendet, schon abgegeben …): erneutes Senden hilft nicht */
const refused = (error: unknown) => error instanceof ApiError && !error.offline && error.status >= 400 && error.status < 500 && error.status !== 401 && error.status !== 408 && error.status !== 429;

/** Speichern: gesammelt je Aufgabe, nach kurzer Ruhe, bei Netzfehler Wiederholung; flush() wartet, bis alles angekommen ist */
function useSaver(examId: string, onRefused: () => void) {
  const dirty = useRef(new Map<number, ExamAnswer>());
  const running = useRef<Promise<boolean> | null>(null);
  const timer = useRef(0);
  const [failing, setFailing] = useState(false);
  const refusedRef = useRef(onRefused);
  refusedRef.current = onRefused;

  const send = useCallback(async (): Promise<boolean> => {
    while (dirty.current.size) {
      const [index, answer] = dirty.current.entries().next().value as [number, ExamAnswer];
      try {
        await examApi.save(examId, { index, answer });
        if (dirty.current.get(index) === answer) dirty.current.delete(index);
        setFailing(false);
      } catch (error) {
        if (refused(error)) { refusedRef.current(); dirty.current.clear(); return false; }
        setFailing(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => { void flush(); }, RETRY_DELAY);
        return false;
      }
    }
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId]);
  const flush = useCallback((): Promise<boolean> => {
    window.clearTimeout(timer.current);
    if (!running.current) running.current = send().finally(() => { running.current = null; });
    return running.current;
  }, [send]);
  const schedule = useCallback((index: number, answer: ExamAnswer) => {
    dirty.current.set(index, answer);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { void flush(); }, SAVE_DELAY);
  }, [flush]);
  /** alles senden; false = nicht gelungen */
  const flushAll = useCallback(async () => {
    for (let round = 0; round < 3; round++) {
      if (!(await flush())) return false;
      if (!dirty.current.size) return true;
    }
    return !dirty.current.size;
  }, [flush]);

  useEffect(() => {
    const again = () => { if (dirty.current.size) void flush(); };
    const hide = () => { if (document.visibilityState === "hidden") again(); };
    window.addEventListener("online", again);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", again);
    const abbestellen = beiSichern(() => (dirty.current.size ? flush() : undefined)); // kurz vor dem Abmelden durch Inaktivität
    return () => {
      window.removeEventListener("online", again);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", again);
      abbestellen();
      window.clearTimeout(timer.current);
    };
  }, [flush]);
  return { schedule, flushAll, failing };
}

export function StudentExam({ run, onFinished }: { run: StudentExamRun; onFinished: () => void }) {
  const { tasks, settings } = run;
  const [answers, setAnswers] = useState<(ExamAnswer | null)[]>(() => tasks.map((_, index) => run.answers[index] ?? null));
  const [current, setCurrent] = useState(() => {
    const open = answers.findIndex((answer) => !answered(answer));
    return open >= 0 ? open : 0;
  });
  const [phase, setPhase] = useState<Phase>("running");
  const [reason, setReason] = useState<DoneReason>("user");
  const [confirm, setConfirm] = useState<"submit" | "skip" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [dockEl, setDockEl] = useState<HTMLElement | null>(null);
  const [layout, setLayout] = useState<{ withPad: boolean; floating: boolean } | null>(null);
  const phaseRef = useRef<Phase>("running");
  phaseRef.current = phase;

  const finish = useCallback((why: DoneReason) => { setReason(why); setPhase("done"); }, []);
  const saver = useSaver(run.id, () => {
    // Server lehnt Speichern ab: Test ist beendet oder abgegeben. Stimmt das, geht es zur Abgabe-Seite.
    examApi.run(run.id).catch((error) => { if (refused(error) && phaseRef.current === "running") finish("closed"); });
  });

  // Bildschirm anlassen, solange der Test läuft (wo der Browser es erlaubt)
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request(type: "screen"): Promise<{ release(): Promise<void> }> } };
    const get = () => { nav.wakeLock?.request("screen").then((value) => { lock = value; }).catch(() => {}); };
    get();
    const visible = () => { if (document.visibilityState === "visible") get(); };
    document.addEventListener("visibilitychange", visible);
    return () => { document.removeEventListener("visibilitychange", visible); lock?.release().catch(() => {}); };
  }, []);

  const states = tasks.map((task, index) => progressOf(task, answers[index]));
  const emptyCount = states.filter((value) => value === "empty").length;
  const partialCount = states.filter((value) => value === "partial").length;

  /** Abgabe: erst alles speichern, dann abgeben. user = bei Fehler zurück zur Aufgabe; time = weiter versuchen, bis es klappt */
  const submit = useCallback(async (why: "user" | "time") => {
    if (phaseRef.current !== "running") return;
    setConfirm(null);
    setProblem(null);
    setReason(why);
    setPhase("submitting");
    phaseRef.current = "submitting";
    for (;;) {
      const saved = await saver.flushAll();
      try {
        if (saved || why === "time") {
          await examApi.submit(run.id);
          finish(why);
          return;
        }
      } catch (error) {
        // schon abgegeben oder Test beendet: gilt als abgegeben
        if (refused(error)) { finish(why === "time" ? "time" : "closed"); return; }
      }
      if (why === "user") {
        setPhase("running");
        phaseRef.current = "running";
        setProblem("Das Abgeben hat gerade nicht geklappt. Prüfe die Verbindung und versuch es gleich nochmal. Deine Antworten bleiben erhalten.");
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 3000));
    }
  }, [finish, run.id, saver]);

  const onChange = useCallback((index: number, steps: (CheckLog | null)[]) => {
    const answer: ExamAnswer = { steps, at: new Date().toISOString() };
    setAnswers((list) => list.map((item, at) => (at === index ? answer : item)));
    saver.schedule(index, answer);
  }, [saver]);

  const go = (index: number) => {
    if (index < 0 || index >= tasks.length || index === current) return;
    setProblem(null);
    setCurrent(index);
  };
  const forward = () => {
    // Ohne Zurück-Taste (navigation aus) gibt es kein Wiederkommen: leere Aufgabe vorher nachfragen
    if (!settings.navigation && !answered(answers[current])) setConfirm("skip");
    else go(current + 1);
  };

  const isLast = current === tasks.length - 1;
  const bar = useMemo(() => (
    <div className="dock-bar exam-bar">
      {settings.navigation && (
        <button type="button" className="button secondary big check-button exam-back" onClick={() => go(current - 1)} disabled={current === 0}>Zurück</button>
      )}
      {isLast ? (
        <button type="button" className="button primary big check-button" onClick={() => setConfirm("submit")}><Send size={20} aria-hidden="true" /> Abgeben</button>
      ) : (
        <button type="button" className="button primary big check-button" onClick={forward}>Weiter</button>
      )}
    </div>
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [settings.navigation, current, isLast, answers]);

  if (phase === "done") {
    return (
      <div className="player exam-player exam-done">
        <main className="exam-done-card" role="status">
          <span className="exam-done-icon"><Check size={40} strokeWidth={3} aria-hidden="true" /></span>
          <h1>Abgegeben</h1>
          <p>{reason === "time" ? "Die Zeit war um. Dein Test wurde abgegeben." : reason === "closed" ? "Der Test wurde beendet. Deine Antworten sind abgegeben." : "Deine Antworten sind angekommen."}</p>
          <p className="muted">Deine Lehrkraft schaut sich den Test an. Dein Ergebnis siehst du später auf der Startseite.</p>
          <button type="button" className="button primary big" onClick={onFinished} data-autofocus>Zur Startseite</button>
        </main>
      </div>
    );
  }

  return (
    <div className={"player exam-player" + (layout?.withPad ? " with-pad" : "") + (layout?.floating ? " pad-floating" : "")}>
      <header className="exam-top">
        <h1 className="exam-title" title={run.title}>{run.title}</h1>
        <div className="exam-top-end">
          {saver.failing && <span className="exam-save-note" role="status"><CloudOff size={16} aria-hidden="true" /> Speichern klappt gerade nicht. Ich versuche es weiter.</span>}
          {run.deadline && <ExamClock deadline={run.deadline} now={run.now} onEnd={() => { void submit("time"); }} />}
          <button type="button" className="button secondary exam-submit" onClick={() => setConfirm("submit")} disabled={phase !== "running"}>Abgeben</button>
        </div>
      </header>

      {settings.navigation ? (
        <nav className="exam-nav" aria-label="Aufgaben">
          {tasks.map((_, index) => (
            <button
              key={index}
              type="button"
              className={"exam-nav-item" + (index === current ? " current" : "") + (states[index] === "done" ? " filled" : states[index] === "partial" ? " partial" : "")}
              aria-current={index === current ? "step" : undefined}
              aria-label={`Aufgabe ${index + 1}${states[index] === "done" ? ", fertig" : states[index] === "partial" ? ", angefangen" : ""}`}
              onClick={() => go(index)}
            >{index + 1}</button>
          ))}
        </nav>
      ) : (
        <p className="exam-count">Aufgabe {current + 1} von {tasks.length}</p>
      )}

      <div className="player-body">
        <main className="player-main exam-main">
          {problem && <p className="exam-problem" role="alert">{problem}</p>}
          <ExamTask
            key={current}
            task={tasks[current]}
            index={current}
            saved={answers[current]?.steps ?? []}
            onChange={(steps) => onChange(current, steps)}
            dock={dockEl}
            bar={bar}
            onLayout={setLayout}
          />
        </main>
        <aside className="player-dock exam-dock" aria-label="Eingabe" ref={setDockEl} />
      </div>

      {confirm === "submit" && (
        <ConfirmDialog
          title="Test abgeben?"
          text={<>
            {unfinishedText(emptyCount, partialCount)}
            {" "}Danach kannst du nichts mehr ändern.
          </>}
          confirmLabel="Abgeben"
          cancelLabel="Weiter bearbeiten"
          safeDefault
          onConfirm={() => { void submit("user"); }}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm === "skip" && (
        <ConfirmDialog
          title="Aufgabe überspringen?"
          text="Diese Aufgabe ist noch leer. Du kannst nicht zu ihr zurück."
          confirmLabel="Überspringen"
          cancelLabel="Hier bleiben"
          safeDefault
          onConfirm={() => { setConfirm(null); go(current + 1); }}
          onCancel={() => setConfirm(null)}
        />
      )}
      {phase === "submitting" && (
        <div className="exam-sending" role="status" aria-live="polite">
          <p>{reason === "time" ? "Die Zeit ist um. Dein Test wird abgegeben …" : "Wird abgegeben …"}</p>
        </div>
      )}
    </div>
  );
}
