// „So geht’s – ein Beispiel“: eine ähnliche Aufgabe (gleiche Übung, gleiche Stufe, andere Zahlen) als Musterlösung, Schritt für
// Schritt aufgedeckt. Zählt nicht als Hilfe für die eigene Aufgabe – die Lehrkraft sieht nur die Marke „Beispiel angesehen“.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { introInCard } from "../logic/situation";
import { SituationBand } from "../parts/Situation";
import { Lightbulb } from "lucide-react";
import { collectGaps, emptyInput, solutionInput } from "../content/check";
import { exampleAvailable, makeExample } from "../content/example";
import { generateTask, createRng, getBlockDef } from "@app/src/content";
import { toLegacyTask } from "../adapter";
import { resolveMethods } from "../content/methods";
import { type Level, type Step, type Task } from "../content/types";
import { nextShownStep } from "../content/steps";
import type { ExampleLog } from "../shared/logs";
import { Dialog } from "@schule/kern/src/ui/common";
import { ContentView } from "./content/ContentView";
import { GapProvider } from "./content/gaps";
import { AufgabeBlockContext } from "./content/aufgabeKontext";
import { RichText } from "./content/richText";
import { WorkedWay } from "./worked";
import { useMethodPrefs } from "./methodPrefs";
import "./example.css";

/** Darf zu dieser Aufgabe ein Beispiel angeboten werden (Musterlösung in allen Schritten)? */
export const hasExample = exampleAvailable;

/** Stichprobe einer Stufe (für die Stufenwahl: gibt es dort Musterlösungen?) – je Übung und Stufe einmal gemerkt */
const samples = new Map<string, Task | null>();
export function sampleTask(blockId: string, level: Level): Task | null {
  const key = blockId + ":" + level;
  if (!samples.has(key)) {
    const block = getBlockDef(blockId);
    let task: Task | null = null;
    try { task = block ? (toLegacyTask(generateTask(block, level, createRng((Math.random() * 4294967296) >>> 0))) as unknown as Task) : null; } catch { task = null; }
    samples.set(key, task);
  }
  return samples.get(key) ?? null;
}

/** Schritte, die das Beispiel zeigt (bedingte Schritte nach der Musterlösung) und je Schritt die Zahl der Aufdeck-Einheiten */
function plan(task: Task): { step: Step; units: number; offset: number }[] {
  const answers = (index: number) => collectGaps(task.steps[index]).map(solutionInput);
  const order: number[] = [];
  for (let index = task.steps.length ? 0 : -1; index >= 0; index = nextShownStep(task, index, answers)) order.push(index);
  // Schritt 0 gilt immer; showIf-Bedingungen späterer Schritte werten die Musterlösung aus
  let offset = 0;
  return order.map((index) => {
    const step = task.steps[index];
    const units = Math.max(1, step.worked?.length ?? 0);
    const out = { step, units, offset };
    offset += units;
    return out;
  });
}

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Eine Darstellung ohne Eingabe: leer wie die Aufgabe (gap), gefüllt wie nach „So geht’s“ */
function Shown({ step, filled }: { step: Step; filled: boolean }) {
  const gaps = useMemo(() => collectGaps(step), [step]);
  const map = useMemo(() => new Map<object, number>(gaps.map((gap, index) => [gap, index])), [gaps]);
  const inputs = useMemo(() => gaps.map(filled ? solutionInput : emptyInput), [gaps, filled]);
  return (
    <GapProvider
      value={{
        indexOf: (gap) => map.get(gap) ?? -1,
        inputs,
        set: () => {},
        active: null,
        activate: () => {},
        marks: gaps.map(() => null),
        mode: "done",
        review: gaps.map(() => (filled ? "ok" : "empty")),
        frozen: true,
        compact: true,
      }}
    >
      <ContentView content={step.content} />
    </GapProvider>
  );
}

/**
 * Darstellung und Lösungsweg eines Schritts: auf breiten Bildschirmen nebeneinander (Bild links, mitlaufend), sonst
 * untereinander. Passt die Darstellung nicht in ihre Spalte (lange Zahlenstrahlen, breite Tabellen), bleibt es untereinander.
 */
