// KI-Chat der Werkstatt: Lehrkraft und KI arbeiten an der Vorlage im Editor. Die KI ändert die Vorlage über Werkzeuge und
// prüft sie selbst (server/workshop-chat.ts); „Übernehmen“ gibt den Vorschlag an den Editor, nichts passiert ohne diesen Klick.
// Ein noch offener Vorschlag ist die Grundlage der nächsten Bitte („mach noch …“ baut darauf auf).
// Der Verlauf liegt je Übung im Browser (localStorage), nicht auf dem Server. An die KI gehen nur Vorlage, Prüfbericht und Nachrichten.
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Send, Sparkles, Square, Trash2, X } from "lucide-react";
import type { AiUsageInfo, WorkshopChatEvent, WorkshopTestReport } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { describeChanges } from "./diff";
import "./ai.css";
import { profil } from "@schule/kern/src/shared/profil";

interface Proposal {
  template: unknown;
  /** nur Ergebnis und Meldungen (ohne Beispielaufgaben, spart Platz im Browser) */
  check: { ok: boolean; errors: number; warnings: number; first: string[] } | null;
  state: "open" | "applied" | "discarded";
}
interface ChatEntry { role: "user" | "assistant"; content: string; proposal?: Proposal; /** was die KI getan hat */ steps?: string[] }

const MAX_ENTRIES = 40;
// Der Schlüssel enthält die Person: auf einem gemeinsam genutzten Rechner sieht niemand den Verlauf einer anderen Lehrkraft
const keyOf = (storageKey?: string, userId?: string) => `${profil.storage.dash}-ws-chat:${userId ?? "?"}:${storageKey ?? "neu"}`;
/** früherer Schlüssel ohne Person – wird beim Laden entfernt */
const oldKeyOf = (storageKey?: string) => `${profil.storage.dash}-ws-chat:${storageKey ?? "neu"}`;

function load(storageKey?: string, userId?: string): ChatEntry[] {
  try {
    localStorage.removeItem(oldKeyOf(storageKey));
    const parsed = JSON.parse(localStorage.getItem(keyOf(storageKey, userId)) ?? "[]") as ChatEntry[];
    return Array.isArray(parsed) ? parsed.filter((e) => (e.role === "user" || e.role === "assistant") && typeof e.content === "string") : [];
  } catch { return []; }
}
/** Nur die letzten Vorschläge behalten ihre Vorlage (bis 200 KB je Vorschlag); ältere bleiben als Text im Verlauf */
const KEEP_TEMPLATES = 3;
function slim(entries: ChatEntry[], keep: number): ChatEntry[] {
  let seen = 0;
  const out = entries.slice(-MAX_ENTRIES);
  for (let i = out.length - 1; i >= 0; i--) {
    const proposal = out[i].proposal;
    if (!proposal || proposal.template == null) continue;
    if (++seen > keep) out[i] = { ...out[i], proposal: { ...proposal, template: null, state: proposal.state === "open" ? "discarded" : proposal.state } };
  }
  return out;
}
/** Gesamtgrenze über alle Übungen einer Person (Zeichen): darüber werden die ältesten Verläufe gelöscht */
const TOTAL_LIMIT = 1_500_000;
const indexKey = (userId?: string) => `${profil.storage.dash}-ws-chat-index:${userId ?? "?"}`;
function readIndex(userId?: string): Record<string, number> {
  try { const raw = JSON.parse(localStorage.getItem(indexKey(userId)) ?? "{}"); return raw && typeof raw === "object" ? raw as Record<string, number> : {}; } catch { return {}; }
}
function writeIndex(userId: string | undefined, index: Record<string, number>) {
  try { localStorage.setItem(indexKey(userId), JSON.stringify(index)); } catch { /* egal */ }
}
/** Verlauf einer Übung entfernen (z. B. nach dem Löschen der Übung) */
export function clearWorkshopChat(userId: string | undefined, storageKey: string) {
  try { localStorage.removeItem(keyOf(storageKey, userId)); } catch { /* egal */ }
  const index = readIndex(userId);
  delete index[storageKey];
  writeIndex(userId, index);
}
/** Ältere Verläufe löschen, bis alle zusammen unter der Grenze liegen (der gerade geschriebene bleibt) */
function enforceTotal(userId: string | undefined, current: string | undefined) {
  try {
    const index = readIndex(userId);
    const size = (id: string) => (localStorage.getItem(keyOf(id, userId)) ?? "").length;
    let total = Object.keys(index).reduce((sum, id) => sum + size(id), 0);
    const oldest = Object.keys(index).filter((id) => id !== (current ?? "neu")).sort((x, y) => index[x] - index[y]);
    for (const id of oldest) {
      if (total <= TOTAL_LIMIT) break;
      total -= size(id);
      localStorage.removeItem(keyOf(id, userId));
      delete index[id];
    }
    writeIndex(userId, index);
  } catch { /* egal */ }
}
function save(storageKey: string | undefined, userId: string | undefined, entries: ChatEntry[]) {
  if (!entries.length) { clearWorkshopChat(userId, storageKey ?? "neu"); return; }
  // passt es nicht in den Speicher, mit weniger Vorlagen noch einmal versuchen
  for (const keep of [KEEP_TEMPLATES, 1, 0]) {
    try {
      localStorage.setItem(keyOf(storageKey, userId), JSON.stringify(slim(entries, keep)));
      writeIndex(userId, { ...readIndex(userId), [storageKey ?? "neu"]: Date.now() });
      enforceTotal(userId, storageKey);
      return;
    } catch { /* nächster Versuch */ }
  }
}

