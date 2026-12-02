// „Kapitel im Blick“ (UI-Plan P2): Grund als rundes Zeichen (ChapterLine.tsx, Erklärung beim Antippen), Knopf „Ändern“ mit
// Auswahl „Automatisch“ oder ein festes Kapitel (PUT /api/classes/:id/focus-chapter) und „Auch aktiv“ als Chips.
// Gleich in allen Apps: Klassen-Überblick (Karte), Lernstand (Grund und Ändern unter der Kapitelwahl).
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { ChevronRight, ClipboardCheck, Eye, Pencil } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import { focusReasonShort, type ChapterBrief, type ChapterFocus } from "../../shared/chapter-focus";
import { Dialog, ErrorBox } from "../common";
import { ChapterName, chapterText } from "./ChapterName";
import { ChapterLine, ReasonMark, type MarkReason } from "./ChapterLine";
import "./chapter-focus.css";

/** Kapitel im Blick fest wählen (null = automatisch) */
export const saveFocusChapter = (classId: string, chapter: string | null) =>
  apiRequest<{ focusChapter: string | null }>("PUT", `/api/classes/${encodeURIComponent(classId)}/focus-chapter`, { chapter });

/**
 * Stand des Zeichens und Dialog „Ändern“ (nur mit Bearbeitungsrecht und wenn es mehr als eine Wahl gibt). Nach „Übernehmen“
 * zeigt das Zeichen sofort den neuen Stand, bis die Daten neu geladen sind. Der Dialog steht neben der Zeile, nicht darin.
 */
