// Kapitelname in der Lehrkraft-Oberfläche (Gleich in allen Apps): kleiner, gedämpfter Jahrgang („Jg. 6“), dann die Kapitelzahl
// grün und fett, dann der Titel. Ohne das Wort „Kapitel“. Screenreader hören „Jahrgang 6, Kapitel 1, Brüche und Dezimalzahlen“.
// Informatik hat keine Jahrgänge: `grade` fehlt, dann nur Zahl und Titel.
import type { ReactNode } from "react";
import "./chapter-name.css";

export interface ChapterNameParts { grade?: number | null; number: string; /** fehlt z. B. im Zurück-Knopf („‹ Jg. 6  1“) */ title?: string }

/** Titel ohne Gedankenstrich (steht so im Katalog: „Natürliche Zahlen – große Zahlen“): Anzeige mit Komma */
export const chapterTitle = (title: string): string => title.replace(/\s[–—]\s/g, ", ");

/** Textfassung für aria-label, title und Screenreader: „Jahrgang 6, Kapitel 1, Brüche und Dezimalzahlen“ */
export const chapterText = (c: ChapterNameParts): string => `${c.grade != null ? `Jahrgang ${c.grade}, ` : ""}Kapitel ${c.number}${c.title ? `, ${chapterTitle(c.title)}` : ""}`;

/**
 * „Jg. 6  1  Brüche und Dezimalzahlen“. `hideGrade`: blendet nur den sichtbaren Jahrgang aus (steht anderswo, Zwischenüberschrift), der Screenreader-Text nennt ihn immer. `tail`: Zeichen hinter dem
 * letzten Wort, das nie allein in einer Zeile steht (z. B. „›“ an der Klassenkarte). Fließt wie Text und darf umbrechen.
 * `classGrade` (Jahrgang der Klasse, auch null = unbekannt): der Jahrgang steht nur, wenn er davon abweicht, dann klein
 * HINTER dem Titel („Brüche und Dezimalzahlen  Jg. 6“), nie davor. `noNumber`: Titel allein, ohne Kapitelzahl (der Screenreader hört sie).
 */
export function ChapterName({ grade, number, title: rawTitle, hideGrade, tail, compact, className, classGrade, noNumber }: ChapterNameParts & { hideGrade?: boolean; tail?: ReactNode; /** klein und gedämpft, z. B. unter einem Übungstitel */ compact?: boolean; className?: string; classGrade?: number | null; noNumber?: boolean }) {
  const title = rawTitle ? chapterTitle(rawTitle) : rawTitle;
  const after = classGrade !== undefined;
  const gradeBefore = !after && grade != null && !hideGrade;
  const gradeAfter = after && grade != null && grade !== classGrade && !hideGrade ? <span className="chn-grade chn-grade-after">Jg. {grade}</span> : null;
  const showNum = !noNumber || !title;
  const cut = (tail || gradeAfter) && title ? title.lastIndexOf(" ") : -1;
  return (
    <span className={"chn" + (compact ? " chn-compact" : "") + (className ? " " + className : "")}>
      <span className="chn-sr">{chapterText({ grade, number, title: rawTitle })}</span>
      <span aria-hidden="true">
        {gradeBefore && <><span className="chn-grade">Jg. {grade}</span>{" "}</>}
        {showNum && <><span className="chn-num">{number}</span>{title ? " " : ""}</>}
        {title && (tail || gradeAfter
          ? <>{cut > 0 ? title.slice(0, cut + 1) : ""}<span className="chn-end">{title.slice(cut + 1)}{gradeAfter && <>{" "}{gradeAfter}</>}{tail}</span></>
          : title)}
      </span>
    </span>
  );
}