const summarize = (report: WorkshopTestReport | null): Proposal["check"] => report ? {
  ok: report.ok,
  errors: report.issues.filter((i) => i.level === "error").length,
  warnings: report.issues.filter((i) => i.level === "warning").length,
  first: report.issues.filter((i) => i.level === "error").slice(0, 3).map((i) => (i.where ? `${i.where}: ` : "") + i.message),
} : null;

const fmt = (n: number) => n.toLocaleString("de-DE");

/** Was die KI gerade tut (Live-Ansicht während der Anfrage) */
interface Live { round: number; text: string; steps: string[]; status: string; tool: { name: string; chars: number } | null }
const LIVE_START: Live = { round: 0, text: "", steps: [], status: "Schickt die Bitte an die KI …", tool: null };
const TOOL_LABEL: Record<string, string> = { vorlage_aendern: "Schreibt Änderungen an der Vorlage", vorlage_ersetzen: "Schreibt die Vorlage neu", typen_nachschlagen: "Schlägt im Format nach" };

function nextLive(live: Live, event: WorkshopChatEvent): Live {
  switch (event.t) {
    case "round": return { ...live, round: event.n, text: "", tool: null, status: event.n === 1 ? "Die KI denkt nach …" : "Die KI arbeitet weiter …" };
    case "text": return { ...live, text: (live.text + event.delta).slice(-4000), status: "Die KI schreibt …" };
    case "tool": return { ...live, tool: { name: event.name, chars: event.chars }, status: TOOL_LABEL[event.name] ?? "Die KI arbeitet …" };
    case "step": return { ...live, steps: [...live.steps, event.text], tool: null };
    case "status": return { ...live, status: event.text, tool: null };
    default: return live;
  }
}
const monthLabel = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleString("de-DE", { month: "long", timeZone: "UTC" });

export function UsageLine({ usage, what = "chat" }: { usage: AiUsageInfo | null; what?: "chat" | "image" }) {
  if (!usage) return null;
  const used = what === "chat" ? usage.chatTokens : usage.images;
  const limit = what === "chat" ? usage.chatTokenLimit : usage.imageLimit;
  const share = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const month = monthLabel(usage.month);
  // Lehrkräfte denken nicht in Tokens: Anteil des Kontingents; die genauen Zahlen stehen im Tooltip
  const text = what === "chat"
    ? limit === null ? `KI-Nutzung ${month}: ohne Begrenzung`
      : limit === 0 ? `KI-Kontingent ${month}: für dich gesperrt`
        : used >= limit ? `KI-Kontingent ${month}: aufgebraucht`
          : `KI-Kontingent ${month}: ${used > 0 && share < 1 ? "unter 1" : share} % genutzt`
    : `Bilder ${month}: ${used}${limit !== null ? ` von ${limit}` : ""}`;
  const detail = what === "chat" ? `${fmt(used)}${limit !== null ? ` von ${fmt(limit)}` : ""} Tokens im ${month}` : `${used}${limit !== null ? ` von ${limit}` : ""} Bildern im ${month}`;
  return (
    <div className={"ai-usage" + (limit !== null && used >= limit ? " full" : share >= 80 ? " high" : "")} title={`Dein KI-Kontingent in diesem Monat: ${detail}`}>
      <span>{text}</span>
      {limit !== null && limit > 0 && <span className="ai-usage-bar" aria-hidden="true"><i style={{ width: `${share}%` }} /></span>}
    </div>
  );
}

