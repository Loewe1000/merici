// Freitext der Lehrkraft mit Formeln in Typst-Syntax zwischen $…$ (Einleitung, Überschriften, Hinweise, Notizen).
// Formeln werden gesetzt (MathView), nicht lesbare Formeln bleiben als Text stehen – so geht nie etwas verloren.
import { useMemo } from "react";
import { splitTeacherText, teacherTextErrors } from "@schule/luecken/src/content/typst";
import { MathView } from "@schule/luecken/src/ui/content/MathView";

export function TeacherText({ text }: { text: string | undefined | null }) {
  const parts = useMemo(() => (text && text.includes("$") ? splitTeacherText(text) : null), [text]);
  if (!text) return null;
  if (!parts) return <>{text}</>;
  return (
    <>
      {parts.map((part, index) => (part.kind === "text"
        ? <span key={index}>{part.text}</span>
        : part.tex ? <MathView key={index} tex={part.tex} inline big={part.tex.includes("\\frac")} /> : <span key={index}>${part.source}$</span>))}
    </>
  );
}

/** Hinweis im Editor unter dem Feld: kurze Hilfe, bei nicht lesbaren Formeln dezent markiert */
export function FormulaHint({ text, help = true }: { text: string; help?: boolean }) {
  const errors = useMemo(() => teacherTextErrors(text), [text]);
  if (errors.length) {
    return (
      <span className="ed-formula-hint bad" role="status">
        Formel nicht lesbar: <code>${errors[0]}$</code>. Sie erscheint als Text.
      </span>
    );
  }
  if (!text.includes("$")) return help ? <span className="ed-formula-hint">Formeln mit $…$: <code>$x^2 + 1/2$</code></span> : null;
  return (
    <span className="ed-formula-hint ok">
      Vorschau: <TeacherText text={text} />
    </span>
  );
}
