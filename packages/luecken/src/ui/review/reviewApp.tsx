// Prüfansicht (Rahmen: @schule/kern/src/ui/review/ReviewScreen.tsx), Darstellung für Mathe und Physik: Aufgabe mit den
// Auswahllisten, Lösung und Lösungsweg, Tipps je Schritt und die gezielten Rückmeldungen (mistakes) einzeln. Die Apps binden
// das über src/ui/review.app.tsx ein. ReviewPanels (alles auf einmal) bleibt für den Test reviewRender.harness.tsx.
import { useMemo, useState, type ReactNode } from "react";
import { Check, Lightbulb, ListChecks, Route } from "lucide-react";
import { collectGaps, formatNumber } from "../../content/check";
import { type Content, type Step, type Task } from "../../content/types";
import { ContentView } from "../content/ContentView";
import { RichText } from "../content/richText";
import { textWithMath } from "../../content/math";
import { ErrorBoundary } from "@schule/kern/src/ui/ErrorBoundary";
import { FeedbackCard } from "@schule/kern/src/ui/kit/FeedbackCard";
import type { ReviewAppParts, ReviewFeedbackEntry } from "@schule/kern/src/ui/review/ReviewScreen";
import { ReviewBodyView, TaskBodyView } from "../TaskBody";
import { gapOptionLists } from "./gapOptions";
import type { Task as CoreTask } from "@schule/kern/src/content/exercise";
import { toLegacyTask } from "../../adapter";

// ---------------------------------------------------------------------------
// Rückmeldungen einer Aufgabe (alle mistakes, wo auch immer sie im Inhalt stehen)

interface FeedbackItem { field: number | null; trigger: string | null; remark: boolean; detail: { message: string; why?: string; tag?: string; rule?: string; next?: string; nextShow?: Content[] } }

const show = (value: unknown): string => (typeof value === "number" ? formatNumber(value) : Array.isArray(value) ? `(${value.map(show).join("|")})` : String(value));

/** wodurch die Rückmeldung ausgelöst wird (Eingabe, Option, Term …) */
function triggerOf(owner: Record<string, unknown>, mistake: Record<string, unknown>): string | null {
  const list = (key: string) => (Array.isArray(owner[key]) ? (owner[key] as unknown[]) : null);
  if ("value" in mistake) return show(mistake.value);
  if ("option" in mistake && typeof mistake.option === "number") return `„${String(list("options")?.[mistake.option] ?? mistake.option + 1)}“`;
  for (const key of ["term", "equation", "interval", "text"]) if (typeof mistake[key] === "string") return String(mistake[key]);
  if (Array.isArray(mistake.order)) { const items = list("items"); return (mistake.order as number[]).map((i) => String(items?.[i] ?? i + 1)).join(" · "); }
  if ("left" in mistake && "right" in mistake) return `${String(list("left")?.[mistake.left as number] ?? "")} → ${String(list("right")?.[mistake.right as number] ?? "")}`;
  if (Array.isArray(mistake.values)) { const names = list("accounts"); return (mistake.values as unknown[]).map((v, i) => (names?.[i] ? `${String(names[i])} ${show(v)}` : show(v))).join(" · "); }
  if ("count" in mistake) return show(mistake.count);
  if ("at" in mistake) return show(mistake.at);
  return null;
}

