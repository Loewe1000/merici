// Auswahl von Themen (Buch, dann mehrere Kapitel und/oder Abschnitte) für Challenges und Duelle. Die Liste kommt aus dem Katalog der App
// (Weiche `challengeUi.duelTopics`); ohne Katalog-Themen erscheint nichts. `required`: mindestens ein Thema ist Pflicht („Wer ist zuerst
// sicher“), sonst heißt keine Auswahl „Alle Übungen“. Ergebnis: `ScoreTopic[]` (ganzes Kapitel = Eintrag ohne section; alle aus demselben Buch).
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight } from "lucide-react";
import { Dialog } from "../common";
import { Select } from "../Select";
import { challengeUi } from "@app/src/ui/challenge.app";
import type { ScoreTopic } from "../../shared/challenge-types";
import type { DuelTopicOption } from "./subject";
import { FormLine } from "./FormLine";

interface Group { chapter: DuelTopicOption; sections: DuelTopicOption[] }
type Tri = "none" | "some" | "all";

/** Kapitel mit ihren Abschnitten aus der flachen Liste der App (Kapitel, danach seine Abschnitte) */
function groupsOf(options: DuelTopicOption[]): Group[] {
  const groups: Group[] = [];
  for (const option of options) {
    const last = groups[groups.length - 1];
    if (option.topic.section && last && last.chapter.topic.chapter === option.topic.chapter) last.sections.push(option);
    else groups.push({ chapter: option, sections: [] });
  }
  return groups;
}
const leavesOf = (group: Group) => (group.sections.length ? group.sections : [group.chapter]);
const triOf = (group: Group, selected: ReadonlySet<string>): Tri => {
  const leaves = leavesOf(group);
  const count = leaves.filter((leaf) => selected.has(leaf.value)).length;
  return count === 0 ? "none" : count === leaves.length ? "all" : "some";
};

/** Zusammenfassung: „Kapitel 2 komplett · 1.3, 1.4“; leer = `empty` */
export function topicsSummary(topics: ScoreTopic[], empty: string): string {
  if (topics.length === 0) return empty;
  const chapters = topics.filter((topic) => !topic.section);
  const numbered = chapters.filter((topic) => topic.label.startsWith("Kapitel ")).map((topic) => topic.chapter);
  const parts = [
    ...(numbered.length ? [`Kapitel ${numbered.join(", ")} komplett`] : []),
    ...chapters.filter((topic) => !topic.label.startsWith("Kapitel ")).map((topic) => topic.label),
    ...(topics.some((topic) => topic.section) ? [topics.filter((topic) => topic.section).map((topic) => topic.section).join(", ")] : []),
  ];
  return parts.join(" · ");
}

/** Text für „keine Auswahl“ */
export const allTopicsText = () => (challengeUi.duelTopics?.gradeOfBook ? "Alle Übungen des Jahrgangs" : "Alle Übungen");

function TriBox({ state, label, onChange }: { state: Tri; label: string; onChange: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = state === "some"; }, [state]);
  return <input ref={ref} type="checkbox" className="tt-box" aria-label={label} checked={state === "all"} onChange={onChange} />;
}

