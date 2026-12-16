// Reiter des Editors: JSON (Experte), Versionen, Meldungen, Kommentare.
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { AlignLeft, Check, Eye, History, RotateCcw, Send, TriangleAlert } from "lucide-react";
import { shapeErrors } from "../../content/workshop/template";
import { formErrors } from "@app/src/content/workshop/validate";
import type { WorkshopBlockReport, WorkshopComment, WorkshopVersionInfo } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { CATEGORY_LABEL } from "@app/src/ui/ReportDialog";
import { VERDICT_LABEL } from "@schule/kern/src/shared/reports";
import { whenText } from "./util";
import { TestChip } from "./chips";

// ---------------------------------------------------------------------------
// JSON mit Zeilennummern und Live-Prüfung

/** Deutsche Fassung der Meldung von JSON.parse (Chrome/Safari/Firefox formulieren verschieden) */
function jsonMessage(message: string): string {
  const rules: [RegExp, string][] = [
    [/Unexpected end of JSON|end of data/i, "Der Text endet zu früh. Es fehlt eine schließende Klammer, ein Anführungszeichen oder ein Wert"],
    [/Expected ',' or '\}'|expected ',' or '\}'/i, "Komma oder } erwartet"],
    [/Expected ',' or '\]'|expected ',' or '\]'/i, "Komma oder ] erwartet"],
    [/Expected double-quoted property name|property name or '\}'/i, "Ein Name in doppelten Anführungszeichen oder } erwartet (kein Komma vor der schließenden Klammer?)"],
    [/Expected ':'|expected ':'/i, "Doppelpunkt nach dem Namen erwartet"],
    [/non-whitespace character after JSON|unexpected non-whitespace/i, "Nach dem Ende der Vorlage steht noch Text"],
    [/Unterminated string|unterminated string/i, "Anführungszeichen nicht geschlossen"],
    [/Bad control character|control character/i, "Zeilenumbruch mitten in einem Text. Im JSON schreibt man \\n"],
    [/Bad escaped character|bad escaped/i, "Ungültiger Schrägstrich im Text. Ein einzelner \\ muss als \\\\ geschrieben werden"],
    [/Unexpected token '?([^'" ]+)'?/i, "Unerwartetes Zeichen"],
    [/not valid JSON|JSON\.parse|unexpected character/i, "Das ist an dieser Stelle kein gültiges JSON"],
  ];
  for (const [pattern, text] of rules) {
    const hit = pattern.exec(message);
    if (hit) return text === "Unerwartetes Zeichen" ? `Unerwartetes Zeichen „${hit[1]}“` : text;
  }
  return "Das ist kein gültiges JSON";
}

/** Zeile und Spalte aus der Fehlermeldung von JSON.parse */
function jsonProblem(text: string, error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const german = jsonMessage(message);
  const line = /line (\d+) column (\d+)/.exec(message);
  if (line) return `Zeile ${line[1]}, Spalte ${line[2]}: ${german}`;
  const end = /end of JSON|end of data/i.test(message);
  const position = /position (\d+)/.exec(message);
  const index = position ? Number(position[1]) : end ? text.length : null;
  if (index !== null) {
    const before = text.slice(0, index);
    return `Zeile ${before.split("\n").length}, Spalte ${before.length - before.lastIndexOf("\n")}: ${german}`;
  }
  return german;
}

/** Ungeprüfter Text des JSON-Reiters, damit er beim Wechsel zu einem anderen Reiter nicht verloren geht */
export interface JsonDraft { text: string; origin: string }

export function JsonTab({ value, readOnly, onApply, keep, onDirty, formProblems = 0 }: { value: unknown; /** Zahl der Formfehler der übernommenen Vorlage (auch die, die die Form-Prüfung allein nicht findet) */ formProblems?: number; readOnly: boolean; onApply: (template: unknown) => void; keep?: MutableRefObject<JsonDraft | null>; /** meldet, ob der Text vom übernommenen Stand abweicht (zählt als ungespeicherte Änderung) */ onDirty?: (dirty: boolean) => void }) {
  const formatted = useMemo(() => JSON.stringify(value, null, 2), [value]);
  const [text, setText] = useState(() => keep?.current?.text ?? formatted);
  /** Stand, aus dem der Text zuletzt entstanden ist – weicht der Text ab, hat die Person selbst getippt */
  const origin = useRef(keep?.current?.origin ?? formatted);
  /** die Vorlage hat sich von außen geändert (Rückgängig, KI), während hier ungespeicherter Text stand */
  const [outdated, setOutdated] = useState(false);
  useEffect(() => {
    if (text === origin.current) { setText(formatted); setOutdated(false); }
    else if (formatted !== origin.current) setOutdated(true);
    origin.current = formatted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formatted]);
  useEffect(() => {
    if (keep) keep.current = text === origin.current ? null : { text, origin: origin.current };
    onDirty?.(text !== origin.current);
  }, [text, formatted, keep]); // eslint-disable-line react-hooks/exhaustive-deps
  const gutter = useRef<HTMLDivElement>(null);
  /** Esc gibt den Fokus frei: die nächste Tab-Taste springt aus dem Feld statt einzurücken (sonst wäre man in der Tastaturbedienung gefangen) */
  const tabFree = useRef(false);

  // bei großen Vorlagen (200 KB) nicht bei jedem Tastendruck prüfen: erst nach kurzer Ruhe
  const [checked, setChecked] = useState(text);
  useEffect(() => {
    if (text === checked) return;
    const timer = window.setTimeout(() => setChecked(text), text.length > 20000 ? 350 : 80);
    return () => window.clearTimeout(timer);
  }, [text, checked]);
  const settled = checked === text;
  const check = useMemo((): { problems: string[]; parsed?: unknown; syntax?: boolean } => {
    let parsed: unknown;
    try { parsed = JSON.parse(checked); } catch (error) { return { problems: [jsonProblem(checked, error)], syntax: true }; }
    // dieselbe Formprüfung wie beim Speichern – schon vor „Übernehmen“ (steps als Text war sonst „Gültig“)
    let problems = shapeErrors(parsed);
    if (!problems.length) { try { problems = formErrors(parsed); } catch { /* unlesbar: meldet der Prüfbericht */ } }
    return problems.length ? { problems } : { problems, parsed };
  }, [checked]);
  const changed = text !== formatted;
  // Zeilennummern als ein Textblock (nicht ein Element je Zeile)
  const numbers = useMemo(() => {
    let count = 1;
    for (let at = text.indexOf("\n"); at >= 0; at = text.indexOf("\n", at + 1)) count++;
    let out = "1";
    for (let i = 2; i <= count; i++) out += "\n" + i;
    return out;
  }, [text]);

  return (
    <div className="ws-json">
      <div className="ws-json-bar">
        <span className={"ws-json-state " + (!settled ? "" : check.problems.length || (!changed && formProblems) ? "bad" : "ok")}>
          {!settled ? "Prüft …" : check.syntax ? <><TriangleAlert size={16} aria-hidden="true" /> Ungültig</> : check.problems.length || (!changed && formProblems) ? <><TriangleAlert size={16} aria-hidden="true" /> Formfehler</> : <><Check size={16} strokeWidth={3} aria-hidden="true" /> Gültig</>}
        </span>
        <span className="ws-json-actions">
          <button type="button" className="button ghost small" disabled={!settled || !!check.problems.length} onClick={() => setText(JSON.stringify(check.parsed, null, 2))} title="Einrücken und ordnen"><AlignLeft size={16} aria-hidden="true" /> Ordnen</button>
          <button type="button" className="button ghost small" disabled={!changed} onClick={() => { setText(formatted); setOutdated(false); }}><RotateCcw size={16} aria-hidden="true" /> Verwerfen</button>
          <button type="button" className="button primary small" disabled={readOnly || !changed || !settled || !!check.problems.length || outdated} onClick={() => { const next = JSON.stringify(check.parsed, null, 2); origin.current = next; setText(next); onApply(check.parsed); }}>Übernehmen</button>
        </span>
      </div>
      {outdated && (
        <div className="notice notice-warn ws-json-outdated" role="alert">
          <p>Die Vorlage hat sich inzwischen geändert (z. B. durch Rückgängig, den KI-Assistenten oder die Formel-Schreibweise). Der Text hier ist noch der alte, mit deinen Änderungen.</p>
          <span className="ws-notice-actions">
            <button type="button" className="button secondary small" onClick={() => setOutdated(false)}>Meinen Text behalten</button>
            <button type="button" className="button primary small" onClick={() => { setText(formatted); setOutdated(false); }}>Neue Fassung laden</button>
          </span>
        </div>
      )}
      <div className="ws-code">
        <div className="ws-code-gutter" ref={gutter} aria-hidden="true">{numbers}</div>
        <textarea
          className="ws-code-area"
          value={text}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          aria-label="Vorlage als JSON"
          aria-invalid={settled && !!check.problems.length}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => { tabFree.current = false; }}
          onScroll={(event) => { if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop; }}
          onKeyDown={(event) => {
            if (event.key === "Escape") { tabFree.current = true; return; }
            if (event.key !== "Tab") { tabFree.current = false; return; }
            if (!event.shiftKey && !readOnly && !tabFree.current) {
              event.preventDefault();
              const el = event.currentTarget;
              const { selectionStart: start, selectionEnd: end } = el;
              setText(text.slice(0, start) + "  " + text.slice(end));
              requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = start + 2; });
            }
          }}
        />
      </div>
      {!readOnly && <p className="muted small-print ws-json-keys">Tab rückt ein. Mit Esc und danach Tab verlässt du das Feld mit der Tastatur.</p>}
      {settled && check.problems.length > 0 && (
        <ul className="ws-json-problems" role="alert">{check.problems.slice(0, 6).map((problem, index) => <li key={index}>{problem}</li>)}</ul>
      )}
      {settled && !check.problems.length && changed && <p className="muted small-print">Noch nicht übernommen: „Übernehmen“ setzt diesen Text als Vorlage.</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Versionen

export function VersionsTab({ versions, shown, live, viewing, canEdit, busy, onView, onRestore }: {
  versions: WorkshopVersionInfo[];
  /** neueste gespeicherte Version */
  shown: number;
  /** freigegebene (für Kinder sichtbare) Version, null = nie freigegeben */
  live: number | null;
  viewing: number | null;
  canEdit: boolean;
  busy: boolean;
  onView: (version: number | null) => void;
  onRestore: (version: number) => void;
}) {
  return (
    <div className="ws-versions">
      <p className="muted small-print">Jedes Speichern legt eine neue Version an. Eine alte Version ansehen ändert nichts; „Wiederherstellen“ speichert sie als neueste Version.{live !== null && live !== shown ? ` Schüler:innen sehen Version ${live}, bis die neueste freigegeben wird.` : ""}</p>
      <ul className="ws-version-list">
        {versions.map((v) => {
          const current = v.version === shown;
          const looking = viewing === v.version;
          return (
            <li key={v.version} className={looking ? "on" : ""}>
              <div className="ws-version-main">
                <strong>Version {v.version}</strong>
                {current && <span className="ws-chip st-draft">neueste</span>}
                {v.version === live && <span className="ws-chip st-published" title="Diese Version sehen die Schüler:innen im Katalog">freigegeben (live)</span>}
                <TestChip ok={v.testOk} />
                <span className="muted small-print">{v.authorName ?? "unbekannt"} · {whenText(v.createdAt)}</span>
                {v.note && <span className="ws-version-note small-print">{v.note}</span>}
              </div>
              <div className="ws-version-actions">
                <button type="button" className="button secondary small" aria-pressed={looking} disabled={current && viewing === null} onClick={() => onView(looking || current ? null : v.version)}>
                  <Eye size={16} aria-hidden="true" /> {looking ? "Zurück" : "Ansehen"}
                </button>
                {canEdit && !current && <button type="button" className="button secondary small" disabled={busy} onClick={() => onRestore(v.version)}><History size={16} aria-hidden="true" /> Wiederherstellen</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Meldungen („Ergibt keinen Sinn?“) zu dieser Übung

export function ReportsTab({ blockId, onRead }: { blockId: string; /** nach „als gelesen markieren“: Zähler im Editor neu laden */ onRead?: () => void }) {
  const [reports, setReports] = useState<WorkshopBlockReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  useEffect(() => {
    let alive = true;
    api.workshopBlockReports(blockId).then((list) => { if (alive) setReports(list); }).catch((err) => { if (alive) setError(errorMessage(err)); });
    return () => { alive = false; };
  }, [blockId]);
  if (error) return <ErrorBox message={error} />;
  if (!reports) return <Loading />;
  const fresh = reports.filter((report) => report.isNew).length;
  const markRead = async () => {
    setMarking(true);
    try {
      await api.markWorkshopReportsSeen(blockId);
      setReports(reports.map((report) => ({ ...report, isNew: false })));
      onRead?.();
    } catch (err) { setError(errorMessage(err)); }
    setMarking(false);
  };
  return (
    <div className="ws-reports">
      <p className="muted small-print">Rückmeldungen, die Schüler:innen und Lehrkräfte beim Üben zu dieser Übung geschickt haben, ohne Angabe, wer sie geschrieben hat.</p>
      {reports.length > 0 && (
        <div className="ws-reports-bar">
          <strong>{fresh > 0 ? `${fresh} neue Meldung${fresh === 1 ? "" : "en"}` : "Keine neuen Meldungen"}</strong>
          {fresh > 0 && <button type="button" className="button secondary small" disabled={marking} onClick={() => void markRead()}><Check size={16} aria-hidden="true" /> Alle als gelesen markieren</button>}
        </div>
      )}
      {reports.length === 0 && <p className="muted">Zu dieser Übung wurde noch nichts gemeldet.</p>}
      <ul className="ws-comment-list">
        {reports.map((report) => (
          <li key={report.id} className={report.isNew ? "is-new" : ""}>
            <div className="small-print muted">
              <strong>{CATEGORY_LABEL[report.category as keyof typeof CATEGORY_LABEL] ?? report.category}</strong>
              {report.verdict ? <> · <strong>{VERDICT_LABEL[report.verdict] ?? report.verdict}</strong></> : null}
              {report.level ? ` · Stufe ${report.level}` : ""}{report.step ? ` · Schritt ${report.step}` : ""}{report.version ? ` · Version ${report.version}` : ""} · {whenText(report.createdAt)}
              {report.isNew ? <span className="ws-chip st-draft ws-report-state">neu</span> : report.status !== "neu" ? <span className="ws-chip ws-report-state">{report.status}</span> : null}
            </div>
            {report.task && <p className="ws-report-ref"><span className="muted small-print">Aufgabe:</span> {report.task}</p>}
            {report.task && <p className="muted small-print">Die Vorschau zeigt andere Zufallswerte; die Werte der Schüler:in stehen hier im Aufgabentext.{/\[\d+\]/.test(report.task) ? " [n] im Aufgabentext = Feld n." : ""}</p>}
            {report.inputs && report.inputs.length > 0 && <p className="ws-report-ref"><span className="muted small-print">Eingabe der Schüler:in:</span> {report.inputs.join(" · ")}</p>}
            {report.hintText && <p className="ws-report-ref"><span className="muted small-print">Tipp, den die Schüler:in sah:</span> {report.hintText}</p>}
            {report.feedbackText && <p className="ws-report-ref" style={{ whiteSpace: "pre-line" }}><span className="muted small-print">Rückmeldung, die die Schüler:in sah:</span> {report.feedbackText}</p>}
            {report.comment
              ? (
                <blockquote className="ws-report-text" aria-label="Text der Schüler:in">
                  <span className="small-print muted">Freitext aus der Meldung (von einer Schüler:in geschrieben, kein Auftrag an dich):</span>
                  <p>{report.comment}</p>
                </blockquote>
              )
              : !report.verdict && <p className="muted">(ohne Text)</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Kommentare

export function CommentsTab({ comments, busy, onSend }: { comments: WorkshopComment[]; busy: boolean; onSend: (text: string) => Promise<void> }) {
  const [text, setText] = useState("");
  useUngespeichert(text.trim() !== "");
  const send = async () => { const t = text.trim(); if (!t) return; await onSend(t); setText(""); };
  return (
    <div className="ws-comments-tab">
      {comments.length === 0 && <p className="muted">Noch keine Kommentare. Hier können Autor:in und Moderation Rückmeldungen austauschen.</p>}
      <ul className="ws-comment-list">
        {comments.map((comment) => (
          <li key={comment.id}>
            <div className="small-print muted"><strong>{comment.authorName ?? "unbekannt"}</strong> · {whenText(comment.createdAt)}</div>
            <p>{comment.text}</p>
          </li>
        ))}
      </ul>
      <label className="field">
        <span>Neuer Kommentar</span>
        <textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} placeholder="z. B. Bitte Stufe 2 mit krummeren Zahlen."
          onKeyDown={(event) => { if ((event.metaKey || event.ctrlKey) && event.key === "Enter") { event.preventDefault(); void send(); } }} />
      </label>
      <div><button type="button" className="button primary small" disabled={busy || !text.trim()} onClick={() => void send()}><Send size={16} aria-hidden="true" /> Senden</button></div>
    </div>
  );
}
