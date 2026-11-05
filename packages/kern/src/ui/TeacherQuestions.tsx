// „Fragen der Kinder“ (#/lehrkraft/fragen[/<Klasse>]): Meldungen aus dem Aufgaben-Player („Ergibt keinen Sinn?“, Fragen zu
// Aufgabe, Tipp, Lösungsweg) der Kinder aus den eigenen Klassen – mit Aufgabe, Eingaben und Kommentar. Lehrkräfte setzen
// den Stand (neu/gesehen/erledigt) und schreiben eine kurze Notiz; die Admin-Notiz bekommen sie nie zu sehen.
import { useCallback, useEffect, useState } from "react";
import { Check, Eye, ExternalLink, Flag, RotateCcw, StickyNote } from "lucide-react";
import { LEVEL_LABELS } from "@app/src/content";
import { TEACHER_REPORT_STATUSES, type ClassInfo, type Report, type ReportCategory, type TeacherReportList, type TeacherReportStatus } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, formatClassName, Loading } from "./common";
import { CATEGORY_LABEL } from "@app/src/ui/ReportDialog";
import { Empty, PageHead } from "./layout";
import { href } from "@app/src/ui/router";
import { StaffThread } from "./Tickets";
import { dateTime, REPORTS_CHANGED, ReportTaskDialog, SOURCE_LABEL, STATE_LABEL } from "@app/src/ui/TeacherReports";
import { Select } from "./Select";

type Counts = Pick<TeacherReportList, "newCount" | "byClass">;

/** Zähler neuer Fragen je Klasse (Übersicht, Klassenseite, Menü); lädt bei Routenwechsel und Änderungen neu */
export function useQuestionCounts(routeKey: string): Counts | null {
  const [counts, setCounts] = useState<Counts | null>(null);
  const load = useCallback(() => { void api.classReportCount().then(setCounts).catch(() => { /* Zähler ist nur ein Extra */ }); }, []);
  useEffect(() => { load(); }, [load, routeKey]);
  useEffect(() => {
    window.addEventListener(REPORTS_CHANGED, load);
    return () => window.removeEventListener(REPORTS_CHANGED, load);
  }, [load]);
  return counts;
}

const STATUS_LABEL: Record<TeacherReportStatus, string> = { neu: "Neu", gesehen: "Gesehen", erledigt: "Erledigt" };

export function TeacherQuestionsPage({ classId, classes, isAdmin = false, embedded = false, studentId }: { classId: string | null; classes: ClassInfo[] | null; isAdmin?: boolean; /** im Reiter „Fragen“ der Klassenseite (ohne eigenen Kopf, ohne Klassenwahl) */ embedded?: boolean; /** nur Fragen dieser Schüler:in (Konto-Kennung) */ studentId?: string }) {
  const [status, setStatus] = useState<TeacherReportStatus | "alle">("neu");
  const [data, setData] = useState<TeacherReportList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Report | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await api.classReports({ ...(classId ? { classId } : {}), ...(status !== "alle" ? { status } : {}) })); } catch (err) { setError(errorMessage(err)); }
  }, [classId, status]);
  useEffect(() => { void load(); }, [load]);

  const replace = (next: Report) => {
    setData((current) => current && { ...current, reports: current.reports.map((item) => (item.id === next.id ? next : item)) });
    window.dispatchEvent(new Event(REPORTS_CHANGED));
  };
  const shown = data && studentId ? data.reports.filter((report) => report.userId === studentId) : data?.reports ?? [];
  const kidName = studentId ? shown[0]?.userName ?? null : null;
  const className = classId ? classes?.find((item) => item.id === classId)?.name ?? data?.byClass.find((item) => item.classId === classId)?.className : null;

  const Wrap = embedded ? "div" : "main";
  return (
    <Wrap className={embedded ? "questions-embedded" : "page teacher-page"}>
      {!embedded && (
        <PageHead
          crumbs={classId ? [{ label: "Klassen", href: href.teacherClasses() }, { label: className ? formatClassName(className) : "Klasse", href: href.teacherClass(classId) }] : undefined}
          title="Fragen der Schüler:innen"
          meta={data && data.newCount > 0 ? <span>{data.newCount === 1 ? "1 neue Frage" : `${data.newCount} neue Fragen`}</span> : undefined}
        />
      )}
      <p className="muted small-print">Schüler:innen melden im Aufgaben-Player, wenn eine Aufgabe oder ein Tipp für sie keinen Sinn ergibt. {isAdmin ? "Als Admin siehst du die Meldungen aus allen Klassen, mit der Aufgabe und den Eingaben der Schüler:in." : "Hier siehst du die Meldungen aus deinen Klassen, mit der Aufgabe und den Eingaben der Schüler:in."}</p>
      <div className="reports-filters">
        <div className="seg" role="group" aria-label="Stand">
          {([...TEACHER_REPORT_STATUSES, "alle"] as const).map((item) => (
            <button key={item} type="button" className={status === item ? "on" : ""} aria-pressed={status === item} onClick={() => setStatus(item)}>
              {item === "alle" ? "Alle" : STATUS_LABEL[item]}
              {item === "neu" && !!data?.newCount && <span className="tabs-count">{data.newCount}</span>}
            </button>
          ))}
        </div>
        {!embedded && data && data.byClass.length > 1 && (
          <label className="reports-category">
            <span className="muted small-print">Klasse</span>
            <Select
              size="sm"
              highlight={!!classId}
              value={classId ?? ""}
              onChange={(value) => { window.location.hash = href.teacherQuestions(value || undefined); }}
              options={[
                { value: "", label: "alle Klassen" },
                ...data.byClass.map((item) => ({ value: item.classId, label: formatClassName(item.className), short: `${formatClassName(item.className)}${item.newCount ? ` (${item.newCount} neu)` : ""}`, hint: item.newCount ? `${item.newCount} neu` : undefined })),
              ]}
            />
          </label>
        )}
      </div>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!data && !error && <Loading />}
      {studentId && classId && (
        <p className="calm-note">Nur Fragen {kidName ? `von ${kidName}` : "dieser Schüler:in"} · <a href={href.teacherClass(classId, "fragen")}>alle Schüler:innen zeigen</a></p>
      )}
      {data && shown.length === 0 && <Empty icon={<Flag size={28} />} title={status === "neu" ? "Keine neuen Fragen." : "Nichts für diese Auswahl."} />}
      {data && shown.length > 0 && (
        <ul className="report-list">
          {shown.map((report) => <QuestionItem key={report.id} report={report} onView={() => setViewing(report)} onChanged={replace} />)}
        </ul>
      )}
      {viewing && <ReportTaskDialog report={viewing} onClose={() => setViewing(null)} />}
    </Wrap>
  );
}