function feedbackOf(step: Step): FeedbackItem[] {
  const out: FeedbackItem[] = [];
  let gaps: object[] = [];
  try { gaps = collectGaps(step); } catch { /* ältere Form */ }
  const fieldOf = (obj: object) => { const index = gaps.indexOf(obj); return index >= 0 && gaps.length > 1 ? index + 1 : null; };
  const seen = new Set<string>();
  const walk = (value: unknown) => {
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (!value || typeof value !== "object") return;
    const obj = value as Record<string, unknown>;
    for (const [key, item] of Object.entries(obj)) {
      if (key === "mistakes" && Array.isArray(item)) {
        for (const raw of item) {
          if (!raw || typeof raw !== "object" || typeof (raw as { message?: unknown }).message !== "string") continue;
          const m = raw as Record<string, unknown>;
          const id = JSON.stringify([triggerOf(obj, m), m.message]);
          if (seen.has(id)) continue;
          seen.add(id);
          const text = (k: string) => (typeof m[k] === "string" ? (m[k] as string) : undefined);
          out.push({ field: fieldOf(obj), trigger: triggerOf(obj, m), remark: m.remark === true, detail: { message: m.message as string, why: text("why"), tag: text("tag"), rule: text("rule"), next: text("next"), nextShow: Array.isArray(m.nextShow) ? (m.nextShow as Content[]) : undefined } });
        }
      } else if (key !== "nextShow") walk(item);
    }
  };
  walk(step.content);
  return out;
}