function Pair({ children }: { children: [ReactNode, ReactNode] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [stacked, setStacked] = useState(false);
  useEffect(() => {
    const root = ref.current;
    const left = root?.firstElementChild as HTMLElement | null;
    if (!root || !left || typeof ResizeObserver === "undefined") return;
    const check = () => {
      if (getComputedStyle(root).display !== "grid") return;
      if (left.scrollWidth > left.clientWidth + 2) setStacked(true);
    };
    const observer = new ResizeObserver(check);
    observer.observe(left);
    check();
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={"ex-pair" + (stacked ? " stacked" : "")}>
      <div className="ex-pair-show">{children[0]}</div>
      <div className="ex-pair-way">{children[1]}</div>
    </div>
  );
}

/**
 * Das Fenster. `own` = die eigene Aufgabe (Beispiel ist eine andere); `avoid` = Schlüssel der Aufgaben dieser Runde.
 * onClose liefert die Marke fürs Protokoll; start = „Jetzt du“ (Fokus in die erste Eingabe der eigenen Aufgabe).
 */
export function ExampleSheet({ blockId, level, own, avoid = [], store, onClose }: {
  blockId: string;
  level: Level;
  own?: Task | null;
  avoid?: readonly string[];
  /** schon erzeugte Beispiele dieser Aufgabe (beim erneuten Öffnen dieselben; wird ergänzt) */
  store?: Task[];
  onClose: (log: ExampleLog, start: boolean) => void;
}) {
  const [examples] = useState<{ list: Task[] }>(() => ({ list: store ?? [] }));
  const [count, setCount] = useState(() => Math.max(1, examples.list.length));
  const block = getBlockDef(blockId);
  const first = useMemo(() => {
    if (!block) return null;
    if (examples.list.length) return examples.list[0];
    const reference = own ?? sampleTask(blockId, level);
    if (!reference) return null;
    const task = makeExample(block, reference, avoid);
    if (task) examples.list.push(task);
    return task;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** aufgedeckte Einheiten je Beispiel */
  const [shown, setShown] = useState<number[]>(() => (examples.list.length ? examples.list.map(() => 1) : [1]));
  const [all, setAll] = useState(false);
  const [again, setAgain] = useState(false);
  const startedAt = useRef(new Date().toISOString());
  const tasks = examples.list.slice(0, count);
  const index = count - 1;
  // Verfahrenswahl: das Beispiel im Rechenweg des Kindes (gemerkte Beispiele nach einer Änderung neu aufgelöst)
  const methodPrefs = useMethodPrefs();
  const raw = first ? tasks[index] : null;
  const task = useMemo(() => (raw ? resolveMethods(raw, methodPrefs) : null), [raw, methodPrefs]);
  const steps = useMemo(() => (task ? plan(task) : []), [task]);
  const total = steps.reduce((sum, item) => sum + item.units, 0);
  const k = Math.min(shown[index] ?? 1, total);
  const atEnd = k >= total;
  const bodyRef = useRef<HTMLDivElement>(null);

  const log = (): ExampleLog => {
    const seen = tasks.reduce((sum, item, i) => sum + Math.min(shown[i] ?? 1, plan(item).reduce((n, step) => n + step.units, 0)), 0);
    const all_ = tasks.reduce((sum, item) => sum + plan(item).reduce((n, step) => n + step.units, 0), 0);
    return { at: startedAt.current, steps: seen, total: all_, ...(all ? { all: true } : {}), ...(again ? { again: true } : {}) };
  };

  // neu Aufgedecktes ins Bild holen (am Handy liegt es sonst unter dem Rand)
  const revealed = useRef(false);
  useEffect(() => {
    if (!revealed.current) { revealed.current = true; return; }
    const rows = bodyRef.current?.querySelectorAll<HTMLElement>(".ww-row, .ex-step:last-of-type");
    rows?.[rows.length - 1]?.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" });
  }, [k, index]);

  const setK = (value: number) => setShown((list) => { const next = [...list]; next[index] = value; return next; });
  /** zweites Beispiel: erst gebraucht, wenn das erste ganz gezeigt ist; null = es gibt keins (kleine Übungen) */
  const secondRef = useRef<Task | null | undefined>(examples.list[1] ?? undefined);
  const second = () => {
    if (secondRef.current === undefined) {
      const reference = own ?? sampleTask(blockId, level);
      secondRef.current = block && reference ? makeExample(block, reference, [...avoid, ...examples.list.map((item) => item.key)]) : null;
    }
    return secondRef.current;
  };
  const canAnother = atEnd && count === 1 && second() !== null;
  const another = () => {
    const next = second();
    if (!next || examples.list.length >= 2) return;
    examples.list.push(next);
    setAgain(true);
    setShown((list) => [...list, 1]);
    setCount(2);
    revealed.current = false;
  };

  const close = (start: boolean) => onClose(log(), start);

  if (!task) {
    return (
      <Dialog title="So geht’s: ein Beispiel" onClose={() => onClose({ at: startedAt.current, steps: 0, total: 0 }, false)} className="example-dialog" actions={<button type="button" className="button primary" data-autofocus onClick={() => onClose({ at: startedAt.current, steps: 0, total: 0 }, false)}>Schließen</button>}>
        <p>Zu dieser Übung gibt es gerade kein Beispiel.</p>
      </Dialog>
    );
  }

  const multi = steps.length > 1;
  return (
    <AufgabeBlockContext.Provider value={blockId}>
    <Dialog
      title="So geht’s: ein Beispiel"
      subtitle={<span role="status" aria-live="polite">{atEnd ? (total === 1 ? "Alles gezeigt" : `Alle ${total} Zeilen gezeigt`) : `Zeile ${k} von ${total}`}{count > 1 ? " · zweites Beispiel" : ""}</span>}
      onClose={() => close(false)}
      full
      className="example-dialog"
      actions={
        <>
          {!atEnd && <button type="button" className="button secondary" onClick={() => { setAll(true); setK(total); }}>Alles zeigen</button>}
          {atEnd && canAnother && <button type="button" className="button secondary" onClick={another}>Noch ein Beispiel</button>}
          {atEnd
            ? <button type="button" className="button primary big" data-autofocus onClick={() => close(true)}>Jetzt du</button>
            : <button type="button" className="button primary big" data-autofocus onClick={() => setK(k + 1)}>Nächste Zeile</button>}
        </>
      }
    >
      <div className="ex-body" ref={bodyRef} key={index}>
        <p className="ex-badge"><Lightbulb size={18} aria-hidden="true" /> Beispiel (nicht deine Aufgabe)</p>
        {task.intro && task.intro.length > 0 && (introInCard(task.intro) ? <SituationBand intro={task.intro} /> : <section className="ex-intro" aria-label="Situation"><ContentView content={task.intro} /></section>)}
        {steps.map(({ step, units, offset }, number) => {
          if (k <= offset) return null;
          const lines = Math.min(units, k - offset);
          const done = k >= offset + units;
          const worked = step.worked ?? [];
          return (
            <section key={number} className="ex-step" aria-label={multi ? `Beispiel, Schritt ${number + 1} von ${steps.length}` : "Beispiel"}>
              <div className="step-head">
                {multi && <span className="step-number">Schritt {number + 1}</span>}
                <h3 className="ex-instruction"><RichText text={step.instruction} formulas /></h3>
              </div>
              <Pair>
                <Shown step={step} filled={done} />
                <WorkedWay step={{ worked: worked.length ? worked.slice(0, lines) : undefined, explanation: step.explanation, content: done ? step.content : undefined }} whole={step} />
              </Pair>
            </section>
          );
        })}
      </div>
    </Dialog>
    </AufgabeBlockContext.Provider>
  );
}

/**
 * „Erst ein Beispiel ansehen“ auf der Stufenwahl bzw. der Hausaufgaben-Karte: öffnet das Fenster für die gewählte Stufe.
 * Fehlt dort die Musterlösung, erscheint nichts. Nichts davon wird protokolliert (es gibt noch keine Aufgabe).
 */
export function ExampleOpener({ blockId, level, className = "", variant = "chip" }: { blockId: string; level: Level; className?: string; variant?: "chip" | "button" }) {
  const [open, setOpen] = useState(false);
  const sample = getBlockDef(blockId) ? sampleTask(blockId, level) : null;
  if (!sample || !hasExample(sample)) return null;
  return (
    <>
      {variant === "button"
        ? <button type="button" className={"button lg secondary example-btn " + className} onClick={() => setOpen(true)} aria-haspopup="dialog" title="Erst ein Beispiel ansehen"><Lightbulb size={18} aria-hidden="true" /> Beispiel</button>
        : <button type="button" className={"example-opener " + className} onClick={() => setOpen(true)} aria-haspopup="dialog"><Lightbulb size={16} aria-hidden="true" /> Erst ein Beispiel ansehen</button>}
      {open && <ExampleSheet key={level} blockId={blockId} level={level} own={sample} onClose={() => setOpen(false)} />}
    </>
  );
}
