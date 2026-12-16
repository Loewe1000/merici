// Lehrkraft: Nachkorrektur eines Tests (Route #/lehrkraft/klasse/<id>/test/<examId>/korrektur).
// Reiter „Gesamt“ (Kind, Punkte je Aufgabe, Summe, Prozent, geprüft) und je Aufgabe ein Reiter: oben gleiche falsche Antworten
// gebündelt (mit „Für alle setzen“), darunter jedes Kind mit seiner Antwort (ReviewBodyView mit den CheckLogs), automatischer
// Wertung, Hinweisen, Punkte ändern (Viertel, kurze Begründung) und „geprüft“. Oben „23 von 30 geprüft“, „Ergebnisse freigeben“
// und der CSV-Download. Vertrag: src/shared/exam-types.ts, Ablauf: docs/TEST-MODUS.md (Abschnitt Nachkorrektur).
import { useMemo, useState } from "react";
import { Check, CircleCheck, Download, Minus, Pencil, Plus, Send, TriangleAlert, Undo2 } from "lucide-react";
import { ConfirmDialog, ErrorBox } from "@schule/kern/src/ui/common";
import { ListSkeleton } from "@schule/kern/src/ui/Skeleton";
import { Hint, Tabs } from "@schule/kern/src/ui/layout";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { TaskHead } from "@schule/kern/src/ui/AssignmentPage";
import { shortNames } from "@schule/kern/src/shared/names";
import { errorMessage } from "../../api";
import { examApi } from "../../api-exam";
import type { ExamAttempt, ExamFlag, ExamItem } from "../../shared/exam-types";
import { href } from "../router";
import { mistakeNames, TeacherExamAnswer } from "./TeacherExamAnswer";
import { fmtPoints, punkteText, STATE_LABEL, useExamOverview } from "./TeacherExamData";
import "./teacher-exam.css";

/** Punkte, die zählen: Entscheidung der Lehrkraft vor der automatischen Wertung */
const effective = (attempt: ExamAttempt, index: number) => attempt.overrides[index]?.points ?? attempt.auto[index]?.points ?? 0;

const quarter = (value: number) => Math.round(value * 4) / 4;
const parseQuarter = (text: string, max: number): number | null => {
  const value = Number(text.trim().replace(",", "."));
  if (!text.trim() || !Number.isFinite(value) || value < 0 || value > max) return null;
  return quarter(value);
};

function flagText(flag: ExamFlag, multi: boolean): string {
  const where = multi ? `Schritt ${flag.step + 1}. ` : "";
  if (flag.kind === "same-mistake") return `${where}Derselbe Fehler in ${flag.fields} Feldern, als ein Fehler gewertet.`;
  return multi ? `Schritt ${flag.step + 1} ist leer.` : "Nicht bearbeitet.";
}

