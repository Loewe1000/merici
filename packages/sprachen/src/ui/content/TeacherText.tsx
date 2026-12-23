// Freitext der Lehrkraft (Einleitung, Überschriften, Hinweise, Notizen): einfacher Text mit **fett** und Zeilenumbrüchen.
import { RichText } from "./richText";

export function TeacherText({ text }: { text: string | undefined | null }) {
  if (!text) return null;
  return <RichText text={text} />;
}

/** Klartext ohne **-Auszeichnung (für Listen, Titel-Attribute, Typst) */
export function teacherPlain(text: string): string {
  return text.replace(/\*\*/g, "");
}

/** Hinweis zu Formeln unter einem Textfeld: in diesem Fach gibt es keine Formeln im Freitext, also nichts (Anschluss für den Kern) */
export const FormulaHint = (_: { text: string; help?: boolean }) => null;
