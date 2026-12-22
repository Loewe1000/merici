// Live-Vorschau der Werkstatt: eine echte Aufgabe aus der Vorlage (gleiche Erzeugung wie später für Kinder), mit
// Stufe, „Neue Zufallswerte“, „Lösung zeigen“ und „Selbst lösen“ (das Fenster „Ausprobieren“ aus src/ui/Tryout.tsx). Darunter die Variablen
// der aktuellen Ziehung. Fehler beim Erzeugen erscheinen als freundliche Meldung mit Ort in der Vorlage.
import { useEffect, useRef, useState } from "react";
import { Dices, Eye, EyeOff, Play, TriangleAlert } from "lucide-react";
import { createRng, generateTask } from "@app/src/content";
import { type Level, type Task } from "../../content/types";
import { drawVars, normalizeTemplate, shapeErrors, templateBlockDef, templateLevels, type WorkshopTemplate } from "../../content/workshop/template";
import type { Env } from "../../content/workshop/expr";
import { LevelSeg } from "@schule/kern/src/ui/kid";
import { TaskBodyView } from "../TaskBody";
import { TryoutDialog } from "@app/src/ui/Tryout";
import { toolOf } from "./LevelTools";
import { structureIssues } from "@app/src/content/workshop/validate";
import { taskLimitProblems } from "@app/src/content/workshop/limits";

/** Ein Wert, der erst nach einer kurzen Ruhe nachzieht (Tippen im Editor soll nicht bei jedem Zeichen neu erzeugen) */
export function useDebounced<T>(value: T, ms = 150): T {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return shown;
}

export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export interface Sample {
  /** erzeugte Aufgabe (null bei Fehler) */
  task: Task | null;
  /** Werte der Ziehung (auch dann, wenn die Aufgabe selbst nicht gebaut werden konnte) */
  env: Env | null;
  /** deutsche Fehlermeldung, ggf. mit Ort („steps[0].content[1]: …“) */
  error: string | null;
  /** Stufen der Vorlage (leer bei grob fehlerhafter Vorlage) */
  levels: Level[];
}

/** Stufen der Vorlage; bei kaputter Vorlage leer */
function levelsOf(template: WorkshopTemplate): Level[] {
  try { return templateLevels(template); } catch { return []; }
}

/** Eine Ziehung zu (Vorlage, Stufe, Zufallsstart): Aufgabe und Variablen. Wirft nie. */
export function drawSample(template: WorkshopTemplate, level: Level, seed: number): Sample {
  try { return drawSampleUnsafe(template, level, seed); } catch (error) {
    return { task: null, env: null, error: "Aus dieser Fassung lässt sich keine Aufgabe erzeugen (" + (error instanceof Error ? error.message : String(error)) + "). Formfehler im JSON-Reiter beheben.", levels: levelsOf(template) };
  }
}

function drawSampleUnsafe(template: WorkshopTemplate, level: Level, seed: number): Sample {
  const shape = shapeErrors(template);
  const levels = levelsOf(template);
  if (shape.length) return { task: null, env: null, error: shape[0], levels };
  const used = (levels.includes(level) ? level : levels[0]) as Level;
  const norm = normalizeTemplate(template);
  let task: Task;
  try {
    task = generateTask(templateBlockDef("werkstatt-vorschau", norm), used, createRng(seed));
  } catch (error) {
    // Fehler beim Ziehen der Zufallswerte vorrangig melden (sie stehen dann ohne Aufgabe da)
    try { drawVars(norm, used, createRng(seed)); } catch (inner) { return { task: null, env: null, error: inner instanceof Error ? inner.message : String(inner), levels }; }
    return { task: null, env: null, error: error instanceof Error ? error.message : String(error), levels };
  }
  // Aufbau der erzeugten Aufgabe prüfen: eine Aufgabe mit falschen Grundformen (Zahl statt Text, null in Listen …) wird nie gezeichnet
  const formProblems: string[] = [];
  try { structureIssues(task, (at, message) => { if (formProblems.length < 3) formProblems.push(at ? `${at}: ${message}` : message); }); } catch (error) { formProblems.push("Der Aufbau der Aufgabe stimmt nicht (" + (error instanceof Error ? error.message : String(error)) + ")."); }
  if (formProblems.length) return { task: null, env: null, error: formProblems[0], levels };
  const tooBig = taskLimitProblems(task)[0];
  if (tooBig) return { task: null, env: null, error: tooBig.message, levels };
  // Zufallswerte genau dieser Aufgabe: Werkstatt-Aufgaben tragen ihren eigenen Zufallsstart (Task.seed)
  let env: Env | null = null;
  try { env = drawVars(norm, used, createRng(task.seed ?? seed)); } catch { env = null; }
  return { task, env, error: null, levels };
}

/** Wert einer Variablen als lesbarer Text (Zahlen deutsch, Listen in eckigen Klammern) */
function valueText(value: unknown): string {
  if (typeof value === "number") return Number.isInteger(value) ? String(value).replace("-", "−") : String(Math.round(value * 1e6) / 1e6).replace(".", ",").replace("-", "−");
  if (typeof value === "boolean") return value ? "wahr" : "falsch";
  if (Array.isArray(value)) return "[" + value.map(valueText).join(", ") + "]";
  return String(value);
}

