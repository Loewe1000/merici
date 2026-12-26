// Einzelansicht Kind × Level für die Lehrkraft: Stand, Zahlen, aktueller Entwurf bzw. letztes Programm (bei Blöcken schreibgeschützt
// als Blöcke + Text), Welt-Seed und alle Versuche. Aufgerufen aus Lernstand › Kurse und von der Startseite („Jetzt wichtig“).
import { Component, Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, Check, Copy, Lightbulb, XCircle } from "lucide-react";
import type { CourseAttemptDetail, CourseStudentTaskDetail } from "../../shared/course-teacher";
import { errorMessage } from "@app/src/api";
import { Dialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { BlockPreview } from "@app/src/ui/course-catalog.app";
import { courseTeacherApi } from "./api";
import { CourseStateMark } from "./CourseStateMark";
import "./course-lernstand.css";

// Die Blockansicht liefert die App (Weiche course-catalog.app): Blockly ist groß und lädt erst, wenn ein Entwurf aus Blöcken da ist.
// Apps ohne Programme (Physik) haben keine (null); dann fehlen auch Programmtext und Versuchs-Quelltext.

const LANGUAGE_LABEL: Record<string, string> = { blocks: "Blöcke", python: "Python", javascript: "JavaScript", sql: "SQL", automaton: "Automat", automat: "Automat" };
const languageLabel = (language: string) => LANGUAGE_LABEL[language] ?? language;

const dateTime = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const relative = (iso: string): string => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "gerade eben";
  if (minutes < 60) return `vor ${minutes} Min.`;
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(new Date()) - day(new Date(iso))) / 86_400_000);
  if (days === 0) return `vor ${Math.round(minutes / 60)} Std.`;
  if (days === 1) return "gestern";
  if (days < 7) return `vor ${days} Tagen`;
  return new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short" });
};

/** fängt ein fehlgeschlagenes Nachladen der Blockansicht ab (der Programmtext steht trotzdem darunter) */
class SoftBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <p className="cld-soft">Die Blockansicht konnte nicht geladen werden. Der Programmtext steht darunter.</p> : this.props.children;
  }
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="link-button cld-copy" onClick={() => {
      void navigator.clipboard?.writeText(text).then(() => { setDone(true); window.setTimeout(() => setDone(false), 1800); }).catch(() => undefined);
    }}>
      <Copy size={14} aria-hidden="true" /> {done ? "Kopiert" : "Kopieren"}
    </button>
  );
}

function Source({ text }: { text: string }) {
  return text.trim() ? (
    <div className="cld-source">
      <pre tabIndex={0} aria-label="Programmtext">{text}</pre>
      <CopyButton text={text} />
    </div>
  ) : <p className="cld-soft">Kein Programmtext.</p>;
}

// Symbol als Komponente (nicht als fertiges Element): kein JSX beim Laden des Moduls, so laden auch Node-Tests die Datei
const ATTEMPT_STATUS: Record<CourseAttemptDetail["status"], { text: string; Icon: typeof Check }> = {
  success: { text: "geschafft", Icon: Check },
  fail: { text: "nicht geschafft", Icon: XCircle },
  error: { text: "Fehler im Programm", Icon: AlertTriangle },
};

function Attempt({ attempt }: { attempt: CourseAttemptDetail }) {
  const status = ATTEMPT_STATUS[attempt.status];
  return (
    <li className={"cld-attempt " + attempt.status}>
      <div className="cld-attempt-head">
        <time dateTime={attempt.createdAt} title={dateTime.format(new Date(attempt.createdAt))}>{relative(attempt.createdAt)} <small>· {dateTime.format(new Date(attempt.createdAt))}</small></time>
        <span className={"cld-badge " + attempt.status}><status.Icon size={14} aria-hidden="true" /> {status.text}</span>
        {attempt.total > 0 && <span className="cld-pill" title="Prüfungen bestanden">{attempt.passed}/{attempt.total} Prüfungen</span>}
        {attempt.hintLevel >= 1 && <span className="cld-pill" title="höchste benutzte Tippstufe"><Lightbulb size={12} aria-hidden="true" /> Tipp {attempt.hintLevel}</span>}
        {attempt.worldSeed !== null && <span className="cld-pill" title="Welt-Seed: bestimmt die Startwelt dieses Versuchs">Seed {attempt.worldSeed}</span>}
      </div>
      {attempt.message && <p className="cld-msg">{attempt.message}</p>}
      {attempt.diagnostics.length > 0 && (
        <ul className="cld-diag">
          {attempt.diagnostics.map((d, i) => <li key={i}>{d.line !== undefined && <b>Zeile {d.line}: </b>}{d.message}</li>)}
        </ul>
      )}
      {attempt.source.trim() && (
        <details className="cld-prog">
          <summary>Programmtext ({languageLabel(attempt.language)})</summary>
          <Source text={attempt.source} />
        </details>
      )}
    </li>
  );
}

