// Lehrkraft: Steuerseite eines Tests (Route #/lehrkraft/klasse/<id>/test/<examId>), unter dem Reiter „Verteilt“ der Klasse
// (Klassenkopf und Reiter bleiben stehen, Teacher.tsx ClassView mit inner).
// Zustand, „Test starten“, großer Startcode für den Beamer, Live-Liste der Kinder (alle 5 s neu geladen),
// „Test beenden“ mit Bestätigung, Versuch eines Kindes zurücksetzen. Danach geht es zur Nachkorrektur (TeacherExamReview).
// Vertrag: src/shared/exam-types.ts, Ablauf: docs/TEST-MODUS.md.
import { useMemo, useState } from "react";
import { CircleCheck, ClipboardCheck, Hourglass, Pencil, Play, RotateCcw, Square, UserX } from "lucide-react";
import { ConfirmDialog, ErrorBox } from "@schule/kern/src/ui/common";
import { ListSkeleton } from "@schule/kern/src/ui/Skeleton";
import { TaskHead } from "@schule/kern/src/ui/AssignmentPage";
import { shortNames } from "@schule/kern/src/shared/names";
import { errorMessage } from "../../api";
import { examApi } from "../../api-exam";
import type { ExamSettings } from "../../shared/exam-types";
import { href } from "../router";
import { answeredCount, fmtPoints, kidState, STATE_LABEL, useExamOverview, type KidState } from "./TeacherExamData";
import "./teacher-exam.css";

const POLL_MS = 5000;

const KID_TEXT: Record<KidState, string> = { none: "nicht gestartet", writing: "schreibt", submitted: "abgegeben" };

/** Einstellungen in einer Zeile: „eigene Werte · Springen erlaubt · mit Startcode · 20 Minuten“ */
export function settingsText(settings: ExamSettings): string {
  return [
    settings.variants ? "eigene Werte je Kind" : "gleiche Aufgaben für alle",
    settings.navigation ? "Springen erlaubt" : "nur vorwärts",
    settings.startCode ? "mit Startcode" : "ohne Startcode",
    settings.minutes ? `${settings.minutes} Minuten` : "ohne Zeitgrenze",
  ].join(" · ");
}

function KidIcon({ state }: { state: KidState }) {
  const Icon = state === "submitted" ? CircleCheck : state === "writing" ? Pencil : UserX;
  return <Icon size={20} aria-hidden="true" />;
}

