// „Fragen der Kinder“ (Reiter „Fragen“ der Klasse, #/lehrkraft/klasse/<id>/fragen; die alten Adressen #/lehrkraft/fragen[/<Klasse>]
// leiten dorthin weiter): Meldungen aus dem Aufgaben-Player („Ergibt keinen Sinn?“, Fragen zu
// Aufgabe, Tipp, Lösungsweg) der Kinder aus den eigenen Klassen – mit Aufgabe, Eingaben und Kommentar. Lehrkräfte setzen
// den Stand (neu/gesehen/erledigt) und schreiben eine kurze Notiz; die Admin-Notiz bekommen sie nie zu sehen.
import { useCallback, useEffect, useState } from "react";
import { navigate } from "@app/src/ui/router";
import { Check, Eye, ExternalLink, Flag, MessageCircle, RotateCcw, StickyNote } from "lucide-react";
import { TEACHER_REPORT_STATUSES, type ClassInfo, type Report, type TeacherReportList, type TeacherReportStatus } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, formatClassName, Loading } from "./common";
import { reportFacts } from "@app/src/ui/reportList.app";
import { Empty } from "./layout";
import { href } from "@app/src/ui/router";
import { StaffThread } from "./Tickets";
import { REPORTS_CHANGED, SOURCE_LABEL, STATE_LABEL } from "@app/src/ui/TeacherReports";
import { ReportBody, ReportFacts, ReportHead } from "./reports/ReportCard";
import { FilterChips } from "./controls";
import { useUngespeichert } from "./ungespeichert";

type Counts = Pick<TeacherReportList, "newCount" | "byClass">;

/** zuletzt geladene Zähler: nach einem Seitenwechsel stehen sie sofort da (der Kopf springt nicht), neu geladen wird trotzdem */
let lastCounts: Counts | null = null;
/** Zähler neuer Fragen je Klasse (Übersicht, Klassenseite, Menü); lädt bei Routenwechsel und Änderungen neu */
export function useQuestionCounts(routeKey: string): Counts | null {
  const [counts, setCounts] = useState<Counts | null>(lastCounts);
  const load = useCallback(() => { void api.classReportCount().then((next) => { lastCounts = next; setCounts(next); }).catch(() => { /* Zähler ist nur ein Extra */ }); }, []);
  useEffect(() => { load(); }, [load, routeKey]);
  useEffect(() => {
    window.addEventListener(REPORTS_CHANGED, load);
    return () => window.removeEventListener(REPORTS_CHANGED, load);
  }, [load]);
  return counts;
}

/**
 * Alte Adresse „Fragen aller Klassen“ (#/lehrkraft/fragen): Fragen gibt es nur noch unter der Klasse. Weiter zur Klasse mit den
 * meisten neuen Fragen, sonst zur ersten eigenen Klasse, ohne Klasse zur Klassenliste.
 */
export function QuestionsRedirect({ classes }: { classes: readonly ClassInfo[] | null }) {
  const counts = useQuestionCounts("weiterleiten");
  const [tried, setTried] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setTried(true), 1500); return () => window.clearTimeout(timer); }, []);
  useEffect(() => {
    if (!classes || (!counts && !tried)) return;
    const own = classes.filter((item) => item.access !== "none" && !item.hidden);
    const busiest = [...(counts?.byClass ?? [])].filter((item) => item.newCount > 0).sort((a, b) => b.newCount - a.newCount)[0];
    const target = busiest?.classId ?? own[0]?.id ?? null;
    navigate(target ? href.teacherQuestions(target) : href.teacherClasses(), { replace: true });
  }, [classes, counts, tried]);
  return <main className="page teacher-page"><Loading /></main>;
}

const STATUS_LABEL: Record<TeacherReportStatus, string> = { neu: "Neu", gesehen: "Gesehen", erledigt: "Erledigt" };