function useFocusChange({ classId, focus, chapters, canEdit, onChanged }: {
  classId: string;
  focus: ChapterFocus | null | undefined;
  chapters: readonly ChapterBrief[];
  canEdit: boolean;
  onChanged: (chapter: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  // gespeichert, aber noch nicht neu geladen: gleich der neue Stand
  const [pending, setPending] = useState<MarkReason | null>(null);
  useEffect(() => { setPending(null); }, [focus?.key, focus?.reason, focus?.due]);
  const reason: MarkReason | null = focus ? (pending ?? focus.reason) : null;
  const due = pending ? null : focus?.due;
  const changeable = !!focus && canEdit && (chapters.length > 1 || focus.reason === "fixed");
  const dialog = open && focus ? (
    <FocusDialog
      classId={classId}
      fixed={focus.reason === "fixed" ? focus.key : null}
      chapters={chapters}
      onClose={() => setOpen(false)}
      onSaved={(chapter) => { setOpen(false); setPending(chapter ? "fixed" : "auto"); onChanged(chapter); }}
    />
  ) : null;
  return { reason, due, changeable, openDialog: () => setOpen(true), dialog };
}

/** Knopf „Ändern“ mit Rahmen, 44 px hoch */
function ChangeButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="cf-edit" onClick={onClick}><Pencil size={16} aria-hidden="true" />Ändern</button>;
}

/**
 * Unter der Kapitelwahl im Lernstand: Grund-Zeichen und, mit Bearbeitungsrecht, „Ändern“ (nur wenn es mehr als eine Wahl
 * gibt).
 */
export function FocusReason({ classId, focus, chapters, canEdit, onChanged, className }: {
  classId: string;
  focus: ChapterFocus;
  /** wählbare Kapitel: alle Kapitel des Jahrgangs (ClassLernstand.focusChoices) */
  chapters: readonly ChapterBrief[];
  canEdit: boolean;
  onChanged: (chapter: string | null) => void;
  className?: string;
}) {
  const change = useFocusChange({ classId, focus, chapters, canEdit, onChanged });
  return (
    <>
      <p className={"cf-why" + (className ? " " + className : "")}>
        {change.reason && <ReasonMark reason={change.reason} due={change.due} />}
        {change.changeable && <ChangeButton onClick={change.openDialog} />}
      </p>
      {change.dialog}
    </>
  );
}

/**
 * Statuszeile unter dem Kapitelkopf (Kapitelseite, Schülerliste): Hausaufgabe und Kapitel im Blick als gefüllte Plaketten
 * (Status), „Ändern“ und „Zum Kapitel im Blick“ als Knöpfe mit Rahmen (Wege). Reihenfolge fest: erst Hausaufgabe, dann Blick.
 */
export function ChapterStatus({ classId, chapterKey, focus, chapters, homework, canEdit, onChanged, onJump }: {
  classId: string;
  /** Kapitel, dessen Kopf das ist */
  chapterKey: string;
  focus: ChapterFocus | null | undefined;
  /** wählbare Kapitel: alle Kapitel des Jahrgangs (ClassLernstand.focusChoices); daraus auch der Name im Sprung */
  chapters: readonly ChapterBrief[];
  /** „Hausaufgabe bis Mo 9.11.“ o. Ä.; null = keine offene */
  homework: string | null;
  canEdit: boolean;
  onChanged: (chapter: string | null) => void;
  /** zum Kapitel im Blick wechseln */
  onJump: () => void;
}) {
  const change = useFocusChange({ classId, focus, chapters, canEdit, onChanged });
  const isFocus = !!focus && focus.key === chapterKey;
  const target = focus && !isFocus ? chapters.find((c) => c.key === focus.key) : undefined;
  if (!homework && !focus) return null;
  return (
    <div className="cf-status">
      {homework && <span className="cf-pill hw"><ClipboardCheck size={15} aria-hidden="true" /> {homework}</span>}
      {isFocus && change.reason && (
        <span className="cf-pill focus"><Eye size={15} aria-hidden="true" /> Im Blick, {change.reason === "auto" ? "automatisch" : focusReasonShort({ reason: change.reason, due: change.due ?? null })}</span>
      )}
      {isFocus && change.changeable && <button type="button" className="cf-edit cf-status-edit" onClick={change.openDialog} aria-label="Kapitel im Blick ändern"><Pencil size={15} aria-hidden="true" />Ändern</button>}
      {focus && !isFocus && (
        <button type="button" className="cf-go" onClick={onJump} title={target ? chapterText(target) : undefined}>
          <span className="cf-go-label">Zum Kapitel im Blick</span>{target && <span className="cf-go-name">{target.number} {target.title}</span>} <ChevronRight size={16} aria-hidden="true" />
        </button>
      )}
      {change.dialog}
    </div>
  );
}

/**
 * Inhalt der Karte „Kapitel im Blick“ im Klassen-Überblick: oben der Titel mit Grund-Zeichen, darunter (graue Fußzone) die
 * Zählung (`bar`, je App), „Auch aktiv“ und zwei Knöpfe: „Ändern“ (mit Bearbeitungsrecht) und „Alle Kapitel ›“.
 */
export function FocusCard({ classId, classGrade, chapter, chapterHref, focus, chapters, alsoActive, alsoHref, allHref, canEdit, onChanged, bar }: {
  classId: string;
  /** Jahrgang der Klasse (null = unbekannt): der Jahrgang eines Kapitels steht nur bei Abweichung */
  classGrade: number | null;
  chapter: ChapterBrief;
  chapterHref: string;
  focus: ChapterFocus | null | undefined;
  chapters: readonly ChapterBrief[];
  alsoActive: readonly ChapterBrief[];
  alsoHref: (key: string) => string;
  allHref: string;
  canEdit: boolean;
  onChanged: (chapter: string | null) => void;
  bar: ReactNode;
}) {
  const change = useFocusChange({ classId, focus, chapters, canEdit, onChanged });
  return (
    <>
      <div className="cfc-top"><ChapterLine chapter={chapter} href={chapterHref} classGrade={classGrade} reason={change.reason} due={change.due} /></div>
      <div className="cfc-foot">
        {bar}
        <AlsoActive chapters={alsoActive} href={alsoHref} classGrade={classGrade} />
        <div className="cfc-actions">
          {change.changeable && <ChangeButton onClick={change.openDialog} />}
          <a className="cfc-all" href={allHref}>Alle Kapitel <ChevronRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
      {change.dialog}
    </>
  );
}

/** Auswahl „Automatisch“ oder ein festes Kapitel (alle Kapitel des Jahrgangs); gilt für alle Lehrkräfte der Klasse */
export function FocusDialog({ classId, fixed, chapters, onClose, onSaved }: {
  classId: string;
  fixed: string | null;
  chapters: readonly ChapterBrief[];
  onClose: () => void;
  onSaved: (chapter: string | null) => void;
}) {
  const [choice, setChoice] = useState<string | null>(fixed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setBusy(true);
    setError(null);
    try { await saveFocusChapter(classId, choice); onSaved(choice); } catch (err) { setError(errorMessage(err)); setBusy(false); }
  }
  return (
    <Dialog
      title="Kapitel im Blick"
      subtitle="Gilt für alle Lehrkräfte der Klasse."
      onClose={onClose}
      actions={<>
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" data-autofocus disabled={busy || choice === fixed} onClick={() => void save()}>Übernehmen</button>
      </>}
    >
      {error && <ErrorBox message={error} />}
      <div className="cf-options" role="radiogroup" aria-label="Kapitel im Blick">
        <label className="cf-opt">
          <input type="radio" name="cf-choice" checked={choice === null} onChange={() => setChoice(null)} />
          <span><b>Automatisch</b><small>Kapitel der nächsten Hausaufgabe, sonst das zuletzt geübte</small></span>
        </label>
        {chapters.map((c, i) => (
          <Fragment key={c.key}>
            {/* Jahrgang als Zwischenüberschrift, sobald er wechselt (Mathe, Physik) */}
            {c.grade != null && c.grade !== chapters[i - 1]?.grade && <div className="cf-grade">Jahrgang {c.grade}</div>}
            <label className="cf-opt">
              <input type="radio" name="cf-choice" checked={choice === c.key} onChange={() => setChoice(c.key)} aria-label={chapterText(c)} />
              <span className="cf-chapter"><span className="cf-num">{c.number}</span><b>{c.title}</b></span>
            </label>
          </Fragment>
        ))}
      </div>
    </Dialog>
  );
}

/** „Auch aktiv“ mit je einem Chip (Titel, Jahrgang nur bei Abweichung klein dahinter); ohne weitere Kapitel nichts. `href` macht die Chips zu Links. */
export function AlsoActive({ chapters, href, classGrade, className }: { chapters: readonly ChapterBrief[]; href?: (key: string) => string; classGrade?: number | null; className?: string }) {
  if (!chapters.length) return null;
  return (
    <div className={"cf-also" + (className ? " " + className : "")}>
      <span className="cf-also-label">Auch aktiv</span>
      <ul className="cf-chips">
        {chapters.map((c) => {
          const name = <ChapterName grade={c.grade} number={c.number} title={c.title} classGrade={classGrade} noNumber tail={href ? <span className="chn-chev" aria-hidden="true">›</span> : undefined} />;
          return (
            <li key={c.key}>
              {href ? <a className="cf-chip" href={href(c.key)} title={chapterText(c)}>{name}</a> : <span className="cf-chip">{name}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