function QuestionItem({ report, onView, onChanged }: { report: Report; onView: () => void; onChanged: (report: Report) => void }) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(report.teacherNote ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const status = report.teacherStatus ?? "neu";
  const context = report.context;
  const title = report.blockTitle ?? report.blockId ?? context?.title ?? "Unbekannte Übung";
  const facts = [
    context ? SOURCE_LABEL[context.source] : null,
    context?.taskNumber && context.taskCount ? `Aufgabe ${context.taskNumber} von ${context.taskCount}` : null,
    context ? STATE_LABEL[context.state] : null,
  ].filter(Boolean);

  async function update(patch: { status?: TeacherReportStatus; note?: string | null }) {
    setBusy(true);
    setError(null);
    try {
      onChanged(await api.updateClassReport(report.id, patch));
      if (patch.note !== undefined) setNoteOpen(false);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  return (
    <li className={"report-item" + (status === "erledigt" ? " done" : "")}>
      <div className="report-item-head">
        <span className="report-cat"><Flag size={14} aria-hidden="true" /> {CATEGORY_LABEL[report.category as ReportCategory]}</span>
        <strong className="report-title">{title}{report.level ? ` · Stufe ${LEVEL_LABELS[report.level]}` : ""}</strong>
        <span className="muted small-print report-when">{dateTime(report.createdAt)}</span>
        {status !== "neu" && <span className="badge ok">{STATUS_LABEL[status].toLowerCase()}</span>}
      </div>
      <blockquote className="report-comment">{report.comment}</blockquote>
      <p className="muted small-print report-meta">
        {[report.userName ?? "Konto gelöscht", (report.classes ?? []).map((k) => formatClassName(k.name)).join(", ") || null, ...facts].filter(Boolean).join(" · ")}
      </p>
      {report.teacherNote && !noteOpen && (
        <p className="report-note small-print"><StickyNote size={14} aria-hidden="true" /> {report.teacherNote}{report.teacherNoteBy ? ` (${report.teacherNoteBy})` : ""}</p>
      )}
      {noteOpen && (
        <div className="report-note-edit">
          <label className="field">
            <span className="small-print">Notiz (für die Lehrkräfte der Klasse)</span>
            <textarea value={note} maxLength={1000} rows={2} onChange={(event) => setNote(event.target.value)} />
          </label>
          <div className="report-actions">
            <button type="button" className="button secondary small" onClick={() => { setNote(report.teacherNote ?? ""); setNoteOpen(false); }}>Abbrechen</button>
            <button type="button" className="button primary small" disabled={busy} onClick={() => void update({ note: note.trim() || null })}>Notiz speichern</button>
          </div>
        </div>
      )}
      {error && <p className="report-problem" role="alert">{error}</p>}
      <StaffThread report={report} mode="teacher" onChanged={onChanged} />
      {!noteOpen && (
        <div className="report-actions">
          <button type="button" className="button secondary small" onClick={onView}><Eye size={18} aria-hidden="true" /> Aufgabe ansehen</button>
          {report.blockId && <a className="button secondary small" href={href.block(report.blockId)}><ExternalLink size={18} aria-hidden="true" /> Übung öffnen</a>}
          {status === "neu" && <button type="button" className="button secondary small" disabled={busy} onClick={() => void update({ status: "gesehen" })}>Gesehen</button>}
          {status === "erledigt"
            ? <button type="button" className="button secondary small" disabled={busy} onClick={() => void update({ status: "neu" })}><RotateCcw size={18} aria-hidden="true" /> Wieder öffnen</button>
            : <button type="button" className="button primary small" disabled={busy} onClick={() => void update({ status: "erledigt" })}><Check size={18} aria-hidden="true" /> Erledigt</button>}
          <button type="button" className="button secondary small" onClick={() => setNoteOpen(true)}><StickyNote size={18} aria-hidden="true" /> {report.teacherNote ? "Notiz ändern" : "Notiz"}</button>
        </div>
      )}
    </li>
  );
}
