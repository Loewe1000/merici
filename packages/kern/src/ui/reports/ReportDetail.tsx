// Detail einer Rückmeldung im Postfach (Meldung, Vorschlag, Feedback im selben Aufbau): Kopf mit Befund und Übung, Bearbeitungsstand
// mit dem Stand der meldenden Person daneben (nur lesend), Wortlaut, Damals und heute, Zusammenhang, Verlauf mit Antwortfeld,
// Notiz und unten die Leiste mit den Folgen der Abschluss-Knöpfe.
import { useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, Download, ExternalLink, FileText, ImageIcon, MessageCircle, MoreHorizontal, RotateCcw, StickyNote, ThumbsDown, ThumbsUp, Trash2, TriangleAlert } from "lucide-react";
import { LEVEL_LABELS } from "@app/src/content";
import type { Report, ReporterStatus, ReportStatus } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { href } from "@app/src/ui/router";
import { reportFacts, stepText, suggestionMetaExtra } from "@app/src/ui/reportList.app";
import { FOCUS_SHOWS_TASK, RAW_ID_LABEL, ReportTaskView } from "@app/src/ui/reportTask.app";
import { formatClassName } from "../common";
import { ErrorBoundary } from "../ErrorBoundary";
import { MenuItem, Pop } from "../layout";
import { attachmentUrl, kursWorte, MESSAGE_MAX, VERDICT_LABEL, type ReportAttachment } from "../../shared/reports";
import { mitBasis } from "../../basis";
import { formatBytes } from "../SuggestAttachments";
import { ComparePanel, compareFor } from "./Compare";
import { KursStelle } from "./KursStelle";
import { artOf, exerciseName, isClosed, lastConfirm, pillOf, reporterName, seesText, stageOf, stageSub, titleOf } from "./stage";
import { deviceText, SOURCE_LABEL, stampTime, STATE_TEXT } from "./labels";
import { useUngespeichert } from "../ungespeichert";

/** Bearbeitungsstand als Marke (immer gleiche Farben) */
export function StagePill({ report }: { report: Report }) {
  const pill = pillOf(report);
  return <span className={"pill s-" + pill.tone}>{pill.label}</span>;
}

function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="sec">
      <h3><span>{title}</span>{aside}</h3>
      {children}
    </section>
  );
}

type Fact = [label: string, value: string | null | false | undefined];

/** Anhänge eines Vorschlags: Bilder als Vorschau, PDFs und HEIC als Symbol; Klick auf ein Bild öffnet es in neuem Tab, PDFs und HEIC
 *  lädt der Server immer als Download aus (suggestion-attachments.ts), der Pfeil lädt jede Datei herunter */
