// Verwaltung (#/lehrkraft/verwaltung, im Avatar-Menü): Startseite mit Bereichen – Rückmeldungen (Meldungen „Ergibt
// keinen Sinn?“, Vorschläge, Feedback), Zugänge (Rollen, MCP-Zugang), Schulüberblick, Ferien. Alles für
// Admins (ADMIN_ACCOUNTS bzw. Demo-Lehrkraft); „MCP-Zugang“ auch mit der Rolle „MCP“.
// Rollen werden nur im Reiter „Rollen“ vergeben; der MCP-Zugang zeigt sie nur an.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CalendarDays, ChartColumn, Check, ChevronRight, ExternalLink, Eye, Flag, KeyRound, Lightbulb, MessageSquare, RotateCcw, StickyNote, Trash2, UsersRound } from "lucide-react";
import { getBlockDef, LEVEL_LABELS } from "../content";
import { REPORT_STATUSES, type FeedbackCategory, type Report, type ReportCategory, type ReportKind, type ReportSource, type ReportState, type ReportStatus, type User } from "../shared/api-types";
import { api, errorMessage } from "../api";
import { dayLabel } from "../shared/lernstand";
import { ConfirmDialog, Dialog, ErrorBox, formatClassName, Loading } from "@schule/kern/src/ui/common";
import { BrokenNode, ErrorBoundary } from "@schule/kern/src/ui/ErrorBoundary";
import { ExerciseBody } from "./exercise/registry";
import { CATEGORY_LABEL } from "./ReportDialog";
import { FEEDBACK_LABEL } from "@schule/kern/src/ui/FeedbackDialog";
import { Empty, PageHead, Tabs } from "@schule/kern/src/ui/layout";
import { McpPage } from "@schule/kern/src/ui/McpAccess";
import { RolesPage } from "./Roles";
import { AdminFerien } from "@schule/kern/src/ui/AdminFerien";
import { AdminSchool } from "@schule/kern/src/ui/AdminSchool";
import { href, type AdminTab } from "./router";
import { StaffThread } from "@schule/kern/src/ui/Tickets";
import { Select } from "@schule/kern/src/ui/Select";
import { profil } from "@schule/kern/src/shared/profil";


/** Andere Teile (Kopfzeile mit Zähler) über Änderungen informieren */
export const REPORTS_CHANGED = `${profil.storage.dash}-reports-changed`;
const notifyChanged = () => window.dispatchEvent(new Event(REPORTS_CHANGED));

/** Anzahl neuer Rückmeldungen für den Navigationspunkt (nur Admins; lädt bei Routenwechsel und Änderungen neu) */
export function useNewReportCount(enabled: boolean, routeKey: string): number | null {
  const [count, setCount] = useState<number | null>(null);
  const load = useCallback(() => {
    if (!enabled) return;
    api.reportCount().then((result) => setCount(result.newCount + result.newSuggestions + result.newFeedback)).catch(() => { /* Zähler ist nur ein Extra */ });
  }, [enabled]);
  useEffect(() => { load(); }, [load, routeKey]);
  useEffect(() => {
    window.addEventListener(REPORTS_CHANGED, load);
    return () => window.removeEventListener(REPORTS_CHANGED, load);
  }, [load]);
  return enabled ? count : null;
}

export const SOURCE_LABEL: Record<ReportSource, string> = {
  block: "freies Üben",
  assignment: "Zuweisung",
  "class-sheet": "Trainingsplan der Klasse",
  "public-sheet": "öffentlicher Trainingsplan",
  "public-worksheet": "öffentliche Aufgabenserie",
  preview: "Vorschau",
  other: "unbekannt",
};

export const STATE_LABEL: Record<ReportState, string> = {
  edit: "beim Bearbeiten",
  wrong: "nach dem 1. Fehlversuch",
  remark: "nach einem Hinweis",
  solution: "Lösung wurde gezeigt",
  done: "richtig gelöst",
};

