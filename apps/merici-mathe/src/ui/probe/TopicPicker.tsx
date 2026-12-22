// Themen (Unterkapitel) wählen: Kapitel mit Kästchen, aufklappbar, mit Suche. Für die Probearbeit und „Für die Arbeit“.
import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronRight, Minus } from "lucide-react";
import { useFrei } from "@schule/kern/src/ui/freiRegel";
import { chapterFor, useVisibleNiveau } from "@schule/kern/src/ui/niveau";
import { gradeLabel } from "@schule/kern/src/shared/grades";
import { books, chapterForDrafts, type Chapter, type Section } from "../../content";
import type { User } from "../../shared/api-types";
import { readyBlocks } from "../Book";
import { RichText } from "../content/richText";
import { useProbeAllow } from "./ownTestStart";
import { sectionExercises } from "./ownTestPlan";
import "./probe.css";

export const plain = (text: string) => text.replace(/\$/g, "").replace(/[*_]/g, "").replace(/\s+/g, " ").trim();
const SEARCH_FROM = 8;

export interface ChapterEntry { chapter: Chapter; sections: Section[]; bookGrade: number | undefined }

/** Kapitel mit freigegebenen Unterkapiteln (Regel wie „Frei üben“), nur Bücher des Kindes */
export function useTopicCatalog(): ChapterEntry[] {
  const allow = useProbeAllow();
  const frei = useFrei("student");
  const niveau = useVisibleNiveau("student");
  return useMemo<ChapterEntry[]>(() => {
    const out: ChapterEntry[] = [];
    for (const book of books) {
      if (!frei.buch(book.grade)) continue;
      for (const raw of book.chapters) {
        const drafted = chapterForDrafts(raw, false);
        if (!drafted || !frei.kapitel(book.grade, drafted.number)) continue;
        const chapter = chapterFor(drafted, niveau);
        const sections = chapter.sections.filter((section) => !section.knobeln && sectionExercises([section.id], allow).length > 0 && readyBlocks(section, "student").length > 0);
        if (sections.length) out.push({ chapter, sections, bookGrade: book.grade });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Regel und Niveau genügen
  }, [frei.regel, niveau, allow]);
}

export function TopicPicker({ user, catalog, picked, onChange }: { user: User; catalog: readonly ChapterEntry[]; picked: ReadonlySet<string>; onChange: (next: ReadonlySet<string>) => void }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");
  // eigener Jahrgang zuerst
  const ownGrade = Math.max(0, ...(user.grades ?? [0]));
  const grades = [...new Set(catalog.map((entry) => entry.bookGrade ?? 0))].sort((a, b) => a - b);
  const [grade, setGrade] = useState<number | null>(null);
  const activeGrade = grade ?? (grades.includes(ownGrade) ? ownGrade : grades.filter((value) => value <= ownGrade).pop() ?? grades[0] ?? 0);
  const inGrade = catalog.filter((entry) => (entry.bookGrade ?? 0) === activeGrade);
  const needle = query.trim().toLowerCase();
  const shown = needle ? catalog.filter((entry) => plain(entry.chapter.title).toLowerCase().includes(needle) || entry.sections.some((section) => section.title.toLowerCase().includes(needle))) : inGrade;
  const searching = inGrade.length >= SEARCH_FROM || catalog.length >= SEARCH_FROM;

  const toggleSection = (id: string) => { const next = new Set(picked); if (next.has(id)) next.delete(id); else next.add(id); onChange(next); };
  const toggleChapter = (entry: ChapterEntry) => {
    const next = new Set(picked);
    const all = entry.sections.every((section) => next.has(section.id));
    for (const section of entry.sections) { if (all) next.delete(section.id); else next.add(section.id); }
    onChange(next);
  };
  const toggleOpen = (id: string) => setOpen((set) => { const next = new Set(set); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  return (
    <div className="probe-list">
      {catalog.length === 0 && <p className="muted">Gerade ist noch nichts zum Auswählen freigegeben.</p>}
      {grades.length > 1 && !needle && (
        <div className="seg probe-seg" role="tablist" aria-label="Jahrgang">
          {grades.map((value) => <button key={value} type="button" role="tab" aria-selected={value === activeGrade} className={value === activeGrade ? "on" : ""} onClick={() => setGrade(value)}>Klasse {gradeLabel(value)}</button>)}
        </div>
      )}
      {searching && (
        <label className="probe-search-wrap">
          <span className="visually-hidden">Kapitel suchen</span>
          <input className="probe-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Kapitel suchen" />
        </label>
      )}
      {needle && shown.length === 0 && <p className="muted">Dazu gibt es kein Kapitel.</p>}
      {shown.map((entry) => {
        const chosen = entry.sections.filter((section) => picked.has(section.id)).length;
        const state = chosen === 0 ? "" : chosen === entry.sections.length ? "on" : "part";
        const expanded = open.has(entry.chapter.id) || !!needle;
        return (
          <div key={entry.chapter.id}>
            <div className="probe-chap">
              <button
                type="button"
                className={"probe-box probe-boxbtn " + state}
                role="checkbox"
                aria-checked={state === "on" ? true : state === "part" ? "mixed" : false}
                aria-label={`Ganzes Kapitel ${plain(entry.chapter.title)} wählen`}
                onClick={() => toggleChapter(entry)}
              >{state === "on" ? <Check size={16} strokeWidth={3} /> : state === "part" ? <Minus size={16} strokeWidth={3} /> : null}</button>
              <button type="button" className="probe-chap-main" aria-expanded={expanded} onClick={() => toggleOpen(entry.chapter.id)}>
                <span className="probe-chap-text">
                  <span className="probe-chap-name"><RichText text={entry.chapter.title} /></span>
                  <span className="probe-chap-count">{chosen > 0 ? `${chosen} von ${entry.sections.length}` : `${entry.sections.length} ${entry.sections.length === 1 ? "Thema" : "Themen"}`}</span>
                </span>
                {expanded ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
              </button>
            </div>
            {expanded && (
              <div className="probe-subs">
                {entry.sections.map((section) => {
                  const on = picked.has(section.id);
                  return (
                    <button key={section.id} type="button" className="probe-sub" role="checkbox" aria-checked={on} onClick={() => toggleSection(section.id)}>
                      <span className={"probe-box" + (on ? " on" : "")} aria-hidden="true">{on && <Check size={16} strokeWidth={3} />}</span>
                      <span>{section.number ? `${section.number} ` : ""}<RichText text={section.title} /></span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
