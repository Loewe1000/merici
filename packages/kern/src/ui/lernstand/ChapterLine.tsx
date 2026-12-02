// Kapitelzeile und Grund-Zeichen (Gleich in allen Apps): derselbe Baustein auf der Klassenkarte der Startseite, in der
// Karte „Kapitel im Blick“ und in „Auch aktiv“. Titel zuerst, groß und als Link (› am letzten Wort), Jahrgang nur bei
// Abweichung von der Klasse und hinter dem Titel. Der Grund der Wahl ist ein rundes Zeichen (Pin, Heft, Uhr, Listenanfang),
// Tooltip und Vorlesetext nennen ihn, Antippen erklärt ihn.
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { History, ListStart, NotebookPen, Pin, Wand2, type LucideIcon } from "lucide-react";
import { focusReasonAria, focusReasonNote, type ChapterReason } from "../../shared/chapter-focus";
import { wdDate } from "../../shared/lessons";
import { ChapterName, chapterText, type ChapterNameParts } from "./ChapterName";
import "./chapter-line.css";

/** Grund der Kapitelwahl; `auto`: eben auf automatisch gestellt, der genaue Grund kommt erst nach dem Neuladen */
export type MarkReason = ChapterReason | "auto";

const ICONS: Record<MarkReason, LucideIcon> = { fixed: Pin, homework: NotebookPen, recent: History, first: ListStart, auto: Wand2 };

/**
 * Rundes Zeichen mit Tooltip und aria-label („Kapitel im Blick, fest gewählt“); Antippen zeigt die Erklärung in einem
 * kleinen Feld (schließt beim Tippen daneben und mit Esc). Bei Hausaufgabe steht der Termin im Zeichen. Tippfläche 44 px.
 */
export function ReasonMark({ reason, due, className }: { reason: MarkReason; due?: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  // Maus: Erklärung sofort beim Darüberfahren (ohne die träge Browser-Sprechblase); Tippen (iPad) und Klick heften sie an
  const [hover, setHover] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const noteId = useId();
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!wrap.current?.contains(event.target as Node)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const Icon = ICONS[reason];
  const label = focusReasonAria({ reason, due });
  const date = reason === "homework" && due ? wdDate(due) : null;
  return (
    <span className={"cf-mark-wrap" + (open || hover ? " open" : "") + (className ? " " + className : "")} ref={wrap}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHover(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setHover(false); }}>
      <button type="button" className="cf-mark" aria-label={label} aria-expanded={open} aria-controls={open ? noteId : undefined} onClick={() => setOpen((value) => !value)}>
        <span className={"cf-mark-dot " + reason + (date ? " has-date" : "")}><Icon size={16} aria-hidden="true" />{date && <span className="cf-mark-date">{date}</span>}</span>
      </button>
      {(open || hover) && <span id={noteId} role="note" className="cf-mark-note" onClick={(event) => event.stopPropagation()}>{focusReasonNote({ reason, due })}</span>}
    </span>
  );
}

/**
 * Kapitelzeile: Titel als Link in die Kapitel-Tabelle, rechts das Grund-Zeichen. `classGrade`: Jahrgang der Klasse
 * (null = unbekannt), damit der Jahrgang nur bei Abweichung erscheint.
 */
export function ChapterLine({ chapter, href, classGrade, reason, due, className, linkTitle, onClick }: {
  chapter: ChapterNameParts & { title: string };
  href: string;
  classGrade: number | null | undefined;
  reason?: MarkReason | null;
  due?: string | null;
  className?: string;
  /** anderer Tooltip des Titels (sonst der Kapitelname) */
  linkTitle?: string;
  /** eigene Klick-Behandlung des Titels (z. B. Kapitel in der Liste aufklappen statt Seitenwechsel) */
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <span className={"chl" + (className ? " " + className : "")}>
      <a className="chl-title" href={href} title={linkTitle ? `${chapterText(chapter)}. ${linkTitle}` : chapterText(chapter)} onClick={onClick}>
        <ChapterName grade={chapter.grade} number={chapter.number} title={chapter.title} classGrade={classGrade ?? null} noNumber tail={<span className="chn-chev" aria-hidden="true">›</span>} />
      </a>
      {reason && <ReasonMark reason={reason} due={due} />}
    </span>
  );
}