/** Reiter „Fragen“ der Klassenseite (ohne eigenen Kopf). Die Meldungen aller Klassen sieht der Admin unter Verwaltung › Meldungen. */
export function TeacherQuestionsPage({ classId, classes, studentId }: { classId: string; classes: ClassInfo[] | null; /** nur Fragen dieser Schüler:in (Konto-Kennung) */ studentId?: string }) {
  const [status, setStatus] = useState<TeacherReportStatus | "alle">("neu");
  const [data, setData] = useState<TeacherReportList | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await api.classReports({ classId, ...(status !== "alle" ? { status } : {}) })); } catch (err) { setError(errorMessage(err)); }
  }, [classId, status]);
  useEffect(() => { void load(); }, [load]);

  const replace = (next: Report) => {
    setData((current) => current && { ...current, reports: current.reports.map((item) => (item.id === next.id ? next : item)) });
    window.dispatchEvent(new Event(REPORTS_CHANGED));
  };
  const shown = data && studentId ? data.reports.filter((report) => report.userId === studentId) : data?.reports ?? [];
  const kidName = studentId ? shown[0]?.userName ?? null : null;
  const className = classes?.find((item) => item.id === classId)?.name ?? data?.byClass.find((item) => item.classId === classId)?.className ?? null;

  return (
    <div className="questions-embedded">
      <p className="muted small-print">Fragen und Meldungen {className ? `der ${formatClassName(className)}` : "der Klasse"} aus dem Aufgaben-Player.</p>
      <FilterChips
        className="reports-filters"
        aria-label="Fragen filtern"
        value={status}
        onChange={setStatus}
        // wie Lob und Lernstand: „Alle“ zuerst, jeder Chip mit Zahl (bei einer einzelnen Schüler:in ohne Zahlen, die gelten für die Klasse)
        options={(["alle", ...TEACHER_REPORT_STATUSES] as const).map((item) => ({ value: item, label: item === "alle" ? "Alle" : STATUS_LABEL[item], count: data?.statusCounts && !studentId ? data.statusCounts[item] : undefined }))}
      />
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!data && !error && <Loading />}
      {studentId && (
        <p className="calm-note">Nur Fragen {kidName ? `von ${kidName}` : "dieser Schüler:in"} · <a href={href.teacherClass(classId, "fragen")}>alle Schüler:innen zeigen</a></p>
      )}
      {data && shown.length === 0 && <Empty icon={<Flag size={28} />} title={status === "neu" ? "Keine neuen Fragen." : "Nichts für diese Auswahl."} />}
      {data && shown.length > 0 && (
        <ul className="report-list">
          {shown.map((report) => <QuestionItem key={report.id} report={report} backTo={href.teacherQuestions(classId, studentId)} onChanged={replace} />)}
        </ul>
      )}
    </div>
  );
}

function QuestionItem({ report, backTo, onChanged }: { report: Report; /** „Übung öffnen“: Rückweg in die Fragen der Klasse */ backTo: string | null; onChanged: (report: Report) => void }) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [replyOpen, setReplyOpen] = useState(report.messages?.at(-1)?.side === "reporter");
  const [note, setNote] = useState(report.teacherNote ?? "");
  useUngespeichert(noteOpen && note.trim() !== (report.teacherNote ?? ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const status = report.teacherStatus ?? "neu";
  const context = report.context;
  const messages = report.messages?.length ?? 0;
  const facts = [
    context ? SOURCE_LABEL[context.source] : null,
    context?.taskNumber && context.taskCount ? `Aufgabe ${context.taskNumber} von ${context.taskCount}` : null,
    ...reportFacts(report, context ? STATE_LABEL[context.state] : null),
  ];
  const people = [report.userName ?? "Konto gelöscht", (report.classes ?? []).map((k) => formatClassName(k.name)).join(", ") || null].filter((part): part is string => !!part);

  async function update(patch: { status?: TeacherReportStatus; note?: string | null }) {
    setBusy(true);
    setError(null);
    try {
      onChanged(await api.updateClassReport(report.id, patch));
      if (patch.note !== undefined) setNoteOpen(false);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  return (
    <li className={"report-item report-card" + (status === "erledigt" ? " done" : "")}>
      <ReportHead report={report} badge={status !== "neu" && <span className={"badge " + (status === "erledigt" ? "ok" : "draft")}>{status === "erledigt" && <Check size={12} aria-hidden="true" />} {STATUS_LABEL[status].toLowerCase()}</span>} />
      <ReportBody report={report} done={status === "erledigt"} />
      <ReportFacts people={people} facts={facts} />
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
      <StaffThread report={report} mode="teacher" onChanged={onChanged} open={replyOpen} onOpenChange={setReplyOpen} />
      {!noteOpen && (
        <div className="report-actions">
          <button type="button" className="button secondary small" aria-expanded={replyOpen} disabled={!report.canReply} onClick={() => setReplyOpen(!replyOpen)}>
            <MessageCircle size={18} aria-hidden="true" /> {messages ? `Verlauf (${messages})` : "Antworten"}
          </button>
          {status === "erledigt"
            ? <button type="button" className="button secondary small" disabled={busy} onClick={() => void update({ status: "neu" })}><RotateCcw size={18} aria-hidden="true" /> Wieder öffnen</button>
            : <button type="button" className="button primary small" disabled={busy} onClick={() => void update({ status: "erledigt" })}><Check size={18} aria-hidden="true" /> Erledigt</button>}
          {status === "neu" && <button type="button" className="button secondary small" disabled={busy} onClick={() => void update({ status: "gesehen" })}><Eye size={18} aria-hidden="true" /> Gesehen</button>}
          {report.blockId && <a className="button ghost small" href={href.block(report.blockId, backTo)}><ExternalLink size={18} aria-hidden="true" /> Übung öffnen</a>}
          <button type="button" className="button secondary small" disabled={busy} onClick={() => setNoteOpen(true)}><StickyNote size={18} aria-hidden="true" /> {report.teacherNote ? "Notiz ändern" : "Notiz"}</button>
        </div>
      )}
    </li>
  );
}