/** Punkte ändern: Zahlenfeld in Vierteln mit −/+ und kurzer Begründung (die das Kind nach der Freigabe sieht) */
function PointsEditor({ max, value, note: initialNote, saveLabel, onSave, onCancel }: {
  max: number;
  value: number;
  note?: string;
  saveLabel: string;
  onSave: (points: number, note: string) => Promise<void>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState(fmtPoints(value));
  const [note, setNote] = useState(initialNote ?? "");
  useUngespeichert(note.trim() !== (initialNote ?? "").trim());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parsed = parseQuarter(text, max);
  const step = (delta: number) => setText(fmtPoints(Math.min(max, Math.max(0, quarter((parsed ?? value) + delta)))));
  async function save() {
    if (parsed === null) return;
    setBusy(true);
    setError(null);
    try { await onSave(parsed, note.trim()); } catch (err) { setError(errorMessage(err)); setBusy(false); }
  }
  return (
    <div className="te-edit">
      <div className="te-edit-points">
        <button type="button" className="icon-button" aria-label="Ein Viertel weniger" disabled={busy} onClick={() => step(-0.25)}><Minus size={20} /></button>
        <input
          className={"te-num wide" + (parsed === null ? " bad" : "")}
          type="text"
          inputMode="decimal"
          value={text}
          aria-label={`Punkte, 0 bis ${fmtPoints(max)}`}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="button" className="icon-button" aria-label="Ein Viertel mehr" disabled={busy} onClick={() => step(0.25)}><Plus size={20} /></button>
        <span className="muted">von {fmtPoints(max)}</span>
      </div>
      <input className="vt-input te-note" value={note} maxLength={140} placeholder="Begründung, kurz (freiwillig)" aria-label="Begründung" onChange={(event) => setNote(event.target.value)} />
      <div className="te-edit-actions">
        <button type="button" className="button primary small" disabled={busy || parsed === null} onClick={() => void save()}>{busy ? "Einen Moment …" : saveLabel}</button>
        {onCancel && <button type="button" className="button secondary small" disabled={busy} onClick={onCancel}>Abbrechen</button>}
      </div>
      {parsed === null && <p className="muted te-edit-hint">Zahl von 0 bis {fmtPoints(max)}, in Vierteln.</p>}
      {error && <ErrorBox message={error} />}
    </div>
  );
}

/** Antwort eines Kindes (oder „Nicht bearbeitet“) */
function AnswerBody({ attempt, index }: { attempt: ExamAttempt; index: number }) {
  const answer = attempt.answers[index];
  if (!answer || !answer.steps.some(Boolean)) return <p className="muted te-empty">Nicht bearbeitet.</p>;
  return <div className="te-answer"><TeacherExamAnswer task={attempt.tasks[index]} answer={answer} /></div>;
}

/** Signatur einer Antwort: gleiche Aufgabe und gleiche Eingaben mit gleicher Bewertung */
function signature(attempt: ExamAttempt, index: number): string | null {
  const answer = attempt.answers[index];
  if (!answer || !answer.steps.some(Boolean)) return null;
  return attempt.tasks[index].key + "|" + JSON.stringify(answer.steps.map((check) => (check ? [check.inputs, check.status] : null)));
}

interface Student { id: string; name: string }

function TaskReview({ examId, index, item, attempts, students, names, onAttempt }: {
  examId: string;
  index: number;
  item: ExamItem;
  attempts: ExamAttempt[];
  students: Student[];
  names: Map<string, string>;
  onAttempt: (attempt: ExamAttempt) => void;
}) {
  const nameOf = (id: string) => names.get(id) ?? students.find((s) => s.id === id)?.name ?? "?";
  const sorted = useMemo(() => [...attempts].sort((a, b) => (students.find((s) => s.id === a.studentId)?.name ?? "").localeCompare(students.find((s) => s.id === b.studentId)?.name ?? "", "de")), [attempts, students]);

  // gleiche falsche Antworten (mindestens zwei Kinder)
  const bundles = useMemo(() => {
    const groups = new Map<string, ExamAttempt[]>();
    for (const attempt of attempts) {
      const key = signature(attempt, index);
      if (!key || (attempt.auto[index]?.points ?? 0) >= item.points) continue;
      groups.set(key, [...(groups.get(key) ?? []), attempt]);
    }
    return [...groups.values()].filter((list) => list.length > 1).sort((a, b) => b.length - a.length);
  }, [attempts, index, item.points]);

  // gleiche Fehlerart (CheckLog.codes), auch bei verschiedenen Zahlen; Name aus dem Stichwort des Fehlermusters
  const kinds = useMemo(() => {
    const groups = new Map<string, ExamAttempt[]>();
    const names = new Map<string, string>();
    for (const attempt of attempts) {
      const answer = attempt.answers[index];
      if (!answer || (attempt.auto[index]?.points ?? 0) >= item.points) continue;
      const codes = new Set(answer.steps.flatMap((check) => (check?.codes ?? []).filter((code): code is string => !!code)));
      if (!codes.size) continue;
      for (const [code, name] of mistakeNames(attempt.tasks[index], answer)) if (!names.has(code)) names.set(code, name);
      for (const code of codes) groups.set(code, [...(groups.get(code) ?? []), attempt]);
    }
    return [...groups.entries()].filter(([, list]) => list.length > 1).sort((a, b) => b[1].length - a[1].length).map(([code, list]) => ({ code, name: names.get(code) ?? code, list }));
  }, [attempts, index, item.points]);

  const [openBundle, setOpenBundle] = useState<string | null>(null);
  const [openKid, setOpenKid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Entscheidung speichern; entspricht sie der automatischen Wertung und ohne Begründung, wird sie zurückgenommen */
  async function decide(attempt: ExamAttempt, points: number, note: string) {
    const same = points === attempt.auto[index]?.points && !note;
    const saved = await examApi.override(examId, attempt.studentId, index, same ? null : { points, ...(note ? { note } : {}) });
    onAttempt(saved);
  }
  async function decideAll(list: ExamAttempt[], points: number, note: string) {
    setError(null);
    try {
      for (const attempt of list) await decide(attempt, points, note);
      setOpenBundle(null);
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    }
  }

  return (
    <div className="te-task">
      {error && <ErrorBox message={error} />}
      {kinds.length > 0 && (
        <section aria-labelledby={`te-kinds-${index}`}>
          <h3 className="group-title" id={`te-kinds-${index}`}>Gleiche Fehlerart</h3>
          <ul className="te-bundles">
            {kinds.map(({ code, name, list }) => (
              <li key={code} className="te-card te-bundle">
                <p className="te-card-head"><strong>{list.length} Kinder: {name}</strong> <span className="te-names">{list.map((a) => nameOf(a.studentId)).join(", ")}</span></p>
                {openBundle === "k:" + code
                  ? <PointsEditor max={item.points} value={effective(list[0], index)} saveLabel={`Für alle ${list.length} setzen`} onSave={(points, note) => decideAll(list, points, note)} onCancel={() => setOpenBundle(null)} />
                  : <button type="button" className="button secondary small" onClick={() => setOpenBundle("k:" + code)}><Pencil size={16} aria-hidden="true" /> Punkte für alle setzen …</button>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {bundles.length > 0 && (
        <section aria-labelledby={`te-bundles-${index}`}>
          <h3 className="group-title" id={`te-bundles-${index}`}>Gleiche falsche Antworten</h3>
          <ul className="te-bundles">
            {bundles.map((list, number) => {
              const first = list[0];
              return (
                <li key={number} className="te-card te-bundle">
                  <p className="te-card-head"><strong>{list.length} Kinder:</strong> <span className="te-names">{list.map((a) => nameOf(a.studentId)).join(", ")}</span></p>
                  <AnswerBody attempt={first} index={index} />
                  {openBundle === "a:" + number
                    ? <PointsEditor max={item.points} value={effective(first, index)} saveLabel={`Für alle ${list.length} setzen`} onSave={(points, note) => decideAll(list, points, note)} onCancel={() => setOpenBundle(null)} />
                    : <button type="button" className="button secondary small" onClick={() => setOpenBundle("a:" + number)}><Pencil size={16} aria-hidden="true" /> Punkte für alle setzen …</button>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby={`te-kids-${index}`}>
        <h3 className="group-title" id={`te-kids-${index}`}>Antworten der Kinder</h3>
        {sorted.length === 0 && <p className="muted">Noch niemand hat den Test begonnen.</p>}
        <ul className="te-cards">
          {sorted.map((attempt) => {
            const auto = attempt.auto[index];
            const override = attempt.overrides[index];
            const flags = auto?.flags ?? [];
            const multi = item.task.steps.length > 1;
            const editing = openKid === attempt.studentId;
            return (
              <li key={attempt.studentId} className={"te-card te-kidcard" + (attempt.reviewed ? " reviewed" : "")}>
                <div className="te-card-head">
                  <strong className="te-name" title={students.find((s) => s.id === attempt.studentId)?.name}>{nameOf(attempt.studentId)}</strong>
                  <span className="te-score">{fmtPoints(effective(attempt, index))} <span className="muted">von {fmtPoints(item.points)}</span></span>
                </div>
                <AnswerBody attempt={attempt} index={index} />
                <p className="muted te-auto">Automatisch: {punkteText(auto?.points ?? 0)}{override ? `. Geändert auf ${fmtPoints(override.points)}.` : "."}{override?.note ? ` Begründung: ${override.note}` : ""}</p>
                {flags.length > 0 && (
                  <ul className="te-flags">
                    {flags.map((flag, number) => <li key={number}><TriangleAlert size={15} aria-hidden="true" /> {flagText(flag, multi)}</li>)}
                  </ul>
                )}
                {editing
                  ? <PointsEditor max={item.points} value={effective(attempt, index)} note={override?.note} saveLabel="Speichern" onSave={async (points, note) => { await decide(attempt, points, note); setOpenKid(null); }} onCancel={() => setOpenKid(null)} />
                  : (
                    <div className="te-card-actions">
                      <button type="button" className="button secondary small" onClick={() => setOpenKid(attempt.studentId)}><Pencil size={16} aria-hidden="true" /> Punkte ändern …</button>
                      {override && <button type="button" className="button ghost small" onClick={() => void decide(attempt, auto?.points ?? 0, "").catch((err) => setError(errorMessage(err)))}><Undo2 size={16} aria-hidden="true" /> Automatisch</button>}
                      <ReviewedButton examId={examId} attempt={attempt} onAttempt={onAttempt} />
                    </div>
                  )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/** „geprüft“ je Kind (zählt über alle Aufgaben, siehe „23 von 30 geprüft“) */
function ReviewedButton({ examId, attempt, onAttempt }: { examId: string; attempt: ExamAttempt; onAttempt: (attempt: ExamAttempt) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={"button small te-reviewed " + (attempt.reviewed ? "primary" : "secondary")}
      aria-pressed={attempt.reviewed}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try { onAttempt(await examApi.reviewed(examId, attempt.studentId, !attempt.reviewed)); } catch { /* bleibt wie es war */ } finally { setBusy(false); }
      }}
    >
      <Check size={16} strokeWidth={3} aria-hidden="true" /> {attempt.reviewed ? "Geprüft" : "Als geprüft markieren"}
    </button>
  );
}

export function TeacherExamReview({ classId, examId }: { classId: string; examId: string }) {
  const { data, error, reload, setExam, setAttempt, clearError } = useExamOverview(examId);
  const [tab, setTab] = useState("all");
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const names = useMemo(() => shortNames(data?.students ?? []), [data?.students]);
  // Zurück zur Steuerseite des Tests (Klassenkopf und Reiter „Verteilt“ stehen darüber)
  const back = { href: href.teacherExam(classId, examId), label: data?.exam.title ?? "Test" };
  if (!data) {
    return (
      <div className="ls-embedded task-page te-page">
        <TaskHead classId={classId} kicker="Nachkorrektur" title="…" back={back} />
        {error ? <ErrorBox message={error} onRetry={() => { clearError(); void reload(); }} /> : <ListSkeleton title="Schüler:innen" rows={5} />}
      </div>
    );
  }

  const { exam, students, attempts } = data;
  const reviewed = attempts.filter((attempt) => attempt.reviewed).length;
  const byId = new Map(attempts.map((attempt) => [attempt.studentId, attempt]));
  const rows = [...students].sort((a, b) => a.name.localeCompare(b.name, "de")).map((student) => ({ student, attempt: byId.get(student.id) }));
  const tabs = [
    { id: "all", label: "Gesamt" },
    ...exam.items.map((_, index) => ({ id: String(index), label: `Aufgabe ${index + 1}`, short: String(index + 1) })),
  ];
  const index = tab === "all" ? -1 : Number(tab);

  async function release() {
    setBusy(true);
    setActionError(null);
    try { setExam(await examApi.release(examId)); setConfirmRelease(false); } catch (err) { setActionError(errorMessage(err)); setConfirmRelease(false); } finally { setBusy(false); }
  }

  const actions = (
    <>
      <a className="button secondary" href={examApi.exportUrl(examId)} download><Download size={20} aria-hidden="true" /> Herunterladen (CSV)</a>
      {exam.state === "closed" && <button type="button" className="button primary" disabled={busy} onClick={() => setConfirmRelease(true)}><Send size={20} aria-hidden="true" /> Ergebnisse freigeben</button>}
      {exam.state === "released" && <span className="te-state-tag released"><CircleCheck size={16} aria-hidden="true" /> {STATE_LABEL.released}</span>}
    </>
  );

  return (
    <div className="ls-embedded task-page te-page te-review">
      <TaskHead
        classId={classId}
        back={back}
        kicker="Nachkorrektur"
        title={exam.title}
        actions={actions}
        meta={<><span><strong>{reviewed} von {attempts.length}</strong> geprüft</span><span>{exam.items.length} {exam.items.length === 1 ? "Aufgabe" : "Aufgaben"}</span></>}
      />
      <Tabs items={tabs} current={tab} label="Aufgaben des Tests" onSelect={setTab} />
      {(error || actionError) && <ErrorBox message={(actionError ?? error)!} onRetry={() => { clearError(); setActionError(null); void reload(); }} />}
      {(exam.state === "planned" || exam.state === "open") && (
        <Hint>Der Test {exam.state === "open" ? "läuft noch" : "ist noch nicht gestartet"}. Beende ihn zuerst auf der <a href={href.teacherExam(classId, examId)}>Steuerseite</a>, dann korrigierst du nach.</Hint>
      )}

      {index < 0 ? (
        <div className="te-table-wrap">
          <table className="te-table">
            <thead>
              <tr>
                <th scope="col">Kind</th>
                {exam.items.map((_, number) => <th scope="col" key={number} className="num" title={`Aufgabe ${number + 1}`}>{number + 1}</th>)}
                <th scope="col" className="num">Punkte</th>
                <th scope="col" className="num">Prozent</th>
                <th scope="col" className="num">Geprüft</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ student, attempt }) => (
                <tr key={student.id} className={attempt ? "" : "none"}>
                  <th scope="row" title={student.name}>{names.get(student.id) ?? student.name}</th>
                  {attempt
                    ? <>
                      {exam.items.map((_, number) => (
                        <td key={number} className={"num" + (attempt.overrides[number] ? " changed" : "")}>
                          <button type="button" className="plain-button te-cell" onClick={() => setTab(String(number))} aria-label={`${student.name}, Aufgabe ${number + 1}: ${punkteText(effective(attempt, number))}`}>{fmtPoints(effective(attempt, number))}</button>
                        </td>
                      ))}
                      <td className="num"><strong>{fmtPoints(attempt.points)}</strong> <span className="muted">/ {fmtPoints(attempt.maxPoints)}</span></td>
                      <td className="num"><strong>{attempt.percent} %</strong></td>
                      <td className="num">{attempt.reviewed ? <Check size={18} strokeWidth={3} aria-label="geprüft" className="te-ok" /> : <span className="muted" aria-label="noch nicht geprüft">–</span>}</td>
                    </>
                    : <td colSpan={exam.items.length + 3} className="muted">nicht gestartet</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <TaskReview
          key={index}
          examId={examId}
          index={index}
          item={exam.items[index]}
          attempts={attempts}
          students={students}
          names={names}
          onAttempt={setAttempt}
        />
      )}

      {confirmRelease && (
        <ConfirmDialog
          title="Ergebnisse freigeben?"
          text={`Die Schüler:innen sehen dann ihre Prozentzahl und je Aufgabe ihre Punkte, dazu deine Begründungen. ${reviewed < attempts.length ? `Bisher ${reviewed === 1 ? "ist 1 Kind" : `sind ${reviewed} Kinder`} von ${attempts.length} als geprüft markiert.` : "Alle sind als geprüft markiert."}`}
          confirmLabel="Ergebnisse freigeben"
          onCancel={() => setConfirmRelease(false)}
          onConfirm={() => void release()}
        />
      )}
    </div>
  );
}