/** Antwortmöglichkeiten aller Auswahl-Lücken eines Schritts (richtige markiert), damit man die Ablenker prüfen kann */
function GapOptions({ step }: { step: Step }) {
  const lists = useMemo(() => gapOptionLists(step), [step]);
  if (!lists.length) return null;
  return (
    <ul className="rv-options" aria-label="Auswahllisten">
      {lists.map((list, index) => (
        <li key={index}>
          <span className="rv-options-title small-print muted">{list.field ? `Auswahl in Feld ${list.field}` : "Auswahl"}</span>
          <ul className="rv-option-list">
            {list.options.map((option, i) => (
              <li key={i} className={"rv-option" + (option.answer ? " is-answer" : option.alsoRight ? " is-also" : "")}>
                {option.answer || option.alsoRight ? <Check size={14} aria-hidden="true" /> : null}
                <RichText text={option.text} formulas />
                {option.answer && <span className="visually-hidden"> (richtig)</span>}
                {option.alsoRight && <span className="visually-hidden"> (auch richtig)</span>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function FeedbackList({ step }: { step: Step }) {
  const items = useMemo(() => feedbackOf(step), [step]);
  const [open, setOpen] = useState<number | null>(null);
  if (!items.length) return <p className="muted small-print">Keine gezielten Rückmeldungen. Bei Fehlern sehen Schüler:innen nur „Deine … stimmt noch nicht.“</p>;
  return (
    <ul className="rv-fb-list">
      {items.map((item, index) => (
        <li key={index}>
          <p className="rv-fb-when small-print">{item.remark ? "Hinweis" : "Rückmeldung"}{item.field ? ` in Feld ${item.field}` : ""}{item.trigger ? <> bei <strong><RichText text={item.trigger} /></strong></> : null}</p>
          <FeedbackCard detail={item.detail} others={0} othersTappable={false} open={open === index} onToggle={() => setOpen(open === index ? null : index)} anchor={() => null} />
        </li>
      ))}
    </ul>
  );
}

function Panel({ icon, title, children, className = "" }: { icon: ReactNode; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={"rv-panel " + className}>
      <h3 className="rv-panel-title">{icon} {title}</h3>
      {children}
    </section>
  );
}

/** Aufgabe, Lösung und Lösungsweg, Tipps und Rückmeldungen einer Beispielaufgabe (auch vom Test reviewRender.harness.tsx gerendert) */
export function ReviewPanels({ task }: { task: Task }) {
  return (
    <ErrorBoundary where="pruefung" fallback={() => <p className="notice notice-error">Diese Aufgabe lässt sich nicht anzeigen.</p>}>
      <Panel icon={<ListChecks size={18} aria-hidden="true" />} title="Aufgabe" className="rv-task">
        <div className="preview-task"><TaskBodyView task={task} solution={false} /></div>
        {task.steps.map((step, index) => <GapOptions key={index} step={step} />)}
      </Panel>
      <Panel icon={<Route size={18} aria-hidden="true" />} title="Lösung und Lösungsweg" className="rv-solution">
        <ReviewBodyView task={task} steps={task.steps.map(() => ({ checks: [], hintOpened: false, solutionShown: false }))} />
      </Panel>
      <Panel icon={<Lightbulb size={18} aria-hidden="true" />} title="Tipps und Rückmeldungen" className="rv-hints">
        {task.steps.map((step, index) => (
          <div key={index} className="rv-hint-step">
            {task.steps.length > 1 && <p className="step-number">Schritt {index + 1} von {task.steps.length}</p>}
            <div className="rv-tip">
              <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Tipp</span>
              <span><RichText text={step.hint} formulas /></span>
            </div>
            {step.hintShow && step.hintShow.length > 0 && (
              <div className="rv-tip rv-tip2">
                <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Noch ein Tipp (Bild)</span>
                <div className="rv-tip-show"><ContentView content={step.hintShow} /></div>
              </div>
            )}
            <FeedbackList step={step} />
          </div>
        ))}
      </Panel>
    </ErrorBoundary>
  );
}

// ---------------------------------------------------------------------------
// Teile für die geführte Prüfung

/** höchstens so viele falsche Eingaben je Einheit; je Stichwort (tag) nur eine, die übrigen sind gleich gebaut */
const FEEDBACK_MAX = 8;

interface Entry { step: number; item: FeedbackItem }
const entryOf = (entry: ReviewFeedbackEntry): Entry => entry.data as Entry;

function feedback(task: Task): { items: ReviewFeedbackEntry[]; hidden: number } {
  const items: ReviewFeedbackEntry[] = [];
  const seen = new Set<string>();
  let total = 0;
  task.steps.forEach((step, index) => {
    for (const item of feedbackOf(step)) {
      total++;
      const key = `${index}|${item.field ?? ""}|${item.detail.tag ?? item.detail.message}`;
      if (seen.has(key) || seen.size >= FEEDBACK_MAX) continue;
      seen.add(key);
      const where = [task.steps.length > 1 ? `Schritt ${index + 1}` : "", item.field ? `Feld ${item.field}` : ""].filter(Boolean).join(", ");
      items.push({ key, label: `Rückmeldung bei ${item.trigger ? textWithMath(item.trigger) : "falscher Eingabe"}${where ? ` (${where})` : ""}`, data: { step: index, item } satisfies Entry });
    }
  });
  return { items, hidden: total - seen.size };
}

/** dieselbe Rückmeldung (gleiches Feld und Stichwort, ohne Stichwort: gleiche Stelle in der Liste) in einem anderen Beispiel */
function matchFeedback(task: Task, primary: Task, entry: ReviewFeedbackEntry): ReviewFeedbackEntry | null {
  const { step, item } = entryOf(entry);
  const own = task.steps[step];
  if (!own) return null;
  const list = feedbackOf(own);
  let found: FeedbackItem | null = null;
  if (item.detail.tag) found = list.find((other) => other.field === item.field && other.detail.tag === item.detail.tag) ?? null;
  else {
    const position = feedbackOf(primary.steps[step]).findIndex((other) => other.detail.message === item.detail.message && other.trigger === item.trigger);
    found = position >= 0 ? list[position] ?? null : null;
  }
  return found ? { ...entry, data: { step, item: found } satisfies Entry } : null;
}

function FeedbackView({ task, entry }: { task: Task; entry: ReviewFeedbackEntry }) {
  const { step, item } = entryOf(entry);
  // zu wie beim Kind: erst die Meldung, „Warum?“ auf Wunsch
  const [open, setOpen] = useState(false);
  return (
    <div className="rv-wz-fb">
      {task.steps.length > 1 && <p className="step-number">Schritt {step + 1} von {task.steps.length}</p>}
      <div className="preview-task rv-wz-context"><TaskBodyView task={task} solution={false} /></div>
      <p className="rv-wz-input">
        {item.remark ? "Das Kind gibt ein (stimmt, aber …):" : "Das Kind gibt ein:"}
        <span className="rv-wz-value">{item.trigger ?? "falsche Eingabe"}</span>
        {item.field ? <span className="muted small-print">in Feld {item.field}</span> : null}
      </p>
      <FeedbackCard detail={item.detail} remark={item.remark} others={0} othersTappable={false} open={open} onToggle={() => setOpen(!open)} anchor={() => null} />
    </div>
  );
}

function TaskView({ task }: { task: Task }) {
  return (
    <>
      <div className="preview-task"><TaskBodyView task={task} solution={false} /></div>
      {task.steps.map((step, i) => <GapOptions key={i} step={step} />)}
    </>
  );
}

function SolutionView({ task }: { task: Task }) {
  return <ReviewBodyView task={task} steps={task.steps.map(() => ({ checks: [], hintOpened: false, solutionShown: false }))} />;
}

function TipsView({ task }: { task: Task }) {
  return (
    <>
      <div className="preview-task rv-wz-context"><TaskBodyView task={task} solution={false} /></div>
      <div className="rv-wz-tips">
        {task.steps.map((step, index) => (
          <div key={index} className="rv-hint-step">
            {task.steps.length > 1 && <p className="step-number">Schritt {index + 1} von {task.steps.length}</p>}
            <div className="rv-tip">
              <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Tipp (auf Wunsch)</span>
              <span><RichText text={step.hint} formulas /></span>
            </div>
            {(step.hintMore ?? []).map((hint, i, all) => (
              <div key={i} className="rv-tip">
                <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> {i === all.length - 1 && all.length > 1 ? `Tipp ${i + 2} (erst nach einem Fehlversuch)` : `Tipp ${i + 2}`}</span>
                <span><RichText text={hint} formulas /></span>
              </div>
            ))}
            {step.hintMore?.length ? null : step.hintRetry ? (
              <div className="rv-tip">
                <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Zweiter Tipp (nach dem ersten Fehlversuch)</span>
                <span><RichText text={step.hintRetry} formulas /></span>
              </div>
            ) : <p className="muted small-print">Kein eigener zweiter Tipp.</p>}
            {step.hintShow && step.hintShow.length > 0 && (
              <div className="rv-tip">
                <span className="rv-tip-label"><Lightbulb size={16} aria-hidden="true" /> Noch ein Tipp (Bild)</span>
                <div className="rv-tip-show"><ContentView content={step.hintShow} /></div>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export const reviewParts = {
  // die Aufgabe hat je App eine andere Form (Mathe und Physik: Schritte flach, wie hier); der Rahmen reicht sie nur durch
  TaskView,
  SolutionView,
  TipsView,
  feedback,
  matchFeedback,
  FeedbackView,
  noFeedbackNote: "Keine gezielten Rückmeldungen. Bei Fehlern sehen Schüler:innen nur „Deine … stimmt noch nicht.“",
} as unknown as ReviewAppParts;

/**
 * Prüfansicht für Fächer, deren Aufgaben im Kern-Modell vorliegen (Musik, Informatik): dieselben Teile, die Aufgabe wird vorher in die
 * Schritte-Form gebracht. `gemeinsameForm` kennt auch die frühere Form des Fachs.
 */
export function coreReviewParts(gemeinsameForm: (task: CoreTask) => CoreTask, eigene: Partial<ReviewAppParts>): ReviewAppParts {
  const lies = (task: unknown): Task => toLegacyTask(gemeinsameForm(task as CoreTask)) as unknown as Task;
  return {
    ...reviewParts,
    TaskView: ({ task }: { task: unknown }) => <TaskView task={lies(task)} />,
    SolutionView: ({ task }: { task: unknown }) => <SolutionView task={lies(task)} />,
    TipsView: ({ task }: { task: unknown }) => <TipsView task={lies(task)} />,
    feedback: (task: unknown) => feedback(lies(task)),
    matchFeedback: (task: unknown, primary: unknown, entry: ReviewFeedbackEntry) => matchFeedback(lies(task), lies(primary), entry),
    FeedbackView: ({ task, entry }: { task: unknown; entry: ReviewFeedbackEntry }) => <FeedbackView task={lies(task)} entry={entry} />,
    ...eigene,
  } as unknown as ReviewAppParts;
}
