// Auswertung der Probearbeit (Bildschirm 6): x von y richtig mit Positivem, ein klarer nächster Schritt, Themen, alle Aufgaben
// zum Aufklappen (deine Antwort und Lösungsweg), „Noch eine Runde“.
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { StudentPage } from "@schule/kern/src/ui/student/overview";
import { errorMessage } from "../../api";
import { ownTestsApi, type ProbeRunData, type ProbeTest } from "../../api-own-tests";
import type { ExamAnswer } from "../../shared/exam-types";
import { ExamResultTask } from "../exam/ExamResultTask";
import { href, navigate } from "../router";
import { correctFlags, progressOf, topicOf, topicsOf, weakestTopic, type Topic } from "./ownTestData";
import { newRound, useProbeAllow } from "./ownTestStart";
import "../exam/exam.css";
import "./probe.css";

/** „läuft gut“ erst ab 3 Aufgaben im Thema */
const isGood = (topic: Topic) => topic.total >= 3 && topic.correct / topic.total >= 0.8;
const isGrow = (topic: Topic) => topic.total >= 3 && topic.correct / topic.total < 0.5;

const listText = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`);

/** Ziel von „üben“: bei einer Übung die normale Übungsseite, sonst die gemischte Runde der Probearbeit */
function practiceHref(testId: string, blocks: { blockId: string; level: number }[], section?: string): string {
  const ids = [...new Set(blocks.map((item) => item.blockId))];
  if (ids.length === 1) return href.practice(ids[0], Math.min(...blocks.map((item) => item.level)) as 1 | 2 | 3);
  return href.probePractice(testId, section);
}

export function ProbeResult({ testId }: { testId: string }) {
  const [test, setTest] = useState<ProbeTest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => { setError(null); ownTestsApi.get(testId).then(setTest).catch((err) => setError(errorMessage(err))); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [testId]);
  const back = href.probe();
  if (error) return <StudentPage title="Probearbeit" backHref={back} backLabel="Probearbeit"><ErrorBox message={error} onRetry={load} /></StudentPage>;
  if (!test) return <StudentPage title="Probearbeit" backHref={back} backLabel="Probearbeit"><Loading /></StudentPage>;
  const doneIndex = test.runs.map((run, index) => (run.phase === "done" ? index : -1)).filter((index) => index >= 0).pop();
  if (doneIndex === undefined) {
    return (
      <StudentPage title={test.title} backHref={back} backLabel="Probearbeit">
        <p className="calm-note">Diese Probearbeit ist noch nicht abgegeben.</p>
        <p><a className="button primary" href={href.probeRun(test.id)}>Weitermachen</a></p>
      </StudentPage>
    );
  }
  return <Result test={test} run={test.runs[doneIndex]} before={test.runs.slice(0, doneIndex).filter((run) => run.phase === "done").pop() ?? null} />;
}

function Result({ test, run, before }: { test: ProbeTest; run: ProbeRunData; before: ProbeRunData | null }) {
  const allow = useProbeAllow();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [openTask, setOpenTask] = useState<number | null>(null);

  const flags = useMemo(() => correctFlags(run.items, run.answers), [run]);
  const correct = flags.filter(Boolean).length;
  const total = run.items.length;
  const topics = useMemo(() => topicsOf(run.items, flags), [run, flags]);
  const good = topics.filter(isGood);
  const weak = weakestTopic(topics);
  const wrong = run.items.filter((_, index) => !flags[index]);
  // nichts eingetragen: neutral „nicht bearbeitet“ (zählt beim Üben wie falsch)
  const untouched = run.items.map((item, index) => progressOf(item.task, run.answers[index]) === "empty");
  const untouchedCount = untouched.filter(Boolean).length;
  const beforeCorrect = before ? (before.correct ?? correctFlags(before.items, before.answers).filter(Boolean).length) : null;

  const positive = good.length
    ? `${listText(good.slice(0, 2).map((topic) => topic.title))} ${good.length === 1 ? "läuft" : "laufen"} schon gut.`
    : correct === total ? "Alles richtig." : correct > 0 ? "Ein Teil sitzt schon." : "Jetzt weißt du, woran du noch üben kannst.";

  const round = async (repeat: boolean) => {
    setBusy(true); setProblem(null); setInfo(null);
    try {
      const result = await newRound(test, repeat, allow);
      navigate(href.probeRun(result.test.id));
    } catch (err) { setProblem(errorMessage(err)); setBusy(false); }
  };

  return (
    <StudentPage title={test.title} backHref={href.probe()} backLabel="Probearbeit">
      <div className="probe-page">
        <div className="probe-stack">
          <div className="probe-card probe-score">
            <div className="probe-score-big">{correct} von {total}</div>
            <div className="probe-score-text">
              <span><b>richtig. {positive}</b></span>
              {untouchedCount > 0 && <span className="muted">{untouchedCount} nicht bearbeitet</span>}
              {beforeCorrect !== null && <span className="muted">Beim letzten Mal waren es {beforeCorrect}.</span>}
              {run.repeat && <span className="muted">Gleiche Aufgaben nochmal: Diese Runde zählt nicht für deinen Stand.</span>}
            </div>
          </div>

          <div className="probe-card">
            <h2>{wrong.length ? "Damit machst du weiter" : "Gut gemacht"}</h2>
            {wrong.length > 0
              ? (
                <>
                  <p><a className="button primary" href={practiceHref(test.id, wrong)}>Falsche Aufgaben üben</a></p>
                  <p className="muted">Du übst genau die Aufgabenarten, die noch nicht geklappt haben, mit Rückmeldung.</p>
                  {weak && topics.length > 1 && <p><a className="button secondary" href={practiceHref(test.id, run.items.filter((item) => topicOf(item.blockId).key === weak.key), weak.key)}>{weak.title} üben</a></p>}
                </>
              )
              : <p className="muted">Alle Aufgaben waren richtig. Probier eine neue Runde, mit anderen Aufgaben.</p>}
          </div>

          <div className="probe-card">
            <h2>Deine Themen</h2>
            <div className="probe-topics">
              {topics.map((topic) => (
                <div className="probe-topic" key={topic.key}>
                  <span>{topic.title}</span>
                  <span className={isGood(topic) ? "probe-good" : isGrow(topic) ? "probe-grow" : ""}>
                    {topic.correct} von {topic.total}{isGood(topic) ? " · läuft gut" : isGrow(topic) ? " · da geht noch mehr" : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="probe-card">
            <h2>Alle Aufgaben</h2>
            <div>
              {run.items.map((item, index) => {
                const open = openTask === index;
                const answer: ExamAnswer = { steps: run.answers[index] ?? [], at: run.submittedAt ?? run.startedAt };
                return (
                  <div className="probe-task" key={index}>
                    <button type="button" className="probe-task-head" aria-expanded={open} onClick={() => setOpenTask(open ? null : index)}>
                      <span className="name">{index + 1} · {topicOf(item.blockId).title}</span>
                      {flags[index]
                        ? <span className="probe-good"><Check size={16} strokeWidth={3} aria-hidden="true" /> richtig</span>
                        : untouched[index] ? <span className="muted">nicht bearbeitet</span> : <span className="probe-grow">noch nicht richtig</span>}
                      <span className="muted probe-task-more">{flags[index] ? "Ansehen" : "So geht's"} {open ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}</span>
                    </button>
                    {open && <ExamResultTask task={item.task} answer={answer} initialView={flags[index] ? "own" : "solution"} solutionLabel="So geht's" />}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="probe-end-links">
            <button type="button" className="link-button" onClick={() => void round(true)} disabled={busy}>Gleiche Aufgaben nochmal</button>
            <a className="link-button" href={href.probe()}>Fertig</a>
          </p>
          {problem && <p className="probe-note" role="alert">{problem}</p>}
          {info && <p className="probe-note info" role="status">{info}</p>}
        </div>

        <div className="probe-foot">
          <div className="probe-foot-in">
            <a className="link-button probe-wide" href={href.probe()}>Fertig</a>
            <span className="probe-foot-end">
              <button type="button" className="link-button probe-wide" onClick={() => void round(true)} disabled={busy}>Gleiche Aufgaben nochmal</button>
              <button type="button" className="button secondary probe-sub-btn" onClick={() => void round(false)} disabled={busy}>
                Noch eine Runde<small>neue Aufgaben, gleiche Themen</small>
              </button>
            </span>
          </div>
        </div>
      </div>
    </StudentPage>
  );
}
