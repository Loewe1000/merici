// Rückmeldungen als Ticket:
// - „Meine Nachrichten“ (#/rueckmeldungen, Kontomenü von Kindern und Lehrkräften): eigene Meldungen mit Stand
//   (Neu · In Bearbeitung · Erledigt · Nicht geändert), Antworten, Rückantwort; Punkt/Zähler bei neuer Antwort.
//   Bei „erledigt“ an einer Aufgaben-Meldung: „Probiere die Aufgabe noch einmal“ (freies Ausprobieren, zählt nicht) und
//   danach „Passt es jetzt?“ (Ja/Nein, freiwilliger Text) – die Antwort steht im Verlauf für Lehrkraft/Admin.
// - StaffThread: Verlauf und Antwortfeld für Lehrkräfte (Fragen der Kinder) und Admins (Verwaltung → Meldungen/Feedback/Vorschläge).
// Interne Notizen und interner Stand kommen hier nie vor.
import { BEGRIFF } from "../shared/begriffe";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, Lightbulb, MessageCircle, MessageSquare, Play, Search, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { createRng, generateTask, getBlockDef, LEVEL_LABELS, type Level, type Task } from "@app/src/content";
import {
  MESSAGE_MAX, REPORTER_STATUS_LABEL, REPORTER_STATUSES, type FeedbackCategory, type MyReport, type Report, type ReportKind, type ReportMessage, type ReporterStatus, type User,
} from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { shortDue } from "../shared/schedule";
import { ErrorBox, Loading } from "./common";
import { FEEDBACK_LABEL, FeedbackDialog } from "./FeedbackDialog";
import { Empty, PageHead } from "./layout";
import { ReportCompareToggle, ReportFocusBlock } from "./reports/ReportCard";
import { KursStelle } from "./reports/KursStelle";
import { reportWhat } from "./reports/labels";
import { kursName } from "../shared/reports";
import { useWide } from "./reports/ReportsList";
import { SuggestDialog } from "@app/src/ui/SuggestDialog";
import { TryoutDialog } from "@app/src/ui/Tryout";
import { Select } from "./Select";
import { profil } from "../shared/profil";
import { useUngespeichert } from "./ungespeichert";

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
export function StaffThread({ report, mode, onChanged, open: controlled, onOpenChange }: {
  report: Report;
  mode: "teacher" | "admin";
  onChanged: (report: Report) => void;
  /** Auf- und Zuklappen von außen (Knopf „Antworten“ in der Aktionszeile): dann gibt es hier keinen eigenen Knopf */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const messages = report.messages ?? [];
  const last = messages.at(-1);
  const [own, setOwn] = useState(last?.side === "reporter");
  const open = controlled ?? own;
  const setOpen = (value: boolean) => { if (controlled === undefined) setOwn(value); onOpenChange?.(value); };
  const [text, setText] = useState("");
  const [status, setStatus] = useState<ReporterStatus>(report.reporterStatus ?? "neu");
  useUngespeichert(text.trim() !== "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = report.reporterStatus ?? "neu";
  useEffect(() => { setStatus(current); }, [current]);

  if (!report.canReply) {
    return <p className="muted small-print ticket-none">Ohne Anmeldung gemeldet. Eine Antwort ist nicht möglich.</p>;
  }
  const retestable = report.kind === "report" && !!report.blockId;
  if (controlled !== undefined && !open) return null;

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
        {controlled === undefined && (
          <button type="button" className="button secondary small ticket-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            <MessageCircle size={18} aria-hidden="true" /> {messages.length ? `Verlauf (${messages.length})` : "Antworten"}
            <ChevronDown size={16} aria-hidden="true" className={open ? "flip" : ""} />
          </button>
        )}
      </div>
      {open && (
        <div className="ticket-staff-body">
          <Bubbles messages={messages} mine={false} />
          <label className="field">
            <span className="small-print">Antwort an die Person (keine internen Notizen)</span>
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
  if (item.context?.kurs) return kursName(item.context.kurs);
  return (item.blockTitle ?? item.blockId ?? "Aufgabe") + (item.level ? ` · Stufe ${LEVEL_LABELS[item.level]}` : "");
}

function kindLabel(item: MyReport, kid: boolean): string {
  // Aufgaben-Meldung: Bereich und Urteil wie gemeldet („Tipp · hilft mir nicht“); ältere Meldungen ohne Urteil: nur der Bereich
  if (item.context?.kurs) return reportWhat(item.category, item.verdict, item.context.kurs);
  if (item.kind === "report") return kid ? reportWhat(item.category, item.verdict) : "Aufgabe · " + reportWhat(item.category, item.verdict);
  return item.kind === "suggestion" ? "Vorschlag" : "App-Feedback";
}

type KindFilter = "all" | ReportKind;
const KIND_FILTERS: readonly { id: KindFilter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "feedback", label: "App-Feedback" },
  { id: "suggestion", label: "Vorschläge" },
  { id: "report", label: "Meldungen" },
];

/** Ausgang: oben „Feedback zur App“ und (Lehrkräfte) „Aufgabentyp vorschlagen“, darunter alles, was die Person bisher geschickt hat */
export function MyFeedbackPage({ user }: { user: User }) {
  const [items, setItems] = useState<MyReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"feedback" | "suggest" | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try { setItems((await api.myReports()).reports); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const kid = user.role === "student";
  const closeDialog = () => { setDialog(null); void load(); notify(); };
  const actions = (
    <div className="ticket-actions">
      <button type="button" className="button primary" onClick={() => setDialog("feedback")}><MessageSquare size={18} aria-hidden="true" /> Feedback zur App</button>
      {!kid && <button type="button" className="button secondary" onClick={() => setDialog("suggest")}><Lightbulb size={18} aria-hidden="true" /> Aufgabentyp vorschlagen</button>}
    </div>
  );
  // Aufbau wie das Postfach der Verwaltung (links nach Stand gruppiert, rechts der Eintrag), für Kinder und Lehrkräfte
  const content = (
    <>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!items && !error && <Loading />}
      {items && items.length === 0 && (
        <Empty icon={<MessageSquare size={28} />} title="Noch nichts geschickt." text={kid ? "Schreib uns, was nicht stimmt oder was dir fehlt. Antworten stehen danach hier." : "Schreib uns, was nicht stimmt, was dir fehlt oder welchen Aufgabentyp du dir wünschst. Antworten stehen danach hier."} />
      )}
      {items && items.length > 0 && <MyPostfach items={items} kid={kid} onList={setItems} />}
      {dialog === "feedback" && <FeedbackDialog role={user.role} onClose={closeDialog} />}
      {dialog === "suggest" && <SuggestDialog onClose={closeDialog} />}
    </>
  );
  if (kid) {
    return (
      <main className="page kid-page my-feedback-kid">
        <div className="my-kid-head">
          <h1 className="ticket-title">{BEGRIFF.meineNachrichten}</h1>
          {actions}
        </div>
        <p className="muted small-print ticket-hint">Hier siehst du, was aus deinen Meldungen geworden ist, und was deine Lehrkraft dazu geschrieben hat. Etwas an einer einzelnen Aufgabe meldest du direkt in der Aufgabe über „Aufgabe melden“{profil.kursMelden && <>, etwas in einem Kurs oder Spiel oben im Menü über „Fehler melden“</>}.</p>
        {content}
      </main>
    );
  }
  return (
    <main className="page teacher-page">
      <PageHead title={BEGRIFF.meineNachrichten} actions={actions} />
      <p className="muted small-print ticket-hint">Was aus deinem Feedback, deinen Vorschlägen und Meldungen geworden ist. Etwas an einer einzelnen Aufgabe meldest du direkt in der Aufgabe über „Aufgabe melden“{profil.kursMelden && <>, etwas in einem Kurs oder Spiel oben im Menü über „Fehler melden“</>}.</p>
      {content}
    </main>
  );
}

type MyGroup = "fuer-dich" | "offen" | "fertig";
const MY_GROUPS: readonly { id: MyGroup; title: string; text: string }[] = [
  { id: "fuer-dich", title: "Für dich", text: "Neue Antwort oder du sollst noch einmal testen." },
  { id: "offen", title: "Offen", text: "Angekommen oder in Bearbeitung." },
  { id: "fertig", title: "Abgeschlossen", text: "Erledigt oder nicht geändert." },
];
const myGroupOf = (item: MyReport): MyGroup =>
  item.unread || item.retestPending ? "fuer-dich" : item.status === "neu" || item.status === "in_bearbeitung" ? "offen" : "fertig";
const myActivity = (item: MyReport) => Date.parse(item.messages.at(-1)?.createdAt ?? item.createdAt) || 0;

/** Eigene Einträge (Kind oder Lehrkraft): Liste und Detail nebeneinander (schmal: erst die Liste, dann der Eintrag mit Zurück) */
function MyPostfach({ items, kid, onList }: { items: MyReport[]; kid: boolean; onList: (list: MyReport[]) => void }) {
  const wide = useWide();
  const [query, setQuery] = useState("");
  const [art, setArt] = useState<KindFilter>("all");
  const [folded, setFolded] = useState<ReadonlySet<MyGroup>>(() => new Set<MyGroup>(["fertig"]));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const present = KIND_FILTERS.filter((entry) => entry.id !== "all" && items.some((item) => item.kind === entry.id));
  const searching = query.trim() !== "" || art !== "all";
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const map = new Map<MyGroup, MyReport[]>(MY_GROUPS.map((group) => [group.id, []]));
    for (const item of items) {
      if (art !== "all" && item.kind !== art) continue;
      if (needle && ![titleOf(item), kindLabel(item, kid), item.comment, ...item.messages.map((m) => m.text ?? "")].join(" ").toLowerCase().includes(needle)) continue;
      map.get(myGroupOf(item))!.push(item);
    }
    for (const list of map.values()) list.sort((a, b) => myActivity(b) - myActivity(a));
    return map;
  }, [items, query, art]);
  const shut = (group: MyGroup) => !searching && folded.has(group);
  const visible = MY_GROUPS.flatMap((group) => (shut(group.id) ? [] : groups.get(group.id) ?? []));
  const selected = items.find((item) => item.id === selectedId) ?? null;
  useEffect(() => { if (wide && !selected && visible.length > 0) setSelectedId(visible[0].id); }, [wide, selected, visible]);
  const toggle = (group: MyGroup) => setFolded((prev) => { const next = new Set(prev); if (next.has(group)) next.delete(group); else next.add(group); return next; });
  const open = (id: string) => { if (!wide) window.scrollTo(0, 0); setSelectedId(id); };

  return (
    <div className="pf my-pf" data-view={selected && !wide ? "detail" : "list"}>
      {(wide || !selected) && (
        <section className="listpane" aria-label="Meine Einträge">
          <div className="filters">
            <div className="searchrow">
              <label className="searchbox">
                <Search size={18} aria-hidden="true" />
                <input type="search" value={query} placeholder="Suchen" aria-label="Eigene Einträge durchsuchen" onChange={(event) => setQuery(event.target.value)} />
              </label>
              {present.length > 1 && (
                <span className="pf-filter">
                  <Select<KindFilter> aria-label="Art" highlight={art !== "all"} value={art} onChange={setArt}
                    options={[KIND_FILTERS[0], ...present].map((entry) => ({ value: entry.id, label: entry.id === "all" ? "Alle Arten" : entry.label }))} />
                </span>
              )}
            </div>
          </div>
          <div className="rows">
            {searching && visible.length === 0 && <p className="pf-empty">Nichts für diese Suche.</p>}
            <p className="sortnote">Sortiert nach letzter Aktivität</p>
            {MY_GROUPS.map((group) => {
              const list = groups.get(group.id) ?? [];
              if (list.length === 0) return null;
              const closed = shut(group.id);
              return (
                <section key={group.id} className={"group g-" + group.id} aria-label={group.title}>
                  <button type="button" className="ghead fold" aria-expanded={!closed} onClick={() => toggle(group.id)} disabled={searching}>
                    <span className="gt">{group.title}</span><span className="count">{list.length}</span>
                    <span className="gx">{group.text}</span>
                    <ChevronDown size={18} aria-hidden="true" className={closed ? "" : "flip"} />
                  </button>
                  {!closed && (
                    <ul>
                      {list.map((item) => (
                        <li key={item.id}>
                          <button type="button" className="pf-row" aria-current={item.id === selectedId ? "true" : undefined} onClick={() => open(item.id)}>
                            <span className="l1"><span className="ttl">{titleOf(item)}</span><span className="when">{stampDay(item.createdAt)}</span></span>
                            <span className="l2">{kindLabel(item, kid)}</span>
                            <span className="l3">
                              {item.unread && <span className="pf-tag chg">Neue Antwort</span>}
                              {item.retestPending && <span className="pf-tag chg">Bitte testen</span>}
                              <StatusPill status={item.status} kid={kid} />
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </section>
      )}
      {(wide || !!selected) && (
        <section className="detailpane" aria-label="Auswahl">
          {selected ? (
            <article className="detail" aria-label={titleOf(selected)}>
              <div className="backbar">
                <button type="button" className="ghost" onClick={() => setSelectedId(null)}><ChevronLeft size={20} aria-hidden="true" /> Alle Einträge</button>
              </div>
              <header className="dhead">
                <div className="tt">
                  <h2>{titleOf(selected)}</h2>
                  <p className="dmeta">{kindLabel(selected, kid)} · geschickt {stamp(selected.createdAt)}</p>
                </div>
                <StatusPill status={selected.status} kid={kid} />
              </header>
              <div className="sec ticket-body my-pf-body"><MyItemBody key={selected.id} item={selected} kid={kid} onList={onList} /></div>
            </article>
          ) : <div className="pf-empty">Wähle links einen Eintrag.</div>}
        </section>
      )}
    </div>
  );
}

/** Die eigene Meldung als Report (für die Weichen der App): nur eigene Angaben aus der Momentaufnahme */
function asReport(item: MyReport, kid: boolean): Report {
  return {
    id: item.id, kind: item.kind, createdAt: item.createdAt, status: "neu", adminNote: null, category: item.category, comment: item.comment, verdict: item.verdict,
    blockId: item.blockId, blockTitle: item.blockTitle, level: item.level, taskKey: item.taskKey, stepIndex: item.stepIndex, role: kid ? "student" : "teacher",
    className: null, userName: null, context: item.context, suggestion: null, feedback: null,
  };
}

/** Inhalt einer eigenen Meldung: Text, Aufgabe, Verlauf, „Passt es jetzt?“, Antwortfeld. Sichtbar = gelesen. */
function MyItemBody({ item, kid, onList }: { item: MyReport; kid: boolean; onList: (list: MyReport[]) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trying, setTrying] = useState<Task | null>(null);
  const [tried, setTried] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  useUngespeichert(text.trim() !== "" || (item.retestPending && confirmText.trim() !== ""));
  const [asking, setAsking] = useState(false);
  const [comparing, setComparing] = useState(false);
  const shell = useMemo(() => asReport(item, kid), [item, kid]);
  const hasTask = item.kind === "report" && !!item.context?.task;

  useEffect(() => {
    if (item.unread) void api.markReportSeen(item.id).then(notify).catch(() => undefined);
  }, [item.unread, item.id]);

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
    <>
          {item.comment.trim() && <blockquote className="report-comment">{item.comment}</blockquote>}
          {item.context?.kurs && <KursStelle kurs={item.context.kurs} route={item.context.route} kurz />}
          {hasTask && !comparing && <ReportFocusBlock report={shell} />}
          {item.messages.length === 0 && item.status === "neu" && <p className="muted small-print">Deine Meldung ist angekommen. Sobald jemand antwortet oder sie bearbeitet, steht es hier.</p>}
          <Bubbles messages={item.messages} mine />
          {item.status === "nicht_geaendert" && item.messages.length === 0 && <p className="muted small-print">Es wurde nichts geändert.</p>}
          {hasTask && item.status === "erledigt" && !item.retestPending && <ReportCompareToggle report={shell} onOpenChange={setComparing} />}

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
              {hasTask && <ReportCompareToggle report={shell} onOpenChange={setComparing} />}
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
          {trying && <TryoutDialog task={trying} onClose={() => { setTrying(null); setTried(true); setAsking(true); }} />}
    </>
  );
}
