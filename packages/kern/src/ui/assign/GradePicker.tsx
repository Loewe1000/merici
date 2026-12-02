// Jahrgang wählen – ein kompaktes Auswahlfeld „Klasse 5 ▾“ (eine aus 5 und mehr = Select; noch fehlende Jahrgänge gesperrt
// mit „folgt“), gleich auf der Seite „Aufgaben“ und im Katalog der Editoren. Passt vor die Suche, auch auf dem Handy.
import { GraduationCap } from "lucide-react";
import { Select } from "../Select";
import { bookForGrade, GRADES } from "@app/src/ui/assign/catalog";
import { bookGradeOf, gradeLabel } from "../../shared/grades";

export function GradePicker({ grade: rawGrade, onGrade }: { grade: number; onGrade: (grade: number) => void; /** früher: Ausrichtung des Menüs (die Liste richtet sich jetzt selbst aus) */ align?: "left" | "right" }) {
  const grade = bookGradeOf(rawGrade) ?? rawGrade;
  return (
    <Select<number>
      size="sm"
      className="grade-picker"
      aria-label="Jahrgang"
      icon={<GraduationCap size={18} />}
      value={grade}
      onChange={onGrade}
      options={GRADES.map((value) => {
        const exists = !!bookForGrade(value);
        return { value, label: `Klasse ${gradeLabel(value)}`, disabled: !exists, hint: exists ? undefined : "folgt" };
      })}
    />
  );
}