export function WorkshopChat({ template, report, onApply, storageKey, userId }: {
  template: unknown;
  report: WorkshopTestReport | null;
  onApply: (template: unknown) => void;
  /** z. B. Block-ID: trennt den Verlauf je Übung */
  storageKey?: string;
  /** Person, der der Verlauf gehört (gehört in den Speicherschlüssel) */
  userId?: string;
}) {
  const [entries, setEntries] = useState<ChatEntry[]>(() => load(storageKey, userId));
  const [text, setText] = useState("");
  useUngespeichert(text.trim() !== "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aborted, setAborted] = useState(false);
  const [usage, setUsage] = useState<AiUsageInfo | null>(null);
  const [live, setLive] = useState<Live>(LIVE_START);
  const run = useRef(0);
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => { setEntries(load(storageKey, userId)); }, [storageKey, userId]);
  useEffect(() => { api.workshopAiUsage().then(setUsage).catch(() => undefined); }, []);
  // beim Verlassen des Reiters läuft keine Anfrage weiter
  useEffect(() => () => request.current?.abort(), []);
  const update = useCallback((next: ChatEntry[]) => { setEntries(next); save(storageKey, userId, next); }, [storageKey, userId]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [entries, busy, live]);

  const hasErrors = !!report && report.issues.some((i) => i.level === "error");

  async function send(message: string) {
    const content = message.trim();
    if (!content || busy) return;
    const next: ChatEntry[] = [...entries, { role: "user", content }];
    update(next);
    setText("");
    setError(null);
    setAborted(false);
    setBusy(true);
    const mine = ++run.current;
    const controller = new AbortController();
    request.current = controller;
    try {
      // offener Vorschlag = Arbeitsstand der KI; sonst die Vorlage im Editor mit ihrem Prüfbericht
      const open = [...entries].reverse().find((e) => e.proposal)?.proposal;
      const base = open?.state === "open" && open.template != null ? open.template : template;
      setLive(LIVE_START);
      const response = await api.workshopChatStream({
        messages: next.map((e) => ({ role: e.role, content: e.content })),
        template: base ?? undefined,
        report: base === template && report ? { ...report, samples: [] } : null,
      }, (event) => { if (mine === run.current) setLive((current) => nextLive(current, event)); }, controller.signal);
      if (mine !== run.current) return; // abgebrochen
      setUsage(response.usage);
      update([...next, {
        role: "assistant", content: response.reply,
        ...(response.steps?.length ? { steps: response.steps } : {}),
        ...(response.template ? { proposal: { template: response.template, check: summarize(response.report), state: "open" as const } } : {}),
      }]);
    } catch (err) {
      if (mine === run.current && !controller.signal.aborted) { setError(errorMessage(err)); api.workshopAiUsage().then(setUsage).catch(() => undefined); }
    } finally {
      if (mine === run.current) setBusy(false);
    }
  }

  /** Bricht die Anfrage wirklich ab (nicht nur die Anzeige); die Vorlage bleibt unverändert */
  function cancel(notify = false) {
    request.current?.abort();
    request.current = null;
    run.current++;
    setBusy(false);
    if (notify) setAborted(true);
  }

  function decide(index: number, state: "applied" | "discarded") {
    const entry = entries[index];
    if (!entry.proposal) return;
    if (state === "applied" && entry.proposal.template != null) onApply(entry.proposal.template);
    update(entries.map((e, i) => (i === index ? { ...e, proposal: { ...e.proposal!, state } } : e)));
  }

  function startNew() {
    setText("Schreibe eine neue Übung: ");
    window.setTimeout(() => { input.current?.focus(); input.current?.setSelectionRange(999, 999); }, 0);
  }

  const quick: { label: string; run: () => void; show?: boolean }[] = [
    { label: "Neue Übung aus Beschreibung", run: startNew },
    { label: "Mehr Zufall", run: () => void send("Sorge für mehr Abwechslung durch Zufall: mehr verschiedene Zahlen, Kontexte und Namen, ohne die Schwierigkeit zu ändern.") },
    { label: "Typische Fehler ergänzen", run: () => void send("Ergänze typische Fehler als mistakes mit kurzen Rückmeldungen, die die Lösung nicht verraten.") },
    { label: "Lösungsweg ausführlicher", run: () => void send("Schreibe den Lösungsweg (worked) ausführlicher, Zeile für Zeile mit Einheiten.") },
    { label: "Prüffehler beheben", run: () => void send("Bitte behebe die Fehler aus dem letzten Prüfbericht."), show: hasErrors },
  ];

  return (
    <section className="ai-chat" aria-label="KI-Assistent">
      <header className="ai-chat-head">
        <h3><Sparkles size={18} aria-hidden="true" /> KI-Assistent</h3>
        <UsageLine usage={usage} />
        {entries.length > 0 && <button type="button" className="link-button muted" onClick={() => { cancel(); update([]); setError(null); setAborted(false); }}><Trash2 size={16} aria-hidden="true" /> Verlauf löschen</button>}
      </header>

      <div className="ai-chat-log" ref={log} role="log" aria-live="polite">
        {entries.length === 0 && !busy && (
          <p className="muted ai-chat-empty">Beschreibe, was du üben lassen möchtest, oder bitte um eine Änderung an der Vorlage. Die KI schlägt vor, du entscheidest.</p>
        )}
        {entries.map((entry, index) => (
          <div key={index} className={"ai-msg " + entry.role}>
            <div className="ai-bubble">{entry.content}</div>
            {entry.steps && <ul className="ai-steps" aria-label="Was die KI getan hat">{entry.steps.map((step, i) => <li key={i}>{step}</li>)}</ul>}
            {entry.proposal && <ProposalCard proposal={entry.proposal} current={template} onApply={() => decide(index, "applied")} onDiscard={() => decide(index, "discarded")} />}
          </div>
        ))}
        {busy && (
          <div className="ai-msg assistant">
            {/* live: was die KI gerade schreibt und schon erledigt hat */}
            {live.text && <div className="ai-bubble ai-live-text">{live.text}</div>}
            {live.steps.length > 0 && <ul className="ai-steps" aria-label="Schon erledigt">{live.steps.map((step, i) => <li key={i}>{step}</li>)}</ul>}
            <div className="ai-bubble ai-wait" role="status"><span className="spinner" aria-hidden="true" /> {live.status}{live.tool && live.tool.chars > 0 ? ` (${fmt(live.tool.chars)} Zeichen)` : ""}
              <button type="button" className="button secondary small" onClick={() => cancel(true)}><Square size={14} aria-hidden="true" /> Abbrechen</button></div>
          </div>
        )}
      </div>

      {error && <div className="notice notice-error" role="alert"><p>{error}</p></div>}
      {aborted && !busy && <div className="notice notice-info" role="status"><p>Abgebrochen. Die Vorlage ist unverändert. Du kannst die Bitte anders formulieren und noch einmal senden.</p></div>}

      <div className="ai-quick">
        {quick.filter((q) => q.show !== false).map((q) => (
          <button key={q.label} type="button" className="ai-chip" disabled={busy} onClick={q.run}>{q.label}</button>
        ))}
      </div>
      <form className="ai-input" onSubmit={(event) => { event.preventDefault(); void send(text); }}>
        <textarea
          ref={input} value={text} rows={2} maxLength={4000} aria-label="Nachricht an die KI" placeholder="Was soll die KI tun?"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void send(text); } }}
        />
        <button type="submit" className="button primary" disabled={busy || !text.trim()}><Send size={18} aria-hidden="true" /> Senden</button>
      </form>
      <p className="muted small-print ai-privacy">Gesendet werden nur die Vorlage, der Prüfbericht und deine Nachrichten an einen externen KI-Anbieter. Schreibe keine Namen oder Daten von Schüler:innen hinein.</p>
    </section>
  );
}

