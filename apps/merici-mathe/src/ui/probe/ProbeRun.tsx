// Probearbeit bearbeiten (Bildschirme 4 und 5): Leiste mit Aufgabennummern (Haken bei beantworteten), die Aufgabe ohne jede
// Rückmeldung (ExamTask), „Später weitermachen“, Abgabe-Übersicht. Aufbau wie StudentExam (der Test der Lehrkraft, unverändert).
// Speichern: entprellt per PUT, zusätzlich lokal gepuffert, bis es geklappt hat; bei Fehler (auch 423) der Hinweis aus dem Entwurf.
import { beiSichern } from "@schule/kern/src/leerlauf/leerlauf-kern.mjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, CloudOff } from "lucide-react";
import { ExamTask } from "@schule/luecken/src/ui/ExamTask";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import type { CheckLog, User, BlockProgress } from "../../shared/api-types";
import { api, ApiError, errorMessage, forgetPendingResult, rememberPendingResult } from "../../api";
import { ownTestsApi, type ProbeRunData, type ProbeTest } from "../../api-own-tests";
import { href, navigate } from "../router";
import { takeDroppedNote } from "./ownTestStart";
import { clearBuffer, correctFlags, mergeAnswers, probeSessionResult, progressOf, readBuffer, writeBuffer } from "./ownTestData";
import "../exam/exam.css";
import "./probe.css";

const SAVE_DELAY = 700;
const RETRY_DELAY = 4000;
/** Server lehnt ab (schon abgegeben, Probearbeit weg …): erneutes Senden hilft nicht; 423 (Test der Lehrkraft läuft) und Netz schon */
const refused = (error: unknown) => error instanceof ApiError && !error.offline && error.status >= 400 && error.status < 500 && ![401, 408, 423, 429].includes(error.status);

const SAVE_FAILED = "Gerade nicht gespeichert. Deine Antworten bleiben hier, es wird gleich noch einmal versucht.";

function openText(open: number[]): string {
  const numbers = open.map((index) => index + 1);
  if (numbers.length === 1) return `Aufgabe ${numbers[0]} ist noch offen.`;
  if (numbers.length > 4) return `${numbers.length} Aufgaben sind noch offen.`;
  return `Aufgaben ${numbers.slice(0, -1).join(", ")} und ${numbers[numbers.length - 1]} sind noch offen.`;
}

export function ProbeRun({ user, testId, onSaved }: { user: User; testId: string; onSaved?: (progress: BlockProgress) => void }) {
  const [test, setTest] = useState<ProbeTest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setError(null);
    ownTestsApi.get(testId).then(setTest).catch((err) => setError(errorMessage(err)));
  }, [testId]);
  useEffect(load, [load]);

  if (error) return <main className="page narrow"><a className="back-link" href={href.probe()}>Zurück zur Probearbeit</a><ErrorBox message={error} onRetry={load} /></main>;
  if (!test) return <div className="center-screen"><Loading /></div>;
  const run = [...test.runs].reverse().find((item) => item.phase === "running");
  if (!run) {
    return (
      <main className="page narrow probe-page">
        <p className="calm-note">Diese Probearbeit hat gerade keine offene Runde.</p>
        <p>
          <a className="button primary" href={test.runs.some((item) => item.phase === "done") ? href.probeResult(test.id) : href.probe()}>
            {test.runs.some((item) => item.phase === "done") ? "Zur Auswertung" : "Zur Probearbeit"}
          </a>
        </p>
      </main>
    );
  }
  return <Runner key={run.id} user={user} test={test} run={run} onSaved={onSaved} />;
}