export function TeacherExam({ classId, examId }: { classId: string; examId: string }) {
  const { data, error, reload, setExam, clearError } = useExamOverview(examId, POLL_MS);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [toReset, setToReset] = useState<{ id: string; name: string } | null>(null);

  const names = useMemo(() => shortNames(data?.students ?? []), [data?.students]);
  const rows = useMemo(() => {
    if (!data) return [];
    const byId = new Map(data.attempts.map((attempt) => [attempt.studentId, attempt]));
    return [...data.students]
      .sort((a, b) => a.name.localeCompare(b.name, "de"))
      .map((student) => ({ student, attempt: byId.get(student.id) }));
  }, [data]);

  if (!data) {
    return (
      <div className="ls-embedded task-page te-page">
        <TaskHead classId={classId} kicker="Test" title="…" />
        {error ? <ErrorBox message={error} onRetry={() => { clearError(); void reload(); }} /> : <ListSkeleton title="Schüler:innen" rows={5} />}
      </div>
    );
  }

  const { exam } = data;
  const count = rows.length;
  const writing = rows.filter((row) => kidState(row.attempt) === "writing").length;
  const submitted = rows.filter((row) => kidState(row.attempt) === "submitted").length;
  const notStarted = count - writing - submitted;
  const maxPoints = exam.items.reduce((sum, item) => sum + item.points, 0);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    try { await action(); } catch (err) { setActionError(errorMessage(err)); } finally { setBusy(false); }
  }
  const start = () => run(async () => { setExam(await examApi.open(examId)); await reload(); });
  const close = () => run(async () => { setConfirmClose(false); setExam(await examApi.close(examId)); await reload(); });
  const reset = () => run(async () => {
    const target = toReset;
    setToReset(null);
    if (target) { await examApi.reset(examId, target.id); await reload(); }
  });

  const action = exam.state === "planned"
    ? <button type="button" className="button primary te-big-button" disabled={busy} onClick={() => void start()}><Play size={22} aria-hidden="true" /> Test starten</button>
    : exam.state === "open"
      ? <button type="button" className="button secondary te-big-button" disabled={busy} onClick={() => setConfirmClose(true)}><Square size={20} aria-hidden="true" /> Test beenden</button>
      : <a className="button primary te-big-button" href={href.teacherExamReview(classId, examId)}><ClipboardCheck size={22} aria-hidden="true" /> {exam.state === "closed" ? "Nachkorrektur" : "Ergebnisse ansehen"}</a>;

  return (
    <div className="ls-embedded task-page te-page">
      <TaskHead
        classId={classId}
        kicker="Test"
        title={exam.title}
        actions={action}
        meta={<><span>{exam.items.length} {exam.items.length === 1 ? "Aufgabe" : "Aufgaben"}</span><span>{fmtPoints(maxPoints)} Punkte</span></>}
      />
      {(error || actionError) && <ErrorBox message={(actionError ?? error)!} onRetry={() => { clearError(); setActionError(null); void reload(); }} />}

      <section className={"te-status " + exam.state} aria-live="polite">
        <div className="te-status-main">
          <span className="te-state-tag">{STATE_LABEL[exam.state]}</span>
          {exam.state === "planned" && <p>Die Schüler:innen sehen den Test erst nach dem Start.</p>}
          {exam.state === "open" && exam.settings.startCode && exam.code && (
            <>
              <p className="te-code-label">Startcode</p>
              <p className="te-code" aria-label={`Startcode ${exam.code.split("").join(" ")}`}>{exam.code}</p>
              <p>Die Schüler:innen tippen auf die Karte „Test: {exam.title}“ und geben den Code ein.</p>
            </>
          )}
          {exam.state === "open" && !(exam.settings.startCode && exam.code) && <p className="te-lead">Die Schüler:innen tippen auf die Karte „Test: {exam.title}“. Ein Code ist nicht nötig.</p>}
          {exam.state === "closed" && <p>Keine Abgaben mehr. Weiter mit der Nachkorrektur.</p>}
          {exam.state === "released" && <p>Die Schüler:innen sehen ihr Ergebnis.</p>}
          <p className="muted te-settings">{settingsText(exam.settings)}</p>
        </div>
      </section>

      <section aria-labelledby="te-kids">
        <h2 className="group-title" id="te-kids">Schüler:innen</h2>
        <p className="te-counts" role="status">
          <span><strong>{writing}</strong> schreiben</span>
          <span><strong>{submitted}</strong> abgegeben</span>
          <span><strong>{notStarted}</strong> nicht gestartet</span>
          {exam.state === "open" && <span className="muted"><Hourglass size={14} aria-hidden="true" /> wird alle 5 Sekunden aktualisiert</span>}
        </p>
        {count === 0 ? <p className="muted">Diese Klasse hat noch keine Schüler:innen.</p> : (
          <ul className="list te-kids">
            {rows.map(({ student, attempt }) => {
              const state = kidState(attempt);
              return (
                <li key={student.id} className={"row te-kid " + state}>
                  <KidIcon state={state} />
                  <span className="te-kid-name" title={student.name}>{names.get(student.id) ?? student.name}</span>
                  <span className="te-kid-state">{KID_TEXT[state]}</span>
                  <span className="te-kid-done muted">
                    {attempt ? `${answeredCount(attempt)} von ${exam.items.length} bearbeitet` : ""}
                  </span>
                  <span className="te-kid-action">
                    {attempt && exam.state !== "released" && (
                      <button type="button" className="button ghost small" disabled={busy} onClick={() => setToReset({ id: student.id, name: student.name })}>
                        <RotateCcw size={16} aria-hidden="true" /> Zurücksetzen
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {confirmClose && (
        <ConfirmDialog
          title="Test beenden?"
          text={writing > 0
            ? `${writing === 1 ? "1 Schüler:in schreibt" : `${writing} Schüler:innen schreiben`} noch. ${writing === 1 ? "Die Antworten werden" : "Ihre Antworten werden"} jetzt abgegeben. Danach sind keine Abgaben mehr möglich.`
            : "Danach sind keine Abgaben mehr möglich. Du kannst nachkorrigieren und die Ergebnisse freigeben."}
          confirmLabel="Test beenden"
          danger
          onCancel={() => setConfirmClose(false)}
          onConfirm={() => void close()}
        />
      )}
      {toReset && (
        <ConfirmDialog
          title={`Versuch von ${toReset.name} zurücksetzen?`}
          text="Die bisherigen Antworten werden gelöscht. Danach kann das Kind den Test neu beginnen, solange er läuft."
          confirmLabel="Zurücksetzen"
          danger
          onCancel={() => setToReset(null)}
          onConfirm={() => void reset()}
        />
      )}
    </div>
  );
}
