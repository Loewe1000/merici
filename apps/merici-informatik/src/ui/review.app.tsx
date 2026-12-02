// Prüfansicht (Rahmen: @schule/kern/src/ui/review/ReviewScreen.tsx), Darstellung für Informatik: Aufgabe und Lösung in der
// Ansicht der Übungsart (wie die Vorschau, TaskPreview.tsx), die drei Tipps samt Hinweis nach einem Fehlversuch und Erklärung.
// Rückmeldungen auf falsche Eingaben entstehen erst beim Prüfen (content/kodier/diagnose.ts); sie prüft man mit „Ausprobieren“.
import { Lightbulb } from "lucide-react";
import type { Task } from "../content";
import type { ReviewAppParts } from "@schule/kern/src/ui/review/ReviewScreen";
import { RichText } from "./content/richText";
import { StaticTaskBody } from "./TaskPreview";

/** Texte der Hilfe, sofern die Übung sie in ihren Daten hat (Codierwerkstatt: tipps, hinweis, erklaerung) */
interface HelpData { auftrag?: unknown; tipps?: unknown; hinweis?: unknown; erklaerung?: unknown }
const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value : null);
/** Bücher der Informatik (content/kodier/gliederung.ts): 11 = Einführungsphase, 12 = Q1, 13 = Q2 */
const GRADE_NAME: Record<number, string> = { 9: "Jg. 9", 10: "Jg. 10", 11: "EP", 12: "Q1", 13: "Q2" };
const TIP_LABEL = ["Tipp 1 (Richtung)", "Tipp 2", "Tipp 3 (erst nach einem Fehlversuch)"];

function TaskView({ task }: { task: Task }) {
  return <div className="preview-task"><StaticTaskBody task={task} solution={false} /></div>;
}

function SolutionView({ task }: { task: Task }) {
  return <div className="preview-task"><StaticTaskBody task={task} solution /></div>;
}

function TipsView({ task }: { task: Task }) {
  const data = (task.data ?? {}) as HelpData;
  const tips = Array.isArray(data.tipps) ? data.tipps.map(text).filter((tip): tip is string => tip !== null) : [];
  const auftrag = text(data.auftrag);
  const hinweis = text(data.hinweis);
  const erklaerung = text(data.erklaerung);
  return (
    <div className="rv-wz-tips">
      {auftrag && <p className="rv-wz-context small-print"><RichText text={auftrag} /></p>}
      {tips.length === 0 && <p className="muted small-print">Diese Übung hat keine eigenen Tipps.</p>}
      {tips.map((tip, index) => (
        <div key={index} className="rv-tip">
          <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> {TIP_LABEL[index] ?? `Tipp ${index + 1}`}</span>
          <span><RichText text={tip} /></span>
        </div>
      ))}
      {hinweis && (
        <div className="rv-tip">
          <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Hinweis nach einem falschen Versuch</span>
          <span><RichText text={hinweis} /></span>
        </div>
      )}
      {erklaerung && (
        <div className="rv-tip">
          <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Erklärung nach dem Lösen</span>
          <span><RichText text={erklaerung} /></span>
        </div>
      )}
    </div>
  );
}

export const reviewParts: ReviewAppParts = {
  TaskView,
  SolutionView,
  TipsView,
  feedback: () => ({ items: [], hidden: 0 }),
  matchFeedback: () => null,
  FeedbackView: () => null,
  noFeedbackNote: "Rückmeldungen auf falsche Eingaben entstehen erst beim Prüfen. Am besten mit „Ausprobieren“ testen.",
  gradeName: (grade) => GRADE_NAME[grade] ?? `Jg. ${grade}`,
  otherSamplesLabel: "Andere Beispiele",
};