function Variables({ env, stale }: { env: Env | null; stale?: boolean }) {
  if (!env) return null;
  const entries = [...env.entries()].filter(([name]) => name !== "level");
  if (!entries.length) return null;
  return (
    <div className="ws-vars">
      <h3 className="ws-sub">{stale ? "Zufallswerte des letzten guten Standes" : "Zufallswerte dieser Aufgabe"}</h3>
      <dl className="ws-var-list">
        {entries.map(([name, value]) => (
          <div key={name}><dt>{name}</dt><dd>{valueText(value)}</dd></div>
        ))}
      </dl>
    </div>
  );
}

export function Preview({ template, level, onLevel, seed, onSeed, sample, onMedium }: {
  /** in der Stufe Einfach: wechselt nach Mittel (dort gibt es „Darstellung hinzufügen“) */
  onMedium?: () => void;
  template: WorkshopTemplate;
  level: Level;
  onLevel: (level: Level) => void;
  seed: number;
  onSeed: (seed: number) => void;
  sample: Sample;
}) {
  const [solution, setSolution] = useState(false);
  const [trying, setTrying] = useState(false);
  const { error, levels } = sample;
  // Halbfertige Eingabe (z. B. eine Formel mitten im Tippen): die Vorschau bleibt beim letzten funktionierenden Stand,
  // der Fehler selbst steht am Feld bzw. im Prüfbericht
  const lastGood = useRef<{ task: Task; level: Level; env: Env | null } | null>(null);
  const everGood = useRef(false);
  if (sample.task) { lastGood.current = { task: sample.task, level, env: sample.env }; everGood.current = true; }
  const stale = !sample.task && error && lastGood.current && lastGood.current.level === level ? lastGood.current.task : null;
  const task = sample.task ?? stale;
  const showError = !!error && !stale;
  // Zufallswerte: bei altem Stand die des letzten guten Standes (die der fehlerhaften Vorlage gibt es nicht)
  const env = stale ? lastGood.current!.env : sample.env;
  const short = error && error.length > 160 ? error.slice(0, 157).trimEnd() + "…" : error;
  return (
    <section className="ws-card ws-preview" aria-label="Vorschau">
      <div className="ws-preview-bar">
        <h2 className="ws-card-title">Vorschau</h2>
        {levels.length > 1 && <LevelSeg levels={levels} value={level} onChange={(next) => { onLevel(next); setSolution(false); }} className="ws-levels" />}
        <span className="ws-preview-actions">
          <button type="button" className="button secondary small" onClick={() => { onSeed(newSeed()); setSolution(false); }} title="Andere Zufallswerte ziehen">
            <Dices size={18} aria-hidden="true" /> Neue Zufallswerte
          </button>
        </span>
      </div>
      {stale && (
        <div className="ws-stale muted small-print" role="status">
          <p><TriangleAlert size={16} aria-hidden="true" /> Vorschau zeigt den letzten funktionierenden Stand, nicht den aktuellen.</p>
          <details>
            <summary>Warum? (Fehlergrund)</summary>
            <p className="ws-gen-text">{short}</p>
          </details>
        </div>
      )}
      {showError ? (
        <div className="notice notice-error ws-gen-error" role="alert">
          <TriangleAlert size={20} aria-hidden="true" />
          <div>
            <strong>{everGood.current ? "Aus dieser Vorlage lässt sich gerade keine Aufgabe erzeugen." : "Noch keine Vorschau. Erst die Fehler im Prüfbericht beheben."}</strong>
            <p className="ws-gen-text">{error}</p>
          </div>
        </div>
      ) : task && (
        <>
          {/* neue, noch leere Übung: sagen, was fehlt (statt nur eines leeren Kastens) */}
          {(task.intro ?? []).length === 0 && task.steps.every((step) => !String(step.instruction ?? "").trim() && step.content.length === 0) && (
            <p className="muted small-print">
              {onMedium
                ? <>Noch leer. Schreibe im Reiter „Aufgabe“ einen Arbeitsauftrag. Eingabefelder lassen sich ab der Stufe „Mittel“ hinzufügen. <button type="button" className="link-button" onClick={onMedium}>In Mittel wechseln</button></>
                : "Noch leer. Schreibe im Reiter „Aufgabe“ einen Arbeitsauftrag und füge ein Eingabefeld hinzu."}
            </p>
          )}
          <div className={"preview-task ws-task" + (stale ? " is-stale" : "")} key={seed + ":" + level}>
            <TaskBodyView task={task} solution={solution} />
          </div>
          <div className="ws-preview-foot">
            <button type="button" className="button secondary small" aria-pressed={solution} onClick={() => setSolution(!solution)}>
              {solution ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />} {solution ? "Lösung ausblenden" : "Lösung zeigen"}{stale ? " (alter Stand)" : ""}
            </button>
            <button type="button" className="button primary small" onClick={() => setTrying(true)}><Play size={18} aria-hidden="true" /> Selbst lösen{stale ? " (alter Stand)" : ""}</button>
          </div>
        </>
      )}
      <Variables env={env} stale={!!stale} />
      {trying && task && (
        <TryoutDialog
          task={task}
          onClose={() => setTrying(false)}
          title={template.title || "Vorschau"}
          levels={levels}
          fresh={(next) => drawSample(template, next, newSeed()).task}
          kicker="Werkstatt · Selbst lösen · wird nicht gespeichert"
          noReport
          toolOf={(lv) => toolOf(template, String(lv) as "1")}
        />
      )}
    </section>
  );
}