function ProposalCard({ proposal, current, onApply, onDiscard }: { proposal: Proposal; current: unknown; onApply: () => void; onDiscard: () => void }) {
  const { check } = proposal;
  if (proposal.template == null) {
    return <div className="ai-proposal discarded"><p className="muted small-print">Die Vorlage dieses älteren Vorschlags ist nicht mehr gespeichert (nur die letzten {KEEP_TEMPLATES} bleiben erhalten).</p></div>;
  }
  const changes = describeChanges(current, proposal.template);
  return (
    <div className={"ai-proposal " + proposal.state}>
      <div className={"ai-check " + (check ? (check.ok ? "ok" : "bad") : "")}>
        {check ? (check.ok
          ? <><Check size={16} aria-hidden="true" /> Prüfung bestanden{check.warnings ? `, ${check.warnings} Hinweis${check.warnings === 1 ? "" : "e"}` : ""}</>
          : <><X size={16} aria-hidden="true" /> {check.errors} Fehler in der Prüfung</>) : "Nicht geprüft"}
      </div>
      {check && !check.ok && check.first.length > 0 && <ul className="ai-issues">{check.first.map((m, i) => <li key={i}>{m}</li>)}</ul>}
      <div className="ai-changes">
        <strong>Das ändert sich</strong>
        {changes.length ? <ul>{changes.map((c, i) => <li key={i}>{c}</li>)}</ul> : <p className="muted">Nichts. Der Editor enthält diese Fassung schon.</p>}
      </div>
      {proposal.state === "open" ? (
        <div className="ai-proposal-actions">
          <button type="button" className="button primary small" onClick={onApply}><Check size={18} aria-hidden="true" /> Übernehmen</button>
          <button type="button" className="button secondary small" onClick={onDiscard}>Verwerfen</button>
        </div>
      ) : <p className="muted small-print">{proposal.state === "applied" ? "Übernommen." : "Verworfen."}</p>}
    </div>
  );
}
