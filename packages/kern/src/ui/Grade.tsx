// Klare Rückmeldung je To-do (ohne Münzen/Sterne): kleiner Ergebnis-Ring mit Prozent und einem Wort.
// sicher (Grün) · gut (Koralle hell) · weiter üben (Koralle kräftig – nicht rot, nicht wertend)
import { gradeOf, type ResultGrade } from "@app/src/shared/api-types";

// Ergebnis EINER Runde – bewusst nicht „sicher“ (das Wort gehört dem Stand einer Übung, server/lernstand.ts)
export const GRADE_LABEL: Record<ResultGrade, string> = { sicher: "sehr gut", gut: "gut", "weiter-ueben": "weiter üben" };

export function ResultRing({ score, size = 40 }: { score: number; size?: number }) {
  const grade = gradeOf(score);
  const r = 16;
  const c = 2 * Math.PI * r;
  const value = Math.max(0, Math.min(100, score));
  return (
    <svg className={"result-ring g-" + grade} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle className="ring-track" cx="20" cy="20" r={r} />
      <circle className="ring-value" cx="20" cy="20" r={r} strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 20 20)" />
      <text x="20" y="20" textAnchor="middle" dominantBaseline="central">{Math.round(value)}</text>
    </svg>
  );
}

/** Ring + Wort, z. B. „83 % · gut“ */
export function GradeBadge({ score, size = 40, label = true }: { score: number; size?: number; label?: boolean }) {
  const grade = gradeOf(score);
  return (
    <span className={"grade-badge g-" + grade} aria-label={`beste Runde ${score} %, ${GRADE_LABEL[grade]}`}>
      <ResultRing score={score} size={size} />
      {label && <span className="grade-word">{GRADE_LABEL[grade]}</span>}
    </span>
  );
}
