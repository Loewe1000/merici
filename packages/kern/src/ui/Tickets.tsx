// Rückmeldungen als Ticket:
// - „Meine Rückmeldungen“ (#/rueckmeldungen, Kontomenü von Kindern und Lehrkräften): eigene Meldungen mit Stand
//   (Neu · In Bearbeitung · Erledigt · Nicht geändert), Antworten, Rückantwort; Punkt/Zähler bei neuer Antwort.
//   Bei „erledigt“ an einer Aufgaben-Meldung: „Probiere die Aufgabe noch einmal“ (freies Ausprobieren, zählt nicht) und
//   danach „Passt es jetzt?“ (Ja/Nein, freiwilliger Text) – die Antwort steht im Verlauf für Lehrkraft/Admin.
// - StaffThread: Verlauf und Antwortfeld für Lehrkräfte (Fragen der Kinder) und Admins (Verwaltung → Meldungen/Feedback/Vorschläge).
// Interne Notizen und interner Stand kommen hier nie vor.
import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Lightbulb, MessageCircle, MessageSquare, Play, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { createRng, generateTask, getBlockDef, LEVEL_LABELS, type Level, type Task } from "@app/src/content";
import {
  MESSAGE_MAX, REPORTER_STATUS_LABEL, REPORTER_STATUSES, type FeedbackCategory, type MyReport, type Report, type ReportCategory, type ReportKind, type ReportMessage, type ReporterStatus, type User,
} from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { shortDue } from "../shared/schedule";
import { ErrorBox, Loading } from "./common";
import { FEEDBACK_LABEL, FeedbackDialog } from "./FeedbackDialog";
import { Empty, PageHead } from "./layout";
import { CATEGORY_LABEL } from "@app/src/ui/ReportDialog";
import { SuggestDialog } from "@app/src/ui/SuggestDialog";
import { TryoutDialog } from "@app/src/ui/Tryout";
import { Select } from "./Select";
import { profil } from "../shared/profil";

/** Andere Teile (Menü-Zähler) über Änderungen informieren – gleiches Ereignis wie bei den Meldungen der Admins */
const CHANGED = `${profil.storage.dash}-reports-changed`;
const notify = () => window.dispatchEvent(new Event(CHANGED));

