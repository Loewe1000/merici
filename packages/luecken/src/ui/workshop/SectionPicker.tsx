// Platz im Katalog wählen: Jahrgang → Kapitel → Abschnitt (drei Auswahlfelder, kein natives select).
import { useMemo } from "react";
import { books } from "@app/src/content";
import { Select } from "@schule/kern/src/ui/Select";
import { bookName, chapterName, findSection, sectionName } from "./util";

export function SectionPicker({ value, onChange, disabled = false, error }: { value: string | null; onChange: (sectionId: string) => void; disabled?: boolean; /** Meldung am Feld „Abschnitt“ */ error?: string }) {
  const place = findSection(value);
  // Jahrgänge ohne Kapitel gibt es nicht auswählbar
  const shownBooks = useMemo(() => books.filter((book) => book.chapters.some((chapter) => chapter.sections.length)), []);
  const book = place?.book ?? shownBooks[0];
  const chapter = place?.chapter ?? book.chapters.find((item) => item.sections.length) ?? book.chapters[0];
  const firstSection = (target: typeof chapter) => target.sections[0]?.id;
  return (
    <div className="ws-picker">
      <label className="field">
        <span>Jahrgang</span>
        <Select
          wide
          disabled={disabled}
          value={book.id}
          onChange={(id) => {
            const next = shownBooks.find((item) => item.id === id)!;
            const target = next.chapters.find((item) => item.sections.length);
            if (target) onChange(firstSection(target)!);
          }}
          options={shownBooks.map((item) => ({ value: item.id, label: bookName(item) }))}
        />
      </label>
      <label className="field">
        <span>Kapitel</span>
        <Select
          wide
          disabled={disabled}
          value={chapter.id}
          onChange={(id) => {
            const next = book.chapters.find((item) => item.id === id)!;
            if (firstSection(next)) onChange(firstSection(next)!);
          }}
          options={book.chapters.filter((item) => item.sections.length).map((item) => ({ value: item.id, label: chapterName(item) }))}
        />
      </label>
      <label className="field">
        <span>Abschnitt</span>
        <Select
          wide
          disabled={disabled}
          value={place?.section.id ?? null}
          placeholder="Abschnitt wählen"
          onChange={onChange}
          options={chapter.sections.map((item) => ({ value: item.id, label: sectionName(item) }))}
        />
        {error && <span className="ws-field-error" role="alert">{error}</span>}
        {!error && !place && !disabled && <span className="small-print muted">Noch kein Abschnitt gewählt.</span>}
      </label>
    </div>
  );
}