function TopicTree({ bookLabel, groups, selected, setSelected, onClose }: {
  bookLabel: string; groups: Group[]; selected: ReadonlySet<string>; setSelected(next: Set<string>): void; onClose(): void;
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(groups.filter((group) => triOf(group, selected) === "some").map((group) => group.chapter.value)));
  const toggleOpen = (key: string) => setOpen((set) => { const next = new Set(set); if (!next.delete(key)) next.add(key); return next; });
  const toggleLeaves = (leaves: DuelTopicOption[], on: boolean) => {
    const next = new Set(selected);
    for (const leaf of leaves) { if (on) next.add(leaf.value); else next.delete(leaf.value); }
    setSelected(next);
  };
  return createPortal(
    <Dialog
      title="Aufgaben wählen"
      subtitle={bookLabel}
      onClose={onClose}
      wide
      actions={(
        <>
          <button type="button" className="button secondary" disabled={selected.size === 0} onClick={() => setSelected(new Set())}>Alle abwählen</button>
          <button type="button" className="button primary" data-autofocus onClick={onClose}>Fertig</button>
        </>
      )}
    >
      <ul className="tt-list">
        {groups.map((group) => {
          const state = triOf(group, selected);
          const leaves = leavesOf(group);
          const count = leaves.filter((leaf) => selected.has(leaf.value)).length;
          const expanded = open.has(group.chapter.value);
          return (
            <li key={group.chapter.value} className={"tt-chapter" + (state !== "none" ? " on" : "")}>
              <div className="tt-row">
                {group.sections.length > 0
                  ? <button type="button" className="tt-toggle" aria-expanded={expanded} aria-label={(expanded ? "Zuklappen: " : "Aufklappen: ") + group.chapter.label} onClick={() => toggleOpen(group.chapter.value)}><ChevronRight className={"fold-chevron" + (expanded ? " open" : "")} size={20} aria-hidden="true" /></button>
                  : <span className="tt-toggle" aria-hidden="true" />}
                <label className="tt-label">
                  <TriBox state={state} label={group.chapter.label} onChange={() => toggleLeaves(leaves, state !== "all")} />
                  <span className="tt-name">{group.chapter.label}</span>
                  {group.sections.length > 0 && state !== "none" && <span className="muted tt-count">{state === "all" ? "komplett" : `${count} von ${leaves.length}`}</span>}
                </label>
              </div>
              {expanded && group.sections.length > 0 && (
                <ul className="tt-sections">
                  {group.sections.map((section) => (
                    <li key={section.value}>
                      <label className="tt-label">
                        <TriBox state={selected.has(section.value) ? "all" : "none"} label={section.label.trim()} onChange={() => toggleLeaves([section], !selected.has(section.value))} />
                        <span className="tt-name">{section.label.trim()}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </Dialog>,
    document.body,
  );
}

/** Buch (Schlüssel der App) eines Themas: Jahrgang bzw. Bereich */
const bookOf = (topic: ScoreTopic | undefined) => (topic ? topic.book ?? (topic.grade !== undefined ? String(topic.grade) : undefined) : undefined);

export function TopicPicker({ value, onChange, classGrade, onlyGrade, required = false, initial }: {
  /** schon gewählte Themen beim Bearbeiten (Buch und Auswahl werden daraus vorbelegt) */
  initial?: ScoreTopic[];
  value: ScoreTopic[];
  onChange(topics: ScoreTopic[]): void;
  /** Jahrgang der Klasse (Vorschlag für das Buch) */
  classGrade: number | null;
  /** nur Bücher dieses Jahrgangs anbieten (Duell „zuerst sicher“: alle Klassen haben denselben Jahrgang) */
  onlyGrade?: number | null;
  required?: boolean;
}) {
  const topics = challengeUi.duelTopics;
  const books = useMemo(() => (topics?.books ?? []).filter((book) => onlyGrade == null || !topics?.gradeOfBook || topics.gradeOfBook(book.value) === onlyGrade), [topics, onlyGrade]);
  const initialBook = bookOf(initial?.[0]);
  const [book, setBook] = useState(() => initialBook ?? topics?.defaultBook(classGrade) ?? books[0]?.value ?? "");
  const options = useMemo(() => topics?.topicsOf(book) ?? [], [topics, book]);
  const groups = useMemo(() => groupsOf(options), [options]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [treeOpen, setTreeOpen] = useState(false);
  // das Buch muss unter den angebotenen sein
  useEffect(() => { if (books.length && !books.some((entry) => entry.value === book)) setBook(books[0]!.value); }, [books, book]);
  useEffect(() => { if (initialBook) return; const fit = topics?.defaultBook(classGrade); if (fit && books.some((entry) => entry.value === fit)) setBook(fit); }, [classGrade]); // eslint-disable-line react-hooks/exhaustive-deps
  // Auswahl zurücksetzen, wenn sich das Buch ändert; bei Pflicht gleich das erste Kapitel
  useEffect(() => {
    if (initial?.length && book === initialBook) {
      // Vorbelegung: ganzes Kapitel (Eintrag ohne Abschnitt) wählt alle seine Blätter, sonst den einen Abschnitt
      const picked = new Set<string>();
      for (const topic of initial) {
        const group = groups.find((entry) => entry.chapter.topic.chapter === topic.chapter);
        if (!group) continue;
        if (!topic.section) leavesOf(group).forEach((leaf) => picked.add(leaf.value));
        else group.sections.filter((entry) => entry.topic.section === topic.section).forEach((entry) => picked.add(entry.value));
      }
      setSelected(picked);
      return;
    }
    setSelected(required && groups[0] ? new Set(leavesOf(groups[0]).map((leaf) => leaf.value)) : new Set());
  }, [groups, required]); // eslint-disable-line react-hooks/exhaustive-deps
  // Ergebnis: ganz gewähltes Kapitel = ein Eintrag ohne section, sonst die gewählten Abschnitte
  useEffect(() => {
    const result: ScoreTopic[] = [];
    for (const group of groups) {
      const state = triOf(group, selected);
      if (state === "all") result.push(group.chapter.topic);
      else if (state === "some") for (const section of group.sections) if (selected.has(section.value)) result.push(section.topic);
    }
    onChange(result);
  }, [selected, groups]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!topics || books.length === 0) return required ? <p className="muted">Zu diesem Jahrgang gibt es kein Thema.</p> : null;
  const bookLabel = books.find((entry) => entry.value === book)?.label ?? "";
  return (
    <FormLine label="Thema">
      <div className="tt-line">
        <Select wide aria-label="Buch" value={book} onChange={setBook} options={books} />
        <span className={"tt-summary-text" + (value.length ? "" : " muted")}>{topicsSummary(value, required ? "Nichts gewählt" : allTopicsText())}</span>
        <button type="button" className="button secondary tt-open" onClick={() => setTreeOpen(true)}>Auswählen …</button>
      </div>
      {treeOpen && <TopicTree bookLabel={bookLabel} groups={groups} selected={selected} setSelected={setSelected} onClose={() => setTreeOpen(false)} />}
    </FormLine>
  );
}