function Runner({ user, test, run, onSaved }: { user: User; test: ProbeTest; run: ProbeRunData; onSaved?: (progress: BlockProgress) => void }) {
  const items = run.items;
  const buffer = useMemo(() => readBuffer(test.id, run.id), [test.id, run.id]);
  const [answers, setAnswers] = useState<(CheckLog | null)[][]>(() => mergeAnswers(run, buffer));
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const [current, setCurrent] = useState(() => {
    const open = items.findIndex((item, index) => progressOf(item.task, answers[index]) !== "done");
    return open >= 0 ? open : 0;
  });
  const [view, setView] = useState<"task" | "overview">("task");
  const [phase, setPhase] = useState<"running" | "submitting">("running");
  const [failing, setFailing] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [dropped] = useState(takeDroppedNote);
  const [dockEl, setDockEl] = useState<HTMLElement | null>(null);
  const [layout, setLayout] = useState<{ withPad: boolean; floating: boolean } | null>(null);

  // --- Speichern: Version hochzählen, nach kurzer Ruhe senden, bei Fehler wiederholen ---
  const version = useRef(buffer?.answers.some((list) => list.some(Boolean)) ? 1 : 0);
  const savedVersion = useRef(0);
  const timer = useRef(0);
  const inflight = useRef<Promise<boolean> | null>(null);
  const flushRef = useRef<() => Promise<boolean>>(async () => true);
  const send = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(timer.current);
    while (savedVersion.current < version.current) {
      const sent = version.current;
      try {
        await ownTestsApi.saveRun(test.id, run.id, { answers: answersRef.current });
        savedVersion.current = sent;
        if (sent === version.current) clearBuffer(test.id, run.id);
        setFailing(false);
      } catch (err) {
        if (refused(err)) { setStopped(true); setFailing(false); return false; }
        setFailing(true);
        timer.current = window.setTimeout(() => { void flushRef.current(); }, RETRY_DELAY);
        return false;
      }
    }
    return true;
  }, [test.id, run.id]);
  const flush = useCallback((): Promise<boolean> => {
    if (!inflight.current) inflight.current = send().finally(() => { inflight.current = null; });
    return inflight.current;
  }, [send]);
  flushRef.current = flush;

  useEffect(() => {
    if (version.current > 0) void flush(); // Rest vom letzten Mal (lokaler Puffer)
    const again = () => { if (savedVersion.current < version.current) void flush(); };
    const hide = () => { if (document.visibilityState === "hidden") again(); };
    window.addEventListener("online", again);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", again);
    const abbestellen = beiSichern(() => (savedVersion.current < version.current ? flush() : undefined)); // kurz vor dem Abmelden durch Inaktivität
    return () => {
      window.removeEventListener("online", again);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", again);
      abbestellen();
      window.clearTimeout(timer.current);
    };
  }, [flush]);

  const onChange = useCallback((index: number, steps: (CheckLog | null)[]) => {
    const next = answersRef.current.map((list, at) => (at === index ? steps : list));
    answersRef.current = next;
    setAnswers(next);
    version.current += 1;
    writeBuffer(test.id, run.id, next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { void flush(); }, SAVE_DELAY);
  }, [flush, test.id, run.id]);

  const states = items.map((item, index) => progressOf(item.task, answers[index]));
  const openList = states.flatMap((state, index) => (state === "done" ? [] : [index]));
  const doneCount = items.length - openList.length;
  const isLast = current === items.length - 1;

  // aktive Nummer beim Wechsel in die Mitte der Leiste holen
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    navRef.current?.querySelector<HTMLElement>(".exam-nav-item.current")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [current, view]);

  const go = (index: number) => { if (index < 0 || index >= items.length) return; setProblem(null); setCurrent(index); setView("task"); };
  const later = async () => { await flush(); navigate(href.home()); };

  const submit = async () => {
    if (phase !== "running") return;
    setPhase("submitting"); setProblem(null);
    await flush();
    const latest = answersRef.current;
    const flags = correctFlags(items, latest);
    const correct = flags.filter(Boolean).length;
    try {
      await ownTestsApi.submitRun(test.id, run.id, { answers: latest, correct, total: items.length });
    } catch (err) {
      if (!refused(err)) {
        setPhase("running");
        setProblem("Das Abgeben hat gerade nicht geklappt. Prüfe die Verbindung und versuch es gleich nochmal. Deine Antworten bleiben erhalten.");
        return;
      }
      // schon abgegeben (z. B. in einem anderen Fenster): weiter zur Auswertung
      navigate(href.probeResult(test.id), { replace: true });
      return;
    }
    clearBuffer(test.id, run.id);
    // Lernstand: wie eine gemischte Runde (nicht bei „Gleiche Aufgaben nochmal“); bleibt bei Fehler liegen und geht beim nächsten Start raus
    if (!run.repeat) {
      const key = "probe-" + run.id;
      const result = probeSessionResult(items, flags, latest);
      if (result) {
        rememberPendingResult(user.id, key, result);
        void api.saveResult(result).then((saved) => { forgetPendingResult(user.id, key); if (!("saved" in saved)) onSaved?.(saved); }).catch(() => { /* bleibt liegen */ });
      }
    }
    navigate(href.probeResult(test.id), { replace: true });
  };

  const bar = useMemo(() => (
    <div className="dock-bar exam-bar">
      <span className="probe-later probe-wide">
        <button type="button" className="link-button" onClick={() => void later()}>Später weitermachen</button>
        <small>Du findest die Arbeit unter „Probearbeit“.</small>
      </span>
      <button type="button" className="button secondary big check-button exam-back" onClick={() => go(current - 1)} disabled={current === 0}>Zurück</button>
      <button type="button" className="button primary big check-button" onClick={() => (isLast ? setView("overview") : go(current + 1))}>{isLast ? "Zur Abgabe" : "Weiter"}</button>
    </div>
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [current, isLast, items.length]);

  const header = (
    <header className="exam-top">
      <h1 className="exam-title" title={test.title}>Probearbeit · {test.title}</h1>
      <div className="exam-top-end">
        <button type="button" className="link-button probe-narrow" onClick={() => void later()}>Später weitermachen</button>
        {failing && <span className="exam-save-note" role="status"><CloudOff size={16} aria-hidden="true" /> Gerade nicht gespeichert</span>}</div>
    </header>
  );
  const notes = (
    <>
      {stopped && <p className="exam-problem" role="alert">Diese Probearbeit lässt sich nicht mehr ändern. <a href={href.probe()}>Zur Probearbeit</a></p>}
      {failing && <p className="exam-problem" role="status">{SAVE_FAILED}</p>}
      {problem && <p className="exam-problem" role="alert">{problem}</p>}
      {dropped && <p className="probe-note info" role="status">{dropped}</p>}
    </>
  );

  if (view === "overview") {
    const allDone = openList.length === 0;
    return (
      <div className="player exam-player">
        {header}
        <main className="probe-overview">
          <h1>Fertig?</h1>
          {notes}
          <div className="probe-card">
            <p style={{ fontSize: "1.15rem" }}><b>{doneCount} von {items.length} beantwortet.</b> {allDone ? "Alles ist ausgefüllt." : openText(openList)}</p>
            <div className="probe-overview-bar">
              {items.map((_, index) => (
                <button key={index} type="button" className={"exam-nav-item probe-nav-item" + (states[index] === "done" ? " filled" : " open")} aria-label={`Aufgabe ${index + 1}${states[index] === "done" ? ", beantwortet" : ", offen"}`} onClick={() => go(index)}>
                  {index + 1}{states[index] === "done" && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                </button>
              ))}
            </div>
            <p className="muted">Danach siehst du gleich, was richtig ist.</p>
          </div>
          <div className="probe-overview-actions">
            {allDone
              ? <button type="button" className="button primary big" onClick={() => void submit()} disabled={phase !== "running"} data-autofocus>Abgeben</button>
              : <>
                <button type="button" className="button primary big" onClick={() => go(openList[0])} data-autofocus>Zu Aufgabe {openList[0] + 1}</button>
                <button type="button" className="button secondary big" onClick={() => void submit()} disabled={phase !== "running"}>Trotzdem abgeben</button>
              </>}
            <button type="button" className="button secondary big" onClick={() => go(items.length - 1)}>Zurück</button>
          </div>
        </main>
        {phase === "submitting" && <div className="exam-sending" role="status" aria-live="polite"><p>Wird abgegeben …</p></div>}
      </div>
    );
  }

  return (
    <div className={"player exam-player probe-run" + (layout?.withPad ? " with-pad" : "") + (layout?.floating ? " pad-floating" : "")}>
      {header}
      <nav className="exam-nav" aria-label="Aufgaben" ref={navRef}>
        {items.map((_, index) => (
          <button
            key={index}
            type="button"
            className={"exam-nav-item probe-nav-item" + (index === current ? " current" : "") + (states[index] === "done" ? " filled" : states[index] === "partial" ? " partial" : "")}
            aria-current={index === current ? "step" : undefined}
            aria-label={`Aufgabe ${index + 1}${states[index] === "done" ? ", beantwortet" : states[index] === "partial" ? ", angefangen" : ""}`}
            onClick={() => go(index)}
          >{index + 1}{states[index] === "done" && <Check size={12} strokeWidth={3} aria-hidden="true" />}</button>
        ))}
      </nav>
      <div className="player-body">
        <main className="player-main exam-main probe-run-main">
          {notes}
          <ExamTask
            key={current}
            task={items[current].task}
            index={current}
            saved={answers[current] ?? []}
            onChange={(steps) => onChange(current, steps)}
            dock={dockEl}
            bar={bar}
            onLayout={setLayout}
          />
          <p className="muted">Was richtig ist, siehst du nach dem Abgeben.</p>
        </main>
        <aside className="player-dock exam-dock" aria-label="Eingabe" ref={setDockEl} />
      </div>
    </div>
  );
}