function Attachments({ files }: { files: ReportAttachment[] }) {
  return (
    <ul className="report-attachments">
      {files.map((file) => {
        const showable = file.mime.startsWith("image/") && file.mime !== "image/heic";
        return (
          <li key={file.id} className="report-attachment">
            <a className="report-attachment-view" href={mitBasis(attachmentUrl(file.id, file.mime === "image/heic" || file.mime === "application/pdf"))} target="_blank" rel="noopener" title={showable ? `${file.name} öffnen` : `${file.name} herunterladen`}>
              {showable ? <img src={mitBasis(attachmentUrl(file.id))} alt={file.name} loading="lazy" /> : file.mime === "application/pdf" ? <FileText size={34} aria-hidden="true" /> : <ImageIcon size={34} aria-hidden="true" />}
            </a>
            <span className="report-attachment-name" title={file.name}>{file.name}</span>
            <span className="report-attachment-meta">
              <span className="muted">{formatBytes(file.bytes)}</span>
              <a className="icon-button" href={mitBasis(attachmentUrl(file.id, true))} download={file.name} aria-label={`${file.name} herunterladen`} title="Herunterladen"><Download size={16} aria-hidden="true" /></a>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function FactGroup({ title, facts, lines }: { title: string; facts?: readonly Fact[]; lines?: readonly (string | null | false | undefined)[] }) {
  const shown = (facts ?? []).filter((fact): fact is [string, string] => !!fact[1]);
  const text = (lines ?? []).filter((line): line is string => !!line);
  if (shown.length === 0 && text.length === 0) return null;
  return (
    <div className="grp">
      <h4>{title}</h4>
      <dl>
        {shown.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        {text.map((line) => <dd key={line} className="line">{line}</dd>)}
      </dl>
    </div>
  );
}

/** Wer, wo, in welchem Stand: je nach Art der Rückmeldung */
function Context({ report }: { report: Report }) {
  const who: Fact[] = [
    ["Name", report.role ? report.userName ?? "Konto gelöscht" : "ohne Anmeldung"],
    ["Klasse", report.className ? formatClassName(report.className) : null],
    ["Rolle", report.role ? (report.role === "student" ? "Schüler:in" : "Lehrkraft") : null],
  ];
  if (report.kind === "feedback") {
    const f = report.feedback;
    const viewport = f?.viewport ? `${f.viewport.w} × ${f.viewport.h}` : null;
    return (
      <div className="ctx">
        <FactGroup title="Wer" facts={who} />
        <FactGroup title="Wo" facts={[["Seite in der App", f?.route], ["Titel der Seite", f?.pageTitle]]} />
        <FactGroup title="Gerät" facts={[["Fenster", viewport], ["Gerät und Browser", deviceText(f?.userAgent)]]} />
      </div>
    );
  }
  if (report.kind === "suggestion") {
    const inputs = suggestionMetaExtra(report).replace(/^\s*·\s*Eingabe:\s*/, "");
    return (
      <div className="ctx">
        <FactGroup title="Wer" facts={who} />
        <FactGroup title="Beispiel" facts={[["Beispielaufgabe", report.suggestion?.example], ["Von der Seite", report.blockTitle]]} />
        <FactGroup title="Wunsch zur Eingabe" facts={[["Eingabeform", inputs || null]]} />
      </div>
    );
  }
  const context = report.context;
  const state = context ? STATE_TEXT[context.state] : null;
  return (
    <div className="ctx">
      <FactGroup title="Wer" facts={who} />
      <FactGroup
        title="Wo"
        facts={[
          ["Gemeldet über", context ? SOURCE_LABEL[context.source] : null],
          ["Serie", context?.source === "assignment" && context.title && context.title !== report.blockTitle ? context.title : null],
          ["Aufgabe", context?.taskNumber && context.taskCount ? `${context.taskNumber} von ${context.taskCount}` : null],
          ["Adresse", context?.route],
        ]}
      />
      {!context?.kurs && <FactGroup title="Stand beim Melden" lines={reportFacts(report, state)} />}
    </div>
  );
}

type Target = "erledigt" | "nichts" | "arbeit" | "neu";

export function ReportDetail({ report, related, onChanged, onDelete, onSelect, onBack, backLabel }: {
  report: Report;
  /** andere Meldungen zur selben Übung */
  related: readonly Report[];
  onChanged: (report: Report) => void;
  onDelete: () => void;
  onSelect: (id: string) => void;
  /** schmal: zurück zur Liste */
  onBack: () => void;
  backLabel: string;
}) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(report.adminNote ?? "");
  const [text, setText] = useState("");
  useUngespeichert(text.trim() !== "" || (noteOpen && note.trim() !== (report.adminNote ?? "")));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [whole, setWhole] = useState(false);
  const [raw, setRaw] = useState(false);
  const composer = useRef<HTMLTextAreaElement>(null);
  const noteBox = useRef<HTMLTextAreaElement>(null);

  const stage = stageOf(report);
  const closed = isClosed(stage);
  const name = reporterName(report);
  const canReply = report.canReply !== false;
  const suggestion = report.kind === "suggestion";
  const task = report.kind === "report" ? report.context?.task : undefined;
  const compare = compareFor(report);
  const gone = compare?.kind === "gone";
  const confirm = lastConfirm(report);

  async function run(call: () => Promise<Report>, done?: () => void) {
    setBusy(true);
    setError(null);
    try {
      onChanged(await call());
      done?.();
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  /** Stand setzen. Mit Anmeldung über die Antwort an die Person (so zieht deren Stand mit und ein getippter Text geht mit), sonst direkt */
  function move(target: Target) {
    const trimmed = text.trim();
    if (target === "neu" || !canReply) {
      const status: ReportStatus = target === "neu" ? "neu" : suggestion ? (target === "erledigt" ? "umgesetzt" : target === "nichts" ? "abgelehnt" : "geplant") : "erledigt";
      return void run(() => api.updateReport(report.id, { status }), () => setText(""));
    }
    const status: ReporterStatus = target === "erledigt" ? "erledigt" : target === "nichts" ? "nicht_geaendert" : "in_bearbeitung";
    return void run(() => api.replyReport(report.id, { ...(trimmed ? { text: trimmed } : {}), status }), () => setText(""));
  }

  function send() {
    const trimmed = text.trim();
    if (!trimmed) { setError("Schreib eine Antwort."); return; }
    void run(() => api.replyReport(report.id, { text: trimmed }), () => setText(""));
  }

  const saveNote = () => void run(() => api.updateReport(report.id, { adminNote: note.trim() || null }), () => setNoteOpen(false));
  const openNote = () => { setNoteOpen(true); setTimeout(() => { noteBox.current?.scrollIntoView({ block: "center", behavior: "smooth" }); noteBox.current?.focus(); }, 30); };
  const toComposer = () => { const box = composer.current; if (!box) return; box.scrollIntoView({ block: "center", behavior: "smooth" }); box.focus({ preventScroll: true }); };

  // ---- Kopf
  const level = report.level ? `Stufe ${LEVEL_LABELS[report.level]}` : null;
  const step = stepText(report);
  const meta = report.kind === "report"
    ? <><span className="ml">{report.context?.kurs ? artOf(report) : "Übung"} <b>{exerciseName(report)}</b></span>{(level || step) && <span className="ml nw">{[level, step].filter(Boolean).join(" · ")}</span>}</>
    : report.kind === "feedback"
    ? <>App-Feedback · {artOf(report)}</>
    : <>Vorschlag{report.blockTitle ? <> · von der Seite <b>{report.blockTitle}</b></> : null}</>;

  // ---- Wortlaut
  const comment = report.comment.trim();
  const wording = report.kind === "report" ? `${name} schreibt` : report.kind === "suggestion" ? "Vorschlag im Wortlaut" : "Hinweis im Wortlaut";
  const sees = seesText(report);

  // ---- Knöpfe: jeder nennt seine Folge selbst
  const buttons: ReactNode[] = [];
  let summary: ReactNode = null;
  const retest = report.kind === "report" && !!report.blockId && canReply;
  const button = (key: Target, label: string, primary = false, title?: string, icon?: ReactNode, sub?: string) => (
    <button key={key} type="button" className={"btn" + (primary ? " primary" : "")} disabled={busy} title={title} onClick={() => move(key)}>
      {icon}<span className="btxt"><span className="bl">{label}</span>{sub && <span className="bs">{sub}</span>}</span>
    </button>
  );
  if (!closed) {
    if (suggestion) {
      if (stage === "neu") buttons.push(button("arbeit", "Geplant", false, `${name} sieht „In Bearbeitung“`));
      buttons.push(button("nichts", "Abgelehnt", false, canReply ? `${name} sieht „Nicht geändert“` : undefined));
      buttons.push(button("erledigt", "Umgesetzt", true, canReply ? `${name} sieht „Erledigt“` : undefined, <Check size={18} aria-hidden="true" />));
    } else {
      if (canReply && stage === "neu") buttons.push(button("arbeit", "Zwischenstand", false, `${name} sieht „In Bearbeitung“, die Meldung bleibt offen`));
      if (canReply) buttons.push(button("nichts", "Unverändert lassen", false, `${name} sieht „Nicht geändert“`));
      buttons.push(button("erledigt", "Erledigt", true, retest ? `${name} wird gebeten, die Aufgabe noch einmal zu testen` : undefined, <Check size={18} aria-hidden="true" />, retest ? "Kind testet erneut" : undefined));
    }
  } else {
    summary = confirm?.ok === true ? <><b>{name}:</b> Passt jetzt.</> : <><b>{pillOf(report).label}.</b> {stage === "wartet" ? `${name} soll noch einmal testen.` : ""}</>;
    buttons.push(<button key="r" type="button" className="btn" disabled={busy} onClick={() => move("neu")}><RotateCcw size={18} aria-hidden="true" /> Wieder öffnen</button>);
  }

  return (
    <article className="detail" aria-label={titleOf(report)}>
      <div className="backbar">
        <button type="button" className="ghost" onClick={onBack}><ChevronLeft size={20} aria-hidden="true" /> {backLabel}</button>
        <span className="kindname">{report.kind === "report" ? "Meldung" : report.kind === "suggestion" ? "Vorschlag" : "App-Feedback"}</span>
      </div>

      <header className="dhead">
        <div className="tt">
          <h2>{titleOf(report)}</h2>
          <p className="dmeta">{meta}</p>
          <p className="dwhen">{report.kind === "report" ? "Gemeldet" : "Eingereicht"} {stampTime(report.createdAt)}</p>
        </div>
        <div className="pf-toolbar" role="toolbar" aria-label="Aktionen">
          <button type="button" className="ghost" disabled={!canReply} title={canReply ? undefined : "Ohne Anmeldung gemeldet: keine Antwort möglich"} aria-label="Antworten" onClick={toComposer}><MessageCircle size={18} aria-hidden="true" /><span className="lbl">Antworten</span></button>
          <button type="button" className="ghost" aria-label={report.adminNote ? "Notiz ändern" : "Notiz"} onClick={openNote}><StickyNote size={18} aria-hidden="true" /><span className="lbl">{report.adminNote ? "Notiz ändern" : "Notiz"}</span></button>
          {report.kind === "report" && report.blockId && (gone
            ? <button type="button" className="ghost" disabled title="Diese Übung gibt es nicht mehr" aria-label="Übung öffnen"><ExternalLink size={18} aria-hidden="true" /><span className="lbl">Übung öffnen</span></button>
            : <a className="ghost" href={href.block(report.blockId)} aria-label="Übung öffnen"><ExternalLink size={18} aria-hidden="true" /><span className="lbl">Übung öffnen</span></a>)}
          <Pop label="Mehr" className="report-more" button={<><MoreHorizontal size={18} aria-hidden="true" /><span className="lbl">Mehr</span></>}>
            {(close) => (
              <>
                {report.kind === "report" && report.context && <MenuItem icon={<TriangleAlert size={18} aria-hidden="true" />} label={raw ? "Rohdaten ausblenden" : "Rohdaten ansehen"} onClick={() => { close(); setRaw(!raw); }} />}
                <MenuItem icon={<Trash2 size={18} aria-hidden="true" />} label="Löschen" danger onClick={() => { close(); onDelete(); }} />
              </>
            )}
          </Pop>
        </div>
      </header>

      <div className="statusstrip">
        <div className="sbox">
          <p className="k">Bearbeitung</p>
          <p className="v"><StagePill report={report} /></p>
          <p className="sub">{stageSub(report)}</p>
        </div>
        <div className="sbox">
          <p className="k">{canReply ? `${name} sieht` : "Meldende Person"}</p>
          {canReply
            ? <><p className="v"><span className="t">„{sees.text}“</span></p>{sees.sub && <p className="sub">{sees.sub}</p>}</>
            : <><p className="v"><span className="t">Ohne Anmeldung gemeldet</span></p><p className="sub">Niemand wird benachrichtigt, eine Antwort ist nicht möglich.</p></>}
        </div>
      </div>

      {stage === "passt-nicht" && (
        <div className="banner warn" role="note">
          <ThumbsDown size={18} aria-hidden="true" />
          <div><b>{name} hat getestet: Passt noch nicht.</b>{confirm?.text ? <> „{confirm.text}“</> : null}</div>
        </div>
      )}

      <Section title={wording}>
        {comment
          ? <blockquote className="quote">{report.comment}</blockquote>
          : report.kind === "report"
          ? <p className="quote none">Kein Text.{report.verdict ? ` ${name} hat nur „${report.context?.kurs ? kursWorte(report.context.kurs.art, report.category, report.verdict).urteil : VERDICT_LABEL[report.verdict]}“ angetippt.` : ""}</p>
          : <p className="quote none">Kein Text.</p>}
      </Section>

      {report.kind === "suggestion" && (report.attachments?.length ?? 0) > 0 && (
        <Section title={report.attachments!.length === 1 ? "Datei" : `Dateien (${report.attachments!.length})`}>
          <Attachments files={report.attachments!} />
        </Section>
      )}

      {report.context?.kurs && <Section title="Gemeldete Stelle"><KursStelle kurs={report.context.kurs} route={report.context.route} /></Section>}

      {report.kind === "report" && !report.context?.kurs && (
        <Section title="Damals und heute">
          {report.context
            ? (
              <>
                <ErrorBoundary where="rueckmeldung-postfach" fallback={() => <p className="calm-note">Der Vergleich lässt sich nicht anzeigen.</p>}>
                  <ComparePanel report={report} />
                </ErrorBoundary>
                {task && !FOCUS_SHOWS_TASK(report) && (
                  <>
                    <button type="button" className="btn fullbtn" aria-expanded={whole} onClick={() => setWhole(!whole)}>{whole ? "Ganze Aufgabe ausblenden" : "Ganze Aufgabe ansehen"}</button>
                    {whole && (
                      <div className="wholebox">
                        <p className="kick">Ganze Aufgabe, Fassung vom {stampTime(report.createdAt)}</p>
                        <ReportTaskView report={report} />
                      </div>
                    )}
                  </>
                )}
              </>
            )
            : <p className="calm-note">Zu dieser Meldung wurde keine Aufgabe gespeichert.</p>}
        </Section>
      )}

      <Section title="Zusammenhang">
        <Context report={report} />
        {related.length > 0 && (
          <div className="related">
            <span>{report.context?.kurs ? "Auch gemeldet zu diesem Level:" : "Auch gemeldet zu dieser Übung:"}</span>
            {related.slice(0, 6).map((item) => <button key={item.id} type="button" onClick={() => onSelect(item.id)}><span className="rt">{titleOf(item)}</span><span className="rs"><i className={"dot s-" + pillOf(item).tone} aria-hidden="true" />{pillOf(item).label}</span></button>)}
          </div>
        )}
      </Section>

      {(report.adminNote || noteOpen) && (
        <Section title="Interne Notiz">
          {noteOpen
            ? (
              <div className="notebox">
                <label className="field-label" htmlFor={"note-" + report.id}>Notiz (nur für Admins, die Person sieht sie nicht)</label>
                <textarea id={"note-" + report.id} ref={noteBox} value={note} maxLength={1000} rows={3} onChange={(event) => setNote(event.target.value)} />
                <div className="right">
                  <button type="button" className="btn" onClick={() => { setNote(report.adminNote ?? ""); setNoteOpen(false); }}>Abbrechen</button>
                  <button type="button" className="btn primary" disabled={busy} onClick={saveNote}>Notiz speichern</button>
                </div>
              </div>
            )
            : <div className="notebox"><h4><StickyNote size={16} aria-hidden="true" /> Nur für Admins</h4><p>{report.adminNote}</p></div>}
        </Section>
      )}

      <Section title="Verlauf">
        <ol className="timeline">
          <li><p className="ev"><b>{report.kind === "report" ? "Gemeldet" : "Eingegangen"}</b>{report.role ? ` von ${report.userName ?? "gelöschtem Konto"}` : " ohne Anmeldung"} · {stampTime(report.createdAt)}</p></li>
          {(report.messages ?? []).map((message) => (
            <li key={message.id}>
              {message.kind === "confirm"
                ? (
                  <div className={"bubble kid " + (message.ok ? "yes" : "no")}>
                    <p className="by">{message.authorName ?? name} · {stampTime(message.createdAt)}</p>
                    <p className="verd">{message.ok ? <ThumbsUp size={16} aria-hidden="true" /> : <ThumbsDown size={16} aria-hidden="true" />} {message.ok ? "Passt jetzt." : "Passt noch nicht."}</p>
                    {message.text && <p>{message.text}</p>}
                  </div>
                )
                : (
                  <div className={"bubble " + (message.side === "staff" ? "teacher" : "kid")}>
                    <p className="by">{message.authorName ?? (message.side === "staff" ? "Lehrkraft" : name)} · {stampTime(message.createdAt)}</p>
                    <p>{message.text}</p>
                  </div>
                )}
            </li>
          ))}
        </ol>
        {canReply
          ? (
            <div className="composer">
              <label htmlFor={"reply-" + report.id}>Antwort an {name} <span>(sichtbar für {name}, keine internen Notizen)</span></label>
              <textarea id={"reply-" + report.id} ref={composer} value={text} maxLength={MESSAGE_MAX} rows={3} placeholder="Kurz und freundlich …" onChange={(event) => setText(event.target.value)} />
              <div className="right"><button type="button" className="btn" disabled={busy || !text.trim()} onClick={send}><MessageCircle size={18} aria-hidden="true" /> Antwort senden</button></div>
            </div>
          )
          : <p className="pf-notice">Ohne Anmeldung gemeldet. Eine Antwort ist nicht möglich.</p>}
        {error && <p className="report-problem" role="alert">{error}</p>}
      </Section>

      {raw && report.kind === "report" && (
        <Section title="Rohdaten">
          <p className="small-print muted">{RAW_ID_LABEL} {report.blockId ?? "–"} · Schlüssel {report.taskKey ?? "–"} · Adresse {report.context?.route || "–"}</p>
          <pre className="rawdata">{JSON.stringify(report.context, null, 1)}</pre>
        </Section>
      )}

      <div className="actions">
        <div className="consq">{summary}</div>
        <div className="btns">{buttons}</div>
      </div>
    </article>
  );
}