/** „Mi 21.10.“ (lokaler Tag) – wie überall in der Oberfläche */
const stampDay = (iso: string) => {
  const d = new Date(iso);
  return shortDue([d.getFullYear(), d.getMonth() + 1, d.getDate()].map((part) => String(part).padStart(2, "0")).join("-"));
};
/** im Verlauf zusätzlich mit Uhrzeit: „Mi 21.10., 14:26“ */
const stamp = (iso: string) => `${stampDay(iso)}, ${new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;

/** Anzahl ungelesener Antworten für Menü und Avatar (lädt bei Routenwechsel und Änderungen neu) */
export function useMyUnread(routeKey: string): number {
  const [count, setCount] = useState(0);
  const load = useCallback(() => { void api.myReportCount().then((result) => setCount(result.unread)).catch(() => { /* Zähler ist nur ein Extra */ }); }, []);
  useEffect(() => { load(); }, [load, routeKey]);
  useEffect(() => {
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, [load]);
  return count;
}

/** Kinder lesen „Erledigt“ leicht als „Aufgabe erledigt“ – für sie heißt der Stand „Bearbeitet“ */
export function StatusPill({ status, kid = false }: { status: ReporterStatus; kid?: boolean }) {
  return <span className={"ticket-status " + status}>{kid && status === "erledigt" ? "Bearbeitet" : REPORTER_STATUS_LABEL[status]}</span>;
}

function Bubbles({ messages, mine }: { messages: readonly ReportMessage[]; /** Sicht der meldenden Person: eigene Nachrichten rechts */ mine: boolean }) {
  if (messages.length === 0) return null;
  return (
    <ol className="ticket-thread" aria-label="Verlauf">
      {messages.map((message) => {
        const own = mine ? message.side === "reporter" : message.side === "staff";
        const who = message.side === "reporter" ? (mine ? "Du" : message.authorName ?? "Meldende Person") : message.authorName ?? "Lehrkraft";
        return (
          <li key={message.id} className={"ticket-msg " + message.side + " " + (own ? "own" : "other") + (message.kind === "confirm" ? " confirm" : "")}>
            <p className="ticket-msg-head small-print">
              <strong>{who}</strong> · {stamp(message.createdAt)}
            </p>
            {message.kind === "confirm" && (
              <p className={"ticket-confirm " + (message.ok ? "yes" : "no")}>
                {message.ok ? <ThumbsUp size={16} aria-hidden="true" /> : <ThumbsDown size={16} aria-hidden="true" />}
                {message.ok ? "Passt jetzt." : "Passt noch nicht."}
              </p>
            )}
            {message.text && <p className="ticket-msg-text">{message.text}</p>}
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Lehrkraft / Admin

/** Verlauf und Antwortfeld unter einer Meldung. mode „teacher“: /reports/class/…, „admin“: /reports/… */
export function StaffThread({ report, mode, onChanged }: { report: Report; mode: "teacher" | "admin"; onChanged: (report: Report) => void }) {
  const messages = report.messages ?? [];
  const last = messages.at(-1);
  const [open, setOpen] = useState(last?.side === "reporter");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<ReporterStatus>(report.reporterStatus ?? "neu");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = report.reporterStatus ?? "neu";
  useEffect(() => { setStatus(current); }, [current]);

  if (!report.canReply) {
    return <p className="muted small-print ticket-none">Ohne Anmeldung gemeldet. Eine Antwort ist nicht möglich.</p>;
  }
  const retestable = report.kind === "report" && !!report.blockId;

  async function send() {
    const body = { ...(text.trim() ? { text: text.trim() } : {}), ...(status !== current ? { status } : {}) };
    if (!body.text && !body.status) { setError("Schreib eine Antwort oder wähle einen anderen Stand."); return; }
    setBusy(true);
    setError(null);
    try {
      const next = mode === "admin" ? await api.replyReport(report.id, body) : await api.replyClassReport(report.id, body);
      setText("");
      onChanged(next);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  return (
    <div className="ticket-staff">
      <div className="ticket-staff-head">
        <span className="small-print muted">Die meldende Person sieht:</span>
        <StatusPill status={current} />
        {report.retestPending && <span className="muted small-print">· wartet auf „Passt es jetzt?“</span>}
        <button type="button" className="button secondary small ticket-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <MessageCircle size={18} aria-hidden="true" /> {messages.length ? `Verlauf (${messages.length})` : "Antworten"}
          <ChevronDown size={16} aria-hidden="true" className={open ? "flip" : ""} />
        </button>
      </div>
      {open && (
        <div className="ticket-staff-body">
          <Bubbles messages={messages} mine={false} />
          <label className="field">
            <span className="small-print">Antwort an die Person (sie liest sie unter „Meine Rückmeldungen“; keine internen Notizen)</span>
            <textarea value={text} maxLength={MESSAGE_MAX} rows={3} onChange={(event) => setText(event.target.value)} placeholder="Kurz und freundlich …" />
          </label>
          <div className="ticket-send">
            <label className="reports-category">
              <span className="muted small-print">Stand für die Person</span>
              <Select<ReporterStatus> size="sm" value={status} onChange={setStatus} options={REPORTER_STATUSES.map((item) => ({ value: item, label: REPORTER_STATUS_LABEL[item] }))} />
            </label>
            <button type="button" className="button primary small" disabled={busy} onClick={() => void send()}><Send size={18} aria-hidden="true" /> Senden</button>
          </div>
          {status === "erledigt" && current !== "erledigt" && retestable && <p className="muted small-print">Die Person wird gebeten, die Aufgabe noch einmal zu probieren und zu antworten, ob es jetzt passt.</p>}
          {error && <p className="report-problem" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Meine Rückmeldungen

/** neue Aufgabe derselben Übung und Stufe – dieselben Zahlen lassen sich nicht wiederherstellen */
function retestTask(blockId: string, level: Level | null): Task | null {
  const def = getBlockDef(blockId);
  if (!def) return null;
  const wanted = level && def.levels.includes(level) ? level : def.levels[0];
  try { return generateTask(def, wanted, createRng(Math.floor(Math.random() * 2 ** 31))); } catch { return null; }
}

function titleOf(item: MyReport): string {
  if (item.kind === "suggestion") return "Vorschlag für einen Aufgabentyp";
  if (item.kind === "feedback") return FEEDBACK_LABEL[item.category as FeedbackCategory] ?? "Rückmeldung";
  return (item.blockTitle ?? item.blockId ?? "Aufgabe") + (item.level ? ` · Stufe ${LEVEL_LABELS[item.level]}` : "");
}

function kindLabel(item: MyReport, kid: boolean): string {
  // Kinder: die Meldekategorie („Eingabe“, „Tipp“ …) sagt ihnen wenig
  if (kid && item.kind === "report") return "Aufgabe gemeldet";
  return item.kind === "report" ? "Aufgabe · " + (CATEGORY_LABEL[item.category as ReportCategory] ?? "gemeldet") : item.kind === "suggestion" ? "Vorschlag" : "App-Feedback";
}

type KindFilter = "all" | ReportKind;
const KIND_FILTERS: readonly { id: KindFilter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "feedback", label: "App-Feedback" },
  { id: "suggestion", label: "Vorschläge" },
  { id: "report", label: "Aufgaben" },
];

/** Ausgang: oben „Feedback zur App“ und (Lehrkräfte) „Aufgabentyp vorschlagen“, darunter alles, was die Person bisher geschickt hat */
export function MyFeedbackPage({ user }: { user: User }) {
  const [items, setItems] = useState<MyReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<KindFilter>("all");
  const [dialog, setDialog] = useState<"feedback" | "suggest" | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try { setItems((await api.myReports()).reports); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const kid = user.role === "student";
  const closeDialog = () => { setDialog(null); void load(); notify(); };
  const present = KIND_FILTERS.filter((entry) => entry.id !== "all" && items?.some((item) => item.kind === entry.id));
  const active = present.some((entry) => entry.id === filter) ? filter : "all";
  const shown = items ? (active === "all" ? items : items.filter((item) => item.kind === active)) : [];
  const actions = (
    <div className="ticket-actions">
      <button type="button" className="button primary" onClick={() => setDialog("feedback")}><MessageSquare size={18} aria-hidden="true" /> Feedback zur App</button>
      {!kid && <button type="button" className="button secondary" onClick={() => setDialog("suggest")}><Lightbulb size={18} aria-hidden="true" /> Aufgabentyp vorschlagen</button>}
    </div>
  );
  const body = (
    <>
      {actions}
      <p className="muted small-print ticket-hint">
        {kid ? "Hier siehst du, was aus deinen Meldungen geworden ist, und was deine Lehrkraft dazu geschrieben hat." : "Hier siehst du, was aus deinen Rückmeldungen und Vorschlägen geworden ist."}
        {" "}Etwas an einer einzelnen Aufgabe? Das meldest du direkt in der Aufgabe über „Aufgabe melden“.
      </p>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!items && !error && <Loading />}
      {items && items.length === 0 && (
        <Empty icon={<MessageSquare size={28} />} title="Noch nichts geschickt." text={kid ? "Schreib uns, was nicht stimmt oder was dir fehlt. Antworten stehen danach hier." : "Schreib uns, was nicht stimmt oder was dir fehlt, oder schlag einen neuen Aufgabentyp vor. Antworten stehen danach hier."} />
      )}
      {items && items.length > 0 && (
        <>
          {present.length > 1 && (
            <div className="ticket-filters" role="group" aria-label="Art der Rückmeldung">
              {[KIND_FILTERS[0], ...present].map((entry) => (
                <button key={entry.id} type="button" className={"chip" + (active === entry.id ? " on" : "")} aria-pressed={active === entry.id} onClick={() => setFilter(entry.id)}>{entry.label}</button>
              ))}
            </div>
          )}
          <ul className="report-list ticket-list">
            {shown.map((item) => <MyItem key={item.id} item={item} kid={kid} onList={(list) => setItems(list)} />)}
          </ul>
        </>
      )}
      {dialog === "feedback" && <FeedbackDialog role={user.role} onClose={closeDialog} />}
      {dialog === "suggest" && <SuggestDialog onClose={closeDialog} />}
    </>
  );
  return kid
    ? <main className="page kid-page"><h1 className="ticket-title">Meine Rückmeldungen</h1>{body}</main>
    : <main className="page teacher-page"><PageHead title="Meine Rückmeldungen" />{body}</main>;
}

function MyItem({ item, kid, onList }: { item: MyReport; kid: boolean; onList: (list: MyReport[]) => void }) {
  const [open, setOpen] = useState(item.unread || item.retestPending);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trying, setTrying] = useState<Task | null>(null);
  const [tried, setTried] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [asking, setAsking] = useState(false);

  // Aufklappen = gelesen
  useEffect(() => {
    if (open && item.unread) void api.markReportSeen(item.id).then(notify).catch(() => undefined);
  }, [open, item.unread, item.id]);

  async function run(call: () => Promise<{ reports: MyReport[] }>, done?: () => void) {
    setBusy(true);
    setError(null);
    try {
      onList((await call()).reports);
      done?.();
      notify();
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  function startRetest() {
    if (!item.blockId) return;
    const task = retestTask(item.blockId, item.level);
    if (task) setTrying(task); else { setTried(true); setAsking(true); }
  }

  return (
    <li className={"report-item ticket" + (item.unread ? " unread" : "")}>
      <button type="button" className="ticket-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="ticket-head-main">
          <span className="report-cat">{kindLabel(item, kid)}</span>
          <strong className="report-title">{titleOf(item)}</strong>
        </span>
        <span className="ticket-head-side">
          {item.unread && <span className="ticket-new">Neue Antwort</span>}
          <StatusPill status={item.status} kid={kid} />
          <span className="muted small-print">{stampDay(item.createdAt)}</span>
          <ChevronDown size={18} aria-hidden="true" className={open ? "flip" : ""} />
        </span>
      </button>
      {open && (
        <div className="ticket-body">
          <blockquote className="report-comment">{item.comment}</blockquote>
          {item.messages.length === 0 && item.status === "neu" && <p className="muted small-print">Deine Meldung ist angekommen. Sobald jemand antwortet oder sie bearbeitet, steht es hier.</p>}
          <Bubbles messages={item.messages} mine />
          {item.status === "nicht_geaendert" && item.messages.length === 0 && <p className="muted small-print">Es wurde nichts geändert.</p>}

          {item.retestPending && (
            <div className="ticket-retest" role="group" aria-label="Noch einmal testen">
              <p><strong>Die Aufgabe wurde überarbeitet, probiere sie noch einmal.</strong></p>
              <p className="muted small-print">Du bekommst eine neue Aufgabe zu dieser Übung. Sie wird nicht gewertet.</p>
              {item.blockId && !tried && (
                <div className="report-actions">
                  <button type="button" className="button primary" onClick={startRetest}><Play size={18} aria-hidden="true" /> Aufgabe noch einmal probieren</button>
                  {!asking && <button type="button" className="button secondary" onClick={() => setAsking(true)}>Ohne Probieren antworten</button>}
                </div>
              )}
              {(tried || asking || !item.blockId) && (
                <div className="ticket-confirm-form">
                  <p><strong>Passt es jetzt?</strong></p>
                  <label className="field">
                    <span className="small-print">Möchtest du noch etwas dazu schreiben? (freiwillig)</span>
                    <textarea value={confirmText} maxLength={MESSAGE_MAX} rows={2} onChange={(event) => setConfirmText(event.target.value)} />
                  </label>
                  <div className="report-actions">
                    <button type="button" className="button primary" disabled={busy} onClick={() => void run(() => api.confirmMyReport(item.id, true, confirmText.trim()))}><ThumbsUp size={18} aria-hidden="true" /> Ja, passt</button>
                    <button type="button" className="button secondary" disabled={busy} onClick={() => void run(() => api.confirmMyReport(item.id, false, confirmText.trim()))}><ThumbsDown size={18} aria-hidden="true" /> Nein, noch nicht</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {item.messages.some((m) => m.side === "staff") && !item.retestPending && (
            <div className="ticket-answer">
              <label className="field">
                <span className="small-print">Antworten</span>
                <textarea value={text} maxLength={MESSAGE_MAX} rows={2} onChange={(event) => setText(event.target.value)} />
              </label>
              <div className="report-actions">
                <button type="button" className="button secondary small" disabled={busy || !text.trim()} onClick={() => void run(() => api.answerMyReport(item.id, text.trim()), () => setText(""))}><Send size={18} aria-hidden="true" /> Senden</button>
              </div>
            </div>
          )}
          {error && <p className="report-problem" role="alert">{error}</p>}
        </div>
      )}
      {trying && <TryoutDialog task={trying} onClose={() => { setTrying(null); setTried(true); setAsking(true); }} />}
    </li>
  );
}