export function CourseCellDialog({ classId, studentId, taskId, onClose }: { classId: string; studentId: string; taskId: string; onClose: () => void }) {
  const [detail, setDetail] = useState<CourseStudentTaskDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (isAlive: () => boolean) => {
    setError(null);
    try {
      const result = await courseTeacherApi.detail(classId, studentId, taskId);
      if (isAlive()) setDetail(result);
    } catch (err) {
      if (isAlive()) setError(errorMessage(err));
    }
  }, [classId, studentId, taskId]);
  useEffect(() => {
    let alive = true;
    setDetail(null);
    void load(() => alive);
    return () => { alive = false; };
  }, [load]);

  const task = detail?.task;
  const title = detail ? `${detail.student.name} · ${detail.task.title}` : "Level";
  const subtitle = detail && task ? (
    <>
      {task.chapterTitle ? `${task.chapterTitle} · ` : ""}{task.pflicht ? "Pflicht" : "freiwillig"} · <CourseStateMark state={detail.state} size={14} />
    </>
  ) : undefined;

  return (
    <Dialog title={title} subtitle={subtitle} onClose={onClose} wide className="cld" actions={<button type="button" className="button secondary" onClick={onClose} data-autofocus>Schließen</button>}>
      {error && <ErrorBox message={error} onRetry={() => void load(() => true)} />}
      {!detail && !error && <Loading />}
      {detail && <Body detail={detail} />}
    </Dialog>
  );
}

function Body({ detail }: { detail: CourseStudentTaskDetail }) {
  const { cell, attempts, draft, concept, task, state } = detail;
  const attemptCount = cell?.attempts ?? attempts.length;
  const hintMax = Math.max(cell?.hint ?? 0, ...attempts.map((a) => a.hintLevel));
  const answered = attempts.find((a) => a.conceptAnswer !== null);
  const chosenId = cell?.answer !== undefined ? String(cell.answer) : (answered?.conceptAnswer ?? null);
  const chosen = concept && chosenId ? (concept.options.find((o) => o.id === chosenId)?.label ?? chosenId) : null;
  const conceptCorrect = cell?.concept ?? answered?.conceptCorrect ?? null;
  const correctLabel = concept?.correct ? concept.options.find((o) => o.id === concept.correct)?.label ?? null : null;
  const last = attempts[0];
  const nothing = attemptCount === 0 && attempts.length === 0 && !draft;
  const seed = draft?.worldSeed ?? last?.worldSeed ?? null;
  const programTitle = state === "geloest" || (!draft && last) ? "Letztes Programm" : "Aktueller Entwurf";
  // Level, die im Browser geprüft werden (Physik), melden nur den Stand: language „sim“, kein Quelltext, also auch kein Programm-Abschnitt
  const hasProgram = !!(draft || last) && (draft?.language ?? last?.language) !== "sim";
  const showBlocks = !!BlockPreview && draft?.language === "blocks" && (draft.workspace != null || draft.program != null);

  return (
    <div className="cld-body">
      {state === "locked" && <p className="cld-soft">Dieses Level ist für das Kind nicht freigegeben.</p>}
      {nothing ? <p className="cld-empty">Noch keine Abgabe und kein Entwurf.</p> : (
        <>
          <dl className="cld-facts">
            <div><dt>Abgaben</dt><dd>{attemptCount}</dd></div>
            <div><dt>Höchste Tippstufe</dt><dd>{hintMax >= 1 ? `${hintMax} von ${task.tipCount}` : "kein Tipp benutzt"}</dd></div>
            {concept && (
              <div className="wide">
                <dt>Verständnisfrage</dt>
                <dd>
                  <span className={"cld-badge " + (conceptCorrect === null ? "none" : conceptCorrect ? "success" : "fail")}>
                    {conceptCorrect === null ? "nicht beantwortet" : conceptCorrect ? <><Check size={14} aria-hidden="true" /> richtig</> : <><XCircle size={14} aria-hidden="true" /> falsch</>}
                  </span>
                  <span className="cld-q">{concept.prompt}</span>
                  {chosen && <span className="cld-a">Gewählte Antwort: <b>{chosen}</b></span>}
                  {correctLabel && <span className="cld-a">Richtige Antwort: <b>{correctLabel}</b></span>}
                </dd>
              </div>
            )}
            {seed !== null && (
              <div className="wide">
                <dt>Welt-Seed</dt>
                <dd>{seed} <small>bestimmt die Startwelt dieses Versuchs</small></dd>
              </div>
            )}
          </dl>

          {hasProgram && (
            <section className="cld-section" aria-label={programTitle}>
              <h3>{programTitle}</h3>
              <p className="cld-meta">
                {draft ? `${languageLabel(draft.language)} · gespeichert ${relative(draft.updatedAt)}` : `${languageLabel(last!.language)} · ${relative(last!.createdAt)}`}
                {draft && draft.version !== task.version && ` · aus Fassung ${draft.version} (Level jetzt Fassung ${task.version})`}
              </p>
              {showBlocks && BlockPreview && (
                <div className="cld-blocks">
                  <SoftBoundary>
                    <Suspense fallback={<Loading text="Blöcke werden geladen …" />}>
                      <BlockPreview workspace={draft!.workspace ?? undefined} program={draft!.program ?? null} />
                    </Suspense>
                  </SoftBoundary>
                </div>
              )}
              <Source text={draft ? draft.source : last!.source} />
            </section>
          )}

          {attempts.length > 0 && (
            <section className="cld-section" aria-label="Versuche">
              <h3>Versuche <small>({attempts.length}{attemptCount > attempts.length ? ` von ${attemptCount}, die neuesten` : ""})</small></h3>
              <ol className="cld-attempts">
                {attempts.map((a) => <Attempt key={a.id} attempt={a} />)}
              </ol>
            </section>
          )}
        </>
      )}
    </div>
  );
}
