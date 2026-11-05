// Hinweis bei leerer Katalogsuche: in welchen anderen Jahrgängen es Treffer gibt („In Klasse 6 und 7 gefunden“), je Klasse ein Klick.
import { Fragment, useMemo } from "react";
import { bookGradeOf, gradeLabel } from "../../shared/grades";
import { bookForGrade, GRADES, search } from "@app/src/ui/assign/catalog";

/** Jahrgänge außer `grade`, in deren Katalog die Suche etwas findet */
export function gradesWithHits(query: string, grade: number): number[] {
  if (!query.trim()) return [];
  return GRADES.filter((g) => {
    if (g === bookGradeOf(grade)) return false;
    const book = bookForGrade(g);
    if (!book) return false;
    const hits = search(book, query);
    return hits.blockIds.length > 0 || hits.chapters.length > 0 || hits.sections.length > 0;
  });
}

export function OtherGrades({ query, grade, onGrade }: { query: string; grade: number; onGrade: (grade: number) => void }) {
  const grades = useMemo(() => gradesWithHits(query, grade), [query, grade]);
  if (!grades.length) return null;
  return (
    <p className="muted small-print">
      In Klasse{" "}
      {grades.map((g, i) => (
        <Fragment key={g}>
          {i > 0 && (i === grades.length - 1 ? " und " : ", ")}
          <button type="button" className="link-button" onClick={() => onGrade(g)}>{gradeLabel(g)}</button>
        </Fragment>
      ))}
      {" "}gefunden.
    </p>
  );
}
