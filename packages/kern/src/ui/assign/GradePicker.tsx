// Jahrgang wählen – ein kompaktes Auswahlfeld „Klasse 5 ▾“ (aufgeklappt: 5–13, noch fehlende Jahrgänge gesperrt mit
// „folgt“), gleich auf der Seite „Aufgaben“ und im Katalog der Editoren. Passt vor die Suche, auch auf dem Handy.
import { ChevronDown, GraduationCap } from "lucide-react";
import { Pop } from "@schule/kern/src/ui/layout";
import { bookForGrade, GRADES } from "@app/src/ui/assign/catalog";
import { bookGradeOf, gradeLabel } from "../../shared/grades";

export function GradePicker({ grade: rawGrade, onGrade, align = "left" }: { grade: number; onGrade: (grade: number) => void; align?: "left" | "right" }) {
  const grade = bookGradeOf(rawGrade) ?? rawGrade;
  return (
    <Pop
      label={`Jahrgang: Klasse ${gradeLabel(grade)}`}
      className="grade-picker"
      align={align}
      button={<><GraduationCap size={18} aria-hidden="true" /><span>Klasse {gradeLabel(grade)}</span><ChevronDown size={16} aria-hidden="true" /></>}
    >
      {(close) => (
        <>
          <p className="pop-title">Jahrgang</p>
          <div className="grade-grid" role="radiogroup" aria-label="Jahrgang">
            {GRADES.map((value) => {
              const exists = !!bookForGrade(value);
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={value === grade}
                  aria-label={`Klasse ${gradeLabel(value)}${exists ? "" : ", folgt"}`}
                  className={value === grade ? "on" : ""}
                  disabled={!exists}
                  onClick={() => { close(); if (value !== grade) onGrade(value); }}
                >
                  <span className="grade-num">{gradeLabel(value)}</span>
                  {!exists && <span className="grade-soon">folgt</span>}
                </button>
              );
            })}
          </div>
        </>
      )}
    </Pop>
  );
}