export const dateTime = (iso: string) => `${dayLabel(iso)} ${new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;

/** User-Agent kurz: „Handy, Chrome“ */
function deviceText(userAgent: string | undefined): string | null {
  if (!userAgent) return null;
  const device = /iPad|Tablet/.test(userAgent) ? "Tablet" : /iPhone|Android.+Mobile|Mobile/.test(userAgent) ? "Handy" : "Computer";
  const browser = /Edg\//.test(userAgent) ? "Edge" : /Firefox\//.test(userAgent) ? "Firefox" : /Chrome\/|CriOS/.test(userAgent) ? "Chrome" : /Safari\//.test(userAgent) ? "Safari" : null;
  return browser ? `${device}, ${browser}` : device;
}

export function who(report: Report): string {
  if (!report.role) return "ohne Anmeldung";
  const role = report.role === "student" ? "Schüler:in" : "Lehrkraft";
  const parts = [role, report.className ? formatClassName(report.className) : null, report.userName ?? "Konto gelöscht"];
  return parts.filter(Boolean).join(" · ");
}

type StatusFilter = ReportStatus | "alle";

const STATUS_LABEL: Record<ReportStatus, string> = { neu: "Neu", erledigt: "Erledigt", geplant: "Geplant", umgesetzt: "Umgesetzt", abgelehnt: "Abgelehnt" };

type AdminPageTab = Exclude<AdminTab, "start" | "pruefung" | "fehler">;


const TAB_INFO: Record<AdminPageTab, { label: string; icon: ReactNode; text: string }> = {
  schule: { label: "Schulüberblick", icon: <ChartColumn size={18} aria-hidden="true" />, text: "Zahlen der ganzen Schule, ohne Namen von Kindern" },
  meldungen: { label: "Meldungen", icon: <Flag size={18} aria-hidden="true" />, text: "„Ergibt keinen Sinn?“ aus den Aufgaben" },
  vorschlaege: { label: "Vorschläge", icon: <Lightbulb size={18} aria-hidden="true" />, text: "Wünsche für neue Aufgabentypen" },
  feedback: { label: "Feedback", icon: <MessageSquare size={18} aria-hidden="true" />, text: "Allgemeines Feedback aus dem Kontomenü" },
  rollen: { label: "Rollen", icon: <UsersRound size={18} aria-hidden="true" />, text: "Vergeben, wer Claude Code nutzen darf" },
  mcp: { label: "MCP-Zugang", icon: <KeyRound size={18} aria-hidden="true" />, text: "Eigene Schlüssel für Claude Code" },
  ferien: { label: "Ferien", icon: <CalendarDays size={18} aria-hidden="true" />, text: "Niedersächsische Schulferien. Sie bestimmen die Schultage" },
};

const isPageTab = (tab: AdminTab): tab is AdminPageTab => Object.prototype.hasOwnProperty.call(TAB_INFO, tab);

/** Bereiche der Verwaltung: Startseite zeigt sie als Listen, Unterseiten zeigen nur die Reiter ihres Bereichs */
const AREAS: { title: string; tabs: AdminPageTab[] }[] = [
  { title: "Überblick", tabs: ["schule"] },
  { title: "Rückmeldungen", tabs: ["meldungen", "vorschlaege", "feedback"] },
  { title: "Zugänge", tabs: ["rollen", "mcp"] },
  { title: "Schulkalender", tabs: ["ferien"] },
];

/** Seite „Verwaltung“: Startseite mit den Bereichen (Admins alles; andere Lehrkräfte nur „MCP-Zugang“ mit der Rolle „MCP“) */
export function AdminPage({ user, tab }: { user: User; tab: AdminTab }) {
  const admin = !!user.isAdmin;
  const [counts, setCounts] = useState({ newCount: 0, newSuggestions: 0, newFeedback: 0 });
  const refreshCounts = useCallback(() => { if (admin) void api.reportCount().then(setCounts).catch(() => undefined); }, [admin]);
  useEffect(() => {
    refreshCounts();
    window.addEventListener(REPORTS_CHANGED, refreshCounts);
    return () => window.removeEventListener(REPORTS_CHANGED, refreshCounts);
  }, [refreshCounts]);
  const allowed = (item: AdminPageTab) => admin || (item === "mcp" && !!user.mcp);
  const own = AREAS.flatMap((area) => area.tabs).filter(allowed);
  // nur ein Bereich erlaubt → keine Startseite, gleich dorthin
  const shown: AdminTab = isPageTab(tab) && allowed(tab) ? tab : own.length > 1 ? "start" : own[0] ?? "mcp";
  const count: Partial<Record<AdminPageTab, number>> = { meldungen: counts.newCount, vorschlaege: counts.newSuggestions, feedback: counts.newFeedback };
  const crumbs = own.length > 1 ? [{ label: "Verwaltung", href: href.teacherAdmin() }] : undefined;

  if (shown === "start") {
    return (
      <main className="page teacher-page admin-page">
        <PageHead title="Verwaltung" />
        {AREAS.map((area) => {
          const items = area.tabs.filter(allowed);
          return items.length > 0 && (
            <section key={area.title} className="section admin-area" aria-label={area.title}>
              <h2 className="section-title">{area.title}</h2>
              <ul className="list">
                {items.map((item) => (
                  <li key={item} className="row compact">
                    <span className="row-icon">{TAB_INFO[item].icon}</span>
                    <span className="row-main">
                      <a className="row-title row-link" href={href.teacherAdmin(item)}>{TAB_INFO[item].label}</a>
                      <span className="row-meta">{TAB_INFO[item].text}</span>
                    </span>
                    <span className="row-status">{!!count[item] && <span className="tabs-count">{count[item]} neu</span>}</span>
                    <ChevronRight size={18} aria-hidden="true" className="muted" />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>
    );
  }

  const area = AREAS.find((item) => item.tabs.includes(shown))!;
  const areaTabs = area.tabs.filter(allowed);
  return (
    <main className="page teacher-page admin-page">
      <PageHead
        crumbs={crumbs}
        title={areaTabs.length > 1 ? area.title : TAB_INFO[shown].label}
        help={shown === "mcp" ? { id: "mcp", label: "Tour: Claude-Zugang (MCP)" } : shown === "schule" ? { id: "schulueberblick", label: "Tour: Schulüberblick" } : undefined}
        tabs={areaTabs.length > 1 ? (
          <Tabs
            label={area.title}
            current={shown}
            items={areaTabs.map((item) => ({ id: item, label: TAB_INFO[item].label, icon: TAB_INFO[item].icon, href: href.teacherAdmin(item), count: count[item] }))}
          />
        ) : undefined}
      />
      {shown === "schule" ? <AdminSchool /> : shown === "rollen" ? <RolesPage selfId={user.id} /> : shown === "ferien" ? <AdminFerien /> : shown === "mcp" ? <McpPage user={user} /> : <ReportsList key={shown} kind={shown === "vorschlaege" ? "suggestion" : shown === "feedback" ? "feedback" : "report"} />}
    </main>
  );
}

function ReportsList({ kind }: { kind: ReportKind }) {
  const [status, setStatus] = useState<StatusFilter>("neu");
  const [category, setCategory] = useState<ReportCategory | "alle">("alle");
  const [reports, setReports] = useState<Report[] | null>(null);
  const [counts, setCounts] = useState({ newCount: 0, newSuggestions: 0, newFeedback: 0 });
  const newCount = kind === "report" ? counts.newCount : kind === "suggestion" ? counts.newSuggestions : counts.newFeedback;
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Report | null>(null);
  const [deleting, setDeleting] = useState<Report | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await api.reports({ kind, ...(status !== "alle" ? { status } : {}), ...(kind === "report" && category !== "alle" ? { category } : {}) });
      setReports(result.reports);
      setCounts({ newCount: result.newCount, newSuggestions: result.newSuggestions, newFeedback: result.newFeedback });
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [kind, status, category]);
  const refreshCounts = () => { void api.reportCount().then(setCounts).catch(() => undefined); };
  useEffect(() => { void load(); }, [load]);

  const replace = (next: Report) => {
    setReports((list) => (list ?? []).map((item) => (item.id === next.id ? next : item)));
    notifyChanged();
    refreshCounts();
  };

  async function remove(report: Report) {
    setDeleting(null);
    try {
      await api.deleteReport(report.id);
      setReports((list) => (list ?? []).filter((item) => item.id !== report.id));
      refreshCounts();
      notifyChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="reports">
      <div className="reports-filters">
        <div className="seg" role="group" aria-label="Status">
          {([...REPORT_STATUSES[kind], "alle"] as const).map((item) => (
            <button key={item} type="button" className={status === item ? "on" : ""} aria-pressed={status === item} onClick={() => setStatus(item)}>
              {item === "neu" ? <>Neu{newCount > 0 && <span className="tabs-count">{newCount}</span>}</> : item === "alle" ? "Alle" : STATUS_LABEL[item]}
            </button>
          ))}
        </div>
        {kind === "report" && <label className="reports-category">
          <span className="muted small-print">Was</span>
          <Select<ReportCategory | "alle">
            size="sm"
            highlight={category !== "alle"}
            value={category}
            onChange={setCategory}
            options={[{ value: "alle", label: "alle Arten" }, ...(Object.keys(CATEGORY_LABEL) as ReportCategory[]).map((item) => ({ value: item, label: CATEGORY_LABEL[item] }))]}
          />
        </label>}
      </div>

      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!reports && !error && <Loading />}
      {reports && reports.length === 0 && (
        <Empty
          icon={kind === "report" ? <Flag size={28} /> : kind === "feedback" ? <MessageSquare size={28} /> : <Lightbulb size={28} />}
          title={status === "neu" ? (kind === "report" ? "Keine neuen Meldungen." : kind === "feedback" ? "Kein neues Feedback." : "Keine neuen Vorschläge.") : "Nichts für diese Auswahl."}
        />
      )}
      {reports && reports.length > 0 && (
        <ul className="report-list">
          {reports.map((report) => (
            report.kind === "suggestion"
              ? <SuggestionItem key={report.id} report={report} onChanged={replace} onDelete={() => setDeleting(report)} />
              : report.kind === "feedback"
              ? <FeedbackItem key={report.id} report={report} onChanged={replace} onDelete={() => setDeleting(report)} />
              : <ReportItem key={report.id} report={report} onView={() => setViewing(report)} onChanged={replace} onDelete={() => setDeleting(report)} />
          ))}
        </ul>
      )}

      {viewing && <ReportTaskDialog report={viewing} onClose={() => setViewing(null)} />}
      {deleting && (
        <ConfirmDialog
          title={deleting.kind === "suggestion" ? "Vorschlag löschen?" : deleting.kind === "feedback" ? "Feedback löschen?" : "Meldung löschen?"}
          text={deleting.kind === "suggestion" ? "Der Vorschlag wird endgültig gelöscht." : deleting.kind === "feedback" ? "Das Feedback wird endgültig gelöscht." : "Die Meldung und die mitgeschickte Aufgabe werden endgültig gelöscht."}
          confirmLabel="Löschen"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={() => void remove(deleting)}
        />
      )}
    </div>
  );
}

/** Notiz bearbeiten und Status ändern (für Meldungen und Vorschläge) */
function useReportUpdate(report: Report, onChanged: (report: Report) => void) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(report.adminNote ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function update(patch: { status?: ReportStatus; adminNote?: string | null }) {
    setBusy(true);
    setError(null);
    try {
      const next = await api.updateReport(report.id, patch);
      onChanged(next);
      if (patch.adminNote !== undefined) setNoteOpen(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  const noteView = (
    <>
      {report.adminNote && !noteOpen && <p className="report-note small-print"><StickyNote size={14} aria-hidden="true" /> {report.adminNote}</p>}
      {noteOpen && (
        <div className="report-note-edit">
          <label className="field">
            <span className="small-print">Notiz (nur für Admins)</span>
            <textarea value={note} maxLength={1000} rows={2} onChange={(event) => setNote(event.target.value)} />
          </label>
          <div className="report-actions">
            <button type="button" className="button secondary small" onClick={() => { setNote(report.adminNote ?? ""); setNoteOpen(false); }}>Abbrechen</button>
            <button type="button" className="button primary small" disabled={busy} onClick={() => void update({ adminNote: note.trim() || null })}>Notiz speichern</button>
          </div>
        </div>
      )}
      {error && <p className="report-problem" role="alert">{error}</p>}
    </>
  );
  const noteButton = <button type="button" className="button secondary small" onClick={() => setNoteOpen(true)}><StickyNote size={18} aria-hidden="true" /> {report.adminNote ? "Notiz ändern" : "Notiz"}</button>;
  return { noteOpen, busy, update, noteView, noteButton };
}

function SuggestionItem({ report, onChanged, onDelete }: { report: Report; onChanged: (report: Report) => void; onDelete: () => void }) {
  const { noteOpen, busy, update, noteView, noteButton } = useReportUpdate(report, onChanged);
  const s = report.suggestion;
  const topic = !s ? "Ohne Thema" : "newTopic" in s.topic ? `Neues Thema: ${s.topic.newTopic}` : s.topic.label;
  return (
    <li className={"report-item" + (report.status !== "neu" ? " done" : "")}>
      <div className="report-item-head">
        <span className="report-cat"><Lightbulb size={14} aria-hidden="true" /> Vorschlag</span>
        <strong className="report-title">{topic}</strong>
        <span className="muted small-print report-when">{dateTime(report.createdAt)}</span>
        {report.status !== "neu" && <span className="badge ok">{STATUS_LABEL[report.status].toLowerCase()}</span>}
      </div>
      <blockquote className="report-comment">{report.comment}</blockquote>
      {s?.example && <p className="report-example"><span className="muted small-print">Beispiel:</span> {s.example}</p>}
      <p className="muted small-print report-meta">
        {report.userName ?? "Konto gelöscht"}
        {report.blockTitle ? ` · von der Seite „${report.blockTitle}“` : ""}
      </p>
      {noteView}
      <StaffThread report={report} mode="admin" onChanged={onChanged} />
      {!noteOpen && (
        <div className="report-actions">
          <label className="reports-category">
            <span className="muted small-print">Status</span>
            <Select<ReportStatus> size="sm" value={report.status} disabled={busy} onChange={(status) => void update({ status })} options={REPORT_STATUSES.suggestion.map((item) => ({ value: item, label: STATUS_LABEL[item] }))} />
          </label>
          {noteButton}
          <button type="button" className="button secondary small report-delete" onClick={onDelete}><Trash2 size={18} aria-hidden="true" /> Löschen</button>
        </div>
      )}
    </li>
  );
}

function FeedbackItem({ report, onChanged, onDelete }: { report: Report; onChanged: (report: Report) => void; onDelete: () => void }) {
  const { noteOpen, busy, update, noteView, noteButton } = useReportUpdate(report, onChanged);
  const context = report.feedback;
  const done = report.status === "erledigt";
  const viewport = context?.viewport ? `${context.viewport.w} × ${context.viewport.h}` : null;
  const technical = [context?.route ? `Seite ${context.route}` : null, context?.pageTitle ? `„${context.pageTitle}“` : null, viewport ? `Fenster ${viewport}` : null, deviceText(context?.userAgent)].filter(Boolean);
  return (
    <li className={"report-item" + (done ? " done" : "")}>
      <div className="report-item-head">
        <span className="report-cat"><MessageSquare size={14} aria-hidden="true" /> {FEEDBACK_LABEL[report.category as FeedbackCategory] ?? report.category}</span>
        <strong className="report-title">{who(report)}</strong>
        <span className="muted small-print report-when">{dateTime(report.createdAt)}</span>
        {done && <span className="badge ok">erledigt</span>}
      </div>
      <blockquote className="report-comment">{report.comment}</blockquote>
      {technical.length > 0 && <p className="muted small-print report-meta report-tech">{technical.join(" · ")}</p>}
      {noteView}
      <StaffThread report={report} mode="admin" onChanged={onChanged} />
      {!noteOpen && (
        <div className="report-actions">
          {done
            ? <button type="button" className="button secondary small" disabled={busy} onClick={() => void update({ status: "neu" })}><RotateCcw size={18} aria-hidden="true" /> Wieder öffnen</button>
            : <button type="button" className="button primary small" disabled={busy} onClick={() => void update({ status: "erledigt" })}><Check size={18} aria-hidden="true" /> Erledigt</button>}
          {noteButton}
          <button type="button" className="button secondary small report-delete" onClick={onDelete}><Trash2 size={18} aria-hidden="true" /> Löschen</button>
        </div>
      )}
    </li>
  );
}

function ReportItem({ report, onView, onChanged, onDelete }: { report: Report; onView: () => void; onChanged: (report: Report) => void; onDelete: () => void }) {
  const { noteOpen, busy, update, noteView, noteButton } = useReportUpdate(report, onChanged);
  const context = report.context;
  const title = report.blockTitle ?? report.blockId ?? context?.title ?? "Unbekannte Übung";
  const done = report.status === "erledigt";

  const facts = [
    context ? SOURCE_LABEL[context.source] : null,
    context?.source === "assignment" && context.title && context.title !== report.blockTitle ? `Aufgabenserie „${context.title}“` : null,
    context?.taskNumber && context.taskCount ? `Aufgabe ${context.taskNumber} von ${context.taskCount}` : null,
    context ? STATE_LABEL[context.state] : null,
    context?.hintShown ? "Tipp offen" : null,
  ].filter(Boolean);

  return (
    <li className={"report-item" + (done ? " done" : "")}>
      <div className="report-item-head">
        <span className="report-cat"><Flag size={14} aria-hidden="true" /> {CATEGORY_LABEL[report.category as ReportCategory]}</span>
        <strong className="report-title">{title}{report.level ? ` · Stufe ${LEVEL_LABELS[report.level]}` : ""}</strong>
        <span className="muted small-print report-when">{dateTime(report.createdAt)}</span>
        {done && <span className="badge ok">erledigt</span>}
      </div>
      <blockquote className="report-comment">{report.comment}</blockquote>
      <p className="muted small-print report-meta">{who(report)}{facts.length ? " · " + facts.join(" · ") : ""}</p>
      {noteView}
      <StaffThread report={report} mode="admin" onChanged={onChanged} />
      {!noteOpen && (
        <div className="report-actions">
          <button type="button" className="button secondary small" onClick={onView}><Eye size={18} aria-hidden="true" /> Aufgabe ansehen</button>
          {report.blockId && <a className="button secondary small" href={href.block(report.blockId)}><ExternalLink size={18} aria-hidden="true" /> Übung öffnen</a>}
          {done
            ? <button type="button" className="button secondary small" disabled={busy} onClick={() => void update({ status: "neu" })}><RotateCcw size={18} aria-hidden="true" /> Wieder öffnen</button>
            : <button type="button" className="button primary small" disabled={busy} onClick={() => void update({ status: "erledigt" })}><Check size={18} aria-hidden="true" /> Erledigt</button>}
          {noteButton}
          <button type="button" className="button secondary small report-delete" onClick={onDelete}><Trash2 size={18} aria-hidden="true" /> Löschen</button>
        </div>
      )}
    </li>
  );
}

/** Die gespeicherte Aufgabe schreibgeschützt: Ansicht der Übungsart im Modus „review“ (mit dem Protokoll bis zum Melden), sonst Text */
export function ReportTaskDialog({ report, onClose }: { report: Report; onClose: () => void }) {
  const context = report.context;
  const task = context?.task;
  const title = report.blockTitle ?? report.blockId ?? "Aufgabe";
  const text = (): string => { try { return task ? getBlockDef(task.blockId)?.summarize?.(task, context?.log) ?? "" : ""; } catch { return ""; } };
  return (
    <Dialog title={title + (report.level ? ` · Stufe ${LEVEL_LABELS[report.level]}` : "")} onClose={onClose} wide>
      <div className="report-view">
        <p className="report-view-comment"><strong>{CATEGORY_LABEL[report.category as ReportCategory]}:</strong> {report.comment}</p>
        {!task ? (
          <p className="calm-note">Die Aufgabe wurde nicht mitgeschickt (zu groß oder fehlerhaft).</p>
        ) : (
          <ErrorBoundary where="rueckmeldung" fallback={() => text() ? <p className="review-text">{text()}</p> : <BrokenNode />}>
            <ExerciseBody task={task} mode="review" log={context?.log} onResult={() => {}} />
          </ErrorBoundary>
        )}
        <details className="report-raw">
          <summary>Rohdaten</summary>
          <p className="small-print muted">Übung {report.blockId ?? "–"} · Schlüssel {report.taskKey ?? "–"} · Adresse {context?.route || "–"}</p>
          <pre>{JSON.stringify(context, null, 1)}</pre>
        </details>
      </div>
    </Dialog>
  );
}
